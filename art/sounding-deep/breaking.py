"""A wave-cut cliff, bell tower, rock pools and a lighted breakwater."""

from math import sin, cos, pi, tau
from random import Random
from studio import Y, Q, Model, white, scale, UP, dims, TIM, B, I, D, G
from nautilus import green, cream, E, A
from ornament import lantern, steps, boardwalk
from coast import Shore, Rock

r = Random(4944)
dry = [0x5A6576, 0x455868, 0x514F69, 0x786676]
wet = [0x344554, 0x395164, 0x373A49, 0x2E3D51]
lichen = [0x34665C, 0x61804D, 0x2D7560]


def basalt(h, x, z, d, y, low=-0.462, n=6):
    angle = r.uniform(-0.224, 0.318)
    radii = [r.uniform(0.861, 1.134) for i in range(n)]
    c = r.choice(dry if y > 0.691 else wet)
    slope = r.uniform(-0.133, 0.139)
    shift = r.uniform(-0.17, 0.17)
    vs = []
    col = []
    fs = []
    for j, (depth, s, g) in enumerate(
        [
            (0, 0.98, 0.726),
            (0.227, 1, 0.82),
            (0.791, 0.971, 0.956),
            (0.946, 0.95, 1),
            (1, 0.786, 1.183),
        ]
    ):
        for i in range(n):
            a = angle + tau * i / n
            k = d * s * radii[i]
            vs.append(
                (
                    x + k * cos(a) + shift * depth,
                    low + (y - low) * depth + slope * k * sin(a),
                    z + k * sin(a),
                )
            )
            col.append(
                scale(
                    r.choice(lichen) if j == 4 and r.random() < 0.44 else c,
                    g * r.uniform(0.893, 1.055),
                )
            )
            if j:
                b = (j - 1) * n + i
                q = (j - 1) * n + (i + 1) % n
                fs.append((b, b + n, q + n, q))
    fs.extend([tuple(range(n)), tuple(reversed(range(4 * n, 5 * n)))])
    h.part("Basalt", vs, fs, colors=col)


def coast():
    h = Model("Cliff")
    q = Shore(h, Rock(dry, wet, lichen), 4485)
    for x, z, w, d, y in [
        (-3.381, -0.574, 5.377, 3.122, 2.733),
        (3.662, -2.194, 5.597, 2.818, 1.927),
        (1.982, 2.897, 2.276, 2.141, 1.121),
        (-3.581, 2.739, 3.622, 2.362, 1.576),
        (-7.32, 1.071, 2.638, 2.977, 2.024),
        (-0.027, -4.547, 6.589, 1.722, 1.418),
        (-12.643, 0.41, 1.13, 1.232, 1.419),
        (7.698, -0.919, 1.972, 2.931, 1.919),
        (-1.89, 4.979, 3.18, 2.181, 0.617),
    ]:
        q.mound(x, z, w, d, y, rough=0.079, moss=0.812)
    q.gravel(
        [
            (-13.76, 1.672, 0.718),
            (-8.39, 3.512, 0.892),
            (-7.061, 5.046, 0.588),
            (-4.297, 6.173, 0.894),
            (-2.784, 7.969, 0.411),
            (0.982, 6.277, 0.603),
            (2.59, 5.341, 0.494),
            (5.861, -5.718, 0.863),
            (9.842, 2.314, 1.068),
            (10.264, -2.97, 0.632),
        ],
        9,
    )
    for x, z, y, w, n in [
        (-6.872, 3.177, 2.166, 0.801, 7),
        (-7.169, -3.518, 3.721, 0.986, 8),
        (-8.338, 0.02, 4.163, 0.762, 11),
        (-4.877, 4.812, 1.272, 0.642, 7),
        (8.517, -3.195, 4.02, 0.851, 10),
        (9.271, 0.017, 2.646, 0.891, 8),
        (7.391, 2.351, 1.273, 0.532, 8),
        (-5.758, -5.348, 2.799, 0.8, 9),
    ]:
        for i in range(n):
            a = 2.39 * i
            basalt(
                h,
                x + w * 1.521 * cos(a),
                z + w * 1.161 * sin(a),
                w * r.uniform(0.61, 1),
                r.uniform(0.243, 1.02) * y,
            )

    def cap(y, ceiling):
        d = ceiling - y
        return y if d > 0.222 else ceiling - 0.222**2 / (0.444 - d)

    def trim(x, y, z):
        if z > 4.836 and -1.113 < x < 2.251:
            y = cap(y, 1.153)
        if z > 5.042 and -3.748 < x < -0.576:
            y = cap(y, 0.332)
        if z > 2.221 and -6.611 < x < -1.083:
            y = cap(y, 1.876)
        if z < -4.383 and -6.447 < x < 6.527:
            y = cap(y, 1.181)
        if x > 2.868 and z > 2.753:
            y = cap(y, 0.663)
        if x > 1.246 and z > -3.289:
            y = cap(y, 2.156)
        return x, -z, y

    h.verts = [trim(x, y, -z) for x, z, y in h.verts]
    h.finish()


def arch():
    h = Model("Arch")
    s = dims["arch"]
    x, y, z = s["at"]
    w = s["span"] * 0.5
    # Broken basalt outside a smooth high-water arch. Each stone is tapered.
    for sign in [-1, 1]:
        for j in range(7):
            a = j * 2.399
            basalt(
                h,
                x + sign * (w + 0.307 + 0.491 * cos(a)),
                z + 1.12 * sin(a),
                0.741 + 0.261 * r.random(),
                1.676 + 2.171 * r.random(),
            )
    n = 27
    for j in range(n):
        a = pi * j / n
        b = pi * (j + 1) / n
        vs = []
        fs = []
        col = []
        raised = r.uniform(-0.104, 0.218)
        ledge = r.uniform(-0.044, 0.088)
        for f in [0, 0.067, 0.944, 1]:
            ang = a + (b - a) * f
            radius = 0.961 if f in (0, 1) else 1.0
            for k, (depth, scaleR) in enumerate(
                [
                    (-0.79, 0),
                    (-1, 0.123),
                    (-1, 0.842),
                    (-0.729, 1),
                    (0.731, 1),
                    (1, 0.857),
                    (1, 0.156),
                    (0.767, 0),
                ]
            ):
                vx = x + cos(ang) * (w - 0.59 + scaleR * 1.248) * (0.997 + 0.003 * radius)
                vy = (
                    y
                    + sin(ang) * (s["high"] - 1.116 + scaleR * (1.263 + raised))
                    - 0.087 * (1 - radius)
                )
                vz = z + depth * radius * (0.711 + 0.246 * sin(ang * 3) + ledge)
                vs.append((vx, vy, vz))
                col.append(r.choice(lichen if k in [3, 4] else dry))
            if f:
                for k in range(8):
                    u = len(vs) - 16 + k
                    v = len(vs) - 16 + (k + 1) % 8
                    fs.append((u, u + 8, v + 8, v))
        fs.extend([tuple(range(8)), tuple(reversed(range(24, 32)))])
        h.part("Basalt", vs, fs, colors=col)
    for j in range(17):
        t = j / 16
        a = pi * (0.09 + 0.819 * t)
        p = (x + w * cos(a), y + (s["high"] - 0.349) * sin(a), z - 0.124)
        basalt(h, *[p[0], p[2], 0.526, p[1] + 0.541 + 0.266 * r.random(), p[1] - 0.306], n=7)
    h.box((-9.443, 5.498, 1.133), (1.411, 0.326, 1.263), 0x53626B, "Basalt", 0.113)
    h.finish()
    # A small patinated canopy shelters the ringing bell.
    h = Model("Bellhouse", dims["bell"]["at"])
    h.box((0, -1.23, 0), (2.168, 0.168, 1.741), 0.618, TIM, 0.036)
    for d in [-1, 1]:
        for e in [-1, 1]:
            x = 0.806 * d
            z = 0.663 * e
            h.turn(
                A,
                (x, -1.216, z),
                [
                    (0.177, 0.064),
                    (0.168, 0.186),
                    (0.111, 0.251),
                    (0.071, 1.221),
                    (0.154, 1.387),
                    (0.171, 1.541),
                ],
                white,
                UP,
                n=12,
            )
            h.pipe((x, -0.034, z), 0.117, 0.026, white, G, UP, n=12)
    h.rod((0, 0, -0.859), (0, 0, 0.858), 0.061, white, B)
    h.box((0, 0.241, 0), (2.269, 0.248, 2.132), green, E, 0.064)
    for i in range(5):
        w = 2.51 - i * 0.38
        h.box((0, 0.449 + 0.236 * i, 0), (w, 0.347, w * 0.937), white, A, 0.083)
        h.box((0, 0.323 + 0.236 * i, 0), (w + 0.03, 0.027, w * 0.937 + 0.028), white, B, 0.014)
    h.rod((0, 1.41, 0), (0, 2.063, 0), 0.129, white, B, 0.022)
    h.ball((0, 1.784, 0), (0.163, 0.17, 0.166), white, "Pearl")
    h.finish()
    h = Model("Bell")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.511, -0.947),
            (0.522, -0.894),
            (0.423, -0.788),
            (0.348, -0.437),
            (0.298, -0.289),
            (0.122, -0.189),
            (0.091, -0.096),
            (0.071, -0.076),
            (0.074, -0.223),
            (0.254, -0.367),
            (0.311, -0.772),
            (0.413, -0.931),
        ],
        white,
        UP,
        n=32,
        close=True,
    )
    for dy, w in [(-0.813, 0.451), (-0.602, 0.393), (-0.346, 0.321)]:
        h.pipe((0, dy, 0), w, 0.021, white, G, UP, n=27)
    h.rod((0, -0.152, 0), (0, -0.93, 0), 0.024, white, I)
    h.ball((0, -0.961, 0), (0.091, 0.102, 0.09), white, B)
    h.finish()


def basin():
    h = Model("Tidebath", dims["pool"]["at"])
    radius = dims["pool"]["radius"]
    h.rod((0, -0.914, 0), (0, -0.171, 0), radius + 0.201, 0x3A5960, "Basalt", n=31)
    for j in range(19):
        a = j * tau / 19
        h.ring(
            (0, -0.014, 0),
            radius + 0.218,
            radius - 0.023,
            0.384 + r.random() * 0.096,
            r.choice(dry),
            "Basalt",
            UP,
            n=4,
            lip=0.024,
            sweep=0.324,
            start=a,
        )
    h.ring((0, -0.101, 0), radius + 0.222, radius + 0.211, 0.024, white, G, UP, n=48)
    for i in range(127):
        a = 2.39 * i
        d = 0.12 + 1.204 * r.random()
        p = (d * sin(a), -0.153 + 0.041 * r.random(), d * cos(a))
        h.ball(p, (0.113, 0.056, 0.094), r.choice(wet + [0xE5B06A]), E, Q(Y, a), n=8, k=4)
    h.finish()
    h = Model("Breakwater")
    for i in range(11):
        h.box(
            (0.701, 1.021 - i * 0.147, 5.519),
            (2.769 + 0.061 * i, 0.191, 1.41 + 0.092 * i),
            r.choice(dry),
            "Basalt",
            0.054,
        )
    h.box((0.701, 1.227, 5.518), (2.781, 0.279, 1.461), 0x455F61, "Basalt", 0.074)
    h.pipe((0.699, 1.22, 5.528), 1.464, 0.021, white, B, UP, n=26, sweep=1.041, start=1.113)
    h.finish()


def landing():
    s = dims["pier"]
    x, y, z = s["at"]
    h = Model("Jetty")
    for sign in [-1, 1]:
        xx = x + sign * 1.427
        h.box((xx, y - 0.269, z), (0.194, 0.291, 4.251), 0.61, TIM, 0.026)
        for j in range(4):
            zz = z - 1.833 + 1.196 * j
            for k in range(2):
                h.rod(
                    (xx + k * 0.137, -0.664, zz),
                    (xx + k * 0.137, y + 0.297, zz),
                    0.123,
                    0.559,
                    TIM,
                    n=13,
                )
            for dy in [0.173, 0.241]:
                h.pipe((xx + 0.073, y + dy, zz), 0.209, 0.036, white, A, UP, n=16)
            if j != 1:
                lantern(h, (xx + 0.058, y + 0.679, zz), 0.223)
    for i in range(21):
        zz = z - 2.021 + i * 0.202
        h.box((x, y - 0.041, zz), (3.189, 0.151, 0.195), r.uniform(0.67, 1.097), TIM, 0.014)
        for sign in [1, -1]:
            h.bolt((x + sign * 1.178, y + 0.038, zz), 0.021, B, UP)
    for dy in [0.05, 0.133, 0.23]:
        h.pipe(
            (x - 0.771, y + dy + 0.041, z + 1.311),
            0.311 + 0.018 * sin(dy * 31),
            0.05,
            0xE4AF69,
            D,
            UP,
            n=22,
        )
    for i in range(3):
        u = x + 0.581 + 0.546 * (i % 2)
        w = z + 1.336 - 0.57 * (i // 2)
        h.box((u, y + 0.289, w), (0.536, 0.517, 0.513), 0.866, TIM, 0.028)
        for d in [-1, 1]:
            h.box((u + d * 0.187, y + 0.291, w), (0.052, 0.535, 0.541), green, E, 0.009)
            h.beam(
                (u - 0.223, y + 0.521, w + d * 0.274),
                (u + 0.223, y + 0.1, w + d * 0.274),
                0.047,
                0.033,
                0.72,
                TIM,
            )
        if i == 0:
            h.ring((u, y + 0.291, w + 0.284), 0.093, 0.049, 0.016, white, B, n=13)
    steps(h, (x, 2.303, 1.487), (x, 0.926, 3.186), 1.618, 9)
    boardwalk(
        h,
        [
            (x - 1.582, 0.841, 4.607),
            (2.77, 0.754, 4.647),
            (2.798, 1.421, 5.117),
            (2.066, 1.32, 5.201),
        ],
        1.091,
        9,
        True,
        green,
    )
    boardwalk(
        h,
        [
            (-7.844, 2.01, 2.691),
            (-6.184, 2.348, 4.014),
            (-6.466, 1.916, 4.417),
            (-5.896, 1.94, 4.441),
        ],
        0.972,
        11,
        True,
        green,
    )
    boardwalk(
        h,
        [
            (-6.041, 2.01, -1.061),
            (-7.797, 1.817, -1.486),
            (-8.34, 1.742, 2.794),
            (-7.773, 2.012, 2.673),
        ],
        1.184,
        19,
        True,
        green,
    )
    h.finish()


def buoy():
    h = Model("Buoy")
    h.turn(E, (0, 0, 0), dims["buoy"]["hull"], 0xD13F1D, UP, n=25)
    for y, w in [(-0.127, 0.414), (0.061, 0.425), (0.276, 0.338)]:
        h.pipe((0, y, 0), w, 0.034, cream, E, UP, n=21)
    h.ring((0, 0.362, 0), 0.398, 0.116, 0.088, white, B, UP, n=19)
    for j in range(4):
        a = tau * j / 4
        h.rod(
            (0.311 * cos(a), 0.311, 0.311 * sin(a)),
            (0.169 * cos(a), 0.984, 0.169 * sin(a)),
            0.031,
            cream,
            E,
            n=8,
        )
    h.rod((0, 0.938, 0), (0, 1.013, 0), 0.211, white, B, n=16)
    h.turn(
        B, (0, 0.47, 0), [(0.19, 0), (0.146, 0.064), (0.102, 0.227), (0.016, 0.311)], white, UP, 18
    )
    lantern(h, (0, 1.281, 0), 0.197, "CoralGlass")
    h.finish()


def build():
    coast()
    arch()
    basin()
    landing()
    buoy()
