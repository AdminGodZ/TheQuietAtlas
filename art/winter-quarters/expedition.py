"""The field expedition. Timber trestle, marquetry and winding train."""

from math import tau, sin, cos
from mathutils import Quaternion as Q, Vector as V
from studio import Model, dims, white, B, G, I, C, TIM, X, Y, Z, UP, SIDE, polar
from glove import spline

red = 0x8C3124
oak = 0xAF603A
jade = 0x144245
umber = 0x57271C
gold = 0xFFD387
night = 0x0C2433


def trestle(spec):
    h = Model("Trestle", spec["case"])
    for j in range(-2, 3):
        z = 0.224 * j
        h.box((0, -0.058, z), (2.649 - 0.006 * j, 0.116, 0.218), 1.0 - 0.057 * (j % 3), TIM, 0.014)
        for s in (-1, 1):
            h.bolt((1.185 * s, 0, z), 0.022, B, UP)
    for s in (-1, 1):
        x = 1.132 * s
        h.box((x, -0.157, 0), (0.242, 0.096, 1.038), 0.632, TIM, 0.009)
        for sign in (-1, 1):
            xx = x + 0.067 * sign
            a = V((xx, -1.164, sign * 0.622))
            b = V((xx, -0.184, -sign * 0.32))
            h.beam(a, b, 0.125, 0.118, 0.79, TIM, 0.012)
            h.beam(a.lerp(b, 0.104), a.lerp(b, 0.19), 0.133, 0.126, white, I)
            h.beam(a.lerp(b, 0.781), a.lerp(b, 0.815), 0.137, 0.123, white, B)
        h.beam((x, -0.864, -0.437), (x, -0.864, 0.437), 0.071, 0.119, white, TIM)
        h.rod((x - 0.155, -0.512, 0), (x + 0.155, -0.512, 0), 0.056, white, B, n=8)
        h.bolt((x + 0.16 * s, -0.512, 0), 0.045, I, SIDE)
        h.beam((x, -0.531, 0.047), (x * 0.569, -0.132, 0.047), 0.07, 0.099, 0.674, TIM)
    h.box((0, -0.512, 0), (2.22, 0.074, 0.104), 0.813, TIM, 0.011)
    h.finish()


def bell(h):
    # Draw the brass throat and fluted bell past the far edge of the hinge.
    root = (1.257, 0.593, -0.357)
    q = Q(Z, -0.526) @ Q(X, 0.446) @ UP
    spline(
        h,
        [(0.945, 0.191, -0.321), (1.243, 0.197, -0.321), (1.128, 0.41, -0.456), root],
        0.063,
        white,
        B,
        14,
    )
    h.turn(
        B,
        root,
        [
            (0.068, -0.04),
            (0.077, 0.093),
            (0.103, 0.219),
            (0.133, 0.301),
            (0.183, 0.398),
            (0.251, 0.485),
            (0.34, 0.562),
            (0.428, 0.607),
            (0.48, 0.621),
            (0.485, 0.641),
            (0.461, 0.657),
            (0.39, 0.622),
            (0.291, 0.561),
            (0.215, 0.492),
            (0.146, 0.395),
            (0.111, 0.322),
            (0.072, 0.2),
            (0.055, 0.102),
            (0.053, -0.036),
        ],
        0.96,
        q,
        n=56,
        close=True,
    )
    for z, r, w in ((0.046, 0.081, 0.014), (0.244, 0.118, 0.012), (0.632, 0.487, 0.018)):
        h.pipe(V(root) + q @ Z * z, r, w, white, G, q, n=48)
    for j in range(14):
        a = j * tau / 14
        path = [
            V(root) + q @ polar(r, a, z)
            for r, z in (
                (0.095, 0.168),
                (0.131, 0.29),
                (0.179, 0.39),
                (0.251, 0.485),
                (0.342, 0.56),
                (0.465, 0.624),
            )
        ]
        h.tube(path, 0.009, white, G, 5)
    h.rod(V(root) + q @ Z * 0.034, V(root) + q @ Z * 0.046, 0.058, white, I)


def winding(h):
    q = Model("Winder", (1.079, 0.282, 0.198), parent=h.root)
    q.rod((0.018, 0, 0), (0.112, 0, 0), 0.037, white, G, n=10)
    q.beam((0.109, 0, 0), (0.109, 0, 0.168), 0.037, 0.041, white, B)
    q.turn(
        TIM,
        (0.11, 0, 0.168),
        [(0.041, 0), (0.033, 0.061), (0.068, 0.14), (0.052, 0.193), (0.02, 0.214)],
        red,
        SIDE,
        n=18,
    )
    q.finish()
    h.ring((1.081, 0.282, 0.198), 0.081, 0.041, 0.039, white, B, SIDE, n=16)
    h.rod((1.066, 0.282, 0.198), (1.097, 0.282, 0.198), 0.033, white, I)


def roll(parent, spec):
    h = Model("Roll", spec["roll"], parent=parent)
    h.rod((-0.988, 0, 0), (0.988, 0, 0), 0.026, white, I, n=18)
    h.turn(
        B,
        (0, 0, 0),
        [(0.101, -0.888), (0.113, -0.862), (0.113, 0.862), (0.101, 0.888)],
        rot=SIDE,
        n=32,
    )
    for s in (-1, 1):
        h.pipe((s * 0.861, 0, 0), 0.113, 0.012, white, G, SIDE, n=28)
    for j in range(26):
        x = (j - 12.5) * 0.064
        h.pipe((x, 0, 0), 0.112, 0.003, white, I, SIDE, n=20, k=4)
        for i in range(3):
            a = 7.321 * j + tau * i / 3
            h.rod(
                (x + 0.023, 0.107 * cos(a), 0.107 * sin(a)),
                (x + 0.023, 0.134 * cos(a), 0.134 * sin(a)),
                0.009,
                white,
                G,
                0.006,
                n=5,
            )
    h.finish()


def lid(parent, spec):
    h = Model("Lid", spec["lid"], parent=parent)
    h.box((0, 0.058, 0.51), (2.171, 0.117, 0.902), 0.557, TIM, 0.021)
    h.box((0, 0.118, 0.483), (2.052, 0.027, 0.891), 0xCC6D4C, TIM, 0.009)
    h.box((0, -0.021, 0.483), (2.022, 0.031, 0.831), jade, C, 0.012)
    for s in (-1, 1):
        h.box((1.07 * s, 0.065, 0.481), (0.039, 0.102, 0.96), white, B, 0.006)
        for z in (0.069, 0.895):
            h.box((s * 0.983, 0.137, z), (0.131, 0.022, 0.071), white, B, 0.008)
            h.bolt((s * 0.983, 0.152, z), 0.019, G, UP)
        for y in (0.135, -0.042):
            for j in range(2):
                z = 0.483 + s * (0.394 - j * 0.026)
                h.box((0, y, z), (1.974, 0.009, 0.009), white, G, 0.001)
                h.box((s * (0.982 - j * 0.024), y, 0.483), (0.01, 0.01, 0.783), white, G, 0.002)
        for z in (0.202, 0.782):
            spline(
                h,
                [
                    (0.224 * s, 0.133, 0.483),
                    (0.618 * s, 0.133, 0.392),
                    (0.64 * s, 0.133, z),
                    (0.876 * s, 0.133, z),
                ],
                0.009,
                white,
                G,
            )
            for k in range(4):
                h.ball(
                    (s * (0.478 + k * 0.091), 0.134, 0.483),
                    (0.036, 0.008, 0.09 - 0.014 * k),
                    gold,
                    C,
                    Q(Y, 0.42 * s),
                    n=8,
                    k=4,
                )
        # The underside carries a silver tree line in a painted miniature.
        # Land, ice and each reflecting ridge terminate at the chart bezel.
        for j in range(8):
            x = s * (0.478 + 0.06 * j)
            trunk = 0.347 + 0.114 * sin(0.72 * j + 1) + 0.052 * cos(j * 2.761 + s)
            y = -0.044 - 0.001 * (j % 2)
            h.rod((x, y, 0.252), (x, y, trunk + 0.114), 0.006, white, G, 0.002, n=5)
            for k in range(5):
                a = 0.294 + (trunk - 0.224) * k / 5
                for t in (-1, 1):
                    h.rod(
                        (x, y, a + 0.044),
                        (x + t * (0.045 - 0.006 * k), y, a),
                        0.009,
                        0xD0D8BC,
                        C,
                        0.002,
                        n=4,
                    )
        for i in range(4):
            x = 0.542 + 0.104 * i
            h.rod(
                (s * (x - 0.09), -0.044, 0.238 - i * 0.019),
                (s * (x + 0.127), -0.044, 0.238 - i * 0.019),
                0.004,
                gold,
                C,
                n=4,
            )
        spline(
            h,
            [
                (s * 0.439, -0.046, 0.611),
                (s * 0.672, -0.046, 0.538),
                (s * 0.671, -0.046, 0.782),
                (s * 0.938, -0.046, 0.712),
            ],
            0.006,
            white,
            G,
        )
        for j in range(13):
            h.ball(
                (
                    s * (0.497 + 0.029 * j),
                    -0.046,
                    0.701 + 0.076 * sin(j * 9.41 + s) + 0.031 * cos(j * 2.141),
                ),
                (0.007, 0.003, 0.007),
                gold,
                C,
                n=6,
                k=3,
            )
    # Distinct survey company device on the outer bookcloth.
    h.turn(B, (0, 0.132, 0.483), [(0.253, -0.004), (0.251, 0.009), (0.227, 0.019)], rot=UP, n=40)
    h.rod((0, 0.151, 0.483), (0, 0.157, 0.483), 0.212, jade, C, n=40)
    for i in range(16):
        t = tau * i / 16
        r = 0.185 if i % 4 == 0 else 0.125 if i % 2 == 0 else 0.082
        h.rod((0, 0.16, 0.483), (r * cos(t), 0.16, 0.483 + r * sin(t)), 0.034, white, G, 0.001, n=5)
    h.ball((0, 0.175, 0.483), (0.036, 0.026, 0.036), red, C)
    h.box((0, -0.012, 0.927), (2.159, 0.071, 0.079), 0.728, TIM, 0.012)
    h.box((0, -0.035, 0.957), (2.128, 0.022, 0.029), white, B, 0.004)
    for s in (-1, 1):
        h.box((s * 1.043, -0.012, 0.459), (0.068, 0.071, 0.872), 0.657, TIM, 0.009)
    h.box((0, 0.021, 0.983), (0.232, 0.121, 0.03), white, B, 0.01)
    for s in (-1, 1):
        h.ring((s * 0.63, 0, 0), 0.054, 0.027, 0.346, white, B, SIDE, n=18)
        h.box((s * 0.63, 0.037, 0.064), (0.316, 0.032, 0.114), white, B, 0.006)
    h.finish()


def build():
    spec = dims["camp"]
    trestle(spec)
    h = Model("Recorder", spec["case"])
    h.box((0, 0.151, 0), (2.151, 0.225, 0.937), 0.618, TIM, 0.034)
    for y in (0.061, 0.242):
        h.box((0, y, 0), (2.18, 0.039, 0.949), white, B, 0.009)
    h.box((0, 0.255, 0), (1.954, 0.018, 0.793), night, C, 0.004)
    for s in (-1, 1):
        h.box((1.038 * s, 0.439, 0), (0.087, 0.368, 0.926), 0.597, TIM, 0.012)
        h.box((s * 0.956, 0.314, -0.128), (0.067, 0.112, 0.212), white, B, 0.01)
        h.ring((s * 0.956, *spec["roll"][1:]), 0.084, 0.034, 0.061, white, G, SIDE, n=22)
        for t in (-1, 1):
            h.turn(
                B,
                (0.978 * s, 0, 0.391 * t),
                [(0.06, 0), (0.079, 0.026), (0.051, 0.069)],
                rot=UP,
                n=12,
            )
            h.box((1.041 * s, 0.435, 0.454 * t), (0.084, 0.372, 0.043), white, B, 0.012)
            h.bolt((1.041 * s, 0.497, 0.478 * t), 0.026, G)
            x = s * 0.63 + t * 0.221
            h.rod((x, 0.543, -0.438), (x, *spec["lid"][1:]), 0.032, white, B)
            h.ring((x, *spec["lid"][1:]), 0.055, 0.026, 0.077, white, G, SIDE, n=18)
        h.rod((0.351 * s, *spec["lid"][1:]), (0.897 * s, *spec["lid"][1:]), 0.022, white, I, n=16)
    for z in (-0.442, 0.441):
        h.box((0, 0.421, z), (2.027, 0.359, 0.052), 0.675, TIM, 0.007)
        for y in (0.279, 0.558, 0.601):
            h.box((0, y, z), (2.139, 0.021, 0.073), white, B, 0.004)
    h.box((0, 0.412, 0.466), (1.926, 0.249, 0.024), night, C, 0.006)
    for j in range(33):
        x = (j - 16) * 0.057
        h.rod((x, 0.315, 0.489), (x, 0.516, 0.489), 0.014, white, B if j % 3 else G, n=7)
    h.box((0, 0.411, 0.503), (0.296, 0.21, 0.036), white, B, 0.019)
    h.box((0, 0.422, 0.527), (0.124, 0.127, 0.022), white, I, 0.006)
    h.bolt((0, 0.422, 0.538), 0.039, G)
    h.box((0, 0.298, 0.323), (1.8, 0.087, 0.071), white, B, 0.008)
    for j in range(21):
        x = (j - 10) * 0.081
        h.beam(
            (x, 0.344, 0.317),
            (x, 0.368 - j * 0.001, 0.024 + 0.005 * j),
            0.013,
            0.057,
            white,
            G,
            0.002,
        )
        h.bolt((x, 0.351, 0.329), 0.013, I, UP)
    roll(h.root, spec)
    lid(h.root, spec)
    winding(h)
    bell(h)
    h.finish()
