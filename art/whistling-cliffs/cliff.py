"""The white cliff: ledges for goats, an arch for the sea, a cave for the echo."""

import json
from pathlib import Path

import numpy as np
from rock import Rock, bell, block, egg, limb, meet, ramp, soften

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
    [(-10.5, 10.4), (-8.4, 12.9), (-6.6, 13.7), (-4.6, 13.25), (-2.8, 13.05), (-0.8, 12.75), (1.4, 11.7),
     (3.2, 10.9), (5.0, 10.4), (6.3, 9.7), (7.0, 7.6), (7.6, 6.9), (9.4, 6.6), (10.1, 4.2), (11.5, 2.6)]
)


def crest(x, z):
    line = np.linspace(-12, 13, 501)
    y = np.interp(line, *skyline.T)
    y = np.convolve(np.pad(y, 9, "edge"), np.ones(19) / 19, "valid")
    return np.interp(x, line, y).astype(np.float32) - 0.05 * np.maximum(z + 2.6, 0) ** 2 + 0.16 * np.sin(1.7 * x + 0.8 * z)


def shape(voxel):
    r = Rock((-17.4, -6.4, -10.2), (13.6, 15.4, 8.4), voxel)
    r.warp([(3.6, 0.55, 1), (1.3, 0.2, 2), (0.52, 0.06, 3)])
    x, y, z = r.p

    # The massif, its face broken into pillars by old joints in the rock.
    pillars = 0.62 * r.noise((1.75, 9.5, 3.0), 11) + 0.3 * r.noise((0.85, 5.2, 1.3), 12)
    high = crest(x, z)
    cornice = 0.62 * bell(y, high - 0.75, 0.75)
    d = z - front(x, y) - pillars - cornice
    east = x - 10.9 + 0.28 * np.maximum(y - 1, 0) + 0.6 * r.noise((2.6, 4, 2.0), 13)
    west = -x - 9.5 - 0.09 * (5 - y) + 0.6 * r.noise((2.6, 4, 2.0), 15)
    # The eastern corner is cut off and leaves room for the cove.
    d = meet(d, x * 0.6 + z * 0.8 - 6.6 - 0.3 * pillars, 1.3)
    d = meet(d, east, 1.6)
    d = meet(d, west, 1.6)
    d = meet(d, -8.2 - z + 0.13 * (y - 5) + 0.7 * r.noise(2.4, 14), 1.8)
    r.d = meet(d, y - high, 0.5).astype(np.float32)
    del pillars, d, east, west, high, cornice

    # One great limb of rock reaches out and stands in the sea.
    path = [(-6.6, 10.4, -2.0, 1.9), (-9.6, 10.5, -1.6, 1.5), (-12.1, 9.0, -1.2, 1.12), (-13.7, 6.3, -0.9, 1.0),
            (-14.5, 3.0, -0.7, 1.12), (-14.9, 0.2, -0.6, 1.5), (-15.2, -6.0, -0.6, 2.4)]
    for a, b in zip(path, path[1:]):
        low, high = np.minimum(a[:3], b[:3]) - 3.4, np.maximum(a[:3], b[:3]) + 3.4
        r.add(lambda p: limb((p[0], p[1], p[2] * 0.8 + a[2] * 0.2), a[:3], b[:3], a[3], b[3]), 0.9, (low, high))
    r.cut(lambda p: egg(p, (-11.2, -0.6, -1.2), (2.55, 6.2, 4.6)), 0.5, ((-15.5, -6.4, -7), (-7, 7, 4)))
    # Gullies part the columns.
    for k, mid in enumerate((-6.95, -4.2, -1.4, 1.32, 3.98, 6.75)):
        a = (mid + 0.1 * np.sin(5 * k), 0.4, front(mid, 0.4) + 0.32)
        b = (mid + 0.16 * np.cos(3 * k), 11.2, front(mid, 11.2) + 0.22)
        r.cut(lambda p: limb(p, a, b, 0.62, 0.45), 0.5, ((mid - 1.6, 0, -4.5), (mid + 1.6, 12.8, 5)))
    wx, wy, wz = window
    # It widens towards the back, down and to the left, where the player looks.
    r.cut(lambda p: egg(p, (wx - 1.3, wy - 0.95, -6.3), (2.6, 2.1, 4.3)), 0.5, ((wx - 5.2, wy - 4.2, -10.2), (wx + 2.6, wy + 2.6, 0)))
    r.cut(lambda p: egg(p, (wx, wy, wz - 1.2), (1.24, 0.98, 3.6)), 0.3, ((wx - 2.4, wy - 2.2, wz - 6), (wx + 2.4, wy + 2.2, wz + 4)))

    # The goatherd has levelled a terrace for the hut.
    r.add(lambda p: meet(egg(p, (8.3, 6.75, -2.9), (2.15, 3.2, 2.2)), p[1] - 6.75, 0.25), 0.9, ((3.4, 0.5, -8.4), (13.6, 10, 2.6)))
    r.cut(lambda p: egg(p, (8.7, 8.2, -2.4), (2.2, 1.46, 2.5)), 0.4, ((4.4, 4.6, -7.6), (13.6, 12, 3)))

    # The sea cave, with a second mouth on the side of the arch.
    r.cut(lambda p: egg(p, (-5.95, 0.1, 3.2), (1.4, 1.72, 2.4)), 0.35, ((-8.5, -4, -0.5), (-3.4, 3, 7)))
    r.cut(lambda p: egg(p, (-5.6, 0.3, -0.5), (2.15, 2.2, 2.7)), 0.4, ((-9, -4, -4.5), (-2, 4, 3.5)))
    r.cut(lambda p: limb(p, (-6, 0.2, -0.9), (-10.2, 0.25, -1.8), 0.85, 0.72), 0.3, ((-12, -3, -4), (-4, 3, 1.5)))

    # A spur shelters the cove, and a few heads of rock stand off the shore.
    r.add(lambda p: limb(p, (8.6, -0.2, 1.2), (11.1, -0.75, 4.9), 2.0, 1.15), 1.0, ((5, -6.4, -3), (13.2, 4, 8.4)))
    r.add(lambda p: egg(p, (10.9, 0.55, 4.6), (0.85, 1.15, 0.8)), 0.6, ((9, -2, 2.5), (13.2, 3, 7)))
    for at, size in [
        ((-9.7, -0.6, 4.3), (0.75, 1.05, 0.7)),
        ((-8.7, -0.9, 5.6), (0.55, 1.0, 0.5)),
        ((-15.4, -0.6, 2.6), (0.6, 0.95, 0.55)),
        ((12.1, -0.8, 7.0), (0.55, 1.0, 0.5)),
        ((-3.9, -0.7, 6.9), (0.6, 0.95, 0.5)),
    ]:
        r.add(lambda p: egg(p, at, size), 0.3, (np.array(at) - 2, np.array(at) + 2))

    # Ledges: one hard, level slab each, hollowed from below by the salt.
    for i, (cx, cy, cz) in enumerate(shelves):
        wide = 1.13 + 0.09 * np.sin(4.1 * i)
        deep = 1.12 + 0.1 * np.cos(2.7 * i)
        drop = 0.86 + 0.16 * np.sin(1.9 * i + 1)
        box = ((cx - 2, cy - 2.2, cz - 2.4), (cx + 2, cy + 2.4, cz + 2.4))

        ragged = 0.16 * r.noise(0.9, 40 + i, r.near(*box)) + 0.07 * r.noise(0.35, 60 + i, r.near(*box))
        # A level slab on a corbel of weaker rock, open to the sky above.
        r.cut(lambda p: egg(p, (cx, cy + 1.05, cz + 0.2), (1.12, 1.12, 1.0)), 0.5, box)

        def slab(p):
            corbel = egg(p, (cx, cy - 0.06, cz - 0.2), (wide, drop, deep)) + ragged
            return meet(corbel, p[1] - cy, 0.1)

        r.add(slab, 0.35, box)
        r.cut(lambda p: block(p, (cx, cy + 0.75, cz + 0.25), (wide * 0.86, 0.74, 0.95), 0.3), 0.2, box)

    # Slivers between two hollows would have broken off long ago.
    soften(r.d, 3)
    # A stump between two of the ledges carries a desert rose.
    r.add(lambda p: limb(p, (1.28, 8.0, -0.8), (1.28, 9.02, -0.8), 0.6, 0.46), 0.3, ((0, 7, -2.2), (2.6, 10.4, 0.6)))

    # Harder and softer beds, worn back by the wind. The ledges stay clean.
    x, y, z = r.p
    bed = y + 0.32 * r.noise(4.6, 21) + 0.045 * x
    line = np.linspace(-7, 15, 1400)
    random = np.random.default_rng(5)
    layer = np.interp(line, np.arange(-7.5, 15.5, 0.19), random.uniform(-1, 1, 122)[: len(np.arange(-7.5, 15.5, 0.19))])
    broad = np.interp(line, np.arange(-7.5, 15.5, 0.74), random.uniform(-1, 1, 40)[: len(np.arange(-7.5, 15.5, 0.74))])
    wear = np.interp(bed, line, 0.055 * layer + 0.085 * broad).astype(np.float32)
    steep = 1 - ramp(0.5, 0.86, np.abs(np.gradient(r.d, voxel, axis=1)))
    calm = np.ones(r.d.shape, dtype=np.float32)
    for i, (cx, cy, cz) in enumerate(shelves):
        w = r.near((cx - 1.6, cy - 0.35, cz - 1.7), (cx + 1.6, cy + 1.5, cz + 1.9))
        q = r.points(w)
        calm[w] = np.minimum(calm[w], ramp(0.0, 0.3, np.abs(q[1] - cy - 0.05)))
    r.d += wear * steep * calm
    # Rain has run down the steep faces and cut flutes below every edge.
    flute = 1 - np.abs(r.noise((0.27, 3.4, 0.27), 31))
    # Not along the upper rims, where they would leave a crown of spikes.
    flute *= 1 - ramp(0.03, 0.25, soften(ramp(0.5, 0.86, np.gradient(r.d, voxel, axis=1)), 5))
    r.d += (0.17 * ramp(0.72, 1.0, flute) * steep * calm * ramp(0.6, 2.2, y) * (0.55 + 0.6 * ramp(-0.2, 0.5, r.noise(2.2, 32)))).astype(np.float32)
    # The clifftop is split into blocks of bare pavement.
    cracks = np.minimum(np.abs(r.noise((1.1, 9, 0.8), 33)), np.abs(r.noise((0.7, 9, 1.3), 34)))
    r.d += (0.2 * ramp(0.09, 0.0, cracks) * (1 - steep) * ramp(9.4, 10, y)).astype(np.float32)
    r.d += calm * (0.05 * r.noise(0.42, 35) + 0.026 * r.noise(0.21, 36))
    # The notch at the waterline.
    r.d += (0.42 * bell(y, 0.18, 0.46) * steep).astype(np.float32)
    del bed, wear, flute, cracks

    # Honeycombs. The salt starts anywhere in a weak bed and never stops.
    choose = np.random.default_rng(77)
    places = np.argwhere((np.abs(r.d) < voxel * 0.6) & (steep > 0.6) & (calm > 0.95))
    pick = places[choose.integers(0, len(places), 4600)]
    spots = r.low + pick * voxel
    weak = np.sin(1.9 * spots[:, 1] + 0.7 * np.sin(0.8 * spots[:, 0])) + 0.8 * np.sin(1.3 * spots[:, 0] + 2 * np.cos(0.5 * spots[:, 1]))
    worn = np.zeros_like(r.d)
    for at, soft in zip(spots, weak):
        if soft < 1.2 or not 0.7 < at[1] < 11.6 or min(np.abs((at - q) / (1.45, 0.62, 1.7)).max() for q in shelves) < 1:
            continue
        s = choose.uniform(0.1, 0.21) * (1 + 0.5 * (soft > 1.45))
        r.bite(at, (s * choose.uniform(1, 1.7), s * choose.uniform(0.7, 1.05), s * 0.72), 0.12)
        worn[r.near(at - 1.8 * s - 0.1, at + 1.8 * s + 0.1)] = 1
    # Salt leaves round lips, never sharp ones.
    soften(worn, 3)
    r.d += worn * (soften(r.d.copy(), 3) - r.d)
    r.steep = steep
    return r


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
    marks = [(a, b + 0.05, c, (1, 0, 0)) for a, b, c in shelves]
    out = sys.argv[2]
    look(r, out + "/cliff-a.png", (-1.6, 6.2, 1), 0.32, 0.15, 36, 22.5, px=1000, marks=marks)
    look(r, out + "/cliff-b.png", (0, 4.4, 2), 0.1, 0.2, 17, 11, px=1000, marks=marks)
    look(r, out + "/cliff-c.png", (0, 4, 0), 0.9, 0.7, 34, 22, px=800)
    look(r, out + "/cliff-d.png", (0, 4, 0), 3.4, 0.35, 34, 22, px=800)
    print(round(time.time() - t, 1), "s")
