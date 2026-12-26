"""The model table with its tray of sea, and the bench in front of it."""

from kit import *
from mathutils import Quaternion as Q

OAK, DARK, WARM, PALE = 0xB57B42, 0x92603A, 0xC98F52, 0xDDB47C
BRASS = 0xDDAA4C


def leg(h, x, z, y0, y1, r=0.1, tone=OAK):
    """A turned leg: square where the rails join, with a vase and rings between."""
    t = y1 - y0
    h.board((x, y1 - 0.34, z), (x, y1, z), 2 * r, 2 * r, tone, "Oak", X, 0.014)
    h.board((x, y0 + 0.08, z), (x, y0 + 0.3, z), 1.8 * r, 1.8 * r, tone, "Oak", X, 0.014)
    shape = [(0.62, 0.0), (0.9, 0.02), (0.98, 0.06), (0.7, 0.09), (0.92, 0.13), (1.0, 0.3), (0.86, 0.5), (0.56, 0.74), (0.5, 0.82), (0.86, 0.86), (0.92, 0.9), (0.66, 0.94), (0.72, 1.0)]
    a, b = y0 + 0.3, y1 - 0.34
    lathe(h, "Oak", (x, a, z), [(r * w, (b - a) * f) for w, f in shape], vary(tone, 0.05), None, 20, [0.8, 1, 1.05, 0.75, 0.95, 1.05, 1, 0.95, 0.85, 1.08, 1.05, 0.8, 0.9])
    lathe(h, "Oak", (x, y0, z), [(r * 0.5, 0), (r * 0.8, 0.02), (r * 0.86, 0.05), (r * 0.6, 0.082)], vary(tone, 0.05), None, 18)
    del t


def knob(h, at, r=0.032, out=Z):
    q = Z.rotation_difference(V(out))
    h.turn("Brass", at, [(r * 1.25, 0), (r * 1.2, 0.006), (r * 0.4, 0.01), (r * 0.36, 0.022), (r * 0.9, 0.034), (r, 0.046), (r * 0.72, 0.06), (r * 0.05, 0.065)], rgb(BRASS), q, 16)


def table():
    t = layout["table"]
    x0, x1 = t["x"]
    z0, z1 = t["z"]
    top, floor = t["top"], layout["terrace"]["y"]
    h = Make("Table")
    # Five broad planks between two breadboard ends.
    n = 5
    for i in range(n):
        w = (z1 - z0) / n
        h.board((x0 + 0.2, top - 0.045, z0 + w * (i + 0.5)), (x1 - 0.2, top - 0.045, z0 + w * (i + 0.5)), w - 0.008, 0.09, vary(WARM, 0.06), "Oak", Y, 0.014, 6)
    for x in (x0 + 0.1, x1 - 0.1):
        h.board((x, top - 0.045, z0 - 0.02), (x, top - 0.045, z1 + 0.02), 0.2, 0.094, vary(OAK, 0.05), "Oak", Y, 0.016, 3)
        for i in range(5):
            z = z0 + (z1 - z0) * (i + 0.5) / 5
            h.rod((x, top - 0.002, z), (x, top + 0.004, z), 0.014, rgb(0x6B4326), "Oak", n=8)
    for x in (x0 + 0.3, x1 - 0.3):
        for z in (z0 + 0.26, z1 - 0.26):
            leg(h, x, z, floor + 0.01, top - 0.09, 0.105)
        h.board((x, top - 0.24, z0 + 0.3), (x, top - 0.24, z1 - 0.3), 0.05, 0.26, OAK, "Oak", Y, 0.012, 3)
        h.board((x, floor + 0.2, z0 + 0.3), (x, floor + 0.2, z1 - 0.3), 0.08, 0.12, OAK, "Oak", Y, 0.012, 3)
    mid = (z0 + z1) / 2
    h.board((x0 + 0.3, floor + 0.2, mid), (x1 - 0.3, floor + 0.2, mid), 0.1, 0.13, OAK, "Oak", Y, 0.014, 5)
    h.board((x0 + 0.3, top - 0.24, z0 + 0.26), (x1 - 0.3, top - 0.24, z0 + 0.26), 0.05, 0.26, OAK, "Oak", Y, 0.012, 5)
    # Three shallow drawers for paper and paint.
    h.board((x0 + 0.3, top - 0.38, z1 - 0.26), (x1 - 0.3, top - 0.38, z1 - 0.26), 0.06, 0.035, OAK, "Oak", Y, 0.008, 5)
    span = (x1 - x0 - 0.8) / 3
    h.board((x0 + 0.3, top - 0.23, z1 - 0.28), (x1 - 0.3, top - 0.23, z1 - 0.28), 0.03, 0.28, 0x7A4F2D, "Oak", Y, 0.004, 5)
    for i in range(3):
        x = x0 + 0.4 + span * (i + 0.5)
        h.board((x - span / 2 + 0.02, top - 0.23, z1 - 0.23), (x + span / 2 - 0.02, top - 0.23, z1 - 0.23), 0.05, 0.24, vary(WARM, 0.06), "Oak", Y, 0.016, 2)
        for d in (-0.32, 0.32):
            knob(h, (x + d, top - 0.23, z1 - 0.205))
    # The tray that holds the sea: a moulded frame with brass corners.
    m = layout["model"]
    a0, a1, b0, b1 = tray()
    y = m["table"][1]
    for p, q, up in (((a0, b1), (a1, b1), 0), ((a0, b0), (a1, b0), 0), ((a0, b0), (a0, b1), 1), ((a1, b0), (a1, b1), 1)):
        a, b = V((p[0], 0, p[1])), V((q[0], 0, q[1]))
        d = (b - a).normalized()
        out = V((0, 0, 1 if p[1] == b1 else -1)) if not up else V((1 if p[0] == a1 else -1, 0, 0))
        section = [(-0.055, -0.02), (-0.055, 0.045), (-0.03, 0.062), (0.0, 0.06), (0.018, 0.045), (0.03, 0.02), (0.058, 0.01), (0.066, -0.02), (0.05, -0.06), (0.062, -0.12), (0.075, y * 0 - 0.18)]
        rows = []
        for end, w in ((a, -1), (b, 1)):
            rows.append([tuple(end + out * u + d * (w * u) + Y * (y + v)) for u, v in section])
        rows = [rows[0]] + [[tuple(V(p).lerp(V(q), f)) for p, q in zip(*rows)] for f in np.linspace(0.02, 0.98, 9)] + [rows[1]]
        shade = [[[k] * 3 for k in (0.6, 0.95, 1.1, 1.1, 1.0, 0.75, 1.1, 1.05, 0.75, 1.0, 0.8)]] * len(rows)
        uv = [[(i / 10 * (b - a).length / 3.1, 0.31 + 0.045 * j) for j in range(len(section))] for i in range(len(rows))]
        h.grid("Oak", rows, vary(DARK, 0.04), shade, uv, face=Y + out)
    for x in (a0, a1):
        for z in (b0, b1):
            sx, sz = (1 if x == a1 else -1), (1 if z == b1 else -1)
            for dx, dz in ((0.2, 0.05), (0.05, 0.2)):
                h.slab((x + sx * (0.02 - dx / 2), y + 0.063, z + sz * (0.02 - dz / 2)), (dx, 0.007, dz), BRASS, "Brass", None, 0.002)
            h.pin((x - sx * 0.005, y + 0.066, z - sz * 0.005), 0.012, BRASS, "Brass", Y)
    h.board(((a0 + a1) / 2 - 0.32, y - 0.09, b1 + 0.066), ((a0 + a1) / 2 + 0.32, y - 0.09, b1 + 0.066), 0.01, 0.09, BRASS, "Brass", Y, 0.004)
    h.letters("Scale 1 : 7", ((a0 + a1) / 2, y - 0.092, b1 + 0.0715), 0.062, 0x33241A)
    for s in (-1, 1):
        h.pin(((a0 + a1) / 2 + 0.29 * s, y - 0.09, b1 + 0.07), 0.009, 0x7A5630, "Brass", Z)
    things(h, top)
    h.finish()


def tray():
    """The inner frame of the tray: west, east, north and south."""
    return -3.27, 1.46, 1.53, 4.6


def things(h, top):
    """What stays lying around on the model table."""
    # A pot of brushes and a jar with a few trees that still need a place.
    x, z = -3.08, 1.18
    del x, z


def curl(h, at, r=0.05, turns=1.4, w=0.05, tone=0xE9C48C, axis=None, seed=0):
    """A shaving: a thin ribbon of wood, rolled up by the plane."""
    q = Q(Y, random.uniform(0, tau)) @ Q(X, random.uniform(-0.5, 0.5))
    n = int(9 * turns)
    rows = []
    for i in range(n + 1):
        a = tau * turns * i / n
        k = r * (0.45 + 0.55 * i / n)
        for_row = []
        for s in (-1, 1):
            p = V((k * cos(a), k * sin(a) + r * 0.8, s * w / 2 + 0.02 * a / tau * r / 0.05))
            for_row.append(tuple(V(at) + q @ p))
        rows.append(for_row)
    # Both sides of the ribbon show.
    tone = vary(tone, 0.08)
    h.grid("Oak", rows, tone)
    h.grid("Oak", rows, tone * 0.82, flip=True)


def plane(h, at, turn, size=1.0):
    """A wooden smoothing plane with its iron and wedge."""
    q = Q(Y, turn)
    p = lambda x, y, z: V(at) + q @ V((x * size, y * size, z * size))
    h.board(p(-0.2, 0.05, 0), p(0.2, 0.05, 0), 0.115 * size, 0.1 * size, 0xA9693A, "Oak", Y, 0.012, 3)
    h.board(p(0.005, 0.07, 0), p(-0.075, 0.215, 0), 0.065 * size, 0.01 * size, 0xB9BEC2, "Steel", q @ V((1, 0.5, 0)), 0.002)
    h.board(p(-0.012, 0.08, 0), p(-0.062, 0.2, 0), 0.06 * size, 0.026 * size, 0x7A4A28, "Oak", q @ V((1, 0.5, 0)), 0.006)
    horn = arc([p(0.13, 0.09, 0), p(0.145, 0.15, 0), p(0.17, 0.19, 0), p(0.205, 0.2, 0)], 9)
    h.tube(horn, [0.026 * size, 0.024 * size, 0.022 * size, 0.022 * size, 0.022 * size, 0.022 * size, 0.022 * size, 0.018 * size, 0.008 * size], rgb(0x7A4A28), "Oak", 10)


def chisel(h, a, b, tone=0xC58B4E):
    a, b = V(a), V(b)
    d = (b - a).normalized()
    c = a.lerp(b, 0.42)
    q = Z.rotation_difference(d)
    r = 0.026
    h.turn("Oak", a, [(r * 0.6, 0), (r * 0.95, 0.012), (r, 0.05), (r * 0.82, 0.1), (r * 0.62, 0.15), (r * 0.7, (c - a).length)], rgb(tone), q, 12)
    h.turn("Brass", c - d * 0.02, [(r * 0.75, 0), (r * 0.75, 0.025), (r * 0.5, 0.03)], rgb(BRASS), q, 12)
    h.board(c, b, 0.032, 0.009, 0xC3C8CC, "Steel", Y, 0.002)


def jar(h, at, r, t, tone, m="Gloss", rim=1.05):
    lathe(h, m, at, [(r * 0.8, 0), (r * 0.96, t * 0.03), (r, t * 0.12), (r, t * 0.78), (r * 0.9, t * 0.86), (r * 0.92, t * 0.93), (r * rim, t * 0.97), (r * rim, t), (r * 0.86, t), (r * 0.82, t * 0.9), (r * 0.8, t * 0.4)], rgb(tone), None, 24, [0.7, 0.85, 1, 1, 0.9, 0.85, 1.05, 1.05, 0.7, 0.4, 0.2])


def bench():
    t = layout["bench"]
    x0, x1 = t["x"]
    z0, z1 = t["z"]
    top, floor = t["top"], layout["terrace"]["y"]
    h = Make("Bench")
    # One great slab in front, a tool well and a rail behind.
    h.board((x0, top - 0.065, z1 - 0.34), (x1, top - 0.065, z1 - 0.34), 0.68, 0.13, 0xCB9558, "Oak", Y, 0.022, 9)
    h.board((x0 + 0.02, top - 0.1, z0 + 0.15), (x1 - 0.02, top - 0.1, z0 + 0.15), 0.29, 0.05, 0xB98448, "Oak", Y, 0.01, 7)
    h.board((x0, top - 0.06, z0 + 0.02), (x1, top - 0.06, z0 + 0.02), 0.045, 0.15, 0xB37B42, "Oak", Y, 0.012, 7)
    for x in (x0 + 0.02, x1 - 0.02):
        h.board((x, top - 0.07, z0), (x, top - 0.07, z1), 0.055, 0.145, 0xA9713C, "Oak", Y, 0.012, 2)
    for x in (x0 + 0.42, x1 - 0.42):
        for z, lean in ((z0 + 0.12, -0.04), (z1 - 0.16, 0.04)):
            h.board((x, floor + 0.02, z + lean), (x, top - 0.13, z), 0.16, 0.13, vary(OAK, 0.05), "Oak", X, 0.018, 2)
        h.board((x, floor + 0.24, z0 + 0.12), (x, floor + 0.24, z1 - 0.16), 0.07, 0.15, OAK, "Oak", Y, 0.014)
    h.board((x0 + 0.3, floor + 0.25, (z0 + z1) / 2), (x1 - 0.3, floor + 0.25, (z0 + z1) / 2), 0.06, 0.17, OAK, "Oak", Y, 0.014, 5)
    # Offcuts and rolled plans on the shelf below.
    for i in range(5):
        z = z0 + 0.18 + 0.13 * i
        h.board((x0 + 0.5, floor + 0.36, z), (x1 - 0.5 - random.uniform(0, 1.2), floor + 0.36, z), 0.12, 0.03, vary(PALE, 0.1), "Oak", Y, 0.006, 4)
    # The leg vice, with a wooden screw and a bar through its head.
    x = x0 + 0.42
    h.board((x, floor + 0.14, z1 + 0.13), (x, top + 0.02, z1 + 0.1), 0.2, 0.09, 0xA66B38, "Oak", X, 0.024, 4)
    h.rod((x, top - 0.24, z1 - 0.1), (x, top - 0.24, z1 + 0.2), 0.045, rgb(0x8A5A33), "Oak", n=16)
    h.ball((x, top - 0.24, z1 + 0.25), (0.075, 0.075, 0.07), rgb(0xA66B38), "Oak", n=18, k=10)
    h.rod((x - 0.24, top - 0.3, z1 + 0.25), (x + 0.24, top - 0.18, z1 + 0.25), 0.017, rgb(0xC58B4E), "Oak", n=10)
    for d in (-1, 1):
        h.ball((x + 0.24 * d, top - 0.24 + 0.06 * d, z1 + 0.25), (0.028, 0.028, 0.028), rgb(0xC58B4E), "Oak", n=10, k=6)
    # Tools in the well.
    plane(h, (x0 + 0.75, top - 0.075, z0 + 0.16), 0.08, 0.85)
    chisel(h, (-1.9, top - 0.045, z0 + 0.1), (-1.45, top - 0.05, z0 + 0.17))
    chisel(h, (-1.95, top - 0.045, z0 + 0.2), (-1.55, top - 0.05, z0 + 0.22), 0x9C5E31)
    jar(h, (-0.2, top - 0.075, z0 + 0.16), 0.075, 0.15, 0x2F6FA8)
    for i in range(6):
        a = tau * i / 6 + 0.3
        foot = V((-0.2 + 0.03 * cos(a), top - 0.03, z0 + 0.16 + 0.03 * sin(a)))
        tip = foot + V((0.055 * cos(a), 0.24 + 0.04 * (i % 3), 0.055 * sin(a)))
        h.rod(foot, tip, 0.007, vary((0.55, 0.25, 0.08), 0.3), "Paint", 0.005, 6)
        h.turn("Paint", tip, [(0.006, 0), (0.011, 0.018), (0.009, 0.045), (0.001, 0.06)], rgb([0x3A2B22, 0xC9532F, 0x2F7E86, 0xE2B24A, 0x3A2B22, 0xE9E0CC][i]), Z.rotation_difference((tip - foot).normalized()), 8)
    # A glue pot in its water bath.
    lathe(h, "Steel", (0.62, top - 0.075, z0 + 0.155), [(0.07, 0), (0.095, 0.01), (0.1, 0.09), (0.106, 0.1), (0.085, 0.104), (0.08, 0.13), (0.09, 0.138), (0.07, 0.138), (0.066, 0.1)], rgb(0x5B5552), None, 22, [0.8, 0.9, 1, 1.1, 0.9, 1, 1.1, 0.8, 0.5])
    h.rod((0.62, top + 0.02, z0 + 0.155), (0.7, top + 0.27, z0 + 0.13), 0.009, rgb(0xB98448), "Paint", n=7)
    # A strip of drawing paper with the outline of everything that belongs here.
    paper(h, x0 + 0.1, x1 - 0.08, z1 - 0.62, z1 - 0.07, top + 0.004)
    for i in range(26):
        a = random.uniform(x0 + 0.3, x1 - 0.2)
        curl(h, (a, top - 0.07, z0 + random.uniform(0.06, 0.26)), random.uniform(0.02, 0.036), random.uniform(0.8, 1.7), random.uniform(0.03, 0.05))
    for i in range(34):
        a, b = random.uniform(x0 - 0.3, x1), random.uniform(z1 - 0.1, z1 + 0.45)
        curl(h, (a, floor + 0.004, b), random.uniform(0.022, 0.045), random.uniform(0.7, 1.8), random.uniform(0.03, 0.06), 0xE2B77C)
    h.finish()


def paper(h, x0, x1, z0, z1, y):
    n = 60
    rows, shade = [], []
    for k in range(5):
        z = z0 + (z1 - z0) * k / 4
        row, tone = [], []
        for i in range(n + 1):
            f = i / n
            x = x0 + (x1 - x0) * f
            lift = 0.05 * max(0, abs(f - 0.5) * 2 - 0.965) / 0.035 * (1 if k < 3 else 0.4)
            row.append((x, y + lift + 0.001 * sin(9 * f + k), z + 0.004 * sin(23 * f)))
            tone.append([1 - 0.05 * (k in (0, 4)) - 0.02 * sin(31 * f + 3 * k)] * 3)
        rows.append(row)
        shade.append(tone)
    h.grid("Paint", rows, 0xF1E7CF, shade, face=Y)
    from things import outlines

    places = layout["places"]["bench"]
    ink = 0x3B6E9E
    for at, lines in zip(places, outlines()):
        for line, closed in lines:
            pts = [V((at[0] + u, y + 0.003, at[2] + v)) for u, v in line]
            if closed:
                pts = pts + pts[:1]
            left, right = [], []
            for i, p in enumerate(pts):
                a = pts[i - 1] if i else (pts[-2] if closed else pts[0])
                b = pts[i + 1] if i < len(pts) - 1 else (pts[1] if closed else pts[-1])
                d = (b - a).normalized()
                s = V((-d.z, 0, d.x)) * 0.0042 * random.uniform(0.75, 1.2)
                left.append(tuple(p + s))
                right.append(tuple(p - s))
            h.grid("Paint", [left, right], ink)
            h.grid("Paint", [left, right], ink, flip=True)


def perch():
    """The old crate that brings him up to the height of the table."""
    m = layout["maker"]
    q, k = Q(Y, m["turn"]), m["size"]
    at = lambda x, y, z: V((m["at"][0], 0, m["at"][2])) + q @ V((x * k, y, z * k))
    low, top = layout["terrace"]["y"] + 0.02, m["at"][1]
    h = Make("Perch")
    for i in range(4):
        z = -0.33 + 0.25 * i
        h.board(at(-0.78, top - 0.03, z), at(0.78, top - 0.03, z), 0.235 * k, 0.06, vary(0xB98A55, 0.08), "Oak", Y, 0.012, 3)
    for s in (-1, 1):
        for i in range(2):
            y = low + 0.085 + 0.165 * i
            h.board(at(-0.74, y, 0.045 + 0.45 * s), at(0.74, y, 0.045 + 0.45 * s), 0.035, 0.15, vary(0xA9713C, 0.08), "Oak", Y, 0.01, 2)
            h.board(at(0.74 * s, y, -0.38), at(0.74 * s, y, 0.47), 0.035, 0.15, vary(0xA9713C, 0.08), "Oak", Y, 0.01, 2)
        for x in (-0.68, 0.68):
            for y in (0.09, 0.25):
                h.pin(at(x, low + y, 0.514), 0.014, 0x6B6A6A, "Steel", q @ Z)
    h.finish()


def build():
    table()
    bench()
    perch()
