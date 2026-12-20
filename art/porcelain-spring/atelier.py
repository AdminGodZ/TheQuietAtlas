"""Hydraulic workshop on the shaded shore. One local assembly, facing the lake."""

from math import sin, cos, pi, tau
from studio import Model, V, Q, Y, Z, UP, SIDE, TIM, B, G, C, white, dims, rng
from inn import canopy, lantern, post, red, wine, ink, jade, cream
from porcelain import P


def rail_y(x):
    m = dims["mill"]
    return m["head"] - m["slope"] * x


def way(h, span):
    # Sheared ends are vertical. Neighbouring moving ways never sweep
    # through one another. The contact face is free of decorative studs.
    m = dims["mill"]
    z = m["trackZ"]
    for bottom, top, d, mater, col in [
        (-0.156, -0.044, 0.397, C, jade),
        (-0.044, 0, 0.351, B, white),
        (-0.153, -0.139, 0.415, G, white),
    ]:
        vs = [
            (x, y - x * m["slope"], z + w)
            for x in [-span / 2, span / 2]
            for y in [bottom, top]
            for w in [-d / 2, d / 2]
        ]
        fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)]
        h.part(mater, vs, fs, col)
    for j in range(5):
        x = (j - 2) * span * 0.208
        h.bolt((x, -0.094 - x * m["slope"], z + 0.201), 0.024, G)
    for d in [-1, 1]:
        x = d * (span * 0.5 - 0.049)
        h.box((x, -0.098 - x * m["slope"], z + 0.204), (0.059, 0.114, 0.021), white, G, 0.004)
    # Brass fillet below the running surface.
    h.beam(
        (-span * 0.492, -0.045 + span * 0.492 * m["slope"], z + 0.176),
        (span * 0.492, -0.045 - span * 0.492 * m["slope"], z + 0.176),
        0.018,
        0.024,
        white,
        G,
        0.002,
    )


def rail_mount(x, width, label, host):
    h = Model(label, (x, rail_y(x), 0), parent=host.root)
    way(h, width)
    h.finish()


def disk(h, x, y, z, r, c):
    h.rod((x, y, z), (x, y, z + 0.086), r, white, B, n=28)
    h.rod((x, y, z + 0.081), (x, y, z + 0.093), r * 0.871, c, C, n=28)
    h.pipe((x, y, z + 0.092), r * 0.897, 0.017, white, G, n=32, k=6)
    for i in range(9):
        t = tau * i / 9
        h.bolt((x + sin(t) * r * 0.795, y + cos(t) * r * 0.795, z + 0.097), 0.014, B)


def case(m):
    h = Model("Atelier")
    for i in range(10):
        h.box(
            (0.117, -0.306, -0.486 + i * 0.305),
            (10.634, 0.146, 0.297),
            rng.uniform(0.619, 0.947),
            TIM,
            0.012,
        )
    for x in [-4.763, -2.673, 0, 2.678, 4.997]:
        h.box((x, -0.449, 0.711), (0.231, 0.161, 3.081), 0.439, TIM, 0.024)
        for z in [-0.372, 1.993]:
            post(h, x, z, -1.032, -0.518, 0.143, False)
    h.box((0.111, -0.438, 2.413), (10.566, 0.185, 0.136), jade, C, d=0.012)
    for x in [-4.618, -3.173, 3.236, 4.94]:
        post(h, x, -0.584, -0.22, 4.837, 0.142, False)
        for sign in [-1, 1]:
            h.beam((x, 4.127, -0.57), (x + sign * 0.568, 4.764, -0.568), 0.149, 0.171, 0.783, TIM)
    for i in range(42):
        x = (i - 20) * 0.238
        h.box((x, 2.196, -0.816), (0.235, 4.961, 0.12), rng.uniform(0.227, 0.429), TIM, 0.011)
    for y in [0.15, 1.841, 3.271, 4.696]:
        h.box((0.19, y, -0.713), (9.861, 0.134, 0.177), 0.46, TIM, 0.008)
    for x in [-4.461, 4.781]:
        for i in range(11):
            h.box((x, 0.27 + 0.356 * i, -0.473), (0.592, 0.298, 0.139), wine, C, d=0.013)
            h.bolt((x, 0.27 + 0.356 * i, -0.396), 0.033, G)
    h.box((0.161, -0.107, -0.134), (9.961, 0.263, 0.24), 0.55, TIM, 0.018)
    for y in [0.044, 4.664]:
        h.box((0.134, y, -0.078), (9.911, 0.172, 0.439), ink, C, d=0.021)
        h.box((0.134, y + 0.071, 0.16), (9.897, 0.029, 0.036), white, G, d=0.004)
    # Relief lines and joints on the dark rear wall remain visible between
    # cylinders so the different travel lengths can be compared.
    for i in range(4):
        x = (i - 1.5) * m["spacing"]
        h.box((x, 2.346, -0.601), (1.362, 4.385, 0.151), 0x214E50, C, 0.04)
        for d in [-1, 1]:
            h.box((x + d * 0.654, 2.346, -0.502), (0.031, 4.392, 0.047), white, B, 0.007)
            h.box((x, 2.346 + d * 2.173, -0.502), (1.33, 0.036, 0.039), white, B, 0.006)
        for j in range(3):
            h.ring((x, 3.653, -0.498), 0.433 - 0.086 * j, 0.408 - 0.086 * j, 0.017, 0.424, B, n=37)
        disk(h, x, 3.654, -0.476, 0.192, ink)
        for j in range(5):
            q = tau * j / 5
            h.ball(
                (x + 0.063 * sin(q), 3.654 + 0.063 * cos(q), -0.371),
                (0.028, 0.062, 0.016),
                white,
                G,
                Q(Z, -q),
                8,
                5,
            )
    for x in [-4.651, 4.984]:
        lantern(h, x, 4.663, 0.292, 0.211)
        h.beam((x, 4.721, -0.557), (x, 4.711, 0.646), 0.16, 0.14, 0.673, TIM)
    h.finish()
    h = Model("MillRoof")
    canopy(h, 4.92, 5.297, 1.044, 4.409, 0.838, -0.064, 0.227, 23)
    h.finish()


def tubes(m):
    h = Model("Apparatus")
    step = m["section"]
    datum = m["datum"]
    r = m["bores"]
    spacing = m["spacing"]
    for i, cap in enumerate(m["capacity"]):
        low = m["empty"][i]
        x = (i - 1.5) * spacing
        top = datum + cap * step
        # Lost-wax bronze foot and sealed cap.
        h.turn(
            B,
            (x, datum, 0),
            [
                (0.424, -0.252),
                (0.537, -0.223),
                (0.537, -0.174),
                (0.471, -0.114),
                (0.466, -0.053),
                (0.502, -0.027),
                (0.5, 0.004),
            ],
            white,
            UP,
            37,
        )
        h.turn(
            B,
            (x, top, 0),
            [
                (0.48, 0.118),
                (0.502, 0.142),
                (0.497, 0.176),
                (0.368, 0.213),
                (0.319, 0.217),
                (0.139, 0.222),
                (0.122, 0.204),
                (0.122, 0.122),
            ],
            white,
            UP,
            36,
            True,
        )
        h.turn(
            "Crystal",
            (x, datum, 0),
            [(r, 0), (r, cap * step + 0.124), (r - 0.017, cap * step + 0.124), (r - 0.017, 0)],
            white,
            UP,
            44,
            True,
        )
        for a in [0.399, pi - 0.399, pi + 0.399, tau - 0.399]:
            p = V((x + 0.461 * cos(a), datum, 0.461 * sin(a)))
            h.rod(p, p + Y * (top + 0.122 - datum), 0.022, white, B)
            for d in [-0.014, top + 0.119 - datum]:
                h.bolt(p + Y * d, 0.03, G, UP)
        for y in [datum, top + 0.121]:
            h.pipe((x, y, 0), 0.468, 0.021, white, G, UP, n=39)
        # Physical scale on a narrow enamel strip to the right of the fluid.
        h.box(
            (x + 0.264, (datum + top) / 2, 0.452), (0.194, top - datum + 0.106, 0.041), ink, C, 0.014
        )
        for j in range(cap + 1):
            w = 0.177 if j in (0, cap) or j % 5 == 0 else 0.097
            h.box((x + 0.184 + w / 2, datum + j * step, 0.487), (w, 0.021, 0.016), cream, P, d=0.003)
        h.pipe((x, top + 0.212, 0), 0.18, 0.022, white, G, UP, n=21)
        h.pipe((x, datum - 0.106, 0), 0.476, 0.021, jade, C, UP, n=34)
        # All moving parts of a column travel together, including the seal.
        rise = Model("Float" + str(i), (x, low, 0))
        way(rise, spacing - 0.024)
        a = datum - low
        rise.rod((0, a + 0.087, 0), (0, -0.176, 0), 0.096, white, B, n=18)
        rise.rod((0, a + 0.019, 0), (0, a + 0.087, 0), 0.396, ink, C, n=32)
        rise.pipe((0, a + 0.037, 0), 0.391, 0.017, white, G, UP, n=38)
        rise.turn(
            B,
            (0, -0.281, 0),
            [(0.121, 0), (0.211, 0.033), (0.263, 0.089), (0.238, 0.122)],
            white,
            UP,
            n=24,
        )
        rise.box((0, -0.189, 0.162), (0.413, 0.108, 0.59), 0.72, B, 0.019)
        rise.bolt((0, -0.199, 0.465), 0.048, G)
        rise.finish()
    h.finish()
    h = Model("Pipework")
    for i in range(3):
        x = spacing * (i - 1)
        # Duplex pump with a return bend either side.
        for d in [-1, 1]:
            path = [
                (x + d * 0.839, 0.153, 0.335),
                (x + d * 0.812, 0.174, 0.683),
                (x + d * 0.746, 0.184, 0.813),
                (x + d * 0.558, 0.184, 0.862),
                (x + d * 0.314, 0.184, 0.866),
                (x + d * 0.217, 0.168, 0.866),
            ]
            h.tube(path, 0.067, white, B, n=12)
            for w in [0.421, 0.661]:
                h.pipe((x + d * w, 0.184, 0.846), 0.074, 0.026, white, G, SIDE, n=14)
        h.box((x, 0.018, 0.881), (1.427, 0.448, 0.478), jade, C, 0.038)
        h.box((x, m["controlY"], 1.062), (1.458, 0.544, 0.138), ink, C, 0.03)
        for d in [-1, 1]:
            h.bolt((x + 0.694 * d, m["controlY"] + 0.201, 1.14), 0.026, G)
        disk(h, x, 0.563, 0.586, 0.213, ink)
        fan = Model("MillFan" + str(i), (x, 0.563, 0.73))
        for j in range(6):
            a = tau * j / 6
            fan.ball(
                (0.087 * cos(a), 0.087 * sin(a), 0),
                (0.08, 0.026, 0.017),
                white,
                G,
                Q(Z, a + 0.392),
                8,
                4,
            )
        fan.bolt((0, 0, 0.019), 0.041, B)
        fan.finish()
        for d in [-1, 1]:
            j = i * 2 + int(d > 0)
            a = Model("Lever" + str(j), (x + d * 0.366, m["controlY"], m["faceZ"]))
            disk(a, 0, 0, -0.093, 0.306, red if d < 0 else 0x197E7B)
            # Blunt direction chevrons are inlaid rather than floating HUD.
            for k in [-1, 1]:
                a.beam(
                    (0.079 * d, 0, 0.021),
                    (-0.036 * d, 0.102 * k, 0.021),
                    0.053,
                    0.035,
                    cream,
                    P,
                    0.009,
                )
            a.finish()
            h.rod(
                (x + d * 0.366, m["controlY"], 1.079),
                (x + d * 0.366, m["controlY"], 1.138),
                0.117,
                white,
                B,
            )
    h.finish()


def strike(m):
    h = Model("MillReturn", (3.982, 0.792, 0.59))
    h.rod((0, 0, -0.427), (0, 0, 0.068), 0.073, white, B)
    h.pipe((0, 0, 0), 0.374, 0.056, red, C, n=40)
    for i in range(5):
        a = tau * i / 5
        h.rod((0, 0, 0), (0.369 * sin(a), 0.369 * cos(a), 0), 0.029, white, B)
    h.rod((0.002, 0.359, 0), (0.002, 0.359, 0.269), 0.059, white, G, n=12)
    h.bolt((0, 0, 0.066), 0.064, G)
    h.finish()
    h = Model("MillEnds")
    rail_mount(-3.762, 1.122, "MillStart", h)
    rail_mount(3.967, 1.532, "MillEnd", h)
    for x in [-4.354, 4.716]:
        h.box((x, rail_y(x) + 0.068, m["trackZ"]), (0.083, 0.456, 0.427), white, B, d=0.012)
    h.ring(
        (m["stopX"] + m["radius"] + 0.085, rail_y(m["stopX"]) + 0.183, -0.341),
        0.103,
        0.073,
        0.654,
        white,
        B,
        n=19,
    )
    h.box((-3.858, 1.575, -0.121), (0.746, 2.838, 0.51), 0.612, TIM, 0.036)
    h.box((3.974, 1.138, -0.088), (0.701, 1.677, 0.491), 0.668, TIM, 0.028)
    for x, y in [(-3.794, 2.812), (3.973, 1.764)]:
        h.box((x, y, 0.146), (0.857, 0.124, 0.581), white, B, 0.014)
    for i in range(2):
        disk(h, -3.825, 1.01 + 1.003 * i, 0.178, 0.332, jade)
        h.rod(
            (-3.825, 1.01 + 1.003 * i, 0.271), (-3.99, 1.181 + 1.003 * i, 0.271), 0.019, cream, P, n=7
        )
    x, y, z = m["gong"]
    h.rod((x, y, -0.686), (x, y, z - 0.138), 0.074, white, B, n=12)
    h.box((x, y + 0.071, -0.288), (0.284, 0.143, 0.812), jade, C, d=0.013)
    h.finish()
    h = Model("Gong", m["gong"])
    h.rod((0, 0, 0), (0, -0.283, 0), 0.046, white, B, n=9)
    h.turn(
        B,
        (0, -0.651, 0),
        [
            (0.378, -0.072),
            (0.411, -0.021),
            (0.411, 0.066),
            (0.398, 0.08),
            (0.347, 0.059),
            (0.221, 0.052),
            (0.176, 0.082),
            (0.141, 0.083),
        ],
        white,
        None,
        44,
    )
    h.pipe((0, -0.651, 0.064), 0.381, 0.017, white, G, n=42)
    h.pipe((0, -0.651, 0.066), 0.251, 0.012, ink, C, n=35)
    h.ball((0, -0.651, 0.081), (0.125, 0.125, 0.062), white, G, n=20, k=10)
    h.bolt((0, 0, 0), 0.072, G)
    h.finish()
    h = Model("Stop", (m["stopX"] + m["radius"] + 0.048, rail_y(m["stopX"]) + 0.183, m["trackZ"]))
    h.rod((0.037, 0, -0.363), (0.037, 0, 0.141), 0.043, white, B)
    h.ball((0.037, 0, 0.133), (0.064, 0.064, 0.058), red, C)
    h.finish()
    h = Model("Ball")
    h.ball((0, 0, 0), (m["radius"],) * 3, 0xFF6842, C, n=30, k=16)
    for a in [-0.034, 0.034]:
        h.pipe((0, 0, a), 0.142, 0.004, white, G, n=29)
    h.finish()


def build():
    m = dims["mill"]
    case(m)
    tubes(m)
    strike(m)
