"""Fitted interior of the shelter and the travellers' little library."""

from math import cos, sin, tau
from random import Random
from mathutils import Quaternion as Q
from studio import Model, white, B, G, I, C, D, TIM, Y, Z, UP, SIDE
from glove import spline

rng = Random(5127)
brass = 0xE1A355
ivory = 0xF4CE87
paper = 0xE0B780
burgundy = 0x79312B
teal = 0x1E464E
tonal = (0x763222, 0x3B2927, 0x214048, 0x724635, 0xA77440, 0x285A56, 0x473A38)


def book(h, x, y, w, d, height, colour):
    z = 0.164 + 0.011 * rng.random()
    h.box((x, y + height * 0.5, z - d * 0.5), (w - 0.012, height - 0.016, d), paper, D, 0.004)
    for s in (-1, 1):
        h.box(
            (x + s * (w * 0.5 - 0.004), y + height * 0.5, z - d * 0.5),
            (0.009, height, d + 0.011),
            colour,
            D,
            0.002,
        )
    h.box((x, y + height * 0.5, z), (w + 0.001, height, 0.044), colour, C, 0.011)
    for gap in (0.024, 0.037, height - 0.031):
        h.box((x, y + gap, z + 0.022), (w - 0.003, 0.007, 0.004), white, G, 0.001)
    h.box((x, y + height * 0.643, z + 0.022), (w * 0.62, 0.064, 0.005), 0x251C14, C, 0.002)
    for i in range(3):
        h.box(
            (x, y + height * 0.643 + (i - 1) * 0.014, z + 0.026),
            (w * rng.uniform(0.241, 0.476), 0.004, 0.002),
            brass,
            C,
            0.0,
        )


def archive():
    h = Model("Archive", (-0.536, 0, -1.938))
    for y in (0.183, 0.622, 1.076, 1.51):
        h.box((0, y, 0), (2.372, 0.071, 0.514), 0.671, TIM, 0.009)
        h.box((0, y + 0.017, 0.262), (2.318, 0.021, 0.014), white, B, 0.003)
    for s in (-1, 1):
        h.box((s * 1.134, 0.764, 0.004), (0.104, 1.533, 0.542), 0.804, TIM, 0.012)
        h.box((s * 1.127, 0.77, 0.277), (0.094, 1.443, 0.023), 0.569, TIM, 0.007)
        for j in range(4):
            h.bolt((s * 1.129, 0.172 + 0.442 * j, 0.284), 0.024, B)
        h.box((s * 1.129, 1.534, 0), (0.172, 0.082, 0.622), white, TIM, 0.011)
    h.box((0, 0.844, -0.23), (2.212, 1.376, 0.037), 0.427, TIM)
    for k, y in enumerate((0.218, 0.6575, 1.112)):
        x = -1.066
        while x < 1:
            w = rng.uniform(0.087, 0.171)
            if x + w > 1.042:
                break
            book(h, x + w / 2, y, w, 0.33, rng.uniform(0.222, 0.344), rng.choice(tonal))
            x += w + 0.006
    for s in (-1, 1):
        for j in range(3):
            x = s * (0.829 + j * 0.089)
            base = 1.556
            t = 1.671 + 0.093 * cos(j * 2.44 + s)
            h.rod((x, base, 0.087), (x, t, 0.087), 0.033, 0xE8A359, D, n=12)
            h.pipe((x, base + 0.032, 0.087), 0.036, 0.005, white, B, UP, n=10, k=4)
            h.ball((x, t + 0.031, 0.087), (0.022, 0.042, 0.018), white, "Opal", n=8, k=5)
        h.box((s * 0.935, 1.563, 0.087), (0.348, 0.029, 0.144), white, B, 0.007)
        h.box((s * 1.051, 2.258, -0.439), (0.081, 1.526, 0.081), 0.571, TIM)
    # Dark lacquered plaque and two strips of chased botanical ornament.
    y = 2.449
    h.box((0, y, -0.367), (2.491, 1.712, 0.119), 0.55, TIM, 0.021)
    h.box((0, y, -0.299), (2.402, 1.629, 0.03), white, B, 0.013)
    h.box((0, y, -0.278), (2.329, 1.563, 0.022), 0x0B2531, C, 0.009)
    h.rod((0, y, -0.269), (0, y, -0.193), 0.777, 0x152331, C, n=52)
    h.pipe((0, y, -0.218), 0.784, 0.018, white, B, n=64)
    for s in (-1, 1):
        h.box((s * 1.12, y, -0.267), (0.009, 1.49, 0.012), white, G, 0.002)
        h.box((0, y + s * 0.744, -0.267), (2.245, 0.009, 0.012), white, G, 0.002)
        for j in range(7):
            h.bolt((s * 1.216, y + 0.255 * (j - 3), -0.301), 0.021, G)
        for t in (-1, 1):
            spline(
                h,
                [
                    (s * 0.384, y + t * 0.694, -0.257),
                    (s * 0.798, y + t * 0.688, -0.257),
                    (s * 0.859, y + t * 0.371, -0.257),
                    (s * 0.977, y + t * 0.092, -0.257),
                ],
                0.008,
                white,
                G,
                n=15,
            )
            for i in range(10):
                x = s * (0.582 + 0.056 * i - 0.00155 * i * i)
                a = y + t * (0.673 - 0.0054 * i * i)
                h.ball(
                    (x, a, -0.254),
                    (0.018, 0.063, 0.009),
                    brass,
                    C,
                    Q(Z, s * t * (0.118 * i + 0.14)),
                    n=7,
                    k=5,
                )
            h.pipe((s * 0.979, y + t * 0.492, -0.25), 0.064, 0.009, white, G, n=16, k=5)
            h.ball((s * 0.979, y + t * 0.492, -0.254), (0.041, 0.061, 0.012), burgundy, C, n=7, k=4)
    # Three rolls and a travel inkpot on the bookcase.
    for j in range(3):
        z = 0.127 if j == 0 else -0.019 if j == 1 else 0.049
        y = 1.613 if j < 2 else 1.736
        h.rod((-0.546, y, z), (0.024, y, z), 0.068, paper, D, n=15)
        for x in (-0.451, -0.088):
            h.pipe((x, y, z), 0.071, 0.009, 0x933421, C, SIDE, n=14, k=5)
    h.turn(
        I,
        (0.443, 1.546, 0.088),
        [(0.097, 0), (0.106, 0.031), (0.093, 0.107), (0.056, 0.126), (0.047, 0.174)],
        rot=UP,
        n=14,
    )
    h.pipe((0.443, 1.711, 0.088), 0.049, 0.009, white, G, UP, n=14)
    h.finish()


def brazier():
    h = Model("Brazier", (-2.121, 0, 0.177))
    h.turn(
        I,
        (0, 0, 0),
        [
            (0.341, 0.018),
            (0.424, 0.053),
            (0.426, 0.116),
            (0.366, 0.16),
            (0.366, 0.941),
            (0.411, 1.022),
            (0.416, 1.083),
            (0.191, 1.103),
        ],
        rot=UP,
        n=36,
    )
    for y in (0.088, 0.217, 0.856, 0.979, 1.061):
        h.pipe((0, y, 0), 0.417 if y in (0.088, 1.061) else 0.367, 0.019, white, B, UP, n=36)
    for j in range(15):
        a = j * tau / 15
        h.box(
            (0.368 * sin(a), 0.546, 0.368 * cos(a)),
            (0.142, 0.586, 0.026),
            teal if j % 2 else 0x376568,
            C,
            0.011,
            Q(Y, a),
        )
        h.bolt((0.37 * sin(a), 0.908, 0.37 * cos(a)), 0.026, B, Q(Y, a))
    h.box((0, 0.526, 0.366), (0.474, 0.569, 0.121), white, B, 0.037)
    h.box((0, 0.531, 0.426), (0.426, 0.476, 0.064), white, I, 0.029)
    for j in range(7):
        x = (j - 3) * 0.048
        h.rod((x, 0.316, 0.481), (x, 0.746, 0.481), 0.011, white, I, n=6)
    h.box((0, 0.371, 0.48), (0.393, 0.018, 0.031), white, B, 0.006)
    h.ball((0.251, 0.578, 0.424), (0.059, 0.059, 0.061), white, B)
    path = [
        (0, 1.073, 0),
        (0, 1.907, 0),
        (-0.063, 2.147, -0.04),
        (-0.241, 2.243, -0.103),
        (-0.933, 2.387, -0.208),
    ]
    h.tube(path, 0.111, white, I, n=18)
    for y in (1.153, 1.43, 1.87):
        h.pipe((0, y, 0), 0.112, 0.012, white, B, UP, n=16)
    h.pipe((-0.842, 2.356, -0.19), 0.19, 0.034, white, B, SIDE)
    h.finish()


def nest():
    h = Model("Eyrie", (0.129, 0.014, 2.026))

    # The nest is built round a common bent rim. Scatter arcs of differing
    # lengths, then add the lining, leaf fragments and broken seed stalks.
    def path(a, r, y):
        u = cos(a)
        v = sin(a)
        return (
            1.697 * r * (1 if u >= 0 else -1) * abs(u) ** 0.753,
            y,
            0.655 * r * (1 if v >= 0 else -1) * abs(v) ** 0.846 - 0.136 * u * u,
        )

    for x, z in ((-1.07, -0.06), (-0.398, 0.138), (0.319, 0.181), (1.171, -0.063)):
        h.ball((x, 0.026, z), (0.526, 0.068, 0.366), 0x7D4B30, D, n=16, k=8)
        for j in range(82):
            a = tau * j / 82
            r = rng.uniform(0.721, 1.071)
            h.ball(
                (x + 0.426 * cos(a) * r, 0.041 + 0.022 * rng.random(), z + 0.298 * sin(a) * r),
                (0.092, 0.028, 0.041),
                rng.choice((0x795639, 0xAB8350, 0xBDA673, 0x5A5331)),
                D,
                Q(Y, 0.5 - a),
                n=6,
                k=4,
            )
    for i in range(179):
        a = tau * i / 179
        length = rng.uniform(0.249, 0.991)
        y = rng.uniform(0.019, 0.136)
        r = rng.uniform(0.907, 1.022)
        tint = rng.choice((0x72513C, 0x73442B, 0x703616, 0x49271A, 0xCB8844))
        twig = [
            path(
                a + k * length / 6,
                r + 0.026 * sin(k * 1.25 + a * 77),
                y + 0.027 * cos(1.21 * k + 77 * a),
            )
            for k in range(7)
        ]
        w = rng.uniform(0.007, 0.02)
        h.tube(twig, [w * (1.0 - 0.106 * k) for k in range(7)], tint, D, n=5)
        if i % 4 == 1:
            p = twig[4]
            x, dy, z = p
            h.rod(
                p,
                (x + 0.125 * cos(5 * a), dy + 0.061, z + 0.091 * sin(7 * a)),
                0.01,
                tint,
                D,
                0.004,
                n=5,
            )
        if i % 23 == 0:
            for j in range(4):
                x, y, z = twig[1 + j]
                h.ball(
                    (x, 0.151 + 0.019 * sin(j * 3), z), (0.021, 0.024, 0.019), 0xA8401A, C, n=7, k=5
                )
    h.finish()


def build():
    archive()
    nest()
    brazier()
