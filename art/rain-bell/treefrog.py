"""Red-eyed tree frog and long-billed sunbird."""

from math import sin, cos
from random import Random
from studio import V, Q, X, Y, C, Model, white, bez

r = Random(279)
lime = 0x88CD20
chartreuse = 0xC7DF4E
green = 0x4EA527
blue = 0x107997
toe = 0xFF8124
cream = 0xFFF2B6


def limb(h, start, end, mid, mid2, width, col, endw):
    h.tube(
        [bez(start, mid, mid2, end, j / 12) for j in range(13)],
        [width + (endw - width) * j / 12 for j in range(13)],
        col,
        C,
        10,
    )


def build():
    h = Model("Frog")
    h.ball((0, 0.492, -0.087), (0.61, 0.401, 0.713), green, C, Q(X, -0.334), 26, 18)
    h.ball((0, 0.311, 0.147), (0.53, 0.286, 0.583), cream, C, n=23, k=16)
    for d in [-1, 1]:
        h.ball((d * 0.542, 0.397, -0.236), (0.207, 0.26, 0.496), blue, C, Q(X, -0.61), 18, 9)
        for j in range(4):
            h.ball(
                (d * 0.692, 0.404 - j * 0.028, 0.071 - 0.196 * j),
                (0.063, 0.196, 0.042),
                chartreuse,
                C,
                Q(X, -0.546),
            )
        h.ball((d * 0.638, 0.371, -0.484), (0.272, 0.287, 0.526), lime, C, Q(X, 0.431), 19, 11)
        limb(
            h,
            (d * 0.838, 0.31, -0.241),
            (d * 0.601, 0.106, -0.74),
            (d * 0.99, 0.239, -0.419),
            (d * 0.81, 0.124, -0.78),
            0.131,
            green,
            0.097,
        )
        limb(
            h,
            (d * 0.496, 0.498, 0.184),
            (d * 0.458, 0.089, 0.597),
            (d * 0.7, 0.428, 0.151),
            (d * 0.79, 0.117, 0.286),
            0.151,
            lime,
            0.071,
        )
        for i in range(4):
            at = V((d * 0.461, 0.102, 0.577))
            p = at + V(((i - 1.5) * 0.178 * d, -0.043, 0.326 - 0.069 * abs(i - 1.5)))
            limb(h, at, p, at + Y * 0.06, p - Y * 0.012, 0.041, toe, 0.026)
            h.ball(p, (0.064, 0.051, 0.064), toe, C, n=11, k=5)
            u = V((d * 0.68, 0.091, -0.662))
            t = u + V((d * (0.217 + 0.046 * i), -0.046, 0.113 * i))
            h.rod(u, t, 0.026, toe, C, n=7)
            h.ball(t, (0.047, 0.039, 0.052), toe, C, n=9, k=5)
    for i in range(57):
        a = r.uniform(0, 6.28)
        b = r.uniform(0.41, 2.6)
        q = V((0.602 * sin(a) * sin(b), 0.39 * cos(b), 0.697 * cos(a) * sin(b)))
        w = r.uniform(0.019, 0.042)
        h.ball(
            Q(X, -0.334) @ q + V((0, 0.422, -0.087)),
            (w, w, w),
            r.choice([lime, cream, chartreuse]),
            C,
            n=7,
            k=4,
        )
    # Flatten the weight-bearing toe pads against the mossy ledge.
    h.verts = [(x, y, max(z, -0.002)) for x, y, z in h.verts]
    h.finish()
    h = Model("Mask")
    h.ball((0, 0, 0.046), (0.741, 0.471, 0.624), lime, C, n=33, k=22)
    h.ball((0, -0.203, 0.174), (0.696, 0.252, 0.576), cream, C, n=28, k=17)
    h.ball((0, 0.006, 0.284), (0.683, 0.318, 0.457), 0xA2D735, C, n=26, k=16)
    h.tube(
        [
            (
                0.6 * (j / 12 - 1),
                -0.103 + 0.151 * (j / 12 - 1) ** 2,
                0.725 - 0.354 * (j / 12 - 1) ** 2 - 0.081 * (j / 12 - 1) ** 6,
            )
            for j in range(25)
        ],
        0.013,
        0x662E22,
        C,
        n=7,
    )
    for d in [-1, 1]:
        h.ball((d * 0.436, 0.319, 0.202), (0.341, 0.337, 0.306), lime, C, n=26, k=17)
        h.ball((d * 0.122, 0.17, 0.662), (0.036, 0.023, 0.023), 0x366E29, C)
        for i in range(5):
            h.ball(
                (d * (0.42 + i * 0.038), 0.001 + i * 0.019, 0.632 - i * 0.044),
                (0.022, 0.021, 0.017),
                cream,
                C,
                n=7,
                k=4,
            )
    h.finish()
    h = Model("Eye")
    h.ball((0, 0, 0), (0.308, 0.317, 0.211), 0xE23513, C, n=23, k=15)
    h.ball((0, 0, 0.127), (0.154, 0.294, 0.111), 0xFC5411, C, n=17, k=11)
    h.ball((0, 0, 0.179), (0.071, 0.249, 0.073), white, "Onyx", n=17, k=12)
    h.ball((-0.072, 0.137, 0.197), (0.064, 0.052, 0.047), white, "Wick", n=10, k=6)
    h.ball((0.097, -0.142, 0.161), (0.021, 0.022, 0.014), white, "Dew", n=8, k=4)
    h.finish()
    h = Model("Plumage")
    h.ball((0, 0, 0), (0.233, 0.243, 0.493), 0x087F7D, "Enamel", Q(X, -0.619), 21, 13)
    h.ball((0, -0.091, 0.111), (0.184, 0.154, 0.256), 0xFAA129, C, Q(X, -0.636), 15, 9)
    h.ball((0, 0.279, 0.294), (0.239, 0.209, 0.229), 0x054F69, "Enamel", n=18, k=12)
    h.ball((0, 0.152, 0.376), (0.163, 0.167, 0.111), 0xD41259, "Enamel")
    for d in [-1, 1]:
        h.ball((d * 0.168, 0.308, 0.417), (0.061, 0.061, 0.054), white, "Onyx")
        h.ball((d * 0.188, 0.326, 0.451), (0.019, 0.019, 0.019), white, "Wick")
        for i in range(5):
            h.ball(
                (d * (0.044 + 0.042 * i), -0.341, -0.427),
                (0.048, 0.062, 0.492 - 0.031 * i),
                0x12516B if i % 2 else 0x157770,
                "Enamel",
                Q(X, -0.561) @ Q(Y, d * i * -0.111),
            )
    limb(
        h,
        (0, 0.25, 0.477),
        (0, 0.027, 1.243),
        (0, 0.211, 0.627),
        (0, 0.193, 0.897),
        0.046,
        0x222333,
        0.006,
    )
    h.finish()
    h = Model("Feather")
    for i in range(12):
        q = Q(Y, 0.097 * i - 0.177)
        l = 0.467 - 0.029 * max(i - 3, 0)
        h.ball(
            q @ V((l, 0, 0)),
            (l, 0.027, 0.094),
            [0x036481, 0x126C84, 0x299862, 0x2FC986][i // 3],
            C,
            q,
            13,
            6,
        )
        h.rod((0, 0.021, 0), q @ V((l * 1.634, 0.02, 0)), 0.012, 0xDCD966, C, 0.002, n=5)
    h.finish()
