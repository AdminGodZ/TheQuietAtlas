"""A vaulted glass gallery, four pivoting lanterns and their slide carriers."""

from math import pi, tau, sin, cos
from random import Random
from studio import Model, V, Z, Q, white, UP, SIDE, polar, dims, TIM, B, G, I, C
from dragon import E, A, F, deep, verdigris
from ornament import arabesque, lantern

r = Random(453)
night = 0x0B0F22
blue = 0x152636


def wall():
    # This assembly uses the centre of the glass as its local origin.
    h = Model("Vault")
    h.box((0, -0.16, -0.547), (11.967, 7.621, 0.774), 0.431, TIM, 0.081)
    h.box((0, 0, -0.143), (8.547, 6.783, 0.187), white, A, 0.072)
    h.box((0, 0, -0.071), (7.914, 6.451, 0.107), white, B, 0.039)
    h.box((0, 0, -0.041), (7.759, 6.217, 0.073), night, E, 0.024)
    # Concentric inlay, deliberately subdued under the illuminated enamel.
    for w in [0.499, 1.116, 1.838, 2.519, 2.844, 2.908]:
        h.pipe((0, 0, 0.002), w, 0.009, 0x453945, E, n=84, k=5)
    for i in range(48):
        a = tau * i / 48
        h.rod(
            polar(2.837 if i % 3 else 2.701, a, 0.007),
            polar(2.951, a, 0.007),
            0.016,
            0x78623D,
            C,
            n=6,
        )
        if i % 3 == 0:
            h.ball(polar(2.639, a, 0.008), (0.037, 0.035, 0.017), 0x805936, E, n=7, k=4)
    for d in [-1, 1]:
        for e in [-1, 1]:
            corner = V((d * 3.451, e * 2.671, 0.014))
            h.pipe(corner, 0.253, 0.026, white, B, n=23)
            for k in range(4):
                a = pi * k / 2
                h.ball(corner + polar(0.248, a), (0.166, 0.046, 0.039), white, G, Q(Z, a), n=11, k=5)
            h.ball(corner, (0.094, 0.088, 0.067), white, "Pearl", n=16, k=6)
        for j in range(5):
            x = d * (4.274 + 0.341 * j)
            h.box(
                (x, -0.163, -0.134), (0.32, 7.506, 0.278), 0.592 + 0.236 * cos(j * 1.93), TIM, 0.021
            )
        for i in range(7):
            arabesque(h, (4.781 * d, i * 0.843 - 2.437, 0.046), Q(Z, pi / 2), r=0.466)
        h.turn(
            B,
            (3.943 * d, -3.439, 0.021),
            [
                (0.166, 0),
                (0.222, 0.19),
                (0.143, 0.379),
                (0.097, 5.731),
                (0.128, 6.381),
                (0.211, 6.697),
                (0.139, 6.947),
            ],
            white,
            UP,
            n=16,
        )
        h.turn(
            A,
            (5.923 * d, -4.107, -0.067),
            [
                (0.291, 0),
                (0.334, 0.091),
                (0.214, 0.363),
                (0.184, 7.124),
                (0.331, 7.376),
                (0.253, 7.691),
            ],
            white,
            UP,
            n=19,
        )
        for y in [-2.927, 2.887]:
            lantern(h, (5.576 * d, y, 0.436), 0.35, "Heat")
        h.box((0, 3.172 * d, 0.014), (7.918, 0.142, 0.23), white, F, 0.033)
    for i in range(23):
        x = (i - 11) * 0.317
        h.box((x, -3.611, -0.084), (0.284, 0.679, 0.317), 0.561, TIM, 0.021)
        h.box((x, -3.517, 0.083), (0.126, 0.263, 0.051), white, B, 0.017)
    # Round gallery roof and black slate edge, continued onto the far face.
    h.box((0, 3.641, -0.31), (12.678, 0.373, 1.717), blue, E, 0.081)
    h.box((0, 3.454, -0.229), (12.426, 0.086, 1.651), white, B, 0.021)
    for j in range(4):
        t = j / 3
        w = 6.376 - 2.681 * t
        pts = [
            (
                w * (2 * k / 24 - 1),
                3.846 + 0.243 * j + 0.357 * ((2 * k / 24 - 1) ** 6),
                0.411 - 0.171 * j,
            )
            for k in range(25)
        ]
        for a, b in zip(pts, pts[1:]):
            h.beam(a, b, 0.268, 1.941 - 0.241 * j, white, A, 0.023)
        h.tube([V(z) + Z * (0.964 - 0.112 * j) for z in pts], 0.046, white, B, n=7)
    for j in range(25):
        x = (j - 12) * 0.466
        h.box((x, 0.073, -0.971), (0.442, 6.946, 0.171), 0.421 + 0.031 * sin(j * 2.7), TIM, 0.027)
    for u in [-1, 1]:
        for x in [1.57 * u, 3.87 * u]:
            h.pipe((x, 0.927, -1.073), 0.741, 0.066, white, G, n=29)
            h.rod((x, 0.927, -1.074), (x, 0.927, -1.117), 0.693, white, "Heat", n=24)
            for i in range(6):
                t = i * pi / 3
                p = V((x, 0.927, -1.141))
                h.rod(p, p + polar(0.687, t), 0.037, white, B, n=7)
    h.finish()


def deck():
    s = dims["stage"]
    h = Model("Gallery")
    for j in range(21):
        z = -0.689 + 0.241 * j
        h.box((0, -4.169, z), (12.861, 0.112, 0.229), r.uniform(0.381, 0.754), TIM, 0.017)
    for d in [-1, 1]:
        h.box((0, -3.986, 0.871 + 0.267 * d), (9.718, 0.14, 0.529), 0.762, TIM, 0.021)
        x = d * 6.167
        h.box((x, -3.719, 2.041), (0.384, 0.781, 5.092), verdigris, E, 0.046)
        for j in range(7):
            z = 0.411 + j * 0.643
            h.turn(
                B,
                (x, -3.391, z),
                [(0.137, 0), (0.119, 0.181), (0.062, 0.247), (0.064, 1.126), (0.131, 1.271)],
                white,
                UP,
                n=11,
            )
            if j % 3 == 1:
                lantern(h, (x, -1.752, z), 0.244)
        h.rod((x, -2.159, 0.266), (x, -2.159, 4.562), 0.063, white, G, n=13)
        x = d * s["atX"]
        z = s["glass"]
        # The chancel posts are tied back into the rock rather than floating.
        h.box((x, -4.141, z - 0.117), (1.97, 0.141, 1.921), white, A, 0.059)
        for y in [-s["atY"], s["atY"]]:
            b = y - 0.901
            h.turn(
                B,
                (x, b, z),
                [
                    (0.21, -0.284),
                    (0.521, -0.169),
                    (0.584, -0.107),
                    (0.606, -0.037),
                    (0.444, 0.041),
                    (0.256, 0.069),
                ],
                white,
                UP,
                28,
            )
            h.box((x, b - 0.267, z + 0.269), (1.132, 0.503, 0.584), deep, E, 0.061)
            h.box((x, b - 0.233, z + 0.594), (0.888, 0.389, 0.053), white, F, 0.021)
            h.box((x, b - 0.233, z + 0.634), (0.836, 0.349, 0.057), blue, E, 0.016)
            h.box((x, b - 0.233, z + 0.667), (0.599, 0.061, 0.038), white, B, 0.017)
        for u, v in [(-4.198, -3.026), (0.351, 0.787)]:
            h.rod((x, u, z), (x, v, z), 0.217, white, A, n=21)
            for t in [0.046, 0.871]:
                h.pipe((x, u * (1 - t) + v * t, z), 0.237, 0.049, white, G, UP, n=18)
        h.beam((x, 0.372, z), (x, -1.167, 0.083), 0.147, 0.181, white, B)
        for u in [-2.853, 0.931]:
            h.rod((x, u, z - 0.203), (x, u, 0.168), 0.107, 0.758, TIM, n=14)
            for j in range(3):
                h.pipe((x, u, 1.023 + j * 1.276), 0.126, 0.029, white, G, n=14)
    h.finish()


def lights():
    h = Model("Yoke")
    for d in [-1, 1]:
        x = d * 0.612
        h.rod((x, -0.731, 0), (x, 0, 0), 0.068, white, B, n=13)
        h.pipe((x, 0, 0), 0.131, 0.039, white, G, SIDE, n=17)
        h.rod((x * 0.874, 0, 0), (x * 1.177, 0, 0), 0.089, white, A, n=14)
        h.ball((x * 1.18, 0, 0), (0.071, 0.087, 0.081), white, F, n=9, k=5)
    h.rod((-0.676, -0.719, 0), (0.676, -0.719, 0), 0.063, white, B, n=13)
    h.rod((0, -0.819, 0), (0, -0.699, 0), 0.143, white, F, n=17)
    h.finish()
    h = Model("Lantern")
    h.turn(
        A,
        (0, 0, 0),
        [
            (0.26, -0.561),
            (0.311, -0.515),
            (0.289, -0.327),
            (0.406, -0.286),
            (0.449, -0.139),
            (0.436, 0.173),
            (0.397, 0.284),
            (0.261, 0.393),
        ],
        white,
        n=32,
    )
    h.rod((0, 0, -0.562), (0, 0, -0.594), 0.231, white, "Wick", n=28)
    h.rod((-0.516, 0, 0), (0.516, 0, 0), 0.058, white, I, n=11)
    for w, z in [(0.306, -0.516), (0.411, -0.282), (0.46, -0.156), (0.453, 0.174), (0.394, 0.283)]:
        h.pipe((0, 0, z), w, 0.024, white, G, n=24)
    for j in range(9):
        a = j * tau / 9
        h.box(polar(0.447, a, 0.003), (0.047, 0.09, 0.236), white, B, 0.009, Q(Z, a))
    h.finish()
    h = Model("Plate")
    h.rod((0, 0, 0.404), (0, 0, 0.473), 0.381, deep, E, n=28)
    h.pipe((0, 0, 0.467), 0.353, 0.033, white, G, n=26)
    h.rod((0, 0, 0.468), (0, 0, 0.502), 0.277, white, "Pearl", n=19)
    for j in range(8):
        a = tau * j / 8
        h.ball(polar(0.341, a, 0.493), (0.041, 0.041, 0.031), white, B, n=8, k=4)
        if j != 2:
            h.rod(polar(0.214, a, 0.518), polar(0.274, a, 0.518), 0.013, white, B, n=6)
    h.rod((0, 0.316, 0.513), (0, 0.113, 0.513), 0.083, white, F, 0.006, n=7)
    h.ball((0, 0, 0.513), (0.064, 0.064, 0.036), white, B, n=11, k=6)
    h.finish()
    h = Model("Shutter")
    h.rod((0, 0, 0), (0, 0, 0.094), 0.121, white, B, n=18)
    h.rod((0, 0, 0.074), (0, 0, 0.166), 0.148, white, "Pearl", n=9)
    h.pipe((0, 0, 0.129), 0.14, 0.019, white, G, n=18, k=6)
    h.finish()


def build():
    wall()
    deck()
    lights()
