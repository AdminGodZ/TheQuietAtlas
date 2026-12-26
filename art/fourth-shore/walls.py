"""The walls of the garden, one step long each, with their moon windows and gates,
the piers at their ends, the great corner bed and the stair down to the water.

A round opening is cut by the browser, because its size depends on where the slice
meets it. Only its ring is modelled here, around the origin and as wide as it gets."""

from math import cos, pi, sin, tau
import numpy as np
from mesh import Shell, blend, noise, ramp, spline, tone, unit
from beds import loops, mound, MOSS

HALF = 1.0
GATE, WINDOW = 0.84, 0.55


def spread(q):
    """The area of an outline, positive if it runs against the clock."""
    return 0.5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])


def bar(s, mat, section, x0, x1, colour=(1, 1, 1), shade=None, caps=(True, True), steps=1):
    """A closed outline (depth, height), counted against the clock when seen from
    the right, led along x. Each face has corners of its own."""
    q = np.asarray(section, dtype=float)
    k = np.ones(len(q)) if shade is None else np.asarray(shade, dtype=float)
    xs = np.linspace(x0, x1, steps + 1)
    # Whichever way it was drawn, its faces look outwards.
    ccw = spread(q) > 0
    for i in range(len(q)):
        a, b = q[i], q[(i + 1) % len(q)]
        rows = np.array([[(x, a[1], a[0]), (x, b[1], b[0])] for x in xs])
        c = np.array([[k[i]] * 3, [k[(i + 1) % len(q)]] * 3]) * tone(colour)
        s.grid(mat, rows, np.repeat(c[None], len(xs), 0), closed=False, flip=ccw)
    for x, keep_, turn in ((x0, caps[0], 1), (x1, caps[1], -1)):
        if keep_:
            s.add(mat, [(x, y, z) for z, y in q], [tuple(range(len(q)))[:: turn if ccw else -turn]], np.array([[v] * 3 for v in k]) * tone(colour))


def both(side):
    """Mirror a line of (half depth, height, shade) from the bottom up into an outline."""
    front = [(z, y) for z, y, *_ in side]
    back = [(-z, y) for z, y, *_ in reversed(side)]
    k = [(p[2] if len(p) > 2 else 1.0) for p in side]
    return front + back, k + k[::-1]


def stepped(y, z0, z1, high, n, soft=0.006):
    """Small steps outwards, the signature of this garden."""
    out = []
    for i in range(n):
        z = z0 + (z1 - z0) * (i + 1) / n
        a, b = y + high * i / n, y + high * (i + 1) / n
        out += [(z - soft, a, 0.62), (z, a + soft, 0.95), (z, b - soft * 0.4, 1.0)]
    return out


def panel(name, plain=True):
    s = Shell(name)
    foot = [(0.295, 0.0, 0.5), (0.295, 0.105, 0.95), (0.285, 0.12, 1.08), (0.262, 0.12, 0.8), (0.262, 0.195, 0.95), (0.252, 0.21, 1.08), (0.222, 0.21, 0.72)]
    body = foot + [(0.222, 0.30, 0.95), (0.222, 1.93, 1.0), (0.216, 1.945, 1.05), (0.186, 1.945, 0.6)]
    outline_, k = both(body)
    bar(s, "Planter", outline_, -HALF, HALF, shade=k)
    # A row of small glass stones in the shade of the coping.
    outline_, k = both([(0.176, 1.945, 0.6), (0.176, 2.115, 0.45)])
    bar(s, "Planter", outline_, -HALF, HALF, tone((0.35, 0.35, 0.35)), k)
    r = np.random.default_rng(3)
    n = 22
    for d in (1, -1):
        for i in range(n):
            x = -HALF + (i + 0.5) * 2 * HALF / n
            c = [tone(0xE2B25C), tone(0xDCE9E2), tone(0x7FA99A), tone(0xD9A79A)][[0, 1, 0, 2, 0, 1, 0, 3][i % 8]]
            w, h, y = 0.036, 0.055, 2.03
            z = d * 0.176
            q = [(x - w, y - h, z), (x + w, y - h, z), (x + w, y + h, z), (x - w, y + h, z)]
            f = [(x + a * 0.78, b * 0.85 + y * 0.15, z + d * 0.014) for x, a, b in ((x, -w, y - h), (x, w, y - h), (x, w, y + h), (x, -w, y + h))]
            faces = [(4, 5, 6, 7)] + [(j, (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)]
            s.add("Nacre" if i % 2 else "Brass", q + f, [g[::d] for g in faces], c * r.uniform(0.85, 1.1), smooth=False)
    top = [(0.186, 2.115, 0.5), (0.2, 2.115, 0.6)] + stepped(2.115, 0.2, 0.298, 0.24, 4) + [(0.292, 2.36, 1.1), (0.2, 2.395, 1.05), (0.06, 2.42, 1.08)]
    outline_, k = both(top)
    bar(s, "Planter", outline_, -HALF, HALF, shade=k)
    if plain:
        # A closed wall has a shallow niche of steps instead of a window.
        for d in (1, -1):
            for i, (w, y0, y1) in enumerate(((0.62, 0.52, 1.62), (0.52, 0.62, 1.52), (0.42, 0.72, 1.42))):
                z0, z1 = 0.222 + 0.016 * i, 0.222 + 0.016 * (i + 1)
                e = 0.005
                sec = [(-w, y0), (w, y0), (w, y1), (-w, y1)]
                low = [(x, y, d * z0) for x, y in sec]
                mid = [(x, y, d * (z1 - e)) for x, y in sec]
                high = [(x - np.sign(x) * e, y - np.sign(y - 1) * e, d * z1) for x, y in sec]
                for a, b, c0, c1 in ((low, mid, 0.6, 0.95), (mid, high, 0.95, 1.08)):
                    for j in range(4):
                        m = (j + 1) % 4
                        s.add("Planter", [a[j], a[m], b[m], b[j]], [(0, 1, 2, 3)[::d]], np.array([[c0] * 3, [c0] * 3, [c1] * 3, [c1] * 3]))
                s.add("Planter", high, [(0, 1, 2, 3)[::d]], tone((1.0, 1.0, 1.0)))
            for x in (-0.3, 0.3):
                s.ball("Brass", (x, 0.80, d * 0.272), 0.016, tone(0xEFBE66), 8, 5)
                s.ball("Brass", (x, 1.34, d * 0.272), 0.016, tone(0xEFBE66), 8, 5)
    s.finish()


def hoop(s, mat, r0, section, n, colour=(1, 1, 1), shade=None):
    """An outline of (outwards, depth) led around a circle in the x-y plane."""
    q = np.asarray(section, dtype=float)
    k = np.ones(len(q)) if shade is None else np.asarray(shade, dtype=float)
    a = np.arange(n) * tau / n
    for i in range(len(q)):
        p0, p1 = q[i], q[(i + 1) % len(q)]
        rows = [np.c_[(r0 + e) * np.cos(a), (r0 + e) * np.sin(a), np.full(n, z)] for e, z in (p0, p1)]
        c = np.array([np.full((n, 3), k[i]), np.full((n, 3), k[(i + 1) % len(q)])]) * tone(colour)
        s.grid(mat, rows, c, flip=spread(q) < 0)


def soft_box(e0, e1, z0, z1, b):
    """Corners of a small beam, against the clock seen along the hoop."""
    return [(e0 + b, z0), (e0, z0 + b), (e0, z1 - b), (e0 + b, z1), (e1 - b, z1), (e1, z1 - b), (e1, z0 + b), (e1 - b, z0)]


def rings():
    s = Shell("GateRing")
    hoop(s, "Nacre", GATE, soft_box(-0.045, 0.012, -0.262, 0.262, 0.008), 72, tone((0.93, 0.9, 0.88)))
    for d in (1, -1):
        z = d * np.array((0.2, 0.285))
        hoop(s, "Planter", GATE, soft_box(-0.02, 0.1, z.min(), z.max(), 0.007), 72)
        z = d * np.array((0.27, 0.297))
        hoop(s, "Brass", GATE, soft_box(0.030, 0.050, z.min(), z.max(), 0.004), 72, tone(0xF0BC66))
    s.finish()
    s = Shell("GateRingFar")
    hoop(s, "Nacre", GATE, [(-0.045, -0.26), (-0.045, 0.26), (0.0, 0.26), (0.0, -0.26)], 32, tone((0.93, 0.9, 0.88)))
    hoop(s, "Planter", GATE, [(-0.03, -0.285), (-0.03, 0.285), (0.1, 0.285), (0.1, -0.285)], 32)
    s.finish()
    for name, c in (("RoseRing", (0xE7A79C, 0xF4CFC4)), ("DewRing", (0x7FB9AE, 0xC4E2D8))):
        s = Shell(name + "Far")
        hoop(s, "Nacre", WINDOW, [(-0.02, -0.25), (-0.02, 0.25), (0.05, 0.25), (0.05, -0.25)], 28, blend(*c, 0.4))
        s.finish()
        s = Shell(name)
        hoop(s, "Planter", WINDOW, soft_box(-0.012, 0.05, -0.245, 0.245, 0.006), 72, tone((0.8, 0.8, 0.8)))
        r = np.random.default_rng(len(name))
        n = 52
        # Small glass stones set edge to edge, the way a ring of mosaic is laid.
        for i in range(n):
            a0, a1 = tau * (i + 0.06) / n, tau * (i + 0.94) / n
            c0 = blend(*c, r.uniform()) * r.uniform(0.86, 1.08)
            pts, b = [], 0.12
            for e, z, f in ((-0.02, 0.236, 0), (0.046, 0.236, 0), (-0.014, 0.262, 1), (0.040, 0.262, 1)):
                for a in (a0 + (a1 - a0) * b * f, a1 - (a1 - a0) * b * f):
                    pts.append(((WINDOW + e) * cos(a), (WINDOW + e) * sin(a), z))
            pts = np.array(pts)
            faces = [(4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            s.add("Nacre", pts, faces, c0, smooth=False)
            s.add("Nacre", pts * (1, 1, -1), [f[::-1] for f in faces], c0, smooth=False)
            # The lining carries the same stones.
            e = -0.02
            q = [((WINDOW + e) * cos(a), (WINDOW + e) * sin(a), z) for a, z in ((a0, -0.232), (a1, -0.232), (a1, 0.232), (a0, 0.232))]
            s.add("Nacre", q, [(3, 2, 1, 0)], c0 * 0.9, smooth=False)
        s.finish()


def pier():
    """The end of a wall comes down in steps, and carries a bowl of rain."""
    s = Shell("Pier")
    for i, (w, y0, y1) in enumerate(((0.52, 0.0, 0.42), (0.44, 0.42, 0.78), (0.36, 0.78, 1.10), (0.28, 1.10, 1.38))):
        b = 0.014
        loops(s, "Planter", [(w, y0, 0.02, 0.55), (w, y0 + 0.05, 0.02, 0.9), (w, y1 - b, 0.02, 1.0), (w - b * 0.4, y1 - b * 0.3, 0.02, 1.08), (w - b, y1, 0.02, 1.08), (w - 0.10, y1, 0.02, 0.72)], n=3, cap=i == 3)
        loops(s, "Brass", [(w - 0.078, y1 - 0.002, 0.02, 0.8), (w - 0.078, y1 + 0.013, 0.02, 1.0), (w - 0.094, y1 + 0.013, 0.02, 1.0)], 0xE9B760, 3)
    s.finish()
    s = Shell("Bowl")
    s.turn("Granite", [(0.10, 0.0), (0.13, 0.02), (0.12, 0.05), (0.20, 0.10), (0.255, 0.17), (0.27, 0.235), (0.262, 0.25), (0.245, 0.25), (0.235, 0.235), (0.20, 0.19)], tone((0.72, 0.69, 0.64)), 40)
    s.turn("Water", [(0.236, 0.222), (0.12, 0.222), (0.004, 0.222)], tone((1, 1, 1)), 32, caps=(False, True))
    s.finish()


def corner():
    """Where the two walls meet stands the oldest tree, in a bed of its own."""
    s = Shell("CornerBed")
    b = 0.02
    loops(s, "Planter", [(0.99, 0.0, 0.03, 0.5), (0.99, 0.10, 0.03, 0.95), (0.975, 0.115, 0.03, 1.08), (0.95, 0.115, 0.03, 0.7)])
    loops(s, "Planter", [(0.95, 0.115, 0.04, 0.6), (0.95, 0.2, 0.04, 0.95), (0.95, 0.60, 0.04, 1.0), (0.94, 0.61, 0.04, 0.7)])
    loops(s, "Brass", [(0.945, 0.61, 0.04, 0.8), (0.945, 0.632, 0.04, 1.0)], 0xE7B565)
    loops(s, "Planter", [(0.93, 0.632, 0.04, 0.6), (0.965, 0.632, 0.04, 0.8), (0.965, 0.70, 0.04, 1.0), (0.99, 0.70, 0.04, 0.85), (0.99, 0.80 - b, 0.04, 1.0), (0.99 - b, 0.80, 0.04, 1.08), (0.86 + b, 0.80, 0.03, 1.0), (0.86, 0.80 - b, 0.03, 0.9), (0.86, 0.66, 0.03, 0.4)])
    s.finish()
    n = 30
    g = np.linspace(-1, 1, n)
    x, z = np.meshgrid(g, g, indexing="ij")
    # Moss climbs the roots of the tree.
    near = np.exp(-(x**2 + z**2) / 0.12)
    y = 0.72 + mound(x, z, 0.16, 9) + 0.10 * near
    rows = np.stack((x * 0.856, y, z * 0.856), -1)
    t = 0.5 + 0.5 * noise(rows, 0.3, 4) + 0.3 * noise(rows, 0.09, 5)
    s = Shell("CornerMoss")
    s.grid("Bed", rows, blend(0x35501F, 0x86A23E, ramp(0.1, 1.0, t)) * (0.55 + 0.45 * ramp(0.72, 0.8, y))[..., None], closed=False)
    s.finish()


STEPS = 11


def stair():
    """Down to the water. Every tread is a slab that lies free on a narrower core.
    Outwards is +z; the piece is 2.5 m deep around its own middle."""
    s = Shell("Stair")
    deep, high, w = 2.5, 3.24, 0.80
    run, rise = deep / STEPS, high / STEPS
    core = []
    for i in range(STEPS):
        z0, z1 = -deep / 2 + run * i, -deep / 2 + run * (i + 1)
        y = -rise * i - 0.012
        t = 0.095
        b = 0.012
        sec = [(z1 + 0.03, y - t + b), (z1 + 0.03, y - b), (z1 + 0.03 - b, y), (z0 + 0.004, y), (z0 + 0.004, y - t), (z1 + 0.03 - b, y - t)]
        # Treads step to the left and to the right in turns, one foot after the other.
        off = 0.07 * (1 if i % 2 else -1)
        bar(s, "Planter", sec, -w + off, w + off, shade=[0.8, 1.0, 1.1, 0.95, 0.6, 0.6])
        for x in (-w + off + 0.05, w + off - 0.05):
            s.ball("Brass", (x, y + 0.001, (z0 + z1) / 2 + 0.05), (0.014, 0.006, 0.014), tone(0xEFBE66), 8, 5)
        core.append((z1 - 0.05, y - t))
        core.append((z1 - 0.05, y - t - rise + (0 if i < STEPS - 1 else -0.4)))
    # The core is one slanted beam with teeth, from the walk down into the water.
    def under(z):
        return -0.52 - (z + deep / 2) * high / deep

    top = [(-deep / 2, -0.10)] + core[:-1]
    end = (core[-2][0], under(core[-2][0]) - 0.05)
    q = (top + [end, (-deep / 2, under(-deep / 2))])[::-1]
    grey = tone((0.88, 0.88, 0.88))
    bar(s, "Planter", q, -w + 0.16, w - 0.16, shade=[0.55, 0.55] + [0.66] * (len(q) - 2), colour=grey, caps=(False, False))
    for x, d in ((-w + 0.16, -1), (w - 0.16, 1)):
        for i in range(STEPS):
            z0, z1 = -deep / 2 if i == 0 else core[2 * i - 1][0], core[2 * i][0]
            y1 = core[2 * i][1]
            f = [(x, under(z0), z0), (x, under(z1), z1), (x, y1, z1), (x, y1, z0)]
            s.add("Planter", f, [(0, 1, 2, 3)[::-d]], np.array([[0.72] * 3, [0.72] * 3, [0.8] * 3, [0.8] * 3]) * grey)
    s.finish()


def build():
    panel("Wall")
    panel("WallOpen", False)
    rings()
    pier()
    corner()
    stair()
