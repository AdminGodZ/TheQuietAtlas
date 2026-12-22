"""Sculpted bathers, in head-local coordinates. The three poses share a rig."""

from math import pi, cos, sin, tau
from random import Random
import numpy as np
from fauna import groom, iris, whiskers, lip
from sculpt import Clay, Coat, ramp, noise
from studio import V, Q, X, Y, Z, Model, D, scale

F = "Fur"
nose = 0x4B2823
muzzle = 0x8E4A2F


def fruit():
    h = Model("Yuzu")
    n = 23
    k = 12
    vs = []
    fs = []
    colors = []
    r = Random(44)
    for i in range(k + 1):
        a = pi * (i / k - 0.5)
        for j in range(n):
            t = tau * j / n
            rad = 0.163 * cos(a) * (1 + 0.032 * sin(8 * t) * sin(a) ** 2 + r.uniform(-0.014, 0.014))
            vs.append((rad * sin(t), 0.144 * sin(a) * (1 - 0.136 * sin(a) ** 14), rad * cos(t)))
            colors.append(scale(0xFF9711, 0.846 + 0.147 * sin(a) + r.uniform(-0.149, 0.196)))
            if i:
                b = (i - 1) * n + j
                c = (i - 1) * n + (j + 1) % n
                if i == 1:
                    fs.append((b, c + n, b + n))
                elif i == k:
                    fs.append((b, c, b + n))
                else:
                    fs.append((b, c, c + n, b + n))
    h.part("Bamboo", vs, fs, colors=colors, smooth=True)
    h.rod((0, 0.126, 0), (-0.021, 0.178, 0), 0.014, 0x674A21, D, n=7)
    h.ball((0, 0.134, 0), (0.045, 0.013, 0.037), 0x52611F, D, n=8, k=5)
    for d in [-1, 1]:
        h.ball(
            (d * 0.081, 0.171, 0.006),
            (0.093, 0.017, 0.044),
            0x71822B if d == 1 else 0x39742C,
            D,
            Q(Z, d * 0.347),
            10,
            5,
        )
    h.finish()


def build():
    h = Model("Capybara")
    body = Clay((-0.818, -0.668, -1.326), (0.818, 0.866, 0.711), 0.031)
    body.press((0, -0.049, -0.236), (0.672, 0.493, 0.903), rot=Q(X, -0.061))
    body.press((0, 0.193, -0.105), (0.601, 0.434, 0.641), soft=0.177)
    body.press((0, 0.443, 0.015), (0.428, 0.311, 0.391), soft=0.127)

    def coat(p, n):
        x, y, z = p.T
        fine = noise(p, 0.031, 24)
        dry = ramp(-0.087, 0.219, y + 0.019 * fine)
        tint = Coat(len(p), 0x643620).lay(0xBA6334, dry)
        tint.lay(0xFCB869, 0.342 * ramp(0.13, 0.54, z) * dry).dim(1 + 0.141 * fine)
        return (
            tint.c,
            0.02 + 0.065 * dry,
            np.stack((0.54 * x, -0.621 + x * 0, -0.812 + z * 0.132), 1),
        )

    groom(h, body, coat, 8300)
    for sign in [-1, 1]:
        h.ball((sign * 0.424, 0.182, 0.206), (0.147, 0.139, 0.173), 0x944321, F, n=18, k=9)
        paw = Model(
            "Paw" + ("R" if sign == 1 else "L"), (0.453 * sign, 0.217, 0.206), parent=h.root
        )
        paw.ball((0, -0.096, 0.134), (0.148, 0.127, 0.233), 0xAB582C, F, Q(Y, sign * 0.13), 22, 11)
        for j in range(4):
            x = (j - 1.5) * 0.061
            p = V((x, -0.131, 0.301 - 0.017 * abs(j - 1.5)))
            paw.ball(p, (0.043, 0.061, 0.089), 0x844426, F, Q(Y, x * 1.61), 12, 7)
            paw.tube(
                [p + Z * 0.061, p + Z * 0.083, p + Z * 0.102 - Y * 0.019],
                [0.024, 0.021, 0.004],
                0x51281C,
                "Lacquer",
                7,
            )
        paw.finish()

    head = Model("CapyHead", (0, 0.704, 0.168), parent=h.root)
    c = Clay((-0.604, -0.444, -0.677), (0.604, 0.566, 0.994), 0.017)
    c.press((0, 0.093, -0.054), (0.497, 0.381, 0.521))
    c.press((0, 0.064, 0.191), (0.481, 0.342, 0.486), soft=0.148)
    c.press((0, -0.109, 0.186), (0.421, 0.243, 0.424), soft=0.136)
    c.press((0.269, -0.063, 0.303), (0.217, 0.211, 0.281), both=True, soft=0.132)
    c.press((0, -0.029, 0.566), (0.357, 0.257, 0.282), soft=0.102)
    c.press((0.162, -0.016, 0.632), (0.197, 0.198, 0.186), both=True, soft=0.107)
    c.press((0.115, -0.129, 0.732), (0.153, 0.104, 0.127), both=True, soft=0.047)
    c.press((0, -0.249, 0.56), (0.198, 0.097, 0.211), soft=0.113)
    eye = (0.412, 0.144, 0.421)
    c.carve(eye, (0.082, 0.081, 0.082), both=True, soft=0.023)

    def mask(p, n):
        x, y, z = p.T
        fine = noise(p, 0.018, 96)
        orbit = np.linalg.norm(np.stack((np.abs(x), y, z), 1) - eye, axis=1)
        tint = Coat(len(p), 0xBD6B32).lay(0xDA995A, 0.531 * ramp(0.039, 0.337, y))
        tint.lay(0xE8B577, 0.61 * ramp(-0.127, -0.29, y))
        pad = ramp(0.55, 0.793, z + 0.017 * fine)
        tint.lay(0x834425, pad).lay(0x61311E, ramp(0.149, 0.054, orbit)).dim(1 + 0.14 * fine)
        length = (
            (0.061 + 0.028 * ramp(0.101, -0.403, z)) * (1 - 0.91 * pad) * ramp(0.078, 0.152, orbit)
        )
        return tint.c, length, np.stack((x * 1.2, y - 0.059, -0.79 + 0.11 * z), 1)

    lip(head, groom(head, c, mask, 13400), -0.021, -0.144, 0.009, nose)
    whiskers(head, (0.191, -0.118, 0.846), 0.33, 0x694431, count=10)

    # A broad wet nose, with recessed nostrils and a short median groove.
    pad = Clay((-0.34, -0.154, 0.574), (0.34, 0.261, 0.962), 0.008)
    pad.press((0, 0.041, 0.751), (0.304, 0.152, 0.141))
    pad.press((0.173, 0.046, 0.767), (0.139, 0.092, 0.11), both=True, soft=0.056)
    pad.carve(
        (0.153, 0.052, 0.883),
        (0.056, 0.029, 0.058),
        both=True,
        rot=Q(Y, 0.429) @ Q(Z, 0.232),
        soft=0.014,
    )
    pad.carve((0, -0.105, 0.84), (0, -0.031, 0.888), 0.006, 0.003, soft=0.008)
    p, faces, n = pad.skin(4700)
    colour = Coat(len(p), 0x5B3023).lay(0x9A5942, 0.66 * ramp(0.146, 0.89, n[:, 1]))
    colour.dim(1 + 0.14 * noise(p, 0.009))
    head.part("Lacquer", p, faces, colors=colour.c.tolist(), smooth=True)
    for s in (-1, 1):
        tag = "L" if s < 0 else "R"
        head.ball(
            (s * 0.151, 0.052, 0.831),
            (0.044, 0.018, 0.026),
            0x210F12,
            "Lacquer",
            Q(Y, s * 0.414),
            n=14,
        )
        lens = Model("Iris" + tag, (s * eye[0], *eye[1:]), Q(Y, s * 0.781), head.root)
        iris(lens, (0, 0, 0), 0.0382, 0x7D4127, depth=1, pupil=0.57)
        lens.finish()
        head.tube(
            [
                (s * (0.342 + 0.014 * i), 0.232 + 0.012 * sin(pi * i / 8), 0.477 - 0.014 * i)
                for i in range(9)
            ],
            [0.002 + 0.012 * sin(pi * i / 8) for i in range(9)],
            0xE6AA6A,
            F,
            6,
        )
        ear = Model("Ear" + tag, (s * 0.307, 0.317, -0.209), parent=head.root)
        e = Clay((-0.246, -0.119, -0.201), (0.246, 0.328, 0.189), 0.0087)
        e.press((s * 0.074, 0.092, -0.031), (0.117, 0.161, 0.084), rot=Q(Z, -s * 0.604))
        e.carve((s * 0.082, 0.107, 0.024), (0.076, 0.111, 0.064), rot=Q(Z, -s * 0.601), soft=0.019)

        def lining(p, n):
            x, y, z = p.T
            tint = Coat(len(p), 0x6F3721).lay(
                0xC68054, ramp(0.071, 0.011, np.abs(x) - 0.31 * y) * ramp(-0.069, 0.041, z)
            )
            return (
                tint.c,
                0.026 + 0.019 * ramp(-0.039, 0.043, z),
                np.stack((x, y + 0.074, z + 0.062), 1),
            )

        groom(ear, e, lining, 2400)
        ear.ball((s * 0.046, 0.061, 0.006), (0.05, 0.051, 0.023), muzzle, F)
        ear.finish()
    head.finish()
    h.finish()
    fruit()
