"""One brass-buckled pair of wings per member of the flying post."""

from math import pi
import numpy as np
from fauna import iris, groom, vane, whiskers
from sculpt import Clay, Coat, noise, bell, ramp
from studio import Model, X, Y, Z, Q, V, UP, white, dims, B, C, G, D, TIM
from wild import blend, coat
from airship import cream, night, E


def build():
    for i, color in enumerate(dims["stations"]["colors"]):
        h = Model("Hare" + str(i))
        wool = [0xF8E9C9, 0xB6693F, 0xB8C2CA, 0xFAE4C7, 0x734133][i]
        coat(
            h,
            [
                (0.071, 0.1, 0, 0.116, 0.163),
                (0.131, 0.232, 0, 0.231, 0.226),
                (0.277, 0.246, -0.027, 0.276, 0.247),
                (0.451, 0.206, -0.031, 0.213, 0.217),
                (0.573, 0.161, 0.024, 0.146, 0.156),
            ],
            lambda p, j, a: blend(color, 0xF7D896, 1 if j == 1 else 0),
            0,
            0.018,
            24,
            711 + i,
            "Wool",
        )
        for d in [-1, 1]:
            h.ball((d * 0.137, 0.079, 0.116), (0.124, 0.073, 0.176), wool, "Fur", Q(Y, 0.216 * d))
            h.ball((d * 0.207, 0.316, 0.147), (0.091, 0.131, 0.074), wool, "Fur", Q(Z, 0.284 * d))
            h.ball((d * 0.244, 0.386, -0.01), (0.078, 0.143, 0.147), color, D, Q(Z, -d * 0.176))
        for j in range(3):
            h.ball(
                (0, 0.229 + j * 0.091, 0.242 - 0.012 * j), (0.027, 0.027, 0.029), white, G, n=8, k=5
            )
        h.box((0, 0.314, -0.266), (0.374, 0.457, 0.186), 0.617, TIM, 0.043)
        h.box((0, 0.404, -0.372), (0.391, 0.211, 0.073), night, E, 0.031)
        h.pipe((0, 0.503, 0.023), 0.197, 0.041, 0xFFF5BF, D, UP, n=23, k=6)
        h.finish()
        h = Model("Face" + str(i))
        c = Clay((-0.38, -0.239, -0.327), (0.38, 0.312, 0.401), 0.012)
        c.press((0, 0.033, -0.026), (0.301, 0.221, 0.269))
        c.press((0, -0.025, 0.096), (0.253, 0.159, 0.179), soft=0.097)
        c.press((0.174, -0.061, 0.095), (0.124, 0.103, 0.129), both=True, soft=0.059)
        c.press((0.061, -0.068, 0.254), (0.097, 0.079, 0.09), both=True, soft=0.034)
        c.carve((0.173, 0.031, 0.203), (0.059, 0.06, 0.061), both=True, soft=0.012)

        def cheek(p, n):
            x, y, z = p.T
            a = np.abs(x)
            dot = noise(p, 0.019)
            coat = Coat(len(p), wool)
            coat.lay(0xFFF2DE, ramp(-0.043, -0.117, y + 0.014 * dot))
            blaze = bell(x, 0.009 * (i - 2), [0.04, 0.069, 0.026, 0.102, 0.032][i])
            coat.lay(0xFFFAE9, ramp(0.056, 0.224, z) * blaze)
            coat.lay(0xFFEAC4, ramp(0.198, 0.312, z) * ramp(0.067, -0.039, y))
            d = np.linalg.norm(np.stack((a, y, z), 1) - (0.173, 0.031, 0.203), axis=1)
            coat.lay(0x4C2924, 0.61 * ramp(0.087, 0.05, d)).dim(1 + 0.13 * dot)
            length = (
                (0.023 + 0.031 * ramp(0.13, 0.247, a))
                * ramp(0.047, 0.087, d)
                * ramp(0.356, 0.199, z)
            )
            return coat.c, length, np.stack((x * 2, y - 0.136, -0.36 + 0 * x), 1)

        groom(h, c, cheek, 5800)
        whiskers(h, (0.092, -0.081, 0.334), 0.269, count=6)
        h.ball((0, 0.171, -0.013), (0.324, 0.169, 0.263), color, D, n=23, k=12)
        h.pipe((0, 0.159, -0.008), 0.292, 0.033, 0.621, TIM, UP, n=28, k=6)
        for d in [-1, 1]:
            for k in range(3):
                h.ball(
                    (d * (0.209 + 0.017 * k), 0.158, 0.178 - 0.027 * k),
                    (0.011,) * 3,
                    white,
                    G,
                    n=7,
                    k=5,
                )
            q = Q(Y, d * 0.436)
            p = V((d * 0.118, 0.206, 0.233))
            h.ball(p, (0.106, 0.081, 0.051), night, E, q)
            h.pipe(p + 0.036 * (q @ Z), 0.096, 0.018, white, B, q, n=19, k=6)
            h.ball(p + 0.049 * (q @ Z), (0.078, 0.066, 0.019), 0x367C8C, E, q, n=14)
            h.ball(p + q @ V((-0.021, 0.026, 0.067)), (0.023, 0.014, 0.007), white, "Wick")
            h.ball((d * 0.299, 0.012, -0.031), (0.061, 0.119, 0.109), 0.711, TIM, n=15, k=8)
            h.pipe((d * 0.349, 0.011, -0.033), 0.083, 0.015, white, G, Q(Y, d * pi / 2), n=14)
        h.ball((0, -0.029, 0.346), (0.046, 0.031, 0.033), 0xB04C41, C)
        for d in [-1, 1]:
            h.tube(
                [(0, -0.042, 0.328), (0.016 * d, -0.077, 0.342), (0.043 * d, -0.079, 0.349)],
                0.006,
                0x482521,
                C,
                n=5,
            )
        h.finish()
    h = Model("Ear")
    c = Clay((-0.131, -0.054, -0.182), (0.131, 0.562, 0.117), 0.009)
    c.press((0, 0.224, -0.034), (0.087, 0.253, 0.068), rot=Q(X, -0.131))
    c.carve((0, 0.252, 0.026), (0.059, 0.199, 0.049), rot=Q(X, -0.131))

    def inner(p, n):
        x, y, z = p.T
        pink = ramp(0.068, 0.043, np.abs(x)) * ramp(-0.037, 0.003, z + 0.113 * y)
        coat = Coat(len(p), 0xFFEDC6).lay(0xEA8578, pink).lay(0xAD7855, 0.63 * ramp(0.361, 0.48, y))
        return coat.c, 0.018 + 0.008 * pink, np.stack((x, 0 * x + 0.717, z), 1)

    groom(h, c, inner, 2300)
    h.pipe((0, 0.064, -0.008), 0.076, 0.007, white, G, UP, n=18)
    h.finish()
    h = Model("Pupil")
    iris(h, (0, 0, 0), 0.0382, 0x8A421D, pupil=0.557, depth=1)
    h.finish()
    h = Model("Wing")
    for k in range(6):
        f = k / 5
        vane(
            h,
            (0, 0, 0),
            (0.184, 0.169 - 0.239 * f, 0.076),
            (0.41 - 0.119 * f, 0.268 - 0.429 * f, 0.012),
            Z,
            0.061,
            cream,
            tip=0xF4BF5B,
            mat=E,
            n=7,
        )
        vane(
            h,
            (0, 0, 0),
            (0.124, 0.099 - 0.117 * f, 0.082),
            (0.232, 0.146 - 0.23 * f, 0.073),
            Z,
            0.038,
            0xFFF9E4,
            mat=E,
            n=6,
        )
    h.rod((0, 0, 0.041), (0.361, 0.181, 0.066), 0.024, white, B, n=8)
    h.rod((0, 0, 0.042), (0.282, -0.143, 0.071), 0.016, white, G, n=7)
    h.finish()
