"""A trio of ballast chambers and the two pressure gauges of each lifting rig."""

from math import pi
from studio import Model, V, X, Y, Z, UP, Q, white, B, G, dims
from octopus import gilt, teal, blue, stone, enamel, pearl, out


def balance():
    h = Model("Beam")
    w = dims["cast"]["span"]
    for sign in [-1, 1]:
        h.rod((0.391 * sign, 0, 0), (w * sign, 0, 0), 0.187, white, gilt, n=12)
        for k in range(5):
            q = V(((0.799 + 0.104 * k) * sign, 0, 0))
            h.pipe(q, 0.186, 0.033, white, B, Q(Y, pi / 2), n=12, k=5)
        q = X * sign * w
        for d in [-1, 1]:
            h.ball(q + X * d * 0.829, (0.079, 0.186, 0.186), white, gilt, n=9, k=7)
    for j in [-1, 0, 1]:
        p = V((w * j, 0, 0))
        h.ball(p, (0.778, 0.776, 0.783), 0x113553, "Ballast", n=26, k=14)
        for s in [-1, 1]:
            h.turn(B, p + Y * s * 0.617, [(0.409, -0.074), (0.539, 0), (0.439, 0.073)], white, UP, 18)
            h.pipe(p + Z * s * 0.539, 0.567, 0.047, white, gilt, n=24, k=5)
            h.pipe(p + Y * s * 0.211, 0.761, 0.046, blue, enamel, UP, n=25, k=5)
            for i in range(8):
                a = i * pi / 4
                h.ball(p + out(a) * 0.486 + Y * s * 0.609, (0.039, 0.059, 0.039), white, G, n=7, k=4)
        h.turn(
            gilt,
            p + Y * 0.657,
            [(0.416, -0.121), (0.341, 0.024), (0.171, 0.133), (0.127, 0.219)],
            white,
            UP,
            n=16,
        )
        h.pipe(p + Y * 0.911, 0.137, 0.033, white, B, n=12, k=5)
    h.finish()


def hydraulic():
    h = Model("Piston")
    h.turn(
        enamel,
        (0, 0, 0),
        [(0.177, 0.017), (0.277, 0.143), (0.313, 0.197), (0.309, 0.449), (0.316, 0.513)],
        blue,
        UP,
        n=17,
    )
    for y in [0.134, 0.413]:
        h.ring((0, y, 0), 0.351, 0.261, 0.074, white, B, UP, n=13)
    h.finish()
    for j, (x, y, z, a) in enumerate(dims["posts"]):
        h = Model("Rails" + str(j))
        p = V((0, -y, 0))
        h.box(p + Y * 0.069, (7.776, 0.466, 1.716), 0x467578, stone, 0.126)
        h.box(p + Y * 0.337, (7.49, 0.179, 1.551), blue, enamel, 0.047)
        for d in [-1, 1]:
            q = p + V((d * 3.517, 0.26, 0))
            h.turn(
                gilt,
                q,
                [(0.493, -0.237), (0.64, 0.234), (0.433, 0.446), (0.318, 0.763)],
                white,
                UP,
                n=13,
            )
            # The needle travels alongside a ruled staff, with a separate mark.
            h.rod(q + Y * 0.691, (q.x, 2.589, 0), 0.161, teal, enamel, n=11)
            for f in [-1, 1]:
                h.rod(
                    q + Y * 0.671 + X * 0.163 * f, (q.x + 0.163 * f, 2.677, 0), 0.024, white, G, n=7
                )
            for k in range(1, 54):
                step = dims["cast"]["unit"] * 9.81 / (2 * dims["cast"]["stiffness"])
                s = V((q.x, (dims["cast"]["rest"] - k) * step, 0.163))
                h.rod(
                    s - X * 0.03,
                    s + X * d * (0.249 if k % 5 == 0 else 0.137),
                    0.012,
                    white,
                    gilt,
                    n=5,
                )
            top = V((q.x, 2.631, 0))
            h.turn(
                gilt,
                top,
                [(0.17, -0.187), (0.383, 0.071), (0.331, 0.183), (0.171, 0.226)],
                white,
                UP,
                16,
            )
            h.ball(top + Y * 0.391, (0.211, 0.31, 0.211), white, pearl, n=12)
            for k in range(8):
                h.ball(
                    top + out(k * pi / 4) * 0.313 + Y * 0.113,
                    (0.041, 0.057, 0.041),
                    white,
                    G,
                    n=7,
                    k=4,
                )
            q = p + V((d * 1.746, 0.513, 0))
            h.box(q, (1.12, 0.179, 0.549), 0x395763, enamel, 0.037)
            for k in [-1, 1]:
                h.rod(
                    q + V((-0.431, 0.126, k * 0.253)),
                    q + V((0.431, 0.126, k * 0.253)),
                    0.041,
                    white,
                    gilt,
                    n=8,
                )
        h.turn(B, p, [(0.409, 0.31), (0.571, 0.471), (0.426, 0.611), (0.349, 0.78)], white, UP, 19)
        h.finish()
    h = Model("Marker")
    h.ring((0, 0, 0), 0.42, 0.217, 0.171, white, gilt, UP, n=23)
    for s in [-1, 1]:
        q = V((0.346 * s, 0, 0.169))
        h.box(q, (0.241, 0.223, 0.271), white, "SunGlint", 0.016, Q(Z, pi / 4))
    h.finish()


def build():
    balance()
    hydraulic()
