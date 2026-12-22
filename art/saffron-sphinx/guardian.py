"""Carve the recumbent lion, pleated nemes and repoussé solar crown."""

from math import cos, sin, tau, pi
from random import Random
import numpy as np
from fauna import iris
from studio import Model, V, Q, Y, Z, UP, G, B, white, scale, bez, dims
from paint import rgb, field, maps
from wild import coat, blend

r = Random(372)
stone = "Calcite"
faience = "Faience"
gold = "Orichalcum"
lapis = 0x053E86
river = 0x0E8B90
blue = 0x055992
slate = 0x0D2037
ochre = 0xC47A41
fig = 0x77352B
carved = 0xEBA756
pale = 0xFFE3A1
ferrous = 0xA95123
origin = V((-0.19, 10.93, 0.129))


def extras(surface):
    x, y, f, noise = field(768, 768)
    dust = 0.211 * f(34) + 0.316 * f(86) + 0.31 * noise
    rock = 0.473 * f(6, 14) + 0.251 * f(21) + dust
    bed = np.sin(y * 12 * tau + 1.73 * f(6, 14) + 0.317 * f(34, 27))
    pores = np.clip((f(133) - 0.721) * 6, 0, 1)
    seams = np.exp(-2180 * (f(12, 14) + 0.071 * f(33, 41)) ** 2)
    surface(
        stone,
        textures=maps(
            "River limestone",
            rgb(0xFFF2DA)
            * (0.926 + 0.112 * rock + 0.054 * bed - 0.116 * pores - 0.079 * seams)[..., None],
            0.24 * rock + 0.267 * dust + 0.127 * bed - 0.171 * seams - 0.319 * pores,
            0.681 + 0.27 * rock,
            0.024 + dust * 0.031,
        ),
        strength=0.807,
    )
    strata = 0.671 * f(6) + 0.361 * f(51) + 0.14 * noise
    surface(
        faience,
        textures=maps(
            "Glazed lapis",
            rgb(0xEFFAFF) * (0.917 + 0.161 * strata - 0.147 * seams)[..., None],
            0.073 * strata + 0.046 * dust - 0.17 * seams,
            0.271 + 0.111 * strata + 0.069 * seams,
            0.179 + 0.126 * rock,
        ),
        strength=0.486,
    )
    hammer = 0.571 * f(47) + 0.134 * f(128) + 0.187 * f(16) + 0.079 * noise
    surface(
        gold,
        textures=maps(
            "Chased gold",
            rgb(0xFFB744) * (0.927 + 0.157 * hammer - 0.137 * seams)[..., None],
            hammer * 0.583 + 0.159 * rock,
            0.292 + hammer * 0.15,
            0.717 + 0.172 * hammer,
        ),
        strength=0.744,
    )
    surface("LotusBlue", 0x6DD9FD, 0.14, 0.16, lit=0x1CCBEF)
    surface("Amber", 0xFFBD35, 0.36, 0.16, lit=0xFD610B)


def flat(a):
    return V((sin(a), 0, cos(a)))


def p(x, y, z):
    return origin + V((x, y, z))


def cat():
    h = Model("Sphinx")
    # The pedestal narrows into a lion chest. Arms slope into the two paw terraces.
    h.ball((-0.153, 2.414, -0.723), (3.391, 3.641, 3.492), 0xC17A43, stone, n=42, k=20)
    for i, d in enumerate([-1, 1]):
        q = V(dims["points"][20 - i])
        h.tube(
            [
                bez(
                    (d * 2.1, 3.86, -0.973),
                    (d * 2.58, 1.379, 1.478),
                    q - Y * 2.137 - Z * 0.978,
                    q - Y * 2.093,
                    t / 18,
                )
                for t in range(19)
            ],
            [1.037 - 0.286 * t / 18 for t in range(19)],
            carved,
            stone,
            19,
        )
        for t in range(-1, 3):
            h.ball(
                q
                + V(
                    ((t - 0.5) * 0.662, 1.047 - q.y, 0.694 - 0.046 * abs(t)),
                ),
                (0.361, 0.454, 0.601),
                0xE39F52,
                stone,
                n=18,
                k=8,
            )
    h.turn(
        stone,
        (0, 0, 0.174),
        [
            (2.937, 1.361),
            (3.341, 2.747),
            (3.073, 4.336),
            (2.924, 5.664),
            (2.739, 7.941),
            (2.527, 8.897),
        ],
        carved,
        UP,
        n=54,
    )
    for j in range(5):
        reach = 2.958 + 0.088 * j

        def pt(a, y=0):
            return V(
                (
                    reach * sin(a),
                    7.78 - 0.274 * j - (0.934 + 0.143 * j) * cos(a) + y,
                    0.168 + reach * cos(a),
                )
            )

        path = [pt((k / 69 - 0.5) * 3.816) for k in range(70)]
        h.tube(path, 0.261, river if j % 2 else blue, faience, 9)
        h.tube(
            [v + Y * 0.186 + V((v.x, 0, v.z)).normalized() * 0.181 for v in path],
            0.061,
            white,
            gold,
            7,
        )
        for k in range(34):
            a = (k / 33 - 0.5) * 3.727
            u = pt(a) + flat(a) * 0.217
            h.ball(u, (0.082, 0.121, 0.077), white, gold, Q(Y, a), n=7, k=5)
            if j == 4:
                h.ball(
                    u - Y * 0.31,
                    (0.119, 0.316, 0.103),
                    river if k % 2 else lapis,
                    faience,
                    Q(Y, a),
                    n=10,
                )
    h.ball((0, 5.587, 3.533), (0.632, 0.791, 0.218), white, gold, n=22, k=16)
    h.ball((0, 5.587, 3.673), (0.479, 0.627, 0.211), 0xBD3226, faience, n=22, k=15)
    h.pipe((0, 5.586, 3.746), 0.259, 0.039, white, G, n=32)
    h.finish()
    h = Model("Mask", origin)

    def pigment(v, k, t):
        col = blend(0xAE5926, 0xFFBF63, min(1, 0.287 + 0.56 * (v.y + 1.97) / 3 + 0.219 * cos(t)))
        return blend(col, pale, 0.271 * max(0, cos(t)) ** 2)

    coat(
        h,
        [
            (-2.652, 0.961, 0.256, 1.886, 1.374),
            (-2.59, 1.29, 0.317, 1.96, 1.531),
            (-2.227, 1.971, 0.204, 2.219, 1.937),
            (-1.874, 2.261, 0.169, 2.146, 2.296),
            (-1.611, 2.624, 0.096, 2.046, 2.407),
            (-0.933, 3.057, 0.076, 2.029, 2.653),
            (-0.644, 3.16, 0.054, 2.08, 2.737),
            (-0.234, 3.176, 0.064, 2.016, 2.84),
            (0.617, 3.173, 0.141, 2.116, 2.917),
            (1.301, 3.071, 0.141, 2.261, 2.776),
            (2.129, 2.733, 0.103, 2.11, 2.614),
            (2.79, 2.19, 0, 1.834, 2.139),
            (3.224, 1.32, 0.037, 1.057, 1.524),
            (3.367, 0.487, 0.034, 0.339, 0.617),
        ],
        pigment,
        0,
        n=84,
        mat=stone,
    )
    for d in [-1, 1]:
        # Rounded triangular ears with recessed, enamelled pinnae.
        for inside in [0, 1]:
            vs = []
            fs = []
            color = []
            n = 16
            k = 28
            for j in range(n + 1):
                t = j / n
                y = 1.226 + inside * 0.731 + t * (4.227 - 1.127 * inside)
                w = (1.44 - 0.453 * inside) * (0.054 + (1 - t) ** 0.746)
                for i in range(k):
                    a = i * tau / k
                    vs.append(
                        (
                            d * (2.157 + 1.437 * t) + w * sin(a),
                            y,
                            -0.321 + 0.831 * inside + (0.643 - 0.296 * inside) * cos(a) * w,
                        )
                    )
                    color.append(
                        blend(
                            0x953325 if inside else ochre,
                            0xF9874E if inside else pale,
                            0.347 + 0.48 * t,
                        )
                    )
                    if j:
                        a0 = j * k + i
                        a1 = j * k + (i + 1) % k
                        fs.append((a0 - k, a1 - k, a1, a0))
            h.part(faience if inside else stone, vs, fs, colors=color, smooth=True)
        h.tube(
            [
                V((d * (2.236 + 1.337 * t + 0.776 * (1 - t) ** 0.74), 1.967 + t * 3.284, 0.627))
                for t in [j / 24 for j in range(25)]
            ],
            0.076,
            white,
            gold,
            8,
        )
        h.ball((d * 0.547, -1.361, 2.296), (0.931, 0.713, 0.581), pale, stone, n=28, k=16)
        # Long black kohl and a gold lid follow the cheek's change of plane.
        centre = V((d * 1.374, 0.196, 2.113))
        q = Q(Y, d * 0.33) @ Q(Z, d * 0.153)
        for s, offset, col, m in [
            (1.071, -0.033, white, gold),
            (1, 0.041, slate, faience),
            (0.836, 0.123, 0x47CBBD, faience),
        ]:
            vs = []
            fs = []
            cols = []
            for j in range(8):
                t = j / 7
                for i in range(34):
                    k = i / 33
                    b = sin(pi * k) ** 0.714
                    u = (2 * k - 1) * 1.137
                    v = b * (t * 1.092 - 0.48)
                    vs.append(
                        centre
                        + q @ V((s * u, s * v, offset + s * 0.266 * b * sin(pi * t) ** 0.671))
                    )
                    cols.append(scale(col, 0.796 + 0.299 * t))
                    a = len(vs) - 1
                    if j and i:
                        fs.append((a - 35, a - 34, a, a - 1))
            h.part(m, vs, fs, colors=cols, smooth=True)
        iris(
            h,
            centre + q @ Z * 0.339,
            0.421,
            0x1BC5A5,
            q=q,
            depth=0.484,
            shape=(0.414, 1.16),
            pupil=0.79,
            count=64,
            glint="Wick",
        )
        for row in range(3):
            for k in range(5 - row):
                pt = V(
                    (d * (0.449 + 0.147 * k), -1.186 - 0.142 * row, 2.867 - 0.017 * row - 0.024 * k)
                )
                h.ball(pt, (0.034, 0.039, 0.021), white, gold, n=8, k=5)
        h.tube(
            [
                centre + q @ V((d * (0.89 + 0.971 * t), 0.072 + 0.466 * t * t, 0.113 - 0.274 * t))
                for t in [i / 20 for i in range(21)]
            ],
            [0.139 - 0.12 * j / 20 for j in range(21)],
            slate,
            faience,
            8,
        )
        h.tube(
            [
                centre + q @ V((d * (0.794 - 0.059 * t), -0.012 - 1.177 * t, 0.057 - 0.276 * t))
                for t in [i / 20 for i in range(21)]
            ],
            [0.131 - 0.094 * j / 20 for j in range(21)],
            slate,
            faience,
            8,
        )
        brow = [
            centre
            + q @ V((d * (2.291 * t - 1.056), 0.686 + 0.279 * sin(pi * t), 0.081 - 0.231 * t))
            for t in [i / 28 for i in range(29)]
        ]
        h.tube(brow, [0.117 - 0.066 * j / 28 for j in range(29)], lapis, faience, n=7)
        h.tube([v + Y * 0.09 for v in brow], 0.049, white, G, n=6)
        for i in range(3):
            h.tube(
                [
                    bez(
                        (d * 0.716, -1.261 - 0.22 * i, 2.862),
                        (d * 1.671, -1.173 - 0.197 * i, 2.821),
                        (d * 2.301, -1.014 - 0.231 * i, 2.337),
                        (d * (3.261 - 0.193 * i), -0.847 - 0.36 * i, 1.783),
                        j / 18,
                    )
                    for j in range(19)
                ],
                [0.034 - 0.026 * j / 18 for j in range(19)],
                white,
                gold,
                7,
            )
    h.ball((0, -1.977, 2.037), (1.003, 0.526, 0.631), 0xE2A667, stone, n=21, k=13)
    h.tube([(0, -1.54, 2.759), (0, -1.136, 2.819)], 0.041, fig, stone)
    coat(
        h,
        [
            (-1.384, 0.046, 2.851, 0.046, 0.061),
            (-1.227, 0.233, 2.899, 0.191, 0.276),
            (-0.979, 0.554, 2.777, 0.264, 0.396),
            (-0.819, 0.603, 2.719, 0.191, 0.741),
            (-0.68, 0.416, 2.51, 0.124, 0.719),
        ],
        0x4B2627,
        0,
        n=30,
        mat=faience,
    )
    for d in [-1, 1]:
        h.tube(
            [
                bez(
                    (0, -1.51, 2.741),
                    (d * 0.251, -1.89, 2.832),
                    (d * 0.781, -2.087, 2.73),
                    (d * 1.249, -1.663, 2.531),
                    i / 21,
                )
                for i in range(22)
            ],
            [0.04 - 0.031 * i / 21 for i in range(22)],
            0x4F2F28,
            faience,
        )
    h.finish()


CAT = "Enamel"


def build():
    cat()
    headdress()
    mantle()


def headdress():
    h = Model("Nemes", origin)
    for d in [-1, 1]:
        edge = [
            (-4.969, 2.196, 4.773, 1.466),
            (-4.351, 2.279, 4.671, 1.813),
            (-2.736, 2.336, 4.229, 1.916),
            (-1.451, 2.433, 4.473, 1.093),
            (-0.121, 2.766, 5.46, 0.363),
            (1.256, 2.637, 5.164, 0.279),
            (2.646, 1.781, 4.487, 0.147),
            (3.26, 1.164, 3.323, -0.424),
            (3.687, 0.217, 2.587, -0.894),
            (3.99, 0.027, 1.273, -1.17),
        ]

        def pleat(q, t):
            i = min(int(t), len(edge) - 2)
            u = t - i
            y, a, b, z = [f * (1 - u) + g * u for f, g in zip(edge[i], edge[i + 1])]
            return V((d * (a + (b - a) * q), y - 0.113 * q, z + 0.329 * sin(q * pi) - 0.668 * q**2))

        for j in range(36):
            m, col = [(faience, lapis), (gold, white), (faience, blue), (gold, white)][j % 4]
            t0 = j / 4
            t1 = t0 + (0.323 if j % 2 == 0 else 0.177)
            if j % 2:
                t0 += 0.073
                t1 += 0.073
            vs = []
            fs = []
            cols = []
            for k in range(5):
                for i in range(15):
                    vs.append(pleat(i / 14, t0 + (t1 - t0) * k / 4) + Z * 0.033 * sin(k * pi / 4))
                    cols.append(
                        scale(col, 0.743 + 0.237 * sin(pi * i / 14) + 0.109 * sin(k * pi / 4))
                    )
                    a = len(vs) - 1
                    if k and i:
                        fs.append(
                            (a - 16, a - 15, a, a - 1) if d == 1 else (a - 16, a - 1, a, a - 15)
                        )
            h.part(m, vs, fs, colors=cols, smooth=True)
            h.part(m, vs, [tuple(reversed(f)) for f in fs], colors=cols, smooth=True)
        for k in [0, 0.057, 0.953, 1]:
            h.tube(
                [pleat(k, j / 8) for j in range(73)],
                0.071 if k in (0, 1) else 0.034,
                white,
                gold,
                n=9,
            )
        for j in range(12):
            q = pleat((j + 0.5) / 12, 0.027)
            h.tube([q - Y * 0.259, q], 0.017, white, G)
            h.ball(q - Y * 0.278, (0.081, 0.122, 0.087), river if j % 2 else lapis, faience)
    h.finish()
    h = Model("Crown", origin)
    for y, radius, width, color, mat in [
        (1.671, 2.641, 0.126, white, gold),
        (1.951, 2.617, 0.251, lapis, faience),
        (2.193, 2.536, 0.117, white, G),
    ]:
        h.tube(
            [
                V((sin(a) * radius * 1.176, y + 0.137 * sin(a) ** 2, cos(a) * radius))
                for a in [j * tau / 80 for j in range(81)]
            ],
            width,
            color,
            mat,
            10,
        )
    for j in range(31):
        a = (j - 15) * 0.107
        h.ball(
            (3.229 * sin(a), 1.961 + 0.133 * sin(a) ** 2, 2.812 * cos(a)),
            (0.104, 0.168, 0.111),
            white,
            gold,
            Q(Y, a),
        )
    for i in [-1, 1]:
        for j in range(8):
            a = 0.47 + j * 0.209
            q = V((i * (0.341 + 0.197 * j), 1.921 + 0.086 * j, 2.717 - 0.041 * j * j * 0.46))
            h.ball(q, (0.112, 0.497, 0.12), river if j % 2 else blue, faience, Q(Z, -i * a * 0.506))
    h.ball((0, 1.926, 2.879), (0.448, 0.537, 0.217), white, gold, n=26, k=16)
    h.ball((0, 1.934, 3.039), (0.357, 0.421, 0.171), 0xA21D27, "Enamel", n=23, k=13)
    # Cobra standing proud of the brow. Hammered hood and turquoise scales.
    path = [
        bez(
            (0, 2.291, 2.829),
            (0.117, 3.46, 2.226),
            (-0.119, 3.695, 2.639),
            (0, 3.17, 3.127),
            j / 31,
        )
        for j in range(32)
    ]
    h.tube(path, 0.146, white, gold, 13)
    for d in [-1, 1]:
        h.ball(
            (d * 0.182, 2.948, 2.686), (0.237, 0.544, 0.211), white, gold, Q(Z, -d * 0.326), 18, 11
        )
        for k in range(6):
            h.ball(
                (d * (0.159 + 0.029 * k), 2.661 + 0.117 * k, 2.861),
                (0.106, 0.044, 0.066),
                blue if k % 2 else river,
                faience,
                Q(Z, d * 0.267),
            )
    h.ball((0, 3.218, 3.177), (0.274, 0.207, 0.337), white, gold, n=23, k=13)
    for d in [-1, 1]:
        h.ball((0.203 * d, 3.279, 3.337), (0.064, 0.081, 0.08), white, "Onyx")
    h.ball((0, 3.271, 3.481), (0.097, 0.064, 0.043), 0x941F16, faience)
    h.rod((0, 3.091, -0.313), (0, 3.891, -0.313), 0.16, white, B)
    # The solar halo is a crown rather than a flat emblem.
    q = V((0, 4.871, -0.311))
    h.ball(q, (1.573, 1.573, 0.431), 0xFF9C32, "Enamel", n=47, k=25)
    h.ring(q, 1.737, 1.509, 0.351, white, gold, n=70)
    h.pipe(q, 1.846, 0.084, white, G, n=76)
    for d in [-1, 1]:
        h.pipe(q + Z * 0.339 * d, 1.374, 0.071, white, B, n=57)
        h.pipe(q + Z * 0.441 * d, 0.893, 0.048, white, G, n=48)
        h.ball(q + Z * 0.429 * d, (0.823, 0.823, 0.107), white, "Amber", n=32, k=14)
    for i in range(31):
        a = (i / 30 - 0.5) * pi * 1.197
        d = V((sin(a), cos(a), 0))
        h.ball(q + d * 1.779, (0.067, 0.113, 0.129), river, faience, Q(Z, -a))
        if 2 < i < 28:
            h.rod(
                q + d * 1.837, q + d * (2.154 if i % 2 else 2.436), 0.081, white, gold, 0.013, n=7
            )
    h.finish()


def mantle():
    h = Model("Mantle", origin)

    # Flared curved cape. Braided ridges and the winged solar seal follow
    # the curved nape to give the far side its own silhouette.
    def edge(a, t, f=0):
        return V(
            (
                (3.381 + 1.216 * t + f) * sin(a),
                2.866 - 6.021 * t - 0.637 * sin(t * pi) * sin(a * 4.21),
                -0.741 - (1.341 + 1.346 * sin(t * pi * 0.76) + f) * cos(a),
            )
        )

    for j in range(42):
        a = -1.426 + j * 2.852 / 42
        vs = []
        fs = []
        cols = []
        for k in range(18):
            u = k / 17
            for i in range(4):
                q = a + (i / 3) * 2.852 / 42
                vs.append(edge(q, u, 0.046 * sin(i * pi / 3)))
                cols.append(0.693 + 0.241 * sin(i * pi / 3) + 0.069 * u)
                n = len(vs) - 1
                if i and k:
                    fs.append((n - 5, n - 4, n, n - 1))
        dye = r.choice([blue, lapis, 0x147487]) if j % 5 else white
        h.part(
            faience if j % 5 else gold,
            vs,
            fs + [tuple(reversed(f)) for f in fs],
            dye,
            colors=cols,
            smooth=True,
        )
    for k in [0, 0.061, 0.717, 0.947, 0.993]:
        h.tube(
            [edge(-1.426 + i * 2.852 / 66, k, 0.073) for i in range(67)],
            0.1 if k == 0.993 else 0.062,
            white,
            gold,
            n=7,
        )
    h.ball((0, 0.013, -3.511), (1.118, 1.119, 0.194), white, gold, n=33, k=14)
    h.ball((0, 0.013, -3.654), (0.914, 0.914, 0.166), 0xC22D21, faience, n=28, k=12)
    h.ball((0, 0.013, -3.75), (0.601, 0.631, 0.107), white, "Amber", n=23, k=10)
    for d in [-1, 1]:
        for i in range(13):
            a = 0.246 + 0.069 * i
            q = edge(a * d, 0.471 - 0.0037 * i, 0.234)
            h.ball(
                q,
                (0.193, 0.821 - 0.026 * i, 0.127),
                [river, blue, white][i % 3],
                faience if i % 3 < 2 else gold,
                Q(Y, -d * a) @ Q(Z, -d * 0.527),
                13,
                7,
            )
    h.finish()
