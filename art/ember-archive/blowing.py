"""The glassblower's studio with a pitched copper roof and furnace porch."""

from math import sin, cos, pi, tau
from random import Random
from studio import Model, Y, Z, V, Q, B, TIM, I, G, UP, SIDE, white, dims
from ornament import lantern, roundel, steps, boardwalk
from dragon import E, A, F, cream, deep, rose, verdigris, turquoise
from kiln import bricks

r = Random(654)


def shop():
    s = dims["hut"]
    h = Model("Studio", s["at"])
    # Basalt foundation, tiled floor and smoked oak wall panels.
    h.box((0, -0.434, 0), (4.929, 0.794, 3.998), 0x644A43, "Scoria", 0.063)
    h.box((0, -0.049, 0), (4.997, 0.146, 4.091), 0.581, TIM, 0.041)
    for j in range(17):
        x = (j - 8) * 0.283
        h.box((x, 0.042, 0), (0.279, 0.083, 4.031), r.uniform(0.541, 0.964), TIM, 0.011)
        h.box((x, 1.857, -1.822), (0.281, 3.766, 0.148), 0x924333 if j % 2 else 0x853F33, E, 0.007)
    for d in [-1, 1]:
        x = d * 2.361
        for j in range(8):
            y = 0.226 + j * 0.426
            h.box((x, y, 0.031), (0.111, 0.419, 3.877), 0.561 + 0.11 * sin(j * 2.376), TIM, 0.009)
        for sign in [-1, 1]:
            roundel(
                h,
                (x + 0.071 * sign * d, 2.354, 1.016),
                0.591,
                Q(Y, d * sign * pi / 2),
                spokes=3,
                lit="Pearl",
                depth=0.146,
            )
        for z in [-1.716, 1.921]:
            h.box((x, 1.937, z), (0.216, 3.893, 0.213), 0.432, TIM, 0.031)
            for y in [0.216, 0.48, 2.914, 3.481]:
                h.box((x, y, z), (0.229, 0.066, 0.256), white, B, 0.018)
            h.beam(
                (x, 2.475, z),
                (x, 3.623, z - 0.679 * (1 if z > 0 else -1)),
                0.16,
                0.177,
                0x983729,
                E,
                0.011,
            )
        for j in range(9):
            z = -1.711 + 0.399 * j
            h.box((x + d * 0.071, 0.738, z), (0.081, 1.292, 0.373), r.choice(bricks), "Scoria", 0.019)
    h.finish()
    h = Model("WorkshopDoor", s["at"])
    h.box((0, 1.839, 1.876), (4.737, 3.671, 0.211), deep, E, 0.051)
    for j in range(18):
        x = (j - 8.5) * 0.253
        h.box(
            (x, 1.669, 2.01),
            (0.249, 3.361, 0.071),
            r.choice([0x9A3923, 0xAC472D, 0x7C3421]),
            E,
            0.017,
        )
    for d in [1, -1]:
        x = 1.609 * d
        h.box((x, 1.733, 2.121), (1.181, 2.124, 0.226), 0.46, TIM, 0.047)
        h.box((x, 1.821, 2.224), (0.974, 1.862, 0.143), white, "Pearl", 0.071)
        for j in range(3):
            h.rod(
                (x + (j - 1) * 0.291, 0.847, 2.307),
                (x + (j - 1) * 0.291, 2.797, 2.307),
                0.027,
                white,
                B,
                n=7,
            )
        for j in range(4):
            h.box((x, 1.021 + j * 0.476, 2.307), (1.026, 0.054, 0.037), verdigris, E, 0.013)
        h.box((x, 0.766, 2.257), (1.256, 0.137, 0.436), white, A, 0.024)
        h.box((d * 0.381, 1.341, 2.139), (0.733, 2.53, 0.131), verdigris, E, 0.027)
        for y in [0.48, 2.289]:
            h.box((d * 0.381, y, 2.224), (0.738, 0.09, 0.037), white, B, 0.013)
        h.pipe((0.179 * d, 1.371, 2.286), 0.111, 0.024, white, F, n=16)
        h.rod((d * 0.806, 0.087, 2.237), (d * 0.806, 3.116, 2.237), 0.078, white, A, n=11)
        h.beam((d * 2.32, 3.231, 2.167), (d * 2.32, 3.231, 2.787), 0.126, 0.099, white, B)
        lantern(h, (d * 2.32, 2.531, 2.747), 0.343, "Heat")
    roundel(h, (0, 2.838, 2.296), 0.512, spokes=6, lit="Fire")
    for j in range(4):
        h.box(
            (0, 0.082 - 0.237 * j, 2.337 + 0.276 * j),
            (2.249 + 0.09 * j, 0.19, 0.481),
            0.711,
            TIM,
            0.036,
        )
        h.box(
            (0, 0.148 - 0.237 * j, 2.548 + 0.276 * j),
            (2.143 + 0.101 * j, 0.049, 0.078),
            white,
            B,
            0.009,
        )
    h.finish()


def roof():
    h = Model("WorkshopRoof", dims["hut"]["at"])

    # A deep curved sweep of copper tiles with ridged hip joints.
    def p(x, t, side):
        u = abs(x / 2.651)
        return V((x, 4.841 - 1.461 * (t**0.717) + 0.274 * t * t * u**4, side * 2.517 * t))

    for d in [-1, 1]:
        for j in range(9):
            t = j / 9
            for i in range(14):
                x = (i - 6.5) * 0.384
                a = p(x, t, d)
                b = p(x, t + 0.123, d)
                h.beam(a, b, 0.091, 0.431, white, A, d=0.029)
        for i in range(15):
            x = (i - 7) * 0.384
            h.tube([p(x, t / 14, d) + Y * 0.071 for t in range(15)], 0.059, white, B, n=8)
            h.ball(p(x, 1, d) + Y * 0.071, (0.084, 0.091, 0.087), white, F, n=8, k=5)
        h.tube([p((j - 12) * 0.227, 1, d) + Y * 0.047 for j in range(25)], 0.073, white, G, n=9)
        # Triangular gables behind the eaves.
        x = d * 2.341
        for j in range(9):
            y = 3.391 + 0.148 * j
            h.box((x, y, 0), (0.124, 0.16, 3.728 - 0.416 * j), deep, E, d=0.012)
        roundel(h, (x + d * 0.097, 3.927, 0), 0.34, Q(Y, d * pi / 2), spokes=5)
    h.rod((-2.813, 4.892, 0), (2.811, 4.892, 0), 0.137, white, A, n=17)
    for j in range(13):
        x = (j - 6) * 0.419
        h.pipe((x, 4.891, 0), 0.154, 0.024, white, G, SIDE, n=11, k=5)
    for x, z, y in [(1.577, -0.783, 5.576), (1.091, -0.971, 5.143)]:
        h.rod((x, 3.92, z), (x, y, z), 0.223, white, A, n=16)
        h.ring((x, y, z), 0.311, 0.189, 0.221, white, B, UP, n=18)
        h.rod((x, y - 0.14, z), (x, y - 0.086, z), 0.216, white, I, n=13)
    h.finish()


def porch():
    h = Model("Path")
    boardwalk(
        h,
        [(0.387, 1.827, 2.794), (1.189, 1.918, 3.397), (3.214, 2.113, 3.441), (5.013, 2.164, 2.899)],
        1.333,
        23,
        True,
        deep,
    )
    boardwalk(
        h,
        [(4.841, 2.169, 2.976), (5.466, 1.971, 4.767), (4.938, 1.414, 4.923), (6.031, 1.369, 5.493)],
        1.081,
        15,
        True,
        deep,
    )
    steps(h, (-0.236, 2.014, 2.047), (-0.143, 1.147, 4.741), 1.276, 9)
    h.box((-0.047, 0.972, 5.116), (1.776, 0.173, 1.011), 0.657, TIM, 0.036)
    h.box((7.346, 1.103, 5.747), (2.761, 0.271, 1.177), 0.561, TIM, 0.046)
    for x, y, z in [
        (0.633, 1.923, 3.146),
        (3.641, 2.071, 3.317),
        (-0.637, 1.028, 5.371),
        (8.638, 1.178, 6.213),
    ]:
        h.rod((x, 0.231, z), (x, y + 0.417, z), 0.111, 0.479, TIM, n=13)
        h.pipe((x, y + 0.388, z), 0.131, 0.033, white, B, UP, n=17)
        lantern(h, (x, y + 0.756, z), 0.241)
    h.finish()


def build():
    shop()
    roof()
    porch()
    studio()
    panels()
    display()


def studio():
    s = dims["hut"]
    h = Model("Table", s["at"])
    x, y, z = s["bench"]
    for i in range(9):
        w = x - 1.28 + i * 0.32
        h.box((w, y, z), (0.312, 0.176, 1.276), r.uniform(0.536, 0.934), TIM, 0.011)
        for j in [-1, 1]:
            h.bolt((w, y + 0.089, z + j * 0.541), 0.019, B, UP)
    h.box((x, y - 0.186, z), (2.939, 0.187, 1.291), 0.491, TIM, 0.027)
    for d in [-1, 1]:
        for e in [-1, 1]:
            h.turn(
                TIM,
                (x + d * 1.22, 0.091, z + e * 0.491),
                [
                    (0.154, 0),
                    (0.136, 0.061),
                    (0.083, 0.161),
                    (0.086, 0.494),
                    (0.126, 0.566),
                    (0.117, 0.674),
                ],
                0.627,
                UP,
                n=13,
            )
            h.pipe((x + d * 1.22, 0.371, z + e * 0.491), 0.091, 0.017, white, B, UP, n=12)
    for dx in [-1, 1]:
        xx = x + dx * 0.692
        h.box((xx, 0.703, z + 0.594), (1.326, 0.387, 0.096), verdigris, E, 0.026)
        h.box((xx, 0.703, z + 0.636), (1.171, 0.293, 0.055), 0.764, TIM, 0.019)
        h.rod((xx, 0.703, z + 0.624), (xx, 0.703, z + 0.722), 0.061, white, B, n=11)
        h.pipe((xx, 0.646, z + 0.742), 0.094, 0.021, white, G, n=16)
    # Cradles are open at the top so the blowpipe can turn in place.
    rx, ry, rz = s["rod"]
    for u in [-0.543, 0.377]:
        h.box((rx + u, 1.119, rz), (0.097, 0.187, 0.334), deep, E, 0.016)
        for d in [-1, 1]:
            h.rod(
                (rx + u, 1.141, rz + d * 0.093), (rx + u, 1.321, rz + d * 0.093), 0.029, white, G, n=8
            )
    for j in range(5):
        xx = -2.007 + j * 0.231
        length = 0.041 + 0.033 * cos(j * 3.554)
        h.turn(
            [E, "Opal", "Glass", "Ruby", "Violet"][j],
            (xx, 1.037, 0.398),
            [
                (0.077, 0),
                (0.093, 0.057),
                (0.106, length + 0.153),
                (0.067, length + 0.249),
                (0.043, length + 0.271),
            ],
            cream,
            UP,
            n=14,
        )
        h.rod((xx, 1.288 + length, 0.398), (xx, 1.357 + length, 0.398), 0.051, 0.671, TIM, n=12)
    # A board of color samples next to the mould.
    for i, c in enumerate([0x2F8FA8, 0xCE4936, 0x644795, 0xC48323, 0x104D37, 0xBF7737]):
        h.box((-0.352 + 0.138 * i, 1.039, 0.437), (0.117, 0.031, 0.249), c, E, 0.013)
    h.finish()
    h = Model("Rod")
    h.rod((-0.896, 0, 0), (0.831, 0, 0), 0.028, white, I, n=13)
    h.rod((-0.927, 0, 0), (-0.684, 0, 0), 0.059, white, B, n=13)
    h.pipe((-0.716, 0, 0), 0.064, 0.011, white, G, SIDE, n=16)
    h.turn(
        "Heat",
        (0.8, 0, 0),
        [
            (0.039, -0.047),
            (0.069, -0.021),
            (0.092, 0.033),
            (0.182, 0.091),
            (0.211, 0.189),
            (0.201, 0.279),
            (0.139, 0.39),
            (0.017, 0.431),
        ],
        white,
        SIDE,
        n=26,
    )
    for d in [-1, 1]:
        for j in range(4):
            h.tube(
                [
                    (x + 0.8, r * cos(1.57 * j + d * t), r * sin(1.57 * j + d * t))
                    for t, (x, r) in zip(
                        [0, 0.47, 0.931, 1.136, 1.247],
                        [
                            (0.076, 0.166),
                            (0.143, 0.21),
                            (0.231, 0.217),
                            (0.334, 0.186),
                            (0.396, 0.131),
                        ],
                    )
                ],
                0.009,
                white,
                F,
                n=5,
            )
    h.finish()
    for j in range(2):
        h = Model("Tool" + str(j))
        h.rod((-0.246, 0, 0), (0.129, 0, 0), 0.021, white, I, n=8)
        h.rod((0.118, 0, 0), (0.248, 0, 0), 0.023, white, B, 0.033, n=8)
        h.pipe((-0.289, 0, 0), 0.054, 0.016, white, B, UP, n=16)
        h.rod((0, -0.016, 0), (0, 0.029, 0), 0.031, white, B, n=11)
        h.finish()


def panels():
    s = dims["hut"]
    o = V(s["at"]) + V(s["book"])
    h = Model("Shelf", o)
    h.box((0, 0, -0.481), (2.814, 2.213, 0.621), 0.579, TIM, 0.046)
    h.box((0, 0, -0.146), (2.839, 2.113, 0.133), white, G, 0.026)
    h.box((0, 0, -0.039), (2.681, 2.071, 0.071), 0x0F1532, E, 0.026)
    for sign in [-1, 1]:
        h.box((0, 1.063 * sign, -0.034), (2.827, 0.083, 0.117), 0.411, TIM, 0.013)
        h.box((1.249 * sign, 0, 0.007), (0.083, 2.094, 0.117), 0.438, TIM, 0.013)
        h.rod((1.249 * sign, -0.979, 0.211), (1.249 * sign, 0.987, 0.211), 0.021, white, G, n=12)
        for y in [-0.936, 0.936]:
            h.box((1.249 * sign, y, 0.044), (0.072, 0.114, 0.191), white, B, 0.007)
        for j in range(3):
            h.box(
                (0, sign * (0.966 - j * 0.076), 0.013),
                (0.259 - 0.051 * j, 0.027, 0.013),
                white,
                F,
                0.007,
            )
    h.finish()
    for sign in [-1, 1]:
        h = Model("Wing" + ("Left" if sign == -1 else "Right"))
        c = -sign
        h.box((c * 0.683, 0, 0), (1.226, 2.052, 0.104), 0.843, TIM, 0.016)
        h.box((c * 0.685, 0, 0.039), (1.13, 1.936, 0.064), white, B, 0.029)
        h.box((c * 0.685, 0, 0.076), (1.034, 1.81, 0.071), 0x0F3B40, E, 0.021)
        for y in [-0.663, 0.663]:
            h.box((c * 0.287, y, 0.109), (0.384, 0.066, 0.053), white, G, 0.016)
            h.bolt((c * 0.437, y, 0.143), 0.026, B)
        # A pair of hammered moth wings straddles the seam of the book.
        for i in range(5):
            angle = sign * (-0.851 + i * 0.391)
            end = V((c * 1.246, 0.017, 0.138))
            size = 0.237 + 0.143 * (i % 3)
            mid = end + V((sign * size * cos(angle), size * sin(angle) * sign, 0))
            q = Q(Z, angle)
            h.ball(mid, (size, 0.114, 0.051), white, G, q, n=13, k=7)
            h.ball(
                mid + Z * 0.034,
                (size * 0.789, 0.071, 0.031),
                rose if i % 2 else turquoise,
                E,
                q,
                n=11,
                k=6,
            )
        h.pipe((c * 1.219, -0.631, 0.176), 0.098, 0.024, white, G, n=18, k=6)
        h.rod((c * 1.213, -0.549, 0.114), (c * 1.213, -0.549, 0.19), 0.033, white, B, n=8)
        h.finish()


def display():
    s = dims["hut"]
    p = V(s["case"])
    h = Model("Showcase", V(s["at"]) + p)
    h.turn(
        TIM,
        (0, 0, 0),
        [
            (0.697, -1.708),
            (0.721, -1.611),
            (0.651, -1.531),
            (0.443, -1.431),
            (0.376, -0.741),
            (0.619, -0.624),
            (0.694, -0.583),
        ],
        0.617,
        UP,
        n=21,
    )
    for i in range(14):
        a = tau * i / 14
        h.rod(
            (0.416 * cos(a), -1.571, 0.416 * sin(a)),
            (0.401 * cos(a), -0.671, 0.401 * sin(a)),
            0.037,
            white,
            B,
            n=7,
        )
    for y in [-1.498, -0.696]:
        h.pipe((0, y, 0), 0.483, 0.036, white, G, UP, n=23)
    for j in range(7):
        a = 0.121 + pi * j / 6.11
        h.rod(
            (0.674 * cos(a), -0.56, -0.674 * sin(a)),
            (0.676 * cos(a), 0.778, -0.676 * sin(a)),
            0.043,
            white,
            A,
            n=8,
        )
    h.turn(
        A,
        (0, 0.77, 0),
        [(0.701, 0), (0.759, 0.091), (0.461, 0.219), (0.226, 0.46), (0.047, 0.513)],
        white,
        UP,
        n=26,
    )
    h.pipe((0, 0.818, 0), 0.766, 0.027, white, G, UP, n=26)
    lantern(h, (0, 1.436, 0), 0.176, "Pearl")
    h.finish()
    h = Model("Vase")
    h.rod((0, -0.536, 0), (0, -0.472, 0), 0.598, white, B, n=26)
    for i in range(5):
        a = tau * i / 5
        x = 0.379 * sin(a)
        z = 0.374 * cos(a)
        m = ["Sea", "Violet", "Heat", "Ruby", "Opal"][i]
        u = 0.47 + 0.173 * cos(2.681 * i)
        h.turn(
            m,
            (x, -0.459, z),
            [(0.1, 0), (0.14, 0.076), (0.166, 0.231), (0.112, 0.293), (0.047, u), (0.058, u + 0.071)],
            white,
            UP,
            n=17,
        )
        h.pipe((x, -0.383, z), 0.142, 0.017, white, G, UP, n=13, k=5)
    h.turn(
        "Fire",
        (0, -0.46, 0),
        [(0.14, 0), (0.19, 0.214), (0.092, 0.379), (0.086, 0.669), (0.116, 0.829), (0.074, 0.891)],
        white,
        UP,
        n=23,
    )
    h.finish()
