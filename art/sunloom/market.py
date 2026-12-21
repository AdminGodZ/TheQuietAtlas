"""Landing, tiled fountain, market stalls, bunting poles and street furniture."""

from studio import Model, V, Q, X, Y, UP, white, dims, rng, B, G, C, TIM, D
from math import cos, sin, pi, tau
from ornament import steps, boardwalk, lantern
from machine import cream, green, ink, red, azure, saffron, E
from parlor import reel
from borgo import lime


def pier():
    h = Model("Pier")
    for k in range(12):
        h.box(
            (1.155, 0.568, 5.271 + k * 0.207),
            (4.244, 0.102, 0.204),
            rng.uniform(0.627, 0.967),
            TIM,
            0.018,
        )
    for x in [-0.817, 0.542, 1.876, 3.07]:
        h.box((x, 0.418, 6.45), (0.127, 0.161, 2.789), 0.674, TIM, 0.014)
        for z in [5.364, 7.434]:
            h.rod((x, -0.196, z), (x, 0.847, z), 0.118, 0.617, TIM, n=12)
            h.pipe((x, 0.747, z), 0.121, 0.019, white, B, UP, n=15)
    for j in range(8):
        h.pipe((2.653, 0.646 + j * 0.048, 6.553), 0.364 - j * 0.026, 0.023, 1.0, TIM, UP, n=26)
    for d in [-1, 1]:
        x = -0.713 if d < 0 else 3.014
        h.rod((x, 0.807, 7.357), (x, 1.478, 7.357), 0.041, ink, C)
        h.rod((x, 1.462, 7.357), (x - 0.277 * d, 1.473, 7.357), 0.027, green, E)
        lantern(h, (x - 0.26 * d, 1.219, 7.357), 0.119, "Pearl")
    steps(h, (1.05, 0.582, 6.778), (1.05, 1.959, 4.899), 1.589, 8)
    h.finish()
    h = Model("Terrace")
    for k in range(25):
        x = -0.49 + k * 0.218
        h.box((x, 1.884, 3.586), (0.212, 0.169, 2.969), rng.uniform(0.664, 1.0), TIM, 0.012)
        for d in [-1, 1]:
            h.bolt((x, 1.971, 3.585 + 1.369 * d), 0.017, B, UP)
    for d in [-1, 1]:
        z = 3.547 + 1.314 * d
        h.box((2.117, 1.722, z), (5.689, 0.199, 0.188), 0.671, TIM, 0.009)
        for x in [-0.297, 0.769, 2.214, 3.408, 4.524]:
            h.box((x, 0.824, z), (0.166, 1.589, 0.163), 0.479, TIM, 0.009)
            h.beam((x, 1.194, z), (x - 0.391, 1.688, z), 0.084, 0.097, 0.788, TIM, 0.005)
    for j in range(3):
        reel(h, (-0.23, 1.973, 2.768 + j * 0.547), 1.617, [red, azure, saffron][j])
    h.box((2.198, 2.121, 2.394), (5.242, 0.311, 0.211), green, E, 0.015)
    for i in range(15):
        x = 0.173 + i * 0.29
        h.rod((x, 2.243, 2.39), (x, 2.743, 2.39), 0.029, 0.66, TIM, n=8)
    h.rod((-0.182, 2.729, 2.39), (4.627, 2.729, 2.39), 0.054, white, B)
    for x in [2.097, 4.415]:
        h.box((x, 2.123, 4.619), (0.094, 0.389, 0.2), 0.517, TIM, 0.021)
        h.bolt((x, 2.231, 4.719), 0.029, G)
    h.rod((2.122, 2.016, 4.618), (4.379, 2.016, 4.618), 0.043, 0.824, TIM, n=11)
    h.finish()
    h = Model("Cotton")
    h.ball((0, 0, 0), (0.224, 0.273, 0.266), red, "Yarn", n=24, k=16)
    for j in range(14):
        t = tau * j / 14
        q = Q(Y, 0.586 * cos(t)) @ Q(X, t)
        h.pipe((0, 0, 0), 0.243, 0.019, 0xDF3623, D, q, n=18, k=5)
    h.finish()
    h = Model("Alameda")
    # A path joins the steps above the harbour and the shop.
    boardwalk(
        h,
        [(4.831, 1.903, 4.28), (5.926, 2.071, 4.766), (6.197, 1.133, 4.608), (7.692, 1.343, 4.489)],
        0.854,
        13,
        True,
        green,
    )
    steps(h, (-7.213, 2.262, 3.366), (-6.541, 1.191, 5.343), 0.972, 8)
    h.finish()


def fountain():
    h = Model("Basin", (-7.716, 0.826, 5.249))
    h.turn(
        lime,
        (0, 0, 0),
        [
            (1.677, -0.889),
            (1.459, -0.229),
            (1.511, 0.021),
            (1.469, 0.176),
            (1.316, 0.246),
            (1.054, 0.302),
        ],
        0xDFAD76,
        UP,
        24,
    )
    for j in range(36):
        a = j * tau / 36
        q = Q(Y, a)
        h.box(
            q @ V((0, 0.416, 1.178)),
            (0.203, 0.326, 0.304),
            cream if j % 2 == 0 else azure,
            E,
            0.008,
            q,
        )
        h.box(q @ V((0, 0.615, 1.182)), (0.213, 0.068, 0.364), cream, lime, 0.011, q)
        h.bolt(q @ V((0, 0.419, 1.344)), 0.029, G, q)
    h.turn(
        B,
        (0, 0.26, 0),
        [(0.43, 0), (0.363, 0.296), (0.246, 0.377), (0.226, 0.784), (0.336, 0.873), (0.331, 0.911)],
        white,
        UP,
        n=29,
    )
    # A raised shell with four outflows. A sun finial stands clear of the streams.
    h.turn(
        E,
        (0, 1.017, 0),
        [
            (0.213, -0.046),
            (0.614, 0.058),
            (0.743, 0.18),
            (0.761, 0.261),
            (0.641, 0.229),
            (0.416, 0.084),
        ],
        azure,
        UP,
        n=41,
    )
    h.pipe((0, 1.282, 0), 0.754, 0.037, white, G, UP, n=38)
    h.rod((0, 1.102, 0), (0, 1.691, 0), 0.133, white, B, n=16)
    for i in range(4):
        q = Q(Y, i * pi / 2)
        h.tube(
            [
                q @ V((0, y, z))
                for y, z in [(1.32, 0.096), (1.41, 0.457), (1.394, 0.711), (1.362, 0.861)]
            ],
            0.054,
            white,
            B,
            n=9,
        )
    h.ball((0, 1.736, 0), (0.217, 0.217, 0.217), white, G, n=20, k=11)
    for i in range(12):
        t = i * tau / 12
        p = V((0, 1.736, 0))
        v = V((cos(t), sin(t), 0))
        h.rod(p + 0.197 * v, p + 0.372 * v, 0.046, white, B, 0.009, n=9)
    h.finish()
    h = Model("Faucet", (-7.716, 2.559, 5.637))
    for i in range(6):
        t = i * tau / 6
        h.rod((0, 0, 0), (0.207 * cos(t), 0.207 * sin(t), 0), 0.021, white, B, n=8)
    h.rod((0, 0, 0), (0, 0, -0.153), 0.054, white, B)
    h.pipe((0, 0, 0), 0.214, 0.028, red, E, n=26)
    h.bolt((0, 0, 0.013), 0.052, G)
    h.finish()


def furniture():
    h = Model("Market")
    # The market awnings at opposite ends of the cove support drying lines.
    for x, z, y in [(-9.851, 3.887, 2.01), (9.526, 4.176, 1.257)]:
        h.box((x, y - 0.42, z), (0.466, 0.846, 1.541), cream, lime, 0.016)
        h.rod((x, y, z), (x, y + 3.711, z), 0.056, 0.836, TIM, n=9)
        h.ball((x, y + 3.742, z), (0.087, 0.138, 0.089), white, G, n=11, k=6)
        for j in range(4):
            lantern(h, (x, y + 0.817 + j * 0.761, z + 0.177), 0.159, "Pearl")
    for j in range(4):
        x = 8.244 + j * 0.242
        h.box((x, 1.382, 4.861), (0.237, 0.723, 0.544), 0.861, TIM, 0.014)
        reel(h, (x, 1.73, 4.862), 0.823, [green, red, azure, saffron][j])
    # Two giant pearl-headed pins.
    for p, end, col in [
        ((-0.312, 3.791, -1.66), (-0.732, 6.361, -1.104), red),
        ((-0.042, 3.791, -1.492), (0.719, 5.672, -1.819), azure),
    ]:
        h.rod(p, end, 0.019, white, "Brushed", n=9)
        h.ball(end, (0.124, 0.124, 0.126), col, E, n=14, k=8)
    for dx in [-0.384, 0.057, 0.462]:
        reel(
            h,
            (dx, 3.791, 1.304),
            1.186 + (dx + 0.5) * 0.7,
            [azure, red, saffron][int(dx * 3)],
        )
    x, y, z = dims["bell"]["at"]
    h.rod((x, y + 0.084, z), (x - 0.087, y + 0.084, z - 1.491), 0.042, white, B)
    h.rod((x, y + 0.007, z), (x, y + 0.082, z), 0.036, white, B)
    h.finish()
    h = Model("Bell", dims["bell"]["at"])
    h.rod((0, -0.019, 0), (0, -0.234, 0), 0.018, 0.482, TIM, n=8)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.154, -0.453),
            (0.147, -0.388),
            (0.117, -0.312),
            (0.057, -0.222),
            (0.028, -0.209),
            (0.03, -0.246),
            (0.129, -0.443),
        ],
        white,
        UP,
        23,
        True,
    )
    h.rod((0, -0.263, 0), (0, -0.921, 0), 0.016, red, D, n=6)
    h.ball((0, -0.902, 0), (0.053, 0.077, 0.054), white, G, n=10, k=6)
    h.finish()


def build():
    pier()
    fountain()
    furniture()
