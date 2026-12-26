"""The long white house on the left and everything with windows and roofs."""

import numpy as np
from math import cos, pi, sin
from gates import around, cornice, wall
from mason import *


def window(w, h, shut=0.0, value=0.5, arched=False):
    """A small dark window with a stone frame, a sill and a pair of shutters.

    It stands in the XY plane with its foot at zero and its face at Z zero.
    """
    parts = []
    glass = block((w, h, 0.02), 0.002, 9, "pane", 0.5).move((0, h / 2, 0.012))
    parts.append(glass)
    for x in (-w / 2, 0, w / 2):
        parts.append(block((0.022, h, 0.03), 0.004, 9, "wood", 0.6).move((x, h / 2, 0.022)))
    for y in (0.012, h * 0.52, h - 0.012):
        parts.append(block((w, 0.02, 0.03), 0.004, 9, "wood", 0.6).move((0, y, 0.022)))
    frame = moulding(
        [(w / 2, 0), (w / 2, h), (-w / 2, h), (-w / 2, 0)], [(0, 0), (0, 0.05), (0.07, 0.05), (0.08, 0.035), (0.08, 0)], False, "trim", value, 9
    )
    parts.append(frame)
    parts.append(block((w + 0.26, 0.055, 0.13), 0.014, 9, "border", value).move((0, -0.03, 0.05)))
    r = Random(int(w * 1000 + h * 77 + shut * 13))
    for s in (-1, 1):
        leaf = [block((w / 2, h, 0.022), 0.005, 9, "shutter", 0.45).move((0, h / 2, 0))]
        rows = max(4, int(h / 0.055))
        for k in range(rows):
            slat = block((w / 2 - 0.06, 0.034, 0.014), 0.004, 9, "shutter", 0.52 + 0.12 * r.random())
            leaf.append(slat.move((0, h * (k + 0.7) / (rows + 0.4), 0.014)))
        # Closed over the glass, or folded back against the wall.
        x = s * w / 4 if shut else s * (w * 0.75 + 0.02)
        ajar = turn((0, 1, 0), -s * (0.05 if shut else 0.09))
        parts.append(join(leaf).move((x, 0, 0.05), ajar))
    return join(parts)


def tiles(length, deep, rise, value=0.5, seed=0, over=0.1):
    """A lean-to roof of round tiles, falling towards +Z. Its ridge lies at zero."""
    r = Random(900 + seed)
    slope = np.hypot(deep, rise)
    a = np.arctan2(rise, deep)
    parts = []
    n = max(2, round(length / 0.155))
    rows = max(2, round(slope / 0.3))
    for i in range(n + 1):
        x = -length / 2 + length * i / n
        for j in range(rows):
            for cover in (True, False):
                if not cover and i == n:
                    continue
                m = 6
                t = np.linspace(-pi / 2, pi / 2, m + 1)
                rad = 0.056 if cover else 0.062
                p, nn = np.zeros((2, m + 1, 3)), np.zeros((2, m + 1, 3))
                z0, z1 = slope * j / rows - 0.02, slope * (j + 1) / rows + 0.035
                tone_r = (1.0, 0.88)
                jig = r.uniform(-0.006, 0.006)
                for e, z in enumerate((z0, z1)):
                    q = rad * (1.06 if (e == 1) == cover else 0.9)
                    lift = 0.022 * e + 0.012
                    if cover:
                        p[e] = np.stack((q * np.sin(t) + jig, 0.035 + q * 0.8 * np.cos(t) + lift, np.full(m + 1, z)), 1)
                        nn[e] = np.stack((np.sin(t), np.cos(t), np.full(m + 1, 0.05)), 1)
                    else:
                        p[e] = np.stack((q * np.sin(t) + length / n / 2, 0.05 - q * 0.7 * np.cos(t) + lift, np.full(m + 1, z)), 1)
                        nn[e] = np.stack((-np.sin(t), np.cos(t), np.full(m + 1, 0.05)), 1)
                s = grid(p, unit(nn), "tile", value + r.uniform(-0.2, 0.2) - (0 if cover else 0.12))
                parts.append(s.move((x, 0, 0)))
    bed = block((length + 0.06, 0.05, slope), 0.006, 0.4, "wood", 0.4).move((0, 0.005, slope / 2))
    parts.append(bed)
    return join(parts).move((0, 0, 0), turn((1, 0, 0), a))


def door(w, h, value=0.5):
    parts = [block((w, h, 0.05), 0.006, 9, "shutter", 0.4).move((0, h / 2, 0))]
    for s in (-1, 1):
        for y0, y1 in ((0.08, 0.36), (0.42, 0.9)):
            parts.append(
                block((w / 2 - 0.09, (y1 - y0) * h, 0.03), 0.012, 9, "shutter", 0.58).move((s * w / 4, (y0 + y1) / 2 * h, 0.03))
            )
        parts.append(ball(0.022, 10, 8, "brass").move((s * 0.045, h * 0.45, 0.06)))
    return join(parts)


def loggia(length, bays, half, spring, top, deep, value=0.5):
    """An open gallery: an arcade, its back wall, its floor and its ceiling."""
    pitch = length / bays
    centres = [(k - (bays - 1) / 2) * pitch for k in range(bays)]
    parts = [*wall(-length / 2, length / 2, centres, half, spring, top, 0.34, value=value)]
    for p in parts:
        p.move((0, 0, deep / 2 - 0.17))
    back = prism([split([(-length / 2, 0), (length / 2, 0), (length / 2, top), (-length / 2, top)], 0.4)], 0.2, 0.01, 0.4, "soffit", 0.42)
    parts.append(back.move((0, 0, -deep / 2 + 0.1)))
    parts.append(block((length, 0.12, deep), 0.01, 0.4, "soffit", 0.4).move((0, top - 0.1, 0)))
    parts.append(block((length + 0.1, 0.08, deep + 0.1), 0.02, 0.4, "border", 0.5).move((0, 0.03, 0)))
    for s in (-1, 1):
        parts.append(
            prism([split([(-deep / 2, 0), (deep / 2, 0), (deep / 2, top), (-deep / 2, top)], 0.4)], 0.24, 0.02, 0.4, "wall", value)
            .move((0, 0, 0), turn((0, 1, 0), pi / 2))
            .move((s * (length / 2 - 0.12), 0, 0))
        )
    return parts, centres


def build(dims):
    # The long house: x0 z0 z1 floor.
    x, z0, z1, y = dims["palace"]
    length, deep = z1 - z0, 1.9
    bays = 7
    lower, centres = loggia(length, bays, 0.44, 1.5, 2.34, deep, 0.5)
    parts = list(lower)
    pitch = length / bays
    for k, c in enumerate(centres):
        # Doors stand deep in the shade of the gallery.
        if k % 2 == 1:
            parts.append(door(0.56, 1.3).move((c, 0.07, -deep / 2 + 0.24)))
    parts.append(around(-length / 2, length / 2, deep, 2.3, cornice(0.1, 0.13), "trim", 0.55))
    # Upper floor.
    high = 1.42
    body = prism([split([(-length / 2, 0), (length / 2, 0), (length / 2, high), (-length / 2, high)], 0.42)], deep, 0.02, 0.42, "wall", 0.54)
    parts.append(body.move((0, 2.42, 0)))
    for k, c in enumerate(centres):
        parts.append(window(0.34, 0.58, 1.0 if k in (2, 5) else 0.0).move((c, 2.42 + 0.44, deep / 2)))
        if k % 2 == 0:
            parts.append(window(0.34, 0.58, 0.0).move((c, 2.42 + 0.44, 0)).move((0, 0, -deep / 2), turn((0, 1, 0), pi)))
    for s in (-1, 1):
        e = window(0.34, 0.58, 0.0).move((0, 2.42 + 0.44, 0), turn((0, 1, 0), s * pi / 2))
        parts.append(e.move((s * length / 2, 0, 0)))
    roofline = 2.42 + high
    parts.append(around(-length / 2, length / 2, deep, roofline, cornice(0.2, 0.2), "trim", 0.58))
    roof = []
    for s in (1, -1):
        t = tiles(length + 0.3, deep / 2 + 0.2, 0.52, 0.5, 3 + s)
        if s < 0:
            t.move((0, 0, 0), turn((0, 1, 0), pi))
        roof.append(t.move((0, roofline + 0.2 + 0.5, 0)))
    for s in (-1, 1):
        gable = prism([np.array([(-deep / 2, 0), (deep / 2, 0), (0, 0.5)])], 0.2, 0.01, 0.4, "wall", 0.5)
        roof.append(gable.move((0, 0, 0), turn((0, 1, 0), pi / 2)).move((s * (length / 2 - 0.12), roofline + 0.2, 0)))
    ridge = [
        lathe([(0.062, 0), (0.07, 0.3)], 12, "tile", 0.5, sweep=pi, start=-pi / 2).move((0, 0, 0), turn((0, 0, 1), -pi / 2)).move(
            (-length / 2 - 0.15 + 0.29 * k, roofline + 0.76, 0)
        )
        for k in range(int((length + 0.3) / 0.29))
    ]
    chimney = [
        block((0.42, 0.9, 0.42), 0.02, 0.4, "wall", 0.5).move((-1.9, roofline + 0.75, -0.25)),
        block((0.54, 0.09, 0.54), 0.02, 9, "border", 0.5).move((-1.9, roofline + 1.22, -0.25)),
        block((0.42, 0.9, 0.42), 0.02, 0.4, "wall", 0.5).move((2.6, roofline + 0.7, -0.3)),
        block((0.54, 0.09, 0.54), 0.02, 9, "border", 0.5).move((2.6, roofline + 1.17, -0.3)),
    ]
    stand, rot = (x, y, (z0 + z1) / 2), turn((0, 1, 0), pi / 2)
    put(by_hand(join(parts + chimney), 0.006, 1.0).move(stand, rot), "Stone")
    put(by_hand(join(roof + ridge), 0.008, 0.6).move(stand, rot), "Tile")
