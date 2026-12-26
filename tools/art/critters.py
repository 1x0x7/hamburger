"""손님. 64×64, 높은 곳에서 내려다본 시점. 발 위치는 (32, 59)."""
import numpy as np
from engine import C, S, Model, ball, limb, noise, stamp

OX, OY = 32, 57
SPLIT = .40     # 손님은 아래쪽 그늘만 조금 남긴다
#        윤곽      그늘 →                              밝음
CREAM = ('#5a3a4a', '#a07a86', '#cfa9a2', '#eed3bd', '#fdeed8', '#fffaf0')
ORANGE = ('#5c1f2c', '#a03a2c', '#d45f2a', '#f28a32', '#ffb14c', '#ffd884')
INKY = ('#17142a', '#241f3c', '#332d50', '#474064', '#62597c', '#8a7f9c')
HONEY = ('#5a2a24', '#99552f', '#c98040', '#e9a955', '#fbcb78', '#ffe9ae')
COCOA = ('#33162a', '#592a30', '#7e4238', '#a35f45', '#c58458', '#e6b17c')
LILAC = ('#4c3560', '#81669a', '#ac90bd', '#d2b9d8', '#eddced', '#fdf6fb')
WOOL = ('#645070', '#a08fae', '#cbbccb', '#eadfdc', '#fbf5e8', '#ffffff')
DUSK = ('#2c1a34', '#4a3048', '#69475a', '#8a626a', '#ab837c', '#cda896')
PINK = ('#7c2f4c', '#b8506a', '#de7a86', '#f6a3a0', '#ffc6b8', '#ffe2d2')
CLOTH = {
    'red': ('#4a1230', '#8a1e3a', '#c43444', '#ea5a50', '#ff8a66', '#ffc094'),
    'teal': ('#12304a', '#1c5868', '#2a8a84', '#48b79c', '#86dcb0', '#c8f6cc'),
    'blue': ('#1c2258', '#2c4490', '#3f6cc4', '#5c9ae4', '#92c8f6', '#ccecff'),
    'gold': ('#5a2a1a', '#a35a1e', '#dc902a', '#fcc043', '#ffe07a', '#fff4bc'),
}
fuzz = noise((1.5, 2.5), 3)


def fur(p):
    return fuzz(p[:, 0] + p[:, 2], p[:, 1]) * .07


def base(coat, belly=CREAM, feet=None, head=(19, 15, 15), marks=(), body=(), hands=None, arms='rest', cloth=None):
    m = Model(SPLIT)
    feet, hands = feet or coat, hands or coat
    for s in (-1, 1):
        m.add(ball((s * 6, 3, 6), (5, 3.6, 6.2)), feet, tex=fur)
    m.add(ball((0, 12.5, 0), (11.6, 12.5, 10)), coat, [(lambda p: (np.hypot(p[:, 0] / 7.6, (p[:, 1] - 10) / 9) < 1) & (p[:, 2] > 3), belly), *body], fur, group='b')
    for s in (-1, 1):
        a = {'rest': ((s * 9.5, 18, 3), (s * 7.2, 11.5, 10)), 'up': ((s * 10, 18, 3), (s * 18.5, 25, 8))}[arms]
        m.add(limb(*a, 3.4, 3.7), coat, [((lambda e, b: lambda p: np.linalg.norm(p - np.array(b, np.float32), axis=1) < 4.3)(a[0], a[1]), hands)], fur)
    if cloth:   # 목도리
        c = CLOTH[cloth]
        m.add(ball((0, 21.5, 1.5), (11.5, 3.6, 10.8)), c, tex=lambda p: np.where((np.abs(p[:, 0]) % 5) < 1.2, -.14, 0))
        m.add(limb((5, 20, 11), (7, 12, 12.5), 2.6, 3.2, .7), c, tex=lambda p: np.where(p[:, 1] < 11, .22, 0))
    m.add(ball((0, 35, 1), head), coat, marks, fur, group='h')
    m.add(ball((0, 31.5, 3), (head[0] + .6, head[1] - 4.5, head[2] - 2)), coat, marks, fur, group='h', k=5)
    return m


def snout(m, ramp=CREAM, r=(7.4, 5, 4.5), y=30.5, z=14):
    m.add(ball((0, y, z), r), ramp, group='h', k=2)


EYES = {
    'wait': ['.kkkk.', 'kwwkkk', 'kwwwkk', 'kwwkkk', 'kkkkkk', 'kikkwk', 'kijjik', '.kjjk.'],
    'happy': ['.kkkk.', 'kkkkkk', 'kk..kk', 'k....k'],
}


def face(im, mood='wait', iris=('#8a4a3a', '#d98a5a'), y=33, gap=10, nose='#d2506a', ink='#1d1026', blush='#ff8f8a', mouth='#5a2030'):
    P = {'k': ink, 'w': '#ffffff', 'i': iris[0], 'j': iris[1], 'n': nose, 'h': '#ffd0c8', 'm': mouth, 'p': '#ff7f8e', 'b': blush}
    for s in (-1, 1):
        x = 32 + s * gap - 3
        stamp(im, x, y - 1 + (3 if mood == 'happy' else 0), EYES[mood], P)
        bx = 32 + s * (gap + 4) - (2 if s > 0 else 2)
        # 홍조는 바탕색과 섞는다
        for i, j in ((0, 0), (1, 0), (2, 0), (3, 0), (0, 1), (1, 1), (2, 1), (3, 1)):
            q = im.getpixel((bx + i - (0 if s > 0 else 1), y + 7 + j))
            if q[3]:
                c = [int(q[k] * .3 + int(blush[1 + 2 * k:3 + 2 * k], 16) * .7) for k in range(3)]
                im.putpixel((bx + i - (0 if s > 0 else 1), y + 7 + j), (*c, 255))
    stamp(im, 30, y + 5, ['nhnn', '.nn.'], P)
    if mood == 'happy':
        stamp(im, 28, y + 7, ['m..mm..m', '.mmmmmm.', '.mppppm.', '..mmmm..'], P)
    else:
        stamp(im, 29, y + 7, ['m.mm.m', '.m..m.'], P)
    return im


def done(m, **k):
    im = m.render(64, 64, OX, OY)
    return face(im, **k) if k is not None else im


def cat(mood='wait'):
    """삼색 고양이."""
    pa = lambda p: np.hypot(p[:, 0] - 12, p[:, 1] - 45) < 12
    pb = lambda p: np.hypot(p[:, 0] + 13, p[:, 1] - 44) < 11
    m = base(CREAM, marks=[(pa, INKY), (pb, ORANGE)], cloth='teal', body=[(lambda p: p[:, 0] > 7, ORANGE)], arms='up' if mood == 'happy' else 'rest')
    for s, r in ((-1, ORANGE), (1, INKY)):
        m.add(limb((s * 12, 44, 0), (s * 15.5, 57, -1), 6.4, .8, .6), r, [((lambda s: lambda p: (np.abs(p[:, 0] - s * (12.4 + (p[:, 1] - 44) * .25)) < 2.6 - (p[:, 1] - 46) * .22) & (p[:, 2] > 0) & (p[:, 1] > 45))(s), PINK)], fur)
    snout(m)
    m.add(limb((9, 6, -7), (19, 9, -8), 2.8, 2.8), INKY, group='t')
    m.add(limb((19, 9, -8), (21, 20, -8), 2.8, 2.6), INKY, group='t')
    return done(m, mood=mood, iris=('#2f7a5a', '#8fe07a'))


def rabbit(mood='wait'):
    m = base(LILAC, belly=WOOL, cloth='gold')
    for s in (-1, 1):
        m.add(limb((s * 7, 46, -1), (s * 9.5, 62, -4), 4.6, 4.4, .6), LILAC, [((lambda s: lambda p: (np.abs(p[:, 0] - s * (7.6 + (p[:, 1] - 48) * .15)) < 2) & (p[:, 2] > -2.5) & (p[:, 1] > 49) & (p[:, 1] < 63))(s), PINK)], fur)
    snout(m, WOOL)
    m.add(ball((11, 8, -9), 5), WOOL, tex=fur)
    return done(m, mood=mood, iris=('#a02c50', '#ff7f96'))


def panda(mood='wait'):
    eye = lambda p: (np.hypot((np.abs(p[:, 0]) - 10.3) / 5.8, (p[:, 1] - 36.5 - (np.abs(p[:, 0]) - 10) * -.35) / 6.6) < 1) & (p[:, 2] > 3)
    m = base(WOOL, belly=WOOL, feet=INKY, hands=INKY, marks=[(eye, INKY)], body=[(lambda p: p[:, 1] > 17, INKY)], cloth='red')
    m.parts = [(f, INKY if i in (3, 4) else r, *rest) for i, (f, r, *rest) in enumerate(m.parts)]
    for s in (-1, 1):
        m.add(ball((s * 14.5, 48, -1), (6, 6, 4.4)), INKY, tex=fur)
    snout(m, WOOL)
    return done(m, mood=mood, iris=('#4a5a9a', '#9ac0f0'), nose='#2a2038')


def tiger(mood='wait'):
    def st(p):
        x, y = np.abs(p[:, 0]), p[:, 1]
        a = (x < 1.3) & (y > 41)
        b = (np.abs(y - 45.5) < .9) & (x < 5)
        c = (np.abs(y - 42) < .8) & (x < 3.6)
        d = (x > 14.5 - (y % 5) * 0) & (np.abs((y - 27) % 6 - 3) < 1) & (y < 44)
        return a | b | c | d
    m = base(ORANGE, marks=[(lambda p: (np.abs(p[:, 0]) > 7) & (p[:, 1] < 29.5), CREAM), (st, INKY)],
             body=[(lambda p: (np.abs(p[:, 0]) > 7) & (np.abs((p[:, 1] - 4) % 6 - 3) < 1), INKY)], cloth='blue', hands=CREAM)
    for s in (-1, 1):
        m.add(ball((s * 14.5, 48, -1), (6.2, 6.2, 4.4)), ORANGE, [((lambda s: lambda p: (np.hypot(p[:, 0] - s * 14, p[:, 1] - 47.5) < 3.4) & (p[:, 2] > 0))(s), CREAM)], fur)
    snout(m)
    ts = [(lambda p: np.abs((p[:, 1] - 3) % 6 - 3) < 1.2, INKY)]
    m.add(limb((8, 5, -7), (18, 7, -8), 3, 3), ORANGE, group='t')
    m.add(limb((18, 7, -8), (20.5, 21, -8), 3, 2.8), ORANGE, ts, group='t')
    return done(m, mood=mood, iris=('#9a5a1a', '#ffc94a'))


def sheep(mood='wait'):
    m = Model(SPLIT)
    for s in (-1, 1):
        m.add(ball((s * 6, 3, 6), (4.6, 3.6, 5.6)), DUSK)
    g = np.random.default_rng(4)
    m.add(ball((0, 13, 0), (11, 11, 9)), WOOL, group='w', k=1)
    for i in range(26):
        a, h = i * 2.4, 5 + (i % 5) * 4
        r = 11 * np.sqrt(max(.2, 1 - ((h - 13) / 14) ** 2))
        m.add(ball((r * np.cos(a), h, r * .85 * np.sin(a)), 4.1 + g.random()), WOOL, group='w', k=.8)
    for s in (-1, 1):
        m.add(limb((s * 9.5, 18, 4), (s * 7, 11.5, 11), 3.4, 3.2), DUSK)
    m.add(ball((0, 34, 1), (17, 13.6, 13.5)), DUSK, group='h')
    for s in (-1, 1):
        m.add(limb((s * 14, 37, 0), (s * 24, 33, 2), 3.6, 3, .6), DUSK, [(lambda p: (np.abs(p[:, 0]) > 17) & (p[:, 2] > 2.2), PINK)])
    for i in range(30):
        a, h = i * 2.4, (i / 30)
        r = 15.5 * np.sqrt(1 - h * .95)
        z = r * .85 * np.sin(a)
        y = 43 + h * 8 - max(0, -z) * .5
        if z > 5 and y < 46:
            y = 46
        m.add(ball((r * np.cos(a), y, z), 4.6), WOOL, group='c', k=.8)
    m.add(ball((0, 44, -1), (14, 7, 12)), WOOL, group='c', k=1)
    snout(m, DUSK[1:] + ('#e8cdb4',), (6.4, 4.4, 4), 30, 12.5)
    return done(m, mood=mood, iris=('#6a3a8a', '#d49af0'), nose='#f08a90', mouth='#2c1428', blush='#ff7a80')


def dog(mood='wait'):
    m = base(HONEY, marks=[(lambda p: np.abs(p[:, 0]) < 3.4 - (p[:, 1] - 40) * .05, CREAM), (lambda p: np.hypot(p[:, 0] - 11, p[:, 1] - 39) < 8.5, COCOA)], cloth='red', hands=CREAM, feet=CREAM)
    for s in (-1, 1):
        m.add(limb((s * 15, 45, 0), (s * 21, 31, 3), 5, 6, .6), COCOA, tex=fur)
    snout(m, r=(8.2, 5.8, 5.5))
    m.add(limb((9, 6, -7), (19, 14, -9), 3, 2.6), HONEY, group='t')
    return done(m, mood=mood, iris=('#6a3a2a', '#c98a5a'), nose='#2c1a2c')


CAST = {'cat': cat, 'rabbit': rabbit, 'panda': panda, 'tiger': tiger, 'sheep': sheep, 'dog': dog}
