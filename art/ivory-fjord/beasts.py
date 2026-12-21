"""A harbour seal and two pups on the pressure ridge."""

from math import sin, cos
from random import Random
from studio import V, Q, Y, Z, X, UP, Model, dims, white
from wild import coat, blend
from glacier import ice, snow, pale

r = Random(191)


def build():
    for j, dye in enumerate([0x637588, 0xFFF6D8]):
        h = Model("Seal" + str(j))

        def tint(p, j, a):
            return blend(dye, 0xFFF4D3, max(0, cos(a) - 0.277) * 1.243)

        coat(
            h,
            [
                (0.029, 0.274, -0.216, 0.461, 0.877),
                (0.081, 0.469, -0.181, 0.671, 1.217),
                (0.363, 0.574, -0.079, 0.743, 1.254),
                (0.571, 0.507, 0.117, 0.604, 1.161),
                (0.72, 0.416, 0.269, 0.448, 0.767),
                (0.937, 0.321, 0.361, 0.324, 0.46),
                (1.071, 0.263, 0.374, 0.227, 0.267),
            ],
            tint,
            1631,
            0.024,
            n=32,
        )
        for s in [-1, 1]:
            h.ball(
                (s * 0.539, 0.177, 0.24),
                (0.171, 0.094, 0.536),
                dye,
                "Fur",
                Q(Y, -0.736 * s) @ Q(X, 0.111),
                18,
                9,
            )
            h.ball(
                (s * 0.173, 0.231, -1.373),
                (0.234, 0.081, 0.457),
                dye,
                "Fur",
                Q(Y, -0.287 * s) @ Q(X, 0.196),
                19,
                9,
            )
            for i in range(4):
                h.ball(
                    (s * (0.766 + 0.068 * i), 0.103, 0.693 - 0.047 * i),
                    (0.041, 0.042, 0.121),
                    dye,
                    "Fur",
                    Q(Y, 0.747 * s),
                    7,
                    5,
                )
        if not j:
            for _ in range(64):
                t = r.uniform(-1.29, -0.107)
                s = r.choice([-1, 1])
                a = r.uniform(0.2, 1.3)
                f = (1.37 + t) * 0.307 + 0.129
                at = V((f * s * sin(a), 0.364 + f * 0.93 * cos(a) + t * 0.094, t))
                w = r.uniform(0.036, 0.079)
                h.ball(at, (w, 0.044, w * 1.139), 0x33445A, "Fur", Q(Z, -a * s), 6, 4)
        h.finish()
        h = Model("Muff" + str(j))
        coat(
            h,
            [
                (-0.336, 0.19, 0, 0.261, 0.243),
                (-0.274, 0.334, 0, 0.33, 0.377),
                (-0.081, 0.476, 0, 0.434, 0.414),
                (0.163, 0.436, 0, 0.384, 0.403),
                (0.264, 0.368, -0.01, 0.276, 0.363),
                (0.353, 0.217, -0.016, 0.143, 0.226),
                (0.379, 0.099, -0.017, 0.077, 0.106),
            ],
            tint,
            2077,
            0.022,
            31,
        )
        for d in [-1, 1]:
            h.ball((0.119 * d, -0.111, 0.424), (0.176, 0.143, 0.116), 0xFFF1D3, "Fur", n=15, k=11)
            h.tube(
                [(0, -0.134, 0.526), (d * 0.058, -0.181, 0.523), (d * 0.161, -0.174, 0.523)],
                0.009,
                0x512A24,
                "Fur",
                5,
            )
            for i in range(6):
                p = V((0.163 * d, -0.083 - 0.021 * i, 0.507))
                h.tube(
                    [
                        p,
                        p + V((0.224 * d, 0.016, 0.146)),
                        p + V((0.477 * d, 0.083 - 0.043 * i, 0.224)),
                    ],
                    [0.006, 0.006, 0.001],
                    0xD4CAAA,
                    "Fur",
                    4,
                )
        h.ball((0, -0.029, 0.519), (0.082, 0.056, 0.04), white, "Onyx")
        h.finish()
    h = Model("SealEye")
    h.ball((0, 0, 0), (0.081, 0.092, 0.071), white, "Onyx", n=15, k=9)
    h.ball((-0.023, 0.024, 0.067), (0.023, 0.023, 0.02), white, "Wick")
    h.finish()
    h = Model("Ledge")
    for x, y, z, _, w in dims["seals"]:
        y -= 0.029
        h.turn(
            ice,
            (x, y, z),
            [(w * 1.181, -y - 0.276), (w * 1.223, -0.181), (w * 1.187, -0.081)],
            pale,
            UP,
            n=9,
            smooth=False,
        )
        h.turn(
            snow,
            (x, y, z),
            [(w * 1.197, -0.162), (w * 1.223, -0.073), (w * 1.155, -0.013)],
            white,
            UP,
            n=13,
        )
    h.finish()
