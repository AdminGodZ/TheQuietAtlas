"""Red-eyed tree frog and long-billed sunbird."""

from math import sin, cos, pi
import numpy as np
from fauna import iris, vane, groom
from sculpt import Clay, Coat, noise, ramp
from random import Random
from studio import V, Q, X, Y, Z, C, Model, bez

r = Random(279)
lime = 0x88CD20
chartreuse = 0xC7DF4E
green = 0x4EA527
blue = 0x107997
toe = 0xFF8124
cream = 0xFFF2B6


def limb(h, start, end, mid, mid2, width, col, endw):
    h.tube(
        [bez(start, mid, mid2, end, j / 12) for j in range(13)],
        [width + (endw - width) * j / 12 for j in range(13)],
        col,
        C,
        10,
    )


def build():
    h = Model("Frog")
    h.ball((0, 0.492, -0.087), (0.61, 0.401, 0.713), green, C, Q(X, -0.334), 26, 18)
    h.ball((0, 0.311, 0.147), (0.53, 0.286, 0.583), cream, C, n=23, k=16)
    for d in [-1, 1]:
        h.ball((d * 0.542, 0.397, -0.236), (0.207, 0.26, 0.496), blue, C, Q(X, -0.61), 18, 9)
        for j in range(4):
            h.ball(
                (d * 0.692, 0.404 - j * 0.028, 0.071 - 0.196 * j),
                (0.063, 0.196, 0.042),
                chartreuse,
                C,
                Q(X, -0.546),
            )
        h.ball((d * 0.638, 0.371, -0.484), (0.272, 0.287, 0.526), lime, C, Q(X, 0.431), 19, 11)
        limb(
            h,
            (d * 0.838, 0.31, -0.241),
            (d * 0.601, 0.106, -0.74),
            (d * 0.99, 0.239, -0.419),
            (d * 0.81, 0.124, -0.78),
            0.131,
            green,
            0.097,
        )
        limb(
            h,
            (d * 0.496, 0.498, 0.184),
            (d * 0.458, 0.089, 0.597),
            (d * 0.7, 0.428, 0.151),
            (d * 0.79, 0.117, 0.286),
            0.151,
            lime,
            0.071,
        )
        for i in range(4):
            at = V((d * 0.461, 0.102, 0.577))
            p = at + V(((i - 1.5) * 0.178 * d, -0.043, 0.326 - 0.069 * abs(i - 1.5)))
            limb(h, at, p, at + Y * 0.06, p - Y * 0.012, 0.041, toe, 0.026)
            h.ball(p, (0.064, 0.051, 0.064), toe, C, n=11, k=5)
            u = V((d * 0.68, 0.091, -0.662))
            t = u + V((d * (0.217 + 0.046 * i), -0.046, 0.113 * i))
            h.rod(u, t, 0.026, toe, C, n=7)
            h.ball(t, (0.047, 0.039, 0.052), toe, C, n=9, k=5)
    for i in range(57):
        a = r.uniform(0, 6.28)
        b = r.uniform(0.41, 2.6)
        q = V((0.602 * sin(a) * sin(b), 0.39 * cos(b), 0.697 * cos(a) * sin(b)))
        w = r.uniform(0.019, 0.042)
        h.ball(
            Q(X, -0.334) @ q + V((0, 0.422, -0.087)),
            (w, w, w),
            r.choice([lime, cream, chartreuse]),
            C,
            n=7,
            k=4,
        )
    # Flatten the weight-bearing toe pads against the mossy ledge.
    h.verts = [(x, y, max(z, -0.002)) for x, y, z in h.verts]
    h.finish()
    h = Model("Mask")
    # The eye ridges grow out of the skull. A single painted surface
    # carries the lips, the ivory throat and the lime crown.
    c = Clay((-0.87, -0.53, -0.71), (0.87, 0.737, 0.871), 0.021)
    c.press((0, 0.015, 0.036), (0.737, 0.444, 0.613))
    c.press((0, -0.157, 0.221), (0.691, 0.286, 0.511), soft=0.119)
    c.press((0, 0.016, 0.269), (0.683, 0.319, 0.475), soft=0.089)
    c.press((0.436, 0.322, 0.202), (0.342, 0.337, 0.307), both=True, soft=0.126)
    p, faces, n = c.skin(11600, 2)
    x, y, z = p.T
    d = noise(p, 0.043, 54)
    tone = Coat(len(p), green).lay(lime, 0.52 + 0.53 * noise(p, 0.18, 17))
    tone.lay(0xCAEA36, ramp(0.381, 0.74, z))
    tone.lay(0xF2F68A, 0.7 * ramp(0.38, 0.58, d))
    tone.lay(cream, ramp(-0.081, -0.131, y - 0.364 * x * x + 0.008 * d))
    tone.dim(1 + 0.11 * d)
    h.part(C, p, faces, colors=tone.c.tolist(), smooth=True)
    from mathutils.bvhtree import BVHTree

    tree = BVHTree.FromPolygons(p, faces)
    line = []
    for x in np.linspace(-0.591, 0.591, 37):
        y = -0.105 + 0.364 * x * x
        line.append(tree.ray_cast((x, y, 1), -Z)[0] + Z * 0.002)
    h.tube(line, [0.004 + 0.009 * sin(pi * j / 36) for j in range(37)], 0x5A3421, C, 7)
    for d in [-1, 1]:
        h.ball((d * 0.122, 0.17, 0.662), (0.036, 0.023, 0.023), 0x366E29, C)
        for i in range(5):
            h.ball(
                (d * (0.42 + i * 0.038), 0.001 + i * 0.019, 0.632 - i * 0.044),
                (0.022, 0.021, 0.017),
                cream,
                C,
                n=7,
                k=4,
            )
    h.finish()
    h = Model("Eye")
    iris(h, (0, 0, 0), 0.309, 0xFF4108, depth=0.75, pupil=0.711, shape=(0.332, 1.177), count=64)
    h.finish()
    h = Model("Plumage")
    c = Clay((-0.32, -0.496, -0.519), (0.32, 0.611, 0.623), 0.012)
    c.press((0, 0, 0), (0.226, 0.236, 0.471), rot=Q(X, -0.619))
    c.press((0, 0.264, 0.272), (0.216, 0.204, 0.217), soft=0.088)
    c.press((0, 0.087, 0.243), (0.159, 0.166, 0.164), soft=0.057)

    def colours(p, n):
        x, y, z = p.T
        coat = Coat(len(p), 0x045175)
        coat.lay(0x32CAB0, ramp(-0.09, 0.286, y - z) * 0.94)
        coat.lay(0xFFB225, ramp(0.093, -0.012, y - z * 0.57) * ramp(0.186, 0.04, y))
        coat.lay(0xEC2767, ramp(0.171, 0.328, z) * ramp(0.24, 0.159, y) * ramp(-0.057, 0.076, y))
        coat.dim(1 + 0.176 * noise(p, 0.017))
        return (
            coat.c,
            0.079 + 0.021 * ramp(0.346, -0.12, y),
            np.stack((0.479 * x, -0.625 + y * 0.63, -0.81 + 0.123 * z), 1),
        )

    groom(h, c, colours, 6000)
    for d in [-1, 1]:
        iris(
            h, (d * 0.157, 0.308, 0.409), 0.059, 0x8F4119, q=Q(Y, d * 0.836), pupil=0.572, count=28
        )
        for j in range(5):
            vane(
                h,
                (d * 0.043, -0.061, -0.179),
                (d * (0.048 + 0.051 * j), -0.236, -0.531),
                (d * (0.061 + 0.089 * j), -0.593 + 0.072 * j, -0.849 + 0.061 * j),
                Y,
                0.061,
                0x154A83 if j % 2 else 0x14876B,
                tip=0x4FDAD2,
                n=8,
            )
    limb(
        h,
        (0, 0.25, 0.477),
        (0, 0.027, 1.243),
        (0, 0.211, 0.627),
        (0, 0.193, 0.897),
        0.046,
        0x222333,
        0.006,
    )
    h.finish()
    h = Model("Feather")
    for i in range(12):
        t = i / 11
        tip = Q(Y, 0.097 * i - 0.177) @ X * (0.917 - 0.058 * max(i - 3, 0))
        vane(
            h,
            (0, 0, 0),
            (0.47, 0.103, 0.08 - t * 0.471),
            tip,
            Y,
            0.083,
            [0x04347B, 0x0F5282, 0x18A98C, 0x68C446][i // 3],
            tip=0x8DDAC2,
        )
        vane(
            h,
            (0, 0.037, 0),
            (0.26, 0.143, 0.05 - 0.161 * t),
            tip * 0.61 + Y * 0.081,
            Y,
            0.062,
            0x36B792,
            tip=0xF8CB51,
            n=6,
        )
    h.finish()
