"""Sky gardens and staggered spiral stairs over hanging foundation stones."""

from math import sin, tau, pi
from random import Random
from studio import Model, V, Y, X, Q, UP, white, B, G, scale, between, bez, dims
from ornament import lantern, leaf
from academy import (
    theme,
    royal,
    peacock,
    amethyst,
    pale,
    marble,
    fillet,
    enamel,
    crown,
    arcade,
    radial,
)
from coast import Shore

r = Random(3877)


def stone(h, p, w, f):
    rim = Shore(h, theme, r.randrange(100000))
    h.turn(
        marble,
        p,
        [
            (w * 0.17, -f * 0.916),
            (w * 0.491, -f * 0.571),
            (w * 0.873, -f * 0.271),
            (w, -0.167),
            (w * 0.967, 0.027),
        ],
        0x9280A1,
        UP,
        n=13,
        smooth=False,
    )
    h.turn(
        enamel, p, [(w * 0.651, -0.961), (w * 0.947, -0.614), (w, -0.231), (w, -0.179)], royal, UP, 16
    )
    h.turn(marble, p, [(w * 0.21, -0.467), (w * 0.756, -0.143), (w * 0.67, 0.081)], pale, UP, 18)
    for j in range(22):
        a = j * tau / 22 + r.uniform(-0.041, 0.041)
        v = radial(a)
        q = p + v * w * r.uniform(0.817, 1.047)
        k = r.uniform(0.21, 0.813)
        rad = w * r.uniform(0.139, 0.273)
        rim.block(
            q - Y * (k * f * 0.31),
            (rad, max(0.231, k * f * 0.417), rad * 0.876),
            r.choice(theme.dry),
            r.choice([6, 8]),
            0.631,
            0.197,
        )
        h.rod(
            q - Y * 0.396,
            q - v * rad - Y * f * k,
            0.287,
            r.choice([royal, 0x274062, 0x492757]),
            "Stone",
            0.011,
            n=5,
        )
        if j % 3 == 1:
            path = [
                q - Y * 0.231,
                q - v * 0.189 - Y * (k * f + 0.187),
                p + v * 0.244 - Y * (f * 0.849),
            ]
            h.tube(path, 0.046, white, fillet, 7)
            h.ball(path[1], (0.106, 0.173, 0.109), white, "Violet", n=7, k=5)
    for u, y in [(0.997, -0.316), (0.867, -0.647), (0.434, -0.741 * f)]:
        h.pipe(p + Y * y, w * u, 0.067, white, fillet, UP, n=22)
    h.ball(p - Y * f * 0.874, (0.377, 0.567, 0.377), white, "Aether", n=8, k=4)
    h.pipe(p - Y * f * 0.716, w * 0.372, 0.066, white, B, UP, n=14)


def span(h, a, b, short=False):
    p = V(a)
    q = V(b)
    along = q - p
    along.y = 0
    length = along.length
    along.normalize()
    cross = along.cross(Y)
    rot = X.rotation_difference(cross)
    start = p + along * 2.206
    end = q - along * 2.206
    steps = max(5, int((length - 4.411) / 0.326))
    width = 1.167 if short else 1.414
    for j in range(steps):
        u = j / steps
        centre = between(start, end, u)
        h.box(
            centre,
            (width, 0.159 + (end.y - start.y) ** 2 / steps**2, (length - 4.411) / steps + 0.011),
            pale if j % 4 else 0x97736B,
            marble,
            0.029,
            rot,
        )
        if j % 3 == 0:
            for d in [-1, 1]:
                v = centre + cross * d * (width * 0.5 - 0.091)
                h.rod(v - Y * 0.086, v + Y * 0.573, 0.053, white, B, n=8)
                h.ball(v + Y * 0.553, (0.083, 0.083, 0.083), white, G, n=7, k=4)
                if j % 9 == 0:
                    lantern(h, v + Y * 0.771, 0.124)
    for d in [-1, 1]:
        for w, y in [(0.079, -0.167), (0.037, 0.491)]:
            at = cross * (width * 0.5 - 0.091) * d + Y * y
            h.rod(start + at, end + at, w, white, fillet, n=7)
        path = []
        for j in range(23):
            t = j / 22
            p0 = (
                between(start, end, t)
                + cross * (width * 0.41 * d)
                - Y * (0.374 + 0.86 * abs(t * 2 - 1) ** 2)
            )
            path.append(p0)
        h.tube(path, 0.121, royal, enamel, n=9)
        h.tube([q - Y * 0.133 for q in path], 0.037, white, fillet, n=5)


def build():
    orchard()
    h = Model("Isles")
    c = Model("Skybridge")
    g = Model("Garden")
    bases = [V(p) - Y * 4.764 for p in dims["stations"]]
    for i, p in enumerate(bases):
        stone(h, p, 3.007 + 0.41 * sin(i * 2.19), min(5.18, p.y - 0.614))
        span(c, p, bases[i - 1])
        if 2 <= i <= 6:
            t = (
                V((-0.831, 3.776, -15.267))
                if i == 4
                else V((9.217 if i >= 5 else -9.917, 3.863, -14.873))
            )
            if (t - p).length > 5.147:
                span(c, p, t, True)
        if i != 0:
            edge = V((p.x, 0, p.z)).normalized()
            q = p + edge * 3.46 - Y * 0.65
            stone(h, q, 1.431, min(3.771, q.y - 0.499))
            arcade(g, q, 0.955, 2.277, 8, peacock)
            crown(g, q + Y * 2.387, 1.117, 1.523, r.choice([royal, peacock, amethyst]))
            for j in range(5):
                b = q + radial(j * tau / 5, 1.114)
                h.rod(b - Y * 0.411, b + Y * 0.451, 0.043, white, B, n=7)
                h.ball(b + Y * 0.417, (0.083, 0.126, 0.082), white, "Corona", n=8, k=5)
        for j in range(12):
            v = radial(j * 2.399)
            q = p + v * r.uniform(2.291, 2.751)
            for k in range(5):
                leaf(
                    g,
                    q,
                    radial(k * 2.399) + Y * r.uniform(0.3, 0.78),
                    r.uniform(0.273, 0.647),
                    r.uniform(0.116, 0.266),
                    r.choice([0x34874A, 0x448E81, 0x476C22, 0x788734]),
                )
            if j % 4 == 0:
                g.ball(q + Y * 0.244, (0.116, 0.216, 0.116), white, "Violet", n=7, k=5)
    stone(h, V((-0.416, 2.197, 0.817)), 4.191, 1.741)
    for p, w in [
        ((0.37, 3.276, -14.331), 3.871),
        ((-11.49, 3.914, -14.491), 4.391),
        ((11.773, 4.017, -14.367), 4.372),
    ]:
        stone(h, V(p), w, p[1] - 0.626)
    # A sunken cloister at the centre of the eight cantilevered wards.
    for j in range(12):
        p = V((-0.416, 2.197, 0.817)) + radial(j * tau / 12, 3.476)
        g.rod(p, p + Y * 1.86, 0.111, pale, marble, 0.094, n=9)
        crown(g, p + Y * 1.78, 0.389, 0.59, amethyst, 8)
    g.pipe((-0.416, 3.987, 0.817), 3.477, 0.064, white, fillet, UP, n=38)
    for j in range(7):
        p = V((-0.416, 2.261 + j * 0.183, 0.817))
        g.turn(marble, p, [(2.48 - j * 0.206, 0), (2.372 - j * 0.206, 0.186)], pale, UP, n=31)
    g.turn("Aether", (-0.416, 3.547, 0.817), [(0.861, -0.091), (1.034, 0.07)], white, UP, n=37)
    # An independent winding stair rises out of the cloud layer.
    for d in [-1, 1]:
        p = V((6.12 * d, 1.067, -1.931))
        g.rod(p - Y * 0.471, p + Y * 5.117, 0.301, royal, enamel, 0.147, n=17)
        for j in range(38):
            a = d * j * 0.199
            q = p + Y * 0.136 * j + radial(a, 1.263)
            g.box(q, (0.364, 0.148, 1.961), pale, marble, 0.026, Q(Y, a))
            g.box(q - Y * 0.061, (0.373, 0.036, 1.977), white, fillet, 0.007, Q(Y, a))
            if j % 3 == 0:
                end = q + radial(a, 0.926)
                g.rod(end, end + Y * 0.541, 0.039, white, B, n=6)
        g.tube(
            [p + radial(d * 0.199 * j, 2.186) + Y * (0.136 * j + 0.536) for j in range(38)],
            0.044,
            white,
            G,
            n=6,
        )
        crown(g, p + Y * 5.026, 0.617, 1.36, royal)
        c.rod(p + Y * 4.641, bases[3 if d < 0 else 5] - Y * 0.431, 0.097, white, B, n=7)
        c.rod(p + Y * 1.273, V((-0.416, 2.113, 0.817)), 0.153, white, B, n=7)
    h.finish()
    g.finish()
    c.finish()


def orchard():
    h = Model("Orchard")
    # The elder tree draws its energy from the glowing basin.
    base = V((-0.416, 3.46, 0.817))
    for j in range(13):
        a = tau * j / 13
        u = radial(a)
        v = radial(a + pi / 2)
        q = base + u * r.uniform(1.671, 3.067) + Y * r.uniform(1.934, 3.166)
        path = [
            bez(
                base + u * 0.716,
                base - u * 0.387 + Y * 1.441,
                base + Y * 1.826 + u * 0.436 + v * 0.743,
                q,
                i / 17,
            )
            for i in range(18)
        ]
        h.tube(path, [0.193 - 0.0084 * k for k in range(18)], 0x754338, "OldBark", 8)
        h.tube([p + v * (0.191 - 0.0081 * i) for i, p in enumerate(path)], 0.019, white, fillet, 5)
        for t in range(7):
            b = q + radial(2.399 * t) * r.uniform(0.46, 1.241) + Y * r.uniform(0.074, 1.33)
            start = path[r.randrange(10, 18)]
            h.tube(
                [start, between(start, b, 0.483) + u * 0.137, b],
                [0.083, 0.051, 0.007],
                0x9D6A35,
                "OldBark",
                6,
            )
            if t == 0:
                h.rod(b, b - Y * 0.731, 0.014, white, B)
                lantern(h, b - Y * 0.819, 0.116, "Violet")
            for k in range(17):
                axis = radial(k * 2.399)
                p = b + axis * r.uniform(0.061, 0.533) + Y * r.uniform(-0.261, 0.26)
                leaf(
                    h,
                    p,
                    axis + Y * r.uniform(-0.681, 0.541),
                    r.uniform(0.236, 0.564),
                    0.151,
                    r.choice([0x6B2D9E, 0xDF417F, 0xBF65CC, 0x582882, 0xF183C3]),
                )
            if t % 2 == 0:
                h.ball(b, (0.081, 0.073, 0.084), white, "Pearl", n=7, k=4)
    for i, p in enumerate(dims["stations"]):
        p = V(p) - Y * 4.724
        for j in range(21):
            a = i * 0.317 + j * tau / 21
            q = p + radial(a, r.uniform(2.254, 2.79))
            # Climbing ivy winds between the lower rocks.
            n = r.randint(7, 18)
            path = [
                q
                + Y * (0.22 - k * 0.157)
                + radial(a + 0.071 * sin(k * 0.417), 0.617 * sin(pi * k / (n * 2)))
                for k in range(n)
            ]
            h.tube(path, 0.019, 0x214834, "Reeds", 4)
            for k, b in enumerate(path):
                v = radial(a + 0.947 * (-1) ** k)
                leaf(
                    h,
                    b,
                    v - Y * 0.361,
                    r.uniform(0.187, 0.391),
                    0.139,
                    r.choice([0x286034, 0x33A173, 0x387832, 0x86C055]),
                )
                if k == 2 and j % 2 == 0:
                    h.ball(
                        b + v * 0.147,
                        (0.086, 0.096, 0.109),
                        r.choice([0xFF4845, 0xFD9228, 0xFD4A96]),
                        "Enamel",
                        n=7,
                        k=5,
                    )
        for j in range(2):
            a = i * pi / 4 + j * 1.361 + 0.736
            q = p + radial(a, 2.341)
            color = r.choice([0xE63846, 0xF9961E, 0xFF60A1, 0x759024, 0x538234])
            h.rod(q - Y * 0.291, q + Y * 1.291, 0.094, 0x7B3319, "OldBark", 0.049, n=8)
            for k in range(93):
                u = radial(k * 2.399)
                b = q + u * r.uniform(0.037, 0.65) + Y * r.uniform(0.974, 1.913)
                leaf(
                    h,
                    b,
                    u + Y * 0.291,
                    r.uniform(0.231, 0.584),
                    0.233,
                    scale(color, r.uniform(0.521, 1.166)),
                )
    h.finish()
