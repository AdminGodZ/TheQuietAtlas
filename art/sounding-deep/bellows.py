"""Behind the organ, three leather lungs that breathe with the tide."""

from math import sin, cos, pi, tau
from random import Random
from studio import V, Q, X, Y, Z, Model, white, UP, SIDE, dims, TIM, B, G, C, I, D
from nautilus import cream, green, pine, E, A
from ornament import lantern, arabesque

r = Random(5521)
leather = 0xD98A54
width, deep = 2.44, 1.74


def deck():
    h = Model("Blower")
    for y, t, w, d, c, m in [
        (-1.75, 2.4, 11.7, 3.5, 0x465767, "Basalt"),
        (-0.42, 0.42, 11.2, 3.2, 0x55677A, "Basalt"),
        (-0.15, 0.16, 11.35, 3.32, 0.58, TIM),
    ]:
        h.box((0, y, -0.1), (w, t, d), c, m, 0.06)
    for i in range(38):
        h.box(((i - 18.5) * 0.297, -0.03, -0.1), (0.285, 0.1, 3.36), r.uniform(0.62, 0.98), TIM, 0.012)
    h.box((0, -0.15, 1.6), (11.38, 0.05, 0.035), white, B, 0.01)
    # A lean-to in the green of the harbour, open towards the sea.
    for x in (-5.3, -1.83, 1.83, 5.3):
        h.turn(
            E, (x, 0, 1.28),
            [(0.17, 0.02), (0.17, 0.2), (0.11, 0.3), (0.095, 3.2), (0.15, 3.36), (0.17, 3.5)],
            green, UP, n=20,
        )
        for y in (0.3, 1.7, 3.24):
            h.pipe((x, y, 1.28), 0.112, 0.024, white, G, UP, n=20)
        for side in (-1, 1):
            if abs(x + side) > 5.4:
                continue
            h.tube(
                [V((x + side * (0.08 + 0.72 * sin(t)), 2.62 + 0.8 * (1 - cos(t)), 1.28)) for t in (i * pi / 20 for i in range(11))],
                0.036, white, B, n=8,
            )
        h.box((x, 1.75, -1.42), (0.24, 3.6, 0.2), 0.6, TIM, 0.02)
    h.box((0, 3.6, 1.28), (11.1, 0.24, 0.26), 0.66, TIM, 0.03)
    h.box((0, 3.62, 1.42), (11.0, 0.07, 0.03), white, G, 0.01)
    h.box((0, 4.2, -1.42), (11.1, 0.22, 0.24), 0.6, TIM, 0.03)
    slope = Q(X, 0.222)
    for i in range(37):
        x = (i - 18) * 0.308
        h.box((x, 4.05 + 0.02 * (i % 2), -0.02), (0.3, 0.06, 3.32), (0.86 + 0.14 * r.random(),) * 3, A, 0.014, slope)
        if i % 2 == 0:
            h.box((x + 0.154, 4.1, -0.02), (0.045, 0.07, 3.34), white, B, 0.012, slope)
    for i in range(24):
        h.ball(((i - 11.5) * 0.47, 3.5, 1.45), (0.045, 0.06, 0.045), white, "Light" if i % 3 else "SeaFire", n=10, k=6)
    # The wall is hung with the tools of the organ builder.
    for i in range(37):
        h.box(((i - 18) * 0.3, 1.9, -1.5), (0.292, 3.7, 0.07), r.uniform(0.42, 0.62), TIM, 0.012)
    for i in range(3):
        x = (i - 1) * 3.55
        lung(h, x)
    trunk(h)
    wheel(h)
    clutter(h)
    h.finish()


def lung(h, x):
    """The fixed half of one bellows: bed, guides and wind trunk."""
    h.box((x, 0.2, 0.02), (width + 0.24, 0.32, deep + 0.2), 0.5, TIM, 0.03)
    h.box((x, 0.4, 0.02), (width + 0.1, 0.1, deep + 0.08), 0.86, TIM, 0.02)
    h.box((x, 0.22, deep / 2 + 0.13), (width + 0.1, 0.17, 0.03), pine, E, 0.012)
    arabesque(h, (x, 0.18, deep / 2 + 0.15), Q(), 0.26)
    for side in (-1, 1):
        for face in (-1, 1):
            at = (x + side * (width / 2 + 0.17), 0.4, 0.02 + face * (deep / 2 - 0.16))
            h.rod(at, V(at) + Y * 1.95, 0.034, white, B, n=12)
            h.ball(V(at) + Y * 1.98, (0.06, 0.06, 0.06), white, G, n=12, k=7)
    # Every lung draws its wind from the trunk under the roof.
    pts = [(x - 0.62, 0.6, -1.12), (x - 0.62, 1.6, -1.2), (x - 0.62, 2.5, -1.18), (x - 0.62, 2.94, -1.06)]
    h.tube(pts, 0.17, white, A, n=18)
    for p in pts[:3]:
        h.pipe(p, 0.185, 0.032, white, B, UP, n=22)


def trunk(h):
    pts = [(4.4, 2.98, -1.0), (0, 2.98, -1.0), (-4.2, 2.98, -1.0), (-4.9, 3.1, -1.0), (-5.15, 3.6, -1.05), (-5.2, 4.6, -1.3)]
    h.tube(pts, 0.29, white, A, n=26)
    for i in range(12):
        h.pipe((4.2 - i * 0.76, 2.98, -1.0), 0.3, 0.036, white, B, SIDE, n=30)
    h.ball((4.45, 2.98, -1.0), (0.16, 0.29, 0.29), white, B, n=22, k=12)
    # Three gauges with a needle for each lung.
    for i in range(3):
        x = (i - 1) * 3.55 + 0.5
        h.rod((x, 2.98, -0.74), (x, 2.98, -0.6), 0.25, 0x2A4048, E, n=34)
        h.rod((x, 2.98, -0.6), (x, 2.98, -0.585), 0.21, cream, E, n=34)
        h.pipe((x, 2.98, -0.59), 0.235, 0.03, white, G, n=34)
        for k in range(9):
            a = pi * (1.2 - 1.4 * k / 8)
            h.rod((x + 0.145 * cos(a), 2.98 + 0.145 * sin(a), -0.58), (x + 0.185 * cos(a), 2.98 + 0.185 * sin(a), -0.58), 0.008, 0x21343C, C, n=5)
        a = pi * (0.75 - 0.22 * i)
        h.rod((x - 0.04 * cos(a), 2.98 - 0.04 * sin(a), -0.566), (x + 0.16 * cos(a), 2.98 + 0.16 * sin(a), -0.566), 0.012, 0xC93A2C, C, 0.004, n=6)
        h.ball((x, 2.98, -0.565), (0.026, 0.026, 0.018), white, B, n=10, k=6)


def wheel(h):
    for x in (-1.78, 1.78):
        h.box((x, 0.78, -0.9), (0.2, 1.5, 0.3), 0.6, TIM, 0.02)
        h.pipe((x, 1.5, -0.9), 0.12, 0.05, white, B, SIDE, n=20)
    h.rod((-1.78, 1.5, -0.9), (1.78, 1.5, -0.9), 0.05, white, I, n=12)


def clutter(h):
    # A barrel, a coil of rope, a stool with a lamp and spare organ pipes.
    at = V((-5.1, 0.02, 0.5))
    h.turn(TIM, at, [(0.27, 0), (0.33, 0.2), (0.35, 0.4), (0.33, 0.6), (0.27, 0.8), (0.24, 0.8), (0.24, 0.74)], 0.74, UP, n=22)
    for y, w in [(0.08, 0.298), (0.28, 0.345), (0.54, 0.342), (0.73, 0.297)]:
        h.pipe(at + Y * y, w, 0.02, white, I, UP, n=26)
    for i in range(6):
        h.pipe(at + V((0.42 + 0.02 * (i % 2), 0.05 + 0.045 * (i // 2), 0.62)), 0.23 - 0.05 * (i % 2), 0.028, 0xE4AF69, D, UP, n=24)
    for i, (long, w) in enumerate([(1.9, 0.1), (1.55, 0.085), (1.25, 0.07), (2.1, 0.115)]):
        x = 5.0 - 0.21 * i
        h.rod((x, 0.06, -1.05), (x + 0.03, 0.06 + long, -1.36), w, white, "Silver" if i % 2 else "OrganGold", n=18)
        h.pipe((x + 0.03, 0.06 + long, -1.36), w * 0.93, 0.014, white, G, UP, n=18)
        h.box((x + 0.012, 0.42, -1.0), (w * 1.05, 0.1, 0.03), 0x1A2A33, C, 0.01)
    h.rod((4.95, 0.42, 0.7), (4.95, 0.48, 0.7), 0.24, 0.82, TIM, n=22)
    for i in range(3):
        a = tau * i / 3
        h.rod((4.95 + 0.14 * cos(a), 0.42, 0.7 + 0.14 * sin(a)), (4.95 + 0.23 * cos(a), 0.02, 0.7 + 0.23 * sin(a)), 0.03, 0.62, TIM, n=8)
    lantern(h, (4.95, 0.75, 0.7), 0.17)
    for x in (-3.57, 0, 3.57):
        lantern(h, (x, 3.12, 1.3), 0.19, "Light")
        h.rod((x, 3.44, 1.3), (x, 3.52, 1.3), 0.02, white, B, n=8)


def lungs():
    # The skin is one metre high here. The island stretches it as it breathes.
    h = Model("LungSkin")
    folds = 5
    n = folds * 2
    vs, fs, tones = [], [], []
    for j in range(n + 1):
        out = 0.0 if j % 2 == 0 else -0.17
        a, b = width / 2 - 0.03 + out, deep / 2 - 0.03 + out
        for i, (sx, sz) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
            for cut in (0, 1):
                k = 0.12
                x, z = sx * a, sz * b
                turned = (i + cut) % 2 == 0
                if turned:
                    x -= sx * k
                else:
                    z -= sz * k
                vs.append((x, j / n, z))
                tones.append(0.42 if j % 2 else 1.0)
        if j:
            for i in range(8):
                p, q = 8 * (j - 1) + i, 8 * (j - 1) + (i + 1) % 8
                fs.append((p, p + 8, q + 8, q))
    h.part("Wool", vs, fs, leather, colors=tones)
    h.finish()
    h = Model("LungLid")
    h.box((0, 0.05, 0), (width + 0.06, 0.1, deep + 0.06), 0.9, TIM, 0.02)
    h.box((0, 0.12, 0), (width - 0.34, 0.06, deep - 0.34), pine, E, 0.02)
    for side in (-1, 1):
        h.box((side * (width / 2 + 0.17), 0.05, 0), (0.13, 0.07, deep - 0.1), white, B, 0.02)
        h.box((side * 0.72, 0.17, 0), (0.12, 0.06, deep - 0.3), white, B, 0.015)
    for i in range(3):
        for face in (-1, 1):
            h.box(((i - 1) * 0.5, 0.24, face * 0.32), (0.4, 0.17, 0.36), 0x3F4652, I, 0.03)
            h.pipe(((i - 1) * 0.5, 0.35, face * 0.32), 0.075, 0.015, white, B, n=16)
    h.finish()


def build():
    deck()
    lungs()
