"""도트 그림 도구. 1배 크기 캔버스에 마스크 단위로 칠한다(안티앨리어싱 없음)."""
import numpy as np
from PIL import Image, ImageDraw


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shift(m, dx, dy):
    """마스크를 (dx, dy)만큼 옮긴다. 밖은 False."""
    h, w = m.shape
    out = np.zeros_like(m)
    out[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = \
        m[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return out


def edge(m):
    """마스크 안쪽 1px 테두리. 캔버스 끝에 닿은 변은 테두리로 치지 않는다."""
    p = np.pad(m, 1, mode='edge')
    inner = p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    return m & ~inner


class Px:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.zeros((h, w, 4), np.uint8)
        self.yy, self.xx = np.mgrid[0:h, 0:w]

    # --- 마스크 ---
    def ell(self, cx, cy, rx, ry, n=2):
        """타원. n이 크면 네모에 가까워진다."""
        return (np.abs((self.xx - cx) / rx) ** n + np.abs((self.yy - cy) / ry) ** n) <= 1

    def rect(self, x0, y0, x1, y1, r=0):
        m = (self.xx >= x0) & (self.xx <= x1) & (self.yy >= y0) & (self.yy <= y1)
        if r:
            dx = np.minimum(self.xx - x0, x1 - self.xx)
            dy = np.minimum(self.yy - y0, y1 - self.yy)
            m &= (dx + dy) >= r
        return m

    def poly(self, pts):
        im = Image.new('1', (self.w, self.h))
        ImageDraw.Draw(im).polygon(pts, fill=1, outline=1)
        return np.array(im)

    # --- 칠하기 ---
    def fill(self, m, c):
        self.a[m] = (*rgb(c), 255)

    def part(self, m, base, light=None, dark=None, line=None, d=2):
        """면 하나: 바탕, 왼쪽 위 밝은 면, 오른쪽 아래 그늘, 테두리."""
        self.fill(m, base)
        if dark:
            self.fill(m & ~shift(m, -1, -d), dark)
        if light:
            self.fill(m & ~shift(m, 1, d), light)
        if line:
            self.fill(edge(m), line)

    def dots(self, pts, c, clip=None):
        for x, y in pts:
            if 0 <= x < self.w and 0 <= y < self.h and (clip is None or clip[y, x]):
                self.a[y, x] = (*rgb(c), 255)

    def art(self, x, y, rows, pal, flip=False):
        """글자 그림. '.'은 비움."""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row[::-1] if flip else row):
                if ch not in '. ':
                    self.dots([(x + i, y + j)], pal[ch])

    def paste(self, other, x, y):
        for j in range(other.h):
            for i in range(other.w):
                if other.a[j, i, 3] and 0 <= y + j < self.h and 0 <= x + i < self.w:
                    self.a[y + j, x + i] = other.a[j, i]

    def img(self):
        return Image.fromarray(self.a)
