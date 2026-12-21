"""The rehearsal hall and its marquetry soundboard."""

from math import pi, tau, sin, cos
from studio import Model, Z, Q, white, UP, TIM, B, G, C, polar, bez
from nautilus import cream, A, E, green
from ornament import lantern, blossom
from studio import dims

ebony = 0x0D1D34
peacock = 0x0E424E
warm = 0x934324


def soundboard():
    s = dims["score"]
    h = Model("Soundboard")
    for y, t, w, c, m in [
        (-0.789, 1.466, 12.318, 0x576274, "Basalt"),
        (-0.131, 0.216, 12.667, 0.693, TIM),
        (0.056, 0.134, 12.391, white, B),
        (0.198, 0.153, 12.224, green, E),
        (0.281, 0.047, 11.997, white, G),
    ]:
        h.box((0, y, -0.241), (w, t, 2.769), c, m, 0.041)
    h.box((0, 2.781, -0.471), (11.841, 5.346, 1.011), 0.667, TIM, 0.082)
    for i in range(41):
        x = (i - 20) * 0.278
        h.box((x, 2.917, 0.046), (0.282, 5.171, 0.086), 0.718 + 0.094 * cos(i * 4.754), TIM, 0.018)
    for y in [0.373, 2.847, 2.951]:
        h.box((0, y, 0.162), (11.936, 0.064, 0.313), white, B, 0.019)
    for i in range(4):
        x = (i - 1.5) * s["pitch"]
        h.box((x, 4.163, 0.114), (2.656, 2.571, 0.142), green, E, 0.039)
        h.box((x, 4.067, 0.196), (2.439, 2.118, 0.046), ebony, E, 0.032)
        h.rod((x, 5.016, -0.761), (x, 5.016, 0.171), 1.321, white, A, n=32)
        h.rod((x, 5.016, 0.17), (x, 5.016, 0.219), 1.163, ebony, E, n=25)
        for rad, w, m in [(1.199, 0.024, G), (1.287, 0.069, B), (1.359, 0.036, G)]:
            h.pipe((x, 5.026, 0.244), rad, w, white, m, n=27, sweep=pi)
        for u in [-1, 1]:
            xx = x + u * 1.287
            h.turn(
                B,
                (xx, 2.981, 0.239),
                [
                    (0.119, 0),
                    (0.128, 0.096),
                    (0.066, 0.221),
                    (0.052, 1.824),
                    (0.131, 1.891),
                    (0.091, 2.047),
                ],
                white,
                UP,
                n=11,
            )
        for y in [s["lower"], s["upper"]]:
            h.box((x, y, 0.247), (2.251, 0.902, 0.092), 0x102134, E, 0.047)
            h.box((x - 0.711, y, 0.291), (0.756, 0.757, 0.052), 0x0C313B, E, 0.089)
            h.pipe((x - 0.711, y, 0.331), 0.356, 0.026, white, G, n=25, k=6)
            h.rod((x - 0.278, y, 0.35), (x + 1.031, y, 0.35), 0.013, white, B, n=7)
        h.pipe((x, s["pearl"], 0.253), 0.204, 0.031, white, G, n=21)
        for d in [1, -1]:
            h.tube(
                [
                    bez(
                        (x + 0.286 * d, 5.462, 0.26),
                        (x + 0.671 * d, 5.464, 0.26),
                        (x + 0.716 * d, 5.676, 0.26),
                        (x + 0.067 * d, 6.026, 0.26),
                        j / 13,
                    )
                    for j in range(14)
                ],
                0.024,
                white,
                B,
                n=6,
            )
        blossom(h, (x, 5.871, 0.274), 0.116, white, material="Pearl")
    # A rule with thirty-eight spaces, each centred between two ticks.
    h.box((0, 1.831, 0.153), (10.263, 1.953, 0.123), peacock, E, 0.037)
    h.box((0, 1.766, 0.262), (10.006, 1.027, 0.072), ebony, E, 0.043)
    for j in range(s["length"] + 1):
        x = (j - s["length"] / 2) * s["fret"]
        y = 1.647 if j % 5 == 0 else 1.541
        h.rod((x, 1.241, 0.314), (x, y, 0.314), 0.016, white, G, n=7)
        if j < s["length"]:
            h.ball(
                (x + s["fret"] / 2, 1.424, 0.337),
                (0.041, 0.041, 0.027),
                white,
                "Pearl" if j % 5 == 4 else B,
                n=7,
                k=4,
            )
    for sign in [-1, 1]:
        x = sign * s["length"] * s["fret"] * 0.5
        h.rod((x, 1.079, 0.466), (x, s["string"], 0.466), 0.071, white, G, n=14)
        h.rod((x, s["string"], 0.291), (x, s["string"], 0.683), 0.097, white, B, n=16)
        x = sign * 5.658
        h.turn(
            A,
            (x, 0.221, 0.162),
            [
                (0.361, 0.006),
                (0.306, 0.206),
                (0.237, 0.336),
                (0.252, 4.717),
                (0.389, 5.017),
                (0.241, 5.159),
                (0.176, 5.319),
            ],
            white,
            UP,
            n=19,
        )
        for i in range(5):
            h.pipe((x, 0.571 + i * 1.126, 0.162), 0.278, 0.042, white, G, UP, n=16)
        lantern(h, (x, 5.972, 0.164), 0.446)
        lantern(h, (x, 2.644, 0.546), 0.284, "Pearl")
    for y in [0.633, 1.073]:
        h.box((0, y, 0.256), (10.361, 0.067, 0.053), white, B, 0.014)
    h.finish()


def markers():
    h = Model("Bridge")
    h.box((0, 0, -0.226), (0.664, 0.669, 0.173), white, B, 0.049)
    h.box((0, 0, -0.119), (0.626, 0.632, 0.073), green, E, 0.036)
    h.box((0, 0.486, -0.162), (0.106, 0.882, 0.132), white, G, 0.017)
    h.rod((0, 0.876, -0.307), (0, 0.876, -0.024), 0.066, white, G, n=12)
    h.pipe((0, 0, -0.079), 0.128, 0.034, white, G, n=19)
    h.ball((0, 0, -0.023), (0.113, 0.111, 0.116), 0xEC691C, E, n=16, k=9)
    for sign in [-1, 1]:
        for dy in [-0.113, 0.113]:
            h.rod((sign * 0.176, dy, -0.061), (sign * 0.269, 0, -0.061), 0.031, cream, E, n=8)
        h.box((0, 0.252 * sign, -0.082), (0.342, 0.019, 0.017), white, G, 0.006)
    h.finish()
    for i, c in enumerate(dims["score"]["emblems"]):
        h = Model("Glyph" + str(i))
        h.rod((0, 0, -0.096), (0, 0, -0.011), 0.306, ebony, E, n=26)
        h.pipe((0, 0, 0), 0.292, 0.019, white, B, n=21, k=6)
        if i in [0, 1]:
            n = 10 if i == 0 else 4
            pts = [
                polar(0.237 if j % 2 == 0 or i == 1 else 0.11, pi / 2 + tau * j / n, 0.021)
                for j in range(n)
            ]
            for j, p in enumerate(pts):
                h.part(C, [p, pts[(j + 1) % n], (0, 0, 0.079)], [(0, 1, 2)], c)
        elif i == 2:
            for j in range(7):
                a = (j - 3) * 0.313
                h.ball(
                    (0.096 * sin(a), -0.12 + 0.163 * cos(a), 0.049),
                    (0.041, 0.176, 0.036),
                    c,
                    C,
                    Q(Z, -a),
                    n=10,
                    k=5,
                )
            h.box((0, -0.149, 0.061), (0.196, 0.071, 0.047), c, C, 0.026)
        elif i == 3:
            h.tube(
                [
                    polar(0.228 - 0.186 * t, -1 + t * tau * 1.56, 0.037)
                    for t in [k / 51 for k in range(52)]
                ],
                0.039,
                c,
                C,
                n=8,
            )
        else:
            for sign in [-1, 1]:
                h.rod((0, 0.153, 0.037), (0.093 * sign, -0.079, 0.037), 0.04, c, C, n=8)
                h.rod((0.093 * sign, -0.079, 0.037), (0.173 * sign, 0.127, 0.037), 0.04, c, C, n=8)
            h.box((0, -0.117, 0.036), (0.333, 0.082, 0.061), c, C, 0.016)
            for j in [-1, 0, 1]:
                h.ball(
                    (j * 0.168, 0.127 + (0.054 if not j else 0), 0.037),
                    (0.044, 0.044, 0.044),
                    c,
                    C,
                    n=8,
                    k=5,
                )
        h.finish()


def build():
    soundboard()
    markers()
