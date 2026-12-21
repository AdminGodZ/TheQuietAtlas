"""The fossil emerging from the ice. Vertebrae, fluted ribs and a split beaked skull."""

from math import cos, sin, tau, pi
from random import Random
from studio import V, Q, X, Y, Z, Model, bez, white
from ornament import lantern
from glacier import snow, ivory, pale, night

r = Random(484)
cream = 0xFFE6AF
ash = 0xD1AB77


def spine(t):
    return bez(
        (3.517, 3.111, -6.134),
        (5.712, 14.891, -4.739),
        (9.642, 16.567, -0.713),
        (9.73, 4.372, 0.634),
        t,
    )


def fossil():
    h = Model("Ribs")
    for j in range(24):
        t = (j + 0.5) / 24
        p = spine(t)
        q = spine(t + 0.003) - p
        size = 0.271 + 0.386 * sin(pi * t) ** 0.717
        length = (spine(t + 0.019) - spine(t - 0.019)).length
        turn = Z.rotation_difference(q.normalized())
        h.turn(
            ivory,
            p,
            [
                (s * size, l * length)
                for s, l in [
                    (0.748, -0.541),
                    (0.916, -0.463),
                    (0.761, -0.311),
                    (0.674, 0),
                    (0.781, 0.307),
                    (0.933, 0.417),
                    (0.815, 0.523),
                ]
            ],
            cream,
            turn,
            n=17,
        )
        h.rod(p, p + turn @ Y * size * 2.121, size * 0.391, cream, ivory, 0.069, n=13)
        for d in [-1, 1]:
            h.ball(
                p + turn @ X * d * size * 0.83,
                (size * 0.543, size * 0.366, size * 0.327),
                cream,
                ivory,
                turn,
                n=12,
                k=7,
            )
        if q.y < 1.63:
            h.ball(p + Y * size * 0.753, (size * 0.697, 0.116, size * 0.663), white, snow, n=11, k=5)
    for j in range(10):
        t = 0.231 + j * 0.064
        p = spine(t)
        half = sin(pi * (j + 1) / 11) ** 0.471
        for d in [-1, 1]:
            width = half * (4.407 if d < 0 else 3.726)
            dx = d * width
            dy = (p.y - 1.346) * half
            end = V((p.x + d * (width * 0.793 + 0.217), p.y - dy, p.z - 0.374 + 0.636 * d))
            b = p + V((dx * 1.067, -1.827, 0.791 * d))
            c = p + V((dx * 1.219, -dy * 0.711, 0.263 * d))

            def at(f):
                return bez(p, b, c, end, f) + V(
                    (0.114 * sin(3 * pi * f) * d, 0.019 * cos(tau * f), 0)
                )

            n = 31
            if (j, d) in [(7, -1), (2, 1), (1, -1)]:
                n = 19
            path = [at(k / 31) for k in range(n + 1)]
            h.tube(
                path,
                [0.294 - 0.213 * k / 31 + 0.051 * cos(k * 0.418) for k in range(n + 1)],
                cream,
                ivory,
                13,
                lambda s, a, w: (
                    w * (1 + 0.073 * sin(3 * a + s * 4.1)),
                    0.931 + 0.119 * sin(a * 4.717),
                ),
            )
            h.ball(p + V((0.491 * d, -0.161, 0)), (0.441, 0.397, 0.436), ash, ivory, n=13, k=8)
            for k in range(2, 5):
                q = at(k / 18)
                h.rod(
                    q + Y * 0.043,
                    q - Y * r.uniform(0.46, 1.286),
                    r.uniform(0.042, 0.089),
                    pale,
                    "Glacier",
                    0.004,
                    n=7,
                )
            h.tube(
                [at(k / 52) + Y * (0.279 - 0.033 * k / 12) for k in range(1, 12)],
                0.112,
                white,
                snow,
                n=8,
            )
            if j % 2 == 0 and d == 1:
                q = at(0.414)
                h.rod(q, q - Y * 0.684, 0.016, ash, ivory, n=6)
                lantern(h, q - Y * 0.737, 0.187, "Light")
    h.finish()


def skull():
    h = Model("Skull", (9.723, 4.193, 0.836), Q(Y, 0.297) @ Q(X, 0.263))
    h.ball((0, -0.233, 0.061), (1.931, 1.376, 1.917), cream, ivory, n=36, k=19)
    # A pair of open cheek arches rather than holes painted onto the outside.
    for d in [-1, 1]:
        h.ball((1.334 * d, 0.317, 0.353), (0.791, 0.787, 0.731), cream, ivory, n=22, k=12)
        h.ball(
            (d * 1.416, -0.136, 1.264),
            (0.684, 0.534, 0.376),
            night,
            "Enamel",
            Q(Y, d * 0.453),
            n=19,
            k=13,
        )
        path = [
            V((d * (1.417 + 0.694 * cos(a)), 0.601 * sin(a) - 0.11, 1.489 - 0.21 * cos(a)))
            for a in [k * tau / 30 for k in range(31)]
        ]
        h.tube(path, [0.14 + 0.135 * sin(pi * j / 30) ** 2 for j in range(31)], cream, ivory, 12)
        p = [
            bez(
                (d * 1.618, -0.701, 0.21),
                (d * 1.883, -1.451, 0.936),
                (d * 0.526, -1.194, 4.176),
                (d * 0.161, -0.713, 4.477),
                k / 36,
            )
            for k in range(37)
        ]
        h.tube(p, [0.09 + 0.163 * (1 - k / 36) for k in range(37)], cream, ivory, 14)
        h.tube(
            [q + V((0, 0.547 + 0.217 * sin(i * pi / 36), -0.196)) for i, q in enumerate(p)],
            [0.147 + 0.194 * (1 - k / 36) for k in range(37)],
            cream,
            ivory,
            n=14,
        )
        for k in range(12, 36, 2):
            h.rod(
                p[k] + Y * 0.514 - Z * 0.166,
                p[k] + Y * 0.241 - Z * 0.071,
                0.083,
                white,
                ivory,
                0.019,
                n=9,
            )
        h.ball((d * 0.419, 0.516, 1.53), (0.191, 0.326, 0.319), ash, ivory, Q(Z, -d * 0.33))
        h.ball((d * 1.428, 0.451, 1.446), (0.664, 0.149, 0.313), white, snow, n=21, k=7)
        for j in range(9):
            a = j * 2.391
            h.ball(
                (d * (0.427 + 0.307 * sin(a)), 1.031 + 0.096 * cos(a), 0.38 + 0.417 * cos(a)),
                (0.616, 0.166, 0.519),
                pale,
                snow,
                n=11,
                k=6,
            )
        for j in range(6):
            x = (0.761 + 0.159 * cos(j)) * d
            z = 0.253 * j + 1.837
            h.ball(
                (x, 0.477 - 0.209 * j, z), (0.176, 0.087, 0.277), ash, ivory, Q(X, 0.431), n=9, k=6
            )
    for j in range(5):
        k = j / 4
        h.ball(
            (0, 0.46 - 0.139 * j, 1.237 + 0.526 * j),
            (1.123 - 0.159 * j, 0.659 - 0.079 * j, 1.361 - 0.089 * k),
            cream,
            ivory,
            Q(X, 0.331),
            19,
            11,
        )
    h.finish()


def build():
    fossil()
    skull()
