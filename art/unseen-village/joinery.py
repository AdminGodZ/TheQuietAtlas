"""Joiner's and mason's tools for the village: plates with real openings,
swept mouldings, windows, doors, tiles and wrought iron. Lengths in metres,
Y up. A facade is drawn in X and Y and faces +Z."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
from mathutils import geometry
from studio import Q, UP, V, X, Y, Z, scale, tint, white
from wild import blend

PLASTER, BOARD, TILE, BRICK = "Plaster", "Boards", "Tile", "Brick"
PAINT, WOOD, BRASS, IRON, COPPER, PANE = "Paint", "Carved", "Brass", "Wrought", "Verdigris", "Pane"
STONE, LEAF, PETAL, CLOTH, ROPE = "Ashlar", "Leaf", "Petal", "Cloth", "Rope"


def area(loop):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1])) / 2


def rect(x, y, w, h):
    return [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)]


def arch(x, y, w, h, rise, n=10):
    """An opening whose head is a part of a circle. The crown is at y + h."""
    if rise <= 0:
        return rect(x, y, w, h)
    r = (w * w / 4 + rise * rise) / (2 * rise)
    cy = y + h - r
    a = atan2(y + h - rise - cy, w / 2)
    pts = [(x - w / 2, y), (x + w / 2, y)]
    for i in range(n + 1):
        t = a + (pi - 2 * a) * i / n
        pts.append((x + r * cos(t), cy + r * sin(t)))
    return pts


def plate(h, m, outline, holes, back, front, colour, at=(0, 0, 0), rot=None, grain=0.42, shade=None, edges=True):
    """A slab cut from a sheet, with every opening going right through it."""
    loops = [outline if area(outline) > 0 else outline[::-1]]
    loops += [o if area(o) < 0 else o[::-1] for o in holes]
    flat = [p for loop in loops for p in loop]
    tris = geometry.tessellate_polygon([[V((x, y, 0)) for x, y in loop] for loop in loops])
    fs = []
    for a, b, c in tris:
        s = area([flat[a], flat[b], flat[c]])
        if abs(s) > 1e-9:
            fs.append((a, b, c) if s > 0 else (a, c, b))
    tones = [shade(x, y) for x, y in flat] if shade else None
    uv = [(x * grain, y * grain) for x, y in flat]
    h.part(m, [(x, y, front) for x, y in flat], fs, colour, uv, tones, at=at, rot=rot)
    h.part(m, [(x, y, back) for x, y in flat], [f[::-1] for f in fs], colour, uv, tones, at=at, rot=rot)
    if not edges:
        return
    for loop in loops:
        vs, uv, faces, run = [], [], [], 0
        for i, (a, b) in enumerate(zip(loop, loop[1:] + loop[:1])):
            step = hypot(b[0] - a[0], b[1] - a[1])
            vs += [(*a, back), (*b, back), (*b, front), (*a, front)]
            uv += [(run * grain, back), ((run + step) * grain, back), ((run + step) * grain, front), (run * grain, front)]
            faces.append(tuple(range(4 * i, 4 * i + 4)))
            run += step
        h.part(m, vs, faces, scale(colour, 0.94), uv, at=at, rot=rot)


def trim(h, m, line, profile, colour, closed=True, at=(0, 0, 0), rot=None, smooth=False):
    """Sweep a moulding round an opening. The profile runs outwards over the
    top, as pairs of distance from the line and height above the wall."""
    n = len(line)
    vs, fs, uv, run = [], [], [], 0
    k = len(profile)
    for i, p in enumerate(line):
        a = line[(i - 1) % n] if closed or i else None
        b = line[(i + 1) % n] if closed or i < n - 1 else None
        sides = []
        for q, r in ((a, p), (p, b)):
            if q is None or r is None:
                continue
            d = hypot(r[0] - q[0], r[1] - q[1])
            if d > 1e-7:
                sides.append(((r[1] - q[1]) / d, (q[0] - r[0]) / d))
        u, v = sides[0], sides[-1]
        f = 1 / max(0.35, 1 + u[0] * v[0] + u[1] * v[1])
        mx, my = (u[0] + v[0]) * f, (u[1] + v[1]) * f
        if i:
            run += hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
        for j, (out, high) in enumerate(profile):
            vs.append((p[0] + mx * out, p[1] + my * out, high))
            uv.append((run * 0.8, j * 0.07))
    for i in range(n if closed else n - 1):
        j = (i + 1) % n
        for c in range(k - 1):
            fs.append((i * k + c, i * k + c + 1, j * k + c + 1, j * k + c))
    if not closed:
        fs += [tuple(range(k)), tuple(range((n - 1) * k + k - 1, (n - 1) * k - 1, -1))]
    h.part(m, vs, fs, colour, uv, smooth=smooth, at=at, rot=rot)


def stick(h, a, b, w, d, colour, m=PAINT, at=(0, 0, 0), rot=None):
    """A glazing bar: four long sides and a flat front edge."""
    a, b = V(a), V(b)
    u = (b - a).normalized()
    s = u.cross(Z).normalized() * w / 2
    vs = []
    for p in (a, b):
        vs += [p - s, p - s + Z * d * 0.72, p - s * 0.5 + Z * d, p + s * 0.5 + Z * d, p + s + Z * d * 0.72, p + s]
    fs = [(i + 1, i, i + 6, i + 7) for i in range(5)]
    fs = [f[::-1] for f in fs]
    h.part(m, vs, fs, colour, at=at, rot=rot)


# Section of a carved casing: a bead at the opening, a hollow, and a square edge.
casing = [(-0.012, -0.03), (-0.012, 0.018), (0.004, 0.03), (0.02, 0.026), (0.034, 0.014), (0.05, 0.018), (0.066, 0.036), (0.084, 0.036), (0.09, 0.028), (0.09, -0.004)]
plain = [(-0.008, -0.03), (-0.008, 0.014), (0.0, 0.022), (0.05, 0.022), (0.058, 0.014), (0.058, -0.004)]


def flowers(h, x, y, z, w, colours, r, at, rot, trail=0.0, depth=0.1):
    """A trough of geraniums, dense at the back and hanging over the front."""
    p0 = V(at)
    q = rot or Q()
    h.box(p0 + q @ V((x, y + 0.045, z + depth / 2)), (w, 0.1, depth), r.choice([0x6E4A34, 0x7D5238, 0x8A5D3C]), WOOD, 0.008, q)
    for i in range(int(w * 34)):
        u, f = r.uniform(-0.5, 0.5), r.random()
        root = V((x + u * w * 0.94, y + 0.09, z + depth * (0.2 + 0.7 * f)))
        way = V((u * 0.5 + r.uniform(-0.5, 0.5), r.uniform(0.5, 1.1) - trail * f, 0.25 + 0.75 * f))
        leaf(h, p0 + q @ root, q @ way, r.uniform(0.07, 0.13), r.uniform(0.026, 0.04), r.choice([0x3F7A3C, 0x568F40, 0x2F6237, 0x6FA048]))
    for i in range(int(w * 21)):
        u, f = r.uniform(-0.5, 0.5), r.random()
        head = V((x + u * w * 1.0, y + 0.13 + 0.09 * r.random() - trail * 0.1 * f, z + depth * (0.35 + 0.95 * f)))
        blossom(h, p0 + q @ head, r.uniform(0.026, 0.04), r.choice(colours), q @ V((u, 0.7, 0.7)), r)


def leaf(h, p, way, long, wide, colour):
    """One folded leaf of four triangles."""
    d = V(way).normalized()
    s = d.cross(Y)
    s = (s.normalized() if s.length > 0.05 else X) * wide
    n = s.cross(d).normalized()
    p = V(p)
    mid = p + d * long * 0.45 + n * long * 0.12
    tip = p + d * long - n * long * 0.16
    h.part(LEAF, [p, mid + s, tip, mid - s, mid - n * wide * 0.3], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], colour, colors=[0.62, 1.0, 1.12, 0.92, 0.8], smooth=True)


def blossom(h, p, r, colour, way, rng):
    """A round flower head of six petals, slightly cupped."""
    q = Z.rotation_difference(V(way).normalized())
    a0 = rng.random() * tau
    vs, tones = [V((0, 0, -r * 0.1))], [0.72]
    for i in range(12):
        a = a0 + tau * i / 12
        k = r * (1.0 if i % 2 == 0 else 0.62)
        vs.append(V((k * cos(a), k * sin(a), r * (0.34 if i % 2 == 0 else 0.2))))
        tones.append(1.08 if i % 2 == 0 else 0.86)
    h.part(PETAL, vs, [(0, i + 1, (i + 1) % 12 + 1) for i in range(12)], colour, colors=tones, at=p, rot=q, smooth=True)


def shutter(h, x, y, w, t, side, colour, swing, at, rot, heart=True):
    """A louvred leaf on two strap hinges, folded back against the wall."""
    q = (rot or Q())
    turn = q @ Q(Y, -side * swing)
    root = V(at) + q @ V((x, y, 0.03))

    def put(px, py, sx, sy, sz, c, m=PAINT, d=0.005, tilt=None):
        h.box(root + turn @ V((side * px, py, 0.014)), (sx, sy, sz), c, m, d, turn @ tilt if tilt else turn)

    dark = scale(colour, 0.8)
    put(w * 0.06, t / 2, w * 0.13, t, 0.034, colour)
    put(w * 0.94, t / 2, w * 0.13, t, 0.034, colour)
    for f in (0.045, 0.62, 0.955):
        put(w / 2, t * f, w * 0.78, t * 0.09, 0.032, colour)
    n = max(4, int(t * 9))
    for i in range(n):
        put(w / 2, t * (0.11 + 0.44 * (i + 0.5) / n), w * 0.78, t * 0.4 / n * 0.95, 0.009, dark, tilt=Q(X, -0.6), d=0.002)
    put(w / 2, t * 0.79, w * 0.76, t * 0.27, 0.014, dark)
    if heart:
        line = [(0.0, -0.05), (0.045, 0.0), (0.045, 0.03), (0.022, 0.044), (0.0, 0.026), (-0.022, 0.044), (-0.045, 0.03), (-0.045, 0.0)]
        h.part(PAINT, [(side * w / 2 + a * 1.1, t * 0.79 + b * 1.1, 0.024) for a, b in line], [tuple(range(8))], scale(colour, 1.6), at=root, rot=turn)
    for f in (0.14, 0.86):
        put(w * 0.3, t * f, w * 0.66, 0.02, 0.041, 0x24262C, IRON, 0.003)


def window(h, x, y, w, t, rise, frame, at=(0, 0, 0), rot=None, *, bars=(2, 3), shut=None, box=None, r=None, swing=0.14, deep=0.1, sill=0xE9E3D6, plainly=False, glow=1.0):
    """Everything that belongs to an opening which plate() has left free."""
    r = r or Random(int((x + 9) * 131 + y * 977))
    q = rot or Q()
    p0 = V(at)
    line = arch(x, y, w, t, rise, 8)
    trim(h, PAINT, line, plain if plainly else casing, frame, True, p0, q)
    inner = arch(x, y + 0.02, w - 0.04, t - 0.04, rise * 0.96, 8)
    back = p0 + q @ V((0, 0, -deep))
    trim(h, PAINT, inner, [(-0.05, 0.0), (-0.05, 0.03), (-0.042, 0.038), (0.0, 0.038), (0.03, 0.038)], scale(frame, 1.02), True, back, q)
    n, m = bars
    crown = y + t - rise
    for i in range(1, n):
        u = x - w / 2 + w * i / n
        stick(h, (u, y + 0.03, 0.004), (u, y + t - 0.045 if abs(u - x) < w * 0.2 else crown + rise * 0.4, 0.004), 0.034 if n % 2 == 0 and i == n // 2 else 0.02, 0.032, frame, PAINT, back, q)
    for j in range(1, m):
        v = y + (crown - y if rise else t) * j / m
        stick(h, (x - w / 2 + 0.03, v, 0.004), (x + w / 2 - 0.03, v, 0.004), 0.02, 0.028, frame, PAINT, back, q)
    if rise:
        stick(h, (x - w / 2 + 0.03, crown, 0.004), (x + w / 2 - 0.03, crown, 0.004), 0.032, 0.032, frame, PAINT, back, q)
    glass = [(px, py) for px, py in inner]
    top = y + t
    h.part(PANE, [(px, py, 0.012) for px, py in glass], [tuple(range(len(glass)))], (glow, r.random(), r.random()), [((px - x) / w + 0.5, (py - y) / (top - y)) for px, py in glass], at=back, rot=q)
    h.box(p0 + q @ V((x, y - 0.028, 0.03)), (w + 0.24, 0.056, 0.17), sill, STONE, 0.012, q)
    for s in (-1, 1):
        h.box(p0 + q @ V((x + s * w * 0.42, y - 0.09, 0.02)), (0.05, 0.075, 0.07), sill, STONE, 0.012, q)
    if shut:
        for s in (-1, 1):
            shutter(h, x + s * (w / 2 + 0.07), y + 0.01, w * 0.5, t - 0.02 - rise * 0.6, s, shut, swing + r.uniform(-0.05, 0.09), p0, q)
    if box:
        flowers(h, x, y + 0.002, 0.045, w * 0.96, box, r, p0, q, trail=r.uniform(0.3, 1.0))
        for s in (-1, 1):
            h.tube([p0 + q @ V((x + s * w * 0.36, y - 0.02, 0.14)), p0 + q @ V((x + s * w * 0.36, y - 0.1, 0.1)), p0 + q @ V((x + s * w * 0.36, y - 0.15, 0.01))], 0.009, 0x24262C, IRON, 5)


def door(h, x, y, w, t, colour, frame, at=(0, 0, 0), rot=None, *, rise=0.0, light=0.24, deep=0.13, r=None):
    """A panelled leaf with a toplight, a brass knocker, a slot and a knob."""
    r = r or Random(int((x + 7) * 313 + y * 77))
    q = rot or Q()
    p0 = V(at)
    line = arch(x, y, w, t, rise, 10)
    trim(h, PAINT, line[1:] + line[:1], [(a * 1.35, b * 1.5) for a, b in casing], frame, False, p0, q)
    for s in (-1, 1):
        h.box(p0 + q @ V((x + s * (w / 2 + 0.055), y + 0.09, 0.03)), (0.15, 0.18, 0.09), scale(frame, 0.96), STONE, 0.014, q)
    back = p0 + q @ V((0, 0, -deep))
    tall = t - light - (rise or 0) * 0.3

    def put(px, py, sx, sy, sz, c, m=PAINT, d=0.008, z=0.0):
        h.box(back + q @ V((x + px, y + py, z)), (sx, sy, sz), c, m, d, q)

    put(0, tall / 2, w - 0.02, tall, 0.045, scale(colour, 0.86), d=0.004)
    for s in (-1, 1):
        put(s * (w / 2 - 0.05), tall / 2, 0.085, tall, 0.07, colour)
    for f, k in ((0.045, 0.09), (0.44, 0.1), (0.965, 0.07)):
        put(0, tall * f, w - 0.18, k, 0.068, colour)
    put(0, tall * 0.5, 0.06, tall * 0.94, 0.066, colour)
    for s in (-1, 1):
        for lo, hi in ((0.1, 0.38), (0.5, 0.92)):
            put(s * w * 0.21, tall * (lo + hi) / 2, w * 0.24, tall * (hi - lo) * 0.86, 0.062, scale(colour, 1.06), d=0.018)
    put(0, tall + 0.03, w, 0.06, 0.1, frame)
    glass = arch(x, y + tall + 0.06, w - 0.03, t - tall - 0.075, rise * 0.97, 10)
    trim(h, PAINT, glass, [(-0.03, 0), (-0.03, 0.03), (0.02, 0.03)], frame, True, back, q)
    h.part(PANE, [(a, b, 0.008) for a, b in glass], [tuple(range(len(glass)))], (1.15, r.random(), 0.99), [((a - x) / w + 0.5, 0.3 + (b - y - tall) / max(0.05, t - tall) * 0.4) for a, b in glass], at=back, rot=q)
    if rise:
        for i in range(1, 6):
            a = pi * i / 6
            stick(h, (x, y + tall + 0.06, 0.004), (x + cos(a) * w * 0.47, y + tall + 0.06 + sin(a) * (t - tall - 0.08) * 0.97, 0.004), 0.016, 0.028, frame, PAINT, back, q)
    face = back + q @ V((x, y, 0.036))
    h.ball(face + q @ V((0, tall * 0.7, 0.012)), (0.026, 0.03, 0.016), white, BRASS, q, 10, 6)
    h.pipe(face + q @ V((0, tall * 0.7 - 0.045, 0.026)), 0.036, 0.0085, white, BRASS, q @ Q(X, -0.12), 18, k=6)
    h.ball(face + q @ V((0, tall * 0.7 - 0.083, 0.03)), (0.014, 0.012, 0.012), white, BRASS, q, 8, 5)
    h.box(face + q @ V((0, tall * 0.44, 0.008)), (0.15, 0.04, 0.012), white, BRASS, 0.004, q)
    h.rod(face + q @ V((w * 0.36, tall * 0.47, 0)), face + q @ V((w * 0.36, tall * 0.47, 0.05)), 0.01, white, BRASS, n=8)
    h.ball(face + q @ V((w * 0.36, tall * 0.47, 0.06)), (0.026, 0.026, 0.02), white, BRASS, q, 12, 7)


def scallop(n=6, w=0.176, long=0.3, thick=0.02):
    """A beaver-tail tile lying on its back, lower edge at v = 0."""
    lip = [(w * 0.5 * cos(pi + pi * i / n), 0.052 + 0.052 * sin(pi + pi * i / n)) for i in range(n + 1)]
    k = len(lip)
    vs = [(u, v, thick) for u, v in lip] + [(w * 0.5, long, thick * 0.5), (-w * 0.5, long, thick * 0.5)]
    vs += [(u, v, -0.004) for u, v in lip]
    top = tuple(range(k + 2))
    fs = [top]
    base = k + 2
    fs += [(i, base + i, base + i + 1, i + 1) for i in range(k - 1)]
    return vs, fs


def pantile(w=0.2, long=0.32, thick=0.018):
    """An S-shaped tile. Its roll laps over the next one."""
    n = 7
    line = []
    for i in range(n + 1):
        f = i / n
        line.append((w * (f - 0.5) * 1.12, 0.05 * (0.5 + 0.5 * sin(tau * f * 0.98 + 0.4)) + 0.004))
    vs, fs = [], []
    for v, lift in ((0.0, thick), (long, thick * 0.35)):
        vs += [(u, v, z + lift) for u, z in line]
    vs += [(u, 0.0, z - 0.004) for u, z in line]
    k = n + 1
    for i in range(n):
        fs.append((i, i + 1, i + 1 + k, i + k))
        fs.append((i + 1, i, i + 2 * k, i + 1 + 2 * k))
    return vs, fs


def tiles(h, corner, along, up, wide, tall, colours, kind="scallop", r=None, row=None, skip=None):
    """Lay courses over a rectangular slope, each tile a little out of true.
    The corner is the lower left one, seen from outside."""
    r = r or Random(5)
    along, up = V(along).normalized(), V(up).normalized()
    out = along.cross(up)
    w = 0.178 if kind == "scallop" else 0.2
    vs, fs = scallop() if kind == "scallop" else pantile()
    row = row or (0.165 if kind == "scallop" else 0.235)
    n = max(1, round(wide / w))
    w = wide / n
    m = max(1, round(tall / row))
    row = tall / m
    corner = V(corner)
    h.part(TILE, [corner, corner + along * wide, corner + along * wide + up * tall, corner + up * tall], [(0, 1, 2, 3)], scale(colours[0], 0.35))
    for j in range(m):
        half = kind == "scallop" and j % 2
        for i in range(n + (1 if half else 0)):
            u = (i + (0 if half else 0.5)) * w
            if half and i in (0, n):
                u += 0.25 * w * (1 if i == 0 else -1)
            if skip and skip(u, j * row):
                continue
            c = scale(r.choice(colours), r.uniform(0.86, 1.1) * (0.9 if r.random() < 0.08 else 1))
            tip = 0.055 + r.uniform(-0.012, 0.02)
            turn = r.gauss(0, 0.012)
            pts, tones = [], []
            squash = 0.52 if half and i in (0, n) else w / (0.178 if kind == "scallop" else 0.2)
            for a, b, z in vs:
                a, b = a * squash - b * turn, b + a * turn
                pts.append(corner + along * (u + a) + up * (j * row + b - 0.03) + out * (z + 0.012 + tip * (1 - b / 0.3) * 0.42))
                tones.append(0.8 + 0.24 * min(1, b / 0.12) if z > 0 else 0.5)
            h.part(TILE, pts, fs, c, colors=tones, smooth=kind != "scallop")


def ridge(h, a, b, colour, r, size=0.105, rows=None):
    """Half-round tiles bedded along the top."""
    a, b = V(a), V(b)
    d = b - a
    n = rows or max(2, round(d.length / 0.3))
    q = Z.rotation_difference(d.normalized())
    side = q @ X
    if abs(side.y) > 0.5:
        q = q @ Q(Z, pi / 2)
    for i in range(n):
        p = a + d * (i / n)
        long = d.length / n * 1.12
        k = 9
        vs, fs = [], []
        for z, s in ((0, 1.0), (0.05, 1.08), (0.07, 1.0), (long, 0.93)):
            for j in range(k):
                t = pi * j / (k - 1)
                vs.append((size * s * cos(t), size * s * sin(t) * 0.95 - 0.02, z))
        for c in range(3):
            for j in range(k - 1):
                fs.append((c * k + j, c * k + j + 1, (c + 1) * k + j + 1, (c + 1) * k + j)[::-1])
        fs.append(tuple(range(k)))
        up = q @ Y
        turn = q if up.y > 0 else q @ Q(Z, pi)
        h.part(TILE, vs, fs, scale(colour, r.uniform(0.86, 1.1)), at=p + V((0, 0.02, 0)), rot=turn, smooth=True)


def gutter(h, a, b, r=0.062, colour=white, m=COPPER, hang=True):
    """An open half-round gutter with rolled lips, in brackets. Returns the
    line of its water."""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    s = d.cross(Y).normalized()
    n = 8
    vs, fs = [], []
    ring = [(cos(pi + pi * i / n), sin(pi + pi * i / n)) for i in range(n + 1)]
    ring = ring + [(1.12, 0.05), (1.0, 0.13), (0.9, 0.04)] + [(0.86 * x, 0.86 * y) for x, y in reversed(ring)] + [(-0.9, 0.04), (-1.0, 0.13), (-1.12, 0.05)]
    k = len(ring)
    for p in (a, b):
        vs += [p + s * x * r + Y * y * r for x, y in ring]
    fs = [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)]
    h.part(m, vs, fs, colour, smooth=True)
    for p, turn in ((a, 1), (b, -1)):
        cap = [p + s * r * cos(pi + pi * i / n) + Y * r * sin(pi + pi * i / n) for i in range(n + 1)]
        h.part(m, cap, [tuple(range(n + 1))[::turn]], colour)
    if hang:
        c = max(2, int((b - a).length / 0.6))
        for i in range(c):
            p = a.lerp(b, (i + 0.5) / c)
            h.tube([p + s * r * 1.12 * cos(t) + Y * r * 1.12 * sin(t) for t in [pi * (0.98 + 0.0) + pi * 1.04 * i / 6 for i in range(7)]], 0.0085, 0x3A4A48, IRON, 4)
    return a + Y * r * -0.2, b + Y * r * -0.2


def bracket(h, root, reach, rise, colour=0x1E2027, at=(0, 0, 0), rot=None, thick=0.024):
    """A smith's bracket: a square arm, a brace that ends in a scroll, a rose
    on the wall and a hook. Returns the eye that the lamp hangs from."""
    q = rot or Q()
    p0 = V(at) + (q @ V(root))

    def at_(x, y, z=0.0):
        return p0 + q @ V((x, y, z))

    # Drawn in the plane of Y and Z, standing away from the wall.
    h.box(at_(0, rise * 0.2, 0.012), (0.075, rise * 1.5, 0.024), colour, IRON, 0.008, q)
    h.beam(at_(0, rise * 0.72, 0), at_(0, rise * 0.72, reach), thick, thick, colour, IRON, 0.005)
    pts = []
    for i in range(15):
        f = i / 14
        pts.append(at_(0, -rise * 0.42 + rise * 1.08 * f**1.7, reach * 0.86 * (1 - (1 - f) ** 1.8)))
    h.tube(pts, [thick * (0.62 - 0.2 * i / 14) for i in range(15)], colour, IRON, 6)
    for cz, cy, s, r0 in ((reach * 0.34, rise * 0.4, 1, 0.115), (reach * 0.63, rise * 0.55, -1, 0.07)):
        curl = []
        for i in range(24):
            f = i / 23
            a = s * f * tau * 1.35 + (1.7 if s > 0 else 0.4)
            k = r0 * (1 - 0.82 * f)
            curl.append(at_(0, cy + k * sin(a), cz + k * cos(a)))
        h.tube(curl, [thick * (0.42 - 0.2 * i / 23) for i in range(24)], colour, IRON, 5)
    h.ball(at_(0, rise * 0.72, reach + 0.02), (0.028,) * 3, white, BRASS, q, 10, 6)
    eye = at_(0, rise * 0.72 - 0.055, reach - 0.07)
    h.pipe(eye, 0.034, 0.008, colour, IRON, q, 14, k=5)
    return eye - Y * 0.04
