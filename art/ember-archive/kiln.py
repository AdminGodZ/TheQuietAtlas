"""Kiln, clinker courses, the rotating vents and a glass finial."""

from math import cos, sin, pi, tau
from random import Random
from studio import Model, Y, Z, Q, V, white, UP, TIM, B, G, I, D, polar, dims
from dragon import E, A, F, verdigris, deep, red, gold, turquoise, ink, curl
from ornament import lantern

r = Random(611)
bricks = [0x945544, 0x7B4741, 0x783F35, 0x9E6240, 0x69373A]
blue = 0x183438
metal = "BrassPlate"


def footing():
    s = dims["crown"]
    h = Model("Kiln", s["at"])
    # Cambered clinker courses with filled joints and sill stones.
    h.turn(
        I,
        (0, 0, 0),
        [
            (3.231, -1.976),
            (3.369, -0.276),
            (2.927, -0.213),
            (2.921, 1.859),
            (2.131, 2.187),
            (2.092, 5.882),
        ],
        white,
        UP,
        n=44,
    )
    for j in range(6):
        for k in range(28):
            a = tau * (k + j * 0.5) / 28
            h.ring(
                (0, 0.176 + j * 0.309, 0),
                2.993,
                2.917,
                0.299,
                r.choice(bricks),
                "Scoria",
                UP,
                n=2,
                lip=0.014,
                start=a,
                sweep=tau / 28 - 0.006,
            )
    for y, w, l, m, c in [
        (-0.329, 3.259, 0.334, A, white),
        (-0.107, 3.184, 0.211, B, white),
        (0.071, 3.117, 0.144, E, blue),
        (0.248, 3.019, 0.046, G, white),
        (1.707, 3.071, 0.071, G, white),
        (1.946, 3.143, 0.217, A, white),
        (2.111, 2.741, 0.114, B, white),
    ]:
        h.ring((0, y, 0), w, w - 0.39, l, c, m, UP, n=40, lip=0.018)
    for i in range(14):
        a = tau * i / 14
        q = Q(Y, a)
        p = q @ V((0, 0.984, 2.987))
        h.box(p, (0.838, 1.114, 0.251), 0.417, TIM, 0.061, q)
        h.box(p + q @ Z * 0.137, (0.713, 0.951, 0.096), white, B, 0.041, q)
        h.box(p + q @ Z * 0.184, (0.612, 0.851, 0.072), white, "Heat", 0.059, q)
        for j in [-1, 0, 1]:
            o = p + q @ V((0.139 * j, 0, 0.239))
            h.rod(o - Y * 0.46, o + Y * 0.454, 0.027, white, I, n=7)
        h.box(p + q @ Z * 0.239, (0.719, 0.061, 0.051), white, I, 0.013, q)
        h.box(p + Y * 0.517 + q @ Z * 0.036, (0.934, 0.137, 0.419), white, A, 0.031, q)
        for d in [-1, 1]:
            o = p + q @ V((0.547 * d, 0, 0.018))
            h.rod(o - 0.731 * Y, o + 0.731 * Y, 0.073, white, metal, n=10)
            for u in [-1, 1]:
                h.pipe(o + Y * 0.536 * u, 0.091, 0.028, white, G, UP, n=13)
    h.rod((0, 1.174, 3.248), (0, 1.174, 3.414), 0.123, white, B, n=19)
    # Vertical warm air channels inside the coiled tail.
    for j in range(37):
        a = tau * j / 37
        x = 2.118 * sin(a)
        z = 2.118 * cos(a)
        h.rod((x, 2.164, z), (x, 5.881, z), 0.131, white, B if j % 4 else "Ruby", n=9)
    h.finish()


def gallery():
    s = dims["crown"]
    h = Model("Beamhouse", s["at"])
    h.turn(
        TIM,
        (0, 0, 0),
        [
            (2.109, 5.416),
            (2.561, 5.732),
            (2.781, 5.862),
            (2.88, 5.958),
            (2.826, 6.09),
            (2.172, 6.182),
            (2.048, 7.968),
            (2.623, 8.092),
        ],
        0.544,
        UP,
        n=48,
    )
    for y, w, g, m in [
        (5.677, 2.58, 0.083, B),
        (5.854, 2.876, 0.062, F),
        (6.021, 2.912, 0.082, A),
        (6.203, 2.313, 0.054, G),
        (7.847, 2.371, 0.086, B),
    ]:
        h.pipe((0, y, 0), w, g, white, m, UP, n=58)
    for j in range(15):
        a = tau * j / 15
        q = Q(Y, a)
        p = q @ V((0, 6.787, 2.193))
        h.box(p, (0.782, 1.171, 0.249), deep, E, 0.039, q)
        h.box(p + q @ Z * 0.113, (0.679, 1.132, 0.092), white, "Fire" if j % 3 else "Heat", 0.047, q)
        h.rod(
            p + Y * 0.531 - q @ Z * 0.114, p + Y * 0.531 + q @ Z * 0.149, 0.341, white, "Fire", n=18
        )
        h.pipe(p + Y * 0.531 + q @ Z * 0.184, 0.364, 0.049, white, G, q, n=16, sweep=pi)
        for d in [-1, 1]:
            o = p + q @ V((d * 0.139, 0, 0.194))
            h.rod(o - Y * 0.563, o + Y * 0.789, 0.023, white, B, n=6)
            h.rod(o + Y * 0.178, p + Y * 0.404 + q @ Z * 0.194, 0.019, white, B, n=6)
            h.rod(o + Y * 0.178, p - Y * 0.064 + q @ Z * 0.194, 0.019, white, B, n=6)
        h.box(p + q @ Z * 0.187, (0.739, 0.051, 0.049), white, B, 0.006, q)
        q = Q(Y, a + pi / 15)
        p = q @ V((0, 6.18, 2.437))
        h.turn(
            A,
            p,
            [
                (0.156, 0),
                (0.17, 0.067),
                (0.117, 0.197),
                (0.073, 0.414),
                (0.086, 1.524),
                (0.161, 1.686),
                (0.123, 1.881),
            ],
            white,
            UP,
            n=12,
        )
        h.pipe(p + Y * 1.391, 0.103, 0.023, white, G, UP, n=13)
        h.beam(p + Y * 0.216, p + Y * 0.484 + q @ Z * 0.324, 0.069, 0.077, white, B)
        h.ball(p + Y * 0.509 + q @ Z * 0.331, (0.072, 0.109, 0.069), white, "Ruby", n=11, k=6)
        if j % 3 == 0:
            h.beam(p + Y * 1.733, p + Y * 1.733 + q @ Z * 0.611, 0.083, 0.072, white, B)
            lantern(h, p + Y * 1.048 + q @ Z * 0.595, 0.334, "Pearl")
    # A gently lifted eave with embossed ridges and gilded edge.
    for k in range(8):
        t = k / 7
        rad = 3.383 - 1.959 * t**0.719
        y = 8.077 + 0.974 * t
        h.turn(
            A,
            (0, y, 0),
            [
                (rad - 0.541, -0.13),
                (rad, -0.071),
                (rad, 0.036),
                (rad - 0.232, 0.149),
                (rad - 0.682, 0.212),
            ],
            white,
            UP,
            n=40,
        )
        if k == 0 or k == 7:
            h.pipe((0, y + 0.046, 0), rad, 0.054, white, G, UP, n=61)
    for j in range(34):
        a = j * tau / 34
        path = []
        for i in range(14):
            t = i / 13
            radius = 3.483 - 1.98 * t**0.724
            path.append(
                (radius * sin(a), 8.164 + 1.026 * t + 0.19 * max(0, 1 - 4 * t) ** 2, radius * cos(a))
            )
        h.tube(path, 0.073, white, B, n=8)
        h.ball(path[0], (0.12, 0.133, 0.126), white, G, n=9, k=4)
    h.finish()


def lantern_house():
    s = dims["crown"]
    h = Model("Pinnacle", s["at"])
    h.turn(
        B,
        (0, 9.196, 0),
        [(1.563, -0.109), (1.701, 0.016), (1.617, 0.161), (1.392, 0.214), (0.965, 0.257)],
        white,
        UP,
        n=32,
    )
    h.rod((0, 9.409, 0), (0, 11.293, 0), 0.991, white, "Heat", n=16)
    for j in range(8):
        a = j * tau / 8
        p = V((1.131 * sin(a), 10.324, 1.131 * cos(a)))
        q = Q(Y, a)
        h.box(p, (0.826, 1.761, 0.131), white, "Fire", 0.036, q)
        h.rod(p - Y * 0.874, p + Y * 0.883, 0.036, white, G, n=6)
        for sign in [-1, 1]:
            o = p + q @ V((0.396 * sign, 0, 0.057))
            h.rod(o - Y * 0.912, o + Y * 0.906, 0.062, white, B, n=11)
            h.beam(p + q @ Z * 0.084 - Y * 0.451, o, 0.039, 0.041, white, F)
            h.beam(p + q @ Z * 0.084 + Y * 0.451, o, 0.039, 0.041, white, F)
    h.turn(
        A,
        (0, 11.261, 0),
        [
            (1.361, -0.017),
            (1.629, 0.049),
            (1.78, 0.131),
            (1.349, 0.194),
            (1.09, 0.327),
            (0.73, 0.629),
            (0.533, 0.791),
            (0.193, 1.017),
            (0.137, 1.124),
        ],
        white,
        UP,
        n=31,
    )
    for j in range(13):
        a = j * tau / 13
        path = [
            (w * sin(a), 11.261 + t, w * cos(a))
            for w, t in [
                (1.811, 0.137),
                (1.367, 0.217),
                (1.107, 0.341),
                (0.746, 0.637),
                (0.551, 0.821),
                (0.17, 1.048),
            ]
        ]
        h.tube(path, 0.033, white, B, n=7)
    for y, w in [(9.341, 1.642), (11.394, 1.776), (12.072, 0.572)]:
        h.pipe((0, y, 0), w, 0.051, white, G, UP, n=39)
    h.rod((0, 12.116, 0), (0, 12.514, 0), 0.116, white, B, n=14)
    h.finish()
    h = Model("Cage", V(s["at"]) + Y * s["lamp"])
    for i in range(4):
        a = tau * i / 4
        q = Q(Y, a)
        h.ring((0, 0, 0), 1.488, 1.376, 1.698, white, A, UP, n=9, start=a, sweep=0.659)
        # Twin curved rim rails joined at the sliding shutter.
        for b in [a, a + 0.659]:
            p = V((1.487 * cos(b), 0, -1.487 * sin(b)))
            h.rod(p - Y * 0.873, p + Y * 0.873, 0.043, white, G, n=9)
    for y in [-0.864, 0.864]:
        h.pipe((0, y, 0), 1.477, 0.043, white, G, UP, n=48)
    h.finish()


def vents():
    s = dims["crown"]
    h = Model("Vent", s["wheel"])
    h.pipe((0, 0, 0), 0.607, 0.066, red, E, n=46, k=10)
    h.pipe((0, 0, 0.054), 0.607, 0.019, white, G, n=43)
    for i in range(8):
        a = tau * i / 8
        h.rod(polar(0.109, a), polar(0.58, a), 0.043, white, B, n=9)
        h.ball(polar(0.606, a, 0.066), (0.068, 0.064, 0.033), white, G, n=9, k=4)
    h.rod((0, 0, -0.051), (0, 0, 0.133), 0.159, white, B, n=17)
    h.rod((0, 0, 0.121), (0, 0, 0.173), 0.13, white, G, n=6)
    h.rod((0.387, 0.389, 0.031), (0.387, 0.389, 0.296), 0.031, white, B, n=7)
    h.ball((0.387, 0.389, 0.276), (0.066, 0.077, 0.143), ink, TIM, n=12)
    h.finish()
    h = Model("SunVane", s["vane"])
    h.rod((0, -0.056, 0), (0, 1.263, 0), 0.049, white, B, 0.019, n=13)
    h.rod((-1.094, 0.501, 0), (1.021, 0.501, 0), 0.029, white, G, n=9)
    h.rod((0.904, 0.501, 0), (1.334, 0.501, 0), 0.173, white, G, 0.013, n=5)
    h.pipe((0, 0.51, 0), 0.396, 0.059, white, F, n=28)
    h.ball((0, 0.507, 0), (0.242, 0.247, 0.153), white, "Ruby", n=21)
    for i in range(5):
        p = V((-0.626 - i * 0.077, 0.502 + 0.053 * (i - 2), 0))
        h.ball(
            p, (0.361, 0.086, 0.036), red if i % 2 == 0 else gold, E, Q(Z, 0.271 * (2 - i)), n=11, k=6
        )
    h.ball((0, 1.233, 0), (0.069, 0.113, 0.068), white, "Heat")
    h.finish()


def build():
    footing()
    gallery()
    lantern_house()
    vents()
    talons()


def talons():
    p = V(dims["crown"]["chime"]["at"])
    h = Model("Braces")
    for d in [-1, 1]:
        # Both paws grip castings. The bell is hung clear of the talons.
        a = p if d == 1 else V((-1.794, 4.286, 2.246))
        path = [
            a + V((0.319 * d, 1.634, -0.864)),
            a + V((0.462 * d, 1.374, -0.386)),
            a + V((0.389 * d, 0.919, -0.126)),
            a + V((0.036 * d, 0.671, 0.086)),
        ]
        curl(h, path, 0.411, 0.267, "Scales", verdigris, 18, 12)
        h.pipe(a + V((0.331 * d, 0.943, -0.123)), 0.334, 0.049, white, G, Q(Z, -d * 0.547) @ UP, n=25)
        h.ball(a + Y * 0.558, (0.441, 0.298, 0.316), turquoise, "Scales", n=17, k=10)
        for j in range(3):
            x = (j - 1) * 0.24
            pts = [
                a + V((0.681 * x, 0.68, 0.147)),
                a + V((x, 0.49, 0.271)),
                a + V((x, 0.331, 0.244)),
                a + V((0.94 * x, 0.211, 0.133)),
            ]
            curl(h, pts, 0.13, 0.103, "Scales", turquoise, 13)
            curl(
                h,
                [pts[-2], pts[-1], a + V((0.86 * x, 0.166, 0.006))],
                0.093,
                0.013,
                "Ivory",
                white,
                9,
            )
        if d < 0:
            h.ball(a + Y * 0.013, (0.394, 0.393, 0.392), white, "Opal", n=17, k=12)
            for i in range(3):
                h.pipe(a + Y * 0.013, 0.414, 0.026, white, G, Q(Z, i * pi / 3) @ UP, n=24)
    h.rod(p + Y * 0.029, p + Y * 0.391, 0.071, white, B, n=12)
    h.finish()
    h = Model("Ringer")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.431, -0.913),
            (0.437, -0.868),
            (0.391, -0.783),
            (0.329, -0.462),
            (0.281, -0.291),
            (0.166, -0.216),
            (0.139, -0.159),
            (0.076, -0.151),
            (0.068, -0.204),
            (0.232, -0.317),
            (0.289, -0.446),
            (0.361, -0.867),
        ],
        white,
        UP,
        n=29,
        close=True,
    )
    h.rod((0, -0.123, 0), (0, -0.017, 0), 0.066, white, F, n=14)
    for y, w in [(-0.876, 0.442), (-0.771, 0.411), (-0.394, 0.317), (-0.289, 0.297)]:
        h.pipe((0, y, 0), w, 0.023, white, G, UP, n=23)
    for j in range(9):
        a = tau * j / 9
        h.ball(
            (0.367 * sin(a), -0.603, 0.367 * cos(a)), (0.057, 0.106, 0.048), white, "Heat", n=9, k=4
        )
    h.finish()
    h = Model("Tongue")
    h.rod((0, -0.091, 0), (0, -0.681, 0), 0.022, white, I, n=10)
    h.ball((0, -0.619, 0), (0.081, 0.081, 0.081), white, B)
    h.rod((0, -0.683, 0), (0, -0.876, 0), 0.03, red, D, n=9)
    h.finish()
