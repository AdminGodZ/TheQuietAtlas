"""The miniature scenery is made of separate, layered painted flats."""

from math import sin, cos, pi, tau
from random import Random
from mathutils import Quaternion as Q, Vector as V
from studio import Model, white, B, G, I, C, D, Y, Z, UP, polar, dims, bez
from joinery import P, J, L, teal, wine, claret, vermilion, green, scroll, relief, star

water = 0x145466
blue = 0x173C58
deep = 0x0D2432
foam = 0x89CDC1
plum = 0x542442
ivory = 0xFFDDAD
rng = Random(143392)


def sweep(*points, n=9):
    path = []
    for j in range(0, len(points) - 3, 3):
        p = [(*k, 0) for k in points[j : j + 4]]
        for i in range(n):
            v = bez(*p, i / n)
            path.append((v.x, v.y))
    return path + [points[-1]]


def gold(h, line, z, d=0.012, m=G, c=white):
    h.tube([(x, y, z) for x, y in line], d, c, m, 5)


def waves(h, z, y, tint, seed):
    # Tessellate each crest separately to avoid nearly collinear polygons spanning the whole stage.
    for i in range(10):
        x = (i - 5) * 1.103
        u = y + 0.062 * sin(42.11 * i + seed)
        v = u + 0.082 + 0.081 * sin(seed + 2.3 * i) ** 2
        rim = sweep(
            (x, u),
            (x + 0.216, u - 0.092),
            (x + 0.429, v + 0.112),
            (x + 0.791, v),
            (x + 0.674, v - 0.054),
            (x + 0.685, u - 0.022),
            (x + 1.103, y + 0.062 * sin(42.11 * (i + 1) + seed)),
            n=7,
        )
        relief(h, [*rim, (x + 1.103, 0.0), (x, 0.0)], z, 0.047, tint, P)
        gold(h, rim, z + 0.011, 0.013, G if seed else C, white if seed else foam)
        if seed:
            detail = sweep(
                (x + 0.151, u - 0.047),
                (x + 0.357, u - 0.076),
                (x + 0.372, v + 0.04),
                (x + 0.582, v - 0.013),
                (x + 0.679, v - 0.041),
                (x + 0.491, u),
                (x + 0.661, u - 0.011),
            )
            gold(h, detail, z + 0.016, 0.009, C, foam)


def backdrop(h):
    # A painted gradient sunken into the backboard.
    vs = []
    fs = []
    tints = []
    tones = (0x692D50, 0x873B50, 0x724159, 0x344267, 0x193957, 0x13314D, 0x10223E, 0x111833)
    for j, tone in enumerate(tones):
        for i in range(23):
            x = (i - 11) * 0.508
            y = 4.737 * j / 7
            vs.append((x, y, -1.209))
            tints.append(tone)
            if i * j:
                k = len(vs) - 1
                fs.append((k - 24, k - 23, k, k - 1))
    h.part(D, vs, fs, colors=tints)
    for j in range(211):
        x = rng.uniform(-5.4, 5.4)
        y = rng.uniform(0.764, 4.627)
        if j % 11 == 0:
            star(h, (x, y, -1.186), 0.05 + rng.random() * 0.043, white, G, 4)
        else:
            r = rng.uniform(0.007, 0.019)
            h.ball((x, y, -1.193), (r, r, r), 0.627, G if j % 7 else L, n=5, k=3)
    for k in range(2):
        pts = []
        for j in range(81):
            x = (j - 40) * 0.136
            u = (
                0.539
                + 0.233 * k
                + 0.148 * cos(x * 1.952 + k)
                + 0.157 * cos(4.256 * x + 0.43 * k)
                + 0.135 * sin(8.371 * x)
                + rng.random() * 0.046
            )
            pts.append((x, u))
        relief(
            h,
            [*pts, (5.44, 0.0), (-5.44, 0)],
            -1.077 - 0.06 * k,
            0.027,
            0x204254 if not k else 0x534361,
            C,
        )
    for j in range(29):
        x = rng.uniform(-5.43, 5.43)
        w = rng.uniform(0.313, 0.939)
        y = rng.uniform(0.131, 0.542)
        if j % 5 == 0:
            y += 0.438
        h.box((x, y * 0.5, -0.937), (w, y, 0.082), deep, P, 0.009)
        relief(
            h,
            [(x - w * 0.5, y), (x, y + 0.158), (x + w * 0.5, y)],
            -0.866,
            0.103,
            teal if j % 3 else wine,
        )
        for u in range(4):
            if rng.random() > 0.57:
                h.box(
                    (x + (0.5 - u / 3) * w * 0.648, y * 0.676, -0.889),
                    (0.034, 0.049, 0.013),
                    0.862,
                    L,
                    0.003,
                )


def tower(parent, x, height, index):
    h = Model("Beacon" + str(index), (x, 0, 0), parent=parent)
    size = height
    palette = (claret, green, vermilion)
    roof = size - 0.526
    h.turn(
        P,
        (0, 0, 0),
        [(0.332, 0.0), (0.314, 0.193), (0.22, roof - 0.134), (0.23, roof)],
        palette[index],
        UP,
        n=14,
    )
    for y in (0.313, roof * 0.581, roof - 0.074):
        h.pipe((0, y, 0), 0.299 - 0.067 * y / max(0.7, roof), 0.022, white, B, UP, n=16, k=5)
    for j in range(int((roof - 0.336) / 0.337)):
        y = 0.504 + 0.341 * j
        h.ball((0, y, 0.266), (0.061, 0.086, 0.053), white, L, n=8, k=6)
        h.ring((0, y, 0.314), 0.071, 0.053, 0.026, white, B, n=14)
        for s in (-1, 1):
            h.box((s * 0.137, y, 0.219), (0.017, 0.149, 0.033), white, G, 0.004, Q(Y, s * 0.474))
    h.turn(
        B,
        (0, roof, 0),
        [(0.216, -0.066), (0.341, -0.037), (0.357, 0.026), (0.209, 0.053)],
        rot=UP,
        n=18,
    )
    h.rod((0, roof + 0.039, 0), (0, roof + 0.251, 0), 0.19, white, L, 0.166, n=12)
    for i in range(8):
        a = i * tau / 8
        p = V((0.187 * cos(a), roof + 0.037, 0.187 * sin(a)))
        h.rod(p, p + Y * 0.211, 0.021, white, B, n=5)
    h.turn(
        J,
        (0, roof + 0.226, 0),
        [(0.258, 0), (0.286, 0.036), (0.151, 0.102), (0.044, 0.229)],
        rot=UP,
        n=16,
    )
    h.pipe((0, roof + 0.264, 0), 0.284, 0.014, white, G, UP, n=19, k=5)
    h.ball((0, roof + 0.471, 0), (0.043, 0.054, 0.043), white, G, n=8, k=5)
    h.finish()


def cloud(parent, x, bottom, idx):
    h = Model("Nimbus" + str(idx), (x, bottom, 0), parent=parent)
    path = sweep(
        (-0.353, 0.29),
        (-0.586, 0.517),
        (-0.24, 0.774),
        (-0.179, 0.709),
        (-0.088, 1.08),
        (0.288, 0.939),
        (0.292, 0.668),
        (0.521, 0.691),
        (0.55, 0.282),
        (0.302, 0.236),
        (0.168, 0.218),
        (0.031, 0.359),
        (-0.069, 0.274),
        (-0.195, 0.172),
        (-0.273, 0.199),
        (-0.353, 0.29),
    )
    path = [(0.836 * u, 0.916 * v) for u, v in path]
    # A storm cloud cut from two sheets of tinted timber.
    relief(h, path, 0.019, 0.162, 0x275365 if idx != 1 else 0x49375A, P)
    gold(h, path, 0.041, 0.021)
    for sign, y in [(-1, 0.502), (1, 0.444)]:
        curl = sweep(
            (sign * 0.024, y),
            (sign * 0.186, y + 0.183),
            (sign * 0.304, y + 0.022),
            (sign * 0.209, y - 0.061),
            (sign * 0.151, y - 0.112),
            (sign * 0.106, y + 0.027),
            (sign * 0.223, y + 0.053),
        )
        gold(h, curl, 0.046, 0.014, C, 0x77B4BC)
    for j in (-1, 0, 1):
        y = 0.061 + abs(j) * 0.064
        h.rod((j * 0.154, 0.331, -0.124), (j * 0.154, y, -0.176), 0.009, white, B, n=5)
        h.ball((j * 0.154, y, -0.176), (0.035, 0.055, 0.029), white, "Ocean", n=8, k=5)
    for j in (-1, 1):
        h.rod((j * 0.211, 0.622, 0), (j * 0.211, 4.727 - bottom, 0), 0.013, white, G, n=6)
        for k in range(3):
            h.pipe((j * 0.211, 0.917 + 0.061 * k, 0), 0.021, 0.008, white, B, UP, n=9, k=4)
    h.finish()


def stage():
    sc = dims["stage"]
    h = Model("Scenery", sc["at"])
    backdrop(h)
    x = lambda i: (i - 5) * sc["spacing"]
    y = lambda i: sc["bottom"] + sc["lift"] * i
    for i, j in enumerate(k for k, v in enumerate(sc["low"]) if v):
        tower(h.root, x(j), y(sc["low"][j]) - sc["clearance"], i)
    for i, j in enumerate(k for k, v in enumerate(sc["high"]) if v < 4):
        cloud(h.root, x(j), y(sc["high"][j]) + sc["clearance"] + 0.128, i)
    waves(h, -0.413, 0.198, 0x20636D, 0)
    waves(h, 0.428, 0.148, water, 1)
    waves(h, 0.575, 0.092, deep, 2)
    for i in range(11):
        h.rod((x(i), 4.486, -1.158), (x(i), 4.66, -1.158), 0.013, white, B, n=5)
        for j in range(sc["low"][i], sc["high"][i] + 1):
            h.ball((x(i), y(j), -1.008), (0.03, 0.03, 0.01), 0xD8BD8C, C, n=8, k=4)
    # Two carved bracket perches over the waves.
    for i, lane in ((0, sc["rest"]), (10, sc["perch"])):
        u = x(i)
        a = 1 if i == 0 else -1
        top = y(lane) - 0.303
        h.rod((u, 0, -0.736), (u, top, -0.736), 0.08, white, B, 0.043)
        h.turn(
            B,
            (u, top, -0.736),
            [(0.146, -0.21), (0.054, -0.176), (0.118, -0.092), (0.242, -0.036), (0.258, 0.002)],
            rot=UP,
            n=24,
        )
        h.pipe((u, top, -0.736), 0.256, 0.019, white, G, UP, n=24)
        for z in (-0.817, -0.661):
            scroll(
                h,
                [
                    (u, top - 0.072, z),
                    (u + 0.117 * a, top - 0.212, z),
                    (u + 0.301 * a, 0.482, z),
                    (u, 0.1, z),
                ],
                0.023,
                white,
                B,
            )
        if i == 10:
            h.ring((u, y(lane), -0.561), 0.447, 0.413, 0.049, white, G, n=40)
            h.ring((u, y(lane), -0.559), 0.519, 0.494, 0.044, white, B, n=40)
            for j in range(18):
                p = polar(0.476, j * tau / 18) + V((u, y(lane), -0.514))
                h.ball(p, (0.031, 0.031, 0.031), white, L, n=6, k=4)
            h.rod((u, 0, -0.573), (u, y(lane) - 0.457, -0.573), 0.044, white, B)
    for i, (col, lane) in enumerate(sc["wreaths"]):
        p = V((x(col), y(lane), -0.631))
        h.ring(p, 0.314, 0.269, 0.044, white, B, n=33, lip=0.008)
        h.pipe(p + Z * 0.041, 0.281, 0.014, white, G, n=32)
        for j in range(12):
            a = tau * j / 12
            h.ball(p + polar(0.322, a), (0.017, 0.023, 0.018), white, G, n=7, k=4)
        # Glass on the backboard leaves the flight lane clear.
        h.rod(p - Z * 0.384, p - Z * 0.232, 0.26, white, I, n=28)
    h.finish()


def automaton():
    spec = dims["stage"]
    start = V(spec["at"]) + V(
        (-5 * spec["spacing"], spec["bottom"] + spec["lift"] * spec["rest"], 0.009)
    )
    h = Model("Swallow", start)
    # A wooden swallow with brass mask, forked tail and counter-rotating wings.
    h.ball((0, 0, 0), (0.214, 0.129, 0.134), 0xFFEACE, C, Q(Z, 0.09), n=24, k=14)
    h.ball((0.147, 0.062, 0.005), (0.119, 0.124, 0.131), ivory, C, n=21, k=14)
    h.ball((0.121, 0.104, 0.004), (0.128, 0.098, 0.145), 0.91, J, n=18, k=10)
    h.rod((0.218, 0.038, 0), (0.334, 0.077, 0), 0.058, white, G, 0.003, n=9)
    for sign in (-1, 1):
        q = Q(Y, pi if sign < 0 else 0)
        eye = V((0.188, 0.086, sign * 0.117))
        h.ring(eye, 0.046, 0.027, 0.019, white, G, q, n=16)
        h.ball(eye + Z * sign * 0.008, (0.032, 0.033, 0.025), white, "Jet", q, n=14, k=9)
        h.ball(
            eye + Z * sign * 0.033 + V((0.006, 0.008, 0)), (0.009, 0.01, 0.005), white, L, n=7, k=5
        )
        h.rod((-0.045, 0.057, 0.057 * sign), (-0.045, 0.057, 0.151 * sign), 0.059, white, B, n=15)
        h.ball((-0.042, 0.057, 0.146 * sign), (0.049, 0.049, 0.049), white, G)
        h.ball((0.091, -0.092, 0.036 * sign), (0.076, 0.063, 0.063), vermilion, C)
        tail = [
            (-0.097, 0.07),
            (-0.37, 0.082 * sign),
            (-0.283, -0.026),
            (-0.384, -0.124 * sign),
            (-0.113, -0.062),
        ]
        relief(h, tail, 0.027, 0.046, teal if sign < 0 else claret, at=(0, 0, 0.039 * sign))
        h.rod((0.012, -0.103, 0.037 * sign), (0.022, -0.212, 0.047 * sign), 0.016, white, B, n=6)
        h.rod((-0.017, -0.213, 0.044 * sign), (0.077, -0.213, 0.044 * sign), 0.013, white, G, n=6)
        w = Model(
            "Feather" + ("Proximal" if sign > 0 else "Far"),
            (-0.046, 0.068, sign * 0.117),
            parent=h.root,
        )
        for j in range(7):
            t = j / 6
            p = V((0.066 - t * 0.128, 0.028, 0))
            tip = V((-0.031 - 0.193 * t, 0.161 - 0.073 * t, sign * (0.353 - 0.162 * t)))
            center = p.lerp(tip, 0.491) + Y * 0.032
            delta = tip - p
            q = Z.rotation_difference(delta.normalized())
            w.ball(
                center,
                (0.036, 0.027, delta.length * 0.574),
                0xF9DAA7 if j % 2 else white,
                C if j % 2 else G,
                q,
                n=9,
                k=6,
            )
        w.rod((-0.042, 0, 0), (-0.082, 0.113, 0.236 * sign), 0.03, white, G, 0.011, n=7)
        w.finish()
    h.rod((0, 0, -0.386), (0, 0, -0.077), 0.034, white, I, n=8)
    h.finish()


def build():
    stage()
    automaton()
