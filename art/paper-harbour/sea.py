"""Around the book: waves cut from card, folded boats and sheets that blew away."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from card import Card
from book import at, star
from harbour import swell
from draw import (
    arc, cream, dot, fill, indigo, inside, line, mint, moss, mustard, rect, red, rounded, slate, spline,
    stock,
)


def waves():
    """Four sorts, from bold print near the book to plain water colour far out."""
    looks = (("#2f6f9f", stock, "#8ccfd8", 0.62), ("#4fb0bd", stock, "#d6eef0", 0.56), ("#8ed2d3", "#ffffff", "#e3f5f2", 0.48), ("#c4e9e6", "#ffffff", "#8ed2d3", 0.42))
    for i, (tone, lines, second, high) in enumerate(looks):
        c = Card("Wave%d" % i)
        long, n = (3.3, 4) if i % 2 == 0 else (2.5, 3)
        x0 = -long / 2
        w = long / n
        for layer, (z, k, colour) in enumerate(((0.0, 1.0, tone), (0.11, 0.62, second))):
            off = 0.0 if layer == 0 else -0.16
            top = [(x + off, 0.12 + y * k) for x, y in swell(x0, -x0, high, w)]
            outline = [(x0 + off + 0.16, -0.16), (-x0 + off - 0.16, -0.16)] + top[::-1]
            wash, key = [fill(outline, colour)], []
            for j in range(n):
                x = x0 + off + j * w
                for m in range(1, 5):
                    s = 1 - 0.19 * m
                    curl = [(x + a * w, 0.12 + k * high * (b * s - 0.07 * m)) for a, b in ((0.02, 0.1), (0.3, 0.3), (0.56, 0.74), (0.78, 0.94), (0.93, 0.8))]
                    key.append(line(spline(curl, 5), 0.02, lines if layer == 0 else tone, 0.9))
                wash.append(fill(spline([(x + a * w, 0.12 + b * high * k) for a, b in ((0.5, 0.68), (0.8, 1.02), (1.03, 0.86), (0.98, 0.56), (0.84, 0.6), (0.78, 0.82))], 4, True), "#ffffff"))
            c.sheet(outline, z=z, t=0.035, wash=[inside(outline, wash)], key=[inside(outline, key), line(outline, 0.018, indigo if i < 2 else slate, 0.9, True)])


def skiffs():
    def news(q, r):
        out = []
        for j in range(26):
            y = -0.02 + 0.03 * j
            x = -0.7
            while x < 0.7:
                w = r.uniform(0.05, 0.2)
                out.append(line([(x, y), (x + w, y)], 0.0095, slate, 0.75))
                x += w + 0.03
        return out

    def dots(tone):
        return lambda q, r: [dot(-0.7 + 0.12 * i + 0.06 * (j % 2), 0.07 * j, 0.02, tone) for i in range(13) for j in range(11)]

    def lines(tone):
        return lambda q, r: [line([(-0.7 + 0.09 * i, -0.1), (-0.5 + 0.09 * i, 0.8)], 0.02, tone, 0.9) for i in range(16)]

    for i, (tone, pattern) in enumerate(((stock, news), (red, dots(stock)), (mustard, lines(stock)), (stock, lines(red)), (mint, dots(indigo)))):
        c = Card("Skiff%d" % i)
        r = Random(i)
        side = [(-0.64, 0.4), (-0.34, 0.0), (0.34, 0.0), (0.64, 0.4), (0.0, 0.31)]
        for s in (1, -1):
            hull = lambda x, y, s=s: (s * x, y, s * (0.03 + 0.62 * (0.64 - np.abs(x)) * (0.12 + y)))
            c.sheet(side, z=0.0, t=0.012, wash=[fill(side, tone), inside(side, pattern(side, r))], key=[line(side, 0.012, indigo, 0.7, True), line([(0, 0), (0, 0.31)], 0.008, slate, 0.7)], bend=hull, grid=0.1, back=tone, bevel=0.003)
            sail = [(-0.33, 0.1), (0.33, 0.1), (0.0, 0.72)]
            tent = lambda x, y, s=s: (s * x, y, s * (0.012 + 0.1 * (1 - np.abs(x) / 0.36) * (0.72 - y)))
            c.sheet(sail, z=0.0, t=0.01, wash=[fill(sail, tone), inside(sail, pattern(sail, r))], key=[line(sail, 0.012, indigo, 0.7, True)], bend=tent, grid=0.1, back=tone, bevel=0.003)


def sheets_():
    """Leaves from the workshop: a chart, a letter without words and cut-out forms."""
    lay = at(0)
    for i, (w, h) in enumerate(((1.35, 0.95), (0.95, 1.3), (1.2, 0.85), (0.8, 1.1))):
        c = Card("Leaf%d" % i)
        r = Random(20 + i)
        q = rounded(rect(-w / 2, -h / 2, w, h), 0.02, 2)
        wash, key = [fill(q, [stock, cream, stock, "#f7dcc9"][i])], [line(rect(-w / 2 + 0.07, -h / 2 + 0.07, w - 0.14, h - 0.14), 0.009, indigo, 0.8, True)]
        if i == 0:
            isle = spline([(-0.34, -0.08), (-0.2, 0.18), (0.08, 0.24), (0.3, 0.1), (0.24, -0.16), (0.0, -0.24), (-0.2, -0.2)], 6, True)
            wash.append(fill(isle, mint))
            for k in range(1, 5):
                key.append(line([(x * (1 + 0.16 * k), y * (1 + 0.19 * k)) for x, y in isle], 0.009, slate, 0.8 - 0.12 * k, True))
            key += [line(isle, 0.016, indigo, 1, True), line(spline([(-0.2, -0.02), (0.0, 0.08), (0.14, -0.04)], 6), 0.018, red, dash=[0.04, 0.035]), fill(star(0.17, -0.05, 0.045, 4, 0.35), red)]
        elif i == 1:
            for k in range(13):
                y = h / 2 - 0.2 - 0.075 * k
                p = [(x, y + 0.012 * sin(41 * x + 3 * k) + 0.007 * sin(97 * x)) for x in np.linspace(-w / 2 + 0.14, w / 2 - (0.14 if k % 5 != 4 else 0.45), 60)]
                key.append(line(p, 0.009, indigo, 0.85))
        elif i == 2:
            for x, s in ((-0.33, 1), (0.05, 1.15), (0.38, 0.9)):
                fish = [(x - 0.1 * s, 0), (x, 0.17 * s), (x + 0.1 * s, 0), (x, -0.17 * s)]
                key += [line(fish, 0.012, red, 1, True, [0.035, 0.025]), line([fish[0], fish[2]], 0.008, slate), line([fish[1], fish[3]], 0.008, slate)]
        else:
            for k in range(7):
                key.append(line(arc(0, -0.3, 0.12 + 0.1 * k, 0.15 * pi, 0.85 * pi, 20), 0.02, [red, mustard, moss, indigo][k % 4]))
        a = r.uniform(0, tau)
        curl = lambda x, y, a=a, w=w: (x, y, 0.32 * np.maximum(0, x * cos(a) + y * sin(a) - 0.16) ** 1.6 + 0.012 * np.sin(5 * x + 3 * y))
        c.sheet(q, z=0, t=0.012, wash=wash, key=key, bend=curl, grid=0.11, place=lay, bevel=0.003)


def build():
    waves()
    skiffs()
    sheets_()
