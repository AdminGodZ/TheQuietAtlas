"""Nut porters in woollen waistcoats and the large nocturnal moth."""

from math import pi, sin
from studio import Model, V, X, Y, Z, Q, white, UP, bez, B, G, D, C
from wild import blend, stripe
from fauna import whiskers, brush, lip, groom, iris
from sculpt import Clay, Coat, noise, bell, ramp
import numpy as np
from ornament import leaf, blossom
from hamlet import teal, rose

fur = "Fur"
cream = 0xFFE7BE
auburn = 0xAE562B
honey = 0xE5A448
pink = 0xE88D79
sienna = 0x8D4428


def mouse():
    h = Model("Mouse")
    c = Clay((-0.513, -0.03, -0.66), (0.513, 1.082, 0.48), 0.021)
    c.press((0, 0.454, -0.112), (0.409, 0.342, 0.472))
    c.press((0, 0.659, -0.067), (0.349, 0.308, 0.348), soft=0.117)
    c.press((0.223, 0.267, -0.051), (0.214, 0.213, 0.291), soft=0.044, both=True)
    c.press((0.228, 0.102, 0.207), (0.119, 0.093, 0.211), soft=0.047, both=True)
    c.floor(0.012, 0.009)

    def vest(p, n):
        x, y, z = p.T
        grain = noise(p, 0.025, 382)
        coat = Coat(len(x), auburn).lay(honey, 0.54 * ramp(-0.18, 0.316, z))
        coat.lay(
            cream, ramp(0.163, 0.272, z - 0.23 * np.abs(x) + 0.029 * grain) * ramp(0.147, 0.296, y)
        )
        coat.dim(1 + 0.12 * grain)
        return coat.c, 0.054 * ramp(0.03, 0.18, y), np.stack((x, -1 + x * 0, z * 0.63 - 0.331), 1)

    groom(h, c, vest, 7400)
    for d in [-1, 1]:
        for j in [-1, 0, 1]:
            h.ball(
                (0.231 * d + 0.058 * j, 0.069, 0.378),
                (0.034, 0.042, 0.079),
                pink,
                C,
                Q(Y, 0.171 * j),
                14,
                8,
            )
    h.turn(
        D,
        (0, 0.744, -0.063),
        [(0.344, 0), (0.407, 0.036), (0.379, 0.131), (0.344, 0.161), (0.189, 0.141), (0.18, 0.018)],
        teal,
        UP,
        29,
        True,
    )
    h.pipe((0, 0.811, -0.063), 0.402, 0.009, white, G, UP, n=31)
    h.box((-0.29, 0.697, 0.231), (0.126, 0.398, 0.043), teal, D, 0.023, Q(Z, -0.256))
    h.ball((-0.238, 0.813, 0.257), (0.106, 0.078, 0.068), rose, D, n=14, k=8)
    blossom(h, (-0.239, 0.817, 0.321), 0.044, white, Q(), 5, G)
    h.finish()
    h = Model("Brush", (0.028, 0.326, -0.418))
    path = [
        bez(
            (0, 0, 0),
            (0.524, 0.108, -0.39),
            (0.756, -0.428, -0.317),
            (0.753, -0.161, 0.351),
            i / 20,
        )
        for i in range(21)
    ]

    def plume(p, t):
        coat = (
            Coat(len(p), sienna).lay(auburn, ramp(0.12, 0.419, t)).lay(cream, ramp(0.751, 0.833, t))
        )
        return coat.c

    brush(
        h,
        path,
        [0.111 - 0.048 * i / 20 + 0.084 * sin(pi * i / 20) for i in range(21)],
        plume,
        0.064,
    )
    stripe(
        h,
        path,
        [0.087 - 0.048 * i / 20 + 0.059 * sin(pi * i / 20) for i in range(21)],
        [sienna if i < 8 else auburn if i < 16 else cream for i in range(21)],
        0,
        0.037,
    )
    h.finish()
    h = Model("Face", (0, 1.144, 0.074))
    c = Clay((-0.491, -0.421, -0.511), (0.491, 0.446, 0.627), 0.015)
    c.press((0, 0.027, -0.017), (0.421, 0.351, 0.411))
    c.press((0, -0.101, 0.127), (0.362, 0.227, 0.312), soft=0.124)
    c.press((0, -0.058, 0.191), (0, -0.124, 0.453), 0.183, 0.098, soft=0.089)
    c.press((0.072, -0.147, 0.446), (0.126, 0.092, 0.119), both=True, soft=0.047)
    c.press((0, -0.209, 0.369), (0.124, 0.068, 0.121), soft=0.057)
    centre = (0.244, 0.053, 0.297)
    c.carve(centre, (0.093, 0.094, 0.094), both=True, soft=0.026)

    def face(p, n):
        x, y, z = p.T
        fine = noise(p, 0.019, 13)
        coat = Coat(len(p), auburn)
        coat.lay(honey, 0.77 * ramp(-0.171, 0.371, z))
        coat.lay(
            cream,
            ramp(-0.061, -0.159, y + 0.014 * fine - 0.041 * np.abs(x)) * ramp(-0.147, 0.171, z),
        )
        coat.lay(cream, 0.7 * bell(x, 0, 0.081) * ramp(0.314, 0.465, z))
        d = np.linalg.norm(np.stack((np.abs(x), y, z), 1) - centre, axis=1)
        coat.lay(0x49231D, ramp(0.152, 0.087, d)).dim(1 + 0.127 * fine)
        length = (0.061 - 0.051 * ramp(0.207, 0.552, z)) * ramp(0.079, 0.145, d)
        return coat.c, length, np.stack((x * 1.65, y - 0.12, -0.537 + 0 * x), 1)

    lip(h, groom(h, c, face, 10600), -0.115, -0.168, 0.006, 0x572822)
    whiskers(h, (0.108, -0.142, 0.559), 0.391, count=9)
    for d in [-1, 1]:
        side = "R" if d > 0 else "L"
        eye = Model("Pupil" + side, (centre[0] * d, *centre[1:]), Q(Y, 0.617 * d), h.root)
        iris(eye, (0, 0, 0), 0.0382, 0x7F492C, depth=1, pupil=0.534)
        eye.finish()
        ear = Model("Ear" + side, (d * 0.242, 0.216, -0.069), parent=h.root)
        c = Clay((-0.396, -0.182, -0.218), (0.396, 0.415, 0.159), 0.012)
        c.press((d * 0.122, 0.114, -0.029), (0.218, 0.231, 0.089), rot=Q(Y, d * 0.294))
        c.carve((d * 0.143, 0.119, 0.039), (0.171, 0.187, 0.082), rot=Q(Y, d * 0.294), soft=0.029)

        def lining(p, n):
            x, y, z = p.T
            r = np.hypot(x - 0.132 * d, y - 0.119)
            front = ramp(-0.078, -0.017, z + 0.29 * (x * d - 0.14))
            coat = Coat(len(p), sienna).lay(pink, ramp(0.187, 0.126, r) * front)
            coat.lay(0xF5AC79, 0.77 * bell(r, 0.188, 0.018) * front)
            return (
                coat.c,
                0.014 + 0.024 * ramp(0.143, 0.199, r),
                np.stack((x, y + 0.099, z + 0.067), 1),
            )

        groom(ear, c, lining, 3400)
        ear.ball((d * 0.086, 0.023, 0.012), (0.061, 0.043, 0.03), cream, fur, n=11, k=7)
        ear.finish()
    h.ball((0, -0.089, 0.551), (0.067, 0.056, 0.052), 0x562421, C, n=20, k=10)
    h.ball((-0.013, -0.071, 0.594), (0.019, 0.013, 0.004), pink, C, n=10, k=5)
    h.finish()
    h = Model("Paws", (0, 0.629, 0.333))
    for d in [-1, 1]:
        h.ball((d * 0.239, 0, -0.043), (0.11, 0.187, 0.107), auburn, fur, Q(X, -0.816), 18, 9)
        h.ball((d * 0.156, -0.046, 0.093), (0.079, 0.091, 0.117), pink, fur, Q(Z, d * 0.31), 14, 8)
        for j in range(3):
            h.ball(
                (d * (0.125 + j * 0.032), -0.063, 0.171),
                (0.024, 0.044, 0.039),
                cream,
                fur,
                n=8,
                k=5,
            )
    h.ball((0, 0.003, 0.162), (0.142, 0.194, 0.141), 0xAB5523, C, n=17, k=11)
    h.ball((0, 0.096, 0.167), (0.164, 0.113, 0.164), 0x6D3825, fur, n=18, k=8)
    h.rod((0, 0.148, 0.161), (0.031, 0.252, 0.193), 0.022, sienna, C, n=7)
    leaf(h, (0, 0.191, 0.189), (0.819, 0.337, 0.528), 0.183, 0.054, 0x679644)
    h.finish()
    h = Model("Bonnet")
    h.turn(
        D,
        (0, 0, 0),
        [(0.133, 0.02), (0.197, 0.065), (0.179, 0.117), (0.063, 0.199), (0.026, 0.259)],
        rose,
        UP,
        n=19,
    )
    h.pipe((0, 0.041, 0), 0.173, 0.021, white, B, UP, n=20)
    blossom(h, (0, 0.104, 0.184), 0.057, cream)
    h.finish()


def moth():
    h = Model("Moth")
    h.ball((0, 0, 0), (0.074, 0.212, 0.079), cream, fur, n=17, k=9)
    for d in [-1, 1]:
        h.tube(
            [(d * 0.029, 0.163, 0), (d * 0.069, 0.273, 0.068), (d * 0.153, 0.296, 0.091)],
            [0.009, 0.008, 0.003],
            teal,
            C,
            n=6,
        )
        h.ball((d * 0.047, 0.152, 0.056), (0.024, 0.024, 0.019), white, "Onyx")
    h.finish()
    h = Model("Wing")
    # The eyespots sit on two separate, scalloped membranes. The narrow hind
    # extension curls behind the lower lobe so the tips read even edge-on.
    for upper in (True, False):
        border = (
            [
                (0, 0.107),
                (0.143, 0.278),
                (0.354, 0.371),
                (0.56, 0.381),
                (0.51, 0.196),
                (0.419, 0.073),
                (0.251, 0.011),
                (0, 0),
            ]
            if upper
            else [
                (0, 0),
                (0.232, 0.057),
                (0.411, -0.053),
                (0.364, -0.177),
                (0.271, -0.258),
                (0.276, -0.407),
                (0.161, -0.546),
                (0.216, -0.373),
                (0.149, -0.24),
                (0.076, -0.173),
            ]
        )
        base = V((0.242, 0.155, 0.011) if upper else (0.199, -0.093, -0.024))
        pts, fs, tones = [], [], []
        n = len(border)
        for j in range(10):
            t = (j + 0.006) / 9.006
            for i, (x, y) in enumerate(border):
                p = base.lerp(V((x, y, base.z)), t)
                p.z += 0.051 * sin(pi * t)
                pts.append(p)
                tones.append(blend(0xAAFFD5, 0x268C89, 0.75 * t**3))
                if j:
                    a, b = n * j + i, n * j + (i + 1) % n
                    fs.append((a - n, a, b, b - n))
        h.part(D, pts, fs, colors=tones, smooth=True)
        h.part(D, pts, [f[::-1] for f in fs], colors=tones, smooth=True)
        h.tube(pts[-n:] + [pts[-n]], 0.009, 0x742B4C, D, 6)
        for i in range(n):
            h.tube(pts[i::n], [0.005 - 0.00036 * j for j in range(10)], teal, C, 4)
        for sign in [-1, 1]:
            p = base + Z * (0.062 if sign == 1 else -0.006)
            h.ball(p, (0.073, 0.062, 0.013), 0x482843, C, n=21, k=7)
            h.pipe(p + Z * sign * 0.009, 0.048, 0.009, white, G, n=20, k=5)
            h.ball(p + Z * sign * 0.016, (0.029, 0.037, 0.009), white, "Sea", n=14, k=6)
    h.finish()


def build():
    mouse()
    moth()
