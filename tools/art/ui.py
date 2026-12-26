"""UI 그림. 두툼한 놋쇠 테와 짙은 나무."""
import numpy as np
from PIL import Image
from engine import Model, ball, disc, rgb, stamp


def frame(dark, mid, light, face, hi, lo, thick=4):
    """24×24 9-slice(테두리 8px)."""
    a = np.zeros((24, 24, 4), np.uint8)
    y, x = np.mgrid[0:24, 0:24]
    d = np.minimum.reduce([x, y, 23 - x, 23 - y])
    cor = np.minimum(x, 23 - x) + np.minimum(y, 23 - y)
    on = cor >= 3

    def put(m, c):
        a[m & on, :3] = rgb(c)
        a[m & on, 3] = 255
    put(d >= 0, dark)
    up = (y < 12) & (y <= np.minimum(x, 23 - x)) | (x < 12) & (x <= np.minimum(y, 23 - y))
    put((d >= 1) & (cor >= 4), mid)
    put((d == 1) & up & (cor >= 4), light)
    put((d == thick - 1) & ~up, light)
    put((d >= thick) & (cor >= thick * 2 + 1), dark)
    put((d >= thick + 1) & (cor >= thick * 2 + 3), face)
    put((d == thick + 1) & (y < 12) & (cor >= thick * 2 + 3), lo)
    put((d == thick + 1) & (y > 12) & (cor >= thick * 2 + 3), hi)
    return Image.fromarray(a)


PANELS = {   # 테 3색, 안쪽 바탕, 밝은 선, 어두운 선 / 글자, 강조 글자
    'day': (('#5a3426', '#c98a4a', '#f8d490', '#fff4d8', '#fffdf2', '#e6cfa4'), '#5a3426', '#d2502e'),
    'pastel': (('#7a4a66', '#f0a0b4', '#ffd8dc', '#fff6f2', '#ffffff', '#f0d4d8'), '#7a4a66', '#e0587c'),
    'evening': (('#2c1a2a', '#a8622a', '#f0b858', '#4a3040', '#5c3e4e', '#38222f'), '#ffe7b0', '#ffa868'),
    'beach': (('#2a4a5c', '#f4f0e0', '#ffffff', '#2f86a4', '#46a0ba', '#226c8a'), '#fffbe8', '#ffe27a'),
}


def panel(theme='evening'):
    im = frame(*PANELS[theme][0])
    return im


def button():
    a = np.zeros((24, 24, 4), np.uint8)
    y, x = np.mgrid[0:24, 0:24]
    cor = np.minimum(x, 23 - x) + np.minimum(y, 23 - y)

    def put(m, c):
        a[m, :3] = rgb(c)
        a[m, 3] = 255
    put(cor >= 3, '#1a0f20')
    put((cor >= 4) & (x > 0) & (x < 23) & (y > 0) & (y < 23), '#0f6a5c')
    q = (np.minimum(x, 23 - x) + np.minimum(y, 19 - y) >= 4) & (x > 0) & (x < 23) & (y > 0) & (y < 19)
    put(q, '#27a77e')
    put(q & (y < 10), '#34bc88')
    put(q & (y == 1), '#a8f0b4')
    put(q & (y == 2), '#5cd69a')
    put(q & (y == 18), '#1a8468')
    put(q & (x == 1), '#5cd69a')
    return Image.fromarray(a)


def ticket(w, h):
    """주문표(목업용)."""
    im = Image.new('RGBA', (w, h))
    a = np.array(im)
    y, x = np.mgrid[0:h, 0:w]
    m = (y < h - 3) | ((x % 6) < 3) & (y < h)
    a[m] = (*rgb('#f8e6c0'), 255)
    a[m & (y > h - 9)] = (*rgb('#e4c698'), 255)
    a[m & (x > w - 3)] = (*rgb('#e4c698'), 255)
    a[m & (y < 6)] = (*rgb('#c83a40'), 255)
    a[m & (y == 5)] = (*rgb('#8a2038'), 255)
    a[m & (y == 1)] = (*rgb('#f07a62'), 255)
    a[m & ((x == 0) | (x == w - 1) | (y == 0))] = (*rgb('#3a1a26'), 255)
    a[h - 1, :][m[h - 1]] = (*rgb('#3a1a26'), 255)
    return Image.fromarray(a)


def heart(on=True):
    im = Image.new('RGBA', (16, 16))
    p = {'k': '#2c0c22', 'r': '#f0405a', 'l': '#ff8a86', 'w': '#fff0e4', 'd': '#a81c44'} if on else {'k': '#1a0f20', 'r': '#4a3044', 'l': '#5e4054', 'w': '#5e4054', 'd': '#34202f'}
    stamp(im, 1, 2, ['..kkkk..kkkk..', '.kllrrkkrrrrk.', 'klwwrrrrrrrrdk', 'klwrrrrrrrrrdk', 'klrrrrrrrrrrdk', 'krrrrrrrrrrddk', '.krrrrrrrrddk.', '..krrrrrrddk..', '...krrrrddk...',
                     '....krrddk....', '.....kddk.....', '......kk......'], p)
    return im


def coin():
    m = Model()
    m.add(disc((0, 0, 0), 7.4, 1.4, .6), ('#5a2a14', '#a85c1a', '#de9428', '#fcc440', '#ffe680', '#fffbd0'), [(lambda p: np.abs(np.hypot(p[:, 0], p[:, 2]) - 5.4) < .7, ('#5a2a14', '#8a4a18', '#a85c1a', '#c87c20', '#de9428', '#fcc440'))])
    im = m.render(16, 16, 8, 8)
    a = Image.new('RGBA', (16, 16))
    stamp(a, 1, 1, ['....kkkkkk....', '..kkllllddkk..', '.klwllllllddk.', '.kwlloooollmk.', 'kllloyyyyollmk', 'klloyyooyyolmk', 'klloyooooyolmk', 'klloyooooyolmk', 'klloyyooyyolmk',
                    'kllloyyyyolmmk', '.klllooooolmk.', '.kdlllllllmmk.', '..kkmmmmmmkk..', '....kkkkkk....'],
          {'k': '#4a2014', 'l': '#fcc440', 'w': '#fffbd0', 'd': '#eaa02e', 'm': '#c87820', 'o': '#b0661c', 'y': '#ffe680'})
    return a


def star(on=True):
    im = Image.new('RGBA', (16, 16))
    p = {'k': '#4a2014', 'y': '#ffd048', 'w': '#fffbd0', 'd': '#e08a28', 'l': '#ffe88a'} if on else {'k': '#1a0f20', 'y': '#4a3044', 'w': '#5e4054', 'd': '#34202f', 'l': '#5e4054'}
    stamp(im, 1, 1, ['......kk......', '.....kllk.....', '.....kwlk.....', '....kwwlyk....', 'kkkkkwllykkkkk', 'kllllllyyyyydk', '.kllllyyyyydk.', '..klllyyyydk..', '...kllyyydk...', '..kllyyyyydk..', '..klyyydyydk..',
                     '.klyyddkddydk.', '.kyddkk.kkddk.', '.kkk......kkk.'], p)
    return im
