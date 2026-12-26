"""화풍 확인용 견본과 모아보기. 실행: python3 tools/art/preview_first.py"""
from pathlib import Path
from PIL import Image
from animals import ANIMALS, MOODS, tiger
from food import COOK, bun_bottom, bun_top, patty_beef_grill

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'img'


def save(px, name):
    f = OUT / f'{name}.png'
    f.parent.mkdir(parents=True, exist_ok=True)
    px.img().save(f)
    return px.img()


rows = [
    [save(ANIMALS[a]('wait'), f'customer/{a}_wait') for a in ('cat', 'dog', 'tiger', 'sheep', 'hamster')],
    [save(tiger(m), f'customer/tiger_{m}') for m in MOODS],
    [save(f(t), n + s) for f, n in ((bun_top, 'ing/bun_top'), (bun_bottom, 'ing/bun_bottom'))
     for t, s in ((False, ''), (True, '_toasted'))],
    [save(patty_beef_grill(c), f'patty/patty_beef_{c}') for c in COOK],
]
S, GAP = 4, 6
W = 5 * 64 + 6 * GAP
H = sum(r[0].height + GAP for r in rows) + GAP
sheet = Image.new('RGBA', (W, H), '#b9d9cf')
y = GAP
for r in rows:
    w = r[0].width
    x = (W - len(r) * (w + GAP) + GAP) // 2
    for im in r:
        sheet.alpha_composite(im, (x, y))
        x += w + GAP
    y += r[0].height + GAP
sheet.resize((W * S, H * S), Image.NEAREST).save(HERE / 'preview.png')
