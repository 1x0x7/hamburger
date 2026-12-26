"""배경. 배치는 같고 분위기(색·바닥·벽·소품)만 다르다: day pastel evening beach"""
from multiprocessing import get_context
import numpy as np
from PIL import Image
import engine
from engine import Model, ball, block, box, disc, limb, noise, plane
from props import BRASS, BUN, IRON, LEAF, OAK, PAPER, RED, SOY, TEAL, TOMATO, KETCHUP, STEEL, CHEESE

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
    'pastel': dict(
        floor=('#b08aa0', '#e0b8c4', '#f2d2d4', '#fae4de', '#fdeee6', '#fff8f2'), floor2=('#b08aa0', '#d49ab4', '#e8b0c2', '#f4c2cc', '#f9d0d6', '#fee0e2'),
        wall=('#c07a98', '#e8a4b8', '#f6bcc8', '#fccfd4', '#ffdedd', '#fff0ea'), wall2=('#c890a4', '#f0c4c8', '#fadad8', '#ffebe2', '#fff4ec', '#ffffff'),
        dado=('#b08a9c', '#dcc4cc', '#eedcdc', '#faf0ea', '#fff8f2', '#ffffff'),
        trim=('#a0708a', '#d8a8b4', '#eec4c4', '#fadcd2', '#ffeae0', '#fff8f0'),
        front=('#5a9a94', '#82c0b4', '#9ed6c6', '#b6e6d4', '#ccf0e0', '#e4faf0'),
        steel=('#7a8ab8', '#a4b4d8', '#bccce8', '#d0def2', '#e0eaf8', '#f4f8ff'),
        wood=('#b07a6c', '#e0aa8c', '#f2c4a0', '#fad6b2', '#ffe4c6', '#fff2de'),
        shelf=('#9a78a8', '#c4a4cc', '#d8bcdc', '#e6d0e8', '#f0dff0', '#faf0fa'),
        rug=('#5a8ea0', '#84b8c4', '#9ed0d6', '#b4e0e2', '#caeceb', '#e4f8f4'),
        sky=('#a8b8ea', '#c0c6f2', '#d8d2f6', '#ecdcf4', '#fae6ee', '#fff6f2'),
        city=('#d0a8d0', '#d8b2d6', '#dfbcdb', '#e4c4de', '#eaceE2', '#f0d8e8'), lit='#fff0c8',
        remap={RED: ('#a04068', '#d0688a', '#ea88a0', '#f8a4b2', '#ffbec4', '#ffdcda'), TEAL: ('#4a8a8c', '#74b4ac', '#92ccc0', '#acdfd0', '#c4eee0', '#e2faf0'),
               OAK: ('#a0708a', '#d8a8a4', '#eec2b4', '#fad6c6', '#ffe6d8', '#fff4ea'), IRON: ('#7a6a94', '#9c8cb4', '#b8a8cc', '#cebfde', '#ded2ea', '#f0e8f6'),
               BRASS: ('#a87848', '#d8a860', '#f0c478', '#fcd890', '#ffe6ac', '#fff4d0'), STEEL: ('#7a84ac', '#a2aed0', '#bcc8e2', '#d2dcf0', '#e4ecf8', '#fafcff')}),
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
    'beach': dict(
        floor=('#b08a5c', '#dcb880', '#eccb94', '#f6dba8', '#fbe6ba', '#fff2d2'),
        sea=('#1f7a9c', '#2f98b4', '#3cb0c4', '#54c4d0', '#7ad6da', '#c8f4ec'),
        trim=('#7a6a58', '#b0a08a', '#d4c6ae', '#ece0ca', '#f8f0de', '#ffffff'),
        front=('#2a6a84', '#3f8ea6', '#56a8bc', '#6cbccc', '#86ced8', '#acE2e6'),
        steel=('#6a8a94', '#94b2b6', '#b2ccca', '#c8dedA', '#daeae4', '#f2faf4'),
        wood=('#8a6040', '#bc8c5c', '#d8aa78', '#e8c08e', '#f2d0a2', '#fae2be'),
        shelf=('#7a6450', '#a88e70', '#c8b08c', '#dac4a0', '#e6d2b2', '#f2e4cc'),
        rug=('#a83c3c', '#d25a50', '#ec7864', '#f69078', '#fcaa90', '#ffc8b0')),
}


def shelf_row(m, g, a, b, y, sweets):
    m.add(block(a, y, ZW, b, y + 3, ZW + 12, .8), OAK)
    x = a + 7
    while x < b - 5:
        k = int(g.integers(0, 5))
        Z = ZW + 6
        if sweets and k in (0, 3):      # 컵케이크
            m.add(disc((x, y + 6, Z), 3.6, 3, .8, .2), BRASS)
            m.add(ball((x, y + 10.5, Z), (5, 3.4, 4.6)), [RED, PAPER, TEAL][int(g.integers(0, 3))])
            m.add(ball((x, y + 14, Z), 1.4), KETCHUP)
            x += 12
        elif k == 0:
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
    if theme == 'pastel':
        m.add(plane(0), t['floor'], [(lambda p: (np.floor(p[:, 0] / 20) + np.floor(p[:, 2] / 20)) % 2 == 0, t['floor2'])])
        m.add(block(-20, 0, ZW - 20, 500, 140, ZW, 0), t['wall'], [(lambda p: p[:, 0] % 24 < 12, t['wall2'])])
    else:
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
        shelf_row(m, g, a, b, y, theme == 'pastel')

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
        m.add(ball((x, y + 1, ZW + 8), 4.6) if theme == 'pastel' else disc((x, y + 1, ZW + 8), 3.6, 5, 1), lamp, glow=True)
        if theme != 'pastel':
            m.add(disc((x, y - 4, ZW + 8), 4.4, 1.2, .8), IRON)

    # 화분, 통, 상자
    m.add(disc((140, 9, 152), 9, 9, 2, .15), RED)
    for i in range(24):
        a, h = i * 2.4, i / 24
        m.add(ball((140 + 13 * np.sqrt(1 - h * .8) * np.cos(a), 21 + h * 20, 152 + 11 * np.sqrt(1 - h * .8) * np.sin(a)), 5), LEAF)
    for x, z in ((464, 138), (446, 150)):
        m.add(disc((x, 13, z), 11, 13, 3), OAK, [(lambda p: (np.abs(p[:, 1] - 5) < 1.4) | (np.abs(p[:, 1] - 21) < 1.4), IRON)])
    crates(m)


def crates(m):
    m.add(block(12, 0, 132, 40, 22, 158, 1), OAK, tex=lambda p: np.where((p[:, 1] % 7.5 < 1.3) & (p[:, 1] < 21), -.28, 0))
    for i in range(9):
        m.add(ball((18 + (i % 3) * 8, 24 + (i % 2) * 2, 138 + (i // 3) * 7), 4.4), TOMATO if i % 3 else LEAF)


def beach(m, t):
    """야외: 위쪽은 바다, 아래쪽은 모래. 벽이 있던 자리에 야자수와 파라솔."""
    shore = lambda p: 92 + 5 * np.sin(p[:, 0] / 38) + 2.5 * np.sin(p[:, 0] / 13)
    foam = ('#e4fbf4',) * 6
    wet = ('#a88458', '#c8a26c', '#d8b67e', '#e2c48c', '#ead09a', '#f0daa8')
    deep = ('#1f6e94', '#2a86a8', '#3399b6', '#40a8c0', '#54b8ca', '#8cd8dc')

    def crest(p):
        return (p[:, 2] < shore(p) - 8) & (np.abs((p[:, 2] + 2.2 * np.sin(p[:, 0] / 6)) % 17 - 8) < .8) & (np.sin(p[:, 0] / 9 + np.floor(p[:, 2] / 17) * 2.1) > .45)
    dot = noise((2.2, 2.2), 6)
    m.add(plane(0), t['floor'], [
        (lambda p: p[:, 2] < shore(p) + 9, wet), (lambda p: p[:, 2] < shore(p) + 2.4, foam), (lambda p: p[:, 2] < shore(p) - 1, t['sea']),
        (lambda p: p[:, 2] < shore(p) - 40 + 4 * np.sin(p[:, 0] / 21), deep), (crest, foam)],
        lambda p: np.where((dot(p[:, 0], p[:, 2]) > .487) & (p[:, 2] > shore(p) + 10), -.2, 0))
    # 돛단배와 섬
    for x, z, k in ((206, 44, 1), (300, 66, .75)):
        m.add(ball((x, 1, z), (13 * k, 4 * k, 5 * k)), RED)
        m.add(limb((x, 2, z), (x, 32 * k, z), .9, .8), OAK)
        m.add(lambda p, x=x, z=z, k=k: np.maximum(np.maximum(np.abs(p[:, 2] - z) - .6, 6 * k - p[:, 1]), np.abs(p[:, 0] - x - 1) - (32 * k - p[:, 1]) * .42) * .8, PAPER)
    # 야자수
    bark = ('#6a4a38', '#94694a', '#b0845c', '#c49a70', '#d4ae84', '#e6c8a0')
    for x, z, h, b in ((138, 150, 62, 6), (398, 120, 58, -7)):
        for i in range(8):
            u = i / 7
            m.add(limb((x + b * u * u, h * u * .9, z), (x + b * (u + .13) ** 2, h * (u + .12) * .9, z), 4.4 - u * 1.4, 3.6 - u * 1.2), bark)
        tx, ty = x + b, h * .98
        for i in range(8):
            a = i * .785 + .3
            pts = [(tx + r * np.cos(a), ty + 5 + r * .25 - r * r * .022, z + r * np.sin(a) * .8) for r in (0, 9, 18, 26)]
            for (p0, p1), w in zip(zip(pts, pts[1:]), ((2, 3.4), (3.4, 3), (3, .8))):
                m.add(limb(p0, p1, *w), LEAF)
        for dx in (-3, 3):
            m.add(ball((tx + dx, ty - 1, z + 4), 3), OAK)
    # 파라솔과 의자, 서프보드
    seg = lambda x, z: lambda p: np.floor((np.arctan2(p[:, 2] - z, p[:, 0] - x) + np.pi) / (np.pi / 5)) % 2 == 0
    for x, z in ((330, 128),):
        m.add(limb((x, 0, z), (x, 46, z), 1.3, 1.3), PAPER)
        m.add(ball((x, 40, z), (27, 12, 27)), PAPER, [(seg(x, z), RED)])
        m.add(ball((x, 52, z), 1.8), BRASS)
    for x, c, d in ((452, TEAL, CHEESE), (468, RED, PAPER)):
        m.add(ball((x, 32, 128), (7.4, 33, 2.4)), c, [(lambda p, x=x: np.abs(p[:, 0] - x) < 1.6, d)])
    for x, z in ((190, 128), (278, 150), (420, 160)):   # 조개
        m.add(ball((x, 1, z), (3.4, 2, 2.8)), PAPER, tex=lambda p: np.where(p[:, 0] % 2.2 < .8, -.2, 0))
    crates(m)


def common(m, t, theme):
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


def awning(im):
    """가판 차양: 화면 맨 위 줄무늬 천."""
    a = np.array(im)
    y, x = np.mgrid[0:270, 0:480]
    u = x % 24 - 11.5
    lim = 13 + np.sqrt(np.maximum(0, 1 - (u / 12.4) ** 2)) * 7
    m = y < lim
    r = (x // 24) % 2 == 0
    for on, c in ((m & r, '#f27a66'), (m & ~r, '#fff6e2'), (m & (y > 11) & r, '#dc6254'), (m & (y > 11) & ~r, '#ecdcc0'), ((y >= lim - 1.2) & m, '#a85a50')):
        a[on, :3] = engine.rgb(c)
    return Image.fromarray(a)


STRIP, _BG = 18, None


def _strip(y):
    """배경 띠 하나. 경계 윤곽이 어긋나지 않게 위아래 2px를 더 그려 잘라 낸다."""
    im = _BG.render(480, STRIP + 4, 0, 2 - y, steps=110, start=520, far=1200, shadow=True)
    return np.array(im)[2:-2]


def scene(theme):
    global _BG
    t, m = T[theme], Model()
    engine.REMAP.clear()
    engine.REMAP.update(t.get('remap', {}))
    beach(m, t) if theme == 'beach' else indoor(m, t, theme)
    common(m, t, theme)
    _BG = m
    with get_context('fork').Pool() as pool:
        im = Image.fromarray(np.concatenate(pool.map(_strip, range(0, 270, STRIP), 1)))
    return awning(im) if theme == 'beach' else im
