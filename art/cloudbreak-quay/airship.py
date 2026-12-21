"""Panelled silk, tension hoops, lifting car and propeller of the cloud packet."""

from math import sin, cos, pi, tau
from random import Random
import numpy as np
from studio import Model, V, X, Y, Z, Q, UP, white, scale, polar, B, G, I, TIM, D, dims
from ornament import roundel, lantern
from paint import field, rgb, maps

r = Random(883)
cream = 0xFFE5B6
claret = 0x9E1C25
poppy = 0xCB3424
teal = 0x0A535D
night = 0x122F46
sand = 0xEAAF6A
brass = "Fillet"
E = "Enamel"


def extras(surface):
    x, y, f, dot = field(768, 768)
    silk = 0.617 * f(8) + 0.264 * f(17, 63) + 0.083 * f(56, 256) + 0.064 * dot
    weft = np.sin(x * tau * 216) * 0.423 + np.sin(y * tau * 269) * 0.563
    stria = f(9, 38) * 0.487 + f(33, 11) * 0.317
    cracked = np.exp(-198 * (f(12, 37) + 0.041 * silk) ** 2)
    surface(
        "Silk",
        textures=maps(
            "Balloon silk",
            rgb(0xFFF7EA) * (0.961 + 0.073 * silk + 0.035 * dot + 0.024 * weft)[..., None],
            0.171 * silk + 0.044 * weft + 0.066 * dot,
            0.547 + 0.191 * stria,
            0.063 + 0.032 * stria,
        ),
        strength=0.583,
    )
    surface(
        "Granite",
        textures=maps(
            "Mountain face",
            rgb(0xFFEAD5) * (0.858 + stria * 0.213 + silk * 0.141 - 0.166 * cracked)[..., None],
            stria * 0.626 - 0.287 * cracked + 0.311 * silk + 0.083 * dot,
            0.881 - 0.128 * stria,
            0.026 + 0.01 * silk,
        ),
        strength=1.077,
    )
    surface("Fillet", 0xFFBE61, 0.693, 0.214)
    surface("Oat", 0xFFF3CA, 0.121, 0.563)
    surface("Silver", 0xDFE3DD, 0.771, 0.241)
    surface("Scarlet", 0xDE5737, 0.037, 0.253, lit=0x9B2314)
    surface("Cloud", 0xDFFBFF, 0.036, 0.267, lit=0x69CCEF)


def shell():
    s = dims["ship"]
    y = s["balloon"]
    h = Model("Envelope", (0, y, 0))
    # Ellipsoid built of individually rounded gores sewn over a ribbed keel.
    w = 5.763
    ny = 24

    def pt(a, t, extra=0):
        d = cos(a) ** 0.856
        ridge = 0.955 + 0.039 * (0.5 - 0.5 * cos(t * ny)) + 0.006 * sin(a * 42 + sin(6 * t))
        if extra:
            ridge = 0.996
        return V(
            (w * sin(a), sin(t) * (2.89 * d * ridge + extra), cos(t) * (2.819 * d * ridge + extra))
        )

    for i in range(ny):
        n = 72
        k = 8
        vs = []
        fs = []
        cs = []
        uv = []
        for u in range(n + 1):
            f = u / n
            a = (f - 0.5) * pi * 0.982
            for j in range(k + 1):
                t = tau * (i + j / k) / ny
                v = pt(a, t)
                vs.append(v)
                uv.append((2.44 * f, 2 * (i + j / k) / ny))
                c = [poppy, claret, cream, cream, poppy, cream][i % 6]
                if abs(a) > 0.996:
                    c = night
                if abs(a) > 1.189:
                    c = teal if i % 2 == 0 else night
                if abs(a) > 0.591 and abs(a) < 0.654:
                    c = night
                cs.append(scale(c, (0.76 + 0.24 * sin(j * pi / k)) * (0.838 + 0.154 * cos(a))))
                if u and j:
                    b = len(vs) - 1
                    fs.append((b - k - 2, b - 1, b, b - k - 1))
        h.part("Silk", vs, fs, colors=cs, uv=uv, smooth=True)
        h.tube(
            [pt((f / 49 - 0.5) * pi * 0.981, i * tau / ny) for f in range(50)],
            0.026,
            0xC37A42,
            D,
            n=6,
        )
    for sign in [-1, 1]:
        for a, rad in [(0.571, 0.037), (0.654, 0.047), (0.963, 0.073), (1.011, 0.03), (1.29, 0.044)]:
            h.tube(
                [pt(sign * a, tau * j / 76, 0.027) for j in range(77)],
                rad,
                white,
                G if a != 0.963 else B,
                n=9,
            )
        for j in range(24):
            t = tau * (j + 0.5) / ny
            h.ball(pt(sign * 0.612, t, 0.031), (0.103, 0.077, 0.077), white, brass, n=9, k=4)
            a = 0.753 + 0.013 * (j % 2)
            path = [
                pt(sign * (0.721 + 0.246 * abs(k / 9 - 0.5) * 2), t + 0.221 * (k / 9 - 0.5), 0.036)
                for k in range(10)
            ]
            h.tube(path, 0.034, white, brass, n=6)
        q = Q(Y, pi * 0.5 * sign)
        h.turn(
            B,
            (sign * 5.581, 0, 0),
            [
                (0.876, -0.106),
                (0.751, 0.022),
                (0.636, 0.094),
                (0.541, 0.119),
                (0.499, 0.178),
                (0.261, 0.291),
                (0.11, 0.367),
            ],
            white,
            q,
            n=29,
        )
        h.ball((sign * 5.961, 0, 0), (0.217, 0.266, 0.266), white, "Pearl", n=19, k=8)
    # Gilded feathers and the clock bezel on the two broad faces.
    for d in [-1, 1]:
        for sign in [-1, 1]:
            for j in range(4):
                t = (j - 1.5) * 0.109
                path = (
                    [
                        pt(
                            sign * (0.234 + 0.313 * k / 18),
                            d * t + 0.411 * (1 - d) * pi * 0.5 + 0.173 * (k / 18),
                            0.091,
                        )
                        for k in range(19)
                    ]
                    if d == 1
                    else [
                        pt(sign * (0.234 + 0.313 * k / 18), pi - t - 0.173 * (k / 18), 0.091)
                        for k in range(19)
                    ]
                )
                h.tube(
                    path,
                    [0.036 + 0.089 * sin(pi * k / 18) ** 0.71 for k in range(19)],
                    white,
                    brass,
                    n=8,
                )
    h.finish()
    h = Model("Gauge", (0, y, 2.738))
    h.turn(
        B,
        (0, 0, 0),
        [
            (1.216, -0.443),
            (1.589, -0.281),
            (1.622, -0.09),
            (1.609, 0.104),
            (1.477, 0.208),
            (1.251, 0.211),
        ],
        white,
        n=59,
    )
    h.rod((0, 0, 0.205), (0, 0, 0.238), 1.477, night, E, n=59)
    for w in [1.491, 1.025, 0.884]:
        h.pipe((0, 0, 0.241), w, 0.027, white, G, n=56)
    for j in range(36):
        a = tau * j / 36
        h.ball(polar(1.563, a, 0.188), (0.045, 0.042, 0.047), white, G, n=7, k=5)
    h.finish()
    h = Model("Pennant", (0, y, -2.736), Q(Y, pi))
    roundel(h, (0, 0, 0.243), 1.49, spokes=9, lit="Pearl", depth=0.57)
    for i in range(8):
        h.ball(
            polar(0.689, tau * i / 8, 0.334),
            (0.457, 0.174, 0.128),
            teal,
            E,
            Q(Z, tau * i / 8),
            n=16,
            k=7,
        )
    h.ball((0, 0, 0.377), (0.341, 0.341, 0.174), white, G)
    h.finish()


def tail():
    y = dims["ship"]["balloon"]
    h = Model("Fin", (0, y, 0))
    for i in range(4):
        q = Q(X, pi * 0.25 + i * pi * 0.5)
        outline = [
            (-3.74, 1.461),
            (-5.497, 3.163),
            (-6.249, 3.533),
            (-6.49, 3.26),
            (-6.39, 0.591),
            (-5.216, 0.16),
        ]
        vs = [q @ V((x, b, d)) for d in [-0.089, 0.089] for x, b in outline]
        fs = [tuple(range(6)), tuple(reversed(range(6, 12)))]
        for k in range(6):
            a = (k + 1) % 6
            fs.append((k, k + 6, a + 6, a))
        h.part(E, vs, fs, teal)
        for d in [-0.103, 0.103]:
            line = [q @ V((x, b, d)) for x, b in outline]
            h.tube(line + [line[0]], 0.047, white, B, n=7)
            for j in range(3):
                h.rod(
                    q @ V((-5.273 - 0.176 * j, 1.816 + 0.277 * j, d)),
                    q @ V((-6.31, 2.111 + 0.247 * j, d)),
                    0.044,
                    cream,
                    E,
                    n=8,
                )
    h.rod((-6.762, 0, 0), (-5.46, 0, 0), 0.176, white, B, n=14)
    h.finish()
    h = Model("Screw", dims["ship"]["propeller"])
    for i in range(4):
        a = tau * i / 4
        q = Q(X, a)
        h.ball(q @ V((0, 0.739, 0)), (0.089, 0.794, 0.147), 0.813, TIM, q @ Q(Y, 0.344), n=16, k=8)
        h.rod(q @ V((0, 0.117, 0)), q @ V((0, 0.497, 0)), 0.083, white, B, n=10)
        h.ball(q @ V((0, 1.397, 0)), (0.064, 0.166, 0.077), cream, E, q @ Q(Y, 0.344))
    h.rod((-0.204, 0, 0), (0.103, 0, 0), 0.224, white, B, n=16)
    h.finish()


def car():
    h = Model("Gondola")
    h.box((0, -0.349, 0.741), (4.947, 0.588, 3.233), teal, E, 0.173)
    h.box((0, -0.581, 0.742), (4.519, 0.218, 2.816), white, B, 0.091)
    for j in range(24):
        x = (j - 11.5) * 0.199
        h.box((x, -0.029, 1.29), (0.19, 0.047, 4.593), r.uniform(0.58, 0.97), TIM, 0.009)
    h.box((0, -0.126, 2.961), (4.896, 0.149, 1.472), 0.657, TIM, 0.035)
    for d in [-1, 1]:
        x = 2.366 * d
        for z in [-0.783, 1.936]:
            h.turn(
                B,
                (x, -0.239, z),
                [
                    (0.127, 0),
                    (0.161, 0.166),
                    (0.099, 0.346),
                    (0.081, 1.156),
                    (0.163, 1.26),
                    (0.136, 1.341),
                ],
                white,
                UP,
                n=12,
            )
            for t in [0.115, 0.431]:
                h.rod((x, 1.066, z), (d * (3.117 + t), 3.941, z * 0.882), 0.029, 0x997353, D)
            h.ball((x, 1.143, z), (0.124, 0.131, 0.124), white, G)
        for j in range(5):
            z = -0.717 + j * 0.641
            h.rod((x, 0.007, z), (x, 0.753, z), 0.037, white, B, n=8)
        h.rod((x, 0.772, -0.816), (x, 0.772, 1.941), 0.071, white, G)
        lantern(h, (x, 1.467, 1.956), 0.222)
        h.beam((x, -0.567, 0.3), (x, -0.136, 3.476), 0.119, 0.107, white, B)
        for j in range(5):
            h.rod(
                (d * (1.606 + 0.1 * j), -0.209, 2.27),
                (d * (1.606 + 0.1 * j), -0.381, 2.491),
                0.066,
                white,
                I,
                n=9,
            )
        h.box((d * 2.391, 0.071, 2.991), (0.124, 0.263, 1.394), teal, E, 0.023)
    for x in [-1.064, 1.064]:
        h.rod((x, -0.006, 2.979), (x, 0.035, 2.979), 0.604, night, E, n=38)
        h.pipe((x, 0.042, 2.979), 0.581, 0.022, white, G, UP, n=34)
    h.box((0, 0.773, -0.281), (4.274, 1.557, 1.429), 0.574, TIM, 0.119)
    h.box((0, 1.691, -0.281), (4.51, 0.234, 1.631), teal, E, 0.077)
    for j in range(5):
        x = (j - 2) * 0.816
        roundel(h, (x, 0.89, 0.486), 0.324, lit="Pearl", spokes=3)
    for j in range(9):
        x = (j - 4) * 0.456
        h.box((x, 0.497, -1.033), (0.426, 0.91, 0.124), 0.851, TIM, 0.021)
        h.box((x, 1.18, -1.038), (0.41, 0.437, 0.062), white, "Light", 0.034)
    h.finish()
    h = Model("Gong", dims["ship"]["gong"])
    h.box((0, 0.084, 0.193), (0.466, 0.416, 0.336), teal, E, 0.051)
    h.rod((0, -0.037, 0.169), (0, 0.714, 0.169), 0.061, white, B)
    h.turn(
        B,
        (0, 0.179, 0.336),
        [(0.314, 0), (0.291, 0.082), (0.216, 0.126), (0.199, 0.371), (0.153, 0.414), (0.041, 0.451)],
        white,
        UP,
        n=23,
    )
    h.pipe((0, 0.219, 0.336), 0.31, 0.021, white, G, UP, n=19)
    h.ball((0, 0.123, 0.336), (0.073, 0.069, 0.071), white, "Light")
    h.finish()


def build():
    shell()
    tail()
    car()
