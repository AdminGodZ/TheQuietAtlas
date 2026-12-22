"""Anemone fish and the fluted bells of the moon jellies."""

from math import sin, cos, pi, tau
from studio import Model, white, X, Y, Q, UP
from fauna import iris, vane
from octopus import out, enamel, sea, pearl


def build():
    h = Model("ReefFish")
    pts, faces, tones = [], [], []
    for j in range(49):
        t = j / 48
        z = 0.437 - 0.842 * t
        r = 0.029 + sin(pi * t**0.81) ** 0.66
        for k in range(22):
            a = tau * k / 22
            pts.append((0.133 * r * cos(a), 0.223 * r * sin(a) + 0.027 * t, z))
            band = min(
                abs(t - 0.264 - 0.043 * sin(a)), abs(t - 0.613 + 0.052 * cos(2 * a)), abs(t - 0.905)
            )
            tones.append(
                0xFFF6D4
                if band < 0.049
                else 0x0A1527
                if band < 0.082
                else 0xFF9E21
                if sin(a) < -0.3
                else 0xF74B0D
            )
            u, v = j * 22 + k, j * 22 + (k + 1) % 22
            if j:
                faces.append((u - 22, u, v, v - 22))
    h.part(enamel, pts, faces, colors=tones, smooth=True)
    for s in (-1, 1):
        iris(h, (0.094 * s, 0.047, 0.287), 0.052, 0xFFC941, q=Q(Y, s * 1.07), count=16)
        vane(
            h,
            (s * 0.113, 0, 0.064),
            (s * 0.235, -0.082, -0.047),
            (s * 0.256, -0.092, -0.188),
            Y,
            0.079,
            0xF88421,
            tip=0x111C3A,
            n=6,
        )
    for i in range(7):
        t = i / 6
        vane(
            h,
            (0, 0.189 - 0.073 * t, 0.189 - 0.392 * t),
            (0, 0.282 - 0.054 * t, 0.131 - 0.402 * t),
            (0, 0.311 - 0.079 * t, 0.081 - 0.391 * t),
            X,
            0.052,
            0xFFAB24,
            tip=0x161127,
            n=5,
        )
    h.tube([(-0.051, 0, 0.398), (0, -0.021, 0.447), (0.051, 0, 0.398)], 0.008, 0x69292B, enamel, 6)
    h.finish()
    h = Model("Tail")
    for j in range(-4, 5):
        vane(
            h,
            (0, 0.024, 0),
            (0, 0.027 * j, -0.121),
            (0, 0.046 * j, -0.207 - 0.011 * abs(j)),
            X,
            0.033,
            0xFF6925,
            tip=0x132036,
            n=6,
        )
    h.finish()
    h = Model("Jellyfish")
    h.turn(
        "Jelly",
        (0, 0, 0),
        [
            (0.68, -0.147),
            (0.702, -0.106),
            (0.692, 0.063),
            (0.623, 0.231),
            (0.478, 0.402),
            (0.257, 0.516),
            (0.036, 0.546),
        ],
        white,
        UP,
        48,
    )
    for k in range(4):
        h.pipe(out(k * pi / 2) * 0.153 + Y * 0.342, 0.103, 0.022, white, "PinkLight", UP, n=20)
    for i in range(24):
        u = out(i * tau / 24)
        arc = [u * (0.69 * cos(a)) + Y * 0.542 * sin(a) for a in [j * pi / 30 for j in range(16)]]
        h.tube(arc, [0.011 - 0.00056 * j for j in range(16)], white, pearl, 5)
        h.ball(u * 0.649 - Y * 0.134, (0.083, 0.076, 0.091), white, sea, n=9, k=5)
        path = []
        for j in range(21):
            t = j / 20
            path.append(
                u * (0.624 - 0.372 * t)
                + out(8 * t + i) * 0.091 * t
                - Y * (0.13 + t * (1.173 + 0.451 * sin(4 * i)))
            )
        h.tube(
            path,
            [0.017 - 0.00076 * j for j in range(21)],
            white,
            pearl if i % 3 else "PinkLight",
            5,
        )
    for k in range(5):
        path = [
            out(tau * k / 5 + 0.094 * j) * (0.176 + 0.061 * sin(j * 0.81)) - Y * (0.056 * j)
            for j in range(24)
        ]
        h.tube(
            path, [0.091 + 0.029 * sin(j * 2.15) - 0.0024 * j for j in range(24)], white, "Jelly", 7
        )
    h.finish()
