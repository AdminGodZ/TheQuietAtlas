"""The white cliff: ledges for goats, an arch for the sea, a cave for the echo."""

import json
from pathlib import Path

import numpy as np
from rock import Rock, bell, carve, egg, join, limb, meet, ramp, soften

site = json.loads(
    (Path(__file__).resolve().parents[2] / "src/levels/whistling-cliffs/layout.json").read_text()
)
shelves = np.array(site["shelves"])
# The wind has worn an eye through the crown, above the highest ledges.
window = np.array((-1.4, 10.75, -1.2))


def front(x, y):
    """Where the face of the cliff stands. It leans back as it climbs."""
    steps = sum(ramp(k - 0.35, k + 0.6, y) for k in (3.35, 5.85, 8.45))
    return 1.92 + 0.024 * (x + 0.2) ** 2 - 0.2 * (y - 3.2) - 0.46 * steps


# Height of the clifftop from the prow in the west to the terrace of the goatherd.
skyline = np.array(
    [(-10.5, 10.4), (-8.4, 12.7), (-6.6, 13.5), (-4.6, 13.25), (-2.8, 13.05), (-0.8, 12.75), (1.4, 11.8),
     (3.2, 11.1), (5.0, 10.7), (6.3, 10.0), (7.0, 7.6), (7.6, 6.9), (9.4, 6.6), (10.1, 4.2), (11.5, 2.6)]
)
# x, z, kind, size and turn of the trees that make the crown of the cliff.
wood = [
    (-7.1, -2.5, 0, 1.12, 0.0), (-5.0, -4.3, 1, 1.0, 0.7), (-4.1, -1.9, 2, 0.95, 0.3), (0.5, -3.4, 1, 0.98, 2.6),
    (2.0, -2.0, 2, 0.8, 1.4), (3.7, -4.0, 0, 0.72, 2.2), (-11.0, -1.75, 2, 0.74, 0.5), (5.5, -2.9, 2, 0.6, 2.9),
]


def crest(x, z):
    line = np.linspace(-12, 13, 501)
    y = np.interp(line, *skyline.T)
    y = np.convolve(np.pad(y, 9, "edge"), np.ones(19) / 19, "valid")
    return np.interp(x, line, y).astype(np.float32) - 0.05 * np.maximum(z + 2.6, 0) ** 2 + 0.16 * np.sin(1.7 * x + 0.8 * z)


# From the little beach in the sea cave towards the sun, see sunward in noon.ts.
shaft = np.array((-6.25, 0.6, -2.05)), np.array((-6.25, 0.6, -2.05)) + 7.5 * np.array((-0.597, 0.673, 0.436))

# Old joints run through all beds and split the face into columns. In each
# column the beds have slipped a little, so no ledge lies level with the next.
joints = np.array((-7.05, -4.24, -1.43, 1.33, 3.96, 6.72))
rows = (3.35, 5.85, 8.45)
# The soft bed over each ledge has gone. This much head-room is left.
room, lip = 1.66, 0.2


def strata(x, y):
    """Height counted in beds: equal wherever the same layer of stone is."""
    x, y = np.broadcast_arrays(np.asarray(x, dtype=np.float32), np.asarray(y, dtype=np.float32))
    dip = y + 0.035 * (x + 1) + 0.12 * np.sin(0.42 * x + 1)
    out = dip.copy()
    for k in range(5):
        here = (x > joints[k]) & (x <= joints[k + 1])
        out[here] = np.interp(y[here], [-7, *shelves[[k, k + 5, k + 10], 1], 17], [-7, *rows, 17])
        out[here] += (0.055, -0.075, 0.03, 0.085, -0.05)[k] * (x[here] - shelves[k, 0])
    # The blocks beside the ledges have slipped by a hand's breadth or two.
    for low, high, slip in ((-30, -9.3, 0.22), (-9.3, joints[0], -0.17), (joints[5], 8.7, 0.26), (8.7, 30, -0.1)):
        out[(x > low) & (x <= high)] += slip
    return out


beds = np.array(
    [-7, -5.2, -4.1, -3.2, -2.5, -1.7, -1.2, -0.45, 0.2, 0.62, 1.5, 1.78, 2.62, 3.13, 3.35, 4.2, 4.42, 5.05, 5.3, 5.63, 5.85,
     6.62, 6.9, 7.6, 7.88, 8.23, 8.45, 9.35, 9.6, 10.15, 10.4, 11.2, 11.42, 12.1, 12.35, 12.95, 13.4, 14.2, 17]
)


def layer(s):
    """Which bed a height lies in, and how near the next parting is."""
    i = np.clip(np.searchsorted(beds, s, side="right") - 1, 0, len(beds) - 2)
    return i, np.minimum(np.abs(s - beds[i]), np.abs(beds[i + 1] - s))


def dice(*keys):
    """A number between 0 and 1 that belongs to a few whole numbers."""
    h = np.zeros(np.broadcast(*keys).shape, dtype=np.int64) + 1013
    for k in keys:
        h = ((h ^ (np.asarray(k, dtype=np.int64) + 512)) * 1103515245 + 12345) & 0x7FFFFFFF
    h ^= h >> 13
    return ((h * 69069 + 5) & 0xFFFFF).astype(np.float32) / 0xFFFFF


def facets(x, seed, grain=0.55):
    """A broken edge: straight pieces that meet at corners. From -1 to 1."""
    at = np.arange(-20, 20, grain)
    r = np.random.default_rng(seed)
    return np.interp(x, at + r.uniform(-0.32, 0.32, len(at)) * grain, r.uniform(-1, 1, len(at))).astype(np.float32)


def quiet(x, y):
    """Great faces that broke off in one piece stay plain. The rest is rubble."""
    out = np.zeros(np.broadcast(x, y).shape, dtype=np.float32)
    for a, b, wide, high in ((-4.6, 12.0, 2.6, 1.05), (-8.2, 6.4, 1.0, 2.6), (3.6, 11.0, 2.2, 0.7), (-12.9, 7.6, 1.8, 1.8), (9.4, 4.4, 1.5, 1.6), (0.2, 1.7, 2.6, 0.75), (-14.8, 2.2, 1.4, 1.2)):
        out = np.maximum(out, ramp(1.25, 0.85, np.sqrt(((x - a) / wide) ** 4 + ((y - b) / high) ** 4)))
    return out


def shape(voxel):
    r = Rock((-17.4, -6.4, -10.2), (13.6, 15.4, 8.4), voxel)
    # Beds are straight. Only the great outline wanders a little.
    X, Y, Z = r.p
    r.warp([(3.6, 0.42, 1), (1.3, 0.1, 2)])
    x, y, z = r.p

    # The massif: each bed breaks off along joints, in a front of its own.
    ax, ay = r.axes[0], r.axes[1]
    s = strata(ax[:, None], ay[None, :])
    bed, seam = layer(s)
    middle = (beds[bed] + beds[bed + 1]) / 2
    wide = 1.0 + 2.1 * dice(bed, 3)
    rubble = 1 - 0.8 * quiet(ax[:, None], ay[None, :])
    block_ = np.floor((ax[:, None] + 9 * dice(bed, 5)) / wide)
    face = front(ax[:, None], middle) + 0.3 * facets(ax, 3, 2.6)[:, None]
    face = face - rubble * (0.34 * dice(bed, 7) + 0.24 * dice(bed, block_, 11) + 0.5 * (dice(bed, block_, 13) > 0.93))
    face = face + rubble * 0.1 * facets(ax, 8, 0.7)[:, None] * dice(bed, 17)
    # The buttress in the west stops short, or it would shade the highest ledge.
    face = face - 1.1 * ramp(7.7, 8.3, middle) * (ax[:, None] < joints[0])
    high = crest(x, z)
    d = Z - face[:, :, None].astype(np.float32)
    east = x - 10.9 + 0.28 * np.maximum(y - 1, 0)
    west = -x - 9.5 - 0.09 * (5 - y)
    d = meet(d, east, 0.5)
    d = meet(d, west, 0.6)
    # The eastern corner is cut off and leaves room for the cove.
    d = meet(d, x * 0.6 + z * 0.8 - 6.6, 0.4)
    d = meet(d, -8.2 - z + 0.13 * (y - 5) + 0.5 * r.noise(2.4, 14), 1.0)
    r.d = meet(d, y - high, 0.25).astype(np.float32)
    del d, east, west

    # One great limb of rock reaches out and stands in the sea.
    path = [(-6.6, 10.4, -2.0, 1.9), (-9.6, 10.5, -1.6, 1.5), (-12.1, 9.0, -1.2, 1.12), (-13.7, 6.3, -0.9, 1.0),
            (-14.5, 3.0, -0.7, 1.12), (-14.9, 0.2, -0.6, 1.5), (-15.2, -6.0, -0.6, 2.4)]
    for a, b in zip(path, path[1:]):
        low, top = np.minimum(a[:3], b[:3]) - 3.4, np.maximum(a[:3], b[:3]) + 3.4
        r.add(lambda p: limb((p[0], p[1], p[2] * 0.8 + a[2] * 0.2), a[:3], b[:3], a[3], b[3]), 0.7, (low, top))
    r.cut(lambda p: egg(p, (-11.2, -0.6, -1.2), (2.55, 6.2, 4.6)), 0.4, ((-15.5, -6.4, -7), (-7, 7, 4)))

    # The goatherd has levelled a terrace for the hut.
    r.add(lambda p: meet(egg(p, (8.3, 6.75, -2.9), (2.15, 3.2, 2.2)), p[1] - 6.75, 0.15), 0.6, ((3.4, 0.5, -8.4), (13.6, 10, 2.6)))
    r.cut(lambda p: egg(p, (8.7, 8.2, -2.4), (2.2, 1.46, 2.5)), 0.3, ((4.4, 4.6, -7.6), (13.6, 12, 3)))
    # A spur shelters the cove, and a few heads of rock stand off the shore.
    r.add(lambda p: limb(p, (8.6, -0.2, 1.2), (11.1, -0.75, 4.9), 2.0, 1.15), 0.7, ((5, -6.4, -3), (13.2, 4, 8.4)))
    r.add(lambda p: egg(p, (10.9, 0.55, 4.6), (0.85, 1.15, 0.8)), 0.4, ((9, -2, 2.5), (13.2, 3, 7)))
    for at, size in [
        ((-9.7, -0.6, 4.3), (0.75, 1.05, 0.7)),
        ((-8.7, -0.9, 5.6), (0.55, 1.0, 0.5)),
        ((-15.4, -0.6, 2.6), (0.6, 0.95, 0.55)),
        ((12.1, -0.8, 7.0), (0.55, 1.0, 0.5)),
        ((-3.9, -0.7, 6.9), (0.6, 0.95, 0.5)),
        # Two steps in the water lead from the cave to the beach.
        ((-5.2, -0.62, 0.75), (0.5, 0.86, 0.42)),
        ((-4.95, -0.62, 2.95), (0.52, 0.84, 0.46)),
    ]:
        r.add(lambda p: egg(p, at, size), 0.3, (np.array(at) - 2, np.array(at) + 2))

    # Outside the ledges the same beds break back by their hardness, block by block.
    grad = [np.gradient(r.d, voxel, axis=k) for k in range(3)]
    steep = 1 - ramp(0.55, 0.85, np.abs(grad[1]))
    sideways = np.abs(grad[0]) > np.abs(grad[2])
    del grad
    along = np.where(sideways, Z + 0.2 * X, X)
    cell = np.floor((along + 9 * dice(bed, 5)[:, :, None]) / wide[:, :, None])
    calm = 0.55 + 0.45 * ramp(-9.8, -8.6, X)
    broken = calm * rubble[:, :, None] * (0.26 * dice(bed, 23)[:, :, None] + 0.3 * dice(bed[:, :, None], cell, 29)) + 0.45 * (dice(bed[:, :, None], cell, 31) > 0.95)
    # The front has its blocks already.
    ours = ramp(-9.2, -8.8, X) * ramp(8.4, 8.0, X) * ~sideways
    r.d += (broken * steep * (1 - ours) * ramp(-4, -1, Y)).astype(np.float32)
    # Partings between the beds are the first to weather out.
    part = np.exp(-((seam / 0.055) ** 2)) * (0.35 + 0.9 * dice(bed, 37))
    r.d += (0.085 * (part * (0.35 + 0.65 * rubble))[:, :, None] * steep).astype(np.float32)
    # Vertical cracks that end somewhere.
    for k, (at, low, top, open_, deep) in enumerate((
        (joints[0], 0.2, 13, 0.1, 0.9), (joints[1], 1.2, 12.2, 0.075, 0.75), (joints[2], 0.4, 9.7, 0.085, 0.8), (joints[3], 2.1, 12.4, 0.07, 0.7),
        (joints[4], 0.6, 11.2, 0.08, 0.8), (joints[5], 0.5, 10.4, 0.1, 0.9), (-8.3, 3.2, 11.6, 0.06, 0.5), (8.05, 0.8, 5.6, 0.06, 0.5), (0.4, 0.3, 2.7, 0.05, 0.4),
    )):
        lean = X - at - 0.1 * facets(ay, 50 + k, 1.3)[None, :, None]
        gash = np.exp(-((lean / open_) ** 2)) * ramp(low - 0.3, low + 0.4, Y) * ramp(top + 0.3, top - 0.6, Y) * ramp(-3.5, -2.0, Z)
        r.d += (deep * 0.36 * gash * steep).astype(np.float32)
    del along, cell, broken, part

    # Fifteen ledges. The soft bed above each one is gone, and its hard floor
    # stands out like a shelf with a thin lip.
    # From the top down, so that each niche also clears the rock above it.
    for i in reversed(range(len(shelves))):
        cx, cy, cz = shelves[i]
        g = np.random.default_rng(300 + i)
        half = g.uniform(1.12, 1.25)
        box = ((cx - 1.9, cy - 2.3, cz - 2.6), (cx + 1.9, cy + 2.6, cz + 2.2))
        w = r.near(*box)
        px, py, pz = r.axes[0][w[0]][:, None, None], r.axes[1][w[1]][None, :, None], r.axes[2][w[2]][None, None, :]
        u = np.abs(px - cx)
        chip = 0.12 * facets(px, 70 + i, 0.5)
        corner = np.maximum(u - half + g.uniform(0.25, 0.5), 0) * g.uniform(0.5, 1.1)
        edge = cz + 1.0 + chip - corner
        # The niche, a little lower towards the back.
        roof = cy + room + 0.16 * facets(px, 90 + i, 0.8) + g.uniform(-0.05, 0.12)
        back = cz - 0.86 + 0.09 * facets(px, 110 + i, 0.6) + 0.07 * (np.floor((py - cy) / 0.55) % 2)
        open_ = half - 0.1 + 0.07 * facets(py, 130 + i, 0.5)
        hollow = np.maximum(np.maximum(cy - py, py - roof - 0.3 * (pz - cz)), np.maximum(u - open_, back - pz))
        r.d[w] = carve(r.d[w], hollow, 0.05)
        # The floor with its lip, carried by whatever has not yet broken off.
        jag = 0.09 * facets(px, 150 + i, 0.36)
        slab = np.maximum(np.maximum(py - cy, cy - lip * (1 + 0.5 * facets(px, 160 + i, 0.7)) - py), np.maximum(u - half, pz - edge))
        r.d[w] = join(r.d[w], np.maximum(slab, cz - 1.7 - pz).astype(np.float32), 0.02)
        deep = g.uniform(0.75, 1.15)
        bulk = np.maximum(np.maximum(py - cy + lip * 0.6, cy - deep - py), cz - 1.7 - pz)
        # Cut from five sides at odd angles, as rock breaks.
        for side in (-1, 1):
            lean = g.uniform(0.25, 1.1)
            bulk = np.maximum(bulk, (side * (px - cx) - half + g.uniform(0.02, 0.35) + lean * (cy - lip - py)) / np.hypot(1, lean))
        for turn in (g.uniform(-0.7, -0.15), g.uniform(-0.1, 0.1), g.uniform(0.15, 0.7)):
            lean = g.uniform(0.35, 1.0)
            out = (pz - cz - 0.92 + g.uniform(0.04, 0.42)) + turn * (px - cx) + lean * (cy - lip - py)
            bulk = np.maximum(bulk, out / np.sqrt(1 + turn**2 + lean**2))
        inner = np.floor((cy - lip - py) / g.uniform(0.24, 0.4))
        bulk = bulk + 0.09 * dice(inner.astype(int), i) + 0.6 * jag * (inner >= 0)
        r.d[w] = join(r.d[w], bulk.astype(np.float32), 0.03)

    wx, wy, wz = window
    # The eye widens towards the back, down and to the left, where the player looks.
    r.cut(lambda p: egg(p, (wx - 1.3, wy - 0.95, -6.3), (2.6, 2.1, 4.3)), 0.4, ((wx - 5.2, wy - 4.2, -10.2), (wx + 2.6, wy + 2.6, 0)))
    r.cut(lambda p: egg(p, (wx, wy, wz - 1.2), (1.24, 0.98, 3.6)), 0.2, ((wx - 2.4, wy - 2.2, wz - 6), (wx + 2.4, wy + 2.2, wz + 4)))
    cave(r)
    # No thin splinters over the mouth of the cave.
    w = r.near((-9.0, 0.2, -1.5), (-3.2, 2.9, 5.6))
    here = np.ix_(*(r.axes[k][w[k]] for k in range(3)))
    inside = ramp(-9.0, -8.2, here[0]) * ramp(-3.2, -3.8, here[0]) * ramp(2.9, 2.3, here[1]) * ramp(5.6, 4.9, here[2])
    worn = soften(r.d[w].copy(), round((0.3 / voxel) ** 2)) - 0.03
    r.d[w] = np.maximum(r.d[w], np.where(inside > 0, worn - 0.6 * (1 - inside), -9)).astype(np.float32)

    # Bare pavement on top, cut into clints. The knives between them are a
    # model of their own, see knives() in ground.py.
    cracks = np.minimum(np.abs(r.noise((1.1, 40, 0.8), 33)), np.abs(r.noise((0.7, 40, 1.3), 34)))
    r.d += (0.3 * ramp(0.12, 0.0, cracks) * (1 - steep) * ramp(9.4, 10, Y)).astype(np.float32)
    clint = np.floor(X / 0.9 + 0.4 * Z) * 7 + np.floor(Z / 1.1 - 0.3 * X)
    r.d += (0.16 * dice(clint, 41) * (1 - steep) * ramp(9.6, 10.2, Y)).astype(np.float32)

    # Water has run here for ages: only these few places are round and fluted.
    streams = np.zeros((r.d.shape[0], 1, 1), dtype=np.float32)
    for at, reach in ((-8.35, 0.55), (7.4, 0.5), (9.9, 0.6), (-13.6, 0.7), (-2.1, 0.45)):
        streams += np.exp(-(((X - at) / reach) ** 2))
    flute = 1 - np.abs(r.noise((0.24, 4.4, 0.24), 31))
    r.d += (0.2 * ramp(0.62, 1.0, flute) * steep * streams * ramp(0.8, 2.2, Y)).astype(np.float32)
    # The notch at the waterline.
    r.d += (0.4 * bell(Y, 0.18, 0.42) * steep).astype(np.float32)
    r.d += (0.022 * r.noise(0.36, 35) + 0.014 * r.noise(0.17, 36)) * (1 - 0.8 * ramp(0.6, 0.9, np.abs(1 - steep)))
    # Splinters thinner than a hand break off in the first storm.
    worn = soften(r.d.copy(), max(1, round((0.11 / voxel) ** 2 * 2))) - 0.06
    np.maximum(r.d, worn, out=r.d)
    r.steep = steep
    return r


def cave(r):
    """The sea has worked its way in from two sides, and the rain from above."""
    r.cut(lambda p: egg(p, (-5.95, 0.1, 3.2), (1.4, 1.72, 2.4)), 0.25, ((-8.5, -4, -0.5), (-3.4, 3, 7)))
    r.cut(lambda p: egg(p, (-5.7, 0.35, -0.9), (2.5, 2.15, 3.1)), 0.3, ((-9.4, -4, -5.2), (-2, 4, 3.5)))
    r.cut(lambda p: limb(p, (-6, 0.2, -0.9), (-10.2, 0.25, -1.8), 0.85, 0.72), 0.3, ((-12, -3, -4), (-4, 3, 1.5)))
    # At noon the sun looks down this shaft and finds the sand.
    r.cut(lambda p: limb(p, shaft[0], shaft[1], 0.5, 0.42), 0.12, ((-13, -0.5, -4), (-4, 9, 4)))


def value(p, size, seed):
    """Smooth noise for scattered points of the plane."""
    a = np.random.default_rng(seed).uniform(-1, 1, (64, 64))
    q = np.asarray(p) / size + 100.37
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    x, z = i[..., 0] % 64, i[..., 1] % 64
    u, v = f[..., 0], f[..., 1]
    one = a[x, z] * (1 - u) + a[(x + 1) % 64, z] * u
    two = a[x, (z + 1) % 64] * (1 - u) + a[(x + 1) % 64, (z + 1) % 64] * u
    return one * (1 - v) + two * v


def sand(x, z):
    """Height of the beach and of the sea bed around the island."""
    x, z = np.broadcast_arrays(np.asarray(x, dtype=float), np.asarray(z, dtype=float))
    p = np.stack((x, z), axis=-1)
    wide, fine = value(p, 5.2, 3), value(p, 1.6, 4)
    r = np.hypot((x - 2.2) / 7.6, (z - 5.1) / 4.35) + 0.045 * wide + 0.014 * fine
    h = np.where(r < 1, 0.86 * np.maximum(1 - r, 0) ** 0.86, -(r - 1) * 3.1)
    # The cove, where the boat floats.
    h = h - 1.25 * np.exp(-(((x - 9.7) / 1.65) ** 2) - ((z - 6.0) / 1.9) ** 2)
    shelf = -1.5 + 0.42 * wide + 0.1 * fine
    h = np.maximum(h, shelf) + np.maximum(0.7 - np.abs(h - shelf), 0) ** 2 / 2.8
    # A strip of sand at the back of the sea cave.
    rise = 0.34 * (-1.25 - 0.22 * (x + 5.7) ** 2 + 0.1 * fine - z)
    rise = 0.42 - 0.14 * np.log1p(np.exp(np.clip((0.42 - rise) / 0.14, -50, 50))) + 0.03 * fine
    rise = np.where((np.abs(x + 5.7) < 3) & (z > -4.8), rise, -9)
    h = np.maximum(h, rise) + np.maximum(0.3 - np.abs(h - rise), 0) ** 2 / 1.2
    far = np.hypot((x + 1.5) / 19.5, (z - 0.8) / 14.5) + 0.07 * wide
    return h - 7.5 * ramp(0.86, 1.75, far)


if __name__ == "__main__":
    import sys, time

    sys.path.insert(0, sys.argv[1])
    from look import look

    t = time.time()
    v = float(sys.argv[3]) if len(sys.argv) > 3 else 0.14
    r = shape(v)
    print(r.d.shape, round(time.time() - t, 1), "s")
    x, y, z = r.axes
    r.d = np.minimum(r.d, (y[None, :, None] - sand(x[:, None], z[None, :])[:, None, :]).astype(np.float32) * 0.8)
    import stones

    for i, spot in enumerate(site["stones"]):
        s = stones.shape(i, 0.06)
        w = r.near(np.array(spot["at"]) - 2, np.array(spot["at"]) + 3)
        gx, gy, gz = np.meshgrid(x[w[0]], y[w[1]], z[w[2]], indexing="ij")
        c, k = np.cos(spot["yaw"]), np.sin(spot["yaw"])
        dx, dy, dz = gx - spot["at"][0], gy - spot["at"][1], gz - spot["at"][2]
        q = np.stack((c * dx - k * dz, dy, k * dx + c * dz), axis=-1)
        inside = np.all((q > s.low + 0.05) & (q < s.low + s.voxel * (np.array(s.d.shape) - 1) - 0.05), axis=-1)
        r.d[w] = np.minimum(r.d[w], np.where(inside, s.at(q), 9))
    marks = [(a, b + 0.05, c, (1, 0, 0)) for a, b, c in shelves] if len(sys.argv) > 4 else []
    import ground

    skin = lambda p, n: ground.paint(p, n, r)
    out = sys.argv[2]
    look(r, out + "/cliff-a.png", (-1.6, 6.2, 1), 0.32, 0.15, 36, 22.5, px=1100, marks=marks, tint=skin)
    look(r, out + "/cliff-b.png", (-0.35, 5.2, 2), 0.1, 0.2, 18, 12, px=1100, marks=marks, tint=skin)
    look(r, out + "/cliff-c.png", (0, 4, 0), 0.9, 0.7, 34, 22, px=700, tint=skin)
    look(r, out + "/cliff-d.png", (0, 4, 0), 3.4, 0.35, 34, 22, px=700, tint=skin)
    print(round(time.time() - t, 1), "s")
