"""재료와 패티. 쌓는 재료는 바닥(y=15)에 붙여 그리고, 한 겹에 LAYER_STEP px씩 올려 쌓는다."""
from px import Px, edge

LAYER_STEP = 5
BUN = {  # 바탕, 밝음, 아주 밝음, 그늘, 테두리
    False: ('#f2b661', '#fbd58c', '#fff0bf', '#d98f42', '#8a4b26'),
    True: ('#d98a3c', '#efae58', '#ffd890', '#b5652a', '#6b3319'),
}


def bun_top(toasted):
    p = Px(48, 16)
    base, light, hi, dark, line = BUN[toasted]
    m = p.ell(23.5, 14.5, 21.8, 14.2, 2.3) & (p.yy >= 1)
    m &= ~((p.yy == 15) & ((p.xx < 4) | (p.xx > 43)))
    p.part(m, base, light, dark, None, 3)
    # 바닥 쪽 옅은 단면
    p.fill(m & (p.yy >= 13), '#c98a4a' if toasted else '#ffe6b0')
    p.fill(m & (p.yy == 12), dark)
    p.fill(edge(m) | (m & (p.yy == 15)), line)
    # 윤기
    p.dots([(x, 4) for x in range(12, 18)] + [(x, 5) for x in range(10, 14)] + [(9, 6), (10, 6), (8, 7)], hi)
    # 참깨
    for x, y in [(17, 7), (23, 3), (24, 8), (30, 5), (36, 8), (12, 9), (31, 10), (18, 11)]:
        p.dots([(x, y), (x + 1, y)], '#fffbe6')
        p.dots([(x, y + 1), (x + 1, y + 1)], dark)
    if toasted:
        p.dots([(x, 14) for x in range(6, 42) if x % 5 < 3], '#8a4b22')
    return p


def bun_bottom(toasted):
    p = Px(48, 16)
    base, light, hi, dark, line = BUN[toasted]
    m = p.rect(2, 7, 45, 15, 2) & ~((p.yy >= 14) & ((p.xx < 4 + (p.yy - 14) * 2) | (p.xx > 43 - (p.yy - 14) * 2)))
    p.fill(m, base)
    p.fill(m & (p.yy >= 13), dark)
    p.fill(m & (p.yy == 10), light)
    cut = m & (p.yy <= 9)
    p.fill(cut, '#c9803c' if toasted else '#ffe9b8')
    if toasted:
        p.dots([(x, 8) for x in range(5, 43) if x % 6 < 3], '#8f4c22')
        p.dots([(x, 9) for x in range(5, 43) if x % 6 in (3, 4)], '#e8a85c')
    else:
        p.dots([(x, 9) for x in range(5, 43) if x % 7 in (0, 1)], '#f5cf8c')
    p.fill(edge(m) | (m & (p.yy == 15)), line)
    p.dots([(x, 11) for x in range(7, 14)], hi)
    return p


COOK = {  # 윗면, 밝음, 그늘(옆면), 테두리, 얼룩
    'raw': ('#ee8089', '#f9a9a8', '#cf5a6b', '#8c3049', '#fbc4bd'),
    'good': ('#b9694a', '#d08a63', '#8f4a35', '#592a22', '#e09b84'),
    'perfect': ('#96552e', '#bd7a42', '#6d3920', '#40200f', '#e0a058'),
    'burnt': ('#40383b', '#5c5254', '#2a2427', '#151114', '#75686a'),
}


def patty_beef_grill(cook):
    p = Px(48, 24)
    top, light, side, line, spot = COOK[cook]
    body = p.ell(23.5, 10.5, 21.8, 8.8, 2.3) | p.ell(23.5, 14, 21.8, 8.8, 2.3) | p.rect(2, 10, 45, 14)
    face = p.ell(23.5, 10.5, 20.5, 7.6, 2.3)
    p.fill(body, side)
    p.fill(face, light)
    p.fill(face & p.ell(24.5, 11.5, 20, 7.3, 2.3), top)
    if cook in ('perfect', 'burnt'):  # 그릴 자국
        for c in (12, 21, 30, 39):
            s = (p.xx + (p.yy - 10) - c)
            p.fill(face & p.ell(23.5, 10.5, 18, 6, 2.3) & (s >= 0) & (s < 2), side)
    pts = [(9, 9), (14, 13), (18, 6), (24, 14), (28, 8), (34, 12), (37, 7), (21, 10), (31, 15), (12, 6)]
    for i, (x, y) in enumerate(pts):
        if cook != 'perfect' or i % 2 == 0:
            p.dots([(x, y)] + ([(x + 1, y)] if i % 3 else []), spot)
    if cook == 'raw':
        p.dots([(16, 10), (17, 10), (26, 11), (27, 11), (36, 10), (22, 5), (23, 5)], side)
    if cook == 'good':
        p.fill(body & ~face & (p.yy > 15) & (p.yy < 19), '#d07a6b')  # 옆면은 아직 분홍
    if cook == 'perfect':  # 육즙 윤기
        p.dots([(x, 5) for x in range(13, 18)] + [(10, 7), (11, 6), (12, 6)], '#ffd79a')
    if cook == 'burnt':  # 금과 불씨
        p.dots([(19, 8), (20, 9), (20, 10), (21, 11), (32, 9), (33, 10), (33, 11)], line)
        p.dots([(15, 12), (28, 5), (36, 12)], '#e2622f')
    p.fill(edge(body), line)
    return p
