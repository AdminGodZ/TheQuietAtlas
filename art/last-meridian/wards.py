"""Eight astronomical guild houses. Their enamel seals also fit the hours."""

from math import sin, cos, tau, pi
from random import Random
from studio import Model, V, Q, Y, Z, UP, white, G, B, dims
from academy import (
    plumb,
    radial,
    crown,
    arcade,
    marble,
    fillet,
    enamel,
    roof,
    pale,
    peacock,
    dusk,
    royal,
    coral,
    jade,
    amethyst,
    wine,
    azure,
)

r = Random(1369)


def insignia(i, hue):
    h = Model("Seal" + str(i))
    h.turn(
        "Enamel",
        (0, 0, 0),
        [(0.984, -0.136), (1.079, -0.071), (1.079, 0.117), (1.006, 0.168)],
        dusk,
        n=36,
    )
    h.pipe((0, 0, 0.119), 1.04, 0.059, white, fillet, n=33)
    h.pipe((0, 0, -0.136), 1.011, 0.044, white, G, n=31)
    for j in range(8):
        h.ball(plumb(j * tau / 8, 1.044) + Z * 0.161, (0.051, 0.051, 0.039), white, G, n=7, k=4)
    # Raised enamel behind the outline is visible even in silhouette.
    h.pipe((0, 0, 0.19), 0.967, 0.032, hue, "BellMetal", n=39)

    def line(points, w=0.061):
        h.tube([(a, b, 0.237) for a, b in points], w, hue, "BellMetal", 7)

    def roundel(x, y, w):
        h.ball((x, y, 0.244), (w, w, 0.073), hue, "BellMetal", n=14, k=6)

    def polygon(pts, tone=hue):
        vs = [(0, 0, 0.293)] + [(x, y, 0.227) for x, y in pts]
        h.part("BellMetal", vs, [(0, j + 1, (j + 1) % len(pts) + 1) for j in range(len(pts))], tone)

    if i == 0:
        polygon(
            [
                (sin(a) * w, cos(a) * w)
                for a, w in [
                    (-j * tau / 16, (0.889 if j % 4 == 0 else 0.573) if j % 2 == 0 else 0.216)
                    for j in range(16)
                ]
            ]
        )
        h.pipe((0, 0, 0.231), 0.509, 0.041, hue, "BellMetal", n=32)
    elif i == 1:
        for d in [-1, 1]:
            line(
                [
                    (d * 0.21, -0.173),
                    (d * 0.537, -0.096),
                    (d * 0.736, 0.311),
                    (d * 0.397, 0.249),
                    (0, 0.021),
                ],
                0.111,
            )
            line([(0, -0.029), (d * 0.286, 0.406), (0, 0.821)], 0.116)
        line([(0, 0.176), (0, -0.699)], 0.091)
        line([(-0.43, -0.356), (0.43, -0.356)], 0.067)
    elif i == 2:
        line([(0, 0.831), (0.683, 0.134), (0, -0.836), (-0.683, 0.134), (0, 0.831)], 0.128)
        line([(-0.636, 0.116), (0.636, 0.116)], 0.047)
        line([(0, 0.811), (0, -0.771)], 0.041)
    elif i == 3:
        for d in [-1, 1]:
            for k in range(3):
                line(
                    [
                        (d * 0.073, -0.526 + k * 0.277),
                        (d * (0.427 + k * 0.108), -0.397 + k * 0.312),
                        (d * (0.633 + k * 0.087), -0.031 + k * 0.321),
                    ],
                    0.073,
                )
        line([(0, -0.673), (0, 0.181)], 0.097)
    elif i == 4:
        line(
            [
                (-0.486, -0.451),
                (-0.69, 0.426),
                (-0.245, 0.03),
                (0, 0.731),
                (0.245, 0.03),
                (0.69, 0.426),
                (0.486, -0.451),
                (-0.486, -0.451),
            ],
            0.085,
        )
        line([(-0.381, -0.641), (0.381, -0.641)], 0.046)
        for d in [-1, 1]:
            roundel(0.701 * d, 0.467, 0.116)
    elif i == 5:
        roundel(-0.274, -0.249, 0.364)
        h.pipe((-0.274, -0.249, 0.236), 0.489, 0.041, hue, "BellMetal", n=23)
        for j in range(3):
            line(
                [(-0.353 + j * 0.216, 0.304 - j * 0.203), (0.217 + j * 0.193, 0.767 - 0.223 * j)],
                0.084,
            )
    elif i == 6:
        for d in [-1, 1]:
            line(
                [
                    (0.831 * sin(a), d * 0.484 * cos(a) ** 1.6)
                    for a in [pi * (j / 18 - 0.5) for j in range(19)]
                ],
                0.091,
            )
        roundel(0, 0, 0.254)
        for d in [-1, 1]:
            for j in [-1, 0, 1]:
                line([(0.261 * j, 0.447 * d), (0.359 * j, 0.663 * d)], 0.057)
    else:
        for j in range(4):
            p = plumb(j * tau / 4, 0.427)
            h.pipe(p + Z * 0.233, 0.294, 0.111, hue, "BellMetal", n=19)
        roundel(0, 0, 0.196)
    h.finish()


def chapel(h, i, at):
    p = V(at)
    tone = [royal, wine, azure, peacock, royal, amethyst, jade, coral][i]
    dye = dims["colors"][i]
    b = p - Y * 4.691
    w = [1.761, 1.827, 1.619, 1.917, 2.113, 1.731, 1.957, 1.861][i]
    # The bell sits in a cupola with open space around the swinging crown.
    for j, (radius, y, depth) in enumerate(
        [(1.33, 0.111, 0.171), (1.246, 0.266, 0.139), (1.114, 0.387, 0.117)]
    ):
        u = w * radius
        h.turn(
            [marble, enamel, fillet][j],
            b + Y * y,
            [(u * 0.961, -depth), (u, depth * 0.21), (u * 0.976, depth)],
            [pale, tone, white][j],
            UP,
            n=18,
        )
    arcade(h, b + Y * 0.51, w, 1.377, 8 + i % 3, tone, glaze="Pearl" if i in [1, 4, 6] else "Light")
    h.turn(
        roof,
        p,
        [(w, -2.746), (w * 1.079, -2.591), (0.76 * w, -2.064), (0.923, -1.841), (0.616, -1.571)],
        tone,
        UP,
        n=26,
    )
    for j in range(16):
        a = j * tau / 16
        v = radial(a)
        h.tube(
            [
                p + v * u + Y * y
                for u, y in [
                    (w * 1.086, -2.624),
                    (w * 1.011, -2.483),
                    (0.947, -1.841),
                    (0.619, -1.597),
                ]
            ],
            0.031,
            white,
            fillet,
            6,
        )
    h.turn(
        fillet,
        p,
        [(0.494, -1.812), (0.561, -1.631), (0.707, -1.563), (0.869, -1.419), (0.771, -1.364)],
        white,
        UP,
        25,
    )
    h.turn("BellMetal", p, [(0.754, -1.386), (0.626, -1.291)], dye, UP, 28)
    for j in range(9):
        a = j * tau / 9
        q = p + radial(a, 0.791) - Y * 1.507
        h.ball(q, (0.067, 0.097, 0.074), white, G, n=9, k=5)
    for d in [-1, 1]:
        side = V((d, 0, 0))
        if i in [1, 5, 7]:
            # Split spires, low on one flank.
            q = b + side * w * 0.993
            dy = 2.784 if d > 0 else 2.311
            h.turn(marble, q, [(0.467, 0.173), (0.361, 0.674), (0.319, dy)], pale, UP, n=9)
            crown(h, q + Y * dy, 0.464, 1.197, tone, 7)
        if i in [0, 3, 6]:
            # Hieratic bronze wings fan out from the gallery.
            for k in range(6):
                q = p + V((d * (w * 0.789 + 0.137 * k), -2.414 + 0.121 * k, 0.137))
                h.ball(
                    q,
                    (0.127, 0.827 - 0.049 * k, 0.176),
                    white if k % 2 == 0 else dye,
                    fillet if k % 2 == 0 else enamel,
                    Q(Z, -d * (0.184 + 0.136 * k)),
                    n=12,
                    k=7,
                )
        if i in [2, 4]:
            h.tube(
                [
                    p + V((d * (w + sin(a) * 0.271), -3.166 + a / pi * 1.991, 0.061))
                    for a in [pi * j / 17 for j in range(18)]
                ],
                0.137,
                white,
                fillet,
                n=9,
            )
            h.ball(p + V((d * w, -1.163, 0)), (0.187, 0.281, 0.187), dye, "BellMetal", n=12)
    # Small tile signs and fleurs on the outer parapet.
    for j in range(12):
        q = b + radial(tau * j / 12, w * 1.173) + Y * 0.534
        h.ball(q, (0.071, 0.123, 0.071), white, "Corona" if j % 3 == 0 else B, n=8, k=4)


def build():
    h = Model("District")
    for i, at in enumerate(dims["stations"]):
        chapel(h, i, at)
        insignia(i, dims["colors"][i])
    h.finish()
