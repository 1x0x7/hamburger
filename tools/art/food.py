"""재료와 패티. 손님과 같은 손그림풍: 검고 살짝 삐뚤한 외곽선, 단색에 가까운 채색.

쌓는 재료는 바닥(y=15)에 붙여 그리고, 한 겹에 LAYER_STEP px씩 올려 쌓는다.
"""
from px import Px, edge

LAYER_STEP = 5
INK = '#1f1b20'
BUN = {  # 바탕, 밝음, 단면
    False: ('#fbd9a0', '#fff0cf', '#fff6e2'),
    True: ('#e0994f', '#f3bd7c', '#a65f2c'),
}


def bun_top(toasted):
    p = Px(48, 16)
    base, hi, cut = BUN[toasted]
    m = p.blob(23.5, 14.5, 21.6, 13.6, 2.4, 2, .02)
    p.fill(m, base)
    p.fill(m & (p.yy >= 13), cut)
    p.ink(m & (p.yy < 13), base, INK)
    p.fill(m & (p.yy == 12), base)
    p.ink(m, base, INK)
    p.fill(m & (p.yy >= 13) & (p.xx > 2) & (p.xx < 45), cut)
    p.fill(m & (p.yy == 15), INK)
    p.line([(9, 8), (12, 5), (16, 4)], hi)
    p.line([(10, 8), (13, 5)], hi)
    for x, y in [(17, 7), (23, 4), (26, 8), (32, 5), (37, 9), (12, 10), (31, 11), (20, 11)]:
        p.dots([(x, y), (x + 1, y)], '#fffdf3' if toasted else INK)
    return p


def bun_bottom(toasted):
    p = Px(48, 16)
    base, hi, cut = BUN[toasted]
    m = p.blob(23.5, 11, 21.8, 4.9, 3.6, 5, .01) & (p.yy >= 7)
    p.fill(m, base)
    p.fill(m & (p.yy <= 9), cut)
    if toasted:
        p.dots([(x, 9) for x in range(5, 43) if x % 6 < 3], '#c77c3c')
    p.fill(edge(m) | (m & (p.yy == 15)), INK)
    p.line([(6, 11), (12, 11)], hi)
    return p


COOK = {  # 윗면, 옆면, 무늬
    'raw': ('#ffb3b8', '#f58f9b', '#ffdfe0'),
    'good': ('#cf8f70', '#e5a093', '#e8b89c'),
    'perfect': ('#a8693c', '#824a28', '#e0a765'),
    'burnt': ('#57504f', '#3b3536', '#8a8180'),
}


def patty_beef_grill(cook):
    p = Px(48, 24)
    top, side, spot = COOK[cook]
    f = p.blob(23.5, 10, 21.4, 8.6, 2.4, 3, .02)
    m = f | p.blob(23.5, 13.8, 21.4, 8.6, 2.4, 3, .02) | (p.rect(2, 10, 45, 14) & p.blob(23.5, 12, 21.6, 40, 2, 3, 0))
    p.fill(m, side)
    p.fill(f, top)
    if cook in ('perfect', 'burnt'):
        for x in (12, 21, 30):
            p.line([(x + 6, 5), (x, 14)], INK)
            p.line([(x + 7, 5), (x + 1, 14)], INK)
    dots = [(9, 9), (13, 13), (18, 6), (24, 14), (28, 7), (36, 12), (37, 7), (21, 10), (31, 14)]
    p.dots(dots if cook in ('raw', 'good') else dots[::3], spot)
    p.dots([(x + 1, y) for x, y in dots] if cook == 'raw' else [], spot)
    if cook == 'perfect':
        p.line([(8, 7), (12, 4)], '#ffe0a8')
        p.line([(38, 11), (40, 9)], '#ffe0a8')
    if cook == 'burnt':
        p.dots([(10, 12), (27, 10), (38, 9)], '#f0703a')
        p.dots([(11, 12), (38, 10)], '#f0703a')
    p.fill(edge(m), INK)
    return p
