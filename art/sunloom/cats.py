"""The tailor's two cats with separate eye, head, ear and tail pivots."""

from math import cos, sin, pi, exp
from studio import Model, Q, X, Y, Z, V, UP, white, bez, B, G, C, D
from wild import coat, blend, stripe
from machine import azure, cream, red, ink
from ornament import blossom

F = "Fur"
milk = 0xFFF0CF
sable = 0x352725
apricot = 0xE9953A
ginger = 0xA2441D
coal = 0x2E2B32


def face(orange):
    name = "Kit" if orange else "Cat"
    h = Model(name + "Head")

    def mask(p, i, a):
        x = abs(p.x)
        y = p.y
        front = max(0, cos(a))
        color = blend(apricot, ginger, 0.547 + 0.477 * cos(19 * a + 1.14 * y)) if orange else coal
        if orange:
            dark = exp(-((x - 0.11 - 0.136 * y) ** 2) / 0.0011) * min(1, max(0, (y - 0.062) * 7.74))
            color = blend(color, 0x763215, dark)
        patch = exp(-((x - 0.018) ** 2) / (0.0011 + 0.087 * max(0, 0.186 - y))) * 1.79
        lower = max(0, -y + 0.037) * 7.21
        return blend(color, milk, max(patch, lower) * front)

    coat(
        h,
        [
            (-0.272, 0.113, 0.084, 0.156, 0.176),
            (-0.223, 0.233, 0.066, 0.239, 0.273),
            (-0.134, 0.313, 0.051, 0.307, 0.333),
            (-0.032, 0.353, 0.026, 0.329, 0.334),
            (0.072, 0.353, 0.004, 0.318, 0.328),
            (0.163, 0.317, -0.018, 0.279, 0.304),
            (0.241, 0.227, -0.032, 0.254, 0.268),
            (0.289, 0.109, -0.009, 0.149, 0.168),
            (0.31, 0.04, -0.016, 0.067, 0.08),
        ],
        mask,
        3546,
        0.028,
        49,
    )
    for d in [-1, 1]:
        tag = name + ("R" if d > 0 else "L")
        h.ball((d * 0.093, -0.111, 0.319), (0.119, 0.093, 0.098), milk, F, n=18, k=10)
        h.tube(
            [
                (0, -0.141, 0.397),
                (0.037 * d, -0.168, 0.403),
                (0.081 * d, -0.173, 0.401),
                (0.111 * d, -0.159, 0.403),
            ],
            [0.006, 0.007, 0.006, 0.002],
            sable,
            C,
        )
        for i in range(3):
            p = V((d * (0.152 - 0.012 * i), -0.076 - 0.032 * i, 0.394))
            h.ball(p, (0.008, 0.008, 0.007), sable, F, n=7, k=5)
            h.tube(
                [
                    p,
                    p + V((d * 0.147, 0.016 - i * 0.016, 0.013)),
                    p + V((d * 0.337, 0.033 - i * 0.054, -0.026)),
                ],
                [0.0041, 0.0027, 0.001],
                milk,
                C,
                n=4,
            )
        pt = V((d * 0.167, 0.048, 0.287))
        q = Q(Y, d * 0.457)
        h.tube(
            [pt + q @ V((j * 0.027, -0.014 + 0.00353 * j * j, 0.061)) for j in range(-3, 4)],
            [0.004, 0.007, 0.009, 0.011, 0.01, 0.007, 0.003],
            0x150D12,
            C,
        )
        h.ball(
            pt + q @ V((0, 0.109, -0.046)),
            (0.071, 0.021, 0.017),
            milk if not orange else cream,
            F,
            q @ Q(Z, -d * 0.227),
            11,
            6,
        )
        eye = Model(tag + "Eye", pt + q @ Z * 0.015, q, parent=h.root)
        eye.ball((0, 0, 0), (0.079, 0.091, 0.043), 0x658347 if orange else 0x8BBF9B, C, n=17, k=10)
        eye.ball((0, 0.01, 0.024), (0.041, 0.076, 0.037), white, "Onyx", n=17, k=10)
        eye.ball((-0.013, 0.034, 0.057), (0.014, 0.018, 0.008), white, "Wick", n=9, k=5)
        eye.finish()
        ear = Model(tag + "Ear", (d * 0.214, 0.184, -0.043), parent=h.root)
        ear.tube(
            [
                (0, 0, 0),
                (0.02 * d, 0.056, 0),
                (0.058 * d, 0.148, -0.012),
                (0.102 * d, 0.314, -0.057),
                (0.098 * d, 0.332, -0.062),
            ],
            [0.107, 0.135, 0.094, 0.018, 0.002],
            ginger if orange else coal,
            F,
            n=19,
            shape=lambda j, a, s: (s * (1 - 0.396 * cos(a) ** 2), 0.976),
        )
        ear.tube(
            [(0.014 * d, 0.042, 0.066), (0.031 * d, 0.117, 0.052), (0.087 * d, 0.279, 0.007)],
            [0.069, 0.052, 0.002],
            0xE49788,
            F,
            n=14,
            shape=lambda j, a, s: (s * (1 - 0.58 * cos(a) ** 2), 1.0),
        )
        ear.finish()
    h.ball((0, -0.072, 0.399), (0.051, 0.033, 0.026), 0xAB5655, C, n=19, k=9)
    h.ball((0, -0.092, 0.398), (0.036, 0.021, 0.019), 0xB06C5F, C, n=17, k=8)
    h.rod((0, -0.092, 0.403), (0, -0.141, 0.398), 0.007, sable, C, n=6)
    h.finish()


def body(orange):
    name = "Kit" if orange else "Cat"
    h = Model(name + "Body")

    def pelt(p, j, a):
        if orange:
            dye = blend(apricot, ginger, (0.461 + 0.551 * cos(p.y * 36 + a * 0.863)) ** 3)
        else:
            dye = coal
        return blend(dye, milk, max(0, cos(a) * 4.891 - 3.577))

    coat(
        h,
        [
            (0.027, 0.218, -0.207, 0.213, 0.306),
            (0.103, 0.314, -0.171, 0.336, 0.354),
            (0.287, 0.374, -0.179, 0.466, 0.426),
            (0.47, 0.337, -0.126, 0.387, 0.419),
            (0.66, 0.271, -0.063, 0.289, 0.291),
            (0.834, 0.201, -0.011, 0.233, 0.24),
            (0.897, 0.119, 0, 0.136, 0.154),
        ],
        pelt,
        3142,
        0.036,
        35,
    )
    for d in [-1, 1]:
        h.ball(
            (d * 0.267, 0.211, -0.177),
            (0.154, 0.203, 0.299),
            apricot if orange else coal,
            F,
            n=17,
            k=11,
        )
        h.ball(
            (d * 0.142, 0.322, 0.209),
            (0.113, 0.273, 0.107),
            ginger if orange else coal,
            F,
            Q(X, -0.176),
            16,
            11,
        )
        h.ball((d * 0.144, 0.111, 0.268), (0.104, 0.111, 0.12), milk, F, n=15, k=9)
        h.ball((d * 0.139, 0.068, 0.32), (0.122, 0.068, 0.169), milk, F, n=15, k=8)
        for i in [-1, 0, 1]:
            h.ball((d * 0.143 + i * 0.061, 0.041, 0.442), (0.041, 0.036, 0.049), cream, F, n=8, k=5)
    h.pipe((0, 0.738, -0.027), 0.239, 0.039, red if not orange else azure, D, UP, n=22)
    if not orange:
        for i in [-1, 1]:
            h.ball(
                (i * 0.094, 0.739, 0.251), (0.112, 0.081, 0.044), red, D, Q(Z, i * 0.341), n=15, k=8
            )
            h.box(
                (0.326 * i, 0.59, 0.034),
                (0.092, 0.844, 0.042),
                0xD7AD4C,
                D,
                d=0.008,
                rot=Q(X, -0.288),
            )
            for j in range(14):
                h.box(
                    (0.312 * i, 0.233 + j * 0.052, 0.16 - j * 0.015),
                    (0.059 if j % 4 == 0 else 0.038, 0.009, 0.019),
                    ink,
                    C,
                    d=0.002,
                )
    h.ball((0, 0.706, 0.287), (0.061, 0.061, 0.061), white, B)
    h.finish()
    h = Model(name + "Tail")
    knots = [
        bez((0, 0, 0), (0.29, -0.041, -0.323), (0.606, -0.217, -0.021), (0.56, -0.196, 0.513), j / 24)
        for j in range(25)
    ]
    stripe(
        h,
        knots,
        [0.082 + 0.023 * sin(pi * i / 24) - 0.046 * (i / 24) ** 9 for i in range(25)],
        [
            (apricot if i // 4 % 2 else ginger) if orange else coal if i < 19 else milk
            for i in range(25)
        ],
        1304,
        0.022,
    )
    h.finish()


def build():
    for small in [False, True]:
        body(small)
        face(small)
    h = Model("Beret")
    h.turn(
        D,
        (0, 0, 0),
        [(0.113, 0), (0.167, 0.019), (0.19, 0.073), (0.148, 0.124), (0.063, 0.147)],
        red,
        UP,
        n=22,
    )
    h.pipe((0, 0.019, 0), 0.161, 0.013, white, G, UP, n=19)
    h.ball((0, 0.153, 0), (0.023, 0.039, 0.025), red, D)
    blossom(h, (0.014, 0.084, 0.191), 0.033, cream)
    h.finish()
