"""What stands on the squares of the court: planters of five stones, the moss, snow and
leaves in them, small plants, rocks, basins, stepping stones and the seals."""

from math import cos, pi, sin, sqrt, tau
import numpy as np
from mesh import Shell, blend, noise, outline, ramp, spline, tone, unit
from trees import FAN, MAPLE, SEASONS, BLOSSOM

HIGH = 0.84


def loops(s, mat, list_, colour=(1, 1, 1), n=6, cap=False, smooth=False):
    """A square body from the bottom up: half its width, height, corner, shade."""
    rows, shades = [], []
    for half, y, corner, *shade in list_:
        q = outline(0, half, corner, n)
        rows.append(np.c_[q[:, 0], np.full(len(q), y), q[:, 1]])
        shades.append(np.full((len(q), 3), shade[0] if shade else 1.0) * tone(colour))
    # Every band gets corners of its own, so that edges stay crisp and round
    # upright edges stay soft.
    if smooth:
        s.grid(mat, rows, np.array(shades), caps=(False, cap), flip=True)
        return
    for i in range(len(rows) - 1):
        s.grid(mat, rows[i : i + 2], np.array(shades[i : i + 2]), caps=(False, cap and i == len(rows) - 2), flip=True)


def planter(name, water=False):
    s = Shell(name)
    b = 0.022
    loops(s, "Planter", [(0.945, 0.0, 0.03, 0.42), (0.945, 0.055, 0.03, 0.5)])
    loops(s, "Planter", [(0.945, 0.055, 0.03, 0.45), (0.972, 0.055, 0.04, 0.7), (0.986, 0.055 + b, 0.05, 0.92), (0.986, 0.64, 0.05, 1.0), (0.97, 0.652, 0.045, 0.86)])
    loops(s, "Brass", [(0.97, 0.652, 0.045, 0.8), (0.97, 0.676, 0.045, 1.0)], 0xE7B565)
    loops(s, "Planter", [(0.97, 0.676, 0.045, 0.86), (0.986, 0.69, 0.05, 1.0), (0.986, HIGH - b, 0.05, 1.0), (0.986 - b * 0.45, HIGH - b * 0.3, 0.045, 1.06), (0.986 - b, HIGH, 0.04, 1.06),
                         (0.862 + b * 0.6, HIGH, 0.03, 1.02), (0.862, HIGH - b * 0.6, 0.028, 1.0), (0.862, 0.70, 0.028, 0.45)])
    if water:
        # A step under the surface, as in a real basin.
        loops(s, "Planter", [(0.862, 0.745, 0.028, 0.6), (0.77, 0.745, 0.02, 0.7), (0.77, 0.62, 0.02, 0.3)])
        q = outline(0, 0.863, 0.028, 6)
        s.add("Water", np.c_[q[:, 0], np.full(len(q), 0.79), q[:, 1]], [tuple(range(len(q)))[::-1]])
    s.finish()


def mound(x, z, high, seed, sharp=3.0):
    # The moss is highest off the middle, never like a cushion from a shop.
    r = np.random.default_rng(seed)
    a, b = r.uniform(-0.2, 0.2, 2)
    f = (1 - np.abs(x) ** sharp) * (1 - np.abs(z) ** sharp)
    p = np.stack((x, z * 0 + seed, z), axis=-1)
    f = f * (1 + 0.35 * (a * x + b * z) + 0.24 * noise(p, 0.55, seed)) + 0.10 * noise(p, 0.2, seed + 1) * np.clip(f, 0, 1)
    return high * np.maximum(f, 0)


def litter(s, shape, at, up, size, colour, r, tilt=0.3, mat="Leaf"):
    n = len(at)
    way = np.c_[r.normal(0, 1, n), np.zeros(n), r.normal(0, 1, n)]
    s.scatter(mat, *shape, at + unit(up) * 0.012, way, up + r.normal(0, tilt, (n, 3)), size, colour, 0.3)


MOSS = {
    1: (0x4F7A35, 0x9DBB5C),
    2: (0x2E6B2B, 0x86B33E),
    3: (0x8A7A2A, 0xD9B64A),
    4: (0x4A5A24, 0x93803A),
}


def level(y, g, x, z):
    """The height of a square of snow between its corners."""
    i, j = np.interp(x, g, np.arange(len(g))), np.interp(z, g, np.arange(len(g)))
    a, b = np.minimum(i.astype(int), len(g) - 2), np.minimum(j.astype(int), len(g) - 2)
    i, j = i - a, j - b
    return (1 - i) * ((1 - j) * y[a, b] + j * y[a, b + 1]) + i * ((1 - j) * y[a + 1, b] + j * y[a + 1, b + 1])


def prints(s, height, way):
    """A small bird has crossed the snow and left the marks of its feet."""
    path = spline([(x, 0, z) for x, z in way], 200)
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    for k, d in enumerate(np.arange(0.02, far[-1], 0.155)):
        at = np.array([np.interp(d, far, path[:, i]) for i in (0, 2)])
        to = np.array([np.interp(d + 0.03, far, path[:, i]) for i in (0, 2)]) - at
        if not to.any():
            continue
        to = to / np.linalg.norm(to)
        across = np.array([-to[1], to[0]])
        at = at + across * (0.036 if k % 2 else -0.036)
        for a, long in ((-0.55, 0.085), (0.0, 0.10), (0.55, 0.085), (pi, 0.052)):
            v = to * cos(a) + across * sin(a)
            w = np.array([-v[1], v[0]]) * 0.0105
            q = np.array([at, at + v * long * 0.45 + w, at + v * long, at + v * long * 0.45 - w])
            s.add("Snow", np.c_[q[:, 0], height(q[:, 0], q[:, 1]), q[:, 1]], [(0, 1, 2, 3)], tone(0x7F95B8) * np.array([[0.9], [1.0], [1.25], [1.0]]))


def bed(season, variant):
    s = Shell(SEASONS[season] + "Bed")
    seed = 11 * season + variant * 5 + 3
    r = np.random.default_rng(seed)
    n = 30
    g = np.linspace(-1, 1, n)
    g = np.sign(g) * np.abs(g) ** 0.86
    x, z = np.meshgrid(g, g, indexing="ij")
    if season == 0:
        # Snow lies on the stone as well and rounds it off.
        q = np.stack((x, z), -1)
        wave = 1 + 0.018 * noise(np.stack((x * 2, z * 0, z * 2), -1), 0.5, seed)
        edge = np.maximum(np.abs(x), np.abs(z))
        high = 0.11 + mound(x, z, 0.16, seed, 2.6) * 0.8
        drop = np.sqrt(np.clip(1 - ramp(0.0, 1.0, (edge - 0.86) / 0.14) ** 2, 0, 1))
        y = HIGH - 0.006 + high * drop
        half = 0.965
        # Round corners: pull the corners of the square in.
        c = np.abs(x * z) ** 4
        px, pz = x * half * wave * (1 - 0.10 * c), z * half * wave * (1 - 0.10 * c)
        rows = np.stack((px, y, pz), -1)
        shade = blend(0xDCE6F4, 0xFBFCFF, ramp(0.1, 0.6, drop * 0.7 + 0.3 * noise(rows, 0.4, 2)))
        s.grid("Snow", rows, shade, closed=False)
        prints(s, lambda px, pz: level(y, g, px / half, pz / half) + 0.005, [(-0.70, 0.34), (-0.20, 0.16), (0.10, -0.24), (0.22, -0.72)] if variant else [(-0.66, -0.50), (-0.30, 0.02), (0.22, 0.22), (0.74, 0.28)])
        return s.finish()
    y = 0.775 + mound(x, z, 0.2 + 0.05 * variant, seed)
    rows = np.stack((x * 0.858, y, z * 0.858), -1)
    low, high = MOSS[season]
    t = 0.5 + 0.5 * noise(rows, 0.32, seed + 2) + 0.35 * noise(rows, 0.09, seed + 3)
    c = blend(low, high, ramp(0.1, 1.05, t)) * (0.55 + 0.45 * ramp(0.77, 0.85, y))[..., None]
    s.grid("Bed", rows, c, closed=False)
    du, dv = np.gradient(rows, axis=0), np.gradient(rows, axis=1)
    up = unit(np.cross(dv, du))
    flat, normal = rows.reshape(-1, 3), up.reshape(-1, 3)
    m = {1: 46, 2: 26, 3: 120, 4: 110}[season]
    k = r.integers(0, len(flat), m * 3)
    k = k[np.abs(flat[k][:, [0, 2]]).max(1) < 0.8][:m]
    at = flat[k] + np.c_[r.normal(0, 0.02, len(k)), np.zeros(len(k)), r.normal(0, 0.02, len(k))]
    if season == 1:
        litter(s, BLOSSOM, at, normal[k], 0.034 * r.uniform(0.7, 1.2, len(k)), blend(0xFFE3E8, 0xF09AB0, r.uniform(0, 1, len(k))), r, 0.2)
    elif season == 2:
        # Star moss between the short one.
        for p, u in zip(at, normal[k]):
            for i in range(5):
                a = tau * i / 5 + p[0] * 40
                e = p + np.array([cos(a) * 0.045, 0.055, sin(a) * 0.045])
                s.add("Leaf", [p + np.array([-sin(a), 0, cos(a)]) * 0.012, p - np.array([-sin(a), 0, cos(a)]) * 0.012, e], [(0, 1, 2)], tone(0xA9D25A), extra=0.3)
    elif season == 3:
        litter(s, FAN, at, normal[k], 0.062 * r.uniform(0.7, 1.2, len(k)), blend(0xF0AE1E, 0xFFE27E, r.uniform(0, 1, len(k))), r)
    else:
        litter(s, MAPLE, at, normal[k], 0.062 * r.uniform(0.75, 1.25, len(k)), blend(0x9A120E, 0xF0542A, r.uniform(0, 1, len(k)) ** 1.2), r)
    s.finish()


def blade(s, at, way, high, wide, bend, colour, mat="Leaf", n=6, tip=None):
    """A long leaf that bends under its own weight."""
    way = unit(np.array([way[0], 0, way[1]]))
    side = np.array([-way[2], 0, way[0]])
    t = np.linspace(0, 1, n)
    line = np.asarray(at) + np.outer(t * high * (1 - 0.35 * bend * t), (0, 1, 0)) + np.outer(bend * high * t**2.1 * 0.85, way)
    w = wide * np.sin(np.clip(t * 0.86 + 0.14, 0, 1) * pi) ** 0.75
    rows = np.stack([line - side * w[:, None], line + np.array([0, 0.25, 0]) * w[:, None], line + side * w[:, None]], 1)
    c = blend(colour, tip or colour, t)[:, None] * np.linspace(0.6, 1.05, n)[:, None, None]
    s.grid(mat, rows, np.repeat(c, 3, 1), closed=False, extra=np.repeat(t[:, None], 3, 1) * 0.8)


def plants():
    """One low plant for every season. None hides the square behind it."""
    r = np.random.default_rng(6)
    s = Shell("WinterPlant")  # Sacred bamboo with its berries, half under the snow.
    for i in range(7):
        a = tau * i / 7 + r.uniform(-0.3, 0.3)
        h = r.uniform(0.3, 0.5)
        top = np.array([cos(a) * 0.2, h, sin(a) * 0.2])
        s.tube("Bark", spline([(cos(a) * 0.04, 0, sin(a) * 0.04), tuple(top * (0.45, 0.6, 0.45)), tuple(top)], 6), np.linspace(0.011, 0.005, 6), tone(0x7C4430), 5)
        if i % 2 == 0:
            for _ in range(11):
                p = top + r.normal(0, 1, 3) * (0.05, 0.06, 0.05) + (0, 0.01, 0)
                s.ball("Leaf", p, 0.021, tone(0xC9190F) * r.uniform(0.8, 1.15), 7, 5, extra=0.1)
            s.ball("Snow", top + (0, 0.075, 0), (0.07, 0.032, 0.07), tone(0xFAFCFF), 9, 6)
        else:
            for k in range(7):
                b = a + r.uniform(-1.3, 1.3)
                p = top + r.normal(0, 0.03, 3)
                s.scatter("Leaf", [(0, 0, 0), (0.5, -0.17, 0.05), (1, 0, -0.05), (0.5, 0.17, 0.05)], [(0, 1, 2), (0, 2, 3)], p[None], [(cos(b), 0.1, sin(b))], [(0, 1, 0)], 0.13, blend(0x6E2A24, 0x9C4A32, r.uniform())[None], 0.5)
    s.finish()

    s = Shell("SpringPlant")  # Irises.
    for i in range(16):
        a = r.uniform(0, tau)
        d = r.uniform(0.02, 0.22)
        blade(s, (cos(a) * d, 0, sin(a) * d), (cos(a), sin(a)), r.uniform(0.32, 0.55), 0.021, r.uniform(0.15, 0.6), 0x3F7F46, tip=0x8CBF62)
    for i in range(4):
        a = tau * i / 4 + 0.5
        p = np.array([cos(a) * 0.13, 0.47 + 0.07 * (i % 3), sin(a) * 0.13])
        s.tube("Leaf", spline([(cos(a) * 0.05, 0, sin(a) * 0.05), tuple(p * (0.8, 0.5, 0.8)), tuple(p)], 6), 0.007, tone(0x5E9A50), 5, extra=0.4)
        for k in range(6):
            b = tau * k / 6 + a
            fall = k % 2 == 0
            rows, cs = [], []
            for t in np.linspace(0, 1, 9):
                w = 0.036 * sin(pi * min(1, t * 0.8 + 0.12)) * (1.25 if fall else 0.9) * sqrt(max(0.0, 1 - t**5))
                q = p + np.array([cos(b), 0, sin(b)]) * 0.085 * t * (1 if fall else 0.45) + np.array([0, (0.05 * t - 0.115 * t * t) if fall else 0.095 * t, 0])
                e = np.array([-sin(b), 0, cos(b)]) * w
                # Its edges curl, and a pale stripe leads to the middle.
                rows.append([q + e * k_ + np.array([0, 0.011 * abs(k_) ** 1.6 * (-1 if fall else 1), 0]) for k_ in (-1, -0.55, 0, 0.55, 1)])
                cs.append(np.array([blend(0xF6E9C0, 0x6D5BC4 if fall else 0x9A88E2, ramp(0.05, 0.45 + 0.3 * (1 - abs(k_)), t)) * (0.86 + 0.2 * (1 - abs(k_))) for k_ in (-1, -0.55, 0, 0.55, 1)]))
            s.grid("Leaf", rows, np.array(cs), closed=False, extra=0.6)
    s.finish()

    s = Shell("SummerPlant")  # Ferns.
    for i in range(9):
        a = tau * i / 9 + r.uniform(-0.25, 0.25)
        long = r.uniform(0.34, 0.52)
        up = r.uniform(0.6, 1.1)
        t = np.linspace(0, 1, 12)
        rib = np.stack((cos(a) * long * t, up * long * (t * 1.15 - t**2.2 * 0.95), sin(a) * long * t), 1)
        s.tube("Leaf", rib, np.linspace(0.007, 0.002, 12), tone(0x6A8F3A), 4, extra=0.5)
        way = unit(np.gradient(rib, axis=0))
        side = np.array([-sin(a), 0, cos(a)])
        for k in range(1, 12):
            w = 0.125 * sin(pi * min(1, t[k] * 0.86 + 0.17)) ** 0.8
            for d in (-1, 1):
                e = side * d * 0.93 + way[k] * 0.42
                s.scatter("Leaf", [(0, -0.16, 0), (0.55, -0.15, 0.03), (1, 0, -0.1), (0.55, 0.15, 0.03), (0, 0.16, 0)], [(0, 1, 2), (0, 2, 3), (0, 3, 4)], rib[k][None], e[None], [np.cross(side, way[k]) * (1 if a < 9 else 1) + np.array([0, 2.0, 0])], w, blend(0x3C8A34, 0x9ACB4A, t[k] * 0.8 + 0.1)[None], 0.6)
    s.finish()

    s = Shell("GoldPlant")  # Silver grass with its plumes.
    for i in range(34):
        a = r.uniform(0, tau)
        d = r.uniform(0.0, 0.09)
        blade(s, (cos(a) * d, 0, sin(a) * d), (cos(a + 0.3), sin(a + 0.3)), r.uniform(0.32, 0.6), 0.0095, r.uniform(0.45, 1.05), 0xB8862E, tip=0xF1D27C, n=7)
    for i in range(6):
        a = tau * i / 6 + 0.4
        e = np.array([cos(a) * 0.17, 0.66 + 0.06 * (i % 3), sin(a) * 0.17])
        line = spline([(cos(a) * 0.03, 0, sin(a) * 0.03), tuple(e * (0.45, 0.62, 0.45)), tuple(e)], 9)
        s.tube("Leaf", line, 0.004, tone(0xC79A45), 4, extra=0.6)
        for k in range(16):
            b = r.uniform(0, tau)
            q = e + unit(e - line[-3]) * (0.012 * k - 0.05)
            s.scatter("Leaf", [(0, -0.05, 0), (1, 0, 0), (0, 0.05, 0)], [(0, 1, 2)], q[None], [(cos(b) * 0.55 + cos(a) * 0.5, 0.62, sin(b) * 0.55 + sin(a) * 0.5)], [(0, 1, 0.3)], 0.11 * (1 - k / 24), tone(0xFFF0CB)[None], 0.9)
    s.finish()

    s = Shell("AutumnPlant")  # A low burning bush.
    n = 330
    d = unit(r.normal(size=(n, 3)) * (1, 0.8, 1))
    d[:, 1] = np.abs(d[:, 1])
    lumps = 1 + 0.16 * noise(d, 0.5, 3)
    at = d * (0.36, 0.34, 0.36) * lumps[:, None] * r.uniform(0.86, 1.02, (n, 1)) + (0, 0.03, 0)
    c = blend(0x8E0F14, 0xEE4A22, ramp(0.05, 0.95, 0.5 * d[:, 1] + 0.5 * r.uniform(0, 1, n)))
    s.scatter("Leaf", [(0, 0, 0), (0.42, -0.24, 0.06), (1, 0, -0.06), (0.42, 0.24, 0.06)], [(0, 1, 2), (0, 2, 3)], at, r.normal(size=(n, 3)) + d * 0.4, d + r.normal(0, 0.35, (n, 3)), 0.085, c * (0.55 + 0.5 * d[:, 1, None]), 0.5)
    for i in range(6):
        a = tau * i / 6
        s.tube("Bark", spline([(0, 0, 0), (cos(a) * 0.14, 0.14, sin(a) * 0.14), (cos(a) * 0.25, 0.24, sin(a) * 0.25)], 5), np.linspace(0.016, 0.006, 5), tone(0x54332A), 5)
    s.finish()


def boulder(s, at, size, seed, colour=(0x4C5450, 0x8C928A), planes=16, mat="Rock", n=26, k=18, sharp=16.0):
    """A stone that broke along flat faces and has been rained on since."""
    r = np.random.default_rng(seed)
    normal = unit(r.normal(size=(planes, 3)))
    off = r.uniform(0.62, 1.0, planes)
    t = np.linspace(-pi / 2 + 0.02, pi / 2 - 0.02, k)
    a = np.arange(n) * tau / n
    d = np.stack((np.cos(t)[:, None] * np.cos(a), np.broadcast_to(np.sin(t)[:, None], (k, n)), -np.cos(t)[:, None] * np.sin(a)), -1)
    reach_ = np.clip(d @ normal.T, 0.05, None) / off
    rad = (reach_**sharp).sum(-1) ** (-1 / sharp)
    rad = rad * (1 + 0.05 * noise(d + seed, 0.28, seed) + 0.025 * noise(d + seed, 0.11, seed + 1))
    p = d * rad[..., None] * np.asarray(size) + np.asarray(at)
    c = blend(*colour, ramp(-0.7, 0.8, noise(p, 0.22, seed + 2) + d[..., 1] * 0.4))
    s.grid(mat, p, c * (0.45 + 0.55 * ramp(at[1] - size[1] * 0.5, at[1] + size[1] * 0.5, p[..., 1]))[..., None], caps=(True, True))


def rocks():
    s = Shell("CragA")
    boulder(s, (-0.12, 0.26, -0.05), (0.27, 0.52, 0.23), 3)
    boulder(s, (0.3, 0.1, 0.12), (0.2, 0.24, 0.18), 8)
    boulder(s, (0.02, 0.05, 0.38), (0.15, 0.12, 0.12), 12)
    s.finish()
    s = Shell("CragB")
    boulder(s, (0.1, 0.18, -0.08), (0.42, 0.3, 0.26), 21)
    boulder(s, (-0.36, 0.12, 0.14), (0.17, 0.25, 0.16), 25)
    s.finish()


def pavers():
    for v, seed in zip("ABC", (5, 17, 33)):
        s = Shell("Paver" + v)
        r = np.random.default_rng(seed)
        n = 40
        a = np.arange(n) * tau / n
        q = r.uniform(0.84, 1.0, 7)
        b = (np.arange(7) + r.uniform(-0.22, 0.22, 7)) * tau / 7
        e = np.cos(a[:, None] - b[None]).clip(0.05) / q
        rad = 0.57 * (e**9).sum(1) ** (-1 / 9)
        rad = rad + 0.012 * noise(np.c_[np.cos(a), np.sin(a), a * 0] * 3, 0.5, seed)
        rows, shade = [], []
        for f, y, k in ((1.03, -0.02, 0.4), (1.03, 0.015, 0.6), (1.01, 0.045, 0.86), (0.965, 0.064, 1.05), (0.9, 0.07, 1.0), (0.6, 0.072, 1.0), (0.3, 0.071, 1.0), (0.04, 0.071, 1.0)):
            p = np.c_[rad * f * np.cos(a), np.full(n, y), -rad * f * np.sin(a)]
            p[:, 1] += 0.007 * noise(p + seed, 0.2, seed) * (f < 0.97)
            rows.append(p)
            shade.append(np.full((n, 3), k))
        s.grid("Planter", rows, np.array(shade), caps=(False, True))
        s.finish()


def petals(n, inner, outer, width, start=0.0, m=9):
    """Outlines of a ring of petals, as seen from above."""
    for i in range(n):
        a = tau * i / n + start
        t = np.linspace(0, 1, m)
        w = width * np.sin(np.pi * t**0.8) ** 0.8
        rr = inner + (outer - inner) * t
        left = np.c_[rr * np.cos(a) - w * np.sin(a), rr * np.sin(a) + w * np.cos(a)]
        right = np.c_[rr * np.cos(a) + w * np.sin(a), rr * np.sin(a) - w * np.cos(a)]
        yield np.r_[left, right[::-1][1:]]


def seal():
    """A flower of nacre and brass let into dark stone. The foot of every lantern has
    the same petals, and once it stands here the outer ones still show around it."""
    s = Shell("Seal")
    n = 72
    s.turn("Planter", [(0.93, -0.03), (0.93, 0.028), (0.918, 0.04), (0.885, 0.04), (0.88, 0.032)], tone((0.62, 0.62, 0.62)), n)
    s.turn("Geode", [(0.88, 0.032), (0.7, 0.033), (0.45, 0.033), (0.2, 0.033), (0.004, 0.033)], tone(0x1D1A38), n, caps=(False, True))
    gold = tone(0xF4C06A)
    for r, w in ((0.876, 0.014), (0.545, 0.010), (0.20, 0.009)):
        s.turn("Brass", [(r + w, 0.03), (r + w * 0.8, 0.046), (r, 0.05), (r - w * 0.8, 0.046), (r - w, 0.03)], gold, n)

    def petal(loop, high, colour):
        p = np.c_[loop[:, 0], np.full(len(loop), 0.036), loop[:, 1]]
        m = p.mean(0)
        inner = m + (p - m) * 0.72 + (0, high, 0)
        k = len(p)
        ring_ = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
        s.add("Nacre", np.r_[p, inner, [m + (0, high * 1.25, 0)]], ring_ + [(k + i, k + (i + 1) % k, 2 * k) for i in range(k)], colour)
        s.tube("Brass", np.r_[p, p[:1]] + (0, 0.004, 0), 0.0085, gold, 5, caps=(False, False))

    for loop in petals(12, 0.575, 0.858, 0.066, 0.0, 9):
        petal(loop, 0.016, tone(0xFBE9E4))
    for loop in petals(8, 0.225, 0.525, 0.088, tau / 16, 9):
        petal(loop, 0.014, tone(0xE6F4EE))
    for loop in petals(8, 0.045, 0.185, 0.028, 0.0, 5):
        petal(loop, 0.008, tone(0xFFD9A0))
    s.finish()


def build():
    planter("Planter")
    planter("Basin", True)
    for season in range(5):
        bed(season, 0)
    plants()
    rocks()
    pavers()
    seal()
