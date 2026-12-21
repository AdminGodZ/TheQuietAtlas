"""Back of the workshop, with two fabric bays and six weighted treadles."""

from math import sin, cos, tau, pi
from random import Random
from studio import Model, Q, X, UP, SIDE, white, dims, TIM, C, B, G, I, D
from machine import green, ink, red, cream, E
from ornament import arabesque, lantern, blossom

r = Random(1413)


def board(s):
    h = Model("Mill")
    for j in range(25):
        x = (j - 12) * 0.394
        h.box((x, 2.421, -0.503), (0.389, 5.143, 0.189), r.uniform(0.353, 0.73), TIM, d=0.008)
        if j % 3 == 0:
            for y in [0.117, 2.446, 4.641]:
                h.bolt((x, y, -0.396), 0.023, B)
    for y in [-0.022, 1.102, 4.241, 5.147]:
        h.box((0, y, -0.196), (10.134, 0.171, 0.449), 0.618, TIM, d=0.019)
        h.box((0, y + 0.066, 0.048), (10.143, 0.024, 0.062), white, B, 0.003)
    for d in [-1, 1]:
        for x in [0, 3.441, 4.701]:
            if not x and d > 0:
                continue
            h.box((x * d, 2.684, -0.136), (0.211, 5.148, 0.451), green, E, 0.016)
            for y in [1.181, 4.14, 5.048]:
                h.box((x * d, y, -0.116), (0.249, 0.077, 0.516), white, B, 0.008)
                h.bolt((x * d, y, 0.14), 0.024, G)
        for a in [-3.721, -0.281, 3.721]:
            h.box((a * d, 5.24, 0.024), (0.211, 0.147, 1.671), 0.617, TIM, 0.009)
        lantern(h, (d * 4.637, 3.787, 0.513), 0.183)
        h.rod((d * 4.637, 4.133, 0.513), (d * 4.637, 4.291, 0.513), 0.018, white, B)
        for j in range(3):
            h.turn(
                C,
                (4.16 * d, 1.712 + j * 0.58, 0.063),
                [
                    (0.26, 0),
                    (0.27, 0.041),
                    (0.197, 0.068),
                    (0.196, 0.35),
                    (0.27, 0.376),
                    (0.26, 0.44),
                ],
                (ink, red, green)[j],
                UP,
                n=14,
            )
            h.pipe((4.16 * d, 1.929 + j * 0.58, 0.063), 0.205, 0.033, white, B, UP, n=13, k=4)
    for i in range(9):
        h.box(
            (0, -0.187, -0.921 + 0.29 * i), (10.334, 0.138, 0.286), r.uniform(0.62, 1.0), TIM, 0.011
        )
    for x in [-4.816, -3.211, -1.737, 0.024, 1.719, 3.336, 4.827]:
        h.box((x, -0.296, 0.299), (0.163, 0.117, 2.633), 0.581, TIM, 0.007)
        for z in [-0.69, 1.184]:
            h.rod((x, -1.641, z), (x, -0.281, z), 0.137, 0.623, TIM, n=10)
            h.pipe((x, -0.441, z), 0.149, 0.023, white, B, UP, n=14)
    # Countersunk timber shelves. The upper brass rail and its runners
    # leave space in front for the carved shuttle.
    for y in [4.279, 5.003]:
        h.rod((-4.827, y, 0.273), (4.827, y, 0.273), 0.049, white, B, n=13)
        for d in [-1, 1]:
            h.rod((4.733 * d, y, -0.219), (4.733 * d, y, 0.297), 0.071, green, E, n=9)
    for x0 in [s["origin"][0], s["sample"][0]]:
        y0 = s["origin"][1] + (s["rows"] - 1) * 0.5 * s["patch"]
        h.box((x0, y0, -0.087), (2.992, 2.713, 0.248), 0.414, TIM, 0.034)
        h.box((x0, y0, 0.069), (2.86, 2.518, 0.108), ink, C, 0.011)
        for d in [-1, 1]:
            h.box((x0 + 1.439 * d, y0, 0.149), (0.087, 2.617, 0.183), white, B, 0.014)
            h.box((x0 + 1.445 * d, y0, 0.244), (0.041, 2.599, 0.031), ink, C, d=0.004)
            for k in range(3):
                h.bolt((x0 + 1.446 * d, y0 + k - 0.994, 0.269), 0.032, G)
            y = y0 + 1.211 * d
            h.rod((x0 - 1.479, y, 0.214), (x0 + 1.479, y, 0.214), 0.087, 0.839, TIM, n=16)
            h.pipe((x0 + d * 1.371, y, 0.214), 0.094, 0.018, white, B, SIDE, n=13)
        h.rod((x0 - 1.297, 1.389, 0.128), (x0 + 1.297, 1.389, 0.128), 0.096, white, I, n=14)
        for j in range(7):
            x = x0 + (j - 3) * s["patch"]
            h.rod((x, 1.359, 0.112), (x, 4.161, 0.112), 0.019, white, B, n=6)
            h.ring((x, 1.379, 0.128), 0.125, 0.091, 0.128, white, B, SIDE, n=16)
    for j in range(6):
        x = (j - 2.5) * s["space"]
        h.rod((x, 0.462, 0.002), (x, 0.462, 0.537), 0.061, white, I, n=11)
        h.box((x, 0.509, 0.417), (0.734, 1.002, 0.119), ink, E, 0.013)
        for d in [-1, 1]:
            h.bolt((x + d * 0.319, 0.91, 0.477), 0.019, B)
    h.rod((3.997, 0.611, -0.309), (3.997, 0.611, 0.523), 0.081, white, I, n=9)
    h.box((3.997, 0.611, 0.107), (1.266, 1.219, 0.461), green, E, 0.023)
    # The return wheel is marked by a hook-shaped, reverse arrow.
    h.pipe((3.997, 0.611, 0.388), 0.486, 0.029, white, G, n=34, sweep=1.567 * pi, start=-0.537 * pi)
    h.beam((3.502, 0.539, 0.39), (3.412, 0.706, 0.39), 0.064, 0.062, cream, C, 0.013)
    h.beam((3.502, 0.539, 0.39), (3.665, 0.691, 0.39), 0.064, 0.062, cream, C, 0.013)
    arabesque(h, (-3.878, 0.61, 0.131), Q(), 0.847)
    h.finish()

    h = Model("Shuttle")
    h.turn(
        TIM,
        (0, 0, 0),
        [
            (0.032, -0.657),
            (0.182, -0.401),
            (0.203, -0.294),
            (0.203, 0.288),
            (0.157, 0.487),
            (0.025, 0.677),
        ],
        1.0,
        SIDE,
        19,
    )
    h.rod((-0.303, 0, 0), (0.303, 0, 0), 0.214, red, "Yarn", n=19)
    for d in [-1, 1]:
        h.pipe((d * 0.327, 0, 0), 0.206, 0.026, white, B, SIDE, n=21)
        h.box((d * 0.248, -0.136, -0.091), (0.127, 0.323, 0.117), 0.644, TIM, 0.013)
    h.box((0, -0.31, -0.134), (0.657, 0.066, 0.141), white, B, 0.014)
    h.box((0, 0, 0.223), (0.431, 0.181, 0.036), white, G, 0.008)
    blossom(h, (0, 0, 0.252), 0.079, red)
    h.finish()
    h = Model("WeftCrank", (3.997, 0.611, 0.708))
    h.rod((0, 0, -0.153), (0, 0, 0.079), 0.144, white, B, n=13)
    h.pipe((0, 0, 0), 0.321, 0.052, white, B, n=21)
    for j in range(6):
        t = tau * j / 6
        h.rod((0, 0, 0), (0.321 * cos(t), 0.321 * sin(t), 0), 0.026, green, C, n=6)
    h.rod((0, 0.321, 0), (0, 0.321, 0.368), 0.067, 0.82, TIM, n=11)
    h.bolt((0, 0.318, 0.374), 0.041, G)
    h.finish()
    h = Model("Lever")
    h.box((0, 0, 0), (0.708, 0.912, 0.162), 0.922, TIM, 0.024)
    h.box((0, 0.09, 0.098), (0.671, 0.643, 0.048), green, E, 0.019)
    h.box((0, -0.263, 0.112), (0.649, 0.175, 0.051), white, B, 0.012)
    h.box((0, 0.069, 0.131), (0.566, 0.231, 0.059), 0.783, TIM, 0.021)
    for d in [-1, 1]:
        h.bolt((d * 0.269, -0.262, 0.141), 0.029, G)
    h.finish()


def awning():
    h = Model("LoomAwning")
    for i in range(27):
        x = (i - 13) * 0.398
        dye = red if i % 2 else cream
        h.box((x, 5.456, -0.044), (0.396, 0.049, 2.094), dye, D, d=0.007, rot=Q(X, 0.148))
        h.box((x, 5.229, 0.996), (0.393, 0.159, 0.046), dye, D, d=0.008)
        h.ball((x, 5.147, 0.997), (0.197, 0.11, 0.027), dye, D, n=10, k=6)
    h.finish()


def build():
    board(dims["mill"])
    awning()
