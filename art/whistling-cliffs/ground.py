"""Limestone, coral sand and the sheet of the sea, with their colours.

Red, green and blue hold the pigment and the small shadows. Alpha holds how
much of the sky a point can see, which only the light from the sky may dim.
"""

import numpy as np
import studio
from cliff import beds, crest, dice, joints, sand, shape, shelves, strata, value, wood
from rock import Rock, bell, egg, meet, ramp
from studio import frame

chalk = np.array((0.86, 0.835, 0.775))
cache = {}


def rock(draft=False):
    """The cliff is carved once and then asked about by everything on it."""
    if "rock" not in cache:
        r = shape(0.13 if draft else 0.075)
        x, y, z = r.axes
        cache["rock"] = r
        ground = sand(x[:, None], z[None, :]).astype(np.float32)[:, None, :]
        # The same block with the beach filled in, for shade and for planting.
        whole = Rock.__new__(Rock)
        whole.low, whole.voxel, whole.axes = r.low, r.voxel, r.axes
        whole.d = np.minimum(r.d, (y[None, :, None] - ground) * 0.8)
        cache["whole"] = whole
    return cache["rock"], cache["whole"]


def cloud(p, size, seed):
    """Value noise in [-1, 1] at scattered points."""
    a = np.random.default_rng(seed).uniform(-1, 1, 32**3).astype(np.float32)
    q = p / np.asarray(size, dtype=np.float32) + 100.37
    i = np.floor(q).astype(np.int64)
    f = (q - i).astype(np.float32)
    f = f * f * (3 - 2 * f)
    out = 0
    for k in range(8):
        o = np.array((k & 1, k >> 1 & 1, k >> 2 & 1))
        j = (i + o) % 32
        w = np.prod(np.where(o, f, 1 - f), axis=1)
        out = out + w * a[(j[:, 0] * 32 + j[:, 1]) * 32 + j[:, 2]]
    return out


def mix(a, b, f):
    f = np.clip(f, 0, 1)[:, None]
    return a * (1 - f) + np.asarray(b) * f


def sheet(name, mat, points, faces, colours, normals=None, at=(0, 0, 0), parent=None):
    """One smooth skin with four painted channels."""
    import bpy

    root = parent or frame(name, at)
    flip = lambda a: np.stack((a[:, 0], -a[:, 2], a[:, 1]), axis=1)
    mesh = bpy.data.meshes.new(name + "Geometry")
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", flip(points).astype(np.float32).ravel())
    mesh.loops.add(faces.size)
    mesh.loops.foreach_set("vertex_index", faces.astype(np.int32).ravel())
    k = faces.shape[1]
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set("loop_start", np.arange(0, faces.size, k, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    mesh.materials.append(studio.materials[mat])
    mesh.update(calc_edges=True)
    mesh.validate()
    tint = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    tint.data.foreach_set("color", np.clip(colours, 0, 1).astype(np.float32).ravel())
    mesh.color_attributes.active_color = tint
    if normals is not None:
        mesh.normals_split_custom_set_from_vertices(flip(normals).astype(np.float32).tolist())
    obj = bpy.data.objects.new(name + "Surface", mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    return root


def trim(points, faces, keep):
    """Drop faces nobody can see, and the points only they used."""
    faces = faces[keep]
    used = np.zeros(len(points), dtype=bool)
    used[faces] = True
    index = np.cumsum(used) - 1
    return used, index[faces]


def relief(r, p, n, h):
    """How far a point stands out of its surroundings (1) or lies in a hollow (-1)."""
    out = np.clip(1 - r.at(p + n * h) / h, 0, 1)
    into = np.clip(1 + r.at(p - n * h) / h, 0, 1)
    return into - out


def limestone(p, n, r, base=chalk, sea=0.0, drips=None, seed=0):
    """Colours of washed limestone: pale beds, dark tears, a green foot."""
    y = p[:, 1] - sea
    bed = p[:, 1] + 0.32 * cloud(p, 4.6, 21) + 0.045 * p[:, 0]
    lines = np.random.default_rng(9 + seed).uniform(0, 1, (160, 2))
    k = np.arange(160) * 0.31 - 8
    apricot, coral = (np.interp(bed, k, lines[:, i]) for i in range(2))
    c = np.repeat(np.asarray(base)[None], len(p), axis=0)
    c = mix(c, (0.80, 0.63, 0.44), 0.42 * ramp(0.55, 1, apricot) * (0.7 + 0.5 * cloud(p, 1.4, 41)))
    c = mix(c, (0.83, 0.49, 0.41), 0.4 * ramp(0.66, 1, coral) * (0.6 + 0.6 * cloud(p, 2.1, 42)))
    c = c * (1 + 0.07 * cloud(p, 0.55, 43) + 0.05 * cloud(p, 0.22, 44))[:, None]
    up = n[:, 1]
    # Dust and thin soil on whatever lies flat.
    c = mix(c, (0.75, 0.62, 0.45), 0.5 * ramp(0.72, 0.96, up) * ramp(0.7, 1.5, y))
    # Rain leaves dark tears of lichen below every edge.
    if drips is not None:
        tears = 1.0 * cloud(p, (0.2, 4.4, 0.2), 45) + 0.6 * cloud(p, (0.09, 2.4, 0.09), 46) + 0.4 * cloud(p, 1.6, 47)
        ink = ramp(0.1, 0.66, tears + 0.6 * drips - 0.36) * ramp(0.75, 0.3, np.abs(up)) * ramp(0.05, 0.3, drips)
        c = mix(c, (0.135, 0.135, 0.15), 0.78 * ink)
    # Orange lichen likes the bright shoulders above the spray.
    gold = ramp(0.52, 0.8, cloud(p, 0.34, 48) + 0.45 * cloud(p, 2.2, 49)) * ramp(0.2, 0.7, up) * ramp(0.9, 1.6, y)
    c = mix(c, (0.83, 0.36, 0.06), 0.75 * gold)
    c = shore(c, p, y)
    # Edges are rubbed white, hollows keep their dirt.
    f = relief(r, p, n, max(0.16, 1.6 * r.voxel))
    c = mix(c, (0.96, 0.935, 0.88), 0.62 * ramp(0.12, 0.5, f) * ramp(0.5, 0.9, y))
    c = mix(c, c * np.array((0.6, 0.49, 0.4)), 0.95 * ramp(0.04, 0.55, -f))
    return c


# From the sea to the top: what each kind of bed is made of.
stone = np.array([(0.90, 0.87, 0.80), (0.83, 0.70, 0.51), (0.76, 0.52, 0.29), (0.70, 0.70, 0.67), (0.86, 0.80, 0.70)])


def paint(p, n, r):
    """Limestone in beds of different colour, with rust, lichen and weed on it."""
    x, y, z = p.T
    up, side = n[:, 1], np.abs(n[:, 1])
    s = strata(x, y) + 0.035 * cloud(p, 0.9, 41)
    bed = np.clip(np.searchsorted(beds, s, side="right") - 1, 0, len(beds) - 2)
    kind = np.searchsorted((0.42, 0.62, 0.74, 0.86), dice(bed, 61))
    c = stone[kind] * (0.94 + 0.1 * dice(bed, 63))[:, None]
    # Thin lines within a bed, and blocks that have kept a tone of their own.
    fine = np.interp(s, np.arange(-8, 18, 0.045), np.random.default_rng(6).uniform(-1, 1, len(np.arange(-8, 18, 0.045))))
    c = c * (1 + ramp(0.7, 0.4, side) * (0.045 * fine) + 0.05 * cloud(p, (1.6, 0.5, 1.6), 43))[:, None]
    wall = ramp(0.72, 0.4, side)
    above = ramp(0.9, 1.6, y)
    # The cliff is chalky where the sun bleaches it and golden where it is young.
    c = mix(c, (0.80, 0.55, 0.30), 0.55 * wall * above * ramp(0.15, 0.75, cloud(p, (2.4, 1.1, 2.4), 45)))

    # Behind each ledge lies young rock: ochre and iron, much darker than its floor.
    lost, floor, under = (np.zeros(len(p)) for _ in range(3))
    for i, (cx, cy, cz) in enumerate(shelves):
        near = ramp(1.42, 1.18, np.abs(x - cx + 0.07 * cloud(p, 0.5, 71)))
        high = y - cy
        lost = np.maximum(lost, near * ramp(-0.01, 0.05, high) * ramp(1.95, 1.7, high) * ramp(cz + 0.35, cz - 0.1, z) * ramp(0.8, 0.45, up))
        floor = np.maximum(floor, near * ramp(0.12, 0.05, np.abs(high)) * ramp(0.6, 0.85, up) * ramp(cz - 1.0, cz - 0.7, z))
        # Rust runs out below the lip and down the face.
        fall = ramp(-0.12, -0.3, high) * ramp(-1.75, -0.5, high)
        under = np.maximum(under, ramp(1.35, 1.0, np.abs(x - cx)) * fall * ramp(cz - 1.3, cz - 0.9, z))
    run = 0.9 * cloud(p, (0.15, 3.4, 0.3), 46) + 0.6 * cloud(p, (0.33, 5, 0.5), 47)
    ochre = mix(np.repeat(np.array([[0.50, 0.30, 0.17]]), len(p), axis=0), (0.33, 0.165, 0.10), ramp(-0.2, 0.7, run))
    ochre = mix(ochre, (0.58, 0.40, 0.24), ramp(0.3, 0.9, cloud(p, (1.1, 0.3, 1.1), 48)))
    # The highest ledge in the west lies deep in the shade. Its wall is paler, or
    # nobody would find a black goat there.
    ochre = ochre * (1 + 0.95 * ramp(joints[1], joints[1] - 0.3, x) * ramp(8.4, 8.8, y))[:, None]
    c = mix(c, ochre, 0.94 * lost)
    c = mix(c, (0.63, 0.31, 0.12), 0.85 * under * wall * ramp(-0.35, 0.55, run))
    c = mix(c, (0.40, 0.17, 0.075), 0.7 * under * wall * ramp(0.35, 0.9, run))
    c = mix(c, np.array((0.70, 0.575, 0.41)) * (1 + 0.12 * cloud(p, 0.35, 55))[:, None], 0.92 * floor)
    # The sun stands high. What lies flat is dusty and kept a tone darker, or it
    # would look like snow.
    c = mix(c, np.array((0.66, 0.55, 0.40)) * (1 + 0.1 * cloud(p, 0.5, 56))[:, None], 0.8 * ramp(0.35, 0.8, up) * above * (1 - floor))
    # Black lichen follows the water that comes down from the top.
    edge = ramp(-5.5, -0.6, y - crest(x, z))
    ink = 1.0 * cloud(p, (0.17, 4.4, 0.3), 49) + 0.7 * cloud(p, (0.42, 6, 0.6), 50) + 0.5 * cloud(p, 2.2, 51)
    c = mix(c, (0.13, 0.135, 0.15), 0.84 * wall * above * (1 - 0.8 * lost) * ramp(0.42, 0.85, ink + 0.5 * edge - 0.1))
    # The top is old and grey. Orange lichen likes its shoulders.
    c = mix(c, (0.50, 0.475, 0.42), 0.6 * ramp(0.45, 0.85, up) * ramp(9.6, 10.4, y) * (1 - floor))
    gold = ramp(0.55, 0.8, cloud(p, 0.3, 52) + 0.5 * cloud(p, 2.0, 53)) * ramp(0.1, 0.6, up) * above * (1 - 0.7 * floor)
    c = mix(c, (0.84, 0.40, 0.05), 0.8 * gold)
    # Broken edges are fresh and white, corners keep their dirt.
    f = relief(r, p, n, max(0.15, 1.6 * r.voxel))
    c = mix(c, (0.95, 0.90, 0.80), 0.3 * ramp(0.2, 0.6, f) * above * (1 - 0.6 * lost) * ramp(0.75, 0.35, up))
    c = mix(c, c * np.array((0.5, 0.42, 0.37)), 0.9 * ramp(0.05, 0.5, -f) * (1 - 0.5 * floor))
    return shore(c, p, y)


def shore(c, p, y):
    """Barnacles, then weed, then the pink crust that lives under water."""
    wash = y + 0.13 * cloud(p, 0.5, 50) + 0.05 * cloud(p, 0.16, 51)
    c = mix(c, (0.42, 0.36, 0.24), 0.6 * ramp(0.85, 0.5, wash))
    c = mix(c, (0.80, 0.76, 0.66), 0.8 * bell(wash, 0.42, 0.09))
    c = mix(c, (0.13, 0.15, 0.06), 0.86 * ramp(0.36, 0.2, wash))
    crust = mix(np.repeat(np.array([[0.40, 0.37, 0.24]]), len(p), axis=0), (0.62, 0.25, 0.33), ramp(0.0, 0.5, cloud(p, 0.7, 52)))
    return np.where((wash < 0.02)[:, None], crust, c)


def cliff(draft):
    r, whole = rock(draft)
    p, f, n = r.skin(130000 if draft else 500000)
    x, y, z = p.T
    low = sand(x, z)
    keep = ((y > low - 0.3) & (y > -4.4))[f].any(axis=1)
    used, f = trim(p, f, keep)
    p, n = p[used], n[used]
    c = paint(p, n, r)
    # Weed needs the sun. Deep in the cave the rock is clean down to the water.
    dark = np.exp(-(((x[used] + 5.6) / 2.4) ** 2) - ((z[used] + 0.6) / 2.5) ** 2) * ramp(0.75, 0.3, y[used])
    c = mix(c, (0.62, 0.58, 0.52), ramp(0.1, 0.5, dark))
    small = whole.sky(p, n, 0.62, 16, 5)
    big = whole.sky(p, n, 5.5, 26, 8)
    c = c * (0.42 + 0.58 * ramp(0.2, 0.95, small))[:, None]
    sheet("Cliff", "Chalk", p, f, np.column_stack((c, big)), n)


def dripstone():
    """Thin stones that hang from the roof of the sea cave, and a few that meet the water."""
    r, _ = rock()
    lot = np.random.default_rng(23)
    up = np.arange(0.35, 3.4, 0.02, dtype=np.float32)
    n, rings = 16, 26
    a = np.arange(n) * 2 * np.pi / n
    points, colours, faces, count = [], [], [], 0
    while count < 54:
        # They follow the cracks in the roof, from which the water drips.
        x = lot.uniform(-7.5, -3.8)
        z = -0.35 * x - 5.0 + lot.integers(0, 8) * 0.72 + lot.normal(0, 0.1)
        d = r.at(np.stack((np.full_like(up, x), up, np.full_like(up, z)), axis=1))
        roof = np.argmax(d < 0)
        # None hangs before the old painting or among the bats.
        if -7.2 < x < -4.3 and z < 0.7:
            continue
        # Only where thick rock carries them.
        if d[0] < 0.2 or roof == 0 or up[roof] < 0.95 or d[roof : roof + 22].min() > -0.2:
            continue
        around = np.arange(12) * np.pi / 6
        ring = np.stack((x + 0.2 * np.cos(around), np.full(12, up[roof] + 0.16), z + 0.2 * np.sin(around)), axis=1)
        if r.at(ring).max() > -0.03:
            continue
        top = up[roof] + 0.05
        long = min(lot.uniform(0.2, 0.62) + 0.75 * lot.random() ** 4, top - 0.42)
        if -7.3 < x < -4.2:
            # At the mouth they stay short, so that one can look in.
            long *= 0.36
        thick = 0.035 + 0.085 * long + lot.uniform(0, 0.02)
        t = np.linspace(0, 1, rings)
        phase = lot.uniform(0, 6)
        width = thick * ((1 - t) ** 0.75 * (1 + 1.5 * np.exp(-9 * t)) + 0.13 * (1 - t**8))
        width *= 1 + 0.11 * np.sin(31 * t * long + phase) + 0.06 * np.sin(67 * t * long + 2 * phase)
        width[-1] = 0.0008
        flutes = 1 + 0.13 * np.sin(3 * a[None] + phase + 2 * t[:, None]) + 0.06 * np.sin(7 * a[None] + phase)
        w = width[:, None] * flutes
        sway = 0.03 * long * np.sin(3 * t + phase)[:, None]
        y = np.repeat((top - t * long)[:, None], n, axis=1)
        p = np.stack((x + sway + w * np.cos(a), y, z + w * np.sin(a)), axis=-1).reshape(-1, 3)
        wet = np.repeat(0.5 + 0.5 * np.sin(13 * t * long + phase), n)[:, None]
        c = np.array((0.86, 0.79, 0.67)) * (1 - 0.34 * wet) + np.array((0.62, 0.36, 0.2)) * 0.34 * wet
        c = c * np.repeat(0.55 + 0.45 * np.clip(t * 5, 0, 1), n)[:, None]
        # Each stone spreads out along the roof it hangs from.
        q = p.reshape(rings, n, 3)
        col = np.repeat(q[0][:, None], 60, axis=1).astype(np.float32)
        col[:, :, 1] = top - 0.35 + 0.02 * np.arange(60)
        touch = col[np.arange(n), np.argmax(r.at(col) < -0.03, axis=1), 1]
        q[:, :, 1] += (touch - top)[None] * np.clip(1 - t * 3.2, 0, 1)[:, None] ** 1.4
        base = count * n * rings
        j, i = np.meshgrid(np.arange(rings - 1), np.arange(n), indexing="ij")
        one, two = base + j * n + i, base + j * n + (i + 1) % n
        faces.append(np.stack((one, two, two + n, one + n), axis=-1).reshape(-1, 4))
        points.append(p)
        colours.append(np.column_stack((c, np.full(len(p), 0.3))))
        count += 1
    sheet("Dripstone", "Chalk", np.concatenate(points), np.concatenate(faces), np.concatenate(colours))


def knives(draft):
    """Rain dissolves bare limestone into blades. They crowd the clifftop, all combed one way."""
    _, whole = rock(draft)
    lot = np.random.default_rng(8)
    m, points, colours, faces, normals, count = 11, [], [], [], [], 0
    levels_ = np.array((0.0, 0.34, 0.68, 0.9, 1.0))
    for _ in range(2600):
        if count >= (110 if draft else 250):
            break
        x, z = lot.uniform(-12.3, 6.6), lot.uniform(-5.6, 0.4)
        field = value(np.array((x, z)), 1.5, 91) + 0.4 * value(np.array((x, z)), 0.6, 92)
        if field < 0.3 + 0.35 * lot.random() or min(np.hypot(x - q[0], z - q[1]) - 0.5 * q[3] for q in wood) < 0.12:
            continue
        y = whole.ground(x, z, 15.2)
        if y is None or y < 9.7 or (x < -4.4 and z > -0.9):
            continue
        # Only on broad ground, never on a sill or at the brink.
        around = [whole.ground(x + a, z + b, 15.2) or 0 for a, b in ((0.45, 0), (-0.45, 0), (0, 0.5), (0, -0.5))]
        if max(around) - min(around) > 0.55 or min(around) < y - 0.4:
            continue
        # Low at the brow and high in the middle of the field.
        high = (0.1 + 0.62 * max(field - 0.12, 0.05) * lot.uniform(0.35, 1.3)) * (0.7 if x < -9.5 else 1) * float(ramp(0.9, -1.2, z) * 0.6 + 0.4)
        long, thick = high * lot.uniform(0.7, 1.5) + 0.12, 0.035 + 0.11 * high
        turn = -0.32 + 0.17 * lot.normal()
        u = np.linspace(-1, 1, m)
        teeth = np.interp(u, np.sort(lot.uniform(-1, 1, 5)), lot.uniform(0.45, 1, 5))
        crest_ = (1 - np.abs(u - lot.uniform(-0.3, 0.3)) ** 1.8 * 0.8) * teeth * (0.86 + 0.14 * (np.arange(m) % 2))
        crest_[[0, -1]] = 0.06
        lean = lot.normal(0, 0.1, 2) + (0.12, 0)
        out = np.sqrt(np.clip(1 - u**2, 0, 1)) * (0.72 + 0.28 * (np.arange(m) % 2)) + 0.03
        shell = []
        for side in (1, -1):
            for v in levels_:
                h = v * high * crest_ - 0.22 * (1 - v)
                w = side * thick * out * (1 - v) ** 0.72
                a = u * long * (1 - 0.35 * v)
                shell.append(np.stack((a + lean[0] * v * high, h, w + lean[1] * v * high), axis=1))
        q = np.array(shell).reshape(2, len(levels_), m, 3)
        c, s_ = np.cos(turn), np.sin(turn)
        q = np.stack((q[..., 0] * c + q[..., 2] * s_ + x, q[..., 1] + y, -q[..., 0] * s_ + q[..., 2] * c + z), axis=-1)
        for side in range(2):
            j, i = np.meshgrid(np.arange(len(levels_) - 1), np.arange(m - 1), indexing="ij")
            grid = np.arange(len(levels_) * m).reshape(len(levels_), m)
            quad = np.stack((grid[j, i], grid[j, i + 1], grid[j + 1, i + 1], grid[j + 1, i]), axis=-1).reshape(-1, 4)
            if side:
                quad = quad[:, ::-1]
            p = q[side].reshape(-1, 3)
            # Broad facets, sharp where the two sides meet.
            across = np.gradient(q[side], axis=1), np.gradient(q[side], axis=0)
            n = np.cross(across[0], across[1]).reshape(-1, 3) * (-1 if side else 1)
            n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            v = np.repeat(levels_, m)
            t = np.array((0.60, 0.55, 0.46)) * (1 - v[:, None]) + np.array((0.88, 0.85, 0.78)) * v[:, None]
            t = t * (0.78 + 0.3 * np.tile(np.arange(m) % 2, len(levels_)))[:, None]
            faces.append(quad + sum(len(k) for k in points))
            points.append(p)
            normals.append(n)
            colours.append(np.column_stack((t * (0.55 + 0.45 * v[:, None] ** 0.7), 0.55 + 0.45 * v)))
        count += 1
    print("Knives:", count)
    sheet("Knives", "Chalk", np.concatenate(points), np.concatenate(faces), np.concatenate(colours), np.concatenate(normals))


def lattice(xs, zs):
    x, z = np.meshgrid(xs, zs, indexing="ij")
    i = np.arange(x.size).reshape(x.shape)
    quads = np.stack((i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]), axis=-1).reshape(-1, 4)
    return x.ravel(), z.ravel(), quads


def grade(low, high, step, far, growth=1.22):
    """Even steps between low and high, then ever longer ones out to far."""
    line = list(np.arange(low, high + step / 2, step))
    s = step
    while line[-1] < far:
        s *= growth
        line.append(line[-1] + s)
    s = step
    while line[0] > -far:
        s *= growth
        line.insert(0, line[0] - s)
    return np.array(line)


def beach(draft):
    r, whole = rock(draft)
    step = 0.2 if draft else 0.115
    x, z, quads = lattice(grade(-17, 14, step, 27), grade(-9, 11.5, step, 24))
    flat = np.stack((x, z), axis=1)
    y = sand(x, z)
    p3 = np.stack((x, y, z), axis=1)
    wet = ramp(0.0, -0.4, y)
    # Heads of coral and stone on the sea floor.
    bumps = ramp(0.35, 0.85, value(flat, 0.9, 61)) * ramp(-0.05, 0.5, value(flat, 3.4, 62))
    meadow = ramp(0.08, 0.34, value(flat, 3.1, 63) + 0.35 * value(flat, 0.7, 64) + 0.16 * value(flat, 0.3, 65)) * ramp(-0.85, -1.35, y)
    y = y + 0.34 * bumps * wet + 0.1 * meadow * (0.5 + value(flat, 0.2, 66))
    # Feet and hooves leave the dry sand uneven. The last wave smooths it.
    dry = ramp(0.16, 0.42, y)
    y = y + 0.035 * dry * value(flat, 0.42, 67) + 0.016 * dry * value(flat, 0.24, 68)
    p = np.stack((x, y, z), axis=1)
    e = 0.06
    h = lambda dx, dz: sand(x + dx, z + dz)
    n = np.stack((h(-e, 0) - h(e, 0), np.full_like(x, 2 * e), h(0, -e) - h(0, e)), axis=1)
    rough = y - sand(x, z)
    size = (len(np.unique(x)), len(np.unique(z)))
    gx, gz = np.gradient(rough.reshape(size), x.reshape(size)[:, 0], z.reshape(size)[0])
    n = n / (2 * e)
    n[:, 0] -= gx.ravel()
    n[:, 2] -= gz.ravel()
    n /= np.linalg.norm(n, axis=1, keepdims=True)

    c = np.repeat(np.array([[0.90, 0.77, 0.63]]), len(p), axis=0)
    c = mix(c, (0.88, 0.60, 0.52), 0.32 * ramp(-0.1, 0.8, value(flat, 1.7, 69)))
    c = c * (1 + 0.06 * value(flat, 0.5, 70) + 0.05 * value(flat, 0.17, 71))[:, None]
    # The little beach in the cave is paler, combed by the drip from the roof.
    c = mix(c, (0.97, 0.84, 0.66), ramp(-0.9, -1.5, z) * ramp(3.0, 2.4, np.abs(x + 5.7)) * ramp(-0.2, 0.1, y))
    # Damp up to the reach of the last waves, with a line of shell grit.
    edge = y + 0.035 * value(flat, 1.3, 72)
    c = mix(c, c * np.array((0.66, 0.58, 0.5)), ramp(0.17, 0.07, edge))
    c = mix(c, (0.93, 0.84, 0.74), 0.8 * bell(edge, 0.205, 0.022) * ramp(-0.3, 0.3, value(flat, 0.3, 73)))
    c = mix(c, (0.92, 0.87, 0.74), ramp(0.0, -0.5, y))
    c = mix(c, np.where((value(flat, 0.5, 74) > 0)[:, None], (0.55, 0.25, 0.27), (0.42, 0.38, 0.22)), 0.85 * ramp(0.25, 0.6, bumps) * wet)
    c = mix(c, (0.055, 0.105, 0.045), 0.9 * meadow)
    inside = (np.abs(x + 1.9) < 15.3) & (np.abs(z + 0.9) < 9.1)
    small, big = np.ones(len(p)), np.ones(len(p))
    q = np.nonzero(inside)[0]
    up = np.repeat(np.array([[0, 1, 0]], dtype=np.float32), len(q), axis=0)
    at = p[q].astype(np.float32) + (0, 0.12, 0)
    small[q] = r.sky(at, up, 0.9, 16, 5)
    big[q] = r.sky(at, up, 6.5, 26, 8)
    c = c * (0.45 + 0.55 * ramp(0.15, 0.95, small))[:, None]
    # Nothing is drawn below the massif.
    buried = np.zeros(len(p), dtype=bool)
    buried[q] = (r.at(p[q]) < -0.45) & (r.at(p[q] + (0, 0.5, 0)) < -0.3)
    used, f = trim(p, quads, ~buried[quads].all(axis=1))
    sheet("Beach", "Sand", p[used], f, np.column_stack((c, big))[used], n[used])


def sea(draft):
    """Red: distance to the shore. Green: depth. Blue: open sky above."""
    r, whole = rock(draft)
    step = 0.24 if draft else 0.15
    x, z, quads = lattice(grade(-18, 14, step, 125, 1.3), grade(-9.5, 12, step, 125, 1.3))
    p = np.stack((x, np.zeros_like(x), z), axis=1).astype(np.float32)
    h = sand(x, z)
    e = 0.12
    fall = np.hypot(sand(x + e, z) - sand(x - e, z), sand(x, z + e) - sand(x, z - e)) / (2 * e)
    shore = np.where(h < 0, -h / np.maximum(fall, 0.25), 0)
    inside = (np.abs(x + 1.9) < 15.3) & (np.abs(z + 0.9) < 9.1)
    near = np.full(len(p), 9.0)
    near[inside] = r.at(p[inside] + (0, 0.06, 0))
    shore = np.minimum(shore, np.maximum(near, 0))
    depth = np.maximum(-h, 0)
    open_ = np.ones(len(p))
    q = np.nonzero(inside)[0]
    up = np.repeat(np.array([[0, 1, 0]], dtype=np.float32), len(q), axis=0)
    open_[q] = r.sky(p[q] + np.float32((0, 0.05, 0)), up, 6.5, 24, 8)
    c = np.stack((shore / 3, depth / 9, open_, np.ones(len(p))), axis=1)
    hidden = (near < -0.4) | (h > 0.35)
    used, f = trim(p, quads, ~hidden[quads].all(axis=1))
    up = np.repeat(np.array([[0.0, 1.0, 0.0]]), len(p), axis=0)
    # Positions share one scale in the packed file. A sheet of this size would
    # leave too little precision for the eye of a goat, so it is packed small.
    sheet("Sea", "Water", p[used] / 8, f, c[used], up[used]).scale = (8, 8, 8)


def stacks(draft):
    """Two far relatives of the island for the horizon."""
    for k in range(2):
        r = Rock((-4.2, -1.5, -2.6), (4.2, 6.4, 2.6), 0.16)
        r.warp([(2.2, 0.5, 71 + k), (0.8, 0.16, 73 + k)])
        if k:
            r.add(lambda p: egg(p, (-1.4, 0.4, 0), (1.3, 4.6, 1.1)))
            r.add(lambda p: egg(p, (1.3, -0.2, 0.2), (0.9, 2.6, 0.9)), 0.4)
        else:
            r.add(lambda p: meet(egg(p, (0, 0, 0), (3.5, 4.4, 1.8)), p[1] - 2.3 - 0.2 * p[0], 0.4))
            r.cut(lambda p: egg(p, (-1.7, 0, 0), (0.7, 1.6, 4)), 0.3)
        r.d += 0.2 * r.noise((0.5, 5, 0.5), 75 + k) + 0.1 * r.noise((3, 0.3, 3), 77 + k)
        p, f, n = r.skin(5200)
        keep = (p[:, 1] > -0.7)[f].any(axis=1)
        used, f = trim(p, f, keep)
        p, n = p[used], n[used]
        c = limestone(p, n, r)
        sheet(f"Stack{k}", "Chalk", p, f, np.column_stack((c, np.full(len(p), 0.85))), n)


draft = False


def build():
    cliff(draft)
    dripstone()
    knives(draft)
    beach(draft)
    sea(draft)
    stacks(draft)
