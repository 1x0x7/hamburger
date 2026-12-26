"""재료와 패티. 4~5단계 명암과 진한 동색 외곽선으로 손님과 맞춘다.

쌓는 재료는 바닥(y=15)에 붙여 그리고, 한 겹에 LAYER_STEP px씩 올려 쌓는다.
"""
import numpy as np
from px import Px, edge, shift

LAYER_STEP = 5
#       외곽선     깊은 그늘   그늘      바탕      밝음      하이라이트
BUN = {
    False: ('#7a4320', '#c9803a', '#e29f50', '#f4bf72', '#fcd896', '#fff0c4'),
    True: ('#5a2c14', '#95501f', '#b96a2c', '#d88b40', '#eeab5c', '#ffd592'),
}
CRUMB = {False: ('#d9a868', '#f6d9a0', '#ffeec8'), True: ('#7d421c', '#b0682f', '#dc9c55')}


def seeds(p, pts, ramp):
    for x, y in pts:
        p.dots([(x, y + 1), (x + 1, y + 1), (x + 2, y + 1)], ramp[2])
        p.dots([(x, y), (x + 1, y)], '#fff8e0')
        p.dots([(x + 1, y)], '#ead3a0')


def bun_top(toasted):
    p = Px(48, 16)
    r, c = BUN[toasted], CRUMB[toasted]
    m = p.ell(23.5, 14.5, 21.8, 14.2, 2.3) & (p.yy >= 1)
    lum = p.light(p.ell(23.5, 12, 22, 12) , .1, 1)
    p.tone(m, lum + .04, r)
    p.fill(m & (p.yy == 12), r[1])
    p.fill(m & (p.yy == 13), c[2])
    p.fill(m & (p.yy == 14), c[1])
    if toasted:
        p.dots([(x, 13) for x in range(5, 43) if x % 7 < 4], c[0])
    p.fill(edge(m) | (m & (p.yy == 15)), r[0])
    p.line([(10, 6), (14, 4), (19, 3)], r[5])
    p.line([(9, 7), (12, 5)], r[5])
    seeds(p, [(15, 7), (22, 5), (28, 8), (32, 4), (38, 8), (10, 10), (20, 10), (34, 10)], r)
    return p


def bun_bottom(toasted):
    p = Px(48, 16)
    r, c = BUN[toasted], CRUMB[toasted]
    m = p.ell(23.5, 10.5, 21.8, 5.2, 4) & (p.yy >= 7)
    p.fill(m, r[3])
    p.fill(m & (p.yy == 11), r[4])
    p.fill(m & (p.yy == 13), r[2])
    p.fill(m & (p.yy == 14), r[1])
    p.fill(m & (p.xx > 40) & (p.yy > 10), r[2])
    p.fill(m & (p.yy == 8), c[2])
    p.fill(m & (p.yy == 9), c[1])
    g = np.random.default_rng(2)
    p.dots([(int(x), int(y)) for x, y in zip(g.integers(5, 43, 12), g.integers(8, 10, 12))], c[0])
    if toasted:
        p.dots([(x, 8) for x in range(5, 43) if x % 7 < 4], c[0])
    p.fill(edge(m) | (m & (p.yy == 15)), r[0])
    p.line([(6, 11), (13, 11)], r[5])
    return p


COOK = {
    'raw': ('#7e2a3e', '#b84a5c', '#d5697a', '#eb8c94', '#f8aeae', '#ffd0ca'),
    'good': ('#4e2620', '#84463a', '#a05c49', '#bd775c', '#d29478', '#e8b598'),
    'perfect': ('#381a0e', '#5e3018', '#7c4322', '#9c5b30', '#ba7a44', '#dfa566'),
    'burnt': ('#120e11', '#231d21', '#332c30', '#453d40', '#5b5254', '#7a7071'),
}


def patty_beef_grill(cook):
    p = Px(48, 24)
    r = COOK[cook]
    f = p.ell(23.5, 10, 21.8, 8.6, 2.4)
    m = f | shift(f, 0, 2) | shift(f, 0, 4)
    # 옆면
    p.fill(m, r[2])
    p.fill(m & ~shift(f, 0, 2), r[1])
    if cook == 'good':  # 옆면 가운데는 아직 분홍
        p.fill(shift(f, 0, 2) & ~shift(f, 0, 1) | (shift(f, 0, 3) & ~shift(f, 0, 2)), '#d58478')
    # 윗면: 울퉁불퉁한 고기 결
    g = np.random.default_rng(4)
    n = g.random((24, 48))
    n = (n + np.roll(n, 1, 1) + np.roll(n, 1, 0)) / 3 - .5
    lum = p.light(f) * .75 + .16 + n * .75
    p.tone(f, lum, r)
    p.fill(f & ~shift(f, 0, -1), r[4])  # 앞 모서리 빛
    if cook in ('perfect', 'burnt'):
        bar = np.zeros_like(f)
        for x in (9, 18, 27, 36):
            for k in (0, 1):
                bar |= p.poly([(x + 5 + k, 4), (x + k, 15), (x + k, 15)])
        inner = p.ell(23.5, 10, 19.5, 6.8, 2.4)
        p.fill(bar & inner, r[0] if cook == 'perfect' else '#1a1518')
        p.fill(shift(bar, 1, 0) & ~bar & inner & (n > -.05), r[4])
    if cook == 'perfect':  # 육즙
        for x, y in ((12, 5), (22, 4), (33, 12), (40, 9), (15, 13)):
            p.dots([(x, y), (x + 1, y)], '#ffe2a6')
            p.dots([(x + 2, y + 1)], '#eeb870')
    if cook == 'burnt':  # 재와 불씨
        for x, y in ((14, 11), (30, 6), (37, 13), (22, 15)):
            p.dots([(x, y)], '#ffb04a')
            p.dots([(x + 1, y), (x, y + 1)], '#d9481f')
    p.fill(edge(m), r[0])
    return p


def slab(p, y0, y1, ramp, n=3.4, tex=0.0, seed=1):
    """옆에서 본 한 겹."""
    m = p.ell(23.5, (y0 + y1) / 2, 21.6, (y1 - y0) / 2 + .6, n)
    v = np.random.default_rng(seed).random((16, 48)) - .5
    p.tone(m, .72 - (p.yy - (y0 + y1) / 2) * .16 - (p.xx - 20) * .008 + v * tex, ramp)
    p.fill(edge(m), ramp[0])
    return m


def patty_layer(cook='perfect'):
    p = Px(48, 16)
    slab(p, 8, 15, COOK[cook], 4, .7, 3)
    return p


def cheese():
    p = Px(48, 16)
    r = ('#8a4a12', '#d98a1c', '#f2a92a', '#ffc942', '#ffdf74', '#fff2ae')
    m = p.rect(2, 8, 45, 12, 0)
    for x, w, h in ((9, 7, 3), (24, 9, 3), (38, 6, 2)):
        m |= p.poly([(x - w, 12), (x + w, 12), (x, 12 + h)])
    p.fill(m, r[3])
    p.fill(m & (p.yy <= 10), r[4])
    p.fill(m & (p.yy == 9), r[5])
    p.fill(m & (p.yy == 13), r[2])
    p.fill(m & (p.yy >= 12) & (p.xx > 34), r[2])
    p.fill(edge(m), r[0])
    return p


def lettuce():
    p = Px(48, 16)
    r = ('#1f4a2a', '#2f7a36', '#4da23f', '#78c44c', '#a9de66', '#dcf59a')
    w = np.round(1.6 * np.sin(p.xx * .85) + .8 * np.sin(p.xx * .37 + 1))
    m = (p.yy >= 7 + (w < 0)) & (p.yy <= 13 + w) & (p.xx >= 1) & (p.xx <= 46) & (p.yy <= 15)
    p.tone(m, .72 + w * .16 - (p.yy - 11) * .12, r)
    p.dots([(x, 11) for x in range(5, 44, 7)] + [(x + 1, 12) for x in range(5, 44, 7)], r[5])
    p.fill(edge(m), r[0])
    return p


def tomato():
    p = Px(48, 16)
    r = ('#6a1420', '#b3262c', '#d83c34', '#f0584a', '#ff8566', '#ffc09a')
    for x0, x1 in ((2, 24), (23, 45)):
        m = p.rect(x0, 8, x1, 15, 1)
        p.fill(m, r[3])
        p.fill(m & (p.yy <= 11), r[4])
        p.fill(m & (p.yy == 14), r[1])
        for x in range(x0 + 4, x1 - 2, 6):
            p.dots([(x, 11), (x + 1, 11), (x, 12)], '#ffd98a')
        p.dots([(x0 + 2, 9), (x0 + 3, 9)], '#fff0d8')
        p.fill(edge(m), r[0])
    return p


SAUCE = {
    'sauce_ketchup': ('#6a1018', '#a81e24', '#cf2f2a', '#ea4a36', '#ff7a58', '#ffd0ac'),
    'sauce_mayo': ('#8a6a58', '#d9bd98', '#efdcb6', '#fdf1d2', '#fffae8', '#ffffff'),
    'sauce_bulgogi': ('#2a120e', '#4c2014', '#6d3118', '#8e4820', '#b86c30', '#f2b468'),
}


def sauce(name):
    p = Px(48, 16)
    r = SAUCE[name]
    m = p.ell(23.5, 10, 21, 2.6, 4)
    for x, h in ((7, 14), (14, 15), (22, 13), (30, 15), (39, 14)):
        m |= p.rect(x - 2, 11, x + 2, h, 1) | p.rect(x - 1, 11, x + 1, h)
    p.fill(m, r[3])
    p.fill(m & (p.xx % 8 > 5), r[2])
    p.fill(m & (p.yy <= 9), r[4])
    p.dots([(6, 9), (7, 9), (8, 9), (9, 9), (13, 11), (13, 12), (29, 11), (29, 12), (26, 9), (27, 9)], r[5])
    p.fill(edge(m), r[0])
    return p


def ingredient(name, toasted=False):
    """이름으로 재료 그림을 얻는다."""
    if name == 'bun_top':
        return bun_top(toasted)
    if name == 'bun_bottom':
        return bun_bottom(toasted)
    if name.startswith('sauce_'):
        return sauce(name)
    return {'patty_beef': patty_layer, 'cheese': cheese, 'lettuce': lettuce, 'tomato': tomato}[name]()


RECIPE = {'basic': ['patty_beef', 'sauce_ketchup'], 'cheese': ['patty_beef', 'cheese', 'sauce_ketchup'],
          'veggie': ['sauce_mayo', 'patty_beef', 'tomato', 'lettuce'],
          'bulgogi': ['sauce_mayo', 'patty_beef', 'sauce_bulgogi', 'lettuce']}


def burger(name, toasted=False):
    """주문 창용 64×64. 쌓는 그림을 그대로 쌓는다."""
    p = Px(64, 64)
    parts = ['bun_bottom', *RECIPE[name], 'bun_top']
    y = 48 - (64 - (16 + LAYER_STEP * (len(parts) - 1))) // 2
    for i, n in enumerate(parts):
        p.paste(ingredient(n, toasted), 8, y - i * LAYER_STEP)
    return p
