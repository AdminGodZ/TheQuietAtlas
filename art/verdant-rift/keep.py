"""The border chapel. All walls and dressings are cut in world metres."""

from math import sin, cos, pi, tau
from random import Random
from studio import Model, V, Q, Y, Z, B, I, white, UP, polar, dims

r = Random(56321)
stone = "Stone"
ink = 0x283342
night = 0x141627
ash = 0x514956
gloom = 0x313746
magic = "Verdigris"
bone = "Silver"
gilt = "Orichalcum"
black = "Basalt"


def extras(surface):
    surface(magic, 0x7EFF95, 0.08, 0.214, lit=0x21FF70)
    surface("Aurora", 0xADFFD7, 0.04, 0.256, lit=0x45FFB6)
    surface("Bile", 0xAADE42, 0.09, 0.224, lit=0x76FD0F)
    surface("Lantern", 0xFFD274, 0.091, 0.187, lit=0xFF9014)
    surface(gilt, 0xFFC56D, 0.717, 0.193)
    surface(bone, 0xC8F8FC, 0.419, 0.316)
    surface(black, 0xFFFFFF, 0.237, 0.294)
    surface("Remex", 0xFFFFFF, 0.037, 0.64)
    surface("Horn", 0xFFFFFF, 0.07, 0.455)
    surface("Dew", 0xFFFFFF, 0.06, 0.239)
    surface("Iris", 0xFFFFFF, 0.035, 0.13)
    surface("Emerald", 0xFFFFFF, 0.45, 0.159)
    surface("Spell", 0xFFFFFF, 0.257, 0.171, lit=0xFFFFFF)
    surface("Antler", 0xFFFFFF, 0.388, 0.268)
    surface("Ebon", 0xFFFFFF, 0.307, 0.237)
    surface("Feather", 0xFFFFFF, 0.093, 0.389)
    surface("Socket", 0xFFFFFF, 0.344, 0.256)


def cone(h, p, r, l, col=ink, m=stone, n=8, flute=True):
    h.turn(
        m,
        p,
        [
            (1.07 * r, 0),
            (1.117 * r, l * 0.03),
            (0.948 * r, l * 0.119),
            (0.679 * r, l * 0.238),
            (0.029 * r, l),
        ],
        col,
        UP,
        n,
        smooth=False,
    )
    if flute:
        # Folded slate shingles with an exposed gilt roll at the eaves.
        for j in range(1, 12):
            z = 0.059 + 0.066 * j
            a = (1.028 - 1.986 * (z - 0.061)) if z < 0.238 else (0.679 - 0.65 * (z - 0.238) / 0.762)
            rr = a * r
            h.turn(
                black,
                V(p) + Y * l * z,
                [(rr + 0.036, -0.032), (rr + 0.062, 0.017), (rr - 0.034, 0.086)],
                0x264559,
                UP,
                n,
                smooth=False,
            )
            if j in (1, 5, 9):
                h.pipe(V(p) + Y * l * z, rr + 0.044, 0.021, white, gilt, UP, n, k=4)
        for i in range(n):
            u = UP @ polar(r, tau * i / n)
            a = V(p) + u * 1.067
            b = V(p) + Y * l * 0.238 + 0.691 * u
            h.tube([a, b, V(p) + Y * l], [0.043 * r, 0.029 * r, 0.008 * r], white, gilt, 5)
    h.ball(V(p) + Y * l, (0.092 * r, 0.131 * r, 0.092 * r), white, gilt, n=7, k=4)
    h.rod(V(p) + Y * l, V(p) + Y * (l + 0.635 * r), 0.064 * r, white, gilt, 0.005, n=6)


def lancet(h, p, q, w, l, light="Lantern", rich=True):
    # Two centred arcs of a Gothic window, with a stone archivolt.
    a, b = w * 0.5, l - 0.866 * w
    at = lambda x, y, z=0: V(p) + q @ V((x, y, z))

    def side(j):
        ang = j * pi / 18
        return w * cos(ang) - a, b + w * sin(ang)

    outline = (
        [(-a, 0), (a, 0)]
        + [side(j) for j in range(7)]
        + [(-x, y) for x, y in (side(j) for j in range(5, -1, -1))]
    )
    h.part(light, [(x, y, 0.018) for x, y in outline], [tuple(range(len(outline)))], at=p, rot=q)
    trim = [at(x, y, 0.043) for x, y in outline]
    h.tube(trim + [trim[0]], w * 0.084, ash, stone, 6)
    h.tube([at(x, y, 0.105 * w + 0.057) for x, y in outline[1:]], w * 0.027, white, gilt, 5)
    h.box(at(0, -0.027, 0.041), (1.24 * w, 0.148 * w, 0.323 * w), gloom, stone, w * 0.021, q)
    h.rod(at(0, 0, 0.056), at(0, l * 0.893, 0.056), w * 0.028, m=I, n=6)
    for y in (0.326 * b, 0.679 * b, b):
        h.rod(at(-a, y, 0.046), at(a, y, 0.046), w * 0.026, m=I, n=5)
    if not rich:
        return
    for t in [-1, 1]:
        h.rod(at(0.244 * w * t, 0, 0.051), at(0.244 * w * t, b, 0.051), 0.022 * w, m=I, n=5)
        h.pipe(at(t * 0.238 * w, b - 0.084 * w, 0.052), w * 0.211, w * 0.029, white, I, q, 12, k=4)
    h.pipe(at(0, b + 0.348 * w, 0.076), w * 0.232, w * 0.048, white, gilt, q, 16, k=4)
    h.box(
        at(0, b + 0.346 * w, 0.086),
        (0.134 * w, 0.134 * w, 0.112 * w),
        white,
        "Wick",
        0.02,
        q @ Q(Z, pi / 4),
    )


def drum(h, x, z, low, radius, l, tall=True):
    at = V((x, low, z))
    section = Q(Y, pi / 8) @ UP
    h.turn(
        stone,
        at,
        [
            (radius * 1.148, 0),
            (radius * 1.143, 0.62),
            (radius * 1.031, 1.06),
            (radius, l - 0.76),
            (radius * 1.092, l - 0.24),
            (radius * 1.073, l),
        ],
        gloom,
        section,
        n=8,
        smooth=False,
    )
    for off in [1.08, l - 0.66, l - 0.011]:
        h.turn(
            black,
            at + Y * off,
            [
                (radius * 1.041, -0.12),
                (radius * 1.151, -0.031),
                (radius * 1.136, 0.21),
                (radius * 1.041, 0.238),
            ],
            night,
            section,
            n=8,
            smooth=False,
        )
        h.pipe(at + Y * (off + 0.117), radius * 1.144, 0.044, white, gilt, section, 8, k=5)
    if tall:
        for band in range(7):
            alt = 1.233 + (l - 2.133) * (band + 1) / 8
            h.ring(
                at + Y * alt,
                radius * (1.038 - 0.003 * band),
                radius * 0.952,
                0.044,
                0x797482,
                stone,
                section,
                n=8,
            )
        for alt in [1.43, l * 0.485, l * 0.485 + 0.311, l - 4.071, l - 4.416]:
            h.pipe(at + Y * alt, radius * 1.061, 0.064, white, B, section, n=8, k=6)
            h.pipe(at + Y * (alt + 0.147), radius * 1.016, 0.024, white, gilt, section, n=8, k=5)
    for i in range(8):
        q = Q(Y, tau * i / 8)
        f = q @ Z
        if l > 5:
            a = 0.74 if tall else 0.529
            lancet(
                h,
                at + Y * (l - 1.084 - a * 3.791) + f * (radius * 0.966),
                q,
                a * radius,
                3.687 * a,
                "Lantern" if i % 3 else magic,
                tall,
            )
        if l > 10:
            lancet(
                h,
                at + Y * 2.049 + f * (radius * 0.989),
                q,
                radius * 0.476,
                3.136,
                "Lantern" if i % 4 != 1 else "Onyx",
                False,
            )
        point = at + (Q(Y, pi / 8) @ f) * (radius * 1.04)
        h.rod(
            point + Y * 0.364,
            point + Y * (l - 0.314),
            0.211 * radius,
            ash,
            stone,
            0.114 * radius,
            6,
            False,
        )
        h.rod(
            point + Y * (l - 0.947),
            point + Y * (l + 0.119),
            0.183 * radius,
            white,
            B,
            0.183 * radius,
            6,
            False,
        )
        if tall:
            for alt in [2.16, 5.473, l - 4.515]:
                pt = point + Y * alt
                h.ring(pt, 0.371, 0.229, 0.118, white, B, UP, n=7)
                h.ring(pt + Y * 0.171, 0.339, 0.229, 0.077, white, gilt, UP, n=7)
                h.ball(pt + Y * 0.534, (0.261, 0.336, 0.261), ash, stone, n=7, k=4)
            cornice = at + f * (radius * 1.084) + Y * (l * 0.496)
            h.ring(cornice, 0.561, 0.484, 0.19, white, B, q, n=10)
            h.ring(cornice + f * 0.073, 0.433, 0.411, 0.151, white, gilt, q, n=5)
            h.box(cornice + f * 0.097, (0.283, 0.281, 0.176), white, magic, 0.037, q @ Q(Z, pi / 4))
            h.rod(
                point + Y * (l + 0.119),
                point + Y * (l + 0.886),
                0.157 * radius,
                ink,
                stone,
                0.031,
                5,
                False,
            )
            h.ball(point + Y * (l + 0.881), (0.075, 0.093, 0.075), white, magic, n=6, k=3)
    cone(h, at + Y * (l + 0.218), radius * 1.096, radius * (4.348 if tall else 2.942), night, black)


def towers():
    for s in [-1, 1]:
        h = Model("West" if s < 0 else "East")
        x = s * 10.431
        z = -2.433 + s * 1.691
        drum(h, x, z, 0.03, 1.856, 14.841 + s * 1.072)
        drum(h, x + s * 2.778, z + 0.171, 0.31, 0.901, 10.137 + s * 0.94, False)
        drum(h, x - s * 1.854, z - 1.921, 1.432, 0.978, 9.67 - s * 1.619, False)
        drum(h, x + s * 0.356, z + 2.401, 1.57, 1.007, 7.13 - s * 0.681, False)
        # Narrow arched flying buttresses.
        for i in range(4):
            q = Q(Y, pi * 0.5 * i + 0.176)
            at = lambda d, y: V((x, y, z)) + (q @ Z) * d
            h.box(at(3.087, 3.567), (0.661, 6.913, 0.794), gloom, stone, 0.085, q)
            h.box(at(3.087, 6.98), (0.781, 0.281, 0.983), ash, stone, 0.053, q)
            cone(h, at(3.087, 7.12), 0.341, 1.104, night, black, 6, False)
            h.beam(at(3.179, 5.342), at(1.671, 8.476), 0.482, 0.491, ash, stone, 0.042)
            h.beam(at(3.482, 5.41), at(1.71, 9.074), 0.257, 0.224, night, black, 0.017)
            h.rod(at(3.457, 5.712), at(1.681, 9.324), 0.051, white, gilt, n=6)
        h.finish()
    h = Model("Pinnacles")
    for s in [-1, 1]:
        for x, z, b, rad, l in [
            (4.971, -8.11, 1.214, 1.26, 8.941),
            (7.634, -8.571, 1.471, 0.777, 5.251),
            (11.917, 3.429, 1.571, 0.869, 6.411),
            (10.671, 7.457, 1.446, 1.031, 6.628),
        ]:
            drum(h, s * x, z, b, rad, l + r.uniform(-0.7, 0.7), False)
    h.finish()


def sanctuary():
    h = Model("Cloister")
    for i in range(-4, 5):
        x = i * 1.784
        height = 6.397 + 1.187 * cos(0.63 * i)
        h.box((x, height * 0.5, -6.154), (1.776, height, 2.781), gloom, stone, 0.054)
        h.box((x, height, -6.154), (1.823, 0.471, 3.193), ash, stone, 0.062)
        for s in [-1, 1]:
            q = Q(Y, 0 if s == 1 else pi)
            z = -6.154 + s * 1.401
            if i != 0:
                lancet(h, (x, 2.328, z), q, 1.21, height - 2.912, magic if i % 2 else "Lantern")
            for f in [-1, 1]:
                p = V((x + f * 0.803, 0, z))
                h.rod(p, p + Y * height, 0.174, ink, stone, 0.101, 7)
                h.rod(p + Y * (height - 0.864), p + Y * height, 0.167, white, B, 0.191, 6)
    h.finish()
    h = Model("Transept")
    # The rose window on the apse and its flanking arcades.
    for s in [-1, 1]:
        o = V((0, 7.124, -6.157 + s * 1.817))
        q = Q(Y, pi if s == -1 else 0)
        h.turn(black, o, [(3.179, -0.721), (3.251, -0.311), (3.169, 0)], night, q, 24, smooth=False)
        for radius, w, m in [
            (2.93, 0.101, B),
            (3.161, 0.081, gilt),
            (2.219, 0.037, gilt),
            (0.829, 0.094, I),
            (0.718, 0.032, gilt),
        ]:
            h.pipe(o, radius, w, white, m, q, 48)
        for i in range(14):
            a = i * tau / 14
            t = q @ Q(Z, a)
            p = o + t @ V((0, 1.923, 0.023))
            h.ball(p, (0.316, 1.106, 0.072), white, "Lantern" if i % 2 else magic, t, n=9, k=5)
            h.rod(o + t @ Y * 0.783, o + t @ Y * 2.91, 0.048, white, I, n=6)
            h.pipe(o + t @ V((0, 2.503, 0.09)), 0.289, 0.052, white, B, t, 12, k=4)
            h.ball(o + t @ V((0, 3.109, 0.085)), (0.063, 0.163, 0.075), white, "Wick", t, n=6, k=3)
        h.ball(o, (0.749, 0.749, 0.176), white, "Aurora", q, n=18)
        h.ball(o + s * 0.179 * Z, (0.433, 0.433, 0.137), night, "Onyx", q, n=12)
        for i in range(2):
            h.ring(
                o + s * (0.322 + i * 0.071) * Z,
                0.496,
                0.438,
                0.087,
                white,
                gilt,
                q @ Q(Z, i * pi / 3),
                n=3,
            )
    for i in range(8):
        h.box(
            (0, 1.284 + i * 0.174, -11.921 + i * 0.465),
            (6.143 - i * 0.204, 0.379, 0.51),
            ash if i % 2 else gloom,
            stone,
            0.041,
        )
        h.box(
            (0, 1.476 + i * 0.174, -12.113 + i * 0.465),
            (5.964 - i * 0.204, 0.036, 0.047),
            white,
            gilt,
        )
    for s in [-1, 1]:
        for j in range(4):
            p = V((s * (2.917 - 0.137 * j), 1.339 + 0.352 * j, -11.771 + j * 0.938))
            h.turn(
                stone,
                p,
                [(0.29, 0), (0.319, 0.24), (0.17, 0.49), (0.143, 1.131), (0.311, 1.304)],
                ink,
                UP,
                8,
                smooth=False,
            )
            h.ball(p + Y * 1.45, (0.167, 0.307, 0.164), white, "Lantern", n=7, k=5)
    h.finish()


def portal():
    h = Model("Shrine")
    o = V(dims["gate"])
    for j in range(38):
        a = tau * j / 38
        if j in [6, 10, 11, 14, 17]:
            continue
        d = tau / 38
        p = o + polar(r.uniform(0, 0.27) * max(0.02, sin(a)), a)
        extent = d * r.uniform(0.873, 0.981)
        h.ring(
            p,
            8.942,
            7.491,
            1.136,
            r.choice([ink, gloom, ash]),
            stone,
            n=4,
            lip=0.067,
            sweep=extent,
            start=a - 0.5 * extent,
        )
        for z in [-0.533, 0.534]:
            for radius, w, m in [(7.698, 0.155, gilt), (8.703, 0.186, B)]:
                h.ring(
                    p + z * Z,
                    radius,
                    radius - w,
                    0.229,
                    white,
                    m,
                    n=4,
                    lip=0.034,
                    sweep=extent,
                    start=a - 0.5 * extent,
                )
            q = p + polar(8.131, a, z * 1.079)
            h.box(q, (0.722, 0.722, 0.131), night, black, 0.03, Q(Z, a + pi / 4))
            h.ring(q + Z * z * 0.141, 0.422, 0.312, 0.087, white, gilt, Q(Z, a), 4, 0.023)
            h.box(q + Z * z * 0.218, (0.291, 0.291, 0.122), white, magic, 0.033, Q(Z, a + pi / 4))
        if j % 3 == 0:
            h.turn(
                black,
                o + polar(8.798, a),
                [(0.511, 0), (0.637, 0.171), (0.377, 0.476), (0.281, 0.64), (0.014, 1.92)],
                ink,
                Z.rotation_difference(polar(1, a)),
                7,
                smooth=False,
            )
    h.finish()
    # Each rune is a small open metal casting in its own rotating ring.
    for ring, (radius, count, width) in enumerate([(7.124, 42, 0.277), (5.946, 21, 0.171)]):
        h = Model("Halo" + str(ring))
        for rr in [radius - width * 1.37, radius + width * 1.37]:
            h.pipe((0, 0, 0), rr, 0.037 if ring == 0 else 0.023, white, magic, n=132, k=5)
        for j in range(count):
            a = tau * j / count
            p = polar(radius, a)
            q = Q(Z, a - pi / 2)
            at = lambda x, y: p + q @ V((x * width, y * width, 0.0))
            if j % 7 == 0:
                h.ring(p, width * 1.52, width * 1.18, 0.116, white, gilt, q, n=4, lip=0.011)
                h.ball(p, (width * 0.631, width * 0.931, 0.091), white, "Wick", q, n=6, k=4)
            else:
                glyph = (
                    [(-0.62, 0.547), (-0.62, -0.754), (0.603, 0.417), (0.603, -0.461)]
                    if j % 3 == 0
                    else [(-0.693, 0.867), (0.421, 0.213), (-0.389, -0.643)]
                )
                if j % 4 == 1:
                    glyph = [
                        (-0.773, 0.317),
                        (0, 0.944),
                        (0.746, 0.371),
                        (0, -0.831),
                        (-0.773, 0.317),
                    ]
                h.tube([at(x, y) for x, y in glyph], 0.086 * width, white, "Aurora", 5)
                if j % 3:
                    h.rod(at(0, -0.898), at(0, 0.899), 0.061 * width, white, magic, n=5)
            h.box(
                polar(radius, a + pi / count), (0.083, 0.083, 0.057), white, "Lantern", 0.012, Q(Z, a)
            )
        h.finish()
    h = Model("Minor")
    for i in range(2):
        h.ring((0, 0, 0.027 * i), 5.364, 5.313, 0.044, white, magic, Q(Z, i * pi / 5), 5, 0.01)
    for i in range(10):
        h.pipe(polar(5.318, i * tau / 10), 0.214, 0.031, white, "Aurora", n=12, k=4)
    h.finish()
    for j in range(3):
        h = Model("Ruin" + str(j))
        h.turn(
            stone,
            (0, 0, 0),
            [(0.19, -0.511), (0.472, -0.206), (0.56, 0.146), (0.46, 0.394), (0.194, 0.483)],
            [gloom, ink, ash][j],
            Q(Y, j - 0.613) @ UP,
            5 + j,
            smooth=False,
        )
        if j == 1:
            h.pipe((0, 0, 0), 0.544, 0.035, white, gilt, UP, 6, k=5)
        if j == 2:
            h.ring((0, 0, 0), 0.563, 0.421, 0.091, white, magic, UP, 7)
        h.finish()


def build():
    towers()
    sanctuary()
    portal()
