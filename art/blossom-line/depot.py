"""Booking hall. Removable facades leave the counter usable from either side."""

from math import sin, cos, pi, tau, atan
from studio import Model, Q, UP, Y, Z, white, rng, TIM, B, C, G, D, dims
from coach import E, CU, L, green, dark, jade, pearl, red, petal

blue = 0x264D54
ivory = 0xFFE5B4


def lamp(h, x, y, z, r):
    h.rod((x, y, z), (x, y - 0.167, z), 0.015, white, B)
    y -= 0.17 + r
    h.turn(
        "Shade",
        (x, y, z),
        [
            (v * r, d * r)
            for v, d in [
                (0.55, -1.07),
                (0.89, -0.84),
                (1, -0.46),
                (1, 0.53),
                (0.863, 0.84),
                (0.568, 1.113),
            ]
        ],
        white,
        UP,
        n=18,
    )
    for d in [-1, 1]:
        for a in [0, 0.393, 0.771, 1.026]:
            h.pipe(
                (x, y + a * r * d, z),
                r * (1 - 0.376 * a**3),
                r * (0.039 if a < 0.99 else 0.123),
                red if a < 0.99 else dark,
                C,
                UP,
                n=18,
                k=4,
            )
        h.rod((x, y + 1.046 * r * d, z), (x, y + 1.209 * r * d, z), 0.581 * r, dark, C, n=14)
    h.rod((x, y - 1.179 * r, z), (x, y - 1.611 * r, z), 0.011, white, B)
    h.rod((x, y - 1.599 * r, z), (x, y - 2.041 * r, z), 0.024, red, D, 0.046)


def ticket_house():
    h = Model("Office")
    for i in range(28):
        x = (i - 13.5) * 0.181
        h.box((x, -0.099, -0.114), (0.177, 0.194, 3.713), rng.uniform(0.62, 1.0), TIM, d=0.009)
        for z in [-1.864, -0.496, 1.638]:
            h.bolt((x, -0.003, z), 0.013, B, UP)
    for x in [-2.341, 2.341, -1.384, 1.384, 0]:
        for z in [-1.771, 1.436]:
            h.box((x, -1.861, z), (0.192, 3.37, 0.179), 0.438, TIM, 0.014)
            for y in [-0.47, -2.219]:
                h.box((x, y, z), (0.231, 0.131, 0.207), green, E, 0.012)
                h.bolt((x, y, z + 0.101), 0.021, B)
        for dz in [-1, 1]:
            h.beam((x, -0.274, dz * 1.711), (x, -1.069, dz * 0.717), 0.127, 0.131, 0.649, TIM)
    for z in [-1.728, 1.458]:
        h.box((0, -0.288, z), (5.026, 0.214, 0.195), 0.512, TIM, 0.019)
    # A continuous counter with an opening for the drawer and sliding ticket tray.
    h.box((0, 0.888, 0.719), (2.392, 0.101, 0.819), 0.987, TIM, 0.016)
    h.box((0, 0.896, 1.147), (2.426, 0.111, 0.052), 0.668, TIM, 0.008)
    for x in [-1.07, 0.206, 1.108]:
        h.box((x, 0.412, 0.656), (0.113, 0.843, 0.574), 0.563, TIM, 0.011)
        h.bolt((x, 0.787, 0.951), 0.037, G)
    h.box((-0.436, 0.401, 0.933), (1.103, 0.826, 0.078), green, E, 0.015)
    h.box((-0.436, 0.402, 0.981), (0.982, 0.682, 0.038), jade, E, 0.013)
    petal(h, (-0.438, 0.406, 1.008), 0.124)
    for x in [-0.62, 0.62]:
        h.turn(
            B,
            (x, 0.016, -0.037),
            [(0.152, 0), (0.173, 0.043), (0.081, 0.083), (0.061, 0.367), (0.091, 0.443)],
            white,
            UP,
            15,
        )
        h.turn(
            L,
            (x, 0.482, -0.037),
            [(0.225, 0), (0.244, 0.036), (0.241, 0.092), (0.213, 0.122)],
            red,
            UP,
            n=22,
        )
    h.box((-1.212, 0.861, -0.626), (0.662, 0.092, 0.532), 0.688, TIM, 0.012)
    for x in [-1.448, -0.977]:
        for z in [-0.841, -0.407]:
            h.box((x, 0.42, z), (0.062, 0.857, 0.065), 0.711, TIM, d=0.008)
    for i in range(4):
        q = Q(Y, 0.124 * sin(4 * i))
        h.box(
            (-1.212, 0.941 + i * 0.079, -0.626),
            (0.398, 0.071, 0.292),
            red if i % 2 else jade,
            L,
            0.019,
            q,
        )
        h.box((-1.212, 0.941 + i * 0.079, -0.619), (0.383, 0.042, 0.296), ivory, D, 0.004, q)
    h.finish()
    h = Model("CashBox", dims["station"]["desk"])
    h.box((0, -0.065, 0), (0.493, 0.035, 0.707), 0.731, TIM, 0.005)
    for d in [-1, 1]:
        h.box((d * 0.243, 0.003, 0), (0.024, 0.152, 0.706), 0.626, TIM, 0.004)
    h.box((0, -0.001, 0.361), (0.542, 0.169, 0.059), green, E, 0.012)
    h.box((0, 0.002, 0.396), (0.473, 0.124, 0.016), white, B, 0.005)
    h.pipe((0, -0.009, 0.433), 0.042, 0.011, white, G, n=16)
    h.bolt((0, 0.021, 0.419), 0.024, B)
    for i in range(11):
        h.box(
            (0.012, -0.032 + 0.007 * i, -0.209 + 0.026 * i),
            (0.227, 0.007, 0.15),
            ivory if i % 2 else 0xBDD1C4,
            D,
            d=0.001,
        )
    for i in range(3):
        h.rod((0.117, -0.047, 0.203), (0.117, -0.03 + i * 0.023, 0.203), 0.063, white, G, n=16)
    h.finish()


def screens():
    h = Model("OfficeWall")
    for i in range(11):
        z = -1.221 + i * 0.232
        h.box((1.862, 0.503, z), (0.113, 1.027, 0.227), 0.636 + 0.231 * rng.random(), TIM, 0.008)
        h.box((1.862, 2.274, z), (0.124, 0.391, 0.228), red, E, 0.009)
        h.box((1.859, 1.558, z), (0.065, 1.139, 0.223), ivory, E, 0.006)
        h.box((1.89, 1.559, z), (0.041, 0.971, 0.188), white, "Shade", 0.007)
        for y in [1.333, 1.877]:
            h.box((1.916, y, z), (0.03, 0.028, 0.237), 0.653, TIM, d=0.002)
    for y in [0.166, 0.921, 1.037, 2.073, 2.257]:
        h.box((1.927, y, -0.082), (0.127, 0.076, 2.652), 0.541, TIM, d=0.008)
    for z in [-1.368, 1.16]:
        h.box((1.878, 1.227, z), (0.19, 2.489, 0.172), 0.436, TIM, 0.012)
        for y in [0.173, 2.119]:
            h.box((1.879, y, z), (0.206, 0.117, 0.184), white, B, 0.009)
    h.finish()

    h = Model("OfficeBack")
    for i in range(17):
        x = (i - 8) * 0.217
        length = 3.491 - abs(x) * 0.564
        h.box(
            (x, length / 2, -1.343), (0.214, length, 0.122), rng.uniform(0.542, 1.071), TIM, d=0.007
        )
    for y in [0.24, 1.141, 2.283]:
        h.box((0, y, -1.426), (3.71, 0.089, 0.087), 0.458, TIM, d=0.009)
    # Pigeonholes behind the booking clerk, with folded letters, tickets and stamps.
    for i in range(6):
        y = 0.832 + i * 0.226
        h.box((0, y, -1.084), (2.648, 0.029, 0.412), 0.769, TIM, 0.004)
        if i < 5:
            for j in range(9):
                x = (j - 4) * 0.284
                if rng.random() > 0.268:
                    for k in range(rng.randint(2, 5)):
                        h.box(
                            (x, 0.883 + i * 0.226 + k * 0.026, -1.062 + rng.uniform(0, 0.045)),
                            (0.231, 0.024, 0.276),
                            rng.choice([ivory, 0xBD9461, 0xD4AC81, 0xECDFB8, 0x9AAC8C]),
                            D,
                            d=0.002,
                            rot=Q(Y, rng.uniform(-0.063, 0.063)),
                        )
                    h.box((x, y + 0.166, -0.892), (0.107, 0.042, 0.043), white, B, d=0.004)
                    h.box((x, y + 0.166, -0.867), (0.076, 0.029, 0.011), ivory, D, d=0)
    for j in range(10):
        h.box(((j - 4.5) * 0.284, 1.397, -1.071), (0.024, 1.166, 0.394), 0.473, TIM, d=0.003)
    h.finish()

    h = Model("OfficeFront")
    for i in range(17):
        x = (i - 8) * 0.217
        height = 3.48 - 0.544 * abs(x)
        h.box(
            (x, (height + 2.114) / 2, 1.121),
            (0.212, height - 2.114, 0.103),
            rng.uniform(0.673, 1.137),
            TIM,
            d=0.009,
        )
        if abs(x) > 1.089:
            h.box((x, 1.061, 1.113), (0.214, 2.112, 0.128), red, E, d=0.009)
        elif x < 0.19:
            h.box((x, 0.401, 1.091), (0.212, 0.804, 0.088), 0.633, TIM, d=0.009)
    for x in [-1.144, 1.144]:
        h.box((x, 1.021, 1.198), (0.118, 2.126, 0.13), 0.467, TIM, 0.014)
    # Ticket shutter and two enamelled timetable panels.
    for d in [-1, 1]:
        x = d * 1.511
        h.box((x, 1.58, 1.214), (0.552, 0.913, 0.089), white, B, 0.014)
        h.box((x, 1.582, 1.274), (0.486, 0.831, 0.032), ivory, D, 0.009)
        for i in range(8):
            h.box(
                (x, 1.311 + i * 0.071, 1.298),
                (0.319 if i % 3 else 0.226, 0.012, 0.01),
                green,
                C,
                d=0.001,
            )
        h.box((x, 1.89, 1.296), (0.332, 0.052, 0.011), red, C, d=0.003)
        petal(h, (x, 0.663, 1.183), 0.149)
        lanternX = 1.798 * d
        lamp(h, lanternX, 2.259, 1.768, 0.143)
    for i in range(7):
        h.box((0, 2.106 - 0.043 * i, 1.159), (2.246, 0.042, 0.075), 0.786, TIM, 0.003)
    h.box((0, 2.162, 1.227), (3.926, 0.134, 0.159), green, E, 0.014)
    h.box((0, 2.162, 1.323), (3.931, 0.014, 0.017), white, G, 0.003)
    h.finish()


def station_roof():
    h = Model("StationRoof")

    def rise(x):
        return 3.549 - 0.632 * abs(x) + 0.041 * x * x

    for d in [-1, 1]:
        for i in range(12):
            x0 = i * 0.2075
            x1 = x0 + 0.216
            x = (x0 + x1) * d / 2
            y = rise(x)
            q = Q(Z, -d * atan(0.632 - 0.082 * abs(x)))
            h.box((x, y - 0.095, 0), (0.28, 0.143, 4.186), 0.486, TIM, 0.007, q)
            for j in range(11):
                z = (j - 5) * 0.371
                h.box((x, y + 0.021, z), (0.269, 0.086, 0.367), rng.uniform(0.664, 1.0), CU, 0.009, q)
            h.box((x, y + 0.047, 2.081), (0.273, 0.126, 0.128), green, E, 0.012, q)
            h.box((x, y + 0.076, 2.152), (0.26, 0.024, 0.026), white, G, 0.004, q)
        for i in range(-11, 12):
            z = i * 0.189
            p = [(d * t * 0.206, rise(t * 0.206) + 0.079, z) for t in range(13)]
            h.tube(p, 0.041, white, CU, n=8)
            h.rod(
                (d * 2.43, rise(2.43) + 0.077, z),
                (d * 2.55, rise(2.54) + 0.08, z),
                0.063,
                green,
                E,
                n=10,
            )
            h.bolt((d * 2.549, rise(2.54) + 0.08, z), 0.032, G, Q(Y, d * pi / 2))
        for z in [-2.01, 2.011]:
            h.beam((0, 3.406, z), (d * 2.471, 2.023, z), 0.153, 0.131, 0.566, TIM, 0.014)
            h.beam((0, 3.461, z + 0.08), (d * 2.471, 2.076, z + 0.08), 0.026, 0.026, white, G, 0.005)
            h.beam((1.74 * d, 1.663, z), (2.33 * d, 2.091, z), 0.064, 0.062, green, E, 0.004)
        for z in [-1.923, 2.019]:
            h.box((d * 1.827, 1.176, z), (0.089, 2.451, 0.102), green, E, 0.008)
            for y in [0.127, 0.871, 1.964, 2.133]:
                h.box((d * 1.827, y, z), (0.122, 0.056, 0.131), white, B, 0.003)
        for i in range(13):
            x = d * (0.143 + i * 0.137)
            y = 3.417 - 0.541 * abs(x)
            h.box((x, (y + 2.271) / 2, 1.941), (0.136, y - 2.271, 0.089), 0.718, TIM, d=0.006)
    h.rod((0, 3.679, -2.163), (0, 3.679, 2.167), 0.096, green, E, n=21)
    for j in range(18):
        h.pipe((0, 3.679, -2.031 + j * 0.239), 0.097, 0.013, white, B, n=15, k=4)
    for i in [-1, 1]:
        z = i * 2.067
        h.ball((0, 3.781, z), (0.114, 0.153, 0.114), white, B, n=12, k=6)
        h.rod((0, 3.814, z), (0, 4.167, z), 0.065, white, G, 0.004)
    h.finish()
    h = Model("Awning")
    for i in range(-8, 9):
        x = i * 0.214
        col = ivory if i % 2 else 0xB4342D
        vs = []
        fs = []
        c = []
        for j in range(9):
            t = j / 8
            for k in [-1, 0, 1]:
                y = 2.353 - 0.326 * t - 0.043 * sin(t * pi) + 0.016 * (1 - abs(k))
                vs.append((x + 0.107 * k, y, 1.07 + 1.072 * t))
                c.append(1.0 if k == 0 else 0.856)
            if j:
                a = j * 3
                fs.extend([(a - 3, a, a + 1, a - 2), (a - 2, a + 1, a + 2, a - 1)])
        h.part(D, vs, fs, col, colors=c, smooth=True)
        h.box((x, 1.941, 2.144), (0.215, 0.188, 0.032), col, D, d=0.007)
        h.ball((x, 1.853, 2.147), (0.109, 0.093, 0.017), col, D, n=12, k=6)
        h.tube(
            [
                (x + 0.107 * cos(pi * j / 10), 1.857 - 0.091 * sin(pi * j / 10), 2.16)
                for j in range(11)
            ],
            0.009,
            white,
            G,
            n=5,
        )
    h.rod((-1.918, 2.053, 2.106), (1.918, 2.053, 2.106), 0.037, white, B, n=8)
    h.finish()


def timepiece():
    h = Model("BlossomClock", dims["station"]["clock"])
    h.turn(
        B,
        (0, 0, 0),
        [(0.449, 0), (0.516, 0.041), (0.523, 0.114), (0.487, 0.171), (0.434, 0.184), (0.429, 0.139)],
        white,
        None,
        52,
    )
    h.rod((0, 0, 0.143), (0, 0, 0.153), 0.451, pearl, C, n=48)
    h.pipe((0, 0, 0.161), 0.454, 0.019, white, G, n=54)
    h.pipe((0, 0, 0.162), 0.283, 0.006, white, B, n=44)
    for j in range(60):
        a = tau * j / 60
        h.box(
            (0.389 * sin(a), 0.389 * cos(a), 0.166),
            (0.021 if j % 5 == 0 else 0.009, 0.08 if j % 5 == 0 else 0.029, 0.017),
            dark,
            C,
            d=0.001,
            rot=Q(Z, -a),
        )
        if j % 5 == 0:
            h.bolt((0.477 * sin(a), 0.477 * cos(a), 0.183), 0.017, G)
    petal(h, (0, 0, 0.164), 0.111)
    h.finish()
    for i, r in enumerate([0.347, 0.243]):
        h = Model(["MinuteHand", "HourHand"][i], (0, 0, 0.237 + i * 0.055))
        h.rod((0, 0, 0), (0, r - 0.052, 0), 0.016, dark, C, 0.011, n=9)
        h.pipe((0, r - 0.046, 0), 0.029, 0.011, dark, C, n=17)
        h.rod((0, r - 0.019, 0), (0, r + 0.031, 0), 0.021, dark, C, 0.003, n=6)
        h.ball((0, 0, 0), (0.039, 0.039, 0.021), white, G)
        h.finish()


def build():
    ticket_house()
    screens()
    station_roof()
    timepiece()
