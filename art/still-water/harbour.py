"""Marine fittings. The hull stations and the mooring hardware share SI
dimensions with the buoyancy and collision solver in the browser."""

from math import pi, sin, cos, sqrt, tau
from mathutils import Quaternion as Q, Vector as V
from studio import B, C, G, I, Model, R, SIDE, TIM, UP, X, Y, Z, dims, rng, white


def skiff():
    boat = dims["boat"]
    rows = boat["stations"]
    h = Model("Skiff", boat["origin"], Q(Y, boat["heading"]))
    L = boat["length"] / 2

    # Cold-moulded inner skin and seven individually sprung lapstrakes
    # on each side. The resulting curve also defines the collider.
    def station(row, s, t, height=0, extra=0):
        z, w, y, b = row
        return V((s * ((w + extra) * t), y + (b - y) * t**2.18 + height, z))

    for s in (-1, 1):
        for j in range(7):
            f0 = (j / 7) ** 0.71
            f1 = ((j + 1) / 7) ** 0.71
            vs = []
            fs = []
            uv = []
            tones = []
            for i, row in enumerate(rows):
                z, w, keel, rim = row
                # Offset along the SECTION NORMAL. Offsetting in fixed X and
                # Y directions would turn the plank inside out at the bilge.
                for n, (t, e, shade) in enumerate(
                    [
                        (f0, 0.002, 0.408),
                        (f0, 0.024, 0.823),
                        (f1 - 0.007, 0.013, 1.0),
                        (f1, 0.011, 0.629),
                        (f1, -0.011, 0.705),
                        (f0, -0.011, 0.863),
                    ]
                ):
                    normal = V((s * 2.18 * (rim - keel) * t**1.18, -w, 0)).normalized()
                    v = station(row, s, t) + normal * e
                    vs.append(v)
                    tones.append(shade)
                    uv.append((v.z * 0.317 + j * 0.14, 0.163 * j + n * 0.042))
                    if i:
                        l = i * 6 + n
                        q = i * 6 + (n + 1) % 6
                        face = (l - 6, l, q, q - 6)
                        fs.append(face if s < 0 else tuple(reversed(face)))
            ends = [tuple(range(6)), tuple(reversed(range(len(vs) - 6, len(vs))))]
            fs.extend(ends if s < 0 else [tuple(reversed(end)) for end in ends])
            h.part(TIM, vs, fs, rng.uniform(0.61, 0.94), uv, tones)
            if j in (3, 5, 6):
                points = [station(p, s, f1, 0.003, 0.018) for p in rows]
                h.tube(points, 0.012 if j < 6 else 0.034, 0.72 if j < 6 else 1.0, TIM)
                for i in range(2, 32, 3):
                    p = station(rows[i], s, f1 - 0.023, 0.012, 0.026)
                    h.bolt(p, 0.011, B, Q(Y, s * pi / 2))
        # Gunwale, rubbing strip, inner edge and worn bronze stem bands.
        rail = [station(p, s, 1, 0.026, 0.009) for p in rows]
        h.tube(rail, 0.028, white, TIM, 10)
        h.tube([station(p, s, 0.995, -0.032, 0.033) for p in rows], 0.009, 0.816, B)
        h.tube([station(p, s, 0.937, 0.039, -0.01) for p in rows], 0.018, 0.827, TIM)
        stem = s * L
        h.rod((0, 0.185, stem), (0, 0.782, stem), 0.053, 0.53, TIM, 0.065, 12)
        for y in [0.519, 0.606, 0.704]:
            h.pipe((0, y, stem), 0.062, 0.008, white, B, UP, 16, k=5)
        h.rod((0, 0.766, stem), (0, 0.81, stem), 0.064, white, B, 0.048, 16)
    h.tube([(0, y + 0.004, z) for z, w, y, b in rows], 0.032, 0.406, TIM)
    for j, row in enumerate(rows[3:-2:2]):
        z, w, y, top = row
        path = [station(row, -1 if i < 0 else 1, abs(i) * 0.122, 0.027, -0.036) for i in range(-8, 9)]
        h.tube(path, 0.024, 0.78, TIM)
        if j % 4 == 0:
            for s in [-1, 1]:
                h.rod(
                    (s * w * 0.917, top - 0.161, z), (s * w * 0.92, top + 0.019, z), 0.029, white, B
                )
    # Battens follow the narrowing bilge. The shorter outer floor boards
    # end before the rising hull, even at the tips of the planks.
    for z, w in [(-0.543, 0.637), (0, 0.743), (0.543, 0.637)]:
        h.box((0, 0.068, z), (w, 0.043, 0.064), 0.528, TIM)
    for i in range(-2, 3):
        length = [2.203, 1.963, 1.297][abs(i)]
        h.box([0.139 * i, 0.113, 0], [0.131, 0.047, length], rng.uniform(0.662, 0.949), TIM, 0.007)
        for sign in [-1, 1]:
            h.rod(
                (i * 0.139, 0.134, 0.543 * sign),
                (i * 0.139, 0.14, 0.543 * sign),
                0.009,
                white,
                B,
                n=8,
            )
    for j in (-1, 0, 1):
        z = j * 0.799
        width = 1.152 - 0.333 * abs(j)
        h.box([0, 0.356, z], [width, 0.059, 0.241], 1.0, TIM, 0.013)
        for s in [-1, 1]:
            h.box([s * (width * 0.5 - 0.064), 0.315, z], [0.079, 0.058, 0.269], 0.46, TIM)
            for dz in [-0.072, 0.072]:
                h.rod(
                    [s * (width * 0.5 - 0.067), 0.382, z + dz],
                    [s * (width * 0.5 - 0.067), 0.39, z + dz],
                    0.013,
                    white,
                    B,
                    n=6,
                )
    # Paired paddles in chocks on the thwarts.
    for s in [-1, 1]:
        x = s * 0.236
        h.rod([x, 0.418, -0.619], [x, 0.418, 1.053], 0.026, 0.822, TIM, 0.031)
        h.rod([x, 0.423, 0.817], [x, 0.423, 1.073], 0.036, 0.71, TIM)
        for j in range(16):
            h.pipe([x, 0.422, 0.546 + 0.012 * j], 0.029, 0.008, 0xB79B69, R, n=9, k=4)
        blade = [(-1.323, 0.066), (-1.264, 0.09), (-0.791, 0.081), (-0.64, 0.046), (-0.56, 0.026)]
        vs = []
        fs = []
        for i, (z, b) in enumerate(blade):
            for dx, dy in [
                (-b, 0),
                (-b * 0.827, 0.016),
                (0, 0.026),
                (b * 0.827, 0.016),
                (b, 0),
                (0, -0.008),
            ]:
                vs.append((x + dx, 0.408, z))
            for j in range(6):
                if i:
                    p = 6 * i + j
                    q = 6 * i + (j + 1) % 6
                    fs.append((p - 6, p, q, q - 6))
        h.part(TIM, vs, fs, white)
        for k in (-1, 1):
            h.box([x + k * 0.05, 0.414, -0.052], [0.032, 0.06, 0.069], 0.39, TIM)
    for s in [-1, 1]:
        x, y, z = boat["cleat"]
        z *= s
        h.rod([-0.486, 0.408, z], [-0.519, 0.743, z], 0.047, 0.68, TIM, 0.069)
        h.rod([-0.531, y, z], [-0.677, y, z], 0.024, white, B)
        h.pipe([-0.668, y, z], 0.042, 0.011, white, B, SIDE, 16)
        for j in range(3):
            h.pipe([-0.511, 0.631 + 0.019 * j, z], 0.068, 0.011, 0xB78744, R, UP, n=12, k=4)
    # Bow grate and its two inner stringers.
    for s in [-1, 1]:
        h.beam([s * 0.208, 0.452, 1.168], [s * 0.054, 0.583, 1.619], 0.037, 0.051, 0.616)
    for j in range(5):
        z = 1.22 + 0.094 * j
        h.box((0, 0.485 + 0.029 * j, z), (0.58 - 0.094 * j, 0.032, 0.083), 0.623, TIM, 0.005)
    h.finish()


def planks():
    p = dims["pier"]
    h = Model("Jetty")
    z0, z1, floor = p["far"], p["near"], p["floor"]
    l = p["right"] - p["left"]
    for j in range(46):
        x = l * ((j + 0.5) / 46 - 0.5)
        v = 0.127 + rng.uniform(-0.011, 0.011)
        h.box(
            [x, floor - v / 2, (z0 + z1) / 2],
            [l / 46 - 0.007, v, z1 - z0 - rng.uniform(0.0, 0.023)],
            rng.uniform(0.594, 0.985),
            TIM,
            0.009,
        )
        for z in (1.748, 3.541):
            for s in [-1, 1]:
                a = x + 0.061 * s
                w = z + rng.uniform(-0.018, 0.018)
                h.rod((a, 0.454, w), (a, 0.462, w), 0.012, 0.788, I, n=7)
    for z in [1.734, 2.711, 3.498]:
        h.box((0, 0.224, z), (10.677, 0.211, 0.201), 0.438, TIM, 0.016)
    for x in [-5.23, -3.72, -1.86, 0, 1.86, 3.72, 5.23]:
        for z in [1.704, 3.413]:
            h.rod([x, -0.796, z], [x, 0.347, z], 0.136, 0.416, TIM, 0.125, 13)
            h.pipe([x, 0.164, z], 0.134, 0.013, white, B, UP, n=14, k=5)
    for s in [-1, 1]:
        h.box([s * 5.404, 0.098, 2.601], [0.221, 0.203, 2.487], 0.375, TIM, 0.021)
    # End posts and iron rings over vertical fenders.
    boat = dims["boat"]
    for spec in boat["lines"]:
        z = spec["z"]
        x = boat["postX"]
        h.rod([x, -0.847, z], [x, 1.215, z], 0.124, 0.656, TIM, 0.107, 16)
        h.rod([x, 1.193, z], [x, 1.235, z], 0.119, white, B, 0.108, 16)
        h.rod([x + 0.088, 1.181, z], [x + 0.145, 1.181, z], 0.022, white, I)
        h.pipe([x + 0.157, 1.181, z], 0.041, 0.011, white, B, Q(X, 0), n=14)
        winding = [
            (x + 0.118 * cos(j * tau / 26), 0.719 + 0.043 * j / 26, z + 0.118 * sin(j * tau / 26))
            for j in range(235)
        ]
        h.tube(winding, 0.0198, 0xC59451, R, n=7)
        for k in [-1, 1]:
            h.pipe((x + 0.184, 1.181, z + 0.012 * k), 0.041, 0.009, 0xBF8B42, R, SIDE, n=12, k=5)
        x = 5.57
        z += 0.185 if z > 2 else -0.185
        h.rod([x, -0.064, z], [x, 0.22, z], 0.157, 0.442, TIM, n=18)
        for j in range(7):
            h.pipe((x, 0.036 + 0.024 * j, z), 0.147, 0.015, 0x90603E, R, UP, n=15, k=5)
        h.rod((x, 0.111, z), (boat["postX"], 0.111, spec["z"]), 0.037, white, I, n=10)
        h.rod((x, 0.218, z), (x, 0.239, z), 0.058, white, I, n=11)
        h.pipe((x, 0.259, z), 0.036, 0.008, white, B, n=14, k=5)
    # Rope laid in a single continuous spiral at the west end.
    path = [
        (
            -4.596 + (0.365 - 0.272 * j / 216) * cos(j * tau / 27),
            0.474 + 0.002 * sin(j * 0.276),
            2.261 + (0.365 - 0.272 * j / 216) * sin(j * tau / 27),
        )
        for j in range(217)
    ]
    h.tube(path, 0.016, 0xC59760, R, 6)
    tray = dims["tray"]
    x, y, z = tray["origin"]
    w, b, f = tray["width"], tray["depth"], tray["thickness"]
    a, d = tray["rail"], tray["wallHeight"]
    h.box((x, y + f * 0.5, z), (w, f, b), 0.535, TIM, 0.006)
    for s in [-1, 1]:
        h.box((x + s * (w - a) / 2, y + d / 2, z), (a, d, b), 0.853, TIM, 0.008)
        h.box((x, y + d / 2, z + s * (b - a) / 2), (w - 2 * a, d, a), 0.783, TIM, 0.008)
        for e in [-1, 1]:
            h.box(
                (x + s * (w / 2 - 0.089), y + 0.125, z + e * b / 2),
                (0.068, 0.224, 0.008),
                white,
                B,
                0.002,
            )
            for k in [0.069, 0.176]:
                h.bolt(
                    (x + s * (w / 2 - 0.089), y + k, z + e * (b / 2 + 0.003)),
                    0.012,
                    B,
                    Q(Y, 0 if e > 0 else pi),
                )
    h.finish()


def lantern():
    h = Model("Beacon", (-4.65, 0.458, 3.29))
    shape = [
        (0.276, 0.001),
        (0.305, 0.015),
        (0.305, 0.054),
        (0.296, 0.066),
        (0.247, 0.078),
        (0.234, 0.113),
        (0.186, 0.138),
        (0.184, 0.175),
        (0.249, 0.201),
        (0.262, 0.218),
        (0.263, 0.246),
    ]
    h.turn("Iron", (0, 0, 0), shape, white, UP, 12)
    for y, r in [
        (0.057, 0.305),
        (0.141, 0.186),
        (0.173, 0.181),
        (0.222, 0.263),
        (0.248, 0.243),
        (0.655, 0.244),
        (0.704, 0.277),
    ]:
        h.pipe((0, y, 0), r, 0.011, white, B, UP, 36, k=6)
    # Distinct glass, wick and burner so the fire sits behind the panes.
    h.rod([0, 0.246, 0], [0, 0.679, 0], 0.214, white, "Glass", n=12, smooth=False)
    h.rod((0, 0.225, 0), (0, 0.255, 0), 0.236, white, I, 0.227, 24)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.112, 0.25),
            (0.128, 0.267),
            (0.124, 0.293),
            (0.101, 0.314),
            (0.04, 0.327),
            (0.038, 0.341),
        ],
        white,
        UP,
        n=24,
    )
    h.pipe((0, 0.291, 0), 0.125, 0.005, white, G, UP, n=24, k=4)
    h.pipe((0, 0.34, 0), 0.039, 0.006, white, G, UP, n=16, k=5)
    h.rod((0, 0.33, 0), (0, 0.371, 0), 0.014, 0x1F110C, C, n=9)
    h.rod((0, 0.662, 0), (0, 0.697, 0), 0.232, 0.518, I, 0.241, 18)
    h.turn(
        B,
        (0, 0, 0),
        [(0.25, 0.659), (0.257, 0.686), (0.318, 0.71), (0.334, 0.72), (0.316, 0.735)],
        white,
        UP,
        12,
    )
    h.turn(
        I,
        (0, 0, 0),
        [
            (0.337, 0.718),
            (0.339, 0.747),
            (0.269, 0.758),
            (0.168, 0.804),
            (0.112, 0.853),
            (0.105, 0.876),
            (0.061, 0.886),
        ],
        white,
        UP,
        12,
        smooth=False,
    )
    h.pipe((0, 0.742, 0), 0.336, 0.012, white, B, UP, 12, k=5)
    h.rod((0, 0.871, 0), (0, 0.943, 0), 0.059, white, B, 0.034)
    h.pipe((0, 1.003, 0), 0.064, 0.011, white, B, n=26)
    for j in range(12):
        a = tau * j / 12
        s, c = sin(a), cos(a)
        h.rod((0.231 * s, 0.236, 0.231 * c), (0.231 * s, 0.669, 0.231 * c), 0.013, white, I, n=6)
        for y in [0.262, 0.639]:
            h.ball((0.232 * s, y, 0.232 * c), (0.019, 0.02, 0.019), white, B, n=6, k=4)
        h.tube(
            [
                (0.336 * s, 0.748, 0.336 * c),
                (0.178 * s, 0.807, 0.178 * c),
                (0.099 * s, 0.875, 0.099 * c),
            ],
            0.006,
            white,
            B,
            n=5,
        )
        if j % 2 == 0:
            # Folded straps at the foot and pierced rosettes at the eaves.
            h.box((0.229 * s, 0.122, 0.229 * c), (0.045, 0.107, 0.014), white, B, 0.002, Q(Y, a))
            h.bolt((0.239 * s, 0.104, 0.239 * c), 0.014, G, Q(Y, a))
    for y in [0.294, 0.614]:
        h.pipe((0, y, 0), 0.225, 0.008, white, B, UP, 32, k=5)
    for j in range(6):
        a = tau * (2 * j + 0.5) / 12
        h.pipe((0.221 * sin(a), 0.453, 0.221 * cos(a)), 0.057, 0.009, white, B, Q(Y, a), n=18, k=5)
        h.box(
            (0.222 * sin(a), 0.453, 0.222 * cos(a)),
            (0.039, 0.062, 0.008),
            white,
            B,
            0.002,
            Q(Y, a) @ Q(Z, 0.759),
        )
    h.finish()


def glass():
    h = Model("FishingFloat")
    h.ball((0, 0, 0), (0.121, 0.121, 0.121), white, "Glass", n=28, k=14)
    for i in range(6):
        h.pipe((0, 0, 0), 0.126, 0.0055, 0xCB9B5C, R, Q(Y, pi * i / 6), n=28, k=4)
    for y in [-0.097, -0.042, 0.042, 0.097]:
        h.pipe([0, y, 0], sqrt(0.126**2 - y * y), 0.006, 0xD8A76C, R, UP, 26, k=5)
    for j in range(12):
        for y in [-0.041, 0.042]:
            a = tau * j / 12
            h.ball((0.119 * sin(a), y, 0.119 * cos(a)), (0.008, 0.009, 0.008), 0xCAA06B, R, n=5, k=3)
    h.finish()


def mill():
    spec = dims["wheel"]
    x, y, z = spec["at"]
    w = Model("Wheel", (x, y, z))
    w.rod([-0.51, 0, 0], [0.422, 0, 0], 0.147, 0.439, TIM, n=24)
    for s in [-1, 1]:
        a = 0.319 * s
        w.turn(
            TIM,
            (0, 0, 0),
            [(0.281, s * 0.267), (0.286, s * 0.338), (0.239, s * 0.378)],
            0.846,
            SIDE,
            16,
        )
        for j in range(12):
            t = tau * j / 12
            w.box(
                [a, 0.619 * cos(t), 0.619 * sin(t)],
                [0.086, 0.961, 0.087],
                rng.uniform(0.596, 0.914),
                TIM,
                0.011,
                Q(X, t),
            )
            w.bolt((0.371 * s, 0.206 * cos(t), 0.206 * sin(t)), 0.021, B, Q(Y, s * pi / 2))
        for j in range(12):
            w.ring(
                [a, 0, 0],
                1.204,
                1.049,
                0.103,
                rng.uniform(0.623, 1.0),
                TIM,
                SIDE,
                5,
                0.009,
                tau / 12 - 0.004,
                j * tau / 12,
            )
        for r in [1.058, 1.197]:
            w.ring([0.379 * s, 0, 0], r + 0.013, r - 0.013, 0.016, white, I, SIDE, 64)
        for j in range(24):
            t = tau * j / 24
            w.bolt([0.385 * s, 1.119 * cos(t), 1.119 * sin(t)], 0.029, B, Q(Y, s * pi / 2))
        w.ring([s * 0.395, 0, 0], 0.226, 0.177, 0.035, white, B, SIDE, 36)
        w.rod([s * 0.379, 0, 0], [s * 0.424, 0, 0], 0.116, white, I, 0.102, 12)
    blade = spec["paddle"]
    for i in range(blade["count"]):
        t = tau * (i + 0.5) / blade["count"]
        w.box(
            [0, blade["center"] * cos(t), blade["center"] * sin(t)],
            [blade["span"], blade["length"], blade["thickness"]],
            rng.uniform(0.556, 0.914),
            TIM,
            0.005,
            Q(X, t),
        )
        w.box([0, 1.298 * cos(t), 1.298 * sin(t)], [0.838, 0.024, 0.053], white, B, 0.004, Q(X, t))
        for s in [-1, 1]:
            w.box(
                [s * 0.321, 1.224 * cos(t), 1.224 * sin(t)],
                [0.064, 0.141, 0.052],
                white,
                I,
                0.004,
                Q(X, t),
            )
    w.finish()
    mount = Model("MillMount")
    mount.rod((3.463, y, z), (3.611, y, z), 0.178, white, I, n=20)
    mount.ring((3.65, y, z), 0.263, 0.175, 0.113, 0.631, TIM, SIDE, n=32)
    mount.pipe((3.708, y, z), 0.211, 0.022, white, B, SIDE)
    mount.finish()


def windchime():
    # A fork with the pin through the centre of a separate swinging eye.
    grip = Model("BellMount", dims["bell"])
    grip.rod((0, 0.098, 0), (0, 0.302, 0), 0.019, white, I)
    grip.rod((0, 0.293, 0), (0, 0.313, 0), 0.076, white, B, n=22)
    grip.rod((0, 0, -0.063), (0, 0, 0.063), 0.021, white, B, n=18)
    for s in [-1, 1]:
        grip.rod((0, 0.106, 0), (0, 0.081, 0.049 * s), 0.017, white, B)
        grip.rod((0, 0.081, 0.049 * s), (0, -0.011, 0.049 * s), 0.016, white, B)
        grip.ball((0, 0, 0.065 * s), (0.027, 0.027, 0.012), white, G)
    grip.finish()
    h = Model("Bell", dims["bell"])
    h.pipe((0, 0, 0), 0.051, 0.013, white, B, n=26)
    h.rod((0, -0.052, 0), (0, -0.379, 0), 0.014, 0xDAAC74, R)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.176, -0.652),
            (0.174, -0.621),
            (0.149, -0.603),
            (0.127, -0.552),
            (0.12, -0.442),
            (0.106, -0.398),
            (0.052, -0.356),
            (0.033, -0.332),
            (0.027, -0.298),
            (0.019, -0.367),
            (0.074, -0.403),
            (0.091, -0.468),
            (0.104, -0.562),
            (0.146, -0.637),
        ],
        white,
        UP,
        36,
        True,
    )
    for y, r in [(-0.649, 0.169), (-0.595, 0.144), (-0.442, 0.118), (-0.413, 0.11)]:
        h.pipe([0, y, 0], r, 0.009, white, G, UP, n=32)
    for j in range(14):
        a = tau * j / 14
        h.ball([0.125 * sin(a), -0.493, 0.125 * cos(a)], [0.013, 0.024, 0.013], 0.476, I, n=6, k=3)
    h.rod([0, -0.432, 0], [0, -0.991, 0], 0.008, 0x802719, R)
    h.ball([0, -0.669, 0], [0.045, 0.048, 0.045], white, G)
    h.box((0, -1.064, 0), (0.102, 0.232, 0.009), 0xB73A22, C, 0.002)
    for s in [-1, 1]:
        h.box((0, -1.071, 0.005 * s), (0.042, 0.042, 0.002), white, G, 0, Q(Z, pi / 4))
    h.finish()


def vane():
    x, y, z = dims["vane"]
    h = Model("Koi", (x, y, z))
    h.rod((-0.708, -0.39, 0), (0.759, -0.39, 0), 0.016)
    h.rod((0.682, -0.39, 0), (0.862, -0.39, 0), 0.081, white, B, 0.005, 9)
    for j in range(5):
        for s in [-1, 1]:
            h.rod(
                [-0.531 - j * 0.048, -0.39, 0],
                [-0.617 - j * 0.048, -0.39 + s * 0.071, 0],
                0.017,
                white,
                B,
                0.011,
                6,
            )
    h.ball([0, 0, 0], [0.423, 0.211, 0.123], white, B, n=36, k=21)
    h.pipe([0.231, 0, 0], 0.142, 0.009, white, G, Q(Y, pi / 2), n=28)
    for s in [-1, 1]:
        h.ball([0.297, 0.049, s * 0.086], [0.039, 0.039, 0.019], white, G)
        h.ball([0.302, 0.052, s * 0.105], [0.025, 0.025, 0.011], 0x15261F, C)
        h.ball([-0.489, 0.106 * s, 0.001], [0.214, 0.084, 0.048], white, B, Q(Z, -0.53 * s))
        h.ball([-0.081, s * 0.146, 0], [0.213, 0.093, 0.042], white, B, Q(Z, 0.255 * s))
        h.ball([0.054, -0.104, 0.101 * s], [0.158, 0.057, 0.061], 0.644, B, Q(Z, 0.599))
        for k in range(7):
            xx = 0.148 - 0.06 * k
            for j in range(-2, 3):
                yy = j * 0.059 + 0.023 * (k % 2)
                if (xx / 0.423) ** 2 + (yy / 0.211) ** 2 > 0.86:
                    continue
                zz = 0.124 * sqrt(1 - (xx / 0.423) ** 2 - (yy / 0.211) ** 2)
                h.pipe(
                    [xx, yy, zz * s],
                    0.037,
                    0.004,
                    white,
                    G,
                    Q(Y, s * 0.236),
                    n=9,
                    sweep=pi,
                    start=pi / 2,
                )
    h.rod([0, -0.58, 0], [0, -0.192, 0], 0.034, white, I)
    h.finish()
    m = Model("Mast")
    m.rod([x, 4.569, z], [x, y - 0.61, z], 0.037, white, B)
    for y2, r in [(4.73, 0.138), (4.861, 0.091), (y - 0.61, 0.076)]:
        m.ball([x, y2 - 0.039, z], [r, r * 0.757, r], white, B)
    m.ring((x, y - 0.588, z), 0.056, 0.038, 0.041, white, I, UP, n=24)
    m.rod((x, y - 0.619, z), (x, y - 0.581, z), 0.036, white, B, n=22)
    m.finish()


def build():
    skiff()
    planks()
    lantern()
    glass()
    mill()
    windchime()
    vane()
