"""The stone plinth that the iron stands on, steps, piers and urns."""

from math import cos, pi, sin, tau
from random import Random
from studio import V, Q, Y, Model, scale
from house import BASE, bays, dome, reach, ruin
from iron import sweep

STONE = "Limestone"
# The pier of the orchids stands before the seam of the two halls: x, z and its face.
ORCHIDS = (-6.42, 4.9, 0.59)
dice = Random(77)

COPING = [
    [(-0.27, 0.0), (-0.285, 0.02), (-0.285, 0.07), (-0.25, 0.1), (0.25, 0.1), (0.285, 0.07), (0.285, 0.02), (0.27, 0.0)],
    [(0.27, 0.0), (0.2, -0.05), (0.18, -0.06)],
    [(-0.18, -0.06), (-0.2, -0.05), (-0.27, 0.0)],
]


def tone(k=0.18, base=0xFFFFFF):
    v = 1 - dice.random() * k
    return scale(base, (v))


def block(h, a, b, low, high, thick, lean=0.0, out=None):
    """A dressed stone with soft arrises, its face a little out of true."""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    gap = 0.012
    c = (a + b) / 2
    turn = Q((0, 1, 0), -__import__("math").atan2(d.z, d.x))
    size = ((b - a).length - gap, high - low - gap, thick * dice.uniform(0.96, 1.03))
    rot = turn @ Q((0, 0, 1), dice.uniform(-0.006, 0.006) + lean)
    h.box(c + V((0, (low + high) / 2, 0)), size, tone(), STONE, 0.022, rot)


def wall(h, points, low=-0.7, top=BASE - 0.1, thick=0.42, whole=lambda t: 1.0):
    """Courses of stone under a moulded coping, along a line of points."""
    length = [0]
    for a, b in zip(points, points[1:]):
        length.append(length[-1] + (V(b) - V(a)).length)

    def at(x):
        for j in range(len(points) - 1):
            if x <= length[j + 1] or j == len(points) - 2:
                return V(points[j]).lerp(V(points[j + 1]), (x - length[j]) / (length[j + 1] - length[j]))

    rows = 3
    for r in range(rows):
        y0, y1 = low + (top - low) * r / rows, low + (top - low) * (r + 1) / rows
        x = 0 if r % 2 == 0 else -0.35
        while x < length[-1] - 0.05:
            step = dice.uniform(0.55, 0.85)
            a, b = max(0, x), min(length[-1], x + step)
            if b - a > 0.12 and whole((a + b) / 2 / length[-1]) * rows > r + 0.3:
                block(h, at(a), at(b), y0, y1, thick)
            x += step
    # The coping lies in long slabs with open joints.
    x = 0
    while x < length[-1] - 0.05:
        step = dice.uniform(0.95, 1.3)
        b = min(length[-1], x + step)
        if whole((x + b) / 2 / length[-1]) > 0.95:
            n = 5
            pts = [at(x + 0.008 + (b - x - 0.016) * j / n) + V((0, top + dice.uniform(-0.004, 0.004), 0)) for j in range(n + 1)]
            shade = tone(0.14)
            sweep(h, pts, (0, 1, 0), COPING, shade, STONE)
            for end, sign in ((0, 1), (-1, -1)):
                p, q = pts[end], pts[end + sign]
                d = (q - p).normalized()
                side = d.cross(V((0, 1, 0))).normalized()
                ringed = [p + side * x_ + V((0, y_, 0)) for run in COPING for x_, y_ in run]
                h.part(STONE, ringed, [tuple(range(len(ringed)))], shade)
        x = b


def pier(h, at, face, high=1.5, w=0.62):
    at = V(at)
    q = Q((0, 1, 0), face)
    for y0, y1, s in ((-0.7, 0.16, 1.24), (0.16, 0.26, 1.12), (0.26, high - 0.22, 1.0), (high - 0.22, high - 0.13, 1.12), (high - 0.13, high, 1.32)):
        h.box(at + V((0, (y0 + y1) / 2, 0)), (w * s, y1 - y0, w * s), tone(0.12), STONE, 0.025, q)
    for a in range(4):
        r = q @ Q((0, 1, 0), a * pi / 2)
        h.box(at + V((0, high * 0.52, 0)) + r @ V((0, 0, w * 0.5)), (w * 0.62, high * 0.46, 0.03), tone(0.1), STONE, 0.012, r)


def urn(h, at, size=1.0, face=0.0, tilt=0.0, colour=0xFFFFFF):
    """A garden urn with a gadrooned bowl, an egg moulding and two scrolled handles."""
    at, k = V(at), size
    turn = Q((0, 0, 1), tilt) @ Q((0, 1, 0), face)
    q = turn @ Q((1, 0, 0), -pi / 2)
    shade = tone(0.08, colour)
    h.box(at + turn @ V((0, 0.045 * k, 0)), (0.42 * k, 0.09 * k, 0.42 * k), shade, STONE, 0.012, turn)
    n = 72
    outer = [(0.19, 0.09), (0.2, 0.12), (0.12, 0.16), (0.07, 0.23), (0.085, 0.28), (0.13, 0.3)]
    bowl = [(0.13, 0.3), (0.24, 0.35), (0.31, 0.43), (0.325, 0.51), (0.29, 0.57)]
    neck = [(0.29, 0.57), (0.27, 0.6), (0.27, 0.7), (0.31, 0.77), (0.37, 0.8), (0.385, 0.825), (0.37, 0.845), (0.33, 0.84), (0.27, 0.74), (0.25, 0.7), (0.02, 0.69)]
    for row, lobes in ((outer, 0), (bowl, 1), (neck, 0)):
        vs, fs = [], []
        dense = []
        if lobes:
            # The bowl is one round line. The mouldings keep their edges.
            from sculpt import curve

            dense = [(x, y) for x, y, _ in curve([(x, y, 0) for x, y in row], 15)]
        else:
            for a, b in zip(row, row[1:]):
                for j in range(3):
                    dense.append((a[0] + (b[0] - a[0]) * j / 3, a[1] + (b[1] - a[1]) * j / 3))
            dense.append(row[-1])
        for j, (r, y) in enumerate(dense):
            for i in range(n):
                a = tau * i / n
                g = 1 + (0.055 * abs(sin(a * 8)) - 0.02) * sin(pi * j / (len(dense) - 1)) if lobes else 1
                vs.append(turn @ V((r * g * k * cos(a), y * k, r * g * k * sin(a))) + at)
                if j:
                    p, s = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                    fs.append((p, p + n, s + n, s))
        h.part(STONE, vs, fs, shade, smooth=True)
    for i in range(24):
        a = tau * i / 24
        h.ball(at + turn @ V((0.375 * k * cos(a), 0.825 * k, 0.375 * k * sin(a))), (0.026 * k, 0.03 * k, 0.026 * k), shade, STONE, None, 6, 4)
    for s in (-1, 1):
        pts = [V((s * x, y, 0)) * k for x, y in ((0.27, 0.62), (0.38, 0.7), (0.47, 0.64), (0.46, 0.54), (0.38, 0.47), (0.31, 0.46))]
        from sculpt import curve

        pts = [V(p) for p in curve([tuple(p) for p in pts], 19)]
        h.tube([at + turn @ p for p in pts], [(0.027 + 0.006 * abs(2 * j / 18 - 1) ** 3) * k for j in range(19)], shade, STONE, 12)
    return at + turn @ V((0, 0.7 * k, 0))


def steps(h, at, face, width, count=4):
    """Worn steps down into the pond."""
    q = Q((0, 1, 0), face)
    at = V(at)
    for i in range(count):
        y = 0.42 - i * 0.2
        x = -width / 2
        while x < width / 2 - 0.05:
            w = min(dice.uniform(0.6, 0.95), width / 2 - x)
            h.box(at + q @ V((x + w / 2, y - 0.12, 0.38 * i)), (w - 0.012, 0.24, 0.46), tone(0.14), STONE, 0.03, q @ Q((0, 0, 1), dice.uniform(-0.012, 0.012)))
            x += w


def fallen(h, at, size, face, tilt):
    h.box(at, size, tone(0.2), STONE, 0.04, Q((0, 1, 0), face) @ Q((0, 0, 1), tilt))


def build():
    h = Model("Plinth")
    first, second = bays()
    for b, left, right in ((first, True, False), (second, False, False)):
        w = b.across(b.count - 1) + 0.72
        wall(h, [b.site(-w, 0, -b.half), b.site(w, 0, -b.half)])
        # The front has sunk, and only a few stones still break the surface.
        wall(h, [b.site(-w, 0, b.half), b.site(w, 0, b.half)], top=0.13, whole=lambda t: 0.9 if (t * 7.3) % 1 > 0.36 else 0.2)
        if left:
            wall(h, [b.site(-w, 0, -b.half), b.site(-w, 0, -b.half * 0.52)])
            wall(h, [b.site(-w, 0, b.half * 0.52), b.site(-w, 0, b.half)])
            steps(h, b.site(-w - 0.3, 0, 0), b.d["face"] - pi / 2, 2.3)
    d = dome()
    back = [d.ring(k / 2, d.radius, 0) for k in range(-9, 13)]
    wall(h, back)
    for a, b in ((12, 13.6), (18.8, 22.4)):
        wall(h, [d.ring((a + (b - a) * j / 6) / 2, d.radius, 0) for j in range(7)], whole=lambda t: 1.0 if t < 0.5 or t > 0.8 else 0.6)
    b = ruin()
    wall(h, [b.site(b.across(-0.5), 0, -b.half), b.site(b.across(2.5), 0, -b.half)], whole=lambda t: 1 if t < 0.72 else 1.75 - 1.5 * t)
    h.finish()

    h = Model("Piers")
    pier(h, V((ORCHIDS[0], 0, ORCHIDS[1])), ORCHIDS[2], 0.95, 0.7)
    urn(h, V((ORCHIDS[0], 0.95, ORCHIDS[1])), 1.2, ORCHIDS[2])
    w = second.across(second.count - 1) + 0.72
    p = second.site(w, 0, second.half + 0.1)
    pier(h, p, second.d["face"], 1.35)
    urn(h, p + V((0, 1.35, 0)), 0.95, second.d["face"])
    # An urn stands low in the water under the dome. The queen of the night grows in it.
    p = d.site(2.15, 0, 2.45)
    q = Q((0, 1, 0), d.d["face"] + 0.2)
    for y0, y1, s in ((-0.7, 0.1, 0.74), (0.1, 0.2, 0.64), (0.2, 0.3, 0.56)):
        h.box(p + V((0, (y0 + y1) / 2, 0)), (s, y1 - y0, s), tone(0.12), STONE, 0.025, q)
    urn(h, p + V((0, 0.3, 0)), 1.0, d.d["face"] + 0.2)
    # Thresholds under the two gables, and the stone that both their legs share.
    for b, side, low in ((first, 1, 0.0), (second, -1, -0.03)):
        u = side * (b.across(b.count - 1) + 0.62)
        for j in range(4):
            c = b.site(u, -0.2 + low, -1.2 + 0.8 * j)
            h.box(c, (0.6, 0.98, 0.785), tone(0.14), STONE, 0.03, Q((0, 1, 0), b.d["face"]) @ Q((0, 0, 1), dice.uniform(-0.01, 0.01)))
    a, b = first.site(first.across(first.count - 1) + 0.62, 0, first.half), second.site(-second.across(second.count - 1) - 0.62, 0, second.half)
    from math import atan2

    h.box((a + b) / 2 + V((0, -0.2, 0)), ((b - a).length + 0.46, 1.02, 0.5), tone(0.1), STONE, 0.03, Q((0, 1, 0), atan2(-(b - a).z, (b - a).x)))
    for k, high in ((5, 1.5), (11, 1.5)):
        p = d.ring(k, d.radius + 0.12, 0)
        pier(h, p, d.d["face"] - tau * k / 16, high, 0.7)
    for at, size, face, tilt in (
        ((7.3, 0.02, 3.3), (0.95, 0.32, 0.5), 0.6, 0.3),
        ((8.6, -0.05, 2.4), (0.7, 0.3, 0.44), -0.4, -0.2),
        ((-12.9, -0.02, 8.6), (0.9, 0.3, 0.5), 0.2, 0.14),
    ):
        fallen(h, at, size, face, tilt)
    urn(h, (7.9, -0.16, 4.35), 0.95, 0.5, 1.15)
    h.finish()
