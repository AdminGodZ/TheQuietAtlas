"""The orchid mantis. An insect wears its skeleton outside, so every part is rigid
and has its own joint. Limbs grow along y from their joint and bend towards z.
"""

from math import acos, cos, pi, sin, sqrt, tau
from random import Random
import numpy as np
from studio import V, Q, Model, bez, tint
from sculpt import Clay, Coat, bell, noise, ramp
from petals import curve, lance, mixed, oval, shaded, sheet

SKIN, LOBE, EYE = "Porcelain", "MantisPetal", "MantisEye"
IVORY, BLUSH, ROSE, WINE = 0xFFF8F1, 0xFFC9D3, 0xF07F9D, 0x7C1838


def solid(h, clay, paint, triangles, smooth=2, mat=SKIN):
    points, faces, normals = clay.skin(triangles, smooth)
    h.part(mat, points.tolist(), faces, colors=[tuple(c) for c in paint(points, normals).c], smooth=True)


def blush(p, n, amount=0.5, size=0.1, seed=3):
    """Ivory with a breath of pink in the hollows and faint freckles."""
    coat = Coat(len(p), IVORY)
    coat.lay(BLUSH, np.clip(0.45 - 0.55 * n[:, 1], 0, 1) * amount)
    coat.lay(0xFFE6DF, 0.5 * ramp(0.1, 0.7, noise(p, size, seed)))
    coat.lay(0xD98CA4, 0.35 * ramp(0.62, 0.9, noise(p, 0.012, seed + 1)))
    return coat


def head():
    h = Model("MtHead")
    c = Clay((-0.3, -0.24, -0.1), (0.3, 0.28, 0.25), 0.0042)
    c.press((0, 0.055, 0.05), (0.13, 0.092, 0.08), soft=0.02)
    # The skull widens into two cups that hold the eyes.
    c.press((0.03, 0.07, 0.05), (0.158, 0.108, 0.045), 0.082, 0.066, soft=0.05, both=True)
    # A narrow face runs down to a pointed lip.
    c.press((0, 0.05, 0.075), (0, -0.09, 0.1), 0.078, 0.027, soft=0.05)
    c.press((0.03, 0.0, 0.08), (0.008, -0.095, 0.1), 0.044, 0.018, soft=0.035, both=True)
    # The shield between the feelers, and the soft lip under it.
    c.press((0, 0.03, 0.128), (0.036, 0.05, 0.022), soft=0.03)
    c.press((0, -0.025, 0.133), (0.024, 0.036, 0.016), soft=0.022)
    c.press((0, -0.066, 0.124), (0.024, 0.028, 0.017), soft=0.016)
    c.press((0, -0.093, 0.118), (0.013, 0.021, 0.014), soft=0.012)
    c.carve((-0.028, -0.046, 0.146), (0.028, -0.046, 0.146), 0.0035, 0.0035, soft=0.012)
    # Jaws that meet behind the lip.
    c.press((0.036, -0.05, 0.1), (0.01, -0.108, 0.106), 0.022, 0.011, soft=0.014, both=True)
    c.press((0.078, 0.022, 0.088), (0.038, 0.044, 0.03), soft=0.035, both=True)
    # Sockets of the feelers and the little crown of an orchid mantis.
    c.press((0.036, 0.083, 0.124), (0.021, 0.021, 0.018), soft=0.014, both=True)
    c.press((0, 0.12, 0.062), (0, 0.205, 0.066), 0.036, 0.009, soft=0.035)
    c.press((0.03, 0.125, 0.06), (0.052, 0.168, 0.062), 0.02, 0.007, soft=0.02, both=True)
    c.press((0, 0.02, -0.03), (0.075, 0.075, 0.05), soft=0.04)

    def paint(p, n):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        coat = blush(p, n, 0.45, 0.07, 11)
        coat.lay(0xFFA9BE, 0.8 * bell(x, 0.078, 0.032) * bell(y, 0.0, 0.034) * ramp(0.06, 0.12, z))
        coat.lay(0xF7BFC9, 0.6 * ramp(0.09, 0.03, z))
        coat.lay(0xFFDFA9, 0.75 * ramp(0.15, 0.2, y) * bell(x, 0, 0.05))
        return coat

    solid(h, c, paint, 21000, mat="MantisFace")
    for x, y, r in ((0, 0.118, 0.0095), (-0.0175, 0.099, 0.0075), (0.0175, 0.099, 0.0075)):
        h.ball((x, y, 0.131 - 0.18 * (y - 0.09)), (r, r, r * 0.8), 0x7A2A3E, SKIN, None, 10, 6)
    # Palps, folded under the chin like the ends of a cravat.
    for s in (-1, 1):
        for k, (a, b, d) in enumerate((((0.034, -0.085, 0.098), (0.05, -0.135, 0.128), (0.026, -0.17, 0.118)), ((0.018, -0.105, 0.105), (0.022, -0.15, 0.142), (0.008, -0.176, 0.13)))):
            a, b, d = (V((s * p[0], p[1], p[2])) for p in (a, b, d))
            h.tube([a, a.lerp(b, 0.5) + V((0, 0, 0.004)), b], [0.0085, 0.0075, 0.0072], IVORY, SKIN, 8)
            h.ball(b, (0.0083,) * 3, 0xF4A9BA, SKIN, None, 8, 5)
            h.tube([b, b.lerp(d, 0.6), d], [0.0072, 0.007, 0.0035], 0xF7B9C6, SKIN, 8)
    for s in (-1, 1):
        eye(h, s)
    h.finish()

    h = Model("MtAntenna")
    pts, rad, tones = [], [], []
    n = 54
    for j in range(n + 1):
        t = j / n
        pts.append(bez((0, 0, 0), (0.02, 0.2, 0.05), (0.09, 0.42, 0.12), (0.25, 0.56, 0.3), t))
        joint = 0.5 + 0.5 * cos(t * 27 * tau)
        rad.append((0.0078 * (1 - t) ** 0.8 + 0.0016) * (1 + 0.24 * joint))
    h.tube(pts, rad, 0xFFFFFF, SKIN, 7, shape=lambda t, a, s: (s, mixed(0xFFEFE6, 0xB03A5E, 0.25 + 0.75 * t)))
    h.ball((0, 0.004, 0), (0.0145, 0.019, 0.0145), 0xF6B7C4, SKIN, None, 10, 6)
    h.finish()


def eye(h, s):
    """A tall eye that ends in a point. Its false pupil is drawn in the browser."""
    axis = V((s * 0.6, 0.8, 0.1)).normalized()
    turn = V((0, 1, 0)).rotation_difference(axis)
    at = V((s * 0.182, 0.118, 0.05))
    n, k = 40, 48
    vs, fs, tones, uv = [], [], [], []
    for j in range(n + 1):
        t = pi * j / n
        y = -cos(t)
        r = sin(t) ** 0.9
        # Drawn up into a small cone, like the eyes of a real one.
        point = max(0, y) ** 3
        r *= 1 - 0.23 * point
        high = 0.126 * y + (0.036 * max(0, (y - 0.7) / 0.3) ** 1.6 if y > 0.7 else 0)
        for i in range(k):
            a = tau * i / k
            vs.append(at + turn @ V((0.092 * r * cos(a), high + 0.022, 0.083 * r * sin(a))))
            tone = shaded([(0, 0x7E2C58), (0.3, 0xC9729A), (0.6, 0xF0B4C4), (0.88, 0xF6C9B8), (1, 0xA84660)], j / n)
            tones.append(mixed(tone, 0x9C4470, 0.42 * max(0, cos(a * 9)) ** 3 * sin(t)))
            uv.append((i / k, j / n))
            if j:
                p, q = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, q + k, q))
    h.part(EYE, vs, fs, colors=tones, uv=uv, smooth=True)


def chest():
    """The long saddle between head and body, with a dark sash and two frills."""
    h = Model("MtChest")
    c = Clay((-0.26, -0.2, -0.12), (0.26, 0.2, 0.56), 0.0052)
    c.press((0, 0, -0.02), (0, 0.012, 0.42), 0.1, 0.066, soft=0.03)
    c.press((0, 0.012, 0.27), (0.142, 0.075, 0.125), soft=0.05)
    c.press((0, 0.055, 0.02), (0, 0.066, 0.4), 0.034, 0.024, soft=0.05)
    c.press((0.085, -0.035, 0.27), (0.052, 0.05, 0.06), soft=0.03, both=True)
    c.carve((-0.15, 0.095, 0.255), (0.15, 0.095, 0.255), 0.02, 0.02, soft=0.05)
    c.press((0, 0.0, 0.44), (0.064, 0.06, 0.05), soft=0.02)
    c.press((0, 0.0, 0.485), (0.052, 0.048, 0.04), soft=0.012)
    c.press((0, 0.0, -0.06), (0.112, 0.094, 0.07), soft=0.03)

    def paint(p, n):
        coat = blush(p, n, 0.55, 0.09, 21)
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        coat.lay(0xFFB9C7, 0.55 * bell(z, 0.3, 0.09) * ramp(0.02, 0.09, x))
        coat.lay(0x8A2B45, 0.92 * bell(z, 0.045, 0.03) * ramp(-0.03, 0.05, y))
        coat.lay(0xE3A84F, 0.8 * bell(z, 0.088, 0.008) * ramp(-0.02, 0.05, y))
        coat.lay(ROSE, 0.5 * bell(z, 0.455, 0.02))
        return coat

    solid(h, c, paint, 9000)

    def frill(t, x):
        vein = 0.5 + 0.5 * cos((x * 6 + 0.5) * pi)
        return mixed(shaded([(0, 0xF39AB0), (0.35, 0xFFDDE0), (0.85, 0xFFF9F4), (1, 0xF9B2C2)], t), 0xE98CA6, 0.3 * vein * (1 - t))

    for s in (-1, 1):
        for z, size, wide, lean in ((0.33, 0.17, 0.088, 0.12), (0.225, 0.19, 0.098, -0.16), (0.12, 0.14, 0.08, -0.4)):
            turn = Q((0, 0, 1), -s * 1.12) @ Q((0, 1, 0), s * pi / 2 + s * lean) @ Q((1, 0, 0), 0.12)
            lobe(h, (s * 0.1, 0.022, z), Q((0, 1, 0), 0) @ turn, size, wide, frill, bend=0.75, ruffle=0.12, seed=z)
    h.finish()


def lobe(h, at, turn, length, width, paint, bend=0.3, ruffle=0.08, cup=0.18, outline=None, seed=0, n=16, k=13, waves=2):
    """A petal with a body: two skins a hair apart that meet along the margin."""
    outline = outline or (lambda t: oval(t, 0.4, 0.55, 0.62))
    for side in (1, -1):
        sheet(
            h, LOBE, V(at) + (turn @ V((0, 0, 0.0022 * side))), turn, length, width, outline=outline, bend=bend, cup=cup,
            ruffle=ruffle, waves=waves, paint=paint if side > 0 else (lambda t, x: mixed(paint(t, x), 0xF7A8BB, 0.3)), n=n, k=k, seed=seed,
        )


def body():
    h = Model("MtBody")
    c = Clay((-0.26, -0.24, -0.34), (0.26, 0.22, 0.24), 0.0055)
    c.press((0, 0.0, 0.09), (0.112, 0.098, 0.12), soft=0.04)
    c.press((0, -0.012, -0.08), (0.137, 0.105, 0.15), soft=0.05)
    c.press((0, 0.0, -0.21), (0.115, 0.082, 0.09), soft=0.04)
    for z in (0.075, -0.115):
        c.press((0.085, -0.052, z), (0.062, 0.058, 0.066), soft=0.03, both=True)
    c.carve((-0.16, 0.1, 0.0), (0.16, 0.1, 0.0), 0.012, 0.012, soft=0.03)
    c.carve((0, -0.14, 0.12), (0, -0.14, -0.2), 0.02, 0.02, soft=0.03)

    def paint(p, n):
        coat = blush(p, n, 0.7, 0.08, 31)
        coat.lay(0xE58BA2, 0.5 * bell(p[:, 2], -0.02, 0.018) * ramp(0.0, 0.06, p[:, 1]))
        return coat

    solid(h, c, paint, 7000)
    h.finish()

    # Wing cases, short and layered like the tails of a coat.
    for name, size, wide, seed in (("MtPadA", 0.52, 0.128, 1), ("MtPadB", 0.42, 0.116, 2)):
        h = Model(name)

        def paint(t, x):
            fan = abs(((x * 4.2 + 0.25 * sin(t * 5)) % 1) - 0.5) * 2
            tone = shaded([(0, 0xF6B4C2), (0.22, 0xFFEDE9), (0.72, 0xFFFBF6), (0.94, 0xFAC6CF), (1, 0xD9647F)], t)
            net = max(0, 1 - fan * 6) * 0.55 + 0.25 * max(0, 1 - abs(((t * 11 + abs(x) * 2) % 1) - 0.5) * 9)
            return mixed(mixed(tone, 0xE78AA3, net * (1 - 0.4 * t)), 0xF39AB0, 0.35 * abs(x) ** 8)

        lobe(h, (0, 0, 0), Q(), size, wide, paint, bend=-0.35, ruffle=0.05, cup=-0.3, outline=lambda t: oval(t, 0.42, 0.62, 0.7), seed=seed, n=20, k=17)
        h.finish()


WIDTH = (0.108, 0.158, 0.186, 0.19, 0.172, 0.138, 0.096, 0.05)
LENGTH = 0.142


def abdomen():
    """Seven rings that slide over one another. Rose bands, a thin wine line."""
    for i in range(7):
        h = Model("MtRing%d" % i)
        a, b = WIDTH[i] * 0.93, WIDTH[i + 1] * 1.045
        n, k = 13, 44
        vs, fs, tones = [], [], []
        for j in range(n + 1):
            t = j / n
            w = a + (b - a) * t + 0.016 * sin(pi * t)
            # The end of each ring rolls in a little under its edge.
            lip = max(0, (t - 0.9) / 0.1)
            w *= 1 - 0.075 * lip**2
            z = -(LENGTH + 0.03) * t
            for m in range(k):
                q = tau * m / k
                x, y = cos(q), sin(q)
                flat = 0.5 if y > 0 else 0.62
                edge = abs(x) ** 7
                vs.append((w * x * (1 + 0.1 * edge * sin(pi * t) ** 0.7), w * flat * y * (1 - 0.35 * edge) + (0.012 * edge if y > 0 else 0), z))
                tone = shaded([(0, 0xF7B0BF), (0.3, 0xFFE9E3), (0.62, 0xFFF9F2), (0.84, 0xF9A9BC), (0.955, 0xD9567A), (0.97, WINE), (1, 0x5B1029)], t)
                tone = mixed(tone, 0xFFF9F2, 0.55 * max(0, 1 - abs(abs(x) - 0.42) * 7) * (y > 0) * (t < 0.9))
                tones.append(mixed(tone, 0xF2A5B7, 0.35 * (y < 0)))
                if j:
                    p, s = (j - 1) * k + m, (j - 1) * k + (m + 1) % k
                    fs.append((p, s, s + k, p + k))
        fs.append(tuple(range(k)))
        fs.append(tuple(reversed(range(n * k, n * k + k))))
        h.part(SKIN, vs, fs, colors=tones, smooth=True)
        # A small leaf at each side, as on the rim of a flower.
        for s in (-1, 1):
            if i in (0, 6):
                continue
            turn = Q((0, 0, 1), -s * 1.62) @ Q((0, 1, 0), s * 1.95)
            lobe(h, (s * (a + b) * 0.49, 0.004, -LENGTH * 0.55), turn, 0.05 + 0.028 * sin(pi * i / 6), 0.056, lambda t, x: shaded([(0, 0xF7A8BA), (0.6, 0xFFF1EC), (1, 0xE4708F)], t), bend=0.4, ruffle=0.05, n=7, k=7, seed=i)
        if i == 6:
            for s in (-1, 1):
                pts = curve((s * 0.026, 0.01, -LENGTH), (s * 0.05, 0.03, -LENGTH - 0.05), (s * 0.075, 0.06, -LENGTH - 0.08), (s * 0.08, 0.1, -LENGTH - 0.1), 9)
                h.tube(pts, [0.011 * (1 - 0.8 * j / 9) for j in range(10)], 0xFFE4DE, SKIN, 8)
            h.ball((0, 0, -LENGTH - 0.015), (0.045, 0.03, 0.04), 0xF6A9BA, SKIN, None, 14, 9)
        h.finish()


def limb(h, length, rows, bow=0.0, tones=None, k=16, flat=1.0, n=30, twist=None):
    """A limb as a smooth row of radii. Rows are (place, radius)."""
    from sculpt import curve as smooth

    line = smooth([(p * length, r, 0) for p, r in rows], n + 1)
    vs, fs, col = [], [], []
    for j, (y, r, _) in enumerate(line):
        t = y / length
        c = bow * sin(pi * max(0, min(1, t))) * length
        for i in range(k):
            a = tau * i / k
            vs.append((r * flat * cos(a), y, c + r * sin(a)))
            col.append(tones(t, a) if tones else tint(IVORY))
            if j:
                p, q = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                fs.append((p, p + k, q + k, q))
    fs += [tuple(range(k)), tuple(reversed(range(n * k, n * k + k)))]
    h.part(SKIN, vs, fs, colors=col, smooth=True)
    return lambda t: V((0, t * length, bow * sin(pi * t) * length))


def spine(h, at, way, size, r=0.007, colour=0xC23C62, bow=0.0):
    way = V(way).normalized()
    side = way.cross(V((1, 0, 0)) if abs(way.x) < 0.9 else V((0, 1, 0))).normalized()
    pts = [V(at) + way * size * j / 5 + side * bow * size * sin(pi * j / 10) for j in range(6)]
    h.tube(pts, [r * (1 - 0.94 * j / 5) for j in range(6)], colour, SKIN, 6, shape=lambda t, a, s: (s, mixed(0xFFE4DC, colour, t * 1.3)))


COXA, FEMUR, TIBIA = 0.13, 0.62, 0.62


def walking():
    h = Model("MtCoxa")
    limb(h, COXA, ((0, 0.05), (0.35, 0.048), (0.8, 0.036), (1.05, 0.03)), n=10, tones=lambda t, a: mixed(IVORY, 0xF6A9BA, 0.35 + 0.3 * t))
    h.finish()

    h = Model("MtFemur")

    def tone(t, a):
        return shaded([(0, 0xF7AEBE), (0.2, 0xFFEDE8), (0.75, 0xFFF6F0), (0.93, 0xF08DA6), (1, 0xC54468)], t)

    limb(h, FEMUR, ((0, 0.024), (0.03, 0.031), (0.2, 0.03), (0.6, 0.023), (0.9, 0.018), (0.965, 0.026), (1.0, 0.021)), 0.035, tone, 14)

    # The petals. The leg is their midrib, veins fan out from it.
    def paint(side, big):
        def at(t, x):
            tone = shaded([(0, 0xF288A2), (0.13, 0xFBC5CD), (0.4, 0xFFF3EE), (0.8, 0xFFFCF8), (0.95, 0xFBC3CD), (1, 0xE1718D)], abs(x) ** 0.9)
            fan = abs(((t * 9 + abs(x) * 2.1) % 1) - 0.5) * 2
            tone = mixed(tone, 0xE884A0, 0.55 * max(0, 1 - fan * 4.5) * (1 - 0.75 * abs(x)))
            return mixed(tone, 0xF59DB1, 0.25 * (1 - big) + 0.25 * max(0, t - 0.8) * 4)

        return at

    for side, wide, low, high, big in ((1, 0.205, 0.16, 0.93, 1), (-1, 0.125, 0.3, 0.9, 0)):
        n, k = 30, 13
        for skin in (1, -1):
            vs, fs, tones = [], [], []
            p = paint(side, big)
            for j in range(n + 1):
                t = j / n
                y = (low + (high - low) * t) * FEMUR
                rim = wide * (sin(pi * t**0.86) ** 0.62) * (1 + 0.035 * sin(t * 23) + 0.05 * sin(t * 9 + 1))
                for i in range(k):
                    x = i / (k - 1)
                    d = rim * x
                    wave = 0.017 * x**2 * sin(t * 15 + big * 2) + 0.36 * d * x * (1 if big else 0.6)
                    vs.append((wave + 0.0022 * skin * (1 - x**6), y - 0.12 * d * (1 - 2 * t), side * (0.012 + d) + 0.035 * sin(pi * y / FEMUR) * FEMUR))
                    tones.append(p(t, x) if skin * side > 0 else mixed(p(t, x), 0xF8B3C3, 0.35))
                    if j and i:
                        b = j * k + i
                        f = (b - k - 1, b - k, b, b - 1)
                        fs.append(f if skin > 0 else tuple(reversed(f)))
            h.part(LOBE, vs, fs, colors=tones, smooth=True)
    spine(h, (0, FEMUR * 0.97, -0.018), (0, 0.6, -0.8), 0.035, 0.007)
    h.finish()

    h = Model("MtTibia")

    def shin(t, a):
        band = max(0, 1 - abs(((t * 3.2) % 1) - 0.5) * 6)
        return mixed(shaded([(0, 0xD0547A), (0.07, 0xF9BECB), (0.3, 0xFFF4EE), (0.9, 0xFCD5D8), (1, 0xC94A6E)], t), 0xEF93AB, 0.55 * band)

    line = limb(h, TIBIA, ((0, 0.018), (0.035, 0.0235), (0.12, 0.0175), (0.5, 0.0135), (0.92, 0.0125), (1.0, 0.0165)), -0.03, shin, 12)
    for j in range(9):
        t = 0.2 + j * 0.08
        for s in (-1, 1):
            spine(h, line(t) + V((s * 0.008, 0, 0.008)), (s * 0.5, 0.75, 0.6), 0.022, 0.0032)
    for s in (-1, 1):
        spine(h, line(0.985) + V((s * 0.01, 0, 0.006)), (s * 0.5, 0.9, 0.3), 0.045, 0.005)
    h.finish()

    h = Model("MtTarsus")
    foot(h, 0.27, 0.0115)
    h.finish()


def foot(h, length, r):
    """Five beads and two claws. It lies along y with its sole towards -z."""
    y = 0.0
    for j, share in enumerate((0.36, 0.2, 0.15, 0.12, 0.17)):
        l = share * length
        k = r * (1 - 0.09 * j)
        rows = [(k * 0.55, 0), (k * 0.85, 0.12 * l), (k * 0.8, 0.6 * l), (k * 1.2, 0.88 * l), (k * 0.7, l)]
        h.turn(SKIN, (0, y, 0), rows, mixed(0xFFF1EA, 0xEE8BA5, 0.15 + 0.17 * j), Q((1, 0, 0), -pi / 2), 11)
        if j < 4:
            h.ball((0, y + l * 0.92, -k * 0.75), (k * 0.75, k * 0.9, k * 0.5), 0xF4A2B5, SKIN, None, 8, 5)
        y += l * 0.97
    for s in (-1, 1):
        pts = curve((s * r * 0.4, y - 0.004, 0), (s * r * 1.8, y + 0.014, 0.004), (s * r * 2.8, y + 0.03, 0.0), (s * r * 2.6, y + 0.036, -0.014), 7)
        h.tube(pts, [0.0044 * (1 - 0.85 * i / 7) for i in range(8)], 0x8A2342, SKIN, 6)


FCOXA, FFEMUR, FTIBIA = 0.36, 0.5, 0.31


def arms():
    h = Model("MtArmCoxa")

    def tone(t, a):
        inner = max(0, cos(a + 0.6))
        return mixed(shaded([(0, 0xF6A9BA), (0.25, 0xFFF0EA), (0.8, 0xFFF7F1), (1, 0xF08CA6)], t), 0xF58FA9, 0.5 * inner)

    line = limb(h, FCOXA, ((0, 0.036), (0.08, 0.05), (0.4, 0.045), (0.8, 0.036), (0.95, 0.04), (1.02, 0.03)), 0.03, tone, 16, 0.86)
    for j in range(7):
        t = 0.2 + j * 0.095
        spine(h, line(t) + V((0, 0, 0.038)), (0, 0.25, 1), 0.024, 0.006, 0xE2738F)
    h.finish()

    h = Model("MtArmFemur")

    def tone(t, a):
        out = shaded([(0, 0xD0567A), (0.06, 0xF9C2CC), (0.25, 0xFFF4EE), (0.8, 0xFFF8F3), (0.96, 0xF08CA6), (1, 0xB93A5E)], t)
        # The inner face carries a painted eye, shown when it opens its arms.
        d = sqrt(((t - 0.36) / 0.13) ** 2 + ((a - pi) / 0.62) ** 2)
        if d < 1.3:
            spot = shaded([(0, 0x2B0614), (0.45, 0x6E1130), (0.62, 0xE8A23F), (0.8, 0xF7DDA0), (1.3, 0xFBD5D9)], d)
            return mixed(spot, out, max(0, d - 1) / 0.3)
        return out

    line = limb(h, FFEMUR, ((0, 0.026), (0.07, 0.042), (0.3, 0.071), (0.55, 0.062), (0.85, 0.038), (0.96, 0.036), (1.01, 0.024)), 0.03, tone, 22, 0.62, 38)

    # A crest along the back of the arm, like the edge of a sleeve.
    def crest(t, x):
        return mixed(shaded([(0, 0xF9B7C5), (0.5, 0xFFF6F1), (0.9, 0xFBC0CC), (1, 0xDB5F80)], t), 0xEC8FA8, 0.3 * (0.5 + 0.5 * cos(x * 14)))

    for j in range(5):
        t = 0.16 + j * 0.15
        size = 0.088 - 0.009 * j
        turn = Q((0, 1, 0), pi / 2) @ Q((0, 0, 1), 1.75 - 0.16 * j)
        lobe(h, line(t) - V((0, 0, 0.052 - 0.006 * j)), Q((1, 0, 0), -1.35 + 0.09 * j) @ Q((0, 1, 0), pi / 2), size, 0.05, crest, bend=0.25, ruffle=0.06, n=8, k=9, seed=j)
    # Two rows of spines hold what the shin closes on.
    for j in range(13):
        t = 0.24 + j * 0.057
        long = 0.05 if j % 3 == 1 else 0.029
        for s in (-1, 1):
            r = 0.055 * (1 - 0.45 * t)
            spine(h, line(t) + V((s * 0.02, 0, r)), (s * 0.24, -0.1, 1), long * (1.1 - 0.35 * t), 0.0062, 0x7A1838)
    for j in range(4):
        spine(h, line(0.17 + j * 0.045) + V((0, 0, 0.058)), (0.05, 0.1 - 0.12 * j, 1), 0.066 - 0.008 * j, 0.0078, 0x5B1029)
    h.finish()

    h = Model("MtArmTibia")

    def shin(t, a):
        return shaded([(0, 0xC4486C), (0.1, 0xF8B5C3), (0.4, 0xFFEFE9), (0.75, 0xF39BB0), (1, 0xA52B50)], t)

    line = limb(h, FTIBIA, ((0, 0.022), (0.08, 0.031), (0.4, 0.027), (0.8, 0.02), (1.0, 0.0165)), -0.055, shin, 14, 0.7, 22)
    for j in range(12):
        t = 0.16 + j * 0.068
        for s in (-1, 1):
            spine(h, line(t) + V((s * 0.01, 0, 0.018)), (s * 0.16, 0.42, 1), 0.024 + 0.011 * t, 0.0052, 0x7A1838)
    # The blade at its end, curved like a pruning knife.
    pts = curve((0, FTIBIA * 0.97, 0.0), (0, FTIBIA + 0.06, -0.004), (0, FTIBIA + 0.115, 0.03), (0, FTIBIA + 0.12, 0.085), 12)
    h.tube(pts, [0.0165 * (1 - 0.95 * (i / 12) ** 1.3) for i in range(13)], 0xFFFFFF, SKIN, 10, shape=lambda t, a, s: (s * (0.55 + 0.45 * abs(sin(a))), shaded([(0, 0xE27F98), (0.4, 0x9B1F44), (1, 0x2E0613)], t)))
    h.finish()

    h = Model("MtArmTarsus")
    foot(h, 0.25, 0.0095)
    h.finish()


def build():
    head()
    chest()
    body()
    abdomen()
    walking()
    arms()


NAMES = (
    "MtHead", "MtAntenna", "MtChest", "MtBody", "MtPadA", "MtPadB", *("MtRing%d" % i for i in range(7)), "MtCoxa", "MtFemur",
    "MtTibia", "MtTarsus", "MtArmCoxa", "MtArmFemur", "MtArmTibia", "MtArmTarsus",
)


def extras(surface):
    surface(SKIN, 0xFFFFFF, 0.0, 0.3)
    surface("MantisFace", 0xFFFFFF, 0.0, 0.3)
    surface(LOBE, 0xFFFFFF, 0.0, 0.42)
    surface(EYE, 0xFFFFFF, 0.0, 0.12)
