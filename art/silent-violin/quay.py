"""The tailpiece. It came loose with the strings and floats across the tail as a
quay, still tied to the end button by its gut. Its wide end has swung out to sea."""

from math import cos, pi, sin, tau
import numpy as np
import form
from mesh import Shell, blend, fill, inset, knots, noise, tone
from studio import dims

EBONY, BRASS, OLD = tone(0xB7A190), tone(0xE6B45C), tone(0x8A5A26)
WIDE, NARROW = -2.62, 2.55


def half_width(x):
    return knots(x, [(-2.7, 1.14), (-1.6, 1.19), (-0.4, 1.0), (0.9, 0.76), (2.0, 0.63), (2.7, 0.57)])


def deck(x, z):
    """Height of the quay over the water. It is vaulted, and has a raised nut."""
    w = half_width(x)
    y = 0.3 + 0.27 * (1 - np.clip(z / w, -1, 1) ** 2) - 0.05 * form.ramp(0.5, 2.6, x)
    nut = np.exp(-(((x + 2.3) / 0.085) ** 4))
    return y + 0.075 * nut


def outline():
    x = np.linspace(WIDE + 0.16, NARROW - 0.1, 90)
    side = np.c_[x, half_width(x)]
    a = np.linspace(0, 1, 26)[1:-1]
    # Both ends are gently bowed, with round corners.
    end = np.c_[NARROW - 0.1 + 0.1 * np.sin(a * pi) ** 0.45 + 0.05 * np.sin(a * pi), side[-1, 1] * np.cos(a * pi)]
    start = np.c_[WIDE + 0.16 - 0.16 * np.sin(a * pi) ** 0.42 - 0.12 * np.sin(a * pi), -side[0, 1] * np.cos(a * pi)]
    return form.even(np.r_[side, end, (side * (1, -1))[::-1], start], 0.055)


def keyhole(z):
    """A round hole for the knot and a slot to pull the string into."""
    r, w = 0.088, 0.032
    a = np.linspace(0.38, tau - 0.38, 22)
    ring = np.c_[-1.67 - r * np.cos(a), z - r * np.sin(a)]
    slot = [(-1.8, z + w), (-1.9, z + w), (-2.0, z + w * 0.9), (-2.025, z), (-2.0, z - w * 0.9), (-1.9, z - w), (-1.8, z - w)]
    return form.even(np.r_[ring, slot], 0.026)


def tailpiece():
    s = Shell("Quay")
    rim = outline()
    holes = [keyhole(z) for z in (-0.78, -0.27, 0.27, 0.78)]
    inner = inset(rim, 0.075)
    wider = [inset(h, -0.016, 1) for h in holes]
    pts, faces = fill([inner], wider, 0.075)

    def top(q, lift=0.0):
        return np.c_[q[:, 0], deck(q[:, 0], q[:, 1]) + lift, q[:, 1]]

    def paint(p, k=1.0):
        n = noise(p, 0.9, 41) * 0.5 + noise(p, 0.2, 42) * 0.35
        c = EBONY * (0.78 + 0.36 * n[:, None])
        # Trodden grey down the middle, salt towards the water.
        way = np.exp(-((p[:, 2] / 0.34) ** 2)) * form.ramp(-1.2, -0.2, p[:, 0])
        c = blend(c, tone(0xE2D3BE), 0.3 * way * (0.4 + n))
        return blend(c, tone(0xC9C2AC), 0.6 * form.ramp(0.24, 0.05, p[:, 1]) * (0.5 + 0.8 * n)) * k

    p = top(pts)
    s.add("Ebony", p, faces, paint(p), pts[:, :2] * 0.34)
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rim, axis=0), axis=1))]
    rows, colours, uv = [], [], []
    for k, (d, y) in enumerate(((0.075, 0.0), (0.045, -0.006), (0.018, -0.026), (0.0, -0.06), (0.0, -0.13), (0.03, -0.22), (0.09, -0.42), (0.2, -0.7))):
        q = inset(rim, d, 1) if d else rim
        p = np.c_[q[:, 0], np.minimum(deck(q[:, 0], q[:, 1]), 0.42) + y, q[:, 1]]
        if k == 0:
            p = top(inner)
        rows.append(p)
        colours.append(paint(p))
        uv.append(np.c_[along * 0.34, np.full(len(along), 0.1 * k)])
    s.loft("Ebony", rows, np.array(colours), np.array(uv), flip=True)
    # The underside. One sees it when the quay is lifted out of the water.
    q, faces = fill([inset(rim, 0.2, 1)], (), 0.2)
    p = np.c_[q[:, 0], np.minimum(deck(q[:, 0], q[:, 1]), 0.42) - 0.7, q[:, 1]]
    s.add("Ebony", p, [tuple(f)[::-1] for f in faces], paint(p, 0.8), q * 0.34)
    for h, g in zip(holes, wider):
        rows = [top(g), top(h, -0.012), top(h, -0.1), top(h, -0.24)]
        tones = np.stack([np.tile(EBONY * k, (len(h), 1)) for k in (0.9, 0.6, 0.35, 0.15)])
        s.loft("Ebony", rows, tones, flip=True)
    # A hair of brass let into the nut.
    z = np.linspace(-1.12, 1.12, 50)
    for side in (-1, 1):
        x = np.full(50, -2.3 + side * 0.058)
        s.tube("Gilt", np.c_[x, deck(x, z) + 0.002, z], 0.009, BRASS, 6)
    # Eyes of bone where the gut goes in, and two mooring rings.
    for z in (-0.21, 0.21):
        s.turn("Nacre", (NARROW + 0.02, 0.27, z), (1, 0, 0), [(0.07, 0.0), (0.105, 0.02), (0.11, 0.045), (0.085, 0.06), (0.062, 0.05), (0.06, 0.0)], 0xE9DDC2, 24)
    for x, side in ((1.45, 1), (-1.0, -1)):
        z = side * (float(half_width(x)) - 0.16)
        y = float(deck(x, z))
        s.turn("Gilt", (x, y - 0.01, z), (0, 1, 0), [(0.06, 0), (0.058, 0.014), (0.03, 0.022), (0.022, 0.05), (0, 0.055)], OLD, 18)
        a = np.linspace(0, tau, 26)
        s.tube("Gilt", np.c_[x + 0.075 * np.cos(a), y + 0.062 + 0.05 * np.sin(a), z + side * (0.045 - 0.055 * np.sin(a))], 0.012, BRASS, 8, caps=False)
    barnacles(s, rim)
    s.finish()


def barnacle(s, at, up, r, seed):
    """Six plates leaning together round a dark mouth."""
    g = np.random.default_rng(seed)
    n = 18
    a = np.arange(n) * tau / n
    rib = 1 + 0.12 * np.cos(6 * a + g.random() * 6) + 0.05 * np.cos(13 * a + g.random() * 6)
    up = np.array(up) / np.linalg.norm(up)
    side = np.cross(up, (0.3, 1, 0.2))
    side /= np.linalg.norm(side)
    other = np.cross(up, side)
    rows, tones = [], []
    pale = blend(tone(0xE8E0CC), tone(0xB9AE96), g.random())
    for k, y, c in ((1.0, -0.1, 0.55), (0.95, 0.12, 0.75), (0.74, 0.5, 0.95), (0.52, 0.8, 1.05), (0.42, 0.84, 0.9), (0.34, 0.7, 0.3), (0.0, 0.5, 0.12)):
        q = r * k * (rib if k > 0.4 else 1 + 0 * rib)
        rows.append(np.asarray(at) + (q * np.cos(a))[:, None] * side + (q * np.sin(a))[:, None] * other + r * y * up)
        tones.append(np.tile(pale * c, (n, 1)))
    s.loft("Shell", rows, np.array(tones))


def barnacles(s, rim):
    g = np.random.default_rng(77)
    centre = rim.mean(0)
    for cluster in (0.09, 0.31, 0.44, 0.7, 0.86):
        i = int(cluster * len(rim))
        for _ in range(9):
            j = int(i + g.normal(0, 4.5)) % len(rim)
            p, q = rim[j], rim[(j + 1) % len(rim)]
            out = np.array([q[1] - p[1], -(q[0] - p[0])])
            out = out / np.linalg.norm(out)
            out = out if out @ (p - centre) > 0 else -out
            barnacle(s, (p[0] + 0.002 * out[0], 0.05 + 0.15 * g.random(), p[1] + 0.002 * out[1]), (out[0], 0.25, out[1]), 0.026 + 0.03 * g.random(), g.integers(999))


THREAD = 0.118  # the screw climbs this far with every turn


def tuner():
    """The fine tuner, as big as a capstan. The game turns the wheel and lets it
    climb, so that the bare thread below it shows how high the note is."""
    s = Shell("TunerPost")
    y = float(deck(0, 0)) - 0.02
    plate = [(0.5, 0), (0.5, 0.03), (0.475, 0.055), (0.36, 0.062), (0.345, 0.08), (0.3, 0.13), (0.27, 0.2), (0.265, 0.26), (0.29, 0.275),
             (0.295, 0.31), (0.27, 0.33), (0.2, 0.332), (0.185, 0.32), (0.18, 0.2)]
    tones = np.array([OLD, OLD, BRASS, BRASS * 0.8, OLD * 0.8, OLD, BRASS * 0.9, BRASS, OLD, BRASS, BRASS, BRASS * 0.8, OLD * 0.4, OLD * 0.2])
    s.turn("Gilt", (0, y, 0), (0, 1, 0), plate, tones, 64)
    for a in np.arange(6) * tau / 6 + 0.26:
        c = (0.425 * cos(a), y + 0.056, 0.425 * sin(a))
        s.turn("Gilt", c, (0, 1, 0), [(0.04, 0), (0.038, 0.016), (0.024, 0.026), (0, 0.028)], BRASS, 14)
    s.finish()

    # The screw, with a real thread.
    t = Shell("TunerScrew")
    r, n = 0.125, 36
    length = 1.66
    turns = length / THREAD
    a = np.linspace(0, turns * tau, int(turns * n) + 1)
    lay = a / tau * THREAD
    profile = [(r - 0.03, 0.0), (r - 0.026, 0.22), (r, 0.42), (r + 0.002, 0.58), (r - 0.026, 0.78), (r - 0.03, 1.0)]
    rows, tones = [], []
    for q, f in profile:
        rows.append(np.c_[q * np.cos(a), lay + f * THREAD - 1.15, q * np.sin(a)])
        tones.append(np.tile(OLD * 0.45 if q < r - 0.01 else BRASS, (len(a), 1)))
    t.loft("Gilt", rows, np.array(tones), closed=False, flip=False)
    # The wheel. Its rim is milled, five spokes are cast into it.
    top = 0.62
    m = 180
    b = np.arange(m) * tau / m
    knurl = 0.5 + 0.5 * np.cos(60 * b)
    ring, tones = [], []
    for k, h, c in ((0.5, -0.05, 0.6), (0.6, -0.078, 0.8), (0.655, -0.07, 0.9), (0.685, -0.045, 0.7), (0.69, 0.0, 0.75), (0.685, 0.045, 0.75),
                    (0.655, 0.07, 1.0), (0.6, 0.078, 1.05), (0.515, 0.05, 0.95), (0.485, 0.0, 0.7), (0.5, -0.05, 0.6)):
        q = k - (0.02 * (1 - knurl) if 0.67 < k else 0)
        ring.append(np.c_[q * np.cos(b), np.full(m, top + h), q * np.sin(b)])
        tones.append(np.outer(1 - 0.45 * (1 - knurl) * (k > 0.67), BRASS * c))
    t.loft("Gilt", ring, np.array(tones), flip=False)
    hub = [(0.0, -0.13), (0.19, -0.13), (0.21, -0.1), (0.21, 0.07), (0.19, 0.1), (0.14, 0.115), (0.12, 0.16), (0.075, 0.2), (0, 0.21)]
    t.turn("Gilt", (0, top, 0), (0, 1, 0), hub, np.array([OLD, OLD, BRASS, BRASS, BRASS, OLD, BRASS, BRASS, BRASS]), 44)
    for i in range(5):
        c = i * tau / 5
        u = np.linspace(0, 1, 16)
        reach = 0.17 + 0.36 * u
        bend = 0.32 * np.sin(u * pi * 0.9)
        path = np.c_[reach * np.cos(c + bend), top + 0.012 * np.sin(u * pi), reach * np.sin(c + bend)]
        t.tube("Gilt", path, 0.05 - 0.022 * np.sin(u * pi) ** 0.7, BRASS * 0.95, 14, caps=False)
    # One bead of pearl on the rim, so that a turn can be seen.
    t.turn("Nacre", (0.595, top + 0.074, 0), (0, 1, 0), [(0.05, 0), (0.044, 0.024), (0.025, 0.038), (0, 0.042)], 0xF4EFE2, 20)
    t.finish()


def place(x, y, z):
    """From the quay's own frame to that of the violin."""
    a = dims["quay"]["turn"]
    ox, oz = dims["quay"]["at"]
    return (ox + x * cos(a) + z * sin(a), y, oz - x * sin(a) + z * cos(a))


def gut():
    """The loop of gut that still ties the quay to the end button."""
    s = Shell("Tailgut")
    button = np.array([0, 0.5, 11.62])
    strand = []
    for z in (0.21, -0.21):
        lane = 0.12 if z > 0 else -0.12
        a, b, c = (np.array(place(*q)) for q in ((NARROW - 0.1, 0.27, z), (NARROW + 0.24, 0.2, z), (NARROW + 0.62, 0.03, z * 0.9)))
        strand.append([a, b, c, np.array([2.1 + lane * 0.3, 0.02, 11.98 - lane * 1.2]), np.array([1.1 + lane * 0.3, 0.04, 12.22 - lane * 1.4])])
    hook = [button + np.array([0.36 * cos(t), 0.36 * sin(t), 0.1 * (0.5 - (t + 0.35) / 3.85)]) for t in np.linspace(-0.35, 3.5, 13)]
    path = np.array(strand[0] + hook + strand[1][::-1])
    k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    t = np.linspace(0, k[-1], 260)
    p = np.stack([knots(t, np.c_[k, path[:, i]], False) for i in range(3)], axis=1)
    g = noise(p, 0.3, 12)
    s.tube("Gut", p, 0.062, np.repeat(blend(tone(0xE2B874), tone(0xB07A3C), g)[:, None], 12, 1), 12)
    s.finish()


def boat():
    """Half a mussel shell with a gull's feather for a sail."""
    s = Shell("Boat")
    n, m = 64, 20
    a = np.arange(n) * tau / n
    # Pointed at the stern, wide towards the bow.
    r = 0.36 + 0.36 * ((np.cos(a) + 1) / 2) ** 0.8 * 1.0
    x0 = r * np.cos(a) * 1.12 - 0.05
    z0 = r * np.sin(a) * 0.86
    out, inn, co, ci = [], [], [], []
    for k in range(m):
        f = k / (m - 1)
        depth = -0.27 * (1 - f**2.4) ** 0.62
        swirl = np.c_[-0.28 + (x0 + 0.28) * f, np.zeros(n), z0 * f]
        ring_ = 0.5 + 0.5 * np.sin(38 * f**1.5)
        q = swirl + (0, 1, 0) * np.full((n, 1), depth + 0.285) + np.c_[0 * a, 0.05 * f * np.cos(a) ** 2, 0 * a]
        out.append(q - (0, 0.012, 0))
        inn.append(q + (0, 0.004, 0))
        co.append(np.tile(blend(tone(0x141C33), tone(0x3C4A68), ring_ * 0.6 * f) * 1.0, (n, 1)))
        g = noise(q, 0.18, 9)
        ci.append(blend(blend(tone(0xF2EEE6), tone(0xBFD0DC), g), tone(0x4A4F8C), form.ramp(0.72, 0.97, np.full(n, f)) * 0.85))
    s.loft("Shell", out, np.array(co), flip=False)
    s.loft("Shell", inn, np.array(ci), flip=True)
    s.loft("Shell", [out[-1], (out[-1] + inn[-1]) / 2 * (1.008, 1, 1.008), inn[-1]], tone(0x2A3050), flip=False)
    # A thwart from a splinter of spruce, and the quill stepped through it.
    u = np.linspace(-1, 1, 9)
    rows = []
    for v in u:
        b = np.arange(12) * tau / 12
        rows.append(np.c_[0.12 + 0.075 * np.sign(np.cos(b)) * np.abs(np.cos(b)) ** 0.4, 0.2 + 0.018 * np.sign(np.sin(b)) * np.abs(np.sin(b)) ** 0.4, np.full(12, v * 0.43)])
    s.loft("Pale", rows, 0xD9B07C, caps=(True, True), flip=True)
    t = np.linspace(0, 1, 40)
    spine = np.c_[0.12 - 0.34 * t**2.2, 0.03 + 1.62 * t, 0.05 * np.sin(2 * t)]
    s.tube("Pale", spine, 0.017 * (1 - 0.86 * t), 0xF4E6C6, 8)
    way = np.gradient(spine, axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    fine = np.linspace(0.17, 1.0, 150)
    for side, wide in ((1, 0.21), (-1, 0.13)):
        p0 = np.stack([np.interp(fine, t, spine[:, i]) for i in range(3)], axis=1)
        w = wide * np.sin(np.clip((fine - 0.17) / 0.83, 0, 1) ** 0.62 * pi) ** 0.55
        # The barbs have parted in a few places.
        for at, deep in ((0.34, 0.5), (0.61, 0.35), (0.83, 0.42)):
            w = w * (1 - deep * np.exp(-(((fine - at - 0.02 * side) / 0.008) ** 2)))
        rows, tones = [], []
        for f in np.linspace(0, 1, 7):
            back = np.stack([np.interp(np.clip(fine + 0.09 * f, 0, 1), t, spine[:, i]) for i in range(3)], axis=1)
            q = back * f + p0 * (1 - f)
            q = q + np.c_[-0.06 * np.sin(f * 1.6) * w / wide, 0 * w, side * w * f]
            rows.append(q)
            grey = form.ramp(0.62, 0.95, fine + 0.05 * f)
            stripe = 0.92 + 0.08 * np.sin(fine * 420)
            tones.append(blend(tone(0xFBF6EA), tone(0x59616B), grey * 0.85) * stripe[:, None])
        s.loft("Feather", rows, np.array(tones), closed=False)
    s.finish()


def build():
    tailpiece()
    tuner()
    gut()
    boat()
