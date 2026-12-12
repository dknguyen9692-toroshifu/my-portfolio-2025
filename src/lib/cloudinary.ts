// Content stores canonical Cloudinary URLs (no transforms). Add them at render time.
const UPLOAD = '/upload/';

export function cld(src: string, opts: { width?: number } = {}): string {
  if (!src.includes(UPLOAD)) return src;
  const t = ['f_auto', 'q_auto', ...(opts.width ? [`w_${opts.width}`, 'c_limit'] : [])].join(',');
  return src.replace(UPLOAD, `${UPLOAD}${t}/`);
}

export function cldSrcset(src: string, widths: number[]): string {
  return widths.map((w) => `${cld(src, { width: w })} ${w}w`).join(', ');
}
