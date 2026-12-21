"""Mother-of-pearl cradles on the living boughs of the summit tree."""

from math import pi, sin, cos, tau
from random import Random
from studio import Model, V, Q, X, Y, Z, white, bez, dims, UP
from ornament import leaf
from jeweller import (
    gold,
    edge,
    night,
    opal,
    blue,
    ice,
    pale,
    azure,
    lilac,
    indigo,
    cut,
    plume,
    sun,
    crystal,
)

r = Random(3537)


def hatchling():
    h = Model("Swallow")
    # The feet occupy the small, flat cup inside each nest.
    for s in [-1, 1]:
        h.rod((s * 0.194, 0.044, 0.041), (s * 0.186, 0.359, 0.014), 0.064, 0xE48639, "Satin", n=7)
        for j in [-1, 1]:
            h.ball(
                (s * 0.204 + j * 0.059, 0.062, 0.144),
                (0.067, 0.045, 0.174),
                0xFAA753,
                "Satin",
                Q(Y, j * 0.213),
                n=6,
                k=4,
            )
    h.ball((0, 0.559, -0.124), (0.557, 0.543, 0.739), 0xF2E5ED, "Bird", Q(X, -0.172), n=16, k=11)
    h.ball((0, 0.511, 0.103), (0.468, 0.462, 0.531), 0xFFEFC3, "Satin", n=21, k=14)
    h.ball((0, 1.039, 0.227), (0.556, 0.546, 0.523), white, "Bird", n=18, k=12)
    for s in [-1, 1]:
        p = V((s * 0.321, 1.113, 0.621))
        q = Q(Y, 0.514 * s)
        h.ball(p, (0.131, 0.161, 0.077), 0x1A1634, "Satin", q, n=12, k=7)
        h.ball(p + q @ V((-0.044, 0.047, 0.067)), (0.036, 0.044, 0.03), white, "Satin", n=7, k=4)
        h.ball(p + q @ V((0.048, -0.083, 0.052)), (0.022, 0.022, 0.017), 0xBBC9FF, "Satin", n=6, k=4)
        h.ball((s * 0.431, 0.939, 0.517), (0.104, 0.054, 0.073), 0xF39778, "Satin", q, n=8, k=5)
    # A tiny rose-cut browstone echoes the jewel on the parent.
    h.ring((0, 1.356, 0.627), 0.117, 0.083, 0.057, 0xFFC755, "Satin", Q(X, -0.47), 4)
    cut(
        h,
        (0, 1.361, 0.647),
        Q(X, -0.471),
        (0.078, 0.103, 0.077),
        [0xADFBFF, 0xFFFFFF, 0xFEF0CC],
        "Satin",
        6,
    )
    h.tube(
        [(0, 1.001, 0.611), (0, 0.972, 0.796), (0, 0.902, 0.943), (0, 0.819, 0.968)],
        [0.164, 0.137, 0.073, 0.017],
        0xFFAC3D,
        "Satin",
        8,
    )
    for i in range(-2, 3):
        q = Q(Y, -i * 0.179) @ Q(X, 0.416 + 0.113 * cos(i * 1.778))
        p = (i * 0.122, 0.698, -0.811)
        h.ball(p, (0.148, 0.08, 0.537 - 0.063 * abs(i)), 0.937 - 0.073 * abs(i), "Bird", q, n=8, k=5)
        h.ball(
            V(p) + q @ V((0, 0, -0.419 + 0.054 * abs(i))),
            (0.119, 0.075, 0.146),
            0xFEE2AC,
            "Satin",
            q,
            n=7,
            k=4,
        )
    h.finish()
    h = Model("Vane")
    h.ball((0.123, -0.126, -0.041), (0.189, 0.316, 0.541), 0.801, "Bird", Q(X, -0.38), n=11, k=7)
    for j in range(5):
        q = Q(Z, 0.31) @ Q(X, -0.524 + 0.193 * j)
        p = V((0.177 + 0.04 * j, -0.322 + 0.113 * j, -0.249))
        h.ball(p, (0.124, 0.169, 0.521), 0.741 + 0.061 * j, "Bird", q, n=8, k=6)
        h.rod(
            p - q @ Z * 0.377 + X * 0.093,
            p + q @ Z * 0.353 + X * 0.093,
            0.019,
            0xFFCF74,
            "Satin",
            0.006,
            n=5,
        )
        h.ball(p - q @ Z * 0.426, (0.071, 0.11, 0.143), 0xFFE1A1, "Satin", q, n=7, k=4)
    h.finish()
    for k in range(1, 4):
        h = Model("Tuft" + str(k))
        for i in range(k):
            x = i - 0.5 * (k - 1)
            p = V((0.157 * x, 1.444, 0.153))
            tip = p + V((0.229 * x, 0.513 - 0.152 * abs(x), -0.455))
            h.tube(
                [p, p + Y * 0.24, p.lerp(tip, 0.76) + Y * 0.069, tip],
                [0.083, 0.117, 0.106, 0.008],
                0.932,
                "Bird",
                7,
            )
            cut(
                h, tip, Q(X, -0.316), (0.09, 0.133, 0.097), [0xFFDE83, 0xFFAB2C, 0xFFEAC9], "Satin", 6
            )
        h.finish()


def boughs():
    h = Model("Trellis")
    origin = V(dims["branch"])
    for j, pt in enumerate(dims["nests"]):
        p = V(pt)
        end = p - Y * 0.467
        # Each of five crown trusses forks out toward its own level.
        start = origin + V((p.x * 0.279, -1.027, (p.z - origin.z) * 0.717))
        a = start.lerp(end, 0.437) - Y * 0.27 + X * (0.467 * sin(2.37 * j))
        b = V((p.x - 0.313 * sin(j * 1.631), end.y - 1.657, p.z - 0.731))
        path = [bez(start, a, b, end, i / 12) for i in range(13)]
        h.tube(
            path,
            [0.421 - 0.198 * sin(i * pi / 12) - i * 0.007 for i in range(13)],
            r.choice([0x4979A1, 0x7F75AB, 0xB396A5, 0xB3C3ED]),
            opal,
            n=9,
        )
        for i in range(2):
            h.tube(
                [
                    q + 0.317 * V((cos(t * 0.481 + pi * i), 0, sin(t * 0.481 + pi * i)))
                    for t, q in enumerate(path)
                ],
                0.04,
                white,
                gold if i else edge,
                6,
            )
        for k in range(4):
            a = path[6 + k]
            f = V((sin(j * 1.571 + k * 2.827), 0.073, cos(j * 1.571 + k * 2.827)))
            leaf(
                h,
                a,
                f,
                r.uniform(0.417, 1.072),
                r.uniform(0.163, 0.267),
                r.choice([lilac, azure, indigo, pale]),
                opal,
            )
        h.turn(
            blue,
            p,
            [
                (0.211, -0.939),
                (0.314, -0.713),
                (0.771, -0.448),
                (0.989, -0.297),
                (1.109, -0.117),
                (1.077, -0.039),
                (0.731, -0.017),
            ],
            white,
            UP,
            16,
        )
        for radius, y, w, m in [
            (1.083, -0.127, 0.068, gold),
            (0.966, -0.286, 0.048, edge),
            (0.721, -0.063, 0.057, gold),
            (0.344, -0.714, 0.083, gold),
        ]:
            h.pipe(p + Y * y, radius, w, white, m, UP, n=20, k=5)
        for i in range(8):
            q = Q(Y, tau * i / 8)
            a = p + q @ V((0, -0.193, 1.012))
            h.ball(
                a,
                (0.207, 0.139, 0.183),
                0xE4C1FA if i % 3 else ice,
                crystal,
                q @ Q(X, 0.516),
                n=6,
                k=4,
            )
            h.tube(
                [a, p + q @ V((0, -0.434, 0.856)), p - Y * 0.827],
                [0.064, 0.047, 0.021],
                white,
                gold,
                n=4,
            )
        # Polished open centre and the line of the cup.
        h.turn(night, p, [(0.769, -0.051), (0.74, 0.0)], white, UP, 22)
        h.ring(p - Y * 0.014, 0.537, 0.497, 0.053, white, edge, UP, n=14)
        if j == dims["cradle"]:
            for i in range(12):
                q = Q(Y, tau * i / 12)
                a = p + q @ Z * 1.147 - Y * 0.117
                h.box(a, (0.396, 0.211, 0.387), white, gold, 0.053, q @ Q(Y, pi / 4))
                cut(
                    h,
                    a + Y * 0.111,
                    UP,
                    (0.161, 0.161, 0.17),
                    [0xFF8726, 0xFFC739, 0xFFEB63],
                    crystal,
                    6,
                )
                h.rod(a - Y * 0.491, a, 0.046, white, gold, n=6)
                h.ball(a - Y * 0.524, (0.083, 0.156, 0.093), white, sun, n=6, k=4)
    h.finish()


def history():
    for i in range(2):
        h = Model("Recall" + str(i))
        s = 1 if i else -1
        q = Q(X, -1.031)
        h.turn(
            blue,
            (0, 0, 0),
            [(0.747, -0.61), (1.179, -0.277), (1.237, -0.083), (1.133, 0.046)],
            white,
            q,
            n=16,
        )
        h.pipe(q @ Z * 0.011, 1.177, 0.083, white, gold, q, 32)
        h.pipe(q @ Z * 0.057, 1.013, 0.026, white, edge, q, 26)
        pt = lambda x, y, z: q @ V((x * s, y, z))
        # An arrow fletched with a diamond plume, on a tilted dial.
        path = [
            pt(0.726 * cos(a), 0.696 * sin(a) - 0.061, 0.148)
            for a in [3.441 - i * 2.416 / 21 for i in range(22)]
        ]
        h.tube(path, [0.051 + i * 0.0031 for i in range(22)], white, "Shine", n=8)
        h.rod(path[-4], pt(0.837, 0.347, 0.146), 0.276, white, "Shine", 0.021, n=7)
        plume(
            h,
            [
                pt(-0.814, -0.286, 0.122),
                pt(0.091, -0.161, 0.182),
                pt(0.411, 0.091, 0.247),
                pt(0.577, -0.671, 0.142),
            ],
            0.296,
            ice,
            q @ Z,
            k=9,
            trim=True,
            veins=4,
            metal=gold,
        )
        h.finish()
    h = Model("Landing")
    for name in ["undo", "redo"]:
        a = V(dims[name])
        h.turn(
            opal,
            a,
            [
                (1.376, -3.241),
                (1.259, -2.021),
                (0.691, -1.661),
                (0.557, -1.071),
                (0.717, -0.611),
                (0.486, -0.209),
            ],
            indigo,
            UP,
            n=10,
            smooth=False,
        )
        for y, s in [(-1.733, 0.819), (-1.491, 0.697), (-0.614, 0.773)]:
            h.pipe(a + Y * y, s, 0.067, white, gold, UP, n=10, k=6)
    h.finish()


def build():
    boughs()
    hatchling()
    history()
