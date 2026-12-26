"""Seven carmine bee-eaters and the dead branch on which they wait for the wind."""

from math import cos, pi, sin, tau
from random import Random

import numpy as np
from studio import Model, Q, V, X, Y, Z, bez, frame, scale
from wild import blend

crimson, rose, sky, dusk = 0xC4203C, 0xEE5B7D, 0x14A5B4, 0x3B1420


def loft(h, rows, n, paint, mat="Plume", bend=None, fine=4):
    """A body of ellipses along a curve in the plane of Y and Z."""
    keys = np.array(rows, dtype=float)
    t = np.arange(len(keys))
    along = np.linspace(0, len(keys) - 1, (len(keys) - 1) * fine + 1)
    # A smooth line through all rows.
    slope = np.gradient(keys, axis=0)
    i = np.minimum(along.astype(int), len(keys) - 2)
    f = (along - i)[:, None]
    line = (
        keys[i] * (1 + 2 * f) * (1 - f) ** 2 + slope[i] * f * (1 - f) ** 2
        + keys[i + 1] * f * f * (3 - 2 * f) + slope[i + 1] * f * f * (f - 1)
    )
    way = np.gradient(line[:, :2], axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    pts, tones, faces = [], [], []
    for j, (y, z, w, d) in enumerate(line):
        out = (-way[j, 1], way[j, 0])
        for k in range(n):
            a = tau * k / n
            p = V((sin(a) * max(w, 1e-4), y + out[0] * cos(a) * d, z + out[1] * cos(a) * d))
            pts.append(bend(p) if bend else p)
            tones.append(paint(p, a, along[j] / (len(keys) - 1), Random(j * 977 + k)))
            if j:
                a0, b0 = (j - 1) * n + k, (j - 1) * n + (k + 1) % n
                faces.append((a0, b0, b0 + n, a0 + n))
    faces += [tuple(reversed(range(n))), tuple(range(len(pts) - n, len(pts)))]
    h.part(mat, pts, faces, colors=tones, smooth=True)


def feather(h, a, way, up, length, width, colour, tip, mat="Plume"):
    """One long quill with a raised shaft and a rounded end."""
    way, up = V(way).normalized(), V(up)
    side = way.cross(up).normalized()
    up = side.cross(way)
    pts, tones, faces = [], [], []
    shape = ((0, 0.5), (0.25, 0.9), (0.6, 1), (0.85, 0.8), (0.97, 0.4), (1, 0.05))
    for t, w in shape:
        m = V(a) + way * length * t - up * length * 0.05 * t * t
        c = blend(colour, tip, max(0, (t - 0.55) * 2.6))
        pts += [m - side * width * w, m + up * width * 0.22 * w, m + side * width * w]
        tones += [scale(c, 0.82), scale(c, 1.18), scale(c, 0.95)]
    for j in range(len(shape) - 1):
        for k in range(2):
            q = j * 3 + k
            faces += [(q, q + 3, q + 4, q + 1)]
    h.part(mat, pts, faces, colors=tones, smooth=True)
    under = [p - up * 0.0025 for p in pts]
    h.part(mat, under, [tuple(reversed(f)) for f in faces], colors=[scale(c, 0.75) for c in tones], smooth=True)


def bird():
    # It sits upright with its feet at the origin and looks along Z.
    h = Model("Bird")

    def plume(p, a, t, r):
        back = cos(a) < -0.2
        c = blend(crimson, 0x9E1830, 0.5) if back else blend(crimson, rose, max(0, cos(a)) * 0.9)
        if t < 0.24:
            c = blend(0x5CC8D2, c, max(0, (t - 0.14) * 9))
        head = p.y > 0.238
        if head and (p.z < 0.092 or cos(a) < 0.2):
            crown = max(0, min(1, (p.y - 0.268 - 0.12 * (p.z - 0.05)) * 90))
            c = blend(c, sky, crown)
        mask = 1 - min(1, abs(p.y - 0.262 + 0.16 * (p.z - 0.07)) * 95)
        if mask > 0 and p.z > 0.02 and abs(sin(a)) > 0.12:
            c = blend(c, 0x0B080C, mask * 1.6)
        # Small feathers lie over each other like tiles, each with a pale rim.
        size = 1.0 if p.y < 0.215 else 1.7
        row = (p.y + 0.35 * p.z) * 36 * size
        k = int(row // 1)
        across = (a / tau * 14 + 0.5 * (k % 2)) % 1 - 0.5
        down = row - k + 1.5 * across * across
        tile = 1.12 - 0.24 * min(1, max(0, down)) ** 2 if down < 1 else 1.1
        if 0.03 < p.y < 0.13 and back:
            c = blend(c, 0x3FBCCB, 0.5)
        return scale(c, tile * r.uniform(0.95, 1.05))

    loft(
        h,
        [
            (-0.045, -0.092, 0.012, 0.007), (-0.012, -0.076, 0.028, 0.019), (0.03, -0.05, 0.044, 0.037),
            (0.085, -0.016, 0.058, 0.055), (0.145, 0.012, 0.06, 0.06), (0.196, 0.028, 0.048, 0.05),
            (0.234, 0.042, 0.046, 0.05), (0.27, 0.056, 0.045, 0.051), (0.3, 0.062, 0.026, 0.032), (0.311, 0.064, 0.002, 0.002),
        ],
        56,
        plume,
        fine=9,
    )
    bill = [bez((0, 0.264, 0.092), (0, 0.268, 0.13), (0, 0.262, 0.17), (0, 0.24, 0.205), i / 9) for i in range(10)]
    h.tube(bill, [0.0112 * (1 - i / 9.4) ** 0.85 + 0.0009 for i in range(10)], 0x0E0B0E, "Plume", 9, lambda t, a, q: (q, scale(0xFFFFFF, 0.8 + 0.9 * max(0, cos(a + 1.57)))))
    for s in (-1, 1):
        h.ball((0.0405 * s, 0.267, 0.071), (0.0095, 0.0095, 0.0095), 0x180A08, "Plume", None, 10, 7)
        h.ball((0.0468 * s, 0.271, 0.0755), (0.0028, 0.0028, 0.0028), 0xFFFFFF, "Plume", None, 6, 4)
        h.tube([(0.022 * s, 0.045, 0.0), (0.024 * s, 0.018, 0.006), (0.024 * s, 0.002, 0.014)], [0.007, 0.0055, 0.005], 0x3A2A2A, "Plume", 6)
        for k in (-1, 0, 1):
            h.tube([(0.024 * s, 0.003, 0.012), (0.024 * s + 0.009 * k, 0.004, 0.03), (0.024 * s + 0.012 * k, -0.012, 0.038)], [0.005, 0.0045, 0.002], 0x3A2A2A, "Plume", 5)
    # The tail: steady rudders and two long streamers.
    for k in range(-4, 5):
        feather(h, (0.0045 * k, -0.02, -0.082 + 0.002 * abs(k)), (0.045 * k, -0.86, -0.46), (0, 0.46, -0.86), 0.2 - 0.004 * abs(k), 0.0125, 0xB01C36, 0x7E1426)
    for s in (-1, 1):
        feather(h, (0.004 * s, -0.03, -0.087), (0.02 * s, -0.84, -0.5), (0, 0.5, -0.84), 0.36, 0.0068, 0xB01C36, 0x3B1420)
    h.finish()

    # Wings at rest lie along the back like two closed knives.
    h = Model("BirdFold")
    for s in (-1, 1):
        shoulder = V((0.045 * s, 0.188, 0.0))
        for k in range(9):
            f = k / 8
            a = shoulder + V((0.008 * s * (1 - f), -0.03 * f, -0.03 * f + 0.014 * (1 - f)))
            end = V((0.012 * s + 0.004 * s * k, -0.085 + 0.017 * k * (1 if k < 5 else 1.25), -0.128 + 0.002 * k))
            feather(h, a, end - a, V((s, 0.18, -0.35)), (end - a).length, 0.021, blend(0x9E1830, crimson, f), blend(dusk, 0x8E1A30, f))
        for k in range(12):
            f = (k % 6) / 5
            a = shoulder + V((0.011 * s, 0.006 - 0.05 * f, 0.012 - 0.035 * f + 0.016 * (k // 6)))
            feather(h, a, V((-0.18 * s, -0.82, -0.5)), V((s, 0.18, -0.2)), 0.062, 0.016, blend(crimson, rose, 0.2 + 0.4 * (k // 6)), 0xA51B34)
    h.finish()

    # In the air. Each wing turns about its shoulder, which is its own origin.
    for name, s in (("L", 1), ("R", -1)):
        h = Model("BirdWing" + name)
        for k in range(15):
            f = k / 14
            root = V((s * (0.012 + 0.16 * f), 0.006 * sin(pi * f), 0.02 - 0.012 * f))
            long = 0.12 + 0.24 * f**1.5
            way = V((s * (0.08 + 1.25 * f**1.5), 0, -1 + 0.78 * f**1.3))
            feather(h, root, way, (0, 1, 0), long, 0.0195 - 0.005 * f, blend(rose, crimson, f), dusk)
        for k in range(10):
            f = k / 9
            feather(h, V((s * (0.008 + 0.165 * f), 0.007, 0.036 - 0.015 * f)), V((s * (0.3 + 0.7 * f), 0, -1 + 0.4 * f)), (0, 1, 0), 0.085, 0.017, crimson, blend(crimson, rose, 0.4))
        h.tube([(0, 0, 0.03), (s * 0.09, 0.006, 0.042), (s * 0.19, 0.0, 0.016)], [0.014, 0.0115, 0.006], crimson, "Plume", 8)
        h.finish()


def gull():
    """A tropicbird: white, with a black mask and two streamers for a tail."""
    h = Model("Gull")

    def plume(p, a, t, r):
        c = (0.94, 0.94, 0.93)
        if p.z > 0.2 and abs(p.y - 0.018 - 0.1 * (0.27 - p.z)) < 0.009 and abs(sin(a)) > 0.3:
            c = 0x14141A
        return scale(c, (0.86 + 0.12 * max(0, -cos(a) + 0.6)) * r.uniform(0.96, 1.04))

    # Along Z, belly down. The rows of loft() are height, length, width, depth.
    loft(h, [(0.0, -0.27, 0.012, 0.01), (0.002, -0.18, 0.04, 0.034), (0, -0.05, 0.064, 0.056), (0, 0.07, 0.066, 0.06), (0.008, 0.17, 0.048, 0.046), (0.016, 0.235, 0.042, 0.041), (0.014, 0.285, 0.026, 0.026), (0.01, 0.3, 0.012, 0.012)], 18, plume)
    h.tube([(0, 0.012, 0.29), (0, 0.006, 0.34), (0, -0.01, 0.38)], [0.012, 0.0085, 0.001], 0xE8542A, "Plume", 8)
    for s in (-1, 1):
        feather(h, (0.004 * s, 0, -0.24), (0.05 * s, -0.02, -1), (0, 1, 0), 0.62, 0.0065, 0xFFFFFF, 0xF3F3F3)
        for k in range(4):
            feather(h, (0.008 * k * s, 0, -0.2), (0.16 * k * s, 0, -1), (0, 1, 0), 0.17, 0.016, 0xF2F2F0, 0xFFFFFF)
    h.finish()
    for name, s in (("L", 1), ("R", -1)):
        h = Model("GullWing" + name)
        for k in range(22):
            f = k / 21
            root = V((s * (0.01 + 0.4 * f), 0.03 * sin(pi * f), 0.035 + 0.05 * sin(pi * f) - 0.03 * f))
            long = 0.15 + 0.11 * f**2
            way = V((s * (0.04 + 1.5 * f**2.4), 0, -1 + 0.85 * f**2))
            c = 0x17181E if f > 0.72 else 0xF6F6F4
            feather(h, root, way, (0, 1, 0), long, 0.022 - 0.007 * f, c, 0xFFFFFF if f < 0.8 else 0x17181E)
        h.tube([(0, 0, 0.05), (s * 0.18, 0.026, 0.095), (s * 0.4, 0.004, 0.045)], [0.018, 0.013, 0.006], 0xFAFAF8, "Plume", 8)
        h.finish()


# The branch reaches out over the shallows to the left of the stones.
root = V((-3.95, -0.12, 8.35))
limb = [V(p) for p in ((-3.95, -0.1, 8.35), (-4.02, 0.32, 8.33), (-4.2, 0.72, 8.36), (-4.55, 0.95, 8.42), (-5.1, 1.02, 8.44), (-5.7, 1.04, 8.38), (-6.3, 1.12, 8.4), (-6.9, 1.16, 8.48), (-7.45, 1.28, 8.46), (-7.95, 1.5, 8.38), (-8.2, 1.78, 8.36))]


def smooth(points, steps):
    out = []
    for i in range(len(points) - 1):
        a, b = points[i], points[i + 1]
        p, q = points[max(0, i - 1)], points[min(len(points) - 1, i + 2)]
        for j in range(steps):
            out.append(bez(a, a + (b - p) / 6, b - (q - a) / 6, b, j / steps))
    return out + [points[-1]]


def snag():
    h, r = Model("Snag"), Random(2)

    def grey(seed, twist=9):
        def skin(t, a, q):
            line = sin(7 * a + twist * t * 6 + 1.6 * sin(5 * t * twist + seed)) * 0.5 + 0.5 * sin(13 * a - 5 * t * twist + seed)
            knot = 0.09 * sin(2 * a + seed + 7 * t) + 0.06 * sin(3 * a + 19 * t)
            return q * (1 + 0.1 * line + knot), scale(0xFFFFFF, 0.74 + 0.36 * line + 0.9 * knot)

        return skin

    path = smooth(limb, 8)
    n = len(path)
    rad = [0.17 * (1 - i / n) ** 0.8 + 0.022 + 0.13 * max(0, 1 - i / 9) ** 2 for i in range(n)]
    h.tube(path, rad, 0xC9BBA8, "Wood", 22, grey(1))
    # Roots grip the last sand.
    for k in range(7):
        a = tau * k / 7 + 0.4
        out = V((cos(a), 0, sin(a) * 0.8))
        end = root + out * r.uniform(0.5, 0.85) + Y * r.uniform(-0.35, -0.12)
        line = [bez(root + Y * 0.34 + out * 0.05, root + out * 0.3 + Y * 0.24, end - out * 0.2 + Y * 0.16, end, i / 9) for i in range(10)]
        h.tube(line, [0.095 * (1 - i / 11) + 0.01 for i in range(10)], 0xBBAA95, "Wood", 11, grey(k))
    # Dead twigs, some broken, all combed by the same wind.
    twigs = [(17, (-0.1, 0.62, -0.2), 0.05), (30, (-0.35, -0.24, 0.3), 0.03), (38, (-0.32, 0.5, -0.24), 0.034), (52, (-0.3, -0.26, 0.16), 0.026), (61, (-0.42, 0.42, -0.1), 0.03), (70, (-0.36, 0.05, 0.2), 0.022), (23, (0.32, 0.4, 0.14), 0.04)]
    for i, way, k in twigs:
        a, way = path[i], V(way)
        end = a + way
        mid = a + way * 0.5 + V((0.05, 0.04, 0))
        h.tube([bez(a, a + way * 0.3, mid, end, j / 7) for j in range(8)], [k * (1 - j / 9) + 0.003 for j in range(8)], 0xD3C6B4, "Wood", 9, grey(i))
        for s in (-1, 1):
            tip = mid + V((-0.18, 0.12 * s + 0.05, 0.1 * s)) * r.uniform(0.7, 1.2)
            h.tube([mid, mid.lerp(tip, 0.5) + Y * 0.015, tip], [k * 0.5, k * 0.34, 0.002], 0xD3C6B4, "Wood", 7, grey(i + s))
    h.finish()
    # Seven places in a row on top of the wood.
    xs = np.array([p.x for p in path])
    for k in range(7):
        x = -4.75 - 0.475 * k
        i = int(np.argmin(np.abs(xs - x)))
        q = path[i]
        frame(f"Perch{k}", (q.x, q.y + rad[i] * 1.0, q.z))


def build():
    bird()
    gull()
    snag()
