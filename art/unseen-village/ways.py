"""The stairs, bridges, gutters and vaults between the rocks. All of them are
as unseen as the houses until a lamp gives them back."""

from math import atan2, ceil, cos, pi, sin, tau
from random import Random
from joinery import BRASS, BRICK, IRON, PLASTER, STONE, TILE, WOOD, COPPER, arch, plate, rect, tiles, trim
from sculpt import curve
from studio import Q, UP, V, X, Y, Z, Model, bez, dims, scale, white
from houses import h_turned, stream
from hide import strip
from snowfall import settle

INK, PALE = 0x23262E, 0xEDE5D6
half = pi / 2


def spot(i):
    return V(dims["spots"][i])


def line_of(points, n):
    return [V(p) for p in curve([tuple(p) for p in points], n)]


def stairway(h, points, wide, colour=PALE, tread=0.27, wall=0.34, rail=True, seed=1, foot=None):
    """Steps along a curve, between two low walls with a rounded coping."""
    r = Random(seed)
    line = line_of(points, 240)
    run = [0.0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1] + V((b.x - a.x, 0, b.z - a.z)).length)
    long = run[-1]
    n = max(2, round(long / tread))

    def at(s):
        s = max(0, min(long, s))
        i = next((i for i in range(1, len(run)) if run[i] >= s), len(run) - 1)
        f = (s - run[i - 1]) / max(1e-6, run[i] - run[i - 1])
        return line[i - 1].lerp(line[i], f)

    def way(s):
        d = at(s + 0.08) - at(s - 0.08)
        d.y = 0
        return d.normalized()

    for i in range(n):
        s = long * (i + 0.5) / n
        p, d = at(s), way(s)
        q = Q(Y, atan2(-d.z, d.x))
        y = max(at(long * i / n).y, at(long * (i + 1) / n).y)
        h.box((p.x, y - 0.11, p.z), (long / n + 0.05, 0.22, wide), scale(colour, r.uniform(0.92, 1.05)), STONE, 0.024, q)
    if not rail:
        return line
    for side in (-1, 1):
        m = max(3, round(long / 0.42))
        for i in range(m):
            s = long * (i + 0.5) / m
            p, d = at(s), way(s)
            a, b = at(long * i / m), at(long * (i + 1) / m)
            tilt = atan2(b.y - a.y, long / m)
            q = Q(Y, atan2(-d.z, d.x))
            o = V((-d.z, 0, d.x)) * side * (wide / 2 + 0.09)
            c = scale(colour, r.uniform(0.9, 1.03))
            h.box((p.x + o.x, p.y + wall / 2 - 0.2, p.z + o.z), (long / m + 0.03, wall + 0.42, 0.17), c, STONE, 0.02, q)
            h.box((p.x + o.x, p.y + wall + 0.05, p.z + o.z), (long / m / max(0.4, cos(tilt)) - 0.008, 0.1, 0.26), scale(PALE, r.uniform(0.94, 1.05)), STONE, 0.035, q @ Q(Z, tilt))
    return line


def span(h, a, b, wide, crown, spring, colour=PALE, n=1):
    """The arch that carries a stair or a channel across a gap."""
    a, b = V(a), V(b)
    d = V((b.x - a.x, 0, b.z - a.z))
    long = d.length
    q = Q(Y, atan2(-d.z, d.x))
    ya, yb = a.y - 0.16, b.y - 0.16
    low = spring
    holes = [arch(long * (i + 0.5) / n, low, long / n - 0.34, min(ya, yb) - crown - low, (long / n - 0.34) / 2 * 0.98, 16) for i in range(n)]
    outline = [(0, low - 0.01), (long, low - 0.01), (long, yb), (0, ya)]
    # Feet between the openings.
    merged = [(0, low)]
    for o in holes:
        merged += [o[0]] + o[:1:-1] + [o[1]]
    merged += [(long, low), (long, yb), (0, ya)]
    clean = [merged[0]]
    for p in merged[1:]:
        if abs(p[0] - clean[-1][0]) + abs(p[1] - clean[-1][1]) > 1e-4:
            clean.append(p)
    plate(h, STONE, clean, [], -wide / 2, wide / 2, colour, at=(a.x, 0, a.z), rot=q)
    ring = [(0.0, 0.0), (0.0, 0.03), (0.12, 0.03), (0.13, 0.0)]
    foot = V((a.x, 0, a.z))
    for o in holes:
        line = o[1:] + o[:1]
        trim(h, STONE, line, ring, scale(colour, 0.93), False, at=foot + q @ V((0, 0, wide / 2)), rot=q)
        if n == 1:
            trim(h, STONE, line, ring, scale(colour, 0.93), False, at=foot + q @ V((long, 0, -wide / 2)), rot=q @ Q(Y, pi))


def channel(name, points, wide=0.86, arches=2, spring=-0.9, lamp_end=True, seed=2):
    """A stone rill on arches: a ledge to walk on and a groove for the rain."""
    h = Model(name)
    r = Random(seed)
    line = line_of(points, 60)
    a, b = line[0], line[-1]
    span(h, a - Y * 0.1, b - Y * 0.1, wide - 0.1, 0.16, spring, 0xE3DACB, arches)
    n = max(3, round((b - a).length / 0.52))
    for i in range(n):
        p0, p1 = line[round(59 * i / n)], line[round(59 * (i + 1) / n)]
        m, d = (p0 + p1) / 2, p1 - p0
        q = Q(Y, atan2(-d.z, d.x)) @ Q(Z, atan2(d.y, V((d.x, 0, d.z)).length))
        c = scale(PALE, r.uniform(0.92, 1.05))
        long = d.length - 0.01
        h.box(m + q @ V((0, -0.09, 0)), (long, 0.18, wide), c, STONE, 0.02, q)
        for z, w, t in ((-wide / 2 + 0.06, 0.13, 0.17), (0.02, 0.1, 0.13), (wide / 2 - 0.05, 0.11, 0.17)):
            h.box(m + q @ V((0, t / 2 - 0.01, z)), (long, t, w), c, STONE, 0.02, q)
    strip(h, -9)
    h.finish()
    w = Model(name + "Stream")
    side = V((-(b - a).z, 0, (b - a).x)).normalized()
    down = a.y > b.y
    pts = line if down else line[::-1]
    mid = [p + side * (-wide * 0.2) + Y * 0.075 for p in pts]
    end = mid[-1]
    d = (mid[-1] - mid[-6]).normalized()
    fall = [end + d * (0.05 + 0.34 * t) + Y * (-1.7 * t * t) for t in [i / 14 for i in range(1, 15)]]
    stream(w, mid[::4] + fall, [0.27] * len(mid[::4]) + [0.27 + 0.006 * i for i in range(14)], cup=0.05, n=5)
    stream(w, [p + side * (wide * 0.22) + Y * 0.012 for p in pts][::4], 0.36, n=5)
    w.finish()
    return h


def flume():
    """A timber trough from the pier up to the first door, with a plank beside
    it for whoever keeps it clean."""
    h = Model("Way0-3")
    r = Random(12)
    a, b = V((-8.95, 1.5, 4.25)), V((-5.75, 2.5, 1.75))
    d = b - a
    q = Q(Y, atan2(-d.z, d.x)) @ Q(Z, atan2(d.y, V((d.x, 0, d.z)).length))
    long = d.length
    oak = 0x9A7458
    n = 5
    for i in range(n):
        m = a + d * ((i + 0.5) / n)
        l = long / n + 0.03
        for z, t, w, y in ((0.1, 0.04, 0.34, 0.0), (0.1 - 0.17, 0.2, 0.04, 0.09), (0.1 + 0.17, 0.2, 0.04, 0.09)):
            h.box(m + q @ V((0, y, z - 0.32)), (l, t, w), scale(oak, r.uniform(0.86, 1.1)), WOOD, 0.008, q)
        for z in (0.12, 0.27, 0.42):
            h.box(m + q @ V((0, 0.03, z)), (l, 0.04, 0.14), scale(0xC7A07C, r.uniform(0.86, 1.08)), WOOD, 0.008, q)
    turn = Q(Y, atan2(-d.z, d.x))
    for i in range(4):
        p = a + d * ((i + 0.35) / 3.7)
        for z in (-0.42, 0.46):
            top = p + turn @ V((0, -0.05, z))
            h.beam(top + turn @ V((0, 0, 0.16 * (1 if z > 0 else -1))) - Y * (p.y + 0.9), top + Y * (0.2 if z < 0 else 0.72), 0.085, 0.085, scale(oak, 0.82), WOOD, 0.01)
        h.box(p + turn @ V((0, -0.09, 0.02)), (0.09, 0.1, 1.02), scale(oak, 0.8), WOOD, 0.01, turn)
        if i:
            o = a + d * ((i - 0.65) / 3.7)
            h.tube([o + turn @ V((0, 0.62, 0.46)), (o + p) / 2 + turn @ V((0, 0.5, 0.46)), p + turn @ V((0, 0.62, 0.46))], 0.018, 0xD8C29A, "Rope", 6)
    strip(h, -9)
    h.finish()
    w = Model("Way0-3Stream")
    line = [b + (a - b) * (i / 14) + q @ V((0, 0.085, -0.22)) for i in range(15)]
    back = (a - b).normalized()
    fall = [line[-1] + back * (0.04 + 0.4 * t) - Y * (1.45 * t * t) for t in [i / 12 for i in range(1, 13)]]
    stream(w, line + fall, 0.29, cup=0.05, n=5)
    stream(w, [b + (a - b) * (i / 14) + q @ V((0, 0.058, 0.27)) for i in range(15)], 0.42, n=5)
    w.finish()
    return h


def alley():
    """Steps between two houses, then a walk along the wall behind them."""
    h = Model("Way3-4")
    pts = [(-3.0, 2.42, 1.0), (-2.62, 2.62, 0.3), (-2.52, 3.35, -1.2), (-2.35, 3.95, -2.7), (-1.7, 4.0, -3.55), (-0.3, 3.75, -3.72), (0.9, 3.3, -3.7), (1.9, 2.95, -3.5)]
    stairway(h, pts, 0.72, seed=4)
    line = line_of(pts, 60)
    for i in (12, 24, 36, 46):
        p = line[i]
        h.box((p.x, (p.y - 1.0) / 2 - 0.12, p.z), (0.62, p.y + 0.8, 0.62), 0xDDD4C5, STONE, 0.03)
    for i, j in ((12, 24), (36, 46)):
        a, b = line[i], line[j]
        span(h, a - Y * 0.1, b - Y * 0.1, 0.8, 0.1, 1.2, 0xDDD4C5, 1)
    strip(h, -9)
    h.finish()
    return h


def footbridge(name, pts, seed, wide=0.78, spring=0.2):
    h = Model(name)
    line = stairway(h, pts, wide, seed=seed)
    a, b = line[14], line[-14]
    top = max(line[len(line) // 2].y, 0)
    d = V((b.x - a.x, 0, b.z - a.z))
    q = Q(Y, atan2(-d.z, d.x))
    long = d.length
    # One segment of a circle carries it, with a ring of cut stones.
    hole = arch(long / 2, spring, long - 0.3, top - 0.42 - spring, (top - 0.42 - spring) * 0.8, 18)
    roof = [(V((p.x - a.x, 0, p.z - a.z)).dot(d) / long, p.y - 0.14) for p in line[14:-13:9]]
    outline = [(0, spring), hole[0]] + hole[:1:-1] + [hole[1], (long, spring)] + [(x, y) for x, y in reversed(roof) if 0.01 < x < long - 0.01]
    plate(h, STONE, outline + [(0, line[14].y - 0.14)], [], -wide / 2, wide / 2, 0xDDD4C5, at=(a.x, 0, a.z), rot=q)
    strip(h, -9)
    h.finish()
    return h


def vault():
    """A covered stair from the square down to the water gate."""
    h = Model("Way4-6")
    x = 3.05
    z0, z1 = -1.12, -2.55
    long = z0 - z1
    n = 6
    for i in range(n):
        h.box((x, 1.9 + 1.0 * (i + 1) / n - 0.12, z0 - long * (i + 0.5) / n), (0.96, 0.24, long / n + 0.05), PALE, STONE, 0.02)
    w = 1.5
    for z, turn, y in ((z0, 0, 1.86), (z1, pi, 2.86)):
        hole = arch(0, y - 0.02, 0.96, 1.62, 0.48, 14)
        top = 4.55
        line = [(-w / 2, 1.0), (w / 2, 1.0), (w / 2, top - 0.35), (w / 2 - 0.12, top - 0.35), (0.42, top + 0.02), (0.2, top + 0.22), (0, top + 0.28), (-0.2, top + 0.22), (-0.42, top + 0.02), (-w / 2 + 0.12, top - 0.35), (-w / 2, top - 0.35)]
        q = Q(Y, turn)
        plate(h, STONE, line, [hole], -0.22, 0.0, 0xE6DCCB, at=(x, 0, z), rot=q)
        trim(h, STONE, hole[1:] + hole[:1], [(-0.01, -0.02), (-0.01, 0.04), (0.02, 0.06), (0.12, 0.06), (0.15, 0.035), (0.15, 0.0)], PALE, False, at=(x, 0, z), rot=q)
        trim(h, STONE, line[2:], [(-0.02, 0.03), (0.02, 0.06), (0.06, 0.05), (0.08, 0.02), (0.08, -0.24), (-0.02, -0.25)], PALE, False, at=(x, 0, z), rot=q)
        # A stone fish over either door.
        h.ball(V((x, 4.36, z)) + q @ V((0, 0, 0.03)), (0.17, 0.075, 0.04), PALE, STONE, q, 14, 8)
        h.part(STONE, [V((x, 4.36, z)) + q @ V(p) for p in ((0.13, 0, 0.03), (0.27, 0.09, 0.03), (0.23, 0, 0.05), (0.27, -0.09, 0.03))], [(0, 3, 2), (0, 2, 1)], PALE)
    for s in (-1, 1):
        h.box((x + s * (w / 2 - 0.13), 2.6, (z0 + z1) / 2), (0.26, 3.2, long - 0.1), 0xE6DCCB, STONE, 0.01)
    k = 12
    for j in range(k):
        a, b = pi * j / k, pi * (j + 1) / k
        vs = []
        for z, y in ((z0 - 0.1, 3.02), (z1 + 0.1, 3.98)):
            for t in (a, b):
                vs.append((x + 0.48 * cos(t), y + 0.46 * sin(t) - 0.02, z))
        h.part(PLASTER, vs, [(0, 1, 3, 2)], 0xF1E8D6, smooth=True)
        vs = [(x + 0.66 * cos(t), 4.16 + 0.34 * sin(t), z) for z in (z0 - 0.18, z1 + 0.18) for t in (a, b)]
        h.part(COPPER, vs, [(0, 2, 3, 1)], white, smooth=True)
    strip(h, -9)
    h.finish()
    return h


def flight():
    """The way over the bakery: up one stepped gable and down the other."""
    h = Model("Way8-9")
    at, turn = V((5.55, 1.95, 6.0)), Q(Y, 0.06)
    s = next(q for q in dims["houses"] if q["id"] == "Pistachio")
    w, d = s["size"]
    r = Random(6)
    # Buttresses on the canal side continue the steps down to the ground.
    for side, low in ((-1, 0.0), (1, 1.15)):
        x = side * (w / 2 - 0.1)
        n = 9
        for i in range(n):
            y1 = s["wall"] + 0.16 - (s["wall"] - 0.05) * i / n
            if y1 < low:
                break
            z = -d / 2 - 0.06 - 0.16 * i
            h.box(at + turn @ V((x, (y1 + low - 0.3) / 2, z)), (0.4, y1 - low + 0.3, 0.17), scale(0x9CC76B, r.uniform(0.95, 1.02)), PLASTER, 0.01, turn)
            h.box(at + turn @ V((x, y1 + 0.035, z)), (0.5, 0.07, 0.2), PALE, STONE, 0.018, turn)
    a = at + turn @ V((w / 2 + 0.12, 1.35, -d / 2 - 0.62))
    b = spot(9) + V((-0.75, 0.05, 0.1))
    footline = [tuple(a), tuple(a.lerp(b, 0.5) + Y * 0.22), tuple(b)]
    line = stairway(h, footline, 0.7, seed=9, wall=0.26)
    span(h, line[4] - Y * 0.1, line[-4] - Y * 0.1, 0.72, 0.1, 0.6, 0xDDD4C5, 1)
    strip(h, -9)
    h.finish()
    return h


def ledge():
    """A gutter that winds round the foot of the lighthouse."""
    pts = [(10.05, 1.97, 0.3), (10.75, 2.2, -0.35), (11.35, 2.52, -1.15), (11.75, 2.78, -1.75)]
    return channel("Way10-12", pts, 0.82, 2, -0.9, seed=8)


def tower():
    """A slim white lighthouse in a harlequin's coat."""
    t = dims["tower"]
    at, r0, r1, tall = V(t["at"]), t["radius"], t["top"], t["tall"]
    h = Model("Tower", at)
    n = 40
    rad = lambda y: r1 + (r0 - r1) * (1 - y / tall) ** 1.6
    h.turn(STONE, (0, 0, 0), [(r0 + 0.32, -0.9), (r0 + 0.32, 0.2), (r0 + 0.27, 0.26), (r0 + 0.14, 0.28), (r0 + 0.14, 0.46), (r0 + 0.08, 0.52), (r0, 0.54)], 0xE4DCCD, UP, n)
    cobalt, pearl = 0x2856B8, 0xFFFBF2
    h.turn(PLASTER, (0, 0, 0), [(rad(0.5 + (tall - 0.5) * j / 24), 0.5 + (tall - 0.5) * j / 24) for j in range(25)], pearl, UP, 48)
    # Lozenges laid on like enamel, smaller towards the top.
    bands = 5
    for j in range(bands):
        y0, y1 = 0.9 + (tall - 1.55) * j / bands, 0.9 + (tall - 1.55) * (j + 1) / bands
        for i in range(8):
            a = tau * (i + 0.5 * (j % 2)) / 8
            da = tau / 16 * 0.94
            pts = []
            steps = 6
            up, down = [], []
            for k in range(steps + 1):
                f = k / steps
                y = y0 + (y1 - y0) * f
                w = da * (1 - abs(2 * f - 1))
                up.append((a + w, y))
                down.append((a - w, y))
            v2, f2 = [], []
            for k in range(steps + 1):
                for g in range(5):
                    t_ = down[k][0] + (up[k][0] - down[k][0]) * g / 4
                    y = up[k][1]
                    v2.append(((rad(y) + 0.012) * cos(t_), y, (rad(y) + 0.012) * sin(t_)))
                    if k and g:
                        q = k * 5 + g
                        f2.append((q - 6, q - 1, q, q - 5))
            h.part("Paint", v2, f2, cobalt if (i + j) % 3 else 0xE8A33A, smooth=True)
    # Door, small windows up the stair, corbelled gallery and rail.
    from joinery import door, window

    door(h, 0, 0.0, 0.62, 1.46, 0xB8324A, 0xFFFBF2, at=(-0.5 * 1.24, 0.28, 0.87 * 1.24), rot=Q(Y, -0.52), rise=0.31)
    for y, a in ((2.4, -0.1), (3.75, -0.75), (5.1, 0.1), (6.0, -0.6)):
        window(h, 0, 0, 0.3, 0.5, 0.15, 0xFFFBF2, at=(sin(a) * (rad(y) - 0.01), y, cos(a) * (rad(y) - 0.01)), rot=Q(Y, a), bars=(2, 2), plainly=True, deep=0.05)
    top = tall
    h.turn(STONE, (0, top - 0.5, 0), [(r1 + 0.02, 0), (r1 + 0.05, 0.1), (r1 + 0.16, 0.24), (r1 + 0.34, 0.36), (r1 + 0.44, 0.42), (r1 + 0.46, 0.5), (r1 + 0.44, 0.56), (0.2, 0.57)], 0xFFFBF2, UP, 48)
    for i in range(16):
        a = tau * i / 16
        h.tube([(cos(a) * (r1 + 0.0), top - 0.62, sin(a) * (r1 + 0.0)), (cos(a) * (r1 + 0.14), top - 0.4, sin(a) * (r1 + 0.14)), (cos(a) * (r1 + 0.36), top - 0.16, sin(a) * (r1 + 0.36))], [0.03, 0.05, 0.055], 0xFFFBF2, STONE, 7)
    for i in range(24):
        a = tau * i / 24
        p = V((cos(a) * (r1 + 0.4), top + 0.06, sin(a) * (r1 + 0.4)))
        h.rod(p, p + Y * 0.42, 0.011 if i % 4 else 0.02, INK, IRON, n=6)
    for y, w in ((0.48, 0.02), (0.28, 0.01)):
        h.pipe((0, top + y, 0), r1 + 0.4, w, INK, IRON, UP, 48, k=6)
    # Lantern room: slender ribs, and a copper cap with a ball.
    for i in range(10):
        a = tau * (i + 0.5) / 10
        h.rod((cos(a) * 0.62, top + 0.05, sin(a) * 0.62), (cos(a) * 0.62, top + 1.45, sin(a) * 0.62), 0.02, INK, IRON, n=6)
    for y in (0.1, 0.78, 1.42):
        h.pipe((0, top + y, 0), 0.62, 0.02, INK, IRON, UP, 40, k=6)
    cap = [(0.76, 0), (0.78, 0.04), (0.7, 0.1), (0.66, 0.2), (0.58, 0.36), (0.42, 0.52), (0.2, 0.64), (0.08, 0.7), (0.06, 0.78)]
    h.turn(COPPER, (0, top + 1.45, 0), cap, white, UP, 40)
    for i in range(10):
        a = tau * i / 10
        h.tube([((r + 0.004) * cos(a), top + 1.45 + y, (r + 0.004) * sin(a)) for r, y in cap[2:]], 0.013, 0xE2EEE4, COPPER, 5)
    h.ball((0, top + 2.3, 0), (0.1, 0.1, 0.1), white, BRASS, n=18, k=10)
    from houses import vane

    vane(h, V((0, top + 2.38, 0)), 0.5)
    strip(h)
    h.finish()
    settle(h, "TowerSnow", at, None, 0.15, voxel=0.028)
    w = Model("TowerStream", at)
    for i, a in enumerate((2.2, 1.2, 0.2, -0.9)):
        ring = [V((cos(a + 0.9 * k / 16) * (r0 + 0.3), 0.3, sin(a + 0.9 * k / 16) * (r0 + 0.3))) for k in range(17)]
        stream(w, ring, 0.16)
    w.finish()


def lamps():
    """The street lamp and the great light, both out."""
    h = Model("Lamp")
    n = 6
    ink = 0x2A2C35

    def cage(y, r):
        return [V((r * cos(tau * i / n + 0.26), y, r * sin(tau * i / n + 0.26))) for i in range(n)]

    lo, hi = cage(-0.62, 0.125), cage(-0.23, 0.2)
    for a, b in zip(lo, hi):
        h.rod(a, b, 0.0125, ink, IRON, n=6)
    for ring, w in ((lo, 0.017), (hi, 0.02)):
        for a, b in zip(ring, ring[1:] + ring[:1]):
            h.rod(a, b, w, ink, IRON, n=6)
            h.ball(a, (w * 1.35,) * 3, white, BRASS, n=8, k=5)
    for i in range(n):
        a, b, c, d = lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]
        h.part("Lens", [a, b, c, d], [(0, 3, 2, 1)], white)
    h.turn(IRON, (0, -0.23, 0), [(0.25, 0), (0.255, 0.02), (0.2, 0.05), (0.13, 0.11), (0.09, 0.125), (0.09, 0.17), (0.115, 0.185), (0.07, 0.225), (0.025, 0.25), (0.02, 0.27), (0, 0.27)], ink, UP, 24)
    for i in range(6):
        a = tau * i / 6 + 0.26
        h.tube([(cos(a) * 0.25, -0.215, sin(a) * 0.25), (cos(a) * 0.3, -0.19, sin(a) * 0.3), (cos(a) * 0.29, -0.15, sin(a) * 0.29)], [0.016, 0.012, 0.006], ink, IRON, 6)
    h.pipe((0, 0.055, 0), 0.036, 0.0085, ink, IRON, None, 16, k=6)
    h.turn(IRON, (0, -0.62, 0), [(0, -0.1), (0.02, -0.09), (0.034, -0.065), (0.02, -0.045), (0.05, -0.03), (0.13, -0.012), (0.13, 0.012), (0, 0.012)], ink, UP, 18)
    h.turn(BRASS, (0, -0.6, 0), [(0.05, 0), (0.055, 0.02), (0.03, 0.035), (0.026, 0.075), (0.036, 0.085), (0, 0.085)], white, UP, 14)
    h.turn("Paint", (0, -0.52, 0), [(0.024, 0), (0.024, 0.1), (0.02, 0.112), (0.0, 0.108)], 0xFFF6DC, UP, 10)
    h.rod((0, -0.41, 0), (0.003, -0.385, 0), 0.0035, 0x15120F, IRON, n=5)
    h.finish()

    t = dims["tower"]
    at = V(t["at"]) + Y * (t["tall"] + 0.8)
    h = Model("GreatLamp", at)
    # Ground rings of glass above and below a bull's eye, as in a real light.
    for y0, y1, r in [(-0.36 + 0.09 * i, -0.36 + 0.09 * i + 0.082, 0.0) for i in range(3)] + [(0.1 + 0.09 * i, 0.1 + 0.09 * i + 0.082, 0.0) for i in range(3)]:
        m = (y0 + y1) / 2
        k = 0.36 - 0.42 * max(0, abs(m) - 0.12) ** 1.0
        s = 1 if m > 0 else -1
        h.turn("Lens", (0, 0, 0), [(k - 0.05, y0), (k, y0 + (0.01 if s > 0 else 0.06)), (k + 0.03, m - 0.03 * s), (k, y1 - (0.06 if s > 0 else 0.01)), (k - 0.05, y1)], white, UP, 40)
    h.turn("Lens", (0, 0, 0), [(0.32, -0.085), (0.37, -0.07), (0.41, 0), (0.37, 0.07), (0.32, 0.085)], white, UP, 40)
    for i in range(8):
        a = tau * i / 8
        h.tube([(cos(a) * 0.3, -0.42, sin(a) * 0.3), (cos(a) * 0.42, -0.1, sin(a) * 0.42), (cos(a) * 0.42, 0.1, sin(a) * 0.42), (cos(a) * 0.26, 0.42, sin(a) * 0.26)], 0.014, white, BRASS, 6)
    for y, r, w in ((-0.42, 0.31, 0.03), (0.42, 0.27, 0.026), (0.092, 0.4, 0.012), (-0.092, 0.4, 0.012)):
        h.pipe((0, y, 0), r, w, white, BRASS, UP, 40, k=7)
    h.turn(IRON, (0, -0.72, 0), [(0.3, 0), (0.32, 0.03), (0.2, 0.08), (0.11, 0.14), (0.1, 0.22), (0.2, 0.27), (0.3, 0.29), (0.3, 0.31), (0, 0.31)], ink, UP, 30)
    h.turn(IRON, (0, 0.42, 0), [(0.27, 0), (0.24, 0.05), (0.12, 0.1), (0.05, 0.14), (0.05, 0.2), (0, 0.21)], ink, UP, 24)
    h.turn(BRASS, (0, -0.4, 0), [(0.1, 0), (0.1, 0.12), (0.06, 0.16), (0.05, 0.26), (0.075, 0.28), (0.075, 0.33), (0, 0.33)], white, UP, 18)
    h.finish()


def build():
    channel("Way0-1", [(-8.9, 1.36, 5.05), (-8.1, 1.55, 4.55), (-7.1, 1.78, 3.85), (-6.75, 1.86, 3.6)], 0.86, 2)
    flume()
    snow = [(alley(), 0.17), (footbridge("Way3-5", [(-3.75, 2.42, 1.4), (-3.0, 2.5, 1.5), (-2.3, 2.42, 1.5), (-1.3, 2.0, 1.4), (-1.0, 1.92, 1.38)], 3, spring=0.3), 0.17)]
    snow.append((footbridge("Way4-7", [(3.3, 2.95, -2.85), (4.1, 3.12, -2.5), (4.9, 2.92, -2.2), (5.7, 2.4, -1.95), (6.3, 1.98, -1.75)], 7, spring=0.5), 0.17))
    snow.append((flight(), 0.17))
    vault()
    channel("Way9-11", [(10.05, 2.72, 4.2), (10.8, 2.66, 3.95), (11.6, 2.52, 3.5), (11.95, 2.44, 3.3)], 0.82, 1, -0.9, seed=5)
    ledge()
    for h, thick in snow:
        settle(h, h.root.name + "Snow", (0, 0, 0), None, thick, voxel=0.026)
    # Where the rain or the fog leads, only thin lines of snow stay lying.
    tower()
    lamps()
