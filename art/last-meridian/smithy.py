"""The hourglass, goldsmith's shop and swivel-mounted lens."""

from math import tau, pi
from studio import Model, X, Y, Z, Q, V, UP, white, B, I, G, dims
from ornament import lantern
from academy import arcade, crown, fillet, enamel, marble, royal, pale, peacock, wine, coral, radial
from avenues import stone


def hourglass():
    p = V(dims["glass"])
    h = Model("Pier")
    q = p - Y * 2.147
    stone(h, q, 2.131, q.y - 0.736)
    h.turn(enamel, q, [(1.861, 0), (1.763, 0.174), (1.513, 0.291), (1.486, 0.544)], royal, UP, n=21)
    h.pipe(q + Y * 0.496, 1.427, 0.058, white, G, UP, n=23)
    for d in [-1, 1]:
        h.rod(p + X * 1.39 * d - Y * 1.74, p + X * 1.39 * d + Y * 0.116, 0.087, white, B, n=11)
        h.ball(p + X * 1.39 * d, (0.161, 0.196, 0.179), white, fillet, n=13)
        h.rod(p + X * 1.39 * d, p + X * 1.123 * d, 0.061, white, B)
        h.ball(p + X * 1.39 * d + Y * 0.198, (0.086, 0.16, 0.087), white, "Aether")
        for k in range(6):
            s = p + X * 1.391 * d - Y * (0.481 + 0.137 * k)
            h.pipe(s, 0.081, 0.029, white, G, UP, n=9)
    # The counterclockwise arrow is cut into the fixed back ring.
    h.pipe(p - Z * 0.943, 1.483, 0.091, white, fillet, n=44, sweep=pi * 1.619, start=-pi * 0.716)
    h.pipe(p - Z * 0.834, 1.487, 0.036, white, "Corona", n=44, sweep=pi * 1.619, start=-pi * 0.716)
    s = p + V((-1.417, 0.417, -0.804))
    for d in [-1, 1]:
        h.rod(s, s + V((d * 0.291, 0.429, 0)), 0.071, white, G, n=8)
    h.finish()
    h = Model("Glass")
    for d in [-1, 1]:
        h.turn(
            B,
            (0, 0, 0),
            [(0.803, 1.062 * d - 0.086), (0.853, 1.062 * d), (0.783, 1.062 * d + 0.093)],
            white,
            UP,
            n=27,
        )
        h.pipe((0, 1.113 * d, 0), 0.817, 0.037, white, G, UP, n=29)
    h.turn(
        "Glass",
        (0, 0, 0),
        [
            (0.616, -0.971),
            (0.666, -0.789),
            (0.587, -0.586),
            (0.093, -0.083),
            (0.089, 0.076),
            (0.59, 0.571),
            (0.669, 0.783),
            (0.583, 0.971),
        ],
        white,
        UP,
        n=32,
    )
    for j in range(4):
        a = (j + 0.5) * pi / 2
        h.rod(radial(a, 0.761) - Y, radial(a, 0.761) + Y, 0.041, white, fillet, n=8)
    h.finish()


def shop():
    p = V(dims["forge"])
    h = Model("Forge")
    stone(h, p, 3.197, 3.136)
    q = p - Z * 0.713
    h.box(q + Y * 1.291, (3.973, 2.637, 2.871), pale, marble, 0.116)
    for d in [-1, 1]:
        w = q + X * d * 1.96
        h.box(w + Y * 1.426, (0.189, 1.886, 1.957), royal, enamel, 0.021)
        h.box(w + Y * 1.436 + X * 0.061 * d, (0.166, 1.483, 1.736), white, "Light", 0.011)
        for k in [-1, 0, 1]:
            h.box(
                w + X * 0.147 * d + Y * 1.356 + Z * 0.517 * k, (0.076, 1.714, 0.053), white, B, 0.012
            )
        w = q + X * d * 1.013 + Z * 1.424
        h.box(w + Y * 1.416, (1.443, 1.918, 0.136), wine, enamel, 0.056)
        h.box(w + Y * 1.41 + Z * 0.07, (1.214, 1.646, 0.061), white, "Light", 0.019)
        for y in [0.703, 1.493, 1.963]:
            h.box(w + Y * y + Z * 0.13, (1.277, 0.034, 0.061), white, fillet, 0.011)
        for x in [-1, 0, 1]:
            h.box(w + Y * 1.473 + Z * 0.141 + X * x * 0.322, (0.037, 1.671, 0.054), white, B, 0.006)
    for j in range(4):
        h.box(
            q + Y * (2.601 + 0.116 * j),
            (4.133 - 0.164 * j, 0.137, 3.123 - 0.083 * j),
            royal if j % 2 else 0x963124,
            enamel,
            0.029,
        )
    crown(h, q + Y * 2.971, 1.61, 1.973, coral)
    for d in [-1, 1]:
        w = q + V((d * 1.787, 2.941, 0.977))
        arcade(h, w, 0.417, 0.86, 7)
        crown(h, w + Y * 0.887, 0.449, 0.681, peacock, 7)
        lantern(h, w - Y * 0.767 + Z * 0.791, 0.217)
    h.box(p + V((0, 0.619, 1.694)), (2.774, 0.781, 0.613), 0x774027, "Timber", 0.047)
    h.box(p + V((0, 1.063, 1.69)), (3.136, 0.156, 0.941), 0x894526, "Timber", 0.037)
    for j in range(3):
        w = p + V((0.691 + 0.193 * j, 1.167, 1.71))
        h.turn(B, w, [(0.086, 0), (0.137, 0.126), (0.097, 0.196), (0.056, 0.297)], white, UP, n=14)
        h.ball(w + Y * 0.336, (0.081, 0.111, 0.079), white, "Violet")
    w = p + V((-0.53, 1.141, 1.711))
    h.turn(I, w, [(0.413, 0), (0.241, 0.197), (0.396, 0.274)], white, UP, n=12)
    h.box(w + Y * 0.317, (1.019, 0.134, 0.484), white, I, 0.033)
    h.box(w + Y * 0.413, (0.536, 0.057, 0.163), white, "Corona", 0.017)
    h.rod(p + V((1.396, 1.141, 1.473)), p + V((1.396, 2.163, 1.473)), 0.07, white, B)
    h.rod(p + V((1.396, 2.026, 1.473)), p + V((1.396, 2.026, 1.634)), 0.053, white, B)
    for j in range(3):
        u = p + V((-1.133 + j * 0.886, 0.731, 2.044))
        h.ring(u, 0.313, 0.226, 0.066, white, fillet, n=17)
        h.ring(u, 0.186, 0.131, 0.067, white, B, n=12)
        h.ball(u, (0.131, 0.131, 0.071), white, "Corona")
    h.finish()
    h = Model("Hammer")
    h.rod((0, 0, 0), (-1.949, 0, 0), 0.069, 0x844B22, "Timber", n=11)
    h.box((-1.916, 0, 0), (0.313, 0.516, 0.321), white, B, 0.037)
    h.pipe((-0.379, 0, 0), 0.087, 0.036, white, G, Q(Y, pi / 2), n=11)
    h.finish()


def telescope():
    p = V(dims["gate"])
    h = Model("Gate")
    stone(h, p, 2.964, 3.664)
    arcade(h, p, 2.141, 1.219, 12, royal)
    h.turn(enamel, p, [(2.241, 1.117), (1.95, 1.366), (1.738, 1.441)], peacock, UP, n=21)
    h.turn(fillet, p, [(0.89, 1.416), (0.551, 1.664), (0.366, 1.794)], white, UP, n=14)
    for i in range(10):
        lantern(h, p + radial(i * tau / 10, 1.93) + Y * 1.496, 0.129)
    h.finish()
    h = Model("Scope")
    rot = Q(X, -0.416)
    h.turn(
        enamel,
        (0, 0, 0),
        [
            (0.143, -1.16),
            (0.213, -1.017),
            (0.274, 0.41),
            (0.399, 1.09),
            (0.491, 1.837),
            (0.456, 2.033),
        ],
        royal,
        rot,
        n=19,
    )
    h.ball(rot @ Z * 2.057, (0.431, 0.433, 0.094), white, "Aether", rot, 27, 12)
    for z, w in [
        (-1.116, 0.231),
        (-0.917, 0.246),
        (-0.321, 0.277),
        (0.314, 0.326),
        (1.12, 0.416),
        (1.691, 0.53),
        (2.013, 0.506),
    ]:
        h.pipe(rot @ Z * z, w, 0.062, white, fillet, rot, n=22)
    h.ball((0, -0.094, 0), (0.361, 0.344, 0.364), white, B)
    h.rod((0, -0.561, 0), (0, -0.213, 0), 0.144, white, B, n=13)
    h.finish()


def build():
    hourglass()
    shop()
    telescope()
