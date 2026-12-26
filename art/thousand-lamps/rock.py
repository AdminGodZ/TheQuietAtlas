"""Four towers of jointed rock. Blocks, joints and beds are pressed into a field
of distances, then ledges are cut for the houses and snow settles on them."""

import bpy
import numpy as np
from sculpt import Clay, noise, ramp, rows
from paint import linear
from studio import Model, dims
from ground import houses, climb, ascent, gorge_x, gorge_z, lamps, stand, broad_way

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


# Beds of rock, thick hard ones between thin soft ones. They rise a little to the
# left, all through the mountain, so the four towers clearly were one once.
dip = rows((0.075, 1, 0.03))


def bedding():
    r = np.random.default_rng(31)
    starts, hard = [-7.0], [True]
    while starts[-1] < 29:
        starts.append(starts[-1] + (r.uniform(1.15, 2.5) if hard[-1] else r.uniform(0.24, 0.42)))
        hard.append(not hard[-1])
    return np.array(starts, np.float32), np.array(hard)


starts, hard = bedding()


def strata(p):
    """Which bed a point lies in, and how high up in it."""
    s = p @ dip + 0.11 * noise(p, 3.6, 8)
    k = np.clip(np.searchsorted(starts, s) - 1, 0, len(starts) - 2)
    return k, (s - starts[k]) / (starts[k + 1] - starts[k])


dice = np.random.default_rng(5).uniform(-1, 1, 4096).astype(np.float32)


def throw(*n):
    """A steady random number for a block, between -1 and 1."""
    k = 0
    for i, v in enumerate(n):
        k = k + np.asarray(v, np.int64) * (73, 179, 283, 419)[i]
    return dice[(k * 2654435761 >> 7) % 4096]


def tower(p, rings, sides, seed, k):
    """A tower with flat sides. Joints split every side into tall columns, and
    each column of each bed stands a little further out or further back."""
    r = np.array(rings, np.float32)
    level = (starts[k] + starts[k + 1]) / 2 - (p[:, 0] * dip[0] + p[:, 2] * dip[2])
    # The wall steps back from bed to bed. Only the summit is all slopes.
    steep = 0.25 + 0.75 * ramp(16.4, 18.0, p[:, 1])
    y = level + (p[:, 1] - level) * steep
    cx, cz, rx, rz = (np.interp(y, r[:, 0], r[:, j]).astype(np.float32) for j in range(1, 5))
    x, z = p[:, 0] - cx, p[:, 2] - cz
    calm = 1 - 0.3 * ramp(16.4, 18.0, p[:, 1])
    d = np.full(len(p), -9.0, np.float32)
    for j, turn in enumerate(sides):
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        wide = 1.9 + 0.75 * abs(throw(seed, j, 9))
        along = (p[:, 2] * c - p[:, 0] * s) / wide + 3 * throw(seed, j, 4)
        column = np.floor(along)
        out = 0.3 * throw(seed, j, column) + 0.1 * throw(seed, j, column, k + 40)
        d = np.maximum(d, x * c + z * s - np.hypot(rx * c, rz * s) * 0.97 - out * calm)
    return smooth_max(d, p[:, 1] - rings[-1][0], 0.1)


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


# The way every side of the towers faces, in degrees: 0 is east, 90 the visitor.
faces_ = [
    (92, 58, 24, -14, -58, -102, 192, 158, 128),
    (84, 38, -12, -66, -122, 176, 130),
    (98, 52, 4, -48, -104, 200, 148),
    (88, 44, -4, -58, -116, 178, 134),
]


def broad(p):
    k, up = strata(p)
    d = np.full(len(p), 9.0, np.float32)
    for j, rings in enumerate(towers):
        d = smooth_min(d, tower(p, rings, faces_[j], j, k), 0.12)
    # Soft beds have worn back, and the hard ones have a chipped upper edge.
    d = d + np.where(hard[k], 0.05 * ramp(0.86, 1, up), 0.2)
    return d


def fracture(q, e):
    """What frost has done to it, for points near the surface."""
    return e + 0.045 * noise(q, 1.5, 21) + 0.022 * noise(q, 0.45, 9)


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
                # A corbel of the same beds, each course set back below the one above.
                t = floor - 0.5 - y
                step = 0.5 * np.floor(t / 0.5) + 0.25
                side = np.abs(x - at.x * (1 - 0.02 * step)) - 0.8 + 0.07 * step
                front = z - at.z - 0.5 + 0.8 * step
                body = np.maximum(np.maximum(side, front), (side + front + 0.42) * 0.707)
                body = np.maximum(body, np.maximum(at.z - 4.2 - z, np.maximum(y - floor + 0.12, floor - 3.6 - y)))
                d = smooth_min(d, body + 0.03 * noise(p, 0.6, 31), 0.08)
            way = np.maximum(np.abs(x - at.x) - 0.62, np.abs(z - at.z + 1.0) - 1.0)
            d = smooth_min(d, np.maximum(way, np.maximum(y - floor, floor - 0.9 - y)), 0.1)
            return smooth_max(d, -np.maximum(way - 0.05, np.maximum(floor + 0.02 - y, y - at.y - 0.75)), 0.12)

        edit((at.x - 2.4, floor - 4.6, at.z - 4.4), (at.x + 2.4, at.y + 1.1, at.z + 1.5), spur)
    # The court with the gong, and the quay below the kitchen.
    for x0, x1, top, z0, z1 in [(-4.5, 2.95, 0.88, 2.4, 6.75), (4.3, 8.3, 1.08, 1.4, 4.75)]:

        def court(d, p):
            x, y, z = p.T
            slab = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(z0 - z, z - z1))
            k, _ = strata(p)
            block = np.floor(x / 1.7 + z / 1.9)
            slab = slab + 0.16 * throw(7, block, k) + np.where(hard[k], 0, 0.14) + 0.05 * noise(p, 0.5, 42) + 0.1 * (y - top)
            d = smooth_min(d, np.maximum(slab, y - top), 0.1)
            air = np.maximum(slab - 0.4, np.maximum(top + 0.02 - y, y - top - 2.6))
            return smooth_max(d, -np.maximum(air, 3.2 - z), 0.1)

        edit((x0 - 1.6, -2.6, z0 - 1.2), (x1 + 1.6, top + 3.0, z1 + 1.6), court)
    # Every house sits in a cut of its own with a sill of rock below.
    for x0, x1, y0, y1, front, deep in houses.values():

        def sill(d, p):
            x, y, z = p.T
            box = np.maximum(np.maximum(x0 - x, x - x1), np.maximum(front - deep - z, z - front))
            base = np.maximum(box - 0.12 + 0.04 * noise(p, 0.6, 51), np.maximum(y - y0 + 0.04, y0 - 1.4 - y))
            d = smooth_min(d, base, 0.08)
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
    for legs, wide, soft in ((climb, broad_way, 0.1), (sum(ascent, ()), 0.75, 0.1)):
        for k in range(0, len(legs) - 1, 1 if legs is climb else 2):
            a, b = legs[k], legs[k + 1]

            def way(d, p):
                body, air = flight(p, a, b, wide)
                d = smooth_min(d, body + 0.03 * noise(p, 0.6, 61) * (wide > 1), soft)
                return smooth_max(d, -air, 0.07)

            low, high = np.minimum(a, b), np.maximum(a, b)
            edit(low - (1.6, 2.6, 1.6), high + (1.6, 2.6, 1.6), way)
    # A place to rest at every bend, wide enough for a chorten and a lantern.
    for at in climb:

        def rest(d, p):
            x, y, z = p.T
            box = np.maximum(np.abs(x - at[0]) - 1.35, np.abs(z - at[2]) - 1.05)
            low = np.maximum(box + 0.35 * np.floor(np.clip(at[1] - 0.4 - y, 0, None) / 0.5) * 0.5, np.maximum(y - at[1], at[1] - 3.2 - y))
            d = smooth_min(d, low, 0.08)
            return smooth_max(d, -np.maximum(box, np.maximum(at[1] + 0.02 - y, y - at[1] - 2.2)), 0.07)

        edit((at[0] - 2, at[1] - 3.8, at[2] - 1.8), (at[0] + 2, at[1] + 2.6, at[2] + 1.8), rest)

    # The gorge between the mountain and the slender tower, where the water has frozen.
    def gorge(d, p):
        x, y, z = p.T
        k, _ = strata(p)
        cut = np.abs(x - gorge_x - 0.05 * (y - 5)) - 0.62 - 0.05 * np.clip(y, 0, None) + 0.12 * throw(3, k)
        return smooth_max(d, -np.maximum(cut, np.maximum(z - gorge_z, y - 10.4)), 0.08)

    edit((gorge_x - 2.4, -2.6, -8.9), (gorge_x + 2.4, 10.8, gorge_z + 0.6), gorge)
    # Two terraces for the horns and the leopard.
    for cx, cy, cz, r in [(-1.95, 17.75, -0.8, 1.6), (2.55, 18.35, -1.55, 0.85)]:

        def pad(d, p):
            x, y, z = p.T
            u, v = np.abs(x - cx), np.abs(z - cz)
            disc = np.maximum(np.maximum(u, v), (u + v) * 0.74) - r + 0.04 * noise(p, 0.6, 71)
            under = disc + 0.425 * np.floor(np.clip(cy - 0.35 - y, 0, None) / 0.5)
            d = smooth_min(d, np.maximum(under, np.maximum(y - cy, cy - 2.4 - y)), 0.1)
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
    c = Clay((-15.2, -2.6, -9.0), (14.8, 24.4, 7.4), voxel)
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
    tone = np.tile(rows(linear(0x8F8880)), (len(points), 1))

    def lay(colour, w):
        nonlocal tone
        tone = tone + (rows(linear(colour)) - tone) * np.clip(w, 0, 1)[:, None]

    # One calm grey, with every bed a shade of its own, darker where it is soft.
    # The shades run into each other over a hand's breadth, or the seams would look torn.
    s = points @ dip + 0.11 * noise(points, 3.6, 8)
    inner = np.stack([starts[:-1] + 0.1, starts[1:] - 0.1], 1).ravel()
    own = np.interp(s, inner, np.repeat(throw(1, np.arange(len(starts) - 1)), 2))
    soft = np.interp(s, inner, np.repeat(np.where(hard[:-1], 0.0, 1.0), 2))
    lay(0xA99A86, 0.8 * ramp(0.1, 0.9, own))
    lay(0x716F76, 0.75 * ramp(-0.1, -0.9, own))
    lay(0x55535C, 0.75 * soft)
    lay(0xB28E66, 0.4 * ramp(0.35, 0.9, noise(points, 4.2, 81)))
    # Water has drawn a few long dark lines down the walls.
    streak = noise(points * rows((1, 0.05, 1)), 0.6, 83)
    lay(0x3B3940, 0.5 * ramp(0.42, 0.8, streak) * ramp(0.4, 0.1, np.abs(normals[:, 1])))
    h = Model("Mountain")
    h.part("Cliff", points.tolist(), faces, colors=[tuple(t) for t in np.clip(tone, 0, 1).tolist()], smooth=True)
    h.finish()
    # Edges between the faces stay sharp.
    bpy.data.objects["MountainSurface"].data.set_sharp_from_angle(angle=0.62)
