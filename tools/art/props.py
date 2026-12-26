"""음식, 기계, 재료통, 가게. 손님과 같은 카메라로 찍는다."""
from multiprocessing import get_context
import numpy as np
from PIL import Image
from engine import C, S, Model, at, ball, block, box, cut, disc, limb, noise, plane, ring

STEEL = ('#1c2036', '#343d5a', '#56647f', '#8494a6', '#b6c4c8', '#eef4e6')
IRON = ('#120f20', '#201c34', '#322c48', '#4a435e', '#6c6478', '#9a92a0')
OAK = ('#3a1a26', '#64302e', '#904b34', '#ba6d3e', '#dc9450', '#f8c678')
WALNUT = ('#22121f', '#3b1f2c', '#573033', '#76453a', '#996247', '#c08a5c')
BRICK = ('#2a1626', '#4a2434', '#6f3640', '#934c48', '#b46a54', '#d49468')
SLATE = ('#1c1a30', '#2b2a46', '#3e3f5e', '#555a78', '#737c94', '#9aa6b4')
RED = ('#3c1028', '#7a1a36', '#b62c3e', '#e2504a', '#f98262', '#ffc098')
TEAL = ('#0f2838', '#184a56', '#24716e', '#38988a', '#62c0a0', '#aae6c0')
LEAF = ('#12302e', '#1d5240', '#2f7a48', '#54a350', '#8dca5c', '#cdec88')
BRASS = ('#4a2418', '#8a4a1e', '#c27a2a', '#eaae40', '#ffd76c', '#fff5bc')
PAPER = ('#6a4a48', '#b08e78', '#d8b894', '#f0dab4', '#fcefd2', '#fffbee')
GLASS = ('#12183a', '#1c2a58', '#284478', '#3a6698', '#64a0c0', '#b4e4e8')
FIRE = ('#6a1424', '#b42c22', '#ec5c22', '#ff9430', '#ffc850', '#fff2a4')
BUN = ('#6a2f22', '#a85c30', '#d48840', '#f0b25c', '#ffd486', '#fff0bc')
TOAST = ('#4a1c1a', '#7e3a22', '#aa5a2a', '#cf803a', '#eaa552', '#ffd484')
CRUMB = ('#8a5434', '#c89458', '#e6bc7c', '#f8dca4', '#fff0c8', '#fffbe8')
BEEF = {
    'raw': ('#701c3c', '#a83650', '#d05a66', '#ec8484', '#fbaaa0', '#ffd4c4'),
    'good': ('#4a1e24', '#763832', '#9c5644', '#be785a', '#d89a76', '#f0c4a0'),
    'perfect': ('#30120f', '#542416', '#78391e', '#9c5429', '#c07a3c', '#ecb062'),
    'burnt': ('#0e0b14', '#1a1620', '#28222c', '#3a323a', '#50474c', '#746a6a'),
}
CHEESE = ('#8a3e10', '#c8741a', '#eea024', '#ffc63c', '#ffe26c', '#fff6b4')
TOMATO = ('#5e0e24', '#9c1c2a', '#d23630', '#f05c42', '#ff8c64', '#ffcaa0')
KETCHUP = ('#5a0a1c', '#941420', '#c82626', '#ec4632', '#ff7c58', '#ffc8a8')
MAYO = ('#8a6a68', '#c4a894', '#e6d2b0', '#f8ecd0', '#fffaea', '#ffffff')
SOY = ('#1e0c12', '#3a1814', '#5a2818', '#7e401e', '#ac642c', '#e6a458')
SAUCE = {'sauce_ketchup': KETCHUP, 'sauce_mayo': MAYO, 'sauce_bulgogi': SOY}
crumbs, fine = noise((1.6, 1.6), 1), noise((1, 1), 8)


# ---------- 쌓는 재료: 48×32, 지름 약 42 ----------
def layer(m, name, y=0.0, toasted=False, cook='perfect'):
    """모형 m의 높이 y에 재료 한 겹을 얹고 두께를 돌려준다."""
    if name == 'bun_bottom':
        r = TOAST if toasted else BUN
        m.add(disc((0, y + 3, 0), 20, 3, 2.6), r, [(lambda p: p[:, 1] > y + 5.4, TOAST[1:] + ('#ffe2a0',) if toasted else CRUMB)],
              lambda p: np.where(p[:, 1] > y + 5.4, crumbs(p[:, 0], p[:, 2]) * .22, 0))
        return 6
    if name == 'bun_top':
        r = TOAST if toasted else BUN
        m.add(cut(ball((0, y + 1, 0), (20.6, 13.5, 20.6)), block(-40, y - 40, -40, 40, y, 40, 0)), r,
              tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .05 + .03)
        g = np.random.default_rng(3)
        for i in range(17):
            a, d = i * 2.4, 3.6 * np.sqrt(i + .4)
            x, z = d * np.cos(a), d * np.sin(a)
            h = 13.5 * np.sqrt(max(0, 1 - (x * x + z * z) / 20.6 ** 2))
            m.add(ball((x, y + 1 + h, z), (1.5, .8, 1.0)), ('#b8803e', '#dcb070', '#fff0c4', '#fff8dc', '#fffdf0', '#ffffff'))
        return 14
    if name == 'patty_beef':
        t = noise((2, 2), 5)
        bars = [(lambda p: (np.abs((p[:, 0] + p[:, 2] * .5) % 9 - 4.5) < 1.2) & (p[:, 1] > y + 4), BEEF[cook][:1] * 3 + BEEF[cook][:3])] if cook in ('perfect', 'burnt') else []
        m.add(lambda p: disc((0, y + 2.8, 0), 20.6, 2.8, 2.2)(p) + t(p[:, 0], p[:, 2] + p[:, 1]) * .8, BEEF[cook], bars,
              lambda p: t(p[:, 0], p[:, 2]) * .22 + fine(p[:, 0], p[:, 2]) * .08)
        if cook == 'burnt':
            for x, z in ((-9, 4), (5, -7), (11, 6), (-2, 11)):
                m.add(ball((x, y + 5.4, z), 1.1), FIRE, glow=True)
        return 5.4
    if name == 'cheese':
        def f(p):
            a = (p[:, 0] + p[:, 2]) * .7071
            b = (p[:, 0] - p[:, 2]) * .7071
            r = np.hypot(p[:, 0], p[:, 2])
            q = np.stack([a, p[:, 1] - y - 1 + np.maximum(r - 18.5, 0) * .75, b], 1)
            return box((0, 0, 0), (18.3, 1.1, 18.3), .8)(q) * .75
        m.add(f, CHEESE, tex=lambda p: np.full(len(p), -.08))
        return 2
    if name == 'lettuce':
        def f(p):
            a, r = np.arctan2(p[:, 2], p[:, 0]), np.hypot(p[:, 0], p[:, 2])
            w = np.sin(a * 11) * np.clip((r - 11) / 9, 0, 1)
            return np.maximum(np.abs(p[:, 1] - y - 1.6 - w * 1.9) - .9, r - 22 - np.sin(a * 7) * .9) * .55
        m.add(f, LEAF, tex=lambda p: np.where(np.abs(np.sin(np.arctan2(p[:, 2], p[:, 0]) * 5.5)) < .12, .16, .06))
        return 3
    if name == 'tomato':
        for x, z in ((-9.5, 5), (9.5, 5), (0, -9)):
            c = (lambda x, z: lambda p: (np.hypot(p[:, 0] - x, p[:, 2] - z) < 8.6) & (p[:, 1] > y + 2.2) & (np.abs(np.sin(np.arctan2(p[:, 2] - z, p[:, 0] - x) * 2.5)) > .45) & (np.hypot(p[:, 0] - x, p[:, 2] - z) > 3))(x, z)
            m.add(disc((x, y + 1.5, z), 11, 1.5, 1), TOMATO, [(c, ('#a82a20', '#c8402a', '#ee7a3c', '#ff9c50', '#ffba6c', '#ffd890'))], lambda p: np.full(len(p), -.25))
        return 3
    if name in SAUCE:
        def f(p):
            a = np.arctan2(p[:, 2], p[:, 0])
            R = 18.4 + 1.8 * np.sin(a * 6) + 1.2 * np.sin(a * 9 + 1)
            r = np.hypot(p[:, 0], p[:, 2])
            drip = np.maximum(r - 17.5, 0) * .8
            return np.maximum(np.abs(p[:, 1] - y - .9 + drip) - 1.0, r - R) * .6
        m.add(f, SAUCE[name], tex=lambda p: .05 + .1 * np.sin(np.hypot(p[:, 0] + 3, p[:, 2] + 2) * .8))
        return 1.8
    raise KeyError(name)


def stack(names, w=64, h=64, base=None, toasted=False, plate=False):
    m, y = Model(), 0.0
    if plate:
        m.add(disc((0, 1, 0), 24, 1.2, 1, .3), PAPER)
        y = 2.0
    for n in names:
        y += layer(m, n, y, toasted)
    return m.render(w, h, w / 2, base or h - 16.5)


# ---------- 재료통: 40×34 ----------
def tub(fill):
    """금속 통. fill(m)로 내용물을 담는다."""
    m = Model()
    m.add(cut(block(-19, 0, -13, 19, 11, 13, 1.6), block(-16.5, 2, -10.5, 16.5, 30, 10.5, 1)), STEEL)
    fill(m)
    return m.render(40, 34, 20, 23.5)


def bin_of(name):
    g = np.random.default_rng(5)

    def buns(top):
        def f(m):
            for x, z in ((-8.5, -5), (8.5, -5), (-8.5, 5), (8.5, 5)):
                if top:
                    m.add(ball((x, 8.5, z), (8, 6.5, 6.6)), BUN)
                    for a, b in ((-2, 1), (2, 2), (0, -2), (3, -1), (-3, -2)):
                        m.add(ball((x + a, 8.5 + 6.4 * np.sqrt(1 - (a * a / 64 + b * b / 43)), z + b), .8), PAPER)
                else:
                    m.add(disc((x, 9.5, z), 7.8, 2.6, 1.8), BUN, [(lambda p: p[:, 1] > 11.6, CRUMB)], lambda p: np.where(p[:, 1] > 11.6, -.3 + crumbs(p[:, 0], p[:, 2]) * .25, 0))
        return f

    def patty(m):
        for x, y in ((-8, 6), (8, 6), (-8, 10), (8, 10)):
            m.add(disc((x, y, 1), 8, 1.8, 1.4), BEEF['raw'], tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .25)

    def cheese(m):
        for i in range(5):
            m.add(box((-7 + i % 2 * 1.5, 5 + i * 1.7, 0), (8, .8, 8.5), .5), CHEESE, tex=lambda p: np.full(len(p), -.08))
            m.add(box((9 - i % 2 * 1.5, 4 + i * 1.7, .5), (7, .8, 8.5), .5), CHEESE, tex=lambda p: np.full(len(p), -.08))

    def lettuce(m):
        for i in range(16):
            m.add(ball((g.uniform(-13, 13), 9 + g.uniform(0, 4), g.uniform(-8, 8)), (5.2, 1.6, 4.4)), LEAF, tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .3)

    def tomato(m):
        for x, z, h in ((-10, -4, 9), (0, -5, 10), (10, -4, 9), (-6, 5, 10), (6, 5, 11)):
            c = (lambda x, z: lambda p: (np.hypot(p[:, 0] - x, p[:, 2] - z) < 4.6) & (np.hypot(p[:, 0] - x, p[:, 2] - z) > 1.4) & (p[:, 1] > h + .8))(x, z)
            m.add(disc((x, h, z), 6.4, 1.4, 1), TOMATO, [(c, ('#a82a20', '#c8402a', '#ee7a3c', '#ff9c50', '#ffba6c', '#ffd890'))], lambda p: np.full(len(p), -.25))

    return tub({'bun_top': buns(1), 'bun_bottom': buns(0), 'patty_beef': patty, 'cheese': cheese, 'lettuce': lettuce, 'tomato': tomato}[name])


def bottle(name):
    """짜는 소스통."""
    c = SAUCE[name]
    m = Model()
    m.add(disc((0, 1, 0), 10.5, 1.4, 1), IRON)
    m.add(disc((0, 13, 0), 8, 11.5, 2.4), c, [(lambda p: (np.abs(p[:, 1] - 12) < 5) & (p[:, 2] > 0), PAPER)])
    m.add(limb((0, 24, 0), (0, 27, 0), 7.2, 4), c, group='n')
    m.add(disc((0, 27.5, 0), 5, 1.4, .8), PAPER if name != 'sauce_mayo' else BRASS)
    m.add(limb((0, 28, 0), (0, 36, 0), 2.8, 1.0), PAPER if name != 'sauce_mayo' else BRASS)
    im = m.render(24, 40, 12, 32.5)
    # 상표
    ic = {'sauce_ketchup': (['.gg.', 'rrrr', 'rrrr', '.rr.'], {'g': '#2f7a48', 'r': '#e23a30'}),
          'sauce_mayo': (['.oo.', 'owwo', 'owyo', '.oo.'], {'o': '#c89a60', 'w': '#fffbe8', 'y': '#ffc63c'}),
          'sauce_bulgogi': (['.r.r', 'brbb', 'bbbb', '.bb.'], {'r': '#e2504a', 'b': '#7e401e'})}[name]
    from engine import stamp
    stamp(im, 10, 21, *ic)
    return im


# ---------- 기계 ----------
def grill():
    m = Model()
    m.add(cut(cut(block(-54, 0, -26, 54, 17, 26, 2), block(-50, 12, -22, -1.5, 40, 20, 1)), block(1.5, 12, -22, 50, 40, 20, 1)), STEEL,
          [(lambda p: (p[:, 2] > 25) & (p[:, 1] < 13), IRON)])
    n = noise((3, 3), 2)
    for s in (-1, 1):
        x0, x1 = (s * 25.7 - 24, s * 25.7 + 24)
        m.add(block(x0, 9, -22, x1, 12.4, 20, .1), FIRE, tex=lambda p: n(p[:, 0], p[:, 2]) * .9 - .12, glow=True)
        for i in range(10):
            m.add(limb((x0 + 2.4 + i * 4.8, 15.4, -22), (x0 + 2.4 + i * 4.8, 15.4, 20), .95, .95), IRON)
        m.add(limb((x0, 15, -1), (x1, 15, -1), 1, 1), IRON)
    for x in (-40, -24, 24, 40):
        m.add(ball((x, 7, 26.5), (3.6, 3.6, 2.4)), RED)
    m.add(block(-10, 3, 25, 10, 10, 26.6, .5), FIRE, tex=lambda p: -.25 + (p[:, 1] - 3) * -.02 + np.where(p[:, 0] % 4 < 1.2, -.4, 0.2), glow=True)
    return m.render(112, 64, 56, 40)


def toaster():
    m = Model()
    b = block(-19, 3, -11, 19, 25, 11, 6)
    for z in (-4.2, 4.2):
        b = cut(b, block(-14, 14, z - 2, 14, 60, z + 2, .3))
    m.add(b, TEAL, [(lambda p: p[:, 1] < 6, STEEL)])
    for z in (-4.2, 4.2):
        m.add(block(-14, 10, z - 2, 14, 15, z + 2, 0), FIRE, glow=True, tex=lambda p: np.where(p[:, 0] % 4 < 1.4, .2, -.1))
    m.add(block(18.5, 13, -2, 22.5, 17, 3, 1), BRASS)
    m.add(block(-9, 10, 10, 9, 18, 12, 1), BRASS)
    for x in (-14, 14):
        m.add(ball((x, 2, 8), 2.6), IRON)
    return m.render(48, 48, 23, 32)


def drink(cup_level=None):
    m = Model()
    m.add(cut(block(-20, 0, -14, 20, 50, 14, 3), block(-15, 6, -4, 15, 33, 40, 2)), RED)
    m.add(block(-15, 3, -4, 15, 6.4, 14, .6), STEEL, tex=lambda p: np.where((p[:, 0] % 4 < 1.3) & (p[:, 1] > 6), -.4, 0))
    m.add(limb((0, 33, 4), (0, 29, 4), 3, 2), STEEL)
    m.add(block(-14, 36, 13, 14, 47, 15, 1), PAPER)
    m.add(ball((-6, 41, 15), 2.6), KETCHUP)
    m.add(block(0, 43, 14.6, 11, 45, 15.6, .3), SOY)
    m.add(block(0, 39, 14.6, 8, 40.6, 15.6, .3), SOY)
    m.add(disc((0, 53, -3), 8, 4, 2), STEEL)
    m.add(ball((0, 58, -3), (5, 2, 5)), RED)
    for x in (9, 13):
        m.add(ball((x, 35, 14.4), 1.1), LEAF if x == 9 else BRASS, glow=True)
    return m.render(48, 64, 24, 53)


def cup(full=True):
    m = Model()
    m.add(cut(disc((0, 9, 0), 7, 9, 1, .16), disc((0, 14, 0), 6, 8, .3, .16)), PAPER, [(lambda p: (np.abs(p[:, 1] - 8) < 3.6), RED)])
    if full:
        m.add(disc((0, 14, 0), 6.6, 1.2, .3), SOY, tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .3)
        m.add(box((-2.4, 16, 1.4), (2.2, 1.8, 2.2), .6), GLASS[2:] + ('#e8fbff', '#ffffff'))
        m.add(box((2.6, 15.6, -1.6), (2.2, 1.8, 2.2), .6), GLASS[2:] + ('#e8fbff', '#ffffff'))
        m.add(limb((3, 12, 0), (7, 27, -3), 1.1, 1.1), KETCHUP)
    return m.render(32, 32, 16, 24.5)


def board():
    m = Model()
    m.add(block(-46, 0, -17, 46, 5, 17, 3), OAK, tex=lambda p: .05 * np.sin(p[:, 2] * 1.1 + np.sin(p[:, 0] / 12) * 1.4) + .02)
    m.add(ring((0, 5, 0), 24, .7), OAK[:4] + OAK[2:4])
    m.add(disc((39, 5, 0), 3, .7, .2), WALNUT)
    return m.render(96, 32, 48, 19)


def trash():
    m = Model()
    m.add(cut(disc((0, 11, 0), 10.5, 11, 1.5, .12), disc((0, 17, 0), 10, 12, 1, .12)), STEEL, tex=lambda p: np.where(np.arctan2(p[:, 2], p[:, 0]) * 6 % 2 < .6, -.16, 0))
    m.add(ring((0, 22, 0), 11.6, 1.2), STEEL)
    m.add(ball((-2, 14, 1), (5, 4, 5)), PAPER)
    m.add(ball((4, 13, -3), (4, 4, 4)), BUN)
    return m.render(32, 34, 16, 25)


# ---------- 가게 ----------
ZW = 116.0      # 뒷벽
LANTERNS = ((132, 58), (338, 58), (452, 58))   # x, 높이


def shop():
    m = Model()
    g = np.random.default_rng(12)
    plank = noise((1, 1), 21)
    knots = noise((7, 1.4), 22)

    def floor(p):
        r = np.floor(p[:, 2] / 13)
        sh = (p[:, 0] + (r % 3) * 37)
        line = (p[:, 2] % 13 < 1.5) | (sh % 74 < 1.2)
        return np.where(line, -.26, plank(r + np.floor(sh / 74) * 5, r) * .16 + knots(p[:, 0], p[:, 2]) * .07 - .10)
    m.add(plane(0), WALNUT, tex=floor)

    # 뒷벽: 벽돌 아래에 나무 허리벽
    def bricks(p):
        r = np.floor(p[:, 1] / 7)
        u = p[:, 0] + (r % 2) * 8
        line = (p[:, 1] % 7 < 1.3) | (u % 16 < 1.3)
        return np.where(line, -.2, plank(np.floor(u / 16), r) * .2) + .12
    m.add(block(-20, 0, ZW - 20, 500, 140, ZW, 0), BRICK, tex=bricks)
    m.add(block(-20, 0, ZW - 4, 500, 26, ZW + 2.5, 0), WALNUT, tex=lambda p: np.where(p[:, 0] % 12 < 1.5, -.22, .1))
    m.add(block(-20, 25, ZW - 4, 500, 29, ZW + 5, 1), OAK)

    # 창
    x0, x1, y0, y1 = 176, 296, 36, 90
    sky = lambda p: np.clip((y1 - p[:, 1]) / 90 - .55, -.6, .3) + np.where(np.abs((p[:, 0] + p[:, 1] * 1.0) % 60 - 30) < 5, .12, 0)
    hs = g.integers(8, 34, 40)

    def city(p):
        return p[:, 1] < y0 + hs[np.clip((p[:, 0] / 11).astype(int), 0, 39)]
    lit = noise((3.5, 5), 31)
    m.add(block(x0, y0, ZW - 2, x1, y1, ZW + 1, 0), GLASS, [
        (city, ('#141230', '#1a1840', '#1e1c48', '#26265a', '#2c2e66', '#34386e')),
        (lambda p: city(p) & (lit(p[:, 0], p[:, 1]) > .24) & (p[:, 0] % 3.5 > 1.2) & (p[:, 1] % 5 > 2), ('#ff9a3c', '#ffb850', '#ffc85c', '#ffd870', '#ffe890', '#fff')) if False else
        (lambda p: city(p) & (lit(p[:, 0], p[:, 1]) > .24) & (p[:, 0] % 3.5 > 1.2) & (p[:, 1] % 5 > 2), ('#ff9a3c', '#ffb850', '#ffc85c', '#ffd870', '#ffe890', '#fff6c0'))], sky, glow=True)
    for a, b, c, d in ((x0 - 4, y0 - 5, x1 + 4, y0), (x0 - 4, y1, x1 + 4, y1 + 5), (x0 - 4, y0, x0, y1), (x1, y0, x1 + 4, y1), (x0 + 38, y0, x0 + 41, y1), (x1 - 41, y0, x1 - 38, y1)):
        m.add(block(a, b, ZW - 2, c, d, ZW + 5, 1), OAK)
    m.add(block(x0 - 8, y0 - 8, ZW, x1 + 8, y0 - 4, ZW + 10, 1), OAK)
    for x, r in ((186, LEAF), (236, RED), (284, LEAF)):    # 창턱 화분
        m.add(disc((x, y0, ZW + 6), 4, 4, 1, .15), BRASS if r is RED else RED)
        for i in range(7):
            m.add(ball((x + g.uniform(-5, 5), y0 + 7 + g.uniform(0, 4), ZW + 6 + g.uniform(-2, 3)), 2.9), LEAF)
        if r is RED:
            for i in range(4):
                m.add(ball((x + g.uniform(-5, 5), y0 + 11 + g.uniform(-1, 2), ZW + 9), 1.7), RED)

    # 선반: 왼쪽과 오른쪽
    def shelf(a, b, y):
        m.add(block(a, y, ZW, b, y + 3, ZW + 12, .8), OAK)
        x = a + 6
        while x < b - 5:
            k = int(g.integers(0, 5))
            if k == 0:
                c = [LEAF, SOY, TEAL][int(g.integers(0, 3))]
                m.add(disc((x, y + 8, ZW + 6), 3, 5, 1), c, [(lambda p, y=y: np.abs(p[:, 1] - y - 7) < 2, PAPER)])
                m.add(limb((x, y + 13, ZW + 6), (x, y + 17, ZW + 6), 1.6, 1.3), c)
                x += 9
            elif k == 1:
                m.add(disc((x + 1, y + 7, ZW + 6), 4.4, 4.4, 1), [RED, BRASS, LEAF][int(g.integers(0, 3))])
                m.add(disc((x + 1, y + 12, ZW + 6), 4.8, 1.2, .5), WALNUT)
                x += 12
            elif k == 2:
                for i in range(4):
                    m.add(disc((x + 2, y + 4 + i * 1.8, ZW + 6), 6, .8, .6), PAPER)
                x += 15
            elif k == 3:
                m.add(disc((x + 2, y + 7, ZW + 6), 5.6, 4.2, 1.6), BRASS)
                m.add(ball((x + 2, y + 12, ZW + 6), (5.4, 1.6, 5.4)), BRASS)
                m.add(ball((x + 2, y + 14, ZW + 6), 1.2), WALNUT)
                x += 15
            else:
                m.add(disc((x + 1, y + 5.5, ZW + 6), 3.4, 2.8, .8, .2), RED)
                for i in range(6):
                    m.add(ball((x + 1 + g.uniform(-4, 4), y + 10 + g.uniform(0, 4), ZW + 6 + g.uniform(-2, 3)), 2.6), LEAF)
                x += 11
    shelf(4, 118, 48)
    shelf(4, 118, 72)
    shelf(352, 398, 60)
    shelf(352, 398, 38)

    # 문
    m.add(block(404, 0, ZW - 2, 448, 82, ZW + 4, 1), OAK)
    m.add(block(409, 0, ZW, 443, 77, ZW + 6, 1), TEAL)
    m.add(block(415, 38, ZW + 4, 437, 68, ZW + 6.6, .5), GLASS, tex=lambda p: -.15 + np.where(np.abs((p[:, 0] + p[:, 1]) % 40 - 20) < 4, .16, 0), glow=True)
    m.add(block(425, 38, ZW + 4, 427, 68, ZW + 8, .3), OAK)
    m.add(ball((438, 32, ZW + 7), 2), BRASS)
    m.add(block(417, 14, ZW + 4, 435, 32, ZW + 7, .8), TEAL)

    # 벽 등
    for x, y in LANTERNS:
        m.add(limb((x, y + 14, ZW), (x, y + 14, ZW + 8), 1.2, 1.2), IRON)
        m.add(limb((x, y + 14, ZW + 8), (x, y + 8, ZW + 8), .8, .8), IRON)
        m.add(disc((x, y + 7, ZW + 8), 4.6, 1.4, .8), IRON)
        m.add(disc((x, y + 1, ZW + 8), 3.6, 5, 1), FIRE, glow=True, tex=lambda p: np.full(len(p), .2))
        m.add(disc((x, y - 4, ZW + 8), 4.4, 1.2, .8), IRON)

    # 바닥 소품: 화분, 통, 상자, 줄 서는 깔개
    m.add(block(150, 0, 183, 474, .8, 214, .4), RED, [(lambda p: (np.abs(p[:, 2] - 198.5) > 11.5) & (np.abs(p[:, 2] - 198.5) < 13.5), BRASS)],
          lambda p: np.where((p[:, 0] + p[:, 2]) % 6 < 1.4, -.08, -.02) - .12)
    m.add(disc((140, 9, 152), 9, 9, 2, .15), RED)
    for i in range(24):
        a, h = i * 2.4, i / 24
        m.add(ball((140 + 13 * np.sqrt(1 - h * .8) * np.cos(a), 21 + h * 20, 152 + 11 * np.sqrt(1 - h * .8) * np.sin(a)), 5), LEAF)
    for x, z, y in ((464, 138, 0), (446, 150, 0)):
        m.add(disc((x, y + 13, z), 11, 13, 3), OAK, [(lambda p: (np.abs(p[:, 1] - 5) < 1.4) | (np.abs(p[:, 1] - 21) < 1.4), IRON)], lambda p: np.where(np.arctan2(p[:, 2] - 144, p[:, 0] - 455) * 8 % 2 < .3, -.12, 0))
    m.add(block(12, 0, 132, 40, 22, 158, 1), OAK, tex=lambda p: np.where((p[:, 1] % 7.5 < 1.3) & (p[:, 1] < 21) | (p[:, 0] % 7 < 1.2) & (p[:, 1] > 21), -.28, 0))
    for i in range(9):
        m.add(ball((18 + (i % 3) * 8, 24 + (i % 2) * 2, 138 + (i // 3) * 7), 4.4), TOMATO if i % 3 else LEAF)
    m.add(block(46, 0, 128, 72, 18, 152, 1), OAK, tex=lambda p: np.where((p[:, 1] % 6 < 1.3) | (p[:, 0] % 6.5 < 1.2) & (p[:, 1] > 17), -.28, 0))
    m.add(ball((59, 24, 140), (12, 8, 10)), PAPER, tex=lambda p: crumbs(p[:, 0], p[:, 1]) * .08 - .1)

    # 손님 앞 카운터
    m.add(block(-20, 0, 246, 500, 24, 268, 0), WALNUT, tex=lambda p: np.where(p[:, 0] % 24 < 1.6, -.2, .02))
    grain = lambda p: .04 * np.sin(p[:, 2] * 1.5 + np.sin(p[:, 0] / 19) * 1.6) + np.where(p[:, 0] % 96 < 1.2, -.25, 0)
    m.add(block(-20, 22, 243, 500, 27, 271, 1.6), OAK, tex=grain)
    for x in range(4, 480, 24):
        m.add(ball((x, 24.5, 271), 1), BRASS)

    # 주방 작업대
    m.add(block(-20, 0, 262, 139, 14, 426, 1), SLATE, tex=lambda p: np.where((p[:, 0] % 20 < 1.3) | (p[:, 2] % 26 < 1.8), -.2, plank(np.floor(p[:, 0] / 20), np.floor(p[:, 2] / 26)) * .1))
    m.add(block(141, 0, 262, 289, 15, 426, 1), OAK, tex=lambda p: np.where((p[:, 2] % 23 < 1.7), -.24, plank(np.floor(p[:, 2] / 23), np.floor(p[:, 2] / 23)) * .16 + .05 * np.sin(p[:, 2] * 1.2 + np.sin(p[:, 0] / 15) * 1.8)) - .06)
    m.add(block(291, 0, 262, 500, 14, 426, 1), WALNUT, tex=lambda p: np.where((p[:, 0] - 291) % 44 < 1.5, -.18, knots(p[:, 2], p[:, 0]) * .1))
    for x in (140, 290):
        m.add(block(x - 3, 0, 262, x + 3, 17, 427, 1), BRASS[:1] + BRASS[:5])
    return strips(m)


def _strip(y):
    """배경 한 줄 띠. 경계 윤곽이 어긋나지 않게 위아래 2px를 더 그려 잘라 낸다."""
    im = _BG.render(480, STRIP + 4, 0, 2 - y, steps=110, start=520, far=1200, shadow=True)
    return np.array(im)[2:-2]


STRIP, _BG = 18, None


def strips(m):
    """넓은 배경은 띠로 나눠 동시에 그린다."""
    global _BG
    _BG = m
    with get_context('fork').Pool() as pool:
        return Image.fromarray(np.concatenate(pool.map(_strip, range(0, 270, STRIP), 1)))
