"""480×270 전체 화면 목업. 화면에 쓴 그림은 assets/img에도 저장한다. 실행: python3 tools/art/mockup.py"""
from pathlib import Path
import numpy as np
from PIL import Image
import kitchen as kt
from animals import ANIMALS, MOODS
from food import COOK, LAYER_STEP, RECIPE, burger, ingredient, patty_beef_grill
from px import Px

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'assets' / 'img'
FONT = {'0': '.##.#..##..##..##..#.##.', '1': '..#..##...#...#...#..###', '2': '.##.#..#...#..#..#..####', '3': '###....#.##....##..#.##.',
        '4': '#..##..##..#####...#...#', '5': '#####...###....##..#.##.', '6': '.##.#...###.#..##..#.##.', '7': '####...#..#..#...#...#..',
        '8': '.##.#..#.##.#..##..#.##.', '9': '.##.#..##..#.###...#.##.', ':': '.....#...#.......#...#..', ',': '.................#...#..',
        'D': '###.#..##..##..##..####.', 'A': '.##.#..##..######..##..#', 'Y': '#..##..#.##...#...#...#.', ' ': '.' * 24, '+': '.....#..###..#..........'}


def save(px, name):
    f = OUT / f'{name}.png'
    f.parent.mkdir(parents=True, exist_ok=True)
    px.img().save(f)
    return px.img()


def nine(im, w, h, b=8):
    """9-slice 늘리기."""
    out = Image.new('RGBA', (w, h))
    s = im.width
    xs = ((0, b, 0, b), (b, s - b, b, w - b), (s - b, s, w - b, w))
    ys = ((0, b, 0, b), (b, s - b, b, h - b), (s - b, s, h - b, h))
    for a, c, x0, x1 in xs:
        for d, e, y0, y1 in ys:
            if x1 > x0 and y1 > y0:
                out.paste(im.crop((a, d, c, e)).resize((x1 - x0, y1 - y0), Image.NEAREST), (x0, y0))
    return out


def text(scr, x, y, s, c='#3a1a1c'):
    for ch in s:
        for i, v in enumerate(FONT[ch]):
            if v == '#':
                scr.putpixel((x + i % 4, y + i // 4), (*[int(c[k:k + 2], 16) for k in (1, 3, 5)], 255))
        x += 3 if ch in ':,' else 5


def tint(im, c, k):
    a = np.array(im).astype(float)
    a[..., :3] *= (1 - k) + np.array(c) / 255 * k  # 곱하기: 검정은 검정으로
    return Image.fromarray(a.astype(np.uint8))


def shadow(scr, x, y, rx, ry, k=110):
    im = Image.new('RGBA', scr.size)
    yy, xx = np.mgrid[0:scr.height, 0:scr.width]
    a = np.array(im)
    a[(((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2) <= 1] = (20, 8, 30, k)
    scr.alpha_composite(Image.fromarray(a))


def main():
    scr = save(kt.shop(), 'bg/shop').copy()
    pn, bt = save(kt.panel(), 'ui/panel'), save(kt.button(), 'ui/button')
    st = {n: save(f(), f'station/{n}') for n, f in
          (('grill', kt.grill), ('toaster', kt.toaster), ('drink', kt.drink), ('counter', kt.board), ('trash', kt.trash))}
    ic = {n: save(getattr(kt, n)(), f'ui/{n}') for n in ('heart', 'coin', 'star')}
    cup = save(kt.cup('full'), 'ui/cup_full')
    save(kt.cup('empty'), 'ui/cup_empty')
    names = ['bun_top', 'bun_bottom', 'cheese', 'lettuce', 'tomato', 'sauce_ketchup', 'sauce_mayo', 'sauce_bulgogi']
    ing = {n: save(ingredient(n), f'ing/{n}') for n in names}
    for n in ('bun_top', 'bun_bottom'):
        ing[n + '_toasted'] = save(ingredient(n, True), f'ing/{n}_toasted')
    ing['patty_beef'] = save(ingredient('patty_beef'), 'ing/patty_beef')
    pat = {c: save(patty_beef_grill(c), f'patty/patty_beef_{c}') for c in COOK}
    bur = {(b, t): save(burger(b, t), f'burger/{b}' + ('_toasted' if t else '')) for b in RECIPE for t in (False, True)}
    cus = {(a, m): save(f(m).lamplight(), f'customer/{a}_{m}') for a, f in ANIMALS.items() for m in MOODS}

    # 손님 줄: 뒤 손님은 조금 어둡게
    for i, a in reversed(list(enumerate(('cat', 'dog', 'sheep', 'hamster', 'cat')))):
        x = 226 + i * 47
        shadow(scr, x + 32, 135, 25, 3)
        scr.alpha_composite(tint(cus[a, 'wait'], (90, 50, 110), .20 + i * .07), (x, 72))
    shadow(scr, 184, 136, 27, 3, 130)
    scr.alpha_composite(cus['tiger', 'happy'], (152, 73))
    for i in range(5):
        h = ic['heart'] if i < 4 else tint(ic['heart'], (60, 30, 60), .85)
        scr.alpha_composite(h, (150 + i * 14, 58))
    # 주문 창
    scr.alpha_composite(nine(pn, 88, 84), (58, 42))
    scr.alpha_composite(bur['cheese', True], (64, 40))
    scr.alpha_composite(cup.resize((32, 32)), (112, 90))
    # 위쪽 정보
    scr.alpha_composite(nine(pn, 86, 24), (4, 3))
    text(scr, 14, 12, 'DAY 3')
    text(scr, 54, 12, '01:42', '#a8321e')
    scr.alpha_composite(nine(pn, 76, 24), (400, 3))
    scr.alpha_composite(ic['coin'], (406, 7))
    text(scr, 427, 12, '128,500')
    scr.alpha_composite(nine(pn, 48, 24), (348, 3))
    for i in range(2):
        scr.alpha_composite(ic['star'], (355 + i * 17, 7))

    # 왼쪽: 토스터, 패티, 그릴
    shadow(scr, 30, 197, 24, 4)
    scr.alpha_composite(st['toaster'], (8, 150))
    scr.alpha_composite(nine(pn, 60, 38), (66, 158))
    scr.alpha_composite(pat['raw'], (72, 165))
    shadow(scr, 64, 262, 60, 4)
    scr.alpha_composite(st['grill'], (8, 199))
    scr.alpha_composite(pat['raw'], (13, 209))
    scr.alpha_composite(pat['perfect'], (67, 209))
    # 가운데: 조립대
    shadow(scr, 230, 233, 54, 7, 120)
    scr.alpha_composite(st['counter'], (182, 203))
    shadow(scr, 230, 219, 27, 4, 120)
    for i, n in enumerate(('bun_bottom_toasted', 'patty_beef', 'cheese', 'lettuce', 'tomato')):
        scr.alpha_composite(ing[n], (206, 204 - i * LAYER_STEP))
    scr.alpha_composite(ing['bun_top_toasted'], (206, 170))
    scr.alpha_composite(nine(bt, 64, 24), (198, 238))
    scr.alpha_composite(ic['star'], (222, 240))
    scr.alpha_composite(st['trash'], (144, 226))
    # 쟁반의 콜라
    shadow(scr, 300, 256, 15, 3)
    scr.alpha_composite(cup, (284, 226))
    # 오른쪽: 재료 8칸, 음료
    for i, n in enumerate(names):
        x, y = 331 + (i % 2) * 49, 153 + (i // 2) * 27
        scr.alpha_composite(nine(pn, 49, 27), (x, y))
        box = ing[n].getbbox()
        scr.alpha_composite(ing[n], (x + 1, y + 13 - (box[1] + box[3]) // 2))
    shadow(scr, 455, 220, 22, 4)
    scr.alpha_composite(st['drink'], (431, 156))
    scr.alpha_composite(save(kt.cup('empty'), 'ui/cup_empty'), (439, 182))
    scr.alpha_composite(nine(bt, 44, 32), (433, 226))
    scr.alpha_composite(ic['coin'], (447, 231))
    scr.resize((1440, 810), Image.NEAREST).save(HERE / 'preview.png')


if __name__ == '__main__':
    main()
