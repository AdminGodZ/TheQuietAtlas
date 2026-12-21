"""Carved doorway, painted gable and a cutaway dispensary inside the stem."""

from math import sin, cos, pi
from random import Random
from studio import Model, V, Q, Y, UP, white, dims, B, G, TIM, C, K, D
from hamlet import teal, rose, bone
from ornament import roundel, lantern, blossom, leaf

rng = Random(1338)
oak = 0x824326
ink = 0x23192A
sea = 0x1E9982


def facade():
    h = Model("Shutter", (-1.132, 2.883, 1.147))
    # Cedar half-timbering follows the cut in the stem. Ring and jamb
    # are separate from the rotating round door.
    for j in range(23):
        x = (j - 11) * 0.176
        h.box((x, 1.438, -0.217), (0.172, 2.879, 0.126), rng.uniform(0.561, 0.971), TIM, 0.009)
    for x in [-1.941, 1.946, -0.971, 0.973]:
        h.box((x, 1.33, -0.068), (0.119, 2.667, 0.169), teal, C, 0.023)
        for y in [0.131, 1.783, 2.498]:
            h.box((x, y, -0.062), (0.141, 0.106, 0.191), white, B, 0.012)
            h.bolt((x, y, 0.037), 0.019, G)
    for d in [-1, 1]:
        p = V((d * 1.454, 1.467, 0.081))
        roundel(h, p, 0.43, Q(), teal, "Light", 3, 0.249)
        h.box((d * 1.451, 0.94, 0.163), (0.893, 0.133, 0.336), 0.709, TIM, 0.014)
        for j in [-1, 0, 1]:
            x = d * 1.452 + j * 0.286
            h.turn(
                C, (x, 1.011, 0.227), [(0.082, 0.011), (0.113, 0.168), (0.091, 0.186)], rose, UP, n=12
            )
            for i in range(4):
                leaf(
                    h,
                    (x, 1.16, 0.217),
                    (0.546 * sin(i * 1.7), 0.74, 0.441 * cos(i)),
                    0.214,
                    0.068,
                    0x75A52D,
                    curl=0.12,
                )
        h.box((d * 1.458, 2.171, 0.06), (0.917, 0.32, 0.057), teal, C, 0.019)
        for i in range(3):
            blossom(h, (d * 1.458 + (i - 1) * 0.23, 2.158, 0.102), 0.079, white, Q(), 6, G)
        h.box((d * 1.486, 0.19, 0.063), (0.767, 0.347, 0.053), 0.544, TIM, 0.011)
        h.beam((d * 0.737, 2.379, 0.121), (d * 1.317, 2.642, 0.121), 0.132, 0.122, 0.719, TIM, 0.009)
    h.box((0, 2.558, -0.069), (4.242, 0.173, 0.17), 0.691, TIM, 0.012)
    h.turn("Parchment", (0, 1.147, -0.136), [(0.889, -0.031), (0.889, 0.041)], white, n=51)
    h.ring((0, 1.147, 0.081), 1.081, 0.967, 0.294, 0.617, K, n=57, lip=0.041)
    h.pipe((0, 1.147, 0.219), 1.041, 0.042, white, B, n=52)
    h.finish()
    h = Model("RoundDoor", (-1.132, 4.03, 1.326))
    for i in range(-6, 7):
        x = i * 0.138
        height = 1.876 * (1 - ((abs(x) + 0.064) / 0.94) ** 2) ** 0.5
        h.box((x, 0, 0), (0.134, height, 0.085), teal, C, 0.013)
        h.box((x, 0.021, 0.039), (0.103, height * 0.904, 0.012), 0x225953, C, 0.003)
    h.pipe((0, 0, 0), 0.897, 0.062, white, "Copper", n=54)
    for y in [-0.44, 0.44]:
        h.box((0, y, 0.071), (1.514, 0.087, 0.065), 0.857, TIM, 0.008)
        for j in range(7):
            h.bolt(((j - 3) * 0.207, y, 0.109), 0.019, B)
    roundel(h, (0, 0.221, 0.116), 0.312, Q(), rose, "Parchment", 4, 0.076)
    h.pipe((0.437, -0.166, 0.191), 0.112, 0.024, white, G, n=23)
    h.rod((0.437, -0.074, 0.066), (0.437, -0.074, 0.194), 0.037, white, B)
    h.turn(B, (0, -0.241, 0.051), [(0.111, 0.017), (0.131, 0.029), (0.084, 0.064)], white, n=19)
    blossom(h, (0, -0.241, 0.136), 0.091, bone, Q(), 5, C)
    h.finish()


def flask(h, x, y, z, r, m, t=1, c=white):
    profile = [
        (0.614, 0),
        (0.826, 0.101),
        (0.963, 0.392),
        (1, 0.866),
        (0.88, 1.346),
        (0.347, 1.839),
        (0.316, 2.351),
        (0.426, 2.398),
        (0.433, 2.577),
        (0.241, 2.611),
    ]
    h.turn(m, (x, y, z), [(r * a, r * b * t) for a, b in profile], c, UP, 18)
    h.pipe((x, y + r * 2.387 * t, z), r * 0.408, r * 0.061, white, B, UP, n=14)
    h.rod((x, y + r * 2.47 * t, z), (x, y + r * 2.808 * t, z), r * 0.289, 0.776, TIM, r * 0.34, n=10)
    h.ball(
        (x, y + r * 0.893 * t, z + r * 0.972), (0.479 * r, 0.514 * r, 0.084 * r), bone, D, n=11, k=5
    )
    h.ball((x, y + r * 0.933 * t, z + r * 1.051), (0.182 * r, 0.29 * r, 0.053 * r), teal, C, n=9, k=4)


def cabinets():
    x, y, z = dims["house"]["at"]
    h = Model("Pharmacy", (x, y, z))
    for i in range(20):
        h.box(
            (0, -0.086, -1.977 + i * 0.136),
            (3.754, 0.161, 0.133),
            rng.uniform(0.516, 1.036),
            TIM,
            0.011,
        )
    h.box((0, 2.787, -0.861), (3.884, 0.134, 2.48), 0.561, TIM, 0.01)
    for j in range(23):
        h.box(((j - 11) * 0.156, 1.352, -2.041), (0.154, 2.727, 0.088), 0.724, TIM, 0.008)
    for d in [-1, 1]:
        h.box((1.811 * d, 1.362, -0.957), (0.115, 2.722, 2.175), 0x3F4C4C, D, d=0.011)
        for j in [-1, 0, 1]:
            h.box((1.728 * d, 1.363, -0.942 + j * 0.854), (0.109, 2.746, 0.118), 0.628, TIM, 0.013)
        roundel(h, (1.737 * d, 1.677, -1.373), 0.349, Q(Y, -pi / 2 * d), teal, "Light", 2, 0.093)
    for x0 in [-1.561, -0.531, 0.531, 1.561]:
        h.box((x0, 1.333, -1.779), (0.074, 2.341, 0.393), 0.483, TIM, 0.011)
    for i in range(5):
        h.box((0, 0.192 + i * 0.553, -1.801), (3.221, 0.062, 0.421), 0.833, TIM, 0.008)
        h.box((0, 0.196 + i * 0.553, -1.587), (3.261, 0.033, 0.037), white, B, 0.004)
    # Individual vellum-bound apothecary books with foil spine bands.
    for col, row in [(-1, 2), (0, 0), (1, 1), (1, 3), (-1, 0)]:
        for k in range(7):
            a = col * 1.024 + (k - 3) * 0.127
            b = 0.223 + 0.553 * row
            H = rng.uniform(0.337, 0.464)
            h.box(
                (a, b + H * 0.5, -1.779),
                (0.11, H, 0.308),
                rng.choice([rose, teal, 0x6D4A2D, 0x275F72, 0x9C5D2F, 0x553859]),
                D,
                0.007,
            )
            for level in [0.14, 0.77]:
                h.box((a, b + H * level, -1.621), (0.119, 0.021, 0.019), white, G, 0.002)
    for row in range(2):
        for j in range(3):
            x0 = (j - 1) * 0.292
            h.box((x0, 0.973 + row * 0.191, -1.719), (0.278, 0.176, 0.276), 0.753, TIM, 0.008)
            h.bolt((x0, 0.973 + row * 0.191, -1.566), 0.021, B)
    # Set the bench back so the drawer clears the closed porch wall.
    h.finish()
    z -= 0.55
    h = Model("Counter", (x, y, z))
    # Raised counter with desk lamp, scale and an assortment of leaves.
    h.box((0, 0.797, -0.418), (3.661, 0.101, 1.031), 1.0, TIM, 0.016)
    for a in [-1.637, -0.212, 0.814, 1.613]:
        h.box((a, 0.383, -0.454), (0.11, 0.764, 0.84), 0.592, TIM, 0.011)
    for a, L in [(-0.932, 1.278), (0.301, 0.89), (1.221, 0.661)]:
        h.box((a, 0.247, -0.133), (L, 0.429, 0.079), teal, C, 0.016)
        h.box((a, 0.25, -0.076), (L - 0.102, 0.346, 0.047), 0.623, TIM, 0.012)
        blossom(h, (a, 0.246, -0.039), 0.095, white, Q(), 6, G)
        if a != 0.301:
            h.box((a, 0.614, -0.134), (L, 0.239, 0.078), 0.863, TIM, 0.01)
    for d in [-1, 1]:
        lampx = 1.403 * d
        lantern(h, (lampx, 2.082, -0.252), 0.193, "Light", teal)
        h.rod((lampx, 2.488, -0.252), (lampx, 2.771, -0.252), 0.014, white, B, n=7)
    h.finish()
    h = Model("Drawer", (x + 0.281, y + 0.603, z - 0.239))
    h.box((0, -0.087, 0), (0.781, 0.046, 0.485), 0.638, TIM, 0.008)
    for d in [-1, 1]:
        h.box((d * 0.368, 0, 0), (0.049, 0.19, 0.452), 0.721, TIM, 0.009)
    h.box((0, 0.008, 0.252), (0.822, 0.226, 0.063), teal, C, 0.019)
    h.box((0, 0.014, 0.289), (0.642, 0.137, 0.017), white, B, 0.011)
    h.bolt((0, 0.017, 0.321), 0.046, G)
    for i in range(8):
        h.ball(
            ((i - 4) * 0.064, -0.037, 0.117 * sin(i * 0.991)),
            (0.067, 0.047, 0.05),
            rng.choice([rose, 0x7C9233, 0xCF7721]),
            "Reeds",
        )
    h.finish()
    h = Model("Bottles", (x, y, z + 0.55))
    for j, k in [(-1, 3), (-1, 1), (0, 3), (0, 2), (1, 2), (1, 0)]:
        for t in [-1, 0, 1]:
            a = j * 1.02 + 0.281 * t
            mat = rng.choice(["Sea", "Night", "Parchment", "Enamel"])
            flask(
                h,
                a,
                0.226 + 0.553 * k,
                -1.792,
                rng.uniform(0.081, 0.126),
                mat,
                rng.uniform(0.88, 1.27),
                0x24756D if mat == "Enamel" else white,
            )
    for i in [-1, 1]:
        flask(h, 1.261 + 0.159 * i, 0.855, -0.948, 0.144, "Enamel", 1, teal if i == 1 else rose)
    h.finish()
    h = Model("Book", (x - 0.794, y + 0.897, z - 0.376))
    for d in [-1, 1]:
        h.box((d * 0.199, 0, 0), (0.393, 0.058, 0.601), rose, C, 0.011)
        h.box((d * 0.197, 0.052, 0), (0.383, 0.069, 0.56), bone, D, 0.014)
        for i in range(9):
            h.box(
                (d * 0.191, 0.089, -0.203 + i * 0.046),
                (0.264 + 0.041 * sin(i * 3.8), 0.009, 0.009),
                oak,
                C,
                0.001,
            )
    h.finish()
    h = Model("LeafPage", (x - 0.794, y + 1.019, z - 0.376))
    h.box((0.194, 0, 0), (0.374, 0.008, 0.544), bone, D, 0.003)
    h.tube([(0.063, 0.007, -0.192), (0.203, 0.007, 0.033), (0.286, 0.007, 0.212)], 0.006, teal, C)
    for i in [1, -1]:
        h.ball(
            (0.181 + 0.044 * i, 0.012, 0.006),
            (0.048, 0.009, 0.11),
            0x487445,
            D,
            Q(Y, i * 0.697),
            n=10,
            k=5,
        )
    h.finish()
    h = Model("Globe", (x + 0.371, y + 0.879, z - 0.379))
    h.turn(
        B,
        (0, 0, 0),
        [(0.159, -0.021), (0.276, 0.007), (0.269, 0.048), (0.213, 0.089)],
        white,
        UP,
        n=29,
    )
    h.turn(
        "Glass",
        (0, 0, 0),
        [(0.212, 0.067), (0.237, 0.436), (0.21, 0.554), (0.156, 0.651), (0.03, 0.694)],
        white,
        UP,
        n=24,
    )
    h.bolt((0, 0.71, 0), 0.033, G, UP)
    h.rod((0, 0.031, 0), (0, 0.369, 0), 0.034, bone, "Reeds")
    h.turn(
        "Night",
        (0, 0.352, 0),
        [(0.139, 0), (0.106, 0.066), (0.063, 0.103), (0.019, 0.124)],
        white,
        UP,
        n=19,
    )
    h.finish()


def build():
    facade()
    cabinets()
