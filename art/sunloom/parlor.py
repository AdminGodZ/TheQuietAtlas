"""Inside the fitting room. Bound leather, linen, pin cushions and a turning dress form."""

from math import cos, sin, pi, tau
from random import Random
from studio import Model, Q, V, Y, Z, UP, white, TIM, C, B, G, D
from machine import green, saffron, cream, red, azure, E
from ornament import blossom, lantern, roundel

r = Random(2386)
dyes = [
    0x792533,
    0xCE2D2A,
    0x278176,
    0xE88C28,
    0x365D75,
    0xBB7C8F,
    0x174462,
    0xF7C238,
    0x749454,
    0xD0946A,
]


def reel(h, p, s, color):
    x, y, z = p
    h.rod(p, (x, y + 0.419 * s, z), 0.116 * s, color, "Yarn", n=17)
    h.rod((x, y + 0.427 * s, z), (x, y + 0.463 * s, z), 0.049 * s, 0.464, TIM, n=9)
    for k in [0, 0.411]:
        h.rod((x, y + k * s, z), (x, y + (k + 0.016) * s, z), 0.138 * s, 1.0, TIM, n=16)
    h.pipe((x, y + 0.208 * s, z), 0.121 * s, 0.011 * s, white, B, UP, n=16, k=5)


def dress():
    h = Model("Dress")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.28, 0),
            (0.356, 0.042),
            (0.211, 0.076),
            (0.079, 0.151),
            (0.033, 0.26),
            (0.036, 2.191),
            (0.041, 2.292),
        ],
        white,
        UP,
        17,
    )
    h.turn(
        D,
        (0, 0, 0),
        [
            (0.233, 1.271),
            (0.193, 1.447),
            (0.207, 1.65),
            (0.136, 1.846),
            (0.123, 2.059),
            (0.091, 2.107),
        ],
        cream,
        UP,
        26,
    )
    vs = []
    fs = []
    colors = []
    uv = []
    # Flared hem curves in and out in twelve heavy pleats.
    tiers = [
        (0.576, 0.426, 0.061),
        (0.546, 0.487, 0.078),
        (0.419, 0.89, 0.056),
        (0.32, 1.281, 0.023),
        (0.207, 1.473, 0.009),
        (0.209, 1.592, 0.005),
        (0.264, 1.736, 0.008),
        (0.297, 1.854, 0.009),
        (0.259, 1.947, 0.008),
        (0.107, 2.039, 0),
    ]
    for j, (radius, y, crease) in enumerate(tiers):
        for i in range(84):
            a = tau * i / 84
            u = radius + crease * sin(12 * a)
            vs.append(
                (
                    u * cos(a),
                    y + 0.027 * cos(4 * a) * (1 - j / 10),
                    u * sin(a) * (0.876 if j < 7 else 0.831),
                )
            )
            uv.append((2.47 * i / 84, y))
            colors.append(0.817 + 0.169 * sin(12 * a))
            if j:
                k = (j - 1) * 84 + i
                l = (j - 1) * 84 + (i + 1) % 84
                fs.append((k, k + 84, l + 84, l))
    h.part(D, vs, fs, azure, uv, colors, smooth=True)
    for k in [0, 1, 4, 5, 9]:
        p = vs[k * 84 : (k + 1) * 84]
        h.tube(p + [p[0]], 0.012, white, G, n=5)
    h.turn(D, (0, 1.497, 0), [(0.234, 0), (0.239, 0.077), (0.205, 0.098)], red, UP, n=23)
    for d in [-1, 1]:
        h.ball((d * 0.101, 1.528, 0.19), (0.117, 0.062, 0.051), red, D, Q(Z, d * 0.51), 12, 6)
        h.ball((d * 0.282, 1.902, 0), (0.118, 0.131, 0.147), azure, D, Q(Z, d * 0.41), 17, 8)
        h.tube(
            [(0, 1.812, 0.257), (0.131 * d, 1.921, 0.192), (0.158 * d, 1.99, 0.063)], 0.019, cream, D
        )
    for i in range(12):
        a = tau * i / 12
        q = Q(Y, a)
        blossom(h, q @ V((0, 0.613, 0.527 * (1 - 0.137 * cos(a) ** 2))), 0.047, cream, q)
    h.ball((0, 2.227, 0), (0.098, 0.117, 0.098), white, B, n=13, k=8)
    h.finish()


def shelves():
    h = Model("Parlor")
    h.box((0, 1.876, -1.291), (3.144, 3.693, 0.093), 0xE9B284, "Lime", 0.009)
    for j in range(18):
        x = (j - 8.5) * 0.172
        h.box((x, 0.611, -1.209), (0.166, 1.151, 0.099), green, E, 0.016)
        h.box((x, 2.326, -1.234), (0.033, 2.271, 0.029), cream, D, 0.003)
    for d in [-1, 1]:
        h.box((d * 1.472, 1.897, -1.1), (0.109, 3.636, 0.171), 0.576, TIM, 0.007)
        h.box((d * 1.552, 1.951, 0.058), (0.046, 3.714, 2.501), 0xD9A578, "Lime", 0.006)
        for z in [-0.956, 0.993]:
            h.box((d * 1.502, 1.943, z), (0.062, 3.724, 0.139), 0.721, TIM, 0.01)
        roundel(h, (d * 1.468, 2.348, 0.127), 0.613, Q(Y, -d * pi / 2), green, "Pearl", 3, 0.12)
        lantern(h, (d * 1.239, 3.012, -0.667), 0.156, "Pearl", green)
        h.rod((d * 1.239, 3.351, -0.667), (d * 1.239, 3.699, -0.667), 0.021, white, B)
    for x in [-1.348, 0.136]:
        h.box((x, 1.782, -0.909), (0.076, 2.372, 0.409), 0.667, TIM, 0.014)
    for i in range(5):
        y = 0.573 + i * 0.527
        h.box((-0.611, y, -0.914), (1.611, 0.082, 0.427), 0.86, TIM, 0.011)
        h.box((-0.611, y, -0.692), (1.637, 0.021, 0.026), white, G, 0.002)
        if i < 4:
            for k in range(5):
                reel(
                    h,
                    (-1.146 + k * 0.272, y + 0.042, -0.901),
                    r.uniform(0.747, 1.0),
                    dyes[(k + i * 2) % len(dyes)],
                )
    # A scalloped looking glass and the curtain rail.
    h.ball((0.78, 2.132, -1.153), (0.546, 0.813, 0.063), white, B, n=36, k=16)
    h.ball((0.78, 2.13, -1.116), (0.48, 0.721, 0.059), 0xBCD6D5, "Brushed", n=36, k=14)
    h.tube(
        [
            (0.776 + 0.514 * cos(i * tau / 49), 2.132 + 0.764 * sin(i * tau / 49), -1.056)
            for i in range(50)
        ],
        0.036,
        white,
        G,
        n=7,
    )
    blossom(h, (0.78, 2.921, -1.038), 0.126, red)
    for i in range(12):
        h.box(
            (0, 0.063, 0.146 + (i - 6) * 0.186),
            (2.124, 0.024, 0.186),
            red if i not in (0, 2, 9, 11) else cream,
            D,
            0.004,
        )
    for i in [-1, 1]:
        h.box((i * 0.934, 0.093, 0.051), (0.039, 0.009, 2.236), saffron, D, 0.002)
    # Sewing desk.
    h.box((-0.536, 0.984, 0.421), (1.736, 0.099, 1.147), 0.941, TIM, 0.017)
    for x in [-1.247, 0.161]:
        for z in [0.019, 0.854]:
            h.turn(
                TIM,
                (x, 0.083, z),
                [(0.077, 0), (0.054, 0.11), (0.079, 0.568), (0.059, 0.773), (0.091, 0.871)],
                0.629,
                UP,
                12,
            )
        h.box((x, 0.741, 0.43), (0.089, 0.316, 0.971), 0.71, TIM, 0.011)
    for y in [0.531, 0.886]:
        h.box((-0.542, y, 0.474), (1.418, 0.064, 0.891), 0.676, TIM, 0.007)
    h.box((-0.711, 1.047, 0.417), (0.743, 0.017, 0.613), cream, D, 0.004)
    for i in range(6):
        h.box((-0.334 + i * 0.112, 1.046, 0.834), (0.071, 0.021, 0.177), dyes[i], D, 0.006)
    h.ball((-0.939, 1.11, 0.064), (0.181, 0.126, 0.154), red, D, n=21, k=9)
    for i in range(11):
        a = tau * i / 11
        p = V((-0.943, 1.106, 0.062))
        q = p + V((0.142 * sin(a), 0.227 + r.random() * 0.144, 0.114 * cos(a)))
        h.rod(p, q, 0.005, white, "Brushed", n=5)
        h.ball(q, (0.016, 0.017, 0.016), r.choice(dyes), C, n=7, k=4)
    for i in range(3):
        reel(h, (-0.39 + i * 0.226, 1.039, 0.128), 0.66 + 0.19 * r.random(), dyes[i])
    h.finish()
    h = Model("SewDrawer")
    h.box((0, -0.086, 0), (1.184, 0.041, 0.739), 0.691, TIM, 0.007)
    h.box((0, 0.011, 0.376), (1.196, 0.239, 0.053), green, E, 0.009)
    for d in [-1, 1]:
        h.box((d * 0.562, 0, 0), (0.043, 0.172, 0.731), 0.579, TIM, 0.006)
        h.box((d * 0.389, 0, 0.412), (0.357, 0.161, 0.021), 0.872, TIM, 0.007)
    h.pipe((0, -0.019, 0.463), 0.074, 0.017, white, G, n=21)
    h.bolt((0, 0.021, 0.449), 0.031, B)
    for i in range(7):
        h.rod(
            ((i - 3) * 0.136, -0.016, -0.117),
            ((i - 3) * 0.136, -0.016, 0.237),
            0.047,
            dyes[i],
            "Yarn",
            n=11,
        )
    h.finish()
    for i in [0, 1]:
        h = Model("Scissor" + str(i))
        h.pipe((-0.124, 0, 0), 0.067, 0.012, white, B, UP, n=23)
        h.box((-0.038, 0, 0), (0.119, 0.013, 0.022), white, B, 0.003)
        h.rod((0, 0, 0), (0.277, 0, 0), 0.019, white, "Brushed", 0.002, n=8)
        h.bolt((0, 0.014, 0), 0.016, G, UP)
        h.finish()


def build():
    dress()
    shelves()
