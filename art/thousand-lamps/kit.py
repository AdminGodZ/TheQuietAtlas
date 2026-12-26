"""Walls, windows, roofs and stairs, built the way they are on the mountain:
plaster that leans inwards, friezes of cut twigs, painted beams, gilded copper."""

from math import atan, ceil, cos, pi, sin, tau
from random import Random
from studio import V, Q, X, Y, Z, UP, Model, bez, between, scale, tint, white
from ground import crossed
from stuff import cobalt, flag, lime, malachite, maroon, ochre, plank, saffron, shell, slab, soot, vermilion

chance = Random(4711)
back, right, left = Q(Y, pi), Q(Y, pi / 2), Q(Y, -pi / 2)


class Town(Model):
    """One mesh for many houses. Parts are built where the last push() put them."""

    def __init__(self, *args, **kw):
        super().__init__(*args, **kw)
        self.stack = [(V((0, 0, 0)), Q())]

    def push(self, at, turn=Q()):
        o, q = self.stack[-1]
        self.stack.append((o + q @ V(at), q @ turn))
        return self

    def __enter__(self):
        return self

    def __exit__(self, *_):
        self.stack.pop()

    def part(self, mat, vs, fs, colour=white, uv=None, colors=None, smooth=False, at=None, rot=None):
        o, q = self.stack[-1]
        at = V(at) if at is not None else V((0, 0, 0))
        vs = [q @ ((rot @ V(p) if rot else V(p)) + at) + o for p in vs]
        super().part(mat, vs, fs, colour, uv, colors, smooth)


def outline(x0, x1, z0, z1, r, step):
    """A rectangle with rounded corners as (x, z), its long sides divided."""
    r = max(0.004, min(r, (x1 - x0) * 0.45, (z1 - z0) * 0.45))
    pts = []
    for cx, cz, a in [(x1 - r, z1 - r, 0), (x0 + r, z1 - r, 1), (x0 + r, z0 + r, 2), (x1 - r, z0 + r, 3)]:
        for k in range(4):
            t = (a + k / 3) * pi / 2
            pts.append((cx + r * cos(t), cz + r * sin(t)))
    out = []
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]
        n = max(1, ceil((abs(q[0] - p[0]) + abs(q[1] - p[1])) / step))
        out += [(p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n) for j in range(n)]
    return out


def sweep(h, mat, rect, profile, colour=white, r=0.05, step=0.5, wobble=0.0, tone=None, cap=False):
    """Carry a profile of (outset, height) around a rectangle (x0, x1, z0, z1)."""
    x0, x1, z0, z1 = rect
    vs, fs, shades = [], [], []
    n = len(outline(x0, x1, z0, z1, r, step))
    for out, y in profile:
        for x, z in outline(x0, x1, z0, z1, r, step):
            # The same number of points on every level, moved outwards.
            sx = (x - (x0 + x1) / 2) / ((x1 - x0) / 2)
            sz = (z - (z0 + z1) / 2) / ((z1 - z0) / 2)
            w = chance.uniform(-wobble, wobble) if wobble else 0
            vs.append((x + sx * (out + w), y + (chance.uniform(-wobble, wobble) if wobble else 0) * 0.6, z + sz * (out + w)))
            shades.append(tone(x, y, z) if tone else 1.0)
    for j in range(len(profile) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    if cap:
        fs.append(tuple(reversed(range((len(profile) - 1) * n, len(profile) * n))))
    h.part(mat, vs, fs, colour, colors=shades, smooth=wobble > 0 or r > 0.04)


def plate(h, mat, pts, z0, z1, colour, rot=None, at=None):
    """A flat board with any outline, drawn anticlockwise."""
    n = len(pts)
    vs = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    fs = [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    h.part(mat, vs, fs, colour, at=at, rot=rot)


def bar(h, at, size, colour, mat="Joinery", d=0.0, rot=None):
    h.box(at, size, colour, mat, d, rot)


def snowcap(h, at, w, d, t=0.055, rot=None):
    """A soft pad of snow on a flat ledge, thickest in the middle."""
    n, k = max(4, int(w / 0.12)), 4
    vs, fs = [], []
    lump = [chance.uniform(0.75, 1.2) for _ in range(n + 1)]
    for j in range(k + 1):
        a = pi * j / k
        for i in range(n + 1):
            u = i / n
            edge = max(0, min(1, 5 * u, 5 * (1 - u))) ** 0.5
            vs.append(((u - 0.5) * w, max(0, sin(a)) ** 0.6 * t * lump[i] * edge, -cos(a) * d / 2 * (0.93 + 0.07 * lump[i])))
    for j in range(k):
        for i in range(n):
            a = j * (n + 1) + i
            fs.append((a, a + n + 1, a + n + 2, a + 1))
    h.part("Drift", vs, fs, white, at=at, rot=rot, smooth=True)


def valance(h, w, drop, z, y, colours=(shell, maroon), pitch=0.036):
    """A pleated strip of striped cloth under a lintel."""
    n = max(6, round(w / pitch))
    vs, fs, tones = [], [], []

    def spot(i, v):
        fold = sin(i * 2.1) * (0.35 + 0.65 * v)
        return fold, ((i / n - 0.5) * w, y - drop * v * (1 + 0.05 * sin(i * 0.9)), z + 0.014 * fold + 0.02 * v)

    # Every stripe is a strip of its own, so that the colours meet in a clean seam.
    for k in range(0, n, 3):
        c = colours[(k // 3) % len(colours)]
        span = range(k, min(n, k + 3) + 1)
        for a, b, band in ((0, 0.24, scale(vermilion, 0.8)), (0.24, 1, c)):
            for m, v in enumerate((a, (a + b) / 2, b)):
                for t, i in enumerate(span):
                    fold, p = spot(i, v)
                    vs.append(p)
                    tones.append(scale(band, 0.86 + 0.16 * fold))
                    if m and t:
                        q = len(vs) - 1
                        fs.append((q - len(span) - 1, q - 1, q, q - len(span)))
    h.part("Weave", vs, fs, colors=tones, smooth=True)


def lintel(h, w, y, rich=1):
    """Boards and beam ends stepping out over an opening."""
    bar(h, (0, y + 0.025, 0.045), (w * 1.16, 0.05, 0.09), maroon, d=0.006)
    top = y + 0.05
    for row in range(rich):
        n = max(4, round(w * 1.2 / 0.115))
        reach = 0.085 + 0.045 * row
        for i in range(n):
            x = ((i + 0.5) / n - 0.5) * w * (1.2 + 0.06 * row)
            bar(h, (x, top + 0.03, reach / 2), (0.056, 0.052, reach), (malachite, cobalt)[(i + row) % 2])
            bar(h, (x, top + 0.03, reach + 0.004), (0.034, 0.03, 0.008), shell)
        bar(h, (0, top + 0.07, reach / 2 + 0.02), (w * (1.28 + 0.06 * row), 0.026, reach + 0.05), (ochre, vermilion)[row % 2])
        top += 0.085
    bar(h, (0, top + 0.02, 0.09), (w * 1.36, 0.036, 0.2), slab, "Slab", 0.01)
    snowcap(h, (0, top + 0.036, 0.09), w * 1.32, 0.19, 0.05)
    return top


def window(h, w, t, lit=0.0, rich=1, wood=0x8E3B22):
    """Centred on the wall. The black surround widens towards its foot."""
    foot, head = w * 0.5 + 0.13 + 0.03 * t, w * 0.5 + 0.075
    plate(h, "Joinery", [(-foot, -t / 2 - 0.07), (foot, -t / 2 - 0.07), (head, t / 2 + 0.01), (-head, t / 2 + 0.01)], -0.05, 0.014, soot)
    if lit:
        plate(h, "Pane", [(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], -0.04, 0.018, scale(0xFFC77A, lit))
    else:
        plate(h, "Eyes", [(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], -0.04, 0.018, 0x1B2138)
    for s in (-1, 1):
        bar(h, (s * (w / 2 - 0.018), 0, 0.03), (0.042, t, 0.05), wood)
    for y in (-t / 2 + 0.016, t / 2 - 0.016):
        bar(h, (0, y, 0.03), (w, 0.036, 0.055), wood)
    for i in range(1, max(2, round(w / 0.24))):
        bar(h, (w * (i / max(2, round(w / 0.24)) - 0.5), 0, 0.026), (0.024, t, 0.03), wood)
    for f in (-0.17, 0.17):
        bar(h, (0, f * t, 0.025), (w, 0.02, 0.026), wood)
    bar(h, (0, -t / 2 - 0.03, 0.05), (w * 1.22, 0.04, 0.12), slab, "Slab", 0.008)
    snowcap(h, (0, -t / 2 - 0.012, 0.075), w * 1.12, 0.09, 0.03)
    top = lintel(h, w, t / 2, rich)
    valance(h, w * 1.22, min(0.17, t * 0.25), 0.1 + 0.02 * rich, top)


def door(h, w, t, leaf=vermilion):
    """Two painted leaves with gilded fittings between columns."""
    foot, head = w * 0.5 + 0.2, w * 0.5 + 0.14
    plate(h, "Joinery", [(-foot, -0.02), (foot, -0.02), (head, t + 0.03), (-head, t + 0.03)], -0.05, 0.016, soot)
    for s in (-1, 1):
        bar(h, (s * w * 0.25, t * 0.5, 0.035), (w * 0.47, t * 0.97, 0.05), leaf, d=0.008)
        for k in (0.18, 0.5, 0.82):
            bar(h, (s * w * 0.25, t * k, 0.066), (w * 0.44, 0.045, 0.014), white, "Gilt", 0.004)
        for a in range(5):
            h.ball((s * w * (0.08 + 0.085 * a), t * 0.66, 0.066), (0.018, 0.018, 0.012), white, "Gilt", n=8, k=4)
        h.pipe((s * 0.055, t * 0.46, 0.082), 0.045, 0.009, white, "Gilt", n=14, k=5)
        column(h, (s * (w * 0.5 + 0.09), 0, 0.13), t, 0.05)
    lintel_top = lintel(h, w * 1.22, t, 3)
    valance(h, w * 1.44, 0.2, 0.2, lintel_top)


def column(h, at, t, r, colour=vermilion):
    p = V(at)
    h.turn("Slab", p, [(r * 1.7, 0), (r * 1.75, r * 0.5), (r * 1.25, r * 1.1)], slab, UP, 10)
    h.turn("Joinery", p, [(r * 1.08, r), (r * 1.02, t * 0.3), (r * 0.86, t - 0.13)], colour, UP, 12)
    for y in (t * 0.24, t - 0.2):
        h.turn("Gilt", p + Y * y, [(r * 1.12, -0.014), (r * 1.16, 0), (r * 1.1, 0.014)], white, UP, 12)
    # The bracket is a cloud cut from one plank, as wide as the span asks for.
    pts = [(-3.6, 1.0), (-3.5, 0.35), (-2.5, 0.1), (-1.9, -0.5), (-0.9, -0.7), (0.9, -0.7), (1.9, -0.5), (2.5, 0.1), (3.5, 0.35), (3.6, 1.0)]
    plate(h, "Joinery", [(x * r, y * r) for x, y in pts], -r, r, cobalt, at=p + Y * (t - r * 1.05))
    plate(h, "Joinery", [(x * r * 0.8, y * r * 0.62 + r * 0.22) for x, y in pts], -r * 1.1, r * 1.1, ochre, at=p + Y * (t - r * 1.05))


def frieze(h, rect, y, t, gilded=0):
    """Tamarisk twigs laid with their cut ends outwards, between rows of white dots."""
    x0, x1, z0, z1 = rect
    for a, b in ((y, y + 0.06), (y + t - 0.06, y + t)):
        sweep(h, "Joinery", rect, [(-0.05, a), (0.055, a + 0.004), (0.06, b - 0.004), (-0.05, b)], 0x3A1C1C, 0.03, 1.2)
    sweep(h, "Twigs", rect, [(0.0, y + 0.055), (0.045, y + 0.07), (0.038, y + t / 2), (0.045, y + t - 0.07), (0, y + t - 0.055)], maroon, 0.06, 0.3, 0.006)
    for row in (y + 0.03, y + t - 0.03):
        for (ax, az), (bx, bz), q in [
            ((x0 + 0.07, z1 + 0.058), (x1 - 0.07, z1 + 0.058), Q()),
            ((x1 + 0.058, z1 - 0.07), (x1 + 0.058, z0 + 0.4), right),
            ((x0 - 0.058, z0 + 0.4), (x0 - 0.058, z1 - 0.07), left),
        ]:
            n = max(2, round((abs(bx - ax) + abs(bz - az)) / 0.13))
            for i in range(n):
                f = (i + 0.5) / n
                h.turn("Joinery", (ax + (bx - ax) * f, row, az + (bz - az) * f), [(0.02, -0.004), (0.02, 0.006), (0.013, 0.01)], shell, q, 7)
    for i in range(gilded):
        x = x0 + (x1 - x0) * (i + 0.5) / gilded
        with h.push((x, y + t / 2, z1 + 0.05)):
            h.turn("Gilt", (0, 0, 0), [(t * 0.3, 0), (t * 0.32, 0.018), (t * 0.25, 0.03), (t * 0.2, 0.022), (t * 0.12, 0.04), (0.004, 0.05)], white, None, 18)
            for k in range(8):
                a = tau * k / 8
                h.ball((t * 0.25 * cos(a), t * 0.25 * sin(a), 0.03), (0.016, 0.016, 0.012), white, "Gilt", n=6, k=4)


def coping(h, rect, y, snow=True):
    sweep(h, "Slab", rect, [(-0.06, y), (0.1, y), (0.115, y + 0.022), (0.1, y + 0.05), (-0.1, y + 0.058), (-0.13, y - 0.2)], slab, 0.05, 0.7, 0.006)
    if snow:
        sweep(h, "Drift", rect, [(0.09, y + 0.046), (0.1, y + 0.075), (0.05, y + 0.115), (-0.03, y + 0.12), (-0.1, y + 0.085), (-0.12, y + 0.04)], white, 0.07, 0.35, 0.014)


def house(h, box, rows, cols, *, batter=0.075, t=0.42, gilded=0, w=0.34, tall=0.52, lit=(), rich=1, sides=True, colour=lime, spout=True, skip=()):
    """A whole house. "rows" are the heights of the window sills' middles, as shares of the wall."""
    x0, x1, y0, y1, zf, deep = box
    rect = (x0, x1, zf - deep, zf)
    top = y1 - t - 0.12
    stain = Random(int(x0 * 1000) & 0xFFFF)

    def tone(x, y, z):
        f = min(1, max(0, (y - y0) / 0.7))
        k = 0.86 + 0.14 * f + stain.uniform(-0.02, 0.02)
        return (k, k * (0.93 + 0.07 * f), k * (0.84 + 0.16 * f))

    levels = max(3, round((top - y0) / 0.4))
    profile = [(-batter * (top - y0) * j / levels, y0 - 0.3 * (j == 0) + (top - y0) * j / levels) for j in range(levels + 1)]
    sweep(h, "Limewash", rect, profile, colour, 0.075, 0.45, 0.013, tone)
    slim = batter * (top - y0)
    upper = (x0 + slim, x1 - slim, zf - deep + slim, zf - slim)
    frieze(h, upper, top, t, gilded)
    coping(h, upper, y1 - 0.12)
    sweep(h, "Slab", upper, [(-0.1, y1 - 0.34), (-0.105, y1 - 0.34)], 0xB9B4BC, cap=True)
    snowy = [(-0.12, y1 - 0.34), (-0.14, y1 - 0.3), (-0.4, y1 - 0.26)]
    sweep(h, "Drift", upper, snowy, white, 0.05, 0.5, 0.01, cap=True)
    lean = Q(X, -atan(batter))
    faces = [(((x0 + x1) / 2, zf), Q(), x1 - x0, cols)]
    if sides:
        faces += [((x1, zf - deep * 0.4), right, deep * 0.8, 1), ((x0, zf - deep * 0.4), left, deep * 0.8, 1)]
    count = 0
    for (cx, cz), q, span, number in faces:
        for f in rows:
            y = y0 + (top - y0) * f
            inset = batter * (y - y0)
            for i in range(number):
                u = ((i + 0.5) / number - 0.5) * (span - 0.3)
                count += 1
                if (count - 1) in skip:
                    continue
                o = V((cx, y, cz)) + q @ V((u, 0, -inset - 0.004))
                # Behind the flags the wall stays plain, so that every string can be followed.
                if q == Q() and crossed(o, w / 2 + 0.2, tall / 2 + 0.24):
                    continue
                with h.push(o, q @ lean):
                    window(h, w, tall, 0.9 if (count - 1) in lit else 0, rich)
    if spout:
        for f in (0.16, 0.84):
            x = x0 + (x1 - x0) * f
            h.beam((x, top - 0.05, zf - slim - 0.1), (x, top - 0.11, zf - slim + 0.34), 0.075, 0.05, plank, "Plank", 0.006)
    return upper, top


def logs(h, at, w, t, deep=0.28, turn=Q()):
    """Winter firewood stacked with its sawn ends outwards."""
    r = 0.045
    with h.push(at, turn):
        rowsn = int(t / (r * 1.75))
        for j in range(rowsn):
            n = int(w / (2 * r)) - (j % 2)
            for i in range(n):
                k = r * chance.uniform(0.78, 1.05)
                p = V(((i - (n - 1) / 2) * 2 * r, r + j * r * 1.75, chance.uniform(-0.03, 0.03)))
                h.rod(p - Z * deep / 2, p + Z * deep / 2, k, scale(0x6B4A33, chance.uniform(0.7, 1.1)), "Plank", n=7)
                h.turn("Plank", p + Z * (deep / 2), [(k * 0.92, 0.001), (k * 0.86, 0.004)], scale(0xD6A873, chance.uniform(0.8, 1.05)), None, 7)
        snowcap(h, (0, rowsn * r * 1.75 + 0.02, 0), w, deep, 0.07)


def banner(h, at, t, r=0.13):
    """A gilded victory banner: a skirted drum under a jewel."""
    p = V(at)
    h.turn("Gilt", p, [(r * 0.35, 0), (r * 0.4, t * 0.12), (r * 0.9, t * 0.16), (r, t * 0.2), (r * 0.97, t * 0.62), (r * 1.12, t * 0.64), (r * 1.02, t * 0.7), (r * 0.5, t * 0.78), (r * 0.2, t * 0.82), (r * 0.3, t * 0.88), (r * 0.17, t * 0.95), (0.004, t)], white, UP, 20)
    for y, c in ((0.27, vermilion), (0.4, cobalt), (0.53, malachite)):
        h.turn("Joinery", p + Y * t * y, [(r * 1.02, -t * 0.035), (r * 1.05, 0), (r * 1.02, t * 0.035)], c, UP, 20)


def finial(h, at, t):
    p, r = V(at), t * 0.26
    h.turn("Gilt", p, [(r * 1.2, 0), (r * 1.3, t * 0.05), (r * 0.7, t * 0.1), (r * 0.5, t * 0.16), (r * 1.15, t * 0.27), (r * 1.2, t * 0.38), (r * 0.6, t * 0.5), (r * 0.35, t * 0.56), (r * 0.62, t * 0.62), (r * 0.4, t * 0.7), (r * 0.18, t * 0.8), (0.003, t)], white, UP, 18)


def golden_roof(h, at, a, b, rise, lift=0.3, tiers=True):
    """A hipped roof of gilded copper. a and b are half its length and depth at the eaves."""
    with h.push(at):
        m, n = 10, 9

        def surface(t, side, u):
            """t from the ridge to the eaves, u from corner to corner of one side."""
            if side % 2 == 0:
                x, z = u * (a - b + b * t), b * t
            else:
                x, z = a - b + b * t, -u * b * t
            far = abs(u) ** 5 * t**4
            low = max(0.0, 1 - t)
            y = rise * (0.45 * low + 0.55 * low**2.3) + lift * far
            q = 1 + 0.05 * far
            p = V((x * q, y, z * q))
            return p if side < 2 else V((-p.x, p.y, -p.z))

        for side in range(4):
            vs, fs = [], []
            for j in range(n + 1):
                for i in range(m + 1):
                    vs.append(surface(max(0.004, j / n), side, i / m * 2 - 1))
                    if i and j:
                        k = j * (m + 1) + i
                        fs.append((k - m - 2, k - 1, k, k - m - 1))
            h.part("Gilt", vs, fs, scale(0xE8C8B0, 0.5), smooth=True)
            # Ribs cover the seams of the sheets.
            half = a if side % 2 == 0 else b
            count = max(5, round(half * 2 / 0.17))
            for i in range(count + 1):
                x = (i / count * 2 - 1) * half
                start = max(0.02, (abs(x) - (a - b)) / b) if side % 2 == 0 else max(0.02, abs(x) / b)
                if start > 0.93:
                    continue
                path = []
                for j in range(7):
                    t = start + (1 - start) * j / 6
                    span = (a - b + b * t) if side % 2 == 0 else b * t
                    path.append(surface(t, side, max(-1, min(1, x / span)) * (1 if side % 2 == 0 else -1)) + Y * 0.012)
                h.tube(path, 0.021, scale(0xF0D4B8, 0.62), "Gilt", 5)
                h.turn("Gilt", path[-1], [(0.027, -0.006), (0.03, 0.01), (0.012, 0.018)], white, Q(Y, [0, pi / 2, pi, -pi / 2][side]), 8)
            # The eaves: a fascia with a hanging fringe of small bells.
            edge = [surface(1, side, i / 14 * 2 - 1) for i in range(15)]
            h.tube([p - Y * 0.03 for p in edge], 0.032, white, "Gilt", 6)
            h.tube([p - Y * 0.085 for p in edge], 0.028, vermilion, "Joinery", 6)
            for i in range(1, 14, 2):
                h.turn("Gilt", edge[i] - Y * 0.2, [(0.028, 0), (0.024, 0.03), (0.012, 0.06), (0.003, 0.1)], white, UP, 7)
            # Hips end in a curled horn.
            hip = [surface(j / 8, side, 1) + Y * 0.025 for j in range(9)]
            tip = hip[-1]
            out = V((tip.x, 0, tip.z)).normalized()
            curl = [tip + out * 0.06 + Y * 0.05, tip + out * 0.12 + Y * 0.13, tip + out * 0.11 + Y * 0.22, tip + out * 0.05 + Y * 0.25]
            h.tube(hip + curl, [0.04] * 9 + [0.036, 0.03, 0.02, 0.007], white, "Gilt", 7)
        ridge = a - b
        h.tube([(x * ridge * 1.02, rise + 0.03 + 0.05 * abs(x) ** 3, 0) for x in (-1, -0.5, 0, 0.5, 1)], 0.055, white, "Gilt", 8)
        finial(h, (0, rise + 0.06, 0), 0.62)
        for s in (-1, 1):
            finial(h, (s * ridge * 0.98, rise + 0.08, 0), 0.36)
        # Underside, so that nobody looks into an empty shell from below.
        h.part("Joinery", [(-a, -0.02, -b), (a, -0.02, -b), (a, -0.02, b), (-a, -0.02, b)], [(0, 1, 2, 3)], maroon)
        if tiers:
            for k, (y, c) in enumerate(((-0.1, malachite), (-0.2, cobalt), (-0.3, vermilion))):
                f = 0.86 - 0.09 * k
                sweep(h, "Joinery", (-a * f, a * f, -b * f, b * f), [(-0.08, y - 0.045), (0, y - 0.045), (0, y + 0.045), (-0.08, y + 0.045)], c, 0.01, 9)
                for s, q, span, off in ((1, Q(), a, b), (1, right, b, a), (1, left, b, a)):
                    cnt = max(3, round(span * f * 2 / 0.2))
                    for i in range(cnt):
                        u = ((i + 0.5) / cnt * 2 - 1) * span * f
                        bar(h, q @ V((u, y, off * f + 0.045)), (0.07, 0.075, 0.09), (ochre, shell, malachite)[k], rot=q)


def flight(h, a, b, width, rise=0.1, rails=(1, -1), dusted=True, rope=0):
    """Worn steps between low plastered walls."""
    a, b = V(a), V(b)
    way = b - a
    level = V((way.x, 0, way.z))
    n = max(2, round(way.y / rise))
    q = Z.rotation_difference(level.normalized()) if level.normalized().z > -0.999 else back
    deep = level.length / n
    for i in range(n):
        p = a + level * ((i + 0.5) / n) + Y * (way.y * (i + 1) / n - 0.075)
        c = scale(slab, chance.uniform(0.86, 1.16))
        h.box(p, (width * chance.uniform(0.985, 1.01), 0.15, deep + 0.05), c, "Slab", 0.018, q @ Q(Z, chance.uniform(-0.008, 0.008)))
        if dusted and i % 2:
            s = (-1) ** (i // 2)
            snowcap(h, p + q @ V((s * width * 0.36, 0.072, 0)), width * chance.uniform(0.2, 0.34), deep * 0.95, 0.035, q)
    side = q @ X
    for s in rails:
        off = side * s * (width / 2 + 0.07)
        up = Y * 0.17
        h.beam(a + off + up - Y * 0.12, b + off + up - Y * 0.12, 0.5, 0.13, lime, "Limewash", 0.02)
        h.beam(a + off + up + Y * 0.14, b + off + up + Y * 0.14, 0.06, 0.19, maroon, "Twigs", 0.012)


    if not rope:
        return
    # On the side of the drop a rope runs from post to post.
    m = max(2, round(way.length / 1.15))
    tops = []
    for i in range(m + 1):
        p = a + way * (i / m) + side * rope * (width / 2 - 0.02)
        h.rod(p - Y * 0.1, p + Y * 0.42, 0.034, plank, "Plank", 0.028, 8)
        h.ball(p + Y * 0.43, (0.045, 0.04, 0.045), vermilion, "Joinery", n=9, k=6)
        tops.append(p + Y * 0.36)
    for p, q_ in zip(tops, tops[1:]):
        h.tube([p.lerp(q_, k / 6) - Y * 0.1 * (1 - (k / 3 - 1) ** 2) for k in range(7)], 0.013, 0xCBB083, "Weave", 5)


def stair(h, a, b, width, rise, drop):
    """A broad stair for pilgrims, each step hollowed by all who went before, and
    a wall to lean on along the side of the drop (1 or -1)."""
    a, b = V(a), V(b)
    way = b - a
    level = V((way.x, 0, way.z))
    n = max(2, round(way.y / rise))
    q = Z.rotation_difference(level.normalized()) if level.normalized().z > -0.999 else back
    deep, high = level.length / n, way.y / n
    side = q @ X
    m = 10
    for i in range(n):
        o = a + level * (i / n) + Y * (way.y * i / n)
        lean, own = chance.uniform(-0.012, 0.012), chance.uniform(0.84, 1.14)
        middle, hollow = chance.uniform(-0.12, 0.12), chance.uniform(0.035, 0.06)
        vs, tones = [], []
        for j in range(m + 1):
            u = j / m - 0.5
            worn = hollow * max(0, 1 - ((u - middle) / 0.34) ** 2) ** 1.5
            top = high + lean * u - worn
            for y, z in ((-0.12, 0), (top - 0.045, -0.004), (top - 0.008, 0.02), (top, 0.055), (top + 0.004, deep + 0.03)):
                vs.append(o + q @ V((u * width, y, z + 0.012 * sin(9 * u + i))))
                tones.append(scale(slab, own * (1.0 + 2.2 * worn - 0.16 * (y < 0))))
        fs = [(5 * j + k, 5 * j + k + 1, 5 * (j + 1) + k + 1, 5 * (j + 1) + k) for j in range(m) for k in range(4)]
        h.part("Slab", vs, fs, colors=tones)
        # Snow gathers in the corners, where nobody steps.
        for s in (-1, 1):
            w = chance.uniform(0.14, 0.32)
            snowcap(h, o + q @ V((s * (width / 2 - w / 2 - 0.02), high - 0.004, deep * 0.55)), w, deep * 0.9, 0.05, q)
    off = side * drop * (width / 2 + 0.1)
    h.beam(a + off - Y * 0.08, b + off - Y * 0.08, 0.2, 0.84, lime, "Limewash", 0.02)
    h.beam(a + off + Y * 0.37, b + off + Y * 0.37, 0.27, 0.08, maroon, "Twigs", 0.012)
    h.beam(a + off + Y * 0.43, b + off + Y * 0.43, 0.25, 0.06, white, "Drift", 0.02)
    # A post at both ends, and one wherever somebody needs to catch their breath.
    k = max(1, round(way.length / 3.6))
    for i in range(k + 1):
        p = a + way * (i / k) + off
        sweep(h, "Limewash", (p.x - 0.17, p.x + 0.17, p.z - 0.17, p.z + 0.17), [(0.02, p.y - 0.5), (0, p.y + 0.56)], lime, 0.03, 1, 0.004)
        sweep(h, "Twigs", (p.x - 0.17, p.x + 0.17, p.z - 0.17, p.z + 0.17), [(0.03, p.y + 0.5), (0.03, p.y + 0.6)], maroon, 0.02, 1, 0, cap=True)
        snowcap(h, p + Y * 0.6, 0.4, 0.4, 0.1)


def lantern(h, at, s):
    """A stone lantern with a fire behind paper."""
    with h.push(at):
        sweep(h, "Slab", tuple(k * 0.24 * s for k in (-1, 1, -1, 1)), [(0, 0), (0, 0.1 * s), (-0.05 * s, 0.13 * s)], slab, 0.02, 1, 0, cap=True)
        h.turn("Slab", (0, 0.1 * s, 0), [(0.13 * s, 0), (0.1 * s, 0.08 * s), (0.09 * s, 0.5 * s), (0.12 * s, 0.6 * s), (0.25 * s, 0.68 * s), (0.26 * s, 0.74 * s), (0.02 * s, 0.75 * s)], slab, UP, 14)
        h.box((0, 1.03 * s, 0), (0.27 * s, 0.36 * s, 0.27 * s), 0xFFC98A, "Pane", 0.01)
        for x in (-1, 1):
            for z in (-1, 1):
                h.box((x * 0.15 * s, 1.03 * s, z * 0.15 * s), (0.06 * s, 0.4 * s, 0.06 * s), slab, "Slab", 0.008)
        for k in range(4):
            with h.push((0, 1.03 * s, 0), Q(Y, k * pi / 2)):
                bar(h, (0, 0, 0.145 * s), (0.022 * s, 0.36 * s, 0.02 * s), maroon)
                bar(h, (0, 0, 0.145 * s), (0.27 * s, 0.022 * s, 0.02 * s), maroon)
        sweep(h, "Slab", tuple(k * 0.19 * s for k in (-1, 1, -1, 1)), [(0, 1.21 * s), (0.13 * s, 1.24 * s), (0.14 * s, 1.29 * s), (-0.06 * s, 1.42 * s), (-0.13 * s, 1.5 * s)], slab, 0.02, 1, 0, cap=True)
        h.ball((0, 1.54 * s, 0), (0.06 * s, 0.07 * s, 0.06 * s), slab, "Slab", n=10, k=6)
        snowcap(h, (0, 1.4 * s, 0), 0.34 * s, 0.34 * s, 0.07 * s)


def stupa(h, at, s):
    """A white dome over stepped plinths, with thirteen gilded rings."""
    with h.push(at):
        y = 0
        for half, t in ((0.62, 0.12), (0.54, 0.1), (0.57, 0.24), (0.66, 0.06), (0.5, 0.1), (0.43, 0.1), (0.36, 0.1)):
            r = half * s
            sweep(h, "Limewash", (-r, r, -r, r), [(-0.03, y * s), (0, y * s + 0.01), (0, (y + t) * s - 0.012), (-0.02, (y + t) * s), (-r * 0.5, (y + t) * s + 0.004)], lime, 0.03, 0.4, 0.004, cap=True)
            y += t
        h.turn("Limewash", (0, y * s, 0), [(r * s, z * s) for r, z in ((0.3, 0), (0.33, 0.05), (0.36, 0.22), (0.39, 0.42), (0.36, 0.53), (0.24, 0.6), (0.12, 0.62))], lime, UP, 32)
        h.turn("Gilt", (0, (y + 0.05) * s, 0), [(0.335 * s, -0.02), (0.352 * s, 0), (0.34 * s, 0.02)], white, UP, 32)
        with h.push((0, (y + 0.31) * s, 0.352 * s)):
            plate(h, "Joinery", [(-0.1 * s, -0.12 * s), (0.1 * s, -0.12 * s), (0.1 * s, 0.05 * s), (0, 0.13 * s), (-0.1 * s, 0.05 * s)], -0.06, 0.02, maroon)
            plate(h, "Gilt", [(-0.06 * s, -0.09 * s), (0.06 * s, -0.09 * s), (0.06 * s, 0.03 * s), (0, 0.085 * s), (-0.06 * s, 0.03 * s)], 0, 0.034, white)
        y += 0.6
        sweep(h, "Limewash", tuple(k * 0.13 * s for k in (-1, 1, -1, 1)), [(0, y * s), (0, (y + 0.12) * s), (0.03, (y + 0.13) * s), (0.03, (y + 0.16) * s), (-0.05, (y + 0.165) * s)], lime, 0.01, 1, cap=True)
        y += 0.16
        for i in range(13):
            r = (0.115 - 0.0068 * i) * s
            h.turn("Gilt", (0, (y + 0.045 * i) * s, 0), [(r * 0.7, 0), (r, 0.01 * s), (r * 0.98, 0.028 * s), (r * 0.66, 0.042 * s)], white, UP, 18)
        y += 0.585
        h.turn("Gilt", (0, y * s, 0), [(0.03 * s, 0), (0.17 * s, 0.02 * s), (0.16 * s, 0.05 * s), (0.05 * s, 0.09 * s), (0.028 * s, 0.13 * s)], white, UP, 20)
        h.pipe((0, (y + 0.2) * s, 0), 0.06 * s, 0.014 * s, white, "Gilt", n=20, sweep=pi, start=pi)
        h.ball((0, (y + 0.23) * s, 0), (0.042 * s,) * 3, white, "Gilt")
        h.turn("Gilt", (0, (y + 0.26) * s, 0), [(0.02 * s, 0), (0.026 * s, 0.03 * s), (0.002, 0.09 * s)], white, UP, 10)
        snowcap(h, (0, 1.42 * s * 0.36 + 0.0, 0.6 * s), 1.1 * s, 0.09, 0.03)


def juniper(h, at, s, lean=(0.2, 0.0)):
    """Weathered trunk, flat dark cushions of needles, and snow on top of each."""
    p = V(at)
    top = p + V((lean[0], 1.0, lean[1])) * s
    path = [bez(p - Y * 0.15, p + V((-0.18, 0.4, 0.08)) * s, top - V((lean[0] * 1.6, 0.45, 0)) * s, top, i / 9) for i in range(10)]
    h.tube(path, [s * (0.075 - 0.006 * i) for i in range(10)], 0x6A4A38, "Plank", 8)
    for i in range(9):
        t = 0.38 + 0.62 * i / 8
        a = i * 2.4
        root = path[min(9, int(t * 9))]
        tip = root + V((cos(a) * 0.5 * (1.15 - t), 0.1 + 0.1 * t, sin(a) * 0.42 * (1.15 - t))) * s
        h.tube([root, between(root, tip, 0.5) - Y * 0.02 * s, tip], [0.03 * s, 0.022 * s, 0.01 * s], 0x5A4034, "Plank", 6)
        for k in range(10):
            c = tip + V((chance.uniform(-0.19, 0.19), chance.uniform(-0.04, 0.05), chance.uniform(-0.16, 0.16))) * s
            for j in range(4):
                d = V((chance.uniform(-1, 1), chance.uniform(0.1, 0.8), chance.uniform(-1, 1))).normalized()
                h.rod(c, c + d * s * 0.11, 0.03 * s, scale(0x2F5B45, chance.uniform(0.6, 1.3)), "Weave", 0.006 * s, 5)
        h.ball(tip + Y * 0.06 * s, (0.17 * s, 0.035 * s, 0.14 * s), white, "Drift", n=9, k=5)
