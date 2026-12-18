import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Door preview thumbnails (BUILD_BRIEF.md §10d), drawn in src/line/draw/thumbs.ts.
export const THUMBS = ['chat', 'containers', 'network', 'sketch'] as const;

const STOP_TYPES = [
  'start', 'era', 'door', 'home', 'float', 'office', 'gate', 'desk', 'books', 'plane', 'end', 'contact',
] as const;

// The Line: one entry per stop. Order on the line comes from `x` (see src/lib/content.ts).
const line = defineCollection({
  loader: file('src/content/line.yaml'),
  schema: z
    .object({
      id: z.string(),
      type: z.enum(STOP_TYPES),
      x: z.number().int().nonnegative(),
      title: z.string(),
      meta: z.string().optional(),
      story: z.string().optional(),
      story2: z.string().optional(),
      // float only: finding it brings in the bride and puts the walking figure in a tuxedo nearby
      wedding: z.boolean().optional(),
      slug: z.string().optional(),
      soon: z.boolean().optional(),
      // door only: which line drawing fills its preview card
      thumb: z.enum(THUMBS).optional(),
      // start only (headline: *word* marks the highlighted word)
      headline: z.string().optional(),
      tagline: z.string().optional(),
      prompt: z.string().optional(),
      // contact only
      link: z.object({ label: z.string(), href: z.url() }).optional(),
    })
    .superRefine((s, ctx) => {
      const issue = (message: string) => ctx.addIssue({ code: 'custom', message: `${s.id}: ${message}` });
      if (s.type === 'door' && !s.slug) issue('doors need a slug');
      if (s.type === 'door' && !s.thumb) issue('doors need a thumb');
      if (s.type !== 'door' && (s.slug || s.soon || s.thumb)) issue('only doors take slug/soon/thumb');
      if (s.type === 'start' && (!s.headline || !s.tagline || !s.prompt)) issue('start needs headline, tagline and prompt');
      if (s.headline && (s.headline.match(/\*/g) ?? []).length % 2) issue('headline has an unclosed *');
      if (s.type === 'contact' && !s.link) issue('contact needs a link');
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

// A list item with a small drawing (IconList.astro); `icon` picks the drawing.
const iconItems = z.array(z.object({
  icon: z.enum(['forecast', 'risk', 'coach', 'review', 'hierarchy', 'decide', 'flow', 'agent', 'money', 'tools', 'link']), title: z.string(), text: z.string(),
})).min(1);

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
    soon: z.boolean().optional(),
    order: z.number().int(),
    // "At a glance" box (<Glance {...frontmatter.glance} />): label/value rows and count-up numbers.
    glance: z
      .object({
        rows: z.array(z.tuple([z.string(), z.string()])),
        statsTitle: z.string().optional(),
        stats: z.array(z.object({
          to: z.number(), from: z.number().optional(), dec: z.number().int().min(0).optional(),
          pre: z.string().optional(), suf: z.string().optional(), label: z.string(),
        })),
      })
      .optional(),
    // Signature story, five steps, text only (the diagram is drawn by the component): Salesforce's
    // <NetworkStory steps={frontmatter.story} /> (BUILD_BRIEF.md §10e) or Domino's <CatalogStory />.
    story: z.array(z.object({ kicker: z.string(), title: z.string(), text: z.string() })).length(5).optional(),
    // TikTok's Designing trust (<TrustMap {...frontmatter.trust} />): the surface, and the substrate's layers.
    trust: z.object({ surface: z.string(), layers: z.array(z.object({ title: z.string(), text: z.string() })) }).optional(),
    // TikTok's Fast first, then unified (<PhaseLine phases={frontmatter.phases} />): two phases and the milestone between them.
    phases: z.object({ milestone: z.string(), items: z.array(z.object({ when: z.string(), title: z.string(), text: z.string() })).length(2) }).optional(),
    // The places AI could help across a seller's journey (<JourneyMap places={frontmatter.places} />).
    places: z.array(z.object({ title: z.string(), text: z.string() })).optional(),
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
    // Microsoft AI's What leaders needed and the sellers' pains (<IconList items={…} />): each item with its drawing.
    leaders: iconItems.optional(),
    pains: iconItems.optional(),
    // Microsoft AI's The concept mocks (<ConceptMocks {...frontmatter.concepts} />): the real mocks, cycled in one frame.
    concepts: z.object({
      journey: z.string(),
      items: z.array(z.object({ src: z.string().startsWith('/'), height: z.number().int().positive(), name: z.string(), j: z.string(), alt: z.string() })).min(1),
    }).optional(),
    // Microsoft AI's From journeys to a shell (<IaMap {...frontmatter.ia} />): the concept mocks' shell and how its pages connect.
    ia: z.object({
      brand: z.string(), nav: z.string(), journey: z.string(),
      pages: z.object({ overview: z.object({ title: z.string(), q: z.string(), j: z.string() }), weekly: z.object({ title: z.string(), q: z.string(), j: z.string() }), customers: z.object({ title: z.string(), q: z.string(), j: z.string() }), create: z.object({ title: z.string(), q: z.string(), j: z.string() }), customer: z.object({ title: z.string(), q: z.string(), j: z.string() }), opportunity: z.object({ title: z.string(), q: z.string(), j: z.string() }) }),
      back: z.string(),
    }).optional(),
    // Microsoft AI's The bet (<MoneyFlow {...frontmatter.bet} />): money states → one projection → leaders, and the data that makes it a next move.
    bet: z.object({
      money: z.object({ title: z.string(), items: z.array(z.object({ label: z.string(), kind: z.enum(['billed', 'projected', 'weighted']) })).length(3) }),
      seller: z.object({ title: z.string(), text: z.string() }), leaders: z.object({ title: z.string(), text: z.string() }),
      data: z.object({ title: z.string(), items: z.array(z.string()).min(1) }), next: z.object({ title: z.string(), text: z.string() }),
    }).optional(),
    // Microsoft AI's Shipping with an AI agent (<HandoffMap {...frontmatter.handoff} />): the handoff folder, redrawn, and one paraphrased exchange.
    handoff: z.object({
      design: z.object({ title: z.string(), text: z.string() }), build: z.object({ title: z.string(), text: z.string() }),
      folder: z.string(), ownLabel: z.string(), writes: z.string(), returns: z.string(),
      files: z.array(z.object({ name: z.string(), text: z.string(), build: z.boolean().optional(), log: z.boolean().optional() })).min(1),
      exchange: z.object({ label: z.string(), q: z.object({ who: z.string(), text: z.string() }), a: z.object({ who: z.string(), text: z.string() }) }),
      guardrails: z.object({ title: z.string(), items: z.array(z.string()).min(1) }), version: z.string(),
    }).optional(),
    // Microsoft AI's The math, out in the open (<ModelSum {...frontmatter.model} />): four sums, in the order the bars expect.
    model: z.object({
      pre: z.string(), suf: z.string(), max: z.number().positive(), note: z.string(),
      rows: z.array(z.object({
        a: z.object({ label: z.string(), n: z.number() }), op: z.enum(['+', '−']),
        b: z.object({ label: z.string(), n: z.number() }), is: z.object({ label: z.string(), n: z.number() }),
      })).length(4),
    }).optional(),
    // Microsoft AI's four questions sellers ask, the CUJ whiteboard redrawn (<CujBoard {...frontmatter.cujs} />).
    cujs: z.object({
      labels: z.object({ decides: z.string(), soThat: z.string() }),
      items: z.array(z.object({ title: z.string(), decides: z.string(), soThat: z.string() })).length(4),
      loop: z.string(),
      layer: z.object({ title: z.string(), text: z.string(), items: z.array(z.string()).min(1) }),
    }).optional(),
    // Microsoft AI's lo-fi wireframes across the half (<LofiSheet items={frontmatter.lofi} />): Day 0, Halfway, towards the end.
    lofi: z.array(z.object({ when: z.string(), question: z.string(), idea: z.string(), alt: z.string() })).length(3).optional(),
    // TikTok's One miss, and what's next (<MissNext {...frontmatter.next} />): a missed target and the roadmap's steps.
    // Microsoft AI's sneak peek (<LaunchClip {...frontmatter.launch} />): the film's copy. Six scenes, in
    // order: projection, insights, new opportunity, Day 1 to Day 45 (shown at rest), customers, opportunity details.
    launch: z.object({
      header: z.string(), tag: z.string(),
      change: z.string(), // the Day 7 callout: what moved the numbers again
      intro: z.object({ title: z.string(), italic: z.string() }),
      scenes: z.array(z.object({
        title: z.string(), italic: z.string(),
      })).length(6),
      end: z.object({ title: z.string(), italic: z.string() }),
    }).optional(),
    next: z.object({
      kicker: z.string(),
      miss: z.object({ kicker: z.string(), label: z.string(), pre: z.string().optional(), actual: z.number().positive(), target: z.number().positive(), unit: z.string(), bars: z.tuple([z.string(), z.string()]) }),
      steps: z.array(z.object({ when: z.string(), title: z.string(), text: z.string() })).min(2),
    }).optional(),
    // "In the product" (<ProductTour groups={frontmatter.tour} />): one group per design move,
    // each with one to three product screenshots carrying one callout each.
    tour: z
      .array(z.object({
        kicker: z.string(),
        title: z.string(),
        text: z.string(),
        shots: z.array(z.object({
          src: z.union([z.url(), z.string().startsWith('/')]), alt: z.string(), caption: z.string(),
          width: z.number().int().positive(), height: z.number().int().positive(),
          // x, y: % of the image's width/height; r: % of its width; side: where the label sits.
          callout: z.object({
            x: z.number().min(0).max(100), y: z.number().min(0).max(100), r: z.number().positive().max(50),
            label: z.string(), side: z.enum(['tl', 'tr', 'bl', 'br']).optional(),
          }).optional(),
          // demo: a looping product demo instead of the screenshot: query (OverviewDemo.astro,
          // building a filter query), drill (DrillDemo.astro, from the network to one API's
          // callers), preview (PreviewDemo.astro, a chart opened in Metric preview) or spike
          // (SpikeDemo.astro, hovering a latency spike) or trace (TraceDemo.astro, from a failing trace
          // to its span, then the logs); for Domino, find, peek or create (FlowDemo.astro: filtering
          // the catalog, a quick view, creating an environment); for TikTok, ask, context or summarize (FlowDemo.astro:
          // SalesAlly in Chrome's side panel answering, taking an account's context, summarizing a card). A shot has a callout or a demo.
          demo: z.enum(['query', 'drill', 'preview', 'spike', 'trace', 'find', 'peek', 'create', 'ask', 'context', 'summarize']).optional(),
        }).refine((s) => !!s.callout !== !!s.demo, 'A tour shot needs a callout or a demo, not both.')).min(1).max(3),
      }))
      .optional(),
    // Kept from the v1 case-study data; not in the brief's schema (see milestone 1 notes).
    product: z.string().optional(),
    team: z.string().optional(),
  }),
});

// Site-wide copy (one entry): titles and the default share text and image.
const site = defineCollection({
  loader: file('src/content/site.yaml'),
  schema: z.object({
    id: z.literal('site'),
    name: z.string(),
    title: z.string(),
    description: z.string().max(160),
    share: z.object({ src: z.string(), width: z.number().int(), height: z.number().int(), alt: z.string() }),
  }),
});

export const collections = { line, work, site };
