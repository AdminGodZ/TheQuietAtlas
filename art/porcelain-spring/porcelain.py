"""Thrown shell with a pierced veranda, a hollow beak and separate gilt repairs."""

from math import tau, pi, sin, cos
from studio import dims, V, Q, Y, Z, UP, Model, bez, rng, B, G, C, TIM, white

P = "Porcelain"
ink = 0x15385D
blue = 0x21567C
sea = 0x2A9899


def radius(y):
    profile = dims["kettle"]["profile"]
    k = min(len(profile) - 2, max(0, sum(int(z <= y) for _, z in profile) - 1))

    def grad(i):
        a, t = profile[max(0, i - 1)]
        b, h = profile[min(len(profile) - 1, i + 1)]
        return (b - a) / (h - t)

    a, t = profile[k]
    b, h = profile[k + 1]
    s = (y - t) / (h - t)
    return (
        a
        + (b - a) * s * s * (3 - 2 * s)
        + (h - t) * s * (1 - s) * ((1 - s) * grad(k) - s * grad(k + 1))
    )


def pos(t, y, d=0):
    r = radius(y) + d
    return V((r * sin(t), y, r * cos(t)))


def sleeve(h, a, b, y0, y1, n, k, inner=False):
    vs = []
    uv = []
    fs = []
    for i in range(n + 1):
        t = a + (b - a) * i / n
        for j in range(k + 1):
            y = y0 + (y1 - y0) * j / k
            vs.append(pos(t, y, -0.128 if inner else 0))
            uv.append((t / tau + 0.5, (y - 2.114) / 5.953))
            if i and j:
                b0 = len(vs) - 1
                f = (b0 - k - 2, b0 - 1, b0, b0 - k - 1)
                fs.append(tuple(reversed(f)) if inner else f)
    h.part(P if inner else "Underglaze", vs, fs, 0xB7B399 if inner else white, uv, smooth=True)


def joins(h):
    # Irregular tapered veins follow the thrown surface in physical units.
    def vein(a, b, w, depth):
        line = [a]

        def split(p, q, k):
            x, y = p
            u, v = q
            if k < 1:
                line.append(q)
                return
            f = rng.uniform(0.29, 0.71)
            e = rng.uniform(-0.14, 0.14)
            mid = (x + (u - x) * f + (v - y) * e * 0.251, y + (v - y) * f - (u - x) * e * 4)
            split(p, mid, k - 1)
            split(mid, q, k - 1)

        split(a, b, depth)
        path = [pos(t, y, 0.007) for t, y in line]
        h.tube(
            path,
            [
                max(0.005, w * rng.uniform(0.626, 1.32) * (1 - i / len(path)) ** 0.54)
                for i in range(len(path))
            ],
            white,
            G,
            n=6,
        )
        return line

    for a, b in [
        ((0.813, 7.986), (1.434, 2.28)),
        ((-0.813, 3.05), (-1.11, 7.99)),
        ((1.86, 2.39), (2.661, 7.89)),
        ((-2.03, 7.925), (-3.16, 2.37)),
        ((3.242, 7.912), (3.42, 4.738)),
    ]:
        line = vein(a, b, 0.051, 6)
        for j in (9, 23, 34, 47):
            t, y = line[j]
            s = -1 if j % 2 else 1
            e = t + s * rng.uniform(0.29, 0.559)
            if abs(e) < 0.696:
                e = t - s * 0.394
            thread = vein((t, y), (e, min(7.96, max(2.58, y + rng.uniform(-1.81, 1.917)))), 0.024, 5)
            u, v = thread[16]
            vein((u, v), (u + s * 0.108, min(7.986, max(2.18, v + 0.486))), 0.012, 3)


def beak(center):
    lip = V(dims["kettle"]["lip"])
    h = Model("Spout")
    path = []
    radii = []
    for i in range(25):
        t = i / 24
        path.append(
            bez(
                (-3.709, 4.141, center[2]),
                (-6.21, 3.833, -0.667),
                (-6.259, 5.194, -0.125),
                (-6.746, 6.092, 0.137),
                t,
            )
        )
        radii.append(0.558 + 0.738 * (1 - t) ** 2)
    for i in range(1, 17):
        t = i / 16
        path.append(bez(path[24], (-7.048, 6.649, 0.292), (-7.426, 6.864, 0.391), lip, t))
        radii.append(0.559 - 0.176 * sin(t * pi * 0.963) + 0.033 * t)

    def basis(i):
        return Z.rotation_difference((path[min(40, i + 1)] - path[max(0, i - 1)]).normalized())

    def flute(t, a, r):
        return r * (1 + 0.017 * cos(10 * a) * sin(pi * t)), 0.953 + 0.047 * cos(10 * a)

    h.tube(path[:36], radii[:36], white, P, 40, flute)
    h.tube(path[35:40], radii[35:40], ink, P, 40)
    h.ring(lip, radii[-1] + 0.012, 0.447, 0.241, ink, P, basis(40), 56, 0.056)
    h.rod(path[39], lip, 0.457, 0x0C3240, C, n=36)
    for i in [5, 6, 7, 15, 18, 29, 34, 35, 37, 40]:
        h.pipe(
            path[i],
            radii[i],
            0.044 if i in (6, 18, 40) else 0.027,
            white if i in (5, 7, 15, 29, 35, 40) else ink,
            G if i in (5, 7, 15, 29, 35, 40) else P,
            basis(i),
            44,
        )
    # Fluted leaves climb the neck, each tapering to a single brush point.
    for i in range(10):
        t = i * tau / 10
        q = V((cos(t), sin(t), 0))
        base = [path[j] + basis(j) @ q * radii[j] * 1.012 for j in range(7, 15)]
        h.tube(base, [0.119, 0.114, 0.091, 0.077, 0.061, 0.05, 0.022, 0.008], blue, C, n=8)
    h.finish()


def handle():
    h = Model("Handle", dims["kettle"]["center"])
    points = []
    radii = []
    knots = [
        (
            (3.371, 6.506, 0.018),
            (4.491, 6.624, 0.1),
            (5.36, 8.021, 0.14),
            (6.774, 7.921, 0.102),
            0.728,
            0.412,
        ),
        (
            (6.774, 7.921, 0.102),
            (8.614, 7.85, 0.039),
            (8.793, 5.882, 0),
            (7.766, 4.908, -0.048),
            0.412,
            0.464,
        ),
        (
            (7.766, 4.908, -0.048),
            (6.799, 3.921, -0.104),
            (5.424, 3.31, -0.017),
            (3.514, 3.864, 0.064),
            0.464,
            0.619,
        ),
    ]
    for j, (a, b, c, d, r, s) in enumerate(knots):
        for i in range(int(j > 0), 23):
            t = i / 22
            points.append(bez(a, b, c, d, t))
            radii.append(r + (s - r) * t * t * (3 - 2 * t))
    h.tube(
        points,
        radii,
        white,
        P,
        28,
        lambda t, a, r: (r * (1 + 0.038 * sin(6 * a)), 0.95 + 0.05 * sin(6 * a)),
    )
    for side in [-1, 1]:
        path = [p + Z * side * r * 0.993 for p, r in zip(points, radii)]
        h.tube(path, 0.056, ink, P, 8)
        h.tube([p + Z * side * 0.052 for p in path], 0.015, white, G, 6)
    for i in (7, 8, 10, 18, 22, 24, 39, 41, 45, 55, 57, 58):
        d = (points[i + 1] - points[i - 1]).normalized()
        h.pipe(
            points[i],
            radii[i] + 0.009,
            0.046,
            white,
            G if i not in [18, 41, 55, 8] else B,
            Z.rotation_difference(d),
            36,
        )
    for i in [11, 25, 46]:
        d = (points[i + 1] - points[i - 1]).normalized()
        h.ring(
            points[i],
            radii[i] + 0.047,
            radii[i] - 0.047,
            0.316,
            ink,
            P,
            Z.rotation_difference(d),
            32,
            0.024,
        )
    h.finish()


def build():
    center = dims["kettle"]["center"]
    h = Model("Kettle", center)
    a, b, low, high = dims["kettle"]["port"]
    for m in [False, True]:
        for lo, hi, n in [(-pi, a, 68), (a, b, 38), (b, pi, 68)]:
            sleeve(h, lo, hi, 2.114, low, n, 13, m)
            if lo != a:
                sleeve(h, lo, hi, low, high, n, 23, m)
            sleeve(h, lo, hi, high, 8.067, n, 18, m)
    for t in (a, b):
        path = [pos(t, low + (high - low) * i / 20, -0.069) for i in range(21)]
        h.tube(path, 0.131, ink, P, 14)
        h.tube([p + V((sin(t), 0, cos(t))) * 0.123 for p in path], 0.026, white, G, 8)
    for y, r, m, col in [
        (2.214, 0.084, G, white),
        (2.349, 0.042, P, ink),
        (2.474, 0.039, G, white),
        (2.61, 0.032, P, ink),
        (3.23, 0.027, G, white),
        (6.691, 0.021, G, white),
        (7.574, 0.04, G, white),
        (7.754, 0.092, P, ink),
        (7.882, 0.074, G, white),
        (8.009, 0.093, C, blue),
    ]:
        h.pipe((0, y, 0), radius(y) + 0.008, r, col, m, UP, n=118)
    h.turn(
        P, (0, 0, 0), [(2.611, 1.933), (2.711, 1.98), (2.705, 2.146), (2.56, 2.244)], ink, UP, n=110
    )
    h.turn(
        P,
        (0, 0, 0),
        [(2.74, 7.994), (3.116, 8.069), (3.111, 8.213), (2.79, 8.298), (2.3, 8.319), (2.051, 8.323)],
        white,
        UP,
        n=119,
    )
    for r, y in [(3.113, 8.181), (2.869, 8.292), (2.472, 8.318)]:
        h.pipe((0, y, 0), r, 0.046, ink, P, UP, 118)
    # Round illuminated windows with repeating muntins and projecting hoods.
    for t in [-2.634, -1.982, -0.992, 0.999, 2.102, 2.713]:
        q = Q(Y, t)
        p = pos(t, 5.23, -0.159)

        def at(x, y, z):
            return p + q @ V((x, y, z))

        h.rod(at(0, 0, -0.172), at(0, 0, 0.246), 0.832, 0x74371F, C, n=56)
        h.rod(at(0, 0, 0.23), at(0, 0, 0.25), 0.734, white, "Washi", n=56)
        h.pipe(at(0, 0, 0.236), 0.811, 0.089, ink, P, q, 56)
        h.pipe(at(0, 0, 0.301), 0.795, 0.022, white, G, q, 56)
        h.pipe(at(0, 0, 0.256), 0.417, 0.028, 0.487, TIM, q, 40)
        for i in range(-3, 4):
            x = i * 0.19
            y = (0.718**2 - x**2) ** 0.5
            h.box(at(x, 0, 0.275), (0.04, 2 * y, 0.043), 0.459, TIM, 0, q)
        for j in [-1, 1]:
            h.box(at(0, j * 0.31, 0.298), (1.308, 0.05, 0.048), 0.462, TIM, 0.004, q)
        h.box(at(0, -0.82, 0.15), (1.92, 0.122, 0.616), 0.54, TIM, 0.018, q)
        for j in [-1, 1]:
            h.bolt(at(j * 0.77, -0.82, 0.464), 0.038, G, q)
    h.finish()
    h = Model("Mended", center)
    joins(h)
    h.finish()
    handle()
    beak(center)
