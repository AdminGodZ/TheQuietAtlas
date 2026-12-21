"""Striped reef fish, ray, translucent moon jelly and ciliary skirt."""

from math import sin, cos, pi, tau
from studio import Model, white, Y, Q, UP
from octopus import out, enamel, sea, pearl


def build():
    h = Model("ReefFish")
    h.ball((0, 0, 0), (0.126, 0.236, 0.439), 0xF58422, enamel, n=15, k=10)
    for z, w in [(-0.276, 0.759), (0.147, 0.963)]:
        h.ball((0, 0, z), (0.141 * w, 0.259 * w, 0.063), 0x0A1A31, enamel, n=12, k=7)
        h.ball((0, 0, z + 0.023), (0.146 * w, 0.266 * w, 0.047), white, pearl, n=12, k=7)
    for d in [-1, 1]:
        h.ball((0.101 * d, 0.069, 0.257), (0.043, 0.058, 0.051), white, "Onyx")
        h.ball((0.132 * d, 0.084, 0.284), (0.013, 0.016, 0.017), white, "Wick", n=7, k=5)
        h.ball((0.127 * d, -0.036, -0.047), (0.027, 0.087, 0.125), 0xD42918, enamel, Q(Y, d * -0.761))
    h.finish()
    h = Model("Tail")
    h.ball((0, 0, -0.107), (0.037, 0.194, 0.147), 0xF34814, enamel)
    h.ball((0, 0, -0.186), (0.019, 0.201, 0.084), 0x151235, enamel)
    h.finish()
    h = Model("Jellyfish")
    h.turn(
        "Jelly",
        (0, 0, 0),
        [(0.681, -0.17), (0.691, 0.014), (0.587, 0.319), (0.351, 0.462), (0.091, 0.543)],
        white,
        UP,
        27,
    )
    h.ball((0, 0.009, 0), (0.293, 0.29, 0.291), white, "PinkLight", n=13, k=9)
    for i in range(16):
        u = out(i * tau / 16)
        h.tube(
            [u * (0.687 * cos(a)) + Y * 0.539 * sin(a) for a in [j * pi / 16 for j in range(9)]],
            0.018,
            white,
            pearl,
            n=5,
        )
        h.ball(u * 0.611 - Y * 0.139, (0.137, 0.126, 0.137), white, sea, n=9, k=4)
        h.tube(
            [
                u * (0.547 - 0.053 * j)
                + out(j * 0.541 + i) * 0.157
                - Y * j * (0.133 + 0.051 * sin(4 * i))
                for j in range(12)
            ],
            [0.039 - 0.003 * j for j in range(12)],
            white,
            pearl if i % 2 else "Jelly",
            n=6,
        )
    h.finish()
