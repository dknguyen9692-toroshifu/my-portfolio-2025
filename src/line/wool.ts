// The crochet characters: Khiem (and his younger selves), his partner and baby, the bride, the corgis and the worker by the unfinished door are pictures of
// wool dolls, one per pose, packed into two sheets (modelled and rendered by reference/wool/). Frames
// face right and are mirrored to face left. Drawing only: the physics knows nothing about them.
import atlas from './wool-atlas.json';

/** Sheet px per world px. */
const K = 4;
/** Each kind's frame, world px: [left, bottom, width, height] around the point it stands on. */
const BOX: Record<string, number[]> = {
  m: [-30, -5, 60, 94], t: [-30, -5, 60, 94], c: [-26, -4, 52, 40],
  s: [-30, -4, 60, 92], r: [-20, -4, 68, 90], g: [-30, -4, 62, 94], gc: [-20, -16, 40, 26],
  p: [-30, -4, 60, 82], b: [-30, -4, 60, 82], bq: [-9, -9, 18, 18], w: [-22, -4, 68, 78],
};
/** The past's sheet (tuxedo, bride, grad student, sales rep, graduate) is fetched this long after the first one, in ms. */
const PAST_DELAY = 1500;

const sheets = new Map<string, HTMLImageElement>();
function load(name: keyof typeof atlas, then?: () => void): void {
  const img = new Image();
  img.src = `/line/${name}.webp`;
  // decoded first, so the first draw doesn't stall a frame
  img.decode().then(() => { for (const f of Object.keys(atlas[name])) sheets.set(f, img); then?.(); }, () => {});
}
if (typeof document !== 'undefined') load('wool', () => setTimeout(load, PAST_DELAY, 'wool-past'));
const at: Record<string, number[]> = { ...atlas.wool, ...atlas['wool-past'] };

export interface Pose {
  /** Mirror it to face left. */
  flip?: boolean;
  /** Radians, about the feet. */
  rot?: number;
  scale?: number;
  /** Stretch upward (1 = none); the width gives way to it. */
  tall?: number;
  /** Its soft shadow on the line, 0..1; `drop` is how far below its feet the line is. */
  shadow?: number;
  drop?: number;
}

/** Draw a frame standing at (x, y). Nothing until its sheet has loaded; true once it has. */
export function wool(ctx: CanvasRenderingContext2D, frame: string, x: number, y: number, p: Pose = {}): boolean {
  const img = sheets.get(frame);
  if (!img) return false;
  const [l, b, w, h] = BOX[frame] ?? BOX[frame[0]];
  const { flip, rot = 0, scale = 1, tall = 1, shadow = 1, drop = 0 } = p;
  ctx.save();
  ctx.shadowColor = 'transparent';
  if (shadow > 0) {
    ctx.save();
    ctx.translate(x, y + drop + 1);
    ctx.scale(w * 0.36 * scale, 3.4);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(0, 0, 0, ${0.42 * shadow})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale((flip ? -scale : scale) * (2 - tall), scale * tall);
  const [sx, sy] = at[frame];
  ctx.drawImage(img, sx, sy, w * K, h * K, l, -(b + h), w, h);
  ctx.restore();
  return true;
}
