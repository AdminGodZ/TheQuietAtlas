"""The mycelium cabinet sits on a timber stage on the dark bank."""

from math import pi, sin, cos, tau, sqrt
from random import Random
from studio import Model, Q, Z, UP, dims, B, C, G, K, TIM, white
from ornament import lantern, arabesque
from hamlet import teal

r = Random(322)


def build():
    spec = dims["field"]
    s = spec["spacing"]
    h = Model("Nursery")
    for i in range(12):
        z = -1.028 + i * 0.209
        h.box((0, -2.796, z), (8.207, 0.156, 0.207), r.uniform(0.711, 0.993), TIM, 0.013)
    for x in [-3.84, -2.42, -1.02, 1.02, 2.42, 3.84]:
        for z in [-0.977, 1.091]:
            h.rod((x, -4.457, z), (x, -2.839, z), 0.123, 0.681, TIM, n=10)
    # Recessed mounting plate and outer band.
    h.rod((0, 0, -0.952), (0, 0, -0.128), 3.135, 0.59, TIM, n=38)
    h.rod((0, 0, -0.168), (0, 0, -0.107), 2.996, 0x17252A, C, n=52)
    h.pipe((0, 0, -0.071), 3.089, 0.079, teal, C, n=57)
    h.pipe((0, 0, -0.057), 3.018, 0.039, white, G, n=61)
    for i in range(72):
        a = i * tau / 72
        h.bolt((3.081 * cos(a), 3.081 * sin(a), 0.007), 0.034, G)
        if i % 12 == 0:
            t = a + tau / 24
            arabesque(h, (2.764 * cos(t), 2.764 * sin(t), -0.073), Q(Z, t + pi * 0.5), 0.377)
    for i, n in enumerate(spec["nodes"]):
        x = s * (n["x"] + 0.5 * n["y"])
        y = s * n["y"] * sqrt(0.75)
        h.ring((x, y, -0.007), s * 0.486, s * 0.439, 0.267, 0.516, TIM, n=31, lip=0.011)
        h.pipe((x, y, 0.124), s * 0.479, 0.014, white, B, n=32, k=4)
    for d in [-1, 1]:
        x = 3.354 * d
        h.tube(
            [
                (x, -2.862, -0.14),
                (x - d * 0.167, -1.117, -0.319),
                (x + d * 0.17, 0.314, -0.22),
                (x - d * 0.44, 1.72, -0.113),
                (x - d * 1.313, 2.415, -0.331),
            ],
            [0.211, 0.244, 0.19, 0.12, 0.044],
            1.0,
            K,
            n=11,
        )
        h.box((x, 1.228, 0.021), (0.676, 0.091, 0.126), 0.676, TIM, 0.012)
        h.rod((x, 1.24, 0.178), (x, 1.23, -0.211), 0.028, white, B)
        lantern(h, (x, 0.772, 0.18), 0.221, "Light", teal)
        for i in range(4):
            y = -2.337 + i * 0.293
            h.pipe((x - 0.064 * d, y, -0.186), 0.234, 0.034, white, B, UP, n=16)
    h.finish()
    h = Model("Root")
    h.turn(
        TIM,
        (0, 0, 0),
        [(0.449, -0.089), (0.518, -0.062), (0.525, -0.028), (0.49, 0.014), (0.37, 0.022)],
        0.993,
        n=38,
    )
    h.rod((0, 0, 0.012), (0, 0, 0.031), 0.471, 0x233336, C, n=38)
    h.pipe((0, 0, 0.029), 0.471, 0.014, white, B, n=36)
    for i in range(6):
        t = i * tau / 6 + tau / 12
        h.bolt((0.431 * cos(t), 0.431 * sin(t), 0.047), 0.021, B)
    h.finish()
    for sides in [3, 5]:
        h = Model("Seed" + str(sides))
        h.turn(C, (0, 0, 0), [(0.212, 0), (0.216, 0.036), (0.179, 0.07), (0.143, 0.08)], teal, n=24)
        h.pipe((0, 0, 0.06), 0.192, 0.023, white, G if sides == 3 else "Sea", n=23)
        for i in range(sides):
            a = i * tau / sides + pi * 0.5
            h.ball(
                (0.098 * cos(a), 0.098 * sin(a), 0.104),
                (0.084, 0.043, 0.036),
                white,
                "Light" if sides == 3 else "Sea",
                Q(Z, a),
                n=11,
                k=6,
            )
        h.ball((0, 0, 0.112), (0.059, 0.059, 0.038), white, "Wick")
        h.finish()
