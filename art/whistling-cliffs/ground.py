"""Limestone, coral sand and the sheet of the sea, with their colours.

Red, green and blue hold the pigment and the small shadows. Alpha holds how
much of the sky a point can see, which only the light from the sky may dim.
"""

import numpy as np
import studio
from cliff import crest, sand, shape, shelves, value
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
    # Barnacles, then weed, then the pink crust that lives under water.
    wash = y + 0.13 * cloud(p, 0.5, 50) + 0.05 * cloud(p, 0.16, 51)
    c = mix(c, (0.42, 0.36, 0.24), 0.6 * ramp(0.85, 0.5, wash))
    c = mix(c, (0.80, 0.76, 0.66), 0.8 * bell(wash, 0.42, 0.09))
    c = mix(c, (0.13, 0.15, 0.06), 0.86 * ramp(0.36, 0.2, wash))
    under = mix(np.repeat(np.array([[0.40, 0.37, 0.24]]), len(p), axis=0), (0.62, 0.25, 0.33), ramp(0.0, 0.5, cloud(p, 0.7, 52)))
    c = np.where((wash < 0.02)[:, None], under, c)
    # Edges are rubbed white, hollows keep their dirt.
    f = relief(r, p, n, max(0.16, 1.6 * r.voxel))
    c = mix(c, (0.96, 0.935, 0.88), 0.62 * ramp(0.12, 0.5, f) * ramp(0.5, 0.9, y))
    c = mix(c, c * np.array((0.6, 0.49, 0.4)), 0.95 * ramp(0.04, 0.55, -f))
    return c


def tears(p):
    """Where water gathers and runs: under the ledges and under the cornice."""
    x, y, z = p.T
    out = 0.95 * ramp(-4.4, -0.9, y - crest(x, z)) * ramp(0.2, -0.6, y - crest(x, z))
    for i, (cx, cy, cz) in enumerate(shelves):
        out = np.maximum(out, 0.9 * bell(x, cx, 1.0) * ramp(cy - 2.5, cy - 0.5, y) * ramp(cy + 0.02, cy - 0.12, y))
    return out


def cliff(draft):
    r, whole = rock(draft)
    p, f, n = r.skin(110000 if draft else 430000)
    x, y, z = p.T
    low = sand(x, z)
    keep = ((y > low - 0.3) & (y > -4.4))[f].any(axis=1)
    used, f = trim(p, f, keep)
    p, n = p[used], n[used]
    c = limestone(p, n, r, drips=tears(p))
    # Weed needs the sun. Deep in the cave the rock is clean down to the water.
    dark = np.exp(-(((x[used] + 5.6) / 2.4) ** 2) - ((z[used] + 0.6) / 2.5) ** 2) * ramp(0.75, 0.3, y[used])
    c = mix(c, (0.62, 0.58, 0.52), ramp(0.1, 0.5, dark))
    # Each row of ledges is a hard white bed. Softer rock with colour lies below it.
    bed = y[used] + 0.16 * cloud(p, 2.6, 81) + 0.05 * cloud(p, 0.5, 82)
    for row, tint in ((3.35, (0.80, 0.47, 0.39)), (5.85, (0.82, 0.57, 0.34)), (8.45, (0.80, 0.50, 0.42)), (11.2, (0.83, 0.62, 0.38))):
        w = ramp(row - 1.75, row - 1.25, bed) * ramp(row - 0.22, row - 0.5, bed)
        c = mix(c, tint, w * (0.36 + 0.3 * cloud(p, (1.6, 0.16, 1.6), 83)) * ramp(0.8, 0.4, np.abs(n[:, 1])))
    # Iron has bled out of the walls behind the ledges. A white goat stands out there.
    for i, (cx, cy, cz) in enumerate(shelves):
        q = p + 0.3 * np.stack([cloud(p, 0.8, 84 + k) for k in range(3)], axis=1)
        w = ramp(1.35, 0.7, np.abs(q[:, 0] - cx)) * ramp(0.0, 0.25, q[:, 1] - cy) * ramp(1.95, 1.15, q[:, 1] - cy)
        w = w * ramp(0.75, 0.35, n[:, 1]) * ramp(cz + 0.6, cz - 0.1, z[used])
        c = mix(c, np.array((0.50, 0.27, 0.17)) * (0.85 + 0.5 * cloud(p, (0.25, 2.2, 0.25), 87))[:, None], 0.78 * w)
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
    while count < 74:
        # They follow the cracks in the roof, from which the water drips.
        x = lot.uniform(-7.5, -3.8)
        z = -0.35 * x - 2.9 + lot.integers(0, 5) * 0.72 + lot.normal(0, 0.1)
        d = r.at(np.stack((np.full_like(up, x), up, np.full_like(up, z)), axis=1))
        roof = np.argmax(d < 0)
        # Only where thick rock carries them.
        if d[0] < 0.2 or roof == 0 or up[roof] < 0.95 or d[roof : roof + 22].min() > -0.2:
            continue
        top = up[roof] + 0.1
        rim = 0.2 * np.stack((np.cos(a), np.zeros(n), np.sin(a)), axis=1)
        if r.at(np.array((x, top + 0.05, z), dtype=np.float32) + rim.astype(np.float32)).max() > -0.02:
            continue
        long = min(lot.uniform(0.2, 0.62) + 0.75 * lot.random() ** 4, top - 0.42)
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
        base = count * n * rings
        j, i = np.meshgrid(np.arange(rings - 1), np.arange(n), indexing="ij")
        one, two = base + j * n + i, base + j * n + (i + 1) % n
        faces.append(np.stack((one, two, two + n, one + n), axis=-1).reshape(-1, 4))
        points.append(p)
        colours.append(np.column_stack((c, np.full(len(p), 0.3))))
        count += 1
    sheet("Dripstone", "Chalk", np.concatenate(points), np.concatenate(faces), np.concatenate(colours))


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
    beach(draft)
    sea(draft)
    stacks(draft)
