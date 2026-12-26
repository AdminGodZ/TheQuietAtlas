"""The drawing office: outlines, inks and the marks a printer makes.

Everything is drawn in the units of the island with y pointing up, and returned
as pieces of SVG. Two plates are printed: "wash" holds the colours and "key" the
indigo line drawing, which never sits quite straight on top of them.
"""

from math import cos, hypot, pi, sin, tau
from random import Random
import numpy as np

stock = "#fbf6ea"
cream, linen, sand = "#f6ecd6", "#ecdcbd", "#dcc497"
red, brick, rose, blush = "#d8432b", "#b9351f", "#e98a72", "#f6cbb8"
indigo, night, slate, haze, sky = "#27406f", "#16294d", "#5d78a3", "#a9bfd6", "#d5e5ee"
mint, leaf, moss, pale = "#a8d8c3", "#5faa8c", "#3a7f6b", "#dcf0e4"
mustard, gold, straw = "#e5a62f", "#c98a1d", "#f5d68b"


def f(v):
    return ("%.4f" % v).rstrip("0").rstrip(".")


def d(points, close=True):
    return "M" + "L".join(f(x) + " " + f(y) for x, y in points) + ("Z" if close else "")


def fill(points, colour, opacity=1):
    return '<path d="%s" fill="%s"%s/>' % (d(points), colour, "" if opacity == 1 else ' fill-opacity="%s"' % f(opacity))


def fills(loops, colour, opacity=1):
    """One shape with holes in it."""
    return '<path fill-rule="evenodd" d="%s" fill="%s" fill-opacity="%s"/>' % (
        "".join(d(p) for p in loops), colour, f(opacity),
    )


def line(points, width=0.022, colour=indigo, opacity=1, close=False, dash=None, cap="round"):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="%s" stroke-linejoin="round"%s%s/>' % (
        d(points, close), colour, f(width), cap,
        "" if opacity == 1 else ' stroke-opacity="%s"' % f(opacity),
        ' stroke-dasharray="%s"' % " ".join(f(v) for v in dash) if dash else "",
    )


def dot(x, y, r, colour=indigo, opacity=1):
    return '<circle cx="%s" cy="%s" r="%s" fill="%s" fill-opacity="%s"/>' % (f(x), f(y), f(r), colour, f(opacity))


def moved(parts, x=0, y=0, turn=0, scale=1, flip=False):
    return '<g transform="translate(%s %s) rotate(%s) scale(%s %s)">%s</g>' % (
        f(x), f(y), f(turn * 180 / pi), f(-scale if flip else scale), f(scale), "".join(parts),
    )


# A maker's figures, written with a soft pencil.
FIGURES = {
    "0": [[(0.5, 1), (0.12, 0.75), (0.1, 0.3), (0.45, 0), (0.85, 0.28), (0.86, 0.72), (0.5, 1)]],
    "1": [[(0.2, 0.75), (0.55, 1), (0.52, 0)]],
    "2": [[(0.12, 0.76), (0.45, 1), (0.82, 0.76), (0.6, 0.42), (0.1, 0.02), (0.88, 0.06)]],
    "3": [[(0.14, 0.9), (0.55, 1), (0.78, 0.76), (0.42, 0.54), (0.84, 0.3), (0.5, 0), (0.1, 0.12)]],
    "4": [[(0.62, 1), (0.08, 0.34), (0.92, 0.36)], [(0.66, 0.6), (0.62, 0)]],
    "5": [[(0.82, 0.98), (0.24, 0.96), (0.2, 0.56), (0.62, 0.6), (0.84, 0.3), (0.5, 0), (0.1, 0.1)]],
    "6": [[(0.74, 0.98), (0.26, 0.6), (0.16, 0.2), (0.5, 0), (0.82, 0.24), (0.52, 0.5), (0.2, 0.32)]],
    "7": [[(0.1, 0.96), (0.88, 0.98), (0.42, 0)], [(0.36, 0.5), (0.78, 0.54)]],
    "8": [[(0.5, 0.52), (0.2, 0.76), (0.5, 1), (0.78, 0.76), (0.5, 0.52), (0.14, 0.24), (0.5, 0), (0.86, 0.24), (0.5, 0.52)]],
    "9": [[(0.8, 0.7), (0.46, 0.5), (0.18, 0.74), (0.5, 1), (0.8, 0.72), (0.72, 0.3), (0.36, 0)]],
}


def figures(number, x, y, high, colour, width=0.02, opacity=0.8):
    text, out = str(number), []
    left = x - 0.36 * high * (len(text) - 0.18)
    for i, c in enumerate(text):
        for stroke in FIGURES[c]:
            path = [(left + (i + a) * 0.72 * high * 0.92, y + b * high) for a, b in stroke]
            out.append(line(spline(path, 5) if len(path) > 3 else path, width, colour, opacity))
    return out


_clips = [0]


def inside(points, parts, extra=()):
    """Keep a drawing within an outline."""
    _clips[0] += 1
    name = "c%d" % _clips[0]
    return '<clipPath id="%s"><path clip-rule="evenodd" d="%s"/></clipPath><g clip-path="url(#%s)">%s</g>' % (
        name, d(points) + "".join(d(p) for p in extra), name, "".join(parts),
    )


# Outlines


def rect(x, y, w, h):
    return [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]


def arc(x, y, r, a, b, n=None, ry=None):
    n = n or max(3, int(abs(b - a) * 7))
    return [(x + r * cos(a + (b - a) * i / n), y + (ry or r) * sin(a + (b - a) * i / n)) for i in range(n + 1)]


def disc(x, y, r, n=40, ry=None):
    return arc(x, y, r, 0, tau, n, ry)[:-1]


def rounded(points, r, n=5):
    """Take the corners off a polygon."""
    out, m = [], len(points)
    for i in range(m):
        a, b, c = points[i - 1], points[i], points[(i + 1) % m]
        u = (a[0] - b[0], a[1] - b[1])
        v = (c[0] - b[0], c[1] - b[1])
        s, t = hypot(*u), hypot(*v)
        k = min(r, s * 0.48, t * 0.48)
        p = (b[0] + u[0] / s * k, b[1] + u[1] / s * k)
        q = (b[0] + v[0] / t * k, b[1] + v[1] / t * k)
        for j in range(n + 1):
            w = j / n
            out.append(
                tuple((1 - w) ** 2 * p[e] + 2 * w * (1 - w) * b[e] + w * w * q[e] for e in (0, 1))
            )
    return out


def arch(x, y, w, h, n=12):
    """A doorway with a round head, h being its full height."""
    r = w / 2
    return [(x, y), (x + w, y)] + arc(x + r, y + h - r, r, 0, pi, n)


def spline(points, n=8, closed=False):
    out, m = [], len(points)
    for i in range(m if closed else m - 1):
        a, b, c, e = [points[k % m] if closed else points[max(0, min(m - 1, k))] for k in (i - 1, i, i + 1, i + 2)]
        for j in range(n):
            t = j / n
            out.append(
                tuple(
                    0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t**3)
                    for p, q, r, s in zip(a, b, c, e)
                )
            )
    return out if closed else out + [tuple(points[-1])]


def area(p):
    return 0.5 * sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1]))


def bounds(p):
    xs, ys = [q[0] for q in p], [q[1] for q in p]
    return min(xs), min(ys), max(xs), max(ys)


def holds(loop, x, y):
    """Which of the points (numpy arrays) lie inside a loop."""
    hit = np.zeros(np.shape(x), dtype=bool)
    for (ax, ay), (bx, by) in zip(loop, loop[1:] + loop[:1]):
        if ay == by:
            continue
        hit ^= ((ay > y) != (by > y)) & (x < (bx - ax) * (y - ay) / (by - ay) + ax)
    return hit


# Fields. A shape can be anything that has a sign: roads, puddles, torn edges.


def lattice(x0, y0, x1, y1, step):
    xs, ys = np.arange(x0, x1 + step, step), np.arange(y0, y1 + step, step)
    return np.meshgrid(xs, ys)


def drift(x, y, size, seed=0):
    """Smooth noise in [-1, 1]."""
    g = np.random.default_rng(seed).uniform(-1, 1, (64, 64))
    u, v = np.asarray(x) / size + 17.3, np.asarray(y) / size + 11.9
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    a, b = u - i, v - j
    a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    row = lambda k: g[(j + k) % 64, i % 64] * (1 - a) + g[(j + k) % 64, (i + 1) % 64] * a
    return row(0) * (1 - b) + row(1) * b


def rough(x, y, size, seed=0):
    return drift(x, y, size, seed) * 0.6 + drift(x, y, size / 2.7, seed + 1) * 0.28 + drift(x, y, size / 7, seed + 2) * 0.16


def capsule(x, y, a, b, r):
    ax, ay, bx, by = *a, *b
    e = (bx - ax, by - ay)
    t = np.clip(((x - ax) * e[0] + (y - ay) * e[1]) / max(1e-9, e[0] ** 2 + e[1] ** 2), 0, 1)
    return np.hypot(x - ax - t * e[0], y - ay - t * e[1]) - r


def merge(a, b, soft):
    h = np.maximum(soft - np.abs(a - b), 0) / soft
    return np.minimum(a, b) - h * h * soft / 4


def trace(field, x, y, level=0.0):
    """The outlines of everything below a level, anticlockwise around the shape."""
    v = np.pad(field - level, 1, constant_values=1.0)
    step = x[0, 1] - x[0, 0]
    ox, oy = x[0, 0] - step, y[0, 0] - step
    inner = v < 0
    follow = {}

    def cut(p, q):
        a, b = v[p], v[q]
        t = a / (a - b)
        return (ox + step * (p[1] + (q[1] - p[1]) * t), oy + step * (p[0] + (q[0] - p[0]) * t))

    code = inner[:-1, :-1] * 1 + inner[:-1, 1:] * 2 + inner[1:, 1:] * 4 + inner[1:, :-1] * 8
    turns = {
        1: [(3, 0)], 2: [(0, 1)], 3: [(3, 1)], 4: [(1, 2)], 5: [(3, 0), (1, 2)], 6: [(0, 2)], 7: [(3, 2)],
        8: [(2, 3)], 9: [(2, 0)], 10: [(0, 1), (2, 3)], 11: [(2, 1)], 12: [(1, 3)], 13: [(1, 0)], 14: [(0, 3)],
    }
    where = {}
    for j, i in zip(*np.nonzero((code > 0) & (code < 15))):
        corners = [((j, i), (j, i + 1)), ((j, i + 1), (j + 1, i + 1)), ((j + 1, i), (j + 1, i + 1)), ((j, i), (j + 1, i))]
        for a, b in turns[int(code[j, i])]:
            follow[corners[a]] = corners[b]
            for k in (a, b):
                if corners[k] not in where:
                    where[corners[k]] = cut(*corners[k])
    loops = []
    while follow:
        first = next(iter(follow))
        at, loop = first, []
        while at in follow:
            loop.append(where[at])
            at = follow.pop(at)
        if len(loop) > 5:
            loops.append(loop if area(loop) > 0 else loop)
    return loops


def slim(points, slack):
    """Drop the points a line can do without (Douglas and Peucker)."""
    p = np.asarray(points)

    def cut(a, b):
        if b <= a + 1:
            return []
        q, r = p[a], p[b]
        e = r - q
        n = np.hypot(*e)
        s = p[a + 1 : b] - q
        away = np.abs(e[0] * s[:, 1] - e[1] * s[:, 0]) / n if n > 1e-9 else np.hypot(*s.T)
        i = int(away.argmax())
        if away[i] < slack:
            return []
        i += a + 1
        return cut(a, i) + [i] + cut(i, b)

    m = len(p)
    half = int(np.hypot(*(p - p[0]).T).argmax())
    keep = [0] + cut(0, half) + [half] + cut(half, m - 1) + [m - 1]
    return [tuple(map(float, p[i])) for i in keep]


# Marks


def hatch(shape, angle, gap, width=0.012, colour=indigo, opacity=0.8, seed=1, broken=0.0, holes=()):
    """Engraver's lines across an outline, drawn by hand."""
    r = Random(seed)
    x0, y0, x1, y1 = bounds(shape)
    cx, cy, reach = (x0 + x1) / 2, (y0 + y1) / 2, hypot(x1 - x0, y1 - y0) / 2 + gap
    c, s = cos(angle), sin(angle)
    out = []
    for k in range(-int(reach / gap), int(reach / gap) + 1):
        o = k * gap + r.uniform(-0.13, 0.13) * gap
        t = -reach + r.uniform(0, gap)
        while t < reach:
            n = reach * 2 if not broken else r.uniform(0.25, 1.1) * gap / broken
            a, b = t, min(reach, t + n)
            e = o + r.uniform(-0.1, 0.1) * gap
            out.append("M%s %sL%s %s" % (f(cx + a * c - o * s), f(cy + a * s + o * c), f(cx + b * c - e * s), f(cy + b * s + e * c)))
            t = b + (r.uniform(0.3, 1.2) * gap if broken else 0)
    stroke = '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-opacity="%s" stroke-linecap="round"/>' % (
        "".join(out), colour, f(width), f(opacity),
    )
    return inside(shape, [stroke], holes)


def stipple(shape, gap, r=0.012, colour=indigo, opacity=0.7, seed=1, fade=None):
    rnd = Random(seed)
    x0, y0, x1, y1 = bounds(shape)
    out = []
    for j in range(int((y1 - y0) / gap) + 2):
        for i in range(int((x1 - x0) / gap) + 2):
            x = x0 + (i + 0.5 * (j % 2) + rnd.uniform(-0.3, 0.3)) * gap
            y = y0 + (j * 0.9 + rnd.uniform(-0.3, 0.3)) * gap
            k = fade(x, y) if fade else 1
            if rnd.random() < k:
                out.append(dot(x, y, r * rnd.uniform(0.6, 1.3), colour, opacity))
    return inside(shape, out)


def scallops(x, y, w, h, size, colour=indigo, width=0.013, opacity=0.9, fillings=None, seed=2):
    """Overlapping tiles, from the ridge down to the eave."""
    r = Random(seed)
    lines, tiles = [], []
    rows = max(1, round(h / (size * 0.62)))
    for j in range(rows):
        t = y + h * (rows - j) / rows
        n = max(1, round(w / size))
        for i in range(-1, n + 1):
            cx = x + (i + 0.5 * (j % 2) + 0.5) * w / n
            path = arc(cx, t - h / rows * 0.35, w / n / 2, pi, tau, 8, h / rows * 0.7)
            if fillings and r.random() < 0.4:
                tiles.append(fill(path + [(cx + w / n / 2, t), (cx - w / n / 2, t)], r.choice(fillings), 0.55))
            lines.append(line(path, width, colour, opacity))
    return tiles, lines


def tinted(shape, colour, seed=1, opacity=1.0, bleed=0.05, loose=0.0):
    """A wash laid by hand. It pools along its border and lets the paper sparkle."""
    r = Random(seed)
    x0, y0, x1, y1 = bounds(shape)
    span = max(x1 - x0, y1 - y0)
    parts = [fill(shape, colour, 0.74 * opacity)]
    for k in range(5):
        cx, cy = r.uniform(x0, x1), r.uniform(y0, y1)
        a, b = r.uniform(0.16, 0.42) * span, r.uniform(0.1, 0.3) * span
        turn = r.uniform(0, pi)
        blob = [
            (
                cx + (a * cos(t) * cos(turn) - b * sin(t) * sin(turn)) * (1 + 0.13 * sin(3 * t + k)),
                cy + (a * cos(t) * sin(turn) + b * sin(t) * cos(turn)) * (1 + 0.11 * cos(4 * t + k)),
            )
            for t in [tau * i / 26 for i in range(26)]
        ]
        parts.append(fill(blob, colour, 0.17 * opacity))
    parts.append(line(shape, bleed, colour, 0.42 * opacity, True))
    return inside(shape, parts) if not loose else "".join(parts)


def pencil(points, seed=1, width=0.009):
    """The maker's construction lines, which overshoot their corners."""
    r = Random(seed)
    out = []
    for a, b in zip(points, points[1:]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        n = hypot(dx, dy) or 1
        o = r.uniform(0.04, 0.13)
        out.append(line([(a[0] - dx / n * o, a[1] - dy / n * o), (b[0] + dx / n * o, b[1] + dy / n * o)], width, "#6d6a72", r.uniform(0.25, 0.42)))
    return "".join(out)
