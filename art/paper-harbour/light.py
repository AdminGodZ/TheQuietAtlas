"""The lighthouse: a six-sided tube that folds flat, on three sheets of rock."""

from math import cos, hypot, pi, sin, sqrt, tau
from random import Random
import numpy as np
from card import Card
from book import band
from town import _ball, pine, tree, Row
import studio
from draw import (
    arc, arch, brick, cream, dot, fill, hatch, haze, indigo, inside, leaf, line, linen, mint, moss, mustard,
    night, rect, red, sand, scallops, slate, stock, tinted,
)

PITCH = 1.62


def cone(name):
    return next(c for c in studio.dims["light"]["cones"] if c["id"] == name)


def side(c, h, x=0.5):
    """A point on one side of a cone: height above its foot, and 0 to 1 across."""
    k = 1 - h / c["apex"]
    length = hypot(c["apex"], c["radius"] * sqrt(3) / 2)
    return (c["radius"] * k * (x - 0.5), -length * k)


def strip(c, a, b, over=0.0, n=1):
    """The part of a side between two heights."""
    left = [side(c, a + (b - a) * i / n, -over) for i in range(n + 1)]
    right = [side(c, a + (b - a) * i / n, 1 + over) for i in range(n + 1)]
    return right + left[::-1]


def tower(i):
    c = cone("Tower")
    top = studio.dims["light"]["gallery"]
    card = Card("Tower%d" % i)
    r = Random(90 + i)
    wall = strip(c, 0, top)
    wash, key, holes, panes = [tinted(wall, stock, i)], [], [], []
    # A red band winds up around the tower, from side to side.
    for k in range(-1, 5):
        lo = [k * PITCH + PITCH * (i + e) / 6 for e in (0, 1)]
        hi = [v + PITCH * 0.47 for v in lo]
        q = [side(c, min(top, max(0.44, v)), e) for v, e in ((lo[0], 0), (lo[1], 1), (hi[1], 1), (hi[0], 0))]
        if hi[1] > 0.44 and lo[0] < top:
            wash.append(fill(q, red))
            wash.append(line(q, 0.03, brick, 0.35, True))
            key.append(line([q[0], q[1]], 0.018, indigo))
            key.append(line([q[3], q[2]], 0.018, indigo))
    # Rough stone at the foot.
    foot = strip(c, 0, 0.44)
    wash.append(fill(foot, linen))
    for j in range(3):
        a, b = 0.147 * j, 0.147 * (j + 1)
        cuts = [0] + sorted(r.uniform(0.2, 0.8) for _ in range(2 + j % 2)) + [1]
        for u, v in zip(cuts, cuts[1:]):
            q = [side(c, a, u), side(c, a, v), side(c, b, v), side(c, b, u)]
            if r.random() < 0.5:
                wash.append(fill(q, r.choice([sand, "#e4d6c4", cream]), 0.8))
            key.append(line(q, 0.011, indigo, 0.8, True))
    for _ in range(26):
        h, u = r.uniform(0.5, top - 0.2), r.uniform(0.06, 0.82)
        x, y = side(c, h, u)
        key.append(line([(x, y), (x + r.uniform(0.05, 0.1), y)], 0.008, indigo, 0.42))
    if i in (1, 2, 3):
        shade = [side(c, 0, 0.42 if i == 2 else 0.62), side(c, 0, 1), side(c, top, 1), side(c, top, 0.42 if i == 2 else 0.62)]
        key.append(hatch(shade, 1.1, 0.05, 0.01, indigo, 0.5, i))
    # Windows climb with the stairs behind them.
    for h, on in ((1.12, 5), (1.78, 0), (2.42, 1), (2.95, 0), (3.42, 5), (2.2, 3), (3.2, 2)):
        if on == i:
            x, y = side(c, h)
            w = 0.19 if h < 3 else 0.16
            holes.append(arch(x - w / 2, y, w, 0.34))
            rim = arch(x - w / 2 - 0.045, y - 0.045, w + 0.09, 0.43)
            wash.append(fill(rim, stock))
            key.append(line(rim, 0.014, indigo, 1, True))
            key.append(line([(x - w / 2 - 0.07, y - 0.05), (x + w / 2 + 0.07, y - 0.05)], 0.028, indigo))
            panes.append((x, y, w))
    if i == 0:
        x, y = side(c, 0)
        frame = arch(x - 0.24, y, 0.48, 0.86)
        leaf_ = arch(x - 0.18, y, 0.36, 0.78)
        key += [line(leaf_, 0.018, indigo, 1, True), line([(x, y), (x, y + 0.75)], 0.012, indigo)]
        wash += [fill(frame, stock), fill(leaf_, indigo)]
        for s in (-1, 1):
            for a, b in ((0.08, 0.3), (0.36, 0.56)):
                key.append(line(rect(x + s * 0.09 - 0.055, y + a, 0.11, b - a), 0.01, haze, 0.9, True))
        key.append(dot(x + 0.035, y + 0.34, 0.018, mustard))
    key += [line(wall, 0.02, indigo, 0.95, True)]
    card.sheet(wall, holes, z=0, t=0.032, wash=wash, key=key, bevel=0.006)
    for x, y, w in panes:
        card.sheet(rect(x - w / 2 - 0.02, y - 0.02, w + 0.04, 0.38), z=-0.04, t=0.006, tone="#ffe2a0", mat="Tissue", bevel=0.001)
    if i == 0:
        x, y = side(c, 0)
        ring = arch(x - 0.25, y, 0.5, 0.88)
        inner = arch(x - 0.185, y, 0.37, 0.79)
        card.sheet([ring[0], *ring[:1:-1], ring[1], inner[1], *inner[2:], inner[0]], z=0.026, t=0.026, tone=stock)
        card.sheet(rect(x - 0.32, y, 0.64, 0.055), z=0.1, t=0.1, tone=linen)
    # A corbelled ring below the gallery.
    q = strip(c, top - 0.17, top - 0.02, 0.03)
    card.sheet(q, z=0.036, t=0.034, tone=stock)
    for k in range(4):
        x0, y0 = side(c, top - 0.17, (k + 0.18) / 4)
        x1, _ = side(c, top - 0.17, (k + 0.82) / 4)
        card.sheet([(x0, y0 - 0.1), (x1, y0 - 0.1), (x1, y0 + 0.01), (x0, y0 + 0.01)], z=0.024, t=0.022, tone=red, bevel=0.004)


def lantern(i):
    c = cone("Lantern")
    high = 0.84
    card = Card("Lantern%d" % i)
    wall = strip(c, 0, high)
    holes = []
    w = c["radius"]
    # A diamond lattice between four panes.
    for u0, u1 in ((0.12, 0.47), (0.53, 0.88)):
        for h0, h1 in ((0.17, 0.42), (0.47, 0.72)):
            holes.append([side(c, h0, u0), side(c, h0, u1), side(c, h1, u1), side(c, h1, u0)])
    card.sheet(wall, holes, z=0, t=0.034, wash=[fill(wall, red)], key=[line(wall, 0.02, indigo, 1, True)], bevel=0.006)
    card.sheet(strip(c, 0.13, 0.76, -0.06), z=-0.04, t=0.006, tone="#8fa9bd", mat="Lens", bevel=0.001)
    card.sheet(strip(c, 0, 0.1, 0.03), z=0.026, t=0.026, tone=stock)


def roof(i):
    c = cone("Roof")
    card = Card("Roof%d" % i)
    length = hypot(c["apex"], c["radius"] * sqrt(3) / 2)
    half = c["radius"] / 2
    q = [(-half, -length), (half, -length), (0.012, -0.03), (-0.012, -0.03)]
    edge = []
    n = 4
    for k in range(n):
        a, b = -half + 2 * half * k / n, -half + 2 * half * (k + 1) / n
        edge += arc((a + b) / 2, -length, (b - a) / 2, pi, tau, 5, 0.055)[: None if k == n - 1 else -1]
    outline = edge + [(0.012, -0.03), (-0.012, -0.03)]
    tiles, lines = scallops(-half - 0.05, -length - 0.02, 2 * half + 0.1, length, 0.13, night, 0.011, 0.85, [indigo, "#3f5f94"], i)
    wash = [fill(outline, slate)] + [inside(outline, tiles)]
    key = [inside(outline, lines), line(outline, 0.022, indigo, 1, True)]
    if i in (1, 2):
        key.append(hatch(q, 1.2, 0.045, 0.01, night, 0.6, i))
    card.sheet(outline, z=0, t=0.034, wash=wash, key=key, bevel=0.006)
    card.sheet([(-half, -length), (half, -length), (half * 0.93, -length * 0.93), (-half * 0.93, -length * 0.93)], z=0.02, t=0.02, mat="Foil", bevel=0.004)


def gallery():
    g = studio.dims["light"]["gallery"]
    c = cone("Tower")
    r = c["radius"] * (1 - g / c["apex"])
    outer = 1.0
    k = 1.06 * r
    hexa = [(-k, 0), (-k / 2, -0.866 * k), (k / 2, -0.866 * k), (k, 0)]
    for s, name in ((1, "Front"), (-1, "Back")):
        card = Card("Gallery" + name)
        q = arc(0, 0, outer, pi, tau, 18) + hexa[::-1]
        hole = q if s > 0 else [(x, -y) for x, y in q]
        boards = []
        for j in range(26):
            a = pi * (j + 0.5) / 26
            boards.append(line([(0.5 * cos(a), -s * 0.5 * sin(a)), (outer * cos(a), -s * outer * sin(a))], 0.011, slate, 0.7))
        card.sheet(hole, z=0, t=0.05, wash=[fill(hole, linen)], key=[inside(hole, boards), line(hole, 0.02, indigo, 1, True)])
        rail = Card("Rail" + name)
        R = outer - 0.05
        half = R * pi / 2
        turn = 1 if s > 0 else -1
        bend = lambda x, y, turn=turn, R=R: (R * np.sin(x / R) * turn, y, R * np.cos(x / R) * turn)
        outline = rect(-half, 0.0, 2 * half, 0.36)
        n = 17
        holes = []
        for j in range(n):
            a, b = -half + 2 * half * (j + 0.16) / n, -half + 2 * half * (j + 0.84) / n
            m = (a + b) / 2
            holes.append([(a, 0.06), (b, 0.06), (b, 0.2), (m, 0.3), (a, 0.2)])
        rail.sheet(outline, holes, z=0, t=0.024, tone=red, bend=bend, grid=0.12, bevel=0.005)
        rail.tube([bend(x, 0.37) for x in np.linspace(-half, half, 24)], 0.02, mat="Foil", n=7)


def finial():
    card = Card("Finial")
    card.tube([(0, -0.12, 0), (0, 0.62, 0)], 0.018, mat="Foil", n=8)
    card.solid(*_ball(0, 0.03, 0, 0.085, 18, 10), mat="Foil")
    card.solid(*_ball(0, 0.18, 0, 0.045, 14, 8), mat="Foil")
    # A little ship for a weather vane.
    hull = [(-0.2, 0.42), (0.2, 0.42), (0.27, 0.52), (-0.24, 0.52)]
    card.sheet(hull, z=0.008, t=0.016, mat="Foil", bevel=0.003)
    for x, h in ((-0.09, 0.2), (0.07, 0.25)):
        card.sheet([(x - 0.07, 0.54), (x + 0.08, 0.54), (x + 0.03, 0.54 + h), (x - 0.05, 0.54 + h * 0.92)], z=0.006, t=0.012, mat="Foil", bevel=0.003)


def crag(points, n=5, seed=1, chip=0.03):
    """A ragged edge through some points."""
    r = Random(seed)
    out = []
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        for i in range(n):
            t = i / n
            out.append((ax + (bx - ax) * t + r.uniform(-chip, chip) * (i > 0), ay + (by - ay) * t + r.uniform(-chip, chip) * 1.4 * (i > 0)))
    return out + [points[-1]]


def rock(name, top, tone, seed, extra=None, grass=None):
    card = Card(name)
    edge = crag(top, 5, seed)
    x0, x1 = edge[0][0], edge[-1][0]
    outline = [(x0, 0), (x1, 0)] + edge[::-1]
    r = Random(seed)
    wash, key = [tinted(outline, tone, seed)], [line(outline, 0.02, indigo, 1, True)]
    # Creased like paper that was crumpled and smoothed out again. Every facet
    # has its own tone, and those turned away from the light are hatched.
    high = max(p[1] for p in edge) + 0.1
    step = 0.3
    n, m = int((x1 - x0) / step) + 2, int(high / step) + 3
    net = [[(x0 + (i - 0.5 + 0.5 * (j % 2)) * step + r.uniform(-0.13, 0.13), (j - 0.7) * step + r.uniform(-0.12, 0.12)) for i in range(n + 1)] for j in range(m)]
    facets, lines = [], []
    for j in range(m - 1):
        for i in range(n):
            a, b, c, d_ = net[j][i], net[j][i + 1], net[j + 1][i], net[j + 1][i + 1]
            pair = ((a, b, c), (b, d_, c)) if j % 2 == 0 else ((a, d_, c), (a, b, d_))
            for q in pair:
                k = r.random()
                facets.append(fill(q, [stock, "#e9e2da", "#b9bcc6", slate][int(k * 4)], [0.75, 0.5, 0.6, 0.55][int(k * 4)]))
                lines.append(line(q, 0.0085, indigo, 0.4, True))
                if k > 0.72:
                    lines.append(hatch(q, 1.05, 0.036, 0.009, indigo, 0.6, r.randrange(99)))
    wash.append(inside(outline, facets))
    key.append(inside(outline, lines))
    if grass:
        turf = []
        for x, y in edge:
            turf.append((x, y - 0.1 - 0.05 * sin(9 * x)))
        q = edge + turf[::-1]
        wash.append(inside(outline, [fill(q, mint)]))
        key.append(inside(outline, [line(turf, 0.014, indigo, 0.9)]))
        for x, y in edge[2:-2:2]:
            key.append(inside(outline, [line([(x, y - 0.09), (x + 0.02, y - 0.02)], 0.012, moss), line([(x + 0.03, y - 0.09), (x + 0.07, y - 0.03)], 0.012, moss)]))
    if extra:
        extra(card, wash, key)
    card.sheet(outline, z=0, t=0.05, wash=wash, key=key)
    return card, outline


def rocks():
    back, *_ = rock("RockBack", [(-1.95, 0.2), (-1.7, 0.72), (-1.25, 0.95), (-0.95, 1.5), (-0.4, 1.72), (0.3, 1.62), (0.85, 1.72), (1.2, 1.2), (1.6, 1.02), (1.9, 0.42), (2.05, 0.12)], "#d9d3cc", 11, grass=True)
    row = Row(1)
    tree(row, pine(-1.3, 0.9, 0.86, 0.5), moss, 3)
    tree(row, pine(-1.62, 0.62, 0.62, 0.4), leaf, 4)
    tree(row, pine(1.42, 1.0, 0.72, 0.46), moss, 5)
    for q in row.relief:
        back.sheet(**q)
    # Open in the middle, where the door is.
    mid, *_ = rock("RockMid", [(-1.95, 0.1), (-1.75, 0.5), (-1.35, 0.72), (-0.95, 0.62), (-0.6, 0.3), (-0.42, 0.12), (0.6, 0.12), (0.78, 0.34), (1.1, 0.52), (1.42, 0.38), (1.62, 0.1)], "#cfc8c2", 12, grass=True)
    # A shed for the keeper's boat.
    hut = [(-1.72, 0.32), (-1.08, 0.32), (-1.08, 0.88), (-1.4, 1.16), (-1.72, 0.88)]
    door = arch(-1.57, 0.34, 0.34, 0.5)
    mid.sheet(hut, z=0.032, t=0.03, wash=[fill(hut, mustard), fill(door, indigo)], key=[line(hut, 0.018, indigo, 1, True), line(door, 0.014, indigo, 1, True)] + [line([(-1.72 + 0.08 * k, 0.34), (-1.72 + 0.08 * k, 0.88)], 0.008, indigo, 0.6) for k in (1, 7)] + [line([(-1.4, 0.36), (-1.4, 0.82)], 0.01, stock)])
    mid.sheet(band([(-1.8, 0.83), (-1.6, 1.01), (-1.4, 1.19), (-1.2, 1.01), (-1.0, 0.83)], 0.07), z=0.05, t=0.026, tone=red)
    front, *_ = rock("RockFront", [(-1.75, 0.08), (-1.5, 0.3), (-1.2, 0.38), (-0.8, 0.24), (-0.5, 0.06)], "#e2dcd4", 13)
    # Steps that lead round from the path to the door.
    for k in range(5):
        x = 1.36 - 0.24 * k
        q = rect(x - 0.3, 0, 0.32, 0.05 + 0.034 * k)
        front.sheet(q, z=-0.035 * k, t=0.08, wash=[fill(q, linen)], key=[line(q, 0.014, indigo, 1, True)])


def build():
    for i in range(6):
        tower(i)
        lantern(i)
        roof(i)
    gallery()
    finial()
    rocks()
