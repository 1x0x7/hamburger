"""손님. 64×64, 정면으로 앉은 통통한 동물. 표정: happy wait sad angry.

공통 뼈대(몸·손발·얼굴)에 종마다 귀·꼬리·무늬·색을 더한다. 중심축은 x=31.5.
"""
import numpy as np
from px import Px, edge, shift

MOODS = ('happy', 'wait', 'sad', 'angry')
#          외곽선     깊은 그늘   그늘      바탕      밝음      하이라이트
WHITE = ('#7d5d57', '#cdb1a6', '#e6d3c6', '#fbf1e6', '#fffaf2', '#ffffff')
ORANGE = ('#6e2f1c', '#b9541f', '#dc7426', '#f39a3b', '#fbb75c', '#ffd58a')
GREY = ('#3a3c50', '#626880', '#7f879e', '#a0a9bc', '#bcc5d3', '#d9e0e8')
TAN = ('#6a3f22', '#b98250', '#d6a36b', '#edc48c', '#f8dba9', '#fff0cc')
BROWN = ('#432518', '#6b3d25', '#885232', '#a96c42', '#c48858', '#dba878')
GOLD = ('#74401f', '#bd7a34', '#d99a48', '#f0bb66', '#fad48a', '#ffeab5')
WOOL = ('#8a7272', '#c7b2b0', '#e0d0c8', '#f6ebde', '#fff8ec', '#ffffff')
SKIN = ('#5e3d38', '#a87a68', '#c79a82', '#e2bb9f', '#f0d0b6', '#fbe4cf')
STRIPE = ('#2d1a1c', '#2d1a1c', '#3d2424', '#4c2e2b', '#5e3b34', '#6f493d')
TABBY = ('#33354a', '#454a62', '#545a74', '#666e88', '#7a839b', '#8e97ad')
HOOF = ('#2f2327', '#44343a', '#57444a', '#6d575c', '#846d70', '#9c8686')

P = {'k': '#1d1519', 'd': '#3b2a35', 'v': '#6a5068', 'w': '#ffffff', 'g': '#c9d6ee',
     'p': '#f27d8f', 'q': '#ffabb5', 'm': '#a83a4d', 't': '#7cc9f2', 'T': '#c8efff', 'r': '#e5404f', 'R': '#ff8088'}

EYE = {
    'open': ['..kkkk..', '.kkkkkk.', 'kkwwwkkk', 'kwwwwkkk', 'kwwwkkkk', 'kkwkkkkk', 'kkkkkdwk', 'kdkkdvdk', '.kdvvdk.', '..kkkk..'],
    'smile': ['..kkkk..', '.kkkkkk.', 'kkk..kkk', 'kk....kk', 'k......k'],
    'teary': ['..kkkk..', '.kkkkkk.', 'kwwwkkkk', 'kwwwwkkk', 'kwwwkkkk', 'kkkkkwwk', 'kdkkkwwk', 'kTTvdTTk', '.tTTTTt.', '..tttt..'],
    'glare': ['kk......', 'kkkk....', 'kkkkkk..', 'kkwwkkkk', 'kwwwkkkk', 'kkwkkkdk', 'kkkkkdvk', '.kkddvk.', '..kkkk..'],
}


def poly(p, pts):
    return p.poly([(round(x), round(y)) for x, y in pts])


def both(m):
    return m | m[:, ::-1]


# ---------- 몸 ----------
def torso(p, fur, belly, seed=1, rx=15.2, ry=13.5, cy=49.5, marks=None):
    m = p.blob(31.5, cy, rx, ry, 2.2, 0, 0)
    lum = p.solid(m, fur, .16, seed)
    if marks:
        marks(p, m & ~edge(m), lum)
    b = p.blob(31.5, cy + 2.5, rx * .6, ry * .74, 2.1, 0, 0) & ~edge(m)
    p.tone(b, p.light(b, .12, seed + 1) + .06, belly)
    return m


def feet(p, ramp, toes=True):
    """바닥에 앉아 앞으로 내민 뒷발."""
    for cx in (20.5, 42.5):
        m = p.ell(cx, 58.6, 6.9, 4.9, 2.3)
        p.solid(m, ramp, .08, 3)
        if toes:
            for x in (cx - 2.5, cx + 1.5):
                p.line([(x, 60), (x, 62)], ramp[0])
        p.dots([(int(cx) - 3, 55), (int(cx) - 2, 55), (int(cx) - 1, 55)], ramp[5])


def paws(p, arm, tip, mood, toes=True):
    """앞발. 표정마다 자리가 다르다."""
    pos = {
        'wait': [(24.5, 49, 4.3, 5.9), (38.5, 49, 4.3, 5.9)],
        'happy': [(11.5, 42.5, 5.2, 5.6), (51.5, 42.5, 5.2, 5.6)],
        'sad': [(17.2, 50, 4.1, 6.3), (45.8, 50, 4.1, 6.3)],
        'angry': [(25.8, 48, 6.4, 4.3), (37.2, 48, 6.4, 4.3)],
    }[mood]
    for i, (cx, cy, rx, ry) in enumerate(pos):
        m = p.ell(cx, cy, rx, ry, 2.2)
        lum = p.solid(m, arm, .08, 5 + i)
        if mood == 'happy':  # 든 손은 발바닥이 보인다
            p.tone(m & ~edge(m) & (p.yy < cy + 1), lum, tip)
            c = int(cx)
            p.dots([(c, int(cy) - 1), (c + 1, int(cy) - 1), (c, int(cy)), (c + 1, int(cy))], P['p'])
            p.dots([(c - 2, int(cy) - 3), (c, int(cy) - 4), (c + 1, int(cy) - 4), (c + 3, int(cy) - 3)], P['p'])
        elif mood == 'angry':
            hand = (p.xx > cx + 1) if i == 0 else (p.xx < cx - 1)
            p.tone(m & ~edge(m) & hand, lum, tip)
        else:
            p.tone(m & ~edge(m) & (p.yy > cy), lum, tip)
            if toes:
                b = int(cy + ry)
                for x in (cx - 1.5, cx + 1.5):
                    p.line([(round(x), b - 2), (round(x), b)], arm[0])


# ---------- 얼굴 ----------
def skull(p, fur, top=12, bottom=42, w=25.4, tufts=True, seed=7, cheek=.64):
    h = bottom - top
    m = p.blob(31.5, top + h * .5, w - 2.6, h * .5 + .3, 2.5, 0, 0)
    m |= p.blob(31.5, top + h * cheek, w, h * (1 - cheek) + .3, 2.3, 0, 0)
    if tufts:  # 볼 털
        y = top + h * cheek
        t = poly(p, [(12, y - 3), (4.5, y + 1), (9, y + 2.5), (5.5, y + 6), (12, y + 6.5), (16, y + 4)])
        m |= both(t)
    lum = p.solid(m, fur, .15, seed)
    return m, lum


def features(p, mood, y, muzzle=WHITE, nose='#d9566b', gap=12, whisker='#fffaf0', wy=0, snout=(8.6, 5.6)):
    """y: 눈 윗줄. 주둥이, 눈, 볼, 코와 입."""
    if muzzle:
        m = p.blob(31.5, y + 11, snout[0], snout[1], 2.1, 0, 0)
        p.tone(m, p.light(m, .06, 9) + .12, muzzle)
    L, R = 31 - gap - 5, 32 + gap - 2
    for x in (L - 4, R + 4):  # 홍조
        p.art(x, y + 9, ['..qqqq..', '.qppppq.', 'qppRRppq', '.qppppq.'], {'q': '#ffb9b3', 'p': '#ff9d9f', 'R': '#fb8890'})
    if mood == 'happy':
        for x in (L, R):
            p.art(x, y + 3, EYE['smile'], P)
    elif mood == 'wait':
        for x in (L, R):
            p.art(x, y, EYE['open'], P)
        p.dots([(L - 1, y + 1), (L, y), (R + 8, y + 1), (R + 7, y)], P['k'])  # 속눈썹
    elif mood == 'sad':
        for x in (L, R):
            p.art(x, y, EYE['teary'], P)
        for d in (0, 1):
            p.line([(L, y - 2 + d), (L + 6, y - 5 + d)], P['k'])
            p.line([(R + 7, y - 2 + d), (R + 1, y - 5 + d)], P['k'])
        p.art(L, y + 10, ['..T..', '.TTt.', 'TwTtt', 'TTttt', '.ttt.'], P)
    else:
        p.art(L, y + 1, EYE['glare'], P)
        p.art(R, y + 1, EYE['glare'], P, True)
    if whisker:
        for a, b in ((0, -1), (3, 1)):
            for s in (0, 1):
                x0, x1 = (10, 3) if s == 0 else (53, 60)
                p.line([(x0, y + 9 + wy + a), (x1, y + 9 + wy + a + b)], whisker)
    p.art(29, y + 7, ['.nnnn.', 'nhnnnn', '.nnnn.', '..nn..'], {'n': nose, 'h': '#ffd0d3'})
    k = '#4a262b'
    Q = {**P, 'k': k}
    if mood == 'happy':
        p.art(26, y + 11, ['k....kk....k', '.kkkkkkkkkk.', '.kmmmmmmmmk.', '..kmppppmk..', '..kpqqqqpk..', '...kkkkkk...'], Q)
    elif mood == 'wait':
        p.art(27, y + 11, ['k...kk...k', '.kkkkkkkk.', '...kppk...', '....kk....'], Q)
    elif mood == 'sad':
        p.art(27, y + 12, ['...kkkk...', '.kkppppkk.', 'k........k'], Q)
    else:
        p.art(26, y + 12, ['..kk..kk..', '.k..kk..k.', 'k........k'], Q)
        p.art(36, 1, ['..r...r..', '..r...r..', 'rrr...rrr', '.........', '.........', 'rrr...rrr', '..r...r..', '..r...r..'], {'r': '#e5303f'})


def shadow_under(p, head, on, ramps):
    """머리 아래 몸에 드리운 그림자."""
    p.darker((shift(head, 0, 3) | shift(head, 0, 2)) & on & ~head, ramps)


def tri_ear(p, pts, inner, fur, pink=('#8f4550', '#c9697a', '#e08793', '#f3a5ac', '#fbbfc2', '#ffd6d6')):
    for f in (lambda m: m, lambda m: m[:, ::-1]):
        m = f(poly(p, pts))
        p.solid(m, fur, .12, 2)
        i = f(poly(p, inner))
        p.tone(i, p.light(i, .1, 4) - .1, pink)


def round_ear(p, cx, cy, r, fur, inner, ir=None):
    for c in (cx, 63 - cx):
        p.solid(p.ell(c, cy, r, r), fur, .12, 2)
        i = p.ell(c + (1 if c < 32 else -1), cy + 1.5, ir or r * .55, ir or r * .55)
        p.tone(i, p.light(i) - .12, inner)


PINKS = ('#8f4550', '#c9697a', '#e08793', '#f3a5ac', '#fbbfc2', '#ffd6d6')


# ---------- 종 ----------
def cat(mood):
    p = Px(64, 64)
    t = p.ell(50, 54, 7.5, 4.4) | p.ell(54.5, 48, 4, 8.6, 2.4)  # 위로 말린 꼬리
    lum = p.solid(t, GREY, .12, 1)
    p.tone(t & ~edge(t) & ((p.yy // 2) % 3 == 0) & (p.yy > 42), lum, TABBY)
    p.tone(t & ~edge(t) & (p.yy <= 42), lum, WHITE)

    def marks(p, m, lum):
        s = np.zeros_like(m)
        for y in (46, 51, 56):
            s |= both(poly(p, [(14, y - 1), (22, y + 1), (14, y + 1)]))
        p.tone(s & m, lum, TABBY)
    b = torso(p, GREY, WHITE, marks=marks)
    feet(p, WHITE)
    dy = 3 if mood in ('sad', 'angry') else 0
    dx = 3 if mood in ('sad', 'angry') else 0
    tri_ear(p, [(9, 25), (10 - dx * 1.5, 7 + dy * 2), (11 - dx * 1.5, 3 + dy * 2), (13 - dx * 1.5, 3 + dy * 2), (17 - dx, 6 + dy * 2), (28, 15)],
            [(12, 20), (12 - dx, 8 + dy * 2), (14 - dx, 8 + dy * 2), (22, 16)], GREY)
    h, lum = skull(p, GREY)
    inn = h & ~edge(h)
    s = np.zeros_like(h)  # 이마 M 무늬와 볼 줄
    for a in ([(30, 12), (33, 12), (32, 21), (31, 21)], [(24, 12), (27, 12), (28, 19), (27, 19)]):
        s |= both(poly(p, a))
    s |= both(poly(p, [(7, 27), (13, 28), (7, 29)])) | both(poly(p, [(8, 22), (13, 24), (8, 24)]))
    p.tone(s & inn, lum, TABBY)
    w = poly(p, [(31, 22), (32, 22), (37, 32), (26, 32)]) & inn  # 콧등
    p.tone(w, lum + .1, WHITE)
    shadow_under(p, h, b, (GREY, WHITE, TABBY))
    features(p, mood, 22, snout=(10, 7))
    paws(p, GREY, WHITE, mood)
    return p


def dog(mood):
    p = Px(64, 64)
    wag = 2 if mood == 'happy' else 0
    t = poly(p, [(44, 57), (52, 52), (55, 44 - wag), (59, 42 - wag), (61, 47 - wag), (58, 54), (50, 60)])
    lum = p.solid(t, TAN, .14, 1)
    p.tone(t & ~edge(t) & (p.yy < 47), lum, WHITE)
    b = torso(p, TAN, WHITE)
    feet(p, WHITE)
    h, lum = skull(p, TAN, tufts=False, w=24)
    inn = h & ~edge(h)
    blaze = poly(p, [(29, 12), (34, 12), (35, 22), (39, 32), (24, 32), (28, 22)]) & inn
    p.tone(blaze, lum + .06, WHITE)
    patch = p.blob(44, 26, 9.5, 9.5, 2.2, 1, .03) & inn  # 한쪽 눈 얼룩
    p.tone(patch, lum, BROWN)
    # 늘어진 귀
    e = p.blob(9.3, 26, 6.2, 12.2, 2.5, 0, 0) | p.ell(13.5, 17, 7.2, 4.8)
    if mood == 'sad':
        e = shift(e, 0, 3)
    if mood == 'happy':
        e = shift(e, 0, -2)
    for m in (e, e[:, ::-1]):
        p.solid(m, BROWN, .16, 2)
    p.darker(shift(e | e[:, ::-1], 0, 2) & inn & ~e & ~e[:, ::-1] & (p.yy > 20), (TAN,))
    # 목걸이
    c = b & (p.yy >= 42) & (p.yy <= 45) & ~h
    p.fill(c, '#d8434f')
    p.fill(c & (p.yy == 45), '#9c2838')
    shadow_under(p, h, b, (TAN, WHITE))
    features(p, mood, 21, nose='#3a262b', whisker=None, snout=(10.5, 7.5))
    if mood in ('wait', 'happy'):  # 혀
        p.art(30, 34 if mood == 'wait' else 36, ['mppm', 'pqpp', 'pqpp', '.pp.'], P)
    p.solid(p.ell(31.5, 46.5, 2.8, 2.8), GOLD)
    paws(p, TAN, WHITE, mood)
    return p


def tiger(mood):
    p = Px(64, 64)
    t = p.ell(50, 55.5, 7.5, 4) | p.ell(55.5, 48.5, 3.9, 9.6, 2.4)
    lum = p.solid(t, ORANGE, .12, 1)
    p.tone(t & ~edge(t) & np.isin(p.yy, (44, 45, 49, 50, 54, 55)), lum, STRIPE)
    p.tone(t & ~edge(t) & (p.yy < 42), lum, STRIPE)

    def marks(p, m, lum):
        s = np.zeros_like(m)
        for y in (45, 50, 55):
            s |= both(poly(p, [(14, y - 1), (23, y + 1), (14, y + 2)]))
        p.tone(s & m, lum, STRIPE)
    b = torso(p, ORANGE, WHITE, marks=marks)
    feet(p, ORANGE)
    d = 2 if mood in ('sad', 'angry') else 0
    round_ear(p, 12.5 - d, 12.5 + d, 7.2, ORANGE, PINKS if mood != 'x' else WHITE, 3.8)
    h, lum = skull(p, ORANGE)
    inn = h & ~edge(h)
    ch = both(p.blob(14, 35, 9, 6.5, 2.2, 0, 0)) & inn  # 흰 볼
    p.tone(ch, lum + .22, WHITE)
    br = both(p.ell(19.5, 19.8, 4, 1.9)) & inn  # 눈썹 자리
    p.tone(br, lum + .1, WHITE)
    s = np.zeros_like(h)
    s |= poly(p, [(30, 11), (33, 11), (32, 21), (31, 21)])  # 王 무늬
    s |= poly(p, [(26, 14), (37, 14), (35, 15), (28, 15)]) | poly(p, [(27, 18), (36, 18), (34, 19), (29, 19)])
    for q in ([(6, 23), (14, 25), (7, 26)], [(5, 29), (12, 30), (5, 32)], [(8, 37), (14, 36), (10, 39)],
              [(16, 13), (22, 12), (23, 16)]):
        s |= both(poly(p, q))
    p.tone(s & inn, lum, STRIPE)
    shadow_under(p, h, b, (ORANGE, WHITE))
    features(p, mood, 22, snout=(10, 7))
    paws(p, ORANGE, WHITE, mood)
    return p


def puffs(p, balls, ramp):
    """양털: 작은 덩어리를 겹쳐 뭉게구름처럼."""
    u = np.zeros((p.h, p.w), bool)
    for i, (x, y, r) in enumerate(balls):
        m = p.ell(x, y, r, r)
        u |= m
        lum = p.light(m, .08, i)
        p.tone(m, lum + .08, ramp)
        rim = edge(m) & (lum < .1)
        p.fill(rim, ramp[1])
    p.fill(edge(u), ramp[0])
    return u


def sheep(mood):
    p = Px(64, 64)
    ball = [(31.5 + 14.5 * np.cos(a), 49 + 10.5 * np.sin(a), 5.6) for a in np.linspace(0, 2 * np.pi, 11)[:-1]]
    ball += [(24, 47, 6.5), (39, 47, 6.5), (31.5, 50, 7), (25, 55, 6), (38, 55, 6), (31.5, 42, 5)]
    b = puffs(p, ball, WOOL)
    for cx in (21.5, 41.5):  # 발굽
        m = p.ell(cx, 59, 5.6, 4.5, 2.5)
        p.solid(m, SKIN)
        q = m & (p.yy >= 59)
        p.tone(q, p.light(m) + .1, HOOF)
        p.fill(edge(m) & (p.yy >= 58), HOOF[0])
        p.line([(cx, 60), (cx, 63)], HOOF[0])
    # 옆으로 뻗은 귀
    d = {'sad': 5, 'angry': -2, 'happy': -2}.get(mood, 1)
    e = poly(p, [(14, 23), (6, 22 + d), (1, 25 + d), (2, 29 + d), (8, 31 + d), (15, 29)])
    for m in (e, e[:, ::-1]):
        p.solid(m, SKIN, .1, 1)
        i = m & shift(m, 3, 2) & shift(m, -3, -1) & shift(m, 0, -2)
        p.tone(i, p.light(m) - .1, PINKS)
    h, lum = skull(p, SKIN, top=14, w=21.5, tufts=False)
    shadow_under(p, h, b, (WOOL,))
    # 머리 양털
    top = [(13.5, 20, 5), (49.5, 20, 5), (17, 13.5, 5.8), (46, 13.5, 5.8), (24, 9.5, 6.2), (39, 9.5, 6.2),
           (31.5, 8.2, 6.4), (24, 15, 5), (39, 15, 5), (31.5, 15.5, 5.4)]
    u = puffs(p, top, WOOL)
    p.darker(shift(u, 0, 2) & h & ~u, (SKIN,))
    features(p, mood, 23, muzzle=('', '#d9b49c', '#e8cab2', '#f6dfca', '#fcebda', '#fff5ea'), whisker=None, gap=10, snout=(8.5, 6))
    paws(p, WOOL, HOOF, mood, toes=False)
    return p


def hamster(mood):
    p = Px(64, 64)
    round_ear(p, 14, 13.5 + (2 if mood == 'sad' else 0), 5.6, GOLD, PINKS, 3.2)
    # 목 없이 이어진 달걀 몸
    m = p.blob(31.5, 45, 22.5, 16.8, 2.3, 0, 0)
    p.solid(m, GOLD, .16, 1)
    w = p.blob(31.5, 49, 14.5, 12.5, 2.2, 0, 0) & ~edge(m)
    p.tone(w, p.light(w, .12, 3) + .1, WHITE)
    for cx in (22, 41):  # 작은 분홍 발
        f = p.ell(cx, 60, 5.2, 3.4, 2.2)
        p.solid(f, PINKS)
        for x in (cx - 2, cx + 1):
            p.line([(x, 61), (x, 63)], PINKS[0])
    h, lum = skull(p, GOLD, top=13, bottom=44, w=27, tufts=False, cheek=.66)
    inn = h & ~edge(h)
    p.darker(shift(h, 0, 2) & m & ~h, (GOLD, WHITE))
    ch = both(p.blob(15, 36, 11.5, 7.6, 2.2, 0, 0)) & inn  # 볼주머니
    p.tone(ch, lum + .2, WHITE)
    s = poly(p, [(29, 13), (34, 13), (33, 24), (30, 24)]) & inn
    p.tone(s, lum, BROWN)
    p.tone(both(poly(p, [(18, 15), (24, 14), (22, 18)])) & inn, lum, BROWN)
    features(p, mood, 23, snout=(8, 7), gap=12, nose='#e0788a')
    if mood in ('wait', 'happy'):  # 해바라기씨
        q = poly(p, [(31, 43), (32, 43), (37, 50), (37, 54), (34, 57), (29, 57), (26, 54), (26, 50)])
        p.solid(q, HOOF)
        for a, b in ((30, 28), (33, 35)):
            p.line([(a, 47), (b, 54)], '#f4e8d4')
        spot = [(24, 51.5), (39, 51.5)]
    elif mood == 'sad':
        spot = [(19, 52), (44, 52)]
    else:
        spot = [(27, 50), (36, 50)]
    for x, y in spot:
        q = p.ell(x, y, 3.6, 3.2, 2.2)
        p.solid(q, PINKS)
        p.dots([(int(x), int(y) + 1), (int(x), int(y) + 2)], PINKS[0])
    return p


ANIMALS = {'cat': cat, 'dog': dog, 'tiger': tiger, 'sheep': sheep, 'hamster': hamster}
