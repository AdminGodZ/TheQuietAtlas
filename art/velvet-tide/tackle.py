"""Mechanical bell, fly tackle and moored festival lamps."""

from math import sin, cos, pi, tau
from mathutils import Vector as V, Quaternion as Q
from studio import Model, dims, white, B, I, G, TIM, C, Y, Z, UP
from joinery import L, P, teal, claret, star


def bell():
    d = dims["bell"]
    y = d["length"]
    h = Model("Bell", d["at"])
    h.box((0, -0.042, 0), (0.511, 0.102, 0.166), 0.79, TIM, 0.015)
    h.rod((0, 0, -0.459), (0, 0, 0.486), 0.044, white, B, n=13)
    h.bolt((0, 0, 0.484), 0.063, G)
    for s in (-1, 1):
        h.rod((s * 0.176, 0, -0.01), (s * 0.103, -0.228, -0.01), 0.034, white, B, n=7)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.443, -y - 0.107),
            (0.455, -y - 0.067),
            (0.406, -y - 0.039),
            (0.367, -y + 0.034),
            (0.311, -0.565),
            (0.302, -0.438),
            (0.281, -0.316),
            (0.246, -0.232),
            (0.143, -0.168),
            (0.052, -0.137),
            (0.043, -0.226),
            (0.197, -0.276),
            (0.243, -0.377),
            (0.279, -0.608),
            (0.336, -y),
            (0.387, -y - 0.106),
        ],
        rot=UP,
        n=44,
        close=True,
    )
    for r, dy in ((0.442, -y - 0.081), (0.371, -y + 0.028), (0.311, -0.512), (0.251, -0.225)):
        h.pipe((0, dy, 0), r, 0.015, white, G, UP, n=34)
    for j in range(12):
        a = j * tau / 12
        q = Q(Y, a)
        p = V((0, -0.414, 0)) + q @ Z * 0.303
        star(h, p, 0.074, white, G, 8, pi / 4, q, 0.011)
    h.finish()
    h = Model("Clapper", V(d["at"]) + V((0, -0.187, 0)))
    h.rod((0, 0, 0), (0, -y + 0.13, 0), 0.013, white, I, n=8)
    h.ball((0, 0.187 - y, 0), (0.086, 0.087, 0.086), white, I, n=17, k=9)
    h.rod((0, -y + 0.111, 0), (0, -y - 0.038, 0), 0.021, white, B, n=8)
    h.ball((0, -y - 0.052, 0), (0.043, 0.056, 0.043), claret, P, n=9, k=6)
    h.finish()


def lotuses():
    spec = dims["float"]
    r = spec["radius"]
    half = spec["height"] / 2
    h = Model("Drift")
    h.turn(
        P,
        (0, 0, 0),
        [(r - 0.02, -half), (r, -half + 0.014), (r, half - 0.012), (r - 0.013, half)],
        teal,
        UP,
        n=28,
    )
    h.pipe((0, half - 0.011, 0), r - 0.005, 0.008, white, G, UP, n=26, k=5)
    h.turn(B, (0, half, 0), [(0.211, 0), (0.204, 0.034), (0.146, 0.081)], rot=UP, n=23)
    for j in range(2):
        for k in range(8):
            a = tau * (k + 0.51 * j) / 8
            q = Q(Y, a)
            p = V((0, half + 0.023, 0))
            vs = []
            fs = []
            shade = []
            for n in range(7):
                t = n / 6
                for i in range(5):
                    u = i / 2 - 1
                    width = (0.119 - j * 0.016) * sin(pi * t) ** 0.618 + 0.002
                    y = 0.055 * t + (0.163 + j * 0.078) * t * t + 0.049 * u * u * sin(pi * t)
                    z = 0.086 + t * (0.24 - 0.069 * j) - 0.031 * t * t
                    vs.append((u * width, y, z))
                    shade.append((0.871 + 0.129 * t, 0.269 + 0.371 * t + 0.239 * j, 0.125 + 0.19 * t))
                    if n * i:
                        m = len(vs) - 1
                        fs.append((m - 6, m - 5, m, m - 1))
            h.part(C, vs, fs, colors=shade, smooth=True, at=p, rot=q)
            h.tube(
                [
                    p
                    + q
                    @ V(
                        (
                            0,
                            0.057 * t + (0.163 + j * 0.078) * t * t,
                            0.091 + t * (0.24 - 0.069 * j) - 0.031 * t * t,
                        )
                    )
                    for t in [0, 0.2, 0.4, 0.6, 0.8, 1]
                ],
                0.005,
                white,
                G,
                n=4,
            )
    h.turn(
        L,
        (0, half + 0.077, 0),
        [(0.089, 0), (0.115, 0.111), (0.105, 0.262), (0.071, 0.306)],
        rot=UP,
        n=16,
    )
    for j in range(8):
        a = tau * j / 8
        h.rod(
            (0.113 * cos(a), 0.204, 0.113 * sin(a)),
            (0.106 * cos(a), 0.417, 0.106 * sin(a)),
            0.007,
            white,
            B,
            n=4,
        )
    h.pipe((0, 0.422, 0), 0.099, 0.011, white, G, UP, n=19, k=5)
    h.ball((0, 0.451, 0), (0.062, 0.072, 0.062), white, L, n=11, k=6)
    h.finish()


def build():
    bell()
    lotuses()
