"""음식, 기계, 재료통, 가게. 손님과 같은 카메라로 찍는다."""
import numpy as np
from PIL import Image
from engine import Model, ball, block, box, cut, disc, limb, noise, ring, stamp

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
        m.add(cut(ball((0, y + 1, 0), (20.6, 13, 20.6)), block(-40, y - 40, -40, 40, y, 40, 0)), r,
              tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .05 + .03)
        g = np.random.default_rng(3)
        for i in range(17):
            a, d = i * 2.4, 3.6 * np.sqrt(i + .4)
            x, z = d * np.cos(a), d * np.sin(a)
            h = 13 * np.sqrt(max(0, 1 - (x * x + z * z) / 20.6 ** 2))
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
            q = np.stack([a, p[:, 1] - y - 1 + np.maximum(r - 17, 0) * .3, b], 1)
            return np.maximum(box((0, 0, 0), (17.6, 1.1, 17.6), .8)(q), r - 21.2) * .75   # 모서리가 빵 밖으로 살짝 늘어진다
        m.add(f, CHEESE)
        return 2
    if name == 'lettuce':
        def f(p):
            a, r = np.arctan2(p[:, 2], p[:, 0]), np.hypot(p[:, 0], p[:, 2])
            w = np.sin(a * 11) * np.clip((r - 11) / 9, 0, 1)
            return np.maximum(np.abs(p[:, 1] - y - 1.6 - w * 1.4) - .9, r - 21.4 - np.sin(a * 7) * .7) * .55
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
            R = 19.4 + 1.0 * np.sin(a * 6) + .7 * np.sin(a * 9 + 1)
            r = np.hypot(p[:, 0], p[:, 2])
            drip = np.maximum(r - 17.5, 0) * .5
            return np.maximum(np.abs(p[:, 1] - y - .9 + drip) - 1.0, r - R) * .6
        m.add(f, SAUCE[name], tex=lambda p: .05 + .1 * np.sin(np.hypot(p[:, 0] + 3, p[:, 2] + 2) * .8))
        return 1.8
    raise KeyError(name)


OFFSETS = {'bun_bottom': 5, 'bun_bottom_toasted': 5, 'patty_beef': 4, 'cheese': 3, 'lettuce': 3, 'tomato': 3,
           'sauce_ketchup': 2, 'sauce_mayo': 2, 'sauce_bulgogi': 2, 'bun_top': 11, 'bun_top_toasted': 11}
RECIPE = {'basic': ['patty_beef', 'sauce_ketchup'], 'cheese': ['patty_beef', 'cheese', 'sauce_ketchup'],
          'veggie': ['sauce_mayo', 'patty_beef', 'tomato', 'lettuce'],
          'bulgogi': ['sauce_mayo', 'patty_beef', 'sauce_bulgogi', 'lettuce']}
AX, AY = 24, 17.5      # 재료 바닥 중심이 놓이는 자리


def piece(name, toasted=False, cook='perfect', pad=0):
    m = Model()
    layer(m, name, 0.0, toasted, cook)
    return m.render(48 + 2 * pad, 32 + 2 * pad, AX + pad, AY + pad)


def burger(name, toasted=False):
    """주문 창 64×64. 게임에서 쌓는 것과 같은 그림·간격으로 쌓아 가운데 놓는다."""
    parts = ['bun_bottom', *RECIPE[name], 'bun_top']
    rise = sum(OFFSETS[n] for n in parts[:-1])
    im, y = Image.new('RGBA', (64, 64)), 16 + rise // 2
    for n in parts:
        im.alpha_composite(piece(n, toasted), (8, y))
        y -= OFFSETS[n]
    return im


# ---------- 재료통: 40×34 ----------
def tub(fill):
    """금속 통. fill(m)로 내용물을 담는다."""
    m = Model()
    m.add(cut(block(-19, 0, -13, 19, 11, 13, 1.6), block(-16.5, 2, -10.5, 16.5, 30, 10.5, 1)), STEEL)
    fill(m)
    return m.render(40, 34, 20, 23.5)


def bin_of(name):
    """내용물은 크게, 통 위로 솟게 담아 한눈에 구분한다."""
    def bun_top(m):
        for x in (-8.4, 8.4):
            m.add(ball((x, 9, 0), (8.6, 8.6, 9.4)), BUN)
            for a, b in ((-3, 2), (2, 3), (0, -2), (4, -1), (-4, -3), (0, 5)):
                m.add(ball((x + a, 9 + 8.6 * np.sqrt(1 - a * a / 74 - b * b / 88), b), (1.2, .8, .9)), PAPER)

    def bun_bottom(m):
        for x, y in ((-7.5, 8), (7.5, 11)):
            m.add(disc((x, y, 0), 9.4, 3, 1.6), BUN, [((lambda x, y: lambda p: (p[:, 1] > y + 2.4) & (np.hypot(p[:, 0] - x, p[:, 2]) < 7.6))(x, y), CRUMB)])

    def patty(m):
        for x, y in ((-7.5, 8), (7.5, 11)):
            m.add(disc((x, y, 0), 9.6, 2.6, 1.8), BEEF['raw'])
            for a, b in ((-4, -2), (1, -4), (4, 1), (-1, 3), (-5, 4), (3, 5)):
                m.add(ball((x + a, y + 2.5, b), (1.3, .5, 1)), BEEF['raw'][1:] + ('#ffe6dc',))

    def cheese(m):
        for i in range(4):
            m.add(box((-1.2 + i % 2 * 2.4, 6 + i * 2.5, 0), (12.5, 1.1, 9), .5), CHEESE)
        for x, z, r in ((-6, -3, 2), (3, 2, 2.4), (7, -4, 1.5), (-4, 5, 1.4)):
            m.add(disc((x, 14.6, z), r, .3, .1), CHEESE[1:3] * 3)

    def lettuce(m):
        for x, z, a in ((-9, -3, 0), (9, -3, 2), (0, -5, 4), (-6, 5, 1), (7, 5, 3)):
            def leaf(p, x=x, z=z, a=a):
                u, v = p[:, 0] - x, p[:, 2] - z
                t, r = np.arctan2(v, u), np.hypot(u, v)
                return np.maximum(np.abs(p[:, 1] - 10 - a * .5 - np.sin(t * 6 + a) * r * .16) - .8, r - 7.6 - np.sin(t * 5) * .7) * .5
            m.add(leaf, LEAF, [((lambda x, z: lambda p: np.abs(p[:, 0] - x - (p[:, 2] - z) * .3) < .8)(x, z), LEAF[2:] + LEAF[5:] * 2)])

    def tomato(m):
        m.add(ball((-8, 9, -1), (8.4, 7.4, 8.4)), TOMATO)
        for a in range(5):
            m.add(limb((-8, 16.4, -1), (-8 + 4 * np.cos(a * 1.26), 15.6, -1 + 4 * np.sin(a * 1.26)), 1.1, .7), LEAF)
        for x, y, z in ((8, 9, -2), (7, 11.5, 3)):
            c = lambda p, x=x, y=y, z=z: (p[:, 1] > y + .8) & (np.hypot(p[:, 0] - x, p[:, 2] - z) < 6) & (np.abs(np.sin(np.arctan2(p[:, 2] - z, p[:, 0] - x) * 2)) > .4) & (np.hypot(p[:, 0] - x, p[:, 2] - z) > 1.6)
            m.add(disc((x, y, z), 8, 1.4, .8), TOMATO, [(c, ('#a82a20', '#c8402a', '#f08848', '#ffa85c', '#ffc47c', '#ffd890'))])

    return tub({'bun_top': bun_top, 'bun_bottom': bun_bottom, 'patty_beef': patty, 'cheese': cheese, 'lettuce': lettuce, 'tomato': tomato}[name])


def bottle(name):
    """짜는 소스통."""
    c = SAUCE[name]
    m = Model()
    m.add(disc((0, 1, 0), 10.5, 1.4, 1), IRON)
    m.add(disc((0, 13, 0), 9.2, 11.5, 2.6), c, [(lambda p: (np.abs(p[:, 1] - 12) < 6) & (p[:, 2] > 0), PAPER)])
    m.add(limb((0, 24, 0), (0, 27, 0), 8, 4.4), c, group='n')
    m.add(disc((0, 27.5, 0), 5, 1.4, .8), PAPER if name != 'sauce_mayo' else BRASS)
    m.add(limb((0, 28, 0), (0, 36, 0), 2.8, 1.0), PAPER if name != 'sauce_mayo' else BRASS)
    im = m.render(24, 40, 12, 32.5)
    # 상표
    ic = {'sauce_ketchup': (['..gg..', '.gggg.', 'rrrrrr', 'rwrrrr', 'rrrrrr', '.rrrr.'], {'g': '#2f7a48', 'r': '#e23a30', 'w': '#ffb09a'}),
          'sauce_mayo': (['..oo..', '.owwo.', 'owwwwo', 'owyywo', 'owyywo', '.oooo.'], {'o': '#b88a58', 'w': '#fffdf0', 'y': '#ffc02c'}),
          'sauce_bulgogi': (['.r..r.', '..r..r', '.r..r.', 'bbbbbb', 'bllbbb', '.bbbb.'], {'r': '#e2504a', 'b': '#7e401e', 'l': '#b87440'})}[name]
    stamp(im, 9, 20, *ic)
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


def grill3():
    """3칸 업그레이드. 폭 134 안에 넣으려고 칸 사이를 좁혔다. 칸 중심 x = 24, 67, 110."""
    m = Model()
    body = block(-66, 0, -26, 66, 17, 26, 2)
    cs = (-43, 0, 43)
    for c in cs:
        body = cut(body, block(c - 20.5, 12, -22, c + 20.5, 40, 20, 1))
    m.add(body, STEEL, [(lambda p: (p[:, 2] > 25) & (p[:, 1] < 13), IRON)])
    n = noise((3, 3), 2)
    for c in cs:
        x0, x1 = c - 20, c + 20
        m.add(block(x0, 9, -22, x1, 12.4, 20, .1), FIRE, tex=lambda p: n(p[:, 0], p[:, 2]) * .9 - .12, glow=True)
        for i in range(8):
            m.add(limb((x0 + 3.2 + i * 4.8, 15.4, -22), (x0 + 3.2 + i * 4.8, 15.4, 20), .95, .95), IRON)
        m.add(limb((x0, 15, -1), (x1, 15, -1), 1, 1), IRON)
        for x in (c - 13, c + 13):
            m.add(ball((x, 7, 26.5), (3.6, 3.6, 2.4)), RED)
        m.add(block(c - 7, 3, 25, c + 7, 10, 26.6, .5), FIRE, tex=lambda p: -.25 + (p[:, 1] - 3) * -.02 + np.where(p[:, 0] % 4 < 1.2, -.4, 0.2), glow=True)
    return m.render(134, 64, 67, 40)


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


def cup(full=True, straw=True):
    m = Model()
    m.add(cut(disc((0, 9, 0), 7, 9, 1, .16), disc((0, 14, 0), 6, 8, .3, .16)), PAPER, [(lambda p: (np.abs(p[:, 1] - 8) < 3.6), RED)])
    if full:
        m.add(disc((0, 14, 0), 6.6, 1.2, .3), SOY, tex=lambda p: crumbs(p[:, 0], p[:, 2]) * .3)
        m.add(box((-2.4, 16, 1.4), (2.2, 1.8, 2.2), .6), GLASS[2:] + ('#e8fbff', '#ffffff'))
        m.add(box((2.6, 15.6, -1.6), (2.2, 1.8, 2.2), .6), GLASS[2:] + ('#e8fbff', '#ffffff'))
        if straw:
            m.add(limb((3, 12, 0), (7, 27, -3), 1.1, 1.1), KETCHUP)
    return m.render(32, 32, 16, 24.5)


def board():
    m = Model()
    m.add(block(-46, 0, -17, 46, 5, 17, 3), OAK, tex=lambda p: .05 * np.sin(p[:, 2] * 1.1 + np.sin(p[:, 0] / 12) * 1.4) + .02)
    m.add(disc((39, 5, 0), 3, .7, .2), WALNUT)
    return m.render(96, 32, 48, 19)


def trash():
    m = Model()
    m.add(cut(disc((0, 11, 0), 10.5, 11, 1.5, .12), disc((0, 17, 0), 10, 12, 1, .12)), STEEL, tex=lambda p: np.where(np.arctan2(p[:, 2], p[:, 0]) * 6 % 2 < .6, -.16, 0))
    m.add(ring((0, 22, 0), 11.6, 1.2), STEEL)
    m.add(ball((-2, 14, 1), (5, 4, 5)), PAPER)
    m.add(ball((4, 13, -3), (4, 4, 4)), BUN)
    return m.render(32, 34, 16, 25.8)


def truck():
    """배달 트럭. 옆면이 보인다."""
    m = Model()
    m.add(block(-43, 6, -12, 17, 40, 12, 2.5), PAPER, [(lambda p: (np.abs(p[:, 1] - 11) < 2.6) & (p[:, 2] > 10), RED), (lambda p: p[:, 1] > 39, PAPER)])
    m.add(block(15, 6, -11, 42, 20, 11, 3), RED)
    m.add(block(15, 16, -10.5, 35, 34, 10.5, 4), RED, [(lambda p: (p[:, 2] > 9.5) & (p[:, 0] > 20) & (p[:, 0] < 32) & (p[:, 1] > 20) & (p[:, 1] < 30), GLASS[2:] + ('#d8f4f4', '#ffffff')),
                                                    (lambda p: (p[:, 0] > 34) & (np.abs(p[:, 2]) < 8) & (p[:, 1] > 20), GLASS)])
    m.add(block(-44, 4, -11.5, 43, 8, 12.4, 1), IRON)
    for x in (-28, 28):
        m.add(ball((x, 6, 12), (7.4, 7.4, 3)), IRON)
        m.add(ball((x, 6, 14.6), (3.4, 3.4, 1.4)), STEEL)
    m.add(ball((42, 13, 8), (1.6, 2.4, 2.4)), BRASS)
    im = m.render(96, 48, 48, 37)
    stamp(im, 24, 14, ['....oooooooo....', '..oobbbbbbbboo..', '.obbwbbbwbbwbbo.', '.obbbbbbbbbbbbo.', 'oggggggggggggggo', '.oppppppppppppo.', '.obbbbbbbbbbbbo.', '..oooooooooooo..'],
          {'o': '#7a3c28', 'b': '#f0b25c', 'w': '#fff4cc', 'g': '#5cae54', 'p': '#8a4a2c'})
    return im


def hand():
    """튜토리얼 손. 손가락 끝은 (7, 2)."""
    # 화면 평면 위에 놓는다
    q = lambda x, y, d=0: (x, -y * .766 + d * .643, y * .643 + d * .766)
    glove = ('#5a3a5a', '#a88aa0', '#d8c0cc', '#f4e6e4', '#fffaf4', '#ffffff')
    m = Model()
    m.add(limb(q(-1, 0), q(-7, -11.5), 3.5, 2.9), glove, group='h', k=2)
    m.add(ball(q(3.5, 3.5), (8, 7, 6)), glove, group='h', k=2)
    m.add(limb(q(4, 0, 4), q(1.5, -5, 4), 3, 2.8), glove)
    m.add(limb(q(8.5, 2, 4), q(6.5, -3, 4), 3, 2.6), glove)
    m.add(limb(q(-1, 6, 3), q(-6.5, 3, 4), 3, 2.6), glove)
    m.add(limb(q(7, 9.5), q(8.4, 11.2), 6.4, 6.4), TEAL)
    return m.render(32, 32, 15.5, 15)
