"""Carved Swiss facades and the detached cupola of the east inn."""

from math import sin, cos, tau, pi
from studio import V, Y, Z, Q, Model, white, dims, UP, B, G, I, TIM, D
from ornament import lantern, blossom, roundel
from airship import cream, claret, poppy, night, teal, E, r


def roof(sign):
    origin = dims["inn" if sign > 0 else "gate"]["at"]
    h = Model("EavesE" if sign > 0 else "EavesW", origin)
    col = teal if sign > 0 else claret
    for side in [-1, 1]:
        angle = 0.344 * side
        q = Q(Z, -angle)
        h.box((1.746 * side, 3.406, 0), (3.813, 0.183, 4.089), 0.537, TIM, 0.026, q)
        for j in range(9):
            u = (j + 0.5) / 9
            for i in range(14):
                z = (i - 6.5) * 0.294
                p = V((side * 3.478 * u, 4.211 - u * 1.237, z))
                h.box(
                    p,
                    (0.471, 0.116, 0.296),
                    r.uniform(0.71, 1.142),
                    "Kawara",
                    0.031,
                    q @ Q(Z, -side * 0.068),
                )
                h.rod(
                    p + q @ V((-0.22, 0.067, 0.131)),
                    p + q @ V((0.211, 0.067, 0.131)),
                    0.031,
                    white,
                    "Copper",
                    n=7,
                )
        for z in [-2.073, 2.073]:
            h.beam((0, 4.162, z), (side * 3.584, 2.836, z), 0.24, 0.211, 0.637, TIM)
            h.beam((0, 4.026, z), (side * 3.547, 2.71, z), 0.11, 0.167, cream, E)
            for j in range(10):
                v = (j + 0.18) / 10
                h.ball(
                    (side * 3.478 * v, 4.176 - 1.327 * v, z * 1.039),
                    (0.049, 0.051, 0.044),
                    white,
                    G,
                    n=8,
                    k=4,
                )
        for z in [-1.89, 1.89]:
            for j in range(9):
                t = (j + 0.5) / 9
                h.box(
                    (1.417 * side * (1 - t), 2.801 + 1.109 * t, z),
                    (2.96 * (1 - t), 0.124, 0.111),
                    0.734,
                    TIM,
                    0.013,
                )
        for k in range(4):
            h.rod(
                (side * 3.293, 2.88, -1.791 + 1.186 * k),
                (side * 3.293, 2.598, -1.791 + 1.186 * k),
                0.071,
                white,
                B,
                n=8,
            )
        x = 2.196 * side
        if side == sign:
            for j in range(6):
                h.box((x, 3.613 + j * 0.231, -0.74), (0.417, 0.241, 0.593), 0.787, TIM, 0.016)
            h.box((x, 4.872, -0.74), (0.633, 0.128, 0.771), white, B, 0.022)
            h.ring((x, 4.987, -0.74), 0.211, 0.144, 0.136, col, E, UP, n=15)
    h.rod((0, 4.209, -2.127), (0, 4.209, 2.114), 0.146, white, "Copper", n=14)
    roundel(h, (0, 3.283, 2.061), 0.477, lit="Light", spokes=4)
    h.finish()


def front(sign):
    origin = dims["inn" if sign > 0 else "gate"]["at"]
    h = Model("InnFace" if sign > 0 else "StationFace", origin)
    col = teal if sign > 0 else claret
    for side in [-1, 1]:
        z = side * 1.736
        q = Q(Y, pi if side < 0 else 0)
        for j in range(14):
            h.box(
                (0, 0.103 + 0.202 * j, z), (5.471, 0.191, 0.173), r.uniform(0.733, 0.995), TIM, 0.023
            )
        for x in [-2.557, -0.761, 0.761, 2.557]:
            h.box((x, 1.416, z + 0.121 * side), (0.179, 2.857, 0.181), 0.441, TIM, 0.023)
            h.beam(
                (x, 1.917, z + 0.136 * side),
                (x - (-1 if x < 0 else 1) * 0.517, 2.591, z + 0.146 * side),
                0.166,
                0.157,
                0.624,
                TIM,
                0.013,
            )
        for x in [-1.686, 1.686]:
            p = V((x, 1.557, z + 0.201 * side))
            h.box(p, (1.246, 1.361, 0.211), col, E, 0.042)
            h.box(p + q @ Z * 0.091, (1.114, 1.205, 0.136), white, "Pearl", 0.033)
            for k in range(3):
                h.box(p + q @ V((0.356 * (k - 1), 0, 0.182)), (0.066, 1.246, 0.056), 0.566, TIM, 0.01)
                h.box(
                    p + q @ V((0, 0.367 * (k - 1), 0.176)), (1.153, 0.056, 0.051), 0.419, TIM, 0.009
                )
            h.box(p + q @ V((0, -0.836, 0.09)), (1.524, 0.313, 0.491), col, E, 0.034)
            h.box(p + q @ V((0, -0.697, 0.087)), (1.598, 0.043, 0.52), white, B, 0.01)
            for i in range(9):
                a = i * 0.159 - 0.623
                h.ball(
                    p + q @ V((a, -0.566, 0.213)),
                    (0.133, 0.136, 0.133),
                    r.choice([0x324C21, 0x6C8A2F]),
                    "Reeds",
                    n=8,
                    k=4,
                )
                blossom(
                    h,
                    p + q @ V((a, -0.567 + 0.09 * sin(i * 2.43), 0.339)),
                    0.081,
                    r.choice([poppy, cream, 0xEE3761]),
                    q,
                )
        h.box((0, 1.07, z + 0.187 * side), (1.294, 2.201, 0.126), col, E, 0.043)
        h.box((0, 1.016, z + 0.256 * side), (1.063, 1.986, 0.051), 0.681, TIM, 0.034)
        roundel(h, (0, 1.417, z + 0.346 * side), 0.393, q, colour=col, spokes=3)
        h.ball((-0.357, 0.771, z + 0.317 * side), (0.076, 0.076, 0.061), white, G)
        h.box((0, 2.536, z + 0.176 * side), (5.549, 0.149, 0.201), col, E, 0.022)
        for j in [-1, 1]:
            h.beam(
                (j * 0.766, 2.413, z + 0.136 * side),
                (j * 0.766, 2.413, z + 0.614 * side),
                0.066,
                0.062,
                white,
                B,
            )
            lantern(h, (j * 0.766, 1.984, z + 0.589 * side), 0.216, "Light")
        for i in range(18):
            x = (i - 8.5) * 0.297
            h.ball((x, 2.533, z + 0.285 * side), (0.051, 0.056, 0.027), cream, E, n=7, k=4)
    h.finish()
    h = Model("Inn" if sign > 0 else "Gate", origin)
    for j in range(21):
        h.box(
            ((j - 10) * 0.263, 0.037, 0),
            (0.254, 0.061, 3.597),
            0.682 + 0.161 * cos(j * 1.351),
            TIM,
            0.012,
        )
    for d in [-1, 1]:
        for j in range(14):
            h.box(
                (2.704 * d, 0.106 + 0.201 * j, 0),
                (0.186, 0.194, 3.746),
                r.uniform(0.537, 0.917),
                TIM,
                0.027,
            )
        roundel(h, (d * 2.811, 1.646, 0.176), 0.691, Q(Y, d * pi / 2), spokes=4)
        roundel(h, (d * 2.571, 1.646, 0.176), 0.691, Q(Y, -d * pi / 2), spokes=4)
    if sign == 1:
        h.box((0, 1.399, -1.613), (5.331, 2.739, 0.123), 0x1D5054, D, 0.026)
    h.finish()


def snug():
    h = Model("Shelter", dims["inn"]["at"])
    # Relief model of the flight school, beside its dispatch desk.
    for j in range(9):
        x = (j - 4) * 0.581
        h.box((x, 1.431, -1.441), (0.077, 2.689, 0.079), 0.71, TIM, 0.015)
    for i in range(4):
        y = 0.877 + i * 0.461
        h.box((-1.193, y, -1.238), (2.133, 0.071, 0.49), 0.838, TIM, 0.017)
        for j in range(7):
            x = -2.096 + j * 0.294
            h.box(
                (x, y + 0.153, -1.226),
                (0.261, 0.217, 0.227),
                cream,
                D,
                0.024,
                Q(Z, 0.073 * cos(i + j)),
            )
            h.rod(
                (x, y + 0.147, -1.134),
                (x, y + 0.147, -1.091),
                0.054,
                r.choice([claret, teal, poppy]),
                E,
                n=12,
            )
    roundel(h, (1.324, 1.867, -1.41), 0.663, lit="Pearl", spokes=6)
    h.box((0, 0.956, 0.449), (3.647, 0.109, 1.342), 0.881, TIM, 0.041)
    for d in [-1, 1]:
        for e in [-1, 1]:
            h.turn(
                TIM,
                (d * 1.586, 0.071, 0.441 + 0.487 * e),
                [
                    (0.113, 0),
                    (0.127, 0.119),
                    (0.091, 0.241),
                    (0.073, 0.71),
                    (0.121, 0.776),
                    (0.138, 0.867),
                ],
                0.821,
                UP,
                n=13,
            )
    for i in range(4):
        h.box(
            (-0.183, 1.026 + 0.021 * i, 0.467),
            (0.941, 0.019, 0.791),
            cream,
            D,
            0.011,
            Q(Y, 0.081 * i),
        )
    h.box((1.127, 1.042, 0.441), (0.811, 0.055, 0.356), claret, E, 0.014)
    for i in range(3):
        h.ball((0.974 + 0.119 * i, 1.071, 0.441), (0.039, 0.029, 0.056), white, G)
    h.rod((1.486, 1.081, 0.134), (1.486, 1.289, 0.134), 0.063, white, I, n=11)
    for x in [-1.543, 1.767]:
        lantern(h, (x, 1.378, 0.784), 0.236)
    h.rod((-1.04, 1.027, 0.138), (-1.04, 1.193, 0.138), 0.266, white, B, n=29)
    h.rod((-1.04, 1.186, 0.138), (-1.04, 1.212, 0.138), 0.234, night, E, n=21)
    for j in range(12):
        a = j * tau / 12
        h.rod(
            (-1.04 + 0.196 * cos(a), 1.218, 0.138 + 0.196 * sin(a)),
            (-1.04 + 0.229 * cos(a), 1.218, 0.138 + 0.229 * sin(a)),
            0.009,
            cream,
            E,
            n=6,
        )
    h.box((0, 0.086, 0.277), (3.843, 0.031, 2.534), claret, D, 0.009)
    for j in range(6):
        h.ball(
            ((j - 2.5) * 0.54, 0.111, 1.313), (0.189, 0.011, 0.106), cream, D, Q(Y, pi / 4), n=8, k=4
        )
    h.finish()
    h = Model("Needle")
    h.ball((0.061, 0, 0), (0.143, 0.016, 0.044), poppy, E)
    h.ball((-0.101, 0, 0), (0.097, 0.016, 0.044), cream, E)
    h.rod((0, -0.013, 0), (0, 0.057, 0), 0.029, white, G)
    h.finish()
    h = Model("Page")
    h.box((0.234, 0, 0), (0.449, 0.012, 0.689), cream, D, 0.006)
    for i in range(7):
        h.box((0.216, 0.008, 0.081 * (i - 3)), (0.331, 0.009, 0.012), night, E, 0.002)
    h.finish()
    h = Model("Drawer")
    h.box((0, 0, 0), (1.426, 0.214, 0.479), 0.762, TIM, 0.021)
    h.box((0, 0, 0.253), (1.464, 0.246, 0.076), teal, E, 0.016)
    h.rod((0, 0, 0.267), (0, 0, 0.366), 0.081, white, G, n=16)
    h.finish()


def build():
    for sign in [-1, 1]:
        roof(sign)
        front(sign)
    snug()
