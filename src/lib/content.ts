import { getCollection } from 'astro:content';

export type Stop = Awaited<ReturnType<typeof getStops>>[number];

/** Case studies, in the order they appear on the line (present → past). */
export async function getWork() {
  return (await getCollection('work')).sort((a, b) => a.data.order - b.data.order);
}

/** One-minute versions, for the case studies that have one. */
export async function getShort() {
  return getCollection('short');
}

/**
 * Stops sorted left → right by world position. Fails the build if doors and
 * case studies drift apart (missing page, stray page, or mismatched `soon`).
 * A door's `href` opens the one-minute version if its case study has one, else the full one.
 */
export async function getStops() {
  const short = new Set((await getShort()).map((s) => s.data.slug));
  const stops = (await getCollection('line'))
    .map((e) => ({ ...e.data, href: e.data.slug && `/work/${e.data.slug}/${short.has(e.data.slug) ? 'short/' : ''}` }))
    .sort((a, b) => a.x - b.x);
  const work = new Map((await getWork()).map((w) => [w.data.slug, w.data]));
  const problems: string[] = [];
  const doors = stops.filter((s) => s.type === 'door');
  for (const d of doors) {
    const w = work.get(d.slug!);
    if (!w) problems.push(`door "${d.id}" points to missing case study "${d.slug}"`);
    else if (Boolean(w.soon) !== Boolean(d.soon)) problems.push(`"${d.slug}": soon differs between line.yaml and its MDX`);
  }
  for (const slug of work.keys()) {
    if (!doors.some((d) => d.slug === slug)) problems.push(`case study "${slug}" has no door on the line`);
  }
  for (const slug of short) {
    if (!work.has(slug)) problems.push(`one-minute version "${slug}" has no case study`);
  }
  const xs = stops.map((s) => s.x);
  if (new Set(xs).size !== xs.length) problems.push('two stops share the same x');
  if (problems.length) throw new Error(`Content check failed:\n- ${problems.join('\n- ')}`);
  return stops;
}

/** Index grouping: projects and contact only (chapters and personal stops are left to the line). */
export const INDEX_GROUPS: { heading: string; types: Stop['type'][] }[] = [
  { heading: 'Projects', types: ['door'] },
  { heading: 'Contact', types: ['contact'] },
];
