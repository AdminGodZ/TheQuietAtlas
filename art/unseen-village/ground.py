"""What everybody can see: the pale rocks, the brick canal with its gates and
steps, the landings, the pier and the raft."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from mathutils.bvhtree import BVHTree
from joinery import BRICK, IRON, PAINT, ROPE, STONE, WOOD, arch, blossom, leaf, plate, rect, trim
from sculpt import Clay, bell, curve, noise, ramp
from studio import Q, UP, V, X, Y, Z, Model, dims, scale, white
from houses import stream
import traces
from hide import strip
from snowfall import settle

INK = 0x23262E


class Course:
    """The middle line of the canal, measured along its length."""

    def __init__(self):
        c = dims["canal"]
        self.c = c
        self.p = curve([(x, 0, z) for x, z in c["line"]], 600)
        self.s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.p, axis=0), axis=1))]
        self.long = self.s[-1]

    def at(self, s):
        x, z = np.interp(s, self.s, self.p[:, 0]), np.interp(s, self.s, self.p[:, 2])
        return V((float(x), 0, float(z)))

    def way(self, s):
        return (self.at(s + 0.05) - self.at(s - 0.05)).normalized()

    def out(self, s, side):
        """Away from the water. The far bank is side 1, the near one -1."""
        d = self.way(s)
        return V((d.z, 0, -d.x)) * side

    def edge(self, s, side, more=0.0):
        return self.at(s) + self.out(s, side) * (self.c["half"] + more)

    def nearest(self, x, z):
        d = np.hypot(self.p[:, 0] - x, self.p[:, 2] - z)
        return float(self.s[int(d.argmin())])


def grid_distance(p, line):
    """Distance of every point of a grid to the canal, seen from above."""
    q = p[..., [0, 2]].reshape(-1, 2)
    best = np.full(len(q), 1e9, dtype=np.float32)
    pts = line[:, [0, 2]].astype(np.float32)
    for a, b in zip(pts[:-1], pts[1:]):
        e = b - a
        t = np.clip((q - a) @ e / (e @ e), 0, 1)
        best = np.minimum(best, np.hypot(*(q - a - t[:, None] * e).T))
    return best.reshape(p.shape[:3])


# Lower terraces at the foot of the bigger rocks: middle, size, height, turn.
shelves = (
    ((3.6, 8.15), (2.3, 0.62), 0.92, 0.1), ((-2.2, 7.85), (1.9, 0.5), 1.12, 0.2), ((9.5, 6.35), (1.05, 0.62), 1.55, 0.28),
    ((13.35, 4.1), (1.0, 0.55), 1.2, -0.12), ((-10.9, 5.0), (1.5, 0.42), 0.62, 0.1), ((-7.55, 0.9), (0.55, 1.7), 1.25, 0.2),
    ((14.6, -3.4), (0.55, 1.9), 1.5, 0.1), ((-6.6, -5.0), (0.6, 1.3), 1.9, 0.12), ((-11.7, -2.6), (0.55, 1.3), 1.35, -0.2),
)
# The stair that comes up from the sea: middle, first step, height.
landing = (1.3, 6.95, 1.92)


def rocks(way):
    """One skerry of pale stone, split along its joints. Its tops have been
    levelled for building, and a low shelf holds the pieces together."""
    c = Clay((-15.2, -0.9, -10.8), (16.0, 3.9, 9.8), 0.082)
    p = c.p
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    flat = p.reshape(-1, 3)
    swell = noise(flat, 2.7, 3).reshape(x.shape)
    fine = noise(flat, 0.8, 8).reshape(x.shape)
    ripple = noise(flat * (1, 0.35, 1), 1.4, 5).reshape(x.shape)
    beds = Random(17)
    edges, y0 = [], -1.0
    while y0 < 4:
        t = beds.uniform(0.2, 0.52)
        edges.append((y0, y0 + t, beds.uniform(-0.1, 0.12)))
        y0 += t
    tilt = y + 0.045 * x - 0.03 * z + 0.1 * ripple
    # A bed that stands out here is worn smooth a little further on.
    worn = 0.25 + 0.95 * ramp(-0.35, 0.45, noise(flat * (1, 0.5, 1), 2.1, 21).reshape(x.shape))
    ledge = np.zeros_like(x)
    for lo, hi, out in edges:
        ledge += out * ramp(lo - 0.02, lo + 0.05, tilt) * ramp(hi + 0.02, hi - 0.05, tilt)
        # A dark seam between one bed and the next.
        ledge -= 0.075 * bell(tilt, lo, 0.034)

    def terrace(centre, size, top, turn, lean, blend):
        (cx, cz), (rx, rz) = centre, size
        a, b = x - cx, z - cz
        u, v = a * cos(turn) - b * sin(turn), a * sin(turn) + b * cos(turn)
        k = ((np.abs(u) / rx) ** 5 + (np.abs(v) / rz) ** 5) ** (1 / 5)
        # Right under the edge the beds keep still, so that it stays one line.
        calm = ramp(0.04, 0.3, top - y)
        side = (k - 1) * min(rx, rz) - lean - 0.13 * swell - (0.05 * fine + ledge * worn) * calm
        # Level, with an edge as crisp as this stone allows.
        roof = y - top + 0.02 * np.clip(k, 0, 1.2) ** 10
        soft = 0.05
        h = np.maximum(soft - np.abs(side - roof), 0) / soft
        c.add(np.maximum(side, roof) + h * h * soft / 4, blend)
        return k

    for r in dims["rocks"]:
        top = r["top"]
        lean = 0.1 * np.clip(top - y, 0, 3) - 0.16 * bell(y, 0.42, 0.24)
        k = terrace(r["at"], r["size"], top, r["turn"], lean, 0.05)
        # What the tide has worn down lies just above the calm water.
        reach = (k - 1.24) * min(r["size"]) - 0.3 * swell - 0.1 * fine
        flatly = y - 0.1 - 0.1 * ripple - 0.05 * fine
        h = np.maximum(0.2 - np.abs(reach - flatly), 0) / 0.2
        c.add(np.maximum(reach, flatly) + h * h * 0.05, 0.1)
    for centre, size, top, turn in shelves:
        terrace(centre, size, top, turn, 0.1 * np.clip(top - y, 0, 3), 0.05)
    # Blocks that have come away lie in the shallows, tilted as they fell.
    for cx, cz, r, top, turn in (
        (-14.3, 6.1, 0.62, 0.42, 0.5), (-13.2, 0.2, 0.5, 0.62, 1.1), (-7.4, 7.4, 0.42, 0.3, 0.2),
        (7.6, 7.2, 0.72, 0.7, 0.6), (8.5, 7.9, 0.4, 0.28, 1.3), (11.3, 6.0, 0.58, 0.46, 0.3),
        (14.9, 0.3, 0.55, 0.6, 0.8), (15.1, -1.0, 0.36, 0.3, 0.2), (-7.1, -4.4, 0.6, 0.72, 0.4), (-11.7, -5.0, 0.55, 0.4, 1.0),
        (9.3, -6.6, 0.7, 0.6, 0.7), (10.4, -7.5, 0.4, 0.32, 0.1), (4.9, -8.4, 0.62, 0.5, 0.5),
    ):
        a, b = x - cx, z - cz
        u, v = a * cos(turn) - b * sin(turn), a * sin(turn) + b * cos(turn)
        level = y - top + 0.22 * u - 0.12 * v
        k = np.maximum(np.maximum(np.abs(u) - r, np.abs(v) - r * 0.74), level)
        c.add(k + 0.08 * swell + 0.05 * fine + 0.06 * np.clip(-level, 0, 2) - 0.05, 0.12)
    far = grid_distance(p, way.p[::8])
    c.cut(np.maximum(far - way.c["half"] - way.c["wall"] + 0.05, 0.1 - y), 0.04)
    yx, _, yz = dims["spots"][8]
    c.cut(np.maximum(np.maximum(np.abs(x - yx) - 0.72, np.abs(z - 4.9) - 0.72), 0.12 - y), 0.03)
    sx, _, sz = dims["spots"][6]
    c.cut(np.maximum(np.maximum(np.abs(x - sx) - 0.86, np.abs(z - sz) - 0.62), -2 - y), 0.1)
    lx, lz, top = landing
    slope = top - 0.1 - np.clip(z - lz, 0, 9) * 0.83
    c.cut(np.maximum(np.maximum(np.abs(x - lx) - 0.55, lz - 0.02 - z), np.maximum(slope, 0.02) - y), 0.03)
    points, faces, normals = c.skin(46000, 1)
    keep = [f for f in faces if max(points[list(f)][:, 1]) > -0.6]
    h = Model("Rocks")
    h.part("Rock", [tuple(map(float, q)) for q in points], keep, white, smooth=True)
    h.finish()
    return BVHTree.FromPolygons([V(map(float, q)) for q in points], [tuple(map(int, f)) for f in keep])


def drop(tree, x, z, top=6):
    hit = tree.ray_cast(V((x, top, z)), V((0, -1, 0)))
    return hit[0], hit[1]


def quay(x, z):
    """Whether solid ground carries the wall here."""
    for r in dims["rocks"]:
        a, b = x - r["at"][0], z - r["at"][1]
        u, v = a * cos(r["turn"]) - b * sin(r["turn"]), a * sin(r["turn"]) + b * cos(r["turn"])
        if ((abs(u) / (r["size"][0] + 0.02)) ** 2.5 + (abs(v) / (r["size"][1] + 0.02)) ** 2.5) < 1:
            return True
    return False


def canal(way, tree):
    c = way.c
    h = Model("Canal")
    s0, s1 = way.long * 0.085, way.long * 0.965
    gates = {1: (way.nearest(3.05, 2.2), 0.52), -1: (way.nearest(3.3, 2.2), 0.52)}
    landings = {1: [way.nearest(*[dims["spots"][i][j] for j in (0, 2)]) for i in (1, 5, 7)], -1: [way.nearest(9.75, -0.6)]}
    for side in (1, -1):
        high = c["far"] if side > 0 else c["near"]
        cuts = [s0, s1]
        mid, wide = gates[side]
        s = s0
        while s < s1:
            cuts.append(s)
            s += 0.055 if abs(s - mid) < wide + 0.1 else 0.17
        cuts += [mid - wide, mid + wide] + [q + d * 0.68 for q in landings[side] for d in (-1, 1)]
        cuts = sorted(set(round(q, 4) for q in cuts if s0 <= q <= s1))

        def top(s):
            if any(abs(s - q) < 0.68 for q in landings[side]):
                return 1.72
            o = way.edge(s, side, 0.8)
            return high - 0.12 if quay(o.x, o.z) else c["near"] - 0.16

        def low(s):
            u = abs(s - mid) / wide
            return c["bed"] - 0.1 + (0.92 + 0.46 * (1 - u * u) ** 0.5 if u < 1 else 0)

        for a, b in zip(cuts, cuts[1:]):
            if b - a < 1e-4:
                continue
            m = (a + b) / 2
            t = top(m)
            inside = abs(m - mid) < wide
            foot = (low(a + 1e-5), low(b - 1e-5)) if inside else (c["bed"] - 0.1,) * 2
            for more, deep, flip in ((0.0, None, side < 0), (c["wall"], -1.0, side > 0)):
                pa, pb = way.edge(a, side, more), way.edge(b, side, more)
                fa, fb = foot if (deep is None or inside) else (deep, deep)
                rows = 6
                vs, uv, tones = [], [], []
                for j in range(rows + 1):
                    f = j / rows
                    for q, g, s_ in ((pa, fa, a), (pb, fb, b)):
                        y = g + (t - g) * f
                        vs.append((q.x, y, q.z))
                        uv.append((s_ / 1.28, y / 1.28))
                        tones.append(0.78 + 0.22 * ramp(0.2, 1.6, np.float64(y)))
                fs = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(rows)]
                h.part(BRICK, vs, [f[::-1] for f in fs] if flip else fs, white, uv, tones)
            ia, ib, oa, ob = way.edge(a, side), way.edge(b, side), way.edge(a, side, c["wall"]), way.edge(b, side, c["wall"])
            quad = [(ia.x, t, ia.z), (ib.x, t, ib.z), (ob.x, t, ob.z), (oa.x, t, oa.z)]
            uv = [(a / 1.28, 0), (b / 1.28, 0), (b / 1.28, 0.33), (a / 1.28, 0.33)]
            h.part(BRICK, quad, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], white, uv)
            if inside:
                quad = [(ia.x, foot[0], ia.z), (ib.x, foot[1], ib.z), (ob.x, foot[1], ob.z), (oa.x, foot[0], oa.z)]
                h.part(BRICK, quad, [(3, 2, 1, 0) if side > 0 else (0, 1, 2, 3)], 0.7, uv)
        for s in (mid - wide, mid + wide):
            a, b = way.edge(s, side), way.edge(s, side, c["wall"])
            y0, y1 = c["bed"] - 0.1, c["bed"] + 0.84
            h.part(BRICK, [(a.x, y0, a.z), (b.x, y0, b.z), (b.x, y1, b.z), (a.x, y1, a.z)], [(0, 1, 2, 3)], 0.75, [(0, 0), (0.33, 0), (0.33, 0.7), (0, 0.7)])
        # Two rings of gauged brick over the water gate.
        r = Random(5 + side)
        n = 17
        for i in range(n):
            t = pi * (i + 0.5) / n
            s, y = mid + (wide + 0.1) * cos(t), c["bed"] + 0.83 + (0.46 + 0.1) * sin(t)
            q = way.edge(s, side, -0.012)
            way_ = way.way(s)
            turn = Q(Y, atan2(-way_.z, way_.x)) @ Q(Z, t - pi / 2)
            h.box((q.x, y, q.z), (0.082, 0.19, 0.06), scale(r.choice([0xD9927E, 0xCB7F6E, 0xE3A78F]), r.uniform(0.85, 1.05)), STONE, 0.008, turn)
        copings(h, way, side, cuts[0], cuts[-1], top, landings[side])
        for s in (s0, s1):
            a, b = way.edge(s, side), way.edge(s, side, c["wall"])
            t = top(s)
            quad = [(a.x, -1, a.z), (b.x, -1, b.z), (b.x, t, b.z), (a.x, t, a.z)]
            h.part(BRICK, quad, [(0, 1, 2, 3), (3, 2, 1, 0)][:: 1], 0.8, [(0, -0.8), (0.33, -0.8), (0.33, t / 1.28), (0, t / 1.28)])
    # The bed is paved, and dips to a gutter in the middle.
    g0, g1 = way.long * c["gate"], way.long * c["weir"]
    n, k = int((s1 - s0) / 0.3), 9
    vs, uv, fs, tones = [], [], [], []
    for i in range(n + 1):
        s = s0 + (s1 - s0) * i / n
        for j in range(k):
            a = 2 * j / (k - 1) - 1
            q = way.at(s) + way.out(s, 1) * a * (c["half"] + 0.02)
            y = c["bed"] + 0.09 * abs(a) ** 2.2 - 0.03 if g0 - 0.2 < s < g1 + 0.2 else -0.9
            vs.append((q.x, y, q.z))
            uv.append((s / 1.28, a * c["half"] / 1.28))
            tones.append(0.86 + 0.08 * sin(s * 3.1 + a * 2) * cos(s * 1.3))
            if i and j:
                b = i * k + j
                fs.append((b - k - 1, b - 1, b, b - k)[::-1])
    h.part(BRICK, vs, [f[::-1] for f in fs], 0xE2D2CC, uv, tones, smooth=True)
    for s, name in ((g1, "weir"), (g0 - 0.12, "sill")):
        d = way.way(s)
        q = Q(Y, atan2(-d.z, d.x) + pi / 2)
        t = c["high"] - 0.03 if name == "weir" else 0.42
        m = way.at(s)
        plate(h, BRICK, rect(0, -1.0, 2 * c["half"] + 0.1, t + 1.0), [], -0.2, 0.2, 0.96, at=m, rot=q, grain=1 / 1.28)
        for i in range(6):
            u = (i + 0.5) / 6 - 0.5
            h.box(m + q @ V((u * 2 * c["half"], t + 0.035, 0)), (2 * c["half"] / 6 - 0.012, 0.07, 0.5), 0xE8E1D3, STONE, 0.02, q)
    yard(h, way)
    bastion(h, way)
    lands(h, way)
    ironwork(h, way, landings)
    strip(h, -9, tree)
    h.finish()
    settle(h, "CanalSnow", (0, 0, 0), Q(), 0.13, 0.04, only=lambda c: c[:, 1] > 1.5, crumb=0.05)
    water(way, g0, g1)
    lock(way, g0)
    stones(way)


def copings(h, way, side, s0, s1, top, landings):
    """Broad flat stones where people walk, a sharp ridge everywhere else."""
    r = Random(11 + side)
    s, wall = s0, way.c["wall"]
    while s < s1 - 0.1:
        step = min(r.uniform(0.44, 0.6), s1 - s)
        m = s + step / 2
        if any(abs(m - q) < 0.68 + step / 2 - 0.08 for q in landings):
            s += 0.1
            continue
        t = top(m)
        o = way.edge(m, side, 0.8)
        d = way.way(m)
        q = Q(Y, atan2(-d.z, d.x)) @ Q(Z, r.gauss(0, 0.004)) @ Q(X, r.gauss(0, 0.006))
        p = way.edge(m, side, wall / 2)
        c = scale(0xEFE8DB, r.uniform(0.9, 1.05))
        if quay(o.x, o.z):
            h.box((p.x, t + 0.06, p.z), (step - 0.012, 0.125, wall + 0.12), c, STONE, 0.022, q)
        else:
            w = wall / 2 + 0.05
            sec = [(-w, 0.0), (w, 0.0), (w, 0.07), (0.035, 0.25), (-0.035, 0.25), (-w, 0.07)]
            vs = [(x, y, z) for x in (-step / 2 + 0.006, step / 2 - 0.006) for z, y in sec]
            fs = [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6)[::-1] for i in range(6)] + [tuple(range(6)), tuple(range(11, 5, -1))]
            h.part(STONE, vs, fs, c, [(x * 0.5, (y + z) * 0.6) for x, y, z in vs], at=(p.x, t, p.z), rot=q)
        s += step


def yard(h, way):
    """A sunken dock in the near bank, with steps up from the water gate."""
    x, top, z = dims["spots"][8]
    z0, z1, w = 4.26, 5.5, 0.62
    bed = way.c["bed"]
    for s in (-1, 1):
        lo, hi = (z0, z1 + 0.1) if s < 0 else (-z1 - 0.1, -z0)
        wall = [(lo, bed - 0.2), (hi, bed - 0.2), (hi, top - 0.02), (lo, top - 0.02)]
        plate(h, BRICK, wall, [], -0.16, 0, 0.92, at=(x + s * w, 0, 0), rot=Q(Y, -s * pi / 2), grain=1 / 1.28)
        for i in range(3):
            h.box((x + s * (w + 0.13), top + 0.03, z0 + 0.22 + i * 0.44), (0.3, 0.1, 0.42), scale(0xEFE8DB, 0.95 + 0.04 * i), STONE, 0.02)
    n = 8
    for i in range(n):
        y = bed + (top - bed) * (i + 1) / n
        h.box((x, y - 0.12, z0 + 0.14 + (z1 - z0) * i / n + 0.06), (2 * w, 0.24, 0.3), scale(0xE4DACB, 0.9 + 0.03 * (i % 3)), STONE, 0.022)


def bastion(h, way):
    """The far water gate leads to a small landing that stands in the sea."""
    x, top, z = dims["spots"][6]
    bed = way.c["bed"]
    front = 0.34
    back = z - 0.48
    w = 0.7
    for s in (-1, 1):
        q = Q(Y, s * pi / 2)
        lo, hi = (-front, -back) if s > 0 else (back, front)
        line = [(lo, -1), (hi, -1), (hi, top - 0.03), (lo, top - 0.03)]
        plate(h, BRICK, line, [], -0.2, 0.0, 0.96, at=(x + s * (w + 0.14), 0, 0), rot=q, grain=1 / 1.28)
    plate(h, BRICK, [(-w - 0.14, -1), (w + 0.14, -1), (w + 0.14, top - 0.03), (-w - 0.14, top - 0.03)], [], -0.2, 0, 0.96, at=(x, 0, back), rot=Q(Y, pi), grain=1 / 1.28)
    n = 8
    for i in range(n):
        y = bed + (top - bed) * (i + 1) / n
        zz = way.edge(way.nearest(x, 2.2), 1).z - 0.12 - 1.05 * i / n
        h.box((x, y - 0.12, zz), (2 * w - 0.1, 0.24, 0.3), scale(0xE4DACB, 0.9 + 0.03 * (i % 3)), STONE, 0.022)
    h.box((x, top - 0.08, z), (2 * w + 0.36, 0.16, 0.92), 0xEFE8DB, STONE, 0.025)


def lands(h, way):
    """Landings just above the high water, on oak piles."""
    for i in (1, 5, 7, 10):
        x, y, z = dims["spots"][i]
        s = way.nearest(x, z)
        side = -1 if i == 10 else 1
        d, o = way.way(s), way.out(s, side)
        q = Q(Y, atan2(-d.z, d.x))
        m = way.edge(s, side, 0.0)
        if i == 10:
            m = way.edge(s, side, 0.02)
        for j in range(3):
            a = (j - 1) * 0.43
            for k in range(2):
                p = m + d * a + o * (-0.16 + 0.42 * k)
                h.box((p.x, y - 0.055, p.z), (0.42, 0.11, 0.41), scale(0xEFE8DB, 0.93 + 0.035 * ((j + k) % 3)), STONE, 0.02, q)
        for a in (-0.58, 0.58):
            p = m + d * a - o * 0.3
            h.rod((p.x, 0.2, p.z), (p.x, y + (0.52 if a > 0 else 0.0), p.z), 0.062, 0x6A5445, WOOD, n=10)
            h.box((p.x, y - 0.14, p.z) , (0.16, 0.1, 0.16), 0x6A5445, WOOD, 0.014, q)
            if a > 0:
                h.turn(IRON, (p.x, y + 0.5, p.z), [(0.068, 0), (0.07, 0.035), (0.05, 0.05), (0.0, 0.055)], INK, UP, 12)


def ironwork(h, way, landings):
    """Mooring rings, a ladder, and gauge boards that tell the level."""
    for side, at in ((1, (0.22, 0.36, 0.66)), (-1, (0.33, 0.55, 0.72))):
        for f in at:
            s = way.long * f
            p, o = way.edge(s, side, -0.02), way.out(s, side)
            q = Z.rotation_difference(-o)
            h.ball((p.x, 1.42, p.z), (0.05, 0.05, 0.03), INK, IRON, q, 10, 6)
            h.pipe((p.x - o.x * 0.03, 1.33, p.z - o.z * 0.03), 0.085, 0.013, INK, IRON, q, 20, k=6)
    s = way.long * 0.44
    d, o, p = way.way(s), way.out(s, 1), way.edge(s, 1, -0.05)
    for a in (-0.17, 0.17):
        b = p + d * a
        h.tube([(b.x + o.x * 0.35, 2.36, b.z + o.z * 0.35), (b.x + o.x * 0.2, 2.62, b.z + o.z * 0.2), (b.x, 2.5, b.z), (b.x, 0.4, b.z)], 0.018, INK, IRON, 7)
    for i in range(9):
        y = 0.55 + i * 0.22
        a, b = p - d * 0.17, p + d * 0.17
        h.rod((a.x, y, a.z), (b.x, y, b.z), 0.013, INK, IRON, n=6)
    # The gauge: bars of cobalt and white, with a brass mark at either level.
    s = way.nearest(3.05, 2.2) + 1.0
    p, o, d = way.edge(s, 1, -0.03), way.out(s, 1), way.way(s)
    q = Z.rotation_difference(-o)
    for i in range(13):
        y = 0.42 + i * 0.125
        h.box((p.x, y, p.z), (0.17, 0.122, 0.035), 0xFFFFFF if i % 2 else 0x2B5BB5, PAINT, 0.004, q)
    for y in (way.c["low"], way.c["high"]):
        h.box((p.x - o.x * 0.01, y, p.z - o.z * 0.01), (0.27, 0.03, 0.05), white, "Brass", 0.006, q)


def water(way, g0, g1):
    """The surface of the canal at height zero. The browser lifts it."""
    c = way.c
    h = Model("CanalWater")
    n, k = int((g1 - g0) / 0.2), 13
    vs, uv, fs = [], [], []
    for i in range(n + 1):
        s = g0 + (g1 - g0) * i / n
        for j in range(k):
            a = 2 * j / (k - 1) - 1
            # The gates point against the water, so the sheet does as well.
            lead = 0.55 * (1 - abs(a)) * (1 - i / n) ** 8
            q = way.at(s + lead) + way.out(s + lead, 1) * a * (c["half"] + 0.01)
            vs.append((q.x, 0, q.z))
            uv.append((i / n, j / (k - 1)))
            if i and j:
                b = i * k + j
                fs.append((b - k - 1, b - 1, b, b - k))
    h.part("Canal", vs, fs, white, uv, smooth=True)
    x, _, z = dims["spots"][8]
    h.part("Canal", [(x - 0.62, 0, 3.8), (x + 0.62, 0, 3.8), (x + 0.62, 0, 5.4), (x - 0.62, 0, 5.4)], [(0, 3, 2, 1)], white, [(0.5, 1), (0.52, 1), (0.52, 1), (0.5, 0.99)])
    h.finish()
    # What runs over the gates and the weir when the canal is full.
    h = Model("Overflow")
    for side in (-1, 1):
        a, b = way.edge(g0, side, -0.02), way.at(g0 + 0.5)
        for i in range(5):
            f = (i + 0.5) / 5
            p = a.lerp(b, f)
            d = (b - a).normalized()
            out = V((d.z, 0, -d.x)) * -side
            line = [p + out * (0.1 + 0.34 * t) + Y * (c["high"] + 0.02 - 1.75 * t**1.8) for t in [k / 12 for k in range(13)]]
            ribbon(h, line, d, 0.36, 0.03 * sin(i * 2.1))
    d = way.way(g1)
    o = way.out(g1, 1)
    for i in range(9):
        p = way.at(g1) + o * ((i + 0.5) / 9 - 0.5) * 2 * c["half"]
        line = [p + d * (0.24 + 0.42 * t) + Y * (c["high"] + 0.06 - 1.9 * t**1.8) for t in [k / 12 for k in range(13)]]
        ribbon(h, line, o, 0.37, 0.03 * sin(i * 1.7))
    h.finish()


def ribbon(h, line, across, wide, wave):
    vs, uv, fs, run = [], [], [], 0
    for i, p in enumerate(line):
        if i:
            run += (p - line[i - 1]).length
        for j in range(4):
            a = j / 3 - 0.5
            vs.append(p + across * a * wide + Y * wave * 0.3)
            uv.append((j / 3, run))
            if i and j:
                b = i * 4 + j
                fs.append((b - 5, b - 1, b, b - 4))
    h.part("Stream", vs, fs, white, uv, smooth=True)


def lock(way, s0):
    """Two mitred leaves of oak with white-tipped balance beams."""
    c = way.c
    for side, name in ((1, "GateFar"), (-1, "GateNear")):
        hinge = way.edge(s0, side, -0.05)
        tip = way.at(s0 + 0.5)
        d = tip - hinge
        long = d.length - 0.03
        h = Model(name, (hinge.x, 0, hinge.z), Q(Y, atan2(-d.z, d.x)))
        tar, oak = 0x3A3B45, 0x8C6A52
        lo, hi = c["bed"] - 0.25, c["high"] + 0.02
        n = 9
        r = Random(side + 8)
        for i in range(n):
            h.box((long * (i + 0.5) / n, (lo + hi) / 2, 0), (long / n - 0.008, hi - lo, 0.07), scale(oak, r.uniform(0.84, 1.1)), WOOD, 0.008)
        for y in (lo + 0.1, (lo + hi) / 2, hi - 0.07):
            h.box((long / 2, y, 0.07), (long, 0.15, 0.09), scale(oak, 0.86), WOOD, 0.012)
            for x in (0.1, long * 0.5, long - 0.12):
                h.ball((x, y, 0.12), (0.022, 0.022, 0.012), INK, IRON, n=8, k=5)
        h.beam((0.08, lo + 0.18, 0.07), (long - 0.08, hi - 0.16, 0.07), 0.12, 0.07, scale(oak, 0.8), WOOD, 0.012)
        for y in (lo + 0.1, hi - 0.07):
            h.box((0.22, y, 0.122), (0.5, 0.055, 0.012), INK, IRON, 0.004)
        h.rod((0, lo - 0.05, 0), (0, hi + 0.36, 0), 0.075, scale(oak, 0.8), WOOD, n=12)
        # The beam rests on the post and reaches out over the quay.
        h.beam((long * 0.72, hi + 0.42, 0), (-1.72, hi + 0.5, 0), 0.17, 0.19, tar, PAINT, 0.02)
        h.beam((-1.38, hi + 0.492, 0), (-1.74, hi + 0.503, 0), 0.178, 0.198, 0xFFFFFF, PAINT, 0.02)
        h.finish()


def pebble(h, at, r, colour, m="Rock", seed=1, flat=0.55):
    rng = Random(seed)
    n, k = 18, 8
    wob = [rng.uniform(0.9, 1.1) for _ in range(5)]
    vs, fs = [], []
    for j in range(k + 1):
        t = pi * (j / k - 0.5)
        for i in range(n):
            a = tau * i / n
            w = 1 + 0.09 * sin(2 * a + wob[0] * 6) + 0.06 * sin(3 * a + wob[1] * 9) + 0.03 * sin(5 * a + wob[2] * 7)
            y = sin(t)
            y = y if y < flat else flat + (y - flat) * 0.16
            vs.append((r[0] * w * cos(a) * cos(t) ** 0.7 if cos(t) > 0 else 0, r[1] * y, r[2] * w * sin(a) * cos(t) ** 0.7 if cos(t) > 0 else 0))
            if j:
                p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, q + n, q))
    h.part(m, vs, fs, colour, smooth=True, at=at)


def stones(way):
    h = Model("Ford")
    a, b = way.edge(way.nearest(3.05, 2.2), 1), way.edge(way.nearest(3.3, 2.2), -1)
    r = Random(3)
    for i, f in enumerate((0.13, 0.32, 0.51, 0.7, 0.88)):
        p = a.lerp(b, f)
        off = (0.1, -0.12, 0.08, -0.06, 0.06)[i]
        pebble(h, (p.x + off, way.c["low"] - 0.02, p.z), (0.34 - 0.02 * (i % 2), 0.36, 0.27), 0xF3EDE2, seed=i + 2, flat=0.4)
    h.finish()


def thresholds(tree):
    """A worn round stone wherever a way ends."""
    h = Model("Thresholds")
    for i in (0, 2, 3, 4, 8, 9, 11, 12):
        x, y, z = dims["spots"][i]
        hit = drop(tree, x, z)[0]
        floor = y if i == 0 else (hit.y + 0.035 if hit else y)
        prof = [(0.4, -0.12), (0.405, 0.0), (0.385, 0.022), (0.335, 0.026), (0.325, 0.014), (0.3, 0.014), (0.29, 0.026), (0.12, 0.02), (0.0, 0.018)]
        h.turn(STONE, (x, floor, z), prof[::1], 0xFBF3E3, UP, 40)
        h.pipe((x, floor + 0.016, z), 0.312, 0.009, white, "Brass", UP, 40, k=5)
    h.finish()


def growth(tree):
    """Sea thrift and thin grass in the seams of the rock."""
    h = Model("Thrift")
    r = Random(41)
    keep = [V(s) for s in dims["spots"]]
    done = 0
    sites = [(-3.9, 7.1), (-0.9, 7.35), (4.2, 8.3), (2.4, 8.2), (-1.6, 7.95), (9.9, 6.5), (8.4, 5.7), (13.6, 4.2), (11.6, 1.2), (-11.1, -3.6), (-8.0, -4.2), (-7.2, 1.2), (-3.2, 2.6), (0.8, 0.9), (3.9, -5.4), (7.3, -5.9), (14.5, -2.4), (11.1, -4.6), (-13.3, 1.3), (-6.2, -5.4), (-1.9, -6.6), (6.8, 5.0), (0.9, 5.2)]
    for x, z in sites:
        if min((V((x, 0, z)) - V((k.x, 0, k.z))).length for k in keep) < 0.75:
            continue
        for _ in range(r.choice([2, 3, 4])):
            px, pz = x + r.gauss(0, 0.22), z + r.gauss(0, 0.2)
            p, n = drop(tree, px, pz)
            if p is None or p.y < 0.5 or n.y < 0.45:
                continue
            size = r.uniform(0.55, 1.0)
            for i in range(26):
                a, t = r.random() * tau, r.random() ** 0.5
                d = V((cos(a) * t, 1.0 - 0.55 * t, sin(a) * t))
                leaf(h, p + V((cos(a), 0, sin(a))) * 0.05 * t * size - Y * 0.01, d, r.uniform(0.08, 0.15) * size, 0.009, r.choice([0x5E8C5A, 0x7BA36A, 0x4B7753, 0x8FB07C]))
            for i in range(r.randint(3, 7)):
                a, t = r.random() * tau, r.random() ** 0.6
                q = p + V((cos(a) * 0.1 * t, r.uniform(0.13, 0.22), sin(a) * 0.1 * t)) * size
                h.rod(p + V((cos(a), 0, sin(a))) * 0.03 * t, q, 0.0035, 0x86A070, "Leaf", n=4)
                for s in range(3):
                    blossom(h, q + V((0, 0.006 * s, 0)), 0.03 * size * (1 - 0.2 * s), r.choice([0xF49AC1, 0xEE7FB0, 0xF9BBD6]), (cos(a) * 0.4, 1, sin(a) * 0.4), r)
            done += 1
    h.finish()


def pier():
    """An old jetty of grey planks on tarred piles."""
    h = Model("Pier")
    r = Random(19)
    x0, x1, z0, z1, top = -11.45, -8.85, 4.0, 5.85, 1.3
    n = 15
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        h.box((x, top - 0.035 + r.uniform(-0.004, 0.004), (z0 + z1) / 2 + r.uniform(-0.03, 0.03)), ((x1 - x0) / n - 0.012, 0.06, z1 - z0 + r.uniform(-0.05, 0.05)), scale(0xB9AFA3, r.uniform(0.82, 1.1)), WOOD, 0.008, Q(Y, r.gauss(0, 0.004)))
        for z in (z0 + 0.16, z1 - 0.16):
            h.ball((x, top, z), (0.012, 0.005, 0.012), INK, IRON, n=6, k=4)
    for z in (z0 + 0.16, (z0 + z1) / 2, z1 - 0.16):
        h.beam((x0 - 0.05, top - 0.13, z), (x1 + 0.05, top - 0.13, z), 0.13, 0.12, 0x7C6A5E, WOOD, 0.012)
    for x in (x0 + 0.12, (x0 + x1) / 2, x1 - 0.12):
        for z in (z0 + 0.02, z1 - 0.02):
            tall = top + (0.5 if z > 5 else -0.1)
            h.turn(WOOD, (x, -1.0, z), [(0.11, 0), (0.1, 1.0), (0.098, 1.1), (0.09, tall + 1.0 - 0.03), (0.075, tall + 1.0), (0.0, tall + 1.01)], 0x51474A, UP, 14)
            if z > 5:
                h.turn(IRON, (x, tall - 0.05, z), [(0.1, 0), (0.102, 0.05), (0.07, 0.09), (0.0, 0.1)], INK, UP, 14)
        # Two of the braces stand in the rock, the last one against its pile.
        deep = 0.0 if x > -9.5 else 0.45
        h.beam((x, 0.35 - 0.378 * deep, z0 - deep), (x, top - 0.25, z1), 0.07, 0.06, 0x6A5B55, WOOD, 0.01)
    # Rope round one post, and a coil on the planks.
    for i in range(4):
        h.pipe((x1 - 0.12, top + 0.16 + 0.032 * i, z1 - 0.02), 0.108, 0.017, 0xD8C29A, ROPE, UP, 22, k=6)
    coil = [V((-9.2 + (0.2 - 0.0042 * i) * cos(i * 0.42), top + 0.025 + 0.0009 * i, 4.3 + (0.2 - 0.0042 * i) * sin(i * 0.42))) for i in range(46)]
    h.tube(coil, 0.02, 0xD8C29A, ROPE, 6)
    h.finish()
    settle(h, "PierSnow", (0, 0, 0), Q(), 0.11, 0.03)


def raft(way):
    h = Model("Raft")
    r = Random(23)
    for i in range(4):
        z = -0.42 + 0.28 * i
        h.turn(WOOD, (-0.74, -0.05, z), [(0.0, -0.01), (0.1, 0.0), (0.115, 0.03), (0.118, 1.44), (0.1, 1.47), (0.0, 1.48)], scale(0x9B7A62, r.uniform(0.85, 1.1)), Q(Y, pi / 2), 12)
    for i in range(9):
        h.box((-0.62 + 0.155 * i, 0.095, 0), (0.145, 0.05, 1.12), scale(0xD9B58E, r.uniform(0.86, 1.08)), WOOD, 0.009, Q(Y, r.gauss(0, 0.01)))
    for x in (-0.6, 0.6):
        for z in (-0.42, -0.14, 0.14, 0.42):
            h.pipe((x, 0.0, z), 0.13, 0.014, 0xD8C29A, ROPE, Q(Y, pi / 2), 16, k=5)
    # A forked post keeps the raft on its line.
    h.rod((0, 0.1, -0.44), (0, 1.02, -0.44), 0.036, 0x8A6A52, WOOD, n=10)
    h.pipe((0, 1.08, -0.44), 0.055, 0.014, INK, IRON, Q(Y, pi / 2), 18, k=6)
    h.finish()
    # The line itself, from landing to landing.
    h = Model("FerryLine")
    a, b = V(dims["spots"][1]), V(dims["spots"][5])
    s0, s1 = way.nearest(a.x, a.z), way.nearest(b.x, b.z)
    pts = []
    for i in range(25):
        f = i / 24
        s = s0 + (s1 - s0) * f
        p = way.at(s) + way.out(s, 1) * (way.c["half"] - 0.62)
        pts.append(V((p.x, 2.82 - 0.22 * 4 * f * (1 - f), p.z)))
    h.tube(pts, 0.012, 0xE4D3AE, ROPE, 6)
    for i, s in ((0, s0), (-1, s1)):
        p = way.edge(s, 1, -0.3)
        h.rod((p.x, 1.8, p.z), (p.x, 2.98, p.z), 0.05, 0x6A5445, WOOD, n=10)
        h.turn(WOOD, (p.x, 2.96, p.z), [(0.055, 0), (0.075, 0.03), (0.07, 0.07), (0.03, 0.12), (0, 0.13)], 0x6A5445, UP, 12)
        h.tube([(p.x, 2.84, p.z), tuple(pts[i])], 0.012, 0xE4D3AE, ROPE, 6)
    h.finish()


def build():
    way = Course()
    tree = rocks(way)
    canal(way, tree)
    thresholds(tree)
    traces.build_on(tree)
    growth(tree)
    pier()
    raft(way)
