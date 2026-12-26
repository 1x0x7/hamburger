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

    def blob(self, cx, cy, rx, ry, n=2, seed=0, amp=.03):
        """손으로 그린 듯 살짝 삐뚤한 타원. seed마다 모양이 다르다."""
        dx, dy = (self.xx - cx) / rx, (self.yy - cy) / ry
        t = np.arctan2(dy, dx)
        r = (np.abs(dx) ** n + np.abs(dy) ** n) ** (1 / n)
        return r <= 1 + amp * (np.sin(2 * t + seed * 1.7) + np.sin(3 * t + seed * 2.9) + .7 * np.sin(5 * t + seed))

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

    def light(self, m, fur=0.0, seed=0):
        """마스크를 둥근 덩어리로 보고 왼쪽 위 빛의 세기(대략 -0.7~1)를 구한다. fur는 털 질감의 세기."""
        ys, xs = np.nonzero(m)
        cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
        rx, ry = (xs.max() - xs.min()) / 2 + 1, (ys.max() - ys.min()) / 2 + 1
        nx, ny = (self.xx - cx) / rx, (self.yy - cy) / ry
        k = np.sqrt(np.maximum(nx ** 2 + ny ** 2, 1e-6))
        s = np.where(k > 1, 1 / k, 1)
        nx, ny = nx * s, ny * s
        nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
        lum = -.38 * nx - .62 * ny + .69 * nz
        if fur:  # 세로로 2px 이어지는 짧은 털 결
            r = np.random.default_rng(seed).random((self.h + 2, self.w))
            n = (r[:self.h] + r[1:self.h + 1]) / 2 - .5
            lum = lum + n * fur
        return lum

    def tone(self, m, lum, ramp):
        """ramp = 외곽선, 깊은 그늘, 그늘, 바탕, 밝음, 하이라이트"""
        for lo, hi, c in zip((-9, .08, .40, .80, .955), (.08, .40, .80, .955, 9), ramp[1:]):
            self.fill(m & (lum >= lo) & (lum < hi), c)

    def solid(self, m, ramp, fur=0.0, seed=0, line=True):
        """명암을 넣은 덩어리 + 같은 색 계열의 진한 외곽선. 빛의 세기를 돌려준다."""
        lum = self.light(m, fur, seed)
        self.tone(m, lum, ramp)
        if line:
            self.fill(edge(m), ramp[0])
        return lum

    def darker(self, m, ramps):
        """드리운 그림자: 쓰인 색을 한 단계 어둡게."""
        src = self.a.copy()
        for ramp in ramps:
            for a, b in zip(ramp[2:], ramp[1:]):
                hit = m & (src[..., :3] == rgb(a)).all(-1) & (src[..., 3] > 0)
                self.fill(hit, b)

    def line(self, pts, c):
        im = Image.new('1', (self.w, self.h))
        ImageDraw.Draw(im).line(pts, fill=1)
        self.fill(np.array(im), c)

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

    # --- 조명 ---
    def blend(self, m, c, k):
        """불투명한 픽셀에만 색을 섞는다. k는 0~1 숫자 또는 배열."""
        k = np.broadcast_to(np.asarray(k, float), m.shape)[..., None]
        f = self.a[..., :3].astype(float)
        out = f * (1 - k) + np.array(rgb(c)) * k
        on = m & (self.a[..., 3] > 0)
        self.a[..., :3][on] = np.clip(out, 0, 255).astype(np.uint8)[on]

    def lamplight(self):
        """가게 조명: 위쪽 가장자리에 등불빛, 아래쪽에 보랏빛 그늘(3단계)."""
        s = self.a[..., 3] > 0
        inner = s & ~edge(s)
        rim = inner & ~shift(inner, 0, 1) & (self.yy < self.h * .6)
        self.blend(rim, '#ffdf8e', .55)
        t = self.yy / self.h + (self.xx / self.w - .5) * .25
        self.blend(s & (t < .32), '#ffc468', .10)
        for lim, k in ((.62, .08), (.78, .10), (.92, .10)):
            self.blend(s & (t > lim), '#3b1c50', k)
        return self


BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47


def material(p, m, ramp, val, dither=1.0):
    """빛 세기(0~1)를 재질 색 단계로. 단계 사이는 4×4 디더."""
    val = np.broadcast_to(np.asarray(val, float), m.shape)
    d = BAYER[p.yy % 4, p.xx % 4] * dither
    i = np.clip(np.floor(val * len(ramp) + d), 0, len(ramp) - 1).astype(int)
    for k, c in enumerate(ramp):
        p.fill(m & (i == k), c)
