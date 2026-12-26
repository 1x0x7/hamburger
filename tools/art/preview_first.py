"""화풍 확인용: 토끼, 호랑이(견본), 빵, 소고기 패티와 모아보기. 실행: python3 tools/art/preview_first.py"""
from pathlib import Path
from PIL import Image
from animals import MOODS, rabbit, tiger
from food import COOK, bun_bottom, bun_top, patty_beef_grill

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'img'


def save(px, name, root=OUT):
    f = root / f'{name}.png'
    f.parent.mkdir(parents=True, exist_ok=True)
    px.img().save(f)
    return px.img()


rows = [
    [save(rabbit(m), f'customer/rabbit_{m}') for m in MOODS],
    [save(tiger(m), f'tiger_{m}', HERE / 'sample') for m in MOODS],  # 계약에 없어 assets에 넣지 않음
    [save(f(t), n + s) for f, n in ((bun_top, 'ing/bun_top'), (bun_bottom, 'ing/bun_bottom'))
     for t, s in ((False, ''), (True, '_toasted'))],
    [save(patty_beef_grill(c), f'patty/patty_beef_{c}') for c in COOK],
]
S, GAP = 5, 6
W = 4 * 48 + 5 * GAP
H = sum(r[0].height + GAP for r in rows) + GAP
sheet = Image.new('RGBA', (W, H), '#f3ead9')
y = GAP
for r in rows:
    for i, im in enumerate(r):
        sheet.alpha_composite(im, (GAP + i * (48 + GAP), y))
    y += r[0].height + GAP
sheet.resize((W * S, H * S), Image.NEAREST).save(HERE / 'preview.png')
