"""Long ears, a blue silk scarf and four articulated legs."""

from math import sin, pi
from studio import Q, Y, X, UP, G, C, white, Model, bez
import numpy as np
from wild import coat, stripe
from fauna import iris, groom, brush, whiskers
from sculpt import Clay, Coat, noise, ramp, bell
from guardian import lapis, river

sand = 0xF69438
light = 0xFFF0BC
orange = 0xE45C1D
dark = 0x3D241C
pale = 0xF5CF84


def build():
    h = Model("Fennec")
    c = Clay((-0.382, -0.338, -0.63), (0.382, 0.42, 0.577), 0.016)
    c.press((0, 0, -0.026), (0.254, 0.238, 0.496))
    c.press((0, 0.052, 0.238), (0.254, 0.277, 0.248), soft=0.139)

    def back(p, n):
        x, y, z = p.T
        coat = Coat(len(p), sand).lay(light, ramp(0.049, -0.186, y) + ramp(0.332, 0.469, z))
        coat.lay(orange, 0.412 * ramp(0.043, 0.219, y)).dim(1 + 0.11 * noise(p, 0.022))
        return (
            coat.c,
            0.043 + 0.017 * ramp(-0.106, 0.427, z),
            np.stack((x, y - 0.189, -0.617 + 0 * z), 1),
        )

    groom(h, c, back)
    h.pipe((0, 0.163, 0.294), 0.286, 0.069, lapis, "Wool", UP, n=29, k=8)
    h.pipe((0, 0.171, 0.292), 0.331, 0.016, white, G, UP, n=27, k=6)
    h.ball((0, 0.017, 0.531), (0.09, 0.099, 0.046), white, G, n=14)
    h.ball((0, 0.017, 0.563), (0.054, 0.064, 0.029), river, C)
    for i in [-1, 1]:
        h.ball(
            (i * 0.217, 0.151, 0.061),
            (0.093, 0.064, 0.364),
            lapis,
            "Wool",
            Q(Y, -0.191 * i) @ Q(X, 0.21),
            12,
            6,
        )
    h.finish()
    h = Model("Snout")
    c = Clay((-0.576, -0.366, -0.446), (0.576, 0.396, 0.59), 0.013)
    c.press((0, 0.018, -0.032), (0.407, 0.301, 0.341))
    c.press((0, -0.055, 0.104), (0.354, 0.231, 0.241), soft=0.091)
    c.press((0.287, -0.096, 0.051), (0.16, 0.106, 0.202), both=True, soft=0.086)
    c.press((0, -0.013, 0.213), (0, -0.118, 0.405), 0.146, 0.081, soft=0.059)
    c.press((0.057, -0.133, 0.366), (0.088, 0.079, 0.103), both=True, soft=0.049)
    c.press((0, -0.195, 0.331), (0.083, 0.045, 0.116), soft=0.045)
    eye = (0.202, -0.014, 0.264)
    c.carve(eye, (0.097, 0.092, 0.103), both=True, soft=0.026)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        orbit = np.linalg.norm(np.stack((a, y, z), 1) - eye, axis=1)
        grain = noise(p, 0.019)
        bib = ramp(-0.031, -0.128, y + 0.029 * grain - 0.149 * a)
        coat = Coat(len(p), sand).lay(0xFFF1CA, bib)
        coat.lay(0xAD501B, ramp(0.172, 0.076, orbit))
        coat.lay(dark, ramp(0.112, 0.086, orbit))
        coat.lay(light, bell(a, 0.191, 0.076) * bell(y, 0.126, 0.037) * ramp(0.066, 0.197, z))
        coat.lay(0xFFF6DA, ramp(0.32, 0.413, z) * ramp(-0.039, -0.141, y))
        coat.dim(1 + 0.124 * grain)
        length = (
            (0.026 + 0.058 * ramp(0.218, 0.428, a))
            * (1 - 0.76 * ramp(0.29, 0.444, z))
            * ramp(0.082, 0.124, orbit)
        )
        return coat.c, length, np.stack((1.63 * x, y - 0.086, -0.45 + 0 * x), 1)

    groom(h, c, mask, 10100)
    h.ball((0, -0.076, 0.458), (0.079, 0.052, 0.054), 0x302126, C, n=21, k=14)
    for d in [-1, 1]:
        h.ball((0.038 * d, -0.082, 0.503), (0.017, 0.012, 0.008), 0x080818, C, n=9)
        h.tube(
            [
                (0, -0.104, 0.485),
                (0, -0.168, 0.46),
                (0.046 * d, -0.181, 0.449),
                (0.105 * d, -0.152, 0.449),
            ],
            [0.006, 0.008, 0.007, 0.003],
            dark,
            C,
            6,
        )
    whiskers(h, (0.102, -0.134, 0.451), 0.374, count=7)
    h.finish()
    h = Model("FoxEye")
    iris(h, (0, 0, 0), 0.0382, 0xAD5126, pupil=0.514, depth=1)
    h.finish()
    h = Model("Ear")
    c = Clay((-0.26, -0.096, -0.229), (0.26, 0.801, 0.167), 0.012)
    c.press((0, 0.197, -0.023), (0.18, 0.263, 0.113))
    c.press((0, 0.234, -0.021), (0, 0.676, -0.063), 0.133, 0.026, soft=0.066)
    c.carve((0, 0.269, 0.093), (0.126, 0.301, 0.099), soft=0.027)

    def lining(p, n):
        x, y, z = p.T
        inner = ramp(0.093, 0.059, np.abs(x)) * ramp(-0.016, 0.011, z)
        coat = Coat(len(p), sand).lay(light, ramp(-0.013, 0.071, z)).lay(0xD87560, inner)
        coat.lay(dark, ramp(0.533, 0.674, y))
        return coat.c, 0.028 + 0.041 * inner, np.stack((x, y * 0 + 0.781, z + 0.13), 1)

    groom(h, c, lining, 4600)
    h.ball((0, 0.159, -0.051), (0.089, 0.141, 0.038), sand, "Fur")
    h.finish()
    h = Model("Tail")
    path = [
        bez(
            (0, 0, 0),
            (0.066, -0.336, -0.564),
            (0.196, 0.376, -0.896),
            (0.086, 0.729, -0.743),
            k / 25,
        )
        for k in range(26)
    ]

    def paint_tail(p, t):
        coat = Coat(len(p), sand).lay(orange, 0.38 + noise(p, 0.031) * 0.184)
        return coat.lay(light, ramp(0.54, 0.667, t)).lay(dark, ramp(0.751, 0.875, t)).c

    brush(
        h, path, [0.047 + 0.133 * sin(pi * k / 25) ** 0.741 for k in range(26)], paint_tail, 0.082
    )
    for i, j, color in [(0, 15, orange), (15, 21, light), (21, 25, dark)]:
        stripe(
            h,
            path[i : j + 1],
            [0.024 + 0.087 * sin(pi * k / 25) ** 0.672 for k in range(i, j + 1)],
            [color] * (j - i + 1),
            0,
            0.033,
            n=15,
        )
    h.finish()
    for j, name in enumerate(["Haunch", "Leg"]):
        h = Model(name)
        coat(
            h,
            [
                (0, 0.068, 0, 0.072, 0.091),
                (0.051, 0.074, 0, 0.083, 0.096),
                (0.228, 0.109, 0, 0.121, 0.116),
                (0.321, 0.106, 0, 0.108, 0.113),
                (0.369, 0.064, 0, 0.064, 0.071),
            ],
            sand if not j else pale,
            0,
            0.014,
            14,
        )
        h.finish()
    h = Model("Foot")
    h.ball((0, 0.084, 0.02), (0.089, 0.075, 0.127), light, "Fur", n=14, k=8)
    for d in [-1, 0, 1]:
        h.ball((d * 0.044, 0.037, 0.091), (0.041, 0.034, 0.067), pale, "Fur", n=7, k=5)
    h.finish()
