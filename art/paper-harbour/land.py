"""The two printed pages: a coast with fields on the left, a harbour on the right.

Here y runs away from the reader. Land is a die-cut sheet, and the water is
printed on another one below it.
"""

from math import cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from card import Card, pressed, shoot
from book import at, star
import studio
from draw import (
    arc, blush, brick, capsule, cream, d, disc, dot, f, fill, fills, gold, hatch, haze, indigo, inside,
    lattice, leaf, line, linen, merge, mint, moss, mustard, pale, pencil, rect, red, rose, rough, sand, slate, slim,
    spline, stock, straw, trace,
)

K = 280


def layout():
    d_ = studio.dims
    g = d_["grid"]
    places = {}
    for i in range(40):
        c = i % 20
        places[i] = ((1 if i >= 20 else -1) * g["x"][c % 4], -g["z"][c // 4])
    return d_, places


PLAZA, ROAD = 0.53, 0.33


def grid(right):
    b = studio.dims["book"]
    x0 = 0 if right else -b["wide"]
    return lattice(x0 - 0.09, -b["deep"] / 2 - 0.09, x0 + b["wide"] + 0.09, b["deep"] / 2 + 0.09, 0.03)


def roads(x, y, right, mirror=False):
    d_, places = layout()
    s = -1 if mirror else 1
    out = np.full(x.shape, 9.0)
    near = [i for i in range(40) if (i >= 20) == (right != mirror)]
    linked = {i for p in d_["paths"] for i in p}
    for a, b in d_["paths"]:
        if a in near:
            p, q = places[a], places[b]
            out = merge(out, capsule(x, y, (s * p[0], p[1]), (s * q[0], q[1]), ROAD), 0.22)
    for i in near:
        if i in linked:
            p = places[i]
            out = merge(out, np.hypot(x - s * p[0], y - p[1]) - PLAZA, 0.22)
    return out


def doorway(x, y, right):
    """The last steps, from the end of the way to the stairs of the lighthouse."""
    if right:
        return np.full(x.shape, 9.0)
    a, b = layout()[1][studio.dims["goal"]], studio.dims["steps"]
    return capsule(x, y, a, (b[0], -b[1]), 0.24)


def tube(x, y, points, r):
    out = np.full(x.shape, 9.0)
    for a, b in zip(points, points[1:]):
        out = np.minimum(out, capsule(x, y, a, b, r))
    return out


def sea(x, y, right):
    """Below zero in the water."""
    d_, _ = layout()
    wob = 0.1 * rough(x, y, 1.9, 5)
    if right:
        shore = np.interp(y, [-7, -4, -1, 1.3, 2.2, 2.75, 3.4, 4.6, 7], [8.18, 8.22, 8.16, 8.2, 7.6, 6.75, 6.32, 6.1, 5.7])
        out = shore - x
        c = d_["canal"]
        w = (c["x"][1] - c["x"][0]) / 2
        cx = (c["x"][0] + c["x"][1]) / 2
        end = -c["z"][0] - w
        water = np.where(y > end, np.hypot(x - cx, y - end) - w, np.abs(x - cx) - w)
        return np.minimum(out + wob * 0.35, water)
    shore = np.interp(y, [-7, 0.1, 0.8, 1.6, 2.15, 2.7, 3.6, 4.6, 5.4, 7], [-10.2, -9.15, -8.6, -8.3, -7.3, -6.35, -6.02, -5.75, -5.2, -4.7])
    return x - shore + wob


def sheet(x, y, right):
    """Below zero on the paper, with a torn outer edge."""
    b = studio.dims["book"]
    out = np.maximum(np.abs(y) - b["deep"] / 2, (x if right else -x) - b["wide"])
    return np.maximum(out + 0.028 * rough(x, y, 0.42, 21) + 0.012, (-x if right else x) + 0.012)


def ripple(field, x, y, ink):
    """Lines that follow the shore, as on an old chart."""
    out = []
    for k, (level, w, o) in enumerate([(-0.1, 0.02, 0.8), (-0.22, 0.015, 0.62), (-0.38, 0.012, 0.5), (-0.6, 0.01, 0.4), (-0.88, 0.009, 0.32), (-1.24, 0.008, 0.26)]):
        for loop in trace(field + 0.05 * rough(x, y, 0.8, 80 + k), x, y, level):
            out.append(line(slim(loop, 0.006), w, ink, o, True))
    return out


def fans(x0, y0, w, h, size, colour, width=0.011, opacity=0.5):
    out = []
    rows = int(h / (size * 0.5)) + 2
    for j in range(rows):
        for i in range(int(w / size) + 2):
            cx, cy = x0 + (i + 0.5 * (j % 2)) * size, y0 + j * size * 0.5
            for r in (0.5, 0.33, 0.17):
                out.append(line(arc(cx, cy, size * r, 0.12 * pi, 0.88 * pi, 7), width, colour, opacity))
    return out


def tufts(shape, gap, colour, seed, opacity=0.55):
    r = Random(seed)
    xs, ys = [p[0] for p in shape], [p[1] for p in shape]
    out = []
    y = min(ys)
    while y < max(ys):
        x = min(xs) + r.uniform(0, gap)
        while x < max(xs):
            a, b, s = x + r.uniform(-0.2, 0.2) * gap, y + r.uniform(-0.2, 0.2) * gap, r.uniform(0.6, 1.1) * 0.055
            for t in (-0.5, 0, 0.5):
                out.append(line([(a + t * s * 0.6, b), (a + t * s * 1.5, b + s * (1.6 - abs(t)))], 0.011, colour, opacity))
            x += gap
        y += gap * 0.7
    return inside(shape, out)


def orchard(shape, gap, seed, tone, fruit, clearing=None):
    r = Random(seed)
    xs, ys = [p[0] for p in shape], [p[1] for p in shape]
    out = []
    y, j = min(ys), 0
    while y < max(ys):
        x = min(xs) + (gap / 2 if j % 2 else 0)
        while x < max(xs):
            if clearing and hypot(x - clearing[0], (y - clearing[1]) * 0.8) < clearing[2]:
                x += gap
                continue
            out.append(dot(x + 0.03, y - 0.035, gap * 0.29, indigo, 0.16))
            out.append(dot(x, y, gap * 0.28, tone, 0.95))
            out.append(line(arc(x, y, gap * 0.28, 0.2, 5.4, 12), 0.011, moss, 0.8))
            for _ in range(3):
                a, q = r.uniform(0, tau), r.uniform(0.05, 0.17) * gap
                out.append(dot(x + q * cos(a), y + q * sin(a), 0.017, fruit))
            x += gap
        y += gap * 0.86
        j += 1
    return inside(shape, out)


def furrows(shape, angle, gap, colour, seed, opacity=0.5):
    return hatch(shape, angle, gap, 0.02, colour, opacity, seed)


def blooms(shape, gap, seed, tones):
    r = Random(seed)
    xs, ys = [p[0] for p in shape], [p[1] for p in shape]
    out = []
    y, j = min(ys), 0
    while y < max(ys):
        tone = tones[(j // 2) % len(tones)]
        x = min(xs)
        while x < max(xs):
            a, b = x + r.uniform(-0.25, 0.25) * gap, y + r.uniform(-0.2, 0.2) * gap
            out.append(dot(a, b, gap * r.uniform(0.18, 0.28), tone, 0.9))
            if r.random() < 0.35:
                out.append(dot(a, b, 0.01, stock))
            x += gap
        y += gap * 0.8
        j += 1
    return inside(shape, out)


def patches(x, y, land, seeds, seed):
    """Fields between the roads. Their borders wander like hedges."""
    u = x + 0.13 * rough(x, y, 0.9, seed)
    v = y + 0.13 * rough(x, y, 0.9, seed + 7)
    far = np.stack([np.maximum(np.abs(u - a) * 0.8, np.abs(v - b)) * 0.5 + 0.5 * np.hypot(u - a, v - b) for a, b in seeds])
    order = np.sort(far, axis=0)
    out = []
    for i in range(len(seeds)):
        other = np.where(far[i] <= order[0] + 1e-9, order[1], order[0])
        cell = np.maximum((far[i] - other) * 0.5 + 0.035, land)
        out.append([slim(q, 0.008) for q in trace(cell, x, y) if len(q) > 24])
    return out


def cobbles(field, x, y, right, seed):
    """Rounded stones, set by hand between the kerbs."""
    d_, places = layout()
    r = Random(seed)
    out = []
    step = 0.128
    h, w = field.shape
    x0, y0, s = x[0, 0], y[0, 0], x[0, 1] - x[0, 0]
    linked = {i for p in d_["paths"] for i in p}
    centres = [places[i] for i in linked if (i >= 20) == right]
    j = 0
    b = y0
    tones = [linen, sand, "#e4d6c4", "#d9d3cc", "#efe3cb"]
    fillings, edges = [], []
    while b < y0 + h * s:
        a = x0 + (step / 2 if j % 2 else 0)
        while a < x0 + w * s:
            p, q = a + r.uniform(-0.02, 0.02), b + r.uniform(-0.016, 0.016)
            i, k = int((p - x0) / s), int((q - y0) / s)
            if 0 <= i < w and 0 <= k < h and field[k, i] < -0.075 and min(hypot(p - c[0], q - c[1]) for c in centres) > 0.4:
                m = 7
                size = r.uniform(0.8, 1.05)
                turn = r.uniform(0, tau)
                stone = [(p + step * 0.42 * size * (1 + 0.14 * sin(2 * t + turn)) * cos(t), q + step * 0.36 * size * (1 + 0.1 * cos(3 * t + turn)) * sin(t)) for t in [tau * e / m for e in range(m)]]
                if r.random() < 0.6:
                    fillings.append(fill(stone, r.choice(tones), 0.8))
                edges.append(d(stone))
            a += step
        b += step * 0.86
        j += 1
    out += fillings
    out.append('<path d="%s" fill="none" stroke="%s" stroke-width=".0095" stroke-opacity=".34"/>' % ("".join(edges), slate))
    return out


def tongue(x, y, k):
    """The outline of a flame, k high."""
    shape = [(0, 0), (0.17, 0.05), (0.235, 0.2), (0.17, 0.36), (0.1, 0.45), (0.075, 0.64), (-0.03, 0.47), (-0.07, 0.37), (-0.16, 0.44), (-0.2, 0.27), (-0.215, 0.16), (-0.15, 0.04)]
    return [(x + a * k, y + (b - 0.29) * k) for a, b in spline(shape, 6, True)]


def medal(x, y, lit):
    """The place where the flame burns, and the one that waits for it."""
    n = 24
    out = [dot(x, y, 0.36, indigo)]
    for i in range(n):
        a = tau * i / n
        out.append(line([(x + 0.315 * cos(a), y + 0.315 * sin(a)), (x + 0.345 * cos(a), y + 0.345 * sin(a))], 0.018, mustard if lit else haze, 0.95))
    out.append(line(disc(x, y, 0.29, 40), 0.014, mustard if lit else haze, 1, True))
    if lit:
        out += [fill(tongue(x, y, 0.72), red), fill(tongue(x, y - 0.045, 0.5), mustard), fill(tongue(x, y - 0.08, 0.27), stock)]
    else:
        # Only the outline is printed. Something is missing here.
        out.append(line(tongue(x, y, 0.72), 0.022, stock, 1, True, [0.045, 0.038]))
    return out


def rosette(x, y, ends):
    """The round place where a path stops or turns."""
    out = [dot(x, y, 0.385, stock)]
    for k, (r0, r1, n) in enumerate([(0.265, 0.375, 15), (0.155, 0.255, 10)]):
        for i in range(n):
            a, b = tau * (i + 0.07 + 0.5 * k) / n, tau * (i + 0.93 + 0.5 * k) / n
            stone = arc(x, y, r1, a, b, 3) + arc(x, y, r0, b, a, 3)
            out.append(fill(stone, [linen, "#efe3cb", sand][(i * 7 + k) % 3], 0.85))
            out.append(line(stone, 0.0095, slate, 0.6, True))
    out.append(dot(x, y, 0.118, red, 0.95))
    out.append(line(disc(x, y, 0.118, 24), 0.012, brick, 1, True))
    out.append(fill(star(x, y, 0.09, 4, 0.34), stock))
    return out


def route(right):
    """The dotted line of a walker, from place to place."""
    d_, places = layout()
    out = []
    for a, b in d_["paths"]:
        if (a >= 20) != right:
            continue
        p, q = places[a], places[b]
        n = hypot(q[0] - p[0], q[1] - p[1])
        u = ((q[0] - p[0]) / n, (q[1] - p[1]) / n)
        k = 5
        for i in range(k):
            t = 0.5 + (n - 1.0) * i / (k - 1)
            c = (p[0] + u[0] * t, p[1] + u[1] * t)
            out.append(line([(c[0] - u[0] * 0.05, c[1] - u[1] * 0.05), (c[0] + u[0] * 0.05, c[1] + u[1] * 0.05)], 0.07, red))
    return out


def compass(x, y, r):
    out = [line(disc(x, y, r * q, 48), w, indigo, 0.8, True) for q, w in ((0.62, 0.014), (0.67, 0.008), (0.3, 0.01))]
    for i in range(16):
        a = tau * i / 16
        q = (1.0, 0.52, 0.74, 0.52)[i % 4]
        w = 0.13 if i % 2 == 0 else 0.08
        for s, tone in ((-1, indigo if i % 4 == 0 else slate), (1, stock)):
            p = [(x, y), (x + r * q * sin(a), y + r * q * cos(a)), (x + r * 0.26 * sin(a + s * w * 2.6), y + r * 0.26 * cos(a + s * w * 2.6))]
            out.append(fill(p, tone if i else red if s < 0 else stock))
            out.append(line(p, 0.009, indigo, 0.9, True))
    out.append(dot(x, y, r * 0.09, mustard))
    return out


def frame(right):
    """Neat line with ticks, and the marks for the cutter."""
    b = studio.dims["book"]
    w, h = b["wide"], b["deep"] / 2
    s = 1 if right else -1
    out = []
    for inset, t in ((0.2, 0.016), (0.255, 0.007)):
        out.append(line([(0, -h + inset), (s * (w - inset), -h + inset), (s * (w - inset), h - inset), (0, h - inset)], t, indigo, 0.55))
    n = 42
    for i in range(n):
        y = -h + 0.2 + (2 * h - 0.4) * i / n
        if i % 2 == 0:
            out.append(line([(s * (w - 0.2275), y), (s * (w - 0.2275), y + (2 * h - 0.4) / n)], 0.03, indigo, 0.5, cap="butt"))
    m = 30
    for i in range(m):
        x = s * (w - 0.2) * i / m
        if i % 2 == 0:
            for y in (-h + 0.2275, h - 0.2275):
                out.append(line([(x, y), (x + s * (w - 0.2) / m, y)], 0.03, indigo, 0.5, cap="butt"))
    for y in (-h + 0.105, h - 0.105):
        x = s * (w - 0.105)
        out.append(line(disc(x, y, 0.042, 16), 0.008, red, 0.8, True))
        out.append(line([(x - 0.07, y), (x + 0.07, y)], 0.008, indigo, 0.7))
        out.append(line([(x, y - 0.07), (x, y + 0.07)], 0.008, indigo, 0.7))
    return out


def print_page(right):
    b = studio.dims["book"]
    wide, deep = b["wide"], b["deep"]
    x, y = grid(right)
    water = sea(x, y, right)
    page = sheet(x, y, right)
    road = merge(roads(x, y, right), doorway(x, y, right), 0.16)
    torn = page + 0.3 + 0.05 * rough(x, y, 0.5, 3)
    land = np.maximum(np.maximum(torn, -water + 0.05), -road + 0.045)
    everywhere = np.maximum(torn, -water + 0.05)
    wash, key = [], []
    rnd = Random(12 + right)

    # Water below, on its own sheet.
    deeps = [("#cfeaf0", -9, 1), ("#a9dbe0", -0.16, 0.8), ("#7cc4d2", -0.42, 0.55), ("#5aa9c6", -0.85, 0.42), ("#3f86b4", -1.45, 0.34)]
    wash.append(fills([slim(q, 0.01) for q in trace(water - 0.14, x, y)], deeps[0][0]))
    for tone, level, o in deeps[1:]:
        loops = [slim(q, 0.01) for q in trace(water + 0.12 * rough(x, y, 1.1, 14), x, y, level)]
        if loops:
            wash.append(fills(loops, tone, o))
    key += ripple(water, x, y, indigo)
    r = Random(77 + right)
    for _ in range(190):
        a, c = r.uniform(x.min(), x.max()), r.uniform(y.min(), y.max())
        i, j = int((a - x[0, 0]) / 0.03), int((c - y[0, 0]) / 0.03)
        if water[j, i] < -0.55:
            s = r.uniform(0.09, 0.17)
            key.append(line(arc(a - s / 2, c, s / 2, pi * 0.1, pi * 0.9, 5) [::-1] + arc(a + s / 2, c, s / 2, pi * 0.1, pi * 0.9, 5)[::-1], 0.012, stock, 0.85))

    # Land.
    if right:
        seeds = [(3.0, -5.7), (5.2, -5.7), (7.1, -5.75), (4.4, -3.9), (6.45, -3.6), (6.45, -1.6), (4.42, -2.1), (2.6, -2.0),
                 (4.45, 0.2), (2.7, 0.2), (6.4, 0.35), (0.65, 0.8), (2.4, 2.2), (4.5, 2.2), (5.9, 2.0), (1.4, 4.6), (3.7, 4.6), (5.3, 4.7), (0.6, 3.1), (7.0, 1.9), (2.55, -4.2)]
        looks = ["plank", "fan", "plank", "lawn", "fan", "tile", "lawn", "plank", "fan", "tile", "lawn", "tile", "fan", "lawn", "tile", "fan", "tile", "fan", "tile", "plank", "tile"]
        tones = {"plank": [straw, linen], "fan": [cream, blush], "lawn": [mint, pale], "tile": [blush, cream]}
    else:
        seeds = [(-0.7, -5.7), (-2.4, -4.1), (-4.4, -4.1), (-6.4, -4.05), (-8.6, -4.6), (-4.5, -2.6), (-5.8, -3.0), (-7.4, -2.8), (-8.7, -1.9),
                 (-2.4, -2.0), (-0.6, -2.6), (-4.4, -0.4), (-2.4, 0.2), (-6.6, 0.2), (-8.5, 0.0), (-0.9, 1.4), (-4.4, 1.9), (-2.5, 2.2), (-6.4, 2.0),
                 (-1.2, 3.6), (-3.0, 4.8), (-4.8, 4.7), (-4.2, -5.9), (-7.2, -5.9)]
        looks = ["lawn", "bloom", "furrow", "lawn", "orchard", "lawn", "orchard", "lawn", "furrow", "furrow", "lawn", "bloom", "lawn", "furrow", "lawn",
                 "tile", "orchard", "lawn", "lawn", "fan", "lawn", "furrow", "lawn", "furrow"]
        tones = {"lawn": [mint, pale], "furrow": [straw, "#ecdca8"], "bloom": [pale, blush], "orchard": [pale, mint], "tile": [blush, cream], "fan": [cream, linen]}
    quiet = len(key)
    for i, loops in enumerate(patches(x, y, land, seeds, 100 + right * 30)):
        look = looks[i]
        for q in loops:
            tone = tones[look][i % 2]
            wash.append(fill(q, tone, 0.8))
            wash.append(line(q, 0.06, tone, 0.5, True))
            if look == "lawn":
                key.append(tufts(q, 0.3, moss, i, 0.5))
            elif look == "furrow":
                key.append(furrows(q, (0.3 + 0.9 * i) % pi, 0.105, gold, i, 0.55))
            elif look == "bloom":
                wash.append(blooms(q, 0.115, i, [red, mustard, rose] if i % 2 else [rose, stock, red]))
            elif look == "orchard":
                # Whoever waits at the start stands before a plain meadow.
                home = layout()[1][studio.dims["start"]]
                key.append(tufts(q, 0.42, moss, i, 0.35))
                key.append(orchard(q, 0.37, i, leaf, red, (home[0], home[1] + 0.9, 2.1)))
            elif look == "fan":
                key.append(inside(q, fans(*_box(q), 0.34, slate, 0.009, 0.5)))
            elif look == "tile":
                key.append(hatch(q, 0.5 * pi, 0.17, 0.009, rose, 0.7, i))
                key.append(hatch(q, 0.0, 0.17, 0.009, rose, 0.7, i + 3))
            elif look == "plank":
                key.append(hatch(q, 0.5 * pi if i % 3 else 0.0, 0.12, 0.011, gold, 0.65, i))
    key[:] = key[:quiet] + ['<g opacity=".68">%s</g>' % "".join(key[quiet:])]
    # A kerb of dressed stone where the land meets the water.
    band = np.maximum(np.maximum(-water, water - 0.2), torn)
    for q in trace(band, x, y):
        wash.append(fill(slim(q, 0.008), "#e9e0d2"))
    shore = [slim(q, 0.008) for q in trace(-(water - 0.06), x, y)]
    key.append(inside(rect(x.min(), y.min(), x.max() - x.min(), y.max() - y.min()), [line(q, 0.02, indigo, 0.85, True) for q in shore]))

    # The other page left some of its ink here the last time the book was shut.
    ghost = roads(x, y, right, True)
    soft = np.maximum(ghost, everywhere)
    for q in trace(soft + 0.03 * rough(x, y, 0.3, 50), x, y):
        q = slim(q, 0.01)
        wash.append(fill(q, slate, 0.075))
        key.append(line(q, 0.03, slate, 0.2, True, [0.11, 0.07]))

    # Roads: bare paper, stones and a kerb.
    loops = [slim(q, 0.006) for q in trace(road, x, y)]
    clear = [slim(q, 0.008) for q in trace(road - 0.05, x, y)]
    top_wash, top_key = [], []
    for q in clear:
        top_wash.append(fill(q, "#ffffff"))
    top_key += cobbles(road, x, y, right, 5 + right)
    for q in loops:
        top_key.append(line(q, 0.036, indigo, 0.95, True))
    for q in [slim(q, 0.006) for q in trace(road, x, y, -0.05)]:
        top_key.append(line(q, 0.009, indigo, 0.6, True))
    d_, places = layout()
    linked = {i for p in d_["paths"] for i in p}
    top_key += route(right)
    for i in sorted(linked):
        if (i >= 20) == right:
            top_key += rosette(*places[i], 0)
            if i in (d_["lamp"], d_["goal"]):
                top_key += medal(*places[i], i == d_["lamp"])
    if not right:
        key += compass(-1.42, 1.95, 0.62)
    key += frame(right)
    # A strip of gauze holds the sheet to the spine, with the glue that oozed out.
    s = 1 if right else -1
    mull = [(0, -deep / 2), (s * 0.2, -deep / 2)] + [(s * (0.205 + 0.018 * sin(7.3 * t) + 0.01 * sin(31 * t)), t) for t in np.linspace(-deep / 2, deep / 2, 90)] + [(0, deep / 2)]
    wash.append(fill(mull, linen, 0.85))
    threads = "".join("M0 %sH%s" % (f(-deep / 2 + 0.036 * i), f(s * 0.2)) for i in range(int(deep / 0.036)))
    threads += "".join("M%s %sV%s" % (f(s * 0.036 * i), f(-deep / 2), f(deep / 2)) for i in range(1, 6))
    key.append('<path d="%s" fill="none" stroke="%s" stroke-width=".0085" stroke-opacity=".55"/>' % (threads, gold))
    drip = Random(33 + right)
    for _ in range(26):
        gy = drip.uniform(-deep / 2 + 0.2, deep / 2 - 0.2)
        gx, gr = s * drip.uniform(0.17, 0.26), drip.uniform(0.018, 0.05)
        blob = [(gx + gr * (1 + 0.25 * sin(3 * t + gy)) * cos(t), gy + 1.5 * gr * sin(t)) for t in [tau * e / 14 for e in range(14)]]
        wash.append(fill(blob, straw, 0.75))
        key.append(line(blob, 0.007, gold, 0.6, True))
    # Construction lines that were never rubbed out.
    s = 1 if right else -1
    marks = []
    for z in studio.dims["town"]["rows"].values():
        a = 18 * pi / 180
        marks.append(pencil([(0, -z), (s * 4.7 * cos(a), -z + 4.7 * sin(a))], int(-z * 100)))
    for k in (1, 3):
        g = studio.dims["grid"]["x"]
        marks.append(pencil([(s * g[k], -6.2), (s * g[k], 6.2)], k, 0.006))
    for name, item in studio.dims["flags"].items():
        px, pz = item["at"]
        if (px > 0) == right:
            marks.append(pencil([(px - 0.5, -pz), (px + 0.5, -pz)], int(px * 31)))
    w, h = int(wide * K), int(deep * K)
    x0 = 0 if right else -wide
    place = "translate(%.3f %.3f) scale(%d %d)" % (-x0 * K, h - deep / 2 * K, K, -K)
    body = (
        pressed("wash", "".join(wash), place)
        + pressed("ink", "".join(key) + "".join(marks), place, False)
        + '<g transform="%s">%s</g>' % (place, "".join(top_wash))
        + pressed("ink", "".join(top_key), place, False)
    )
    return shoot("right" if right else "left", body, w, h, K)


def _box(q):
    xs, ys = [p[0] for p in q], [p[1] for p in q]
    return min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)


def plate(right):
    b = studio.dims["book"]
    x0 = 0 if right else -b["wide"]

    def uv(p):
        return np.stack(((p[:, 0] - x0) / b["wide"], (p[:, 1] + b["deep"] / 2) / b["deep"]), axis=1)

    return uv


def build():
    b = studio.dims["book"]
    for right in (False, True):
        name = "PageRight" if right else "PageLeft"
        x, y = grid(right)
        c = Card(name)
        # The right page bends when it is swung, so it needs points on its way.
        grid_ = 0.9 if right else None
        uv = plate(right)
        top = np.maximum(sheet(x, y, right), -sea(x, y, right))
        for loop in trace(top, x, y):
            if len(loop) > 60:
                c.sheet(slim(loop, 0.004), z=0, t=0.055, mat=name, plate=uv, place=at(0), bevel=0.012, grid=grid_)
        under = np.maximum(sheet(x, y, right) + 0.02, sea(x, y, right) - 0.3)
        for loop in trace(under, x, y):
            if len(loop) > 60:
                c.sheet(slim(loop, 0.006), z=-0.075, t=0.012, mat=name, plate=uv, place=at(0), bevel=0.003, grid=grid_)
        road = merge(roads(x, y, right), doorway(x, y, right), 0.16)
        for loop in trace(road, x, y):
            c.sheet(slim(loop, 0.004), z=0.026, t=0.026, mat=name, plate=uv, place=at(0), bevel=0.01, grid=grid_)
