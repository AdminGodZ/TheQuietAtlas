"""Rope walk, capstan, dressing trunks and the mechanical fly gallery."""

from math import cos, sin, tau
from mathutils import Vector as V
from studio import Model, dims, white, B, I, G, TIM, UP, C, D, Y
from joinery import P, L, teal, marine, claret, scroll, lamp, medallion

rope = 0xB8884C
leather = 0x613828


def mast(h, p, length, k=1):
    at = V(p)
    h.rod(at, at + Y * length, k * 0.105, 0.56, TIM, k * 0.061, n=14)
    for y, w, l in (
        (0, 0.189, 0.23),
        (0.366, 0.132, 0.053),
        (0.655, 0.123, 0.066),
        (length - 0.111, 0.101, 0.146),
        (length - 1.025, 0.089, 0.056),
    ):
        h.rod(at + Y * y, at + Y * (y + l * k), w * k, white, B, n=13)
    for j in range(6):
        h.pipe(at + Y * (0.411 + 0.036 * j), k * 0.112, 0.02, rope, D, UP, n=13, k=5)
    h.ball(at + Y * (length + 0.106), (0.119 * k, 0.117 * k, 0.119 * k), white, G, n=13, k=7)


def capstan(h, at):
    p = V(at)
    h.turn(
        I,
        p,
        [
            (0.489, 0),
            (0.503, 0.081),
            (0.416, 0.173),
            (0.34, 0.233),
            (0.351, 0.944),
            (0.467, 1.041),
            (0.451, 1.166),
        ],
        rot=UP,
        n=26,
    )
    for r, y in ((0.466, 0.126), (0.431, 1.034), (0.461, 1.158)):
        h.pipe(p + Y * y, r, 0.036, white, B, UP, n=28)
    for j in range(9):
        h.pipe(
            p + Y * (0.245 + j * 0.082), 0.365 + 0.031 * sin(2.5 * j), 0.051, rope, D, UP, n=23, k=6
        )
    for j in range(8):
        a = tau * j / 8
        q = V((cos(a), 0, sin(a)))
        h.rod(p + q * 0.37 + Y * 1.098, p + q * 0.651 + Y * 1.098, 0.042, 0.651, TIM, 0.052, n=8)
        h.ball(p + q * 0.637 + Y * 1.099, (0.067, 0.067, 0.067), white, B, n=9, k=6)
    medallion(h, p + Y * 1.189, 0.277, UP)


def port_walk():
    h = Model("Rigging")
    mast(h, dims["mast"], 7.174)
    mast(h, (8.474, 0.694, 5.093), 4.333, 0.692)
    lamp(h, (8.474, 5.115, 5.093), 0.868)
    capstan(h, (-8.291, 1.469, 1.219))
    # Ladder to the loft with bent stringers, tread irons and a top hoop.
    for s in [-1, 1]:
        z = -1.466 + 0.389 * s
        h.beam((-7.685, 1.467, z), (-6.663, 5.341, z), 0.113, 0.114, 0.821, TIM, 0.014)
        h.beam((-7.496, 1.467, z), (-6.671, 4.591, z), 0.071, 0.081, white, B, 0.011)
        h.rod((-7.664, 1.692, z), (-7.987, 2.091, z), 0.034, white, B)
        h.rod((-7.986, 2.091, z), (-6.931, 5.852, z), 0.034, white, B)
        scroll(
            h,
            [(-6.931, 5.852, z), (-6.834, 6.281, z), (-6.383, 6.016, z), (-6.383, 5.352, z)],
            0.034,
            white,
            B,
        )
    for j in range(12):
        x = -7.639 + 0.084 * j
        y = 1.724 + j * 0.312
        h.box((x, y, -1.466), (0.262, 0.064, 0.87), 0.946, TIM, 0.011)
        h.box((x - 0.131, y, -1.466), (0.029, 0.067, 0.871), white, B, 0.009)
        if j % 3 == 0:
            for s in (-1, 1):
                h.rod(
                    (x, y, -1.466 + 0.387 * s),
                    (x - 0.46, y + 0.411, -1.466 + 0.389 * s),
                    0.022,
                    white,
                    B,
                    n=6,
                )
    h.box((-6.452, 5.277, -1.691), (1.236, 0.167, 1.707), 0.87, TIM, 0.019)
    h.box((-6.505, 5.158, -1.691), (1.05, 0.094, 1.639), white, I, 0.014)
    lamp(h, (-6.792, 5.351, -2.373), 1.281)
    # Mooring lines and a belaying rail.
    for s in [-1, 1]:
        start = V((-8.681, 7.102, -0.556))
        mid = V((-8.457, 3.691, 0.748 * s))
        end = V((-9.41, 1.758, 1.376 * s))
        scroll(h, [start, start + V((-0.193, -2.16, 0)), mid, end], 0.027, rope, D, 17)
        for j in range(4):
            h.pipe(end + j * 0.042 * Y, 0.109, 0.022, rope, D, UP, n=14, k=5)
    h.rod((-8.917, 2.052, 0.131), (-7.038, 2.052, 0.131), 0.055, white, B, n=8)
    for j in range(10):
        x = -8.884 + j * 0.201
        h.rod((x, 1.917, 0.13), (x, 2.186, 0.13), 0.026, white, B, n=7)
        h.ball((x, 2.193, 0.133), (0.041, 0.047, 0.041), white, G, n=8, k=5)
        if j % 2 == 0:
            for i in (-1, 1):
                path = [
                    (
                        x + 0.063 * cos(a * tau / 16),
                        1.834 + 0.266 * sin(a * tau / 16),
                        0.149 + 0.016 * i,
                    )
                    for a in range(17)
                ]
                h.tube(path, 0.014, rope, D, n=5)
    h.finish()


def trunk(h, p, w):
    x, y, z = p
    h.box((x, y + 0.213, z), (w, 0.428, 0.548), 0.697, TIM, 0.033)
    h.box((x, y + 0.479, z), (w + 0.011, 0.113, 0.568), leather, C, 0.023)
    for s in (-1, 1):
        h.box((x + s * w * 0.338, y + 0.259, z), (0.054, 0.532, 0.571), teal, P, 0.008)
        for u in [-1, 1]:
            h.bolt((x + s * w * 0.338, y + 0.146 + 0.111 * u, z + 0.296), 0.016, G)
    h.box((x, y + 0.348, z + 0.286), (0.147, 0.149, 0.041), white, B, 0.018)
    h.bolt((x, y + 0.341, z + 0.311), 0.027, I)


def gallery():
    h = Model("Gallery")
    for sign in [-1, 1]:
        # Velvet fly ropes loop around the ends of the cornice, above the reader.
        for k in range(3):
            x = sign * (3.281 + k * 0.773)
            for j in range(2):
                u = x + 0.099 * j
                h.rod((u, 5.357, -2.44), (u + 0.03, 6.922, -2.222), 0.017, rope, D, n=6)
                h.pipe((u, 5.946 + 0.147 * j, -2.372), 0.091, 0.026, white, B, n=14)
            h.box((x, 5.548, -2.387), (0.378, 0.289, 0.582), 0.716, TIM, 0.019)
            h.box((x, 5.693, -2.387), (0.383, 0.051, 0.592), white, B)
            lamp(h, (x, 5.738, -2.417), 0.847)
        for i in range(6):
            x = sign * (0.362 + 0.394 * i)
            h.rod((x, 5.771, -1.463), (x, 6.983, -1.463), 0.047, 0.738, TIM, n=8)
            h.ring((x, 6.598, -1.488), 0.141, 0.102, 0.078, white, B, n=14)
        for k in range(3):
            x = sign * (3.735 + k * 0.373)
            h.rod((x, 7.154, -3.224), (x, 7.65 - 0.12 * k, -3.221), 0.033, white, G, n=7)
            h.ball((x, 7.666 - 0.12 * k, -3.217), (0.068, 0.071, 0.068), white, L, n=9, k=6)
        h.rod((sign * 5.712, 1.483, -2.807), (sign * 5.712, 5.31, -2.807), 0.067, white, I, n=12)
        for j in range(6):
            h.pipe((sign * 5.715, 1.829 + 0.621 * j, -2.831), 0.101, 0.031, white, B, n=16)
    trunk(h, (-7.65, 1.464, -2.219), 1.116)
    trunk(h, (-8.304, 1.466, -1.726), 0.821)
    for k in range(4):
        x = -7.071 - 0.249 * k
        h.rod(
            (x, 1.611, 0.609),
            (x + 0.083, 1.611, 1.236),
            0.119,
            claret if k % 2 == 0 else marine,
            D,
            n=15,
        )
        for z in (0.667, 1.193):
            h.pipe((x + 0.06, 1.611, z), 0.132, 0.019, leather, C, n=13)
    trunk(h, (7.917, 1.47, 0.83), 0.773)
    h.finish()


def build():
    port_walk()
    gallery()
