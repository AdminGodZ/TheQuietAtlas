"""Neck, fingerboard, peg box, scroll, pegs and the four loose strings."""

from math import cos, pi, sin, tau
import numpy as np
import form
from body import AMBER, BLACK, CHESTNUT, GOLD
from mesh import Shell, blend, noise, tone

NUT = -18.05
END = -10.45  # where the fingerboard stops, just over the edge of the belly
CROWN = 0.2
DECK = form.EDGE + 0.66  # top of the fingerboard at its sides
EBONY = tone(0x6E5E56)


def half_width(z):
    """Half the width of the fingerboard."""
    return np.interp(z, (NUT, END), (0.86, 1.2))


def deck(x, z):
    """Height of the fingerboard. Playing has worn a hollow under each string."""
    w = half_width(z)
    y = DECK + CROWN * (1 - (x / w) ** 2)
    for i in range(4):
        way = string_x(i, z)
        hold = 0.4 + 0.6 * np.exp(-(((z + 15.6) / 1.7) ** 2))
        y = y - 0.02 * hold * np.exp(-(((x - way) / 0.07) ** 2))
    return y


def string_x(i, z):
    return (i - 1.5) * np.interp(z, (NUT, END), (0.37, 0.5))


def fingerboard():
    f = Shell("Fingerboard")
    zs = np.r_[np.linspace(END, END - 0.12, 4), np.linspace(END - 0.3, NUT, 60)]
    u = np.linspace(-1, 1, 65)
    rows, colours = [], []
    for z in zs:
        lip = 0.055 * (1 - min(1, (END - z) / 0.1)) ** 2
        w = half_width(z)
        x = u * (w - lip)
        y = deck(x, z) - lip
        top = np.c_[x, y, np.full(65, z)]
        side = [(w - lip + 0.004, DECK - 0.03 - lip), (w, DECK - 0.09), (w, DECK - 0.3), (w - 0.04, DECK - 0.33)]
        right = [(a, b, z) for a, b in side]
        left = [(-a, b, z) for a, b in side[::-1]]
        under = [(a, DECK - 0.33 + 0.1 * (1 - (a / w) ** 2) * (z > -11.3), z) for a in np.linspace(w - 0.2, -w + 0.2, 9)]
        ring = np.r_[top, right, under, left]
        rows.append(ring)
        n = noise(ring, 0.9, 21) * 0.5 + noise(ring, 0.16, 22) * 0.35
        # Bare, polished wood where fingers have come down for centuries.
        touch = np.zeros(len(ring))
        for i in range(4):
            for at in (-17.35, -16.7, -16.1, -15.55, -15.05, -14.6):
                touch += np.exp(-(((ring[:, 0] - string_x(i, at)) / 0.13) ** 2) - ((z - at) / 0.16) ** 2)
        c = EBONY * (0.82 + 0.3 * n[:, None])
        colours.append(blend(c, tone(0xA58E7C), 0.55 * np.clip(touch, 0, 1) * (0.7 + n)))
    rows, colours = np.array(rows), np.array(colours)
    uv = np.stack(np.meshgrid(zs * 0.22, np.linspace(0, 1.2, rows.shape[1]), indexing="ij"), axis=-1)
    f.loft("Ebony", rows, colours, uv, caps=(True, True), flip=False)
    # The nut, with a notch for each string.
    rows = []
    for x in np.linspace(-0.9, 0.9, 73):
        y = DECK + CROWN * (1 - (x / 0.9) ** 2) * 0.96 + 0.1
        for i in range(4):
            y -= 0.075 * np.exp(-(((x - string_x(i, NUT)) / 0.05) ** 4))
        edge = 1 - 0.06 * form.ramp(0.8, 0.9, abs(x))
        rows.append([(x, DECK - 0.36, NUT + 0.02), (x, y * edge - 0.1, NUT + 0.02), (x, y * edge - 0.02, NUT - 0.01), (x, y * edge, NUT - 0.08),
                     (x, y * edge - 0.02, NUT - 0.19), (x, y * edge - 0.12, NUT - 0.25), (x, DECK - 0.36, NUT - 0.26)])
    f.loft("Ebony", rows, 0x8A7566, caps=(True, True), flip=True)
    f.finish()


# The outer line of neck, peg box and scroll, seen from the side as (z, y).
CENTRE = np.array([-24.35, 1.86])
FIRST, TURN = 2.12, 0.585  # radius of the outermost turn, and how much of it is left after each
LAST = 2.42 * tau


def radius(a):
    """Radius of the spiral at an angle from its lowest point."""
    return FIRST * TURN ** (np.asarray(a) / tau)


BACK = np.array([(-11.0, 0.6), (-12.2, 0.98), (-14.5, 1.03), (-16.8, 0.98), (-18.1, 0.78), (-19.5, 0.42),
                 (-21.0, 0.06), (-22.6, -0.18), (-24.35, -0.26)])


def back(z):
    t = np.interp(-np.asarray(z, dtype=float), -BACK[:, 0], np.arange(len(BACK)))
    return form.spline(np.arange(len(BACK)), BACK[:, 1], t)


def neck():
    """Maple, rounded for a hand, widening into the heel that meets the ribs."""
    n = Shell("Neck")
    zs = np.r_[np.linspace(-10.95, -12.3, 12), np.linspace(-12.6, -18.1, 28)]
    rows, colours, uvs = [], [], []
    k = 40
    for z in zs:
        w = half_width(z) - 0.015
        heel = form.ramp(-12.35, -11.0, z)
        low = back(z) * (1 - heel) - 0.9 * heel
        top = DECK - 0.33
        t = np.linspace(0, pi, k)
        x = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (0.8 - 0.3 * heel) * w * (1 + 0.1 * heel)
        y = top - (top - low) * np.sin(t) ** (0.85 - 0.35 * heel)
        rows.append(np.c_[x, y, np.full(k, z)])
        q = rows[-1]
        g = noise(q, 0.9, 31) * 0.5 + noise(q, 0.22, 32) * 0.4
        # The varnish ends where the player's hand slides. The wood is bare and golden.
        bare = form.ramp(-12.2, -12.9, z) * form.ramp(-18.4, -17.4, z)
        c = blend(blend(AMBER, CHESTNUT, 0.45 + 0.5 * g), GOLD * 1.05 * (0.92 + 0.2 * g[:, None]), bare * np.ones(k))
        wet = form.ramp(0.42, 0.05, y + 0.12 * g)
        colours.append(blend(c, tone(0x3A3F2A), wet))
        uvs.append(np.c_[np.full(k, z * 0.16), t * 0.3])
    n.loft("Maple", rows, np.array(colours), np.array(uvs), closed=False, flip=False)
    n.finish()


def box_width(z):
    """Half the width of the peg box, from the nut to the throat."""
    t = form.ramp(NUT - 0.2, -23.4, z)
    return 1.02 - 0.32 * t


def brim(z):
    """Top edge of the cheeks. It dips a little and runs in under the scroll."""
    t = np.clip((NUT - 0.25 - z) / 4.6, 0, 1)
    return DECK - 0.06 - 0.38 * np.sin(pi * t * 0.62) ** 1.2


FLUTES = 21


def flute(u, w):
    """Two hollows carved side by side along the back, with a sharp spine."""
    a = np.abs(u) / 0.84
    return np.where(a < 1, 0.1 * w * np.sin(pi * a) ** 1.0, 0)


def peg_box():
    b = Shell("Pegbox")
    zs = np.linspace(NUT - 0.02, -23.3, 46)
    rows, colours, uvs = [], [], []
    for z in zs:
        w, low, top = box_width(z), back(z), brim(z)
        inner = w - 0.3
        end = form.ramp(-21.9, -22.9, z)
        start = form.ramp(NUT - 0.62, NUT - 0.3, z)
        bed = low + 0.42 + (top - low - 0.42) * max(end, start)
        u = np.linspace(-1, 1, FLUTES)
        under = np.c_[u * w * 0.9, low + flute(u, w)]
        right = [(w * 0.965, low + 0.02), (w, low + 0.1), (w + 0.03, (low + top) / 2), (w, top - 0.1), (w - 0.05, top - 0.015), (w - 0.1, top)]
        inside = [(inner + 0.05, top), (inner, top - 0.05), (inner - 0.02, bed + 0.12 * (1 - end)), (inner - 0.12, bed)]
        half = np.array(right + inside)
        ring = np.r_[under, half, half[::-1] * (-1, 1)]
        q = np.c_[ring, np.full(len(ring), z)]
        rows.append(q)
        g = noise(q, 0.8, 41) * 0.5 + noise(q, 0.2, 42) * 0.4
        c = blend(AMBER * 1.05, CHESTNUT, 0.35 + 0.55 * g)
        c = blend(c, BLACK * 1.2, chamfer(len(ring)) * 0.9)
        dark = np.zeros(len(ring))
        dark[FLUTES + 8 : FLUTES + 12] = 1
        c = blend(c, tone(0x2A140B), dark * 0.75)
        colours.append(blend(c, tone(0x2C3324), form.ramp(0.36, 0.02, ring[:, 1] + 0.12 * g)))
        uvs.append(np.c_[np.full(len(ring), z * 0.16), np.linspace(0, 1.6, len(ring))])
    b.loft("Maple", rows, np.array(colours), np.array(uvs), caps=(True, True), flip=False)
    b.finish()


def chamfer(count):
    """The makers ink the narrow edge of the carving. It draws the whole spiral."""
    ink = np.zeros(count)
    for i in (FLUTES, FLUTES + 1, count - 2, count - 1):
        ink[i] = 1
    return ink


def ear(a):
    """Half the width of the scroll. Every turn stands out further than the last."""
    return np.interp(a, [-1.2, 0, pi, tau, 1.5 * tau, 2 * tau, LAST], [0.72, 0.7, 0.76, 0.98, 1.24, 1.46, 1.6])


def scroll():
    s = Shell("Scroll")
    first = -1.12
    angles = np.linspace(first, LAST, 330)
    rows, colours, uvs = [], [], []
    way = 0
    last = None
    for a in angles:
        w = float(ear(a))
        out = float(radius(max(a, 0)))
        if a < 0:
            # Below the throat the spiral still follows the back of the peg box.
            z = CENTRE[0] + np.sin(-a) * np.linspace(1, 4.5, 200)
            y = CENTRE[1] - np.cos(a) * np.linspace(1, 4.5, 200)
            out = float(np.interp(0, (back(z) - y), np.linspace(1, 4.5, 200)))
        inner = float(radius(a + tau)) if a + tau < LAST + 0.35 else 0.0
        inner *= 1 - 0.0
        u = np.linspace(-1, 1, FLUTES)
        under = np.c_[u * w * 0.9, out - flute(u, w)]
        gap = out - inner
        nw = float(ear(min(a + tau, LAST)))
        # From the inked edge the side falls into a hollow and rises to the next turn.
        side = [(w * 0.965, out - 0.012), (w, out - 0.085)]
        for f in (0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.95, 1.04):
            dip = 0.24 * w * np.sin(pi * min(1, f * 0.92) ** 0.8) ** 0.9
            side.append((w - dip - 0.05 * f, out - 0.085 - (gap - 0.085) * f))
        half = np.array(side)
        ring = np.r_[under, half, half[::-1] * (-1, 1)]
        # x stays, the radius turns from straight down towards the open sea and over.
        q = np.c_[ring[:, 0], CENTRE[1] - np.cos(a) * ring[:, 1], CENTRE[0] - np.sin(a) * ring[:, 1]]
        rows.append(q)
        if last is not None:
            way += np.linalg.norm(q[FLUTES // 2] - last)
        last = q[FLUTES // 2]
        g = noise(q, 0.8, 41) * 0.5 + noise(q, 0.2, 42) * 0.4
        c = blend(AMBER * 1.08, CHESTNUT, 0.3 + 0.55 * g)
        deep = np.zeros(len(ring))
        for i, v in enumerate((0, 0, 0.1, 0.35, 0.6, 0.75, 0.85, 0.95, 1, 1)):
            deep[FLUTES + i] = deep[len(ring) - 1 - i] = v
        c = blend(c, tone(0x3A1A0D), 0.72 * deep)
        # Rain and gulls have rubbed the crown of the scroll down to the wood.
        crown = form.ramp(2.2, 3.5, q[:, 1]) * (np.arange(len(ring)) < FLUTES)
        c = blend(c, GOLD, crown * (0.45 + 0.6 * g))
        c = blend(c, BLACK * 1.2, chamfer(len(ring)) * 0.94)
        colours.append(blend(c, tone(0x2C3324), form.ramp(0.36, 0.02, q[:, 1] + 0.12 * g)))
        uvs.append(np.c_[np.full(len(ring), -3.0 - way * 0.16), np.linspace(0, 1.6, len(ring))])
    s.loft("Maple", rows, np.array(colours), np.array(uvs), caps=(True, True), flip=True)
    # The eye, a turned boss on either side.
    r = float(radius(LAST)) * 1.04
    w = float(ear(LAST))
    for side in (-1, 1):
        at = (0, CENTRE[1], CENTRE[0])
        profile = [(r, 0.3), (r * 1.0, w - 0.1), (r * 0.95, w - 0.02), (r * 0.86, w + 0.02), (r * 0.6, w - 0.015), (r * 0.42, w - 0.01),
                   (r * 0.3, w + 0.05), (r * 0.14, w + 0.085), (0, w + 0.09)]
        tones = [CHESTNUT * 0.6, CHESTNUT, BLACK * 1.2, BLACK * 1.2, AMBER, AMBER, GOLD, GOLD, GOLD]
        s.turn("Maple", at, (side, 0, 0), profile, np.array(tones), 48)
    s.finish()


PEGS = [(-19.35, -1, 0.25), (-20.95, -1, -0.5), (-20.4, 1, 0.75), (-18.9, 1, -0.2)]
AXLE = 1.16


def pegs():
    """Tapered axles through both cheeks, each with a carved leaf to turn it by."""
    for i, (z, side, turn) in enumerate(PEGS):
        p = Shell("Peg%d" % i, at=(0, AXLE, z))
        w = float(box_width(z)) + 0.03
        far = w + 0.14
        shaft = [(0.0, -far - 0.02), (0.13, -far - 0.012), (0.165, -far + 0.03), (0.17, -far + 0.08), (0.235, w + 0.1), (0.245, w + 0.16)]
        neck = [(0.3, w + 0.17), (0.345, w + 0.2), (0.35, w + 0.25), (0.31, w + 0.285), (0.225, w + 0.32), (0.2, w + 0.42), (0.21, w + 0.55), (0.25, w + 0.68)]
        p.turn("Ebony", (0, 0, 0), (side, 0, 0), shaft + neck, 0xB09A8A, 40)
        p.turn("Gilt", (0, 0, 0), (side, 0, 0), [(0.33, w + 0.196), (0.362, w + 0.205), (0.362, w + 0.24), (0.33, w + 0.25)], 0xE9BC62, 40)
        # The leaf. Heart-shaped from the front, hollowed for finger and thumb.
        start, end = w + 0.58, w + 1.98
        rows, m = [], 44
        t = np.linspace(0, tau, m, endpoint=False)
        for f in np.linspace(0, 1, 30):
            x = start + (end - start) * f
            high = 0.2 + 0.56 * np.sin(pi * min(1, f * 1.02) ** 0.86) ** 0.72 if f < 0.98 else 0.1
            high = max(0.05, 0.2 + 0.6 * np.sin(pi * f**0.8) ** 0.75 - 0.2 * f**3)
            thick = 0.21 * (1 - 0.42 * np.sin(pi * f) ** 0.8) * (1 - 0.65 * f**9)
            c, s_ = np.cos(t), np.sin(t)
            y = high * np.sign(c) * np.abs(c) ** 0.86
            dish = 1 - 0.5 * np.sin(pi * f) ** 0.7 * np.exp(-((y / high) ** 2) / 0.32)
            depth = thick * np.sign(s_) * np.abs(s_) ** 0.62 * dish
            rows.append(np.c_[np.full(m, side * x), y * cos(turn) - depth * sin(turn), y * sin(turn) + depth * cos(turn)])
        g = noise(np.concatenate(rows), 0.35, 51 + i).reshape(30, m)
        p.loft("Ebony", rows, tone(0xBBA08E) * (0.85 + 0.3 * g[..., None]), caps=(True, True), flip=side < 0)
        p.turn("Ebony", (side * (end - 0.05), 0, 0), (side, 0, 0), [(0.13, 0), (0.16, 0.05), (0.15, 0.12), (0.09, 0.17), (0.0, 0.18)], 0xB09A8A, 24)
        p.turn("Nacre", (side * (end + 0.115), 0, 0), (side, 0, 0), [(0.075, 0), (0.06, 0.03), (0, 0.042)], 0xFAF6EC, 18)
        p.finish()


GAUGE = (0.066, 0.056, 0.047, 0.032)
COILS = [(-0.6, -12.95, 0.46), (0.44, -12.55, 0.4), (-0.5, -11.45, 0.42), (0.6, -11.3, 0.37)]


def strings():
    """They lost their bridge, so they lie on the causeway like hawsers on a quay."""
    s = Shell("Strings")
    for i in range(4):
        z, side, _ = PEGS[i]
        r = GAUGE[i]
        # Wound round the peg, then up over the nut.
        t = np.linspace(0, 6.5 * tau, 150)
        axle = 0.2 + r
        x0 = -0.32 * side
        path = [(x0 + side * 0.09 * (a / tau) * (1.0 + r), AXLE - axle * cos(a), z + axle * sin(a)) for a in t]
        nut = np.array([string_x(i, NUT), DECK + CROWN * (1 - (string_x(i, NUT) / 0.9) ** 2) * 0.96 + 0.03 + r, NUT - 0.1])
        last = np.array(path[-1])
        for f in np.linspace(0.08, 0.95, 10):
            path.append(tuple(last + (nut - last) * f + np.array([0, 0.06 * sin(pi * f), 0])))
        path.append(tuple(nut))
        cx, cz, cr = COILS[i]
        # Slack along the board, a different lazy bend for each.
        zs = np.linspace(NUT + 0.25, cz - cr * 1.02, 60)
        end = cx + cr
        for k, zz in enumerate(zs):
            f = k / 59
            x = string_x(i, zz) * (1 - form.ramp(0.62, 1, f)) + (cx - cr if i % 2 else cx + cr) * form.ramp(0.62, 1, f)
            x += 0.085 * sin(2.3 * zz + i * 2.1) * sin(pi * f) ** 0.8 + 0.035 * sin(5.7 * zz + i) * sin(pi * f)
            rest = deck(x, zz) + r
            path.append((x, rest + (nut[1] - 0.02 - rest) * np.exp(-f * 16), zz))
        spin = -1 if i % 2 else 1
        a0 = pi if i % 2 else 0
        turns = 2.55 + 0.21 * i
        for a in np.linspace(0.12, turns * tau, int(60 * turns)):
            lay = a / tau
            # Every loop has slipped a little to one side of the one below.
            rr = cr * (1 - 0.16 * lay) + 0.03 * sin(a * 0.61 + 2 * i)
            sx, sz = 0.07 * lay * sin(2.1 * i + lay * 1.9), 0.08 * lay * cos(1.3 * i + lay * 2.3)
            x, zz = cx + sx + rr * cos(a0 + spin * a), cz + sz + rr * sin(a0 + spin * a) * 0.94
            spring = 0.16 * form.ramp(turns - 0.42, turns, lay) ** 1.5
            path.append((x, deck(x, zz) + r + 1.5 * r * lay * (0.9 + 0.1 * sin(3 * a)) + spring, zz))
        path = smooth(np.array(path), 2)
        wound(s, path, r, (0xE4DFD6, 0xE4DCCB, 0xE6D3A8, 0xD9D3C8)[i])
        # A little brass ball on the end, as on every violin string.
        q = path[-1]
        s.turn("Gilt", (q[0], q[1], q[2]), (0.3, 0.9, 0.3), [(0.0, -1.5 * r), (1.1 * r, -1.2 * r), (1.75 * r, 0), (1.1 * r, 1.2 * r), (0, 1.5 * r)], 0xE8B75A, 18)
    s.finish()


def wound(s, path, r, colour):
    """A tube with fine ribbon round it. It is made in short lengths, so that the
    picture of the ribbon can start again and stays sharp when it is packed."""
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    n = int(np.ceil(along[-1] / 0.36)) * 6
    even = np.linspace(0, along[-1], n + 1)
    p = np.stack([np.interp(even, along, path[:, k]) for k in range(3)], axis=1)
    way = np.gradient(p, axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    side, rows = np.cross(way[0], (1, 0, 0)), []
    t = np.arange(11) * tau / 10
    for q, d in zip(p, way):
        side = side - d * (side @ d)
        side /= np.linalg.norm(side)
        rows.append(q + r * (np.cos(t)[:, None] * side + np.sin(t)[:, None] * np.cross(side, d)))
    rows = np.array(rows)
    for k in range(0, n, 6):
        uv = np.stack(np.meshgrid(np.arange(7) / 3, t / tau, indexing="ij"), axis=-1)
        s.loft("Winding", rows[k : k + 7], colour, uv, closed=False)


def smooth(p, rounds):
    for _ in range(rounds):
        q = p.copy()
        q[1:-1] = 0.25 * p[:-2] + 0.5 * p[1:-1] + 0.25 * p[2:]
        p = q
    return p


def build():
    neck()
    fingerboard()
    peg_box()
    scroll()
    pegs()
    strings()
