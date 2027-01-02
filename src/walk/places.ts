// Where everything is on the painted walk. The pictures fix these positions: a building is painted
// at its x, so moving a place means repainting it (reference/paint/). Copy lives in line.yaml; this
// file only says how each stop's words sit over its place. Units: the painted stage is 1080 tall.
import ground from './data/ground.json' with { type: 'json' };

export type StopType =
  | 'start' | 'era' | 'door' | 'home' | 'float' | 'office' | 'gate'
  | 'desk' | 'books' | 'plane' | 'end' | 'contact';

/** The part of a line.yaml stop the walk needs. */
export interface Stop {
  id: string;
  type: StopType;
  x: number;
  title: string;
  meta?: string;
  story?: string;
  story2?: string;
  slug?: string;
  /** doors: where it leads (content.ts) */
  href?: string;
}

/** Where he starts, the last place he can stand, and how far the painting runs. */
export const START = 1250;
export const END = 19425;
export const LENGTH = 20250;

/** The painted places the drawing code lights up, moves or populates. */
export const AT = {
  HOME: 2190, FAMILY: 2022, STUDIO: 3190, COUNTER: 5120, OBSERVATORY: 6420, WEDDING: 8330, MAPLE: 8970, CABIN: 9720,
  CAMPUS: 14850, SEATTLE: 15950, VIETNAM: 18050, BRIDE: 8400, FLAG: 19340,
} as const;

/** The street in Saigon: where its traffic comes in and goes out, and how far down its two lanes are. */
export const STREET = { FROM: 17190, TO: 19110, FAR: 92, NEAR: 152 } as const;

/** Within MEET of the bride she throws her flowers, until he is AWAY from her. His clothes change with
 * the ground he covers, as he passes the tree on either side of the wedding: the green one before it
 * (into his tuxedo, ON) and the maple after it (out of it again, OFF). */
export const WED = { MEET: 90, AWAY: 600, ON: [7815, 8015], OFF: [8880, 9080] } as const;
/** How far he has changed into his tuxedo at x, 0 to 1. */
export const suitAt = (x: number) =>
  Math.min(clamp((x - WED.ON[0]) / (WED.ON[1] - WED.ON[0])), clamp((WED.OFF[1] - x) / (WED.OFF[1] - WED.OFF[0])));

export interface Place {
  /** The words show while he is within this of the stop's x: far enough to read them as he runs by. */
  reach: number;
  /** The words' last line sits this far down the stage. */
  y: number;
  /** Where the stop's dot is on the progress map, in %. */
  map: number;
  /** Doors: where the doorway is. */
  door?: number;
  /** On a short screen the words stand beside what's painted here, not over it. */
  beside?: boolean;
}

/** One per stop in line.yaml, by id. */
export const PLACES: Record<string, Place> = {
  start: { reach: 0, y: 0, map: 0 },
  now: { reach: 220, y: 600, map: 3.5 },
  family: { reach: 440, y: 480, map: 9.5 },
  'microsoft-ai': { reach: 440, y: 560, map: 18.5, door: 3193, beside: true },
  tiktok: { reach: 460, y: 585, map: 29, door: 5225, beside: true },
  domino: { reach: 460, y: 545, map: 37, door: 6420, beside: true },
  married: { reach: 440, y: 590, map: 43 },
  salesforce: { reach: 460, y: 510, map: 50, door: 9720, beside: true },
  oracle: { reach: 460, y: 545, map: 57 },
  'uw-graduate': { reach: 460, y: 530, map: 66 },
  'inside-sales': { reach: 460, y: 590, map: 74 },
  'uw-undergraduate': { reach: 460, y: 580, map: 81 },
  seattle: { reach: 440, y: 555, map: 88 },
  vietnam: { reach: 440, y: 600, map: 94 },
  contact: { reach: 440, y: 615, map: 100, beside: true },
};

export const placeOf = (id: string): Place => {
  const p = PLACES[id];
  if (!p) throw new Error(`The walk has nothing painted for the stop "${id}" (src/walk/places.ts)`);
  return p;
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const soft = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };

/** Height of the path at x: a value every 20 units. */
export function groundAt(x: number): number {
  const i = clamp(x / 20, 0, ground.length - 1.001);
  const k = Math.floor(i);
  return lerp(ground[k], ground[k + 1], i - k);
}

/** Where he stands for a stop: at a door, its doorway. */
export const standAt = (s: Stop): number => placeOf(s.id).door ?? s.x;

/** The progress map gives each stop its own room, so it isn't to scale: between two dots it is. */
const marks = (stops: Stop[]): [x: number, pct: number][] =>
  stops.map((s): [number, number] => [standAt(s), placeOf(s.id).map]).sort((a, b) => a[0] - b[0]);

function between(v: number, from: number[], to: number[]): number {
  let i = 1;
  while (i < from.length - 1 && v > from[i]) i++;
  return lerp(to[i - 1], to[i], clamp((v - from[i - 1]) / (from[i] - from[i - 1])));
}
export const toMap = (x: number, stops: Stop[]): number => {
  const m = marks(stops);
  return between(x, m.map((p) => p[0]), m.map((p) => p[1]));
};
export const fromMap = (pct: number, stops: Stop[]): number => {
  const m = marks(stops);
  return between(pct, m.map((p) => p[1]), m.map((p) => p[0]));
};
