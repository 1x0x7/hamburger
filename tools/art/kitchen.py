"""기계, UI, 배경. 어두운 주변부와 등불·불빛의 대비를 재질별 색 단계로 그린다."""
import numpy as np
from px import BAYER, Px, edge, material, shift

WOOD = ('#1e1226', '#331a2c', '#4d2830', '#6e3b33', '#935238', '#b87040', '#dc9650', '#f6c06c')
DARKWOOD = ('#170e20', '#26142a', '#3a1f2f', '#512c33', '#6b3d38', '#8a533e', '#b07447')
STEEL = ('#1b1a2c', '#2d2e46', '#454a63', '#646c82', '#8a93a3', '#b4bbc0', '#dfe0d6', '#fff6dc')
RED = ('#2c0f24', '#54152d', '#862336', '#b93440', '#de5046', '#f47d58', '#ffb27c')
NIGHT = ('#0f1230', '#161c44', '#1e2b5c', '#294074', '#38598a', '#5179a0')
FIRE = ('#5a1420', '#a02c22', '#dd5a24', '#fb9434', '#ffc95a', '#fff0a8')
GREEN = ('#142430', '#1d3d3b', '#2c5c43', '#468050', '#74a75c', '#b2d074')
K = '#1a0f1e'
rng = np.random.default_rng(7)


def box(p, x0, y0, x1, y1, ramp, val=.55, r=1, line=K, bevel=True):
    """입체 상자: 윗변 밝게, 아랫변 어둡게."""
    m = p.rect(x0, y0, x1, y1, r)
    t = (p.yy - y0) / max(y1 - y0, 1)
    material(p, m, ramp, np.asarray(val) + (.12 - .24 * t), .7)
    if bevel:
        e = p.rect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, r)
        material(p, e & (p.yy == y0 + 1), ramp, np.asarray(val) + .32, .3)
        material(p, e & (p.yy == y1 - 1), ramp, np.asarray(val) - .28, .3)
        material(p, e & (p.xx == x1 - 1), ramp, np.asarray(val) - .18, .3)
    if line:
        p.fill(edge(m), line)
    return m


def rivet(p, x, y):
    p.dots([(x, y)], '#fff0c8')
    p.dots([(x + 1, y), (x, y + 1)], '#8a7a78')
    p.dots([(x + 1, y + 1)], K)


# ---------- 기계 ----------
def grill():
    p = Px(112, 64)
    box(p, 0, 2, 111, 47, STEEL, .5, 2)             # 상판
    box(p, 0, 43, 111, 63, STEEL, .32, 1)           # 앞판
    for x in (3, 57):                               # 두 칸
        m = p.rect(x, 6, x + 51, 41, 1)
        cx, cy = x + 25.5, 24
        g = 1 - np.hypot((p.xx - cx) / 30, (p.yy - cy) / 21)
        n = rng.random((64, 112))
        n = (n + np.roll(n, 1, 1) + np.roll(n, 1, 0) + np.roll(n, 2, 1)) / 4
        material(p, m, FIRE, .18 + g * .55 + (n - .5) * 1.1, .8)   # 숯불
        bars = m & ((p.xx - x) % 5 < 2)             # 석쇠
        p.fill(bars, '#2a2030')
        p.fill(m & ((p.xx - x) % 5 == 0), '#6a5560')
        p.fill(m & (p.yy == 23), '#6a5560')
        p.fill(m & (p.yy == 24), '#2a2030')
        p.fill(edge(m), K)
        p.fill(m & (p.yy == 7), '#120a16')
    for x in (2, 108):
        rivet(p, x, 4)
    for x in (16, 34, 70, 88):                      # 손잡이
        m = p.ell(x + 3.5, 53.5, 5, 5)
        p.solid(m, (K, '#7a1f30', '#b13040', '#dd4a48', '#f77b5c', '#ffc08a'))
        p.line([(x + 3, 50), (x + 3, 53)], '#fff0c8')
    m = p.rect(46, 49, 65, 58, 1)                   # 화구 창
    material(p, m, FIRE, .2 + (p.yy - 48) / 13 + rng.random((64, 112)) * .15)
    p.fill(edge(m), K)
    for x in range(49, 64, 3):
        p.line([(x, 50), (x, 57)], '#3a1a20')
    return p


def toaster():
    p = Px(48, 48)
    m = p.rect(3, 12, 42, 43, 0) & p.ell(22.5, 30, 22, 19, 4)
    t = -(p.xx - 22) / 60 - (p.yy - 27) / 48
    material(p, m, RED, .55 + t, .8)
    p.fill(edge(m), K)
    top = p.ell(22.5, 15, 17.5, 4.8, 3)             # 윗면 금속
    material(p, top, STEEL, .75 - (p.xx - 22) / 70, .7)
    p.fill(edge(top), K)
    for y in (13, 16):                              # 투입구 불빛
        p.line([(9, y), (36, y)], '#dd5a24')
        p.line([(14, y), (31, y)], '#ffc95a')
        p.line([(9, y - 1), (36, y - 1)], K)
    p.line([(8, 23), (8, 35)], '#ffb27c')           # 윤기
    p.line([(9, 22), (12, 21)], '#ffd9a8')
    b = p.rect(14, 25, 31, 36, 2)                   # 금속 명판과 빵 무늬
    material(p, b, STEEL, .72 - (p.yy - 30) / 40, .6)
    p.fill(edge(b), K)
    p.art(18, 28, ['.oooooooo.', 'oyyyyyyyyo', 'oooooooooo', '.oooooooo.'], {'o': '#8a4320', 'y': '#e8963e'})
    box(p, 42, 20, 46, 25, STEEL, .6, 1)            # 레버
    p.fill(p.rect(5, 40, 40, 43), '#2d2e46')
    p.fill(p.rect(5, 40, 40, 40), '#8a93a3')
    for x in (6, 34):
        box(p, x, 43, x + 5, 47, STEEL, .2, 1)
    return p


def drink():
    p = Px(48, 64)
    box(p, 2, 1, 45, 62, RED, .5, 2)
    box(p, 5, 4, 42, 20, RED, .3, 1)                # 위 간판: 빛나는 물방울
    g = p.rect(6, 5, 41, 19)
    d = np.hypot((p.xx - 23.5) / 19, (p.yy - 12) / 9)
    material(p, g, ('#862336', '#b93440', '#de5046', '#f47d58', '#ffb27c', '#ffe2a8'), 1 - d)
    p.art(20, 6, ['...kk...', '..kwwk..', '..kwbk..', '.kwbbbk.', 'kwbbbbbk', 'kwbbbbdk', 'kbbbbddk', '.kbbddk.', '..kkkk..'],
          {'k': '#401320', 'w': '#ffd9a0', 'b': '#7c3a28', 'd': '#54202a'})
    c = p.rect(6, 23, 41, 57, 1)                    # 컵 자리
    material(p, c, STEEL, .16 + np.clip(1 - np.hypot((p.xx - 23) / 20, (p.yy - 26) / 26), 0, 1) * .35)
    p.fill(edge(c), K)
    box(p, 18, 21, 29, 26, STEEL, .65, 1)           # 노즐
    p.fill(p.rect(22, 27, 25, 29), '#b4bbc0')
    p.fill(p.rect(24, 27, 25, 29), '#646c82')
    box(p, 4, 56, 43, 61, STEEL, .55, 1)            # 물받이
    for x in range(8, 41, 4):
        p.line([(x, 58), (x + 1, 58)], K)
    p.line([(4, 5), (4, 52)], '#ffb27c')
    p.dots([(34, 23), (38, 23)], '#8dff9a')
    return p


def board():
    """조립대: 두툼한 도마."""
    p = Px(96, 32)
    m = p.ell(47.5, 13, 47.5, 12.8, 5)
    s = p.ell(47.5, 18, 47.5, 12.8, 5)
    u = m | s | p.rect(0, 12, 95, 20, 0)
    material(p, u, WOOD, .34 - (p.xx - 48) / 500, .7)
    g = np.sin(p.yy * 1.3 + np.sin(p.xx / 11.) * 1.6) * .06
    light = np.clip(1 - np.hypot((p.xx - 44) / 56, (p.yy - 9) / 20), 0, 1)
    material(p, m, WOOD, .58 + light * .28 + g, .8)
    p.fill(m & ~shift(m, 0, -1), WOOD[7])
    p.fill(edge(u), K)
    h = p.ell(87, 13, 3, 3)
    p.fill(h, K)
    p.fill(h & (p.yy > 13), WOOD[2])
    return p


def trash():
    p = Px(32, 32)
    m = p.poly([(5, 10), (26, 10), (24, 30), (7, 30)])
    material(p, m, STEEL, .6 - (p.xx - 11) / 34, .8)
    for x in (10, 15, 20):
        p.line([(x, 13), (x + (15 - x) // 8, 28)], '#2d2e46')
        p.line([(x + 1, 13), (x + 1 + (15 - x) // 8, 28)], '#b4bbc0')
    p.fill(edge(m), K)
    box(p, 3, 7, 28, 11, STEEL, .62, 1)
    box(p, 12, 3, 19, 7, STEEL, .5, 1)
    p.fill(p.rect(14, 5, 17, 6), K)
    return p


# ---------- UI ----------
def panel():
    """9-slice(테두리 8px): 두툼한 나무 틀 + 양피지 + 놋쇠 모서리."""
    p = Px(24, 24)
    box(p, 0, 0, 23, 23, WOOD, .5, 1)
    d = np.minimum.reduce([p.xx, p.yy, 23 - p.xx, 23 - p.yy])
    p.fill(d == 2, WOOD[5])
    p.fill((d == 2) & ((p.yy > 12) | (p.xx > 20)), WOOD[4])
    p.fill((d == 3), WOOD[3])
    p.fill((d == 4), K)
    p.fill(d >= 5, '#f3d9a6')
    p.fill((d >= 5) & ((p.yy == 5) | (p.xx == 5)), '#c99a66')
    p.fill((d >= 5) & (p.yy == 18), '#ffeec6')
    for x, y in ((1, 1), (19, 1), (1, 19), (19, 19)):
        p.fill(p.rect(x, y, x + 3, y + 3), '#d99a3c')
        p.fill(p.rect(x, y, x + 3, y), '#ffe08a')
        p.fill(p.rect(x, y + 3, x + 3, y + 3), '#8a5226')
        p.dots([(x + 1, y + 1)], '#fff6c8')
        p.dots([(x + 2, y + 2)], '#6b3a1e')
    p.dots([(0, 0), (23, 0), (0, 23), (23, 23)], K)
    p.a[[0, 0, 23, 23], [0, 23, 0, 23]] = 0
    return p


def button():
    """9-slice(테두리 8px): 눌러 보고 싶은 두툼한 주황 단추."""
    p = Px(24, 24)
    m = p.rect(0, 0, 23, 23, 2)
    p.fill(m, '#8a3a1c')
    f = p.rect(1, 1, 22, 19, 1)
    p.fill(f, '#ee8a34')
    p.fill(f & (p.yy >= 16), '#d56c26')
    p.fill(f & (p.yy == 19), '#a84a1e')
    p.fill(f & (p.yy <= 2), '#ffc765')
    p.fill(f & (p.xx == 1) & (p.yy < 16), '#ffb14e')
    p.fill(p.rect(1, 21, 22, 22, 0) & m, '#5e2418')
    p.dots([(3, 4), (4, 4), (5, 4), (3, 5)], '#fff2bd')
    p.fill(edge(m), K)
    return p


def icon(rows, pal):
    p = Px(16, 16)
    p.art(0, (16 - len(rows)) // 2, rows, pal)
    return p


def heart():
    return icon(['..kkkk....kkkk..', '.krrrrk..krrrrk.', 'krwwrrrkkrrrrrdk', 'krwwrrrrrrrrrrdk', 'krwrrrrrrrrrrrdk', 'krrrrrrrrrrrrddk',
                 '.krrrrrrrrrrddk.', '..krrrrrrrrddk..', '...krrrrrrddk...', '....krrrrddk....', '.....krrddk.....', '......kddk......', '.......kk.......'],
                {'k': '#4a1026', 'r': '#ee4358', 'w': '#ffd0c0', 'd': '#b02346'})


def coin():
    p = Px(16, 16)
    p.solid(p.ell(7.5, 7.5, 7.4, 7.4), ('#5e2d18', '#b8691f', '#dd9028', '#f8b93e', '#ffdb6c', '#fff3b4'))
    q = p.ell(7.5, 7.5, 4.8, 4.8)
    p.fill(edge(q), '#b8691f')
    p.art(6, 5, ['kkkk', 'khhk', 'khhk', 'khhk', 'khhk', 'kkkk'], {'k': '#a05a1c', 'h': '#fff3b4'})
    return p


def star():
    p = Px(16, 16)
    a = [(7.5 + (7.6 if i % 2 == 0 else 3.6) * np.sin(i * np.pi / 5), 8 - (7.6 if i % 2 == 0 else 3.6) * np.cos(i * np.pi / 5)) for i in range(10)]
    m = p.poly([(round(x), round(y)) for x, y in a])
    m |= m[:, ::-1]
    p.solid(m, ('#6a3412', '#cf7a1e', '#eea02c', '#ffc93f', '#ffe272', '#fff8c4'))
    p.dots([(6, 5), (6, 6), (5, 7)], '#fffbe0')
    return p


def cup(kind):
    """컵. empty / full"""
    p = Px(32, 32)
    m = p.poly([(8, 7), (23, 7), (21, 29), (10, 29)])
    if kind == 'full':
        c = ('#3a1418', '#561f1c', '#7a3020', '#a34a26', '#c96c34')
        material(p, m, c, .62 - (p.xx - 13) / 22, .8)
        p.fill(m & (p.yy < 11), '#f0c48a')
        p.dots([(x, 11) for x in range(10, 22, 3)], '#f0c48a')
        for x, y in ((12, 15), (17, 13), (15, 19)):  # 얼음
            p.fill(p.rect(x, y, x + 3, y + 3), '#c98658')
            p.fill(p.rect(x, y, x + 2, y), '#ffe0b4')
        p.line([(18, 6), (20, 0)], '#f04a55')
        p.line([(19, 6), (21, 0)], '#ffd9cf')
    else:
        material(p, m, ('#6d86a0', '#9ab4c2', '#c6dcdc', '#eef8ee'), .7 - (p.xx - 13) / 20, .7)
    p.line([(10, 9), (11, 26)], '#fff6e0')
    p.fill(edge(m), '#40202c')
    r = p.rect(6, 5, 25, 8, 1)
    p.fill(r, '#f6e8d0')
    p.fill(r & (p.yy == 8), '#b99a98')
    p.fill(edge(r), '#40202c')
    return p


# ---------- 배경 ----------
LAMPS = ((54, 38), (182, 38), (312, 38), (432, 38))


def lamp_field(p):
    f = np.zeros((p.h, p.w))
    for x, y in LAMPS:
        dx, dy = p.xx - x, p.yy - y
        f += np.exp(-np.hypot(dx / 46, dy / 52) ** 1.4) * .75
        cone = np.clip(1 - np.abs(dx) / (14 + np.maximum(dy, 0) * .62), 0, 1) * (dy > 0)
        f += cone * .26 * np.exp(-np.maximum(dy, 0) / 110)
    return np.clip(f, 0, 1.1)


def shop():
    p = Px(480, 270)
    L = lamp_field(p)
    full = np.ones((270, 480), bool)
    n = np.random.default_rng(3).random((270, 480))
    grain = np.repeat(np.random.default_rng(5).random((270, 60)), 8, 1) - .5
    # 벽: 가로 널빤지
    row = p.yy // 14
    tint = np.random.default_rng(1).random(40)[row] * .12
    v = .10 + L * .62 + tint + grain * .10
    material(p, full, WOOD, v, .75)
    gap = p.yy % 14 == 13
    material(p, gap, WOOD, v - .28, .3)
    material(p, p.yy % 14 == 0, WOOD, v + .10, .5)
    seam = ((p.xx + row * 67) % 118 == 0) & ~gap
    material(p, seam, WOOD, v - .28, .3)

    # 창밖 밤거리
    wx0, wy0, wx1, wy1 = 206, 34, 372, 112
    w = p.rect(wx0, wy0, wx1, wy1)
    material(p, w, NIGHT, .25 + (p.yy - wy0) / 110)
    g = np.random.default_rng(11)
    for x, y in zip(g.integers(wx0, wx1, 26), g.integers(wy0, wy0 + 30, 26)):
        p.dots([(int(x), int(y))], '#b9cdf0' if x % 3 else '#fff3c0')
    p.fill(p.ell(346, 50, 7, 7), '#ffe9b0')
    p.fill(p.ell(343, 48, 6, 6), '#26356a')
    x = wx0
    while x < wx1:                                  # 건물
        bw, bh = int(g.integers(14, 26)), int(g.integers(22, 52))
        b = p.rect(x, wy1 - bh, min(x + bw, wx1), wy1) & w
        p.fill(b, '#141636' if (x // 3) % 2 else '#1b1f46')
        p.fill(b & (p.yy == wy1 - bh), '#38598a')
        for yy in range(wy1 - bh + 4, wy1 - 4, 6):
            for xx in range(x + 3, x + bw - 3, 5):
                if g.random() < .42 and xx < wx1 - 2:
                    p.fill(p.rect(xx, yy, xx + 1, yy + 2) & w, ['#ffc95a', '#fb9434', '#7fd0d8'][int(g.integers(0, 3))])
        x += bw + 1
    for a in (0, 9):                                # 유리 반사
        p.blend(w & (np.abs((p.xx - 250 - a) + (p.yy - 34)) < 3), '#a9c6e8', .18)
        p.blend(w & (np.abs((p.xx - 330 - a) + (p.yy - 34)) < 3), '#a9c6e8', .18)
    for x0, x1 in ((wx0 - 6, wx0), (wx1, wx1 + 6), (286, 291)):
        box(p, x0, wy0 - 4, x1, wy1 + 2, WOOD, .38 + L * .5, 0)
    box(p, wx0 - 8, wy0 - 7, wx1 + 8, wy0, WOOD, .38 + L * .5, 0)
    box(p, wx0 - 10, wy1, wx1 + 10, wy1 + 6, WOOD, .45 + L * .5, 0)

    # 선반과 병·접시(왼쪽)
    for sy in (72, 104):
        g = np.random.default_rng(sy)
        x = 14
        while x < 122:
            kind = int(g.integers(0, 5))
            if kind == 0:      # 병
                m = p.rect(x + 2, sy - 18, x + 4, sy - 12) | p.rect(x, sy - 13, x + 6, sy - 1, 1)
                material(p, m, [GREEN, RED, NIGHT + ('#8fb6c4',)][int(g.integers(0, 3))], .3 + L * .5 - (p.xx - x) / 26)
                p.fill(edge(m), K)
                p.fill(p.rect(x + 1, sy - 8, x + 5, sy - 5), '#e9c98e')
                p.line([(x + 1, sy - 11), (x + 1, sy - 9)], '#fff0c0')
                w_ = 9
            elif kind == 1:    # 양념 단지
                c = [FIRE, RED, GREEN][int(g.integers(0, 3))]
                m = p.rect(x, sy - 12, x + 9, sy - 1, 1)
                material(p, m, c, .35 + L * .5 - (p.xx - x) / 40)
                p.fill(edge(m), K)
                box(p, x - 1, sy - 15, x + 10, sy - 12, WOOD, .45 + L * .4, 0)
                p.line([(x + 2, sy - 10), (x + 2, sy - 5)], '#fff0c0')
                w_ = 13
            elif kind == 2:    # 겹친 접시
                for i in range(5):
                    p.fill(p.rect(x + (i % 2), sy - 3 - i * 2, x + 15 - (i % 2), sy - 2 - i * 2), '#f0dcc0')
                    p.fill(p.rect(x + (i % 2), sy - 2 - i * 2, x + 15 - (i % 2), sy - 2 - i * 2), '#8d6a72')
                w_ = 18
            elif kind == 3:    # 화분
                pot = p.poly([(x + 1, sy - 7), (x + 10, sy - 7), (x + 8, sy - 1), (x + 3, sy - 1)])
                for lx, ly, r in ((x + 2, sy - 11, 4), (x + 9, sy - 11, 4), (x + 5, sy - 15, 4)):
                    m = p.ell(lx, ly, r, r)
                    material(p, m, GREEN, .35 + L * .5 - (p.yy - ly) / 16)
                    p.fill(edge(m) & (p.yy > ly), GREEN[0])
                material(p, pot, FIRE, .3 + L * .3 - (p.xx - x) / 40)
                p.fill(edge(pot), K)
                w_ = 15
            else:              # 구리 냄비
                m = p.rect(x, sy - 10, x + 14, sy - 1, 1)
                material(p, m, ('#3a1622', '#6b2a28', '#a34a2e', '#d4763c', '#f7a856', '#ffdf98'), .4 + L * .4 - (p.xx - x) / 30)
                p.fill(edge(m), K)
                p.fill(p.rect(x - 2, sy - 11, x + 16, sy - 10), K)
                p.fill(p.rect(x - 1, sy - 11, x + 15, sy - 11), '#f7a856')
                w_ = 20
            x += w_ + int(g.integers(1, 4))
        box(p, 8, sy, 136, sy + 5, WOOD, .5 + L * .45, 0)
        p.blend((p.yy > sy + 5) & (p.yy < sy + 11) & (p.xx > 8) & (p.xx < 137), '#1a0d24', .45)
        for bx in (18, 122):
            box(p, bx, sy + 5, bx + 3, sy + 11, STEEL, .3 + L * .3, 0)

    # 칠판(창 왼쪽)
    box(p, 146, 48, 192, 106, WOOD, .5 + L * .4, 1)
    c = p.rect(150, 52, 188, 102)
    material(p, c, ('#14222c', '#1c333a', '#284a4a', '#3a625a'), .15 + L * .6)
    p.art(159, 57, ['....cccccccccc....', '..cc....c...c.cc..', '.c...c......c...c.', '.cccccccccccccccc.', '..yyyyyyyyyyyyyy..',
                    '.g.gg.ggg.gg.ggg..', '..rrrrrrrrrrrrrr..', '.cccccccccccccccc.', '..cccccccccccccc..'],
          {'c': '#f4e2c0', 'y': '#ffd060', 'g': '#8fc878', 'r': '#e07a5c'})
    for i, y in enumerate((74, 81, 88, 95)):
        p.fill(p.rect(155, y, 155 + (18, 14, 20, 12)[i], y + 1), '#c9bfae')
        p.fill(p.rect(180, y, 184, y + 1), '#ffd060')

    # 문(오른쪽)
    box(p, 396, 42, 464, 140, WOOD, .28 + L * .5, 0)
    box(p, 401, 47, 459, 140, RED, .22 + L * .45, 0)
    gl = p.rect(407, 53, 453, 98)
    material(p, gl, NIGHT, .3 + (p.yy - 53) / 90)
    p.blend(gl & (np.abs((p.xx - 430) + (p.yy - 53)) < 5), '#a9c6e8', .22)
    p.fill(edge(gl), K)
    p.fill(p.rect(429, 53, 431, 98), '#54152d')
    box(p, 415, 68, 445, 80, WOOD, .6 + L * .3, 1)  # 팻말
    p.fill(p.rect(420, 72, 440, 73), '#fff0c8')
    p.fill(p.rect(424, 76, 436, 76), '#fff0c8')
    p.line([(418, 68), (430, 60)], K)
    p.line([(442, 68), (430, 60)], K)
    p.fill(p.ell(407, 110, 2.4, 2.4), '#ffd060')

    # 천장 들보와 전구 줄
    box(p, 0, 0, 479, 13, DARKWOOD, .34 + np.clip(L, 0, .5) * .5, 0)
    for bx in (118, 246, 372):
        box(p, bx, 0, bx + 9, 20, DARKWOOD, .4 + L * .5, 0)
    for x in range(480):                            # 전깃줄
        y = 20 + int(7 * np.sin((x % 80) / 80 * np.pi))
        p.dots([(x, y)], K)
        if x % 16 == 8:
            col = ('#ffd766', '#ff8f5a', '#8fe0c0', '#ff7f8c')[(x // 16) % 4]
            d = np.hypot(p.xx - x, p.yy - y - 3)
            p.blend(d < 7, col, np.where(d < 4.5, .30, .14))
            p.fill(p.rect(x - 1, y + 1, x + 1, y + 1), K)
            p.fill(p.rect(x - 1, y + 2, x + 1, y + 4), col)
            p.dots([(x, y + 3)], '#fffbe0')
    # 펜던트 등
    for x, y in LAMPS:
        d = np.hypot(p.xx - x, (p.yy - y - 3))
        for r, k in ((26, .10), (18, .14), (12, .20)):
            p.blend((d < r + BAYER[p.yy % 4, p.xx % 4] * 4) & (p.yy > y - 6), '#ffdc7e', k)
        p.line([(x, 0), (x, y - 12)], K)
        m = p.poly([(x - 3, y - 12), (x + 3, y - 12), (x + 12, y), (x - 12, y)])
        material(p, m, GREEN, .55 - (p.xx - x) / 30 - (p.yy - y + 6) / 40)
        p.fill(edge(m), K)
        b = p.ell(x, y + 2, 5, 3.6) & (p.yy > y)
        p.fill(b, '#ffe27e')
        p.fill(b & (np.abs(p.xx - x) < 3) & (p.yy < y + 4), '#fffce6')

    # 허리 아래 벽
    a = (p.yy >= 119) & (p.yy < 136) & ~p.rect(396, 42, 464, 140)
    v = .10 + L * .45
    material(p, a, DARKWOOD, v + .1)
    material(p, a & (p.xx % 12 == 0), DARKWOOD, v - .2, .3)
    material(p, a & (p.xx % 12 == 1), DARKWOOD, v + .25, .4)

    # ----- 손님 앞 카운터 -----
    pool = lamp_field(p)
    t = (p.yy >= 134) & (p.yy < 143)
    material(p, t, WOOD, .52 + pool * .55 + grain * .12)
    p.fill(p.yy == 133, K)
    material(p, p.yy == 134, WOOD, .8 + pool * .3)
    f = (p.yy >= 143) & (p.yy < 150)
    material(p, f, WOOD, .24 + pool * .2 + grain * .08)
    p.fill(p.yy == 143, K)
    p.fill(p.yy == 150, K)

    # ----- 주방 작업대 -----
    y0 = 151
    k = p.yy >= y0
    ft = np.exp(-np.hypot((p.xx - 64) / 80, (p.yy - 226) / 46) ** 2)      # 그릴 불빛
    mid = np.exp(-np.hypot((p.xx - 230) / 100, (p.yy - 200) / 62) ** 2)   # 조립대 등불
    right = np.exp(-np.hypot((p.xx - 380) / 90, (p.yy - 196) / 70) ** 2)
    # 왼쪽 금속
    z = k & (p.xx < 134)
    material(p, z, STEEL, .30 + mid * .2 + ft * .12 + (n - .5) * .05 - (p.yy - y0) / 900, .6)
    tile = z & ((p.xx % 22 == 0) | ((p.yy - y0) % 22 == 0))
    material(p, tile, STEEL, .14, .3)
    material(p, z & ((p.xx % 22 == 1) | ((p.yy - y0) % 22 == 1)) & ~tile, STEEL, .46 + ft * .1, .4)
    p.blend(z, '#ff7a2a', np.round(ft * 5) / 5 * .34)
    # 가운데 나무
    z = k & (p.xx >= 134) & (p.xx < 326)
    q = (p.xx - 134) // 24
    v = .30 + mid * .42 + np.random.default_rng(9).random(40)[np.clip(q, 0, 39)] * .08 + (np.repeat(np.random.default_rng(6).random((34, 480)), 8, 0)[:270] - .5) * .12
    material(p, z, WOOD, v, .6)
    material(p, z & ((p.xx - 134) % 24 == 0), WOOD, v - .3, .3)
    material(p, z & ((p.xx - 134) % 24 == 1), WOOD, v + .12, .4)
    # 오른쪽 선반
    z = k & (p.xx >= 326)
    material(p, z, DARKWOOD, .24 + right * .3 + grain * .1)
    material(p, z & ((p.yy - y0) % 28 == 27), DARKWOOD, .08, .3)
    for x in (131, 323):                            # 구역 경계 금속 띠
        box(p, x, y0 - 1, x + 5, 269, STEEL, .42 + mid * .25, 0)
        for y in range(y0 + 6, 268, 26):
            rivet(p, x + 2, y)
    p.blend(k & (p.yy < y0 + 7), '#150a20', np.clip((y0 + 7 - p.yy) / 9, 0, .7))
    box(p, 0, 263, 479, 270, WOOD, .3 + np.maximum(mid, ft) * .3, 0)
    # 전체 주변부 어둡게(단계)
    vig = np.hypot((p.xx - 240) / 300, (p.yy - 130) / 185)
    kk = np.clip(np.floor((vig - .72) * 9 + BAYER[p.yy % 4, p.xx % 4]), 0, 5) * .11
    p.blend(full, '#120a22', kk)
    return p
