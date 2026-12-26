"""A sleeping figure in marble, one arm over the head, wrapped in heavy folds.

Three lumps of clay: one for the body and its cloth, a finer one for the arms
and the finest for the head. Every fold starts where something pulls at the
cloth, the raised knee, the girdle or an elbow, and ends where it comes to rest.
The low sun does the rest.
"""

import numpy as np
from math import cos, pi, sin
from gates import around, cornice
from mason import *
from sculpt import Clay, bell, ramp, rows


def skin_of(clay, triangles, paint="marble", value=0.55, smooth=1):
    p, f, n = clay.skin(triangles, smooth)
    tri = np.array([t[:3] for t in f] + [(t[0], t[2], t[3]) for t in f if len(t) == 4])
    s = Shape(p, n, tri, paint, value)
    return s


def ridged(x):
    """Rounded ridges with narrow valleys between them, like cloth that hangs.
    The valleys keep a small radius, or the clay cannot hold their line."""
    return (np.sqrt(np.sin(x) ** 2 + 0.035) - 0.187) / 0.83


def clay_noise(p, size, seed):
    shape = p.shape[:-1]
    return noise(p.reshape(-1, 3), size, seed).reshape(shape)


def around_axis(p, a, b):
    """Share along a line, angle about it and distance from it."""
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    d = b - a
    l = np.linalg.norm(d)
    d = d / l
    q = p - a
    t = q @ d
    side = unit(np.cross(d, (0, 1, 0)))
    up = np.cross(side, d)
    return t / l, np.arctan2(q @ side, q @ up), np.hypot(q @ side, q @ up)


def fold(c, path, r, soft=0.03):
    """Lay one roll of cloth along a path."""
    path, r = np.asarray(path, dtype=np.float32), np.asarray(r, dtype=np.float32)
    pad = float(r.max()) + soft * 1.6 + 2 * c.voxel
    low = np.maximum(0, np.floor((path.min(0) - pad - c.low) / c.voxel)).astype(int)
    high = np.minimum(c.d.shape, np.ceil((path.max(0) + pad - c.low) / c.voxel)).astype(int)
    if (high <= low).any():
        return
    box = tuple(slice(a, b) for a, b in zip(low, high))
    p, d = c.p[box], c.d[box]
    best = np.full(d.shape, 9.0, dtype=np.float32)
    for a, b, ra, rb in zip(path, path[1:], r, r[1:]):
        e = b - a
        t = np.clip((p - a) @ e / max(1e-9, e @ e), 0, 1)
        best = np.minimum(best, np.linalg.norm(p - a - t[..., None] * e, axis=-1) - ra - (rb - ra) * t)
    h = np.maximum(soft - np.abs(d - best), 0) / soft
    c.d[box] = np.minimum(d, best) - h * h * soft / 4


def touch(c, start, way, far=0.75):
    """Where a line that comes from outside meets the clay."""
    way = unit(way)
    s = np.linspace(far, 0, 260)
    p = np.asarray(start, dtype=float) + way * s[:, None]
    inside = c.sample(p) < 0
    return p[np.argmax(inside)] if inside.any() else p[-1]


def body():
    c = Clay((-1.12, -0.03, -0.5), (1.32, 0.9, 0.56), 0.0066)
    # A bed of rock under a heavy cloth. It rises towards the shoulders and
    # carries the whole back.
    c.press((0.05, 0.02, 0.0), (1.16, 0.09, 0.43), soft=0.02)
    c.press((-0.78, 0.12, 0.02), (0.3, 0.3, 0.36), soft=0.1)
    c.press((-0.8, 0.3, -0.06), (0.2, 0.17, 0.26), soft=0.12)
    c.press((-0.42, 0.2, -0.05), (0.36, 0.22, 0.31), soft=0.12)
    c.press((-0.12, 0.12, 0.0), (0.4, 0.16, 0.34), soft=0.12)
    # Trunk, half turned to the viewer.
    c.press((0.06, 0.29, 0.0), (0.21, 0.19, 0.19), soft=0.05)
    c.press((-0.2, 0.41, 0.02), (0.16, 0.135, 0.14), soft=0.09)
    c.press((-0.4, 0.545, 0.03), (0.155, 0.165, 0.165), soft=0.08)
    c.press((-0.385, 0.56, 0.155), (0.064, 0.066, 0.055), soft=0.06)
    c.press((-0.32, 0.49, 0.165), (0.064, 0.064, 0.05), soft=0.06)
    c.press((-0.49, 0.67, -0.12), (-0.47, 0.67, 0.17), 0.075, 0.072, soft=0.06)
    c.press((-0.5, 0.69, 0.03), (-0.6, 0.8, 0.06), 0.06, 0.055, soft=0.04)
    # Thighs and shins, one knee drawn up over the other leg.
    c.press((0.08, 0.31, 0.09), (0.56, 0.44, 0.17), 0.137, 0.09, soft=0.06)
    c.press((0.56, 0.44, 0.17), (0.98, 0.19, 0.13), 0.086, 0.05, soft=0.04)
    c.press((0.08, 0.24, -0.07), (0.62, 0.25, 0.01), 0.135, 0.095, soft=0.06)
    c.press((0.62, 0.25, 0.01), (1.08, 0.15, 0.0), 0.09, 0.052, soft=0.04)
    # The cloth spans the hollows between the legs and falls to the couch.
    c.press((0.3, 0.2, 0.12), (0.86, 0.15, 0.12), 0.165, 0.105, soft=0.12)
    c.press((0.2, 0.12, 0.24), (0.94, 0.08, 0.24), 0.1, 0.065, soft=0.1)
    c.press((-0.1, 0.14, 0.22), (0.3, 0.12, 0.27), 0.11, 0.09, soft=0.1)
    base = c.d.copy()
    x, y, z = c.p[..., 0], c.p[..., 1], c.p[..., 2]
    wobble = clay_noise(c.p, 0.24, 4)

    def chance(k, seed):
        """A number of its own for every fold."""
        v = np.sin(np.floor(k) * 12.9898 + seed * 78.233) * 43758.5453
        return v - np.floor(v)

    def ridge(k, sharp=1.0, lean=0.16):
        """Folds from a running count. One flank is steeper than the other."""
        u = k - np.floor(k)
        return (0.5 - 0.5 * np.cos(2 * pi * (u + lean * np.sin(2 * pi * u) / (2 * pi) * 2))) ** sharp

    # The lap. "t" runs from the hip to the ankles, "v" from the top down over
    # the front. All tension comes from the raised knee, so that is where the
    # folds start. They open like a fan and grow on their way to the couch.
    t, a, r = around_axis(c.p, (0.0, 0.27, 0.03), (1.05, 0.14, 0.07))
    v = a * 0.17
    lap = ramp(-0.06, 0.08, t) * (1 - ramp(0.95, 1.03, t)) * ramp(0.02, 0.1, r)
    du, dv = (t - 0.53) * 1.06, np.abs(v - 0.045)
    far = np.hypot(du, dv)
    fan = np.arctan2(dv, du) / pi * 17 + 0.35 * wobble + np.where(v < 0.045, 40, 0)
    begin = 0.03 + 0.13 * chance(fan, 1)
    pull = ridge(fan, 1.15) * (0.5 + 0.7 * chance(fan, 2)) * ramp(begin, begin + 0.16, far) * (0.026 + 0.03 * ramp(0.12, 0.42, far))
    # From hip to knee the cloth hangs in arcs.
    sag = 1 - ((t - 0.27) / 0.27) ** 2
    arc = (v - 0.085 * np.maximum(sag, 0) + 0.02 * wobble) / 0.047 + 60
    hang = ridge(arc, 1.3) * (0.5 + 0.6 * chance(arc, 3)) * 0.021 * ramp(0.0, 0.5, sag) * ramp(-0.03, 0.05, v) * (1 - ramp(0.16, 0.25, v))
    c.d = c.d - lap * np.maximum(pull, hang) + 0.016 * lap

    # Fine pleats over the breast, gathered into a girdle.
    t2, a2, r2 = around_axis(c.p, (0.0, 0.3, 0.02), (-0.5, 0.685, 0.04))
    chest = ramp(0.02, 0.16, t2) * (1 - ramp(0.9, 1.02, t2)) * (x > -0.6) * ramp(0.03, 0.1, r2)
    pleat = a2 * 5.2 + 0.5 * wobble + 0.9 * np.sin(4 * t2) + 30
    tight = 1 - 0.75 * bell(t2, 0.47, 0.07)
    c.d = c.d - chest * (ridge(pleat, 1.2) * (0.45 + 0.7 * chance(pleat, 5)) * 0.0155 * tight - 0.004)
    # It puffs out a little over the cord.
    c.d = c.d - chest * 0.016 * (bell(t2, 0.57, 0.05) + 0.7 * bell(t2, 0.37, 0.05))

    # The heavy cloth over the rock falls to the front.
    fall = ramp(0.06, -0.06, x) * ramp(0.05, 0.2, z) * ramp(0.47, 0.3, y)
    k = (x - 0.34 * (x + 0.55) * (0.42 - y) + 0.016 * np.sin(13 * y + 9 * x) + 0.022 * wobble) / 0.088 + 50
    big = ridge(k, 0.85, 0.24) * (0.35 + 0.85 * chance(k, 7))
    f = k * 2.45 + 0.7 * np.sin(k * 1.7)
    c.d = c.d - fall * ((0.05 * big + 0.012 * ridge(f, 1.2) * (0.3 + 0.9 * chance(f, 8))) * ramp(0.46, 0.2, y) - 0.02)
    # Under the elbow it is drawn together.
    ex, ez = x + 0.86, z - 0.08
    near = np.hypot(ex, ez)
    star = np.arctan2(ez, ex) / pi * 7 + 0.4 * wobble + 20
    c.d = c.d - 0.013 * ridge(star, 1.2) * (0.4 + 0.8 * chance(star, 9)) * bell(near, 0.17, 0.09) * ramp(0.26, 0.36, y)
    c.d = np.where(base > 0.12, base, c.d)

    # What is laid by hand: the cord of the girdle, and the rolled edge of the
    # cloak across the hips.
    way = np.array((-0.5, 0.385, 0.02))
    up = unit((0.61, 0.79, 0.0))
    for q, thick in ((0.452, 0.0105), (0.487, 0.0095)):
        ring = np.array([touch(c, np.array((0.0, 0.3, 0.02)) + way * (q + 0.012 * sin(3 * b)), up * cos(b) + np.array((0, 0, sin(b)))) for b in np.linspace(-1.0, 2.35, 44)])
        fold(c, ring, np.full(44, thick), 0.007)
    for n, (q, thick, end) in enumerate(((-0.055, 0.026, 1.75), (-0.008, 0.019, 1.95), (0.04, 0.029, 2.02), (0.092, 0.016, 1.8))):
        b = np.linspace(-1.05, end, 34)
        u = np.linspace(0, 1, 34)
        path = [touch(c, (q + 0.045 * sin(pi * w) - 0.03 * w + 0.007 * sin(9 * w + n), 0.27, 0.03), (0.0, cos(o), sin(o))) for o, w in zip(b, u)]
        path = np.array(path)
        for _ in range(4):
            path[1:-1] = 0.5 * path[1:-1] + 0.25 * (path[:-2] + path[2:])
        fold(c, path, thick * (0.35 + 0.65 * np.sin(pi * np.clip(u * 0.94 + 0.03, 0, 1)) ** 0.5) * (1 + 0.12 * np.sin(u * 13 + n)), 0.014)
    c.floor(0.0)
    # Feet, side by side.
    for z, x, y in ((0.13, 1.0, 0.17), (0.0, 1.1, 0.13)):
        c.press((x, y, z), (x + 0.13, y - 0.06, z + 0.045), 0.045, 0.034, soft=0.03)
        for k in range(5):
            c.press((x + 0.13, y - 0.055, z + 0.02 + 0.014 * k), (x + 0.172 - 0.007 * k, y - 0.068, z + 0.024 + 0.0155 * k), 0.013, 0.0105, soft=0.008)
    return skin_of(c, 128000, smooth=1)


def head():
    """The sleeping face, in the finest clay of the island."""
    c = Clay((-0.86, 0.66, -0.15), (-0.47, 1.06, 0.27), 0.0026)
    q = turn((0, 0, 1), 0.52) @ turn((0, 1, 0), 0.38)
    o = np.array((-0.655, 0.885, 0.085))

    def at(x, y, z):
        return tuple(o + q @ np.array((x, y, z)))

    from mathutils import Matrix

    rot = Matrix(q.tolist()).to_quaternion()
    # Skull, face and chin. The face looks along its own +Z.
    c.press(at(0, 0.015, -0.014), (0.079, 0.1, 0.097), rot=rot, soft=0.02)
    c.press(at(0, -0.022, 0.02), (0.061, 0.083, 0.069), rot=rot, soft=0.04)
    c.press(at(0, -0.09, 0.05), (0.024, 0.017, 0.022), rot=rot, soft=0.035)
    for s in (-1, 1):
        c.press(at(s * 0.035, -0.029, 0.055), (0.024, 0.021, 0.019), rot=rot, soft=0.04)
        c.carve(at(s * 0.032, 0.006, 0.093), (0.021, 0.011, 0.0135), rot=rot, soft=0.02)
    # A straight Greek nose runs down from the brow.
    c.press(at(0, 0.032, 0.0775), at(0, -0.029, 0.0945), 0.0078, 0.0088, soft=0.014)
    for s in (-1, 1):
        c.press(at(s * 0.0083, -0.0325, 0.0855), (0.0068, 0.0055, 0.0078), rot=rot, soft=0.005)
        c.press(at(s * 0.011, 0.0265, 0.0815), at(s * 0.05, 0.024, 0.0645), 0.004, 0.003, soft=0.014)
        # A closed lid, and the line where it meets the lower one.
        c.press(at(s * 0.0325, 0.0035, 0.0665), (0.0185, 0.0105, 0.013), rot=rot, soft=0.005)
        seam = []
        for k in range(9):
            u = k / 8
            x, y = 0.0165 + 0.033 * u, 0.0005 - 0.0052 * sin(pi * u) - 0.0015 * u
            z = 0.0665 + 0.013 * max(0.0, 1 - ((x - 0.0325) / 0.0185) ** 2 - ((y - 0.0035) / 0.0105) ** 2) ** 0.5
            seam.append(at(s * x, y, z + 0.0006))
        for a, b in zip(seam, seam[1:]):
            c.carve(a, b, 0.0019, 0.0019, soft=0.002)
    # The mouth, at rest.
    for s in (-1, 1):
        c.press(at(s * 0.002, -0.0535, 0.0815), at(s * 0.0195, -0.0572, 0.0735), 0.0045, 0.002, soft=0.005)
    c.press(at(-0.0095, -0.0635, 0.0788), at(0.0095, -0.0635, 0.0788), 0.0052, 0.0052, soft=0.007)
    for s in (-1, 1):
        c.carve(at(0, -0.0585, 0.0865), at(s * 0.0215, -0.0588, 0.0765), 0.0019, 0.0013, soft=0.002)
    c.press(at(0, -0.08, -0.02), at(0.05, -0.2, -0.05), 0.05, 0.056, soft=0.03)
    # Hair, combed back in waves from a parting to a knot at the nape.
    local = (c.p - o) @ q
    x, y, z = local[..., 0], local[..., 1], local[..., 2]
    shell = np.linalg.norm((local - rows((0, 0.018, -0.02))) / rows((0.094, 0.11, 0.108)), axis=-1)
    hair = (shell - 1) * 0.095
    line = ramp(0.004, -0.004, z - (0.062 - 0.42 * np.maximum(0, np.abs(x) - 0.012)) - 0.35 * (y - 0.075))
    hair = np.where((y > 0.05) | (z < 0.045), hair, 0.05) + 0.05 * (1 - np.clip(line, 0, 1))
    angle = np.arctan2(np.abs(x) + 0.004, y + 0.02)
    sway = 0.6 * clay_noise(c.p, 0.05, 2)
    waves = ridged(angle * 9 + 1.1 * np.sin(z * 50) + sway)
    strands = ridged(angle * 27 + 3.1 * np.sin(z * 50) + 2.2 * sway)
    c.add(hair - 0.003 - 0.0095 * waves - 0.0028 * strands, 0.005)
    c.press(at(0, 0.0, -0.125), (0.043, 0.04, 0.034), rot=rot, soft=0.02)
    # A ribbon.
    band = np.maximum(np.abs(z - 0.022 + 0.35 * y) - 0.0068, np.abs(shell - 1.05) * 0.095 - 0.0055)
    c.add(np.where(y > -0.01, band, 1.0), 0.003)
    # Heavy coils of hair over the ears.
    for s in (-1, 1):
        for k in range(5):
            u = k / 4
            c.press(at(s * (0.086 + 0.004 * sin(pi * u)), 0.045 - 0.1 * u, 0.012 - 0.075 * u), (0.021, 0.022, 0.026), rot=rot, soft=0.008)
    return skin_of(c, 46000, smooth=2)


def arms():
    c = Clay((-1.02, 0.36, -0.22), (-0.36, 1.2, 0.32), 0.0034)
    # The round of the shoulders and the foot of the neck.
    c.press((-0.455, 0.655, 0.145), (0.078, 0.082, 0.072), soft=0.05)
    c.press((-0.5, 0.655, -0.02), (0.08, 0.075, 0.08), soft=0.05)
    c.press((-0.5, 0.69, 0.05), (-0.565, 0.765, 0.065), 0.07, 0.036, soft=0.05)
    # The arm that lies over the head.
    c.press((-0.46, 0.68, 0.16), (-0.482, 0.86, 0.15), 0.056, 0.052, soft=0.03)
    c.press((-0.482, 0.86, 0.15), (-0.5, 1.03, 0.13), 0.052, 0.042, soft=0.03)
    c.press((-0.505, 1.034, 0.13), (-0.6, 1.047, 0.1), 0.0425, 0.042, soft=0.02)
    c.press((-0.6, 1.047, 0.1), (-0.775, 1.035, 0.03), 0.042, 0.0245, soft=0.03)
    hand(c, (-0.775, 1.035, 0.03), (-0.87, 0.985, 0.0), (0.02, 0.05, 1.0), 0.18, 1)
    # The arm she leans on, with the back of the hand against her cheek.
    c.press((-0.53, 0.64, -0.04), (-0.86, 0.47, 0.1), 0.056, 0.043, soft=0.03)
    c.press((-0.86, 0.47, 0.1), (-0.845, 0.56, 0.108), 0.0425, 0.041, soft=0.02)
    c.press((-0.845, 0.56, 0.108), (-0.8, 0.715, 0.115), 0.041, 0.0245, soft=0.03)
    hand(c, (-0.8, 0.715, 0.115), (-0.762, 0.812, 0.112), (0.3, 0.0, 1.0), 0.5, 1)
    return skin_of(c, 60000, smooth=1)


def hand(c, wrist, palm, across, curl, thumb):
    """A resting hand. The fingers close a little more from the first to the
    last, as they do when nobody holds them."""
    w, p = np.array(wrist, dtype=float), np.array(palm, dtype=float)
    way = unit(p - w)
    a = unit(np.array(across, dtype=float) - way * (np.array(across) @ way))
    out = np.cross(way, a)
    long = np.linalg.norm(p - w)

    def at(x, y, z=0.0):
        """Across the hand, along it, and up from its back."""
        return w + a * x + way * y * long - out * z

    def press(q, e, r0, r1, soft):
        c.press(tuple(q), tuple(e), r0, r1, soft=soft)

    # The wrist is oval, the back of the hand is flat and widens to the knuckles.
    press(at(-0.009, -0.15), at(0.009, -0.15), 0.0185, 0.0185, 0.02)
    for k in range(4):
        x = (k - 1.5) * 0.0168
        press(at(x * 0.55, 0.12), at(x, 0.92, 0.002 - 0.0012 * (k - 1.4) ** 2), 0.0165, 0.0112, 0.012)
    # The ball of the thumb, and the soft edge on the other side.
    press(at(0.017 * thumb, 0.2, -0.007), at(0.026 * thumb, 0.55, -0.008), 0.0165, 0.0135, 0.016)
    press(at(-0.02 * thumb, 0.2, -0.006), at(-0.024 * thumb, 0.7, -0.005), 0.0145, 0.0125, 0.014)
    order = range(4) if thumb < 0 else range(3, -1, -1)
    for n, k in enumerate(order):
        x = (k - 1.5) * 0.0168
        size = (0.068, 0.077, 0.071, 0.056)[n]
        thick = (0.0098, 0.0102, 0.0098, 0.0086)[n]
        bend = curl * (0.75 + 0.3 * n)
        q = at(x, 0.94, 0.002 - 0.0012 * (k - 1.4) ** 2)
        spread = a * (x * 2.2)
        # A knuckle, then three bones, each shorter and bent further.
        c.press(tuple(q), (0.0112, 0.0112, 0.0112), soft=0.008)
        turned = 0.0
        for share, more, r0, r1 in ((0.46, 0.55, 1.0, 0.86), (0.3, 1.0, 0.92, 0.8), (0.24, 0.7, 0.82, 0.62)):
            turned += bend * more
            e = q + unit(way * cos(turned) + out * sin(turned) + spread) * size * share
            press(q, e, thick * r0, thick * r1, 0.0035)
            q = e
    # The thumb lies loosely along the first finger.
    t0 = at(0.027 * thumb, 0.42, -0.008)
    t1 = t0 + unit(way + a * 0.62 * thumb + out * 0.25) * 0.036
    t2 = t1 + unit(way + a * 0.12 * thumb + out * 0.2) * 0.03
    press(t0, t1, 0.0122, 0.0106, 0.008)
    press(t1, t2, 0.0108, 0.0074, 0.0035)


def fringe():
    """The end of the cloth hangs over the front of the plinth, longest in the
    middle, with a hem that swings in and out along the folds."""
    m, k = 150, 40
    p = np.zeros((k, m, 3))
    u = np.linspace(0, 1, m)
    # Broad folds and narrow ones, never two alike.
    way = u * 19 + 1.5 * np.sin(u * 5.3 + 0.6)
    small = u * 47 + 2.6 * np.sin(u * 7.1)
    long = 0.21 + 0.2 * np.sin(pi * np.clip(u * 0.9 + 0.06, 0, 1)) ** 0.8 + 0.03 * np.sin(u * 9 + 1)
    for i in range(k):
        t = i / (k - 1)
        over = min(1.0, t / 0.2)
        drop = max(0.0, (t - 0.17) / 0.83)
        free = ramp(0.0, 0.5, drop)
        broad = ridged(way + 0.5 * np.sin(drop * 2.4 + 3 * u))
        fold = 0.036 * broad * (0.35 + 0.65 * free) + 0.013 * ridged(small + 0.9 * drop) * (0.4 + 0.6 * free)
        # The folds swing sideways as well, so that one laps over the next.
        x = -0.24 + 0.76 * u + 0.05 * (u - 0.5) * drop + 0.014 * np.sin(2 * way) * free
        y = 0.052 - 0.034 * over + 0.3 * fold - drop * (long + 0.012 * np.cos(2 * way))
        z = 0.38 + 0.222 * sin(over * pi / 2) + fold - 0.018 * sin(pi * drop)
        p[i] = np.stack((x, np.broadcast_to(y, m), np.broadcast_to(z, m)), 1)
    n = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
    n = n * np.sign(n[..., 2:3] + 1e-6)
    front = grid(p, n, "marble", 0.55)
    q = p.copy()
    q[..., 2] -= 0.016
    q[..., 1] -= 0.004
    parts = [front, grid(q, -n, "marble", 0.35)]
    # The thickness of the cloth, along the hem and down both sides.
    for one, two, way_ in ((p[-1], q[-1], (0, -1, 0.35)), (p[:, 0], q[:, 0], (-1, 0, 0.35)), (p[:, -1], q[:, -1], (1, 0, 0.35))):
        rim = np.stack((one, two))
        parts.append(grid(rim, np.broadcast_to(unit(np.array(way_, dtype=float)), rim.shape), "marble", 0.5))
    return join(parts)


def build(dims):
    x, y, z, angle = dims["statue"]
    figure = join((body(), head(), arms(), fringe()))
    # Weather has darkened the hollows and polished what stands out.
    plinth = [
        block((2.6, 0.14, 1.22), 0.025, 0.3, "border", 0.45).move((0, 0.07, 0)),
        block((2.36, 0.36, 0.98), 0.018, 0.3, "wall", 0.55).move((0, 0.3, 0)),
        around(-1.18, 1.18, 0.98, 0.45, cornice(0.09, 0.12), "trim", 0.6),
        block((2.5, 0.06, 1.12), 0.02, 0.3, "border", 0.6).move((0, 0.59, 0)),
        around(-1.18, 1.18, 0.98, 0.14, [(0, 0), (0.06, 0), (0.05, 0.03), (0.02, 0.05), (0, 0.06)], "trim", 0.55),
    ]
    # A sunk panel on each long side, left empty. Whoever she is, it is not said.
    for s in (1, -1):
        frame = moulding([(0.92, -0.09), (0.92, 0.09), (-0.92, 0.09), (-0.92, -0.09)], [(0, 0), (0, 0.016), (0.02, 0.022), (0.035, 0.0)], True, "trim", 0.55, 0.4)
        plinth.append(frame.move((0, 0.31, 0.49)).move((0, 0, 0), None if s > 0 else turn((0, 1, 0), pi)))
    rot = turn((0, 1, 0), angle)
    put(by_hand(join(plinth), 0.004, 0.6).move((x, y, z), rot), "Stone")
    put(figure.move((x, y + 0.615, z), rot), "Marble")
