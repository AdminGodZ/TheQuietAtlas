"""An outdoor pipe organ with gilded mouths, swell shades and a rose window."""

from math import sin, cos, pi, tau
from studio import V, X, Y, Z, Q, Model, white, UP, bez, dims, TIM, B, C, I, G, polar
from nautilus import ink, green, jade, cream, E, A
from ornament import arabesque, lantern, blossom

gold = "OrganGold"
silver = "Silver"
deep = 0x102A3A


def flue(h, x, y, z, w, l, m):
    p = V((x, y, z))
    h.turn(
        m,
        p,
        [
            (w * 0.44, 0),
            (w * 0.523, 0.136),
            (w * 0.893, 0.526),
            (w, 0.561),
            (w, l - 0.096),
            (w * 1.043, l - 0.061),
            (w * 1.043, l),
            (w * 0.893, l),
            (w * 0.884, l - 0.644),
        ],
        white,
        UP,
        n=19,
    )
    h.rod(p + Y * (l - 0.68), p + Y * (l - 0.643), w * 0.899, 0.16, I, n=18)
    mouth = p + Y * 0.901 + Z * (w + 0.004)
    h.box(mouth, (w * 1.14, w * 0.718, 0.056), 0x0C171F, C, d=0.007)
    h.box(
        mouth + Y * (0.69 * w) + Z * 0.011,
        (w * 1.24, w * 0.816, 0.063),
        white,
        m,
        d=0.016,
        rot=Q(X, -0.214),
    )
    for dy, k in [(0.59, 1.041), (0.78, 0.947), (l - 0.183, 1.016), (l - 0.092, 1.023)]:
        h.pipe(p + Y * dy, k * w, 0.075 * w, white, B if m == silver else G, UP, n=16, k=5)
    if w > 0.195:
        for a in [-1, 1]:
            h.rod(
                p + V((a * 0.617 * w, 0.686, w * 0.93)),
                p + V((a * 0.617 * w, 1.274, w * 0.93)),
                0.017,
                white,
                B,
                n=7,
            )
        for j in range(5):
            h.ball(
                p + V(((j - 2) * 0.236 * w, l - 0.323, w * 0.989)),
                (0.024, 0.067, 0.031),
                white,
                B,
                n=6,
                k=4,
            )


def carved(h, x, y, z, w, height, c=deep):
    h.box((x, y, z), (w, height, 0.123), c, E, 0.031)
    h.box((x, y, z + 0.043), (w - 0.112, height - 0.129, 0.141), white, B, 0.037)
    h.box((x, y, z + 0.094), (w - 0.184, height - 0.215, 0.113), c, E, 0.023)


def terrace():
    h = Model("Chancel", dims["hall"]["at"])
    for y, w, d, t, m, c in [
        (-0.978, 7.733, 4.064, 1.842, "Basalt", 0x637888),
        (-1.137, 7.934, 4.071, 0.137, A, white),
        (-0.366, 8.019, 4.287, 0.079, G, white),
        (-0.271, 8.143, 4.343, 0.151, TIM, 0.524),
        (-0.109, 8.387, 4.468, 0.211, TIM, 0.843),
    ]:
        h.box((0, y, 0), (w, t, d), c, m, 0.047)
    for i in range(24):
        h.box(
            (-3.994 + i * 0.347, 0.011, 0.037),
            (0.337, 0.083, 4.373),
            0.738 + 0.106 * sin(4.133 * i),
            TIM,
            0.009,
        )
    for j in range(17):
        x = -3.94 + 0.494 * j
        h.box((x, -0.678, 2.041), (0.39, 0.412, 0.058), green, E, 0.028)
        h.ball(
            (x, -0.674, 2.083), (0.141, 0.146, 0.069), white, "SeaFire" if j % 3 == 2 else B, n=9, k=5
        )
    for sign in [-1, 1]:
        x = sign * 3.949
        for j in range(6):
            z = -2.013 + 0.821 * j
            h.turn(
                B,
                (x, 0.047, z),
                [
                    (0.117, 0),
                    (0.096, 0.19),
                    (0.077, 0.231),
                    (0.042, 0.31),
                    (0.051, 0.693),
                    (0.101, 0.788),
                    (0.073, 0.846),
                ],
                white,
                UP,
                n=9,
            )
            if j % 2:
                lantern(h, (x, 1.16, z), 0.258)
        h.rod((x, 0.844, -2.011), (x, 0.844, 2.108), 0.074, white, B, n=10)
    h.finish()


def organ():
    origin = dims["hall"]["at"]
    h = Model("Organ", origin)
    # Ebonised sound box on a stepped plinth.
    h.box((0, 2.083, -0.927), (7.414, 3.971, 2.146), 0.561, TIM, 0.091)
    for y, w, d, t, c, m in [
        (0.124, 7.817, 2.726, 0.124, white, B),
        (0.252, 7.717, 2.631, 0.176, green, E),
        (0.361, 7.641, 2.538, 0.061, white, G),
        (1.962, 7.692, 2.552, 0.146, white, B),
        (2.166, 7.756, 2.693, 0.326, deep, E),
        (2.344, 7.811, 2.737, 0.076, white, G),
    ]:
        h.box((0, y, -0.893), (w, t, d), c, m, 0.043)
    for sign in [-1, 1]:
        x = sign * 2.966
        carved(h, x, 1.149, 0.298, 1.392, 1.431)
        arabesque(h, (x, 1.159, 0.483), r=0.761)
        for u in [-0.648, 0.648]:
            h.turn(
                B,
                (x + u, 0.38, 0.426),
                [
                    (0.119, 0),
                    (0.15, 0.07),
                    (0.092, 0.121),
                    (0.083, 1.333),
                    (0.169, 1.406),
                    (0.103, 1.572),
                ],
                white,
                UP,
                n=15,
            )
        x = sign * 3.671
        h.turn(
            A,
            (x, 2.336, -0.111),
            [
                (0.311, 0),
                (0.237, 0.33),
                (0.181, 1.211),
                (0.174, 5.181),
                (0.241, 5.436),
                (0.126, 6.023),
                (0.009, 6.581),
            ],
            white,
            UP,
            n=17,
        )
        for j in range(3):
            h.pipe((x, 7.249 + 0.248 * j, -0.111), 0.239, 0.029, white, G, UP, n=17)
        lantern(h, (x, 8.673, -0.111), 0.314)
    # Carved crests, fan tracery and organ case on both faces.
    for sign in [-1, 1]:
        for z in [-1.851, 0.226]:
            path = [
                bez(
                    (sign * 0.891, 5.543, z),
                    (sign * 3.419, 4.269, z),
                    (sign * 3.371, 1.014, z),
                    (sign * 3.733, 2.358, z),
                    j / 29,
                )
                for j in range(30)
            ]
            h.tube(path, 0.121, green, E, n=10)
            h.tube([p + Z * 0.127 for p in path], 0.026, white, G, n=7)
        for j in range(14):
            x = sign * (0.194 + j * 0.261)
            h.ball((x, 2.159, 0.481), (0.079, 0.071, 0.043), white, "Pearl" if j % 2 else G, n=8, k=4)
    h.finish()
    h = Model("Windpipes", origin)
    for sign in [-1, 1]:
        for i in range(6):
            x = sign * (1.461 + 0.376 * i)
            l = 4.664 + 2.984 * (i / 5) ** 1.641
            flue(h, x, 2.221, -1.097, 0.177, l, silver)
        for i in range(5):
            x = sign * (1.553 + 0.441 * i)
            l = 3.923 + 1.159 * i + 0.297 * cos(i * 1.244)
            flue(h, x, 2.323, -0.557, 0.218, l, gold)
        for i in range(5):
            x = sign * (2.121 + 0.286 * i)
            flue(h, x, 2.349, -0.046, 0.131, 2.776 + 0.394 * i, silver if i % 2 == 0 else gold)
    for i in range(9):
        x = (i - 4) * 0.373
        flue(
            h,
            x,
            2.373,
            -1.62,
            0.178,
            5.774 + 2.54 * (1 - abs(i - 4) * 0.226) ** 1.423,
            gold if i % 2 else silver,
        )
    h.finish()


def rose():
    at = V(dims["hall"]["at"]) + V((0, 5.569, 0.199))
    h = Model("Rose", at)
    h.turn(
        TIM,
        (0, 0, 0),
        [
            (1.476, -0.976),
            (1.662, -0.19),
            (1.732, -0.137),
            (1.715, 0),
            (1.581, 0.067),
            (1.331, 0.076),
            (1.321, -0.443),
        ],
        0.662,
        n=56,
    )
    h.ring((0, 0, 0.06), 1.797, 1.343, 0.203, jade, E, n=58)
    h.rod((0, 0, -0.083), (0, 0, 0.113), 1.457, ink, C, n=56)
    for radius in [1.737, 1.576, 1.42, 0.517, 0.394]:
        h.pipe((0, 0, 0.176), radius, 0.037, white, G, n=59)
    for i in range(16):
        a = tau * i / 16
        h.ball(
            polar(1.601, a, 0.174), (0.063, 0.054, 0.081), white, "Pearl" if i % 2 else G, n=9, k=5
        )
        for q in [-1, 1]:
            h.tube(
                [
                    polar(0.466 + 0.893 * j / 16, a + q * 0.158 * sin(pi * j / 16), 0.169)
                    for j in range(17)
                ],
                0.027,
                white,
                B,
                n=6,
            )
        h.ball(
            polar(0.931, a, 0.159),
            (0.416, 0.118, 0.056),
            white,
            ["CoralGlass", "Pearl", "SeaFire", "BlueGlass"][i % 4],
            Q(Z, a),
            n=13,
            k=6,
        )
        h.ball(
            polar(1.266, a + pi / 16, 0.146),
            (0.112, 0.098, 0.049),
            white,
            "SeaFire" if i % 2 else "BlueGlass",
            n=9,
            k=5,
        )
    h.ball((0, 0, 0.141), (0.367, 0.367, 0.114), white, "Pearl", n=23, k=8)
    blossom(h, (0, 0, 0.294), 0.241, white, Q(), 8, B)
    h.finish()


def console():
    s = dims["hall"]
    h = Model("Console", s["at"])
    h.box((0, 0.496, 0.927), (4.332, 0.862, 1.386), 0.581, TIM, 0.066)
    h.box((0, 0.941, 1.167), (4.482, 0.139, 1.521), 0.723, TIM, 0.041)
    h.box((0, 1.413, 0.412), (4.472, 1.013, 0.389), ink, E, 0.021)
    for sign in [1, -1]:
        x = sign * 2.083
        h.box((x, 1.158, 1.203), (0.324, 0.472, 1.52), green, E, 0.057)
        h.rod((x, 1.317, 0.416), (x, 1.317, 1.933), 0.061, white, G, n=16)
        for j in range(2):
            h.rod(
                (x - sign * j * 0.288, 1.61, 0.496),
                (x - sign * j * 0.288, 1.61, 0.749),
                0.091,
                white,
                G,
                n=14,
            )
            h.ball((x - sign * j * 0.288, 1.61, 0.761), (0.111, 0.111, 0.071), cream, E, n=12, k=6)
        h.rod((x, 0.071, 1.736), (x, 0.929, 1.736), 0.123, white, B, n=12)
        lantern(h, (x, 1.869, 0.872), 0.216)
    for j in range(5):
        h.box((0, 1.569 + 0.063 * j, 0.618), (3.546, 0.016, 0.042), white, G, 0.003)
    for j in range(23):
        p = V((-1.621 + 0.148 * j, 1.559 + 0.036 * ((j * 3 % 7) + int(j / 6)), 0.654))
        h.ball(p, (0.053, 0.039, 0.026), white, G, Q(Z, 0.41), n=7, k=4)
        h.rod(p + X * 0.047, p + X * 0.047 + Y * 0.109, 0.009, white, G, n=6)
    h.box((0, 2.994, 0.219), (3.601, 1.182, 0.276), deep, E, 0.027)
    for i in range(21):
        flue(h, -1.574 + 0.1574 * i, 2.442, 0.361, 0.065, 1.321 + 0.067 * sin(pi * i / 20), gold)
    h.finish()
    h = Model("PipeKey")
    h.box((0, 0, 0.557), (0.222, 0.097, 1.074), cream, E, 0.023)
    h.box((0, -0.027, 0.54), (0.209, 0.078, 1.071), 0.642, TIM, 0.019)
    h.box((0, -0.009, 1.093), (0.186, 0.051, 0.016), white, G, 0.006)
    h.finish()
    h = Model("Sharp")
    h.box((0, 0, 0.32), (0.132, 0.121, 0.629), ink, C, 0.019)
    h.box((0, 0.067, 0.331), (0.036, 0.013, 0.273), white, G, 0.004)
    h.finish()
    h = Model("Swell")
    h.box((0, 0, 0), (3.341, 0.201, 0.051), green, E, 0.014)
    h.box((0, 0.077, 0.031), (3.291, 0.024, 0.014), white, G, 0.004)
    h.box((0, -0.071, 0.031), (3.291, 0.021, 0.014), white, B, 0.004)
    for sign in [-1, 1]:
        h.ball((1.573 * sign, 0, 0.036), (0.067, 0.064, 0.023), white, G, n=9, k=4)
    h.finish()


def build():
    terrace()
    organ()
    rose()
    console()
