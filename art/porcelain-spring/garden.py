"""Fountain, bath pail and shore furniture."""

from math import tau, pi, sin, cos
from studio import Model, V, Q, Y, Z, UP, SIDE, white, dims, TIM, B, C, D, G
from inn import post, red, rail, lantern


def bucket():
    h = Model("Bucket")
    spec = dims["bucket"]
    u = spec["r"]
    a = spec["h"] / 2
    for i in range(19):
        h.turn(
            TIM,
            (0, 0, 0),
            [
                (u * 0.86, -a),
                (u, 0.184),
                (u, 0.216),
                (u * 0.963, 0.22),
                (u * 0.887, 0.214),
                (u * 0.78, -a),
            ],
            0.611 + 0.32 * (0.5 + 0.5 * cos(6.719 * i)),
            UP,
            3,
            True,
            tau * 0.05189,
            i * tau / 19,
        )
    for t in [-0.134, 0.118]:
        r = u * (0.861 + 0.139 * (t + a) / (0.184 + a))
        h.ring((0, t, 0), r + 0.016, r - 0.014, 0.046, white, B, UP, n=34, lip=0.006)
        for j in range(8):
            b = j * tau / 8
            h.bolt(((r + 0.021) * sin(b), t, (r + 0.021) * cos(b)), 0.013, G, Q(Y, b))
    h.rod((0, -a + 0.018, 0), (0, -a + 0.056, 0), u * 0.829, 0.726, TIM, n=24)
    # Folded cloth and a bar of hand soap travel with the pail.
    for j in range(3):
        h.box(
            (-0.037, 0.056 + j * 0.039, 0),
            (0.393, 0.053, 0.367),
            [0xBD7160, 0xF6DDAE, 0xFFF4D8][j],
            D,
            0.026,
            Q(Y, 0.14),
        )
    for d in [-1, 1]:
        h.box(
            (-0.039, 0.163, d * 0.134), (0.356, 0.008, 0.023), 0x20525E, D, d=0.001, rot=Q(Y, 0.14)
        )
    h.box((0.044, 0.177, -0.043), (0.148, 0.068, 0.089), 0xD18846, C, 0.032, Q(Y, -0.27))
    h.finish()


def fountain():
    s = dims["rocker"]
    p = V(s["at"])
    gold = 0xD29734
    green = 0x899735
    h = Model("Bamboo")
    for k in [-1, 1]:
        x, y, z = p + V((0, 0, k * 0.252))
        h.rod((x, 1.184, z), (x, 2.738, z), 0.079, green, "Bamboo", n=12)
        for y in [1.791, 2.063, 2.551, 2.696]:
            h.pipe((x, y, z), 0.081, 0.014, gold, "Bamboo", UP, n=12, k=5)
        h.rod((x, 2.716, z), (x, 2.742, z), 0.057, 0x463D17, D, n=11)
        for j in range(4):
            h.pipe((x, 2.344 - 0.019 * j, z), 0.082, 0.012, 0.467, TIM, UP, n=11, k=4)
        h.rod(p + Z * k * 0.154, p + Z * k * 0.361, 0.046, white, B, n=10)
        h.bolt(p + Z * k * 0.36, 0.056, G, Q(Y, pi if k < 0 else 0))
    src = V(s["source"])
    x, y, z = src
    h.rod((x, 0.369, 0.319), (x, 3.724, 0.319), 0.116, green, "Bamboo", n=14)
    for j in range(5):
        h.pipe((x, 1.356 + 0.574 * j, 0.319), 0.112, 0.024, gold, "Bamboo", UP, n=15, k=5)
    h.rod((x, y, 0.265), src, 0.088, gold, "Bamboo", n=14)
    h.rod(src + Z * 0.001, src + Z * 0.008, 0.067, 0x323621, C, n=12)
    for dz in [-0.772, -0.112, -0.048]:
        h.pipe(src + Z * dz, 0.091, 0.013, 0.582, TIM, n=12, k=6)
    h.finish()
    h = Model("Rocker", p)
    r = s["radius"]
    tail = s["tail"]
    mouth = s["length"] - tail
    h.turn(
        "Bamboo",
        (0, 0, 0),
        [(r, -tail), (r, mouth - 0.385), (r * 0.826, mouth - 0.385), (r * 0.826, -tail)],
        gold,
        SIDE,
        26,
        True,
    )
    # Mitred, open end of the bamboo. Keep both the inner and outer bore.
    vs = []
    fs = []
    colors = []
    for i in range(28):
        a = tau * i / 28
        for f, j in [(0, 1), (1, 1), (1, 0.827), (0, 0.827)]:
            x = mouth - 0.385 if f == 0 else mouth - 0.187 * (1 + sin(a))
            vs.append((x, j * r * sin(a), -j * r * cos(a)))
            colors.append(1.0 if j == 1 else 0.31)
    for i in range(28):
        a = i * 4
        b = (i + 1) % 28 * 4
        for j in range(3):
            fs.append((a + j, b + j, b + j + 1, a + j + 1))
    h.part("Bamboo", vs, fs, gold, colors=colors, smooth=True)
    for x in [-0.581, -0.342, -0.303, 0.147, 0.491]:
        h.pipe((x, 0, 0), r, 0.019, green if x > 0.2 else gold, "Bamboo", SIDE, n=17)
    h.rod((-tail - 0.007, 0, 0), (-0.338, 0, 0), 0.14, 0x5E4329, C, n=19)
    h.rod((0.13, 0, 0), (0.152, 0, 0), 0.124, green, "Bamboo", n=16)
    h.finish()


def landing():
    h = Model("Wharf")
    for i in range(8):
        h.box((9.356 + i * 0.206, 1.06, 6.342), (0.201, 0.111, 2.661), 0.871, TIM, 0.013)
    for d in [-1, 1]:
        for z in [5.177, 7.47]:
            post(h, 10.069 + d * 0.632, z, -0.224, 1.339, 0.103, False)
    for z in [5.217, 7.434]:
        h.box((10.044, 0.938, z), (1.762, 0.162, 0.182), 0.368, TIM, 0.017)
    rail(h, (10.788, 1.146, 5.163), (10.788, 1.146, 7.439), 7)
    for i in range(8):
        h.box(
            (9.729, 1.055 - 0.011 * i, 4.89 - 0.303 * i), (1.117, 0.143, 0.294), 0.804, TIM, 0.006
        )
    for x in [9.266, 10.167]:
        h.beam((x, 0.926, 5.074), (x, 0.842, 2.621), 0.132, 0.142, 0.592, TIM)
        post(h, x, 3.395, -0.29, 1.062, 0.084, False)
    for i in range(5):
        h.box((-4.449, 0.788, -4.66 - 0.286 * i), (1.527, 0.123, 0.28), 0.717, TIM, 0.015)
    # Curved hook and lamp at the landing.
    post(h, 10.427, 5.433, 1.117, 3.133, 0.082, False)
    h.box((10.131, 2.991, 5.436), (1.123, 0.113, 0.141), red, C, 0.012)
    h.beam((10.419, 2.617, 5.441), (10.031, 2.977, 5.441), 0.083, 0.116, 0.519, TIM)
    lantern(h, 9.727, 2.914, 5.456, 0.232, False)
    h.finish()


def build():
    fountain()
    bucket()
    landing()
    relics()


def toro(h, x, y, z, s):
    # Six-sided lanterns with pagoda caps and paper windows.
    col = 0x797E6F

    def rim(k, pr, tint=col, m="Stone", n=8):
        h.turn(m, (x, y + s * k, z), [(a * s, b * s) for a, b in pr], tint, UP, n, smooth=False)

    rim(
        0,
        [
            (0.32, 0),
            (0.379, 0.146),
            (0.362, 0.211),
            (0.284, 0.267),
            (0.242, 0.362),
            (0.148, 0.417),
            (0.123, 0.874),
            (0.166, 0.952),
        ],
    )
    rim(0.847, [(0.19, 0), (0.355, 0.12), (0.37, 0.153), (0.341, 0.227)], 0x978A72)
    rim(1.04, [(0.253, 0), (0.253, 0.391)], white, "Silk")
    for i in range(8):
        a = tau * i / 8
        h.box(
            (x + s * 0.263 * cos(a), y + s * 1.24, z + s * 0.263 * sin(a)),
            (0.055 * s, 0.437 * s, 0.055 * s),
            col,
            "Stone",
            0,
        )
    rim(
        1.417,
        [(0.339, 0), (0.456, 0.078), (0.403, 0.143), (0.267, 0.201), (0.112, 0.306)],
        0x536244,
    )
    rim(1.702, [(0.077, 0), (0.104, 0.042), (0.106, 0.112), (0.031, 0.188)])


def talisman(h, x, y, z, d):
    # Small stone foxes guard the landing, each in a vermilion bib.
    col = 0x7A7969
    h.box((x, y + 0.067, z), (0.429, 0.131, 0.482), col, "Stone", 0.026)
    h.ball((x, y + 0.356, z), (0.179, 0.281, 0.153), col, "Stone", n=15, k=9)
    h.ball((x, y + 0.595, z + 0.041), (0.214, 0.177, 0.176), 0x999681, "Stone", n=16, k=9)
    h.ball((x, y + 0.556, z + 0.185), (0.118, 0.079, 0.11), col, "Stone")
    h.ball((x, y + 0.562, z + 0.283), (0.041, 0.029, 0.031), 0x352821, C)
    h.box((x, y + 0.414, z + 0.147), (0.218, 0.143, 0.026), red, D, 0.011)
    h.pipe((x, y + 0.484, z), 0.156, 0.034, red, D, UP, n=17)
    h.ball((x, y + 0.458, z + 0.179), (0.036, 0.041, 0.032), white, G)
    for k in [-1, 1]:
        pts = [
            (x + k * 0.104, y + 0.687, z + 0.031),
            (x + k * 0.141, y + 0.77, z + 0.014),
            (x + k * 0.163, y + 0.914, z - 0.023),
        ]
        h.tube(pts, [0.092, 0.071, 0.009], col, "Stone", 12)
        h.tube(
            [V(p) + Z * off for p, off in zip(pts, [0.081, 0.049, 0.014])],
            [0.044, 0.041, 0.001],
            0x89432C,
            D,
            9,
        )
        arc = [
            (x + k * (0.061 + 0.111 * t), y + 0.599 + 0.027 * sin(pi * t), z + 0.181 - 0.043 * t)
            for t in [i / 10 for i in range(11)]
        ]
        h.tube(arc, [0.004 + 0.009 * sin(pi * i / 10) for i in range(11)], 0x231814, C, 6)
        h.tube(
            [V(p) + Y * 0.03 for p in arc],
            [0.003 + 0.009 * sin(pi * i / 10) for i in range(11)],
            red,
            D,
            5,
        )
        h.tube(
            [
                (x, y + 0.532, z + 0.291),
                (x + 0.038 * k, y + 0.513, z + 0.279),
                (x + 0.079 * k, y + 0.539, z + 0.269),
            ],
            [0.004, 0.006, 0.003],
            0x261616,
            C,
            6,
        )
        h.rod(
            (x + k * 0.081, y + 0.432, z + 0.169),
            (x + k * 0.081, y + 0.346, z + 0.169),
            0.007,
            white,
            G,
            n=6,
        )
        h.ball((x + 0.118 * k, y + 0.176, z + 0.094), (0.08, 0.08, 0.111), col, "Stone")
    h.tube(
        [
            (x, y + 0.222, z - 0.082),
            (x + d * 0.164, y + 0.249, z - 0.156),
            (x + d * 0.208, y + 0.414, z - 0.174),
            (x + d * 0.241, y + 0.557, z - 0.237),
        ],
        [0.062, 0.102, 0.089, 0.021],
        col,
        "Stone",
        n=9,
    )


def relics():
    h = Model("Shrines")
    for d in [-1, 1]:
        talisman(h, 4.324 + d * 0.817, 1.138, 8.037, d)
    for x, y, z, s in [
        (-9.68, 2.819, -0.898, 0.793),
        (-6.172, 2.369, 4.284, 0.664),
        (-5.603, 1.49, 6.641, 0.569),
        (2.625, 1.224, 6.074, 0.716),
        (8.544, 1.389, 2.767, 0.712),
        (6.039, 1.487, -1.151, 0.67),
        (-5.461, 1.009, -4.391, 0.72),
        (5.443, 1.092, -4.184, 0.716),
    ]:
        toro(h, x, y, z, s)
    # Two little lacquer clogs on the veranda, below the bell.
    for d in [-1, 1]:
        x = 1.224 + 0.176 * d
        for z in [3.197, 3.449]:
            h.box((x, 3.477, z), (0.189, 0.073, 0.073), 0.567, TIM, 0.006)
        h.box((x, 3.531, 3.31), (0.213, 0.058, 0.471), red, C, 0.024)
        for k in [-1, 1]:
            h.tube(
                [(x, 3.561, 3.174), (x + 0.038 * k, 3.652, 3.247), (x + 0.094 * k, 3.567, 3.354)],
                0.023,
                0x282B2B,
                D,
            )
    h.finish()
    h = Model("ChimeBeam")
    h.box((0.146, 9.941, 1.341), (1.62, 0.063, 0.077), 0.617, TIM, 0.012)
    for j in [0, 1]:
        x = -0.556 + j * 1.422
        h.rod((x, 9.942, 1.341), (x, 10.214, 1.341), 0.011, white, B)
    h.finish()
    for i in range(5):
        x = (i - 2) * 0.281 + 0.146
        h = Model("Chime" + str(i), (x, 9.9, 1.341))
        length = [0.757, 0.672, 0.614, 0.711, 0.774][i]
        h.rod((0, 0, 0), (0, -0.221, 0), 0.009, 0.491, D)
        h.turn(
            B,
            (0, -length, 0),
            [(0.041, 0), (0.062, 0.052), (0.048, length - 0.252), (0.02, length - 0.179)],
            white,
            UP,
            16,
        )
        for y in [0.091, 0.144]:
            h.pipe((0, -length + y, 0), 0.057, 0.011, white, G, UP, n=16)
        h.rod((0, -length - 0.118, 0), (0, -length, 0), 0.012, red, D)
        h.ball((0, -length - 0.102, 0), (0.034, 0.041, 0.034), white, G)
        h.finish()
