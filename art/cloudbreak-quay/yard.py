"""Landing galleries in larch and chased brass."""

from math import sin, cos, tau
from studio import Model, V, X, Y, Z, Q, UP, white, dims, B, G, C, TIM
from ornament import lantern
from airship import cream, poppy, claret, teal, night, E, r


def pier(sign):
    h = Model("WestJetty" if sign < 0 else "EastJetty")
    s = dims["stations"]
    o = sign * s["span"]
    for y, w, d, c, m in [
        (4.344, 7.342, 0.286, 0.419, TIM),
        (4.541, 7.491, 0.081, white, B),
        (4.764, 7.64, 0.366, teal, E),
        (4.981, 7.847, 0.148, 0.815, TIM),
    ]:
        h.box((o, y, 1.719), (w, d, 7.96), c, m, 0.039)
    for j in range(34):
        x = o + (j - 16.5) * 0.227
        h.box((x, 5.075, 1.717), (0.217, 0.086, 7.943), r.uniform(0.626, 0.884), TIM, 0.009)
        for z in [2.716, 5.484]:
            h.bolt((x, 5.121, z), 0.019, B, UP)
    for j in range(5):
        x = sign * (s["span"] + (j - 2) * s["spacing"])
        color = s["colors"][j]
        rise = s["rise"][j]
        h.box((x, 5.044 + rise * 0.5, 4.886), (1.441, rise + 0.106, 1.712), 0.837, TIM, d=0.026)
        if j:
            h.box((x, 5.061 + rise, 4.903), (1.486, 0.094, 1.831), 0.629, TIM, d=0.018)
            h.box((x, 4.91 + rise, 5.762), (1.462, 0.091, 0.136), white, B, d=0.016)
        h.rod((x, 5.111 + rise, 4.913), (x, 5.126 + rise, 4.913), 0.594, night, E, n=26)
        for w in [0.413, 0.543]:
            h.pipe((x, 5.124 + rise, 4.913), w, 0.011, color, C, UP, n=22)
        h.box((x, 4.574 + rise, 5.779), (0.936, 0.891, 0.111), 0.471, TIM, 0.027)
        h.rod((x, 4.644 + rise, 5.846), (x, 4.644 + rise, 5.954), 0.482, color, E, n=27)
        for d in [-1, 1]:
            h.rod(
                (x + d * 0.394, 4.88 + rise, 5.871),
                (x + d * 0.421, 5.056 + rise, 5.757),
                0.024,
                white,
                G,
                n=7,
            )
        h.rod((x, 4.644 + rise, 5.89), (x, 4.644 + rise, 6.013), 0.413, night, E, n=27)
        h.pipe((x, 4.644 + rise, 6.019), 0.404, 0.042, white, G, n=26)
        for d in [-1, 1]:
            h.bolt((x + 0.413 * d, 4.917 + rise, 5.879), 0.044, B)
            h.rod(
                (x + d * 0.53, -0.731, 4.753), (x + d * 0.53, 4.407, 4.753), 0.111, 0.438, TIM, n=10
            )
            h.beam((x + d * 0.53, 3.327, 4.713), (x, 4.449, 5.641), 0.126, 0.154, white, B)
    for d in [1, -1]:
        x = o + d * (3.656 if sign == d else 2.986)
        for j in range(11):
            z = -2.028 + j * 0.62
            h.turn(
                TIM,
                (x, 5.097, z),
                [
                    (0.093, 0.01),
                    (0.093, 0.132),
                    (0.054, 0.196),
                    (0.041, 0.499),
                    (0.091, 0.653),
                    (0.061, 0.814),
                ],
                0.54,
                UP,
                n=9,
            )
            if j % 4 == 1:
                lantern(h, (x, 6.241, z), 0.209)
        h.rod((x, 5.814, -2.221), (x, 5.814, 4.291), 0.046, white, B)
    for j in range(12):
        x = o + (j - 5.5) * 0.611
        h.rod((x, 5.109, 3.719), (x, 5.748, 3.719), 0.036, white, B, n=7)
        h.ball((x, 5.761, 3.719), (0.063, 0.081, 0.067), white, G, n=7, k=5)
    h.rod((o - 3.611, 5.706, 3.719), (o + 3.611, 5.706, 3.719), 0.049, teal, E)
    h.finish()


def mill():
    h = Model("Windhouse")
    x, y, z = dims["wind"]["at"]
    h.turn(
        TIM,
        (x, 1.491, z + 1.787),
        [(0.916, 0), (1.139, 2.744), (1.094, 5.831), (0.696, 8.477), (0.816, 10.867)],
        0.762,
        UP,
        n=21,
    )
    for yy, w in [(6.941, 1.24), (8.421, 1.045), (11.617, 0.891)]:
        h.pipe((x, yy, z + 1.787), w, 0.076, white, B, UP, n=22)
    h.turn(
        "Copper",
        (x, 12.171, z + 1.787),
        [(1.221, 0), (0.871, 0.251), (0.584, 0.619), (0.071, 1.636)],
        white,
        UP,
        n=17,
    )
    h.rod((x, y, z + 1.791), (x, y, z + 0.284), 0.151, white, B, n=12)
    h.finish()
    h = Model("Rotor", dims["wind"]["at"])
    for j in range(6):
        q = Q(Z, tau * j / 6)
        h.rod((0, 0, 0), q @ V((2.578, 0, 0)), 0.061, 0.616, TIM, 0.047, n=9)
        for i in range(7):
            p = q @ V((0.934 + 0.237 * i, 0.311, 0))
            h.box(p, (0.214, 0.633, 0.059), cream if i < 5 else poppy, "Silk", 0.007, q @ Q(X, 0.148))
        h.rod(q @ V((0.753, 0.592, 0.079)), q @ V((2.514, 0.592, 0.079)), 0.027, white, B, n=7)
    h.rod((0, 0, -0.091), (0, 0, 0.117), 0.329, white, B, n=24)
    h.ball((0, 0, 0.113), (0.286, 0.286, 0.143), white, G, n=22, k=8)
    h.finish()


def signal():
    x, y, z = dims["signal"]["at"]
    h = Model("Windspire")
    h.turn(
        TIM,
        (x, 2.124, z),
        [(1.384, 0), (1.613, 4.254), (1.251, 7.859), (1.61, 8.219), (1.526, 8.434), (1.123, 8.53)],
        0.49,
        UP,
        n=12,
    )
    for i in range(12):
        a = tau * i / 12
        q = Q(Y, a)
        p = V((x + 1.174 * sin(a), 11.325, z + 1.174 * cos(a)))
        h.box(p, (0.587, 1.421, 0.124), white, "Pearl" if i % 3 else "Light", 0.023, q)
        h.box(p + q @ V((0.316, 0, 0.049)), (0.093, 1.697, 0.216), teal, E, 0.024, q)
        h.box(p + q @ Z * 0.086, (0.043, 1.421, 0.066), white, B, 0.009, q)
        h.box(p + q @ Z * 0.096, (0.633, 0.041, 0.061), white, G, 0.011, q)
        h.beam(p - Y * 0.821 + q @ Z * 0.471, p - Y * 0.164 + q @ Z * 0.471, 0.051, 0.051, white, B)
        h.ball(p - Y * 0.126 + q @ Z * 0.471, (0.067, 0.076, 0.065), white, G)
    h.pipe((x, 11.158, z), 1.639, 0.036, white, B, UP, n=36)
    for w, k in [(1.466, 10.271), (1.619, 10.494), (1.518, 12.078)]:
        h.pipe((x, k, z), w, 0.093, white, G, UP, n=38)
    h.turn(
        "Copper",
        (x, 11.987, z),
        [
            (1.274, 0),
            (1.739, 0.157),
            (1.394, 0.241),
            (1.016, 0.721),
            (0.726, 0.991),
            (0.414, 1.137),
            (0.131, 1.231),
        ],
        white,
        UP,
        37,
    )
    for j in range(17):
        a = tau * j / 17
        h.tube(
            [
                (x + w * sin(a), 11.987 + t, z + w * cos(a))
                for w, t in [
                    (1.731, 0.161),
                    (1.41, 0.261),
                    (1.061, 0.733),
                    (0.754, 1.022),
                    (0.423, 1.157),
                    (0.123, 1.23),
                ]
            ],
            0.028,
            white,
            B,
            n=6,
        )
    h.rod((x, 13.119, z), (x, 13.482, z), 0.134, white, B, n=11)
    h.finish()
    h = Model("Vane", dims["signal"]["at"])
    h.rod((0, 0, 0), (0, 1.722, 0), 0.051, white, B, 0.024, n=9)
    h.rod((-1.476, 0.871, 0), (1.671, 0.871, 0), 0.049, white, G, n=9)
    h.rod((1.386, 0.871, 0), (1.871, 0.871, 0), 0.204, white, G, 0.016, n=4)
    h.ball((0, 1.66, 0), (0.124, 0.147, 0.127), white, G)
    # The inn's brass swallow on a weathervane.
    h.ball((0, 0.996, 0), (0.551, 0.251, 0.237), teal, E, n=21, k=9)
    h.ball((0.41, 1.106, 0), (0.214, 0.22, 0.193), claret, E, n=13, k=8)
    h.rod((0.511, 1.086, 0), (0.82, 1.073, 0), 0.092, white, G, 0.009)
    for d in [-1, 1]:
        h.ball((0.511, 1.163, d * 0.157), (0.041, 0.042, 0.031), white, "Onyx")
        for j in range(5):
            h.ball(
                (-0.187 - j * 0.056, 1.339 - 0.047 * j, d * (0.183 + 0.053 * j)),
                (0.113, 0.381, 0.068),
                white,
                G,
                Q(Z, 0.641 + j * 0.093),
                n=11,
                k=5,
            )
        for j in range(4):
            h.ball(
                (-1.299 + 0.164 * j, 0.871 + 0.144 * d, 0),
                (0.271, 0.104, 0.044),
                poppy,
                E,
                Q(Z, -d * 0.673),
                n=9,
                k=4,
            )
    h.finish()


def build():
    pier(-1)
    pier(1)
    mill()
    signal()
