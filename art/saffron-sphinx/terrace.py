"""City terraces with separate travelling viaducts. Metres, Y upward."""

from math import sin, pi, tau, atan2, log2
from random import Random
from fauna import vane
from studio import V, Q, Y, Z, UP, G, B, white, Model, dims
from guardian import blue, lapis, slate, river, stone, faience, gold, carved, ochre, pale, flat

r = Random(31332)
earth = [0xB87846, 0xCF9453, 0xC37B37, 0xCA8441, 0xDA9450]


def terrace(h, i, at):
    first = len(h.verts)
    radius = dims["radius"]
    n = 8 if i % 4 == 0 else 12
    height = at[1] + 0.37
    tone = r.choice(earth)
    if i in [19, 20]:
        height = 0.971
    profile = [
        (1.1, -height),
        (0.989, -height + 0.337),
        (0.917, -0.672),
        (1.026, -0.592),
        (1.1, -0.47),
        (1.12, -0.394),
    ]
    h.turn(stone, (0, 0, 0), profile, tone, UP, n=n, smooth=False)
    for j in range(5):
        w = 1.084 + 0.149 * j / 4
        y = -0.397 + 0.061 * j
        h.turn(
            [stone, gold, faience, stone, gold][j],
            (0, 0, 0),
            [(w, y - 0.043), (w + 0.023, y + 0.033)],
            [pale, white, lapis, carved, white][j],
            UP,
            n=32,
        )
    # Flat machined rim. Keep all writing below the toes.
    h.turn(
        stone,
        (0, 0, 0),
        [(1.211, -0.141), (radius, -0.096), (radius, -0.039), (radius - 0.03, -0.014)],
        pale,
        UP,
        38,
    )
    h.ring((0, -0.014, 0), 1.207, 0.984, 0.028, white, gold, UP, n=44)
    h.ring((0, -0.006, 0), 1.146, 1.028, 0.017, blue if i % 2 else river, faience, UP, n=44)
    h.turn(
        stone,
        (0, 0, 0),
        [(0.979, -0.091), (0.989, 0)],
        0xDDA459 if i not in dims["shrines"] else 0xF6C365,
        UP,
        n=39,
    )
    h.pipe((0, -0.011, 0), 0.813, 0.016, white, B, UP, n=31)
    for j in range(12):
        u = flat(j * tau / 12)
        h.ball(u * 1.09 - Y * 0.007, (0.051, 0.016, 0.051), white, G, n=7, k=4)
    for j in range(3):
        h.ball(
            (0.184 * (j - 1), -0.031, 0.194 + 0.063 * (j != 1)),
            (0.079, 0.039, 0.123),
            0x8F4D26,
            faience,
            n=9,
            k=5,
        )
    h.ball((0, -0.06, -0.106), (0.327, 0.067, 0.246), 0x8F4D26, faience, n=14, k=6)
    if height > 2:
        for j in range(n):
            a = (j + 0.5) * tau / n
            f = flat(a)
            q = Q(Y, a)
            h.box(
                f * 0.951 - Y * ((height + 0.413) * 0.5),
                (0.123, height - 0.929, 0.109),
                r.choice(earth),
                stone,
                0.021,
                q,
            )
            for yy in [-0.77, -1.164, 1.26 - height]:
                h.box(
                    f * 1.001 + Y * yy,
                    (0.141, 0.194, 0.074),
                    white if yy == -0.77 else river,
                    gold if yy == -0.77 else faience,
                    0.021,
                    q @ Q(Z, 0.671),
                )
        for j in range(3):
            w = 1.034 + 0.037 * j
            h.ring(
                (0, -height + 0.863 - 0.099 * j, 0),
                w,
                w - 0.082,
                0.083,
                r.choice(earth) if j != 1 else lapis,
                stone if j != 1 else faience,
                UP,
                n=12,
            )
    x0, y0, z0 = at
    h.verts[first:] = [(x + x0, z - z0, y + y0) for x, z, y in h.verts[first:]]


def sign(h, index, y, span):
    dye = dims["colors"][index]

    def cord(ps, w):
        h.tube([V((a * span, y, b * span)) for a, b in ps], w * span, dye, "Enamel", 6)

    # A different outline for each family. No colour matching is required.
    if index == 0:
        h.pipe((0, y, 0), span * 0.338, span * 0.086, dye, "Enamel", UP, n=14)
        for j in range(8):
            t = flat(j * tau / 8)
            h.rod(
                t * span * 0.536 + Y * y, t * span * 0.832 + Y * y, 0.067 * span, dye, "Enamel", n=6
            )
    elif index == 1:
        for j in [-0.346, 0.352]:
            cord([(k / 8, 0.242 * sin(k * pi / 6) + j) for k in range(-7, 8)], 0.116)
    elif index == 2:
        cord([(0, -0.867), (0.677, 0), (0, 0.867), (-0.677, 0), (0, -0.867)], 0.131)
    elif index == 3:
        h.pipe(
            (0, y, 0),
            span * 0.657,
            span * 0.166,
            dye,
            "Enamel",
            UP,
            n=18,
            sweep=1.39 * pi,
            start=-0.37 * pi,
        )
        h.ball((span * 0.414, y, 0), (0.206 * span, 0.059, 0.206 * span), dye, "Enamel")
    else:
        for j in range(-1, 2):
            cord([(0, 0.731), (j * 0.391, 0.021), (j * 0.631, -0.717)], 0.127)


def bridge(i, d):
    radius = dims["radius"]
    p, q = [V(dims["points"][j]) for j in (d["a"], d["b"])]
    axis = q - p
    length = (axis - Y * axis.y).length - 2 * (radius + 0.046)
    w = dims["deck"]
    h = Model("Bridge" + str(i), (p + q) * 0.5, Q(Y, atan2(axis.x, axis.z)))
    symbol = d["gate"] or d["switch"]
    hue = dims["colors"][int(log2(symbol))] if symbol else pale
    h.box((0, -0.211, 0), (2 * w, 0.311, length), r.choice(earth), stone, 0.038)
    h.box(
        (0, -0.07, 0),
        (2 * w - 0.07, 0.123, length - 0.031),
        slate if symbol else carved,
        faience if symbol else stone,
        0.019,
    )
    for s in [-1, 1]:
        h.box((w * s, -0.183, 0), (0.082, 0.307, length - 0.091), lapis, faience, 0.023)
        h.box((w * s, -0.027, 0), (0.11, 0.081, length - 0.071), white, gold, 0.017)
        h.box(((w + 0.053) * s, -0.174, 0), (0.032, 0.123, length - 0.134), hue, "Enamel", 0.007)
        if symbol:
            h.box(
                ((w - 0.104) * s, -0.013, 0), (0.067, 0.041, length - 0.057), hue, "Enamel", 0.006
            )
        n = int(length / 0.336)
        for j in range(n):
            h.ball(
                ((w + 0.056) * s, -0.172, length * ((j + 0.5) / n - 0.5)),
                (0.042, 0.066, 0.052),
                white,
                B,
                n=7,
                k=4,
            )
        if d["switch"]:
            for k in range(2):
                h.box(
                    (0, -0.014, s * (0.5 * length - 0.273 + 0.106 * k)),
                    (0.816, 0.041, 0.069),
                    white,
                    "Amber",
                    0.006,
                )
        elif d["gate"]:
            for k in [-1, 0, 1]:
                h.box(
                    (0.194 * k, -0.024, s * (0.5 * length - 0.181)),
                    (0.116, 0.044, 0.116),
                    white,
                    B,
                    0.01,
                    Q(Y, 0.785),
                )
    if symbol:
        before = len(h.verts)
        sign(h, int(log2(symbol)), -0.043, 0.413)
        h.verts[before:] = [(x, z, 0.224 * (y + 0.043) - 0.002) for x, z, y in h.verts[before:]]
    else:
        for j in range(10):
            h.box(
                (0, -0.016, length * ((j + 0.5) / 10 - 0.5)), (0.868, 0.044, 0.031), white, B, 0.004
            )
    # Shear keeps both ends plumb as they slide between the tower faces.
    h.verts = [(x, z, y - z * axis.y / length) for x, z, y in h.verts]
    h.finish()


def portal():
    h = Model("Arch", (0, 1.356, -3.51))
    for d in [-1, 1]:
        p = V((d * 2.449, 0, 11.247))
        h.box(p - Y * 0.817, (1.137, 1.727, 1.241), ochre, stone, 0.087)
        for j in range(12):
            w = 0.927 - 0.019 * j
            q = p + Y * (0.438 * j + 0.208)
            h.box(q, (w, 0.444, w * 1.17), r.choice(earth), stone, 0.057)
            h.box(
                q + Z * (w * 0.581),
                (0.176, 0.243, 0.064),
                lapis if j % 2 else river,
                faience,
                0.036,
                Q(Z, pi / 4),
            )
        for w, y in [(1.026, 1.41), (1.036, 2.581), (0.926, 4.066), (0.973, 5.043)]:
            h.box(p + Y * y, (w, 0.14, w * 1.236), white, gold, 0.031)
        h.turn(
            gold,
            p + Y * 5.3,
            [(0.637, -0.13), (0.644, 0.1), (0.016, 1.191)],
            white,
            UP,
            4,
            start=0.786,
            smooth=False,
        )
    h.box((0, 4.674, 11.234), (4.917, 0.763, 0.492), lapis, faience, 0.083)
    for y in [4.306, 5.036]:
        h.box((0, y, 11.249), (4.964, 0.111, 0.631), white, gold, 0.024)
    for j in range(4):
        p = V(((j - 1.5) * 0.636, 4.679, 11.533))
        h.ring(p, 0.283, 0.231, 0.137, white, gold, n=23)
        h.ball(p, (0.223, 0.226, 0.066), slate, faience)
    h.finish()


def beetle():
    h = Model("Scarab")
    h.ball((0, 0, 0), (0.279, 0.426, 0.227), white, gold, n=21, k=13)
    h.ball((0, 0.323, 0), (0.219, 0.191, 0.203), lapis, faience, n=17, k=9)
    for d in [-1, 1]:
        h.ball(
            (0.106 * d, -0.031, 0.161),
            (0.116, 0.317, 0.107),
            river,
            faience,
            Q(Z, -0.083 * d),
            n=16,
            k=10,
        )
        for j in range(9):
            tip = V((d * (0.787 + 0.022 * j), 0.622 - 0.124 * j, 0.01))
            vane(
                h,
                (d * 0.187, 0.216 - j * 0.037, 0),
                (0.473 * d, 0.461 - 0.123 * j, 0.166),
                tip,
                Z,
                0.078,
                lapis if j % 2 else river,
                tip=white,
                mat=faience,
                n=7,
            )
            h.tube(
                [(0.182 * d, 0.192 - j * 0.036, 0.067), tip * 0.63 + Z * 0.101, tip],
                [0.009, 0.015, 0.007],
                white,
                gold,
                5,
            )
        h.ball((0.148 * d, 0.361, 0.147), (0.042,) * 3, white, gold, n=9)
    h.ball((0, 0.571, 0), (0.213, 0.214, 0.216), white, "Amber")
    h.finish()


def build():
    # All 21 anchors share one draw per material. Walkway hit targets
    # retain the local coordinates of the unbatched terrace.
    h = Model("Terraces")
    for i, at in enumerate(dims["points"]):
        terrace(h, i, at)
    h.finish()
    for i, d in enumerate(dims["roads"]):
        bridge(i, d)
    portal()
    beetle()
