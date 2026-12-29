"""Tears and layers the characters' poses into paper (chigiri-e): every part is its own flat sheet with a torn edge, a pale
lip where the paper splits, and a small shadow on the sheet below, like the line's hills and doors (src/line/paper.ts).
render.mjs calls it; it needs Python 3 with numpy and Pillow (python3 -m pip install numpy pillow).

torn.py <folder of poses>: reads names.json and <pose>-0.png (flat colour), <pose>-1.png (depth and sheet) at 12 px to a world
px; writes cast.webp, cast-past.webp, khiem-paper.webp, cast-walk.webp and atlas.json there."""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageFilter

K, OUT = 12, 4  # px to a world px: as modelled, and in the sheets (K in src/line/cast.ts)

# the paper: the palette's film-like tones
PAPER = {
    'skin': (.90, .70, .56), 'cheek': (.86, .49, .40), 'hair': (.255, .24, .245), 'line': (.165, .13, .125), 'ink': (.10, .105, .115),
    'lip': (.72, .30, .22), 'sweater': (.36, .46, .52), 'cuff': (.29, .385, .44), 'trousers': (.71, .655, .56), 'shoe': (.90, .87, .80),
    'scarf': (.74, .31, .21), 'coat': (.78, .43, .22), 'sable': (.33, .24, .205), 'cream': (.91, .875, .80), 'ear': (.85, .56, .47),
    'gold': (.79, .61, .33), 'sage': (.47, .56, .45), 'white': (.92, .90, .85), 'veil': (.80, .80, .77), 'denim': (.29, .38, .48),
    'boot': (.39, .27, .19), 'steel': (.45, .48, .50), 'wood': (.66, .49, .32), 'leaf': (.43, .52, .38), 'suit': (.265, .285, .325),
    'suit2': (.215, .23, .265), 'polish': (.17, .175, .19), 'hoodie': (.62, .62, .60), 'hoodie2': (.53, .53, .52), 'shirt': (.76, .80, .82),
    'charcoal': (.31, .335, .375), 'gown': (.41, .33, .51), 'board': (.47, .385, .57),
}
# which paper each material of the model (the put() numbers in characters.html) is cut from
BASE = {0: 'skin', 1: 'sweater', 2: 'trousers', 3: 'shoe', 4: 'scarf', 5: 'ink', 6: 'cuff', 7: 'hair', 8: 'cheek', 16: 'gold', 17: 'gold',
        18: 'sage', 19: 'white', 20: 'leaf', 21: 'gown'}
WHO = {
    'w': {1: 'sage', 2: 'denim', 3: 'boot', 19: 'wood', 20: 'steel'}, 'c': {8: 'ear'},
    't': {1: 'suit', 2: 'suit', 3: 'polish', 6: 'suit2'}, 's': {1: 'hoodie', 2: 'denim', 6: 'hoodie2'},
    'r': {1: 'shirt', 2: 'charcoal', 3: 'boot', 6: 'shirt'}, 'g': {2: 'charcoal', 3: 'boot'},
}
CLEAN = ('ink', 'line', 'lip')  # small dark strokes are cut, not torn, so faces stay readable
# nudges in depth, so what lies on a sheet is laid after it
BIAS = {'line': -.20, 'ink': -.10, 'lip': -.10, 'scarf': -.04, 'hair': -.03, 'cheek': -.03, 'ear': -.03, 'gold': -.02, 'cuff': -.01}


def blur(a, r):
    """Close to a Gaussian: three box passes each way."""
    n = max(1, int(r))
    k = 2 * n + 1
    out = np.pad(a.astype('f4'), n * 3, mode='edge')
    for ax in (0, 1):
        for _ in range(3):
            c = np.cumsum(out, axis=ax, dtype='f8')
            c = np.concatenate([np.zeros_like(np.take(c, [0], axis=ax)), c], axis=ax)
            size = c.shape[ax]
            out = (np.take(c, range(k, size), axis=ax) - np.take(c, range(0, size - k), axis=ax)) / k
    return out.astype('f4')


def dilate(m, r):
    im = Image.fromarray((m * 255).astype('u1'))
    while r > 0:
        q = min(r, 3)
        im = im.filter(ImageFilter.MaxFilter(2 * q + 1))
        r -= q
    return np.asarray(im) / 255.


NOISE = {}


def noise(kind, y, x, h, w):
    """Paper grain that travels with its sheet: (y, x) is the sheet's middle, so a tear stays put as a limb swings."""
    if not NOISE:
        g = np.random.default_rng(3).normal(size=(2700, 2200)).astype('f4')
        for name, r in (('fine', 1), ('fibre', 2), ('mid', 4), ('big', 9)):
            b = blur(g, r)
            NOISE[name] = np.clip(b / b.std(), -2, 2)  # no stray holes in the middle of a sheet
    n = NOISE[kind]
    return n[1300 - y:1300 - y + h, 1050 - x:1050 - x + w]


def sheets(name, colour, on, m, part):
    """The pose as pieces of paper: {(paper, id): mask}."""
    who = 'gc' if name == 'gc' else name[0]
    cut = {**BASE, **WHO.get(who[0], {})}
    if name in ('b0', 'b1', 'b2', 'bq'):
        cut[20] = 'leaf'
    out = {}

    def add(paper, i, mask):
        key = (paper, round(float(i), 1))
        out[key] = out.get(key, False) | mask

    lum = colour.mean(-1)
    for k in np.unique(m[on]):
        for p in np.unique(part[m == k]):
            r = (m == k) & (part == p)
            i = k + p * .1
            if 10 <= k <= 15:  # a corgi: its markings are separate sheets
                area = np.maximum(blur(r, 4), .01)
                cream = r & (blur(r & (lum > .68) & (colour[..., 0] - colour[..., 2] < .30), 4) / area > .5)
                rest = r & ~cream
                add('cream', i, cream)
                if name.startswith('c2'):
                    dark = rest & (blur(rest & (lum < .44), 9) / np.maximum(blur(rest, 9), .01) > .42)
                    add('sable', i, dark)
                    rest = rest & ~dark
                add('coat', i, rest)
            elif who == 't' and k == 1 and p == 0:
                add('white', 19, r & (lum > .5))
                add('suit', i, r & (lum <= .5))
            elif who in ('p', 'b') and k == 4 and name != 'bq':
                add('lip', i, r)
            elif who == 'b' and k == 19 and p == 2:
                add('veil', i, r)
            elif name == 'gc' and p == 2:
                add('board', i, r)
            else:
                add(cut.get(int(k), 'white'), i, r)
    # brows and smiles are the hair's material: pull the thin strokes out as drawn lines
    for key in [k for k in out if k[0] == 'hair']:
        mask = out[key]
        fat = mask & (dilate(1 - dilate(1 - mask.astype('f4'), 6), 9) > .5)
        add('line', 5.5, mask & ~fat)
        out[key] = fat
    return {k: v for k, v in out.items() if v.sum() > 60}


def torn(folder, name):
    a, b = (np.asarray(Image.open(f'{folder}/{name}-{i}.png').convert('RGBA')).astype('f4') / 255 for i in (0, 1))
    on = a[..., 3] > .5
    q = np.rint(b[..., 1] * 250) / 10
    m = np.where(on, np.floor(q + .55), -1)
    part = np.where(on, np.rint((q - m) * 10), 0)
    h, w = on.shape
    pieces = sheets(name, a[..., :3], on, m, part)
    order = sorted(pieces, key=lambda k: -(np.median(b[..., 0][pieces[k]]) + BIAS.get(k[0], 0)))
    col, alpha = np.zeros((h, w, 3)), np.zeros((h, w), bool)
    for i, key in enumerate(order):
        paper, mask = key[0], pieces[key]
        ys, xs = np.nonzero(mask)
        y0, x0 = max(0, ys.min() - 48), max(0, xs.min() - 48)
        at = np.s_[y0:ys.max() + 48, x0:xs.max() + 48]  # work on the part of the frame it covers
        mask = mask[at]
        g = {k: noise(k, int(ys.mean()), int(xs.mean()), h, w)[at] for k in ('fine', 'fibre', 'mid', 'big')}
        tint = np.array(PAPER[paper])
        if paper in CLEAN:
            lip = body = blur(dilate(mask.astype('f4'), 1), 1) > .5
        else:
            small = paper == 'cheek' or mask.sum() < 2500
            above = np.zeros(mask.shape, bool)
            for k in order[i + 1:]:
                above |= pieces[k][at]
            whole = mask | ((dilate(mask.astype('f4'), 9 if small else 21) > .5) & above)  # it carries on under what covers it
            tear = (.05 if small else .13) * (g['mid'] * .6 + g['fine'] * .25)
            soft = whole.astype('f4')
            lip = (blur(soft, 2 if small else 5) + tear > .5) & (dilate(soft, 6) > .5)
            body = lip & (blur(soft, 3 if small else 7) + tear * 1.3 > (.56 if small else .62))
            if key[1] % 1 > .15 and key[1] % 1 < .25 and paper in ('trousers', 'suit', 'denim', 'charcoal'):
                tint = tint * .88  # the far leg
        shadow = np.roll(blur(lip, 6), (9, 2), (0, 1)) * .42 * ~lip
        under = col[at] * (1 - shadow * alpha[at])[..., None]
        if paper == 'hair':
            tint = tint * {2: .74, 3: 1.14, 4: 1.14}.get(round(key[1] % 1 * 10), 1)  # the back is darker, locks and quiff lighter
        ink = tint * (1 + g['fibre'] * .022 + g['big'] * .018)[..., None]
        pale = np.clip(tint * .45 + .52, 0, 1) * (1 + g['fine'] * .05)[..., None]
        col[at] = np.where(body[..., None], ink, np.where(lip[..., None], pale, under))
        alpha[at] |= lip
    f = K // OUT if name != 'ball' else 2
    al = alpha.astype('f4')
    # the whole figure's shadow on the page, as PAPER.DROP and BLUR cast it for the scenery
    cast = np.roll(blur(al, 8), 19, 0) * .4 * (1 - al)
    cast[:24] = 0
    full = al + cast
    col = np.divide(col * al[..., None], full[..., None], out=np.zeros_like(col), where=full[..., None] > 0)
    al = full.astype('f4')
    small = lambda x: x.reshape(h // f, f, w // f, f, -1).mean((1, 3))
    c, q = small(col * al[..., None]), small(al)
    return np.concatenate([np.clip(np.divide(c, q, out=np.zeros_like(c), where=q > 0), 0, 1), q], -1), (np.dstack([col, al]))


def job(args):
    folder, name, box = args
    im, big = torn(folder, name)
    Image.fromarray((im * 255 + .5).astype('u1'), 'RGBA').save(f'{folder}/{name}.png')
    if name in ('mw0', 'ball', 'c1t0', 'c2t1', 'm2'):
        Image.fromarray((np.clip(big, 0, 1) * 255 + .5).astype('u1'), 'RGBA').save(f'{folder}/{name}-big.png')


def still(folder, box, k, *poses):
    """One picture of several poses: box and each (pose, its box, x, y, scale) in world px."""
    im = Image.new('RGBA', (box[2] * k, box[3] * k))
    for name, b, x, y, s in poses:
        p = Image.open(f'{folder}/{name}-big.png').resize((round(b[2] * k * s), round(b[3] * k * s)), Image.LANCZOS)
        im.alpha_composite(p, (round((x + b[0] * s - box[0]) * k), round((box[1] + box[3] - y - (b[1] + b[3]) * s) * k)))
    return im


def main(folder):
    names = json.load(open(f'{folder}/names.json'))
    boxes = {n: b for s in names.values() for n, b in s.items()}
    with ProcessPoolExecutor(max(2, (os.cpu_count() or 4) - 3)) as ex:
        list(ex.map(job, [(folder, n, b) for n, b in boxes.items()]))
    atlas = {}
    for sheet in ('cast', 'cast-past'):
        x = y = row = 0
        at = {}
        for n, b in names[sheet].items():
            w, h = b[2] * OUT + 2, b[3] * OUT + 2
            if x + w > 2048:
                x, y, row = 0, y + row, 0
            at[n] = [x, y]
            x, row = x + w, max(row, h)
        im = Image.new('RGBA', (2048, y + row))
        for n, p in at.items():
            im.paste(Image.open(f'{folder}/{n}.png'), tuple(p))
        im.save(f'{folder}/{sheet}.webp', quality=84, method=6)
        atlas[sheet] = at
    json.dump(atlas, open(f'{folder}/atlas.json', 'w'), separators=(',', ':'))
    still(folder, [-32, -6, 92, 96], 5, ('mw0', boxes['mw0'], 0, 0, 1), ('ball', boxes['ball'], 48, 0, 1)).save(f'{folder}/khiem-paper.webp', quality=88)
    still(folder, [-120, -6, 160, 94], 4, ('c1t0', boxes['c1t0'], -94, 0, .86), ('c2t1', boxes['c2t1'], -52, 0, .86), ('m2', boxes['m2'], 0, 0, 1)).save(f'{folder}/cast-walk.webp', quality=90)


if __name__ == '__main__':
    main(sys.argv[1])
