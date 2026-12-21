"""Strangler fig, stone shoals, split philodendron and floating flowers."""

from math import pi, tau, sin, cos
from random import Random
from studio import V, X, Y, Q, UP, white, scale, between, bez, K, Model, dims
from coast import Shore, Rock
from ornament import leaf, blossom
from grove import side, lotus
from orchid import core

r = Random(4475)
stones = Rock(
    [0x56634D, 0x42565A, 0x3F5257, 0x547571, 0x6F715C],
    [0x264C4C, 0x313B40, 0x293B45],
    [0x3E6923, 0x2B6949, 0x578934, 0x739139],
)


def blade(h, p, d, end, w, tone):
    p = V(p)
    end = V(end)
    normal = V(d).normalized()
    cross = normal.cross(end - p).normalized()
    length = (end - p).length

    def at(t, s):
        width = sin(t * pi) ** 0.614
        a = sin(t * 46 + s * 1.583)
        u = 0.06 + width * (1.077 - 0.423 * t)
        notch = 1 - min(0.661, 0.821 * max(0, sin(52.381 * (t - s * 0.043) + 3.761)) ** 7 * s * s)
        along = p + (end - p) * t + normal * length * 0.18 * sin(t * pi)
        return along + w * u * (
            cross * s * notch + normal * (abs(s) * (0.29 + 0.119 * a) - 0.17 * s * s * s)
        )

    vs = []
    colors = []
    fs = []
    uv = []
    for j in range(30):
        for k in range(9):
            q = (k - 4) / 4
            vs.append(at(j / 29, q))
            colors.append(scale(tone, 0.46 + 0.51 * j / 29 + 0.181 * cos(q * pi * 4) + 0.146 * q * q))
            uv.append((k / 8, j / 29))
            a = len(vs) - 1
            if k and j:
                fs.append((a - 10, a - 9, a, a - 1))
    h.part("Cuticle", vs, fs, uv=uv, colors=colors, smooth=True)
    h.tube(
        [at(i / 16, 0) for i in range(17)],
        [w * (0.052 - 0.043 * i / 16) for i in range(17)],
        0xA3B42F,
        "Cuticle",
        6,
    )
    for d in [-1, 1]:
        for i in range(1, 8):
            h.tube(
                [at(0.103 * i + j * 0.027, d * 0.179 * j) for j in range(6)],
                0.009 * w,
                0x95B340,
                "Cuticle",
                4,
            )


def build():
    tendrils()
    h = Model("Basalt")
    reef = Shore(h, stones, 115)
    for x, z, w, d, y in [
        (0, -0.11, 4.69, 3.362, 1.931),
        (-3.71, 0.29, 2.23, 2.52, 2.61),
        (3.762, -1.353, 1.872, 2.516, 2.09),
        (1.932, 2.439, 1.621, 0.791, 1.169),
        (-5.107, 2.487, 1.181, 0.821, 2.483),
        (4.913, 4.161, 0.854, 0.732, 1.181),
        (-4.16, 6.247, 0.481, 0.4, 0.67),
        (-7.456, -3.971, 0.927, 1.127, 1.091),
        (7.381, -3.147, 1.647, 1.195, 1.53),
        (6.177, 2.84, 1.264, 1.081, 1.22),
        (-1.771, -5.717, 1.7, 0.814, 0.922),
    ]:
        reef.mound(x, z, w, d, y, ring=12, moss=0.721, exposed=False)
    reef.gravel(
        [
            (-7.64, -4.754, 0.491),
            (-4.718, 6.517, 0.272),
            (6.626, 3.91, 0.714),
            (-7.711, 3.114, 0.364),
            (6.891, -5.114, 0.48),
            (2.17, -6.101, 0.734),
            (-4.826, -6.541, 0.364),
            (-6.712, -0.382, 0.532),
            (8.816, 1.07, 0.284),
            (4.44, 4.68, 0.324),
        ]
    )
    h.finish()
    h = Model("Jungle")
    pts = [
        (0, 1.18, -1.263),
        (-4.197, 4.892, -2.216),
        (-5.121, 8.42, -2.19),
        (-2.747, 10.611, -2.374),
    ]
    upper = [pts[-1], (-1.987, 11.651, -2.621), (-0.98, 14.351, -2.97), core]
    path = [bez(*pts, i / 28) for i in range(28)] + [bez(*upper, i / 22) for i in range(23)]
    radius = [0.477 + 0.416 * (1 - t / 50) + 0.846 * (1 - t / 50) ** 4 for t in range(51)]
    h.tube(path, radius, 0x617733, K, 24)
    for i in range(16):
        a = i * tau / 16
        points = [p + side(a + j * 0.086) * (radius[j] * 0.936) for j, p in enumerate(path)]
        h.tube(
            points,
            [r.uniform(0.122, 0.193) * k for k in radius],
            r.choice([0x455524, 0x4C3C21, 0x567529, 0x788B29]),
            K,
            7,
        )
        origin = points[10]
        end = side(a) * r.uniform(3.721, 5.393) + V((-0.29, 0, -0.554))
        mid = between(origin, end, 0.48)
        h.tube(
            [bez(origin, mid + Y * 1.168, end + Y * 2, end, i / 18) for i in range(19)],
            [0.391 - 0.281 * i / 18 for i in range(19)],
            0x757238,
            K,
            9,
        )
    for j in range(20):
        p = path[r.randint(7, 35)]
        a = j * 2.399
        q = p + side(a) * r.uniform(1.171, 2.725)
        n = r.randint(6, 10)
        for k in range(n):
            p0 = between(p, q, k / n)
            leaf(
                h,
                p0,
                side(a + 0.971 * (-1) ** k) + Y * r.uniform(-0.323, 0.633),
                r.uniform(0.463, 1.146),
                r.uniform(0.154, 0.343),
                r.choice([0x294B29, 0x3A7934, 0x226546, 0x86B135]),
            )
        h.tube([p, q], 0.034, 0x758941, K)
        for k in range(5):
            s = q - Y * 0.181 * k
            h.ball(s, (0.052, 0.122, 0.053), 0xAE412F, "Cuticle", n=7, k=4)
            blossom(
                h,
                s + V((0.037 * sin(k * 4), 0, 0.061)),
                0.117,
                r.choice([0xFFBF5F, 0xFF515B, 0xF079B1]),
                Q(Y, k * 2.399),
                4,
            )
    for i, (j, x, y, z, w) in enumerate(
        [
            (21, -8.96, 9.53, -0.49, 1.438),
            (18, -8.771, 6.31, 1.146, 1.023),
            (22, -7.187, 7.553, -5.31, 1.27),
            (17, -5.651, 5.067, 1.086, 1.117),
            (19, -1.076, 7.441, -5.147, 1.271),
            (28, 1.461, 9.821, -1.764, 1.016),
            (31, 2.78, 10.511, -2.818, 1.19),
            (34, -5.87, 13.06, -4.521, 1.386),
            (37, -2.144, 13.54, -6.994, 1.843),
            (40, 3.93, 13.88, -4.091, 1.469),
            (43, 2.031, 15.787, -4.886, 1.196),
            (45, -7.032, 15.281, -4.434, 1.248),
        ]
    ):
        blade(
            h,
            path[j],
            (sin(i * 1.14), 0.763, 0.81),
            V((x, y, z)),
            w,
            r.choice([0x2D8B4A, 0x2D895A, 0x31B05F, 0x4B9C40, 0x90A83D]),
        )
    h.finish()
    h = Model("Hollow")
    for x, y, z, a, w in dims["frogs"]:
        p = V((x, y, z))
        h.turn(
            "Stone",
            p,
            [
                (1.07 * w, -y - 0.11),
                (0.768 * w, -0.511 * w),
                (0.96 * w, -0.396 * w),
                (1.09 * w, -0.11 * w),
                (1.03 * w, -0.033 * w),
            ],
            0x4A6841,
            UP,
            n=11,
            smooth=False,
        )
        h.turn(
            "Cuticle",
            p,
            [(1.008 * w, -0.062 * w), (1.029 * w, -0.044 * w), (0.953 * w, -0.006 * w)],
            0x619244,
            UP,
            n=30,
        )
        for i in range(16):
            f = i * tau / 16
            u = side(f)
            leaf(h, p + u * w * 0.743 - Y * 0.141 * w, u - Y * 0.693, 0.617 * w, 0.174 * w, 0x44963E)
    h.finish()
    h = Model("StillFlowers")
    for x, z, w in [
        (6.113, 5.873, 0.477),
        (-4.142, 5.339, 0.364),
        (-6.374, 4.151, 0.483),
        (2.597, 7.138, 0.613),
        (8.346, 0.74, 0.397),
        (-7.196, -2.893, 0.427),
        (-1.611, -6.68, 0.421),
        (3.751, -4.426, 0.414),
        (4.113, 6.754, 0.22),
        (-8.446, 2.113, 0.421),
        (-4.916, -4.019, 0.414),
    ]:
        p = V((x, 0.096, z))
        for i in range(6):
            q = p + side(i * 2.399) * w * (0.91 + 0.361 * i)
            h.turn(
                "Cuticle",
                q,
                [(w * 0.741, -0.046), (w, 0.01), (0.079, 0.013)],
                r.choice([0x3C7945, 0x389361, 0x85AA4F]),
                UP,
                15,
            )
        lotus(h, p, w)
        h.ball(p + Y * 0.197 * w, (0.461 * w, 0.61 * w, 0.46 * w), white, "Pollen")
    h.finish()


def tendrils():
    h = Model("Garlands")
    # Thin flowering side branches carry a spray of lantern-like buds.
    for k, (p, b, c, e) in enumerate(
        [
            (
                (-3.431, 9.707, -2.337),
                (-5.216, 12.368, -1.183),
                (-8.71, 13.47, -2.18),
                (-10.947, 10.49, -0.081),
            ),
            (
                (-1.61, 11.76, -2.926),
                (1.04, 12.19, -2.927),
                (2.899, 10.081, -3.337),
                (4.491, 8.53, -2.76),
            ),
            (
                (-2.876, 8.64, -2.77),
                (-2.94, 9.19, -3.771),
                (-6.39, 8.881, -6.941),
                (-8.643, 6.263, -5.613),
            ),
            (
                (-3.486, 7.173, -1.393),
                (-4.66, 8.78, -1.437),
                (-6.92, 8.89, 0.541),
                (-8.413, 6.971, 1.08),
            ),
        ]
    ):
        h.tube(
            [bez(p, b, c, e, j / 32) for j in range(33)],
            [0.13 * (1.47 - j / 32) for j in range(33)],
            0x52632C,
            K,
            8,
        )
        for j in range(13):
            f = j / 16 + 0.196
            base = bez(p, b, c, e, f)
            axis = side(j * 2.399 + 1.591)
            for d in [-1, 1]:
                leaf(
                    h,
                    base,
                    axis * d + Y * 0.231,
                    r.uniform(0.597, 1.087),
                    r.uniform(0.187, 0.244),
                    r.choice([0x7B9F27, 0x91C948, 0x376D38, 0x39974A]),
                )
            if j % 3 != 0:
                continue
            w = (0.541 + 0.044 * j) * (0.681 if k == 1 else 1)
            q = base + axis * 0.344 - Y * (0.573 + j * 0.039)
            h.tube([base, between(base, q, 0.47) + axis * 0.164, q], 0.036, 0x91A728, "Cuticle", 6)
            for n in range(6):
                a = n * tau / 6
                col = r.choice([0xDE204B, 0xFF6A45, 0xF5333F, 0xE41E52])
                side0 = side(a)
                at = q - Y * w * 0.237 + side0 * (0.141 + 0.01 * j) * w
                h.ball(
                    at,
                    (w * 0.149, w * 0.393, w * 0.131),
                    col,
                    "Cattleya",
                    Q(Y, a) @ Q(X, -0.39),
                    10,
                    7,
                )
                leaf(h, q + Y * 0.074, side0 + Y * 0.016, 0.284, 0.083, 0x8EC42A)
                h.ball(
                    q + side0 * 0.103 * w - Y * w * 0.61,
                    (w * 0.061, w * 0.126, w * 0.076),
                    white,
                    "Pollen",
                    n=7,
                    k=5,
                )
        for j in range(8):
            u = bez(p, b, c, e, r.uniform(0.37, 0.971))
            n = r.randint(10, 22)
            path = [
                u + V((0.161 * sin(i * 0.341), -i * 0.114, 0.136 * cos(i * 0.341))) for i in range(n)
            ]
            h.tube(path, 0.021, 0x547116, "Cuticle", 5)
            for i in range(0, n, 2):
                q = path[i]
                leaf(h, q, side(i * 2.04) + Y * -0.226, r.uniform(0.157, 0.361), 0.079, 0x8CC63D)
                if i % 6 == 2:
                    h.ball(q, (0.037, 0.086, 0.036), white, "Pollen", n=7, k=4)
    # Climbing heart leaves over the upper roots.
    for i in range(114):
        a = 2.399 * i
        z = r.uniform(-1.047, 1.047)
        u = r.uniform(0.056, 0.81)
        p = bez(
            (0, 1.18, -1.263),
            (-4.197, 4.892, -2.216),
            (-5.121, 8.42, -2.19),
            (-2.747, 10.611, -2.374),
            u,
        ) + side(a) * (0.816 + 1.186 * (1 - u) ** 4)
        for j in range(5):
            leaf(
                h,
                p,
                side(a + 0.61 * (j - 2)) + Y * (z + j * 0.24 - 0.54),
                r.uniform(0.341, 0.841),
                r.uniform(0.087, 0.207),
                r.choice([0x44A632, 0x1C6A3A, 0x1C6644, 0x559633]),
            )
        if i % 8 == 1:
            blossom(h, p + side(a) * 0.283, 0.179, 0xFF3345, Q(Y, a))
    h.finish()
