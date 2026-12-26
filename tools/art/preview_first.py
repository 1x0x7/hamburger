"""1차 확인용: 빵, 소고기 패티, 토끼를 만들고 모아보기를 그린다. 실행: python3 tools/art/preview_first.py"""
from pathlib import Path
from PIL import Image, ImageDraw
from animals import MOODS, rabbit
from food import COOK, LAYER_STEP, bun_bottom, bun_top, patty_beef_grill

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'img'


def save(px, name):
    f = OUT / f'{name}.png'
    f.parent.mkdir(parents=True, exist_ok=True)
    px.img().save(f)
    return px.img()


rows = [
    [save(bun_top(t), 'ing/bun_top' + s) for t, s in ((False, ''), (True, '_toasted'))]
    + [save(bun_bottom(t), 'ing/bun_bottom' + s) for t, s in ((False, ''), (True, '_toasted'))],
    [save(patty_beef_grill(c), f'patty/patty_beef_{c}') for c in COOK],
    [save(rabbit(m), f'customer/rabbit_{m}') for m in MOODS],
]
S, GAP = 5, 6
W = 4 * 48 + 5 * GAP
H = sum(r[0].height for r in rows) + GAP * 4
sheet = Image.new('RGBA', (W, H), '#cfe8d8')
y = GAP
for r in rows:
    x = GAP
    for im in r:
        sheet.alpha_composite(im, (x, y))
        x += 48 + GAP
    y += r[0].height + GAP
sheet.resize((W * S, H * S), Image.NEAREST).save(HERE / 'preview.png')
