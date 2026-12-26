"""입체 모형을 비스듬히 내려다본(3/4 뷰) 도트로 옮기는 작은 렌더러.

모든 물체를 같은 카메라로 찍으므로 손님·기계·가구의 시점이 항상 같다.
좌표: x 오른쪽, y 위, z 화면 앞쪽. 1단위 = 1px.
화면 세로 = z*S - y*C
"""
import numpy as np
from PIL import Image

PITCH = np.radians(40)
S, C = np.float32(np.sin(PITCH)), np.float32(np.cos(PITCH))
DIR = np.array([0, -S, -C], np.float32)
KEY = np.array([-.45, .78, .44], np.float32)
KEY /= np.linalg.norm(KEY)


REMAP = {}   # 분위기별 색 바꾸기: 원래 색 단계 → 새 색 단계


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)


# ---------- 모형(거리 함수) ----------
def V(*a):
    return np.array(a, np.float32)


def ball(c, r):
    c, r = V(*c), V(*(r if hasattr(r, '__len__') else (r, r, r)))

    def f(p):
        q = (p - c) / r
        k = np.sqrt((q * q).sum(1)) + 1e-6
        g = np.sqrt(((q / r) ** 2).sum(1)) + 1e-6
        return k * (k - 1) / g
    return f


def box(c, h, r=1.0):
    """c 중심, h 반크기, r 모서리 둥글기."""
    c, h = V(*c), V(*h) - r

    def f(p):
        q = np.abs(p - c) - h
        return np.sqrt((np.maximum(q, 0) ** 2).sum(1)) + np.minimum(q.max(1), 0) - r
    return f


def block(x0, y0, z0, x1, y1, z1, r=1.0):
    return box(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2), r)


def disc(c, rad, half, r=1.0, taper=0.0):
    """세운 축이 y인 원기둥. taper>0이면 위가 넓다."""
    c = V(*c)

    def f(p):
        q = p - c
        R = rad + taper * q[:, 1]
        dx = np.hypot(q[:, 0], q[:, 2]) - R + r
        dy = np.abs(q[:, 1]) - half + r
        return (np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r) * (.9 if taper else 1)
    return f


def limb(a, b, ra, rb, flat=1.0):
    """굵기가 변하는 막대. flat<1이면 z 방향으로 납작하다."""
    a, b = V(*a), V(*b)
    w = V(1, 1, 1 / flat)
    ab = (b - a) * w
    n = float(ab @ ab)

    def f(p):
        q = (p - a) * w
        t = np.clip(q @ ab / n, 0, 1)
        return (np.sqrt(((q - t[:, None] * ab) ** 2).sum(1)) - (ra + (rb - ra) * t)) * .8 * min(1, flat)
    return f


def ring(c, R, r):
    c = V(*c)
    return lambda p: np.hypot(np.hypot(p[:, 0] - c[0], p[:, 2] - c[2]) - R, p[:, 1] - c[1]) - r


def cut(f, g):
    return lambda p: np.maximum(f(p), -g(p))


def plane(y=0.0):
    return lambda p: p[:, 1] - y


class Model:
    def __init__(self):
        self.parts = []   # (함수, 색 단계, 칠 목록, 질감, 발광, 묶음, 부드러움)

    def add(self, f, ramp, paint=(), tex=None, glow=False, group=None, k=3.0, bound=None):
        """paint: [(조건함수(p), 색 단계)], tex: 밝기 가감 함수(p), group: 같은 이름끼리 매끈하게 이어 붙임."""
        self.parts.append((f, ramp, paint, tex, glow, group, k))
        return self

    def dist(self, p):
        best = np.full(len(p), 1e6, np.float32)
        who = np.zeros(len(p), np.int16)
        near = np.full(len(p), 1e6, np.float32)
        groups = {}
        for i, (f, _, _, _, _, g, k) in enumerate(self.parts):
            d = f(p).astype(np.float32)
            m = d < near
            near[m], who[m] = d[m], i
            if g is None:
                best = np.minimum(best, d)
            elif g in groups:
                h = np.clip(.5 + .5 * (groups[g] - d) / k, 0, 1)
                groups[g] = groups[g] * (1 - h) + d * h - k * h * (1 - h)
            else:
                groups[g] = d
        for d in groups.values():
            best = np.minimum(best, d)
        return best, who

    def render(self, w, h, ox, oy, steps=70, start=160.0, far=700.0, outline=True, ao=1.0, shadow=False):
        """(ox, oy): 원점이 놓일 화면 자리."""
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        sx, sy = (xx + .5 - ox).ravel(), (yy + .5 - oy).ravel()
        o = np.stack([sx, -sy * C, sy * S], 1) - DIR * start
        t = np.zeros(w * h, np.float32)
        live = np.arange(w * h)
        hit = np.zeros(w * h, bool)
        for _ in range(steps):
            d, _w = self.dist(o[live] + DIR * t[live, None])
            t[live] += d * .95
            ok = d < .06
            hit[live[ok]] = True
            live = live[~ok & (t[live] < far)]
            if not len(live):
                break
        idx = np.nonzero(hit)[0]
        p = o[idx] + DIR * t[idx, None]
        _, who = self.dist(p)
        e = .35
        n = np.stack([self.dist(p + V(*(e if j == i else 0 for j in range(3))))[0]
                      - self.dist(p - V(*(e if j == i else 0 for j in range(3))))[0] for i in range(3)], 1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-6
        occ = np.zeros(len(p), np.float32)
        for k, s in ((1.5, .5), (4, .3), (8, .2)):
            occ += s * np.clip(1 - self.dist(p + n * k)[0] / k, 0, 1)
        lum = .14 + .62 * np.clip(n @ KEY, 0, 1) + .24 * (.5 + .5 * n[:, 1])
        lum *= 1 - .32 * ao * occ
        if shadow:   # 등불 쪽으로 가려진 곳
            s = np.full(len(p), 1.5, np.float32)
            free = np.ones(len(p), np.float32)
            for _ in range(22):
                d = self.dist(p + n * .6 + KEY * s[:, None])[0]
                free = np.minimum(free, np.clip(.5 + d / (s * .12 + .6), 0, 1))
                s += np.clip(d, 1.2, 9)
            lum *= .84 + .16 * free
        col = np.zeros((len(p), 3), np.uint8)
        dark = np.zeros((len(p), 3), np.uint8)
        for i, (_, ramp, paint, tex, glow, _, _) in enumerate(self.parts):
            m = who == i
            if not m.any():
                continue
            q = p[m]
            e_ = tex(q) if tex else np.zeros(len(q))
            # 면당 3단계(그늘·바탕·밝음). 질감은 뚜렷한 선만 한 단계 바꾼다
            lv0 = 2 + (lum[m] > .43) + (lum[m] > .80) - (e_ < -.13) + (e_ > .15)
            pick = [(np.ones(len(q), bool), ramp)] + [(c(q), r) for c, r in paint]
            cc, dd = np.zeros((len(q), 3), np.uint8), np.zeros((len(q), 3), np.uint8)
            for c, r in pick:
                r = REMAP.get(tuple(r), r)
                R = np.array([rgb(x) for x in r])
                lv = np.clip((.7 + e_) * len(R), 0, len(R) - 1).astype(int) if glow else np.clip(lv0, 1, len(R) - 1)
                cc[c], dd[c] = R[lv[c]], (R[0].astype(int) * .6 + R[1] * .4).astype(np.uint8)
            col[m], dark[m] = cc, dd
        out = np.zeros((h * w, 4), np.uint8)
        out[idx, :3], out[idx, 3] = col, 255
        dk = np.zeros((h * w, 3), np.uint8)
        dk[idx] = dark
        dep = np.where(hit, t, 9999.).reshape(h, w)
        out, dk = out.reshape(h, w, 4), dk.reshape(h, w, 3)
        if outline:
            pad = np.pad(dep, 1, constant_values=9999.)
            back = np.zeros((h, w), bool)      # 바깥 윤곽
            step = np.zeros((h, w), bool)      # 앞 물체에 가려진 안쪽 경계
            for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)):
                nb = pad[dy:dy + h, dx:dx + w]
                back |= nb > 9000
                step |= dep - nb > 3.2
            on = dep < 9000
            out[back & on, :3] = dk[back & on]
            z = step & on & ~back
            out[z, :3] = (out[z, :3] * .45 + dk[z] * .55).astype(np.uint8)
        self.depth, self.pos = dep, (idx, p)
        return Image.fromarray(out)


def at(x, y, z, ox, oy):
    """입체 좌표 → 화면 좌표."""
    return ox + x, oy + z * float(S) - y * float(C)


def noise(scale, seed=0):
    """위치에 따라 고정된 얼룩(-0.5~0.5)."""
    g = np.random.default_rng(seed).random((64, 64)).astype(np.float32) - .5
    return lambda a, b: g[(np.floor(b / scale[1]).astype(int)) % 64, (np.floor(a / scale[0]).astype(int)) % 64]


def stamp(im, x, y, rows, pal, flip=False):
    """얼굴처럼 작은 부분은 손으로 찍는다."""
    for j, r in enumerate(rows):
        for i, ch in enumerate(r[::-1] if flip else r):
            if ch in pal and 0 <= x + i < im.width and 0 <= y + j < im.height:
                im.putpixel((x + i, y + j), (*map(int, rgb(pal[ch])), 255))
