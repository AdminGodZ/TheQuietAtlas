"""Moonlit hart, branching antlers, the diadem and the pectoral."""

from math import sin, cos, pi, tau
from random import Random
from studio import Model, V, Q, X, Y, Z, white, UP, scale, bez
from wild import coat, blend, stripe
from keep import gilt, magic, bone, black

r = Random(5817)

dark = 0x081627
jade = 0x126251
mist = 0x93FFCA
rain = 0x39C693
mint = 0x2D957F
silver = 0xCDFFEC
ink = 0x032823


def jewel(h, p, q, s):
    h.turn(
        gilt,
        p,
        [(1.163 * s, -0.061), (1.126 * s, 0.037), (0.971 * s, 0.136)],
        white,
        q,
        4,
        smooth=False,
    )
    v = [V((0, 0, s * 0.771))]
    colors = [0xEFEFDF]
    for a in [0.541, 1.0]:
        for i in range(8):
            b = tau * i / 8
            v.append(V((cos(b) * s * a * 0.681, sin(b) * s * a, 0.098 + 0.781 * s * (1 - a))))
            colors.append(
                [0x8AFFCD, 0xE2FFD5, 0x7AFF81, 0xDFFED4, 0x3EDEA9, 0x6CCF54, 0x06794C, 0x37BD9E][i]
            )
    faces = []
    for i in range(8):
        a = i + 1
        b = (i + 1) % 8 + 1
        faces.extend([(0, a, b), (a, a + 8, b + 8), (a, b + 8, b)])
    h.part("Spell", v, faces, colors=colors, at=p, rot=q)


def muzzle(h):
    def tones(p, k, a):
        forehead = max(0, cos(a))
        point = cos(3 * a - 0.043) * 0.21 - 0.047
        blaze = max(0, 1 - abs(p.x) * (0.69 + cos(p.y * 1.04) * 0.187)) * forehead**3
        shadow = 1 - 0.41 * max(0.0, 1 - abs(p.y - 0.103) / 0.871) * abs(sin(2 * a))
        c = blend(dark, jade, 0.28 + 0.127 * sin(p.y * 2.537) + point + blaze * 0.531)
        if p.y < -2.03 and abs(sin(a)) > 0.636:
            c = blend(c, mint, 0.427)
        if p.y < -3.144:
            c = blend(c, mist, 0.243 + 0.219 * sin(3 * a))
        return scale(c, shadow)

    coat(
        h,
        [
            (-3.996, 0.197, 2.036, 0.256, 0.263),
            (-3.842, 0.653, 2.027, 0.761, 0.878),
            (-3.513, 0.897, 2.123, 0.83, 1.317),
            (-3.067, 0.994, 1.892, 1.076, 1.346),
            (-2.743, 0.933, 1.772, 1.079, 1.421),
            (-2.086, 1.134, 1.317, 1.26, 1.684),
            (-1.603, 1.576, 0.773, 1.558, 1.499),
            (-1.111, 1.869, 0.552, 1.676, 1.558),
            (-0.411, 2.016, 0.528, 1.606, 1.698),
            (0.286, 2.083, 0.431, 1.683, 1.742),
            (0.966, 1.964, 0.331, 1.824, 1.718),
            (1.562, 1.822, 0.183, 1.868, 1.504),
            (2.119, 1.586, 0.094, 1.781, 1.373),
            (2.793, 1.127, 0.171, 1.341, 1.291),
            (3.163, 0.634, 0.067, 0.94, 0.884),
            (3.391, 0.204, 0.083, 0.384, 0.371),
        ],
        tones,
        8987,
        0.117,
        62,
        1839,
        "Spirit",
    )
    h.ball((0, -3.116, 2.717), (0.841, 0.429, 0.438), 0x07101B, black, Q(X, 0.15), n=24, k=14)
    for s in [-1, 1]:
        q = Q(Y, s * 0.394) @ Q(Z, s * 0.219)
        h.ball((s * 0.496, -3.131, 3.033), (0.185, 0.109, 0.078), 0x00090F, "Ebon", q, n=16, k=8)
        h.tube(
            [(s * 0.721, -3.117, 2.916), (s * 0.523, -3.013, 3.102), (s * 0.33, -3.082, 3.145)],
            0.037,
            rain,
            "Spirit",
        )
        h.tube(
            [
                (s * 0.071, -3.496, 2.975),
                (s * 0.44, -3.489, 2.92),
                (s * 0.791, -3.433, 2.569),
                (0.871 * s, -3.201, 2.027),
            ],
            0.047,
            ink,
            "Ebon",
        )
        h.tube(
            [
                (s * 0.077, -3.541, 2.931),
                (s * 0.44, -3.536, 2.888),
                (s * 0.791, -3.531, 2.531),
                (0.889 * s, -3.276, 2.018),
            ],
            [0.011, 0.024, 0.043, 0.006],
            mist,
            "Spirit",
        )
        # Carved cheek guards, each with a separate line of green enamel.
        for j in range(3):
            k = j * 0.184
            p = [
                V((s * x, y, z))
                for x, y, z in [
                    (1.904, -0.208 - k, 1.021 - k),
                    (1.732, -0.924 - 0.34 * k, 1.414 - 0.39 * k),
                    (1.143, -1.663 - k, 1.882 - 0.66 * k),
                    (0.628, -2.561 - 0.77 * k, 2.67 - 0.16 * k),
                ]
            ]
            path = [bez(*p, i / 14) for i in range(15)]
            h.tube(
                path,
                [(0.017 + 0.086 * sin(pi * i / 14)) * (1 - 0.167 * j) for i in range(15)],
                white,
                [bone, magic, gilt][j],
                n=7,
            )
        for j in range(5):
            p = V((s * (1.377 - 0.116 * j), -1.027 - 0.134 * j, 1.727 + 0.101 * j))
            h.ball(p, (0.052, 0.049, 0.069), white, "Aurora", n=7, k=4)


def eyes(h, s):
    q = Q(Y, s * 0.691) @ Q(Z, s * 0.293)
    p = V((1.413 * s, 0.151, 1.658))
    at = lambda x, y, z=0: p + q @ V((x, y, z))
    h.ball(p, (0.815, 0.523, 0.246), dark, "Ebon", q, n=22, k=12)
    h.ball(at(0, 0, 0.181), (0.593, 0.297, 0.231), white, magic, q, n=23, k=10)
    for j in [-1, 1]:
        band = [
            at(
                -0.736 + 1.472 * i / 16,
                j * (sin(pi * i / 16) ** 0.752) * (0.298 if j < 0 else 0.334) - 0.033,
                0.239 + 0.064 * sin(pi * i / 16),
            )
            for i in range(17)
        ]
        h.tube(
            band,
            [0.031 + 0.056 * sin(pi * i / 16) for i in range(17)],
            white,
            bone if j == 1 else gilt,
            n=7,
        )
    h.ball(at(-0.069 * s, 0, 0.33), (0.301, 0.284, 0.149), white, "Aurora", q, n=16, k=9)
    h.ball(
        at(-0.096 * s, 0, 0.461),
        (0.203, 0.066, 0.047),
        0x003523,
        "Ebon",
        q @ Q(Z, -s * 0.326),
        n=17,
        k=7,
    )
    h.ball(at(-0.174 * s, 0.097, 0.473), (0.069, 0.061, 0.043), white, "Wick", q, n=9, k=6)
    h.tube(
        [
            at(s * x, y, z)
            for x, y, z in [
                (-1.256, 0.339, 0.116),
                (-0.68, 0.472, 0.291),
                (-0.209, 0.574, 0.24),
                (0.516, 0.614, 0.143),
                (1.087, 0.643, -0.161),
            ]
        ],
        [0.021, 0.131, 0.172, 0.114, 0.007],
        white,
        bone,
        n=9,
    )
    h.tube(
        [
            at(s * x, y, z)
            for x, y, z in [
                (-1.153, 0.39, 0.162),
                (-0.636, 0.527, 0.391),
                (-0.136, 0.634, 0.392),
                (0.537, 0.653, 0.249),
                (0.984, 0.669, -0.103),
            ]
        ],
        [0.012, 0.047, 0.069, 0.073, 0.006],
        white,
        gilt,
        n=7,
    )


def ear(h, s):
    # Broad scooped blade with a rolled, tipped edge, visible on both sides.
    vs = []
    fs = []
    col = []

    def at(t, u):
        width = sin(t * pi) ** 0.741
        return V(
            (
                (1.371 + 3.461 * t - 0.226 * u * width) * s,
                0.792 + 1.413 * t + u * width * 0.836 - 0.211 * sin(t * pi * 1.28),
                0.094 + 0.51 * t + (0.09 + 0.583 * u * u) * width,
            )
        )

    for i in range(21):
        for j in range(13):
            u = j / 6 - 1
            vs.append(at(i / 20, u))
            col.append(blend(ink, rain, abs(u) ** 2 * 0.57 + 0.162 * cos(i * 0.19)))
            if i * j:
                n = i * 13 + j
                face = (n - 14, n - 13, n, n - 1)
                fs.append(face if s > 0 else tuple(reversed(face)))
    h.part("Spirit", vs, fs, colors=col, smooth=True)
    for d in [-1, 1]:
        path = [at(i / 22, d) for i in range(23)]
        h.tube(path, [0.021 + 0.166 * (1 - i / 22) ** 0.863 for i in range(23)], white, bone, 8)
        h.tube(
            [p + Z * 0.103 for p in path],
            [0.013 + 0.041 * sin(i * pi / 22) for i in range(23)],
            white,
            magic,
            5,
        )
    for i in range(57):
        t = r.uniform(0.138, 0.714)
        u = r.uniform(-0.914, 0.783)
        h.tube(
            [
                at(t, u),
                at(t + 0.067, u * 0.88) + Z * 0.037,
                at(t + r.uniform(0.121, 0.226), 0.827 * u) + Z * 0.027,
            ],
            [0.021, 0.046, 0.002],
            r.choice([mint, dark, 0x6FA78A]),
            "Spirit",
            4,
        )
    p = at(0.642, -1)
    q = Q(Y, s * 0.227)
    h.pipe(p - Y * 0.211, 0.278, 0.043, white, gilt, q, n=18)
    h.turn(
        "Aurora",
        p - Y * 0.839,
        [(0.021, -0.204), (0.134, 0.136), (0.022, 0.361)],
        white,
        UP,
        6,
        smooth=False,
    )


def antlers(h, s):
    # Continuous beams with six upright tines on either side. Draw an inlaid
    # channel up the wood and finish each crown with a point of cold light.
    parts = [
        (
            [(1.089, 2.101, -0.18), (1.91, 3.91, -0.119), (3.56, 3.971, -0.2), (5.346, 4.254, 0.021)],
            0.487,
            0.297,
        ),
        (
            [
                (5.328, 4.249, 0.02),
                (7.37, 4.466, 0.478),
                (8.824, 5.787, 0.727),
                (8.217, 8.863, 1.126),
            ],
            0.303,
            0.004,
        ),
        (
            [
                (2.044, 3.352, -0.113),
                (3.233, 4.476, 0.161),
                (1.816, 5.356, 0.241),
                (2.29, 6.918, 0.318),
            ],
            0.327,
            0.004,
        ),
        (
            [
                (2.393, 4.373, 0.081),
                (2.151, 5.972, 0.279),
                (4.207, 6.46, 0.374),
                (3.956, 8.964, 0.493),
            ],
            0.211,
            0.005,
        ),
        (
            [
                (4.154, 4.118, -0.11),
                (5.319, 4.586, -0.376),
                (5.481, 6.514, -0.284),
                (5.218, 7.911, -0.139),
            ],
            0.271,
            0.002,
        ),
        (
            [
                (5.689, 4.336, 0.12),
                (6.817, 5.073, 0.177),
                (6.073, 6.863, 0.374),
                (6.614, 8.156, 0.213),
            ],
            0.252,
            0.003,
        ),
        (
            [
                (7.294, 5.321, 0.548),
                (8.073, 6.214, 0.414),
                (8.713, 5.651, 0.721),
                (9.161, 7.134, 0.493),
            ],
            0.196,
            0.002,
        ),
        (
            [
                (3.367, 3.977, -0.012),
                (4.174, 4.093, 1.281),
                (3.977, 5.361, 1.731),
                (3.351, 6.114, 1.611),
            ],
            0.227,
            0.003,
        ),
        (
            [
                (1.683, 3.107, 0.043),
                (1.931, 3.613, 0.931),
                (1.217, 4.386, 1.314),
                (1.312, 5.451, 1.287),
            ],
            0.211,
            0.002,
        ),
    ]
    for k, (curve, a, b) in enumerate(parts):
        curve = [(x * s, y, z) for x, y, z in curve]
        path = [bez(*curve, i / 18) for i in range(19)]
        widths = [a * (1 - i / 18) ** 0.86 + b * (i / 18) + 0.009 * sin(i * 2.11) for i in range(19)]
        widths[-1] = b
        colors = [blend(0x68BBA7, 0xCEFFDB, (i + 2) / 14) for i in range(19)]
        stripe(h, path, widths, colors, 0, mat="Antler", n=14)
        h.tube(
            [p + Z * (w * 0.983) for p, w in zip(path, widths)],
            [w * 0.193 for w in widths],
            white,
            magic,
            n=6,
        )
        if k:
            h.tube(
                [path[-4], path[-3], path[-2], path[-1]],
                [v * 1.09 for v in widths[-4:]],
                white,
                "Aurora",
                8,
            )
        for i in [2, 3, 4, 12, 13] if not k else [7, 9] if k % 2 else [4]:
            axis = (path[i + 1] - path[i - 1]).normalized()
            h.ring(
                path[i],
                widths[i] * 1.131,
                widths[i] * 0.913,
                0.076,
                white,
                gilt,
                Z.rotation_difference(axis),
                14,
                lip=0.013,
            )
    for i, c in enumerate([(4.147, 4.127, -0.157), (7.311, 5.041, 0.574)]):
        a = V((s * c[0], c[1], c[2]))
        for j in range(7 + i * 7):
            p = a - Y * (0.153 * j)
            h.pipe(p, 0.102, 0.021, white, gilt, Q(Y, pi / 2 * (j % 2) + 0.383), 10, k=4)
        jewel(h, p - Y * 0.311, Q(), 0.221 + 0.124 * i)


def mantle(h, s):
    # Lacquer-green guard hairs break up the cheek silhouette.
    for i in range(62):
        t = i / 62
        x = (1.34 + 0.412 * t) * s
        a = V((x, 1.663 - t * 2.941, 0.213 + r.uniform(-0.561, 0.34)))
        b = V((s * (2.714 + r.random() * 0.784), 0.511 - t * 4.021, -0.31 + r.uniform(-0.561, 0.34)))
        d = V((s * (1.062 + r.random() * 0.917), -0.751 - t * 4.647, 0.091 + r.uniform(-0.616, 0.11)))
        path = [bez(a, a.lerp(b, 0.33) + Y * 0.39, b, d, j / 7) for j in range(8)]
        w = r.uniform(0.122, 0.341)
        h.tube(
            path,
            [w * k for k in (0.736, 0.881, 1, 0.861, 0.713, 0.458, 0.263, 0.011)],
            r.choice([dark, jade, ink, 0x204345, 0x0F3035]),
            "Spirit",
            7,
        )
        if i % 4 == 0:
            h.tube(
                [p + Z * 0.087 + s * X * 0.105 for p in path],
                [0.051, 0.068, 0.079, 0.047, 0.026, 0.027, 0.014, 0.004],
                white,
                magic if i % 3 else gilt,
                5,
            )


def build():
    h = Model("Wraith")
    muzzle(h)
    for s in [-1, 1]:
        mantle(h, s)
        ear(h, s)
        eyes(h, s)
        antlers(h, s)
        h.tube(
            [
                (x * s, y, z)
                for x, y, z in [
                    (0.111, -1.706, 2.423),
                    (0.446, -0.749, 2.271),
                    (0.796, 0.366, 2.057),
                    (1.673, 1.34, 1.238),
                    (1.323, 2.383, 1.012),
                    (0.703, 2.839, 1.219),
                    (0.012, 3.233, 1.171),
                ]
            ],
            [0.019, 0.081, 0.073, 0.13, 0.11, 0.071, 0.031],
            white,
            gilt,
            9,
        )
        h.tube(
            [
                (x * s, y, z)
                for x, y, z in [
                    (0.351, 1.033, 2.283),
                    (0.763, 1.211, 2.063),
                    (1.376, 1.889, 1.354),
                    (0.629, 2.514, 1.691),
                    (0.313, 2.941, 1.494),
                ]
            ],
            [0.021, 0.089, 0.083, 0.049, 0.014],
            white,
            bone,
        )
    jewel(h, (0, 1.574, 2.141), Q(X, -0.211), 0.702)
    for j in range(4):
        h.box(
            (0, 0.49 - j * 0.534, 2.157 + 0.074 * j),
            (0.191 - j * 0.031, 0.191 - j * 0.031, 0.159),
            white,
            magic,
            0.021,
            Q(Z, pi / 4),
        )
    h.finish()
