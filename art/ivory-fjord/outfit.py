"""Brass receivers, signal floats, the winter camp and its working wind cups."""

from math import sin, cos, pi, tau
from random import Random
from studio import Model, V, Q, X, Z, Y, UP, white, G, B, C, D, between, dims, bez
from glacier import pale, ice, snow, teal, night, rust, cream, axis
from ornament import lantern

r = Random(286)
blue = 0x104876
navy = 0x072C43
wood = 0x93572A
tarnish = 0x967541
mint = 0x35E9F2
amber = 0xFF8A1A


def sounding(h):
    h.turn(
        C,
        (0, 0, 0),
        [
            (0.354, -0.247),
            (0.627, -0.093),
            (0.68, 0.066),
            (0.59, 0.269),
            (0.37, 0.386),
            (0.29, 0.474),
        ],
        blue,
        UP,
        n=18,
    )
    for i in range(8):
        h.turn(
            C,
            (0, 0, 0),
            [(0.648, -0.073), (0.691, 0.063), (0.604, 0.28)],
            0xFFFACC if i % 2 else 0xF05A24,
            UP,
            n=5,
            sweep=pi / 4 - 0.01,
            start=i * pi / 4,
        )
    h.pipe((0, 0.303, 0), 0.539, 0.037, 0xFDB747, C, UP, n=23, k=5)
    h.pipe((0, 0.113, 0), 0.691, 0.058, night, C, UP, n=26, k=5)
    h.rod((0, 0.229, 0), (0, 1.341, 0), 0.046, 0xF7BF5A, C, n=9)
    for i in range(6):
        a = i * tau / 6
        h.rod(axis(a) * 0.47 + Y * 0.349, axis(a) * 0.33 + Y * 0.674, 0.019, cream, C, n=5)
    h.pipe((0, 0.671, 0), 0.337, 0.036, cream, C, UP, n=15, k=5)
    h.ball((0, 1.381, 0), (0.104, 0.091, 0.107), cream, C, n=8, k=5)
    h.finish()
    h = Model("Pennant")
    vs = []
    fs = []
    cols = []
    for j in range(18):
        f = j / 17
        for i in range(4):
            vs.append(
                (
                    0.051 + f,
                    0.037 * sin(f * 5) - (1 - f * 0.583) * 0.509 * i / 3,
                    0.097 * sin(8 * f) + 0.049 * sin(19 * f),
                )
            )
            cols.append(0xFFBC36 if j < 15 else 0xFC4517)
            a = len(vs) - 1
            if i and j:
                fs.append((a - 5, a - 4, a, a - 1))
    h.part(D, vs, fs, colors=cols, smooth=True)
    h.finish()


def receivers():
    h = Model("Signal")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.784, 0.316),
            (0.793, 0.88),
            (0.867, 0.997),
            (0.718, 1.09),
            (0.536, 1.286),
            (0.424, 1.424),
            (0.37, 1.563),
        ],
        white,
        UP,
        n=23,
    )
    for dy, w in [(0.911, 0.854), (1.082, 0.789), (1.306, 0.486)]:
        h.pipe((0, dy, 0), w, 0.071, white, G, UP, n=24)
    h.turn(
        "Enamel",
        (0, 1.196, 0),
        [
            (0.342, 0.077),
            (0.311, 0.498),
            (0.246, 1.127),
            (0.29, 1.943),
            (0.237, 2.141),
            (0.178, 2.436),
        ],
        navy,
        UP,
        n=23,
    )
    for j in range(12):
        a = tau * j / 12
        u = axis(a)
        h.rod(u * 0.273 + Y * 1.387, u * 0.239 + Y * 3.276, 0.021, white, G, n=6)
        if j % 2 == 1:
            h.ball(u * 0.39 + Y * 1.631, (0.119, 0.097, 0.086), white, G, n=8, k=5)
    for d in [-1, 1]:
        # The horns open away from their central resonator.
        start = V((d * 0.147, 1.537, 0))
        path = [
            bez(start, (d * 0.771, 0.919, 0), (d * 1.211, 1.566, 0), (d * 1.126, 1.971, 0), i / 25)
            for i in range(26)
        ]
        h.tube(path, [0.074 + 0.049 * cos(0.154 * k) ** 2 for k in range(26)], white, B, 9)
        h.turn(
            "Enamel",
            (d * 1.126, 1.913, 0),
            [(0.171, -0.017), (0.309, 0.116), (0.367, 0.227), (0.321, 0.324)],
            mint if d < 0 else amber,
            UP,
            n=19,
        )
        h.pipe((d * 1.126, 2.133, 0), 0.376, 0.041, white, G, UP, n=19)
    h.finish()
    h = Model("Collar")
    for d in [-1, 1]:
        h.ring((0, d * 0.207, 0), 0.374, 0.087, 0.071, white, B, UP, n=12)
    for j in range(8):
        a = tau * j / 8
        h.rod(axis(a) * 0.306 - Y * 0.18, axis(a) * 0.306 + Y * 0.18, 0.019, white, G, n=5)
    h.finish()
    h = Model("Whistle")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.217, -0.151),
            (0.281, 0.041),
            (0.331, 0.287),
            (0.521, 0.421),
            (0.636, 0.511),
            (0.602, 0.577),
            (0.354, 0.461),
            (0.211, 0.381),
        ],
        white,
        UP,
        n=22,
    )
    h.pipe((0, 0.521, 0), 0.661, 0.052, white, G, UP, n=28)
    for j in range(10):
        h.ball(axis(j * tau / 10) * 0.516 + Y * 0.41, (0.046, 0.046, 0.028), white, "Rime", n=7, k=5)
    h.finish()


def cabin():
    x, y, z = dims["hut"]
    h = Model("Hut", (x, y, z), Q(Y, -0.43))
    h.box((0, -0.167, 0), (3.667, 0.324, 2.41), wood, "Timber", 0.047)
    h.box((0, -0.483, 0), (3.324, 0.436, 2.131), night, "Stone", 0.04)
    for i in range(10):
        q = V((0, 0.096 + i * 0.211, 0))
        for d in [-1, 1]:
            h.rod(
                q + V((d * 1.477, 0, -1.176)),
                q + V((d * 1.477, 0, 1.096)),
                0.137,
                rust,
                "Timber",
                n=9,
            )
            if d < 0:
                h.rod(q + V((-1.617, 0, -1)), q + V((1.617, 0, -1)), 0.134, wood, "Timber", n=9)
            h.rod(
                q + V((d * 0.429, 0, 0.976)),
                q + V((d * 1.657, 0, 0.976)),
                0.123,
                rust,
                "Timber",
                n=10,
            )
    for d in [-1, 1]:
        for p, a in [(V((d * 0.983, 1.249, 1.104)), 0), (V((d * 1.603, 1.269, -0.17)), d * pi / 2)]:
            r0 = Q(Y, a)
            h.box(p, (0.891, 1.047, 0.109), cream, "Timber", 0.013, r0)
            h.box(p + r0 @ Z * 0.067, (0.753, 0.937, 0.091), white, "Beacon", 0.02, r0)
            for k in range(-1, 2):
                h.box(
                    p + r0 @ V((0, 0.239 * k, 0.131)),
                    (0.841, 0.034, 0.042),
                    night,
                    "Timber",
                    0.004,
                    r0,
                )
            h.box(p + r0 @ Z * 0.134, (0.039, 0.981, 0.064), night, "Timber", 0.006, r0)
        h.box((0, 2.171, 0.938 * d), (3.123, 0.394, 0.136), rust, "Timber", 0.019)
        h.box((0, 2.641, 0.719 * d), (3.709, 0.128, 1.923), teal, "Enamel", 0.039, Q(X, d * 0.679))
        h.box((0, 2.746, 0.751 * d), (3.771, 0.157, 1.976), white, snow, 0.051, Q(X, d * 0.679))
        for i in range(18):
            p = V((-1.596 + i * 0.184, 2.17, d * 1.474))
            h.rod(p, p - Y * r.uniform(0.134, 0.403), 0.041, pale, ice, 0.004, 6)
    h.part(
        "Timber",
        [
            (-1.49, 2.123, 1.032),
            (1.49, 2.123, 1.032),
            (1.49, 3.241, 0),
            (-1.49, 3.241, 0),
            (-1.49, 2.123, -1.032),
            (1.49, 2.123, -1.032),
        ],
        [(0, 1, 2, 3), (3, 2, 5, 4)],
        rust,
    )
    for d in [-1, 1]:
        h.part(
            "Timber",
            [(1.483 * d, 2.121, -1.343), (1.483 * d, 3.124, 0), (1.483 * d, 2.121, 1.342)],
            [(0, 1, 2) if d == 1 else (2, 1, 0)],
            wood,
        )
    for j in range(14):
        h.ball((-1.699 + j * 0.256, 3.319, 0), (0.271, 0.141, 0.236), white, snow, n=9, k=5)
    for d in [-1, 1]:
        h.beam(
            (d * 0.53, -0.206, 1.079),
            (d * 0.53, -1.014, 2.407),
            0.123,
            0.21,
            0x693F21,
            "Timber",
            0.014,
        )
        h.rod((d * 0.531, -2.731, 2.167), (d * 0.531, -0.864, 2.167), 0.066, wood, "Timber")
    h.rod((1.171, 2.486, -0.493), (1.171, 3.813, -0.493), 0.151, white, B, n=12)
    lantern(h, (0.83, 1.981, 1.224), 0.139)
    h.box((0, 1.04, -0.711), (0.951, 2.087, 0.047), white, "Light")
    for i in range(4):
        h.box(
            (0, -0.171 - i * 0.22, 1.321 + 0.307 * i),
            (1.326, 0.217, 0.336),
            0x724129,
            "Timber",
            0.027,
        )
    for d in [-1, 1]:
        h.rod((d * 1.24, -2.674, 1.417), (d * 1.24, 1.941, 1.521), 0.069, 0x6C4331, "Timber")
    h.finish()
    h = Model("Door", (-0.387, 0.003, 1.067))
    h.box((0.38, 0.933, 0), (0.747, 1.849, 0.071), teal, "Timber", 0.041)
    h.pipe((0.374, 1.367, 0.067), 0.196, 0.037, white, B)
    h.ball((0.374, 1.367, 0.067), (0.177, 0.177, 0.041), white, "Light")
    h.ball((0.619, 0.779, 0.069), (0.057, 0.057, 0.061), white, G)
    h.finish()
    h = Model("Weather")
    for i in range(3):
        q = axis(i * tau / 3)
        h.rod((0, 0, 0), q * 0.646, 0.027, white, B, n=7)
        h.ball(q * 0.644, (0.116, 0.166, 0.197), rust, "Enamel", Q(Y, i * tau / 3))
    h.ball((0, 0, 0), (0.113, 0.169, 0.113), white, G)
    h.finish()


def build():
    sounding(Model("Buoy"))
    receivers()
    cabin()
    outfit()


def outfit():
    h = Model("Camp")
    # The ice camp has a marked plank trail, oilskins and an emergency sledge.
    for k in range(29):
        t = k / 28
        p = bez(
            (-8.091, 2.096, 2.173),
            (-6.167, 1.831, 2.311),
            (-0.097, 1.712, 2.896),
            (4.633, 1.927, 2.39),
            t,
        )
        q = Q(Y, 0.12 * sin(7 * t))
        h.box(p, (0.431, 0.119, 1.174), r.choice([0x693619, 0x744224, 0x935929]), "Timber", 0.031, q)
        if not k % 4 and k > 4:
            for d in [-1, 1]:
                u = p + Z * d * 0.484
                h.rod(u - Y * 1.123, u + Y * 0.494, 0.069, wood, "Timber", n=7)
                h.ring(u + Y * 0.381, 0.094, 0.071, 0.084, white, B, UP, n=10)
                if not k % 8 and d == 1:
                    lantern(h, u + Y * 0.674, 0.116)
        if k % 5 > 0:
            h.ball(p + Z * 0.421 + Y * 0.097, (0.236, 0.061, 0.129), white, snow, n=9, k=5)
    for i in range(12):
        x = r.choice([-5.611, -4.377, 2.417, 3.774])
        p = V((x + 0.396 * cos(i * 2.41), 2.011 if x < 0 else 2.144, 2.661 + 0.297 * sin(i * 2.391)))
        q = Q(Y, 1.467 * sin(i * 4.397))
        h.box(p, (0.397, 0.449, 0.434), r.choice([teal, wood, rust]), "Timber", 0.031, q)
        for d in [-1, 1]:
            h.box(p + q @ V((d * 0.144, 0, 0)), (0.039, 0.473, 0.466), white, B, 0.006, q)
        if i % 3 == 1:
            h.ball(p + Y * 0.231, (0.243, 0.053, 0.266), white, snow, n=10, k=5)
    for d in [-1, 1]:
        h.tube(
            [
                (-5.399 + k * 0.162, 2.041 + 0.247 * max(0, (k - 9) / 3) ** 2, 3.473 + d * 0.21)
                for k in range(13)
            ],
            0.036,
            rust,
            "Enamel",
            7,
        )
    for k in range(10):
        h.box((-5.396 + k * 0.159, 2.141, 3.473), (0.137, 0.053, 0.611), wood, "Timber")
    h.ball((-4.591, 2.306, 3.456), (0.641, 0.149, 0.217), rust, "Wool", n=15, k=9)
    for i in range(3):
        h.pipe((-5.03 + i * 0.391, 2.31, 3.449), 0.199, 0.021, cream, "Wool", Q(Y, pi / 2), n=16)
    # Lamps, mooring cable and the last few pines on the rock headlands.
    for x, z, y, s in [
        (-12.417, -1.34, 4.28, 4.712),
        (-11.51, -1.116, 3.479, 3.97),
        (-8.327, -3.116, 6.941, 4.463),
        (-9.227, -3.217, 5.317, 3.367),
        (6.404, -5.474, 3.631, 3.478),
        (8.877, -5.139, 3.091, 3.814),
        (11.676, -0.43, 1.274, 3.444),
        (10.973, 0.316, 1.861, 2.74),
    ]:
        p = V((x, y, z))
        h.rod(p - Y * 2.36, p + Y * s, 0.117, 0x3A2028, "Timber", 0.021, n=7)
        for j in range(54):
            u = j / 54
            q = p + Y * s * (0.091 + 0.896 * u)
            t = axis(j * 2.4)
            w = (0.221 - 0.17 * u) * s
            end = q + t * w - Y * 0.119 * s
            h.rod(q, end, w * 0.233, 0x0D423B, "Reeds", 0.007, n=7)
            h.ball(
                between(q, end, 0.53),
                (0.199 * w, 0.179 * w, 0.457 * w),
                pale,
                snow,
                Q(Y, j * 2.4) @ Q(X, 0.417),
                n=8,
                k=4,
            )
    h.finish()
