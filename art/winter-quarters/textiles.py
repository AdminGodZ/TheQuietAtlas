"""Soft goods in the bivouac, in local coordinates above the floor."""

from math import sin, cos, exp, pi, tau
from mathutils import Vector as V, Quaternion as Q
from studio import Model, Y, UP, SIDE, C, G, I, B, TIM, D, white, scale
from glove import spline

skin = 0x522B1D
leather = 0x6E3821
cream = 0xEEC997
burgundy = 0x9D3223
slate = 0x22434F


def curve(x, e):
    return (-1 if x < 0 else 1) * abs(x) ** e


def filled(h, xyz, size, color, angle=0, crease=0.015):
    vs = []
    fs = []
    tones = []
    cols = 32
    rows = 19
    for j in range(rows + 1):
        a = (j / rows - 0.5) * pi
        y = curve(sin(a), 0.581)
        for i in range(cols):
            u = tau * i / cols
            x = curve(cos(a) * sin(u), 0.318)
            z = curve(cos(a) * cos(u), 0.31)
            rim = cos(a) ** 2
            wrinkle = (
                crease * rim * (0.6 * sin(13 * x + 4 * z) * sin(7 * z) + 0.34 * cos(11 * z - 7 * x))
            )
            dart = exp(-(0.54 * x * x + 0.4 * z * z) * 21) * crease * 0.5
            vs.append((size[0] * x, size[1] * y + wrinkle - dart, size[2] * z))
            tones.append(0.881 + 0.112 * y + 0.03 * sin(14 * x + z * 0.23))
            if j:
                k = (j - 1) * cols + i
                n = (j - 1) * cols + (i + 1) % cols
                fs.append((k, n, n + cols, k + cols))
    h.part(D, vs, fs, color, colors=tones, smooth=True, at=xyz, rot=Q(Y, angle))


def bed(h):
    x = -0.541
    h.box((x, 0.032, -0.156), (1.049, 0.073, 2.161), 0.73, TIM, 0.017)
    filled(h, (x, 0.134, -0.161), (0.512, 0.098, 1.048), 0xD5B893)
    filled(h, (x, 0.297, -0.926), (0.432, 0.133, 0.261), 0xEAD5B3, -0.043, 0.024)
    # The seams gather the material into irregular chambers. Continue the
    # surface around the end of the cot so the folded hem hangs under gravity.
    rows = 47
    cols = 28

    def fold(u, v):
        a = max(0, abs(u) - 0.832) / 0.168
        b = max(0, v - 0.91) / 0.09
        quilt = sin((u + 1) * 2.5 * pi + 0.112 * sin(9 * v))
        padding = 0.047 * abs(quilt) ** 0.446
        y = 0.326 + padding - 0.184 * a**2 - 0.17 * b**2 + 0.068 * exp(-(((v - 0.047) * 14) ** 2))
        y += (
            0.011 * sin(10 * v + 7.11 * u) + 0.009 * cos(9 * v - 6 * u) + 0.004 * cos(17 * u + 31 * v)
        )
        return (
            x + 0.601 * u - 0.041 * a * u,
            y,
            -0.637 + 1.068 * v + min(v, 0.909) * 0.556 - 0.071 * b * b + 0.012 * cos(u * 6.261),
        )

    vs = []
    fs = []
    tone = []
    for j in range(rows + 1):
        v = j / rows
        for i in range(cols + 1):
            u = -1 + 2 * i / cols
            p = fold(u, v)
            c = slate
            if j in (3, 9, 35, 41) or i in (3, 25):
                c = cream
            if j in (5, 6, 7, 37, 38, 39) or i in (1, 2, 26, 27):
                c = burgundy
            vs.append(p)
            tone.append(scale(c, 0.72 + p[1] * 0.817))
            k = len(vs) - 1
            if j * i:
                fs.append((k - cols - 2, k - 1, k, k - cols - 1))
    h.part(D, vs, fs, colors=tone, smooth=True)
    for j in (0, rows):
        h.tube([fold(-1 + 2 * i / cols, j / rows) for i in range(cols + 1)], 0.014, cream, D, 6)
    for sign in (-1, 1):
        h.tube([fold(sign, j / rows) for j in range(rows + 1)], 0.012, burgundy, D, 6)
    for j in range(5):
        u = (j - 2) / 2.5
        h.tube([V(fold(u, i / 26)) + Y * 0.003 for i in range(27)], 0.004, 0x385762, D, 4)


def hiking_boot(h, x, z, turn):
    base = V((x, 0.031, z))
    q = Q(Y, turn)

    def p(x, y, z):
        return base + q @ V((x, y, z))

    h.ball(p(0, 0.016, 0.094), (0.126, 0.051, 0.231), 0.51, I, q, n=13, k=7)
    h.ball(p(0, 0.076, 0.104), (0.119, 0.097, 0.207), leather, C, q, n=16, k=8)
    h.turn(
        C,
        base,
        [
            (0.107, 0.043),
            (0.116, 0.109),
            (0.093, 0.18),
            (0.11, 0.328),
            (0.104, 0.362),
            (0.087, 0.364),
            (0.082, 0.297),
            (0.074, 0.13),
        ],
        skin,
        UP,
        n=18,
        close=True,
    )
    h.pipe(p(0, 0.349, 0), 0.104, 0.019, cream, D, UP, n=16)
    h.rod(p(0, 0.21, 0), p(0, 0.234, 0), 0.084, 0.4, I)
    for j in range(4):
        y = 0.144 + 0.043 * j
        for s in (-1, 1):
            h.bolt(p(s * 0.052, y, 0.091), 0.012, B, q)
            h.rod(p(s * 0.052, y, 0.103), p(-s * 0.052, y + 0.041, 0.106), 0.005, cream, D, n=5)


def pack(h):
    filled(h, (0.634, 0.336, -0.742), (0.335, 0.347, 0.221), 0x546149, -0.072)
    filled(h, (0.642, 0.241, -0.51), (0.242, 0.186, 0.084), 0x344B39, -0.05)
    h.rod((0.253, 0.707, -0.678), (1.035, 0.707, -0.678), 0.113, slate, D, n=16)
    for x in (0.467, 0.803):
        h.pipe((x, 0.707, -0.678), 0.117, 0.019, leather, C, SIDE, n=16)
        h.beam((x, 0.653, -0.548), (x, 0.247, -0.412), 0.046, 0.022, skin, C, 0.006)
        h.bolt((x, 0.298, -0.413), 0.017, G)
        h.box((x, 0.348, -0.434), (0.058, 0.053, 0.023), white, B, 0.005)
    spline(
        h,
        [
            (0.511, 0.666, -0.787),
            (0.531, 0.895, -0.781),
            (0.742, 0.885, -0.765),
            (0.765, 0.622, -0.739),
        ],
        0.019,
        skin,
        C,
    )
    h.turn(
        C,
        (0.653, 0, -0.144),
        [(0.086, 0.002), (0.108, 0.023), (0.113, 0.192), (0.102, 0.197), (0.089, 0.036)],
        0x1B3633,
        UP,
        n=20,
    )
    h.pipe((0.653, 0.191, -0.144), 0.108, 0.012, cream, D, UP, n=20)
    h.pipe((0.764, 0.116, -0.133), 0.059, 0.014, white, B, n=16)
    h.rod((0.653, 0.105, -0.144), (0.653, 0.137, -0.144), 0.097, 0x23130D, C, n=20)


def build():
    h = Model("Outfit", (0, 0.082, 0))
    bed(h)
    hiking_boot(h, 0.408, 0.35, 0.021)
    hiking_boot(h, 0.683, 0.331, 0.167)
    pack(h)
    h.finish()
