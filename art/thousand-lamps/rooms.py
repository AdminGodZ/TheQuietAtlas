"""Two rooms: the prayer hall deep in the rock, and the tea kitchen."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from ground import houses
from kit import Town, bar, column, coping, frieze, logs, plate, sweep, valance
from sculpt import Clay, Coat, noise, ramp, bell
from studio import V, Q, X, Y, Z, UP, bez, scale, white
from stuff import cobalt, lime, malachite, maroon, ochre, plank, saffron, shell, slab, soot, vermilion

east = Q(Y, pi / 2)


def cast(h, clay, triangles, paint=None, mat="Gilt"):
    """A figure cast in metal, a little darker in its folds."""
    points, faces, normals = clay.skin(triangles, 2)
    tone = paint(points, normals) if paint else Coat(len(points), 0xFFFFFF).c
    h.part(mat, points.tolist(), faces, colors=[tuple(t) for t in np.clip(tone, 0, 1).tolist()], smooth=True)


def petals(h, at, r, n, size, up, colour, mat, rows=2):
    for row in range(rows):
        for k in range(n):
            a = tau * (k + 0.5 * row) / n
            d = V((cos(a), 0, sin(a)))
            q = Q(Y, -a) @ Q(Z, -0.62 + 0.3 * row)
            h.ball(V(at) + d * (r + 0.02 * row) + Y * (up * row), (size * 0.24, size, size * 0.62), scale(colour, 0.85 + 0.15 * (k % 2)), mat, q, 9, 6)


def face(h, at, k):
    """The same round cheeks as everybody here, eyes closed, smiling at nothing."""
    c = Clay((-0.62, -0.46, -0.55), (0.62, 0.72, 0.78), 0.0145)
    c.press((0, 0.08, -0.05), (0.43, 0.37, 0.42))
    c.press((0.235, -0.11, 0.15), (0.225, 0.225, 0.26), both=True, soft=0.1)
    c.press((0, -0.07, 0.4), (0.22, 0.17, 0.2), soft=0.1)
    c.press((0.085, -0.118, 0.5), (0.115, 0.1, 0.1), both=True, soft=0.035)
    c.press((0, 0.08, 0.36), (0.1, 0.12, 0.22), soft=0.1)
    c.press((0, -0.24, 0.4), (0.12, 0.07, 0.12), soft=0.05)
    c.press((0, -0.02, 0.6), (0.082, 0.052, 0.045), soft=0.012)
    c.press((0.38, 0.22, -0.08), (0.1, 0.12, 0.05), both=True, rot=Q(Z, -0.5), soft=0.03)
    c.carve((0.395, 0.225, -0.03), (0.06, 0.075, 0.035), both=True, rot=Q(Z, -0.5), soft=0.012)
    # Lids like two resting moons.
    c.press((0.235, 0.075, 0.335), (0.112, 0.088, 0.085), both=True, soft=0.035)
    # Hair in small curls, drawn up into a knot.
    c.press((0, 0.33, -0.08), (0.36, 0.2, 0.36), soft=0.02)
    c.press((0, 0.52, -0.08), (0.17, 0.15, 0.17), soft=0.04)
    points, faces, normals = c.skin(17000, 1)
    x, y, z = points.T
    coat = Coat(len(points), 0xFFFFFF).lay(0x8A5A34, 0.6 * ramp(0.0, 0.5, noise(points, 0.2, 5) - 0.8 * normals[:, 1]))
    hair = ramp(0.27, 0.29, y + 0.25 * np.abs(x) * 0 - 0.12 * ramp(0.1, 0.4, z))
    coat.lay(0x274A9E, 0.85 * hair)
    # The face is painted: the line of the lids, thin brows, a small red smile.
    a = np.abs(x)
    u = (a - 0.24) / 0.1
    lids = bell(y, 0.045 + 0.035 * u * u, 0.0085) * ramp(1.15, 0.95, np.abs(u))
    lash = bell(y - 0.5 * (a - 0.34), 0.085, 0.009) * ramp(0.32, 0.345, a) * ramp(0.4, 0.375, a)
    brow = bell(y, 0.215 - 0.045 * u * u, 0.0095) * ramp(1.3, 1.0, np.abs(u))
    front = ramp(0.2, 0.26, z)
    coat.lay(0x1A0F12, 0.95 * np.maximum(np.maximum(lids, lash), 0.85 * brow) * front)
    v = np.clip(a / 0.17, 0, 1.2)
    smile = bell(y, -0.168 + 0.045 * v * v - 0.012 * np.sin(np.pi * v), 0.0095) * ramp(1.15, 0.95, v)
    coat.lay(0xA62A1E, 0.95 * smile * ramp(0.38, 0.44, z)).lay(0xB8862F, 0.0 * x)
    coat.lay(0x5A2A18, 0.8 * ramp(0.075, 0.06, np.hypot(x, (y + 0.02) * 1.5)) * ramp(0.58, 0.6, z))
    h.part("Gilt", (points * k).tolist(), faces, colors=[tuple(t) for t in np.clip(coat.c, 0, 1).tolist()], smooth=True, at=at)


def sage(h):
    """A golden marmot in thought, taller than a grown one."""
    c = Clay((-0.8, -0.05, -0.55), (0.8, 1.95, 0.75), 0.0185)
    # Crossed legs under a robe, a round belly, sloping shoulders.
    c.press((0, 0.14, 0.02), (0.6, 0.155, 0.36))
    c.press((-0.36, 0.13, 0.16), (0.24, 0.1, 0.33), 0.12, 0.1, soft=0.05)
    c.press((0.36, 0.17, 0.16), (-0.2, 0.17, 0.38), 0.12, 0.085, soft=0.03)
    c.press((0, 0.46, 0.0), (0.33, 0.36, 0.29), soft=0.1)
    c.press((0, 0.72, -0.02), (0.29, 0.24, 0.23), soft=0.12)
    c.press((0.24, 0.8, 0), (0.115, 0.1, 0.12), both=True, soft=0.08)
    c.press((0.31, 0.77, 0.0), (0.4, 0.45, 0.1), 0.085, 0.07, both=True, soft=0.04)
    c.press((0.4, 0.45, 0.1), (0.1, 0.33, 0.33), 0.07, 0.05, both=True, soft=0.04)
    c.press((0, 0.32, 0.36), (0.13, 0.05, 0.08), soft=0.03)
    c.press((0, 0.92, 0.0), (0.13, 0.12, 0.13), soft=0.06)
    c.floor(0.004)

    def paint(p, n):
        x, y, z = p.T
        coat = Coat(len(p), 0xFFFFFF).lay(0x8A5A34, 0.55 * ramp(0.05, 0.3, noise(p, 0.12, 5) - 0.6 * n[:, 1]))
        # The robe is a shade redder, with a chased hem from hip to shoulder.
        hem = 0.75 * x + (y - 0.6)
        robe = ramp(0.0, 0.02, -hem) * ramp(0.98, 0.94, y)
        coat.lay(0xE89B58, 0.75 * np.maximum(robe, ramp(0.3, 0.26, y)))
        coat.lay(0xFFFFFF, 0.9 * bell(hem, 0.0, 0.018) * (y < 0.95))
        coat.lay(0x5B3420, 0.6 * ramp(0.3, 0.9, np.sin(30 * hem + 6 * x)) * robe)
        return coat.c

    cast(h, c, 13000, paint)
    face(h, (0, 1.13, 0.05), 0.56)
    # A crown of five leaves and long earrings.
    for k in range(5):
        a = (k - 2) * 0.52
        q = Q(Y, a)
        p = q @ V((0, 1.275, 0.228))
        plate(h, "Gilt", [(-0.055, 0), (0.055, 0), (0.066, 0.075), (0.03, 0.13), (0, 0.2 if k == 2 else 0.165), (-0.03, 0.13), (-0.066, 0.075)], -0.008, 0.01, white, q @ Q(X, -0.12), p)
        h.ball(p + q @ V((0, 0.07, 0.016)), (0.023, 0.03, 0.014), (0x1E8F86, 0xC22F26)[k % 2], "Eyes", q, 9, 6)
    h.pipe((0, 1.27, 0.0), 0.235, 0.018, white, "Gilt", UP, 36, k=6)
    for s in (-1, 1):
        h.pipe((s * 0.265, 1.1, -0.01), 0.045, 0.012, white, "Gilt", east, 18, k=6)
        h.ball((s * 0.265, 1.03, -0.01), (0.022, 0.03, 0.022), 0x1E8F86, "Eyes", n=9, k=6)
    # Necklaces.
    for r, drop, n in ((0.2, 0.1, 16), (0.24, 0.24, 22)):
        for i in range(n):
            a = pi * (i / (n - 1) - 0.5) * 1.3
            h.ball((r * sin(a) * 1.1, 0.9 - drop * cos(a) - 0.02, 0.15 + 0.13 * cos(a)), (0.016,) * 3, (0xC22F26 if i % 3 == 0 else 0x1E8F86), "Eyes", n=8, k=5)
    # The bowl in his lap holds a lamp that never goes out.
    h.turn("Gilt", (0, 0.36, 0.38), [(0.04, 0), (0.09, 0.03), (0.115, 0.08), (0.105, 0.085), (0.07, 0.05)], white, UP, 22)
    flame(h, (0, 0.42, 0.38), 1.5)


def flame(h, at, s=1.0):
    """A still flame for the hundreds of small lamps nobody has to light."""
    p = V(at)
    h.turn("Flame", p, [(0.004 * s, 0), (0.0105 * s, 0.012 * s), (0.0125 * s, 0.024 * s), (0.008 * s, 0.045 * s), (0.001, 0.072 * s)], 0xFFE2A0, UP, 7)


def mandorla(h):
    """Carved flames around the statue, in two rings."""
    for r, n, deep, colour in ((0.98, 34, 0.17, white), (0.76, 1, 0, white)):
        if n == 1:
            continue
        for k in range(n):
            a = pi * (-0.62 + 1.24 * (k + 0.5) / n) + pi / 2
            d = V((cos(a), sin(a) * 1.12, 0))
            o = d * r
            side = V((-d.y, d.x, 0))
            tip = o + d * (deep * (1.25 if k % 2 else 0.85)) + side * 0.05 * (1 if a < pi / 2 else -1)
            h.tube([o - d * 0.1, o + d * deep * 0.35 - side * 0.03 * (1 if a < pi / 2 else -1), tip], [0.05, 0.045, 0.004], colour, "Gilt", 7)
    pts, faces, tones = [], [], []
    m, k = 44, 9
    for j in range(k):
        q = 0.05 + 0.9 * j / (k - 1)
        for i in range(m + 1):
            a = pi * (-0.62 + 1.24 * i / m) + pi / 2
            pts.append((q * cos(a), q * sin(a) * 1.12, -0.05 - 0.03 * cos(6 * q)))
            band = (0x1D3F96, 0x1D3F96, 0x2A7D72, 0x2A7D72, 0xB92F28, 0xB92F28, 0xE59A2B, 0xE6BE72, 0xC9822A)[j]
            tones.append(scale(band, 0.75 + 0.25 * (i % 2)))
            if j and i:
                u = j * (m + 1) + i
                faces.append((u - m - 2, u - 1, u, u - m - 1))
    h.part("Joinery", pts, [f[::-1] for f in faces], colors=tones)
    for q in (0.55, 0.96):
        path = [V((q * cos(a), q * sin(a) * 1.12, -0.03)) for a in [pi * (-0.62 + 1.24 * i / 40) + pi / 2 for i in range(41)]]
        h.tube(path, 0.022, white, "Gilt", 7)


def torma(h, at, t, hue, r):
    """A butter sculpture: a tall tear drop board covered in moulded flowers."""
    p = V(at)
    a, b, c = hue
    h.turn("Butter", p, [(0.13 * t, 0), (0.15 * t, 0.03 * t), (0.1 * t, 0.12 * t), (0.05 * t, 0.17 * t)], 0xC2402E, UP, 20)
    shape = [(0.0, 0.05), (0.12, 0.16), (0.3, 0.215), (0.5, 0.2), (0.7, 0.14), (0.88, 0.06), (1.0, 0.004)]
    left = [(-w * t, (0.14 + 0.86 * y) * t) for y, w in shape]
    rightside = [(w * t, (0.14 + 0.86 * y) * t) for y, w in reversed(shape[:-1])]
    plate(h, "Butter", (left + rightside)[::-1], -0.014, 0.014, a, None, p)
    for s in (-1, 1):
        edge = [p + V((s * w * t, (0.14 + 0.86 * y) * t, 0)) for y, w in shape]
        h.tube(edge, 0.017 * t + 0.004, b, "Butter", 7)
        for i in range(9):
            f = (i + 0.5) / 9
            w = float(np.interp(f, [y for y, _ in shape], [w for _, w in shape]))
            o = p + V((s * w * t, (0.14 + 0.86 * f) * t, 0))
            h.ball(o + V((s * 0.02, 0.012, 0)), (0.03 * t, 0.022 * t, 0.016), c, "Butter", Q(Z, s * 0.6), 8, 5)
    for k, (y, size, tint) in enumerate(((0.36, 0.13, b), (0.62, 0.1, c), (0.82, 0.06, b))):
        o = p + V((0, y * t, 0.02))
        for ring, m, q in ((1.0, 9, 0), (0.62, 7, 0.4)):
            for i in range(m):
                g = tau * i / m + q
                d = V((cos(g), sin(g), 0))
                h.ball(o + d * size * t * 0.62 * ring + Z * 0.012 * (2 - ring), (size * t * 0.2, size * t * 0.34 * ring, 0.014), scale(tint if ring == 1 else shell, r.uniform(0.92, 1.05)), "Butter", Q(Z, g - pi / 2), 8, 5)
        h.ball(o + Z * 0.03, (size * t * 0.2,) * 3, 0xF4C234, "Butter", n=9, k=6)
    for s in (-1, 1):
        path = [p + V((s * (0.03 + 0.1 * sin(3.4 * f)) * t, (0.22 + 0.3 * f) * t, 0.022)) for f in [i / 9 for i in range(10)]]
        h.tube(path, 0.011 * t + 0.002, malachite, "Butter", 6)


def thangka(h, at, q, w, t, tint, seed):
    """A painted scroll in a frame of brocade."""
    r = Random(seed)
    with h.push(at, q):
        plate(h, "Weave", [(-w * 0.56, -t / 2), (w * 0.56, -t / 2), (w * 0.44, t / 2), (-w * 0.44, t / 2)], 0, 0.014, tint)
        for f, c in ((0.88, 0xE7B23C), (0.8, 0xB52A24)):
            plate(h, "Weave", [(-w * 0.41 * f, -t * 0.34 * f), (w * 0.41 * f, -t * 0.34 * f), (w * 0.38 * f, t * 0.36 * f), (-w * 0.38 * f, t * 0.36 * f)], 0.012, 0.018 + 0.004 * (1 - f), c)
        plate(h, "Weave", [(-w * 0.29, -t * 0.25), (w * 0.29, -t * 0.25), (w * 0.28, t * 0.27), (-w * 0.28, t * 0.27)], 0.012, 0.026, 0x142A5E)
        for k, (q_, n) in enumerate(((0.23, 16), (0.165, 12), (0.1, 8))):
            c = (0xD9A33B, 0x2A8274, 0xC93B2C)[k]
            h.turn("Weave", (0, 0, 0.027 + 0.004 * k), [(w * q_, 0), (w * q_, 0.004), (0.002, 0.005)], c, None, 26)
            for i in range(n):
                a = tau * i / n
                h.ball((w * q_ * 0.86 * cos(a), w * q_ * 0.86 * sin(a), 0.034 + 0.004 * k), (w * 0.018, w * 0.032, 0.004), (0xF3E4C0, 0x223F92, 0xF0B63C)[(i + k) % 3], "Weave", Q(Z, a - pi / 2), 7, 4)
        h.ball((0, 0, 0.045), (w * 0.045, w * 0.06, 0.012), 0xF3CB62, "Weave", n=10, k=6)
        for i in range(8):
            h.ball((r.uniform(-0.24, 0.24) * w, r.choice((-1, 1)) * r.uniform(0.17, 0.23) * t, 0.03), (w * 0.05, w * 0.02, 0.004), r.choice((0xF3E4C0, 0x6FA7C9, 0xE58F7A)), "Weave", n=8, k=4)
        for y, k in ((-t / 2, 0.62), (t / 2, 0.5)):
            h.rod((-w * k, y, 0.012), (w * k, y, 0.012), 0.02, 0x6B3B22, "Plank", n=9)
            for s in (-1, 1):
                h.ball((s * w * k, y, 0.012), (0.03, 0.026, 0.026), white, "Gilt", n=10, k=6)
        # Two thin ribbons fall in front of the picture.
        for s in (-1, 1):
            h.tube([(s * w * 0.12, t / 2, 0.04), (s * w * 0.13, t * 0.2, 0.05), (s * w * 0.12, 0.0, 0.046)], 0.008, 0xC93B2C, "Weave", 5)


def pillar(h, at, t):
    """A square red post in cloth, with a bracket like spread wings."""
    x, y, z = at
    with h.push(at):
        sweep(h, "Slab", (-0.15, 0.15, -0.15, 0.15), [(0, 0), (0.012, 0.05), (-0.02, 0.09)], slab, 0.02, 1, 0, cap=True)
        sweep(h, "Joinery", (-0.1, 0.1, -0.1, 0.1), [(0, 0.08), (-0.008, t - 0.4)], 0xA82A20, 0.035, 1)
        # Bands of patchwork hang around it.
        for k in range(5):
            y0 = t - 0.62 - k * 0.27
            for i in range(4):
                with h.push((0, 0, 0), Q(Y, i * pi / 2)):
                    plate(h, "Weave", [(-0.108, y0), (0, y0 - 0.075), (0.108, y0), (0.108, y0 + 0.24), (-0.108, y0 + 0.24)], 0.104 + 0.004 * k * 0, 0.114, (cobalt, ochre, malachite, vermilion, shell)[(k + i) % 5])
        for i, (w, c) in enumerate(((0.3, cobalt), (0.52, malachite), (0.78, vermilion))):
            bar(h, (0, t - 0.36 + i * 0.12, 0), (w, 0.1, 0.2), c, d=0.02)
            bar(h, (0, t - 0.31 + i * 0.12, 0), (w * 1.02, 0.018, 0.215), ochre)
        for s in (-1, 1):
            h.pipe((s * 0.29, t - 0.1, 0.105), 0.04, 0.012, white, "Gilt", None, 16, k=5)


def seat(h, x, z, cloak):
    y = 5.33
    sweep(h, "Weave", (x - 0.21, x + 0.21, z - 0.2, z + 0.2), [(-0.02, y), (0, y + 0.03), (0.005, y + 0.09), (-0.03, y + 0.12), (-0.1, y + 0.125)], 0x7D1D1E, 0.05, 0.2, 0.004, cap=True)
    bar(h, (x, y + 0.128, z), (0.2, 0.008, 0.2), 0xD99A2E, "Weave")
    if not cloak:
        return
    # The heavy cloaks are left standing and keep the places warm.
    n, k = 24, 9
    vs, fs, tones = [], [], []
    for j in range(k):
        f = j / (k - 1)
        r = 0.2 * (1 - f) ** 0.55 * (1 - 0.18 * sin(pi * f)) + 0.035
        for i in range(n):
            a = tau * i / n
            fold = 1 + 0.13 * sin(8 * a + 1.7 * x) * (1 - 0.6 * f)
            vs.append((x + r * fold * cos(a), y + 0.12 + 0.44 * f, z + r * fold * sin(a)))
            tones.append(scale(0x8B1F20, 0.62 + 0.4 * (0.5 + 0.5 * sin(8 * a + 1.7 * x)) + 0.1 * f))
            if j:
                u, v = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((u, u + n, v + n, v))
    fs.append(tuple(range((k - 1) * n, k * n))[::-1])
    h.part("Weave", vs, fs, colors=tones, smooth=True)
    h.pipe((x, y + 0.545, z), 0.045, 0.02, 0xE2A033, "Weave", UP, 16, k=6)


def hall():
    h = Town("Hall")
    r = Random(12)
    x0, x1, z0, z1, y = -1.86, 3.36, -1.32, 2.9, 5.3
    mid = 0.75
    # Boards polished by a thousand feet.
    n = 22
    for i in range(n):
        a = x0 + (x1 - x0) * i / n
        bar(h, (a + (x1 - x0) / n / 2, y - 0.03, (z0 + z1) / 2), ((x1 - x0) / n - 0.008, 0.06, z1 - z0), scale(0x6E3A22, r.uniform(0.75, 1.15)), "Joinery", 0.004)
    # Red ochre walls, a painted border, and gold clouds above.
    for a, b, q, w in (((mid, 0, z0), None, Q(), x1 - x0), ((x0, 0, 0.8), None, east, z1 - z0), ((x1, 0, 0.8), None, Q(Y, -pi / 2), z1 - z0)):
        with h.push(a, q):
            plate(h, "Limewash", [(-w / 2, y - 0.1), (w / 2, y - 0.1), (w / 2, 8.95), (-w / 2, 8.95)], -0.1, 0, 0x9A3424)
            for k, (yy, t, c) in enumerate(((5.36, 0.12, soot), (6.02, 0.03, ochre), (6.06, 0.1, cobalt), (6.17, 0.03, ochre), (8.02, 0.05, ochre), (8.08, 0.16, malachite), (8.25, 0.05, ochre))):
                bar(h, (0, yy + t / 2, 0.006), (w, t, 0.014), c)
            for i in range(int(w / 0.24)):
                u = (i + 0.5) * 0.24 - w / 2
                h.ball((u, 6.11, 0.014), (0.05, 0.03, 0.006), (vermilion, shell)[i % 2], "Joinery", n=8, k=4)
                h.ball((u, 8.16, 0.014), (0.06, 0.04, 0.008), (0xE8A33B, 0xE9DCC4)[i % 2], "Joinery", n=8, k=4)
    # Beams with painted sides carry the ceiling.
    bar(h, (mid, 8.72, 0.8), (x1 - x0, 0.06, z1 - z0), 0x3C1B18)
    for i in range(11):
        z = z0 + 0.2 + (z1 - z0 - 0.4) * i / 10
        bar(h, (mid, 8.62, z), (x1 - x0, 0.13, 0.13), scale(vermilion, 0.7), d=0.01)
    for px in (-0.62, 2.12):
        bar(h, (px, 8.4, 0.8), (0.2, 0.2, z1 - z0), scale(cobalt, 0.8), d=0.01)
        for i in range(9):
            h.ball((px, 8.4, z0 + 0.3 + i * 0.45), (0.108, 0.05, 0.1), ochre, "Joinery", n=10, k=6)
        for pz in (-0.05, 1.75):
            pillar(h, (px, y, pz), 3.0)
    # The runner with its woven border leads to the altar.
    sweep(h, "Weave", (mid - 0.42, mid + 0.42, -0.1, 2.85), [(0, y), (0, y + 0.018), (-0.02, y + 0.022)], 0x8E2220, 0.01, 0.4, 0.002, cap=True)
    for s in (-1, 1):
        for w, c in ((0.36, ochre), (0.31, 0x1F3E8C), (0.27, ochre)):
            bar(h, (mid + s * w, y + 0.024, 1.37), (0.028, 0.006, 2.88), c, "Weave")
    for i in range(7):
        z = 0.2 + i * 0.4
        for k, (e, c) in enumerate(((0.15, ochre), (0.115, 0x1F3E8C), (0.06, shell))):
            plate(h, "Weave", [(-e, 0), (0, -e), (e, 0), (0, e)], 0, 0.004 + 0.003 * k, c, Q(X, -pi / 2), (mid, y + 0.022, z))
    for s in (-1, 1):
        for row, off in ((0, 0.72), (1, 1.62)):
            for i in range(4):
                if off * s + mid > 3.2 or off * s + mid < -1.6:
                    continue
                seat(h, mid + s * off, 0.5 + i * 0.58, (i * 3 + row + (s > 0)) % 3 != 1)
        # Low tables with bowls of tea.
        for i in range(2):
            tx, tz = mid + s * 1.16, 0.75 + i * 1.18
            bar(h, (tx, y + 0.2, tz), (0.25, 0.03, 0.95), 0xB0301F, d=0.006)
            bar(h, (tx, y + 0.1, tz), (0.2, 0.17, 0.88), 0xD78F2D, d=0.004)
            for k in range(4):
                bar(h, (tx - s * 0.103, y + 0.1, tz - 0.33 + 0.22 * k), (0.012, 0.12, 0.15), (cobalt, malachite)[k % 2], d=0.003)
            for k in range(3):
                h.turn("Joinery", (tx + 0.03 * (k - 1), y + 0.215, tz - 0.3 + 0.3 * k), [(0.022, 0), (0.028, 0.008), (0.045, 0.035), (0.04, 0.037), (0.02, 0.018)], 0x8A4F2C, UP, 14)
    # The altar climbs in three steps to the statue.
    for k, (w, y0, y1, za) in enumerate(((3.1, 5.3, 5.78, 0.02), (2.7, 5.78, 6.02, -0.22), (2.1, 6.02, 6.2, -0.44))):
        rect = (mid - w / 2, mid + w / 2, z0 + 0.02, za)
        sweep(h, "Joinery", rect, [(-0.02, y0), (-0.02, y1 - 0.06), (0.025, y1 - 0.05), (0.03, y1 - 0.012), (0.01, y1), (-0.1, y1)], (0xA52A1E, 0x8C231B, 0x233E93)[k], 0.012, 2, cap=True)
        m = int(w / 0.27)
        for i in range(m):
            u = mid - w / 2 + w * (i + 0.5) / m
            t = y1 - y0 - 0.13
            bar(h, (u, (y0 + y1) / 2 - 0.035, za - 0.014), (w / m * 0.8, t, 0.02), (ochre, 0xD2C08E)[k % 2], d=0.004)
            bar(h, (u, (y0 + y1) / 2 - 0.035, za - 0.006), (w / m * 0.68, t * 0.78, 0.02), (cobalt, malachite, vermilion)[(i + k) % 3], d=0.004)
            h.ball((u, (y0 + y1) / 2 - 0.035, za + 0.006), (w / m * 0.2, t * 0.24, 0.012), (white, 0xE8C46A)[i % 2], "Gilt", n=9, k=5)
    # Small lamps in rows. They are never counted.
    for row, (zz, yy, w, m) in enumerate(((-0.06, 5.78, 2.9, 23), (-0.3, 6.02, 2.5, 19))):
        for i in range(m):
            u = mid - w / 2 + w * i / (m - 1)
            o = V((u, yy, zz + 0.012 * (i % 2)))
            h.turn("Gilt", o, [(0.026, 0), (0.028, 0.006), (0.01, 0.02), (0.009, 0.036), (0.03, 0.055), (0.038, 0.074), (0.034, 0.075), (0.012, 0.066)], white, UP, 12)
            h.turn("Butter", o, [(0.034, 0.07), (0.001, 0.072)], white, UP, 10)
            flame(h, o + Y * 0.07, r.uniform(0.85, 1.15))
    # Seven bowls of water, always filled to a grain below the rim.
    pink, sky, leaf, sun, cream = 0xE98FA4, 0x7FB2DE, 0x7CB68A, 0xF1C34E, 0xF6ECD6
    for x, t, hue in ((-0.42, 1.18, (cream, pink, sun)), (0.02, 0.84, (sky, cream, pink)), (1.48, 0.84, (pink, cream, sky)), (1.92, 1.18, (cream, sky, pink))):
        torma(h, (x, 6.02 if abs(x - mid) > 0.9 else 6.02, -0.5 if abs(x - mid) < 0.9 else -0.62), t, hue, r)
    for x, t, hue in ((-0.98, 0.72, (leaf, cream, sun)), (2.48, 0.72, (sun, cream, leaf))):
        torma(h, (x, 5.78, -0.42), t, hue, r)
    # Lotus throne, statue and flames.
    with h.push((mid, 6.2, -0.78)):
        h.turn("Gilt", (0, 0, 0), [(0.56, 0), (0.6, 0.03), (0.54, 0.07), (0.5, 0.12), (0.55, 0.22), (0.5, 0.26)], white, UP, 44)
        petals(h, (0, 0.13, 0), 0.53, 20, 0.115, 0.05, white, "Gilt")
        with h.push((0, 0.25, 0.02), Q()):
            sage(h)
        with h.push((0, 1.02, -0.36)):
            mandorla(h)
    # Books of loose leaves, wrapped in silk, up both sides of the back wall.
    for s in (-1, 1):
        cx = mid + s * 2.12
        bar(h, (cx, 6.72, -1.2), (0.86, 2.86, 0.06), 0x4A1D16)
        for i in range(5):
            bar(h, (cx, 5.42 + i * 0.62, -1.05), (0.9, 0.05, 0.36), vermilion, d=0.008)
        for i in (-1, 0, 1):
            bar(h, (cx + i * 0.43, 6.7, -1.05), (0.05, 2.7, 0.36), vermilion, d=0.008)
        for i in range(4):
            for j in range(2):
                for k in range(4):
                    c = r.choice((0xB5342A, 0xD99B34, 0x2C4C9A, 0x9C2A3A, 0xD9762B, 0x2C7D6F))
                    o = V((cx - 0.215 + 0.43 * j, 5.51 + i * 0.62 + k * 0.115, -1.02))
                    bar(h, o, (0.35 + r.uniform(-0.02, 0.01), 0.1, 0.3), scale(c, 0.9), "Weave", 0.02)
                    bar(h, o + Z * 0.152, (0.09, 0.075, 0.008), r.choice((shell, ochre)), "Weave")
    thangka(h, (x0 + 0.03, 7.1, 0.9), east, 0.95, 1.55, 0x24407F, 1)
    thangka(h, (x0 + 0.03, 7.1, 2.1), east, 0.85, 1.4, 0x7A2430, 2)
    thangka(h, (x1 - 0.03, 7.1, 0.9), Q(Y, -pi / 2), 0.95, 1.55, 0x2A6A62, 3)
    thangka(h, (x1 - 0.03, 7.1, 2.1), Q(Y, -pi / 2), 0.85, 1.4, 0x24407F, 4)
    # Silk drums of five colours hang from the beams.
    for x, z, t in ((-0.02, 0.95, 1.0), (1.52, 0.95, 1.0), (0.28, 0.15, 0.72), (1.22, 0.15, 0.72)):
        top = 8.52
        h.tube([(x, top + 0.1, z), (x, top - 0.1, z)], 0.008, 0xD8B25C, "Weave", 5)
        for k in range(4):
            y0 = top - 0.12 - k * t * 0.24
            c = (vermilion, ochre, cobalt, malachite, shell)[(k + int(x * 3)) % 5]
            n = 40
            vs = []
            for j, (yy, rr) in enumerate(((y0, 0.115), (y0 - 0.02, 0.135), (y0 - t * 0.27, 0.142))):
                vs += [((rr + (0.007 * sin(10 * tau * i / n) if j else 0)) * cos(tau * i / n) + x, yy, (rr + (0.007 * sin(10 * tau * i / n) if j else 0)) * sin(tau * i / n) + z) for i in range(n)]
            fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(2) for i in range(n)]
            h.part("Weave", vs, fs, colors=[scale(c, 0.8 + 0.25 * (0.5 + 0.5 * sin(10 * tau * (i % n) / n))) for i in range(3 * n)], smooth=True)
            h.pipe((x, y0 - t * 0.27, z), 0.142, 0.007, 0xE8BE5A, "Weave", UP, 26, k=5)
    # The big drum in its stand.
    with h.push((-1.28, y, 1.95), Q(Y, 0.75)):
        for s in (-1, 1):
            h.beam((s * 0.42, 0, 0), (s * 0.42, 1.42, 0), 0.07, 0.07, vermilion, "Joinery", 0.01)
            h.beam((s * 0.42, 0.04, -0.2), (s * 0.42, 0.04, 0.2), 0.08, 0.08, vermilion, "Joinery", 0.01)
        h.beam((-0.52, 1.44, 0), (0.52, 1.44, 0), 0.08, 0.09, cobalt, "Joinery", 0.012)
        h.turn("Joinery", (0, 0.86, -0.13), [(0.3, 0), (0.37, 0.02), (0.4, 0.13), (0.37, 0.24), (0.3, 0.26)], 0x1F7E70, None, 40)
        h.turn("Weave", (0, 0.86, 0.12), [(0.36, 0.0), (0.33, 0.02), (0.002, 0.024)], 0xE9DBBD, None, 40)
        for i in range(24):
            a = tau * i / 24
            h.ball((0.372 * cos(a), 0.86 + 0.372 * sin(a), 0.1), (0.014,) * 3, white, "Gilt", n=7, k=4)
        for i in range(8):
            a = tau * i / 8
            h.ball((0.39 * cos(a), 0.86 + 0.39 * sin(a), 0.0), (0.05, 0.05, 0.07), (vermilion, ochre)[i % 2], "Joinery", n=9, k=5)
        h.tube([(0, 1.4, 0), (0, 1.25, 0)], 0.014, vermilion, "Weave", 6)
    h.finish()


def pot(h, at, r, mat="Bell", tint=white):
    h.turn(mat, at, [(r * 0.4, 0), (r * 0.85, r * 0.18), (r, r * 0.55), (r * 0.9, r * 0.92), (r * 0.72, r * 1.08), (r * 0.76, r * 1.16), (r * 0.66, r * 1.15), (r * 0.5, r * 0.95)], tint, UP, 28)


def kettle(h, at, r, q=0.0):
    p = V(at)
    pot(h, p, r)
    h.turn("Bell", p + Y * r * 1.13, [(r * 0.7, 0), (r * 0.5, r * 0.2), (r * 0.12, r * 0.3), (r * 0.1, r * 0.42), (0.002, r * 0.46)], white, UP, 22)
    d = V((cos(q), 0, sin(q)))
    h.tube([p + d * r * 0.8 + Y * r * 0.5, p + d * r * 1.25 + Y * r * 0.8, p + d * r * 1.4 + Y * r * 1.3, p + d * r * 1.65 + Y * r * 1.45], [r * 0.2, r * 0.14, r * 0.1, r * 0.09], white, "Bell", 9)
    h.tube([p - d * r * 0.7 + Y * r * 1.1, p - d * r * 0.6 + Y * r * 1.75, p + d * r * 0.4 + Y * r * 1.8, p + d * r * 0.68 + Y * r * 1.12], r * 0.07, white, "Bell", 8)
    h.pipe(p + Y * r * 0.55, r * 1.0, r * 0.035, white, "Gilt", UP, 28, k=5)


def kitchen():
    x0, x1, y0, y1, zf, deep = houses["kitchen"]
    h = Town("Kitchen")
    r = Random(4)
    back = zf - 2.35
    mid = (x0 + x1) / 2
    top = y1 - 0.5
    # Two leaning end walls and a wide mouth between them.
    for a, b in ((x0, x0 + 0.42), (x1 - 0.42, x1)):
        sweep(h, "Limewash", (a, b, back - 0.1, zf), [(-0.075 * (top - y0) * j / 5, y0 - 0.3 * (j == 0) + (top - y0) * j / 5) for j in range(6)], lime, 0.07, 0.4, 0.013,
              lambda x, y, z: (min(1, 0.8 + 0.25 * (y - y0)),) * 3)
    rect = (x0 + 0.13, x1 - 0.13, back, zf - 0.13)
    sweep(h, "Joinery", rect, [(0, top - 0.02), (0, top + 0.12)], maroon, 0.02, 2, cap=True)
    frieze(h, rect, top + 0.08, 0.38, 3)
    coping(h, rect, y1 - 0.1)
    sweep(h, "Drift", rect, [(-0.12, y1 - 0.2), (-0.2, y1 - 0.1), (-0.5, y1 - 0.05)], white, 0.05, 0.4, 0.02, cap=True)
    for i in range(12):
        bar(h, (rect[0] + (rect[1] - rect[0]) * (i + 0.5) / 12, top - 0.03, zf - 0.08), (0.09, 0.09, 0.22), (malachite, ochre)[i % 2], d=0.006)
    for x in (x0 + 0.62, mid + 0.02, x1 - 0.62):
        column(h, (x, y0, zf - 0.2), top - y0 - 0.02, 0.062)
    with h.push((mid, y0, zf - 0.02)):
        valance(h, x1 - x0 - 0.95, 0.2, 0.02, top - y0 - 0.12)
    # Inside, two hundred winters of soot, with good wishes dabbed on in flour.
    for a, q, w in (((mid, 0, back + 0.02), Q(), x1 - x0 - 0.8), ((x0 + 0.44, 0, (back + zf) / 2), east, zf - back), ((x1 - 0.44, 0, (back + zf) / 2), Q(Y, -pi / 2), zf - back)):
        with h.push(a, q):
            plate(h, "Limewash", [(-w / 2, y0 - 0.05), (w / 2, y0 - 0.05), (w / 2, top), (-w / 2, top)], -0.05, 0, 0x2B2120)
            for i in range(int(w / 0.16)):
                u = (i + 0.5) * 0.16 - w / 2
                for yy in (top - 0.12, top - 0.2):
                    h.ball((u + 0.08 * (yy < top - 0.15), yy, 0.003), (0.017, 0.017, 0.004), 0xE9E0D0, "Limewash", n=7, k=4)
            for m in range(int(w / 0.75)):
                u = (m + 0.5) * 0.75 - w / 2
                yy = top - 0.52
                for i in range(8):
                    a_ = tau * i / 8
                    h.ball((u + 0.085 * cos(a_), yy + 0.085 * sin(a_), 0.003), (0.014, 0.034, 0.004), 0xE9E0D0, "Limewash", Q(Z, a_ - pi / 2), 7, 4)
                h.ball((u, yy, 0.003), (0.02, 0.02, 0.004), 0xE9E0D0, "Limewash", n=7, k=4)
    n = 14
    for i in range(n):
        a = x0 + 0.4 + (x1 - x0 - 0.8) * i / n
        bar(h, (a + 0.08, y0 - 0.0, (back + zf) / 2 + 0.05), ((x1 - x0 - 0.8) / n - 0.01, 0.05, zf - back + 0.1), scale(0x74492C, r.uniform(0.7, 1.05)), "Plank", 0.005)
    # The clay stove, as long as a yak, with three mouths of fire.
    sx0, sx1, sz0, sz1 = mid - 0.92, mid + 0.52, back + 0.42, back + 1.1
    sweep(h, "Limewash", (sx0, sx1, sz0, sz1), [(0.05, y0), (0.03, y0 + 0.1), (0, y0 + 0.5), (0.02, y0 + 0.56), (-0.02, y0 + 0.6), (-0.1, y0 + 0.61)], 0x9A5236, 0.12, 0.2, 0.012, cap=True)
    for k in range(3):
        u = sx0 + (sx1 - sx0) * (k + 0.5) / 3
        with h.push((u, y0 + 0.23, sz1 + 0.012)):
            arch = [(-0.13, -0.13), (0.13, -0.13), (0.13, 0.03)] + [(0.13 * cos(a), 0.03 + 0.11 * sin(a)) for a in [pi * i / 8 for i in range(1, 8)]] + [(-0.13, 0.03)]
            plate(h, "Joinery", [(p * 1.2, q * 1.2) for p, q in arch], -0.03, 0.008, 0x3A1D16)
            plate(h, "Pane", arch, -0.02, 0.014, (0xFF9A3C, 0xFFB054, 0xE8782C)[k])
            for i in range(4):
                h.rod((r.uniform(-0.09, 0.09), -0.1, 0.0), (r.uniform(-0.06, 0.06), 0.0, 0.03), 0.018, 0x20110D, "Plank", n=6)
        h.ball((u, y0 + 0.6, (sz0 + sz1) / 2), (0.2, 0.02, 0.2), 0x1D1412, "Joinery", n=18, k=5)
    kettle(h, (sx0 + 0.24, y0 + 0.61, (sz0 + sz1) / 2), 0.17, 2.6)
    pot(h, (sx0 + 0.72, y0 + 0.6, (sz0 + sz1) / 2), 0.235)
    h.turn("Weave", (sx0 + 0.72, y0 + 0.83, (sz0 + sz1) / 2), [(0.17, 0), (0.0, 0.004)], 0xC98F5E, UP, 20)
    h.rod((sx0 + 0.66, y0 + 0.82, (sz0 + sz1) / 2), (sx0 + 0.95, y0 + 1.22, (sz0 + sz1) / 2 + 0.12), 0.014, 0x8A5C36, "Plank", n=8)
    kettle(h, (sx1 - 0.24, y0 + 0.61, (sz0 + sz1) / 2), 0.15, 0.5)
    # Shelves of copper, brightest where they are used.
    for i in range(3):
        y = y0 + 0.86 + i * 0.36
        bar(h, (mid + 0.02, y, back + 0.14), (2.05, 0.045, 0.24), 0x7A3A24, "Plank", 0.006)
        m = (7, 9, 8)[i]
        for k in range(m):
            u = mid - 0.92 + 1.86 * k / (m - 1)
            o = V((u, y + 0.022, back + 0.15))
            if i == 0 and abs(u - mid) < 0.6:
                continue
            if (k + i) % 3 == 0:
                pot(h, o, 0.078, "Bell")
            elif (k + i) % 3 == 1:
                h.turn("Gilt", o + V((0, 0.115, -0.04)), [(0.02, 0.0), (0.085, 0.006), (0.115, 0.02), (0.118, 0.012), (0.09, -0.004)], white, Q(X, -0.16), 24)
            else:
                kettle(h, o, 0.062, 0.3 * k)
    for k in range(6):
        u = mid - 0.62 + 0.25 * k
        h.tube([(u, y0 + 1.9, back + 0.3), (u, y0 + 1.6, back + 0.31)], 0.009, white, "Bell", 6)
        h.ball((u, y0 + 1.57, back + 0.315), (0.045, 0.05, 0.022), white, "Bell", n=12, k=7)
    h.rod((mid - 0.78, y0 + 1.9, back + 0.3), (mid + 0.8, y0 + 1.9, back + 0.3), 0.012, white, "Iron", n=8)
    # The churn where butter, salt and tea become one.
    with h.push((x1 - 0.98, y0 + 0.02, zf - 1.05), Q(Z, -0.05)):
        h.turn("Plank", (0, 0, 0), [(0.105, 0), (0.108, 0.3), (0.1, 0.78), (0.085, 0.78), (0.08, 0.6)], 0x8B4A2A, UP, 20)
        for yy in (0.04, 0.24, 0.5, 0.74):
            h.turn("Gilt", (0, yy, 0), [(0.1, -0.02), (0.114, -0.018), (0.112, 0.018), (0.098, 0.02)], white, UP, 22)
        h.rod((0, 0.6, 0), (0.0, 1.12, 0), 0.016, 0xA9764A, "Plank", n=8)
        h.ball((0, 1.13, 0), (0.032, 0.022, 0.032), 0xA9764A, "Plank", n=10, k=6)
    # Barley, bricks of tea, cheese on strings, and the wood for the night.
    for k, (x, z, s) in enumerate(((x0 + 0.78, zf - 0.72, 1.0), (x0 + 0.84, zf - 1.22, 0.86))):
        h.turn("Weave", (x, y0 + 0.02, z), [(0.15 * s, 0), (0.21 * s, 0.05), (0.225 * s, 0.2 * s), (0.18 * s, 0.34 * s), (0.2 * s, 0.4 * s), (0.17 * s, 0.4 * s), (0.14 * s, 0.33 * s)], (0xBFA67C, 0xA98F6B)[k], UP, 22)
        h.turn("Weave", (x, y0 + 0.02, z), [(0.16 * s, 0.35 * s), (0.08, 0.39 * s), (0.001, 0.41 * s)], 0xD8B36A, UP, 18)
    for i in range(9):
        bar(h, (x1 - 0.72 + 0.02 * (i % 2), y0 + 0.07 + 0.085 * (i // 2), zf - 0.42 + 0.0 * i + 0.17 * (i % 2)), (0.24, 0.075, 0.15), scale((0x5E3B26, 0x4B2F22)[i % 2], r.uniform(0.85, 1.15)), "Weave", 0.012)
    for x in (mid - 0.72, mid + 0.72):
        for k in range(2):
            u = x + 0.12 * k
            h.tube([(u, top - 0.04, zf - 0.55), (u, top - 0.62, zf - 0.55)], 0.005, 0xCBB083, "Weave", 4)
            for i in range(7):
                bar(h, (u, top - 0.2 - 0.07 * i, zf - 0.55), (0.05, 0.05, 0.05), 0xEBD9AE, "Butter", 0.012, Q(Y, i * 0.9))
    # The table outside, with cups for whoever comes up the stairs.
    with h.push((x0 + 0.98, y0, zf + 0.42), Q(Y, 0.12)):
        bar(h, (0, 0.27, 0), (0.92, 0.045, 0.4), 0xB43222, d=0.01)
        for a in (-1, 1):
            for b in (-1, 1):
                bar(h, (a * 0.38, 0.13, b * 0.14), (0.06, 0.26, 0.06), cobalt, d=0.008)
        for i in range(5):
            bar(h, (-0.32 + 0.16 * i, 0.2, 0.17), (0.12, 0.09, 0.02), (ochre, malachite)[i % 2], d=0.003)
        kettle(h, (-0.2, 0.292, 0.0), 0.1, 0.9)
        for i, (x, z) in enumerate(((0.05, 0.07), (0.2, -0.05), (0.32, 0.08))):
            h.turn("Joinery", (x, 0.292, z), [(0.026, 0), (0.03, 0.008), (0.05, 0.04), (0.045, 0.043), (0.02, 0.02)], 0x9A5A30, UP, 14)
            h.turn("Weave", (x, 0.292, z), [(0.04, 0.033), (0.001, 0.034)], 0xD49A6E, UP, 12)
    logs(h, (x1 - 0.32, y0, zf + 0.2), 0.62, 0.5)
    h.finish()


def build():
    hall()
    kitchen()
