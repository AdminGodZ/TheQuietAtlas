"""Cedar joinery, roof courses and the tea room inside the pot."""

from math import sin, cos, pi, tau
from studio import dims, Model, V, Q, Y, Z, UP, white, scale, rng, B, C, G, TIM, S, D
from porcelain import P, blue, ink

red = 0xBF3724
wine = 0x722119
jade = 0x1F5858
cream = 0xFFF0CF


def post(h, x, z, y0, y1, r=0.133, bright=True):
    h.box(
        (x, (y0 + y1) * 0.5, z),
        (r * 1.86, y1 - y0, r * 1.86),
        red if bright else 0.492,
        C if bright else TIM,
        d=0.017,
    )
    for y in [y0 + 0.091, y1 - 0.102]:
        h.box((x, y, z), (r * 2.12, 0.162, r * 2.12), ink, C, d=0.011)
        for d in [-1, 1]:
            h.box((x, y + d * 0.074, z), (r * 2.16, 0.019, r * 2.16), white, B, d=0.003)
        h.bolt((x, y, z + 1.067 * r), 0.025, G)


def rail(h, a, b, count, high=0.694):
    a, b = V(a), V(b)
    h.beam(a + Y * high, b + Y * high, 0.085, 0.108, red, C, 0.014)
    h.beam(a + Y * (high + 0.052), b + Y * (high + 0.052), 0.021, 0.11, 0.44, TIM, 0.002)
    h.beam(a + Y * 0.142, b + Y * 0.142, 0.066, 0.062, wine, C, 0.007)
    for i in range(count + 1):
        v = a.lerp(b, i / count)
        master = i in [0, count] or i % 5 == 0
        r = 0.109 if master else 0.053
        y = high + (0.171 if master else 0)
        h.box(v + 0.5 * y * Y, (r, y, r), red if master else wine, C, 0)
        if master:
            h.rod(v + (y - 0.089) * Y, v + y * Y, r * 0.76, white, B, n=8)
            h.ball(v + Y * y, (r * 0.744, r * 0.86, r * 0.744), white, G, n=8, k=5)


def lantern(h, x, y, z, r, orange=True):
    h.rod((x, y, z), (x, y - 0.217, z), 0.017, 0x543222, D, n=7)
    base = V((x, y - 0.217 - r * 1.23, z))

    def ht(i):
        return (i / 10 - 0.5) * 2.36 * r

    def rad(i):
        return r * (1 - 0.423 * abs(i * 0.2 - 1) ** 3)

    h.turn(
        "Silk" if orange else "Washi",
        base,
        [(rad(i), ht(i)) for i in range(11)],
        0xFF6C3D if orange else white,
        UP,
        15,
    )
    for i in [0, 1, 3, 5, 7, 9, 10]:
        h.pipe(
            base + Y * ht(i), rad(i), r * (0.119 if i in [0, 10] else 0.028), wine, C, UP, n=16, k=4
        )
    for d in [-1, 1]:
        h.rod(base + Y * r * 1.17 * d, base + Y * r * 1.32 * d, r * 0.57, ink, C, n=12)
    h.rod(base - Y * r * 1.33, base - Y * r * 1.649, r * 0.092, white, B, n=7)
    h.rod(base - Y * r * 1.59, base - Y * r * 2.31, r * 0.106, red, D, r2=r * 0.234, n=7)


def canopy(h, y, hx, hz, ridge, height, zoff, raise_by=0.489, steps=20):
    # Interpolate the sweep of a hipped tile roof from its ridge to
    # each course at the eaves. Corner ribs have a separate upturn.
    def point(side, u, t, lift=0):
        if side in [0, 2]:
            x = (ridge + (hx - ridge) * t) * u
            z = (1 - side) * hz * t
        else:
            x = (2 - side) * (ridge + (hx - ridge) * t)
            z = hz * t * u
        return V((x, y + height * (1 - t) ** 1.736 + raise_by * t * t * u**4 + lift, z + zoff))

    for s in range(4):
        # Front and back extend the full ridge length. The hips taper to a point.
        n = steps * 2 if s % 2 == 0 else int(steps * hz * 2 / hx)
        vs = []
        fs = []
        col = []
        uv = []
        for i in range(n + 1):
            u = i * 2 / n - 1
            for j in range(12):
                t = max(0.001 if s % 2 else 0, j / 11)
                vs.append(point(s, u, t))
                uv.append((i * 0.249, t * 2.23))
                col.append(scale(0x96BDE7, rng.uniform(0.699, 1)))
                if i and j:
                    k = len(vs) - 1
                    f = (k - 13, k - 1, k, k - 12)
                    fs.append(tuple(reversed(f)) if s in [0, 3] else f)
        h.part(S, vs, fs, uv=uv, colors=col, smooth=True)
        for j in range(1, 8):
            h.tube([point(s, i / 8 - 1, j / 8, 0.001) for i in range(17)], 0.014, 0.756, S, n=4)
        for i in range(n + 1):
            u = 2 * i / n - 1
            p = [point(s, u, max(0.05 if s % 2 else 0, j / 9), 0.019) for j in range(10)]
            h.tube(p, 0.048 if i not in [0, n] else 0.089, 0xC8DAFF, S, n=6)
            tangent = (p[-1] - p[-2]).normalized()
            h.rod(p[-1] - 0.062 * tangent, p[-1] + 0.023 * tangent, 0.072, ink, C, n=8)
            if i % 2 == 0:
                h.bolt(p[-1] + 0.026 * tangent, 0.024, G, Z.rotation_difference(tangent))
            if i % 3 == 0:
                h.beam(p[-1] - Y * 0.138, p[6] - Y * 0.1, 0.116, 0.108, 0.618, TIM, 0.004)
        for d, r, m, colr in [
            (-0.176, 0.122, TIM, 0.64),
            (-0.063, 0.071, C, wine),
            (-0.032, 0.026, G, white),
            (-0.271, 0.052, C, red),
        ]:
            h.tube([point(s, i / 14 - 1, 1, d) for i in range(29)], r, colr, m, n=7)
        # Deep shade below the eaves, visible from the lake.
        h.part(
            TIM, [(x, ys - 0.065, z) for x, ys, z in vs], [tuple(reversed(f)) for f in fs], 0.435, uv
        )
        if s % 2 == 0:
            for sign in [-1, 1]:
                edge = [point(s, sign, j / 11, 0.132 + 0.116 * (j / 11) ** 4) for j in range(12)]
                h.tube(edge, 0.068, ink, C, n=9)
                h.tube([v + Y * 0.057 for v in edge], 0.021, white, G, n=5)
                a = edge[-1]
                h.ball(a, (0.088, 0.117, 0.088), white, G, UP, 9, 5)
                h.rod(a - Y * 0.815, a, 0.014, white, B, n=6)
                h.turn(
                    B,
                    a - Y * 0.99,
                    [(0.14, 0), (0.114, 0.039), (0.074, 0.17), (0.031, 0.206)],
                    white,
                    UP,
                    13,
                )
    h.rod(
        (-ridge - 0.118, y + height + 0.057, zoff),
        (ridge + 0.118, y + height + 0.057, zoff),
        0.128,
        ink,
        C,
        n=16,
    )
    for d in [-1, 1]:
        a = V((d * (ridge + 0.118), y + height, zoff))
        h.ball(a + Y * 0.123, (0.147, 0.22, 0.147), white, G, n=13, k=7)


def panel(h, x, y, z, width, height, rot=Q(), paper="Washi"):
    def at(i, j, k):
        return V((x, y, z)) + rot @ V((i, j, k))

    def rect(i, j, k, size, tint=0.497, m=TIM):
        h.box(at(i, j, k), size, tint, m, 0, rot)

    rect(0, 0, 0, (width, 0.999 * height, 0.028), white, paper)
    for d in [-1, 1]:
        rect(d * (width * 0.5 - 0.034), 0, 0.015, (0.059, height, 0.085))
        rect(0, d * (height * 0.5 - 0.031), 0.014, (width, 0.062, 0.081))
    for i in [-1, 0, 1]:
        rect(i * width * 0.25, 0, 0.023, (0.025, height, 0.027), 0.52)
    for i in [-3, -2, -1, 0, 1, 2, 3]:
        rect(0, i * height / 8, 0.03, (width, 0.031 if i % 2 == 0 else 0.018, 0.033), 0.61)


def pavilion():
    x0, y0, z0 = dims["kettle"]["center"]
    h = Model("Pavilion", (x0, y0, z0))
    for layer, (y, w, d, height) in enumerate(
        [(8.539, 1.913, 1.409, 1.655), (10.691, 1.214, 1.033, 1.137)]
    ):
        h.box((0, y + height * 0.5, 0), (w * 2 - 0.088, height, d * 2 - 0.088), wine, C, d=0.068)
        for s in [-1, 1]:
            for i in range(-2, 3):
                panel(
                    h,
                    w * i * 0.4,
                    y + height * 0.5,
                    d * s,
                    w * 0.396,
                    height - 0.139,
                    Q(Y, pi if s < 0 else 0),
                )
                if not layer:
                    h.box(
                        (w * i * 0.4, y + 0.162, d * s + s * 0.048),
                        (w * 0.386, 0.294, 0.066),
                        0.58,
                        TIM,
                        0.006,
                    )
                    h.box(
                        (w * i * 0.4, y + 0.16, d * s + s * 0.093),
                        (w * 0.323, 0.222, 0.029),
                        0.358,
                        TIM,
                        0.003,
                    )
            for i in [-1, 0, 1]:
                panel(
                    h,
                    w * s,
                    y + height * 0.5,
                    d * i * 0.666,
                    d * 0.661,
                    height - 0.139,
                    Q(Y, s * pi / 2),
                )
            for i in [-1, 1]:
                post(h, s * w, i * d, y - 0.047, y + height + 0.123, 0.096)
                for j in range(3):
                    h.box(
                        (s * w, y + height - 0.176 + 0.133 * j, i * d),
                        (0.416 + 0.22 * j, 0.104, 0.353 + 0.24 * j),
                        red if j == 1 else 0.473,
                        C if j == 1 else TIM,
                        0.006,
                    )
            for z in [-d, d]:
                h.box((0, y - 0.026, z), (2 * w + 0.377, 0.166, 0.296), 0.62, TIM, d=0.015)
                h.box((0, y + height - 0.142, z), (2 * w + 0.548, 0.132, 0.222), wine, C, d=0.014)
            h.box((s * w, y + height - 0.116, 0), (0.246, 0.127, 2 * d + 0.34), red, C, 0.006)
        if not layer:
            for i in range(-7, 8):
                h.box(
                    (0, y - 0.098, i * 0.297),
                    (5.412, 0.155, 0.294),
                    rng.uniform(0.617, 0.882),
                    TIM,
                    0.012,
                )
            for sign in [-1, 1]:
                rail(h, (-2.558, y, sign * 2.107), (2.558, y, sign * 2.107), 20, 0.562)
                rail(h, (sign * 2.558, y, -2.107), (sign * 2.558, y, 2.107), 15, 0.562)
                for j in [-2, -1, 0, 1, 2]:
                    h.beam(
                        (j, 8.113, sign * 1.482), (j, y - 0.143, sign * 2.171), 0.196, 0.14, red, C
                    )
        else:
            h.box((0, y + 0.048, 0), (2.923, 0.128, 2.422), 0.67, TIM)
    h.finish()
    h = Model("Eaves", (x0, y0, z0))
    canopy(h, 10.116, 3.487, 2.846, 1.653, 1.215, 0, 0.518, 17)
    canopy(h, 11.961, 2.461, 2.045, 0.688, 1.212, 0, 0.476, 13)
    h.finish()
    h = Model("Tower", (0, 13.272, z0))
    h.turn(
        B,
        (0, 0, 0),
        [(0.244, 0), (0.253, 0.092), (0.139, 0.153), (0.079, 0.567), (0.036, 1.026)],
        white,
        UP,
        24,
    )
    for i in range(4):
        h.pipe((0, 0.247 + i * 0.127, 0), 0.203 - 0.03 * i, 0.045, white, G, UP, 20)
    h.ball((0, 0.947, 0), (0.118, 0.17, 0.118), white, G, n=16, k=9)
    h.finish()
    h = Model("Stack", (-2.263, 10.289, z0 - 0.461))
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.424, 0),
            (0.422, 0.231),
            (0.322, 0.31),
            (0.278, 0.726),
            (0.238, 2.758),
            (0.197, 2.821),
            (0.178, 2.531),
        ],
        white,
        UP,
        24,
    )
    for y in [0.592, 1.279, 2.46, 2.74]:
        h.pipe((0, y, 0), 0.264, 0.047, ink, C, UP, 24)
    h.finish()


def balcony():
    h = Model("Bathhouse")
    for i in range(13):
        z = 1.513 + i * 0.216
        w = 5.608 if i >= 3 else 4.977
        h.box((0, 3.361, z), (w, 0.157, 0.213), rng.uniform(0.694, 1.0), TIM, d=0.011)
        for d in [-1, 1]:
            h.bolt((d * (w / 2 - 0.114), 3.442, z), 0.022, B, UP)
    for x in [-2.548, -1.664, -0.673, 0.673, 1.664, 2.548]:
        h.box((x, 3.219, 3.334), (0.19, 0.203, 2.01), 0.437, TIM, d=0.016)
        h.beam((x, 2.336, 1.976), (x, 3.193, 4.062), 0.157, 0.179, 0.615, TIM)
    h.box((0, 3.216, 4.011), (5.79, 0.16, 0.188), red, C, 0.024)
    for d in [-1, 1]:
        post(h, d * 2.516, 3.964, 3.44, 6.324, 0.113)
        post(h, d * 2.315, 2.167, 3.44, 6.327, 0.133, False)
        panel(h, d * 2.307, 4.766, 2.406, 0.743, 2.674, Q(Y, d * pi / 2))
        if d < 0:
            rail(h, (d * 2.685, 3.452, 2.391), (d * 2.685, 3.452, 4.103), 7)
        rail(h, (d * 0.922, 3.452, 4.136), (d * 2.537, 3.452, 4.136), 6)
        for j in [-1, 1]:
            a = d * (0.582 if j < 0 else 1.734)
            b = 2.274 if j < 0 else 2.036
            h.box((a, 3.458, b), (1.158, 0.036, 0.076), white, B)
            s = Model(
                "Shutter" + ("R" if d > 0 else "L") + ("Inner" if j < 0 else "Outer"), (a, 4.775, b)
            )
            panel(s, 0, 0, 0, 1.145, 2.596)
            s.box((0, -1.018, 0.064), (1.061, 0.439, 0.081), 0.532, TIM, d=0.012)
            for n in [-1, 0, 1]:
                s.box((n * 0.328, -1.01, 0.124), (0.308, 0.326, 0.039), 0.741, TIM, d=0.009)
                s.bolt((n * 0.328, -0.916, 0.146), 0.018, B)
            s.box((-d * 0.391, -0.214, 0.066), (0.061, 0.261, 0.026), white, B, d=0.007)
            s.finish()
    h.box((0, 6.199, 2.225), (5.413, 0.246, 0.259), 0.486, TIM, d=0.019)
    h.box((0, 6.183, 4.007), (5.861, 0.192, 0.266), red, C, 0.017)
    for i in [-1, 1]:
        h.box((i * 2.474, 6.19, 3.21), (0.219, 0.215, 2.21), 0.452, TIM, d=0.011)
        for j in [-1, 1]:
            h.beam(
                (i * 2.508, 5.801, 3.957), (i * 2.508 + j * 0.45, 6.121, 3.957), 0.083, 0.152, wine, C
            )
    h.finish()
    h = Model("Porch")
    canopy(h, 6.394, 3.236, 1.298, 1.936, 0.742, 3.125, 0.311, 16)
    # A signboard with a gilded steam seal.
    h.box((0, 6.139, 4.469), (1.188, 0.678, 0.163), white, B, 0.04)
    h.box((0, 6.139, 4.563), (1.105, 0.613, 0.074), ink, C, 0.036)
    for i in [-1, 1]:
        h.pipe((i * 0.42, 6.141, 4.624), 0.058, 0.019, white, G, n=16)
    h.pipe((0, 6.08, 4.62), 0.253, 0.022, white, G, None, 39, pi, pi)
    for n in [-1, 0, 1]:
        h.tube(
            [(0.138 * n + 0.034 * sin(0.483 * j - 1.1), 6.037 + 0.021 * j, 4.62) for j in range(16)],
            0.018,
            white,
            G,
        )
    h.finish()
    h = Model("Lights")
    for d in [-1, 1]:
        lantern(h, d * 1.966, 6.109, 3.969, 0.247)
        lantern(h, d * 2.873, 6.257, 3.139, 0.179, False)
        for j in [-2, -1, 0, 1, 2]:
            if j == 0:
                continue
            lantern(h, j * 1.089, 10.072, d * 1.937 - 1.071, 0.183, True)
        lantern(h, d * 1.561, 11.758, 0.287, 0.137)
        lantern(h, d * 2.367, 10.293, -1.48, 0.162, False)
    h.finish()
    h = Model("Bell", dims["bell"]["at"])
    h.rod((0, -0.016, 0), (0, -0.293, 0), 0.028, white, B)
    h.turn(
        B,
        (0, -0.51, 0),
        [
            (0.179, 0),
            (0.165, 0.033),
            (0.103, 0.118),
            (0.082, 0.208),
            (0.031, 0.26),
            (0.026, 0.189),
            (0.077, 0.112),
            (0.146, 0.009),
        ],
        white,
        UP,
        24,
        True,
    )
    h.pipe((0, -0.496, 0), 0.173, 0.017, white, G, UP, n=26)
    h.rod((0, -0.362, 0), (0, -0.959, 0), 0.012, red, D)
    h.ball((0, -0.556, 0), (0.052, 0.056, 0.056), white, G)
    h.rod((0, -0.883, 0), (0, -1.119, 0), 0.029, red, D, 0.064, n=12)
    h.finish()
    h = Model("BellCrane")
    x, y, z = dims["bell"]["at"]
    h.beam((2.519, 5.581, 3.913), (x + 0.076, y + 0.097, z), 0.087, 0.113, 0.49, TIM)
    h.rod((x, y - 0.001, z), (x, y + 0.134, z), 0.037, white, B, n=8)
    h.finish()


def china(h, x, y, z, r, color=blue, lid=True):
    at = V((x, y, z))
    h.turn(
        P,
        at,
        [
            (r * a, r * b)
            for a, b in [
                (0.56, 0),
                (0.636, 0.111),
                (0.988, 0.517),
                (1, 0.936),
                (0.854, 1.14),
                (0.684, 1.291),
                (0.574, 1.414),
                (0.461, 1.394),
                (0.552, 1.084),
                (0.579, 0.627),
            ]
        ],
        white,
        UP,
        24,
    )
    for a, b in [(0.549, 0.327), (0.966, 0.506), (0.91, 1.093), (0.581, 1.389)]:
        h.pipe(at + Y * r * b, r * a, 0.037 * r, color, C, UP, n=20, k=5)
    for i in range(12):
        t = tau * i / 12
        h.ball(
            at + V((0.981 * sin(t), 0.781, 0.981 * cos(t))) * r,
            (0.097 * r, 0.223 * r, 0.097 * r),
            color,
            P,
            n=7,
            k=4,
        )
    p = [
        at + r * V((u, v, 0))
        for u, v in [
            (-0.721, 0.488),
            (-1.21, 0.624),
            (-1.373, 1.086),
            (-1.621, 1.29),
            (-1.717, 1.251),
        ]
    ]
    h.tube(p, [0.314 * r, 0.24 * r, 0.147 * r, 0.171 * r, 0.197 * r], white, P, 13)
    h.pipe(at + V((r * 0.951, r * 0.793, 0)), r * 0.503, 0.111 * r, color, P, n=22)
    if lid:
        cap(h, at + Y * 1.433 * r, r, color)


def cap(h, at, r, color):
    h.turn(
        P,
        at,
        [
            (r * i, r * j)
            for i, j in [(0.627, 0), (0.684, 0.056), (0.611, 0.161), (0.248, 0.273), (0.106, 0.28)]
        ],
        color,
        UP,
        21,
    )
    h.ball(at + Y * r * 0.361, (r * 0.154, r * 0.138, r * 0.154), white, G, n=10, k=6)


def cup(h, x, y, z, r):
    a = V((x, y, z))
    h.turn(
        P,
        a,
        [
            (r * u, r * v)
            for u, v in [
                (0.412, 0),
                (0.43, 0.116),
                (0.941, 0.581),
                (1, 1.387),
                (0.886, 1.417),
                (0.841, 1.191),
                (0.721, 0.55),
            ]
        ],
        white,
        UP,
        19,
    )
    h.pipe(a + Y * 1.357 * r, r, 0.034 * r, blue, P, UP, n=20)
    h.rod(a + Y * 0.405 * r, a + Y * 1.199 * r, 0.836 * r, 0xAA5B23, C, n=20)


def tea():
    h = Model("TeaRoom")
    for i in range(13):
        h.box(
            (0, 3.379, 1.327 - 0.242 * i),
            (4.721, 0.134, 0.235),
            rng.uniform(0.551, 0.971),
            TIM,
            0.009,
        )
    h.box((0, 6.281, 0.152), (5.287, 0.169, 3.742), 0.344, TIM)
    for d in [-1, 1]:
        h.box((d * 2.376, 4.85, 0.141), (0.113, 2.823, 3.589), 0.631, TIM, d=0.019)
        for j in [-1, 0, 1]:
            panel(h, d * 2.271, 4.848, j * 1.017 + 0.16, 0.974, 2.497, Q(Y, -d * pi / 2))
    h.box((0, 4.86, -1.729), (4.809, 2.881, 0.124), 0.448, TIM)
    for x in [-2.247, -0.692, 0.692, 2.247]:
        post(h, x, -1.494, 3.446, 6.199, 0.099, False)
    for x in [-1.451, 1.451]:
        for y in [3.551, 4.323, 5.13, 5.913]:
            h.box((x, y, -1.287), (1.489, 0.084, 0.569), 0.851, TIM, d=0.009)
            for i in range(4):
                h.bolt((x + i * 0.362 - 0.537, y, -0.99), 0.018, B)
    for d in [-1, 1]:
        for i in range(5):
            x = d * (0.842 + i * 0.31)
            rad = rng.uniform(0.089, 0.129)
            h.turn(
                P,
                (x, 5.172, -1.273),
                [
                    (rad * 0.8, 0),
                    (rad, 0.132),
                    (rad, 0.264),
                    (rad * 0.693, 0.3),
                    (rad * 0.716, 0.371),
                ],
                ink if i % 2 else white,
                UP,
                n=15,
            )
            h.rod((x, 5.537, -1.273), (x, 5.608, -1.273), rad * 0.691, white, B)
        china(h, d * 1.477, 4.369, -1.183, 0.26, red if d > 0 else jade)
        for x in [-1, 1]:
            cup(h, d * 1.481 + x * 0.531, 4.367, -1.174, 0.103)
    # Solid carcass and running clearances around the sliding drawer.
    for d in [-1, 1]:
        h.box((1.477 + d * 0.657, 3.943, -1.165), (0.107, 0.669, 0.789), 0.718, TIM, 0.01)
        h.box((1.477, 3.948 + d * 0.291, -1.165), (1.237, 0.079, 0.782), 0.742, TIM, 0.009)
    for x in [-1.82, -1.13]:
        china(h, x, 3.596, -1.156, 0.248, blue)
    h.box((0, 4.844, -1.56), (1.263, 2.619, 0.103), 0xE6C994, D, d=0.006)
    h.rod((-0.58, 5.838, -1.437), (0.58, 5.838, -1.437), 0.065, ink, C)
    # Low table on a woven mat, cushions, tea things and tiny sweets.
    for d in [-1, 1]:
        h.box((d * 0.724, 3.472, 0.469), (1.442, 0.048, 2.638), 0xD09961, D, d=0.011)
        h.box((d * 1.382, 3.499, 0.469), (0.105, 0.012, 2.638), jade, D)
        for z in [-0.129, 1.054]:
            h.box((d * 0.706, 3.748, z), (0.168, 0.478, 0.161), 0.561, TIM, d=0.018)
        h.ball((d * 1.416, 3.594, 0.497), (0.474, 0.161, 0.536), red, D, n=22, k=10)
        h.pipe((d * 1.414, 3.601, 0.496), 0.437, 0.017, cream, D, UP, n=24)
    h.box((0, 4.001, 0.477), (1.871, 0.128, 1.628), 0.917, TIM, d=0.031)
    h.box((0, 4.077, 0.496), (0.683, 0.019, 1.695), 0x203E47, D, d=0.002)
    for j in range(10):
        h.box((0, 4.088, 1.137 + j * 0.022), (0.624, 0.009, 0.012), 0xF8BE5E, D, d=0)
    china(h, -0.316, 4.092, 0.267, 0.298, ink, False)
    cup(h, -0.592, 4.066, 0.948, 0.145)
    cup(h, 0.581, 4.066, 0.177, 0.126)
    h.turn(
        P,
        (0.419, 4.091, 0.817),
        [(0.186, 0), (0.304, 0.067), (0.309, 0.092), (0.142, 0.06)],
        ink,
        UP,
        24,
    )
    for i, c in enumerate([0xF8AB8C, 0xECDFB9, 0x98B74A]):
        h.ball(
            (0.43 + 0.124 * cos(i * tau / 3), 4.215, 0.821 + 0.122 * sin(i * tau / 3)),
            (0.105, 0.082, 0.106),
            c,
            D,
            n=12,
            k=6,
        )
    for d in [-1, 1]:
        lantern(h, d * 1.622, 6.174, 0.541, 0.214, False)
    h.finish()
    h = Model("Cover", (-0.316, 4.092 + 1.433 * 0.298, 0.267))
    cap(h, V(), 0.298, ink)
    h.finish()
    h = Model("Drawer", (1.477, 3.947, -1.115))
    h.box((0, -0.192, 0), (1.13, 0.047, 0.659), 0.704, TIM, d=0.009)
    for d in [-1, 1]:
        h.box((d * 0.541, -0.041, 0), (0.048, 0.302, 0.618), 0.544, TIM, d=0.007)
        h.box((0, 0, d * 0.337), (1.155, 0.437, 0.049), wine, C, d=0.011)
    h.box((0, 0, 0.379), (1.064, 0.361, 0.04), 0.828, TIM, d=0.013)
    h.pipe((0, -0.064, 0.451), 0.092, 0.023, white, B, n=18)
    h.bolt((0, 0.034, 0.419), 0.044, G)
    for i in range(6):
        h.ball(
            (i * 0.141 - 0.329, -0.087, 0),
            (0.068, 0.082, 0.09),
            [0xB67B55, 0x7C944C, 0xFBC571][i % 3],
            D,
            n=8,
            k=5,
        )
    h.finish()
    h = Model("Scroll", (0, 5.761, -1.421))
    h.box((0, -1.054, 0), (1.022, 2.108, 0.023), 0xB64D36, D)
    h.box((0, -1.055, 0.019), (0.908, 1.741, 0.017), cream, D)
    h.rod((0, -0.644, 0.029), (0, -0.644, 0.035), 0.256, red, D, n=36)
    # Distant hills and a gnarled black pine, in silhouette on silk.
    for j in range(3):
        vs = []
        fs = []
        for i in range(31):
            x = (i - 15) * 0.029
            y = -1.026 - 0.226 * j + 0.221 * sin(x * 6 + j * 1.7) + rng.uniform(-0.052, 0.052)
            vs.extend([(x, -1.863, 0.036 + j * 0.009), (x, y, 0.036 + j * 0.009)])
            if i:
                fs.append((i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1))
        h.part(D, vs, fs, [0x9AB0AB, 0x4A7B82, 0x113951][j])
    h.tube(
        [
            (-0.421, -1.693, 0.061),
            (-0.251, -1.051, 0.061),
            (-0.362, -0.871, 0.061),
            (-0.258, -0.579, 0.061),
        ],
        [0.071, 0.044, 0.026, 0.006],
        ink,
        D,
    )
    for i in range(14):
        x, y = rng.uniform(-0.327, -0.094), rng.uniform(-1.076, -0.456)
        h.ball((x, y, 0.082), (0.114, 0.054, 0.016), ink, D, n=8, k=4)
    h.rod((-0.551, -2.11, 0), (0.551, -2.11, 0), 0.044, white, B)
    h.finish()


def build():
    pavilion()
    balcony()
    tea()
