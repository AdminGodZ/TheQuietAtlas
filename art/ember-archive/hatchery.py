"""The basalt grotto and a family of speckled fire newts."""

from math import sin, cos, tau, pi
from random import Random
from studio import C, Model, X, Y, Z, V, Q, B, TIM, G, UP, white, dims
from ornament import lantern
from dragon import T, E, A, F, curl, spline
from rim import escarpment, ash, char
from wild import blend, coat
from fauna import iris
from mathutils.bvhtree import BVHTree
from sculpt import Clay, Coat, ramp, noise
import numpy as np

r = Random(5296)
night = 0x162435
tangerine = 0xFD651B
lemon = 0xFFE046
peach = 0xFFE7B4


def quartz(h, p, length, radius, q, hue, shine=1):
    n = 6
    vs = []
    fs = []
    cs = []
    for j, (z, w, col) in enumerate(
        [(0, 0.761, 0.161), (0.221, 1, 0.496), (0.774, 0.931, 0.811), (1, 0.034, 1.31)]
    ):
        for i in range(n):
            a = i * tau / n
            d = w * radius
            v = V((d * cos(a), d * sin(a), z * length))
            if j == 3:
                v += V((radius * 0.163, 0, 0.021))
            vs.append(v)
            cs.append(col * (0.716 + 0.346 * cos(a + 1.6)) * shine)
            if j:
                u = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((u, b, b + n, u + n))
    fs.extend([tuple(reversed(range(n))), tuple(range(3 * n, 4 * n))])
    h.part(T, vs, fs, hue, colors=cs, at=p, rot=q)
    if radius > 0.124:
        for i in range(3):
            a = tau * i / 3
            h.rod(
                p + q @ V((radius * 0.941 * cos(a), radius * 0.941 * sin(a), length * 0.48)),
                p + q @ V((radius * 0.937 * cos(a), radius * 0.937 * sin(a), length * 0.783)),
                0.012,
                white,
                "Opal" if hue == 0x37DCDF else "Violet",
                n=5,
            )


def spires(h, p, height, count):
    for i in range(count):
        a = tau * i / count
        d = height * (0.27 * r.random())
        q = Q(Y, a) @ Q(X, -pi / 2 + 0.834 * d / height + 0.24 * r.random())
        pos = V(p) + V((d * sin(a), -0.111, d * cos(a)))
        size = height * r.uniform(0.361, 1.021)
        w = size * r.uniform(0.091, 0.228)
        c = r.choice([0x37DCDF, 0x7C7FF8, 0x9E63F9, 0xDC72F2])
        quartz(h, pos, size, w, q, c)
        if w > 0.156:
            h.ball(
                pos + q @ Z * size * 0.624,
                (w * 0.691, w * 0.647, w * 1.836),
                white,
                "Opal" if c == 0x37DCDF else "Violet",
                q,
                n=7,
                k=4,
            )


def cave():
    h = Model("Grotto")
    # Slanted blocks supporting the rock above a crystal pocket.
    x, y, z = dims["shelf"]["at"]
    for j in range(4):
        h.box(
            (x, y - 0.111 - j * 0.356, z - 0.49),
            (4.37 + 0.234 * j, 0.344, 3.97 + 0.061 * j),
            r.choice(ash),
            "Scoria",
            d=0.106,
        )
    for i in range(14):
        xx = x - 2.13 + 0.317 * i
        escarpment(h, xx, z - 2.763, -0.41, 3.947 + 1.816 * r.random(), r.uniform(0.461, 0.701))
    for sign in [-1, 1]:
        for j in range(8):
            xx = x + sign * (2.681 + 0.196 * sin(2.39 * j))
            zz = z - 2.247 + j * 0.27
            escarpment(
                h, xx, zz, -0.412, 5.05 + 0.467 * r.random() - (j - 4) ** 2 * 0.144, 0.613, n=7
            )
        for j in range(8):
            u = j / 7
            xx = x + sign * (2.024 - 1.877 * u)
            zz = z - 1.216 + 0.326 * r.random()
            h.box(
                (xx, 4.073 + 1.028 * u + 0.103 * sin(j), zz),
                (0.986, 0.981, 1.947),
                r.choice(char),
                "Scoria",
                0.164,
                Q(Z, sign * (0.226 - 0.611 * cos(u * 2))),
            )
    # Old timber setts and iron plates at each end of the lintel.
    h.box((x, 4.517, z - 0.309), (4.746, 0.271, 0.319), 0.52, TIM, 0.041)
    for sign in [-1, 1]:
        base = V((x + sign * 2.17, y, z - 0.381))
        h.beam(base, base + Y * 3.221, 0.216, 0.251, 0.441, TIM)
        h.beam(base + Y * 2.221, base + Y * 3.223 - X * 0.714 * sign, 0.179, 0.223, 0.672, TIM)
        for i in range(3):
            h.box(base + Y * (0.178 + 1.417 * i), (0.271, 0.137, 0.256), white, B, 0.016)
        h.box(base + Y * 3.241, (0.333, 0.337, 0.347), white, A, 0.018)
        p = base + Y * 2.484 + Z * 0.319
        lantern(h, p, 0.271, "Violet")
        h.beam(p + Y * 0.371, p + Y * 0.621 - Z * 0.273, 0.041, 0.057, white, B)
    h.finish()
    h = Model("Gems")
    for px, py, pz, height, n in [
        (-11.291, 1.237, 4.176, 1.662, 11),
        (-10.637, 1.237, 1.961, 2.316, 14),
        (-6.893, 1.291, 1.733, 2.447, 16),
        (-9.554, 1.411, 1.616, 1.643, 7),
        (-6.312, 1.098, 3.724, 1.552, 8),
        (-8.64, 4.924, 2.146, 1.197, 11),
        (-9.791, 4.521, 2.031, 1.726, 8),
        (-11.283, 2.136, 0.712, 2.224, 11),
        (-10.163, 1.197, 5.818, 0.783, 9),
        (-7.164, 0.811, 5.946, 1.171, 7),
        (9.83, 1.27, -0.153, 1.831, 11),
        (-7.641, 1.541, -4.737, 1.948, 16),
        (8.45, 2.141, -4.861, 1.146, 12),
    ]:
        spires(h, (px, py, pz), height, n)
    h.finish()
    h = Model("Prism", dims["shelf"]["prism"])
    h.turn(
        "Violet",
        (0, 0, 0),
        [(0.021, -0.574), (0.274, -0.147), (0.296, 0.237), (0.101, 0.49)],
        white,
        UP,
        n=7,
        smooth=False,
    )
    h.pipe((0, 0.017, 0), 0.321, 0.021, white, F, UP, n=18)
    for i in range(7):
        a = i * tau / 7
        h.rod(
            (0.311 * cos(a), -0.181, 0.311 * sin(a)),
            (0.141 * cos(a), 0.489, 0.141 * sin(a)),
            0.014,
            white,
            G,
            n=6,
        )
    h.finish()
    h = Model("CrystalHook", dims["shelf"]["prism"])
    h.rod((0, 0.517, 0), (0, 1.331, 0), 0.046, white, B, n=10)
    h.rod((0, 0.502, 0), (0, 0.593, 0), 0.149, white, G, n=14)
    h.finish()


def newt(k):
    key = "Pup" + str(k)
    main = night if k == 0 else tangerine
    marking = tangerine if k == 0 else night
    h = Model(key)

    def body(p, i, a):
        return blend(peach, main, min(1, max(0, (p.y - 0.213) * 7.08)))

    coat(
        h,
        [
            (0.109, 0.127, 0, 0.174, 0.196),
            (0.134, 0.201, -0.041, 0.292, 0.38),
            (0.204, 0.267, -0.061, 0.346, 0.417),
            (0.291, 0.269, -0.077, 0.369, 0.482),
            (0.391, 0.247, -0.049, 0.319, 0.367),
            (0.501, 0.219, 0.043, 0.241, 0.296),
            (0.571, 0.169, 0.081, 0.181, 0.214),
        ],
        body,
        0,
        n=33,
        mat=T,
    )
    for sign in [-1, 1]:
        for i in range(5):
            p = V((sign * 0.201, 0.392 - 0.021 * i, 0.177 - i * 0.131))
            h.ball(p, (0.083, 0.097 - 0.009 * i, 0.071), marking, E, n=10, k=5)
        for j in [0, 1]:
            z = 0.143 - 0.411 * j
            path = [
                (0.179 * sign, 0.34, z),
                (0.254 * sign, 0.274, z - 0.087),
                (0.364 * sign, 0.133, z - 0.089),
                (0.304 * sign, 0.057, z + 0.14),
            ]
            curl(h, path, 0.091, 0.057, T, main, 13)
            h.ball(path[-1], (0.096, 0.046, 0.106), marking, E, n=12, k=5)
            for n in [-1, 0, 1]:
                p = V(path[-1])
                q = p + V((0.137 * n, 0.001, 0.121 - 0.041 * abs(n)))
                h.rod(p, q, 0.038, marking, E, 0.024, n=7)
                h.ball(q, (0.041, 0.027, 0.042), marking, E, n=9, k=4)
    h.finish()
    h = Model(key + "Head")

    c = Clay((-0.488, -0.221, -0.413), (0.488, 0.394, 0.51), 0.013)
    c.press((0, 0.051, -0.021), (0.404, 0.222, 0.347))
    c.press((0, -0.021, 0.157), (0.354, 0.126, 0.277), soft=0.129)
    c.press((0.239, 0.123, 0.139), (0.166, 0.178, 0.153), soft=0.08, both=True)
    p, faces, n = c.skin(6400)
    x, y, z = p.T
    pattern = noise(p, 0.043, k)
    tone = Coat(len(p), main)
    tone.lay(marking, ramp(0.247, 0.527, pattern) * ramp(0.36, 0.16, z))
    tone.lay(lemon, ramp(0.63, 0.789, pattern))
    tone.lay(peach, ramp(-0.063, -0.096, y - 0.241 * x * x)).dim(1 + 0.127 * noise(p, 0.016, 156))
    h.part(C, p, faces, colors=tone.c.tolist(), smooth=True)
    p_head = p
    for sign in [-1, 1]:
        p = V((0.266 * sign, 0.147, 0.234))
        q = Q(Y, sign * 0.581)
        h.ball(p, (0.173, 0.181, 0.123), main, T, q, n=18, k=9)
        h.pipe(p + q @ Z * 0.081, 0.131, 0.019, marking, E, q, n=21, k=6)
        h.ball((0.101 * sign, 0.039, 0.407), (0.027, 0.018, 0.019), white, "Onyx", n=9, k=5)
        for j in range(5):
            u = j / 4
            h.ball(
                (sign * (0.357 + 0.021 * u), 0.012, 0.199 - 0.431 * u),
                (0.066, 0.036 + 0.031 * sin(3.41 * j), 0.053),
                marking,
                E,
                n=9,
                k=4,
            )
        for j in range(3):
            x = 0.356 * sign
            p = (x, 0.107 - 0.047 * j, -0.148 - 0.047 * j)
            q = (x + sign * 0.179, 0.309 - 0.126 * j, -0.227 - 0.067 * j)
            a, b = V(p), V(q)
            h.tube([a, a.lerp(b, 0.54) + Y * 0.024, b], [0.041, 0.027, 0.009], marking, T, 10)
            for n in range(7):
                root = a.lerp(b, 0.18 + 0.108 * n)
                for side in [-1, 1]:
                    end = root + V((sign * (0.039 + 0.02 * side), side * 0.046, -0.04))
                    h.tube(
                        [root, root.lerp(end, 0.62) + Y * 0.011, end],
                        [0.014, 0.011, 0.002],
                        0xFFB326 if k else tangerine,
                        E,
                        5,
                    )
            h.ball(q, (0.024,) * 3, lemon, E, n=9, k=5)
        h.ball((0.211 * sign, 0.251, -0.089), (0.096, 0.076, 0.104), marking, E, n=13, k=6)
        h.ball((0.111 * sign, 0.267, 0.057), (0.037, 0.021, 0.042), marking, E, n=9, k=5)
    # Place the smile on the finished skin, from one cheek to the other.
    surface = BVHTree.FromPolygons(p_head, faces)
    line = []
    for x in np.linspace(-0.262, 0.262, 29):
        lip = surface.ray_cast((x, -0.061 + 0.321 * x * x, 0.55), -Z)[0]
        line.append(lip + Z * 0.003)
    h.tube(line, [0.004 + 0.005 * sin(pi * i / 28) for i in range(29)], white, "Onyx", 6)
    h.finish()
    h = Model(key + "Tail")
    points = [
        (0, 0, 0),
        (0.036, 0.071, -0.257),
        (-0.213, 0.141, -0.517),
        (-0.484, 0.201, -0.463),
        (-0.592, 0.317, -0.276),
        (-0.481, 0.413, -0.217),
    ]
    if k:
        points = [(-x, y, z) for x, y, z in points]
    curl(h, points, 0.166, 0.026, T, main, 26, 12)
    path = [V(p) for p in points]
    for i in range(6):
        f = (i + 1) / 7
        p = spline(path, f)
        q = Z.rotation_difference((spline(path, f + 0.01) - spline(path, f - 0.01)).normalized())
        h.pipe(p, 0.165 - 0.134 * f, 0.019, marking, E, q, n=13, k=5)
    h.finish()


def build():
    cave()
    for i in [0, 1]:
        newt(i)
    h = Model("NewtEye")
    iris(h, (0, 0, 0.054), 0.128, 0xFDB22C, depth=0.809, pupil=0.61, shape=(1.09, 0.86), count=44)
    h.finish()
