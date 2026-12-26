"""게임에 쓰는 모든 그림을 assets/img에 만들고 규격을 검사한 뒤 모아보기를 그린다.

실행: python3 tools/art/build.py   → assets/img/**, tools/art/preview.png
"""
import json
from multiprocessing import get_context
from pathlib import Path
import numpy as np
from PIL import Image
import decor
import props as pr
import ui
from critters import CAST, MOODS

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'img'
LAYERS = ('cheese', 'lettuce', 'tomato', *pr.SAUCE)
BINS = ('bun_bottom', 'bun_top', 'patty_beef', 'cheese', 'lettuce', 'tomato')


def jobs():
    """이름 → (크기, 함수, 인자)"""
    j = {}
    for n in ('bun_bottom', 'bun_top'):
        for t in (False, True):
            j[f'ing/{n}' + '_toasted' * t] = ((48, 32), pr.piece, (n, t))
    for n in LAYERS:
        j[f'ing/{n}'] = ((48, 32), pr.piece, (n,))
    for c in pr.BEEF:
        j[f'patty/patty_beef_{c}'] = ((48, 32), pr.piece, ('patty_beef', False, c))
    for n in BINS:
        j[f'bin/{n}'] = ((40, 34), pr.bin_of, (n,))
    for n in pr.SAUCE:
        j[f'bin/{n}'] = ((24, 40), pr.bottle, (n,))
    for b in pr.RECIPE:
        for t in (False, True):
            j[f'burger/{b}' + '_toasted' * t] = ((64, 64), pr.burger, (b, t))
    j['side/cola'] = ((32, 32), pr.cup, ())
    j['ui/cup_empty'] = ((32, 32), pr.cup, (False,))
    j['ui/cup_full'] = ((32, 32), pr.cup, (True, False))
    for a in CAST:
        for m in MOODS:
            j[f'customer/{a}_{m}'] = ((64, 64), CAST[a], (m,))
    for n, s, f in (('grill', (112, 64), pr.grill), ('grill3', (134, 64), pr.grill3), ('toaster', (48, 48), pr.toaster), ('drink', (48, 64), pr.drink),
                    ('counter', (96, 32), pr.board), ('trash', (32, 34), pr.trash), ('truck', (96, 48), pr.truck)):
        j[f'station/{n}'] = (s, f, ())
    j['decor/decor_plant'] = ((24, 40), decor.decor_plant, ())
    j['decor/decor_sign'] = ((64, 24), decor.decor_sign, ())
    for n in ('heart', 'coin', 'star'):
        j[f'ui/{n}'] = ((16, 16), getattr(ui, n), ())
    j['ui/hand'] = ((32, 32), pr.hand, ())
    j['ui/button'] = ((24, 24), ui.button, ())
    for t in ('day', 'evening'):
        j[f'ui/panel_{t}'] = ((24, 24), ui.panel, (t,))
    return j


def run(item):
    name, (_, f, args) = item
    im = f(*args)
    p = OUT / f'{name}.png'
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p)


def check(j):
    """파일 이름·크기·투명도 검사. 어긋나면 멈춘다."""
    want = {n: s for n, (s, _, _) in j.items()} | {'bg/shop_day': (480, 270), 'bg/shop_evening': (480, 270)}
    have = {str(p.relative_to(OUT))[:-4] for p in OUT.rglob('*.png')}
    assert have == set(want), have ^ set(want)
    for n, s in want.items():
        im = Image.open(OUT / f'{n}.png')
        assert im.size == s and im.mode == 'RGBA', (n, im.size, im.mode)
        a = np.array(im)[..., 3]
        assert set(np.unique(a)) <= {0, 255} and a.any(), n
        assert n.startswith('bg/') or not a.all(), n
    print(len(want), '개 그림 규격 일치')


def sheet(j):
    """모아보기."""
    rows, W = [], 640
    for g in ('customer', 'burger', 'ing', 'patty', 'bin', 'side', 'station', 'decor', 'ui'):
        names = [n for n in j if n.startswith(g + '/')]
        rows.append([Image.open(OUT / f'{n}.png') for n in names])
    pos, y = [], 6
    for r in rows:
        x, h = 6, 0
        for im in r:
            if x + im.width + 6 > W:
                x, y, h = 6, y + h + 6, 0
            pos.append((im, x, y))
            x, h = x + im.width + 6, max(h, im.height)
        y += h + 12
    s = Image.new('RGBA', (W, y + 180 + 6), '#8fb8b0')
    for im, x, yy in pos:
        s.alpha_composite(im, (x, yy))
    for i, t in enumerate(('day', 'evening')):
        s.alpha_composite(Image.open(OUT / f'bg/shop_{t}.png').resize((311, 175), Image.LANCZOS), (6 + i * 317, y))
    s.resize((W * 2, s.height * 2), Image.NEAREST).save(HERE / 'preview.png')


def main():
    import mockup
    j = jobs()
    with get_context('fork').Pool() as pool:
        pool.map(run, j.items(), 4)
    (OUT / 'bg').mkdir(exist_ok=True)
    for t in ('day', 'evening'):
        mockup.soft_light(mockup.scene(t), t).save(OUT / f'bg/shop_{t}.png')
    (OUT / 'ing/offsets.json').write_text(json.dumps(pr.OFFSETS, indent=2) + '\n')
    check(j)
    sheet(j)
    for t in mockup.NAMES:
        mockup.draw(t)


if __name__ == '__main__':
    main()
