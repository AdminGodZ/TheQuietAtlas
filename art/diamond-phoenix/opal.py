"""Pearl terraces, wet fluted stone, opal cataracts and the sun chapel."""

from math import sin, cos, pi, tau
from random import Random
from studio import Model, V, Q, X, Y, Z, white, UP, scale, dims, bez, polar
from jeweller import (
    blue,
    night,
    opal,
    gold,
    edge,
    crystal,
    gem,
    frost,
    sun,
    pale,
    indigo,
    ice,
    rose,
    lilac,
    azure,
    silk,
    cut,
)
from ornament import lantern
from coast import Shore, Rock

r = Random(2917)
granite = "Stone"
snow = 0xEDEAFF
slate = 0x413F74
bed = 0x151936
lake = 0x2767A2
shell = 0xFEDCCA


def build():
    stone()
    lip()
    stairs()
    roots()
    palace()
    wheel()
    chimes()


def stone():
    h = Model("Fault")
    b = Shore(
        h,
        Rock(
            [slate, 0x364079, 0x22285B, 0x52417D, 0x215788],
            [bed, 0x152051, 0x272962],
            [pale, ice, snow, 0x9BA3EB],
        ),
        912,
    )
    # A broken amphitheatre round a sheltered pool. The high side is the
    # source of each waterfall, with a gap under the projecting lip.
    b.mound(0, -6.812, 9.277, 5.271, 1.218, ring=46, moss=0.646)
    b.mound(0, -10.431, 6.173, 5.813, 1.781, ring=36, moss=0.813)
    for s in [-1, 1]:
        b.mound(11.943 * s, -8.449, 4.914, 2.431, 3.675, ring=27, moss=0.861)
        b.mound(s * 18.331, -4.437, 2.04, 2.166, 2.767, ring=18)
        b.mound(s * 14.136, 7.429, 2.291, 2.37, 2.338, ring=24)
        b.mound(s * 11.28, 11.54, 2.913, 2.311, 1.597, ring=14)
        b.mound(s * 7.064, 13.93, 2.451, 2.177, 1.246, ring=16)
        b.mound(s * 8.297, -11.582, 2.443, 3.361, 2.367, ring=14)
        for j in range(24):
            a = pi * r.choice([r.uniform(0.123, 0.319), r.uniform(0.717, 0.987)])
            k = r.uniform(0.176, 0.781)
            b.block(
                (s * (14.436 + sin(a) * 4.373), 0.041, 1.081 + cos(a) * 9.476),
                (k * 1.297, k * 0.684, k),
                n=7,
                lichen=0.236,
            )
    b.mound(0.117, 8.09, 4.337, 5.172, 0.823, ring=21, moss=0.493)
    b.mound(0.114, 14.963, 3.497, 2.764, 0.634, ring=18, moss=0.719)
    b.gravel(
        [
            (17.63 * sin(i * 2.398), 16.162 * cos(i * 2.398), r.uniform(0.266, 0.77))
            for i in range(37)
            if abs(cos(i * 2.398)) > 0.392
        ],
        8,
    )
    for i, (x, v, y) in enumerate(h.verts):
        z = -v
        if abs(x) < 4.943:
            if z > 11.61:
                y = min(y, 0.071 + (18.731 - z) * 0.196)
            if z < -12.13:
                y = min(y, 0.164 + (18.293 + z) * 0.354)
        h.verts[i] = (x, v, y)
    h.finish()


def colonnade(h, p, w, l, tint=ice):
    h.turn(
        opal,
        p,
        [
            (w * 1.56, 0),
            (w * 1.534, 0.119 * l),
            (w * 1.11, 0.17 * l),
            (w * 0.944, 0.23 * l),
            (0.819 * w, 0.679 * l),
            (0.927 * w, 0.87 * l),
            (1.689 * w, 0.962 * l),
            (1.746 * w, l),
        ],
        tint,
        UP,
        n=12,
        smooth=False,
    )
    for y, m in [(0.174, 1.131), (0.236, 1.067), (0.839, 1.011), (0.937, 1.53), (0.981, 1.762)]:
        h.pipe(p + Y * (l * y), w * m, 0.067 * w, white, gold, UP, n=12, k=5)
    for j in range(6):
        q = Q(Y, j * tau / 6)
        h.rod(
            p + q @ Z * w + Y * (l * 0.274),
            p + q @ Z * (w * 0.83) + Y * (l * 0.821),
            0.044 * w,
            white,
            edge,
            n=5,
        )


def lip():
    h = Model("Pinnacle")
    for j, (x, y, z, w) in enumerate(dims["water"]):
        o = V((x, y, z))
        back = o - Z * 1.711
        # Cantilevered fountains of pearl, supported by the flanking needles.
        h.turn(
            granite,
            (x, 0, z - 2.467),
            [
                (w * 1.214, -0.717),
                (w * 1.074, y * 0.163),
                (w * 0.766, y - 0.991),
                (w * 0.97, y - 0.531),
            ],
            slate,
            UP,
            n=9,
            smooth=False,
        )
        h.box(back - Y * 0.587, (w * 2.73, 0.33, 3.681), indigo, opal, 0.094)
        h.box(back - Y * 0.413, (w * 2.537, 0.231, 3.661), white, gold, 0.046)
        h.box(back - Y * 0.261, (w * 2.521, 0.256, 3.543), snow, opal, 0.063)
        h.box(back - Y * 0.071, (w * 2.057, 0.096, 3.584), white, "Icefall", 0.021)
        for s in [-1, 1]:
            a = o + X * s * (w + 0.337)
            h.box(a - Z * 1.641, (0.413, 0.347, 3.572), slate, opal, 0.066)
            h.pipe(a + Y * 0.171, 0.219, 0.041, white, gold, UP, 12)
            cut(h, a + Y * 0.329, UP, (0.237, 0.239, 0.386), silk, crystal)
            b = a - Y * y - Z * 0.479
            colonnade(h, b, 0.351, y - 0.503, 0x9CA1EF)
            h.rod(b + Y * 0.351, b + Y * (y - 0.547), 0.237, white, blue, n=6)
        for i in range(7):
            p = back + V(((i - 3) * w * 0.318, 0.324, -1.583))
            h.turn(
                opal,
                p,
                [(0.213, -0.514), (0.324, -0.269), (0.204, 0.198), (0.157, 0.296)],
                snow,
                UP,
                8,
                smooth=False,
            )
            h.ball(p + Y * 0.297, (0.103, 0.146, 0.103), white, sun, n=7, k=4)
    h.finish()


def stairs():
    h = Model("Steps")
    for i in range(13):
        p = V((0, 0.111 + i * 0.096, 18.731 - 0.444 * i))
        width = 6.716 - 0.181 * i
        h.box(p, (width, 0.383, 0.543), pale if i % 2 else snow, opal, 0.047)
        h.box(p + Z * 0.246 + Y * 0.176, (width - 0.093, 0.041, 0.079), white, gold, 0.012)
        if i % 3 == 0:
            for s in [-1, 1]:
                a = p + X * (width * 0.5 - 0.11) * s
                colonnade(h, a, 0.18, 0.71, indigo)
                cut(h, a + Y * 0.877, UP, (0.148, 0.148, 0.264), [ice, azure, lilac], gem, 7)
    for s in [-1, 1]:
        for i in range(10):
            x = s * (6.813 + 7.593 * sin(0.137 * i))
            p = V((x, 0.67 + 0.117 * i, 13.217 - 6.683 * (1 - cos(0.143 * i))))
            q = Q(Y, s * (0.143 * i + 0.047))
            h.box(p, (1.426, 0.487, 1.636), r.choice([snow, lilac, ice]), opal, 0.071, q)
            h.box(p + Y * 0.187, (1.51, 0.091, 1.701), white, gold, 0.021, q)
            h.box(p + Y * 0.246, (1.477, 0.064, 1.619), snow, opal, 0.013, q)
            if i % 3:
                h.rod(p - Y * 1.961, p, 0.367, slate, granite, 0.476, n=8, smooth=False)
            if i in (3, 7, 9):
                a = p + q @ Z * 0.76
                colonnade(h, a, 0.21, 0.932, indigo)
                h.ball(a + Y * 1.094, (0.131, 0.221, 0.131), white, sun, n=8, k=5)
    h.finish()


def roots():
    h = Model("Saplings")
    for j, a in enumerate(dims["nests"]):
        p = V(a)
        o = V(dims["branch"])
        b = o + V((p.x * 0.279, -1.027, (p.z - o.z) * 0.417))
        angle = j * 2.398
        path = [b + Y * 0.014, b - Y * 0.497 - X * 0.137, b - X * 0.411 + Y * 0.376, o - Y * 0.947]
        h.tube(
            [bez(*path, i / 10) for i in range(11)],
            [0.461 - i * 0.009 for i in range(11)],
            r.choice([0x689ABC, slate, 0x4A5689]),
            opal,
            8,
        )
        if j % 2:
            continue
        a = b + V((sin(angle) * 1.474, -1.274, cos(angle) * 1.617))
        h.tube([b, b.lerp(a, 0.41) + Y * 0.34, a], [0.366, 0.421, 0.061], lilac, opal, n=8)
    # Pearl footings of the old tree.
    p = V((0, 0.557, 7.69))
    h.turn(
        opal,
        p,
        [(3.349, -0.276), (3.111, 0.349), (2.787, 0.664), (2.517, 0.811)],
        indigo,
        UP,
        16,
        smooth=False,
    )
    h.pipe(p + Y * 0.421, 3.147, 0.09, white, gold, UP, 16)
    h.finish()


def cupola(h, p, rise, radius, style):
    at = lambda t: p + Y * rise * t
    h.turn(
        opal,
        p,
        [
            (radius * m, rise * y)
            for m, y in [
                (1.197, 0),
                (1.196, 0.113),
                (0.99, 0.149),
                (0.96, 0.239),
                (0.911, 0.861),
                (1.142, 0.963),
                (1.147, 1),
            ]
        ],
        pale,
        UP,
        n=14,
        smooth=False,
    )
    for j in range(14):
        q = Q(Y, tau * j / 14)
        u = q @ Z
        anchor = p + u * radius
        # Recesses framed as elongated jewels.
        a = anchor + Y * (0.251 * rise)
        b = anchor + Y * (0.927 * rise)
        h.rod(a, b, radius * 0.166, white, frost if j % 3 == 1 else sun, n=7)
        h.pipe(a + u * 0.139 + Y * (0.47 * rise), radius * 0.143, 0.024, white, gold, q, 10, k=4)
        for k in range(3):
            h.rod(
                a + Y * (0.17 * rise * k),
                a + Y * (0.17 * rise * k) + u * 0.189,
                0.061,
                white,
                edge,
                n=5,
            )
        h.ball(a, (0.216 * radius,) * 3, white, gold, n=7, k=4)
        h.rod(a + u * radius * 0.17, b + u * radius * 0.17, radius * 0.017, white, gold, n=6)
        h.rod(
            a + (q @ X) * radius * 0.194,
            b + (q @ X) * radius * 0.194,
            radius * 0.049,
            white,
            gold,
            n=6,
        )
        h.ball(b, (0.217 * radius,) * 3, snow, opal, n=7, k=4)
    for j, c in [(0.153, 1.062), (0.24, 1.041), (0.837, 1.023), (0.946, 1.163)]:
        h.pipe(at(j), radius * c, 0.039 * radius, white, gold, UP, 28, k=6)
    for height in (0.28, 0.339, 0.586, 0.792, 0.896):
        h.pipe(at(height), radius * 1.151, 0.031, white, gold, UP, n=28, k=5)
    point = at(1)
    profile = [
        (1.439, -0.041),
        (1.441, 0.079),
        (1.223, 0.123),
        (1.086, 0.187),
        (1.18, 0.577),
        (0.926, 1.163),
        (0.447, 1.477),
        (0.214, 1.601),
        (0.046, 1.991),
    ]
    h.turn(
        crystal, point, [(w * radius, l * radius) for w, l in profile], style, UP, n=14, smooth=False
    )
    for i in range(14):
        a = i * tau / 14
        h.tube(
            [point + V((w * radius * sin(a), l * radius, w * radius * cos(a))) for w, l in profile],
            0.037 * radius,
            white,
            gold,
            5,
        )
    h.ring(
        point + Y * 0.063 * radius,
        1.473 * radius,
        1.32 * radius,
        0.089 * radius,
        white,
        gold,
        UP,
        n=28,
    )
    for j in range(3):
        h.pipe(
            point + Y * radius * (1.769 + j * 0.196),
            (0.241 - 0.076 * j) * radius,
            0.041 * radius,
            white,
            gold,
            UP,
            16,
            k=5,
        )
    cut(
        h,
        point + Y * 2.368 * radius,
        UP,
        (0.151 * radius, 0.151 * radius, 0.441 * radius),
        silk,
        gem,
        8,
    )


def palace():
    h = Model("Pavilion")
    o = V(dims["spindle"])
    for s in [-1, 1]:
        for i, (x, z, h0, r0) in enumerate(
            [
                (4.777, -9.374, 5.337, 1.271),
                (8.114, -7.867, 4.313, 0.761),
                (10.224, -9.386, 6.431, 0.861),
                (13.672, -9.791, 6.477, 1.141),
                (15.867, -7.677, 4.114, 0.667),
            ]
        ):
            cupola(h, V((x * s, 1.717, z)), h0, r0, [indigo, rose, azure, lilac, ice][i])
        for i in range(4):
            c = V(((4.136 + 1.421 * i) * s, 2.477, -11.866))
            colonnade(h, c, 0.347, 3.619)
            for j in range(3):
                a = c + Y * 0.761 + Y * j * 0.481
                h.pipe(a, 0.36, 0.038, white, gold, UP, n=12, k=5)
                h.pipe(a + Y * 0.074, 0.359, 0.022, white, edge, UP, n=12, k=5)
        h.box((6.199 * s, 6.231, -11.866), (5.636, 0.381, 1.161), pale, opal, 0.047)
        h.box((6.199 * s, 6.41, -11.866), (5.919, 0.139, 1.251), white, gold, 0.036)
    # A swept arch spans the rear staircase. The clear bore is wider
    # than the rotating sun wheel, including its longest star points.
    h.ring(o, 3.983, 3.086, 0.839, snow, opal, n=36, lip=0.087)
    for side in [-1, 1]:
        p = o + Z * 0.397 * side
        for v, w, m in [
            (3.129, 0.046, edge),
            (3.214, 0.067, gold),
            (3.782, 0.041, edge),
            (3.961, 0.061, gold),
        ]:
            h.pipe(p, v, w, white, m, n=56)
        for j in range(31):
            a = j * tau / 31
            h.box(p + polar(3.533, a), (0.489, 0.338, 0.176), slate, opal, 0.018, Q(Z, a))
            cut(
                h,
                p + polar(3.516, a, 0.087 * side),
                Q(Z, a),
                (0.187, 0.118, 0.147),
                [ice, pale, rose],
                crystal,
                6,
            )
    h.finish()
    h = Model("Shrine")
    for i in range(11):
        w = 7.517 - 0.217 * i
        p = o - Y * (o.y - 0.194 - 0.149 * i) + Z * (-5.077 + 0.381 * i)
        h.box(p, (w, 0.224, 0.547), pale if i % 2 else snow, opal, 0.031)
        h.box(p + Y * 0.106 - Z * 0.179, (w - 0.064, 0.071, 0.184), white, gold, 0.023)
    for s in [-1, 1]:
        for j in range(3):
            a = V((s * (4.451 - j * 0.417), 0.254 + 0.447 * j, -17.941 + 1.431 * j))
            colonnade(h, a, 0.343, 1.193, indigo)
            lantern(h, a + Y * 1.611, 0.378, sun)
        p = V((s * 4.337, 1.317, -11.669))
        colonnade(h, p, 0.724, 5.273)
        cut(h, p + Y * 5.944, UP, (0.433, 0.433, 0.961), silk, gem)
    # A crowned, single place beneath the rotating firmament.
    p = V((0, 2.068, -15.921))
    colonnade(h, p, 0.516, 0.717)
    h.turn(
        gold,
        p,
        [(0.511, 0.571), (0.671, 0.683), (0.877, 0.931), (0.922, 1.046)],
        white,
        UP,
        n=12,
        smooth=False,
    )
    for i in range(12):
        q = Q(Y, tau * i / 12)
        h.box(
            p + Y * 1.147 + q @ Z * 0.919, (0.29, 0.243, 0.29), white, gold, 0.026, q @ Q(Y, pi / 4)
        )
        cut(
            h,
            p + Y * 1.283 + q @ Z * 0.919,
            UP,
            (0.131, 0.131, 0.164),
            [rose, ice, 0xFFB44A],
            crystal,
            6,
        )
    h.ball(p + Y * 1.593, (0.427, 0.567, 0.461), 0xFFAD3D, "Enamel", n=16, k=12)
    h.ball(p + Y * 2.027 + Z * (-0.266), (0.384, 0.363, 0.394), 0xFFAD3D, "Enamel", n=17, k=9)
    h.rod(p + Y * 2.034 - Z * 0.567, p + Y * 1.945 - Z * 0.893, 0.137, white, gold, 0.008, n=8)
    for s in [-1, 1]:
        h.ball(
            p + X * s * 0.225 + Y * 2.041 - Z * 0.564, (0.069, 0.081, 0.061), white, night, n=8, k=5
        )
        h.ball(
            p + X * s * 0.417 + Y * 1.591, (0.194, 0.267, 0.543), 0xF09944, "Enamel", Q(X, -0.37), n=8
        )
    cut(h, p + Y * 2.413 - Z * 0.146, UP, (0.083, 0.081, 0.264), [0xFFB773, shell, rose], crystal, 7)
    h.finish()


def wheel():
    h = Model("Clock")
    h.ring((0, 0, 0), 2.907, 2.713, 0.264, white, gold, n=42)
    h.ring((0, 0, 0), 2.597, 2.536, 0.114, white, edge, n=42)
    h.ring((0, 0, 0), 0.674, 0.553, 0.289, white, gold, n=26)
    for i in range(12):
        t = tau * i / 12
        col = [0xFF792B, 0x12BEFA, 0xEF3EB1][i % 3]
        p = polar(2.631, t)
        h.tube(
            [
                polar(u, t - 0.307 * sin(u * 1.169), 0.0)
                for u in [0.617, 0.94, 1.137, 1.519, 1.891, 2.187, 2.696, 2.817]
            ],
            0.041,
            white,
            gold,
            n=7,
        )
        center = polar(1.947, t - 0.186)
        cut(h, center, Q(Z, t - 0.096), (0.487, 0.227, 0.34), [col, scale(col, 0.751)], crystal, n=9)
        h.ball(p, (0.107, 0.106, 0.159), white, sun if i % 2 else frost, n=6, k=4)
        h.rod(polar(2.846, t), polar(2.991, t), 0.06, white, gold, 0.026, n=6)
    cut(h, (0, 0, 0), Q(), (0.566, 0.566, 0.814), silk, gem, 12)
    h.finish()


def chimes():
    p = V(dims["chime"])
    h = Model("Belfry")
    h.rod(p + Z * 2.171, p - Z * 0.164, 0.147, white, gold, n=10)
    h.pipe(p, 0.227, 0.033, white, gold, n=18)
    h.finish()
    h = Model("Chime")
    h.tube([(0, -0.318, 0), (0.043, -0.48, 0), (0, -1.493, 0)], 0.024, white, gold, n=7)
    h.turn(
        gold,
        (0, 0, 0),
        [(0.379, -1.681), (0.368, -1.536), (0.246, -1.176), (0.121, -1.071)],
        white,
        UP,
        n=14,
    )
    cut(h, (0, -1.734, 0), UP, (0.209, 0.209, 0.386), silk, gem, 7)
    h.finish()
