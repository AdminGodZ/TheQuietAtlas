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


def vane(h, a, way, up, length, width, colour, rim, tip=None, curl=0.0):
    """A broad feather of its own colour with a pale rim and a raised shaft."""
    way, up = V(way).normalized(), V(up)
    side = way.cross(up).normalized()
    up = side.cross(way)
    pts, tones, faces = [], [], []
    for j, (t, w) in enumerate(((0, 0.35), (0.3, 0.92), (0.62, 1), (0.86, 0.74), (1, 0.12))):
        m = V(a) + way * length * t + up * length * (0.1 * t * (1 - t) - curl * t * t)
        c = blend(colour, tip, max(0, t - 0.45) * 2.4) if tip is not None else colour
        for k, share in enumerate((-1, -0.72, 0, 0.72, 1)):
            pts.append(m + side * width * w * share + up * width * 0.3 * w * (1 - share * share))
            edge = abs(share) == 1 or j == 4
            tones.append(scale(blend(c, rim, 0.72), 1) if edge else scale(c, (0.62, 0.92, 1.0, 1.02, 1)[j] * (1.22 if share == 0 else 1)))
            if j and k:
                q = j * 5 + k
                faces.append((q - 6, q - 1, q, q - 5))
    h.part("Plume", pts, faces, colors=tones, smooth=True)


# The outline of a sitting bird: height, place, half its width, half its depth.
trunk = np.array(
    [(-0.045, -0.092, 0.012, 0.007), (-0.012, -0.076, 0.028, 0.019), (0.03, -0.05, 0.045, 0.038), (0.085, -0.016, 0.059, 0.057),
     (0.145, 0.012, 0.061, 0.063), (0.196, 0.028, 0.049, 0.051), (0.228, 0.038, 0.04, 0.042), (0.25, 0.044, 0.02, 0.022), (0.255, 0.045, 0.002, 0.002)]
)


def skin(y, a, out=0.0):
    """A point on the trunk, the way out of it, and the way towards the tail."""
    y_, z, w, d = (np.interp(y, trunk[:-1, 0], trunk[:-1, k]) for k in range(4))
    dz = (np.interp(y + 0.01, trunk[:-1, 0], trunk[:-1, 1]) - np.interp(y - 0.01, trunk[:-1, 0], trunk[:-1, 1])) / 0.02
    down = -V((0, 1, dz)).normalized()
    front = V((0, -dz, 1)).normalized()
    normal = (X * sin(a) / w + front * cos(a) / d).normalized()
    return V((sin(a) * w, y_, z)) + front * cos(a) * d + normal * out, normal, down


def bird():
    # It sits upright with its feet at the origin and looks along Z.
    lot = Random(5)
    h = Model("Bird")

    def under(p, a, t, r):
        back = cos(a) < -0.2
        c = blend(crimson, 0x9E1830, 0.5) if back else blend(crimson, rose, max(0, cos(a)) * 0.6)
        return scale(blend(0x5CC8D2, c, max(0, (t - 0.12) * 9)), 0.72)

    loft(h, trunk.tolist(), 26, under, fine=3)
    # Feathers lie over each other from the tail to the throat, in groups that
    # each have a colour: pale blue vent, deep belly, glowing breast, dark mantle.
    for j in range(15):
        y = 0.012 + 0.0142 * j
        for k in range(16):
            a = tau * (k + 0.5 * (j % 2)) / 16 + lot.uniform(-0.05, 0.05)
            front = cos(a)
            if front > -0.25:
                c, rim = (0x39B7C6, 0xB8F0EE) if j < 2 else (0xB81D3C, 0xF08A9C) if j < 5 else (0xD92C4E, 0xFF9DB0) if j < 10 else (0xF0587C, 0xFFC4D0)
            else:
                c, rim = (0x2FA9BA, 0x9FE6E4) if j < 5 else (0x8E1730, 0xD0405E)
            at, n, down = skin(y, a, 0.001)
            size = 0.036 if j < 11 else 0.028
            vane(h, at, down + n * lot.uniform(0.08, 0.2), n, size * lot.uniform(0.9, 1.12), size * 0.4, scale(c, lot.uniform(0.86, 1.14)), rim, curl=0.12)
    # Feathered thighs, bare shins and toes that hold on to the wood.
    for s in (-1, 1):
        h.ball((0.026 * s, 0.03, 0.004), (0.017, 0.032, 0.02), 0xB81D3C, "Plume", None, 12, 8)
        flesh, claw = 0xC98A78, 0x1A1212
        h.tube([(0.026 * s, 0.014, 0.004), (0.027 * s, -0.012, 0.01), (0.027 * s, -0.031, 0.006)], [0.0085, 0.0068, 0.0085], flesh, "Plume", 8)
        for turn, long in ((-0.42, 0.9), (0, 1.08), (0.42, 0.9), (pi, 0.72)):
            way = V((sin(turn), 0, cos(turn)))
            foot = V((0.027 * s, -0.033, 0.006))
            line = [foot + way * long * a + Y * b for a, b in ((0, 0.002), (0.02, 0.006), (0.038, 0.0), (0.05, -0.015), (0.054, -0.028))]
            h.tube(line, [0.0068, 0.0066, 0.0058, 0.005, 0.0045], flesh, "Plume", 7)
            h.tube([line[-1], line[-1] - Y * 0.012 + way * 0.0005, line[-1] - Y * 0.021 - way * 0.004], [0.0045, 0.003, 0.0005], claw, "Plume", 6)
    # The tail: steady rudders and two long streamers.
    for k in range(-4, 5):
        vane(h, (0.0052 * k, -0.02, -0.082 + 0.002 * abs(k)), (0.055 * k, -0.86, -0.46), (0, 0.46, -0.86), 0.2 - 0.005 * abs(k), 0.0125, 0xB01C36, 0xE0506E, 0x5E1222)
    for s in (-1, 1):
        feather(h, (0.004 * s, -0.03, -0.087), (0.02 * s, -0.84, -0.5), (0, 0.5, -0.84), 0.36, 0.0068, 0xB01C36, 0x3B1420)
    h.finish()

    # The head turns on the neck, so it is a part of its own.
    h = Model("BirdHead")
    pivot = V((0, 0.225, 0.04))

    def face(p, a, t, r):
        p = p + pivot
        c = blend(0xE8486E, 0xF58AA2, max(0, cos(a)))
        if p.z < 0.092 or cos(a) < 0.2:
            c = blend(c, sky, max(0, min(1, (p.y - 0.268 - 0.12 * (p.z - 0.05)) * 90)))
        mask = 1 - min(1, abs(p.y - 0.262 + 0.16 * (p.z - 0.07)) * 85)
        dark = mask > 0 and p.z > 0.02 and abs(sin(a)) > 0.12
        if dark:
            c = blend(c, 0x0B080C, mask * 1.8)
        # Small feathers lie over each other like tiles, each with a pale rim.
        row = (p.y + 0.35 * p.z) * 74
        k = int(row // 1)
        across = (a / tau * 16 + 0.5 * (k % 2)) % 1 - 0.5
        down = row - k + 1.5 * across * across
        tile = 1.16 - 0.36 * min(1, max(0, down)) ** 2 if down < 1 else 1.14
        return scale(c, (1 if dark else tile) * r.uniform(0.95, 1.05))

    rows = [(0.196, 0.026, 0.034, 0.036), (0.212, 0.032, 0.046, 0.047), (0.236, 0.043, 0.047, 0.051), (0.27, 0.056, 0.046, 0.052), (0.3, 0.062, 0.027, 0.033), (0.311, 0.064, 0.002, 0.002)]
    loft(h, [(y - pivot.y, z - pivot.z, w, d) for y, z, w, d in rows], 56, face, fine=9)
    move = lambda *p: tuple(V(p) - pivot)
    bill = [V(move(*bez((0, 0.264, 0.092), (0, 0.268, 0.13), (0, 0.262, 0.17), (0, 0.24, 0.205), i / 9))) for i in range(10)]
    h.tube(bill, [0.0118 * (1 - i / 9.4) ** 0.85 + 0.0009 for i in range(10)], 0x0E0B0E, "Plume", 9, lambda t, a, q: (q, scale(0xFFFFFF, 0.8 + 0.9 * max(0, cos(a + 1.57)))))
    for s in (-1, 1):
        h.ball(move(0.0405 * s, 0.267, 0.071), (0.0108, 0.0108, 0.0108), 0x5A1410, "Plume", None, 12, 8)
        h.ball(move(0.0436 * s, 0.267, 0.0725), (0.0088, 0.0088, 0.0088), 0x0C0606, "Plume", None, 10, 7)
        h.ball(move(0.0495 * s, 0.2715, 0.0765), (0.0031, 0.0031, 0.0031), 0xFFFFFF, "Plume", None, 6, 4)
        # A thin blue line below the mask, as if drawn with a brush.
        h.tube([move(0.0405 * s, 0.2475, 0.077), move(0.0455 * s, 0.2525, 0.058), move(0.0445 * s, 0.258, 0.036)], [0.0016, 0.0026, 0.0012], 0x7FE6EA, "Plume", 6)
    h.finish()

    # Wings at rest lie along the back like two closed knives. From the shoulder
    # down there are three rows of coverts, then the broad quills, then the long.
    h = Model("BirdFold")
    for s in (-1, 1):
        def lay(y, angle, out, long, wide, colour, rim, tip=None, back=0.0):
            at, n, down = skin(y, s * angle, out)
            vane(h, at, down + V((0, 0, -back)) - n * 0.06, n, long, wide, scale(colour, lot.uniform(0.92, 1.08)), rim, tip, 0.05)

        h.ball((0.045 * s, 0.135, -0.012), (0.024, 0.062, 0.034), 0x8E1A30, "Plume", Q(X, 0.42), 14, 10)
        for k in range(6):
            f = k / 5
            lay(0.118 - 0.012 * f, 1.95 + 0.62 * f, 0.007 + 0.002 * k, 0.245 - 0.075 * f, 0.0155, 0x7E1630, 0xC8425E, 0x1E0A12, 0.22 - 0.1 * f)
        for k in range(6):
            f = k / 5
            lay(0.128 - 0.002 * k, 1.5 + 1.15 * f, 0.016 + 0.001 * k, 0.118 - 0.01 * f, 0.019, 0xA31C38, 0xF07C94, 0x3B1420, 0.12)
        for y, count, long, wide, colour, rim in ((0.145, 7, 0.062, 0.0155, 0xC4203C, 0xFF9DB0), (0.17, 7, 0.046, 0.0135, 0xD9385A, 0xFFB4C2), (0.19, 6, 0.036, 0.0115, 0xEE5B7D, 0xFFD0D8), (0.206, 4, 0.03, 0.01, 0xE8486E, 0xFFC4D0)):
            for k in range(count):
                f = k / (count - 1)
                lay(y + 0.008 * sin(pi * f), 1.12 + 1.5 * f, 0.02 if y < 0.18 else 0.013, long, wide, colour, rim)
    h.finish()

    # In the air. Each wing turns about its shoulder, which is its own origin.
    for name, s in (("L", 1), ("R", -1)):
        h = Model("BirdWing" + name)
        for k in range(15):
            f = k / 14
            root = V((s * (0.012 + 0.16 * f), 0.006 * sin(pi * f), 0.02 - 0.012 * f))
            long = 0.12 + 0.24 * f**1.5
            way = V((s * (0.08 + 1.25 * f**1.5), 0, -1 + 0.78 * f**1.3))
            vane(h, root, way, (0, 1, 0), long, 0.0205 - 0.005 * f, blend(rose, crimson, f), 0xFFB4C2, dusk)
        for y, count, long, wide, colour, rim in ((0.007, 11, 0.09, 0.0175, crimson, 0xFF9DB0), (0.012, 10, 0.056, 0.014, 0xE8486E, 0xFFC4D0)):
            for k in range(count):
                f = k / (count - 1)
                vane(h, V((s * (0.008 + 0.165 * f), y, 0.036 - 0.015 * f)), V((s * (0.3 + 0.7 * f), 0, -1 + 0.4 * f)), (0, 1, 0), long, wide, colour, rim)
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
