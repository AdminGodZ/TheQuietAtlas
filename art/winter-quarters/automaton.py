"""The fallen surveyor. Shell coordinates are longitude and latitude. Each
panel, flange, rivet and joint follows the actual ellipsoid of the hull."""

from math import cos, sin, tau, pi
from mathutils import Vector as V, Quaternion as Q
from random import Random
from studio import Model, dims, white, B, G, I, C, X, Y, Z, polar

H = "Hull"
snow = "Powder"
ice = "Crystal"
night = 0x122335
pale = 0xFFDFAA
umber = 0x593E26
patina = 0x668C83
rng = Random(4442)


def normal(a, t):
    return V((sin(a) * cos(t), sin(t), cos(a) * cos(t)))


def site(a, t, d=0):
    rx, ry, rz = dims["head"]["radii"]
    u = normal(a, t)
    return V(((rx + d) * u.x, (ry + d) * u.y, (rz + d) * u.z))


def align(a, t):
    return Q(Y, a) @ Q(X, -t)


def plate(h, a, b, lo, hi, paint, offset, sides, rows):
    # Four return edges, a rolled lip and a broad, subtly dented face.
    vs = []
    fs = []
    uv = []
    colors = []

    def add(u, w, y, shade):
        x = a + (b - a) * u
        t = lo + (hi - lo) * w
        dent = 0.008 * sin(17 * x + 31 * t) + 0.0031 * sin(x * 39 - 0.64 * t)
        vs.append(site(x, t, offset + y + dent))
        uv.append((x * 0.997 + 0.292, y * 0.59 + t * 1.051))
        colors.append(shade)

    for j in range(rows + 1):
        for i in range(sides + 1):
            k = len(vs)
            u = i / sides
            t = j / rows
            edge = 1 if i in (0, sides) or j in (0, rows) else 0
            add(u, t, -0.017 * edge, 0.74 if edge else 1.0)
            if i * j > 0:
                fs.append((k - sides - 2, k - sides - 1, k, k - 1))
    loop = [
        *range(sides),
        *((k + 1) * (sides + 1) - 1 for k in range(rows)),
        *(rows * (sides + 1) + sides - k for k in range(sides)),
        *((rows - k) * (sides + 1) for k in range(rows)),
    ]
    p = len(vs)
    for corner in loop:
        add((corner % (sides + 1)) / sides, (corner // (sides + 1)) / rows, -0.129, 0.456)
    for i, left in enumerate(loop):
        j = (i + 1) % len(loop)
        fs.append((left, p + i, p + j, loop[j]))
    h.part(H, vs, fs, paint, uv, colors, True)
    # The dark backing closes the slits between adjacent plates.
    vs = []
    fs = []
    for j in range(rows + 1):
        for i in range(sides + 1):
            k = len(vs)
            vs.append(
                site(
                    a - 0.008 + (b - a + 0.016) * i / sides,
                    lo - 0.008 + (hi - lo + 0.016) * j / rows,
                    -0.047,
                )
            )
            if i * j:
                fs.append((k - sides - 2, k - sides - 1, k, k - 1))
    h.part(I, vs, fs, 0.382, smooth=True)
    h.part(
        I,
        [v - normal(0, 0) * 0.0002 for v in vs],
        [tuple(reversed(f)) for f in fs],
        0.478,
        smooth=True,
    )


def rail(h, a, b, c, d, z, w, color, mat=B):
    n = 2 + int(21 * ((a - c) ** 2 + (b - d) ** 2) ** 0.5)
    h.tube(
        [site(a + (c - a) * j / n, b + (d - b) * j / n, z) for j in range(n + 1)], w, color, mat, 7
    )


def stud(h, a, t, z, r=0.04, mat=B):
    h.rod(site(a, t, z - 0.068), site(a, t, z + 0.013), r, white, mat, r * 0.792, 7, False)


def joint(h, angle, lo, hi, d):
    rail(h, angle, lo, angle, hi, d, 0.067, 0.64, H)
    rail(h, angle - 0.011, lo, angle - 0.011, hi, d + 0.051, 0.014, 0.701, B)
    for k in range(12):
        t = lo + (hi - lo) * (0.045 + 0.083 * k)
        h.box(site(angle, t, d + 0.041), (0.153, 0.137, 0.034), 0.806, I, 0.007, align(angle, t))
        stud(h, angle, t, d + 0.069, 0.028)


def casing(front, back):
    bands = [-1.54, -1.044, -0.661, -0.071, 0.191, 0.482, 0.773, 1.061, 1.337, 1.567]
    sectors = [
        -pi,
        -2.667,
        -2.241,
        -1.781,
        -1.459,
        -1.046,
        -0.813,
        -0.522,
        -0.186,
        0.178,
        0.521,
        0.756,
        1.122,
        1.541,
        1.92,
        2.263,
        2.733,
        pi,
    ]
    for row, (lo, hi) in enumerate(zip(bands, bands[1:])):
        for j, (a, b) in enumerate(zip(sectors, sectors[1:])):
            if row == 2 and a >= -0.813 and b <= 0.756:
                continue
            h = front if (a >= -1.459 and b <= 1.541) or lo >= 0.773 else back
            z = rng.uniform(0.064, 0.099)
            margin = 0.0045 / max(0.51, cos(lo))
            color = (rng.uniform(0.691, 0.997), rng.uniform(0.677, 0.99), rng.uniform(0.677, 0.963))
            plate(h, a + margin, b - margin, lo + 0.004, hi - 0.004, color, z, 7, 6)
            if row >= 7:
                continue
            for x in [a + 0.026, b - 0.026]:
                for t in [lo + 0.024, hi - 0.024]:
                    stud(h, x, t, z, 0.033 if row > 4 else 0.037, I if rng.random() < 0.61 else B)
            if row in [1, 4] or (row == 5 and j % 3 == 1):
                rail(h, a + 0.02, hi - 0.049, b - 0.02, hi - 0.049, z + 0.011, 0.012, 0.614, B)
                for u in range(3):
                    x = a + 0.043 + (b - a - 0.086) * u / 2
                    stud(h, x, hi - 0.049, z + 0.027, 0.021, G)
            if row in [4, 5, 6] and rng.random() < 0.66:
                # Streaks of frost along the horizontal seams.
                n = 9
                pp = [
                    site(a + 0.031 + (b - a - 0.062) * u / n, hi - 0.006, z + 0.009)
                    for u in range(n + 1)
                ]
                h.tube(
                    pp,
                    [
                        0.009 + 0.048 * sin(pi * u / n) ** 0.46 * rng.uniform(0.49, 1.29)
                        for u in range(n + 1)
                    ],
                    0.87,
                    snow,
                    7,
                )
            if (row * 7 + j) % 8 == 4 and row >= 3:
                # Bronze staples repairing a fractured edge.
                for k in range(4):
                    h.box(
                        site(a, lo + 0.052 + 0.05 * k, 0.126),
                        (0.232, 0.067, 0.047),
                        0.704,
                        B,
                        0.009,
                        align(a, lo + 0.052 + 0.05 * k),
                    )
    for t in [-0.676, -0.068, 0.477, 1.057]:
        for h, low, high in [(front, -1.459, 1.541), (back, 1.541, tau - 1.459)]:
            if t > 0.91 and h == back:
                h = front
            w = 0.078 if t < 0 else 0.041
            rail(h, low, t, high, t, 0.095, w, 0.638, H)
            rail(h, low, t + 0.011, high, t + 0.011, 0.129, w * 0.359, 0.801, B)
            if t < 0:
                rail(h, low, t - 0.012, high, t - 0.012, 0.137, 0.014, 0.751, I)
    for x in [-2.241, -1.781, -1.042, 0.764, 1.122, 1.541, 2.267, 2.733]:
        if -1.43 < x < 1.54:
            joint(front, x, -0.964, 1.177, 0.115)
        else:
            joint(back, x, -0.964, 0.773, 0.115)
            joint(front, x, 0.773, 1.177, 0.115)
    rail(back, 1.541, 0.773, tau - 1.459, 0.773, 0.071, 0.059, 0.82, B)
    for sign in [-1, 1]:
        a = -0.813 if sign < 0 else 0.756
        for k in range(7):
            t = -0.643 + 0.082 * k
            h = front
            h.box(site(a, t, 0.076), (0.198, 0.322, 0.256), 0.736, I, 0.019, align(a, t))
            stud(h, a, t, 0.224, 0.039, G)
    # Broken arcs of an engraved map around the brow.
    for row in [0, 1]:
        lo = 0.524 + row * 0.056
        rail(front, -0.873, lo, 0.748, lo, 0.119, 0.012, white, B)
    for k in range(47):
        x = -0.866 + k * 0.0348
        rail(front, x, 0.528, x, 0.552 + 0.014 * (k % 3), 0.121, 0.006, white, G)


def crystal(h, at, length, r, down):
    perp = down.cross(X).normalized()
    n = 5
    points = [
        V(at) + down * (length * t / n) + perp * (0.007 * sin(t * 3.527 + length))
        for t in range(n + 1)
    ]
    h.tube(
        points,
        [r, r * 0.923, r * 0.785, r * 0.45, r * 0.319, 0.0026],
        rng.uniform(0.714, 0.982),
        ice,
        6,
    )


def crown(h, rot):
    down = rot.inverted() @ -Y
    vs = []
    fs = []
    colors = []
    uv = []
    n = 169
    for j in range(n):
        a = tau * j / n
        lo = (
            0.817
            + 0.158 * sin(3 * a)
            + 0.123 * cos(5 * a)
            + 0.049 * sin(16 * a)
            + 0.029 * cos(37 * a)
            + 0.047 * sin(11 * a - 1)
        )
        # Compensate for the tilt of the wreck in the snowpack.
        lo -= 0.18 * sin(a)
        if 2.21 < a < 3.94:
            lo = max(0.667, lo)
        for k in range(20):
            f = (k - 1) / 18
            t = lo + 0.025 if k == 0 else lo + (1.553 - lo) * f
            roll = 0.081 * sin(6 * a + 8 * f) + 0.042 * cos(15 * a - 4 * f)
            d = (
                0.154
                + 0.247 * max(0, f) ** 0.513
                + sin(f * pi) * 0.141
                + roll * (1 - f)
                + 0.029 * sin(13 * t + 4 * a) * (1 - f)
            )
            d = 0.002 if k == 0 else d - (0.054 if k == 1 else 0)
            p = site(a, t, d)
            vs.append(p)
            colors.append(
                0.433 if k == 0 else 0.761 if k == 1 else 0.971 + 0.021 * sin(9 * a + f * 4)
            )
            uv.append((p.x * 0.4, p.z * 0.4))
            if k:
                curr = j * 20 + k
                nex = ((j + 1) % n) * 20 + k
                fs.append((curr - 1, nex - 1, nex, curr))
        if j % 4 == 0 and lo < 0.941:
            for i in range(3):
                p = site(a + 0.011 * i, lo + rng.uniform(-0.021, 0.029), 0.151)
                r = rng.uniform(0.041, 0.129)
                h.ball(p, (r * 1.531, r * 0.838, r), 0.867, snow, align(a, lo), 9, 5)
    top = len(vs)
    vs.append(site(0, pi * 0.5, 0.409))
    uv.append((0, 0))
    colors.append(1.0)
    for j in range(n):
        fs.append((j * 20 + 19, ((j + 1) % n) * 20 + 19, top))
    h.part(snow, vs, fs, white, uv, colors, True)
    # Asymmetric frozen drip line with pendants growing under gravity.
    for i in range(64):
        a = -0.797 + i * 0.024
        d = 0.091 + 0.086 * sin(5.417 * i) ** 2
        y = -0.056 + 0.007 * cos(13 * a)
        h.ball(
            site(a, y, 0.174), (0.113, 0.034 + d * 0.216, d * 0.764), 0.883, snow, align(a, y), 8, 5
        )
        if i % 6 == 0 or abs(a) < 0.109:
            continue
        p = site(a, -0.071, 0.208)
        length = 0.079 + 0.519 * rng.random() ** 2 + 0.113 * abs(sin(7 * a))
        crystal(
            h, p, length * (0.527 if -0.321 < a < 0.476 else 1), 0.017 + 0.03 * rng.random(), down
        )
    for a in [-1.132, 1.01, 1.241, -1.394, -2.581]:
        for j in range(8):
            x = a + j * 0.021
            p = site(x, 0.443, 0.19)
            crystal(h, p, rng.uniform(0.101, 0.4), 0.029, down)


def lantern_eye(front, wide):
    a, t, d = dims["head"]["large" if wide else "small"]
    loc = site(a, t, d)
    model = Model("Optics" if wide else "HearthPort", loc, align(a, t), front.root)
    h = model
    width = 1.087 if wide else 0.709

    def cylinder(r, y, z, c, m):
        h.rod([0, 0, y], [0, 0, z], width * r, c, m, n=56)

    # Turned recess, retaining springs and a fluted pressure seal.
    cylinder(1.004, -0.306, 0.033, 0.73, I)
    h.turn(
        H,
        (0, 0, 0),
        [
            (width * 1.01, -0.161),
            (width * 1.037, -0.069),
            (width * 1.013, 0.027),
            (width * 0.972, 0.095),
            (width * 0.911, 0.128),
            (width * 0.779, 0.144),
            (width * 0.727, 0.104),
            (width * 0.708, 0.017),
            (width * 0.826, -0.113),
        ],
        white,
        n=70,
        close=True,
    )
    for r, y, w, m in [
        (1.009, 0.026, 0.026, B),
        (0.934, 0.111, 0.018, G),
        (0.771, 0.15, 0.016, B),
        (0.741, 0.16, 0.031, I),
        (0.669, 0.154, 0.041, B),
        (0.598, 0.197, 0.034, G),
    ]:
        h.pipe((0, 0, y), r * width, w, white, m, n=56, k=6)
    cylinder(0.73, 0.032, 0.15, 0.274, I)
    for j in range(16):
        t = j * tau / 16
        h.bolt(polar(0.856 * width, t, 0.132), 0.036 * width, B)
        h.box(
            polar(0.697 * width, t, 0.191),
            (0.064 * width, 0.027 * width, 0.021),
            0.784,
            I,
            0.004,
            Q(Z, t),
        )
        if j % 4 == 0:
            h.box(
                polar(0.92 * width, t, 0.119),
                (0.21 * width, 0.118 * width, 0.061),
                white,
                B,
                0.009,
                Q(Z, t),
            )
            h.bolt(polar(0.92 * width, t, 0.151), 0.041 * width, I)
    if wide:
        h.ring([0, 0, 0.245], 0.646, 0.504, 0.044, white, I, n=64)
        h.pipe([0, 0, 0.254], 0.589, 0.018, white, B, n=62, k=6)
        for j in range(36):
            t = tau * j / 36
            h.box(
                polar(0.551, t, 0.268),
                (0.061 if j % 3 == 0 else 0.024, 0.013, 0.013),
                white,
                G,
                0,
                Q(Z, t),
            )
    else:
        for s in [-1, 1]:
            path = [
                V((0.181 * s, 0.377 * (2 * i / 12 - 1), 0.201 + 0.211 * sin(pi * i / 12) ** 0.581))
                for i in range(13)
            ]
            h.tube(path, 0.018, 0.79, B, 7)
        h.ring([0, 0, 0.153], 0.445, 0.381, 0.083, 0.863, I, n=48)
    # Delicate ledge of snow along the upper lip of each casing.
    for i in range(27):
        u = i / 26
        a = 0.621 + u * 2.137
        p = polar(width * 1.015, a, 0.026)
        r = 0.019 + 0.089 * sin(u * pi) ** 0.741 * rng.uniform(0.619, 1.073)
        h.ball(p, (r * 0.841, width * 0.154, r * 1.252), 0.915, snow, Q(Z, a), 9, 5)
    model.finish()


def grille(parent, name, a, t, r):
    h = Model(name, site(a, t, 0.111), align(a, t), parent.root)
    h.rod([0, 0, -0.283], [0, 0, 0.117], r, 0.611, I, n=48)
    h.ring((0, 0, 0.123), r * 1.047, r * 0.826, 0.187, 0.867, H, n=56, lip=0.031)
    h.pipe((0, 0, 0.216), r * 0.986, 0.026, white, B, n=55)
    h.pipe((0, 0, 0.201), r * 0.849, 0.029, white, G, n=55)
    h.rod([0, 0, 0.105], [0, 0, 0.138], r * 0.831, 0.259, I, n=42)
    for k in range(-6, 7):
        y = k * 0.119 * r
        x = 2 * ((r * 0.829) ** 2 - y * y) ** 0.5
        h.box((0, y, 0.21), (x, 0.071 * r, 0.113), 0.763, H, 0.017, Q(X, 0.368))
        if k % 2 == 1:
            h.box((0, y + 0.038 * r, 0.246), (x * 0.943, 0.008, 0.018), white, B)
    for j in range(20):
        a = tau * j / 20
        h.bolt(polar(0.919 * r, a, 0.218), 0.033, I)
    h.finish()


def fittings(front, back):
    grille(back, "Exhaust", -2.8, 0.066, 1.312)
    grille(front, "Receiver", -1.356, 0.02, 0.854)
    h = Model("Cheek", site(-0.984, -0.339, 0.168), align(-0.984, -0.339), front.root)
    h.box([0, 0, 0], [0.644, 1.431, 0.218], 0.713, I, 0.053)
    for i in range(10):
        h.box([0, 0.537 - 0.122 * i, 0.126], [0.543, 0.071, 0.144], 0.841, H, 0.016, Q(X, -0.384))
        h.box([0, 0.567 - 0.122 * i, 0.177], [0.499, 0.012, 0.068], white, B, 0.004, Q(X, -0.384))
    for x in [-0.281, 0.281]:
        for y in [-0.646, 0.646]:
            h.bolt((x, y, 0.116), 0.031, G)
    h.finish()

    # A small enclosed lantern gallery on the rear of the head.
    for k in range(7):
        a = 2.392 + k * 0.236
        center = site(a, 0.528, 0.149)
        q = align(a, 0.528)
        back.box(center, (0.661, 0.478, 0.137), 0.79, B, 0.022, q)
        back.box(center + q @ V((0, 0, 0.074)), (0.591, 0.399, 0.024), 0.428, I, 0.014, q)
        back.box(center + q @ V((0, 0, 0.09)), (0.511, 0.32, 0.013), 0.846, "Opal", 0.006, q)
        for x in [-0.11, 0.11]:
            back.box(center + q @ V((x, 0, 0.108)), (0.027, 0.388, 0.024), white, B, 0.006, q)
        back.box(center + q @ V((0, 0.064, 0.11)), (0.542, 0.032, 0.025), white, I, 0.004, q)
        back.ball(center + q @ V((0, 0.259, 0.113)), (0.428, 0.074, 0.16), 0.873, snow, q, n=16, k=6)
    # Two lengths of pipe snake into the cracked rear manifold.
    for j in range(3):
        path = [
            site(
                1.685 + 0.181 * i,
                -0.238 + 0.198 * sin(i * 0.681) + 0.062 * j,
                0.227 + 0.106 * sin(i * 1.29),
            )
            for i in range(10)
        ]
        back.tube(path, 0.036, white, B, 9)
        for v in path[1:-1:3]:
            back.ball(v, (0.061, 0.062, 0.064), 0.879, I, n=9, k=4)
    for i in range(8):
        a = -1.79 - 0.067 * i
        back.box(site(a, 0.133, 0.242), (0.163, 1.631, 0.304), 0.633, H, 0.02, align(a, 0.133))
        for d in [-0.167, 0.411]:
            back.box(site(a, d, 0.204), (0.221, 0.111, 0.266), white, B, 0.011, align(a, d))
    for i in range(4):
        a = 2.91 + i * 0.165
        rail(back, a, -1.12, a, -0.324, 0.116, 0.043, 0.68, B)
    # The cartographer's medallion and inlaid marker on the brow.
    seal = Model("SurveySeal", site(-0.018, 0.59, 0.169), align(-0.018, 0.59), front.root)
    seal.rod((0, 0, -0.136), (0, 0, 0.032), 0.366, white, B, n=42)
    seal.rod((0, 0, 0.012), (0, 0, 0.045), 0.328, night, C, n=48)
    seal.pipe((0, 0, 0.049), 0.327, 0.016, white, G, n=48)
    for k in range(12):
        a = k * tau / 12
        seal.rod(
            (0, 0, 0.064), polar(0.274 if k % 3 == 0 else 0.156, a, 0.064), 0.042, white, G, 0.0016, 7
        )
    seal.ball([0, 0, 0.079], [0.065, 0.065, 0.038], white, B)
    seal.finish()
    a, t = 0.67, 0.343
    mark = Model("Registration", site(a, t, 0.171), align(a, t), front.root)
    mark.box([0, 0, 0], [0.711, 0.341, 0.079], 0.871, B, 0.018)
    mark.box([0, 0, 0.046], [0.664, 0.284, 0.036], night, C, 0.01)
    for j in [-1, 0, 1]:
        mark.box([j * 0.103, 0, 0.075], [0.032, 0.186, 0.025], white, G, 0.004)
    for j in [-1, 1]:
        mark.bolt([j * 0.262, 0, 0.068], 0.023, B)
    mark.finish()


def build():
    spec = dims["head"]
    rot = Q(Y, spec["heading"]) @ Q(X, spec["pitch"]) @ Q(Z, spec["lean"])
    front = Model("Visor", spec["at"], rot)
    back = Model("Vault", spec["at"], rot)
    casing(front, back)
    lantern_eye(front, True)
    lantern_eye(front, False)
    crown(front, rot)
    fittings(front, back)
    front.finish()
    back.finish()
