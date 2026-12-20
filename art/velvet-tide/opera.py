"""The fly house, patinated copper shell roof, flanking cupolas and sun canopy."""

from math import pi, tau, sin, cos, sqrt
from random import Random
from mathutils import Quaternion as Q, Vector as V
from studio import Model, white, B, G, I, C, TIM, UP, X, Y, Z, polar
from joinery import (
    P,
    N,
    L,
    J,
    marine,
    teal,
    claret,
    wine,
    black,
    green,
    scroll,
    star,
    feather,
    baluster,
    column,
    relief,
)


def cupola(side):
    name = "CupolaR" if side > 0 else "CupolaL"
    h = Model(name, (6.489 * side, 0, 1.486))

    def collar(r, y, m=B, t=0.098):
        h.ring((0, y, 0), r, r - 0.144, t, white, m, UP, n=24, lip=0.016)

    # The lower drum is a gallery with lacquer panels and incised brass ribs.
    h.turn(
        P,
        (0, 0, 0),
        [(1.037, 1.456), (1.056, 1.646), (0.911, 1.809), (0.899, 4.131), (0.944, 4.359)],
        teal,
        UP,
        n=12,
        smooth=False,
    )
    for y, r, m in (
        (1.614, 1.091, B),
        (1.804, 0.981, G),
        (2.079, 0.904, B),
        (3.934, 0.92, I),
        (4.139, 0.966, G),
        (4.379, 1.111, B),
    ):
        collar(r, y, m)
    for j in range(12):
        a = j * tau / 12 + pi / 12
        q = Q(Y, a)
        p = q @ Z
        h.box(p * 0.883 + 2.979 * Y, (0.387, 1.697, 0.037), marine, P, 0.013, q)
        h.box(p * 0.914 + 2.981 * Y, (0.346, 1.557, 0.039), claret, P, 0.013, q)
        for s in (-1, 1):
            h.box(
                p * 0.944 + 2.986 * Y + q @ X * (0.138 * s), (0.013, 1.429, 0.009), white, G, 0.003, q
            )
            h.bolt(p * 0.95 + Y * (2.984 + s * 0.717), 0.023, G, q)
        relief(
            h,
            [(-0.104, 0), (0, 0.576), (0.104, 0), (0, -0.576)],
            0.016,
            0.018,
            white,
            B,
            p * 0.933 + Y * 3,
            q,
        )
        star(h, p * 0.957 + Y * 3, 0.113, white, G, 8, 0, q)
        h.rod(
            p * 0.941 + Y * 1.947 + q @ X * 0.225,
            p * 0.941 + Y * 4.056 + q @ X * 0.225,
            0.033,
            white,
            B,
            n=7,
        )
    # Moorish lantern with an open belfry on the starboard side.
    h.turn(
        J,
        (0, 0, 0),
        [(0.838, 4.009), (1.201, 4.373), (1.183, 4.527), (0.939, 4.693), (0.886, 4.849)],
        rot=UP,
        n=24,
    )
    collar(1.228, 4.467, G)
    for i in range(8):
        a = tau * i / 8
        q = Q(Y, a)
        p = q @ Z
        column(h, q @ V((0.348, 4.806, 0.836)), 0.082, 1.978)
        if side < 0 or 1 < i < 7:
            h.box(p * 0.812 + Y * 5.668, (0.641, 1.615, 0.051), white, N, 0.006, q)
            for j in (-1, 0, 1):
                h.box(
                    p * 0.851 + Y * 5.624 + q @ X * (0.164 * j),
                    (0.119, 1.353 - 0.151 * abs(j), 0.021),
                    0.921,
                    L,
                    0.004,
                    q,
                )
            for y in (5.039, 5.631, 6.109):
                h.box(p * 0.873 + Y * y, (0.567, 0.023, 0.026), white, B, 0.004, q)
        path = [
            q @ V((0.33 * cos(t * pi / 14), 6.131 + 0.384 * sin(t * pi / 14), 0.872))
            for t in range(15)
        ]
        h.tube(path, 0.054, white, B, n=7)
        h.ball(q @ V((0, 6.581, 0.91)), (0.059, 0.084, 0.059), white, G, q, n=8, k=5)
    h.turn(
        P,
        (0, 0, 0),
        [(0.894, 6.539), (1.165, 6.752), (1.139, 6.891), (0.94, 7.011)],
        claret,
        UP,
        n=24,
    )
    for y in (6.728, 6.826):
        collar(1.185, y, G, 0.036)
    for j in range(24):
        p = Q(Y, j * tau / 24) @ V((0, 6.773, 1.164))
        h.ball(p, (0.039, 0.039, 0.039), white, L, n=7, k=4)
    # Hammered onion roof with meridional ribs and a double collar.
    profile = [
        (1.038, 6.952),
        (1.289, 7.093),
        (1.318, 7.167),
        (1.102, 7.302),
        (0.937, 7.405),
        (0.96, 7.56),
        (1.021, 7.713),
        (0.977, 7.957),
        (0.881, 8.103),
        (0.706, 8.273),
        (0.464, 8.491),
        (0.289, 8.654),
        (0.172, 8.87),
        (0.114, 9.08),
    ]
    h.turn(J, (0, 0, 0), profile, rot=UP, n=36)
    for j in range(12):
        a = tau * j / 12
        h.tube(
            [((r + 0.011) * cos(a), y, (r + 0.011) * sin(a)) for r, y in profile], 0.024, white, B, 6
        )
        h.ball((1.23 * cos(a), 7.001, 1.23 * sin(a)), (0.046, 0.112, 0.046), white, G, n=7, k=5)
    for y, r in ((7.148, 1.325), (7.376, 0.992), (8.894, 0.159), (9.071, 0.131)):
        h.pipe((0, y, 0), r, 0.033, white, G, UP, n=36)
    h.turn(
        B,
        (0, 9.032, 0),
        [(0.146, 0), (0.229, 0.039), (0.138, 0.102), (0.108, 0.171), (0.039, 0.923)],
        rot=UP,
        n=13,
    )
    h.ball((0, 9.321, 0), (0.175, 0.175, 0.175), white, G, n=14, k=9)
    h.ball((0, 9.968, 0), (0.063, 0.089, 0.062), white, G, n=9, k=5)
    h.finish()


def cornice(x):
    return 6.779 + 0.911 * (1 - (x / 6.26) ** 2)


def marquee():
    h = Model("Marquee")
    # The arch is extruded along the bent lintel. End returns meet the towers.
    n = 68
    for delta, thick, z, d, m, c in (
        (0.352, 0.751, 2.458, 0.527, P, marine),
        (0.407, 0.411, 2.763, 0.126, P, claret),
    ):
        vs = []
        fs = []
        for j in range(n + 1):
            x = 12.48 * (j / n - 0.5)
            y = cornice(x) + delta
            vs.extend(
                (x, y + b * thick, z + a * d)
                for b, a in ((-0.5, -0.5), (-0.5, 0.5), (0.5, 0.5), (0.5, -0.5))
            )
            if j:
                for k in range(4):
                    l = 4 * j + k
                    r = 4 * j + (k + 1) % 4
                    fs.append((l - 4, l, r, r - 4))
        fs.extend([(0, 1, 2, 3), tuple(reversed(range(n * 4, n * 4 + 4)))])
        h.part(m, vs, fs, c)
    for dy, r, mat, z in (
        (-0.018, 0.072, B, 2.723),
        (0.071, 0.023, G, 2.773),
        (0.173, 0.046, G, 2.817),
        (0.632, 0.048, B, 2.808),
        (0.753, 0.094, B, 2.687),
        (0.831, 0.031, G, 2.702),
    ):
        xs = [(i / n - 0.5) * 12.49 for i in range(n + 1)]
        h.tube([(x, cornice(x) + dy, z) for x in xs], r, white, mat, n=7)
    for j in range(41):
        x = 0.29 * (j - 20)
        h.ball((x, cornice(x) + 0.117, 2.792), (0.046, 0.046, 0.042), white, L, n=8, k=5)
    for s in (-1, 1):
        for j in range(6):
            x = s * (1.341 + 0.718 * j)
            y = cornice(x) + 0.394
            a = V((x, y, 2.842))
            star(h, a, 0.164, white, G, 8, pi / 4)
            h.ball(a + Z * 0.034, (0.047, 0.047, 0.037), white, L, n=7, k=5)
            scroll(
                h,
                [
                    a + V((0.081 * s, 0.007, 0)),
                    a + V((0.297 * s, 0.336, 0)),
                    a + V((0.343 * s, -0.284, 0)),
                    a + V((0.553 * s, -0.081, 0)),
                ],
                0.016,
                white,
                G,
            )
        # Carved peacock wings spread out from the sun's outer rim.
        for j in range(8):
            l = 1.44 + (7 - j) * 0.187
            p = V((s * (1.012 + j * 0.217), 8.14 - j * 0.029, 2.668 - j * 0.01))
            feather(h, p, s * l, 0.615 + 0.111 * j, 0.112, white, B)
            feather(h, p + Z * 0.058, s * l * 0.914, 0.542 + 0.111 * j, 0.079, white, J)
            scroll(
                h,
                [
                    p + Z * 0.071,
                    p + V((0.71 * s, 0.218, 0.071)),
                    p + V((1.192 * s, 0.357 + 0.126 * j, 0.071)),
                    p + V((s * l, 0.616 + 0.111 * j, 0.071)),
                ],
                0.017,
                white,
                G,
                10,
            )
        for j in range(4):
            x = (4.652 + j * 0.324) * s
            h.turn(
                B,
                (x, cornice(x) + 0.718, 2.314),
                [(0.126, 0), (0.155, 0.077), (0.068, 0.222), (0.023, 0.557 + j * 0.087)],
                rot=UP,
                n=11,
            )
    h.finish()


def sun():
    h = Model("SunMask", (0, 8.306, 2.945))
    h.turn(
        J,
        (0, 0, 0),
        [(1.079, -0.243), (1.153, -0.086), (1.174, 0.049), (1.037, 0.139)],
        rot=None,
        n=58,
    )
    for i in range(29):
        a = -0.438 + (pi + 0.876) * i / 28
        length = 1.271 + (0.663 if i % 2 == 0 else 0.217) * (0.786 + 0.214 * sin(a))
        q = Q(Z, a)
        relief(
            h,
            [(0.752, -0.154), (1.232, -0.076), (length, 0), (1.232, 0.076), (0.752, 0.154)],
            -0.028,
            0.063,
            white,
            B,
            rot=q,
        )
        relief(
            h,
            [(1.117, -0.071), (1.236, -0.04), (length - 0.042, 0), (1.114, 0.037)],
            0.001,
            0.039,
            white,
            G,
            rot=q,
        )
        if i % 2 == 1:
            h.ball(polar(length, a, -0.027), (0.065, 0.065, 0.067), white, L, n=8, k=5)
    for r, z, w, m in ((1.11, 0.109, 0.061, B), (0.963, 0.177, 0.047, G), (0.907, 0.158, 0.043, I)):
        h.pipe((0, 0, z), r, w, white, m, n=58)
    for i in range(36):
        a = i * tau / 36
        h.ball(polar(1.039, a, 0.166), (0.029, 0.029, 0.024), white, G, n=7, k=5)
    # A repoussé face with a soft brow, a long nose and closed smiling eyes.
    h.ball((0, 0, 0.156), (0.908, 0.902, 0.367), 0xFFDFA1, B, n=62, k=34)

    def pos(x, y, depth=0):
        return V(
            (x, y, 0.162 + 0.367 * sqrt(max(0, 1 - (x / 0.908) ** 2 - (y / 0.902) ** 2)) + depth)
        )

    for sign in (-1, 1):

        def arc(y0, depth, r, tint, m, tilt=0):
            h.tube(
                [
                    pos(
                        sign * (0.181 + 0.447 * k / 20),
                        y0 + depth * sin(k * pi / 20) + tilt * k / 20,
                        0.024,
                    )
                    for k in range(21)
                ],
                [r * (0.221 + 0.787 * sin(k * pi / 20) ** 0.4) for k in range(21)],
                tint,
                m,
                n=7,
            )

        arc(0.17, 0.057, 0.032, 0.733, B, 0.09)
        arc(0.038, -0.083, 0.027, black, C, 0.009)
        arc(0.081, -0.083, 0.038, white, G, 0.008)
        for j in range(4):
            x = 0.411 + 0.061 * j
            h.rod(
                pos(sign * x, -0.043 + j * 0.012, 0.019),
                pos(sign * (x + 0.047), -0.106 + j * 0.018, 0.039),
                0.009,
                black,
                C,
                0.003,
                n=5,
            )
        h.ball(
            pos(sign * 0.534, -0.253), (0.141, 0.079, 0.026), 0.739, B, Q(Y, 0.29 * sign), n=14, k=7
        )
        star(h, pos(sign * 0.512, -0.244, 0.034), 0.047, white, G, 4, pi / 4)
    h.tube(
        [
            pos(0, 0.155),
            pos(0, 0.051, 0.039),
            pos(0, -0.136, 0.051),
            pos(0, -0.191, 0.077),
            pos(0, -0.219, 0.02),
        ],
        [0.036, 0.057, 0.072, 0.099, 0.054],
        white,
        B,
        n=14,
    )
    h.tube(
        [pos(x * 0.028, -0.417 + 0.118 * (x / 11) ** 2, 0.021) for x in range(-11, 12)],
        0.018,
        black,
        C,
        n=6,
    )
    h.tube(
        [pos(x * 0.026, -0.461 + 0.092 * (x / 9) ** 2, 0.022) for x in range(-9, 10)],
        0.029,
        white,
        G,
        n=7,
    )
    star(h, pos(0, 0.423, 0.037), 0.189, white, G, 8)
    h.ball(pos(0, 0.421, 0.078), (0.052, 0.052, 0.044), white, L)
    h.finish()


def ribvault():
    h = Model("Crown")
    # Curved standing seams over the boarded fly tower.
    n = 42

    def surface(x, t, out=0):
        crown = max(0, 1 - abs(x / 6.07) ** 2)
        return (
            x,
            7.028 + 0.686 * crown + (0.957 + 1.111 * crown + out) * cos(t),
            -0.121 + (3.069 + out) * sin(t),
        )

    vs = []
    fs = []
    uv = []
    shade = []
    for j in range(n + 1):
        x = (j / n - 0.5) * 11.934
        for i in range(28):
            a = (i / 27 - 0.5) * pi
            vs.append(surface(x, a))
            shade.append(0.879 + 0.051 * sin(14 * x) + 0.041 * sin(i * 4.367))
            uv.append((x * 0.36, 0.661 * a))
            if j * i:
                k = len(vs) - 1
                fs.append((k - 29, k - 28, k, k - 1))
    h.part(J, vs, fs, colors=shade, smooth=True, uv=uv)
    for j in range(23):
        x = (j / 22 - 0.5) * 11.93
        path = [surface(x, (i / 28 - 0.5) * pi, 0.031) for i in range(29)]
        h.tube(path, 0.042, white, B if j % 5 == 1 else J, 7)
        for side in (-1, 1):
            h.ball(surface(x, side * 1.491, 0.017), (0.083, 0.094, 0.084), white, B, n=9, k=6)
    for a in (-1.546, -1.379, -0.889, 0, 0.889, 1.379, 1.546):
        h.tube(
            [surface((i / 32 - 0.5) * 11.948, a, 0.061) for i in range(33)],
            0.049 if abs(a) < 1.41 else 0.091,
            white,
            B if abs(a) < 1 else J,
            8,
        )
    for s in (-1, 1):
        x = s * 5.966
        pts = [(x, 7.033, -0.13)] + [surface(x, (i / 24 - 0.5) * pi) for i in range(25)]
        h.part(P, pts, [(0, i, i + 1) if s > 0 else (0, i + 1, i) for i in range(1, 25)], wine)
        h.tube(pts[1:], 0.074, white, G, n=7)
    h.finish()


def house():
    h = Model("Playhouse")
    # Two-sided stage wall carries a painted sky on one face and brass rigging on the other.
    h.box((0, 4.611, -0.072), (11.796, 5.386, 0.188), marine, P, 0.022)
    h.box((0, 1.775, 0.29), (11.8, 0.457, 3.131), 0.716, TIM, 0.026)
    for s in [-1, 1]:
        x = 5.867 * s
        h.box((x, 4.396, -0.28), (0.224, 5.944, 4.182), teal, P, 0.03)
        for i in range(15):
            h.box(
                (s * 5.983, 4.287, -2.57 + i * 0.29),
                (0.029, 5.638, 0.282),
                teal if i % 3 else green,
                P,
                0.006,
            )
        for y in (1.525, 1.771, 2.327, 4.666, 5.196, 6.879, 7.166):
            h.box((s * 6.061, y, -0.465), (0.143, 0.092, 4.574), white, B, 0.016)
        for z in (-2.679, -1.446, -0.204):
            column(h, (s * 6.129, 1.584, z), 0.123, 3.629)
            column(h, (s * 6.027, 5.24, z), 0.105, 1.87)
        column(h, (s * 5.564, 1.925, 2.394), 0.219, 4.943)
        for j in range(3):
            h.box((s * 5.78, 4.366, 2.101 + j * 0.287), (0.244, 4.966, 0.204), claret, P, 0.019)
        for k in range(4):
            y = k * 1.164 + 2.639
            h.ball((s * 5.502, y, 2.699), (0.106, 0.106, 0.109), white, L, n=12, k=7)
            h.pipe((s * 5.502, y, 2.713), 0.119, 0.023, white, B, n=15)
    # Catwalk over the storage wall.
    for j in range(10):
        h.box(
            (0, 5.257, -0.27 - 0.321 * j),
            (11.821, 0.156, 0.312),
            rng.uniform(0.607, 0.851),
            TIM,
            0.014,
        )
    h.box((0, 6.173, -0.168), (11.781, 2.074, 0.137), wine, P)
    h.box((0, 7.091, -1.468), (12.091, 0.349, 3.348), marine, P)
    h.box((0, 7.174, -3.12), (12.187, 0.121, 0.176), white, G)
    for j in range(-4, 5):
        x = j * 1.41
        column(h, (x, 5.291, -2.847), 0.101, 1.744)
        a = V((x, 6.826, -0.422))
        h.rod(a, a - 2.42 * Z, 0.06, white, B)
        for k in (-1, 0, 1):
            h.box(
                (x + k * 0.284, 5.979, -0.259),
                (0.242, 1.105, 0.044),
                0x532220 if j % 3 else teal,
                P,
                0.012,
            )
    baluster(h, (-5.639, 5.363, -3.021), (5.639, 5.363, -3.021), 33, 0.706)
    h.finish()


rng = Random(1212)


def build():
    house()
    cupola(-1)
    cupola(1)
    ribvault()
    marquee()
    sun()
