// World layout derived from the stops in src/content/line.yaml (prototype positions).

export type StopType =
  | 'start' | 'era' | 'door' | 'home' | 'float' | 'office' | 'gate'
  | 'desk' | 'books' | 'plane' | 'end' | 'contact';

/** The subset of a line.yaml stop the canvas needs. Passed in from the page as JSON. */
export interface LineStop {
  id: string;
  type: StopType;
  x: number;
  title: string;
  meta?: string;
  story?: string;
  story2?: string;
  /** Float only: finding it brings in the bride and puts the figure in a tuxedo nearby. */
  wedding?: boolean;
  slug?: string;
  soon?: boolean;
  /** Door only: the preview card's line drawing (BUILD_BRIEF.md §10d). */
  thumb?: 'chat' | 'containers' | 'network' | 'sketch';
  /** Start only. `*word*` marks the highlighted word. */
  headline?: string;
  tagline?: string;
  prompt?: string;
  /** Contact only: LinkedIn and the résumé. */
  links?: { label: string; href: string }[];
}

/** Headline without its `*` markers, for text that isn't drawn (screen readers, lists). */
export const plain = (s?: string) => s?.replace(/\*/g, '');

export interface World {
  stops: LineStop[];
  /** World x of every door, for head turns and (milestone 4) entering. */
  doors: LineStop[];
  /** Hidden moments, found by jumping into them. */
  floats: LineStop[];
  /** Leftmost / rightmost position the figure can stand. */
  minX: number;
  maxX: number;
  /** Where the drawn line stops, past the last place he can stand. */
  lineEnd: number;
  /** Total drawn length (progress map scale, camera clamp). */
  len: number;
  /** The UW archway: where the line changes (milestone 5). */
  gate: number;
  /** "Vietnam": the end of the timeline. */
  tlEnd: number;
  contactX: number;
}

const MINX = 40;
/** How close (px) the figure must be to a door to enter it. */
export const DOOR_REACH = 34;

/** The door the figure is standing at, if any. */
export function doorAt(world: World, x: number): LineStop | undefined {
  return world.doors.find((d) => Math.abs(d.x - x) < DOOR_REACH);
}

function xOf(stops: LineStop[], type: StopType): number {
  const s = stops.find((o) => o.type === type);
  if (!s) throw new Error(`The Line needs a "${type}" stop`);
  return s.x;
}

export function createWorld(input: LineStop[]): World {
  const stops = [...input].sort((a, b) => a.x - b.x);
  const contactX = xOf(stops, 'contact');
  // he stops by the flag, short of his family on its far side; the line runs on under them
  const maxX = contactX + 22;
  const lineEnd = contactX + 124;
  return {
    stops,
    doors: stops.filter((s) => s.type === 'door'),
    floats: stops.filter((s) => s.type === 'float'),
    minX: MINX,
    maxX,
    lineEnd,
    len: lineEnd + 100,
    gate: xOf(stops, 'gate'),
    tlEnd: xOf(stops, 'end'),
    contactX,
  };
}
