"""Four towers of jointed rock. Blocks, joints and beds are pressed into a field
of distances, then ledges are cut for the houses and snow settles on them."""

import numpy as np
from sculpt import Clay, noise, ramp, rows
from paint import linear
from studio import Model, dims
from ground import houses, climb, ascent, lamps, stand

# Height, middle, half width and half depth at each height, for every tower.
towers = [
    [
        (-3, -0.2, -1.0, 8.6, 5.1),
        (2, -0.3, -1.1, 7.5, 4.75),
        (5, -0.2, -1.3, 6.6, 4.35),
        (8, 0.1, -1.55, 5.7, 3.85),
        (11, 0.45, -1.85, 4.85, 3.35),
        (14, 0.9, -2.15, 4.15, 2.8),
        (16, 1.1, -2.4, 3.1, 2.25),
        (17.6, 0.75, -2.5, 2.55, 1.95),
        (19.2, 0.95, -2.6, 1.75, 1.45),
        (21, 1.2, -2.6, 1.15, 1.0),
        (22.7, 1.55, -2.5, 0.6, 0.55),
        (23.9, 1.8, -2.45, 0.12, 0.12),
    ],
    [
        (-3, -11.3, 0.8, 3.5, 3.2),
        (3, -11.5, 0.8, 2.75, 2.65),
        (6, -11.7, 0.55, 2.25, 2.3),
        (9, -11.75, 0.2, 1.85, 2.0),
        (11.5, -11.95, -0.35, 1.8, 1.75),
        (12.9, -12.05, -0.55, 1.95, 1.8),
        (13.6, -12.05, -0.6, 1.5, 1.35),
    ],
    [
        (-3, -7.1, 1.0, 3.1, 2.9),
        (4, -7.1, 0.9, 2.25, 2.25),
        (7, -7.0, 0.6, 1.8, 1.95),
        (10, -7.0, 0.15, 1.3, 1.5),
        (13, -7.1, -0.4, 1.2, 1.25),
        (14.8, -7.15, -0.75, 1.5, 1.4),
        (15.6, -7.15, -0.8, 1.1, 1.05),
    ],
    [
        (-3, 11.0, 0.8, 3.4, 3.1),
        (3, 11.1, 0.75, 2.6, 2.6),
        (6, 11.2, 0.45, 2.1, 2.2),
        (9, 11.0, 0.05, 1.75, 1.9),
        (12, 10.8, -0.5, 1.75, 1.75),
        (13.5, 10.7, -0.75, 2.05, 1.9),
        (14.3, 10.7, -0.8, 1.6, 1.4),
    ],
]


def smooth_max(a, b, soft):
    h = np.maximum(soft - np.abs(a - b), 0) / soft
    return np.maximum(a, b) + h * h * soft / 4


def smooth_min(a, b, soft):
    return -smooth_max(-a, -b, soft)


def cells(p, size, seed):
    """Distance to the nearest joint between tall blocks, and a number for each block."""
    rng = np.random.default_rng(seed)
    at = rng.uniform(0.12, 0.88, (32, 32, 32, 3)).astype(np.float32)
    value = rng.uniform(-1, 1, (32, 32, 32)).astype(np.float32)
    q = p / rows(size) + 64.31
    i = np.floor(q).astype(np.int32)
    f = q - i
    near = np.full(len(p), 9.0, np.float32)
    second = near.copy()
    own = np.zeros(len(p), np.float32)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                k = (i + (a, b, c)) % 32
                site = at[k[:, 0], k[:, 1], k[:, 2]] + rows((a, b, c)) - f
                d = np.sqrt((site * site).sum(axis=1))
                first = d < near
                second = np.where(first, near, np.minimum(second, d))
                own = np.where(first, value[k[:, 0], k[:, 1], k[:, 2]], own)
                near = np.minimum(near, d)
    return second - near, own


def tower(p, rings, turn):
    y = p[:, 1]
    r = np.array(rings, np.float32)
    cx, cz, rx, rz = (np.interp(y, r[:, 0], r[:, j]).astype(np.float32) for j in range(1, 5))
    x, z = p[:, 0] - cx, p[:, 2] - cz
    a = np.arctan2(z, x)
    # Weathered rock breaks into flat sides rather than a round trunk.
    bulge = 1 + 0.075 * np.cos(3 * a + turn) + 0.05 * np.cos(5 * a - 2.1 * turn + 0.22 * y)
    d = (np.sqrt((x / rx) ** 2 + (z / rz) ** 2) / bulge - 1) * np.minimum(rx, rz)
    return smooth_max(d, y - rings[-1][0], 0.5)


def flight(p, a, b, width):
    """Signed distances of the body of rock under a flight and of the air above it."""
    a, b = rows(a), rows(b)
    way = b - a
    run = np.hypot(way[0], way[2])
    ux, uz = way[0] / run, way[2] / run
    x, z = p[:, 0] - a[0], p[:, 2] - a[2]
    u, s = x * ux + z * uz, -x * uz + z * ux
    top = a[1] + np.clip(u / run, 0, 1) * way[1]
    out = np.maximum(-u - 0.45, u - run - 0.45)
    side = np.abs(s) - width / 2
    y = p[:, 1]
    body = np.maximum(np.maximum(side - 0.16, out), np.maximum(y - top + 0.34, top - 1.9 - y))
    air = np.maximum(np.maximum(side + 0.02, out), np.maximum(top - 0.3 - y, y - top - 1.75))
    return body, air


def broad(p):
    d = np.full(len(p), 9.0, np.float32)
    for j, rings in enumerate(towers):
        d = smooth_min(d, tower(p, rings, 1.3 * j + 0.6), 0.7)
    return d


def fracture(q, e):
    """Blocks, joints, beds and frost, for points near the surface."""
    y = q[:, 1]
    summit = ramp(16.6, 19.0, y)
    bent = q + 0.42 * np.stack([noise(q, 2.3, 5 + k) for k in range(3)], 1).astype(np.float32)
    joint, block = cells(bent, (1.45, 4.4, 1.45), 11)
    chip, stone = cells(bent + 0.1 * noise(q, 0.6, 3)[:, None], (0.62, 1.5, 0.62), 12)
    e = e - block * 0.36 * (1 - 0.5 * summit) + 0.34 * np.exp(-((joint / 0.075) ** 2)) * (1 - 0.6 * summit)
    e = e - stone * 0.12 + 0.09 * np.exp(-((chip / 0.09) ** 2))
    bed = y / 0.72 + 0.7 * noise(q, 3.1, 8) + 0.13 * block
    lip = bed - np.floor(bed)
    e = e + 0.13 * ramp(0.0, 0.8, lip) * (1 - ramp(0.86, 1.0, lip)) * (1 - 0.7 * summit)
    # Ridges run up to the top, where frost has split the rock.
    e = e + summit * 0.42 * np.abs(noise(q * rows((1, 0.35, 1)), 0.85, 21)) - summit * 0.16
    return e + 0.05 * noise(q, 0.31, 9)


def carve(c, field):
    """Fit the rock to what stands on it. Each cut only touches the part of the grid it needs."""

    def edit(low, high, change):
        a = np.maximum(0, np.floor((np.array(low) - c.low) / c.voxel).astype(int))
        b = np.minimum(field.shape, np.ceil((np.array(high) - c.low) / c.voxel).astype(int) + 1)
        part = tuple(slice(u, v) for u, v in zip(a, b))
        p = c.p[part].reshape(-1, 3)
        field[part] = change(field[part].reshape(-1), p).reshape(field[part].shape)

    # A spur carries each bastion, and a ledge behind it is wide enough for a novice with a jug.
    for i, at in enumerate(lamps()):
        floor = at.y - stand

        def spur(d, p):
            x, y, z = p.T
            if i not in (12, 16, 19):
                a = rows((at.x, floor - 0.62, at.z - 0.18))
                e = rows((at.x * 0.93, floor - 2.5, at.z - 2.2)) - a
                t = np.clip(((p - a) @ e) / (e @ e), 0, 1)
                body = np.linalg.norm(p - a - t[:, None] * e, axis=1) - (0.5 + 0.75 * t)
                body = body + 0.1 * noise(p, 0.7, 31) + 0.05 * noise(p, 0.3, 32)
                d = smooth_min(d, np.maximum(body, y - floor + 0.12), 0.42)
            way = np.maximum(np.abs(x - at.x) - 0.62, np.abs(z - at.z + 1.0) - 1.0)
            d = smooth_min(d, np.maximum(way, np.maximum(y - floor, floor - 0.9 - y)), 0.3)
            return smooth_max(d, -np.maximum(way - 0.05, np.maximum(floor + 0.02 - y, y - at.y - 0.75)), 0.12)

        edit((at.x - 2.4, floor - 4.6, at.z - 4.4), (at.x + 2.4, at.y + 1.1, at.z + 1.5), spur)
    # The court with the gong, and the quay below the kitchen.
    for x0, x1, top, z0, z1 in [(-4.5, 2.95, 0.88, 2.4, 6.75), (4.3, 8.3, 1.08, 1.4, 4.75)]:

        def court(d, p):
            x, y, z = p.T
            slab = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(z0 - z, z - z1))
            slab = slab + 0.28 * noise(p, 1.1, 41) + 0.12 * noise(p, 0.45, 42) + 0.12 * (y - top)
            d = smooth_min(d, np.maximum(slab, y - top), 0.35)
            air = np.maximum(slab - 0.4, np.maximum(top + 0.02 - y, y - top - 2.6))
            return smooth_max(d, -np.maximum(air, 3.2 - z), 0.1)

        edit((x0 - 1.6, -2.6, z0 - 1.2), (x1 + 1.6, top + 3.0, z1 + 1.6), court)
    # Every house sits in a cut of its own with a sill of rock below.
    for x0, x1, y0, y1, front, deep in houses.values():

        def sill(d, p):
            x, y, z = p.T
            box = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(front - deep - z, z - front))
            base = np.maximum(box - 0.1 + 0.1 * noise(p, 0.6, 51), np.maximum(y - y0 + 0.04, y0 - 1.4 - y))
            d = smooth_min(d, base, 0.3)
            room = np.maximum(np.maximum(x0 - 0.02 - x, x - x1 - 0.02), front - 1.1 - z)
            return smooth_max(d, -np.maximum(room, np.maximum(y0 - y, y - y1 - 0.75)), 0.1)

        edit((x0 - 0.8, y0 - 2.2, front - deep - 0.8), (x1 + 0.8, y1 + 1.3, 7.4), sill)

    # The prayer hall goes deep into the mountain.
    def hall(d, p):
        x, y, z = p.T
        room = np.maximum(np.maximum(-1.9 - x, x - 3.4), np.maximum(-1.35 - z, z - 3))
        return np.maximum(d, -np.maximum(room, np.maximum(4.9 - y, y - 9.0)))

    edit((-2.2, 4.6, -1.7), (3.7, 9.3, 3.2), hall)

    def kitchen(d, p):
        x, y, z = p.T
        room = np.maximum(np.maximum(4.95 - x, x - 7.55), np.maximum(0.85 - z, z - 3.4))
        return np.maximum(d, -np.maximum(room, np.maximum(0.8 - y, y - 3.3)))

    edit((4.5, 0.5, 0.4), (8, 3.6, 3.8), kitchen)
    for legs, wide, soft in ((climb, 1.05, 0.25), (sum(ascent, ()), 0.75, 0.12)):
        for k in range(0, len(legs) - 1, 1 if legs is climb else 2):
            a, b = legs[k], legs[k + 1]

            def way(d, p):
                body, air = flight(p, a, b, wide)
                d = smooth_min(d, body + 0.09 * noise(p, 0.6, 61) * (wide > 1), soft)
                return smooth_max(d, -air, 0.07)

            low, high = np.minimum(a, b), np.maximum(a, b)
            edit(low - (1.3, 2.4, 1.3), high + (1.3, 2.4, 1.3), way)
    # Two terraces for the horns and the leopard.
    for cx, cy, cz, r in [(-1.95, 17.75, -0.8, 1.6), (2.55, 18.35, -1.55, 0.85)]:

        def pad(d, p):
            x, y, z = p.T
            disc = np.hypot(x - cx, z - cz) - r + 0.16 * noise(p, 0.6, 71)
            under = disc + 0.85 * np.clip(cy - 0.35 - y, 0, None) + 0.25 * noise(p, 0.9, 72)
            d = smooth_min(d, np.maximum(under, np.maximum(y - cy, cy - 2.4 - y)), 0.45)
            return smooth_max(d, -np.maximum(disc - 0.12, np.maximum(cy + 0.02 - y, y - cy - 1.3)), 0.12)

        edit((cx - 2.6, cy - 3.0, cz - 2.6), (cx + 2.6, cy + 1.8, cz + 2.6), pad)


def whole(points, faces, normals):
    """Leave out the crumbs that float beside the rock."""
    pairs = np.array([(f[0], v) for f in faces for v in f[1:]])
    group = np.arange(len(points))
    while True:
        low = group[pairs].min(axis=1)
        after = group.copy()
        np.minimum.at(after, pairs[:, 0], low)
        np.minimum.at(after, pairs[:, 1], low)
        after = after[after]
        if (after == group).all():
            break
        group = after
    size = np.bincount(group, minlength=len(points))
    keep = size[group] > 900
    move = np.cumsum(keep) - 1
    return points[keep], [tuple(int(move[v]) for v in f) for f in faces if keep[f[0]]], normals[keep]


# A draft uses a coarser grid.
fine = True


def build():
    voxel, triangles = (0.115, 230000) if fine else (0.17, 110000)
    c = Clay((-15.2, -2.6, -7.4), (14.8, 24.4, 7.4), voxel)
    p = c.p.reshape(-1, 3)
    field = broad(p)
    close = np.abs(field) < 1.3
    field[close] = fracture(p[close], field[close])
    f = dims["frame"]
    # Nothing solid comes near the strings.
    field = smooth_max(field, p[:, 2] - f["z"] + f["lean"] * (p[:, 1] - f["base"]) + 0.75, 0.3)
    field = field.reshape(c.d.shape).astype(np.float32)
    carve(c, field)
    # Snow is the same rock lifted a little and rounded off. Steep walls hide it again.
    lift = max(1, round(0.2 / voxel))
    snow = np.full_like(field, 9.0)
    snow[:, lift:] = field[:, :-lift] + 0.035
    k = max(1, round(0.09 / voxel))
    for axis in (0, 2):
        snow = (snow + np.roll(snow, k, axis) + np.roll(snow, -k, axis)) / 3
    c.d = np.where(c.p[..., 1] > 1.5, smooth_min(field, snow, 0.1), field)
    points, faces, normals = whole(*c.skin(triangles, 1))
    x, y, z = points.T
    bent = points + 0.42 * np.stack([noise(points, 2.3, 5 + j) for j in range(3)], 1)
    joint, block = cells(rows(bent), (1.45, 4.4, 1.45), 11)
    chip, stone = cells(rows(bent) + 0.1 * noise(points, 0.6, 3)[:, None], (0.62, 1.5, 0.62), 12)
    tone = np.tile(rows(linear(0x77696F)), (len(points), 1))

    def lay(colour, w):
        nonlocal tone
        tone = tone + (rows(linear(colour)) - tone) * np.clip(w, 0, 1)[:, None]

    # Warm where rain never reaches, violet where it does, and long dark stains.
    lay(0x9C7455, 0.75 * ramp(0.0, 0.8, noise(points, 2.7, 81) + 0.5 * block))
    lay(0x554C66, 0.7 * ramp(0.1, 0.8, noise(points, 1.9, 82) - 0.4 * block))
    streak = noise(points * rows((1, 0.09, 1)), 0.42, 83)
    lay(0x2E2835, 0.75 * ramp(0.2, 0.75, streak) * ramp(0.5, 0.1, np.abs(normals[:, 1])))
    lay(0xB58A5E, 0.5 * ramp(0.45, 0.85, stone))
    lay(0x1E1A28, 0.6 * np.exp(-((joint / 0.055) ** 2)) * ramp(-0.1, 0.5, noise(points, 1.7, 85)))
    # Pale beds between darker ones, as in every wall that was once a sea floor.
    level = y / 2.6 + 0.35 * noise(points, 3.4, 87) + 0.1 * block
    lay(0xB3A29C, 0.5 * ramp(0.2, 0.75, np.sin(level * 6.283)))
    tone *= (1 + 0.13 * noise(points, 0.28, 84))[:, None]
    h = Model("Mountain")
    h.part("Cliff", points.tolist(), faces, colors=[tuple(t) for t in np.clip(tone, 0, 1).tolist()], smooth=True)
    h.finish()
