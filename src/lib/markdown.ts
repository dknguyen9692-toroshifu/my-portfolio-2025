// The text version of a case study (/work/<slug>.md), for AI agents and anyone who wants plain text.
// It is made from the same MDX body and frontmatter as the page, so the two can't drift: prose passes
// through, and each component becomes Markdown through `RENDER`. A component that isn't in `RENDER` or
// `DECORATIVE` fails the build, so nothing goes missing quietly when a case study gains a new one.
// No Astro imports, so tests/markdown.test.ts can run it directly.

type Props = Record<string, any>;
type Ctx = { url: (path: string) => string };

/** Pen drawings that only illustrate the text beside them. */
const DECORATIVE = new Set([
  'ComingSoon', 'OneCopilot', 'WorkSketch', 'ReuseSketch', 'StackSketch', 'PathSketch', 'GapSketch', 'LinkSketch', 'ShiftSketch', 'ReasonSketch', 'TeamSketch',
]);

const list = (items: string[]) => items.map((i) => `- ${i}`).join('\n');
const blocks = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n\n');
const number = (n: Props) => `${n.pre ?? ''}${n.to.toFixed(n.dec ?? 0)}${n.suf ?? ''}`;
const image = (s: Props, { url }: Ctx) => blocks([`![${s.alt}](${url(s.src)})`, s.caption && `*${s.caption}*`]);
const titled = (i: Props) => `**${i.title.replace(/\.$/, '')}.** ${i.text}`;
const dollars = (k: number) => (k < 0 ? `$${-k}K over` : `$${k}K`);

const RENDER: Record<string, (p: Props, ctx: Ctx) => string> = {
  Figure: image,
  Glance: (p) => blocks([
    list([...(p.story ?? []), ...p.rows].map(([k, v]: string[]) => `**${k}:** ${v}`)),
    p.stats.length > 0 && blocks([`**${p.statsTitle ?? 'Results'}**`, list(p.stats.map((s: Props) => `${number(s)} ${s.label}`))]),
  ]),
  Signals: (p) => list(p.items.map((s: Props) => `**${s.group}:** ${s.label}: ${s.value}${s.of ? ` ${s.of}` : ''}`)),
  Results: (p) => list(p.items.map((r: Props) => `**${number(r)} ${r.label}.**${r.detail ? ` ${r.detail}.` : ''}`)),
  Insights: (p, ctx) => blocks(p.items.map((i: Props) => blocks([`### ${i.title}`, i.text, `**${p.decisionLabel}:** ${i.decision}`, i.image && image(i.image, ctx)]))),
  IconList: (p) => p.groups
    ? blocks(p.groups.map((g: Props) => blocks([`### ${g.title}`, list(g.items.map(titled))])))
    : list(p.items.map(titled)),
  Principles: (p) => blocks([p.lead, list(p.items)]),
  PhaseLine: (p) => blocks([list(p.phases.items.map((x: Props) => `**${x.when}: ${x.title}.** ${x.text}`)), `Milestone: ${p.phases.milestone}`]),
  TrustMap: (p) => blocks([`**Surface:** ${p.surface}`, '**Substrate:**', list(p.layers.map(titled))]),
  PillarSketch: (p) => blocks([p.caption && `**${p.caption}**`, list(p.items.map((i: Props) => `**${i.name}:** ${i.says}`)), p.label]),
  MissNext: (p) => blocks([
    `**${p.miss.kicker}:** ${p.miss.label}, ${p.miss.pre ?? ''}${p.miss.actual} ${p.miss.unit} against a target of ${p.miss.target} ${p.miss.unit}`,
    `**${p.kicker}**`, list(p.steps.map((s: Props) => `**${s.when}: ${s.title}.** ${s.text}`)),
  ]),
  ThinkPath: (p) => list(p.steps.map((s: Props) => `**${s.q}** ${s.a}`)),
  MoneyFlow: (p) => list([
    `**${p.money.title}:** ${p.money.items.join(', ')}`, `**${p.seller.title}**`, `**${p.leaders.title}**`,
    `**${p.data.title}:** ${p.data.items.join(', ')}`, `**${p.next.title}**`,
  ]),
  ShipLine: (p) => blocks([`${p.label}: ${p.steps.map((s: string, i: number) => p.approvals[i - 1] ? `${s} (${p.approvals[i - 1]})` : s).join(' → ')}`, list(p.notes.map((n: Props) => `**${n.title}** ${n.text}`))]),
  WorkLoop: (p) => blocks([`**${p.tag}**`, `Inputs: ${p.inputs.join(', ')}`, list(p.stages.map((s: Props) => `**${s.name}:** ${s.full}`)), `**${p.base.name}:** ${p.base.items.join(', ')}`, p.handoff && blocks([`**${p.handoff.title}:**`, list(p.handoff.steps.map((s: Props) => `**${s.title}:** ${s.text}`))]), p.close]),
  PipeBar: (p) => p.label,
  PipeRollup: (p) => {
    const c = p.columns;
    const rows = p.rows.map((r: Props) => ({ ...r, projection: r.billed + r.projected + r.weighted }));
    const sum = (k: string) => rows.reduce((t: number, r: Props) => t + r[k], 0);
    const all = { name: p.total, ...Object.fromEntries(['billed', 'projected', 'weighted', 'projection', 'quota'].map((k) => [k, sum(k)])) };
    const row = (r: Props) => `| ${[r.name, ...[r.billed, r.projected, r.weighted, r.projection, r.quota - r.projection].map(dollars)].join(' | ')} |`;
    return blocks([p.label, `**${p.title}**`,
      [`| ${[p.seller, c.billed, c.projected, c.weighted, c.projection, c.gap].join(' | ')} |`, '| --- | --- | --- | --- | --- | --- |', ...[...rows, all].map(row)].join('\n')]);
  },
  // The film: what it shows, in words.
  LaunchClip: (p) => `*Film:* ${p.alt}`,
  Storyboard: (p, ctx) => blocks(p.frames.map((f: Props) => blocks([`### ${f.kicker}: ${f.title}`, f.text, image(f, ctx)]))),
  DayTabs: (p, ctx) => blocks(p.items.map((d: Props) => blocks([`### ${d.kicker}: ${d.title}`, d.text, image(d, ctx)]))),
  ProductTour: (p, ctx) => blocks(p.groups.map((g: Props) => blocks([
    `### ${g.kicker}: ${g.title}`, g.text, g.notes && list(g.notes.map(titled)), ...g.shots.map((s: Props) => image(s, ctx)),
  ]))),
  NetworkStory: (p) => story(p),
  CatalogStory: (p) => story(p),
};

const story = (p: Props) => blocks(p.steps.map((s: Props) => blocks([`### ${s.kicker}: ${s.title}`, s.text])));

/** Where the tag opening at `start` ends (just past its `/>`), minding strings and braces. */
function tagEnd(src: string, start: number) {
  let depth = 0;
  let quote = '';
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\' && depth) i++;
      else if (c === quote) quote = '';
    } else if (c === '"' || (depth && (c === "'" || c === '`'))) quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (!depth && c === '/' && src[i + 1] === '>') return i + 2;
  }
  throw new Error(`Text version: unclosed tag near "${src.slice(start, start + 40)}"`);
}

/** A tag's props: its JSX attributes as one object literal, evaluated with the case study's own data (build time only). */
function readProps(attrs: string, frontmatter: Props): Props {
  const parts: string[] = [];
  let i = 0;
  const braces = () => {
    // From `{` to its match, minding strings.
    let depth = 0;
    let quote = '';
    const from = i;
    for (; i < attrs.length; i++) {
      const c = attrs[i];
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) quote = '';
      } else if (c === '"' || c === "'" || c === '`') quote = c;
      else if (c === '{') depth++;
      else if (c === '}' && !--depth) return attrs.slice(from + 1, i++);
    }
    throw new Error(`Text version: unclosed { in "${attrs.slice(0, 40)}"`);
  };
  while (i < attrs.length) {
    if (/\s/.test(attrs[i])) { i++; continue; }
    if (attrs[i] === '{') { parts.push(braces()); continue; }
    const name = /^[\w-]+/.exec(attrs.slice(i))?.[0];
    if (!name) throw new Error(`Text version: can't read "${attrs.slice(i, i + 40)}"`);
    i += name.length;
    if (attrs[i] !== '=') { parts.push(`${JSON.stringify(name)}: true`); continue; }
    i++;
    if (attrs[i] === '{') parts.push(`${JSON.stringify(name)}: (${braces()})`);
    else {
      const end = attrs.indexOf('"', i + 1);
      parts.push(`${JSON.stringify(name)}: ${JSON.stringify(attrs.slice(i + 1, end))}`);
      i = end + 1;
    }
  }
  return new Function('frontmatter', `return ({ ${parts.join(', ')} })`)(frontmatter);
}

/** An MDX body as plain Markdown. `url` makes a site path absolute. */
export function bodyToMarkdown(body: string, frontmatter: Props, ctx: Ctx) {
  const src = body.replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  let out = '';
  let at = 0;
  for (const m of src.matchAll(/^<([A-Z]\w*)/gm)) {
    if (m.index < at) continue;
    out += src.slice(at, m.index);
    at = tagEnd(src, m.index);
    const name = m[1];
    if (DECORATIVE.has(name)) continue;
    if (!RENDER[name]) throw new Error(`Text version: <${name}> has no Markdown form. Add it to src/lib/markdown.ts.`);
    out += RENDER[name](readProps(src.slice(m.index + m[0].length, at - 2), frontmatter), ctx);
  }
  out += src.slice(at);
  return out
    // The page is a slide deck; its text version has no slides to point at.
    .replace(/ ?The next few slides [^.]*\./g, '')
    .replace(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)')
    .replace(/<cite>([\s\S]*?)<\/cite>/g, '— $1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
