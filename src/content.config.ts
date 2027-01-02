import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Each project's drawing in the Quick menu (PaperIcon.astro).
export const THUMBS = ['chat', 'containers', 'network', 'sketch'] as const;

const STOP_TYPES = [
  'start', 'era', 'door', 'home', 'float', 'office', 'gate', 'desk', 'books', 'plane', 'end', 'contact',
] as const;

// The walk: one entry per stop. Order on the line comes from `x` (see src/lib/content.ts).
const line = defineCollection({
  loader: file('src/content/line.yaml'),
  schema: z
    .object({
      id: z.string(),
      type: z.enum(STOP_TYPES),
      x: z.number().int().nonnegative(),
      title: z.string(),
      meta: z.string().optional(),
      // The exact years for the structured data, when they differ from the meta's: stretches joined by " & ".
      years: z.string().optional(),
      story: z.string().optional(),
      story2: z.string().optional(),
      // float only: the wedding, painted under its arch
      wedding: z.boolean().optional(),
      slug: z.string().optional(),
      soon: z.boolean().optional(),
      // door only: its drawing in the Quick menu
      thumb: z.enum(THUMBS).optional(),
      // start only (headline: *word* marks the highlighted word)
      headline: z.string().optional(),
      tagline: z.string().optional(),
      prompt: z.string().optional(),
      // start and contact
      links: z.array(z.object({ label: z.string(), href: z.union([z.url(), z.string().regex(/^\/[\w.-]+$/, 'a URL, or /file in public/')]) })).min(1).optional(),
    })
    .superRefine((s, ctx) => {
      const issue = (message: string) => ctx.addIssue({ code: 'custom', message: `${s.id}: ${message}` });
      if (s.type === 'door' && !s.slug) issue('doors need a slug');
      if (s.type === 'door' && !s.thumb) issue('doors need a thumb');
      if (s.type !== 'door' && (s.slug || s.soon || s.thumb)) issue('only doors take slug/soon/thumb');
      if (s.type === 'start' && (!s.headline || !s.tagline || !s.prompt)) issue('start needs headline, tagline and prompt');
      if (s.headline && (s.headline.match(/\*/g) ?? []).length % 2) issue('headline has an unclosed *');
      if (s.type === 'contact' && !s.links) issue('contact needs links');
      if (s.story2 && !s.story) issue('story2 needs story');
      if (s.wedding && s.type !== 'float') issue('only floats take wedding');
    }),
});

// Case studies: one MDX file per door. Body = `## Section` headings, prose, <Figure>, <Stats>.
// "What happened" results: a number (counts up in the deck) and before/after bars (<Results />).
const results = z.array(z.object({
  to: z.number(), from: z.number().optional(), dec: z.number().int().optional(), pre: z.string().optional(), suf: z.string().optional(),
  label: z.string(), detail: z.string().optional(),
  compare: z.array(z.tuple([z.string(), z.number().nonnegative()])).min(1),
  max: z.number().positive().optional(),
}));

// A still from public/, with its size.
const still = z.object({ src: z.string().startsWith('/'), alt: z.string(), width: z.number().int().positive(), height: z.number().int().positive() });

// Product screens for <ProductTour />: groups of a kicker, a title, a short text and screenshots or demos.
const tourGroups = z
  .array(z.object({
    kicker: z.string(),
    title: z.string(),
    text: z.string(),
    // notes: numbered, matching the `pins` on a still.
    notes: z.array(z.object({ title: z.string(), text: z.string() })).max(3).optional(),
    shots: z.array(z.object({
      src: z.union([z.url(), z.string().startsWith('/')]), alt: z.string(), caption: z.string(),
      width: z.number().int().positive(), height: z.number().int().positive(),
      // x, y: % of the image's width/height; r: % of its width; side: where the label sits.
      callout: z.object({
        x: z.number().min(0).max(100), y: z.number().min(0).max(100), r: z.number().positive().max(50),
        label: z.string(), side: z.enum(['tl', 'tr', 'bl', 'br']).optional(),
      }).optional(),
      // demo: a looping product demo instead of the screenshot: trace (TraceDemo.astro, from a failing
      // trace to its span, then the logs); for Domino, create (FlowDemo.astro: creating an
      // environment); for TikTok, ask (FlowDemo.astro: SalesAlly
      // answering in Chrome's side panel);
      // for Microsoft AI, move (FlowDemo.astro: moving an opportunity on in TrueCRM Pipeline). pins: a still close-up with numbered dots, [x, y] in % of its width/height.
      demo: z.enum(['trace', 'create', 'ask', 'move']).optional(),
      pins: z.array(z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)])).min(1).max(3).optional(),
      // landing: with pins, the screen's landing motion from the prototype, played once before the dots (Landing.astro).
      landing: z.enum(['overview', 'today']).optional(),
    }).refine((s) => [s.callout, s.demo, s.pins].filter(Boolean).length === 1, 'A tour shot needs one of: a callout, a demo or pins.')).min(1).max(3),
  }));

// A list item with a small drawing (IconList.astro); `icon` picks the drawing (PaperIcon.astro).
const iconItems = z.array(z.object({
  icon: z.enum(['forecast', 'risk', 'coach', 'review', 'hierarchy', 'decide', 'flow', 'agent', 'money', 'tools', 'link', 'week', 'moved', 'outreach', 'meeting', 'support', 'team', 'whistle', 'ask', 'chat']), title: z.string(), text: z.string(),
})).min(1);

/** One version of the design workflow (WorkLoop.astro): what feeds it, its five stages, and what they share. */
const workLoop = z.object({
  hand: z.boolean().optional(), tag: z.string(), pass: z.string(), legend: z.array(z.string()).length(2), inputs: z.array(z.string()).min(1),
  stages: z.array(z.object({
    name: z.string(), both: z.array(z.string()).optional(), ai: z.array(z.string()).optional(), people: z.string().optional(),
    mark: z.string().optional(), full: z.string(),
  })).length(5),
  base: z.object({ name: z.string(), items: z.array(z.string()).min(1) }),
  inside: z.object({ title: z.string(), agents: z.array(z.string()).length(2), me: z.string(), writes: z.string(), reads: z.string() }).optional(),
  // the connected version: what happens between two stages, and who does it
  handoff: z.object({ title: z.string(), steps: z.array(z.object({ who: z.enum(['review', 'me', 'agent']), title: z.string(), text: z.string() })).length(3) }).optional(),
  lane: z.object({ worker: z.string(), reviewer: z.string(), legend: z.string() }).optional(), // the connected version's agents
  close: z.string().optional(),
});

const work = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    role: z.string(),
    focus: z.string(),
    year: z.string(),
    tenure: z.string(),
    summary: z.string(),
    /** Search and link-preview text (about 120–160 characters); the summary is used when absent. */
    description: z.string().optional(),
    // width/height: the image's real pixel size (prevents layout shift).
    // hero.scene: an animated hero instead of the plain image (query: QueryHero.astro; flow:
    // FlowDemo.astro's `hero` flow, TikTok's; screens: ScreenStack.astro, Domino's), whose layers live in public/, so src may also be a site path.
    hero: z.object({
      src: z.union([z.url(), z.string().startsWith('/')]), alt: z.string(),
      width: z.number().int().positive(), height: z.number().int().positive(),
      scene: z.enum(['query', 'flow', 'screens']).optional(),
      // scene screens (ScreenStack.astro, Domino's): the screens' names, back to front, in screensDir.
      screens: z.array(z.string()).optional(), screensDir: z.string().startsWith('/').optional(),
    }).optional(),
    // The case study's own share card (public/og/<slug>.jpg), its painted cover with the title over it,
    // made by reference/paint/cards.mjs; line: the card's sentence, the summary when absent.
    share: z.object({ line: z.string().optional(), alt: z.string() }),
    soon: z.boolean().optional(),
    order: z.number().int(),
    // "At a glance" box (<Glance {...frontmatter.glance} />): label/value rows and count-up numbers.
    glance: z
      .object({
        // The short version, in three lines: [label, text].
        story: z.array(z.tuple([z.string(), z.string()])).optional(),
        rows: z.array(z.tuple([z.string(), z.string()])),
        statsTitle: z.string().optional(),
        stats: z.array(z.object({
          to: z.number(), from: z.number().optional(), dec: z.number().int().min(0).optional(),
          pre: z.string().optional(), suf: z.string().optional(), label: z.string(),
        })),
      })
      .optional(),
    // Signature story, five steps (the diagram is drawn by the component; the screens
    // the ideas became go in `tour`): Salesforce's
    // <NetworkStory steps={frontmatter.story} /> (BUILD_BRIEF.md §10e) or Domino's <CatalogStory />.
    story: z.array(z.object({
      kicker: z.string(), title: z.string(), text: z.string(),
    }).strict()).length(5).optional(),
    // TikTok's Designing trust (<TrustMap {...frontmatter.trust} />): the surface, and the substrate's layers.
    trust: z.object({ surface: z.string(), layers: z.array(z.object({ title: z.string(), text: z.string() })) }).optional(),
    // TikTok's Fast first, then unified (<PhaseLine phases={frontmatter.phases} />): two phases and the milestone between them.
    phases: z.object({ milestone: z.string(), items: z.array(z.object({ when: z.string(), title: z.string(), text: z.string() })).length(2) }).optional(),
    // The places AI could help across a seller's journey (<IconList items={frontmatter.places} />, then <OneCopilot />).
    places: iconItems.optional(),
    // "The problem" warning signals before the redesign (<Signals groups={frontmatter.signals} />).
    signals: z.array(z.object({
      group: z.string(), value: z.string(), of: z.string().optional(), label: z.string(), trend: z.enum(['up', 'down']),
    })).optional(),
    // "What happened" results: a number (counts up in the deck) and before/after bars (<Results />).
    results: results.optional(),
    // A second set of results on a slide of its own (TikTok's answer quality), same shape.
    quality: results.optional(),
    // Research insights, each with the decision it led to (<Insights items={frontmatter.insights} />).
    insights: z.array(z.object({ title: z.string(), text: z.string(), decision: z.string() })).optional(),
    // Microsoft AI's The hard calls: decisions, each with its trade-off (<Insights items={frontmatter.calls} />).
    calls: z.array(z.object({ title: z.string(), text: z.string(), decision: z.string(), image: still.optional() })).optional(),
    // Microsoft AI's What sellers and leaders needed (<IconList groups={frontmatter.needs} />) and the sellers' pains (<IconList items={…} />).
    needs: z.array(z.object({ title: z.string(), items: iconItems })).min(2).optional(),
    pains: iconItems.optional(),
    // Microsoft AI's How we'll know it worked: what will be measured after launch (<IconList items={…} />).
    measures: iconItems.optional(),
    // Microsoft AI's The bet (<MoneyFlow {...frontmatter.bet} />): money states → one projection → leaders, and the data that makes it a next move.
    // Microsoft AI's seller paths (<ThinkPath steps={frontmatter.paths.place} />): a seller's questions and the concept answering each.
    paths: z.record(z.string(), z.array(z.object({ q: z.string(), a: z.string() })).min(2)).optional(),
    // Microsoft AI's What TrueCRM Pipeline is (<PipeBuild>, inside <PipeRollup>) and The bet, part 1 (<PipeBar {...frontmatter.build} />): the projection built up part by part against quota, in $K.
    build: z.object({
      parts: z.array(z.object({ label: z.string(), value: z.number().positive() })).min(2).max(3),
      sums: z.array(z.object({ label: z.string(), upTo: z.number().int().min(1) })).min(1),
      quota: z.object({ label: z.string(), value: z.number().positive() }),
      gap: z.string(), ofQuota: z.string(), scale: z.number().positive().optional(),
      // The weighted pipeline by stage, for <PipeBar />: they add up to the last part.
      stages: z.array(z.object({ label: z.string(), value: z.number().positive() })).max(3).optional(),
    }).optional(),
    // Microsoft AI's What TrueCRM Pipeline is (<PipeRollup build={frontmatter.build} {...frontmatter.rollup} />): the
    // leaders' business review, every seller's pipeline in $K adding up to the business; the first row is the seller from `build`.
    rollup: z.object({
      title: z.string(), seller: z.string(), total: z.string(),
      columns: z.object({ billed: z.string(), projected: z.string(), weighted: z.string(), projection: z.string(), gap: z.string() }),
      rows: z.array(z.object({ name: z.string(), billed: z.number().nonnegative(), projected: z.number().nonnegative(), weighted: z.number().nonnegative(), quota: z.number().positive() })).min(3).max(8),
    }).optional(),
    bet: z.object({
      money: z.object({ title: z.string(), items: z.array(z.string()).min(1) }),
      seller: z.object({ title: z.string() }), leaders: z.object({ title: z.string() }),
      data: z.object({ title: z.string(), items: z.array(z.string()).min(1) }), next: z.object({ title: z.string() }),
    }).optional(),
    // Microsoft AI's Designed in code, shipped by designers (<ShipLine {...frontmatter.ship} />): four steps, the
    // design system's rules checked in the second, who approves the second and third, and two lines under them.
    ship: z.object({
      steps: z.array(z.string()).length(4), rules: z.array(z.string()).length(3), approvals: z.array(z.string()).length(2),
      notes: z.array(z.object({ title: z.string(), text: z.string() })).length(2),
    }).optional(),
    // Microsoft AI's two workflow slides (<WorkLoop {...frontmatter.workflow.hand} /> and `.joined`): the same five
    // stages, run by hand and then connected by gates.
    workflow: z.object({ hand: workLoop, drawbacks: iconItems, joined: workLoop }).optional(),
    // TikTok's One miss, and what's next (<MissNext {...frontmatter.next} />): a missed target and the roadmap's steps.
    // Microsoft AI's sneak peek (<LaunchClip {...frontmatter.launch} />): the film's copy. Nine scenes, in order:
    // projection, insights, new opportunity, Day 1 to Day 45 (shown at rest), customers; then the north star's:
    // the morning message, the call, the updates to approve, back in Pipeline.
    launch: z.object({
      header: z.string(), tag: z.string(),
      change: z.string(), // the Day 7 callout: what moved the numbers again
      intro: z.object({ title: z.string(), italic: z.string() }),
      scenes: z.array(z.object({ title: z.string(), italic: z.string() })).length(9),
      concept: z.object({ tag: z.string(), title: z.string(), italic: z.string() }),
      end: z.object({ title: z.string(), italic: z.string() }),
    }).optional(),
    next: z.object({
      kicker: z.string(),
      miss: z.object({ kicker: z.string(), label: z.string(), pre: z.string().optional(), actual: z.number().positive(), target: z.number().positive(), unit: z.string(), bars: z.tuple([z.string(), z.string()]) }),
      steps: z.array(z.object({ when: z.string(), title: z.string(), text: z.string() })).min(2),
    }).optional(),
    // "In the product" (<ProductTour groups={frontmatter.tour} />): one group per design move,
    // each with one to three product screenshots carrying one callout each.
    tour: tourGroups.optional(),
    // Where the product goes next, near the end: the same groups (Microsoft AI's Sales Intelligence, `workspace`).
    workspace: tourGroups.optional(),
    // The day around it, side by side (<Storyboard frames={frontmatter.day} />).
    day: z.array(still.extend({ kicker: z.string(), title: z.string(), text: z.string() })).min(2).max(3).optional(),
    // Or as tabs, each opening its demo; the still is for the text version (<DayTabs items={frontmatter.moments} />).
    moments: z.array(still.extend({ demo: z.enum(['before', 'during', 'after']), kicker: z.string(), title: z.string(), text: z.string() })).length(3).optional(),
    // Kept from the v1 case-study data; not in the brief's schema (see milestone 1 notes).
    product: z.string().optional(),
    team: z.string().optional(),
  }),
});

// One-minute versions: one MDX file per case study that has one, about five slides; its door opens this first.
const short = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/short' }),
  schema: z.object({
    slug: z.string(), // its case study's
    meta: z.string(), title: z.string(), summary: z.string(), role: z.string(),
    description: z.string().max(160),
    // the numbered reasons beside the product screen (<Notes />), matching its pins
    notes: z.array(z.object({ title: z.string(), text: z.string() })).max(3),
    // acting on it, side by side (<Storyboard />)
    steps: z.array(still.extend({ title: z.string(), text: z.string() })).min(2).max(3),
    // the closing list (<IconList />)
    next: iconItems,
  }).strict(),
});

// Site-wide copy (one entry): titles and the default share text and image.
const site = defineCollection({
  loader: file('src/content/site.yaml'),
  schema: z.object({
    id: z.literal('site'),
    name: z.string(),
    title: z.string(),
    jobTitle: z.string(),
    description: z.string().max(160),
    // Notes for AI agents at the top of /llms.txt.
    guide: z.array(z.string()).min(1),
    share: z.object({ src: z.string(), width: z.number().int(), height: z.number().int(), alt: z.string() }),
  }),
});

export const collections = { line, work, short, site };
