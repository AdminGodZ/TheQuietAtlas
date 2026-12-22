"""Colonnades, broken arches, mechanical bathysphere, and pearl shrine."""

from random import Random
from math import sin, cos, pi, tau, hypot
from wild import blend
from studio import Model, V, Q, UP, X, Y, Z, white, G, B, dims
from octopus import stone, enamel, gilt, sea, pearl, teal, blue, pale, out
from ornament import lantern

r = Random(3161)
sand = 0xFAE1A9
bronze = 0x705243


def col(h, p, w, H):
    for k in range(6):
        y = H * k / 6
        q = p + Y * y
        h.turn(
            stone,
            q,
            [
                (0.763 * w, 0.013),
                (0.876 * w, 0.081),
                (0.899 * w, H / 6 - 0.063),
                (0.813 * w, H / 6 - 0.004),
            ],
            r.choice([0x669D91, 0xB9CEAE, 0x96ACA6, sand]),
            UP,
            n=11,
            smooth=False,
        )
    for b in [0, H - 0.623]:
        for k in range(3):
            h.box(
                p + Y * (b + 0.136 + 0.173 * k),
                ((2.29 - 0.184 * k) * w, 0.19, (2.29 - 0.184 * k) * w),
                [pale, white, teal][k],
                [stone, B, enamel][k],
                0.033,
            )
    for j in range(7):
        a = tau * j / 7
        u = out(a)
        h.tube(
            [p + u * 0.836 * w + Y * H * (0.13 + 0.74 * k / 11) for k in range(12)],
            0.053 * w,
            white,
            gilt,
            n=5,
        )
        h.ball(p + u * 0.917 * w + Y * (H - 0.39), (0.117, 0.127, 0.107), white, G, n=7, k=5)


def arch(h, x, y, z, w, height, angle=0):
    p = V((x, y, z))
    q = Q(Y, angle)
    for d in [-1, 1]:
        col(h, p + q @ X * (w * d), 0.447 * w, height)
    for j in range(14):
        a = (j + 0.5) * pi / 14
        u = V((cos(a), sin(a), 0))
        b = p + Y * height + q @ u * w
        h.box(
            b,
            (0.719 * w, 0.223 * w, 0.612 * w),
            r.choice([pale, 0xAAC6A4, 0x7DAD99]),
            stone,
            0.033,
            q @ Q(Z, a),
        )
        for d in [-1, 1]:
            h.box(
                b + q @ Z * 0.331 * d * w,
                (0.213 * w, 0.166 * w, 0.083),
                teal if j % 2 else 0x24426D,
                enamel,
                0.013,
                q @ Q(Z, a),
            )
    for radius in [w * 0.68, w * 1.271]:
        h.tube(
            [
                p
                + Y * height
                + q @ V((radius * cos(k * pi / 26), radius * sin(k * pi / 26), w * 0.317))
                for k in range(27)
            ],
            0.041,
            white,
            gilt,
            n=7,
        )
    h.rod(p + Y * (height - 0.273), p + Y * (height + 0.697 * w), 0.027, white, B, n=6)
    lantern(h, p + Y * (height - 0.46), 0.269, "Pearl")


def city():
    h = Model("Pillars")
    p = V((-0.449, 0, -1.313))
    for j in range(8):
        a = j * tau / 8
        h.turn(
            stone,
            p,
            [(5.767 - j * 0.219, 1.913 + j * 0.293), (5.679 - j * 0.216, 2.29 + j * 0.292)],
            0x71978A,
            UP,
            n=20,
        )
    h.turn(
        enamel, p, [(3.87, 4.016), (4.21, 4.461), (4.187, 4.701), (3.187, 4.916)], blue, UP, n=28
    )
    for k in range(13):
        a = k * tau / 13
        q = p + out(a) * 3.761 + Y * 4.486
        col(h, q, 0.371, 3.271)
        t = q + out(a) * 0.23
        h.tube(
            [
                t + Y * 2.43 + out(a + pi / 2) * 0.774,
                t + Y * 2.994 + out(a) * 0.291,
                t + Y * 2.43 - out(a + pi / 2) * 0.774,
            ],
            0.071,
            white,
            gilt,
            n=7,
        )
        lantern(h, q + Y * 2.196 + out(a) * 0.521, 0.161, "Light")
    for y, w, c in [
        (7.584, 4.229, pale),
        (7.814, 4.624, teal),
        (8.024, 4.38, blue),
        (8.201, 4.166, pale),
    ]:
        h.turn(stone, p + Y * y, [(w * 0.916, -0.137), (w, 0.011), (w * 0.947, 0.173)], c, UP, n=31)
        h.pipe(p + Y * y, w, 0.047, white, gilt, UP, n=31)
    h.turn(stone, p + Y * 8.409, [(3.701, -0.17), (3.416, 0.134), (2.673, 0.716)], 0x47787F, UP, 29)
    for x, z, w, H, a in [
        (-9.74, -0.614, 1.486, 5.58, -1.07),
        (9.871, -0.133, 1.537, 5.913, 1.231),
        (-0.364, -6.98, 1.628, 6.373, pi),
        (0.316, 5.933, 1.017, 3.461, -0.033),
    ]:
        arch(h, x, 0.117, z, w, H, a)
    h.finish()
    h = Model("Steps")
    for i in range(8):
        a = tau * (i + 0.5) / 8
        d = out(a)
        u = out(a + pi / 2)
        for j in range(12):
            p = V((-0.41, 0.187 + j * 0.201, -1.371)) + d * (8.926 - 0.316 * j)
            h.box(
                p,
                (1.437, 0.293, 0.381),
                r.choice([pale, 0x839E87, 0xBAAC83]),
                stone,
                0.036,
                Q(Y, a),
            )
            for sign in [-1, 1]:
                h.box(
                    p + u * 0.801 * sign,
                    (0.267, 0.413, 0.351),
                    teal if j % 2 else pale,
                    stone,
                    0.036,
                    Q(Y, a),
                )
    for j in range(28):
        a = j * 2.399
        x = 10.771 * sin(a) - 0.419
        z = 6.791 * cos(a)
        if j in [8, 13] or min(hypot(x - i, z - k) for i, _, k, _ in dims["posts"]) < 4.16:
            continue
        col(h, V((x, 0, z)), r.uniform(0.227, 0.551), r.uniform(1.37, 5.246))
    h.finish()


def bathysphere():
    p = V(dims["airlock"])
    h = Model("Bell", p)
    h.ball((0, 0, 0), (1.743, 1.931, 1.653), 0xE1781B, "Enamel", n=28, k=21)
    for i in range(3):
        y = 0.414 * (i - 1)
        h.pipe((0, y, 0), 1.701 - 0.061 * abs(i - 1), 0.067, white, B, UP, n=31)
    for y in [-1.57, 1.54]:
        h.turn(gilt, (0, y, 0), [(1.041, -0.196), (1.166, 0.079), (0.861, 0.251)], white, UP, n=21)
    h.turn(B, (0, 1.743, 0), [(1, 0.061), (0.831, 0.171), (0.794, 0.323)], white, UP, n=22)
    h.pipe((0, 2.274, 0), 0.333, 0.111, white, B)
    for j in range(6):
        a = j * tau / 6
        q = out(a) * 1.571 + Y * 0.346
        if j != 5:
            h.ring(q, 0.584, 0.419, 0.296, white, gilt, Q(Y, a), n=23, lip=0.021)
            h.ball(
                q + out(a) * 0.116,
                (0.433, 0.427, 0.087),
                white,
                "Light" if j % 2 == 0 else sea,
                Q(Y, a),
                n=19,
                k=11,
            )
            for n in range(7):
                u = tau * n / 7
                h.ball(
                    q + out(a) * 0.157 + out(a + pi / 2) * 0.486 * cos(u) + Y * 0.485 * sin(u),
                    (0.039, 0.043, 0.047),
                    white,
                    G,
                    n=7,
                    k=4,
                )
        for k in range(4):
            h.ball(
                out(a + 0.52) * 1.683 + Y * (0.49 * k - 0.841),
                (0.059, 0.077, 0.086),
                white,
                B,
                n=6,
                k=4,
            )
        h.rod(out(a) * 0.961 - Y * 1.27, out(a) * 1.284 - Y * 2.84, 0.079, white, B, n=7)
    h.finish()
    h = Model("Prop")
    h.ball((0, 0, 0), (0.186, 0.186, 0.246), white, B)
    for j in range(4):
        a = j * pi / 2
        h.ball(
            (0.417 * cos(a), 0.417 * sin(a), 0),
            (0.379, 0.166, 0.081),
            white,
            gilt,
            Q(Z, a) @ Q(X, 0.481),
            16,
            8,
        )
    h.finish()


def shell():
    p = V((3.274, 2.836, 4.733))
    h = Model("Shell", p)
    h.turn(
        stone,
        (0, -0.841, 0.761),
        [(1.484, -2.151), (1.449, -0.331), (1.317, 0.031)],
        0x7BA6A1,
        UP,
        17,
    )
    h.ball((0, -0.391, 1.11), (1.451, 0.383, 1.219), 0x824A89, enamel, n=24, k=14)
    for k in range(13):
        a = (k - 6) * 0.214
        h.ball(
            (1.331 * sin(a), -0.257, 1.826 * cos(a)),
            (0.267, 0.227, 0.517),
            0xFA9F80,
            pearl,
            Q(Y, a),
            11,
            7,
        )
    h.ball((0, 0.441, 1.01), (0.669, 0.674, 0.683), white, pearl, n=29, k=16)
    h.finish()
    h = Model("Lid")
    # Scalloped lip, fluted mantle and nacre growth rings, hinged at the hinge line.
    points, tones, faces = [], [], []
    for j in range(32):
        t = j / 31
        for i in range(145):
            a = 1.391 * (i / 72 - 1)
            fold = 0.5 + 0.5 * cos(36 * a)
            r = (0.079 + 2.219 * t) * (1 + 0.047 * fold)
            z = -0.136 + 0.18 * fold * t + 0.13 * sin(t * pi) - 0.191 * abs(a / 1.391) ** 2
            points.append((r * sin(a) * 0.89, r * cos(a), z))
            tones.append(
                blend(0x823E89, 0xFFF3AF, 0.1 + 0.5 * fold + 0.32 * t + 0.091 * cos(41 * t))
            )
            u = len(points) - 1
            if i * j:
                faces.append((u - 146, u - 145, u, u - 1))
    h.part(enamel, points, faces, colors=tones, smooth=True)
    h.part(pearl, points, [f[::-1] for f in faces], colors=tones, smooth=True)
    h.tube(points[-145:], 0.029, white, gilt, 6)
    for i in range(1, 145, 9):
        h.tube(points[i::145], 0.015, white, pearl, 5)
    h.finish()


def build():
    city()
    bathysphere()
    shell()
