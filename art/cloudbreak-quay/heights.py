"""Braided suspension bridge, sandstone escarpments and green hill pastures."""

from math import pi, tau, sin, cos
from random import Random
from studio import Model, Z, Q, UP, white, scale, dims, B, G, TIM, D
from ornament import boardwalk
from coast import Rock, Shore
from airship import cream, poppy, teal, night, E

r = Random(6759)
dry = [0x957867, 0x986355, 0x815B4E, 0x795C51, 0x79655F]
cool = [0x4D5661, 0x62504A, 0x667977]
grass = [0x9CAC49, 0x718737, 0x9A9644]


def spire(h, x, z, w, d, height, n=10):
    cs = []
    vs = []
    fs = []
    theta = r.random() * tau
    rad = [r.uniform(0.816, 1.211) for i in range(n)]
    lean = r.uniform(-0.316, 0.331)
    c = r.choice(dry)
    crown = r.choice(grass)
    for j, (t, k, f) in enumerate(
        [
            (-0.481, 1.03, 0.418),
            (0.11, 1.01, 0.657),
            (0.341, 0.971, 0.74),
            (0.43, 1.008, 0.811),
            (0.744, 0.917, 0.891),
            (0.937, 0.881, 1),
            (0.991, 0.748, 1.091),
            (1, 0.391, 1.083),
        ]
    ):
        for i in range(n):
            a = theta + tau * i / n
            s = rad[i] * k * r.uniform(0.936, 1.067)
            vx = x + w * (cos(a) * s + lean * t)
            vz = z + d * (sin(a) * s + 0.166 * t)
            y = height * t + (sin(a + 1.23) * 0.27 + r.uniform(-0.127, 0.156)) * min(1, height * 0.41)
            if abs(vx) < 13.296 and vz > -2.169:
                y = min(y, 4.587 - 0.26**2 / (0.34 + max(0, y - 4.327)))
            if abs(vx) < 5.27:
                y = min(y, 2.164)
            vs.append((vx, y, vz))
            cs.append(scale(crown if j >= 6 else c, f * r.uniform(0.853, 1.094)))
            if j:
                u = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((u, u + n, b + n, b))
    fs.extend([tuple(range(n)), tuple(reversed(range(7 * n, 8 * n)))])
    h.part("Granite", vs, fs, colors=cs)


def cliffs():
    h = Model("Spurs")
    for sign in [-1, 1]:
        for x, z, w, d, H in [
            (9.6, -0.051, 4.036, 4.086, 4.516),
            (8.638, 2.39, 3.269, 2.461, 4.473),
            (10.53, -3.614, 2.33, 1.66, 6.37),
            (6.131, -2.79, 1.64, 1.83, 4.016),
            (12.833, 2.416, 1.736, 1.683, 3.47),
        ]:
            spire(h, sign * x, z, w, d, H, 14)
        for i in range(44):
            a = i * 2.389
            x = sign * (9.841 + 3.711 * cos(a))
            z = 0.071 + 3.914 * sin(a)
            spire(h, x, z, r.uniform(0.413, 1.347), r.uniform(0.613, 1.431), r.uniform(1.561, 5.181))
        for i in range(14):
            x = sign * (12.161 + 1.571 * sin(i * 2.43))
            spire(
                h,
                x,
                -4.416 + 1.524 * cos(i * 2.413),
                r.uniform(0.612, 1.571),
                r.uniform(0.832, 1.516),
                r.uniform(4.681, 8.711),
            )
        land = Shore(h, Rock(dry, cool, grass), 1237 + sign)
        for x, z in [(7.036, 4.229), (10.333, 4.211), (13.66, 0.23), (7.661, -5.326)]:
            land.mound(x * sign, z, 1.73, 1.66, 1.016, ring=11)
        land.gravel(
            [
                (x * sign, z, 0.562)
                for x, z in [
                    (12.35, 5.631),
                    (5.27, -4.718),
                    (5.07, 1.436),
                    (13.989, 2.357),
                    (7.194, 6.114),
                ]
            ],
            15,
        )
    h.finish()


def bridge():
    h = Model("Viaduct")
    for j in range(31):
        x = 0.429 * (j - 15)
        y = 2.536 + 1.457 * (x / 6.64) ** 2
        h.box(
            (x, y, 1.043),
            (0.409, 0.146, 1.16),
            0.671 + 0.156 * r.random(),
            TIM,
            0.018,
            Q(Z, x * 0.067),
        )
        for sign in [-1, 1]:
            z = 1.043 + 0.49 * sign
            h.rod((x, y - 0.204, z), (x, y + 1.087, z), 0.026, 0.748, D, n=7)
            h.bolt((x, y + 0.084, z), 0.036, B, UP)
    for sign in [-1, 1]:
        z = 1.043 + 0.49 * sign
        for dy in [-0.144, 1.014]:
            path = [
                (x, 2.536 + 1.457 * (x / 6.64) ** 2 + dy, z)
                for x in ((i - 22) * 0.311 for i in range(45))
            ]
            h.tube(path, 0.053, 0xCD964A, D, n=8)
    boardwalk(
        h,
        [(0, 2.592, 1.527), (-0.531, 2.567, 2.451), (0.114, 2.699, 3.939), (0, 2.741, 4.795)],
        1.16,
        16,
        True,
        teal,
    )
    for sign in [-1, 1]:
        for x in [-0.68, 0.68]:
            p = (x, 2.821, 5.458 + sign * 0.722)
            h.rod((p[0], -0.374, p[2]), p, 0.127, 0.611, TIM, n=13)
            h.pipe((p[0], 2.328, p[2]), 0.143, 0.019, white, B, UP, n=13)
    for i in range(9):
        h.box(
            (0, 2.766, 4.579 + i * 0.213),
            (1.991, 0.161, 0.201),
            0.526 + 0.243 * r.random(),
            TIM,
            0.021,
        )
    h.box((0, 3.509, 5.034), (1.257, 1.453, 0.441), 0.683, TIM, 0.054)
    h.rod((0, 3.762, 5.144), (0, 3.762, 5.401), 0.169, white, B, n=17)
    h.finish()
    h = Model("Return", dims["stations"]["rewind"])
    h.pipe((0, 0, 0), 0.713, 0.076, teal, E, n=38, k=9)
    h.pipe((0, 0, 0.066), 0.711, 0.021, white, G, n=42)
    h.rod((0, 0, -0.043), (0, 0, 0.096), 0.632, night, E, n=36)
    h.pipe((0, 0, 0.121), 0.407, 0.059, cream, E, n=32, start=-pi * 0.471, sweep=pi * 1.561)
    for a in [-1, 1]:
        h.rod((-0.426, -0.199, 0.122), (-0.38 + a * 0.176, 0.031, 0.122), 0.051, cream, E, n=9)
    h.rod((0.494, 0.419, 0.066), (0.494, 0.419, 0.317), 0.061, white, B)
    h.ball((0.494, 0.419, 0.297), (0.112, 0.109, 0.149), poppy, E)
    h.finish()


def build():
    cliffs()
    bridge()
