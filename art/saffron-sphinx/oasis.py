"""Model a meandering bank below the suspended cut stone and the market steps."""

from math import sin, cos, pi, hypot
from random import Random
from studio import V, Y, Q, Model, scale, dims
from guardian import stone, flat
from coast import Shore, Rock
from wild import blend

r = Random(988)
peat = [0xA54C21, 0x9F5B3B, 0x90512B, 0x703A24]
theme = Rock([0xA96632, 0xCE7F49, 0xAC7032, 0xB26737], peat, [0xEFB359, 0xC1882C, 0x847126])


def clearance(x, z):
    # Bound the terrain at both limits of each lift. Palms and houses stand on
    # this ground, so it keeps its shape when a road loses its gate.
    y = 18
    for i, road in enumerate(dims["roads"]):
        x0, y0, z0 = dims["points"][road["a"]]
        x1, y1, z1 = dims["points"][road["b"]]
        a = x1 - x0
        b = z1 - z0
        d = hypot(a, b)
        t = min(d, max(0, ((x - x0) * a + (z - z0) * b) / d))
        w = hypot(x - x0 - a * t / d, z - z0 - b * t / d)
        if w > 2.431:
            continue
        f = max(0, min(1, (t - 1.309) / (d - 2.618)))
        cap = y0 + (y1 - y0) * f - (dims["stroke"] if i in dims["sinks"] else 0)
        y = min(y, cap - 0.719 + max(0, w - 0.891) * 1.58)
    return y


def height(x, z):
    a = x + 0.43 * sin(0.686 * z)
    b = z + 0.613 * sin(0.719 * x)
    k = hypot(x, z)
    mass = 1.31 + 3.871 * min(1, max(0, (-z + 3.11) / 10)) + 0.296 * sin(x * 1.5 + z * 0.37)
    shore = 1 - hypot(a / 14.147, (b + 0.831) / 10.689)
    shore = max(
        shore,
        1 - hypot((x + 10.31) / 4, (z + 3) / 4.99),
        1 - hypot((x - 12.29) / 4.02, (z - 0.95) / 5.691),
        1 - hypot((x + 5.617) / 4.3, (z - 7.971) / 3.737),
    )
    h = min(1, shore * 3.441 + 0.247) * mass
    # Deep cuts between the different neighbourhoods.
    h -= max(0, 2.691 - abs(x - 4.672 - 0.443 * sin(z))) * min(1, max(0, (z + 0.217) * 0.69))
    h -= max(0, 1.746 - abs(x + 7.457 + 0.61 * sin(z * 1.096))) * min(1, max(0, (z - 1.217) * 0.69))
    h -= max(0, 1.046 - abs(x + 0.29 * sin(z * 0.641))) * min(1, max(0, (z - 6.191) * 0.91))
    h += 0.141 * sin(1.743 * x) * cos(z * 2.117) + 0.067 * sin(7.821 * k + 1.241 * sin(z))
    return min(h, clearance(x, z))


def land():
    h = Model("Dunes")
    n, m = 138, 104
    vs = []
    fs = []
    cols = []
    for j in range(m + 1):
        for i in range(n + 1):
            x, z = (i / n * 2 - 1) * 17.36, (j / m * 2 - 1) * 12.476
            y = max(-0.637, height(x, z))
            tone = blend(0x885337, 0xFFCA76, min(1, max(0, 0.531 + y * 0.313)))
            vs.append((x, y, z))
            cols.append(scale(tone, 0.861 + 0.087 * cos(x * 1.971 + z * 3.27) + 0.109 * r.random()))
            k = len(vs) - 1
            if i and j and max(y, vs[k - 1][1], vs[k - n - 1][1], vs[k - n - 2][1]) > -0.469:
                fs.extend([(k - n - 2, k - 1, k), (k - n - 2, k, k - n - 1)])
    h.part(stone, vs, fs, colors=cols, smooth=True)
    reef = Shore(h, theme, 694)
    for i in range(478):
        x = r.uniform(-16.316, 16.382)
        z = r.uniform(-11.423, 11.13)
        y = height(x, z)
        if y < -0.31:
            continue
        radius = r.uniform(0.116, 0.51)
        if clearance(x, z) < y + radius * 1.259:
            continue
        reef.block(
            (x, y - 0.11, z),
            (radius, radius * r.uniform(0.42, 0.93), radius * r.uniform(0.66, 1.17)),
            r.choice(theme.dry),
            n=7,
            lichen=0.17,
        )
    reef.gravel(
        [
            (-9.739, 6.91, 0.376),
            (-14.37, 1.476, 0.433),
            (-14.221, -7.266, 0.682),
            (3.761, -10.259, 0.584),
            (13.624, -6.613, 0.724),
            (14.165, 5.473, 0.613),
            (8.47, 8.831, 0.636),
            (-3.916, 10.317, 0.314),
        ]
    )
    for x, z, w, d, top in [
        (-13.65, -4.779, 3.619, 3.811, 3.351),
        (-5.403, -8.217, 5.45, 2.107, 3.121),
        (6.874, -7.281, 4.61, 2.246, 2.349),
        (12.722, -1.472, 2.251, 4.203, 1.374),
        (-6.325, 8.147, 2.41, 2.427, 1.034),
        (-7.169, 10.418, 0.891, 0.921, 0.766),
        (12.16, 9.711, 1.31, 1.37, 0.773),
        (0.1, -11.323, 1.227, 1.441, 1.316),
        (-10.2, -9.66, 1.517, 1.249, 1.661),
        (8.66, 10.863, 1.326, 1.16, 0.716),
        (12.433, 7.217, 1.679, 1.477, 0.879),
        (-14.117, 4.091, 1.621, 1.319, 1.08),
        (14.41, -5.516, 1.773, 1.871, 0.947),
        (11.374, -8.349, 2.013, 2.133, 1.727),
    ]:
        reef.mound(x, z, w, d, top, ring=17, moss=0.089, exposed=False)
    cut = Q(Y, -1.28).inverted()

    def cutout(x, z, y):
        q = cut @ (V((x, y, -z)) - V((-14.993, 2.621, -4.623)))
        if abs(q.x) < 1.831 and q.z > -0.934:
            y = min(y, 2.843 - 0.71 * max(0, q.z - 1.471))
        return (x, z, y)

    h.verts = [cutout(*pt) for pt in h.verts]
    h.finish()


def date_palm(h, p, size, tilt):
    x, y, z = p

    def trunk(t):
        return V((x, y + size * t, z)) + flat(tilt) * size * (0.143 * t + 0.074 * sin(pi * t))

    for j in range(21):
        u = j / 21
        a = trunk(u)
        w = size * (0.038 - 0.009 * u)
        h.rod(a - Y * 0.031, trunk((j + 1) / 21), w, r.choice(peat), "OldBark", w * 1.167, n=9)
    top = trunk(1)
    h.ball(top, (size * 0.077, size * 0.124, size * 0.077), 0x475721, "OldBark")
    for k in range(14):
        angle = k * 2.399 + tilt
        u = flat(angle)
        v = flat(angle + pi * 0.5)
        w = size * r.uniform(0.277, 0.489)
        lift = 0.711 * k / 14 - 0.413

        def rib(t):
            return top + w * (u * t + Y * (0.427 * sin(pi * t * 0.811) + lift * t - 0.319 * t * t))

        h.tube([rib(j / 16) for j in range(17)], 0.009 * size, 0x9B9123, "Reeds", 5)
        color = r.choice([0x638A37, 0x3D7F52, 0x2C6248, 0x6F813A, 0x30582B])
        vs = []
        fs = []
        cols = []
        for d in [-1, 1]:
            for j in range(16):
                t = (j + 1) / 18
                s = 0.159 * w * (0.166 + sin(pi * t) ** 0.714)
                q = rib(t)
                tail = (
                    q + u * (0.074 * w + 0.118 * w * t) + v * d * s + Y * (-s * r.uniform(0.56, 1.57))
                )
                a = len(vs)
                vs.extend([q, rib(t + 0.063), tail + u * 0.012, tail - u * 0.031])
                fs.append((a, a + 1, a + 2, a + 3))
                cols.extend([color, color, scale(color, 0.746), scale(color, 0.539)])
        h.part("Reeds", vs, fs, colors=cols, smooth=True)
    for k in range(3):
        q = top + flat(k * 2.399) * size * 0.082 - Y * size * 0.111
        for j in range(11):
            t = q + flat(j * 2.399) * size * 0.016 - Y * j * 0.012 * size
            h.ball(
                t,
                (size * 0.013, size * 0.019, size * 0.016),
                r.choice([0xF79311, 0xB74217, 0xEF5C12]),
                "Lacquer",
                n=6,
                k=4,
            )


def palms():
    h = Model("DatePalms")
    for x, z, y, w, a in [
        (-14.461, 2.14, 0.161, 6.316, -0.718),
        (-13.821, 4.671, 0.476, 3.917, 1.681),
        (-9.109, -3.71, 2.974, 2.654, 0.171),
        (-13.257, -6.927, 2.376, 7.237, -0.317),
        (-10.642, -9.33, 0.62, 4.343, -1.463),
        (0.106, -11.87, 0.714, 4.141, -0.961),
        (5.946, -10.436, 0.176, 6.116, 2.131),
        (11.946, -8.751, 1.057, 8.487, 1.923),
        (14.797, -5.629, 0.367, 5.241, 1.073),
        (14.787, 2.04, 0.717, 6.941, 1.83),
        (12.016, 9.77, 0.112, 4.476, 0.681),
        (8.67, 10.957, 0.067, 2.811, 1.116),
        (-7.261, 10.456, 0.371, 3.114, 0.763),
        (-3.314, 10.313, 0.063, 2.334, -0.217),
    ]:
        date_palm(h, (x, y, z), w, a)
    h.finish()


def build():
    land()
    palms()
