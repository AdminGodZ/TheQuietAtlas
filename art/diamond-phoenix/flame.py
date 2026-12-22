"""Diamond flight surfaces. Drawing units in the silhouette, metres in depth."""

from math import sin, pi
from random import Random
from studio import V, Q, Z, X, white, scale, bez, dims
from wild import blend

r = Random(77649)
brilliant = "Brilliant"
armor = "Rosecut"
silver = "WhiteGold"
obsidian = "BlackIce"
cold = 0xD6E6FF
frost = 0xF7FDFF
smoke = 0x7788B1
blue = 0x657DC5
deep = 0x313C62
cloud = 0x98B2DF
dawn = 0xFDDABB
shadow = 0x435376
tones = [cold, 0x96ABDA, 0x8EA5D2, 0x8699C9, 0xEDE5EC, 0x968FC6, 0x91A1C5]


def unit():
    return dims["scale"]


def pos(x, y, z=0):
    return V(((x - 562) * unit(), (452 - y) * unit(), z))


def line(path):
    return [pos(*k) for k in path]


def through(knots, t):
    n = (len(knots) - 1) // 3
    index = min(n - 1, int(t * n))
    return bez(*knots[3 * index : 3 * index + 4], t * n - index)


def interpolate(y, knots):
    if y < knots[0][0]:
        return knots[0][1]
    for (a, c), (b, d) in zip(knots, knots[1:]):
        if y < b:
            return c + (d - c) * (y - a) / (b - a)
    return knots[-1][1]


def blade(
    h,
    path,
    width,
    tone=cold,
    *,
    k=9,
    ridge=0.36,
    front=Z,
    twist=0.0,
    bias=0.09,
    wire=0.0,
    material=brilliant,
    tip=0.48,
    inset=None,
):
    # A scrolling navette cut. Independent stations on the two rims and
    # the keel form elongated kite facets down each curved vane.
    assert (len(path) - 1) % 3 == 0
    path = [V(p) for p in path]

    def sample(t):
        t = max(0.0, min(1.0, t))
        p = through(path, t)
        d = (through(path, min(1, t + 0.00023)) - through(path, max(0, t - 0.00023))).normalized()
        base = d.cross(front)
        if base.length < 0.018:
            base = d.cross(X)
        x = Q(d, twist * (t - 0.26)) @ base.normalized()
        z = x.cross(d).normalized()
        if isinstance(width, (float, int)):
            u = t / tip if t < tip else (1 - t) / (1 - tip)
            a = width * (0.013 + 0.987 * sin(u * pi / 2) ** 0.813)
        else:
            a = interpolate(t, width)
        return p, x, z, unit() * a

    # Two bands of offset facets on the crown, with a much deeper pavilion.
    face = [
        (-1.0, 0.0, 0),
        (-0.574, 0.688, 0.47),
        (-0.147, 0.841, -0.18),
        (0.106, 1.0, 0.21),
        (0.667, 0.581, -0.3),
        (1.0, 0.0, 0.08),
        (0.536, -0.718, 0.39),
        (-0.031, -1.271, -0.13),
        (-0.688, -0.411, 0.216),
    ]
    vertices = []
    colors = []
    faces = []
    n = len(face)
    for i in range(k + 1):
        for j, (u, v, f) in enumerate(face):
            end = i in (0, k)
            t = (i + (0.0 if end else f + r.uniform(-0.198, 0.198))) / k
            p, x, z, w = sample(t)
            if j not in (0, 5):
                u += r.uniform(-0.129, 0.134)
                v += r.uniform(-0.164, 0.176)
            else:
                v += 0.119 * sin(8.74 * t + u)
            vertices.append(p + w * (x * (u + bias * abs(u)) + z * (v * ridge)))
            tint = blend(tone, r.choice(tones), r.uniform(0.013, 0.273))
            colors.append(scale(tint, (0.732 + 0.207 * t) * r.uniform(0.814, 1.041)))
            if i:
                a = (i - 1) * n + j
                b = (i - 1) * n + ((j + 1) % n)
                if f > face[(j + 1) % n][2]:
                    faces.extend([(a, b, b + n), (a, b + n, a + n)])
                else:
                    faces.extend([(a, b, a + n), (a + n, b, b + n)])
    faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))])
    h.part(material, vertices, faces, colors=colors)
    if inset:
        # A narrow, faceted lancet follows the twist of the primary. Set both
        # sides in a gold thread that tapers into the last point of the vane.
        stones, sides, shades = [], [], []
        for i in range(15):
            t = i / 14
            p, x, z, w = sample(0.306 + 0.661 * t)
            span = (0.024 + sin(pi * t) ** 1.42) * w
            base = p + z * (w * ridge * 1.024)
            stones.extend(
                [base - x * (0.222 * span), base + z * (0.183 * span), base + x * (0.252 * span)]
            )
            shades.extend([scale(inset, 0.37), blend(inset, frost, 0.21 + 0.15 * (i % 2)), inset])
            if i:
                a = 3 * i
                sides.extend(
                    [(a - 3, a - 2, a), (a - 2, a + 1, a), (a - 2, a - 1, a + 2), (a - 2, a + 2, a + 1)]
                )
        h.part("Aurora", stones, sides, colors=shades)
        for edge in (0, 2):
            h.tube(
                stones[edge::3],
                [0.006 + 0.016 * sin(pi * i / 14) for i in range(15)],
                white,
                "Electrum",
                5,
            )
    if wire:
        for idx in (0, 5):
            pts = vertices[idx::n]
            h.tube(
                pts,
                [wire * (0.33 + 0.667 * sin(0.37 + 2.51 * j / k)) for j in range(k + 1)],
                white,
                silver,
                4,
            )


def scroll(h, points, width, tone=cold, **args):
    return blade(h, line(points), width, tone, **args)
