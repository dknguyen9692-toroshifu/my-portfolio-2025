// Content stores canonical Cloudinary URLs (no transforms). Add them at render time.
const UPLOAD = '/upload/';

export function cld(src: string, opts: { width?: number } = {}): string {
  if (!src.includes(UPLOAD)) return src;
  const t = ['f_auto', 'q_auto', ...(opts.width ? [`w_${opts.width}`, 'c_limit'] : [])].join(',');
  return src.replace(UPLOAD, `${UPLOAD}${t}/`);
}

/** Images served from the site itself (public/) have one size: no srcset. */
export function cldSrcset(src: string, widths: number[]): string | undefined {
  if (!src.includes(UPLOAD)) return undefined;
  return widths.map((w) => `${cld(src, { width: w })} ${w}w`).join(', ');
}
