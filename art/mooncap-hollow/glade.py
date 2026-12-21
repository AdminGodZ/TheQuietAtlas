"""Marshland between the apothecary, bridge and glowing mushroom groves."""

from math import tau, cos, sin, pi
from random import Random
from studio import Model, V, Q, Y, Z, UP, B, G, TIM, C, K, white, bez, dims
from coast import Shore, Rock
from ornament import steps, boardwalk, lantern, leaf, roundel
from hamlet import teal, rose, spire

r = Random(8277)
moss = [0x435D3B, 0x5E772B, 0x518739, 0x285A41]
terrain = Rock(
    [0x62505A, 0x625B53, 0x866D67, 0x646775, 0x4B5963], [0x3A4059, 0x475067, 0x314A57, 0x3C495D], moss
)


def land():
    h = Model("Island")
    a = Shore(h, terrain, 4573)
    for x, z, w, d, y in [
        (-1.43, -1.227, 4.336, 4.021, 1.942),
        (-1.08, 1.842, 2.733, 1.774, 2.174),
        (3.037, 0.147, 2.038, 2.621, 1.321),
        (6.391, 0.436, 3.467, 3.244, 1.693),
        (5.396, 3.231, 2.373, 1.937, 1.447),
        (-6.39, -1.455, 2.674, 2.61, 2.21),
        (-8.04, 0.572, 1.439, 2.153, 1.417),
        (-7.284, 2.757, 2.041, 1.825, 1.38),
        (-6.438, 4.367, 1.646, 1.015, 1.019),
        (-2.116, 3.748, 1.284, 1.286, 0.941),
        (5.329, -3.152, 1.986, 1.347, 1.247),
        (-3.431, -4.116, 1.477, 1.718, 1.429),
        (0.516, -4.862, 3.741, 1.673, 1.417),
    ]:
        a.mound(x, z, w, d, y)
    a.gravel(
        [
            (-10.361, 2.147, 0.688),
            (-8.393, 4.553, 0.74),
            (-7.071, 5.673, 0.482),
            (-5.706, 5.963, 0.379),
            (-3.712, 5.062, 0.535),
            (-1.214, 5.088, 0.486),
            (2.267, 4.942, 0.337),
            (8.382, 3.513, 0.679),
            (10.135, 1.336, 0.697),
            (9.23, -2.588, 0.81),
            (2.763, -5.453, 0.527),
            (-5.391, -4.743, 0.83),
            (-8.593, -2.954, 0.532),
        ]
    )
    # Moss-covered buttresses make room for the spring descending west.
    for x, z, y in [
        (-6.72, -0.066, 3.327),
        (-5.71, 0.549, 2.72),
        (-5.853, 1.891, 1.847),
        (-5.072, 2.883, 1.017),
        (-4.325, 4.019, 0.55),
    ]:
        a.block((x, y / 2 - 0.19, z), (1.192, y * 0.51, 1.117), lichen=0.817, n=11)

    def cap_bank(x, z, y):
        if z < -4.33 and -6.54 < x < -2.77:
            return min(y, 0.31 if x > -4.97 else 0.673)
        if z < -1.981:
            s = -z - 2.194
            bed = -5.69 + 0.227 * s + 0.116 * s * s
            if abs(x - bed) < 1.278:
                waterline = max(-0.41, 1.61 - 0.449 * s - 0.17 * s * s)
                return min(y, waterline)
        if z > 6.187 and abs(x) < 4.551:
            return min(1.139, y)
        if 2.191 < x < 8.761 and z < -1.18:
            if z < -3.62:
                return min(y, -0.417 if z < -5.113 else 1.31 - (abs(z) - 3.62) * 1.28)
            return min(y, 1.38)
        return y

    h.verts = [(x, z, cap_bank(x, z, y)) for x, z, y in h.verts]
    h.finish()


def high():
    h = Model("Hamlet")
    for foot, R, H, c, d in [
        ((5.726, 1.167, -0.612), 2.777, 5.964, 0xC45014, 0xFFAE22),
        ((8.261, 0.792, 0.061), 1.683, 3.944, 0xC12B41, 0xFF7837),
        ((4.442, 1.237, 1.221), 1.448, 2.921, 0x8C293B, 0xFF594A),
        ((-6.912, 1.631, -1.341), 2.351, 4.331, 0x71375D, 0xDD4771),
        ((-8.444, 1.164, 0.412), 1.303, 3.862, 0xA43427, 0xFC7221),
        ((-5.225, 1.01, -3.514), 1.316, 2.816, 0xB22834, 0xFF6443),
    ]:
        spire(h, foot, R, H, c, d)
        a = r.uniform(-0.292, 0.3)
        q = Q(Y, a)
        p = V(foot) + Y * (H * 0.492) + q @ Z * (0.342 * R)
        roundel(h, p, 0.161 * R, q, teal, "Light", 0, 0.432)
    # Split-level balconies on the two inhabited satellite caps.
    for x, y, z, R in [
        (5.703, 3.273, -0.631, 1.757),
        (-6.887, 3.251, -1.274, 1.418),
        (8.16, 2.265, 0.074, 1.012),
    ]:
        h.turn(
            TIM,
            (x, y, z),
            [
                (R * 0.52, -0.473),
                (0.915 * R, -0.226),
                (R, -0.119),
                (R, 0.035),
                (0.411 * R, 0.035),
                (0.411 * R, -0.514),
            ],
            0.622,
            UP,
            41,
            True,
        )
        h.pipe((x, y, z), R, 0.052, white, B, UP, n=43)
        for j in range(14):
            t = j * tau / 14
            p = V((x + sin(t) * 0.921 * R, y, z + cos(t) * 0.921 * R))
            h.rod(p, p + Y * 0.476, 0.032, teal, C, n=7)
            if j % 4 == 0:
                lantern(h, p + Y * 0.721, 0.137, "Light", teal)
        h.pipe((x, y + 0.448, z), R * 0.918, 0.029, 0.957, TIM, UP, n=35)
    h.finish()
    h = Model("Landing")
    # Real boards, trusses and lamp brackets over the channel.
    boardwalk(
        h,
        [(-7.41, 1.634, 3.096), (-5.611, 3.127, 3.72), (-3.784, 3.368, 2.312), (-2.78, 2.838, 2.331)],
        1.017,
        24,
    )
    boardwalk(
        h,
        [(0.821, 2.814, 2.074), (1.789, 3.094, 2.714), (2.571, 1.969, 3.824), (4.287, 1.688, 3.788)],
        1.103,
        19,
    )
    steps(h, (7.727, 1.677, 2.707), (6.819, 3.327, 0.616), 0.652, 10)
    # The hanging side of the bridge carries a pull bell.
    x, y, z = dims["bell"]["at"]
    h.rod((x - 0.62, y - 2.913, z), (x - 0.62, y + 0.123, z), 0.067, 0.743, TIM)
    h.rod((x - 0.789, y + 0.084, z), (x + 0.139, y + 0.084, z), 0.059, 0.786, TIM)
    h.beam((x - 0.631, y - 0.602, z), (x - 0.25, y + 0.078, z), 0.061, 0.086, 0.832, TIM)
    h.rod((x, y + 0.109, z), (x, y + 0.002, z), 0.026, white, B)
    for j in range(18):
        x = 4.347 + j * 0.206
        h.box((x, 1.647, 2.871), (0.201, 0.138, 1.914), r.uniform(0.713, 1.0), TIM, 0.008)
    for x in [4.577, 7.715]:
        for z in [2.276, 3.617]:
            h.box((x, 0.801, z), (0.181, 1.557, 0.187), 0.587, TIM, 0.012)
    h.finish()
    h = Model("Bell", dims["bell"]["at"])
    h.rod((0, -0.018, 0), (0, -0.253, 0), 0.014, 0.712, TIM, n=9)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.242, -0.597),
            (0.25, -0.544),
            (0.184, -0.472),
            (0.136, -0.281),
            (0.056, -0.222),
            (0.036, -0.261),
            (0.127, -0.44),
            (0.221, -0.583),
        ],
        white,
        UP,
        24,
        True,
    )
    h.pipe((0, -0.56, 0), 0.249, 0.017, white, G, UP, n=27)
    h.rod((0, -0.223, 0), (0, -1.052, 0), 0.013, 0.671, TIM)
    h.ball((0, -0.632, 0), (0.071, 0.092, 0.071), teal, C)
    h.rod((0, -1.009, 0), (0, -1.238, 0), 0.041, rose, C, 0.069)
    h.finish()


def spores():
    h = Model("Grove")
    for x, y, z, scale in [
        (-8.388, 1.011, 3.73, 0.779),
        (-8.741, 0.892, 2.749, 0.873),
        (-8.733, 1.519, -1.077, 0.683),
        (-2.771, 1.029, 3.642, 0.987),
        (-1.836, 0.892, 4.341, 1.12),
        (-0.622, 1.11, 3.228, 0.817),
        (1.671, 0.74, 3.862, 0.866),
        (8.924, 1.046, 1.941, 0.956),
        (8.937, 0.856, 3.357, 0.677),
        (9.021, 1.127, -1.511, 1.181),
        (4.477, 1.337, -3.374, 1.22),
        (-4.11, 1.218, -4.032, 0.98),
        (-9.13, 0.691, 1.438, 0.961),
    ]:
        for k in range(6):
            a = k * 2.4
            d = 0.157 + 0.867 * ((k * 5) % 6) / 6
            h0 = (1.33 - 0.981 * d) * scale
            p = V((x + d * cos(a), y - 0.316, z + d * sin(a) * 0.718))
            stem = r.uniform(0.75, 1.36) * h0
            q = p + V((0.148 * cos(a), stem + 0.296, 0.153 * sin(a)))
            h.rod(p, q, 0.049 * scale, 0x80D1CB, "Reeds", 0.029 * scale, n=8)
            R = (0.101 + 0.119 * stem) * scale
            tone = "Shroom" if k % 4 else "Morel"
            h.turn(
                tone,
                q,
                [
                    (R, 0.027),
                    (R * 0.941, R * 0.524),
                    (R * 0.724, R * 0.912),
                    (R * 0.336, R * 1.129),
                    (0.014, R * 1.182),
                ],
                white,
                UP,
                n=16,
            )
            for j in range(7):
                u = tau * j / 7
                h.ball(
                    q + V((0.932 * R * cos(u), 0.602 * R, 0.932 * R * sin(u))),
                    (0.057 * R, 0.069 * R, 0.061 * R),
                    white,
                    "Wick",
                    n=6,
                    k=4,
                )
            h.pipe(q + Y * 0.037, R, 0.018, 0xD1FFF6, C, UP, n=13, k=5)
        for i in range(13):
            a = i * 2.399
            leaf(
                h,
                (x, y - 0.117, z),
                (0.61 * cos(a), 0.362 + r.random(), 0.61 * sin(a)),
                r.uniform(0.773, 1.563) * scale,
                0.156 * scale,
                r.choice([0x427765, 0x7B954C, 0x749F7D, 0x366136]),
                curl=0.216,
            )
    h.finish()
    h = Model("Willow")
    for x, y, z, H, d in [
        (-8.73, 1.1, -2.68, 7.814, -1),
        (7.475, 1.124, -2.941, 7.915, 1),
        (-5.514, 1.068, -3.331, 6.652, -1),
        (8.453, 0.516, 1.488, 4.626, 1),
    ]:
        path = [
            bez(
                (x, y - 0.516, z),
                (x - d * 0.611, y + H * 0.311, z - 0.543),
                (x + d * 0.949, y + H * 0.675, z + 0.721),
                (x + d * 0.617, y + H, z - 0.126),
                k / 16,
            )
            for k in range(17)
        ]
        h.tube(
            path,
            [0.034 + 0.421 * (1 - i / 16) ** 0.741 for i in range(17)],
            0.916,
            K,
            n=11,
            shape=lambda t, a, s: (s * (1 + 0.073 * sin(t * 6 + a * 5)), 0.946 + 0.05 * sin(a * 7)),
        )
        for j in range(11):
            a = tau * j / 11
            start = path[8 + j % 7]
            q = path[-2] + V((1.854 * cos(a), 0.864 * sin(3 * a), 1.297 * sin(a)))
            h.tube(
                [start, start * 0.476 + q * 0.524 + V((d * 0.361, -0.57, 0)), q],
                [0.157, 0.079, 0.021],
                1.0,
                K,
                n=8,
            )
    h.finish()
    h = Model("Brook")
    a = Shore(h, terrain, 111)
    for i in range(8):
        a.block(
            (-7.481 + 0.593 * cos(i * 2.4), 0.732, 4.536 + 0.456 * sin(i * 2.4)),
            (0.536, 0.94, 0.621),
            lichen=0.791,
        )
    h.turn(
        K,
        (-7.48, 1.003, 4.684),
        [(0.926, 0), (0.704, 0.446), (0.584, 1.063), (0.814, 1.211), (0.744, 1.394)],
        0.531,
        UP,
        19,
    )
    h.ring((-7.48, 2.304, 4.684), 0.871, 0.683, 0.134, white, B, UP, 33)
    # The copper lip drops at the spillway. The water and its outlet
    # occupy the same opening in the rim at every camera angle.
    for x, y, z, R, angle in [
        (-5.521, 1.492, 5.229, 0.847, 1.224),
        (-4.092, 0.749, 5.761, 0.936, 0.292),
    ]:
        h.turn(
            K,
            (x, 0, z),
            [(0.428, -0.191), (0.469, 0.101), (0.249, y * 0.386), (0.289, y - 0.491)],
            0.681,
            UP,
            n=16,
        )
        h.turn(
            "Copper",
            (x, y, z),
            [
                (R * 0.27, -0.546),
                (R * 0.511, -0.414),
                (R * 0.839, -0.279),
                (R, -0.071),
                (R * 0.941, -0.043),
                (R * 0.787, -0.202),
                (R * 0.261, -0.328),
            ],
            white,
            UP,
            n=44,
        )
        for j in range(18):
            t = tau * j / 18
            q = Q(Y, t)
            h.tube(
                [
                    V((x, y, z)) + q @ V((0, k, R * dist))
                    for k, dist in [
                        (-0.501, 0.301),
                        (-0.397, 0.604),
                        (-0.261, 0.863),
                        (-0.081, 1.006),
                    ]
                ],
                0.023,
                white,
                B,
                n=6,
            )
        for k in [0.053, 0.123]:
            h.pipe(
                (x, y + k - 0.091, z),
                R,
                0.031,
                white,
                B,
                UP,
                n=56,
                sweep=tau - 1.142,
                start=angle - pi / 2 + 0.571,
            )
        for t in [-1, 1]:
            q = Q(Y, angle + t * 0.578)
            h.ball(V((x, y + 0.021, z)) + q @ Z * R, (0.071, 0.102, 0.073), white, B, n=11, k=6)
    h.finish()
    q = Q(Y, 1.005)
    h = Model("Can", V((-7.48, 2.391, 4.684)) - q @ V((-6.117, 2.823, 0.876)), q)
    # A great copper jug collects water from the roots above the spring.
    h.turn(
        "Copper",
        (-6.117, 2.823, 0.876),
        [
            (0.347, 0),
            (0.491, 0.126),
            (0.539, 0.467),
            (0.444, 0.901),
            (0.21, 1.047),
            (0.231, 1.481),
            (0.142, 1.535),
            (0.121, 1.214),
        ],
        white,
        UP,
        n=34,
    )
    h.pipe((-6.117, 3.576, 0.876), 0.496, 0.034, white, B, UP, n=29)
    h.pipe((-6.691, 3.536, 0.868), 0.337, 0.047, white, B, n=25)
    h.tube(
        [
            (-6.063, 3.163, 1.227),
            (-5.893, 3.246, 1.647),
            (-5.862, 3.561, 1.911),
            (-5.713, 3.676, 2.099),
            (-5.636, 3.604, 2.286),
        ],
        [0.193, 0.146, 0.123, 0.113, 0.121],
        white,
        B,
        n=19,
    )
    h.finish()


def build():
    land()
    high()
    spores()
