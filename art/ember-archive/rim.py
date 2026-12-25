"""Volcanic island, welded basalt columns and the bronze fire bowl."""

from math import cos, sin, pi, tau
from random import Random
from studio import Model, Y, Q, V, white, scale, UP, B, G, I, dims
from dragon import A, F
from coast import Shore, Rock

r = Random(38845)
dark = [0x3A374B, 0x534959, 0x534151, 0x4B526B]
ash = [0x83706E, 0x5E4F59, 0x716161, 0x723E39]
char = [0x2F2E3E, 0x3B3140, 0x363042, 0x3D364A]


def escarpment(h, x, z, b, y, radius, material="Scoria", tilt=0.138, angles=None, n=6, colour=None):
    a = angles if angles is not None else r.random() * tau
    tint = colour or r.choice(dark)
    x1 = r.uniform(-tilt, tilt) * radius
    z1 = r.uniform(-tilt, tilt) * radius
    edge = r.uniform(-0.237, 0.139)
    w = [r.uniform(0.907, 1.117) for _ in range(n)]
    vs = []
    fs = []
    cs = []
    for j, (u, s, k) in enumerate(
        [
            (0, 1.093, 0.61),
            (0.231, 1.013, 0.71),
            (0.803, 1, 0.89),
            (0.966, 0.947, 1.01),
            (1, 0.804, 1.146),
        ]
    ):
        for i in range(n):
            t = tau * i / n + a
            d = w[i] * radius * s
            vs.append(
                (
                    x + x1 * u + d * cos(t),
                    b + (y - b) * u + edge * d * sin(t),
                    z + z1 * u + d * sin(t),
                )
            )
            cs.append(scale(tint, k * r.uniform(0.81, 1.042)))
            if j:
                p = (j - 1) * n + i
                q = (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, q + n, q))
    fs.extend([tuple(range(n)), tuple(reversed(range(n * 4, n * 5)))])
    h.part(material, vs, fs, colors=cs)


def cliff():
    h = Model("Mountain")
    land = Shore(h, Rock(ash, char, dark), 6781)
    for x, z, w, d, y in [
        (-2.019, 0.074, 6.627, 5.074, 2.326),
        (4.922, 0.721, 5.337, 5.069, 2.212),
        (0.311, -5.628, 6.412, 2.476, 1.144),
        (-7.648, -2.21, 3.872, 2.678, 2.412),
        (-8.116, 2.635, 2.799, 3.018, 1.224),
        (-3.766, 4.74, 2.241, 1.979, 1.763),
        (7.733, 4.044, 3.018, 2.476, 1.491),
        (-0.161, 4.362, 2.893, 1.889, 1.18),
        (8.561, -3.813, 1.939, 1.947, 2.374),
        (-3.117, -7.314, 3.771, 1.573, 0.553),
        (3.176, -7.347, 3.883, 1.517, 0.524),
        (-0.231, -4.893, 3.442, 1.316, 2.063),
    ]:
        land.mound(x, z, w, d, y, moss=0.417, rough=0.167)
    for x, z, y, w, n in [
        (-10.067, -0.83, 5.141, 1.071, 11),
        (-6.136, 1.876, 3.437, 0.766, 7),
        (-7.681, -3.476, 4.826, 0.98, 9),
        (-6.341, -4.176, 3.871, 0.946, 8),
        (7.574, -4.732, 5.651, 0.879, 7),
        (9.423, -2.971, 5.471, 0.96, 8),
        (10.641, 0.927, 3.316, 0.831, 8),
        (9.431, 4.139, 2.93, 0.699, 7),
        (-10.793, 3.293, 2.771, 0.969, 6),
        (-5.739, 5.628, 2.07, 0.84, 7),
        (-1.724, 4.376, 2.376, 0.671, 8),
        (-3.374, -5.036, 3.216, 0.733, 9),
        (3.021, -4.913, 2.836, 0.707, 9),
        (5.617, -5.794, 2.391, 0.744, 7),
        (-0.217, -4.612, 2.127, 0.623, 7),
    ]:
        for j in range(n):
            a = j * 2.39
            d = w * (0.196 + 1.513 * j / n)
            escarpment(
                h,
                x + d * cos(a),
                z + d * sin(a),
                -0.641,
                y * (1.189 - j * 0.704 / n) * r.uniform(0.741, 1.087),
                w * r.uniform(0.623, 0.984),
            )
    for sign in [-1, 1]:
        for row in range(7):
            x = sign * (10.46 + r.random())
            z = -3.117 + row * 1.031
            for i in range(5):
                u = x + sign * (0.596 * i)
                t = z + 0.26 * cos(i * 2.413)
                escarpment(
                    h,
                    u,
                    t,
                    -0.73,
                    r.uniform(0.519, 2.651) * (1 - i * 0.154),
                    r.uniform(0.419, 0.742),
                    tilt=0.264,
                )
    land.gravel(
        [
            (-10.53, 4.98, 0.817),
            (-8.773, 5.991, 0.417),
            (-6.517, 6.317, 0.876),
            (-5.093, 7.626, 0.479),
            (-2.73, 7.222, 0.517),
            (-1.29, 5.77, 0.861),
            (7.464, 6.651, 0.716),
            (10.387, 5.853, 0.417),
            (12.113, 4.477, 0.817),
            (8.277, -6.435, 0.896),
            (-7.313, -6.467, 0.817),
        ],
        9,
    )

    # Keep the basalt steps, the railway and the falls clear. Rounded
    # compression preserves ledges and avoids overlapping planar caps.
    def limit(y, a):
        q = a - y
        return y if q > 0.261 else a - 0.261**2 / (0.522 - q)

    def trim(x, y, z):
        if -5.117 < x < 4.773 and -9.217 < z < -6.047:
            y = limit(y, 0.917)
        if 1.014 < z < 5.881 and -10.994 < x < -6.721:
            y = limit(y, 1.097)
        if x > -1.267 and x < 7.343 and z > 5.66:
            y = limit(y, 0.471)
        if x > 4.316 and z > 0.093:
            y = limit(y, 1.886)
        if abs(x + 3.946) < 1.544 and z > 7.01:
            y = limit(y, 0.741)
        if x > -3.481 and x < 4.907 and z > 1.08:
            y = limit(y, 1.962)
        if -1.056 < x < 1.027 and z > 1.817:
            y = limit(y, max(0.826, 2.531 - z * 0.337))
        if x > 4.679 and z > 4.278:
            y = limit(y, 1.024)
        if 0.928 < x < 4.96 and 2.442 < z < 3.98:
            y = limit(y, 1.771)
        return x, -z, y

    h.verts = [trim(x, y, -z) for x, z, y in h.verts]
    h.finish()
    h = Model("Revetment")
    for i in range(37):
        x = (i - 18) * 0.351
        escarpment(h, x, -10.384, -0.56, 0.991 + 0.117 * sin(2.456 * i), 0.481, n=7)
    for sign in [-1, 1]:
        x = sign * 6.413
        for j in range(8):
            escarpment(h, x, -5.721 - 0.64 * j, -0.39, 0.914 + 0.431 * r.random(), 0.548)
    h.finish()


def bowl():
    s = dims["forge"]
    h = Model("Cauldron", s["at"])
    h.turn(
        I,
        (0, 0, 0),
        [
            (1.893, -4.411),
            (1.934, -3.161),
            (1.866, -2.319),
            (1.397, -2.137),
            (1.256, -1.799),
            (1.17, -1.643),
            (0.863, -1.449),
        ],
        white,
        UP,
        n=34,
    )
    for j in range(5):
        for i in range(19):
            a = tau * (i + 0.5 * j) / 19
            h.ring(
                (0, -3.654 + 0.346 * j, 0),
                1.969,
                1.691,
                0.331,
                r.choice(ash),
                "Scoria",
                UP,
                n=3,
                sweep=tau / 19 - 0.008,
                start=a,
                lip=0.031,
            )
    h.turn(
        A,
        (0, 0, 0),
        [
            (1.153, -2.27),
            (1.573, -1.917),
            (1.519, -1.783),
            (0.817, -1.606),
            (0.884, -1.359),
            (1.177, -1.174),
            (1.391, -0.891),
            (1.566, -0.507),
            (1.606, -0.274),
            (1.394, -0.274),
            (1.297, -0.691),
            (0.581, -0.984),
        ],
        white,
        UP,
        n=44,
    )
    # Cast lip interrupted at the mouth. The molten sheet exits through
    # the gap, not through the bronze. The trough has an open far end.
    for y, w, d, hgt, m in [
        (-0.261, 1.594, 0.259, 0.371, B),
        (-0.049, 1.643, 0.311, 0.231, A),
        (0.081, 1.672, 0.342, 0.091, F),
    ]:
        # The second gap, on the landward side, feeds the channel to the steps.
        side = 0.381
        for a, b in [(-pi / 2 + 0.421, side - 0.196), (side + 0.196, 3 * pi / 2 - 0.421)]:
            h.ring(
                (0, y, 0),
                w,
                w - d,
                hgt,
                white,
                m,
                UP,
                n=max(9, int(47 * (b - a) / tau)),
                start=a,
                sweep=b - a,
                lip=0.023,
            )
    for j in range(18):
        a = -pi + 0.461 + (pi - 0.461) * j / 9
        t = Q(Y, a)
        for y, q in [(-1.091, 1.326), (-0.451, 1.613)]:
            p = t @ V((0, y, -q))
            h.ball(p, (0.064, 0.062, 0.071), white, G if j % 3 else "Heat", t, n=9, k=5)
        path = [
            t @ V((0, y, -q))
            for y, q in [
                (-1.446, 0.816),
                (-1.218, 1.141),
                (-1.037, 1.317),
                (-0.617, 1.563),
                (-0.274, 1.63),
            ]
        ]
        h.tube(path, 0.067, white, B, n=7)
    for y, w in [(-2.117, 1.806), (-1.784, 1.514), (-1.266, 1.114), (-0.541, 1.583)]:
        h.pipe((0, y, 0), w, 0.077, white, F, UP, n=41)
    for d in [-1, 1]:
        h.box((d * 0.637, -0.129, 1.656), (0.189, 0.416, 0.941), white, A, 0.039)
        h.box((d * 0.633, 0.081, 1.651), (0.211, 0.089, 0.974), white, G, 0.027)
        h.pipe((d * 1.763, -0.481, 0.136), 0.378, 0.091, white, B, n=21)
    h.box((0, -0.303, 1.681), (1.331, 0.129, 0.782), white, B, 0.031)
    for j in range(3):
        h.pipe((0, -2.911 - 0.301 * j, 0), 1.974, 0.027, white, B, UP, n=42)
    h.finish()


def build():
    cliff()
    bowl()
