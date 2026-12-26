"""The harbour: a tall ship cut in three layers, little boats in their slits and a paper crane."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from card import Card
from book import band, star
from town import _ball
import studio
from draw import (
    arc, arch, blush, brick, cream, disc, dot, fill, hatch, indigo, inside, line, linen, mint, mustard, night,
    rect, red, rounded, sand, slate, spline, stock, straw, tinted,
)

wood, bark = "#dba468", "#9a6238"


def swell(x0, x1, high, size, seed=0):
    """The top of a cut wave, one curl after another."""
    n = max(1, round((x1 - x0) / size))
    w = (x1 - x0) / n
    out = []
    for i in range(n):
        x = x0 + i * w
        curl = [(0, 0.12), (0.28, 0.3), (0.56, 0.78), (0.8, 1.0), (1.02, 0.86), (0.98, 0.58), (0.84, 0.62), (0.86, 0.36), (1.0, 0.12)]
        out += [(x + a * w, b * high) for a, b in spline(curl, 4)[: None if i == n - 1 else -1]]
    return out


def wave(card, x0, x1, high, size, z, tone, lines, t=0.03, foot=0.0, dark=indigo):
    top = [(x, y + foot) for x, y in swell(x0, x1, high, size)]
    outline = [(x0, 0), (x1, 0)] + top[::-1]
    key = [line(outline, 0.018, dark, 1, True)]
    n = max(1, round((x1 - x0) / size))
    w = (x1 - x0) / n
    wash = [fill(outline, tone)]
    for i in range(n):
        x = x0 + i * w
        for k in range(1, 4):
            key.append(line(spline([(x + 0.04 * k * w, foot * 0.4 + 0.02), (x + (0.3 + 0.07 * k) * w, foot + high * (0.26 - 0.07 * k)), (x + (0.6 + 0.05 * k) * w, foot + high * (0.72 - 0.17 * k)), (x + (0.84 - 0.01 * k) * w, foot + high * (0.84 - 0.2 * k))], 6), 0.012, lines, 0.9))
        wash.append(fill([(x + a * w, foot + b * high) for a, b in ((0.56, 0.8), (0.8, 1.0), (1.02, 0.86), (0.98, 0.58), (0.84, 0.62), (0.78, 0.8))], stock))
    card.sheet(outline, z=z, t=t, wash=[inside(outline, wash)], key=[inside(outline, key[1:]), key[0]])


def hull(front):
    """Bow on the left, a painted stern on the right."""
    c = Card("HullFront" if front else "HullBack")
    deck = spline([(-1.72, 1.2), (-1.3, 1.02), (-0.6, 0.86), (0.2, 0.84), (0.72, 0.9)], 7) + [(0.74, 1.14), (1.12, 1.18), (1.14, 1.42), (1.62, 1.52)]
    keel = [(1.52, 1.1), (1.38, 0.62), (1.24, 0.1), (-1.02, 0.1)] + spline([(-1.02, 0.1), (-1.3, 0.42), (-1.5, 0.86), (-1.86, 1.16)], 5)
    outline = deck + keel
    holes, wash, key = [], [tinted(outline, wood, 4)], []
    # Planks follow the deck line.
    for k in range(1, 9):
        q = [(x, y - 0.1 * k) for x, y in deck[:29]] + [(1.6, 0.96 - 0.1 * (k - 1.2))]
        key.append(line(q, 0.011, bark, 0.85))
    r = Random(3)
    for _ in range(26):
        x, k = r.uniform(-1.4, 1.4), r.randrange(8)
        key.append(line([(x, 0.8 - 0.1 * k), (x, 0.7 - 0.1 * k)], 0.01, bark, 0.8))
    stripe = [(x, y - 0.1) for x, y in deck[:29]] + [(1.6, 1.0), (1.55, 0.72)] + [(x, y - 0.33) for x, y in deck[:29]][::-1]
    wash.append(inside(outline, [fill(stripe, indigo)]))
    key.append(inside(outline, [line(stripe, 0.014, night, 1, True)]))
    low = [(-2, 0), (2, 0), (2, 0.34), (-2, 0.34)]
    wash.append(inside(outline, [fill(low, red)]))
    key.append(inside(outline, [line([(-2, 0.34), (2, 0.34)], 0.022, stock)]))
    key.append(hatch(outline, 0.35, 0.05, 0.009, night, 0.28, 5))
    if front:
        for k in range(7):
            x = -1.02 + 0.3 * k
            y = float(np.interp(x, [p[0] for p in deck[:29]], [p[1] for p in deck[:29]])) - 0.285
            holes.append(rect(x, y, 0.13, 0.13))
            key.append(line(rect(x - 0.028, y - 0.028, 0.186, 0.186), 0.014, mustard, 1, True))
        for x, y in ((0.9, 0.98), (1.14, 1.02), (1.32, 1.2)):
            holes.append(arch(x, y, 0.12, 0.17))
            key.append(line(arch(x - 0.025, y - 0.025, 0.17, 0.22), 0.014, mustard, 1, True))
    c.sheet(outline, holes, z=0, t=0.05, wash=wash, key=key + [line(outline, 0.022, indigo, 1, True)])
    if not front:
        wave(c, -2.1, 1.8, 0.34, 0.5, -0.06, "#9ed3db", slate)
        return
    for q in (rect(-1.1, 0.42, 2.2, 0.36), rect(0.82, 0.92, 0.7, 0.24), rect(1.24, 1.14, 0.3, 0.26)):
        c.sheet(q, z=-0.062, t=0.006, tone="#ffd98f", mat="Tissue", bevel=0.001)
    rail = [(x, y + 0.03) for x, y in deck[:29]]
    c.sheet(band(rail, 0.07), z=0.026, t=0.026, tone=mustard)
    c.sheet(band([(0.7, 1.17), (1.16, 1.2)], 0.06), z=0.026, t=0.026, tone=mustard)
    c.sheet(band([(1.1, 1.45), (1.68, 1.55)], 0.07), z=0.026, t=0.026, tone=mustard)
    # The figurehead is a gilded star, and there is an anchor on its cable.
    c.sheet(star(-1.8, 1.2, 0.15, 5, 0.45, 0.3), z=0.03, t=0.02, mat="Foil", bevel=0.005)
    a, b = -1.2, 0.56
    anchor = arc(a, b, 0.15, 1.05 * pi, 1.95 * pi, 10) + arc(a, b + 0.03, 0.115, 1.9 * pi, 1.1 * pi, 10)
    c.sheet(anchor, z=0.026, t=0.02, tone=night, bevel=0.004)
    c.sheet(rect(a - 0.018, b - 0.14, 0.036, 0.32), z=0.03, t=0.018, tone=night, bevel=0.004)
    c.sheet(rect(a - 0.08, b + 0.1, 0.16, 0.034), z=0.036, t=0.016, tone=night, bevel=0.004)
    c.tube([(a, b + 0.18, 0.02), (a + 0.05, b + 0.3, 0.05), (a + 0.02, b + 0.47, 0.02)], 0.012, "#e8d7b0", n=6, strands=3, twist=30)
    wave(c, -2.25, 1.8, 0.42, 0.6, 0.09, "#6fbccb", stock)
    wave(c, -2.05, 1.8, 0.27, 0.52, 0.2, "#b9e0e4", slate)


def sail(card, x, y, w, h, belly, stripes=None, mark=None):
    """Square sails, filled by the wind."""
    top, low = w * 0.86, w
    pts = [(x - low / 2, y)] + [(x - low / 2 + low * t, y + 0.1 * h * sin(pi * t)) for t in np.linspace(0.12, 0.88, 7)] + [(x + low / 2, y)]
    pts += [(x + low / 2 - (low - top) / 2 * t, y + h * t) for t in (0.33, 0.66, 1.0)]
    pts += [(x - top / 2 - (low - top) / 2 * (1 - t), y + h * t) for t in (1.0, 0.66, 0.33)]

    def bend(a, b):
        u, v = np.clip((a - x) / (low / 2), -1, 1), np.clip((b - y) / h, 0, 1)
        return a, b, belly * (1 - u * u) * np.sin(np.pi * np.clip(0.08 + 0.92 * (1 - v), 0, 1) * 0.72)

    wash, key = [fill(pts, stock)], []
    if stripes:
        for k in range(0, 7, 2):
            wash.append(inside(pts, [fill(rect(x - low / 2 + low * k / 7, y, low / 7, h * 1.1), stripes, 0.92)]))
    for k in range(1, 7):
        a = x - low / 2 + low * k / 7
        key.append(inside(pts, [line([(a, y), (a, y + h)], 0.009, slate, 0.7, dash=[0.05, 0.02])]))
    for k in (0.3, 0.72):
        key.append(line([(x - low * 0.46, y + h * k), (x + low * 0.46, y + h * k)], 0.01, slate, 0.7))
        for j in range(9):
            a = x - low * 0.42 + low * 0.105 * j
            key.append(line([(a, y + h * k + 0.02), (a, y + h * k - 0.045)], 0.012, indigo, 0.8))
    if mark:
        key += mark(x, y + h * 0.5)
    card.sheet(pts, z=0.012, t=0.022, wash=wash, key=key + [line(pts, 0.018, indigo, 1, True)], bend=bend, grid=0.13, bevel=0.005)


def masts():
    c = Card("Masts")
    spec = ((-0.86, 3.72, 0.92), (0.04, 4.4, 1.0), (0.94, 3.3, 0.78))
    # Thin sheets behind the rigging, so that the lines read.
    for x, h, k in spec:
        c.tube([(x, 0.3, 0), (x, h * 0.55, 0), (x, h, 0)], [0.045, 0.036, 0.018], "#a8703f", n=9)
        c.solid(*_ball(x, h + 0.02, 0, 0.034), mat="Foil")
    light = lambda x, y: [line(arc(x, y, 0.11, 0, tau, 24), 0.02, red), fill(star(x, y, 0.1, 8, 0.45), red)]
    for (x, h, k), belly in zip(spec, (0.24, 0.28, 0.2)):
        y0 = 1.32 if x < 0.5 else 1.62
        room = h - 0.32 - y0
        sizes = [0.42, 0.34, 0.24]
        y = y0
        for j, s in enumerate(sizes):
            hh = room * s - 0.05
            w = (0.98 - 0.17 * j) * k * 0.92
            sail(c, x, y, w, hh, belly * (1 - 0.2 * j), red if (x == 0.04 and j == 1) or (x != 0.04 and j == 2) else None, light if x == 0.04 and j == 0 else None)
            c.tube([(x - w * 0.52, y + hh + 0.02, 0.01), (x + w * 0.52, y + hh + 0.02, 0.01)], 0.017, "#8a5532", n=6)
            y += hh + 0.09
        # Pennants stream the way the sails are filled.
        flag = [(x, h - 0.02), (x + 0.2, h - 0.0), (x + 0.42, h - 0.07), (x + 0.22, h - 0.09), (x, h - 0.17)]
        c.sheet(flag, z=0.006, t=0.012, tone=[red, mustard, indigo][int(x > 0) + int(x > 0.5)], bend=lambda a, b, x=x: (a, b, 0.05 * np.sin((a - x) * 13)), grid=0.08, bevel=0.003)
    # Bowsprit with two jibs.
    c.tube([(-1.35, 1.02, 0.0), (-2.2, 1.62, 0.0)], [0.036, 0.018], "#a8703f", n=8)
    for a, b, t in (((-2.16, 1.6), (-0.95, 3.3), 0.62), ((-1.82, 1.36), (-0.92, 2.75), 0.66)):
        q = [a, (a[0] + (b[0] - a[0]) * 0.97, a[1] + 0.18), (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)]
        c.sheet(q, z=-0.04, t=0.018, wash=[fill(q, cream)], key=[line(q, 0.018, indigo, 1, True), hatch(q, 0.95, 0.12, 0.009, slate, 0.7, 4)], bevel=0.004)
    # Rigging of waxed thread.
    lines = [((-2.18, 1.61), (-0.86, 3.66)), ((-0.86, 3.6), (0.04, 4.3)), ((0.04, 4.3), (0.94, 3.24)), ((0.94, 3.24), (1.5, 1.4)), ((-1.8, 1.33), (-0.86, 2.9)), ((0.04, 3.3), (0.94, 2.4)), ((-0.86, 2.6), (0.04, 3.4))]
    for a, b in lines:
        c.tube([(*a, -0.02), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.02, -0.02), (*b, -0.02)], 0.0085, "#5b4a3d", n=5)
    for x, h, k in spec:
        for s in (-1, 1):
            foot = [(x + s * (0.2 + 0.1 * j), 1.0 if x < 0.5 else 1.36) for j in range(3)]
            for p in foot:
                c.tube([(*p, -0.05), (x, h * 0.64, -0.03)], 0.007, "#5b4a3d", n=4)
            for j in range(1, 6):
                t = j / 7
                a = foot[0][0] + (x - foot[0][0]) * t
                b = foot[2][0] + (x - foot[2][0]) * t
                y = foot[0][1] + (h * 0.64 - foot[0][1]) * t
                c.tube([(a, y, -0.045), (b, y, -0.045)], 0.006, "#5b4a3d", n=4)


def quay():
    c = Card("Quay")
    wall = rect(-1.85, 0, 3.7, 0.34)
    r = Random(8)
    wash, key = [tinted(wall, linen, 3)], [line(wall, 0.02, indigo, 1, True)]
    for j in range(3):
        x = -1.85 + (0.1 if j % 2 else 0)
        while x < 1.85:
            w = r.uniform(0.2, 0.36)
            q = rect(x, 0.113 * j, min(w, 1.85 - x), 0.113)
            if r.random() < 0.4:
                wash.append(fill(q, r.choice([sand, "#dcd6cf", blush]), 0.7))
            key.append(line(q, 0.01, slate, 0.8, True))
            x += w
    c.sheet(wall, z=0, t=0.05, wash=wash, key=key)
    c.sheet(rect(-1.9, 0.3, 3.8, 0.06), z=0.04, t=0.05, tone=stock)
    for x in (-1.55, -0.35, 0.75):
        q = [(x - 0.05, 0.34), (x + 0.05, 0.34), (x + 0.045, 0.46), (x + 0.085, 0.5), (x + 0.07, 0.55), (x - 0.07, 0.55), (x - 0.085, 0.5), (x - 0.045, 0.46)]
        c.sheet(q, z=0.03, t=0.05, tone=indigo)
    for a, b in ((-1.55, -0.35), (-0.35, 0.75)):
        c.tube([(a + (b - a) * t, 0.45 - 0.3 * t * (1 - t), 0.045) for t in np.linspace(0, 1, 12)], 0.015, "#e8d7b0", n=6, strands=3, twist=30)
    for x, y, w, tone in ((1.15, 0.36, 0.3, wood), (1.42, 0.36, 0.26, mustard), (1.2, 0.66, 0.24, straw)):
        q = rect(x, y, w, w)
        c.sheet(q, z=0.015, t=0.04, wash=[fill(q, tone)], key=[line(q, 0.016, indigo, 1, True), line(rect(x + 0.04, y + 0.04, w - 0.08, w - 0.08), 0.01, indigo, 0.8, True), line([(x + 0.04, y + 0.04), (x + w - 0.04, y + w - 0.04)], 0.012, indigo, 0.8)])
    for x in (-1.12, -0.88):
        q = [(x - 0.1, 0.36), (x + 0.1, 0.36), (x + 0.125, 0.5), (x + 0.1, 0.64), (x - 0.1, 0.64), (x - 0.125, 0.5)]
        c.sheet(q, z=0.015, t=0.04, wash=[fill(q, brick)], key=[line(q, 0.016, indigo, 1, True)] + [line([(x - 0.115, y), (x + 0.115, y)], 0.02, mustard) for y in (0.43, 0.57)])


def boat(name, tone, sail_tone, scale, mark, flip=1):
    """On a slider: a hull, one mast and two sails with their own bulge."""
    c = Card(name)
    k = scale
    p = lambda pts: [(flip * x * k, y * k) for x, y in pts]
    body = p([(-0.5, 0.36), (0.46, 0.36), (0.6, 0.44), (0.4, 0.1), (-0.36, 0.1)])
    key = [line(body, 0.02, indigo, 1, True)] + [line(p([(-0.44, 0.36 - 0.075 * j), (0.52 - 0.03 * j, 0.38 - 0.075 * j)]), 0.01, night, 0.7) for j in (1, 2, 3)]
    c.sheet(body, z=0.02, t=0.035, wash=[fill(body, tone), inside(body, [fill(p(rect(-0.7, 0.29, 1.5, 0.2)), stock)])], key=key)
    c.tube([(flip * 0.02 * k, 0.3 * k, 0), (flip * 0.02 * k, 1.42 * k, 0)], 0.018, "#a8703f", n=7)
    main = p([(-0.02, 0.46), (-0.02, 1.36), (-0.25, 1.02), (-0.47, 0.5)])
    jib = p([(0.06, 0.48), (0.5, 0.48), (0.28, 0.9), (0.06, 1.28)])
    for q, b in ((main, 0.1), (jib, 0.08)):
        x0, y0, x1, y1 = min(a for a, _ in q), min(b_ for _, b_ in q), max(a for a, _ in q), max(b_ for _, b_ in q)
        bend = lambda x, y, x0=x0, x1=x1, y0=y0, y1=y1, b=b: (x, y, b * np.sin(np.pi * np.clip((x - x0) / (x1 - x0), 0, 1)) * (1 - 0.7 * np.clip((y - y0) / (y1 - y0), 0, 1)))
        wash = [fill(q, sail_tone if q is main else stock)]
        key = [line(q, 0.018, indigo, 1, True), hatch(q, 0.5 * pi, 0.11, 0.008, slate, 0.55, 3)]
        if q is main and mark:
            cx, cy = flip * -0.17 * k, 0.72 * k
            key.append(fill(star(cx, cy, 0.09 * k, 5, 0.45), mark))
        c.sheet(q, z=0.012, t=0.018, wash=wash, key=key, bend=bend, grid=0.09, bevel=0.004)
    pennant = p([(0.02, 1.42), (-0.2, 1.37), (0.02, 1.32)])
    c.sheet(pennant, z=0.006, t=0.012, tone=red if tone != red else mustard, bevel=0.003)
    wave(c, -0.66 * k, 0.66 * k, 0.2 * k, 0.33 * k, 0.055, "#8fcfd8", stock, foot=0.02)


def crane():
    """Folded from one square. Pulling the tab draws the strip down through its
    slot, and the wings go up."""
    c = Card("Crane")
    flowers = Random(5)

    def printed(q, tone, creases=(), size=1.0):
        x0, y0 = min(p[0] for p in q), min(p[1] for p in q)
        x1, y1 = max(p[0] for p in q), max(p[1] for p in q)
        dots = []
        for _ in range(int(60 * (x1 - x0) * (y1 - y0)) + 3):
            x, y = flowers.uniform(x0, x1), flowers.uniform(y0, y1)
            for k in range(5):
                a = tau * k / 5
                dots.append(dot(x + 0.021 * size * cos(a), y + 0.021 * size * sin(a), 0.014 * size, stock))
            dots.append(dot(x, y, 0.01 * size, mustard))
        folds = [line(f, 0.008, brick, 0.75) for f in creases]
        return dict(wash=[fill(q, tone), inside(q, dots)], key=[line(q, 0.011, brick, 1, True), *folds])

    # The stand: a post with a slot, a glued foot, and the strip that runs in it.
    post = [(-0.17, 0), (0.17, 0), (0.085, 0.075), (0.075, 0.62), (0.05, 0.68), (-0.05, 0.68), (-0.075, 0.62), (-0.085, 0.075)]
    slot = rounded(rect(-0.02, 0.16, 0.04, 0.34), 0.019, 4)
    c.sheet(post, [slot], z=-0.022, t=0.022, wash=[fill(post, stock)], key=[line(post, 0.012, slate, 1, True), line(rounded(rect(-0.04, 0.14, 0.08, 0.38), 0.035, 4), 0.008, slate, 0.7, True), line([(-0.13, 0.05), (0.13, 0.05)], 0.008, slate, 0.8, dash=[0.03, 0.025])], bevel=0.004)
    strip = rounded(rect(-0.034, 0.03, 0.068, 0.6), 0.02, 3)
    c.sheet(strip, z=-0.048, t=0.014, wash=[fill(strip, mustard)], key=[line(strip, 0.009, indigo, 0.9, True)], bevel=0.003)
    c.pin(0, 0.34, -0.024, 0.032)

    # Every limb is a sheet folded over on itself: two sides that meet along
    # the spine and stand a little open below it.
    def folded(q, spine, open_, tone, creases=(), t=0.011, crease=None):
        (ax, ay), (bx, by) = spine
        n = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5
        for s in (1, -1):
            away = lambda x, y, s=s: (x, y, s * (0.004 + open_ * np.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / n))
            c.sheet(q, z=0.004 if s > 0 else 0.007, t=t, bend=away, grid=0.09, back=stock, bevel=0.002, **printed(q, tone, creases, 0.85))

    # Neck and beak are one sheet, turned over at the head.
    neck = [(0.10, 0.70), (0.30, 0.80), (0.555, 1.27), (0.70, 1.475), (0.655, 1.525), (0.49, 1.36), (0.05, 0.93)]
    folded(neck, ((0.05, 0.93), (0.655, 1.525)), 0.2, red, [[(0.12, 0.8), (0.60, 1.43)], [(0.2, 0.75), (0.63, 1.44)]])
    beak = [(0.655, 1.525), (0.705, 1.485), (0.975, 1.255), (0.70, 1.36), (0.56, 1.375)]
    folded(beak, ((0.655, 1.525), (0.975, 1.255)), 0.24, red, [[(0.60, 1.42), (0.93, 1.285)]])
    tip = [(0.83, 1.378), (0.978, 1.253), (0.815, 1.312)]
    folded(tip, ((0.655, 1.525), (0.975, 1.255)), 0.3, mustard, t=0.02)
    tail = [(-0.06, 0.70), (-0.30, 0.80), (-0.82, 1.25), (-0.785, 1.27), (-0.38, 1.06), (-0.02, 0.93)]
    folded(tail, ((-0.02, 0.93), (-0.785, 1.27)), 0.2, red, [[(-0.1, 0.8), (-0.77, 1.24)], [(-0.2, 0.77), (-0.65, 1.1)]])
    # The body bulges on both sides, and its back stands up in a small peak.
    for s in (1, -1):
        full = lambda x, y, s=s: (x, y, s * 0.10 * np.clip(1 - np.abs(x) / 0.42, 0, 1) * np.clip(1.6 - 2.2 * np.abs(y - 0.76) / 0.3, 0, 1))
        belly = [(-0.38, 0.86), (0.0, 0.54), (0.38, 0.84), (0.12, 0.93), (0.02, 1.05), (-0.1, 0.94)]
        c.sheet(belly, z=0.012, t=0.011, bend=full, grid=0.07, back=stock, bevel=0.002, **printed(belly, red if s > 0 else brick, [[(-0.38, 0.86), (0.38, 0.84)], [(0, 0.54), (0.02, 1.05)], [(-0.19, 0.7), (0.1, 0.92)], [(0.19, 0.7), (-0.1, 0.92)]]))
    for s in (1, -1):
        c.sheet(disc(0.69, 1.435, 0.015, 12), z=0.022 if s > 0 else -0.012, t=0.006, tone=night, bevel=0.001)
    c.pin(0, 0.72, 0.115, 0.036)
    # A wing bends once more on its way out. Its rear edge is folded back.
    long, end = studio.dims["wings"]["long"], 0.84
    edge = lambda y: -0.30 - 0.12 * y
    front = lambda y: 0.30 - 0.42 * y
    for name in ("Front", "Back"):
        w = Card("Wing" + name)
        near = [(edge(0), 0), (front(0), 0), (front(long), long), (edge(long), long)]
        rays = [[(0.0, 0), (edge(end) + 0.02, end)], [(0.18, 0), (edge(end), end)], [(-0.16, 0), (edge(end), end)]]
        w.sheet(near, z=0.004, t=0.011, back="#f0a08c", bevel=0.002, **printed(near, "#e2553c", rays))
        hem = [(edge(0), 0), (edge(0) + 0.11, 0), (edge(long) + 0.075, long), (edge(long), long)]
        w.sheet(hem, z=0.018, t=0.012, bevel=0.002, **printed(hem, red))
        o = Card("Tip" + name)
        far = [(edge(long), 0), (front(long), 0), (edge(end) + 0.05, end - long), (edge(end), end + 0.01 - long)]
        o.sheet(far, z=0.004, t=0.011, back="#f0a08c", bevel=0.002, **printed(far, "#e2553c", [[(x, y - long) for x, y in f] for f in rays]))
        hem = [(edge(long), 0), (edge(long) + 0.075, 0), (edge(end) + 0.02, end - 0.02 - long), (edge(end), end - long)]
        o.sheet(hem, z=0.018, t=0.012, bevel=0.002, **printed(hem, red))


def build():
    hull(False)
    masts()
    hull(True)
    quay()
    boat("SailA", red, mustard, 0.92, stock)
    boat("SailB", indigo, stock, 1.0, red, -1)
    boat("SailC", mustard, mint, 0.84, stock)
    boat("BoatA", indigo, blush, 0.98, red)
    boat("BoatB", red, stock, 0.9, indigo, -1)
    crane()
