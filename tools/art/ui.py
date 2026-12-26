"""UI 그림. 명암 없이 단색으로 평평하게."""
import numpy as np
from PIL import Image
from engine import rgb, stamp


def frame(line, rim, face):
    """24×24 9-slice(테두리 8px). 단색 테 + 단색 바탕, 명암 없음."""
    a = np.zeros((24, 24, 4), np.uint8)
    y, x = np.mgrid[0:24, 0:24]
    d = np.minimum.reduce([x, y, 23 - x, 23 - y])
    cor = np.minimum(x, 23 - x) + np.minimum(y, 23 - y)
    for m, c in ((cor >= 3, line), ((d >= 1) & (cor >= 5), rim), ((d >= 4) & (cor >= 10), face)):
        a[m, :3] = rgb(c)
        a[m, 3] = 255
    return Image.fromarray(a)


PANELS = {   # (외곽선, 테, 바탕), 글자, 강조 글자
    'day': (('#8a5a40', '#ecc083', '#fff6e0'), '#5a3426', '#d2502e'),
    'evening': (('#5a3a3c', '#d09a5c', '#5e4450'), '#ffe7b0', '#ffa868'),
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
    put(cor >= 3, '#1f6a5c')
    put((cor >= 4) & (x > 0) & (x < 23) & (y > 0) & (y < 23), '#36a583')
    put((np.minimum(x, 23 - x) + np.minimum(y, 20 - y) >= 4) & (x > 0) & (x < 23) & (y > 0) & (y < 20), '#4fc79b')
    return Image.fromarray(a)


def ticket(w, h):
    """주문표(목업용)."""
    im = Image.new('RGBA', (w, h))
    a = np.array(im)
    y, x = np.mgrid[0:h, 0:w]
    m = (y < h - 3) | ((x % 6) < 3) & (y < h)
    a[m] = (*rgb('#f8e6c0'), 255)
    a[m & (y < 6)] = (*rgb('#e2675c'), 255)
    a[m & ((x == 0) | (x == w - 1) | (y == 0))] = (*rgb('#8a5a4a'), 255)
    return Image.fromarray(a)


def heart(on=True):
    im = Image.new('RGBA', (16, 16))
    p = {'k': '#8a2a48', 'r': '#f5606e', 'l': '#f5606e', 'w': '#ffc0b8', 'd': '#f5606e'} if on else {'k': '#7a6070', 'r': '#a48c98', 'l': '#a48c98', 'w': '#a48c98', 'd': '#a48c98'}
    stamp(im, 1, 2, ['..kkkk..kkkk..', '.kllrrkkrrrrk.', 'klwwrrrrrrrrdk', 'klwrrrrrrrrrdk', 'klrrrrrrrrrrdk', 'krrrrrrrrrrddk', '.krrrrrrrrddk.', '..krrrrrrddk..', '...krrrrddk...',
                     '....krrddk....', '.....kddk.....', '......kk......'], p)
    return im


def coin():
    a = Image.new('RGBA', (16, 16))
    stamp(a, 1, 1, ['....kkkkkk....', '..kkllllddkk..', '.klwllllllddk.', '.kwlloooollmk.', 'kllloyyyyollmk', 'klloyyooyyolmk', 'klloyooooyolmk', 'klloyooooyolmk', 'klloyyooyyolmk',
                    'kllloyyyyolmmk', '.klllooooolmk.', '.kdlllllllmmk.', '..kkmmmmmmkk..', '....kkkkkk....'],
          {'k': '#8a5024', 'l': '#ffd058', 'w': '#fff0b0', 'd': '#ffd058', 'm': '#f0b040', 'o': '#d89030', 'y': '#ffd058'})
    return a


def star(on=True):
    im = Image.new('RGBA', (16, 16))
    p = {'k': '#8a5024', 'y': '#ffd058', 'w': '#ffd058', 'd': '#ffd058', 'l': '#ffd058'} if on else {'k': '#1a0f20', 'y': '#4a3044', 'w': '#5e4054', 'd': '#34202f', 'l': '#5e4054'}
    stamp(im, 1, 1, ['......kk......', '.....kllk.....', '.....kwlk.....', '....kwwlyk....', 'kkkkkwllykkkkk', 'kllllllyyyyydk', '.kllllyyyyydk.', '..klllyyyydk..', '...kllyyydk...', '..kllyyyyydk..', '..klyyydyydk..',
                     '.klyyddkddydk.', '.kyddkk.kkddk.', '.kkk......kkk.'], p)
    return im
