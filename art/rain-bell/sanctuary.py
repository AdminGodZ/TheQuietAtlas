"""Pitted cornices, a frogshead spring, split porticos and three shell pendants."""

from math import pi, tau, sin, cos
from random import Random
from studio import V, X, Y, Z, UP, Q, Model, white, G, B, dims
from grove import side
from ornament import blossom, lantern, leaf

r = Random(8832)
jade = 0x237A6E
stone = 0x949571
colors = [0x54736B, 0x597570, 0x688679, 0x7D8271, 0x76897A, 0x8C8C74]


def band(h, p, w, d):
    h.box(p, (w, 0.241, d), r.choice(colors), "Stone", 0.046)
    h.box(p + Y * 0.211, (w * 1.036, 0.173, d * 1.051), stone, "Stone", 0.037)
    h.box(p - Y * 0.191, (w * 0.97, 0.177, d * 0.929), jade, "Enamel", 0.037)
    n = int(w / 0.391)
    for i in range(n):
        s = p + V((w * ((i + 0.5) / n - 0.5), -0.161, d * 0.466))
        h.box(s, (0.144, 0.144, 0.074), white, B, 0.026, Q(Z, pi / 4))


def peak(h, p, w):
    for i in range(6):
        r0 = w * (1 - 0.116 * i)
        h.turn(
            "Stone",
            p + Y * (0.32 * i * w),
            [
                (r0, -0.056 * w),
                (r0, 0.081 * w),
                (0.87 * r0, 0.21 * w),
                (0.941 * r0, 0.28 * w),
                (0.827 * r0, 0.363 * w),
            ],
            r.choice(colors),
            UP,
            8,
            smooth=False,
        )
        if i % 2 == 0:
            h.pipe(p + Y * (0.323 * i * w + 0.071 * w), r0, 0.031 * w, white, B, UP, n=8)
    for i in range(10):
        a = i * tau / 10
        h.ball(
            p + Y * 1.836 * w + side(a) * 0.24 * w,
            (0.091 * w, 0.339 * w, 0.123 * w),
            white,
            G,
            Q(Y, a) @ Q(X, -0.317),
            7,
            4,
        )
    h.turn(
        B,
        p,
        [
            (0.173 * w, 1.71 * w),
            (0.214 * w, 2.127 * w),
            (0.093 * w, 2.386 * w),
            (0.028 * w, 2.771 * w),
        ],
        white,
        UP,
        n=9,
    )
    h.ball(p + Y * 2.681 * w, (0.088 * w, 0.129 * w, 0.088 * w), white, "Light")


def strut(h, p, height, w):
    n = int(height / 0.444)
    for i in range(n):
        u = height / n
        h.box(
            p + Y * u * (i + 0.5),
            (w * r.uniform(0.96, 1.041), u - 0.011, w),
            r.choice(colors),
            "Stone",
            0.044,
            Q(Y, r.uniform(-0.047, 0.047)),
        )
    for y in [0.206, 0.416, height - 0.481, height - 0.216]:
        h.box(p + Y * y, (w * 1.31, 0.18, w * 1.31), stone, "Stone", 0.046)
        h.box(p + Y * (y + 0.079), (w * 1.219, 0.052, w * 1.219), white, B, 0.021)
    for j in range(-1, 2):
        h.box(
            p + V((j * w * 0.299, height * 0.5, 0.453 * w)),
            (0.041, height - 0.936, 0.077),
            white,
            B,
            0.011,
        )
    blossom(h, p + Y * (height * 0.52) + Z * 0.523 * w, 0.25 * w, 0x2F8874)


def build():
    h = Model("Shrines")
    p = V(dims["altar"])
    for j in range(12):
        y = 0.136 + j * 0.356
        w = 4.162 - j * 0.033
        for i in range(6):
            if j in [7, 8, 9, 10] and i in [2, 3]:
                continue
            q = p + V((w * ((i + 0.5) / 6 - 0.5), y, r.uniform(-0.038, 0.038)))
            h.box(
                q,
                (w / 6 - 0.017, 0.353, 2.147),
                r.choice(colors),
                "Stone",
                0.047,
                Q(Y, r.uniform(-0.021, 0.021)),
            )
    band(h, p + Y * 1.014, 4.487, 2.336)
    band(h, p + Y * 4.263, 4.493, 2.349)
    for d in [-1, 1]:
        q = p + V((d * 1.421, 0.091, 1.076))
        strut(h, q, 4.014, 0.657)
        peak(h, q + Y * 4.474, 0.611)
        lantern(h, q + Y * 1.684 + Z * 0.467, 0.223, "Light")
        for j in range(8):
            t = q + X * (d * (0.483 + j * 0.131)) + Y * (2.131 - j * 0.277) + Z * 0.213
            h.box(t, (0.281, 0.297, 0.417), r.choice(colors), "Stone", 0.027)
    for i in range(2):
        band(h, p + Y * (4.772 + i * 0.476), 3.12 - i * 0.994, 2.417 - i * 0.427)
    peak(h, p + Y * 5.513, 0.804)
    h.finish()
    # The spout occupies the empty central course, below the sculpted lip.
    h = Model("Bellhouse")
    base = V(dims["water"])
    h.ball(base + V((0, 0.683, -0.629)), (1.129, 0.76, 0.63), 0x436B55, "Stone", n=24, k=16)
    h.ball(base + V((0, 0.274, -0.181)), (0.969, 0.347, 0.167), 0x09252C, "Stone", n=23, k=9)
    for d in [-1, 1]:
        q = base + V((d * 0.668, 0.877, -0.26))
        h.ball(q, (0.454, 0.421, 0.299), 0x6D8C68, "Stone", n=18, k=11)
        h.ring(q + Z * 0.278, 0.334, 0.194, 0.096, white, B, n=23)
        h.ball(q + Z * 0.281, (0.216, 0.216, 0.087), white, "Sea", n=16, k=10)
        h.ball(q + Z * 0.351, (0.066, 0.161, 0.021), 0x112C25, "Enamel")
        h.ball(base + V((d * 0.221, 0.624, -0.046)), (0.069, 0.104, 0.073), 0x153E36, "Stone")
        h.ball(base + V((d * 0.821, -0.053, -0.126)), (0.161, 0.414, 0.223), jade, "Stone")
    h.box(base + V((0, -0.142, -0.21)), (1.693, 0.241, 0.691), 0x738C73, "Stone", 0.053)
    h.box(base + V((0, -0.147, 0.121)), (1.743, 0.036, 0.093), white, B, 0.012)
    h.tube(
        [
            base
            + V(
                (
                    (i / 12 - 1) * 1.03,
                    0.491 - 0.246 * ((i / 12 - 1) ** 2),
                    0.028 - 0.213 * abs(i / 12 - 1),
                )
            )
            for i in range(25)
        ],
        0.08,
        stone,
        "Stone",
        n=8,
    )
    for i in range(20):
        a = i * pi / 20
        h.ball(
            base + V((0.779 * cos(a), 0.691 + 0.817 * sin(a), -0.387)),
            (0.089, 0.074, 0.111),
            white,
            G,
            n=6,
            k=4,
        )
    h.finish()

    h = Model("Colonnade")
    for d in [-1, 1]:
        q = V((d * 2.136, 0.041, -3.226))
        strut(h, q, 4.143 if d == 1 else 2.681, 0.761)
        strut(h, q + X * 1.31 * d, 2.177, 0.686)
        strut(h, q + X * 1.31 * d + Z * 1.321, 2.544, 0.817)
        for j in range(8):
            u = q + V((d * (0.186 + 0.326 * j), 1.94 - 0.226 * j, -1.01))
            h.box(u, (0.482, 0.32, 1.103), r.choice(colors), "Stone", 0.046)
        if d == 1:
            band(h, q + Y * 4.21, 1.522, 1.533)
            peak(h, q + Y * 4.478, 0.734)
        else:
            h.box(q + Y * 2.593 + X * 0.311, (1.873, 0.471, 1.355), stone, "Stone", 0.06, Q(Z, 0.116))
    for p0 in [(3.731, 0.03, -0.823), (5.522, 0, -0.764)]:
        strut(h, V(p0), 4.88, 0.611)
    q = V((4.618, 4.989, -0.751))
    band(h, q, 2.693, 1.299)
    peak(h, q + Y * 0.37, 0.857)
    for i in range(16):
        k = q + V((r.uniform(-1.34, 1.29), 0.273, r.uniform(-0.57, 0.579)))
        leaf(h, k, side(i * 2.399) + Y * 0.224, 0.773, 0.17, 0x57893A)
    h.finish()
    h = Model("Carillon")
    a = V((0, 0, 0))
    h.rod(a, a - Y * 0.566, 0.021, white, B, n=7)
    h.turn(
        "Enamel",
        a,
        [(0.134, -1.04), (0.161, -0.998), (0.131, -0.911), (0.082, -0.641), (0.026, -0.546)],
        jade,
        UP,
        n=13,
    )
    h.pipe(a - Y * 0.97, 0.156, 0.028, white, B, UP, n=14)
    h.ball(a - Y * 1.091, (0.081, 0.088, 0.088), white, "Pearl")
    h.finish()
