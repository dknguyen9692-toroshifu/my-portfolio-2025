# The paintings

Every picture in `public/walk/` is painted by the Python scripts here (3.12+, numpy, Pillow), run from this
folder: each builds a reference picture, then lays brush strokes over it (`kit.py`). They also write
where the path is and where each figure sits on its sheet, into `src/walk/data/`.

| Script | Paints |
| --- | --- |
| `far.py`, `near.py` | dawn's sky and mountains; the path with the studio and the house |
| `valley.py`, `night.py` | the city at night; the path with the counter and the observatory |
| `sound.py`, `dusk.py` | evening on the sound; the path with the wedding, the maple and the signal cabin |
| `rain.py`, `seattle.py` | the rainy lake; the path through Oracle, the campus and arrival |
| `hills.py`, `home.py` | the terraces; the path home, and (`home.py paper`) the bare paper at the end |
| `people.py`, `tux.py`, `wet.py`, `viet.py`, `extras.py` | everyone: walking, at the wedding, in the rain, in Vietnam; sitting, and the rings |
| `cover.py`, `rooms.py counter\|observatory\|cabin` | the rooms behind the doors, for the case studies' title slides |
| `peek.py strip` | the strip of sky over the Quick menu |
| `cards.mjs` | the share cards and the 404 picture, photographed from the running site |

The paths join end to end, so repaint them in order. `data/` keeps the ground each one starts from. `out/` is for proofs (not kept).
