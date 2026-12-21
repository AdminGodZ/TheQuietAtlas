"""Pitted ledges, lace fans, finger coral and fluorescent tube sponges."""

from math import sin, cos, tau, hypot, pi
from random import Random
from studio import Model, V, Y, Z, white, dims, between, scale
from octopus import out, enamel, sea, coral, stone
from coast import Shore, Rock

r = Random(256)
dyes = [0xDB1859, 0xFF6A3D, 0xFD5856, 0xBB4DD1, 0x39AAE6, 0x8427CB, 0xFFD42F]


def reef():
    h = Model("Reef")
    shore = Shore(
        h,
        Rock(
            [0x174B57, 0x273367, 0x216368, 0x25646F, 0x2B2670],
            [0x0A2342, 0x1D3F58, 0x1D314E],
            [0x2C7B4C, 0x325D64, 0x12665D, 0x338662],
        ),
        661,
    )
    for x, z, w, d, y in [
        (-0.137, -0.376, 6.987, 5.779, 2.453),
        (-2.326, 3.307, 1.717, 1.469, 1.804),
        (5.003, 1.986, 2.367, 1.861, 2.241),
        (-5.119, -4.196, 2.611, 2.034, 3.029),
        (-9.91, 2.13, 2.616, 2.766, 2.611),
        (-9.516, -0.737, 2.269, 2.431, 1.537),
        (10.538, -2.56, 2.97, 3.941, 2.347),
        (1.773, -7.128, 1.491, 1.473, 2.46),
        (8.377, 5.75, 1.74, 1.42, 1.978),
        (-9.973, 5.161, 1.317, 1.973, 1.541),
        (-5.941, 4.926, 1.493, 1.733, 1.047),
    ]:
        shore.mound(x, z, w, d, y, moss=0.713, exposed=False)
    for i, (x, y, z, a) in enumerate(dims["posts"]):
        for k in range(19):
            s = (k / 18 - 0.5) * 8.831
            p = V((x, -0.076, z)) + out(a + pi * 0.5) * s + out(a) * r.uniform(-1.51, 1.337)
            shore.block(p, (0.567, r.uniform(0.311, 0.623), 0.817), n=8, lichen=0.61)
        for d in [-1, 1]:
            t = V((x, 0, z)) + out(a + pi * 0.5) * 4.026 * d
            shore.mound(
                t.x, t.z, 0.673, 0.846, r.uniform(0.63, 1.326), ring=6, moss=0.446, exposed=False
            )
    for i in range(33):
        a = tau * i / 33
        shore.gravel(
            [
                (
                    r.uniform(9.49, 15.946) * sin(a),
                    r.uniform(6.418, 12.893) * cos(a),
                    r.uniform(0.136, 0.67),
                )
            ],
            count=6,
        )
    h.finish()


def sea_fan(h, p, size, colour, axis):
    def grow(start, a, l, w, d):
        u = axis * sin(a) + Y * cos(a)
        end = start + u * l + out(r.random() * tau) * size * 0.027
        side = axis * r.uniform(-0.11, 0.11) * l
        h.tube(
            [start, between(start, end, 0.47) + side, end],
            [w, w * 0.743, w * 0.617],
            colour,
            "Reeds",
            n=5,
        )
        if not d:
            h.ball(
                end,
                (w * 1.84, w * 1.73, w * 1.841),
                white,
                "PinkLight" if colour != coral else sea,
                n=6,
                k=4,
            )
            return
        grow(end, min(1.671, a + r.uniform(0.217, 0.754)), l * 0.769, w * 0.731, d - 1)
        grow(end, max(-1.671, a - r.uniform(0.217, 0.691)), l * 0.871, w * 0.694, d - 1)

    for a in [-0.721, 0, 0.721]:
        grow(p, a, 0.277 * size, 0.051 * size, 4)


def gardens():
    h = Model("Fan")
    for i, (x, y, z, w) in enumerate(
        [
            (-11.12, 1.54, 1.717, 3.577),
            (-10.74, 1.211, 3.314, 2.19),
            (-5.76, 0.51, 6.517, 1.427),
            (-8.23, 1.76, -2.367, 3.916),
            (7.371, 0.616, 5.914, 2.526),
            (9.037, 0.916, 5.539, 3.48),
            (11.47, 1.47, 0.147, 3.22),
            (11.146, 1.56, -4.471, 3.19),
            (1.961, 1.376, -6.92, 3.037),
            (-2.713, 0.314, -7.041, 2.827),
            (-13.616, 0.326, -6.141, 2.191),
            (13.416, 0.317, 5.113, 2.031),
            (1.203, 0.631, 6.167, 1.431),
        ]
    ):
        sea_fan(h, V((x, y, z)), w, r.choice(dyes), out(0.91 + i * 0.417))
    h.finish()
    h = Model("Chimney")
    for j in range(15):
        a = j * 2.399
        w = r.uniform(0.314, 0.557)
        p = V((9.93 + 1.368 * cos(a), 1.379, -2.673 + 1.723 * sin(a)))
        s = r.uniform(1.77, 4.537)
        q = p + out(j) * 0.473 + Y * s
        h.tube(
            [p, between(p, q, 0.3) + out(a) * 0.136, q],
            [w * 1.551, w * 0.931, w * 0.567],
            0x165774,
            stone,
            n=8,
        )
        h.ball(q, (w * 0.591, 0.16, w * 0.587), white, sea, n=8, k=4)
    h.finish()
    h = Model("Sponges")
    for j in range(181):
        a = r.random() * tau
        w = r.uniform(0.317, 1.497)
        p = V((sin(a) * r.uniform(7.131, 16.134), 0.067, cos(a) * r.uniform(5.619, 12.127)))
        if min(hypot(x - p.x, z - p.z) for x, _, z, _ in dims["posts"]) < 3.816:
            continue
        dye = r.choice(dyes)
        for k in range(9):
            u = out(k * 2.399 + a)
            frm = p + u * r.uniform(0.11, 0.641) * w
            end = frm + u * w * 0.217 + Y * w * r.uniform(0.374, 1.127)
            s = w * 0.117
            h.rod(frm, end, s * 0.731, dye, enamel, s, n=8)
            h.ball(end, (s * 0.837, s * 0.843, s * 0.839), scale(dye, 0.417), enamel, n=7, k=4)
            h.pipe(
                end + Y * s * 0.41,
                s,
                0.021,
                white if j % 4 == 0 else dye,
                "SunGlint" if j % 4 == 0 else enamel,
                Z.rotation_difference((end - frm).normalized()),
                n=7,
                k=4,
            )
    h.finish()


def build():
    reef()
    gardens()
