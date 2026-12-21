"""Armillary sphere, moving globes and the gilded 12-hour annulus."""

from math import cos, sin, tau, pi
from random import Random
from studio import Y, Z, X, Q, Model, white, B, G, dims, scale
from academy import plumb, fillet, enamel, royal, peacock, azure, wine, coral, pale, amethyst

r = Random(263)


def roman(h, p, i):
    text = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"][i]
    for j, ch in enumerate(text):
        o = p + X * 0.276 * (j - (len(text) - 1) * 0.5)
        if ch == "I":
            strokes = [(0, 0.333, 0, -0.333)]
        elif ch == "X":
            strokes = [(-0.107, 0.333, 0.107, -0.333), (0.107, 0.333, -0.107, -0.333)]
        else:
            strokes = [(-0.119, 0.333, 0, -0.346), (0.119, 0.333, 0, -0.346)]
        for a, b, c, d in strokes:
            h.rod(o + X * a + Y * b, o + X * c + Y * d, 0.024, white, G, n=6)
        for d in [-1, 1]:
            h.rod(o + X * -0.093 + Y * 0.333 * d, o + X * 0.093 + Y * 0.333 * d, 0.023, white, B, n=6)


def dial():
    h = Model("Dial", dims["dial"])
    radius = dims["radius"]
    h.ring((0, 0, 0), 9.096, 6.861, 0.879, royal, enamel, n=128, lip=0.116)
    for w, z, thick in [
        (6.842, 0, 0.174),
        (6.968, 0.447, 0.136),
        (7.317, 0.481, 0.099),
        (8.879, 0.471, 0.119),
        (9.124, 0, 0.177),
        (9.216, 0.276, 0.088),
    ]:
        h.pipe((0, 0, z), w, thick, white, fillet, n=128, k=9)
    for w in [7.161, 7.673, 8.794]:
        h.pipe((0, 0, -0.488), w, 0.086, white, B, n=94)
    for i in range(144):
        a = tau * i / 144
        d = plumb(a)
        if i % 12 == 0:
            continue
        h.box(
            d * 7.113 + Z * 0.563,
            (0.048, 0.291 if i % 3 == 0 else 0.157, 0.11),
            white,
            G,
            0.014,
            Q(Z, -a),
        )
        h.ball(d * 8.934 + Z * 0.539, (0.041, 0.063, 0.046), white, G, n=7, k=4)
        if i % 3 == 0:
            h.box(d * 9.239, (0.261, 0.37, 0.386), white, B, 0.024, Q(Z, -a))
            h.box(d * 9.378, (0.116, 0.059, 0.236), white, G, 0.011, Q(Z, -a))
    for i in range(12):
        a = i * tau / 12
        d = plumb(a)
        p = d * radius
        h.ring(p + Z * 0.631, 1.069, 0.864, 0.436, white, fillet, n=36, lip=0.046)
        h.turn(enamel, p, [(0.917, 0.471), (0.906, 0.673), (0.851, 0.854)], 0x0B1C39, n=36)
        h.pipe(p + Z * 0.87, 0.91, 0.037, white, G, n=36)
        h.pipe(p + Z * 0.856, 0.776, 0.024, 0x597597, enamel, n=32)
        roman(h, p + Z * 0.886, i)
        h.pipe(p - Z * 0.463, 0.762, 0.063, white, fillet, n=27)
        for j in range(8):
            b = j * tau / 8
            h.ball(p + plumb(b, 0.981) + Z * 0.861, (0.047, 0.047, 0.069), white, B, n=6, k=4)
        u = plumb(a + pi / 12)
        v = plumb(a + pi / 12 + pi / 2)
        m = u * 8.182
        for side in [-1, 1]:
            h.tube(
                [
                    m
                    + u * (0.337 * cos(t) + 0.092 * sin(t))
                    + side * v * (0.676 + 0.457 * sin(t))
                    + Z * 0.536
                    for t in [tau * k / 25 for k in range(26)]
                ],
                0.037,
                white,
                fillet,
                n=7,
            )
            h.ball(
                m + v * 0.813 * side + Z * 0.556,
                (0.116, 0.211, 0.186),
                peacock,
                enamel,
                Q(Z, -a - 0.261),
                12,
                7,
            )
        h.box(m + Z * 0.523, (0.439, 0.437, 0.216), white, fillet, 0.047, Q(Z, -a + 0.523))
        h.ball(m + Z * 0.64, (0.161, 0.166, 0.093), wine, enamel)
        for s in [-1, 1]:
            h.box(
                m - Z * 0.523 + u * 0.276 * s,
                (0.341, 0.341, 0.226),
                white,
                fillet,
                0.017,
                Q(Z, -a + 0.523),
            )
        if i in (0, 3, 9):
            length = 1.827 if i == 0 else 1.486
            h.tube(
                [p + d * y for y in [1.071, 1.389, length + 0.924]],
                [0.343, 0.229, 0.021],
                white,
                fillet,
                n=9,
            )
            for s in [-1, 1]:
                h.tube(
                    [
                        p + d * (1.211 + 0.75 * sin(t)) + plumb(a + pi / 2, s * 0.614 * cos(t))
                        for t in [pi * j / 19 for j in range(10)]
                    ],
                    0.06,
                    white,
                    B,
                    n=7,
                )
            h.ball(p + d * (length + 0.936), (0.137, 0.147, 0.139), white, "Corona")
        # Luminous bearings behind the annulus.
        h.ball(p - Z * 0.563, (0.517, 0.516, 0.143), royal, enamel)
    h.finish()
    for i in range(2):
        # The two pointers travel on separate bevels of the annulus.
        h = Model("Hand" + str(i))
        y0 = 6.909 if not i else 6.581
        h.ring((0, 0, 0), y0 + 0.083, y0 - 0.063, 0.112, white, B, n=96, lip=0.023)
        h.pipe((0, 0, 0.063), y0, 0.031, white, "Aether" if i else "Corona", n=83, k=5)
        for d in [-1, 1]:
            h.rod((d * 0.487, y0, 0), (0, y0 + 0.697, 0), 0.107, white, fillet, 0.034, 7)
        h.ball((0, y0 + 0.084, 0.021), (0.231, 0.243, 0.096), white, "Aether" if i else "Corona")
        for j in range(1 if not i else 4):
            t = (j - (1.5 if i else 0)) * 0.074
            h.ball(
                plumb(t, y0 - 0.314),
                (0.124, 0.231, 0.091),
                white,
                "Aether" if i else "Corona",
                Q(Z, -t),
            )
        h.finish()


def orbits():
    for j, (rad, w, _, _, _) in enumerate(dims["orbits"]):
        h = Model("Orbit" + str(j))
        h.pipe((0, 0, 0), rad, 0.049, white, fillet, n=88)
        h.pipe((0, 0, 0.036), rad + 0.074, 0.021, white, B, n=79, k=5)
        for i in range(27):
            a = tau * i / 27
            h.ball(plumb(a, rad), (0.077, 0.077, 0.051), white, G, n=7, k=4)
        h.ball((0, -rad, 0), (w * 0.36, w * 0.357, w * 0.36), white, B, n=14, k=7)
        h.finish()
        h = Model("Planet" + str(j))
        # Painted zonal bands on a sphere, all under the same rotating clearcoat.
        vs = []
        fs = []
        cols = []
        n = 46
        k = 31
        for a in range(k + 1):
            b = pi * (a / k - 0.5)
            for i in range(n):
                t = tau * i / n
                s = w * cos(b)
                vs.append((s * cos(t), w * sin(b), s * sin(t)))
                f = 0.427 + 0.334 * sin(b * 32 + sin(t) * 0.41) + 0.211 * cos(t * 3 + b * 13)
                cols.append(
                    scale([coral, azure, amethyst][j], 0.817 + 0.247 * f) if f < 0.761 else pale
                )
                if a:
                    q = (a - 1) * n + i
                    p = (a - 1) * n + (i + 1) % n
                    fs.append((q, q + n, p + n, p))
        h.part("Pearlescent", vs, fs, colors=cols, smooth=True)
        if j == 1:
            h.ring((0, 0, 0), w * 1.489, w * 1.142, 0.036, white, fillet, Q(X, 1.311), n=42)
            h.pipe((0, 0, 0), w * 1.53, 0.013, white, G, Q(X, 1.311), n=38)
        h.finish()
    h = Model("Globe")
    h.ball((0, 0, 0), (2.384, 2.384, 2.384), white, "Corona", n=64, k=42)
    h.finish()


def build():
    dial()
    orbits()
