"""Decorative joinery shared by the theatre, its fittings and the model set."""

from math import sin, cos, pi, tau
from mathutils import Vector as V, Quaternion as Q
from mathutils.geometry import tessellate_polygon
from studio import white, C, G, B, I, X, Y, Z, UP, bez

P = "Paint"
J = "Copper"
L = "Pearl"
N = "Glass"
ink = 0x152234
claret = 0x80192B
wine = 0x4A1724
vermilion = 0xBA3220
black = 0x191526
teal = 0x164145
marine = 0x0D2936
green = 0x206360
silk = 0xFFE0AA
oyster = 0xE6BC82
honey = 0xFFBD4B
brass = 0xC78C48


def relief(h, path, z, d, colour=white, m=P, at=None, rot=None):
    """Closed hand-cut silhouette. Outline coordinates are local XY."""
    border = [V((x, y, 0)) for x, y in path]
    if (border[0] - border[-1]).length < 0.00001:
        border.pop()
    if sum(a.x * b.y - a.y * b.x for a, b in zip(border, border[1:] + border[:1])) < 0:
        border.reverse()
    n = len(border)
    v = [(p.x, p.y, depth) for depth in (z - d, z) for p in border]
    f = []
    for j in range(n):
        k = (j + 1) % n
        f.append((j, k, k + n, j + n))
    for a, b, c in tessellate_polygon([border]):
        if not isinstance(a, int):
            a, b, c = (border.index(pt) for pt in (a, b, c))
        f.append((c, b, a))
        f.append((a + n, b + n, c + n))
    h.part(m, v, f, colour, at=at, rot=rot)


def scroll(h, points, r=0.018, colour=white, m=G, n=12, k=6):
    path = []
    for j in range(0, len(points) - 3, 3):
        path.extend(bez(*points[j : j + 4], i / n) for i in range(n))
    path.append(V(points[-1]))
    h.tube(path, r, colour, m, k)
    return path


def star(h, p, r, paint=white, m=G, n=8, turn=0, rot=None, depth=0.021):
    border = []
    for j in range(n * 2):
        a = tau * j / (n * 2) + turn
        k = r * (0.323 if j % 2 else 0.672 if j % 4 else 1.0)
        border.append((k * cos(a), k * sin(a)))
    relief(h, border, depth, depth, paint, m, p, rot)


def feather(h, at, dx, dy, w, tint=white, m=G, rot=None):
    p = V((0, 0, 0))
    q = V((dx, dy, 0))
    norm = V((-dy, dx, 0)).normalized()
    vs = []
    fs = []
    for j in range(9):
        u = j / 8
        x = p.lerp(q, u) + 0.28 * w * sin(u * pi) * norm
        r = w * (0.032 + sin(pi * u) ** 0.823)
        vs.extend([x - norm * r, x + Z * (0.414 * r), x + norm * r])
        if j:
            k = j * 3
            fs.extend([(k - 3, k, k + 1, k - 2), (k - 2, k + 1, k + 2, k - 1)])
    h.part(m, vs, fs, tint, smooth=True, at=at, rot=rot)


def frame(h, p, w, height, thick, r, colour=white, m=B, rot=None):
    q = rot or Q()
    for s in (-1, 1):
        h.box(V(p) + q @ Y * (s * height / 2), (w + r, r, thick), colour, m, r * 0.21, q)
        h.box(V(p) + q @ X * (s * w / 2), (r, height, thick), colour, m, r * 0.21, q)


def medallion(h, at, r, rot=None):
    q = rot or Q()

    def c(z):
        return V(at) + q @ Z * (r * z)

    h.ring(at, r, r * 0.776, r * 0.209, white, B, q, n=32, lip=0.013)
    h.turn(C, c(0.01), [(r * 0.787, -r * 0.121), (r * 0.802, r * 0.081)], marine, q, n=29)
    h.pipe(c(0.114), r * 0.901, r * 0.047, white, G, q, n=31, k=5)
    star(h, c(0.077), r * 0.712, white, G, 8, 0, q, r * 0.068)
    h.ball(c(0.15), (r * 0.132, r * 0.132, r * 0.083), white, L, q, n=9, k=5)


def column(h, base, r, length):
    x, y, z = base
    profile = [
        (1.39, 0),
        (1.412, 0.034),
        (1.15, 0.051),
        (0.946, 0.132),
        (0.861, 0.213),
        (0.686, 0.618),
        (0.771, 0.823),
        (1.244, 0.914),
        (1.38, 0.956),
        (1.34, 1),
    ]
    h.turn(P, base, [(a * r, t * length) for a, t in profile], claret, UP, n=14)
    for a, t in ((1.38, 0.052), (1.067, 0.142), (0.962, 0.842), (1.323, 0.931)):
        h.pipe([x, y + length * t, z], r * a, 0.148 * r, white, B, UP, n=14, k=5)
    for j in range(6):
        a = tau * j / 6
        h.rod(
            (x + 0.878 * r * cos(a), y + 0.18 * length, z + 0.878 * r * sin(a)),
            (x + 0.735 * r * cos(a), y + 0.817 * length, z + 0.735 * r * sin(a)),
            0.081 * r,
            white,
            G,
            n=5,
        )


def baluster(h, start, end, n, k=1):
    a, b = V(start), V(end)
    for y, r, m in ((0.037, 0.067, I), (0.395, 0.022, B), (0.733, 0.059, P), (0.791, 0.022, G)):
        h.rod(a + Y * y * k, b + Y * y * k, r * k, teal if m == P else white, m, n=8)
    for i in range(n + 1):
        p = a.lerp(b, i / n)
        h.rod(p, p + Y * 0.769 * k, 0.032 * k, white, B if i % 3 == 0 else I, n=7)
        if i % 3 == 0:
            h.ball(p + Y * 0.797 * k, (0.079 * k, 0.081 * k, 0.079 * k), white, G, n=8, k=5)
        else:
            h.turn(
                P,
                p,
                [
                    (u * k, v * k)
                    for (u, v) in (
                        (0.044, 0.153),
                        (0.071, 0.237),
                        (0.026, 0.34),
                        (0.058, 0.572),
                        (0.032, 0.609),
                    )
                ],
                claret,
                UP,
                n=7,
            )


def lamp(h, base, k=1):
    p = V(base)
    h.turn(
        B,
        p,
        [(u * k, v * k) for (u, v) in ((0.137, 0), (0.153, 0.041), (0.095, 0.093), (0.115, 0.134))],
        rot=UP,
        n=14,
    )
    h.turn(L, p, [(0.104 * k, 0.128 * k), (0.117 * k, 0.351 * k)], rot=UP, n=14)
    h.turn(
        B,
        p,
        [
            (0.152 * k, 0.345 * k),
            (0.157 * k, 0.371 * k),
            (0.067 * k, 0.431 * k),
            (0.027 * k, 0.479 * k),
        ],
        rot=UP,
        n=12,
    )
    for j in range(4):
        a = pi * 0.25 + j * pi * 0.5
        v = V((cos(a), 0, sin(a)))
        h.rod(
            p + (0.115 * v + 0.122 * Y) * k, p + (0.127 * v + 0.36 * Y) * k, 0.012 * k, white, I, n=5
        )
    h.ball(p + Y * 0.482 * k, (0.046 * k, 0.049 * k, 0.046 * k), white, G, n=8, k=4)
