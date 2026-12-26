"""손님. 48×48 전신, 손그림 낙서풍. 표정: happy wait sad angry.

검은 외곽선 + 거의 흰 몸 + 큰 찐빵 머리. 색은 볼·입·소품에만 쓴다.
"""
from px import Px

MOODS = ('happy', 'wait', 'sad', 'angry')
INK, WHITE = '#1f1b20', '#fffdf9'
PINK, BLUSH, BLUSH2 = '#f58a9b', '#ffc4cb', '#ffdfe2'
P = {'k': INK, 'w': '#ffffff', 'p': PINK, 'b': BLUSH, 'c': BLUSH2, 't': '#8fd6f5', 'r': '#e5485a', 'y': '#ffd35c'}

EYE = {  # 왼쪽 눈 기준
    'open': ['.kkkk.', 'kkwwkk', 'kwwkkk', 'kwkkkk', 'kkkkkk', '.kkkk.'],
    'smile': ['..kk..', '.k..k.', 'k....k', 'k....k'],
    'wink': ['kk....', '..kk..', '....kk', '..kk..', 'kk....'],
    'teary': ['.kkkk.', 'kwwkkk', 'kwwkkk', 'kkkkwk', 'kwkwwk', '.kkkk.'],
    'glare': ['kk....', 'kkkk..', 'kwkkkk', 'kwkkkk', 'kkkkkk', '.kkkk.'],
}


def face(p, mood, y, wink=False):
    """y: 눈 윗줄. 눈은 멀리, 코와 입은 그 사이에 작게."""
    L, R = 10, 32
    # 번진 홍조
    for x in (5, 36):
        p.art(x, y + 7, ['.cbbc.', 'cbbbbc', '.cbbc.'], P)
    if mood == 'happy':
        p.art(L, y + 1, EYE['smile'], P)
        p.art(R, y + (0 if wink else 1), EYE['wink' if wink else 'smile'], P, wink)
    elif mood == 'wait':
        for x in (L, R):  # 하이라이트는 두 눈 모두 왼쪽
            p.art(x, y, EYE['open'], P)
        p.line([(L + 1, y - 3), (L + 3, y - 3)], INK)
        p.line([(R + 2, y - 3), (R + 4, y - 3)], INK)
    elif mood == 'sad':
        for x in (L, R):
            p.art(x, y, EYE['teary'], P)
        p.line([(L, y - 2), (L + 4, y - 4)], INK)
        p.line([(R + 5, y - 2), (R + 1, y - 4)], INK)
        p.art(L - 1, y + 6, ['.t.', 'twt', 'ttt', '.t.'], P)
    else:
        p.art(L, y, EYE['glare'], P)
        p.art(R, y, EYE['glare'], P, True)
    # 코와 입
    p.dots([(23, y + 5), (24, y + 5)], INK)
    if mood == 'happy':
        p.art(20, y + 7, ['kkkkkkkk', 'kppppppk', '.kppppk.', '..kkkk..'], P)
    elif mood == 'wait':
        p.art(21, y + 7, ['kkkkkk', '.kppk.', '..kk..'], P)
    elif mood == 'sad':
        p.art(21, y + 8, ['.kkkk.', 'k....k'], P)
    else:
        p.art(20, y + 8, ['.kk..kk.', 'k..kk..k'], P)


def whiskers(p, y):
    p.line([(5, y), (0, y - 1)], INK)
    p.line([(5, y + 3), (1, y + 4)], INK)
    p.line([(42, y), (47, y - 1)], INK)
    p.line([(42, y + 3), (46, y + 4)], INK)


def head(p, top, bottom):
    """찐빵 머리: 위는 살짝 좁고 볼이 옆으로 통통하다."""
    h = bottom - top
    m = p.blob(23.5, top + h * .5, 18.4, h * .5 + .2, 2.8, 2, .015)
    m |= p.blob(23.5, top + h * .62, 19.9, h * .38, 2.6, 5, .015)
    p.ink(m, WHITE, INK)


def body(p, mood):
    """작고 통통한 몸. 짧은 팔다리까지 한 덩어리로 외곽선을 두른다."""
    m = p.blob(23.5, 37.5, 9.4, 7.8, 2.2, 3, .015)
    for x in (18.5, 28.5):
        m |= p.blob(x, 44.4, 4, 2.9, 2.6, 1, .01)
    m[46:, 23:25] = False
    arms = {
        'happy': [(11.5, 36, 5, 2.6), (35.5, 36, 5, 2.6)],   # 만세
        'sad': [(14.6, 39, 2.6, 3.4), (32.4, 39, 2.6, 3.4)],         # 축 처짐
        'angry': [(13.4, 36.8, 3.4, 2.5), (33.6, 36.8, 3.4, 2.5)],   # 허리에 손
        'wait': [],
    }[mood]
    for x, y, rx, ry in arms:
        m |= p.blob(x, y, rx, ry, 2.2, 5, .02)
    p.ink(m, WHITE, INK)
    if mood == 'wait':  # 두 손 모으기
        p.art(15, 36, ['kkkk..........kkkk', '....k........k....', '....k........k....', 'kkkk..........kkkk'], P)


def extras(p, mood, y):
    if mood == 'angry':
        p.art(41, y, ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.'], P)


def flower(p, x, y):
    p.art(x, y, ['..kkk..', '.kpppk.', 'kppyppk', 'kpyyypk', 'kppyppk', '.kpppk.', '..kkk..'], P)
    p.dots([(x + 2, y + 2), (x + 4, y + 2), (x + 2, y + 4), (x + 4, y + 4)], '#ffb0bb')


def rabbit(mood):
    p = Px(48, 48)
    p.ink(p.blob(35.5, 42, 3.6, 3.4, 2, 1, .06), WHITE, INK)  # 솜뭉치 꼬리
    body(p, mood)
    if mood == 'sad':  # 귀가 앞으로 꺾임
        ears = [(9, 9.5, 6.8, 3.9, 4), (38.2, 9.8, 6.8, 3.9, 6)]
    elif mood == 'angry':
        ears = [(10, 8, 4.0, 7.6, 4), (37.2, 8, 4.0, 7.6, 6)]
    else:
        ears = [(13.5, 7.7, 4.2, 7.6, 4), (33.6, 8.2, 4.2, 7.6, 6)]
    for cx, cy, rx, ry, s in ears:
        p.ink(p.blob(cx, cy, rx, ry, 2.3, s), WHITE, INK)
        if mood == 'sad':
            p.line([(cx - 3, cy), (cx + 3, cy - 1)], INK)
        else:
            p.line([(cx, cy - 4), (cx - .5, cy + 3)], INK)
    head(p, 11, 33)
    face(p, mood, 19)
    whiskers(p, 25)
    if mood != 'sad':
        flower(p, 27, 9)
    else:
        flower(p, 27, 10)
    extras(p, mood, 5 if mood != 'angry' else 9)
    return p


def tiger(mood):
    p = Px(48, 48)
    # 줄무늬 꼬리
    tail = p.blob(37.5, 41, 5.4, 2.7, 2.2, 1) | p.blob(41, 36.5, 2.8, 6, 2.4, 2)
    p.ink(tail, WHITE, INK)
    for y in (33, 36, 39):
        p.dots([(x, y) for x in range(38, 44)], INK, tail)
    p.dots([(37, y) for y in range(38, 45)], INK, tail)
    body(p, mood)
    # 배 줄무늬(≠)
    p.line([(21, 37), (26, 36)], INK)
    p.line([(21, 39), (26, 38)], INK)
    p.line([(25, 35), (22, 40)], INK)
    dy = 2 if mood == 'sad' else 0
    for cx, s in ((8.8, 4), (38.4, 6)):
        cy = 8.6 + dy
        p.ink(p.blob(cx, cy, 5.2, 4.9, 2.2, s), WHITE, INK)
        p.ink(p.blob(cx + (.6 if cx < 24 else -.6), cy + 1, 2.4, 2.4, 2, s), INK, INK)
    head(p, 7, 33)
    # 이마 무늬
    p.line([(23, 9), (24, 14)], INK)
    p.line([(20, 12), (27, 11)], INK)
    # 볼 줄무늬는 수염과 겹치지 않게 옆머리에
    p.line([(6, 15), (9, 15)], INK)
    p.line([(38, 15), (41, 15)], INK)
    face(p, mood, 18, wink=True)
    whiskers(p, 24)
    extras(p, mood, 1)
    return p


ANIMALS = {'rabbit': rabbit}      # 계약에 있는 손님
SAMPLES = {'tiger': tiger}        # 견본. 계약에 들어가면 위로 옮긴다
