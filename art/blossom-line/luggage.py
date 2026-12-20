"""A pair of platform lifts, rimmed sheaves and a traversing baggage crane."""

from math import cos, sin, tau, pi
from studio import Model, Q, UP, Y, white, rng, B, C, G, TIM, I, dims
from coach import E, L, green, dark, red, pearl, petal


def shaft(h, x, y, z, height, r=0.083):
    h.turn(
        E,
        (x, y, z),
        [
            (r * 1.63, 0),
            (r * 1.67, 0.153),
            (r * 1.371, 0.227),
            (r * 1.328, 0.467),
            (r, 0.612),
            (r * 0.812, height - 0.266),
            (r * 1.551, height - 0.113),
            (r * 1.697, height),
        ],
        green,
        UP,
        n=12,
    )
    for u in [0.056, 0.205, 0.494, 0.556, height - 0.259, height - 0.115]:
        h.pipe(
            (x, y + u, z),
            r * (1.443 if u < 0.5 or u > height - 0.237 else 1.056),
            0.016,
            white,
            B,
            UP,
            n=15,
            k=4,
        )
    for a in range(6):
        h.rod(
            (x + 0.993 * r * cos(a * tau / 6), y + 0.522, z + 0.993 * r * sin(a * tau / 6)),
            (x + 0.802 * r * cos(a * tau / 6), y + height - 0.216, z + 0.802 * r * sin(a * tau / 6)),
            0.009,
            white,
            B,
            n=5,
        )


def platform(s):
    h = Model("Landing")
    z = s["cableDepth"]
    # The well and the separate plank rack in front of it.
    for j in range(21):
        x = 2.496 + j * 0.241
        h.box((x, 0.541, z), (0.236, 0.164, 1.394), rng.uniform(0.56, 0.98), TIM, 0.011)
    for j in range(20):
        x = 2.621 + j * 0.239
        h.box(
            (x, s["shelf"] - 0.066, s["shelfZ"]),
            (0.235, 0.132, 1.192),
            rng.uniform(0.616, 1.0),
            TIM,
            d=0.014,
        )
        for d in [-1, 1]:
            h.bolt((x, s["shelf"], s["shelfZ"] + d * 0.519), 0.015, B, UP)
    for z0 in [2.942, 4.248, 4.687, 5.71]:
        h.box((4.922, 0.459, z0), (5.18, 0.203, 0.139), 0.611, TIM, 0.009)
        for x in [2.648, 3.667, 4.894, 6.264, 7.132]:
            h.box((x, 0.131, z0), (0.218, 0.495, 0.214), 0.533, TIM, 0.013)
    for x in [2.594, 7.131]:
        h.turn(
            B,
            (x, 0.605, 5.211),
            [
                (0.142, 0),
                (0.116, 0.121),
                (0.098, 0.134),
                (0.073, 0.242),
                (0.119, 0.28),
                (0.117, 0.354),
            ],
            white,
            UP,
            13,
        )
        h.ball((x, 1.024, 5.211), (0.092, 0.109, 0.094), green, E, n=13, k=7)
    for i in range(7):
        h.pipe((3.134, 0.754 + i * 0.042, 5.187), 0.316 - i * 0.028, 0.024, 0.976, TIM, UP, n=28)
    h.tube(
        [
            (3.175, 1.01, 5.254),
            (3.391, 0.965, 5.339),
            (3.495, 0.771, 5.477),
            (3.516, 0.757, 5.613),
            (3.369, 0.756, 5.592),
        ],
        0.028,
        1.0,
        TIM,
    )
    for x in s["slots"]:
        for d in [-1, 1]:
            h.box(
                (s["right"] + x, s["shelf"] + 0.012, s["shelfZ"] + d * 0.326),
                (0.61, 0.021, 0.043),
                white,
                B,
                d=0.004,
            )
    h.finish()


def gantry(s):
    h = Model("LiftFrame")
    z = s["cableDepth"]
    y = s["axle"]
    r = s["radius"]
    left = s["left"]
    right = s["right"]
    for x in [2.492, 4.431, 7.284]:
        shaft(h, x, 0.612, 2.843, 5.738)
        h.rod((x, 6.307, 2.817), (x, 6.561, 2.817), 0.109, green, E, 0.067, n=12)
        h.ball((x, 6.601, 2.817), (0.102, 0.121, 0.107), white, G, n=11, k=7)
        for d in [-1, 1]:
            if (d < 0 and x < 3) or (d > 0 and x > 7):
                continue
            h.beam((x, 5.664, 2.841), (x + 0.641 * d, 6.389, 2.841), 0.072, 0.087, green, E, d=0.006)
            h.pipe((x + d * 0.168, 6.162, 2.884), 0.133, 0.023, white, B, n=20)
    # Solid channels, I-beam flanges and paired side brackets.
    for top, b, m, c in [
        (6.379, 0.194, E, green),
        (6.464, 0.061, B, white),
        (6.297, 0.044, B, white),
    ]:
        h.box((4.891, top, 2.827), (5.096, b, 0.169 if m == E else 0.216), c, m, 0.011)
    for i in range(22):
        h.bolt((2.556 + i * 0.223, 6.391, 2.921), 0.023, G)
    for x in [left - 0.749, left + 0.749, right - 1.172, right + 1.172]:
        h.rod((x, 0.627, 2.961), (x, 5.396, 2.961), 0.023, white, B)
        for a in [0.827, 2.193, 3.583, 5.156]:
            h.pipe((x, a, 2.961), 0.028, 0.009, white, B, UP, n=13, k=4)
    for d in [-1, 1]:
        x = left + d * 0.779
        h.box((x, s["landing"] - 0.048, 2.894), (0.11, 0.161, 0.433), white, B, 0.009)
        h.box((x, s["landing"] - 0.017, 3.115), (0.127, 0.056, 0.016), white, "Wick", 0.006)
        h.rod((x, s["landing"] - 0.032, 2.694), (x, s["landing"] + 0.603, 2.694), 0.042, green, E)
        h.ball((x, s["landing"] + 0.624, 2.694), (0.066, 0.079, 0.067), white, G, n=11, k=7)
    for x in [left + r, right - r]:
        h.box((x, y + 0.139, 2.842), (0.146, 0.477, 0.159), dark, E, d=0.026)
        h.turn(
            B,
            (x, y, 2.92),
            [
                (0.164, 0),
                (0.211, 0.067),
                (0.214, 0.223),
                (0.197, 0.293),
                (0.147, 0.338),
                (0.089, 0.351),
                (0.071, 0.5),
            ],
            white,
            None,
            27,
        )
        h.pipe((x, y, 3.136), 0.215, 0.019, white, G, n=23)
        h.pipe((x, y, 3.22), 0.192, 0.021, green, E, n=23)
        for j in range(9):
            h.bolt((x + 0.168 * sin(j * tau / 9), y + 0.168 * cos(j * tau / 9), 3.244), 0.017, B)
        h.beam((x, 5.889, 3.128), (x, 5.582, 2.81), 0.073, 0.067, green, E, d=0.008)
    # Bloom scroll and fretted maker's mark between the axles.
    h.ring((4.647, 6.438, 2.942), 0.229, 0.181, 0.094, white, B, n=26)
    h.rod((4.647, 6.438, 2.899), (4.647, 6.438, 2.992), 0.186, red, E, n=22)
    petal(h, (4.647, 6.438, 3.011), 0.147)
    for d in [-1, 1]:
        x = 4.647 + 0.224 * d
        h.tube(
            [(x + d * i * 0.027, 6.488 + 0.171 * sin(i * pi / 16), 2.961) for i in range(17)],
            0.02,
            white,
            B,
        )
    # Tangent wrap in a recessed groove between the wheel cheeks.
    A = left + r
    B0 = right - r
    h.rod((A, y + r, z), (B0, y + r, z), 0.015, white, I, n=9)
    for x, a in [(A, pi / 2), (B0, 0)]:
        h.pipe((x, y, z), r, 0.015, white, I, n=23, sweep=pi / 2, start=a)
    z0 = s["bridgeZ"]
    for x in [4.418, 7.289]:
        h.rod((x, 5.808, 2.886), (x, 5.808, z0 + 0.111), 0.055, green, E)
        h.rod((x, 6.376, 2.867), (x, 5.808, z0), 0.031, white, B)
        h.rod((x, 6.349, 2.856), (x, 6.349, z + 0.116), 0.051, green, E)
    for a, w, l, m, c in [
        (5.791, 0.108, 0.093, E, green),
        (5.879, 0.049, 0.186, B, white),
        (5.721, 0.044, 0.126, B, white),
    ]:
        h.box((right, a, z0), (2.834, w, l), c, m, 0.006)
    h.finish()


def wheel():
    h = Model("Wheel")
    for d in [-1, 1]:
        h.ring((0, 0, d * 0.047), 0.313, 0.231, 0.047, white, B, n=36, lip=0.008)
        h.pipe((0, 0, d * 0.074), 0.271, 0.011, white, G, n=33)
        for i in range(10):
            a = tau * i / 10
            h.bolt((0.291 * cos(a), 0.291 * sin(a), d * 0.078), 0.011, G, Q(Y, 0 if d > 0 else pi))
    h.ring((0, 0, 0), 0.259, 0.208, 0.07, green, E, n=32)
    for i in range(7):
        t = i * tau / 7
        h.rod((0, 0, 0), (0.245 * cos(t), 0.245 * sin(t), 0), 0.028, white, B, n=8)
    h.turn(
        B,
        (0, 0, 0),
        [(0.079, -0.14), (0.093, -0.067), (0.092, 0.087), (0.077, 0.108), (0.069, 0.154)],
        white,
        n=21,
    )
    h.bolt((0, 0, 0.154), 0.053, G)
    h.finish()


def truck():
    h = Model("Hoist")
    # Outboard plates leave a continuous gap for the crossbeam.
    for d in [-1, 1]:
        h.box((0, 0.06, d * 0.146), (0.389, 0.333, 0.058), green, E, 0.021)
        for side in [-1, 1]:
            x = 0.111 * side
            h.rod((x, 0.164, -0.189), (x, 0.164, 0.189), 0.036, white, B)
            h.rod((x, 0.164, -0.071), (x, 0.164, 0.071), 0.064, white, I, n=19)
            h.bolt((x, 0.164, 0.191 * d), 0.032, G)
    h.rod((-0.206, -0.211, 0), (0.206, -0.211, 0), 0.078, white, I)
    for d in [-1, 1]:
        h.pipe((d * 0.157, -0.211, 0), 0.081, 0.017, white, B, Q(Y, pi / 2), n=19)
    h.finish()
    h = Model("Hook")
    h.box((0, 0.061, 0), (0.137, 0.097, 0.143), green, E, 0.021)
    h.box((0, 0.013, 0), (0.131, 0.025, 0.122), white, B, 0.004)
    h.bolt((0, 0.063, 0.074), 0.027, G)
    h.finish()


def cage():
    h = Model("Carrier")
    h.box((0, -0.078, 0), (1.301, 0.115, 1.119), 0.622, TIM, d=0.029)
    for i in range(10):
        h.box(
            ((i - 4.5) * 0.127, -0.002, 0),
            (0.125, 0.036, 1.106),
            rng.uniform(0.642, 0.947),
            TIM,
            d=0.004,
        )
    h.box((0, -0.066, 0.572), (1.213, 0.134, 0.04), green, E, 0.013)
    h.box((0, -0.071, 0.599), (0.546, 0.11, 0.019), white, B, 0.007)
    petal(h, (0, -0.067, 0.615), 0.052, Q())
    for d in [-1, 1]:
        x = d * 0.617
        for z in [-0.512, 0.532]:
            h.rod((x, -0.089, z), (x, 0.934, z), 0.029, white, B, n=9)
            h.rod((x, 0.901, z), (0, 1.417, 0), 0.017, white, B, n=8)
            h.ball((x, 0.922, z), (0.054, 0.056, 0.054), white, G, n=10, k=5)
        for j in range(7):
            y = 0.116 + j * 0.076
            path = [(x + d * 0.017 * cos(i * pi + j * pi), y, -0.511 + i * 0.087) for i in range(13)]
            h.tube(path, 0.024, 0.868 if j % 2 else 0.673, TIM, n=6)
        for j in range(7):
            z = j * 0.147 - 0.424
            h.rod((x, 0.009, z), (x, 0.613, z), 0.018, 0.926, TIM, n=6)
        h.rod((x, 0.629, -0.541), (x, 0.629, 0.544), 0.038, white, B)
        h.rod((x, 0.281, -0.54), (x, 0.281, 0.551), 0.036, red, L)
    for i in range(13):
        x = (i - 6) * 0.092
        h.rod((x, 0.016, 0.537), (x, 0.232, 0.537), 0.014, white, B, n=7)
    h.rod((-0.642, 0.241, 0.537), (0.642, 0.241, 0.537), 0.041, white, B, n=12)
    h.pipe((0, 1.474, 0), 0.066, 0.019, white, G, n=25)
    h.finish()
    h = Model("Gangplank", (0, 0.046, -0.574))
    for j in range(7):
        h.box(((j - 3) * 0.157, 0.257, 0), (0.155, 0.494, 0.054), 0.766, TIM, 0.005)
    for y in [0.051, 0.431]:
        h.box((0, y, 0.024), (1.074, 0.078, 0.009), green, E, 0.003)
        for x in [-0.441, -0.157, 0.157, 0.441]:
            h.rod((x, y, 0.028), (x, y, 0.03), 0.014, white, G, n=7)
    h.rod((-0.576, 0, 0), (0.576, 0, 0), 0.022, white, B, n=11)
    h.finish()


def tray(s):
    h = Model("LiftTray")
    h.box((0, -0.068, 0), (2.217, 0.137, 1.059), 0.514, TIM, d=0.021)
    for i in range(11):
        h.box(((i - 5) * 0.199, 0.007, 0), (0.194, 0.017, 1.032), 0.729, TIM, 0.002)
    for f in [-1, 1]:
        h.box((0, -0.06, f * 0.535), (2.193, 0.122, 0.029), green, E, 0.009)
        for j in range(13):
            h.bolt(((j - 6) * 0.167, -0.061, f * 0.551), 0.018, G)
    for dx in s["slots"]:
        h.box((dx, 0.024, 0), (0.613, 0.021, 0.533), 0.721, TIM, d=0.003)
    for d in [-1, 1]:
        x = d * 1.078
        for z in [-0.48, 0.472]:
            h.rod((x, -0.016, z), (x, 1.143, z), 0.023, white, B, n=10)
            h.ball((x, 1.146, z), (0.047, 0.048, 0.048), white, G, n=9, k=5)
            h.rod((x, 1.149, z), (0, 1.421, 0), 0.018, white, B)
        h.rod((x, 1.138, -0.484), (x, 1.138, 0.472), 0.037, green, E)
        for j in range(5):
            h.rod(
                (x, 0.027, -0.469 + j * 0.235), (x, 0.181, -0.469 + j * 0.235), 0.023, white, B, n=7
            )
        h.rod((x, 0.182, -0.51), (x, 0.182, 0.49), 0.031, green, E)
    h.pipe((0, 1.474, 0), 0.066, 0.019, white, G, n=25)
    h.finish()


def bags(s):
    for i, height in enumerate(s["heights"]):
        h = Model("Case" + str(i))
        w = 0.456 + i * 0.071
        d = 0.381 + i * 0.033
        tint = [0x437C69, 0xD58A25, 0xA63333][i]
        h.box((0, height * 0.481, 0), (w, height * 0.944, d), tint, L, 0.042)
        h.box((0, height * 0.856, 0), (w + 0.009, height * 0.259, d + 0.009), tint, L, 0.034)
        h.box((0, height * 0.717, 0), (w + 0.01, 0.029, d + 0.011), 0.681, TIM, 0.006)
        for sign in [-1, 1]:
            z = sign * d * 0.5
            for a in [-1, 1]:
                x = w * 0.327 * a
                h.box((x, 0.494 * height, z), (0.043, 0.927 * height, 0.032), 0x4A281A, L, 0.008)
                h.box((x, height * 0.64, z + 0.018 * sign), (0.077, 0.064, 0.018), white, G, 0.008)
                h.box(
                    (x, height * 0.639, z + 0.031 * sign), (0.048, 0.039, 0.013), 0x643426, L, 0.003
                )
                for end in [0.091, 0.884]:
                    h.box(
                        (a * 0.427 * w, height * end, z + sign * 0.006),
                        (0.081, 0.051, 0.027),
                        white,
                        B,
                        0.008,
                    )
                    h.bolt(
                        (a * 0.427 * w, height * end, z + 0.024 * sign),
                        0.011,
                        G,
                        Q(Y, 0 if sign > 0 else pi),
                    )
            for j in range(i + 1):
                h.ball(
                    ((j - i * 0.5) * 0.067, height * 0.314, z + 0.015 * sign),
                    (0.024, 0.024, 0.013),
                    pearl,
                    C,
                    n=11,
                    k=5,
                )
        for x in [-0.328 * w, 0.328 * w]:
            h.box((x, height - 0.008, 0), (0.044, 0.016, d), 0x583223, L, 0.004)
        h.box((0, height - 0.032, 0.019), (0.179, 0.047, 0.109), tint, L, 0.014)
        h.finish()
        h = Model("Handle" + str(i))
        for sign in [-1, 1]:
            h.rod((0.082 * sign, 0, 0), (0.082 * sign, 0.04, 0), 0.011, white, G, n=8)
        h.rod((-0.089, 0.042, 0), (0.089, 0.042, 0), 0.014, 0x48271A, L, n=11)
        h.finish()


def build():
    s = dims["lift"]
    platform(s)
    gantry(s)
    wheel()
    truck()
    cage()
    tray(s)
    bags(s)
