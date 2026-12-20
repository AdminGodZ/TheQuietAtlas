"""Platform ironwork, railway signal, hanging bells and little travel details."""

from math import pi
from studio import Model, UP, SIDE, white, B, C, G, I, TIM, D, dims
from coach import green, dark, pearl, red, petal, E
from luggage import shaft


def semaphore():
    h = Model("Signal", (8.179, 3.679, 1.682))
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.173, 0.004),
            (0.197, 0.083),
            (0.189, 0.162),
            (0.104, 0.266),
            (0.096, 0.418),
            (0.067, 0.509),
        ],
        white,
        UP,
        18,
    )
    h.rod((0, 0.387, 0), (0, 2.163, 0), 0.062, pearl, E, n=12)
    for i in range(4):
        h.rod((0, 0.507 + i * 0.305, 0), (0, 0.671 + i * 0.305, 0), 0.067, dark, E, n=12)
    h.box((0, 2.103, 0), (0.447, 0.698, 0.227), green, E, 0.038)
    h.rod((0, 2.183, 0.109), (0, 2.183, 0.171), 0.189, white, B, n=27)
    h.pipe((0, 2.183, 0.176), 0.178, 0.019, white, G, n=25)
    h.box((0, 2.514, 0.031), (0.526, 0.082, 0.377), dark, C, 0.026)
    for x in [-0.173, 0.173]:
        for y in [1.809, 2.413]:
            h.bolt((x, y, 0.124), 0.023, G)
    h.ball((0, 2.594, 0), (0.073, 0.136, 0.073), white, B)
    h.finish()
    h = Model("SignalLamp", (0, 2.183, 0.179))
    h.ball((0, 0, 0), (0.154, 0.154, 0.068), white, "Signal", n=22, k=12)
    h.finish()
    h = Model("SignalArm", (0, 1.831, 0.292))
    h.box((-0.528, 0, 0), (1.192, 0.162, 0.061), red, E, 0.012)
    for d in [-1, 1]:
        h.box((-0.821, 0, d * 0.039), (0.124, 0.161, 0.021), pearl, E, 0.004)
        h.rod((0, 0, d * 0.032), (0, 0, d * 0.067), 0.101, white, B, n=19)
    h.bolt((0, 0, 0.074), 0.049, G)
    h.finish()


def bench():
    h = Model("Seat")
    for x in [5.73, 7.51]:
        for z in [1.369, 1.867]:
            h.turn(
                E,
                (x, 3.684, z),
                [(0.081, 0), (0.061, 0.063), (0.034, 0.106), (0.041, 0.327), (0.079, 0.38)],
                dark,
                UP,
                11,
            )
        h.box((x, 4.061, 1.616), (0.071, 0.072, 0.647), white, B, 0.007)
        h.beam((x, 3.914, 1.436), (x, 4.59, 1.296), 0.061, 0.066, green, E)
        h.pipe((x, 4.207, 1.742), 0.147, 0.021, white, B, SIDE, n=21, sweep=pi, start=0)
    for i in range(5):
        h.box((6.617, 4.116, 1.367 + i * 0.124), (2.07, 0.047, 0.117), 0.818, TIM, 0.012)
    for i in range(4):
        h.box((6.617, 4.196 + i * 0.113, 1.403 - 0.021 * i), (2.086, 0.101, 0.057), 0.861, TIM, 0.009)
        for x in [5.736, 7.508]:
            h.bolt((x, 4.193 + i * 0.113, 1.441 - 0.021 * i), 0.016, B)
    petal(h, (6.626, 4.424, 1.476), 0.078)
    # Forgotten straw hat and travelling rug on the waiting bench.
    h.turn(
        TIM,
        (6.034, 4.151, 1.692),
        [(0.249, 0), (0.265, 0.032), (0.162, 0.038), (0.134, 0.127), (0.109, 0.142)],
        1.0,
        UP,
        26,
    )
    h.ring((6.034, 4.222, 1.692), 0.156, 0.132, 0.036, red, D, UP, n=21)
    for j in range(3):
        h.box(
            (7.114, 4.178 + j * 0.041, 1.617),
            (0.474, 0.041, 0.406),
            [0x697672, 0x914C39, 0xD6BF9B][j],
            D,
            0.018,
        )
    h.finish()


def bells():
    h = Model("LampPosts")
    for i, (at, d) in enumerate([(dims["bell"]["at"], 1), (dims["windbell"]["at"], -1)]):
        x, y, z = at
        w = x + 0.687 * d
        floor = 3.673 if i == 0 else 3.361
        shaft(h, w, floor, z, y - floor, 0.063)
        h.rod((w + 0.164 * d, y + 0.069, z), (x - 0.157 * d, y + 0.069, z), 0.041, green, E, n=11)
        h.rod((w, y - 0.607, z), (w - 0.382 * d, y + 0.069, z), 0.023, white, B)
        h.pipe((w - 0.088 * d, y - 0.044, z), 0.098, 0.015, white, B, n=17)
        h.ball((w, y + 0.187, z), (0.075, 0.111, 0.077), white, G)
        h.rod((x, y + 0.071, z), (x, y + 0.004, z), 0.029, white, B, n=10)
    h.finish()
    h = Model("Bell", dims["bell"]["at"])
    h.rod((0, -0.006, 0), (0, -0.161, 0), 0.02, white, B)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.17, -0.372),
            (0.171, -0.344),
            (0.134, -0.31),
            (0.091, -0.163),
            (0.071, -0.124),
            (0.032, -0.112),
            (0.027, -0.191),
            (0.111, -0.332),
            (0.143, -0.372),
        ],
        white,
        UP,
        32,
        True,
    )
    for y, r in [(-0.366, 0.174), (-0.319, 0.147), (-0.211, 0.108), (-0.171, 0.102)]:
        h.pipe((0, y, 0), r, 0.008, white, G, UP, 23, k=5)
    h.rod((0, -0.172, 0), (0, -0.893, 0), 0.012, 0xF1C074, D)
    h.ball((0, -0.39, 0), (0.046, 0.061, 0.049), white, I)
    h.rod((0, -0.766, 0), (0, -0.984, 0), 0.031, red, D, 0.054, n=9)
    h.finish()
    h = Model("Chime", dims["windbell"]["at"])
    h.rod((0, -0.007, 0), (0, -0.209, 0), 0.008, green, D)
    h.ball((0, -0.327, 0), (0.142, 0.156, 0.142), 0x84CCC3, E, n=19, k=12)
    h.pipe((0, -0.402, 0), 0.128, 0.012, white, B, UP, n=19)
    h.rod((0, -0.466, 0), (0, -0.657, 0), 0.011, white, B, n=6)
    h.box((0, -0.796, 0), (0.101, 0.313, 0.023), red, D, 0.006)
    petal(h, (0, -0.791, 0.017), 0.042)
    h.finish()


def postbox():
    h = Model("Postbox", (2.451, 3.678, 1.581))
    h.turn(
        E,
        (0, 0, 0),
        [
            (0.146, 0.026),
            (0.148, 0.132),
            (0.122, 0.174),
            (0.091, 0.387),
            (0.116, 0.453),
            (0.096, 0.511),
        ],
        dark,
        UP,
        n=16,
    )
    h.box((0, 0.751, 0), (0.499, 0.673, 0.383), red, E, 0.062)
    h.box((0, 0.882, 0.188), (0.362, 0.071, 0.054), white, I, 0.008)
    h.box((0, 0.979, 0.212), (0.416, 0.046, 0.137), red, C, 0.012)
    h.box((0, 0.674, 0.199), (0.266, 0.163, 0.026), pearl, D, 0.006)
    for j in range(4):
        h.box((0, 0.727 - j * 0.034, 0.214), (0.178, 0.011, 0.008), dark, D, 0.001)
    h.turn(E, (0, 1.063, 0), [(0.33, 0), (0.292, 0.053), (0.086, 0.162), (0.029, 0.216)], red, UP, 19)
    h.bolt((0, 0.511, 0.193), 0.032, G)
    h.finish()


def build():
    semaphore()
    bench()
    bells()
    postbox()
