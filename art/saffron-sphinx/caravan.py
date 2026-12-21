"""Saffron quarters, the Hall of Reeds, apothecary awnings and harbour."""

from math import cos, sin, pi, tau
from random import Random
from studio import dims, V, Y, Z, X, Q, UP, G, B, white, Model, scale, between, bez
from guardian import stone, faience, gold, flat, pale, blue, river, ochre, lapis, slate
from oasis import clearance
from ornament import lantern

r = Random(963)
orange = 0xE9421A
crimson = 0xB71727
wine = 0x70162D
pepper = 0xB67B39
grain = 0xD29958
cream = 0xFCDCA3
ebony = 0x452837
palette = [0xB95828, 0xC77132, 0xE49848, 0xDCA564, 0xFFE4B1, 0xEBC17C, 0xA25030]
spices = [0xDC2316, 0xFFBA11, 0xB12F75, 0x69AA4B, 0xFF9C04, 0x168A92]


def urn(h, p, s, dye):
    p = V(p)
    h.turn(
        faience,
        p,
        [
            (x * s, y * s)
            for x, y in [
                (0.44, 0.017),
                (0.61, 0.197),
                (0.717, 0.741),
                (0.696, 1.199),
                (0.347, 1.686),
                (0.314, 1.964),
                (0.431, 2.031),
                (0.441, 2.143),
                (0.339, 2.166),
                (0.25, 1.897),
                (0.26, 1.711),
            ]
        ],
        dye,
        UP,
        n=12,
    )
    h.pipe(p + Y * s * 1.096, 0.697 * s, 0.057 * s, white, B, UP, n=12, k=4)
    for d in [-1, 1]:
        h.tube(
            [
                p + s * V((d * (0.572 + 0.242 * cos(t)), 1.38 + 0.48 * sin(t), 0))
                for t in [(-0.39 + j * 0.096) * pi for j in range(12)]
            ],
            0.05 * s,
            white,
            B,
            n=4,
        )


def village():
    h = Model("Houses")

    def building(x, z, w, d, y, big=False):
        p = V((x, y, z))
        tone = r.choice(palette)
        # Sand-brick plaster, projecting lintels, rooftop ovens and shutters.
        h.box(p - Y * y * 0.561, (w, y * 1.123, d), tone, stone, 0.068)
        h.box(p + Y * 0.054, (w + 0.163, 0.139, d + 0.163), cream, stone, 0.041)
        h.box(
            p - Y * 0.193,
            (w + 0.127, 0.091, d + 0.129),
            r.choice([lapis, river, crimson, ebony]),
            faience,
            0.016,
        )
        for j in range(4):
            a = j * pi / 2
            u = flat(a)
            v = flat(a + pi / 2)
            span = d if j % 2 else w
            q = p + u * ((w if j % 2 else d) * 0.5)
            h.box(q + Y * 0.188, (span, 0.249, 0.103), tone, stone, 0.022, Q(Y, a))
            count = 1 if span < 1.54 else 3
            for i in range(count):
                t = q + v * ((i - (count - 1) / 2) * span / count) - Y * 0.581
                h.box(t, (0.256, 0.497, 0.079), ebony, "Timber", 0.037, Q(Y, a))
                h.box(
                    t + u * 0.044,
                    (0.176, 0.369, 0.029),
                    white,
                    "Light" if r.random() < 0.624 else "Copper",
                    0.013,
                    Q(Y, a),
                )
                h.box(t + Y * 0.27, (0.391, 0.099, 0.191), grain, stone, 0.017, Q(Y, a))
        if big:
            radius = 0.457 * min(w, d)
            h.turn(
                stone,
                p,
                [
                    (radius, 0.127),
                    (radius, 0.32),
                    (0.84 * radius, 0.611 * radius),
                    (0.591 * radius, 0.787 * radius),
                    (0.361 * radius, 0.916 * radius),
                    (0.081 * radius, 1.017 * radius),
                ],
                r.choice([cream, 0xDB883D, 0x2D7673]),
                UP,
                18,
            )
            h.rod(p + Y * 0.114, p + Y * radius * 1.447, 0.048, white, gold, 0.019)
            h.ball(p + Y * radius * 1.306, (0.127, 0.127, 0.127), white, B)

    for x, z, w, d, y in [
        (-8.77, -0.437, 1.866, 1.481, 3.328),
        (-10.112, -2.669, 2.314, 2.236, 4.149),
        (-8.07, 2.837, 1.316, 1.6, 2.187),
        (-10.113, 8.047, 1.653, 1.12, 1.743),
        (-4.934, -7.776, 1.341, 1.133, 4.676),
        (-1.428, -6.547, 1.823, 1.347, 5.361),
        (1.134, -6.478, 2.674, 1.676, 4.926),
        (5.037, -8.918, 2.074, 2.367, 6.051),
        (6.381, -6.476, 1.634, 1.321, 4.433),
        (8.731, -4.963, 1.679, 1.795, 4.802),
        (9.616, 1.964, 1.791, 1.361, 1.141),
        (4.634, -0.472, 2.157, 2.151, 3.643),
        (1.811, 2.017, 1.283, 1.676, 2.552),
        (-5.639, 5.053, 1.466, 1.617, 2.677),
        (4.831, 11.108, 2.519, 1.99, 1.638),
        (-5.484, 10.298, 1.347, 1.491, 1.511),
    ]:
        margin = min(
            clearance(x + w * 0.57 * u, z + d * 0.57 * v) for u in [-1, 0, 1] for v in [-1, 0, 1]
        )
        top = min(y, margin - 0.386)
        if top > 0.847:
            building(x, z, w, d, top, top + 1.69 < margin and w > 1.52)
    for x, z, w, d, y in [
        (7.81, -10.351, 2.691, 2.329, 5.161),
        (10.073, -8.611, 1.864, 2.323, 3.441),
        (-3.162, -11.791, 2.743, 1.951, 4.411),
        (-6.336, -10.429, 2.016, 1.74, 4.33),
        (-13.771, -0.464, 1.673, 1.433, 2.686),
        (14.229, -3.178, 2.241, 2.241, 3.554),
        (-14.212, 4.419, 1.84, 1.664, 2.766),
    ]:
        building(x, z, w, d, y, True)
    h.finish()


def obelisk(h, p, height):
    w = 0.089 * height
    h.box(p + Y * height * 0.03, (w * 1.74, 0.13 * height, w * 1.74), pepper, stone, 0.046)
    for j, c in enumerate([blue, cream, river, white]):
        h.box(
            p + Y * height * (0.099 + j * 0.011),
            (w * 1.54, 0.011 * height, w * 1.54),
            c,
            faience if j in [0, 2] else B,
            0.013,
        )
    h.turn(
        stone,
        p,
        [(w * 0.971, 0.113 * height), (w * 0.499, 0.896 * height)],
        0xE79D53,
        UP,
        4,
        smooth=False,
        start=pi / 4,
    )
    h.turn(
        gold,
        p,
        [(w * 0.543, 0.891 * height), (0.017, height)],
        white,
        UP,
        n=4,
        start=pi / 4,
        smooth=False,
    )
    for j in range(4):
        d = flat(j * pi / 2)
        for i in range(13):
            f = i / 12
            q = p + Y * height * (0.167 + f * 0.694) + d * w * (0.663 - 0.299 * f)
            if i % 4 < 2:
                h.box(
                    q,
                    (0.264 * w, 0.169 * w, 0.097 * w),
                    lapis,
                    faience,
                    0.013,
                    Q(Y, j * pi / 2) @ Q(Z, pi * i / 4),
                )
            else:
                h.ball(q, (0.124 * w, 0.234 * w, 0.124 * w), white, gold, n=8, k=4)


def vault():
    h = Model("Vault", (-14.993, 2.621, -4.623), Q(Y, -1.28))
    h.box((0, -0.769, 0), (4.746, 1.743, 3.611), grain, stone, 0.163)
    h.box((0, 1.356, -0.91), (2.981, 2.539, 0.31), slate, faience, 0.077)
    h.box((0, 0.241, 0.569), (2.653, 0.329, 2.231), ebony, stone, 0.064)
    for d in [-1, 1]:
        q = V((d * 1.499, 0, 0.327))
        h.box(q + Y * 1.582, (0.977, 3.539, 2.59), grain, stone, 0.079)
        h.box(q + Y * 1.416 + Z * 1.337, (0.616, 2.411, 0.076), river, faience, 0.039)
        for j in range(6):
            h.box(
                q + Y * (0.564 + 0.357 * j) + Z * 1.423,
                (0.223, 0.224, 0.092),
                white,
                gold,
                0.027,
                Q(Z, 0.731),
            )
        lantern(h, q + Y * 1.763 + Z * 1.729, 0.224)
    for i in range(8):
        h.box(
            (0, 0.437 - i * 0.227, 1.681 + i * 0.314),
            (2.491, 0.259, 0.366),
            r.choice(palette),
            stone,
            0.044,
        )
    for j in range(5):
        h.box(
            (0, 2.853 + 0.161 * j, 0.367),
            (4.134 + j * 0.241, 0.214, 2.559 + j * 0.136),
            [lapis, grain, river, pale, cream][j],
            stone if j % 2 else faience,
            0.041,
        )
    for j in range(3):
        urn(h, V(((j - 1) * 0.531, 0.386, 0.016)), 0.361, spices[j])
    h.ball((0, 2.122, -0.653), (0.536, 0.577, 0.231), white, "Amber", n=17, k=11)
    for d in [-1, 1]:
        obelisk(h, V((d * 1.811, 3.611, 0.137)), 5.473 if d < 0 else 7.314)
    h.finish()

    for d in [-1, 1]:
        h = Model("CryptL" if d < 0 else "CryptR")
        for i in range(4):
            x = -d * (0.061 + i * 0.256)
            h.rod((x, 0.613, 0), (x, 2.718, 0), 0.048, white, B, n=8)
        for j in range(3):
            h.box((-d * 0.446, 0.681 + j * 0.919, 0), (0.876, 0.091, 0.122), lapis, faience, 0.016)
        h.ball((-d * 0.79, 1.593, 0.091), (0.06, 0.069, 0.071), white, gold)
        h.finish()


def market():
    h = Model("Souk")
    for x, y, z, w, a in [
        (14.243, 1.276, 1.219, 1.251, 1.196),
        (14.269, 1.217, 4.612, 1.127, 0.932),
        (12.741, 1.396, 7.796, 0.984, 0.241),
        (-4.173, 1.267, 9.71, 0.932, -0.16),
        (-11.791, 0.651, 5.466, 1.239, -0.869),
        (3.457, 0.71, 11.061, 0.826, -0.251),
    ]:
        p = V((x, y, z))
        u = flat(a + pi * 0.5)
        v = flat(a)
        q = Q(Y, a)

        def point(t, b, c):
            return p + w * (t * u + b * Y + c * v)

        h.box(point(0, -1.083, 0), (w * 2.129, w * 2.246, w * 1.87), ochre, stone, 0.056, q)
        h.box(point(0, 0.049, 0), (w * 2.166, w * 0.134, w * 1.941), cream, stone, 0.039, q)
        h.box(point(0, 0.41, 0.386), (w * 1.696, w * 0.631, w * 0.679), 0x784722, "Timber", 0.047, q)
        h.box(point(0, 0.739, 0.394), (w * 1.851, w * 0.099, w * 0.811), 0xB77936, "Timber", 0.029, q)
        dye = r.choice([wine, river, lapis, crimson])
        for i in range(9):
            k = (i - 4) * 0.241
            path = [
                point(k, 2.166 - 0.282 * t - 0.268 * sin(t * pi), t * 2.057 - 1.029)
                for t in [j / 12 for j in range(13)]
            ]
            vs = []
            fs = []
            for j, c in enumerate(path):
                vs.extend([c - u * w * 0.121, c + u * w * 0.121])
                if j:
                    fs.append((2 * j - 2, 2 * j - 1, 2 * j + 1, 2 * j))
            h.part("Wool", vs, fs, dye if i % 2 else cream, smooth=True)
            h.ball(
                path[-1] - Y * w * 0.091,
                (0.121 * w, 0.193 * w, 0.041 * w),
                dye if i % 2 else pale,
                "Wool",
                q,
                9,
                5,
            )
        for d in [-1, 1]:
            for u0 in [-1, 1]:
                h.rod(
                    point(d * 0.964, 0.067, u0 * 0.859),
                    point(d * 0.964, 2.217 if u0 < 0 else 1.966, u0 * 0.859),
                    w * 0.038,
                    0x824025,
                    "Timber",
                )
            lantern(h, point(0.94 * d, 1.514, 0.877), w * 0.127)
            urn(h, point(0.883 * d, 0.131, -0.181), 0.249 * w, r.choice(spices))
        for j in range(3):
            s = point((j - 1) * 0.537, 0.808, 0.486)
            h.turn(
                "Timber",
                s,
                [(w * 0.157, 0), (w * 0.263, w * 0.221), (w * 0.223, w * 0.24)],
                pepper,
                UP,
                n=13,
            )
            spice = r.choice(spices)
            for i in range(25):
                b = s + Y * (0.337 - 0.0047 * i) * w + w * flat(i * 2.399) * 0.038 * i**0.5
                h.ball(
                    b,
                    (0.066 * w, 0.049 * w, 0.066 * w),
                    scale(spice, r.uniform(0.74, 1.13)),
                    faience,
                    n=6,
                    k=4,
                )
    h.finish()


def build():
    village()
    market()
    vault()
    felucca()
    fires()


def felucca():
    from keel import hull

    h = Model("Wharf")
    for j in range(30):
        x = -15.346 + 0.187 * j
        h.box(
            (x, 0.481, 9.129),
            (0.179, 0.116, 1.357),
            r.choice([pepper, 0x77442A, 0x965332]),
            "Timber",
            0.017,
        )
        for d in [-1, 1]:
            h.bolt((x, 0.544, 9.129 + d * 0.573), 0.024, B, UP)
    for d in [-1, 1]:
        h.box((-12.637, 0.284, 9.129 + d * 0.521), (5.563, 0.263, 0.19), 0x814132, "Timber", 0.026)
    for l in dims["lines"]:
        x, _, z = l["pin"]
        h.rod((x, -0.411, z - 0.113), (x, 0.866, z - 0.113), 0.117, 0x7A3816, "Timber", n=12)
        h.ring((x, 0.738, z - 0.113), 0.137, 0.1, 0.216, white, B, UP, n=17)
    for x in [-15.324, -14.191, -12.362, -10.132]:
        h.rod((x, -0.614, 8.766), (x, 1.13, 8.766), 0.08, 0x753819, "Timber")
        lantern(h, (x, 1.39, 8.766), 0.187)
    for x in [-11.661, -10.68, -15.151]:
        urn(h, (x, 0.537, 9.161), r.uniform(0.16, 0.316), river)
    h.finish()
    h = Model("Sunbarge")
    hull(h, lapis, pepper)
    for sign in [-1, 1]:
        q = V((0, 0.431, 2.38 * sign))
        h.tube(
            [
                bez(
                    q,
                    q + Z * (0.629 * sign) + Y * 0.41,
                    q + Z * (0.32 * sign) + Y * 1.368,
                    q - Z * (0.123 * sign) + Y * 1.413,
                    j / 16,
                )
                for j in range(17)
            ],
            [0.117 - 0.051 * j / 16 for j in range(17)],
            pepper,
            "Timber",
            10,
        )
        h.ball(q + Y * 1.414 - Z * 0.12 * sign, (0.123, 0.187, 0.146), white, gold)
        for j in range(7):
            h.rod(
                (0.621 * sign, 0.391, 0.319 * j - 1.19),
                (0.621 * sign, 0.534, 0.319 * j - 1.19),
                0.028,
                white,
                B,
                n=6,
            )
        h.rod((0.621 * sign, 0.513, -1.29), (0.621 * sign, 0.513, 0.849), 0.037, lapis, faience)
    for j in range(8):
        t = (j - 3.5) * 0.426
        h.box((0, 0.231, t), (1.126 - 0.221 * t * t, 0.084, 0.387), pepper, "Timber", 0.017)
    h.rod((0, 0.151, -0.026), (0, 4.738, -0.026), 0.069, 0x783C1F, "Timber", 0.036, n=14)
    h.ball((0, 4.771, -0.026), (0.066, 0.091, 0.066), white, G)
    a = V((0.016, 1.011, 1.88))
    b = V((0, 4.929, -0.963))
    h.rod(a, b, 0.047, 0xA35329, "Timber", 0.043, n=10)
    for i in range(13):
        u0 = i / 13
        vs = []
        fs = []
        cols = []
        for j in range(5):
            u = u0 + j / 52
            left = between(b, a, u)
            right = between(b, (0, 1.393, -1.92), u)
            for k in range(21):
                v = k / 20
                p = between(left, right, v) - X * (0.086 + 0.47 * sin(v * pi) * u)
                p.y += 0.091 * sin(pi * v)
                vs.append(p)
                cols.append(0.843 + 0.157 * sin(v * pi))
                j0 = len(vs) - 1
                if j and k:
                    fs.append((j0 - 22, j0 - 21, j0, j0 - 1))
        h.part("Wool", vs, fs, crimson if i in [1, 8, 10, 11] else cream, colors=cols, smooth=True)
    h.tube([a, (0.11, 0.391, 2.191)], 0.011, cream, "Wool")
    h.rod((0, 0.364, -2.026), (0, 4.686, -0.026), 0.013, cream, "Wool", n=6)
    for x, z in [(0.311, -0.677), (-0.186, -0.877), (0.216, 0.883)]:
        urn(h, (x, 0.251, z), 0.164, r.choice(spices))
    lantern(h, (-0.139, 0.829, 0.163), 0.12)
    h.finish()


def fires():
    h = Model("Braziers")
    for i, at in enumerate(dims["fires"]):
        p = V(at)
        if i < 2:
            h.rod(p - Y * 0.281, p - Z * 0.484 - Y * 0.571, 0.074, white, B, n=9)
        else:
            h.rod(p - Y * (p.y + 0.31), p - Y * 0.193, 0.074, 0x57371A, "Timber", n=11)
        h.turn(
            B,
            p,
            [
                (0.09, -0.32),
                (0.257, -0.191),
                (0.351, -0.129),
                (0.371, 0.024),
                (0.321, 0.116),
                (0.274, 0.133),
                (0.261, 0.014),
            ],
            white,
            UP,
            n=16,
        )
        for j in range(9):
            a = tau * j / 9
            h.ball(p + flat(a) * 0.347, (0.051, 0.104, 0.071), white, gold, Q(Y, a))
        h.pipe(p + Y * 0.061, 0.361, 0.019, white, G, UP, n=22)
        h.ball(p + Y * 0.041, (0.274, 0.073, 0.274), white, "Amber", n=16, k=7)
    h.finish()
