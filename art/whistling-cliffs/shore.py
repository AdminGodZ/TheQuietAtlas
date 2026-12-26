"""Life at the edge of the water: an old turtle, starfish and empty shells."""

from math import cos, exp, pi, sin, sqrt, tau
from random import Random

import numpy as np
from birds import loft
from cliff import sand
from studio import Model, Q, V, X, Y, Z, scale
from wild import blend


def scutes():
    """Middles of the plates of a turtle's back, as x and z."""
    line = [(0, z) for z in (0.4, 0.2, -0.01, -0.22, -0.41)]
    flank = [(s * x, z) for s in (-1, 1) for x, z in ((0.215, 0.3), (0.25, 0.09), (0.235, -0.13), (0.17, -0.33))]
    return line + flank


def turtle():
    # It swims along Z. The flippers turn about their own shoulders.
    h = Model("Turtle")
    plates, r = scutes(), Random(3)
    outline = lambda a: 0.4 + 0.1 * cos(a) ** 2 + 0.03 * cos(3 * a) * (cos(a) > 0) - 0.05 * exp(-((abs(a) - pi) ** 2) * 9)
    rings, n = 26, 72
    pts, tones, faces = [], [], []
    for j in range(rings + 1):
        f = j / rings
        for i in range(n):
            a = tau * i / n
            d = f * outline(((a + pi) % tau) - pi)
            x, z = d * sin(a) * 0.93, d * cos(a) * 1.12
            near = sorted((sqrt((x - p) ** 2 + ((z - q) * 1.1) ** 2), k) for k, (p, q) in enumerate(plates))
            seam = min(1, (near[1][0] - near[0][0]) * 26)
            rim = max(0, (f - 0.86) / 0.14)
            y = 0.2 * (1 - f**2.3) + 0.014 * seam * (1 - rim) + 0.012 * sin(13 * a) * rim
            # Every plate is rayed from its middle, like polished horn.
            at = plates[near[0][1]]
            ray = 0.5 + 0.5 * sin(11 * np.arctan2(x - at[0], z - at[1]) + near[0][1])
            c = blend(blend(0x3C2A16, 0xB9803C, 0.18 + 0.62 * ray), 0xE2C382, (1 - seam) * 0.85)
            if rim:
                c = blend(c, 0x6B4A25 if int(a / tau * 24) % 2 else 0xD9B872, min(1, rim * 2))
            pts.append((x, y, z))
            tones.append(scale(c, r.uniform(0.92, 1.08)))
            if j:
                a0, b0 = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.append((a0, a0 + n, b0 + n, b0))
    h.part("Shell", pts, faces, colors=tones, smooth=True)
    under = [(x * 0.96, -0.1 * (1 - (k // n / rings) ** 3) - 0.004, z * 0.96) for k, (x, _, z) in enumerate(pts)]
    h.part("Shell", under, [f[::-1] for f in faces], 0xE9D9AE, smooth=True)

    def skin(p, a, t, q):
        cell = sin(70 * p.x + 3 * sin(40 * p.z)) * sin(66 * p.z + 3 * sin(50 * p.x))
        return blend(0x8C9A6A, 0x2F3B26, 0.55 + 0.5 * cell) if cos(a) < 0.3 else (0.75, 0.68, 0.45)

    # loft() draws in Y and Z, which is just what a neck and a head need.
    loft(h, [(0.03, 0.4, 0.07, 0.055), (0.05, 0.5, 0.075, 0.06), (0.075, 0.58, 0.085, 0.07), (0.08, 0.65, 0.082, 0.066), (0.07, 0.71, 0.058, 0.048), (0.058, 0.745, 0.025, 0.024), (0.055, 0.752, 0.002, 0.002)], 24, skin, "Shell")
    for s in (-1, 1):
        h.ball((0.066 * s, 0.1, 0.655), (0.014, 0.014, 0.014), 0x0C0A08, "Shell", None, 10, 7)
    loft(h, [(0.0, -0.4, 0.05, 0.03), (0.0, -0.5, 0.03, 0.02), (-0.01, -0.57, 0.003, 0.003)], 14, skin, "Shell")
    h.finish()
    for name, s, long, wide, sweep in (("FL", -1, 0.62, 0.1, 0.62), ("FR", 1, 0.62, 0.1, 0.62), ("BL", -1, 0.27, 0.085, 0.75), ("BR", 1, 0.27, 0.085, 0.75)):
        h = Model("TurtleFin" + name)
        pts, tones, faces = [], [], []
        k, m = 16, 14
        for j in range(k + 1):
            t = j / k
            # A flipper is a hand: it curves back and ends in a blunt point.
            cx, cz = long * t, -sweep * long * t * t
            w = wide * (0.75 + 0.8 * t * (1 - t) - 0.55 * t**3) + 0.004
            for i in range(m):
                a = tau * i / m
                y = sin(a) * (0.034 * (1 - t) + 0.007)
                cell = sin(60 * cx + 5 * cos(a)) * sin(9 * cos(a) + 30 * cx)
                pts.append((s * (cx + 0.3 * cos(a) * w), y, cz + cos(a) * w))
                tones.append(blend(0x92A06C, 0x2C3823, 0.6 + 0.6 * cell) if sin(a) > -0.2 else (0.72, 0.66, 0.44))
                if j:
                    a0, b0 = (j - 1) * m + i, (j - 1) * m + (i + 1) % m
                    faces.append((a0, a0 + m, b0 + m, b0) if s < 0 else (a0, b0, b0 + m, a0 + m))
        faces += [tuple(range(m)), tuple(reversed(range(k * m, k * m + m)))]
        h.part("Shell", pts, faces, colors=tones, smooth=True)
        h.finish()


def star(h, at, size, colour, turn):
    pts, tones, faces = [(0, 0.2, 0)], [scale(colour, 1.1)], []
    n, k = 50, 7
    for j in range(1, k + 1):
        f = j / k
        for i in range(n):
            a = tau * i / n
            arm = 0.34 + 0.66 * abs(cos(2.5 * a)) ** 2.4
            ridge = abs(cos(2.5 * a)) ** 8
            y = (0.2 * (1 - f) ** 0.8 + 0.1 * ridge * (1 - f)) * (j < k)
            pts.append((sin(a) * f * arm, y, cos(a) * f * arm))
            tones.append(scale(colour, 0.8 + 0.5 * ridge * (1 if (j + i) % 2 else 0.6)))
            if j > 1:
                a0, b0 = 1 + (j - 2) * n + i, 1 + (j - 2) * n + (i + 1) % n
                faces.append((a0, a0 + n, b0 + n, b0))
            else:
                faces.append((0, 1 + i, 1 + (i + 1) % n))
    h.part("Shell", [tuple(size * q for q in p) for p in pts], faces, colors=tones, smooth=True, at=at, rot=Q(Y, turn))


def conch(h, at, size, turn, pink=0xF08A8E):
    """A big spiral shell with a pink lip."""
    path, rad = [], []
    n = 90
    for i in range(n + 1):
        t = i / n
        a = tau * 3.6 * t
        grow = 0.04 * exp(3.05 * t)
        path.append(V((cos(a) * grow * 0.55, sin(a) * grow * 0.55, 0.95 * (1 - t) ** 1.2 * 0.8 - 0.35 * t)))
        rad.append(grow * 0.56)

    def rib(t, a, q):
        knob = max(0, sin(t * tau * 26)) ** 3 * max(0, cos(a - 0.6)) ** 3 * t
        return q * (1 + 0.42 * knob + 0.03 * sin(9 * a)), blend(0xF4E6CC, blend(0xC98A55, pink, t), 0.45 + 0.35 * sin(t * 160) * (1 - t) + 0.3 * t)

    q = Q(Y, turn) @ Q(X, -0.25)
    h.tube([V(at) + q @ (p * size) for p in path], [k * size for k in rad], 0xFFFFFF, "Shell", 20, rib)


def tideline():
    h, r = Model("Tideline"), Random(14)
    y = lambda x, z: float(sand(x, z))
    for x, z, size, turn in ((-2.4, 7.9, 0.27, 0.7), (6.15, 7.45, 0.2, 2.4)):
        conch(h, (x, y(x, z) + 0.05, z), size, turn)
    for x, z, size, colour in ((0.1, 8.95, 0.19, 0xD8402C), (3.9, 9.35, 0.15, 0xE8763A), (8.9, 6.4, 0.2, 0xC02F4B), (-2.9, 9.4, 0.2, 0xE2553A), (7.6, 8.3, 0.17, 0xD8402C)):
        star(h, (x, y(x, z) + 0.0, z), size, colour, r.uniform(0, 6))
    h.finish()


def build():
    turtle()
    tideline()
