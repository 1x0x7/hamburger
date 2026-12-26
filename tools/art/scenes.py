"""배경. 배치는 같고 분위기(색·바닥·벽·소품)만 다르다: day(밝은 낮) evening(은은한 저녁)"""
from multiprocessing import get_context
import numpy as np
from PIL import Image
from engine import Model, ball, block, box, disc, limb, noise, plane
from props import BRASS, IRON, LEAF, OAK, PAPER, RED, SOY, TEAL, TOMATO

ZW = 116.0      # 뒷벽
LANTERNS = ((132, 58), (338, 58), (452, 58))   # x, 높이

T = {
    'day': dict(
        floor=('#8a5a3c', '#b98254', '#d6a26c', '#e6b880', '#f0c892', '#f8dcae'),
        wall=('#a89a8c', '#d2c6b2', '#e8dec8', '#f6eedb', '#fdf7e8', '#ffffff'),
        dado=('#2f6a68', '#4a918a', '#69b0a2', '#84c6b4', '#a0d8c4', '#c4ecd8'),
        trim=('#7a4a30', '#a8703f', '#cc9052', '#e2aa66', '#f0c07c', '#fbdca0'),
        front=('#7a4a30', '#a56c40', '#c48a52', '#d8a066', '#e6b47a', '#f4cc98'),
        steel=('#6a7c8a', '#94a6ae', '#b4c4c8', '#cad8d8', '#dce6e2', '#f2f8f2'),
        wood=('#8a5432', '#bc7e48', '#dba062', '#eab678', '#f4c88c', '#fcdcaa'),
        shelf=('#7a5038', '#a87850', '#c89868', '#dab07e', '#e6c094', '#f2d4b0'),
        rug=('#8a2a30', '#b84444', '#d8605a', '#e87a6c', '#f49684', '#ffb8a4'),
        sky=('#5aa8d8', '#78bfe6', '#94d2f0', '#aee0f6', '#c8edfa', '#f2fcff'),
        city=('#7eb0c8', '#8abcd0', '#96c6d6', '#a0cedc', '#acd6e2', '#b8dee8'), lit='#c8e8f0'),
    'evening': dict(
        floor=('#4a2c34', '#6a4240', '#84584c', '#9a6a56', '#aa7a60', '#c0906e'),
        wall=('#6a3e44', '#8c5450', '#a86a5c', '#bc7c68', '#ca8c74', '#dca488'),
        dado=('#4a2c34', '#684242', '#80544c', '#946456', '#a47260', '#bc8a70'),
        trim=('#5a3230', '#8a5438', '#b07448', '#ca8c56', '#dca068', '#f0bc84'),
        front=('#4a2c34', '#6c4440', '#84564a', '#986654', '#a8745e', '#bc8c70'),
        steel=('#3e4260', '#585e7c', '#6e7692', '#8088a2', '#929ab0', '#aeb4c4'),
        wood=('#6a3c30', '#9a6444', '#ba8054', '#ce9464', '#dca674', '#ecbc8c'),
        shelf=('#4e3038', '#704a48', '#8a6054', '#9e7260', '#ae826c', '#c49a80'),
        rug=('#5a1e34', '#8a3846', '#a84c52', '#bc5e5c', '#cc706a', '#e08c7c'),
        sky=('#4a4a86', '#645a9a', '#8a6ca8', '#b480a6', '#dc9a9c', '#f6be98'),
        city=('#3c3a6c', '#444274', '#4a487c', '#504e84', '#58568c', '#606094'), lit='#ffd888'),
}


def shelf_row(m, g, a, b, y):
    m.add(block(a, y, ZW, b, y + 3, ZW + 12, .8), OAK)
    x = a + 7
    while x < b - 5:
        k = int(g.integers(0, 5))
        Z = ZW + 6
        if k == 0:
            c = [LEAF, SOY, TEAL][int(g.integers(0, 3))]
            m.add(disc((x, y + 8, Z), 3, 5, 1), c, [(lambda p, y=y: np.abs(p[:, 1] - y - 7) < 2, PAPER)])
            m.add(limb((x, y + 13, Z), (x, y + 17, Z), 1.6, 1.3), c)
            x += 9
        elif k == 1:
            m.add(disc((x + 1, y + 7, Z), 4.4, 4.4, 1), [RED, BRASS, LEAF][int(g.integers(0, 3))])
            m.add(disc((x + 1, y + 12, Z), 4.8, 1.2, .5), OAK)
            x += 12
        elif k == 2:
            for i in range(4):
                m.add(disc((x + 2, y + 4 + i * 1.8, Z), 6, .8, .6), PAPER)
            x += 15
        elif k == 3:
            m.add(disc((x + 2, y + 7, Z), 5.6, 4.2, 1.6), BRASS)
            m.add(ball((x + 2, y + 12, Z), (5.4, 1.6, 5.4)), BRASS)
            m.add(ball((x + 2, y + 14, Z), 1.2), OAK)
            x += 15
        else:
            m.add(disc((x + 1, y + 5.5, Z), 3.4, 2.8, .8, .2), RED)
            for i in range(6):
                m.add(ball((x + 1 + g.uniform(-4, 4), y + 10 + g.uniform(0, 4), Z + g.uniform(-2, 3)), 2.6), LEAF)
            x += 11


def indoor(m, t, theme):
    g = np.random.default_rng(12)
    rnd = noise((1, 1), 21)
    def planks(p):
        r = np.floor(p[:, 2] / 13)
        sh = p[:, 0] + (r % 3) * 37
        return np.where((p[:, 2] % 13 < 1.5) | (sh % 74 < 1.2), -.2, 0)
    m.add(plane(0), t['floor'], tex=planks)

    def bricks(p):
        w, h = (16, 7) if theme == 'evening' else (20, 10)
        r = np.floor(p[:, 1] / h)
        u = p[:, 0] + (r % 2) * w / 2
        return np.where((p[:, 1] % h < 1.3) | (u % w < 1.2), -.2, np.where(rnd(np.floor(u / w), r) > .36, .2, 0))
    m.add(block(-20, 0, ZW - 20, 500, 140, ZW, 0), t['wall'], tex=bricks)
    m.add(block(-20, 0, ZW - 4, 500, 26, ZW + 2.5, 0), t['dado'], tex=lambda p: np.where(p[:, 0] % 12 < 1.5, -.2, 0))
    m.add(block(-20, 25, ZW - 4, 500, 29, ZW + 5, 1), t['trim'])

    # 창
    x0, x1, y0, y1 = 176, 296, 36, 90
    hs = g.integers(8, 30, 40)
    city = lambda p: p[:, 1] < y0 + hs[np.clip((p[:, 0] / 11).astype(int), 0, 39)]
    lit = noise((3.5, 5), 31)
    paint = [(city, t['city']), (lambda p: city(p) & (lit(p[:, 0], p[:, 1]) > .2) & (p[:, 0] % 3.5 > 1.2) & (p[:, 1] % 5 > 2), (t['lit'],) * 6)]
    if theme != 'evening':   # 뭉게구름
        cl = [(x + dx, y + dy, r) for x, y in ((196, 76), (244, 70), (282, 80)) for dx, dy, r in ((0, 0, 5), (6, 2, 6), (13, 0, 5), (6, -2, 5))]
        paint.insert(0, (lambda p: np.any([(np.hypot(p[:, 0] - a, (p[:, 1] - b) * 1.3) < r) for a, b, r in cl], 0), ('#ffffff',) * 6))
    m.add(block(x0, y0, ZW - 2, x1, y1, ZW + 1, 0), t['sky'], paint, lambda p: (y0 + 18 - p[:, 1]) / 90 + .1, glow=True)
    for a, b, c, d in ((x0 - 4, y0 - 5, x1 + 4, y0), (x0 - 4, y1, x1 + 4, y1 + 5), (x0 - 4, y0, x0, y1), (x1, y0, x1 + 4, y1), (x0 + 38, y0, x0 + 41, y1), (x1 - 41, y0, x1 - 38, y1)):
        m.add(block(a, b, ZW - 2, c, d, ZW + 5, 1), t['trim'])
    m.add(block(x0 - 8, y0 - 8, ZW, x1 + 8, y0 - 4, ZW + 10, 1), t['trim'])
    for x, r in ((186, LEAF), (236, RED), (284, LEAF)):
        m.add(disc((x, y0, ZW + 6), 4, 4, 1, .15), BRASS if r is RED else RED)
        for i in range(7):
            m.add(ball((x + g.uniform(-5, 5), y0 + 7 + g.uniform(0, 4), ZW + 6 + g.uniform(-2, 3)), 2.9), LEAF)
        if r is RED:
            for i in range(4):
                m.add(ball((x + g.uniform(-5, 5), y0 + 11 + g.uniform(-1, 2), ZW + 9), 1.7), RED)
    for a, b, y in ((4, 118, 48), (4, 118, 72), (352, 398, 60), (352, 398, 38)):
        shelf_row(m, g, a, b, y)

    # 문
    m.add(block(404, 0, ZW - 2, 448, 82, ZW + 4, 1), t['trim'])
    m.add(block(409, 0, ZW, 443, 77, ZW + 6, 1), TEAL)
    m.add(block(415, 38, ZW + 4, 437, 68, ZW + 6.6, .5), t['sky'], tex=lambda p: np.where(np.abs((p[:, 0] + p[:, 1]) % 40 - 20) < 4, .16, 0), glow=True)
    m.add(block(425, 38, ZW + 4, 427, 68, ZW + 8, .3), t['trim'])
    m.add(ball((438, 32, ZW + 7), 2), BRASS)
    m.add(block(417, 14, ZW + 4, 435, 32, ZW + 7, .8), TEAL)

    # 벽 등
    lamp = ('#d88a3c', '#f0b054', '#ffd078', '#ffe4a0', '#fff0c4', '#fffbe8')
    for x, y in LANTERNS:
        m.add(limb((x, y + 14, ZW), (x, y + 14, ZW + 8), 1.2, 1.2), IRON)
        m.add(limb((x, y + 14, ZW + 8), (x, y + 8, ZW + 8), .8, .8), IRON)
        m.add(disc((x, y + 7, ZW + 8), 4.6, 1.4, .8), IRON)
        m.add(disc((x, y + 1, ZW + 8), 3.6, 5, 1), lamp, glow=True)
        m.add(disc((x, y - 4, ZW + 8), 4.4, 1.2, .8), IRON)

    # 화분, 통, 상자
    m.add(disc((140, 9, 152), 9, 9, 2, .15), RED)
    for i in range(24):
        a, h = i * 2.4, i / 24
        m.add(ball((140 + 13 * np.sqrt(1 - h * .8) * np.cos(a), 21 + h * 20, 152 + 11 * np.sqrt(1 - h * .8) * np.sin(a)), 5), LEAF)
    for x, z in ((464, 138), (446, 150)):
        m.add(disc((x, 13, z), 11, 13, 3), OAK, [(lambda p: (np.abs(p[:, 1] - 5) < 1.4) | (np.abs(p[:, 1] - 21) < 1.4), IRON)])
    m.add(block(12, 0, 132, 40, 22, 158, 1), OAK, tex=lambda p: np.where((p[:, 1] % 7.5 < 1.3) & (p[:, 1] < 21), -.28, 0))
    for i in range(9):
        m.add(ball((18 + (i % 3) * 8, 24 + (i % 2) * 2, 138 + (i // 3) * 7), 4.4), TOMATO if i % 3 else LEAF)


def common(m, t):
    # 줄 서는 깔개
    m.add(block(150, 0, 183, 474, .8, 214, .4), t['rug'], [(lambda p: (np.abs(p[:, 2] - 198.5) > 11.5) & (np.abs(p[:, 2] - 198.5) < 13.5), PAPER)])
    # 손님 앞 카운터
    m.add(block(-20, 0, 246, 500, 24, 268, 0), t['front'], tex=lambda p: np.where(p[:, 0] % 24 < 1.6, -.2, 0))
    grain = lambda p: np.where((p[:, 0] % 96 < 1.2) | (np.abs(p[:, 2] - 250) < .8) | (np.abs(p[:, 2] - 260) < .8), -.2, 0)
    m.add(block(-20, 22, 243, 500, 27, 271, 1.6), t['trim'], tex=grain)
    # 작업대
    m.add(block(-20, 0, 262, 139, 14, 426, 1), t['steel'], tex=lambda p: np.where((p[:, 0] % 20 < 1.3) | (p[:, 2] % 26 < 1.8), -.2, 0))
    m.add(block(141, 0, 262, 289, 15, 426, 1), t['wood'], tex=lambda p: np.where(p[:, 2] % 23 < 1.7, -.2, 0))
    m.add(block(291, 0, 262, 500, 14, 426, 1), t['shelf'], tex=lambda p: np.where((p[:, 0] - 291) % 44 < 1.5, -.2, 0))
    for x in (140, 290):
        m.add(block(x - 3, 0, 262, x + 3, 17, 427, 1), BRASS)


STRIP, _BG = 18, None


def _strip(y):
    """배경 띠 하나. 경계 윤곽이 어긋나지 않게 위아래 2px를 더 그려 잘라 낸다."""
    im = _BG.render(480, STRIP + 4, 0, 2 - y, steps=110, start=520, far=1200, shadow=True)
    return np.array(im)[2:-2]


def scene(theme):
    global _BG
    t, m = T[theme], Model()
    indoor(m, t, theme)
    common(m, t)
    _BG = m
    with get_context('fork').Pool() as pool:
        im = Image.fromarray(np.concatenate(pool.map(_strip, range(0, 270, STRIP), 1)))
    return im
