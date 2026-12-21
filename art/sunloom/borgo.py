"""Terracotta roof courses, painted lime plaster and the terraces by the sea."""

from math import sin, cos, tau, pi, atan, sqrt
from random import Random
from studio import Model, V, Q, X, Y, Z, UP, white, scale, dims, TIM, B, G, I, C, D
from ornament import roundel
from coast import Shore, Rock
from machine import cream, green, azure, red, ink, E

r = Random(85521)
walls = [0xE8975E, 0xFFDB8A, 0xF3B289, 0xF6CD73, 0xFE9968, 0xFDE4B3]
shutters = [0x166D78, 0x236386, 0x196452, 0x307494, 0x25578A, 0x197C77]
tiles = [0xA94429, 0xB9451F, 0xC15D32, 0xCE7147, 0xCA5326]
lime = "Lime"
ocean = 0x205571


def window(h, p, q, w, H, leaf=True, light=True):
    origin = V(p)

    def panel(x, y, z, width, height, thick, color, m=TIM):
        h.box(origin + q @ V((x, y, z)), (width, height, thick), color, m, 0.004, q)

    panel(0, 0, 0.014, w, H, 0.047, ink, C)
    panel(
        0,
        0,
        0.044,
        0.877 * w,
        H * 0.926,
        0.024,
        white if light else 0x273F43,
        "Pearl" if light else C,
    )
    for d in [-1, 1]:
        panel(d * w * 0.5, 0, 0.058, 0.072, H + 0.119, 0.143, 0.819)
        panel(0, d * H * 0.5, 0.066, w + 0.146, 0.079, 0.168, 0.761)
        if leaf:
            x = d * w * 0.777
            c = r.choice(shutters)
            panel(x, 0, 0.054, 0.401 * w, H, 0.061, c, E)
            for i in range(8):
                panel(
                    x, (i - 3.5) * H * 0.116, 0.104, 0.374 * w, H * 0.073, 0.048, scale(c, 1.206), C
                )
            for k in [-1, 1]:
                panel(x, k * H * 0.37, 0.131, 0.436 * w, 0.027, 0.031, white, I)
    panel(0, 0.127, 0.069, w, 0.033, 0.039, cream, E)
    panel(0, 0, 0.063, 0.028, H, 0.041, cream, E)
    panel(0, -H * 0.5 - 0.084, 0.066, w + 0.326, 0.106, 0.234, cream, lime)


def roof(h, w, d, H, yaw=False):
    rot = Q(Y, pi * 0.5) if yaw else Q()
    if yaw:
        w, d = d, w
    dx = w * 0.5 + 0.326
    dz = d * 0.5 + 0.316
    rise = w * 0.277
    slope = atan(rise / dx)
    span = sqrt(dx**2 + rise**2)
    for i in [-1, 1]:
        q = rot @ Q(Z, -slope * i)
        h.box(
            rot @ V((i * dx * 0.481, H + rise * 0.51, 0)),
            (span + 0.086, 0.127, dz * 2),
            0.487,
            TIM,
            0.016,
            q,
        )
        for k in range(8):
            z = (k - 3.5) * dz * 0.247
            h.box(
                rot @ V((i * dx * 0.433, H + rise * 0.49 - 0.134, z)),
                (span, 0.089, 0.067),
                0.693,
                TIM,
                0.009,
                q,
            )
        n = int(2 * dz / 0.224)
        for k in range(n):
            z = (k - (n - 1) * 0.5) * dz * 2 / n
            p = rot @ V((i * dx * 0.5, H + rise * 0.5 + 0.073, z))
            h.box(p, (span + 0.093, 0.073, dz * 2 / n - 0.005), r.choice(tiles), C, d=0.012, rot=q)
            path = [
                rot @ V((i * dx * j / 8, H + rise * (1 - j / 8) + 0.107, z + dz / n))
                for j in range(9)
            ]
            h.tube(path, 0.063, r.choice(tiles), C, n=6)
            if k % 2 == 0:
                for j in range(1, 7, 2):
                    h.tube(
                        [path[j] - q @ X * 0.024, path[j] + q @ X * 0.023], 0.068, 0xD67040, C, n=6
                    )
        h.box(
            rot @ V((dx * i, H - 0.012, 0)),
            (0.139, 0.139, dz * 2 + 0.142),
            r.choice(tiles),
            C,
            d=0.019,
        )
        for d0 in [-1, 1]:
            z = dz * d0
            h.rod(
                rot @ V((0, H + rise + 0.043, z)),
                rot @ V((dx * i, H + 0.027, z)),
                0.089,
                r.choice(tiles),
                C,
                n=8,
            )
            for j in range(8):
                x = w * (j + 0.5) / 16 * i
                high = rise * (1 - abs(x) / dx)
                h.box(
                    rot @ V((x, H + high * 0.5 - 0.053, (dz - 0.313) * d0)),
                    (w * 0.062 + 0.007, high + 0.051, 0.1),
                    0xEFC28C,
                    lime,
                    d=0.006,
                    rot=rot,
                )
    h.rod(
        rot @ V((0, H + rise + 0.124, -dz - 0.113)),
        rot @ V((0, H + rise + 0.124, dz + 0.113)),
        0.124,
        r.choice(tiles),
        C,
        n=14,
    )
    for i in range(13):
        h.pipe(
            rot @ V((0, H + rise + 0.124, (i - 6) * dz / 6)),
            0.125,
            0.017,
            0xA4472A,
            C,
            rot,
            n=10,
            k=4,
        )


def awning(h, w, y, z, c):
    n = 11
    for i in range(n):
        x = w * ((i + 0.5) / n - 0.5)
        color = cream if i % 2 == 0 else c
        h.box((x, y, z + 0.431), (w / n + 0.003, 0.047, 0.945), color, D, 0.011, Q(X, 0.418))
        h.box((x, y - 0.227, z + 0.861), (w / n, 0.139, 0.038), color, D, 0.005)
        h.ball((x, y - 0.309, z + 0.861), (w / n * 0.499, 0.111, 0.017), color, D, n=12, k=6)
    for d in [-1, 1]:
        h.beam(
            (d * w * 0.447, y - 0.696, z),
            (d * w * 0.447, y - 0.227, z + 0.86),
            0.029,
            0.029,
            white,
            B,
        )
    h.rod((-w * 0.563, y - 0.171, z + 0.879), (w * 0.563, y - 0.171, z + 0.879), 0.024, white, B, n=7)


def house(i, site):
    w, H, d = site["size"]
    c = walls[i]
    trim = shutters[i]
    h = Model("Casa" + str(i), site["at"])
    h.box((0, -0.131, 0), (w + 0.118, 0.261, d + 0.118), 0xC59971, lime, d=0.047)
    if i != 5:
        h.box((0, H * 0.5, 0), (w, H, d), c, lime, d=0.041)
    else:
        h.box((0, H * 0.5, -d * 0.5), (w, H, 0.108), c, lime, d=0.023)
        for j in range(15):
            h.box(
                (0, 0.019, (j - 7) * d * 0.066),
                (w, 0.05, 0.064 * d),
                r.uniform(0.719, 1.137),
                TIM,
                0.009,
            )
        for x0 in [-w * 0.5, w * 0.5]:
            h.box((x0, H * 0.5, 0), (0.116, H, d), c, lime, 0.018)
        h.finish()
        h = Model("StudioFront", site["at"])
        h.box((0, H * 0.5, d * 0.5), (w, H, 0.117), c, lime, d=0.019)
    for sign in [-1, 1]:
        for s in [-1, 1]:
            x, z = (w * 0.5 - 0.036) * sign, (d * 0.5 - 0.041) * s
            for j in range(round(H / 0.367)):
                h.box(
                    (x, 0.174 + 0.366 * j, z),
                    (0.214 if j % 2 else 0.161, 0.33, 0.163 if j % 2 else 0.218),
                    0xFDE3BF,
                    lime,
                    0.014,
                )
        if i != 5:
            window(h, (0.83 * sign, H - 0.831, -d * 0.51), Q(Y, pi), 0.691, 0.969, True, False)
            for j in [-1, 1]:
                window(
                    h,
                    ((w * 0.5 + 0.032) * sign, H - 0.931, j * 0.636),
                    Q(Y, pi / 2 * sign),
                    0.632,
                    0.927,
                    True,
                    j == sign,
                )
        window(h, (sign * 0.773, H - 0.753, d * 0.5 + 0.061), Q(), 0.593, 0.816, True, False)
        x = sign * w * 0.384
        h.box((x, 0.928, d * 0.5 + 0.102), (0.117, 1.814, 0.183), cream, lime, d=0.012)
    h.box((0, 1.021, d * 0.5 + 0.082), (1.169, 1.988, 0.116), 0.549, TIM, d=0.023)
    h.box((0, 0.996, d * 0.5 + 0.16), (1.036, 1.871, 0.093), trim, E, d=0.021)
    for j in range(7):
        h.box(
            ((j - 3) * 0.129, 0.724, d * 0.5 + 0.207),
            (0.123, 1.191, 0.043),
            scale(trim, r.uniform(0.813, 1.146)),
            E,
            d=0.008,
        )
    roundel(h, (0, 1.531, d * 0.5 + 0.228), 0.342, Q(), ink, "Pearl", 3)
    h.bolt((0.342, 0.898, d * 0.5 + 0.251), 0.048, G)
    h.box((0, 0.061, d * 0.5 + 0.277), (1.306, 0.118, 0.583), cream, lime, 0.014)
    if i in (1, 3, 5):
        awning(h, w * 0.883, 2.097, d * 0.5 + 0.102, [azure, red, green][(i - 1) // 2])
    for y in [H - 0.104, H - 0.229]:
        h.box((0, y, 0), (w + 0.347, 0.086, d + 0.337), 0xFFECC3, lime, 0.019)
    if i in [0, 3]:
        y = H + 0.149
        z = 0
        h.box((0, H + 0.071, z), (w + 0.342, 0.211, d + 0.319), cream, lime, 0.021)
        k = 1.037
        h.box((0, y + 1.016, z), (k * 1.87, 2.17, k * 1.814), c, lime, 0.063)
        for j in range(4):
            q = Q(Y, j * pi / 2)
            roundel(h, V((0, y + 1.218, z)) + q @ Z * 1.005, 0.513, q, trim, "Light", 5)
        h.box((0, y + 2.137, z), (2.27, 0.144, 2.27), cream, lime, 0.021)
        h.turn(
            E,
            (0, y + 2.173, z),
            [
                (1.107, 0),
                (1.073, 0.137),
                (0.979, 0.367),
                (0.839, 0.682),
                (0.519, 0.941),
                (0.196, 1.073),
                (0.152, 1.257),
            ],
            trim,
            UP,
            n=34,
        )
        for j in range(16):
            a = j * tau / 16
            h.tube(
                [
                    (cos(a) * dx, y + 2.175 + dy, z + sin(a) * dx)
                    for dx, dy in [
                        (1.111, 0),
                        (0.974, 0.371),
                        (0.843, 0.689),
                        (0.52, 0.949),
                        (0.188, 1.086),
                    ]
                ],
                0.019,
                white,
                B,
                n=6,
            )
        h.ball((0, y + 3.469, z), (0.107, 0.174, 0.106), white, G)
    h.finish()
    if i not in [0, 3]:
        h = Model("Tiles" + str(i), site["at"])
        roof(h, w, d, H, i == 2)
        for s in [-1, 1]:
            h.box((s * w * 0.352, H - 0.214, 0), (0.117, 0.188, d + 0.623), 0.533, TIM, 0.011)
        x = -0.954 if i % 2 else 0.823
        h.box((x, H + 0.586, -0.573), (0.361, 1.532, 0.421), cream, lime, 0.026)
        h.box((x, H + 1.293, -0.573), (0.461, 0.231, 0.544), red, C, 0.019)
        h.rod((x, H + 1.402, -0.573), (x, H + 1.683, -0.573), 0.166, 0xAF4F2B, C, n=12)
        h.finish()


def ground():
    h = Model("Cliff")
    shore = Shore(
        h,
        Rock(
            [0xB3927B, 0xD8BF9A, 0xC39176, 0xBE8666, 0x8A715C],
            [0x586766, 0x666960, 0x83746F, 0x84765F],
            [0x76863C, 0x799A45, 0x54783D],
        ),
        7336,
    )
    for x, z, w, d, y in [
        (-8.233, 0.271, 2.689, 4.311, 1.866),
        (-7.296, -3.687, 2.286, 3.084, 1.92),
        (7.824, -1.513, 2.937, 3.406, 1.613),
        (7.489, 2.559, 2.424, 3.062, 1.264),
        (0.171, -0.568, 5.71, 3.017, 1.833),
        (1.437, 3.555, 3.361, 2.117, 1.638),
        (-7.812, 3.127, 2.493, 2.166, 1.167),
        (-1.276, -3.411, 4.856, 1.345, 1.062),
    ]:
        shore.mound(x, z, w, d, y, rough=0.137)
    shore.gravel(
        [
            (-10.314, 3.279, 0.864),
            (-8.732, 5.671, 0.641),
            (-4.82, 4.652, 0.347),
            (-4.555, 3.372, 0.703),
            (-3.366, 3.556, 0.614),
            (-2.164, 4.315, 0.641),
            (-0.649, 5.611, 0.631),
            (3.856, 5.89, 0.56),
            (8.937, 5.232, 0.561),
            (10.762, 1.387, 0.758),
            (10.311, -4.162, 0.737),
            (5.884, -5.527, 0.869),
            (-6.437, -6.184, 0.677),
        ]
    )

    # Retain relief below the deck. Flattening every top face to the
    # same coordinate makes the contact shadows unstable at grazing angles.
    def compress(y, ceiling):
        d = ceiling - y
        return y if d >= 0.349 else ceiling - 0.349**2 / (0.698 - d)

    def clear(x, y, z):
        if z < -3.946 and abs(x - 0.31) < 5.369:
            y = compress(y, 0.96)
        if -5.791 < x < -1.716 and z > 2.184:
            y = compress(y, 0.184)
        if 0 < x < 5 and z > 2.076:
            y = compress(y, 1.752)
        if x > 4.8 and z > 4.116:
            y = compress(y, 0.689)
        if x > 5.614 and z > 1.025:
            y = compress(y, 1.053 if z < 4.308 else 0.493)
        if x > 7.121 and z > -2.051:
            y = compress(y, 1.284)
        if z > 5.138 and -2 < x < 4.91:
            y = compress(y, 0.293)
        if x < -5.411 and z > 3.337:
            y = compress(y, 1.051)
        return x, -z, y

    h.verts = [clear(x, y, -z) for x, z, y in h.verts]
    h.finish()
    h = Model("Arcade")
    # Cloister of radial voussoirs below the limewashed street.
    for sign in [-1, 1]:
        x = sign * 7.957
        top = 2.117 if sign < 0 else 1.236
        for j in range(4):
            h.box((x, top - 0.418 - 0.401 * j, -0.364), (4.116, 0.411, 7.787), 0xC99769, lime, 0.047)
        h.box((x, top - 0.104, -0.481), (4.438, 0.226, 8.117), cream, lime, 0.026)
        for z in [-3.729, -1.362, 1.033, 3.522]:
            for j in range(8):
                h.box(
                    (x + sign * 1.937, 0.14 + j * 0.316, z),
                    (0.534, 0.306, 0.326),
                    0xE3BC85,
                    lime,
                    0.021,
                )
    for x, z, H in [(-8.143, 1.166, 2.247), (7.746, 3.947, 1.243)]:
        h.box((x, H - 0.204, z), (4.27, 0.21, 2.233), cream, lime, d=0.021)
    h.finish()


def build():
    ground()
    for i, site in enumerate(dims["houses"]):
        house(i, site)
