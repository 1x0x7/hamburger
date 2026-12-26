"""손님. 48×48 상반신. 표정: happy wait sad angry."""
import numpy as np
from px import Px, edge

MOODS = ('happy', 'wait', 'sad', 'angry')
INK = '#4a3140'


def face(p, mood, y=26, gap=8, muzzle=True, blush='#ffa3ad', ink=INK, nose='#f0788c'):
    """눈·코·입. 중심축은 x=23.5."""
    L, R = 23 - gap, 24 + gap  # 안쪽 기준 눈 중심
    P = {'k': ink, 'w': '#ffffff', 'b': '#7d5568', 't': '#7fd0f5', 'T': '#c9f0ff', 'r': '#e8485a', 'm': '#d94f62', 'p': '#ff94a0'}
    for x, f in ((L - 2, False), (R - 2, True)):
        if mood == 'happy':
            p.art(x, y - 1, ['.kkk.', 'k...k', 'k...k'], P)
        elif mood == 'wait':
            p.art(x, y - 3, ['.kkk.', 'kwwkk', 'kwkkk', 'kkkkk', 'kkkbk', '.kkk.'], P)
        elif mood == 'sad':
            p.art(x, y - 6, ['...kk', '.kk..'], P, f)
            p.art(x, y - 3, ['.kkk.', 'kwwkk', 'kwkkk', 'kkkwk', 'kTTTk', '.ttt.'], P)
        else:
            p.art(x, y - 5, ['kk...', '.kkk.', '...kk'], P, f)
            p.art(x, y - 2, ['..kkk', '.kwkk', '.kkkk', '..kk.'], P, f)
    # 볼
    c = '#ff7d7d' if mood == 'angry' else blush
    if mood != 'sad':
        for x in (L - 6, R + 3):
            p.dots([(x + i, y + 4 + j) for i in range(4) for j in range(2)], c)
    # 코와 입
    p.dots([(23, y + 3), (24, y + 3), (22, y + 2), (23, y + 2), (24, y + 2), (25, y + 2)], nose)
    if mood == 'happy':
        p.art(20, y + 4, ['k..kk..k', '.kkkkkk.', '.kmmmmk.', '..kppk..', '...kk...'], P)
    elif mood == 'wait':
        p.art(20, y + 4, ['k..kk..k', '.kk..kk.'], P)
    elif mood == 'sad':
        p.art(20, y + 5, ['..kkkk..', '.k....k.'], P)
        p.art(L - 3, y + 3, ['.t.', 'tTt', 'tTt', '.t.'], P)
    else:
        p.art(20, y + 5, ['.kk..kk.', 'k..kk..k'], P)


def anger_mark(p, x, y):
    p.art(x, y, ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.'], {'r': '#e8485a'})


def mirror(m):
    return m[:, ::-1]


def rabbit(mood):
    p = Px(48, 48)
    fur, light, dark, line = '#fff6ef', '#ffffff', '#ecd3d0', '#8a5a66'
    pink = '#ffb3bd'
    # 귀
    if mood == 'sad':  # 양옆으로 처짐
        el = p.ell(4.5, 25, 4.3, 10.6, 2.3) | p.ell(8.5, 17, 6.3, 4.4)
        inn = p.ell(4.5, 26, 1.7, 6.7, 2.6)
    elif mood == 'angry':  # 뒤로 벌어짐
        t = (p.yy - 10) * 0.35
        el = p.ell(13.5, 10, 99, 10.2) & (np.abs(p.xx - 13.5 - t) <= 4.6 * np.sqrt(np.clip(1 - ((p.yy - 10) / 10.4) ** 2, 0, 1)))
        inn = (np.abs(p.xx - 13.5 - t) <= 1.8) & (p.yy > 4) & (p.yy < 18)
    else:
        el = p.ell(16, 10.5, 4.7, 10.2, 2.2)
        inn = p.ell(16, 11.5, 2.4, 7.2, 3)
    if mood != 'sad':
        for m in (el, mirror(el)):
            p.part(m, fur, light, dark, line)
        for m in (inn, mirror(inn)):
            p.fill(m, pink)
    # 몸과 멜빵 옷
    body = p.ell(23.5, 48, 14.5, 10.5, 2.4)
    p.part(body, '#7cc4e8', '#a5dcf5', '#58a3cf', '#33618a')
    p.fill(p.ell(23.5, 39, 7, 5) & body, fur)
    p.art(18, 40, ['rrr....rrr', 'rRrrrrrrRr', 'rrrRRRRrrr', 'rrr....rrr'], {'r': '#ff7a85', 'R': '#d94f62'})
    # 머리
    head = p.ell(23.5, 27, 17.6, 13.4, 2.4)
    p.part(head, fur, light, dark, line)
    if mood == 'sad':
        for m in (el, mirror(el)):
            p.part(m, fur, light, dark, line)
        for m in (inn, mirror(inn)):
            p.fill(m, pink)
    # 정수리 털
    if mood != 'sad':
        p.art(21, 13, ['..kk..', '.kwwk.', 'kwwwwk'], {'k': line, 'w': light})
    face(p, mood, 27)
    if mood == 'angry':
        anger_mark(p, 42, 14)
    return p


ANIMALS = {'rabbit': rabbit}
