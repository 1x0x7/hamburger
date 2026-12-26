"""상점에서 사는 장식. 벽에 걸어 배경 위, 손님 뒤에 그린다."""
import numpy as np
from PIL import Image
from engine import Model, ball, disc, limb, rgb
from props import LEAF, OAK, PAPER, TEAL

# 화면 좌표(왼쪽 위). 창, 손님 줄, 주문 창·배달 창·음소거 단추와 겹치지 않는 자리
PLACE = {'decor_plant': (138, 7), 'decor_sign': (312, 56)}
PETAL = ('#8a2c58', '#c04c78', '#e87498', '#ff9cb4', '#ffc4d0', '#ffe6ea')
FRESH = ('#1c4a3a', '#2f7048', '#4c9a4e', '#78c05a', '#a8dc74', '#dcf4a4')


def decor_plant():
    """매다는 꽃 화분. 바닥의 둥근 나무 화분과 달리 덩굴이 늘어지고 분홍 꽃이 핀다. 24×40"""
    m = Model()
    for x, z in ((-7, 2), (7, 2)):
        m.add(limb((x, 3, z), (0, 25, 0), .7, .7), OAK)
    m.add(ball((0, 25.5, 0), 1.5), OAK)
    m.add(disc((0, -3, 0), 7.2, 6.4, 1.6, .16), PAPER, [(lambda p: np.abs(p[:, 1] + 3) < 1.6, TEAL)])
    g = np.random.default_rng(2)
    for i in range(14):
        a = i * 2.4
        r = 7.6 * np.sqrt((i + .5) / 14)
        m.add(ball((r * np.cos(a), 6.5 + g.uniform(0, 2.4) - r * .15, r * .8 * np.sin(a)), 2.9), FRESH)
    for x, n in ((-9.2, 6), (9.2, 4)):     # 늘어진 덩굴
        for k in range(n):
            y = 3 - k * 4
            m.add(ball((x + (1 if k % 2 else -1) * .9, y, 7.6 - abs(x) * .3), (2.1, 2.4, 1.5)), FRESH if k % 2 else LEAF)
    for x, y, z in ((-5.5, 8.5, 5), (1, 10, 5), (6.6, 7.5, 5), (-9, -7, 7)):
        for k in range(5):
            m.add(ball((x + 1.5 * np.cos(k * 1.257), y + 1.5 * np.sin(k * 1.257), z), 1.35), PETAL)
        m.add(ball((x, y, z + 1.2), .9), ('#c07a1c', '#e0a030', '#ffcc48', '#ffe070', '#fff0a0', '#fffbe0'))
    return m.render(24, 40, 12, 21.5)


LETTERS = {'B': '####.#...##...#####.#...##...#####.', 'U': '#...##...##...##...##...##...#.###.', 'R': '####.#...##...#####.#.#..#..#.#...#',
           'G': '.#####....#....#..###...##...#.####', 'E': '######....#....####.#....#....#####'}


def decor_sign():
    """네온 간판. 어두운 판이라 밝은 낮에도 글자가 읽힌다. 64×24"""
    a = np.zeros((24, 64, 4), np.uint8)
    y, x = np.mgrid[0:24, 0:64]
    cor = np.minimum(x, 63 - x) + np.minimum(y, 23 - y)

    def put(m, c):
        a[m, :3] = rgb(c)
        a[m, 3] = 255
    put(cor >= 2, '#2a1a34')
    inn = (cor >= 3) & (x > 0) & (x < 63) & (y > 0) & (y < 23)
    put(inn, '#7a5468')
    put(inn & (y < 3), '#a87c88')                  # 내려다보이는 윗면
    put((x > 2) & (x < 61) & (y > 3) & (y < 21), '#2a1a34')
    put((x > 3) & (x < 60) & (y > 4) & (y < 20), '#38244a')

    def neon(m, core, halo):
        h = m.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            h |= np.roll(np.roll(m, dy, 0), dx, 1)
        put(h & ~m & (a[..., :3] == rgb('#38244a')).all(-1), halo)
        put(m, core)
    # 버거 모양 관
    pic = ['...ooooooo...', '..o.......o..', '.o..o..o...o.', '.ooooooooooo.', '.............', 'g.gg.gg.gg.gg', '.g..g..g..g..', '.............', '.ooooooooooo.', '.o.........o.', '..ooooooooo..']
    for ch, core, halo in (('g', '#8cf08a', '#2f6a58'), ('o', '#ffc450', '#7c4a44')):
        m = np.zeros((24, 64), bool)
        for j, r in enumerate(pic):
            for i, c in enumerate(r):
                m[7 + j, 6 + i] = c == ch
        neon(m, core, halo)
    m = np.zeros((24, 64), bool)
    for k, ch in enumerate('BURGER'):
        for i, c in enumerate(LETTERS[ch]):
            m[9 + i // 5, 23 + k * 6 + i % 5] = c == '#'
    neon(m, '#ff9cc0', '#7c2f66')
    return Image.fromarray(a)
