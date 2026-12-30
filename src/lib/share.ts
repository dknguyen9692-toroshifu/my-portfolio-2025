import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** A share card's path with a fingerprint of the picture (`?v=…`). Apps keep a card by its address, so a
 * repainted card needs a new one or they go on showing the old picture. Fails the build if it's missing. */
export const shareCard = (src: string): string =>
  `${src}?v=${createHash('sha256').update(readFileSync(join(process.cwd(), 'public', src))).digest('hex').slice(0, 8)}`;
