"""What the wind has planted along the edges: pines, moss, thrift, and a small
beach in the bay of the west rib with dune grass and driftwood. The belly in
between stays bare."""

from math import cos, pi, sin, tau
import numpy as np
import form
from mesh import Shell, blend, ground, inset, knots, noise, tone

rng = np.random.default_rng(606)
MOSS, TIP = tone(0x33481F), tone(0x9AA63C)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def blades(s, material, root, way, length, width, root_colour, tip_colour, bend=0.3, joints=3):
    """Many narrow leaves at once, each a strip that curves over and ends in a
    point. The second coordinate of the picture says how far up a point is, so
    that the wind can take the tips."""
    root, way = np.asarray(root, dtype=float), unit(way)
    n = len(root)
    length, width = np.broadcast_to(length, n), np.broadcast_to(width, n)
    side = unit(np.cross(way, rng.normal(size=(n, 3))))
    fall = unit(np.cross(side, way)) * np.sign(rng.normal(size=(n, 1)))
    fall = unit(fall + [0, -0.8, 0])
    rows, tones, uv = [], [], []
    root_colour, tip_colour = (np.broadcast_to(c, (n, 3)) for c in (root_colour, tip_colour))
    for k in range(joints + 1):
        f = k / joints
        mid = root + way * (length * f)[:, None] + fall * (length * bend * f * f)[:, None]
        w = (width * (1 - f) ** 0.7 / 2)[:, None] * side
        c = root_colour + (tip_colour - root_colour) * f**0.8
        for q in ([mid - w, mid + w] if k < joints else [mid]):
            rows.append(q)
            tones.append(c)
            uv.append(np.c_[np.linspace(0, 1, n), np.full(n, f)])
    m = len(rows)
    p = np.stack(rows, axis=1).reshape(-1, 3)
    faces = []
    for k in range(joints - 1):
        a = 2 * k
        faces += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
    faces.append((m - 3, m - 2, m - 1))
    index = (np.arange(n)[:, None, None] * m + np.array(faces)[None]).reshape(-1, 3)
    s.add(material, p, index, np.stack(tones, axis=1).reshape(-1, 3), np.stack(uv, axis=1).reshape(-1, 2))


def pine(name, at, size, lean, seed, roots):
    """A tree that has had the wind from one side all its life."""
    global rng
    rng = np.random.default_rng(seed)
    s = Shell(name)
    at = np.array(at, dtype=float)
    lean = unit(np.array([lean[0], 0, lean[1]]))
    across = np.array([-lean[2], 0, lean[0]])
    t = np.linspace(0, 1, 44)
    # Up, then over, with an elbow where a branch once broke.
    out = knots(t, [(0, 0), (0.18, 0.13), (0.36, 0.2), (0.55, 0.5), (0.78, 0.86), (1, 1.05)], False)
    up = knots(t, [(0, -0.05), (0.18, 0.24), (0.36, 0.52), (0.55, 0.7), (0.78, 0.86), (1, 1.0)], False)
    sway = 0.09 * np.sin(5.2 * t + seed) * t**0.5
    trunk = at + size * (out[:, None] * lean + up[:, None] * np.array([0, 1, 0]) + sway[:, None] * across)
    thick = size * knots(t, [(0, 0.115), (0.08, 0.08), (0.35, 0.062), (0.7, 0.04), (1, 0.014)])
    rough(s, trunk, thick, 60, 6, seed)
    # Roots reach over the edge and hold on to the rib.
    for k, path in enumerate(roots):
        path = np.array(path, dtype=float)
        u = np.linspace(0, len(path) - 1, 22)
        q = np.stack([knots(u, np.c_[np.arange(len(path)), path[:, i]], False) for i in range(3)], axis=1)
        q = q + 0.012 * np.stack([np.sin(3.1 * u + k), 0 * u, np.cos(2.7 * u + k)], axis=1)
        rough(s, q, size * np.linspace(0.055, 0.008, 22) * (0.8 + 0.4 * rng.random()), 32, 5, k)
    pads = []
    for f, a, long_, big in ((0.38, -1.25, 0.36, 0.2), (0.52, 1.0, 0.42, 0.24), (0.66, -0.75, 0.44, 0.26), (0.78, 0.8, 0.4, 0.24), (0.9, -0.3, 0.3, 0.24), (1.0, 0.25, 0.12, 0.27)):
        base = np.stack([np.interp(f, t, trunk[:, i]) for i in range(3)])
        way = lean * cos(a) + across * sin(a)
        u = np.linspace(0, 1, 14)[:, None]
        path = base + size * long_ * (way * u + np.array([0, 1, 0]) * (0.16 * np.sin(u * pi) + 0.1 * u))
        rough(s, path, size * np.linspace(0.026, 0.009, 14), 18, 4, big * 9)
        pads.append((path[-1], size * big))
        pads.append((path[8] + size * 0.02 * across, size * big * 0.62))
    for centre, r in pads:
        n = int(150 * (r / 0.4) ** 1.3 + 26)
        a, d = rng.random(n) * tau, np.sqrt(rng.random(n))
        # A flat cloud, denser and lighter on its top.
        dome = 0.34 * np.sqrt(1 - 0.92 * d * d)
        y = dome * rng.uniform(-0.25, 1, n)
        tufts = centre + r * np.stack((d * np.cos(a), y, d * np.sin(a)), axis=1)
        k = 13
        root = np.repeat(tufts, k, axis=0)
        up_ = np.array([0, 0.75, 0]) + 0.75 * np.stack((np.cos(a), 0 * a, np.sin(a)), axis=1) * d[:, None]
        way = np.repeat(up_, k, axis=0) + rng.normal(0, 0.62, (n * k, 3))
        high = np.repeat(np.clip(0.35 + 0.75 * y / 0.34, 0, 1), k)
        shade = rng.random(n * k) * 0.35
        dark = blend(tone(0x10231B), tone(0x274432), high)
        light = blend(blend(tone(0x2C4B33), tone(0x7D9A4A), high), tone(0xA9A64E), shade * high)
        blades(s, "Leaf", root, way, r * 0.17 + 0.045 * rng.random(n * k), 0.0085 + 0.004 * size, dark, light, 0.12, 1)
        rough(s, np.array([centre + r * np.array([-0.5, 0.0, 0.1]), centre + r * np.array([0, 0.03, 0]), centre + r * np.array([0.55, 0.05, -0.1])]), np.array([0.004, 0.009, 0.004]) * size, 8, 4)
    s.finish()


def plates(a, w, around, seed):
    """Cracks of a pine's bark: how far a point is from the edge of its plate, and
    a number of its own for every plate. "w" runs up the stem, "a" round it."""
    x, y = np.broadcast_arrays(a / tau * around, w)
    near, second, mark = np.full(x.shape, 9.0), np.full(x.shape, 9.0), np.zeros(x.shape)
    ix, iy = np.floor(x), np.floor(y)

    def chance(p, q, k):
        v = np.sin((p % around) * 127.1 + q * 311.7 + k * 74.7 + seed) * 43758.5453
        return v - np.floor(v)

    for p in (-1, 0, 1):
        for q in (-1, 0, 1):
            cx, cy = ix + p, iy + q
            d = np.hypot(cx + 0.15 + 0.7 * chance(cx, cy, 1) - x, cy + 0.1 + 0.8 * chance(cx, cy, 2) - y)
            closer = d < near
            second = np.where(closer, near, np.minimum(second, d))
            mark = np.where(closer, chance(cx, cy, 3), mark)
            near = np.where(closer, d, near)
    return second - near, mark


def rough(s, path, radius, n=16, fine=4, seed=1):
    """A limb of a pine: smooth from joint to joint, and covered in plates."""
    path = np.asarray(path, dtype=float)
    k = np.arange(len(path))
    t = np.linspace(0, len(path) - 1, (len(path) - 1) * fine + 1)
    r = np.interp(t, k, np.broadcast_to(radius, len(path)))
    path = np.stack([knots(t, np.c_[k, path[:, i]], False) for i in range(3)], axis=1)
    way = unit(np.gradient(path, axis=0))
    side = np.cross(way[0], (0.3, 0.2, 1))
    a = np.arange(n) * tau / n
    step = np.r_[0, np.linalg.norm(np.diff(path, axis=0), axis=1)]
    along, climb = np.cumsum(step), np.cumsum(step / np.maximum(r, 1e-3))
    around = 7 if n > 30 else 5
    edge, mark = plates(a[None], climb[:, None] * 0.72, around, seed)
    flat = form.ramp(0.02, 0.2, edge)
    rows, uv = [], []
    for i, (p, d) in enumerate(zip(path, way)):
        side = unit(side - d * (side @ d))
        ring = np.cos(a)[:, None] * side + np.sin(a)[:, None] * np.cross(side, d)
        v = climb[i]
        lump = 1 + 0.07 * np.sin(2 * a + 0.35 * v) + 0.06 * np.sin(3 * a - 0.6 * v + seed)
        rows.append(p + (r[i] * (lump + 0.1 * flat[i] * (0.6 + 0.7 * mark[i]) - 0.05))[:, None] * ring)
        uv.append(np.c_[a / tau, np.full(n, along[i] * 0.7)])
    rows = np.array(rows)
    g = noise(rows.reshape(-1, 3), 0.05, 3).reshape(mark.shape)
    c = blend(blend(tone(0x9C6A48), tone(0xB79C82), mark), tone(0x7A5A46), g * 0.7)
    c = blend(tone(0x2B1A14), c, flat * 0.9 + 0.1)
    s.loft("OldBark", rows, c, np.array(uv), caps=(True, True))


def cushion(s, x, z, r, high, dry=0.0):
    """A pad of moss. A soft mound with short shoots all over it."""
    base = float(ground()(x, z))
    n, m = 20, 7
    a = np.arange(n) * tau / n
    lobes = 1 + 0.16 * np.sin(2 * a + rng.random() * 6) + 0.1 * np.sin(5 * a + rng.random() * 6)
    rows, tones = [], []
    for k in range(m):
        f = 1 - k / (m - 1)
        px, pz = x + r * f * lobes * np.cos(a), z + r * f * lobes * np.sin(a)
        y = ground()(px, pz) - 0.012 + high * (1 - f**2.4) ** 0.6
        rows.append(np.c_[px, y, pz])
        tones.append(np.tile(blend(MOSS * 0.55, MOSS, 1 - f), (n, 1)))
    s.loft("Moss", rows, np.array(tones), caps=(False, True))
    k = int(620 * r * r / 0.05) + 30
    f, b = np.sqrt(rng.random(k)), rng.random(k) * tau
    lob = np.interp(b, np.r_[a, tau], np.r_[lobes, lobes[0]])
    px, pz = x + r * 0.98 * f * lob * np.cos(b), z + r * 0.98 * f * lob * np.sin(b)
    root = np.c_[px, ground()(px, pz) - 0.02 + high * (1 - f**2.4) ** 0.6, pz]
    way = np.c_[0.7 * f * np.cos(b), np.full(k, 1.0), 0.7 * f * np.sin(b)] + rng.normal(0, 0.3, (k, 3))
    g = noise(root, 0.12, 8)
    tip = blend(blend(tone(0x5C7A2A), TIP, g), tone(0xB98E45), dry * rng.random(k))
    blades(s, "Leaf", root, way, 0.034 + 0.026 * rng.random(k), 0.0125, MOSS * 0.8, tip, 0.15, 1)


def thrift(s, x, z, size, heads, floor=None):
    """Sea pink: a cushion of grassy leaves with round flowers on bare stems."""
    base = float(ground()(x, z)) if floor is None else floor
    k = int(110 * size + 30)
    a = rng.random(k) * tau
    out = np.stack((np.cos(a), np.zeros(k), np.sin(a)), axis=1)
    root = np.array([x, base - 0.005, z]) + out * (0.055 * size * rng.random(k))[:, None]
    way = out * rng.uniform(0.15, 1.3, (k, 1)) + [0, 0.8, 0]
    blades(s, "Leaf", root, way, size * rng.uniform(0.11, 0.2, k), 0.011, tone(0x2F4A2A), blend(tone(0x6D8C46), tone(0x8FA26A), rng.random(k)), 0.35, 3)
    for _ in range(heads):
        b = rng.random() * tau
        tall, away = size * rng.uniform(0.27, 0.47), size * rng.uniform(0.02, 0.15)
        u = np.linspace(0, 1, 8)
        path = np.c_[x + away * u**1.4 * cos(b), base + tall * u, z + away * u**1.4 * sin(b)]
        s.tube("Reed", path, np.linspace(0.0075, 0.0055, 8) * size**0.5, blend(tone(0x7E8E4C), tone(0xA0705A), rng.random()), 6, uvs=1.0)
        top, r = path[-1], 0.036 * size**0.5 * rng.uniform(0.85, 1.2)
        n = 85
        i = np.arange(n) + 0.5
        y = 1 - 1.55 * i / n
        ang = i * 2.39996
        d = np.stack((np.sqrt(np.maximum(0, 1 - y * y)) * np.cos(ang), y, np.sqrt(np.maximum(0, 1 - y * y)) * np.sin(ang)), axis=1)
        deep, pale = tone(0xB2406F), tone(0xF7B4C6)
        petal(s, top + d * r * 0.55 + [0, r * 0.3, 0], d + rng.normal(0, 0.12, (n, 3)), r * 0.62, blend(deep, pale, 0.35 + 0.6 * rng.random(n)), deep)
        s.turn("Reed", tuple(top - (0, 0.006, 0)), (0, 1, 0), [(0.006, -0.012), (0.02 * size**0.5, 0.0), (0.024 * size**0.5, 0.012), (0.0, 0.018)], 0x8A5A48, 9)


def petal(s, at, way, size, tip, root):
    """Small notched petals facing outwards."""
    way = unit(way)
    n = len(at)
    side = unit(np.cross(way, rng.normal(size=(n, 3))))
    over = np.cross(way, side)
    p = np.stack([at - side * size * 0.16, at + side * size * 0.16, at + way * size * 0.72 + side * size * 0.52 + over * size * 0.12,
                  at + way * size * 0.6, at + way * size * 0.72 - side * size * 0.52 + over * size * 0.12], axis=1)
    c = np.stack([np.broadcast_to(root, (n, 3))] * 2 + [tip, tip * 0.85, tip], axis=1)
    faces = (np.arange(n)[:, None, None] * 5 + np.array([(0, 1, 3), (1, 2, 3), (0, 3, 4)])[None]).reshape(-1, 3)
    uv = np.full((n * 5, 2), 0.9)
    s.add("Petal", p.reshape(-1, 3), faces, c.reshape(-1, 3), uv)


def edges():
    """Moss and thrift, gathered in a few places where the purfling holds water."""
    global rng
    rng = np.random.default_rng(88)
    s = Shell("Verge")
    lane = inset(form.outline(0.1), 0.5)
    # Where along the edge, how far it spreads, how rich it is.
    places = (((-4.75, 3.35), 1.5, 15, 4), ((4.7, 3.3), 1.3, 11, 3), ((-4.55, -3.5), 1.2, 10, 3), ((4.5, -3.45), 1.5, 13, 4),
              ((-1.5, -10.85), 0.9, 8, 2), ((5.3, 9.2), 1.3, 9, 3), ((-6.35, 6.9), 0.8, 6, 2))
    for (x, z), spread, pads, pinks in places:
        i = int(np.hypot(lane[:, 0] - x, lane[:, 1] - z).argmin())
        for k in range(pads):
            j = int(i + rng.normal(0, spread * 4.2)) % len(lane)
            near = np.exp(-(((j - i) / (spread * 5)) ** 2))
            p = lane[j] + rng.normal(0, 0.045, 2)
            cushion(s, p[0], p[1], 0.07 + 0.13 * near * rng.random() + 0.05 * near, 0.045 + 0.07 * near, rng.random() * 0.6)
        for k in range(pinks):
            j = int(i + rng.normal(0, spread * 3.2)) % len(lane)
            p = lane[j] + rng.normal(0, 0.04, 2)
            thrift(s, p[0], p[1], rng.uniform(0.75, 1.2), int(rng.integers(3, 7)))
    s.finish()


def shoal(x, z):
    """Height of the little beach that has gathered in the bay of the west rib."""
    d = np.maximum(0, form.away(_rim(), np.ravel(x), np.ravel(z)).reshape(np.shape(x)))
    along = np.exp(-(((z - 0.15) / 1.95) ** 4))
    y = 0.5 * np.exp(-((d / 0.62) ** 1.5)) * along
    y += 0.12 * np.exp(-(((d - 0.95 - 0.12 * np.sin(2 * z)) / 0.4) ** 2)) * np.exp(-(((z - 0.3) / 1.5) ** 4))
    p = np.stack((np.ravel(x), 0 * np.ravel(x), np.ravel(z)), axis=1)
    y += (0.07 * (noise(p, 0.9, 20) - 0.5) + 0.025 * (noise(p, 0.22, 21) - 0.5)).reshape(np.shape(x)) * form.ramp(0.02, 0.2, y)
    return y - 0.085


_outline = []


def _rim():
    if not _outline:
        _outline.append(inset(form.outline(0.1), 0.2))
    return _outline[0]


def beach():
    global rng
    rng = np.random.default_rng(31)
    s = Shell("Beach")
    x, z = np.arange(-6.6, -3.1, 0.062), np.arange(-2.5, 2.85, 0.062)
    X, Z = np.meshgrid(x, z)
    Y = shoal(X, Z)
    inside = form.within(inset(_rim(), 0.12), x, z)
    keep = (Y > -0.12) & ~inside
    index = np.arange(X.size).reshape(X.shape)
    a, b, c, d = index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]
    good = (keep[:-1, :-1] & keep[:-1, 1:] & keep[1:, 1:] & keep[1:, :-1]).ravel()
    faces = np.stack((a, d, c, b), axis=-1).reshape(-1, 4)[good]
    used = np.unique(faces)
    renumber = np.zeros(X.size, int)
    renumber[used] = np.arange(len(used))
    p = np.c_[X.ravel(), Y.ravel(), Z.ravel()][used]
    s.add("Shore", p, renumber[faces], blend(tone(0xBC9458), tone(0xE0C08A), noise(p, 0.5, 23)), p[:, [0, 2]] * 0.9)

    def stand(q):
        return float(shoal(np.array([q[0]]), np.array([q[1]]))[0])

    # Dune grass, in clumps, leaning away from the sun.
    for cx, cz, k, tall in ((-4.35, -0.95, 78, 0.92), (-4.2, 0.25, 58, 0.75), (-4.55, 1.35, 70, 0.86), (-4.9, -0.3, 34, 0.55), (-4.05, -1.6, 40, 0.7)):
        r = 0.16 * np.sqrt(rng.random(k))
        a_ = rng.random(k) * tau
        px, pz = cx + r * np.cos(a_), cz + r * np.sin(a_)
        root = np.c_[px, shoal(px, pz) - 0.02, pz]
        way = np.c_[0.32 * np.cos(a_) + 0.16, np.ones(k), 0.32 * np.sin(a_) + 0.22] + rng.normal(0, 0.09, (k, 3))
        blades(s, "Leaf", root, way, tall * rng.uniform(0.55, 1.08, k), 0.019, tone(0x6E7440), blend(tone(0xA8A765), tone(0xE0CB8C), rng.random(k)), 0.42, 5)
    for cx, cz, size, heads in ((-4.75, 0.72, 1.1, 6), (-4.6, -1.5, 0.95, 5), (-4.3, 1.9, 0.85, 4)):
        thrift(s, cx, cz, size, heads, stand((cx, cz)))
    drift(s, stand)
    pebbles(s)
    s.finish()


def drift(s, stand):
    """Bleached branches along the line the last high water left."""
    logs = (((-5.35, -1.35), 1.35, 1.45, 0.085, 3), ((-5.45, 0.55), 1.02, 1.75, 0.062, 5), ((-5.0, 1.75), 0.8, 0.95, 0.05, 9), ((-5.65, -0.35), 0.62, 1.2, 0.034, 12))
    for (cx, cz), long_, way, r, seed in logs:
        g = np.random.default_rng(seed)
        t = np.linspace(-0.5, 0.5, 26)
        bow = 0.13 * long_ * np.cos(pi * t) + 0.02 * np.sin(9 * t)
        px, pz = cx + long_ * t * cos(way) - bow * sin(way), cz + long_ * t * sin(way) + bow * cos(way)
        y = shoal(px, pz)
        y = np.maximum(np.convolve(np.r_[[y[0]] * 5, y, [y[-1]] * 5], np.ones(11) / 11, "valid"), 0) + r * 0.62
        path = np.c_[px, y, pz]
        gnarl(s, path, r * (1 - 0.5 * (t + 0.5) ** 1.5) * (1 + 0.1 * np.sin(11 * t + seed)), seed)
        # A broken side branch.
        k = 9
        a = way + (0.9 if seed % 2 else -0.8)
        u = np.linspace(0, 1, 10)
        gnarl(s, np.c_[path[k, 0] + 0.3 * long_ * u * cos(a), path[k, 1] + 0.2 * long_ * u**1.3, path[k, 2] + 0.3 * long_ * u * sin(a)], r * 0.55 * (1 - 0.6 * u), seed + 40)


def gnarl(s, path, radius, seed, n=14):
    way = unit(np.gradient(path, axis=0))
    side = np.cross(way[0], (0.2, 1, 0.1))
    a = np.arange(n) * tau / n
    rows, tones, uv = [], [], []
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    last = len(path) - 1
    for i, (p, d, r, v) in enumerate(zip(path, way, radius, along)):
        side = unit(side - d * (side @ d))
        ring = np.cos(a)[:, None] * side + np.sin(a)[:, None] * np.cross(side, d)
        k = 1 + 0.12 * np.sin(2 * a + 3 * v + seed) + 0.08 * np.sin(5 * a + 9 * v)
        k = k * (0.72 if i in (0, last) else 1)
        q = p + (r * k)[:, None] * ring
        rows.append(q)
        tones.append(blend(tone(0xCDBFA6), tone(0x8F7C64), noise(q, 0.07, seed)))
        uv.append(np.c_[np.full(n, v * 0.7), a / tau * 0.4])
    s.loft("Drift", rows, np.array(tones), np.array(uv), caps=(True, True))


def pebbles(s):
    for _ in range(46):
        x, z = rng.uniform(-6.0, -4.3), rng.normal(0.2, 1.1)
        y = float(shoal(np.array([x]), np.array([z]))[0])
        if not -0.05 < y < 0.3:
            continue
        r = 0.02 + 0.045 * rng.random() ** 2
        flat = rng.uniform(0.45, 0.75)
        turn_ = rng.random() * pi
        prof = [(0.0, -flat), (0.6, -0.8 * flat), (0.95, -0.3 * flat), (1, 0.05 * flat), (0.85, 0.5 * flat), (0.5, 0.87 * flat), (0, flat)]
        c = blend(blend(tone(0x4E5A5A), tone(0xCFC4AE), rng.random()), tone(0x9C5A3C), 0.6 * (rng.random() > 0.75))
        s.turn("Shell", (x, y + 0.25 * r, z), (rng.normal(0, 0.15), 1, rng.normal(0, 0.15)), [(q * r, h * r) for q, h in prof], c, 14,
               swell=lambda t, _r, _z, k=turn_: 1 + 0.18 * np.cos(2 * (t - k)) + 0.05 * np.cos(3 * t))


def over(x, z, out, drop, wander=0.0):
    """A root from the belly over the edge and down the rib."""
    n = unit(np.array([out[0], 0, out[1]]))
    side = np.array([-n[2], 0, n[0]])
    p = np.array([x, 0, z])
    top = form.EDGE
    return [p + (0, float(ground()(x, z)) + 0.1, 0) + side * 0.02, p + n * 0.24 + (0, top + 0.1, 0) + side * wander * 0.3,
            p + n * 0.53 + (0, top + 0.02, 0) + side * wander * 0.6, p + n * 0.56 + (0, top - 0.22, 0) + side * wander,
            p + n * 0.36 + (0, top - 0.42, 0) + side * wander * 1.3, p + n * 0.33 + (0, top - drop, 0) + side * wander * 1.8]


def pines():
    g = ground()
    for name, (x, z), size, lean, seed in (("PineNorth", (4.62, -3.62), 2.1, (0.86, 0.5), 5), ("PineSouth", (4.95, 3.5), 1.15, (0.9, -0.35), 8)):
        away = unit(np.array([x, z * 0.35]))
        roots = [over(x, z, (away[0] * cos(a) - away[1] * sin(a), away[1] * cos(a) + away[0] * sin(a)), drop, w)
                 for a, drop, w in ((-0.9, 0.7, -0.25), (-0.3, 1.05, -0.08), (0.25, 0.9, 0.12), (0.85, 0.6, 0.3))]
        roots += [[(x, float(g(x, z)) + 0.09, z), (x - 0.25 * k, float(g(x - 0.25 * k, z + 0.2 * j)) + 0.035, z + 0.2 * j), (x - 0.5 * k, float(g(x - 0.5 * k, z + 0.5 * j)) + 0.0, z + 0.5 * j)]
                  for k, j in ((1, 0.8), (0.9, -0.9))]
        pine(name, (x, float(g(x, z)), z), size, lean, seed, roots)


def build():
    pines()
    edges()
    beach()
