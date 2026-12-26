"""Behind the hill, where no player has to look: a stair in the chalk, and the boat of
whoever comes on some nights to keep the white hare white."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from kit import cells, chisel, edge, lay, mesh, whole
from land import weather
from ornament import lantern
from sculpt import Clay, noise, ramp, rows
from studio import I, TIM, Model, Q, V, X, Y, Z, bez, dims

# The stair begins at the edge of the turf and goes down along the cliff, away from the moon.
first, rise, tread, count = 2.7, 0.196, 0.36, 13
quay, brink = 0.4, -4.05
oak, tar, lead = 0xDCCBB0, 0x2C2523, 0xBDB9AC
hemp = 0xA8946C


def around():
    """The foot of the cliff behind the hill, as z for an x."""
    hx, hz = dims["hill"]["at"]
    a = np.linspace(pi - 0.75, pi + 0.75, 400)
    r = edge(a)
    x, z = r * np.sin(a) + hx, r * np.cos(a) + hz
    k = np.argsort(x)
    return x[k], z[k]


def wall(x):
    return float(np.interp(x, *around()))


def level(x):
    """Height of the step at a place along the stair."""
    i = np.floor((first - np.asarray(x)) / tread)
    y = dims["hill"]["foot"] - 0.07 - rise * np.clip(i + 1, 0, count)
    return np.maximum(y, quay)


def stair():
    c = Clay((brink - 0.25, -0.7, wall(0) - 1.95), (first + 1.15, 3.12, wall(0) + 1.5), 0.031)
    p = c.p
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    # Metres in front of the cliff. The hill bends away to both sides.
    out = np.interp(x, *around()) - z
    foot = ramp(1.2, -0.5, y)
    landing = ramp(-1.75, -2.25, x)
    broad = 1.02 + 0.5 * landing + 0.22 * foot + 0.07 * noise(p * rows((1, 0.6, 1)), 0.9, 71)
    broad = broad - 0.75 * ramp(first + 0.35, first + 1.1, x) - 0.5 * ramp(brink + 0.7, brink - 0.1, x)
    face = out - broad
    # Blocks and beds, as in the cliff behind it.
    for size, tall, depth, seed in ((0.62, 1.15, 0.12, 21), (0.24, 0.44, 0.045, 22)):
        k, du, dv = cells(x / size + 0.12 * y, y / tall + 40, seed)
        lean = np.random.default_rng(seed + 5).uniform(-1, 1, (4096, 3))
        face = face - depth * (lean[k, 0] + 0.9 * lean[k, 1] * du + 0.8 * lean[k, 2] * dv)
    ends = np.maximum(x - first - 1.05 + 0.1 * noise(p, 0.5, 72), brink + 0.1 * noise(p, 0.5, 73) - x)
    # Every step is hollow in the middle, where the feet go.
    way = 0.48 + 0.12 * landing
    worn = 0.045 * np.exp(-(((out - way) / 0.24) ** 2)) * (1 - 0.7 * landing)
    along = ((first - x) / tread) % 1
    nose = 0.02 * ramp(0.8, 1, along) * (x > brink + 1.9)
    top = y - (level(x) - worn - nose + 0.012 * noise(p, 0.2, 74))
    c.d = np.maximum(np.maximum(face, ends), top).astype(np.float32)
    # Splashes and frost have rounded all edges, and broken a few.
    r = Random(8)
    for i in range(7):
        k = r.randrange(1, count)
        at = first - tread * k
        q = r.uniform(0.05, 0.11)
        c.carve((at, float(level(at - 0.05)) + 0.02, wall(at) - 1.0 - r.uniform(-0.05, 0.12)), (q * 1.5, q, q * 1.3), soft=0.05)
    c.d += (0.016 * noise(p, 0.1, 75) + 0.03 * noise(p, 0.34, 76) * ramp(0, 0.12, -top)).astype(np.float32)
    q, f, n = whole(*c.skin(46000, 1))
    tone = weather(q, n, 2.9)
    flat = ramp(0.75, 0.95, n[:, 1])
    gone = np.interp(q[:, 0], *around()) - q[:, 2]
    # Trodden clean in the middle, green in the corners.
    tone = lay(tone, 0xF6F3E8, 0.8 * flat * np.exp(-(((gone - 0.5) / 0.3) ** 2)) * ramp(0.3, 0.6, q[:, 1]))
    tone = lay(tone, 0x6F7F62, 0.55 * flat * ramp(0.2, 0.02, gone) * ramp(0.4, 0.8, q[:, 1]))
    mesh("Stair", q, f, tone, "Chalk")


def rail():
    """A rope along the wall, for wet days, and a ring to tie a boat to."""
    h = Model("Rail")
    # It begins at a post in the turf, and runs just below the edge until there is wall enough.
    x = first + 0.55
    foot = V((x, dims["hill"]["foot"] - 0.2, wall(x) + 0.16))
    h.turn(TIM, foot, [(0.05, 0), (0.052, 0.75), (0.046, 1.0), (0.03, 1.03)], oak, Q(X, -pi / 2) @ Q(X, -0.06), 14)
    pins = [foot + V((-0.045, 0.84, -0.06))]
    for i in range(5):
        x = first - 0.62 - i * 0.84
        at = V((x, min(float(level(x)) + 0.92, 2.66), wall(x) + 0.02))
        eye = at + V((0, 0, -0.34))
        h.rod(at + V((0, 0.02, 0.35)), eye, 0.014, 0x6B625C, I, n=8)
        h.pipe(eye + V((0, -0.028, -0.008)), 0.028, 0.0075, 0x6B625C, I, Q(Y, pi / 2), 16, k=7)
        pins.append(eye + V((0, -0.034, -0.008)))
    line = []
    for a, b in zip(pins, pins[1:]):
        for j in range(12):
            f = j / 12
            line.append(a.lerp(b, f) - V((0, 0.4 * f * (1 - f), 0)))
    line.append(pins[-1])
    end = pins[-1]
    line += [end + V((-0.03, -0.1, -0.01)), end + V((-0.035, -0.24, 0.0)), end + V((-0.02, -0.4, 0.01))]
    h.tube(line, 0.0135, hemp, "Reeds", 8, twist)
    h.ball(end + V((-0.02, -0.42, 0.01)), (0.026, 0.034, 0.026), hemp, "Reeds")
    # A post on the quay, polished by ropes.
    x = -3.45
    z = wall(x) - 1.12
    h.turn(TIM, (x, quay - 0.1, z), [(0.075, 0), (0.078, 0.3), (0.066, 0.4), (0.063, 0.47), (0.08, 0.53), (0.08, 0.57), (0.05, 0.6)], oak, Q(X, -pi / 2) @ Q(X, 0.05), 20)
    for j in range(3):
        h.pipe((x, quay + 0.31 + 0.028 * j, z), 0.075, 0.014, hemp, "Reeds", Q(X, pi / 2 + 0.06 * (j - 1)), 24)
    h.finish()


def twist(t, a, s):
    """Three strands, laid to the right."""
    k = cos(3 * (a - 180 * t))
    return s * (1 + 0.16 * k), 0.86 + 0.2 * k


long, beam_ = 3.3, 0.66


def ribs_line(t):
    """Half breadth, keel and gunwale of the boat at a share of its length from the stern."""
    wide = beam_ * (0.62 + 0.38 * sin(pi * min(1, 0.18 + 0.68 * t))) * (1 - max(0, (t - 0.45) / 0.55) ** 2.4) ** 0.72
    low = 0.035 * (2 * t - 0.9) ** 2 + 0.34 * max(0, (t - 0.86) / 0.14) ** 2.4
    high = 0.47 + 0.05 * (1 - t) ** 2 + 0.17 * t**2.6
    return wide, low, high


def rib(t, u):
    """A point of the hull: u runs from the keel to the gunwale."""
    wide, low, high = ribs_line(t)
    flare = sin(pi / 2 * min(1, u) ** 0.72) ** 1.15
    return V((0.022 + (wide - 0.022) * flare, low + (high - low) * u**1.35, long * (t - 0.5)))


def breadth(t, y):
    """Half the space between the planks at a height inside the boat."""
    _, low, high = ribs_line(t)
    return rib(t, ((max(0, y - low) / (high - low)) ** (1 / 1.35))).x - 0.014 if y > low else 0


def boat():
    """A small working boat of overlapping planks, with everything a hill needs in it."""
    h = Model("Boat")
    r = Random(31)
    n, strakes, thick = 26, 7, 0.013
    edge_ = [j / strakes for j in range(strakes + 1)]
    for s in (-1, 1):
        for j in range(strakes):
            a, b = [], []
            for i in range(n + 1):
                t = i / n * 0.997
                lo, hi = rib(t, edge_[j]), rib(t, edge_[j + 1] + (0.03 if j < strakes - 1 else 0))
                way = (hi - lo).normalized()
                n_ = V((way.y, -way.x, 0)).normalized()
                a.append((lo + n_ * thick * 1.9, hi + n_ * thick * 0.95))
                b.append((lo + n_ * thick * 0.9, hi - n_ * thick * 0.05))
            tone = lead if j == strakes - 1 else 0x54504C if j == strakes - 2 else tar
            shade = 1 + 0.16 * (r.random() - 0.5)
            put = lambda q: V((q.x * s, q.y, q.z))
            for (one, two), colour in (((a, a), tone), ((b, b), oak)):
                pts, uv, cols = [], [], []
                for i in range(n + 1):
                    worn = 0.82 + 0.25 * r.random()
                    for q, v in ((one[i][0], 0), (one[i][0].lerp(one[i][1], 0.5), 0.5), (two[i][1], 1)):
                        pts.append(put(q))
                        uv.append((q.z / 2.1 + j * 0.37, j * 0.13 + v * 0.07))
                        cols.append((shade * (0.72 + 0.28 * v) * worn,) * 3)
                faces = []
                for i in range(n):
                    for m in range(2):
                        k = i * 3 + m
                        f = (k, k + 1, k + 4, k + 3)
                        faces.append(f if (s > 0) == (colour is tone) else f[::-1])
                # Tar and white lead outside, bare oak inside.
                h.part("Reeds" if colour is tone else TIM, pts, faces, colour, uv, cols, True)
            for pick in (0, 1):
                pts = [put(q) for i in range(n + 1) for q in (a[i][pick], b[i][pick])]
                faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
                if (s > 0) == bool(pick):
                    faces = [f[::-1] for f in faces]
                h.part("Reeds", pts, faces, tone if pick else 0x1A1513)
        # Bent ribs, riveted through every plank, and a rail on top.
        for i in range(11):
            t = 0.06 + 0.8 * i / 10
            path = [rib(t, 0.02 + 0.95 * m / 9) for m in range(10)]
            path = [V(((q.x - 0.012) * s, q.y + 0.006, q.z)) for q in path]
            h.tube(path, 0.0135, scaled(oak, 0.86), TIM, 6)
        rail_ = [rib(i / 24 * 0.985, 1) for i in range(25)]
        rail_ = [V(((q.x + 0.004) * s, q.y + 0.004, q.z)) for q in rail_]
        h.tube(rail_, 0.021, scaled(oak, 1.12), TIM, 8)
        for t in (0.47,):
            q = rib(t, 1)
            h.box((q.x * s, q.y + 0.026, q.z), (0.034, 0.03, 0.22), oak)
            for d in (-0.035, 0.035):
                h.rod((q.x * s, q.y + 0.03, q.z + d), (q.x * s, q.y + 0.125, q.z + d), 0.0095, 0xB79A72, TIM, n=8)
    # Keel, stem and the flat stern.
    keel = [V((0, ribs_line(t)[1] - 0.02, long * (t - 0.5))) for t in [i / 30 for i in range(31)]]
    h.tube(keel, 0.026, tar, "Reeds", 6)
    top = V((0, ribs_line(1)[2] + 0.07, long * 0.5 + 0.035))
    stem = [bez((0, -0.005, long * 0.36), (0, 0.03, long * 0.47), (0, 0.3, long * 0.5 + 0.01), top, i / 12) for i in range(13)]
    h.tube(stem, 0.028, scaled(tar, 1.2), "Reeds", 8)
    side = [rib(0, u / 12) for u in range(13)]
    out = [V((-q.x, q.y, q.z)) for q in reversed(side)] + [V((q.x, q.y, q.z)) for q in side[1:]]
    for z, turn in ((-0.024, 1), (0.012, -1)):
        pts = [q + V((0, 0, z)) for q in out]
        f = tuple(range(len(pts)))
        h.part("Reeds" if turn > 0 else TIM, pts, [f if turn > 0 else f[::-1]], tar if turn > 0 else oak)
    band = [q + V((0, 0, z)) for q in out for z in (-0.024, 0.012)]
    h.part(TIM, band, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(out) - 1)], tar)
    h.tube([out[0], out[0].lerp(out[-1], 0.5) + V((0, 0.03, 0)), out[-1]], 0.02, scaled(oak, 1.1), TIM, 8)
    # Boards to stand on and to sit on.
    # They lie above the waterline and leave no gap, or the sea would stand in the boat.
    shares = [0.004 + 0.9 * i / 36 for i in range(37)]
    bilge = [V((s * breadth(t, 0.148), 0.148, long * (t - 0.5))) for t in shares for s in (-1, 1)]
    h.part(TIM, bilge, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(36)], 0x1C1815)
    for i in range(-4, 5):
        inside = [t for t in shares if breadth(t, 0.17) > abs(i) * 0.1 + 0.03]
        a, b = long * (inside[0] - 0.5) + 0.02, long * (inside[-1] - 0.5) - 0.02 * r.random()
        tone = scaled(oak, 0.78 + 0.22 * r.random())
        h.box((i * 0.1, 0.168, (a + b) / 2), (0.092, 0.014, b - a), tone)
    for t, deep in ((0.1, 0.34), (0.42, 0.2), (0.74, 0.2)):
        wide, _, high = ribs_line(t)
        inside = rib(t, 0.7).x
        h.box((0, high * 0.7 + 0.03, long * (t - 0.5)), (inside * 2 + 0.01, 0.024, deep), scaled(oak, 1.05))
    # The oars are shipped, blades towards the bow.
    for s in (-1, 1):
        a, b = V((0.2 * s, 0.415, -1.05)), V((0.17 * s, 0.47, 1.02))
        h.tube([a.lerp(b, i / 10) for i in range(11)], [0.016, 0.017, 0.02] + [0.021] * 6 + [0.018, 0.014], 0xB79A72, TIM, 8)
        h.ball(b + V((-0.01 * s, 0.012, 0.16)), (0.062, 0.009, 0.25), 0xC6AC84, TIM, Q(Y, -0.02 * s) @ Q(X, -0.03), 14, 8)
    kit(h, r)
    h.finish()


def scaled(c, k):
    return tuple(a * k for a in rows_of(c))


def rows_of(c):
    from paint import linear

    return linear(c)


def kit(h, r):
    """A bucket of fresh chalk, the rammer that beats it into the turf, rope and a lantern."""
    at = V((0.24, 0.176, -0.62))
    h.turn(TIM, at, [(0.105, 0), (0.135, 0.25), (0.122, 0.25), (0.1, 0.05), (0.0, 0.045)], oak, Q(X, -pi / 2), 22, smooth=False)
    for y, w in ((0.05, 0.112), (0.19, 0.13)):
        h.pipe(at + V((0, y, 0)), w, 0.006, 0x5B5350, I, Q(X, pi / 2), 26)
    h.pipe(at + V((0, 0.23, 0)), 0.132, 0.006, 0x5B5350, I, Q(Y, 0.5), 20, pi, 0)
    for i in range(26):
        d, a = 0.088 * r.random() ** 0.5, r.uniform(0, tau)
        k = r.uniform(0.022, 0.042)
        lump(h, at + V((d * cos(a), 0.215 + 0.045 * (1 - d / 0.09) + 0.01 * r.random(), d * sin(a))), k, r)
    # The rammer leans on the seat, its foot white from work.
    foot, tip = V((-0.27, 0.27, -0.9)), V((-0.33, 0.63, 0.34))
    h.rod(foot, tip, 0.0175, 0xB79A72, TIM, 0.0145, 10)
    way = (foot - tip).normalized()
    turn = Z.rotation_difference(way)
    h.turn(TIM, foot - way * 0.05, [(0.052, 0), (0.06, 0.02), (0.062, 0.13), (0.055, 0.15)], oak, turn, 16)
    h.turn("Reeds", foot + way * 0.082, [(0.0635, 0), (0.0635, 0.045), (0.05, 0.072)], 0xEFECE0, turn, 16)
    # A coil in the bow, and the line that goes ashore.
    c = V((0, 0.182, 0.86))
    coil = []
    for i in range(130):
        a = i * tau / 22
        d = 0.15 - 0.012 * (i // 22) + 0.006 * sin(i * 1.7)
        coil.append(c + V((d * cos(a), 0.0045 * i / 5, d * sin(a) * 0.9)))
    h.tube(coil, 0.0125, hemp, "Reeds", 7)
    lantern(h, V((0.0, 0.5, -1.36)), 0.085, enamel=0x2B2F33)


def lump(h, at, k, r):
    pts, faces = [], []
    n = 7
    for j in range(5):
        t = pi * (j / 4 - 0.5)
        for i in range(n):
            a = tau * i / n + j * 0.4
            d = k * r.uniform(0.8, 1.2)
            pts.append((d * cos(a) * cos(t), d * 0.8 * sin(t), d * sin(a) * cos(t)))
            if j:
                u, v = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.append((u, u + n, v + n, v))
    h.part("Reeds", pts, faces, 0xF2EFE4, at=at)


def build():
    stair()
    rail()
    boat()
