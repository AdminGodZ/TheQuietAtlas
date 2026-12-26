"""The island: contour layers, a blanket of turf, paths, a beach and a rock."""

from kit import *
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector

# The coast, clockwise from the west, as x and z.
coast = [
    (-11.3, -1.2), (-11.25, 2.2), (-10.7, 5.0), (-8.7, 6.7), (-5.6, 7.25), (-2.4, 7.35), (0.4, 7.15),
    (1.75, 6.5), (2.0, 5.2), (2.15, 3.8), (2.7, 2.7), (3.7, 2.0), (4.8, 1.5), (5.6, 0.75), (6.6, 0.4),
    (8.2, 0.35), (9.5, 0.3), (10.5, -0.4), (10.85, -1.9), (10.7, -3.7), (10.5, -5.6), (9.5, -7.7),
    (7.0, -9.1), (3.4, -9.6), (-0.8, -9.7), (-4.8, -9.5), (-8.4, -8.6), (-10.7, -5.4),
]


def ring(points, count):
    p = np.array(points, dtype=float)
    p = np.vstack((p[-3:], p, p[:3]))
    out = []
    for i in range(3, len(p) - 3):
        a, b, c, d = p[i - 1], p[i], p[i + 1], p[i + 2]
        for f in np.linspace(0, 1, 40, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3))
    out = np.array(out)
    loop = np.vstack((out, out[:1]))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(loop, axis=0), axis=1))]
    at = np.linspace(0, s[-1], count, endpoint=False)
    return np.stack([np.interp(at, s, loop[:, k]) for k in (0, 1)], 1), s[-1]


def pad(y, at, x, z, high, r0, r1):
    d = np.hypot(x - at[0], z - at[1])
    return y + (high - y) * step(r1, r0, d)


def plate(y, box, x, z, high, soft):
    dx = np.maximum(np.maximum(box[0] - x, x - box[1]), 0)
    dz = np.maximum(np.maximum(box[2] - z, z - box[3]), 0)
    return y + (high - y) * step(soft, 0, np.hypot(dx, dz))


# The middle of the harbour yard, and the steps out of it: a direction and a length.
yard = (7.8, 1.215, -1.35)
flights = ((-0.8, -0.6, 1.3), (0.867, -0.498, 0.72))


def ground(x, z):
    """The height of the turf anywhere on the main island."""
    x, z = np.asarray(x, dtype=float), np.asarray(z, dtype=float)
    p = np.stack((x, 0 * x, z), -1)
    y = 2.05 + 0.115 * np.maximum(0, 1 - z) + 0.16 * noise(p, 3.4, 2) + 0.05 * noise(p, 1.3, 5)
    y = y + 0.55 * np.exp(-(((x + 0.6) / 3.2) ** 2 + ((z + 8.4) / 1.9) ** 2))
    y = plate(y, (3.6, 12, -2.4, 9), x, z, 1.2, 2.1)
    y = pad(y, (3.55, 2.55), x, z, 0.08, 0.7, 2.5)
    y = plate(y, (-10.4, 1.75, -6.6, 7.4), x, z, 1.84, 1.5)
    y = pad(y, layout["well"]["at"][::2], x, z, layout["well"]["at"][1], 2.1, 3.4)
    y = pad(y, (3.3, -0.1), x, z, 1.86, 0.9, 2.0)
    g = layout["places"]["garden"]
    y = pad(y, (g[0], g[2]), x, z, g[1] - 0.09 * (z - g[2]), 2.9, 4.4)
    b = layout["bridge"]["from"]
    y = pad(y, (b[0], b[2]), x, z, b[1] - 0.05, 0.9, 2.6)
    # The harbour yard is cut into the slope. Two flights of steps lead up from it.
    x, z = x - yard[0], z - yard[2]
    for ux, uz, long in flights:
        t, l = x * ux + z * uz - 2.1, np.abs(x * uz - z * ux)
        ramp = yard[1] + (y - yard[1]) * np.clip(t / long, 0, 1)
        y = y + (np.minimum(y, ramp) - y) * step(0.8, 0.6, l) * step(-0.3, -0.1, t) * (t < long)
    return y + (yard[1] - y) * step(2.32, 2.02, np.hypot(x / 1.16, z))


def ground1(x, z):
    return float(ground(np.array([x]), np.array([z]))[0])


# Footpaths, as lines with a width.
paths = [
    ([(1.4, 0.7), (2.4, 0.5), (3.2, 0.35)], 0.5),
    ([(2.0, 0.4), (1.9, -1.2), (1.6, -2.6), (1.5, -3.4)], 0.42),
    ([(1.9, -1.6), (3.4, -2.6), (4.6, -3.1), (5.1, -3.4), (5.0, -3.9)], 0.4),
    ([(5.1, -3.4), (6.0, -2.7)], 0.4),
    ([(9.6, -2.4), (10.8, -2.85)], 0.42),
    ([(3.6, -1.1), (4.6, -1.5), (5.6, -1.3)], 0.3),
    ([(3.3, 0.5), (3.7, 1.2), (3.75, 2.4)], 0.4),
]


def reach(x, z, line):
    best = np.full(x.shape, 9.0)
    q = np.array(line, dtype=float)
    for a, b in zip(q, q[1:]):
        d = b - a
        t = np.clip(((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d @ d), 0, 1)
        best = np.minimum(best, np.hypot(x - a[0] - t * d[0], z - a[1] - t * d[1]))
    return best


layers = [0x7E6A50, 0xD2B07C, 0xE9D8B0, 0xC2784C, 0xEFE2C0, 0xD0A46A, 0xF3E9CF, 0xB08A60, 0xE2CDA0]
# How far each layer stands out: hard limestone in front, soft clay behind.
hard = [0.1, -0.35, 0.8, -0.75, 0.75, -0.3, 0.9, -0.55, 0.15]


def clear(p, back=0.3):
    """Keep the ground out of the dry dock."""
    d = layout["dock"]
    inside = (p[..., 0] > d["x"][0] - 0.32) & (p[..., 0] < d["x"][1] + 0.32)
    p[..., 2] = np.where(inside, np.minimum(p[..., 2], d["z"][0] - back), p[..., 2])


def split(s, length, wide, seed):
    """Cut the coast into blocks. Returns the nearest crack and a number for each block."""
    r = np.random.default_rng(seed)
    n = max(3, round(length / wide))
    cuts = np.sort((np.arange(n) + r.uniform(-0.36, 0.36, n)) / n * length)
    i = np.searchsorted(cuts, s) % n
    ahead, behind = (cuts[i] - s) % length, (s - cuts[i - 1]) % length
    open_ = r.uniform(0.15, 1, n)
    crack = np.where(ahead < behind, open_[i], open_[i - 1])
    return np.minimum(ahead, behind), crack, r.uniform(-1, 1, n)[i]


def cliff(h, rim, top, spread, seed, low=-0.75):
    """A weathered cliff from below the waterline to the turf at the rim.

    The layers are those of a model glued from sheets, but the sea has been at
    them: they swell and thin out, they are split into blocks and step back."""
    n = len(rim)
    ahead, behind = np.roll(rim, -2, 0), np.roll(rim, 2, 0)
    way = unit(ahead - behind)
    out = np.stack((-way[:, 1], way[:, 0]), 1)
    middle = rim.mean(0)
    if ((rim - middle) * out).sum() < 0:
        out = -out
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rim, axis=0), axis=1))]
    length = s[-1] + np.linalg.norm(rim[0] - rim[-1])
    around = np.stack((rim[:, 0], rim[:, 0] * 0, rim[:, 1]), 1)
    top = np.asarray(top)
    count = len(layers)
    # No two layers are equally thick, and none keeps its thickness.
    share = np.r_[0, np.cumsum([1.3, 0.8, 1.35, 0.5, 1.3, 0.62, 1.15, 0.6, 1.0])]
    share = share / share[-1]
    edge = [share[k] + (0.022 * noise(around, 1.5, seed + k) + 0.01 * noise(around, 0.5, seed + 40 + k)) * (0 < k < count) for k in range(count + 1)]
    broad = 0.26 * fractal(around, 2.6, seed) + 0.1 * noise(around, 0.9, seed + 2)
    rows, tones, uv, ledges = [], [], [], []
    for k in range(count):
        q = around + np.array([0, 3.1 * k, 0])
        near, crack, block = split(s, length, 0.7 + 0.35 * (k % 3), seed + 70 + k // 2 * (1 if k < 6 else 2) + k)
        stout = hard[k] * (0.55 + 0.45 * noise(q, 1.7, seed + k))
        mid = (edge[k] + edge[k + 1]) / 2
        shape = broad * (1 - 0.8 * mid) + 0.1 * stout + (0.1 + 0.055 * hard[k]) * block
        shape = shape + 0.028 * noise(q, 0.3, seed + 3) - 0.15 * crack * np.exp(-((near / 0.042) ** 2)) - 0.03 * np.exp(-((near / 0.13) ** 2))
        reach_ = spread * (1 - mid) ** 1.45 + shape
        reach_ = np.minimum(reach_, 0.06 + 2.6 * (1 - mid))
        ledges.append(reach_)
        tone = rgb(layers[k])
        split_ = 1 - 0.62 * crack * np.exp(-((near / 0.05) ** 2))
        for v, dent, light in ((0.0, -0.085, 0.42), (0.09, -0.012, 0.72), (0.32, 0.012, 0.93), (0.66, 0.008, 1.02), (0.9, -0.014, 1.1), (1.0, -0.06, 1.05)):
            f = edge[k] + (edge[k + 1] - edge[k]) * v
            y = low + (top - low) * f
            p = np.stack((rim[:, 0], y, rim[:, 1]), 1)
            d = reach_ + dent * (1 + 0.5 * hard[k]) + 0.022 * noise(p, 0.19, seed + 5) + 0.012 * noise(p, 0.09, seed + 6)
            v2 = rim + out * d[:, None]
            rows.append(np.stack((v2[:, 0], y, v2[:, 1]), 1))
            stain = 1 + 0.09 * fractal(p, 0.7, seed + 8) + 0.11 * block
            # Rain has drawn dark streaks from the turf downwards.
            streak = step(0.15, 0.7, noise(p * np.array([1, 0.16, 1]), 0.3, seed + 11)) * step(0.1, 0.75, f)
            wet = 0.5 + 0.5 * step(-0.02, 0.36, y + 0.1 * noise(p, 0.6, 9))
            c = blend(tone, layers[(k + 1) % count], 0.35 * step(-0.2, 0.8, noise(p, 0.8, seed + 12)))
            c = blend(c, 0x8D8468, 0.4 * streak)
            c = blend(c, 0x3E4A38, (1 - wet) * 0.8)
            tones.append(np.clip(c * (light * stain * split_ * (0.55 + 0.45 * wet))[:, None], 0, 1))
            uv.append(np.stack((s / 3.3, y / 1.15 + 0.31 * k), 1))
    p, c, t = np.array(rows), np.array(tones), np.array(uv)
    # Grass settles wherever a layer steps back far enough.
    for k in range(count - 1):
        shelf = step(0.07, 0.2, ledges[k] - ledges[k + 1]) * step(-0.35, 0.25, noise(around + np.array([0, 5.0 * k, 0]), 0.8, seed + 21)) * step(0.35, 0.8, p[6 * k + 5, :, 1])
        for i, w in ((6 * k + 4, 0.35), (6 * k + 5, 1.0), (6 * k + 6, 0.9)):
            c[i] = blend(c[i], blend(0x7FA03E, 0xA9B25A, step(-0.5, 0.6, noise(p[i], 0.3, 4))) * 0.92, w * shelf)
    # The face closes under the turf and under the sea.
    p = np.concatenate((p[:1] - np.concatenate((out * 0.5, 0 * out[:, :1]), 1)[None][..., [0, 2, 1]], p, p[-1:] - np.concatenate((out * 0.35, 0 * out[:, :1]), 1)[None][..., [0, 2, 1]]))
    c, t = np.concatenate((c[:1] * 0.6, c, c[-1:])), np.concatenate((t[:1], t, t[-1:]))
    clear(p)
    # Close the loop with a seam of its own, so that the grain does not smear.
    faces = p, c, t
    p, c, t = (np.concatenate((a, a[:, :1]), 1) for a in faces)
    t[:, -1, 0] = length / 3.3
    area = 0.5 * np.sum(rim[:, 0] * np.roll(rim[:, 1], -1) - np.roll(rim[:, 0], -1) * rim[:, 1])
    h.grid("Strata", p, colors=c, uv=t, flip=area > 0)
    return faces[0][1:-1], out


def growth(h, wall, out, seed, cushions, curtains, front=lambda p: True):
    """Sea pinks on the ledges, and ivy that hangs down from the turf."""
    r = np.random.default_rng(seed)
    rows, n = wall.shape[:2]
    done = tries = 0
    while done < cushions and tries < 4000:
        tries += 1
        i, k = int(r.integers(n)), int(r.integers(2, 8))
        a, b = V(wall[6 * k + 4, i]), V(wall[6 * k + 7, i])
        d = V((out[i, 0], 0, out[i, 1]))
        if (a - b).dot(d) < 0.13 or a.y < 0.5 or not front(a):
            continue
        done += 1
        p = a.lerp(b, 0.4) + Y * 0.02
        size = r.uniform(0.09, 0.16)
        for _ in range(7):
            o = V((r.normal() * size * 0.55, 0, r.normal() * size * 0.55))
            h.ball(p + o + Y * size * 0.15, (size * 0.6, size * 0.48, size * 0.6), vary(0x6F9440, 0.12), "Leaf", n=8, k=4)
        for _ in range(int(r.integers(9, 17))):
            o = V((r.normal() * size * 0.7, size * r.uniform(0.7, 1.35), r.normal() * size * 0.7)) + d * size * 0.2
            h.rod(p + o * 0.4, p + o, 0.004, rgb(0x7FA04A), "Leaf", n=3)
            h.ball(p + o, (0.026, 0.02, 0.026), vary((0xEE9DB8, 0xF6BFD0, 0xE07FA4)[int(r.integers(3))], 0.08), "Leaf", n=5, k=4)
    for _ in range(curtains):
        for tries in range(200):
            i = int(r.integers(n))
            if front(V(wall[-1, i])):
                break
        wide, long = int(r.integers(5, 12)), r.uniform(0.7, 1.7)
        for _ in range(int(wide * long * 9)):
            u = r.normal() * 0.5
            j = (i + int(u * wide)) % n
            f = r.random() ** 1.15 * long * (1 - 0.55 * abs(u))
            y = wall[-1, j, 1] + 0.1 - f
            k = int(np.abs(wall[:, j, 1] - y).argmin())
            d = V((out[j, 0], 0, out[j, 1]))
            p = V((wall[k, j, 0], y, wall[k, j, 2])) + d * r.uniform(0.05, 0.13)
            m = (d + V((r.normal(), r.normal() + 0.5, r.normal())) * 0.3).normalized()
            side = m.cross(-Y + V((r.normal(), 0, r.normal())) * 0.5).normalized()
            down = side.cross(m)
            size = r.uniform(0.2, 0.32)
            a, b = down * size * 0.55, side * size * 0.5
            pts = [p - a - b, p + a - b + m * size * 0.15, p + a + b + m * size * 0.15, p - a + b]
            tone = blend(0x47792F, 0x8CB04A, r.random() ** 1.6) * (0.75 + 0.3 * r.random())
            h.part("Foliage", pts, [(0, 1, 2, 3)], tone, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], normals=[m] * 4, smooth=True)


def turf(h, rim, height, paint, spacing, lip=0.1, skip=None):
    """A sheet of grass over the last layer. Its edge hangs over the rim."""
    low, high = rim.min(0), rim.max(0)
    r = np.random.default_rng(12)
    xs, zs = np.arange(low[0], high[0], spacing), np.arange(low[1], high[1], spacing * 0.866)
    gx, gz = np.meshgrid(xs, zs)
    gx = gx + (np.arange(len(zs))[:, None] % 2) * spacing / 2
    pts = np.stack((gx.ravel(), gz.ravel()), 1) + r.uniform(-0.18, 0.18, (gx.size, 2)) * spacing
    # Keep the points that lie inside the coast, and off its very edge.
    a, b = rim, np.roll(rim, -1, 0)
    inside = np.zeros(len(pts), dtype=bool)
    near = np.full(len(pts), 9.0)
    for p, q in zip(a, b):
        cross = (p[1] > pts[:, 1]) != (q[1] > pts[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            x = (q[0] - p[0]) * (pts[:, 1] - p[1]) / (q[1] - p[1]) + p[0]
        inside ^= cross & (pts[:, 0] < x)
        d = q - p
        t = np.clip(((pts - p) @ d) / (d @ d), 0, 1)
        near = np.minimum(near, np.linalg.norm(pts - p - t[:, None] * d, axis=1))
    pts = pts[inside & (near > spacing * 0.6)]
    every = np.vstack((rim, pts))
    n = len(rim)
    edges = [(i, (i + 1) % n) for i in range(n)]
    verts, _, faces, *_ = delaunay_2d_cdt([Vector(p) for p in every], edges, [], 1, 1e-6)
    p2 = np.array([tuple(v) for v in verts])
    y = height(p2[:, 0], p2[:, 1])
    p = np.stack((p2[:, 0], y, p2[:, 1]), 1)
    colour, bare = paint(p)
    fs = []
    for f in faces:
        a, b, c = (p[i] for i in f)
        up = np.cross(b - a, c - a)[1]
        fs.append(tuple(f) if up > 0 else tuple(reversed(f)))
    if skip is not None:
        fs = [f for f in fs if not skip(p[list(f)].mean(0))]
    h.part("Meadow", p, fs, colors=np.clip(colour, 0, 1), alpha=bare, smooth=True)
    # The hanging edge: a soft roll of roots and grass.
    ahead, behind = np.roll(rim, -2, 0), np.roll(rim, 2, 0)
    way = unit(ahead - behind)
    out = np.stack((-way[:, 1], way[:, 0]), 1)
    if ((rim - rim.mean(0)) * out).sum() < 0:
        out = -out
    q = np.stack((rim[:, 0], 0 * rim[:, 0], rim[:, 1]), 1)
    hang = lip * (1 + 0.7 * noise(q, 0.4, 3) + 0.5 * noise(q, 0.17, 6))
    rows, cs, al = [], [], []
    yr = height(rim[:, 0], rim[:, 1])
    tone, _ = paint(np.stack((rim[:, 0], yr, rim[:, 1]), 1))
    for d, dy, k, bare_ in ((0, 0, 1, 0), (0.09, -0.012, 0.98, 0), (0.15, -0.07, 0.8, 0), (0.14, -0.16, 0.55, 0), (0.05, -0.24, 0.3, 0.6)):
        v = rim + out * (d * (0.7 + 3 * hang[:, None]))
        rows.append(np.stack((v[:, 0], yr + dy * (0.5 + 5 * hang), v[:, 1]), 1))
        clear(rows[-1], 0.12)
        cs.append(np.clip(blend(tone, 0x5D3C28, bare_) * k, 0, 1))
        al.append(np.full(n, bare_))
    area = 0.5 * np.sum(rim[:, 0] * np.roll(rim[:, 1], -1) - np.roll(rim[:, 0], -1) * rim[:, 1])
    rows, cs, al = (np.concatenate((np.array(a), np.array(a)[:, :1]), 1) for a in (rows, cs, al))
    h.grid("Meadow", rows, colors=cs, alpha=al, flip=area < 0)


def paint(p):
    """The colour of the turf, and how bare it is."""
    x, z = p[:, 0], p[:, 2]
    q = np.stack((x, 0 * x, z), 1)
    broad, small = fractal(q, 3.1, 4), noise(q, 0.7, 6)
    c = blend(0x5F9A33, 0x3F7A2B, step(-0.1, 0.7, broad))
    c = blend(c, 0x93B84A, step(0.12, 0.75, -broad + 0.35 * small))
    c = blend(c, 0xC7C065, 0.5 * step(0.42, 0.9, noise(q, 1.9, 11) + 0.3 * small))
    bare = np.zeros(len(p))
    sand, soil = rgb(0xE2C794), rgb(0x6B4730)
    for line, wide in paths:
        w = step(wide * 1.25, wide * 0.45, reach(x, z, line) + 0.09 * small)
        c = blend(c, sand * (0.93 + 0.1 * small)[:, None], w)
        bare = np.maximum(bare, w)
    beach = step(2.15, 0.9, np.hypot((x - 3.6) * 0.8, z - 2.5) + 0.2 * small)
    c = blend(c, blend(0xEFD9A8, 0xD7B77F, step(0.35, 0.1, p[:, 1])), beach)
    bare = np.maximum(bare, beach)
    apron = plate(0 * x, (5.7, 9.9, -0.9, 1), x, z, 1.0, 0.35 + 0.12 * small)
    apron = np.maximum(apron, step(2.2, 1.95, np.hypot((x - yard[0]) / 1.16, z - yard[2])))
    c = blend(c, 0xDCC9A4, apron)
    bare = np.maximum(bare, apron)
    # The keeper's kitchen garden is dug over.
    g = layout["places"]["garden"]
    bed = plate(0 * x, (g[0] - 2.35, g[0] + 2.35, g[2] - 1.5, g[2] + 1.45), x, z, 1.0, 0.22)
    c = blend(c, soil * (0.95 + 0.2 * small)[:, None], bed)
    bare = np.maximum(bare, bed)
    # Where the glass has stood for years the grass is short and pale.
    w = layout["well"]["at"]
    d = np.hypot(x - w[0], z - w[2])
    pressed = np.exp(-(((d - 1.86) / 0.16) ** 2))
    c = blend(c, 0xD9CF86, 0.85 * pressed)
    bare = np.maximum(bare, 0.42 * pressed)
    under = step(1.75, 1.3, d)
    c = blend(c, 0xDCC9A4, 0.75 * under)
    bare = np.maximum(bare, 0.8 * under)
    deck = plate(0 * x, (-10.2, 1.7, -6.4, 6.5), x, z, 1.0, 0.12)
    c = blend(c, blend(0xB9A070, 0x6E8A3C, step(0.0, 0.6, noise(q, 0.5, 21))), deck)
    bare = np.maximum(bare, deck)
    return c, bare


def islet(x, z):
    a, r = layout["rock"]["at"], layout["rock"]["radius"]
    p = np.stack((x, 0 * x, z), -1)
    d = np.hypot(x - a[0], z - a[2])
    return 1.86 - 0.28 * step(0.55 * r, 1.1 * r, d) * step(-0.5, 0.6, x - a[0]) + 0.06 * noise(p, 1.1, 9)


def islet_paint(p):
    c, _ = paint(p * np.array([1, 1, 1]) + np.array([0, 0, 30]))
    x, z = p[:, 0], p[:, 2]
    q = np.stack((x, 0 * x, z), 1)
    b = layout["bridge"]["to"]
    w = step(0.75, 0.3, reach(x, z, [(b[0] - 0.4, b[2]), (14.2, -3.4)]) + 0.1 * noise(q, 0.6, 2))
    ringed = step(2.35, 2.05, np.hypot(x - layout["tower"]["at"][0], z - layout["tower"]["at"][2]))
    bare = np.maximum(w, 0.7 * ringed)
    return blend(c, 0xE2C794, bare), bare


def boulders(h, seed):
    """Fallen blocks at the foot of the cliff, in the colours of its layers."""
    r = np.random.default_rng(seed)
    rim, _ = ring(coast, 200)
    middle = rim.mean(0)
    for i in range(0, 200, 5):
        p = rim[i]
        if (2.0 < p[0] < 10.2 and p[1] > -0.2) or r.random() < 0.25:
            continue
        d = unit(p - middle)
        for k in range(r.integers(1, 4)):
            size = r.uniform(0.22, 0.75) * (1 if k == 0 else 0.6)
            q = p + d * r.uniform(1.05, 1.9) + r.uniform(-0.7, 0.7, 2)
            tone = rgb(layers[1 + r.integers(0, 6)]) * r.uniform(0.62, 0.85)
            h.stone((q[0], r.uniform(-0.1, 0.1) * size, q[1]), (size * 1.3, size * 0.8, size), tone, "Strata",
                    V((0.3, 1, 0.2)).rotation_difference(V((r.uniform(-1, 1), 1, r.uniform(-1, 1)))), 4.5, 0.11)


def build():
    h = Make("Land")
    rim, _ = ring(coast, 640)
    top = ground(rim[:, 0], rim[:, 1])
    wall, out = cliff(h, rim, top - 0.06, 1.35, 3)
    turf(h, rim, ground, paint, 0.185)
    boulders(h, 5)
    a, r = layout["rock"]["at"], layout["rock"]["radius"]
    t = np.linspace(0, tau, 26, endpoint=False)
    k = 1 + 0.07 * np.sin(3 * t + 1) + 0.05 * np.sin(5 * t)
    small, _ = ring(np.stack((a[0] + r * k * np.cos(t), a[2] + 0.94 * r * k * np.sin(t)), 1), 300)
    islet_wall, islet_out = cliff(h, small, islet(small[:, 0], small[:, 1]) - 0.06, 1.15, 40)
    turf(h, small, islet, islet_paint, 0.185)
    h.finish()
    h = Make("Ledges")
    dock = lambda p: not (2.6 < p.x < 10.4 and p.z > -1.4) and p.z > -4.5
    growth(h, wall, out, 6, 30, 13, dock)
    growth(h, islet_wall, islet_out, 9, 11, 4, lambda p: p.z > -4.5)
    h.finish()
