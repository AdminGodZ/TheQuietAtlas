"""Cutaway musicians' cabin, upright action, ottoman, sheet music and stage fans."""

from math import sin, pi
from mathutils import Quaternion as Q, Vector as V
from studio import Model, white, B, G, TIM, D, C, UP, Y, dims
from joinery import (
    P,
    J,
    N,
    L,
    marine,
    green,
    teal,
    wine,
    claret,
    ink,
    vermilion,
    brass,
    star,
    frame,
    relief,
    column,
    lamp,
)

ivory = 0xEFDAA6
mahogany = 0x953C29


def salon():
    spec = dims["salon"]
    h = Model("Salon", spec["at"], Q(Y, spec["angle"]))
    h.box((0, 0.052, 0), (2.933, 0.103, 2.167), 0.771, TIM, 0.011)
    h.box((0, 1.292, -1.091), (2.874, 2.56, 0.134), 0.512, TIM, 0.013)
    for j in range(21):
        x = (j - 10) * 0.133
        h.box((x, 1.519, -1.017), (0.128, 1.973, 0.042), wine if j % 2 else 0x673029, P, 0.011)
        h.box((x, 1.528, -0.993), (0.007, 1.797, 0.009), brass, D)
    for y in (0.16, 1.281, 2.369):
        h.box((0, y, -0.984), (2.771, 0.046, 0.093), white, B, 0.009)
    for s in (-1, 1):
        h.box((s * 1.42, 1.259, -0.42), (0.124, 2.397, 1.359), teal, P, 0.017)
        x = s * 1.423
        h.box((x, 1.534, -0.408), (0.143, 1.33, 0.983), 0.693, TIM, 0.021)
        for j in range(4):
            for k in range(3):
                h.box(
                    (x, 1.126 + 0.39 * k, -0.741 + 0.222 * j),
                    (0.152, 0.349, 0.191),
                    white,
                    L if (j + k) % 5 else N,
                    0.008,
                )
        for z in (-0.944, 0.114):
            h.rod((x, 0.269, z), (x, 2.36, z), 0.07, white, B, n=9)
        for y in (0.41, 0.813, 2.218):
            h.box((x, y, -0.399), (0.175, 0.062, 1.32), white, B, 0.009)
    # Runner, curled corners and knotted golden warp.
    h.box((-0.108, 0.123, 0.423), (2.287, 0.039, 1.044), wine, D, 0.01)
    for s in (-1, 1):
        for j in range(35):
            x = -1.217 + j * 0.065
            h.rod(
                (x, 0.132, 0.423 + s * 0.496),
                (x + 0.009, 0.118, 0.423 + s * 0.592),
                0.008,
                ivory,
                D,
                n=4,
            )
        h.box((-0.108, 0.146, 0.423 + s * 0.428), (2.137, 0.01, 0.031), ivory, D, 0.003)
    for j in range(8):
        star(h, (-1.04 + j * 0.265, 0.145, 0.429), 0.116, brass, D, 8, pi / 4, UP, 0.006)
    # Tufted bench.
    for s in (-1, 1):
        for t in (-1, 1):
            x = -0.327 + 0.361 * s
            h.turn(
                TIM,
                (x, 0.144, 0.552 + 0.159 * t),
                [(0.044, 0), (0.037, 0.121), (0.073, 0.197), (0.054, 0.308)],
                0.61,
                UP,
                n=9,
            )
    h.box((-0.328, 0.453, 0.551), (0.911, 0.106, 0.501), 0.611, TIM, 0.021)
    h.box((-0.328, 0.52, 0.551), (0.934, 0.159, 0.521), 0x98452B, D, 0.061)
    for s in (-1, 1):
        for j in range(5):
            h.bolt((-0.618 + j * 0.144, 0.591, 0.554 + s * 0.097), 0.019, B, UP)
    h.finish()
    instrument(h.root)
    bureau(h.root)
    walls(spec)


def walls(spec):
    h = Model("SideCabin", spec["at"], Q(Y, spec["angle"]))
    h.box((0, 1.27, 1.041), (2.936, 2.377, 0.114), green, P, 0.013)
    h.box((0, 0.468, 1.129), (2.78, 0.693, 0.077), marine, P, 0.009)
    for j in range(7):
        x = (j - 3) * 0.361
        h.box((x, 1.526, 1.121), (0.326, 1.301, 0.103), 0.731, TIM, 0.014)
        for k in range(3):
            h.box(
                (x, 1.173 + k * 0.357, 1.176), (0.259, 0.319, 0.031), white, L if j % 2 else N, 0.012
            )
        h.rod((x, 0.956, 1.197), (x, 2.091, 1.197), 0.012, white, B, n=5)
        star(h, (x, 0.514, 1.19), 0.122, white, B, 8)
    for s in (-1, 1):
        x = s * 1.404
        h.box((x, 1.262, 0.61), (0.139, 2.408, 0.866), teal, P)
        column(h, (x, 0.135, 1.104), 0.066, 2.196)
        column(h, (x, 0.139, 0.275), 0.047, 2.223)
        for k in range(3):
            h.box((x, 1.559, 0.433 + k * 0.201), (0.151, 0.982, 0.163), white, N, 0.012)
    for y in (0.141, 0.824, 2.221, 2.352):
        h.box((0, y, 1.178), (2.932, 0.067, 0.088), white, B, 0.009)
    h.box((0, 2.476, 0), (3.082, 0.245, 2.351), wine, P, 0.015)
    # Shallow curved mansard roof with raised seams.
    for j in range(-8, 9):
        x = j * 0.182
        a = V((x, 2.557, -1.262))
        b = V((x, 2.977, 0.113))
        c = V((x, 2.531, 1.343))
        for f, t in ((a, b), (b, c)):
            h.beam(f, t, 0.123, 0.178, white, J, 0.021)
            if j % 2 == 0:
                h.rod(f + Y * 0.061, t + Y * 0.061, 0.021, white, B, n=7)
    h.rod((-1.63, 2.986, 0.112), (1.63, 2.986, 0.112), 0.092, white, B)
    for j in range(12):
        h.ball((-0.142 * 9 + j * 0.235, 2.467, 1.297), (0.037, 0.047, 0.037), white, L, n=7, k=5)
    h.finish()


def instrument(parent):
    h = Model("Pianoforte", dims["salon"]["board"], parent=parent)
    h.box((0, -0.119, -0.189), (2.031, 1.467, 0.268), 0.513, TIM, 0.026)
    h.box((0, 0.376, -0.008), (2.039, 0.552, 0.166), 0.791, TIM, 0.02)
    h.box((0, 0.384, 0.089), (1.919, 0.443, 0.051), marine, P, 0.016)
    frame(h, (0, 0.381, 0.127), 1.914, 0.413, 0.017, 0.022, white, B)
    for s in (-1, 1):
        h.box((0.969 * s, -0.054, 0.161), (0.116, 0.211, 0.498), 0.637, TIM, 0.027)
        h.turn(
            TIM,
            (s * 0.934, -0.863, 0.307),
            [
                (0.066, 0),
                (0.046, 0.167),
                (0.086, 0.216),
                (0.045, 0.51),
                (0.08, 0.629),
                (0.061, 0.714),
            ],
            0.711,
            UP,
            n=12,
        )
        h.pipe((s * 0.934, -0.664, 0.307), 0.078, 0.011, white, B, UP)
        star(h, (s * 0.674, 0.396, 0.139), 0.169, white, B, 10, 0)
        for j in range(6):
            h.box((s * (0.073 + 0.065 * j), -0.442, -0.046), (0.039, 0.49, 0.062), 0.689, TIM, 0.003)
    h.box((0, 0.683, -0.123), (2.109, 0.091, 0.396), 0.553, TIM, 0.023)
    h.box((0, -0.137, 0.137), (2.042, 0.092, 0.559), 0.742, TIM, 0.015)
    h.box((0, -0.106, 0.418), (2.044, 0.029, 0.026), white, B)
    h.box((0, 0.109, 0.049), (1.814, 0.018, 0.071), claret, D)
    for i in range(3):
        x = (i - 1) * 0.145
        h.rod((x, -0.716, 0), (x, -0.76, 0.177), 0.027, white, B, n=8)
        h.ball((x, -0.759, 0.211), (0.043, 0.021, 0.088), white, G, n=10, k=5)
    # Folded partitura, loose folios and a pencil in the groove.
    for s in (-1, 1):
        p = V((s * 0.177, 0.412, 0.18))
        q = Q(Y, -0.129 * s)
        h.box(p, (0.351, 0.391, 0.023), ivory, D, 0.006, q)
        for j in range(10):
            yy = 0.296 + 0.024 * j
            h.rod((s * 0.034, yy, 0.181), (s * 0.313, yy, 0.217), 0.003, ink, C, n=4)
            if j % 2 == 0:
                x = s * (0.142 + 0.076 * sin(j))
                h.ball((x, yy, 0.208), (0.014, 0.009, 0.011), ink, D, n=6, k=4)
    h.box((0, 0.198, 0.168), (0.872, 0.049, 0.177), 0.81, TIM)
    h.rod((-0.226, 0.244, 0.221), (0.276, 0.25, 0.215), 0.014, vermilion, C, n=6)
    h.finish()
    h = Model("PianoKey")
    h.box((0, 0.013, 0.207), (0.122, 0.041, 0.367), ivory, C, 0.006)
    h.box((0, -0.021, 0.207), (0.119, 0.035, 0.363), 0.673, TIM, 0.005)
    h.finish()
    h = Model("PianoSharp")
    h.box((0, 0.068, 0.141), (0.066, 0.037, 0.192), ink, C, 0.006)
    h.finish()


def bureau(parent):
    h = Model("Bureau", dims["salon"]["drawer"], parent=parent)
    for s in (-1, 1):
        h.box((s * 0.283, -0.141, 0), (0.043, 0.967, 0.694), 0.691, TIM, 0.013)
        h.bolt((0.281 * s, 0.119, 0.347), 0.016, G)
    h.box((0, 0.291, 0), (0.597, 0.083, 0.679), 0.787, TIM, 0.014)
    for j in range(3):
        y = -0.492 + j * 0.164
        h.box((0, y, 0), (0.518, 0.172, 0.691), 0.679, TIM, 0.006)
        h.box((0, y, 0.343), (0.466, 0.133, 0.033), teal, P, 0.011)
        h.bolt((0, y, 0.378), 0.029, G)
    for k in range(3):
        h.box(
            (-0.099, 0.368 + 0.067 * k, 0.061),
            (0.379, 0.059, 0.291),
            [wine, green, ink][k],
            D,
            0.009,
            Q(Y, 0.128 * k),
        )
    lamp(h, (0.139, 0.331, -0.163), 0.815)
    h.finish()
    t = Model("Drawer", (0, 0.085, 0), parent=h.root)
    t.box((0, -0.11, 0), (0.501, 0.036, 0.651), 0.819, TIM, 0.006)
    for s in [-1, 1]:
        t.box((s * 0.238, 0.008, 0), (0.031, 0.229, 0.64), 0.71, TIM, 0.007)
    t.box((0, 0.011, -0.303), (0.47, 0.212, 0.042), 0.619, TIM)
    for j in range(3):
        t.box((-0.02, 0.015 * j - 0.072, 0), (0.301, 0.016, 0.512), ivory, D, 0.004, Q(Y, 0.107 * j))
    t.pipe((0, -0.021, 0.118), 0.086, 0.016, white, B, n=18, rot=UP)
    t.rod((0.019, -0.031, 0.162), (0.042, 0.018, -0.221), 0.022, white, G, n=7)
    t.box((0, 0, 0.331), (0.497, 0.261, 0.031), 0.816, TIM, 0.007)
    t.box((0, 0, 0.351), (0.466, 0.208, 0.016), claret, P, 0.006)
    t.ball((0, 0, 0.394), (0.061, 0.039, 0.044), white, B, n=11, k=6)
    t.finish()


def fan():
    h = Model("Ribbon")
    relief(
        h,
        [
            (-0.019, 0.049),
            (-0.081, 0.596),
            (-0.091, 0.739),
            (0, 0.758),
            (0.091, 0.739),
            (0.081, 0.596),
            (0.017, 0.049),
        ],
        -0.001,
        0.005,
        vermilion,
        D,
    )
    for r, c in ((0.404, ivory), (0.561, ivory), (0.614, ink), (0.646, ivory), (0.738, ivory)):
        h.box((0, r, 0), (0.231 * r, 0.019, 0.002), c, C, 0.001)
    h.rod((0.005, 0.051, 0.002), (0.079, 0.737, 0.002), 0.005, white, G, 0.009, n=5)
    star(h, (0, 0.513, 0.003), 0.04, white, G, 5, pi / 2, depth=0.003)
    h.finish()


def build():
    salon()
    fan()
