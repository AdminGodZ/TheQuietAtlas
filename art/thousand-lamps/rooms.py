"""Two rooms: the prayer hall deep in the rock, and the tea kitchen."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from ground import houses
from kit import Town, bar, column, coping, frieze, logs, plate, sweep, valance
from lamps import petal
from studio import V, Q, X, Y, Z, UP, Model, dims, scale, white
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


def great(h, at):
    """The great lamp of the hall: a lotus as tall as the room. It is as old as the monastery."""
    with h.push(at):
        # The foot: three rings and a crown of petals that hang down.
        h.turn("Lotus", (0, 0, 0), [(0.58, 0), (0.62, 0.02), (0.6, 0.07), (0.52, 0.1), (0.53, 0.14), (0.46, 0.18), (0.3, 0.25), (0.19, 0.36), (0.15, 0.5), (0.14, 0.62), (0.19, 0.66), (0.25, 0.72), (0.265, 0.78), (0.25, 0.84), (0.19, 0.9), (0.15, 0.94), (0.15, 1.02), (0.22, 1.08), (0.42, 1.16), (0.66, 1.3), (0.8, 1.5), (0.84, 1.68), (0.86, 1.72), (0.84, 1.755), (0.79, 1.73), (0.7, 1.52)], white, UP, 64)
        for k in range(40):
            a = tau * k / 40
            h.ball((cos(a) * 0.57, 0.115, sin(a) * 0.57), (0.026,) * 3, white, "Lotus", n=8, k=5)
        for k in range(14):
            a = tau * k / 14
            h.ball((cos(a) * 0.268, 0.78, sin(a) * 0.268), (0.034, 0.045, 0.034), (0xC22F26, 0x1E8F86)[k % 2], "Eyes", n=10, k=6)
        # Four rows of petals, each opening further than the one inside it.
        for n, turn, y0, r0, r1, t, w, curl in (
            (12, 0.5, 1.2, 0.3, 0.86, 0.72, 0.25, 0.05),
            (12, 0.0, 1.12, 0.3, 0.98, 0.64, 0.27, 0.13),
            (12, 0.5, 1.06, 0.26, 1.02, 0.46, 0.27, 0.2),
            (12, 0.0, 1.04, 0.2, 0.62, -0.26, 0.17, 0.1),
        ):
            for k in range(n):
                petal(h, tau * (k + turn) / n, y0, r0, r1, t, w, curl)
        for k in range(12):
            petal(h, tau * k / 12, 0.24, 0.2, 0.5, -0.12, 0.13, 0.05)
        # A lake of melted butter, and a wick as thick as an arm.
        h.turn("Butter", (0, 1.6, 0), [(0.8, 0.0), (0.7, 0.012), (0.3, 0.02), (0.1, 0.05), (0.002, 0.06)], white, UP, 48)
        h.tube([(0, 1.62, 0), (0.01, 1.7, 0), (0.03, 1.77, 0.01)], [0.06, 0.055, 0.03], 0x2A1C18, "Weave", 9)


def candle():
    """One of the small lamps. The browser stands hundreds of them on the steps."""
    h = Model("Candle")
    h.turn("Gilt", (0, 0, 0), [(0.03, 0), (0.032, 0.007), (0.012, 0.022), (0.011, 0.038), (0.033, 0.058), (0.042, 0.08), (0.037, 0.081), (0.03, 0.074)], white, UP, 10)
    h.turn("Butter", (0, 0, 0), [(0.034, 0.074), (0.001, 0.078)], white, UP, 10)
    h.finish()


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
        for i in range(2):
            seat(h, mid + s * 0.78, 1.98 + i * 0.58, i != (s > 0))
    seat(h, mid + 1.45, 2.3, True)
    # Steps rise around the great lamp on three sides, and small lamps stand on all of them.
    c = dims["choir"]
    for k in range(c["rows"]):
        y0, y1 = y + c["rise"] * k, y + c["rise"] * (k + 1)
        wide, rear = c["wide"] + c["deep"] * k, c["rear"] - c["deep"] * k
        paint = (0xA52A1E, 0x8C231B)[k % 2]
        # The step at the back, and the two along the walls.
        runs = [((mid, rear), Q(), 2 * wide)]
        for s in (-1, 1):
            runs.append(((mid + s * wide, (rear + c["front"]) / 2), Q(Y, -s * pi / 2), c["front"] - rear))
        for (px, pz), q, long in runs:
            with h.push((px, 0, pz), q):
                bar(h, (0, (y0 + y1) / 2, -c["deep"] / 2 - 0.02), (long, y1 - y0, c["deep"] + 0.06), paint, d=0.01)
                bar(h, (0, y1 - 0.02, -c["deep"] / 2 + 0.01), (long, 0.035, c["deep"] + 0.05), 0x3A1712, d=0.008)
                n = max(3, round(long / 0.3))
                for i in range(n):
                    u = ((i + 0.5) / n - 0.5) * long
                    t = y1 - y0 - 0.09
                    bar(h, (u, y0 + 0.02 + t / 2, 0.012), (long / n * 0.82, t, 0.014), ochre, d=0.003)
                    bar(h, (u, y0 + 0.02 + t / 2, 0.018), (long / n * 0.72, t * 0.74, 0.014), (cobalt, malachite, vermilion)[(i + k) % 3], d=0.003)
                    h.ball((u, y0 + 0.02 + t / 2, 0.027), (0.045, t * 0.2, 0.01), 0xE8C46A, "Joinery", n=9, k=5)
        # The ends of the steps are closed with a carved cheek.
        for s in (-1, 1):
            bar(h, (mid + s * (wide + c["deep"] / 2 + 0.01), (y0 + y1) / 2, c["front"] + 0.02), (c["deep"] + 0.02, y1 - y0, 0.05), cobalt, d=0.008)
            h.ball((mid + s * (wide + c["deep"] / 2 + 0.01), (y0 + y1) / 2, c["front"] + 0.045), (0.05, 0.06, 0.012), ochre, "Joinery", n=10, k=6)
    great(h, V((mid, y, c["at"])))
    # Books of loose leaves, wrapped in silk, up both sides of the back wall.
    for s in (-1, 1):
        cx = mid + s * 2.12
        bar(h, (cx, 7.34, -1.2), (0.86, 1.4, 0.06), 0x4A1D16)
        for i in range(2, 5):
            bar(h, (cx, 5.5 + i * 0.62, -1.05), (0.9, 0.05, 0.36), vermilion, d=0.008)
        for i in (-1, 0, 1):
            bar(h, (cx + i * 0.43, 7.36, -1.05), (0.05, 1.3, 0.36), vermilion, d=0.008)
        for i in range(2, 4):
            for j in range(2):
                for k in range(4):
                    c = r.choice((0xB5342A, 0xD99B34, 0x2C4C9A, 0x9C2A3A, 0xD9762B, 0x2C7D6F))
                    o = V((cx - 0.215 + 0.43 * j, 5.59 + i * 0.62 + k * 0.115, -1.02))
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
        for r0, r1, c in ((0.3, 0.27, vermilion), (0.27, 0.255, ochre), (0.13, 0.002, ochre), (0.118, 0.002, 0x1F7E70)):
            h.turn("Weave", (0, 0.86, 0.146 if r0 > 0.2 else 0.15), [(r0, 0), (r1, 0.002)], c, None, 40)
        for i in range(8):
            a = tau * i / 8
            h.ball((0.185 * cos(a), 0.86 + 0.185 * sin(a), 0.147), (0.05, 0.034, 0.004), (vermilion, cobalt)[i % 2], "Weave", Q(Z, a), 12, 5)
        for i in range(3):
            a = tau * i / 3 + 0.4
            h.ball((0.05 * cos(a), 0.86 + 0.05 * sin(a), 0.155), (0.05, 0.032, 0.004), (vermilion, ochre, shell)[i], "Weave", Q(Z, a + 0.9), 12, 5)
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
    candle()
    kitchen()
