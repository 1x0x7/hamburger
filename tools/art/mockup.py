"""480×270 전체 화면 목업. 실행: python3 tools/art/mockup.py  (결과: tools/art/preview.png)

빛은 두 장의 덮개로 낸다: light(곱하기) → glow(더하기 계열 screen). UI는 그 위에 올린다.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import props as pr
import ui
from critters import CAST
from engine import C, S

HERE = Path(__file__).resolve().parent
W, H = 480, 270


def nine(im, w, h, b=8):
    out, s = Image.new('RGBA', (w, h)), im.width
    for a, c, x0, x1 in ((0, b, 0, b), (b, s - b, b, w - b), (s - b, s, w - b, w)):
        for d, e, y0, y1 in ((0, b, 0, b), (b, s - b, b, h - b), (s - b, s, h - b, h)):
            if x1 > x0 and y1 > y0:
                out.paste(im.crop((a, d, c, e)).resize((x1 - x0, y1 - y0), Image.NEAREST), (x0, y0))
    return out


def glows():
    """(x, y, 반경x, 반경y, 색, 세기)"""
    warm = (255, 178, 92)
    out = [(x, pr.ZW * float(S) + 8 * float(S) - y * float(C), 96, 84, warm, .95) for x, y in pr.LANTERNS]
    out += [(214, 212, 118, 78, (255, 206, 140), 1.0),     # 조립대 위 등
            (64, 226, 96, 62, (255, 168, 104), .85),        # 패티 색이 보이게 옅게
            (66, 172, 90, 50, (255, 190, 130), .5),        # 그릴 불빛
            (186, 104, 70, 60, (255, 214, 160), .75),      # 응대 손님
            (376, 212, 130, 84, (255, 200, 140), .95),
            (340, 104, 170, 60, (255, 190, 130), .6),
            (236, 40, 80, 60, (92, 140, 220), .55), (424, 40, 34, 40, (92, 140, 220), .4)]
    return out


def lightmap():
    y, x = np.mgrid[0:H, 0:W].astype(float)
    a = np.zeros((H, W, 3)) + np.array([116, 98, 148])
    for gx, gy, rx, ry, c, k in glows():
        d = np.hypot((x - gx) / rx, (y - gy) / ry)
        f = np.clip(1 - d, 0, 1) ** 1.25 * k
        f = np.round(f * 14) / 14        # 도트에 어울리게 단계로
        a += f[..., None] * np.array(c) * .95
    return np.clip(a, 0, 255)


def bloom():
    y, x = np.mgrid[0:H, 0:W].astype(float)
    a = np.zeros((H, W, 3))
    L = [(lx, pr.ZW * float(S) + 5 - (ly + 1) * float(C), 34, (255, 150, 60), .62) for lx, ly in pr.LANTERNS]
    L += [(34, 226, 38, (255, 90, 30), .16), (92, 226, 38, (255, 90, 30), .16), (33, 170, 20, (255, 110, 40), .22)]
    for gx, gy, r, c, k in L:
        f = np.clip(1 - np.hypot(x - gx, y - gy) / r, 0, 1) ** 2 * k
        a += (np.round(f * 16) / 16)[..., None] * np.array(c)
    return np.clip(a, 0, 255)


def shade(scr, x, y, rx, ry, k=.42):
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


def main():
    scr = pr.shop()

    def put(im, x, y):
        scr.alpha_composite(im, (x, y))

    # 손님: 일자 줄. 맨 왼쪽이 응대 손님
    for i, (n, x) in enumerate(zip(('cat', 'rabbit', 'panda', 'tiger', 'sheep', 'dog'), (148, 206, 259, 311, 362, 418))):
        scr = shade(scr, x + 32, 127, 17, 6)
        put(CAST[n]('happy' if i == 0 else 'wait'), x, 68)

    # 왼쪽: 토스터, 그릴
    scr = shade(scr, 36, 189, 25, 9)
    scr.alpha_composite(pr.toaster(), (12, 151))
    scr = shade(scr, 68, 241, 62, 20)
    scr.alpha_composite(pr.grill(), (10, 195))
    for x, c in ((41, 'raw'), (92, 'perfect')):
        m = pr.Model()
        pr.layer(m, 'patty_beef', cook=c)
        scr.alpha_composite(m.render(48, 32, 24, 17), (x - 24, 206))
    # 튀김기 자리는 비워 두고 쓰레기통
    scr = shade(scr, 112, 183, 14, 6)
    scr.alpha_composite(pr.trash(), (96, 156))

    # 가운데: 조립대와 버거, 콜라
    scr = shade(scr, 217, 224, 50, 16)
    scr.alpha_composite(pr.board(), (168, 202))
    scr.alpha_composite(pr.stack(['bun_bottom', 'patty_beef', 'cheese', 'lettuce', 'tomato'], 64, 64, 47, True), (184, 166))
    top = pr.stack(['bun_top'], 64, 64, 47, True)
    scr.alpha_composite(top, (184, 131))
    scr = shade(scr, 160, 190, 9, 4)
    scr.alpha_composite(pr.cup(), (143, 164))

    # 오른쪽: 재료통 6개 + 소스통 3개, 음료
    for i, n in enumerate(('bun_top', 'bun_bottom', 'patty_beef', 'cheese', 'lettuce', 'tomato')):
        x, y = 296 + (i % 3) * 42, 196 + (i // 3) * 33
        scr = shade(scr, x + 21, y + 26, 21, 8)
        scr.alpha_composite(pr.bin_of(n), (x, y))
    for i, n in enumerate(pr.SAUCE):
        x = 304 + i * 42
        scr = shade(scr, x + 13, 192, 13, 5)
        scr.alpha_composite(pr.bottle(n), (x, 157))
    scr = shade(scr, 450, 232, 24, 12)
    scr.alpha_composite(pr.drink(), (426, 178))
    scr.alpha_composite(pr.cup(False), (434, 200))

    # 조명
    a = np.array(scr).astype(float)
    a[..., :3] = a[..., :3] * lightmap() / 255
    b = bloom()
    a[..., :3] = 255 - (255 - a[..., :3]) * (255 - b) / 255
    scr = Image.fromarray(a.astype(np.uint8))

    # UI
    pn, bt = ui.panel(), ui.button()
    scr.alpha_composite(nine(pn, 104, 26), (3, 3))
    scr = text(scr, 12, 8, '3일', '#ffe7b0')
    scr = text(scr, 50, 8, '01:42', '#ff9a5c')
    scr.alpha_composite(nine(pn, 50, 26), (344, 3))
    scr.alpha_composite(ui.star(), (352, 8))
    scr.alpha_composite(ui.star(), (370, 8))
    scr.alpha_composite(nine(pn, 82, 26), (395, 3))
    scr.alpha_composite(ui.coin(), (402, 8))
    scr = text(scr, 420, 8, '12,500', '#ffe7b0')
    # 주문표
    scr = shade(scr, 72, 130, 46, 3, .3)
    scr.alpha_composite(ui.ticket(92, 98), (26, 33))
    scr.alpha_composite(pr.stack(['bun_bottom', 'sauce_mayo', 'patty_beef', 'tomato', 'lettuce', 'bun_top'], 64, 64, 46, True), (22, 33))
    scr.alpha_composite(pr.cup(), (82, 58))
    scr = text(scr, 32, 93, '구움', '#b03a1e')
    scr = text(scr, 32, 109, '치즈 추가', '#3a1a26')
    for i in range(5):
        scr.alpha_composite(ui.heart(i < 4), (150 + i * 14, 58))
    scr.alpha_composite(nine(bt, 64, 26), (184, 239))
    scr = text(scr, 200, 242, '서빙', '#fffbe0', edge='#0f4a48')
    scr.resize((W * 3, H * 3), Image.NEAREST).save(HERE / 'preview.png')


if __name__ == '__main__':
    main()
