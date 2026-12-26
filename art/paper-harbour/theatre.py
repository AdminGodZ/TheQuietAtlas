"""What hangs and stands behind the book: clouds on threads, torn islands, rows of
waves far out, folded gulls, and the moon and stars that come down in the evening.

Everything that hangs has its origin at the end of its thread.
"""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from card import Card
from draw import (
    arc, disc, dot, fill, hatch, haze, indigo, inside, leaf, line, linen, mint, moss, mustard, night, pale,
    rect, red, rose, rounded, sky, slate, spline, stock, tinted,
)
from harbour import swell
from book import star

THREAD = 26


def thread(card, x, y, z=0.0):
    card.tube([(x, y, z), (x, y + THREAD * 0.5, z), (x, y + THREAD, z)], 0.014, "#fffdf6", n=4, caps=False)
    # Tied to a small paper ear.
    ear = rounded(rect(x - 0.12, y - 0.3, 0.24, 0.42), 0.09, 5)
    card.sheet(ear, [disc(x, y, 0.035, 10)], z=z + 0.03, t=0.03, tone=stock, bevel=0.006)


def puff(r, w, h, n):
    """The outline of a cloud with a flat foot."""
    out = []
    for i in range(n):
        t = (i + 0.5) / n
        x, y = w * (t - 0.5), h * (0.32 + 0.68 * sin(pi * t) ** 0.8) * r.uniform(0.82, 1.05)
        k = w / n * r.uniform(0.72, 0.9)
        a, b = pi * (0.92 - 0.55 * t), pi * (0.62 - 0.55 * t)
        out += arc(x, y - k * 0.55, k, a + 0.42, b - 0.42, 9)
    return [(-w / 2 - 0.1, 0.0), (w / 2 + 0.1, 0.0)] + out[::-1]


def clouds():
    for i, (w, h, n) in enumerate(((6.4, 2.0, 6), (4.6, 1.5, 5), (7.4, 1.7, 7))):
        c = Card("Cloud%d" % i)
        r = Random(60 + i)
        for k, (grow, tone, z) in enumerate(((1.0, "#d3e6ec", -0.5), (0.84, "#eaf3f1", -0.18), (0.62, "#ffffff", 0.14))):
            q = [(x + (0.24 - 0.3 * k) * (1 if i % 2 else -1), y - 0.1 * k) for x, y in puff(r, w * grow, h * grow, n - k)]
            lines = [line([(x, y + 0.06 * (1 + m)) for x, y in ((-w * grow * 0.4 + 0.3 * m, 0), (w * grow * (0.36 - 0.09 * m), 0))], 0.035, haze, 0.55 - 0.12 * m) for m in range(3)]
            shade = hatch([(-w / 2, 0), (w / 2, 0), (w / 2, h * 0.22), (-w / 2, h * 0.16)], 1.1, 0.13, 0.022, haze, 0.35, i + k)
            c.sheet(q, z=z, t=0.09, wash=[fill(q, tone)], key=[inside(q, [shade, *lines]), line(q, 0.03, slate, 0.3 + 0.12 * k, True)], dense=0.42, bevel=0.02)
        # Two threads carry it, and strips of card keep its layers apart.
        for x in (-w * 0.21, w * 0.19):
            thread(c, x, h * 0.62, 0.0)
            c.sheet(rect(x - 0.1, h * 0.3, 0.2, 0.2), z=0.1, t=0.6, tone="#e6dcc6")


def torn(r, x0, x1, high, peaks):
    """A hill line with the fibres of a torn edge."""
    line_ = spline([(x0, 0.0)] + [(x0 + (x1 - x0) * t, high * k) for t, k in peaks] + [(x1, 0.0)], 14)
    return [(x + r.uniform(-0.05, 0.05), y + r.uniform(-0.045, 0.045)) for x, y in line_]


def isles():
    looks = (
        (17, 3.6, ((0.16, 0.34), (0.34, 0.86), (0.48, 0.62), (0.66, 1.0), (0.86, 0.36)), "#a9cfd0", "#8fbfae", "#7fae9c"),
        (12, 2.6, ((0.2, 0.5), (0.42, 1.0), (0.64, 0.55), (0.84, 0.4)), "#b9d3dc", "#a5cbbd", "#86b7a5"),
        (22, 4.4, ((0.12, 0.3), (0.28, 0.7), (0.4, 0.52), (0.55, 1.0), (0.72, 0.66), (0.88, 0.26)), "#bcd4de", "#abcdc9", "#9cc5b2"),
    )
    for i, (w, h, peaks, far, mid, near) in enumerate(looks):
        c = Card("Isle%d" % i)
        r = Random(80 + i)
        for k, (tone, grow, off, z) in enumerate(((far, 1.0, 0.0, -0.6), (mid, 0.66, -0.7, 0.0), (near, 0.36, 0.9, 0.6))):
            edge = torn(r, -w / 2 * (1 - 0.1 * k) + off, w / 2 * (1 - 0.13 * k) + off, h * grow, [(t if k % 2 == 0 else 1 - t, v) for t, v in (peaks if k % 2 == 0 else peaks[::-1])])
            q = [(edge[0][0], -0.7), (edge[-1][0], -0.7)] + edge[::-1]
            # The white core of the paper shows where it was torn.
            low = [(x, y - 0.13 - 0.05 * sin(5.1 * x + k)) for x, y in edge]
            wash = [fill(q, "#fdfaf0"), inside(q, [tinted([(edge[0][0], -0.7), (edge[-1][0], -0.7)] + low[::-1], tone, i + k)])]
            key = [inside(q, [hatch([(-w, -0.7), (w, -0.7), (w, h * 0.5), (-w, h * 0.2)], 0.9, 0.34, 0.03, slate, 0.22, i * 3 + k)])]
            trees = []
            for _ in range(0 if k == 0 else 7):
                j = r.randrange(6, len(edge) - 6)
                x, y = edge[j]
                s = r.uniform(0.3, 0.52)
                trees.append([(x - 0.3 * s, y - 0.2), (x + 0.3 * s, y - 0.2), (x, y + 1.25 * s)])
            for t in trees:
                c.sheet(t, z=z - 0.05, t=0.05, tone="#6fa08f" if k == 2 else "#8db9a9", bevel=0.01)
            c.sheet(q, z=z, t=0.12, wash=wash, key=key, dense=0.2, bevel=0.02)
        if i < 2:
            # Somebody lives over there.
            j = len(edge) // 2
            x, y = edge[j]
            wall = [(x - 0.3, y - 0.3), (x + 0.3, y - 0.3), (x + 0.3, y + 0.32), (x, y + 0.6), (x - 0.3, y + 0.32)]
            c.sheet(wall, z=0.66, t=0.05, wash=[fill(wall, stock), fill(rect(x - 0.09, y + 0.02, 0.18, 0.2), "#ffe2a0")], key=[line(wall, 0.03, slate, 0.8, True)], dense=0.4, bevel=0.01)
            top = [(x - 0.42, y + 0.26), (x, y + 0.66), (x + 0.42, y + 0.26), (x + 0.36, y + 0.2), (x, y + 0.54), (x - 0.36, y + 0.2)]
            c.sheet(top, z=0.72, t=0.05, tone=[red, mustard][i], bevel=0.01)


def rows():
    """Long strips of waves, each paler than the one before it."""
    for i, (tone, second) in enumerate((("#8fcfd2", "#c3e6e4"), ("#aedcdc", "#d6eeea"), ("#c6e6e4", "#e2f3ef"))):
        c = Card("Row%d" % i)
        long, n = 9.2, 8 - i
        for layer, (k, z, colour) in enumerate(((1.0, 0.0, tone), (0.6, 0.3, second))):
            off = 0.3 * layer
            top = [(x + off, 0.1 + y * k) for x, y in swell(-long / 2, long / 2, 0.86, long / n)]
            q = [(-long / 2 + off, -0.4), (long / 2 + off, -0.4)] + top[::-1]
            crest = [fill([(-long / 2 + off + (j + a) * long / n, 0.1 + 0.86 * b * k) for a, b in ((0.52, 0.72), (0.8, 1.02), (1.03, 0.86), (0.98, 0.56), (0.84, 0.6), (0.78, 0.82))], "#ffffff", 0.95) for j in range(n)]
            c.sheet(q, z=z, t=0.06, wash=[fill(q, colour), inside(q, crest)], key=[line(q, 0.03, slate, 0.42 - 0.1 * i, True)], dense=0.4, bevel=0.012)


def gulls():
    """Folded from half a sheet, on a single thread."""
    c = Card("Gull")
    for s in (1, -1):
        wing = [(0.0, 0.22), (0.0, -0.18), (s * 0.5, -0.02), (s * 1.12, -0.26), (s * 0.62, 0.24)]
        up = lambda x, y: (x, 0.36 * np.sin(np.clip(np.abs(x) / 1.12, 0, 1) * 2.2) - 0.05, -y)
        c.sheet(wing, z=0.0, t=0.02, wash=[fill(wing, stock), fill([(s * 0.86, -0.3), (s * 1.2, -0.3), (s * 1.2, 0.1), (s * 0.96, 0.08)], slate, 0.8)], key=[line(wing, 0.014, slate, 0.7, True), line([(0, 0), (s * 0.5, 0.1), (s * 1.1, -0.24)], 0.009, slate, 0.6)], bend=up, grid=0.16, back=stock, dense=0.7, bevel=0.004)
        side = [(0.42, 0.02), (0.56, -0.03), (0.4, -0.07), (0.12, -0.16), (-0.46, 0.02), (-0.46, 0.1), (0.1, 0.03), (0.3, 0.08)]
        c.sheet(side, z=s * 0.008, t=0.012, wash=[fill(side, stock), fill([(0.44, 0.03), (0.6, -0.03), (0.42, -0.06)], mustard)], key=[line(side, 0.01, slate, 0.7, True), dot(0.36, 0.022, 0.014, night)], place=((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)), dense=0.8, bevel=0.002)
    c.tube([(0, 0.02, 0), (0, THREAD * 0.5, 0), (0, THREAD, 0)], 0.009, "#fffdf6", n=4, caps=False)


def evening():
    """The moon is punched out of a dark sheet, with thin paper behind the hole."""
    c = Card("Moon")
    r = 1.0
    disc_ = disc(0, 0, r, 72)
    crescent = arc(0, 0, 0.68, 0.32 * pi, 1.86 * pi, 34) + arc(0.27, 0.16, 0.52, 1.76 * pi, 0.44 * pi, 26)
    specks = [star(x, y, q, 5, 0.42, 0.2) for x, y, q in ((0.5, 0.42, 0.085), (0.34, 0.0, 0.055), (0.62, 0.06, 0.05), (0.12, 0.34, 0.05))]
    ring = [line(disc(0, 0, k, 72), 0.012, mustard, 0.8, True) for k in (0.93, 0.87)]
    rays = [line([(0.885 * cos(a), 0.885 * sin(a)), (0.915 * cos(a), 0.915 * sin(a))], 0.012, mustard, 0.8) for a in (tau * k / 60 for k in range(60))]
    c.sheet(disc_, [crescent, *specks], z=0.02, t=0.04, wash=[fill(disc_, indigo), dot(-0.2, 0.2, 0.7, night, 0.4)], key=ring + rays, back=night, dense=0.8, bevel=0.008)
    c.sheet(disc(0, 0, 0.84, 48), z=-0.026, t=0.008, tone="#ffeab0", mat="Tissue", bevel=0.001)
    c.sheet(disc(0, 0, r, 72), [disc(0, 0, 0.8, 48)], z=-0.036, t=0.03, tone=indigo, bevel=0.006)
    thread(c, 0, r - 0.02)
    for i, (n, size, tone) in enumerate(((5, 0.44, "#ffe08a"), (6, 0.34, "#fff0bd"), (4, 0.4, "#ffd873"))):
        c = Card("Star%d" % i)
        outer, inner = star(0, 0, size, n, 0.46), star(0, 0, size * 0.62, n, 0.46)
        c.sheet(outer, [inner], z=0.02, t=0.04, tone=stock if i else "#f7e3b0", bevel=0.007)
        c.sheet(star(0, 0, size * 0.72, n, 0.5), z=-0.02, t=0.008, tone=tone, mat="Tissue", bevel=0.001)
        c.sheet(outer, [inner], z=-0.03, t=0.03, tone=stock, bevel=0.007)
        c.tube([(0, size - 0.03, 0), (0, THREAD * 0.5, 0), (0, THREAD, 0)], 0.008, "#fffdf6", n=4, caps=False)


def build():
    clouds()
    isles()
    rows()
    gulls()
    evening()
