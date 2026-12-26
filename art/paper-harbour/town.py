"""The town on its three folded sheets, and the turning sky behind it."""

from math import cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from card import Card
from book import band, star
import studio
from draw import (
    arc, arch, blush, brick, cream, disc, dot, fill, hatch, haze, indigo, inside, leaf, line, linen, mint,
    moss, mustard, night, pale, rect, red, rose, rounded, scallops, sky, slate, spline, stock, straw, tinted,
)

shade = "#5d78a3"


class Row:
    """A line of houses cut from one sheet, collected from left to right."""

    def __init__(self, seed, far=0.0):
        self.top, self.holes, self.wash, self.key = [], [], [], []
        self.relief, self.panes = [], []
        self.r = Random(seed)
        self.far = far
        self.w = 0.02 * (1 - 0.3 * far)

    def pane(self, x, y, w, h, tone="#ffe2a0"):
        self.panes.append((rect(x, y, w, h), tone))

    def window(self, x, y, w, h, round_=False, shutters=None, sill=True, bars=(2, 2), box=None, lamp="#ffe2a0"):
        """An opening with glazing bars and paper behind it."""
        cols, rows = bars
        b = 0.02
        gw, gh = (w - b * (cols - 1)) / cols, (h - b * (rows - 1)) / rows
        for i in range(cols):
            for j in range(rows):
                q = rect(x + i * (gw + b), y + j * (gh + b), gw, gh)
                if round_ and j == rows - 1:
                    r = w / 2
                    a = x + i * (gw + b)
                    base = y + j * (gh + b)
                    curve = []
                    for k in range(7):
                        u = a + gw * (1 - k / 6)
                        lift = max(0.0, 1 - ((u - x - r) / r) ** 2) ** 0.5
                        curve.append((u, base + max(0.012, gh * (0.35 + 0.65 * lift))))
                    q = [(a, base), (a + gw, base)] + curve
                self.holes.append(q)
        head = arc(x + w / 2, y + h - w / 2 * 0.8, w / 2 + 0.035, 0, pi, 12, w / 2 * 0.8 + 0.035) if round_ else [(x + w + 0.035, y + h + 0.035), (x - 0.035, y + h + 0.035)]
        ring = [(x - 0.035, y - 0.03), (x + w + 0.035, y - 0.03)] + head
        self.wash.append(fill(ring, stock))
        self.key.append(line(ring, 0.013, indigo, 0.95, True))
        if sill:
            self.key.append(line([(x - 0.06, y - 0.045), (x + w + 0.06, y - 0.045)], 0.026, indigo))
        if shutters:
            s = w * 0.46
            for a in (x - 0.045 - s, x + w + 0.045):
                q = rect(a, y - 0.02, s, h + 0.035)
                self.wash.append(fill(q, shutters))
                self.key.append(line(q, 0.012, indigo, 0.95, True))
                for k in range(1, 6):
                    v = y - 0.02 + (h + 0.035) * k / 6
                    self.key.append(line([(a + 0.015, v), (a + s - 0.015, v)], 0.008, indigo, 0.75))
        if box:
            for k in range(7):
                self.wash.append(dot(x - 0.02 + (w + 0.04) * k / 6, y - 0.005 + 0.02 * (k % 2), 0.026, box if k % 3 else mustard))
            self.wash.append(fill(rect(x - 0.04, y - 0.075, w + 0.08, 0.05), brick))
            self.key.append(line(rect(x - 0.04, y - 0.075, w + 0.08, 0.05), 0.01, indigo, 0.9, True))
        self.pane(x - 0.02, y - 0.02, w + 0.04, h + 0.04, lamp)

    def door(self, x, w, h, tone, round_=True, cut=False):
        q = arch(x, 0, w, h) if round_ else rect(x, 0, w, h)
        rim = arch(x - 0.045, 0, w + 0.09, h + 0.045) if round_ else rect(x - 0.045, 0, w + 0.09, h + 0.045)
        self.wash.append(fill(rim, "#efe4cf"))
        self.key.append(line(rim, 0.014, indigo, 1, True))
        self.wash.append(fill(q, tone))
        self.key.append(line(q, 0.016, indigo, 1, True))
        self.key.append(line([(x + w / 2, 0.02), (x + w / 2, h * 0.96)], 0.009, indigo, 0.8))
        for a in (x + w * 0.13, x + w * 0.6):
            for b, c in ((0.08, 0.36), (0.45, 0.78)):
                self.key.append(line(rect(a, h * b, w * 0.27, h * (c - b)), 0.008, indigo, 0.8, True))
        self.key.append(dot(x + w * 0.43, h * 0.42, 0.017, mustard))
        self.key.append(fill(rect(x - 0.06, 0, w + 0.12, 0.035), slate))

    def house(self, x, w, eave, kind, rise, tone, seed=0, courses=True):
        """Outline and colour of one front. Returns the top of its gable."""
        r = Random(seed * 7 + int(100 * x))
        mid = x + w / 2
        if kind == "tri":
            top = [(x, eave), (mid - 0.03, eave + rise), (mid + 0.03, eave + rise), (x + w, eave)]
        elif kind == "step":
            top, n = [(x, eave)], 4
            for i in range(n):
                a, b = x + w * 0.5 * i / (n + 0.6), eave + rise * (i + 1) / n
                top += [(a, b), (x + w * 0.5 * (i + 1) / (n + 0.6), b)]
            top += [(2 * mid - a, b) for a, b in reversed(top)]
        elif kind == "bell":
            half = spline([(0, 0), (0.04, 0.1), (0.13, 0.2), (0.17, 0.42), (0.21, 0.7), (0.3, 0.84), (0.42, 0.97), (0.5, 1.0)], 5)
            top = [(x + a * w, eave + b * rise) for a, b in half]
            top += [(2 * mid - a, b) for a, b in reversed(top[:-1])]
        elif kind == "neck":
            half = spline([(0, 0), (0.1, 0.04), (0.2, 0.2), (0.215, 0.4)], 5) + [(0.215, 0.74), (0.18, 0.76), (0.18, 0.82), (0.24, 0.84)] + spline([(0.24, 0.84), (0.34, 0.95), (0.5, 1.0)], 4)
            top = [(x + a * w, eave + b * rise) for a, b in half]
            top += [(2 * mid - a, b) for a, b in reversed(top[:-1])]
        elif kind == "side":
            i = min(0.16, w * 0.14)
            top = [(x, eave), (x + i, eave + rise), (x + w - i, eave + rise), (x + w, eave)]
        else:
            top = [(x, eave + rise), (x + w, eave + rise)]
        front = [(x, 0)] + top + [(x + w, 0)]
        self.wash.append(tinted(front[::-1], tone, seed, 1 - 0.35 * self.far))
        # The side away from the light is hatched.
        side = [(x + w * 0.86, 0), (x + w, 0), (x + w, eave), (x + w * 0.86, eave + (0 if kind in ("side", "flat") else rise * 0.2))]
        self.key.append(hatch(side, 1.15, 0.045, 0.009, indigo, 0.4 - 0.12 * self.far, seed))
        if courses:
            for _ in range(int(9 * w * eave)):
                a, b = r.uniform(x + 0.05, x + w * 0.8), r.uniform(0.08, eave)
                self.key.append(line([(a, b), (a + 0.075, b)], 0.008, indigo, 0.38))
                if r.random() < 0.6:
                    self.key.append(line([(a + 0.035, b + 0.034), (a + 0.105, b + 0.034)], 0.008, indigo, 0.3))
        if kind == "side":
            i = min(0.16, w * 0.14)
            roof = [(x - 0.05, eave - 0.05), (x + w + 0.05, eave - 0.05), (x + w - i + 0.02, eave + rise + 0.015), (x + i - 0.02, eave + rise + 0.015)]
            tiles, lines = scallops(x - 0.05, eave - 0.05, w + 0.1, rise + 0.06, 0.125, night, 0.011, 0.75, [brick, rose] if seed % 2 else [slate, night], seed)
            self.relief.append(dict(outline=roof, z=0.034, t=0.026, wash=[fill(roof, red if seed % 2 else slate)] + tiles, key=lines + [line(roof, 0.02, indigo, 1, True)]))
        elif kind != "flat":
            # A coping of white card along the gable.
            rim = band(_even([(a, b - 0.022) for a, b in top], 0.05) if kind != "step" else [(a, b - 0.022) for a, b in top], 0.055) if kind != "step" else None
            if rim:
                self.relief.append(dict(outline=rim, z=0.022, t=0.022, tone=stock))
            else:
                n = 4
                for i in range(n):
                    b = eave + rise * (i + 1) / n
                    for a0, a1 in ((x + w * 0.5 * i / (n + 0.6), x + w * 0.5 * (i + 1) / (n + 0.6)),) if i < n - 1 else ((x + w * 0.5 * i / (n + 0.6), 2 * mid - x - w * 0.5 * i / (n + 0.6)),):
                        for q in ((a0, a1), (2 * mid - a1, 2 * mid - a0)) if i < n - 1 else ((a0, a1),):
                            self.relief.append(dict(outline=rect(q[0] - 0.02, b - 0.035, q[1] - q[0] + 0.04, 0.05), z=0.022, t=0.022, tone=stock))
            self.key.append(line(top, 0.02, indigo))
        else:
            q = rect(x - 0.04, eave + rise - 0.09, w + 0.08, 0.1)
            self.relief.append(dict(outline=q, z=0.034, t=0.034, tone=stock))
            self.relief.append(dict(outline=rect(x - 0.02, eave + rise - 0.13, w + 0.04, 0.045), z=0.02, t=0.02, tone=linen))
        self.key.append(line([(x, 0), (x, eave)], 0.02, indigo, 0.95))
        self.key.append(line([(x + w, 0), (x + w, eave)], 0.02, indigo, 0.95))
        self.key.append(line([(x, 0.012), (x + w, 0.012)], 0.03, indigo))
        self.top += top
        return mid, eave + rise

    def chimney(self, x, y, h, w=0.12):
        """Cut out with the skyline, so it goes in between two points of it."""
        self.wash.append(fill(rect(x, y - 0.2, w, h + 0.2), brick))
        self.key.append(line([(x, y), (x, y + h), (x + w, y + h), (x + w, y)], 0.016, indigo))
        self.key.append(line([(x - 0.01, y + h - 0.045), (x + w + 0.01, y + h - 0.045)], 0.012, indigo))
        return [(x, y), (x, y + h - 0.05), (x - 0.02, y + h - 0.05), (x - 0.02, y + h), (x + w + 0.02, y + h), (x + w + 0.02, y + h - 0.05), (x + w, y + h - 0.05), (x + w, y)]

    def put(self, card, outline, z=0.0, t=0.045):
        """Cut the sheet, then glue everything else onto it."""
        card.sheet(outline, self.holes, z=z, t=t, wash=self.wash, key=self.key + [line(outline, 0.016, indigo, 0.9, True)])
        for q, tone in self.panes:
            card.sheet(q, z=z - t - 0.012, t=0.006, tone=tone, mat="Tissue", bevel=0.001)
        for q in self.relief:
            card.sheet(**{**q, "z": z + q["z"]})


def _even(points, step):
    out = []
    for a, b in zip(points, points[1:]):
        n = max(1, int(hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return out + [points[-1]]


def clothes(card, a, b, sag, z, seed):
    """Washing on a thread."""
    r = Random(seed)
    at = lambda t: (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t))
    card.tube([(*at(i / 12), z) for i in range(13)], 0.008, "#6b5a49", n=5)
    shapes = {
        "shirt": [(-0.05, 0), (0.05, 0), (0.11, -0.04), (0.09, -0.09), (0.06, -0.07), (0.055, -0.2), (-0.055, -0.2), (-0.06, -0.07), (-0.09, -0.09), (-0.11, -0.04)],
        "cloth": [(-0.075, 0), (0.075, 0), (0.07, -0.17), (0.0, -0.155), (-0.07, -0.18)],
        "sock": [(-0.022, 0), (0.022, 0), (0.024, -0.1), (0.07, -0.13), (0.06, -0.155), (-0.02, -0.15)],
    }
    n = max(2, int(hypot(b[0] - a[0], b[1] - a[1]) / 0.24))
    for i in range(n):
        x, y = at((i + 0.7) / (n + 0.4))
        kind = r.choice(["shirt", "cloth", "sock", "shirt"])
        tone = r.choice([stock, red, mustard, mint, haze])
        card.sheet([(x + p, y + q) for p, q in shapes[kind]], z=z + 0.014, t=0.012, tone=tone, bevel=0.003)


def cypress(x, y, h, w):
    side = spline([(0, 0), (0.5, 0.18), (0.42, 0.5), (0.2, 0.8), (0, 1)], 5)
    return [(x + a * w, y + b * h) for a, b in side] + [(x - a * w, y + b * h) for a, b in reversed(side[:-1])]


def pine(x, y, h, w):
    pts = [(0.06, 0), (0.06, 0.12), (0.5, 0.13), (0.24, 0.42), (0.38, 0.43), (0.16, 0.7), (0.24, 0.71), (0, 1)]
    return [(x + a * w, y + b * h) for a, b in pts] + [(x - a * w, y + b * h) for a, b in reversed(pts[:-1])]


def tree(row, shape, tone, seed):
    """Glued in front of the hill."""
    x0, x1 = min(p[0] for p in shape), max(p[0] for p in shape)
    y0, y1 = min(p[1] for p in shape), max(p[1] for p in shape)
    side = [(x0 + (x1 - x0) * 0.55, y0), (x1, y0), (x1, y1), (x0 + (x1 - x0) * 0.55, y1)]
    row.relief.append(
        dict(outline=shape, z=0.03, t=0.028, wash=[fill(shape, tone)],
             key=[hatch(shape, 1.2, 0.045, 0.009, night, 0.35, seed), inside(shape, [hatch(side, 0.5, 0.04, 0.01, night, 0.5, seed + 1)]), line(shape, 0.016, indigo, 1, True)])
    )


def gate(row, s, h=2.35):
    """Half of the town gate. The arch is cut at the crease."""
    w, half, spring = 0.98, studio.dims["town"]["doors"]["at"][0], 0.8
    wall = [(0, 0), (s * w, 0), (s * w, h), (0, h)]
    row.wash.append(tinted(wall, cream, 5))
    block = []
    r = Random(8 if s > 0 else 9)
    for j in range(11):
        y = h * j / 11
        x = half + (0.0 if j % 2 else 0.12)
        if y > spring + half:
            x = 0.0 + (0.1 if j % 2 else 0)
        while x < w - 0.02:
            q = r.uniform(0.2, 0.3)
            stone = rect(min(s * x, s * min(w, x + q)), y, min(w, x + q) - x, h / 11)
            if r.random() < 0.3:
                row.wash.append(fill(stone, r.choice([linen, "#e7ddd0", blush]), 0.7))
            row.key.append(line(stone, 0.009, slate, 0.7, True))
            x += q
    row.key.append(hatch(rect(min(s * 0.8, s * w), 0, 0.18, h), 1.15, 0.045, 0.01, indigo, 0.5, 3))
    ring = [(s * a, b) for a, b in arc(0, spring, half + 0.09, 0, pi / 2, 10) + arc(0, spring, half + 0.005, pi / 2, 0, 10)]
    row.relief.append(dict(outline=ring, z=0.026, t=0.026, wash=[fill(ring, linen)], key=[line(ring, 0.014, indigo, 1, True)] + [
        line([(s * (half) * cos(a), spring + half * sin(a)), (s * (half + 0.09) * cos(a), spring + (half + 0.09) * sin(a))], 0.01, indigo) for a in [pi / 2 * (k + 0.5) / 6 for k in range(6)]]))
    row.relief.append(dict(outline=rect(min(s * (half - 0.0), s * (half + 0.09)), 0, 0.09, spring), z=0.026, t=0.026, tone=linen))
    q = rect(min(0, s * (w + 0.05)), h - 0.42, w + 0.05, 0.075)
    row.relief.append(dict(outline=q, z=0.04, t=0.04, tone=stock))
    # Slits and a pennant bracket.
    row.window(min(s * 0.36, s * 0.52), 1.52, 0.16, 0.27, True, None, True, (1, 1))
    row.window(min(s * 0.1, s * 0.26), 1.52, 0.16, 0.27, True, None, True, (1, 1))
    row.window(min(s * 0.68, s * 0.8), 0.95, 0.12, 0.3, True, None, True, (1, 1))
    crown = []
    n = 3
    for k in range(n):
        a = w * k / n
        crown += [(s * a, h + 0.0), (s * a, h + 0.16), (s * (a + w / n * 0.56), h + 0.16), (s * (a + w / n * 0.56), h)]
    crown[0:2] = [(0, h + 0.16)]
    row.key.append(line(crown + [(s * w, h)], 0.02, indigo))
    return crown + [(s * w, h)]


def gate_row(right):
    s = 1 if right else -1
    c = Card("GateRight" if right else "GateLeft")
    row = Row(3 if right else 4)
    half = studio.dims["town"]["doors"]["at"][0]
    crown = gate(row, s)
    row.top = []
    if right:
        row.house(0.98, 1.06, 1.42, "side", 0.42, blush, 3)
        row.house(2.04, 0.82, 1.62, "bell", 0.62, mint, 6)
        row.house(2.86, 0.92, 1.3, "step", 0.62, straw, 5)
        row.house(3.78, 0.8, 0.98, "tri", 0.46, haze, 9)
        row.window(1.17, 0.28, 0.66, 0.34, False, None, True, (4, 1), None, "#ffedc4")
        row.window(1.14, 1.0, 0.17, 0.25, False, red)
        row.window(1.66, 1.0, 0.17, 0.25, False, red)
        row.door(2.18, 0.24, 0.56, red)
        row.window(2.55, 0.26, 0.17, 0.28, True, None)
        for x in (2.2, 2.52):
            row.window(x, 0.86, 0.17, 0.27, True, None, True, (2, 2), red)
        row.window(2.36, 1.38, 0.17, 0.27, True, None)
        row.window(3.02, 0.2, 0.2, 0.3, False, slate)
        row.door(3.42, 0.22, 0.52, indigo, False)
        for x in (3.04, 3.42):
            row.window(x, 0.86, 0.17, 0.25, False, None)
        row.window(3.23, 1.36, 0.17, 0.24, True, None)
        row.door(3.94, 0.26, 0.5, mustard)
        row.window(4.32, 0.26, 0.15, 0.22, False, None)
        row.window(4.1, 0.86, 0.16, 0.22, True, None)
    else:
        row.house(-4.58, 0.84, 1.02, "tri", 0.44, mint, 12)
        row.house(-3.74, 0.86, 1.52, "neck", 0.7, cream, 8)
        row.house(-2.88, 0.92, 1.36, "side", 0.4, straw, 7)
        row.house(-1.96, 0.98, 1.66, "tri", 0.62, rose, 10)
        row.door(-4.42, 0.24, 0.48, red)
        row.window(-4.06, 0.24, 0.17, 0.22, False, None)
        row.window(-4.25, 0.84, 0.17, 0.24, True, None)
        row.door(-3.58, 0.24, 0.56, moss)
        row.window(-3.18, 0.24, 0.17, 0.3, False, None)
        for x in (-3.6, -3.17):
            row.window(x, 0.84, 0.17, 0.3, False, None, True, (2, 3))
        row.window(-3.4, 1.44, 0.17, 0.32, True, None)
        row.window(-2.68, 0.28, 0.5, 0.36, False, None, True, (3, 1), None, "#ffedc4")
        row.window(-2.74, 0.96, 0.16, 0.24, False, moss)
        row.window(-2.28, 0.96, 0.16, 0.24, False, moss)
        row.door(-1.24, 0.24, 0.58, indigo)
        row.window(-1.76, 0.24, 0.32, 0.32, False, None, True, (3, 2), red)
        for x in (-1.78, -1.3):
            row.window(x, 0.88, 0.17, 0.28, False, slate, True, (2, 2))
        row.window(-1.56, 1.46, 0.18, 0.3, True, None, True, (2, 2), red)
    arch_ = [(s * a, b) for a, b in arc(0, 0.8, half, 0, pi / 2, 12)]
    if right:
        outline = [(half, 0), (row.top[-1][0], 0)] + row.top[::-1] + crown[::-1] + arch_[::-1]
    else:
        outline = [(-4.58, 0), (-half, 0)] + arch_ + crown + row.top[::-1]
    row.put(c, outline)
    # Shop signs on brackets, a lamp and washing.
    if right:
        clothes(c, (2.9, 1.24), (3.78, 1.2), 0.07, 0.06, 5)
    else:
        clothes(c, (-3.74, 1.28), (-2.9, 1.3), 0.08, 0.06, 7)
    for x, y, tone in ((2.02, 0.78, mustard), (3.74, 0.74, red)) if right else ((-2.9, 0.8, red), (-1.98, 0.82, mustard)):
        c.tube([(x, y + 0.12, 0.0), (x, y + 0.125, 0.09), (x, y + 0.12, 0.2)], 0.011, "#37415c", n=6)
        c.sheet(disc(0, 0, 0.075, 20), z=0.006, t=0.012, tone=tone, place=_across(x, y + 0.03, 0.135), bevel=0.003)
        c.sheet(star(0, 0, 0.045, 5, 0.45), z=0.012, t=0.006, mat="Foil", place=_across(x, y + 0.03, 0.135), bevel=0.002)


def _across(x, y, z):
    """A small card at right angles to the sheet."""
    return ((0, 0, 1, x), (0, 1, 0, y), (-1, 0, 0, z), (0, 0, 0, 1))


def doors():
    w = studio.dims["town"]["doors"]["at"][0] - 0.012
    for s, name in ((1, "DoorLeft"), (-1, "DoorRight")):
        c = Card(name)
        curve = [(s * (w - w * cos(a)), 0.8 + w * sin(a)) for a in [pi / 2 * (1 - k / 10) for k in range(11)]]
        q = [(0, 0.015), (s * w, 0.015)] + curve
        key = [line(q, 0.02, indigo, 1, True)]
        for k in range(1, 5):
            key.append(line([(s * w * k / 5, 0.02), (s * w * k / 5, 1.3)], 0.01, night, 0.8))
        wash = [fill(q, red)]
        inlay = rounded(rect(min(s * 0.07, s * (w - 0.07)), 0.12, w - 0.14, 0.32), 0.03)
        key.append(line(inlay, 0.012, night, 0.9, True))
        c.sheet(q, z=0.014, t=0.028, wash=wash, key=[inside(q, key)])
        for y in (0.2, 0.92):
            strap = [(0, y - 0.022), (s * 0.27, y - 0.014), (s * 0.31, y), (s * 0.27, y + 0.014), (0, y + 0.022)]
            c.sheet(strap, z=0.024, t=0.012, mat="Foil", bevel=0.003)
        c.pin(s * (w - 0.07), 0.62, 0.014, 0.028, "Foil")


def awnings():
    for a, w, tone in (("AwningLeft", 0.72, red), ("AwningRight", 0.8, indigo)):
        c = Card(a)
        n = 8
        h = 0.36
        edge = []
        for i in range(n):
            edge += [(x, -h + y) for x, y in arc(w * (i + 0.5) / n, 0, w / n / 2, pi, tau, 6, 0.06)]
        q = [(0, 0)] + edge + [(w, 0)]
        q = [(x - 0.06, y) for x, y in q]
        wash = [fill(q, stock)] + [fill(rect(w * i / n - 0.06, -h - 0.08, w / n, h + 0.08), tone) for i in range(0, n, 2)]
        key = [line([(w * i / n - 0.06, 0), (w * i / n - 0.06, -h)], 0.009, indigo, 0.8) for i in range(n + 1)] + [line(q, 0.016, indigo, 1, True)]
        c.sheet(q, z=0.012, t=0.022, wash=wash, key=key)


def far_row(right):
    """The second street, a little paler. Its foot only shows through the gate."""
    c = Card("RowsRight" if right else "RowsLeft")
    row = Row(21 if right else 22, 0.35)
    if right:
        lanes = [(0.0, 0.62, 2.2, "flat", 0.0, cream, 20), (0.62, 0.86, 2.72, "neck", 0.74, straw, 21), (1.48, 0.8, 2.42, "side", 0.42, pale, 23),
                 (2.28, 0.74, 2.78, "step", 0.6, blush, 22), (3.02, 0.76, 2.06, "tri", 0.52, cream, 24), (3.78, 0.6, 1.72, "bell", 0.46, mint, 26)]
    else:
        lanes = [(-4.38, 0.72, 1.86, "step", 0.52, blush, 31), (-3.66, 0.8, 2.36, "side", 0.4, cream, 33), (-2.86, 0.76, 2.72, "bell", 0.66, haze, 32),
                 (-2.1, 0.78, 2.24, "tri", 0.6, straw, 34), (-1.32, 0.72, 2.84, "step", 0.62, cream, 35), (-0.6, 0.6, 2.2, "flat", 0.0, pale, 36)]
    for x, w, e, kind, rise, tone, seed in lanes:
        n = len(row.top)
        row.house(x, w, e, kind, rise, tone, seed)
        if kind in ("side", "flat"):
            base = e + rise
            new = row.top[n:]
            stack = row.chimney(x + w * (0.62 if seed % 2 else 0.24), base, 0.2)
            row.top[n:] = new[: len(new) // 2] + stack + new[len(new) // 2 :]
        for y in (e - 0.36, e - 0.8):
            if y > 0.9:
                for k in (0.17, 0.6):
                    row.window(x + w * k, y, w * 0.21, 0.26, (seed % 2) == 0, [None, red, moss, slate][seed % 4] if w > 0.75 else None, True, (2, 2), red if seed % 3 == 0 else None)
        if kind not in ("side", "flat"):
            row.window(x + w * 0.39, e + 0.06, w * 0.22, 0.26, True, None)
    # The lane behind the gate: steps between two walls, and a lamp.
    s = 1 if right else -1
    for k in range(7):
        q = rect(min(0, s * (0.46 - 0.02 * k)), 0.09 * k, 0.46 - 0.02 * k, 0.08)
        row.wash.append(fill(q, [linen, stock][k % 2]))
        row.key.append(line(q, 0.012, indigo, 0.9, True))
    lane = rect(min(0, s * 0.4), 0.63, 0.4, 0.75)
    row.wash.append(fill(lane, sky))
    row.key.append(hatch(rect(min(s * 0.4, s * 0.62), 0, 0.22, 1.5), 0.9, 0.04, 0.01, indigo, 0.6, 4))
    if right:
        outline = [(0, 0), (4.38, 0)] + row.top[::-1]
    else:
        outline = [(-4.38, 0), (0, 0)] + row.top[::-1]
    row.put(c, outline)
    if right:
        clothes(c, (1.5, 2.12), (2.27, 2.2), 0.08, 0.05, 3)


def slope(points, x):
    xs = [p[0] for p in points]
    return float(np.interp(x, xs, [p[1] for p in points]))


def crown(right):
    c = Card("CrownRight" if right else "CrownLeft")
    row = Row(41 if right else 42, 0.7)
    if right:
        ridge = spline([(0, 3.36), (0.5, 3.42), (1.4, 3.4), (2.3, 3.3), (3.0, 2.94), (3.7, 2.5), (4.34, 1.9)], 10)
    else:
        ridge = spline([(-4.34, 2.1), (-3.75, 2.85), (-3.0, 3.24), (-2.2, 3.38), (-1.3, 3.3), (-0.6, 3.42), (0, 3.36)], 10)
    x0, x1 = ridge[0][0], ridge[-1][0]
    outline = [(x0, 0), (x1, 0)] + ridge[::-1]
    row.wash.append(tinted(outline, pale, 3))
    for k in range(9):
        lower = [(x, y - 0.17 - 0.2 * k - 0.05 * sin(3 * x + k)) for x, y in ridge]
        row.wash.append(inside(outline, [fill(lower + [(x1, 0), (x0, 0)], mint, 0.16)]))
        row.key.append(inside(outline, [line(lower, 0.012, leaf, 0.75, dash=[0.16, 0.05] if k % 2 else None)]))
    if right:
        # The church of the harbour: nave, clock tower and spire.
        for x, w, e, rise, kind, tone, seed in ((2.45, 0.52, 3.2, 0.3, "tri", blush, 51), (3.12, 0.5, 2.84, 0.26, "tri", straw, 52)):
            house = [(x, e - 0.5), (x + w, e - 0.5), (x + w, e), (x + w / 2, e + rise), (x, e)]
            row.relief.append(dict(outline=house, z=0.03, t=0.03, wash=[fill(house, tone)], key=[line(house, 0.016, indigo, 1, True), line([(x - 0.02, e), (x + w / 2, e + rise), (x + w + 0.02, e)], 0.036, red)] + [fill(rect(x + w * q, e - 0.24, w * 0.18, 0.16), night) for q in (0.18, 0.62)]))
        tree(row, cypress(2.28, 2.94, 0.98, 0.26), leaf, 3)
        tree(row, pine(3.86, 2.2, 0.86, 0.56), moss, 4)
        tree(row, pine(4.14, 1.86, 0.6, 0.42), leaf, 5)
        tree(row, cypress(0.16, 3.1, 0.62, 0.18), moss, 6)
        row.put(c, outline)
        church(c)
    else:
        for x, w, e, rise, tone, seed in ((-1.1, 0.56, 3.34, 0.32, blush, 61), (-0.52, 0.42, 3.2, 0.28, cream, 62), (-3.1, 0.5, 3.16, 0.3, straw, 63)):
            house = [(x, e - 0.6), (x + w, e - 0.6), (x + w, e), (x + w / 2, e + rise), (x, e)]
            row.relief.append(dict(outline=house, z=0.03, t=0.03, wash=[fill(house, tone)], key=[line(house, 0.016, indigo, 1, True), line([(x - 0.02, e), (x + w / 2, e + rise), (x + w + 0.02, e)], 0.036, slate)] + [fill(rect(x + w * q, e - 0.24, w * 0.18, 0.16), night) for q in (0.18, 0.62)]))
        tree(row, cypress(-1.42, 2.98, 1.0, 0.26), leaf, 7)
        tree(row, cypress(-1.66, 2.94, 0.74, 0.22), moss, 8)
        tree(row, pine(-2.52, 3.0, 0.7, 0.46), leaf, 9)
        tree(row, pine(-3.98, 2.2, 0.74, 0.5), moss, 10)
        row.put(c, outline)
        mill(c, -3.58, 2.72)


def church(c):
    x0, w = 0.42, 0.72
    h = 4.62
    wall = rect(x0, 2.7, w, h - 2.7)
    holes, wash, key = [], [tinted(wall, stock, 4), fill(wall, cream, 0.5)], [line(wall, 0.018, indigo, 1, True)]
    key.append(hatch(rect(x0 + w * 0.8, 2.7, w * 0.2, h - 2.7), 1.15, 0.04, 0.009, indigo, 0.45, 2))
    for y in (3.55, 4.32):
        key.append(line([(x0, y), (x0 + w, y)], 0.02, indigo))
        key.append(line([(x0, y - 0.045), (x0 + w, y - 0.045)], 0.009, indigo, 0.8))
    r = Random(4)
    for _ in range(26):
        a, b = r.uniform(x0 + 0.03, x0 + w - 0.15), r.uniform(2.8, h - 0.08)
        key.append(line([(a, b), (a + 0.08, b)], 0.008, slate, 0.5))
    for k in range(2):
        q = arch(x0 + 0.11 + 0.3 * k, 3.02, 0.2, 0.4)
        holes.append(q)
        key.append(line(arch(x0 + 0.085 + 0.3 * k, 2.99, 0.25, 0.455), 0.014, indigo, 1, True))
    c.sheet(wall, holes, z=0.05, t=0.045, wash=wash, key=key)
    c.sheet(rect(x0 + 0.05, 2.95, w - 0.1, 0.55), z=-0.002, t=0.006, tone="#ffd98f", mat="Tissue", bevel=0.001)
    # Clock: a card dial with gilt hours and hands.
    cx, cy = x0 + w / 2, 3.94
    dial = disc(cx, cy, 0.27, 40)
    marks = [line([(cx + 0.2 * sin(tau * i / 12), cy + 0.2 * cos(tau * i / 12)), (cx + 0.235 * sin(tau * i / 12), cy + 0.235 * cos(tau * i / 12))], 0.018 if i % 3 == 0 else 0.01, indigo) for i in range(12)]
    c.sheet(dial, z=0.072, t=0.022, wash=[fill(dial, stock)], key=marks + [line(disc(cx, cy, 0.25, 40), 0.01, indigo, 1, True)])
    c.sheet(disc(cx, cy, 0.3, 40), [disc(cx, cy, 0.262, 40)], z=0.086, t=0.03, mat="Foil", bevel=0.006)
    for a, r_ in ((0.9, 0.13), (-0.62, 0.2)):
        tip = (cx + r_ * sin(a), cy + r_ * cos(a))
        n = (cos(a) * 0.014, -sin(a) * 0.014)
        c.sheet([(cx - n[0] - 0.03 * sin(a), cy - n[1] - 0.03 * cos(a)), (cx + n[0] - 0.03 * sin(a), cy + n[1] - 0.03 * cos(a)), tip], z=0.088, t=0.01, tone=night, bevel=0.002)
    c.pin(cx, cy, 0.086, 0.022, "Foil")
    # Belfry with louvres, cornice and the folded spire.
    for x in (x0 + 0.13, x0 + 0.42):
        q = arch(x, 4.38, 0.17, 0.19)
        c.sheet(q, z=0.056, t=0.006, tone=night, bevel=0.001)
    c.sheet(rect(x0 - 0.05, h - 0.02, w + 0.1, 0.075), z=0.075, t=0.05, tone=stock)
    spire = [(x0 - 0.03, h + 0.05), (x0 + w + 0.03, h + 0.05), (x0 + w * 0.68, h + 0.42), (x0 + w / 2 + 0.012, 6.22), (x0 + w / 2 - 0.012, 6.22), (x0 + w * 0.32, h + 0.42)]
    tiles, lines = scallops(x0 - 0.05, h, w + 0.1, 1.65, 0.1, night, 0.011, 0.8, [night, "#3f5f94"], 3)
    dark = [(x0 + w / 2, 6.22), (x0 + w * 0.62, h + 0.42), (x0 + w * 0.8, h + 0.05), (x0 + w + 0.03, h + 0.05), (x0 + w * 0.68, h + 0.42), (x0 + w / 2 + 0.012, 6.22)]
    c.sheet(spire, z=0.06, t=0.04, wash=[fill(spire, slate), inside(spire, tiles)], key=[inside(spire, lines), inside(spire, [hatch(dark, 1.2, 0.03, 0.01, night, 0.9, 4)]), line(spire, 0.018, indigo, 1, True)])
    top = 6.22
    c.tube([(x0 + w / 2, top - 0.1, 0.045), (x0 + w / 2, top + 0.42, 0.045)], 0.013, mat="Foil", n=8)
    c.solid(*_ball(x0 + w / 2, top + 0.07, 0.045, 0.05), mat="Foil")
    cock = spline([(-0.13, 0.2), (-0.02, 0.17), (0.05, 0.25), (0.07, 0.32), (0.1, 0.33), (0.13, 0.28), (0.12, 0.2), (0.07, 0.12), (0.0, 0.1), (-0.07, 0.12), (-0.17, 0.3), (-0.2, 0.22)], 5, True)
    c.sheet([(x0 + w / 2 + a * 0.9, top + 0.13 + b * 0.9) for a, b in cock], z=0.052, t=0.014, mat="Foil", bevel=0.003)
    # Nave with a rose window of coloured tissue.
    n0, n1, ny = 1.14, 2.16, 3.72
    nave = [(n0, 2.7), (n1, 2.7), (n1, ny), ((n0 + n1) / 2, ny + 0.5), (n0, ny)]
    nx, r0 = (n0 + n1) / 2, 0.2
    petals = []
    for i in range(8):
        a = tau * i / 8
        petals.append(disc(nx + 0.125 * cos(a), 3.72 + 0.125 * sin(a), 0.042, 12))
    petals.append(disc(nx, 3.72, 0.055, 14))
    lancets = [arch(nx + o - 0.06, 3.0, 0.12, 0.36) for o in (-0.32, 0.32)]
    key = [line(nave, 0.018, indigo, 1, True), line(disc(nx, 3.72, r0, 36), 0.016, indigo, 1, True), line(disc(nx, 3.72, r0 + 0.035, 36), 0.009, indigo, 1, True)]
    key += [line(arch(nx + o - 0.085, 2.97, 0.17, 0.415), 0.012, indigo, 1, True) for o in (-0.32, 0.32)]
    key.append(hatch([(n1 - 0.2, 2.7), (n1, 2.7), (n1, ny), (n1 - 0.2, ny + 0.2)], 1.15, 0.04, 0.009, indigo, 0.45, 6))
    door = arch(nx - 0.13, 2.7, 0.26, 0.5)
    c.sheet(nave, petals + lancets, z=0.03, t=0.04, wash=[tinted(nave, cream, 8), fill(door, red)], key=key + [line(door, 0.014, indigo, 1, True)])
    c.sheet(band(_even([(n0 - 0.04, ny - 0.03), (nx, ny + 0.5), (n1 + 0.04, ny - 0.03)], 0.06), 0.07), z=0.052, t=0.022, tone=red)
    tones = ["#f08a5e", "#ffd66e", "#8fd0bd", "#7fa6d8"]
    for i in range(8):
        a = tau * i / 8
        c.sheet(disc(nx + 0.125 * cos(a), 3.72 + 0.125 * sin(a), 0.05, 10), z=-0.014, t=0.006, tone=tones[i % 4], mat="Tissue", bevel=0.001)
    c.sheet(disc(nx, 3.72, 0.065, 12), z=-0.014, t=0.006, tone="#ffe9ad", mat="Tissue", bevel=0.001)
    for o in (-0.32, 0.32):
        c.sheet(rect(nx + o - 0.07, 2.98, 0.14, 0.4), z=-0.014, t=0.006, tone="#ffd98f", mat="Tissue", bevel=0.001)


def _ball(x, y, z, r, n=14, k=8):
    v, f_ = [], []
    for j in range(k + 1):
        a = pi * (j / k - 0.5)
        for i in range(n):
            b = tau * i / n
            v.append((x + r * cos(a) * cos(b), y + r * sin(a), z - r * cos(a) * sin(b)))
        if j:
            for i in range(n):
                p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                f_.append((p, q, q + n, p + n))
    return v, f_


def mill(c, x, y):
    body = [(x - 0.3, y - 0.3), (x + 0.3, y - 0.3), (x + 0.2, y + 0.78), (x - 0.2, y + 0.78)]
    cap = [(x - 0.25, y + 0.76)] + arc(x, y + 0.76, 0.25, pi, 0, 10, 0.24)[1:-1] + [(x + 0.25, y + 0.76)]
    hole = arch(x - 0.06, y + 0.12, 0.12, 0.2)
    c.sheet(body, [hole], z=0.06, t=0.04, wash=[fill(body, stock)], key=[line(body, 0.018, indigo, 1, True), hatch([(x + 0.12, y - 0.3), (x + 0.3, y - 0.3), (x + 0.2, y + 0.78), (x + 0.08, y + 0.78)], 1.2, 0.04, 0.009, indigo, 0.5, 5), line(arch(x - 0.08, y + 0.1, 0.16, 0.24), 0.012, indigo, 1, True)])
    c.sheet(rect(x - 0.09, y + 0.08, 0.18, 0.28), z=0.005, t=0.006, tone="#ffd98f", mat="Tissue", bevel=0.001)
    c.sheet(cap[::-1], z=0.075, t=0.05, wash=[fill(cap, red)], key=[line(cap, 0.018, indigo, 1, True)])


def sails():
    """Four lattice sails, pinned to the mill with a brass fastener."""
    c = Card("Mill")
    for k in range(4):
        a = k * pi / 2
        turn = ((cos(a), -sin(a), 0, 0), (sin(a), cos(a), 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))
        c.sheet(rect(-0.018, 0, 0.036, 0.86), z=0.012, t=0.02, tone="#8c6a4a", place=turn, bevel=0.004)
        frame = rect(0.018, 0.16, 0.2, 0.68)
        cells = [rect(0.036 + 0.088 * i, 0.18 + 0.107 * j, 0.074, 0.09) for i in range(2) for j in range(6)]
        c.sheet(frame, cells, z=0.012, t=0.014, tone=stock, place=turn, bevel=0.003)
        cloth = [(0.02, 0.17), (0.215, 0.17), (0.19, 0.5), (0.02, 0.83)]
        c.sheet(cloth, z=-0.004, t=0.006, tone="#fff3d8", mat="Tissue", place=turn, bevel=0.001)
    c.pin(0, 0, 0.014, 0.055)


def wheel():
    """Day on one half, night on the other. The moon is cut out for later."""
    c = Card("Wheel")
    r = studio.dims["town"]["wheel"]["radius"]
    rnd = Random(19)
    day = arc(0, 0, r, 0, pi, 60)
    dark = arc(0, 0, r, pi, tau, 60)
    wash = [tinted(day, sky, 3), fill(day, "#bfe0ec", 0.55), fill(dark, indigo), fill(dark, night, 0.4)]
    key = []
    for k in range(40):
        a = pi * (k + 0.5) / 40
        q = 0.98 + 0.05 * (k % 2)
        key.append(line([((0.66 + 0.1 * (k % 2)) * cos(a * 2), 1.02 + (0.66 + 0.1 * (k % 2)) * sin(a * 2)),
                         ((0.84 + 0.12 * (k % 2)) * cos(a * 2), 1.02 + (0.84 + 0.12 * (k % 2)) * sin(a * 2))], 0.014, slate, 0.55))
    for j in range(5):
        q = 1.16 + 0.17 * j
        key.append(inside(day, [line(arc(0, 1.02, q, 0, tau, 90)[:-1], 0.01, slate, 0.3, True, [0.05, 0.05])]))
    holes = []
    # A crescent and its stars.
    moon = arc(0.0, -1.02, 0.5, 0.35 * pi, 1.85 * pi, 34)
    bite = arc(0.2, -0.9, 0.4, 1.72 * pi, 0.5 * pi - 0.02, 26)
    holes.append(moon + bite)
    spots = [(-0.95, -0.62, 0.085), (-1.32, -0.95, 0.06), (-0.72, -1.42, 0.07), (0.86, -1.18, 0.09), (1.3, -0.72, 0.07), (0.5, -1.62, 0.055), (1.02, -0.42, 0.05), (-1.55, -0.45, 0.05), (-0.42, -1.72, 0.05), (0.66, -0.52, 0.045), (-0.35, -0.36, 0.045), (1.5, -0.3, 0.05)]
    for x, y, q in spots:
        holes.append(star(x, y, q, 5, 0.42, pi))
    for _ in range(90):
        a, q = rnd.uniform(pi, tau), rnd.uniform(0.2, r - 0.08)
        key.append(dot(q * cos(a), q * sin(a), rnd.uniform(0.006, 0.014), stock))
    ring = disc(0, 0, r, 120)
    c.sheet(ring, holes, z=0, t=0.03, wash=wash, key=key + [line(disc(0, 0, r - 0.04, 120), 0.014, indigo, 0.8, True), line([(-r, 0), (r, 0)], 0.02, indigo)], back="#f2e8d2")
    c.sheet(arc(0, -0.12, r - 0.14, pi, tau, 40, r - 0.24), z=-0.045, t=0.006, tone="#ffe7a6", mat="Tissue", bevel=0.001)
    # Two clouds and the sun in gold foil, with a smile pressed into it.
    for x, y, k, flip in ((-1.02, 0.92, 0.74, 1), (1.06, 1.12, 0.6, -1)):
        cloud = spline([(-0.52, 0), (-0.58, 0.13), (-0.38, 0.22), (-0.28, 0.37), (-0.05, 0.38), (0.06, 0.29), (0.24, 0.34), (0.38, 0.2), (0.56, 0.15), (0.54, 0.0)], 6, True)
        q = [(x + flip * a * k, y + b * k) for a, b in cloud]
        c.sheet(q, z=0.03, t=0.022, wash=[fill(q, stock)], key=[line([(x + flip * a * k, y + 0.07 * k) for a in (-0.4, 0.36)], 0.011, slate, 0.6), line(q, 0.013, slate, 0.8, True)])
    rays = []
    for i in range(32):
        a = tau * i / 32
        q = (0.6 if i % 4 == 0 else 0.5 if i % 2 == 0 else 0.4)
        rays.append((q * sin(a), 1.02 + q * cos(a)))
    c.sheet(rays, z=0.022, t=0.02, mat="Foil", bevel=0.004)
    c.sheet(disc(0, 1.02, 0.35, 48), z=0.042, t=0.02, mat="Foil", bevel=0.01)
    c.sheet(disc(0, 1.02, 0.325, 48), [disc(0, 1.02, 0.305, 48)], z=0.047, t=0.008, tone="#c9851f", bevel=0.002)
    for s in (-1, 1):
        c.sheet(arc(s * 0.115, 1.07, 0.042, 0.1 * pi, 0.9 * pi, 8) + arc(s * 0.115, 1.065, 0.024, 0.9 * pi, 0.1 * pi, 8), z=0.046, t=0.006, tone="#7c4a16", bevel=0.001)
        c.sheet(disc(s * 0.195, 0.965, 0.038, 14), z=0.046, t=0.006, tone="#e07a3a", bevel=0.001)
    c.sheet(arc(0, 0.985, 0.13, 1.18 * pi, 1.82 * pi, 12) + arc(0, 0.995, 0.115, 1.8 * pi, 1.2 * pi, 12), z=0.046, t=0.006, tone="#7c4a16", bevel=0.001)
    c.pin(0, 0, 0.0, 0.07)


def build():
    for right in (False, True):
        gate_row(right)
        far_row(right)
        crown(right)
    doors()
    awnings()
    sails()
    wheel()
