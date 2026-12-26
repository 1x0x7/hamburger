"""완성 그림을 실제 화면처럼 배치해 보는 480×270 목업. A: 낮, C: 저녁

먼저 build.py로 assets/img를 만든다. 실행: python3 tools/art/mockup.py [day evening]
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import ui
from engine import C, S
from scenes import LANTERNS, ZW, scene

HERE = Path(__file__).resolve().parent
IMG = HERE.parents[1] / 'assets' / 'img'
W, H = 480, 270


def nine(im, w, h, b=8):
    out, s = Image.new('RGBA', (w, h)), im.width
    for a, c, x0, x1 in ((0, b, 0, b), (b, s - b, b, w - b), (s - b, s, w - b, w)):
        for d, e, y0, y1 in ((0, b, 0, b), (b, s - b, b, h - b), (s - b, s, h - b, h)):
            if x1 > x0 and y1 > y0:
                out.paste(im.crop((a, d, c, e)).resize((x1 - x0, y1 - y0), Image.NEAREST), (x0, y0))
    return out


def soft_light(scr, theme):
    """아주 옅은 빛 한 겹. 어둡게 누르지 않고 색만 살짝 물들인다."""
    y, x = np.mgrid[0:H, 0:W].astype(float)
    a = np.array(scr).astype(float)
    if theme == 'evening':
        a[..., :3] *= np.array([.97, .93, .97])
        for lx, ly in LANTERNS:
            f = np.clip(1 - np.hypot(x - lx, y - (ZW * float(S) + 5 - ly * float(C))) / 52, 0, 1)
            f = (np.ceil(f * 3) / 3)[..., None] * .16      # 3단계의 은은한 등불
            a[..., :3] = a[..., :3] * (1 - f) + np.array([255, 206, 130]) * f
    if theme == 'day':                                     # 창으로 든 햇살
        for x0 in (190, 232, 274):
            q = (y > 80) & (y < 135) & (np.abs(x - x0 - (y - 80) * .5) < 15)
            a[q, :3] = a[q, :3] * .86 + np.array([255, 250, 214]) * .14
    return Image.fromarray(a.astype(np.uint8))


def shade(scr, x, y, rx, ry, k=.17):
    a = np.array(scr).astype(float)
    yy, xx = np.mgrid[0:H, 0:W]
    m = ((xx + .5 - x) / rx) ** 2 + ((yy + .5 - y) / ry) ** 2 <= 1
    a[m, :3] = a[m, :3] * (1 - k) + np.array([24, 8, 40]) * k
    return Image.fromarray(a.astype(np.uint8))


def text(scr, x, y, s, c, size=16, edge=None):
    f = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont_jp.otf', size)
    m = Image.new('1', (W, H))
    ImageDraw.Draw(m).text((x, y), s, font=f, fill=1)
    m = np.array(m)
    a = np.array(scr)
    if edge:
        e = np.zeros_like(m)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1)):
            e |= np.roll(np.roll(m, dx, 1), dy, 0)
        a[e] = (*pr_rgb(edge), 255)
    a[m] = (*pr_rgb(c), 255)
    return Image.fromarray(a)


def pr_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def load(name):
    return Image.open(IMG / f'{name}.png')


def draw(theme):
    off = json.loads((IMG / 'ing/offsets.json').read_text())
    scr = load(f'bg/shop_{theme}')

    def put(im, x, y):
        scr.alpha_composite(im, (x, y))

    # 손님: 일자 줄. 맨 왼쪽이 응대 손님
    for i, (n, x) in enumerate(zip(('cat', 'rabbit', 'panda', 'tiger', 'sheep', 'dog'), (148, 206, 259, 311, 362, 418))):
        scr = shade(scr, x + 32, 127, 17, 6)
        put(load(f"customer/{n}_{'happy' if i == 0 else 'wait'}"), x, 68)

    # 왼쪽: 토스터, 그릴
    scr = shade(scr, 36, 189, 25, 9)
    scr.alpha_composite(load('station/toaster'), (12, 151))
    scr = shade(scr, 68, 241, 62, 20)
    scr.alpha_composite(load('station/grill'), (10, 195))
    for x, c in ((41, 'raw'), (92, 'perfect')):
        scr.alpha_composite(load(f'patty/patty_beef_{c}'), (x - 24, 206))
    # 튀김기 자리는 비워 두고 쓰레기통
    scr = shade(scr, 112, 183, 14, 6)
    scr.alpha_composite(load('station/trash'), (96, 156))

    # 가운데: 조립대와 버거, 콜라
    scr = shade(scr, 217, 224, 50, 16)
    scr.alpha_composite(load('station/counter'), (168, 202))
    y = 197
    for n in ('bun_bottom_toasted', 'patty_beef', 'cheese', 'lettuce', 'tomato'):
        scr.alpha_composite(load('patty/patty_beef_perfect' if n == 'patty_beef' else f'ing/{n}'), (192, y))
        y -= off[n]
    scr.alpha_composite(load('ing/bun_top_toasted'), (192, y - 20))
    scr = shade(scr, 160, 190, 9, 4)
    scr.alpha_composite(load('side/cola'), (143, 164))

    # 오른쪽: 재료통 6개 + 소스통 3개, 음료
    for i, n in enumerate(('bun_top', 'bun_bottom', 'patty_beef', 'cheese', 'lettuce', 'tomato')):
        x, y = 296 + (i % 3) * 42, 196 + (i // 3) * 33
        scr = shade(scr, x + 21, y + 26, 21, 8)
        scr.alpha_composite(load(f'bin/{n}'), (x, y))
    for i, n in enumerate(('sauce_ketchup', 'sauce_mayo', 'sauce_bulgogi')):
        x = 304 + i * 42
        scr = shade(scr, x + 13, 192, 13, 5)
        scr.alpha_composite(load(f'bin/{n}'), (x, 157))
    scr = shade(scr, 450, 232, 24, 12)
    scr.alpha_composite(load('station/drink'), (426, 178))
    scr.alpha_composite(load('ui/cup_empty'), (434, 200))

    # UI
    pn, bt = load(f'ui/panel_{theme}'), load('ui/button')
    ink, hot = ui.PANELS[theme][1:]
    scr.alpha_composite(nine(pn, 104, 26), (3, 3))
    scr = text(scr, 12, 8, '3일', ink)
    scr = text(scr, 50, 8, '01:42', hot)
    scr.alpha_composite(nine(pn, 50, 26), (344, 3))
    scr.alpha_composite(load('ui/star'), (352, 8))
    scr.alpha_composite(load('ui/star'), (370, 8))
    scr.alpha_composite(nine(pn, 82, 26), (395, 3))
    scr.alpha_composite(load('ui/coin'), (402, 8))
    scr = text(scr, 420, 8, '12,500', ink)
    # 주문표
    scr = shade(scr, 72, 130, 46, 3, .3)
    scr.alpha_composite(ui.ticket(92, 98), (26, 33))
    scr.alpha_composite(load('burger/veggie_toasted'), (22, 33))
    scr.alpha_composite(load('side/cola'), (84, 58))
    scr = text(scr, 32, 93, '구움', '#b03a1e')
    scr = text(scr, 32, 109, '치즈 추가', '#3a1a26')
    for i in range(5):
        scr.alpha_composite(load('ui/heart') if i < 4 else ui.heart(False), (150 + i * 14, 58))
    scr.alpha_composite(nine(bt, 64, 26), (184, 239))
    scr = text(scr, 200, 242, '서빙', '#fffbe0', edge='#0f4a48')
    scr.resize((W * 3, H * 3), Image.NEAREST).save(HERE / f'preview_{NAMES[theme]}.png')


NAMES = {'day': 'a', 'evening': 'c'}

if __name__ == '__main__':
    for t in sys.argv[1:] or NAMES:
        draw(t)
