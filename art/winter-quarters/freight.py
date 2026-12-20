"""Supply sledge. All moving pieces are separate rigid local frames."""

from math import pi, cos, sin
from mathutils import Quaternion as Q, Vector as V
from studio import Model, dims, white, B, G, I, C, D, TIM, X, Y, Z, UP, SIDE
from glove import spline

wine = 0x853426
linen = 0xF1D4AB
leather = 0x62311F
blue = 0x224243
black = 0x20262D


def runners(s):
    for sign in (-1, 1):
        z = sign * 0.397
        s.box((-0.093, 0.022, z), (2.065, 0.041, 0.095), white, I, 0.012)
        s.box((-0.093, 0.068, z), (2.066, 0.066, 0.088), 0.816, TIM, 0.016)
        for y, r, mat in ((0.025, 0.023, I), (0.069, 0.041, TIM)):
            spline(
                s,
                [(0.91, y, z), (1.202, y, z), (1.353, 0.456 + y, z), (0.974, 0.466 + y, z)],
                r,
                white,
                mat,
                19,
            )
        s.rod((0.95, 0.49, z), (0.9, 0.28, z), 0.035, white, I, n=8)
        for i in range(3):
            x = -0.902 + i * 0.824
            s.beam((x, 0.088, z), (x + 0.146, 0.299, z), 0.074, 0.066, white, TIM)
            s.beam((x + 0.213, 0.086, z), (x + 0.118, 0.3, z), 0.051, 0.043, white, B)
        s.box((0, 0.296, z), (1.983, 0.059, 0.084), white, TIM, 0.009)
        for x in (-0.834, 0.06, 0.844):
            s.rod((x, 0.095, z), (x, 0.311, z), 0.016, white, I, n=7)
            s.bolt((x, 0.065, z + sign * 0.041), 0.023, B)
    for j in range(6):
        z = 0.175 * (j - 2.5)
        s.box((0, 0.361, z), (2.106, 0.073, 0.168), 1.0 - 0.062 * (j % 3), TIM, 0.012)
        for x in (-0.97, 0.973):
            s.bolt((x, 0.395, z), 0.019, I, UP)
    s.rod((0.979, 0.518, -0.463), (0.979, 0.518, 0.463), 0.041, white, B, n=10)
    # Braided drag rope tied over the runner tips, coiled across the bow.
    for sign in (-1, 1):
        for i in range(4):
            s.pipe((0.979, 0.518, sign * (0.272 + i * 0.032)), 0.053, 0.017, linen, D, n=12, k=5)
        spline(
            s,
            [
                (0.979, 0.531, 0.293 * sign),
                (1.186, 0.546, 0.301 * sign),
                (1.226, 0.283, 0.111 * sign),
                (1.204, 0.177, 0),
            ],
            0.022,
            0xD6AB71,
            D,
        )
    s.rod((1.206, 0.18, -0.146), (1.206, 0.18, 0.146), 0.033, white, TIM)


def blankets(s):
    for j in range(3):
        x = 0.581 + (-1 if j == 0 else 1 if j == 1 else 0) * 0.165
        y = 0.561 if j < 2 else 0.856
        shade = (0x356563, 0x415054, wine)[j]
        s.turn(
            D,
            (x, y, 0),
            [
                (0.129, -0.474),
                (0.145, -0.467),
                (0.152, -0.409),
                (0.149, 0.386),
                (0.156, 0.416),
                (0.149, 0.454),
                (0.14, 0.463),
            ],
            shade,
            n=22,
        )
        for z in (-0.335, 0.31):
            s.pipe((x, y, z), 0.156, 0.019, leather, C, n=21, k=6)
            s.ring((x, y, z), 0.165, 0.154, 0.054, leather, C, n=19, lip=0.006)
            s.box((x + 0.091, y + 0.131, z), (0.054, 0.031, 0.063), white, B, 0.004, Q(Z, -0.659))
        for z in (-0.406, 0.391):
            s.ring((x, y, z), 0.155, 0.15, 0.021, 0xB69D73, D, n=20)
        s.tube(
            [
                (
                    x + cos(i * 0.477) * (0.123 - i * 0.0031),
                    y + sin(i * 0.477) * (0.123 - i * 0.0031),
                    0.465,
                )
                for i in range(39)
            ],
            0.012,
            linen,
            D,
            n=5,
        )
    for z in (-0.32, 0.325):
        s.tube(
            [
                (0.232, 0.419, z),
                (0.249, 0.641, z),
                (0.447, 0.945, z),
                (0.58, 1.033, z),
                (0.721, 0.95, z),
                (0.896, 0.64, z),
                (0.917, 0.424, z),
            ],
            0.016,
            leather,
            C,
            n=6,
        )


def trunk(parent, spec):
    h = Model("Trunk", spec["chest"], parent=parent)
    h.box((0, 0.057, 0), (1.076, 0.109, 0.764), 0.521, TIM, 0.016)
    h.box((0, 0.628, 0.344), (1.046, 0.056, 0.046), 0.626, TIM, 0.007)
    for s in (-1, 1):
        x = 0.514 * s
        h.box((x, 0.338, 0), (0.061, 0.533, 0.734), 0.698, TIM, 0.01)
        h.box((0, 0.338, s * 0.348), (1.069, 0.533, 0.056), 0.653, TIM, 0.012)
        h.box((0, 0.631 - 0.031, s * 0.352), (1.091, 0.03, 0.058), white, B, 0.006)
        for y in (0.084, 0.559):
            h.box((0, y, s * 0.376), (1.093, 0.047, 0.029), blue, C, 0.01)
            for xx in (-0.486, 0.484):
                h.bolt((xx, y, 0.39 * s), 0.018, G, Q(Y, pi if s < 0 else 0))
        for z in (-0.369, 0.373):
            h.box((s * 0.379, 0.328, z), (0.076, 0.576, 0.057), leather, C, 0.01)
            for y in (0.098, 0.236, 0.415, 0.544):
                h.bolt((s * 0.379, y, 0.402), 0.016, G)
        h.box((s * 0.544, 0.309, 0), (0.039, 0.23, 0.351), white, I, 0.02)
        spline(
            h,
            [
                (s * 0.55, 0.358, -0.116),
                (s * 0.605, 0.18, -0.149),
                (s * 0.605, 0.18, 0.149),
                (s * 0.55, 0.358, 0.116),
            ],
            0.019,
            white,
            B,
        )
        h.ring((s * 0.467, *spec["trunk"][1:]), 0.038, 0.017, 0.103, white, B, SIDE, n=14)
        h.box((s * 0.467, 0.609, -0.38), (0.076, 0.101, 0.046), white, B, 0.005)
    h.rod((-0.554, *spec["trunk"][1:]), (0.554, *spec["trunk"][1:]), 0.014, white, I, n=12)
    h.box((0, 0.455, 0.379), (0.167, 0.159, 0.043), white, B, 0.018)
    h.bolt((0, 0.46, 0.412), 0.034, I)
    for i, c in enumerate((0x415057, 0x934428, 0x234942)):
        h.box((-0.082, 0.167 + i * 0.108, 0.011), (0.733, 0.1, 0.496), c, D, 0.039)
        h.box((-0.082, 0.167 + i * 0.108, 0.259), (0.683, 0.026, 0.013), linen, D, 0.003)
    for i in range(3):
        q = Q(Y, 0.075 + 0.066 * i)
        h.box(
            (-0.076, 0.439 + i * 0.013, 0.019),
            (0.59, 0.014, 0.367),
            0xECC498 if i % 2 else linen,
            C,
            0.003,
            q,
        )
    h.rod((-0.021, 0.471, 0.124), (-0.021, 0.488, 0.124), 0.049, wine, C, n=14)
    h.pipe((-0.021, 0.488, 0.124), 0.034, 0.006, 0xD77243, C, UP, n=12, k=4)
    h.turn(
        B,
        (0.389, 0.112, 0),
        [(0.078, 0), (0.078, 0.292), (0.041, 0.348), (0.041, 0.386)],
        rot=UP,
        n=17,
    )
    h.rod((0.389, 0.499, 0), (0.389, 0.538, 0), 0.045, leather, C, n=9)
    h.finish()

    lid = Model("TrunkLid", spec["trunk"], parent=h.root)
    lid.box((0, 0.061, 0.41), (1.112, 0.134, 0.704), 0.632, TIM, 0.021)
    lid.box((0, 0.117, 0.387), (1.067, 0.052, 0.699), wine, C, 0.018)
    lid.box((0, -0.015, 0.369), (0.884, 0.02, 0.522), 0x1F4141, D, 0.005)
    lid.box((0, -0.026, 0.373), (0.677, 0.011, 0.424), linen, C, 0.005)
    for j in range(6):
        lid.rod(
            (-0.224, -0.033, 0.218 + j * 0.051),
            (0.156 + 0.061 * sin(1.41 * j), -0.033, 0.223 + j * 0.051),
            0.004,
            leather,
            C,
            n=4,
        )
    for s in (-1, 1):
        x = s * 0.379
        lid.ring((s * 0.291, 0, 0), 0.036, 0.018, 0.195, white, B, SIDE, n=16)
        lid.box((s * 0.291, 0.026, 0.062), (0.174, 0.027, 0.112), white, B, 0.006)
        lid.box((x, 0.142, 0.389), (0.083, 0.031, 0.698), leather, C, 0.009)
        lid.box((x, 0.072, 0.748), (0.082, 0.151, 0.04), leather, C, 0.009)
        for z in (0.112, 0.669):
            lid.bolt((x, 0.164, z), 0.018, G, UP)
        for z in (0.136, 0.637):
            lid.box((s * 0.499, 0.128, z), (0.087, 0.046, 0.116), white, B, 0.009)
    for j in range(5):
        lid.ball(
            (-0.408 + j * 0.087, 0.144, 0.166 + 0.049 * sin(j * 3.41)),
            (0.126, 0.044 + 0.025 * cos(j * 1.48), 0.109),
            white,
            "Powder",
            n=9,
            k=5,
        )
    lid.box((0, 0.066, 0.766), (0.112, 0.134, 0.039), white, B, 0.01)
    lid.finish()


def pot(spec):
    h = Model("CopperPot", spec["pot"])
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.141, -0.047),
            (0.193, -0.021),
            (0.221, 0.051),
            (0.218, 0.116),
            (0.185, 0.166),
            (0.135, 0.199),
            (0.134, 0.213),
            (0.114, 0.23),
        ],
        0.866,
        UP,
        n=36,
    )
    h.pipe((0, 0.201, 0), 0.146, 0.016, white, G, UP, n=25)
    h.turn(B, (0, 0.217, 0), [(0.141, 0), (0.13, 0.021), (0.039, 0.047)], rot=UP, n=25)
    h.ball((0, 0.284, 0), (0.049, 0.033, 0.049), white, I)
    q = Q(X, -0.108)
    for sign in (-1, 1):
        h.bolt((0.173 * sign, 0.154, 0.078), 0.024, G, q)
    h.pipe((0, 0.161, 0), 0.195, 0.014, white, I, q, n=27, sweep=pi)
    h.pipe((0, 0.161, 0), 0.195, 0.023, leather, C, q, n=11, sweep=0.929, start=1.112)
    path = [
        (-0.15, 0.066, 0.018),
        (-0.269, 0.091, 0.022),
        (-0.29, 0.147, 0.071),
        (-0.319, 0.213, 0.083),
        (-0.387, 0.246, 0.088),
    ]
    h.tube(path, [0.063, 0.057, 0.04, 0.033, 0.042], white, B, n=12)
    q = Z.rotation_difference((V(path[-1]) - V(path[-2])).normalized())
    h.pipe(path[-1], 0.038, 0.007, white, G, q, n=14)
    h.rod(path[-1], V(path[-1]) + q @ Z * 0.0024, 0.031, white, I, n=14)
    h.finish()


def build():
    spec = dims["camp"]
    sledge = Model("Sledge", spec["sledge"])
    runners(sledge)
    blankets(sledge)
    trunk(sledge.root, spec)
    sledge.finish()
    pot(spec)
