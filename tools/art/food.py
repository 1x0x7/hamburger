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
