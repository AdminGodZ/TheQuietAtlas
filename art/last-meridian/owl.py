"""Two observatory keepers and the bows of their floating roosts."""

from math import sin, cos, pi
from random import Random
from studio import X, Y, Z, Q, V, UP, Model, G, B, white, dims, bez
from wild import blend, coat
from academy import peacock, wine, fillet, marble
from ornament import lantern


def keeper(i):
    r = Random(777 + i)
    primary = 0x9D4325 if not i else 0xA7B7C7
    shade = 0x482228 if not i else 0x424876
    light = 0xFFF2CE if not i else 0xF2F7FF
    down = 0xF39833 if not i else 0x8FA4CC
    scarf = peacock if not i else wine
    h = Model("Owl" + str(i))
    coat(
        h,
        [
            (0.163, 0.283, 0.019, 0.341, 0.424),
            (0.236, 0.472, 0, 0.416, 0.574),
            (0.437, 0.653, -0.013, 0.59, 0.604),
            (0.659, 0.683, -0.014, 0.641, 0.636),
            (0.953, 0.587, 0, 0.579, 0.633),
            (1.217, 0.437, 0.02, 0.386, 0.486),
        ],
        lambda p, k, a: blend(primary, light, max(0, cos(a)) ** 2),
        2801,
        0.038,
        38,
    )
    for j in range(7):
        for k in range(8):
            a = (k - 3.5) * 0.283 + 0.11 * (j % 2)
            w = 0.503 + 0.122 * sin(pi * j / 6)
            q = V((w * sin(a), 0.316 + 0.103 * j, w * cos(a)))
            h.ball(
                q,
                (0.103, 0.154, 0.053),
                blend(down, light, r.uniform(0.227, 0.981)),
                "Fur",
                Q(Y, a) @ Q(X, -0.231),
                9,
                6,
            )
    for d in [-1, 1]:
        for k in range(3):
            p = V((0.29 * d + (k - 1) * 0.104, 0.094, 0.271))
            h.ball(p, (0.077, 0.091, 0.199), 0xE08C24, "Enamel", Q(Y, 0.196 * (k - 1)), 10, 6)
            h.ball(p + Z * 0.179 - Y * 0.017, (0.043, 0.036, 0.076), white, B, n=8, k=5)
        h.ball((d * 0.114, 0.273, -0.543), (0.197, 0.107, 0.439), shade, "Fur", Q(Y, d * 0.257))
    h.pipe((0, 0.979, 0), 0.619, 0.117, scarf, "Wool", UP, n=31)
    h.pipe((0, 0.994, 0), 0.722, 0.031, white, G, UP, n=37)
    h.ring((0, 0.869, 0.714), 0.158, 0.103, 0.044, white, fillet, n=17)
    h.ball((0, 0.861, 0.72), (0.109, 0.11, 0.071), white, "Corona" if not i else "Aether")
    h.finish()
    h = Model("Mask" + str(i))
    coat(
        h,
        [
            (-0.446, 0.26, 0, 0.281, 0.317),
            (-0.316, 0.587, 0.074, 0.484, 0.557),
            (-0.143, 0.774, 0.047, 0.564, 0.664),
            (0.131, 0.791, 0.041, 0.596, 0.621),
            (0.379, 0.677, -0.047, 0.541, 0.546),
            (0.551, 0.491, -0.087, 0.476, 0.449),
            (0.636, 0.176, -0.113, 0.194, 0.181),
        ],
        lambda p, k, a: blend(primary, light, 0.377 * max(0, cos(a))),
        3421,
        0.033,
        39,
    )
    for d in [-1, 1]:
        q = V((0.363 * d, 0.077, 0.502))
        rot = Q(Y, d * 0.263)
        h.ball(q, (0.434, 0.451, 0.216), light, "Fur", rot, 23, 14)
        h.ball(q + rot @ Z * 0.147, (0.347, 0.34, 0.151), shade, "Fur", rot, 23, 14)
        h.pipe(q + rot @ Z * 0.226, 0.342, 0.03, white, B, rot, n=28)
        h.rod(q + rot @ X * 0.341 * d, q - V((-0.327 * d, 0.121, 0.591)), 0.031, white, G, n=8)
        for k in range(4):
            h.ball(
                (d * (0.491 + 0.076 * k), 0.441 + 0.057 * k, -0.094),
                (0.141, 0.316, 0.166),
                [light, down, primary, shade][k],
                "Fur",
                Q(Z, -0.474 * d),
                12,
                7,
            )
        for j in range(6):
            h.ball(
                (0.39 * d + 0.047 * (j - 2.5), 0.417 - 0.023 * abs(j - 3), 0.552),
                (0.079, 0.097, 0.057),
                light,
                "Fur",
                n=10,
                k=6,
            )
    h.rod((0, 0.043, 0.677), (0, -0.146, 0.89), 0.136, 0xF79F23, "Enamel", 0.019, n=9)
    h.finish()
    h = Model("Wing" + str(i))
    for j in range(12):
        h.ball(
            (0.184 + j * 0.023, -0.19 - j * 0.027, 0.311 - j * 0.077),
            (0.117, 0.391 + 0.076 * sin(j * 0.29), 0.081),
            blend(primary, shade, j / 12),
            "Fur",
            Q(X, 0.464) @ Q(Z, 0.231),
            11,
            7,
        )
        h.ball(
            (0.211 + j * 0.021, -0.11 - j * 0.014, 0.341 - j * 0.061),
            (0.132, 0.247, 0.079),
            r.choice([light, primary, down]),
            "Fur",
            Q(X, 0.186),
            11,
            7,
        )
    h.finish()


def build():
    h = Model("Roost")
    for i, at in enumerate(dims["wings"]):
        d = 2 * i - 1
        p = V(at)
        h.turn(
            marble,
            p,
            [
                (0.257, -1.183),
                (0.469, -0.809),
                (0.926, -0.437),
                (1.147, -0.306),
                (1.264, -0.081),
                (1.13, -0.011),
            ],
            0xE5BF8F,
            UP,
            n=18,
        )
        for y, w in [(-0.167, 1.261), (-0.47, 0.91), (-0.947, 0.447)]:
            h.pipe(p + Y * y, w, 0.067, white, B, UP, n=19)
        h.pipe(p + V((0, 1.47, -1.184)), 2.091, 0.137, white, fillet, n=52)
        h.pipe(p + V((0, 1.47, -1.183)), 1.817, 0.044, white, "Corona" if not i else "Aether", n=51)
        for k in range(9):
            a = pi * (k - 4) / 9
            h.rod(
                p + V((1.921 * sin(a), 1.447 + 1.921 * cos(a), -1.16)),
                p + V((2.471 * sin(a), 1.444 + 2.471 * cos(a), -1.16)),
                0.104,
                white,
                fillet,
                0.016,
                n=9,
            )
        end = V((d * 8.671 + 0.657, 20.221, -12.968))
        h.tube(
            [
                bez(p - Y * 0.771, p - Y * 1.431 - X * d * 1.813, end - Y * 2.537, end, k / 16)
                for k in range(17)
            ],
            0.131,
            white,
            fillet,
            n=9,
        )
        lantern(h, p - Y * 1.33, 0.249, "Pearl")
        keeper(i)
    h.finish()
    h = Model("Pupil")
    h.ball((0, 0, 0), (0.234, 0.247, 0.141), 0xDB7725, "Enamel", n=22, k=12)
    h.ball((0, 0.012, 0.076), (0.187, 0.216, 0.116), white, "Onyx", n=17, k=10)
    h.ball((-0.067, 0.094, 0.174), (0.048, 0.047, 0.026), white, "Wick", n=10, k=6)
    h.ball((0.031, 0.036, 0.191), (0.02, 0.02, 0.016), white, "Wick", n=7, k=4)
    h.finish()
