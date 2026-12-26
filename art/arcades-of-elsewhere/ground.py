"""The terraces: squares, stairs, quay walls and low parapets."""

import numpy as np
from math import ceil, pi
from mason import *

SEA = -0.7


def rect(x0, x1, z0, z1):
    """An outline seen from above, for shapes that lie on the floor."""
    return np.array([(x0, -z1), (x1, -z1), (x1, -z0), (x0, -z0)], dtype=float)


def slab(x0, x1, z0, z1, y, thick=0.12, paint="floor", value=0.5, step=0.42, bevel=0.012):
    s = prism([split(rect(x0, x1, z0, z1), step)], thick, bevel, step, paint, value, back=False)
    return ground(s, y - thick / 2)


def border(x0, x1, z0, z1, y, wide=0.34, value=0.5):
    """A course of long stones around the edge of a square."""
    r = Random(int(1000 * (x0 + 3 * z0 + 20)))
    parts = []
    for along, a, b, c in (("x", x0, x1, z0), ("x", x0, x1, z1 - wide), ("z", z0 + wide, z1 - wide, x0), ("z", z0 + wide, z1 - wide, x1 - wide)):
        n = max(1, round((b - a) / 0.86))
        cuts = np.linspace(a, b, n + 1)
        cuts[1:-1] += [r.uniform(-0.06, 0.06) for _ in cuts[1:-1]]
        for l, m in zip(cuts, cuts[1:]):
            size = (m - l - 0.008, 0.14, wide - 0.008)
            at = ((l + m) / 2, y - 0.07 + 0.006 + r.uniform(-0.003, 0.003), c + wide / 2)
            if along == "z":
                size, at = size[::-1], (c + wide / 2, at[1], (l + m) / 2)
            parts.append(block(size, 0.012, 0.42, "border", value + r.uniform(-0.09, 0.09)).move(at))
    return parts


def stairs(x0, x1, z0, z1, low, high, towards, value=0.5):
    """Steps that climb from "low" to "high". "towards" names the side they climb to."""
    r = Random(int(100 * (x0 + z0)) + 400)
    n = max(1, round((high - low) / 0.2))
    rise = (high - low) / n
    deep = (z1 - z0 if towards in "-z+z" and towards[1] == "z" else x1 - x0) / n
    # A bed under the foot, for the joints of the floor in front of it.
    wide = (x1 - x0, 0.06, z1 - z0 + 0.24) if towards[1] == "z" else (x1 - x0 + 0.24, 0.06, z1 - z0)
    parts = [block(wide, 0, 1.5, "border", 0.15).move(((x0 + x1) / 2, low - 0.12, (z0 + z1) / 2))]
    for k in range(n):
        top = low + rise * (k + 1)
        # Solid stone below each step, or the sea shows from the side.
        under = top - rise - 0.02
        if under > low + 0.01:
            high_ = under - low + 0.05
            if towards[1] == "z":
                z = (z1 - deep * (k + 0.5)) if towards[0] == "-" else (z0 + deep * (k + 0.5))
                core, spot = (x1 - x0 - 0.03, high_, deep), ((x0 + x1) / 2, under - high_ / 2, z)
            else:
                x = (x1 - deep * (k + 0.5)) if towards[0] == "-" else (x0 + deep * (k + 0.5))
                core, spot = (deep, high_, z1 - z0 - 0.03), (x, under - high_ / 2, (z0 + z1) / 2)
            parts.append(block(core, 0, 0.42, "step", value - 0.06).move(spot))
        if towards[1] == "z":
            far, near = (z0, z1) if towards[0] == "-" else (z1, z0)
            s = 1 if near > far else -1
            a = near - s * deep * k
            lo, hi = sorted((far, a))
            width, at = x1 - x0, (x0 + x1) / 2
            stones = max(1, round(width / 1.15))
            cuts = np.linspace(x0, x1, stones + 1)
            if k % 2 and stones > 1:
                cuts[1:-1] += 0.3
            cuts[1:-1] += [r.uniform(-0.05, 0.05) for _ in cuts[1:-1]]
            for l, m in zip(cuts, cuts[1:]):
                body = block((m - l - 0.004, rise + 0.03, deep + 0.1), 0.02, 0.42, "step", value + r.uniform(-0.08, 0.08))
                parts.append(body.move(((l + m) / 2, top - (rise + 0.03) / 2, a - s * (deep / 2 + 0.04))))
        else:
            far, near = (x0, x1) if towards[0] == "-" else (x1, x0)
            s = 1 if near > far else -1
            a = near - s * deep * k
            stones = max(1, round((z1 - z0) / 1.15))
            cuts = np.linspace(z0, z1, stones + 1)
            cuts[1:-1] += [r.uniform(-0.12, 0.12) for _ in cuts[1:-1]]
            for l, m in zip(cuts, cuts[1:]):
                body = block((deep + 0.1, rise + 0.03, m - l - 0.004), 0.02, 0.42, "step", value + r.uniform(-0.08, 0.08))
                parts.append(body.move((a - s * (deep / 2 + 0.04), top - (rise + 0.03) / 2, (l + m) / 2)))
    return parts


def quay(a, b, out, low, high, value=0.5, seed=0, depth=0.5):
    """A retaining wall of dressed blocks from a to b, facing "out"."""
    a, b, out = (np.asarray(v, dtype=float) for v in (a, b, out))
    length = np.linalg.norm(b - a)
    way = (b - a) / length
    r = Random(300 + seed)
    rot = np.stack((np.array((way[0], 0, way[1])), (0, 1, 0), np.array((out[0], 0, out[1]))), 1)
    if np.linalg.det(rot) < 0:
        rot[:, 0] *= -1
        a, b = b, a
        way = -way
    n = max(1, round((high - low) / 0.44))
    h = (high - low) / n
    # Rubble behind the stones, or daylight comes through the joints.
    fill, mid = block((length - 0.04, high - low - 0.04, 0.24), 0, 1.5, "rock", 0.1), (a + b) / 2 - out * 0.24
    parts = [fill.move((mid[0], (low + high) / 2, mid[1]), rot)]
    for k in range(n):
        s = 0.0
        first = True
        while s < length - 1e-3:
            w = r.uniform(0.62, 1.12) * (0.55 if first and k % 2 else 1)
            first = False
            if length - s - w < 0.4:
                w = length - s
            # The lower courses stand out a little further.
            lean = 0.028 * (n - 1 - k) + r.uniform(-0.012, 0.012)
            tone = value + r.uniform(-0.16, 0.13) - 0.05 * (n - 1 - k) / n
            stone = block((w - 0.014, h - 0.014, depth), 0.03, 0.44, "rock", tone)
            mid = a + way * (s + w / 2) + out * (lean - depth / 2)
            parts.append(stone.move((mid[0], low + h * (k + 0.5), mid[1]), rot))
            s += w
    return parts


def parapet(a, b, y, high=0.36, wide=0.26, value=0.5, posts=True):
    """A low wall to sit on, with a rounded coping."""
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    length = np.linalg.norm(b - a)
    way = (b - a) / length
    rot = np.stack((np.array((way[0], 0, way[1])), (0, 1, 0), np.array((-way[1], 0, way[0]))), 1)
    parts = [block((length, high - 0.07, wide - 0.07), 0.012, 0.42, "wall", value).move((0, (high - 0.07) / 2, 0))]
    n = max(1, round(length / 1.05))
    for k in range(n):
        w = length / n
        cap = block((w - 0.007, 0.085, wide + 0.02), 0.03, 0.42, "border", value + 0.05 * ((k * 5) % 3 - 1))
        parts.append(cap.move((-length / 2 + w * (k + 0.5), high - 0.035, 0)))
    if posts:
        for s in (-1, 1):
            x = s * (length / 2 - 0.02)
            parts.append(block((0.3, high + 0.08, 0.32), 0.018, 0.42, "wall", value).move((x, (high + 0.08) / 2, 0)))
            parts.append(block((0.36, 0.08, 0.38), 0.025, 9, "border", value + 0.05).move((x, high + 0.11, 0)))
    mid = (a + b) / 2
    return join(parts).move((mid[0], y, mid[1]), rot)


def build(dims):
    squares = dims["squares"]
    parts = []

    def floor(x0, x1, z0, z1, y, value=0.5):
        w = 0.34
        # A dark bed under the joints.
        parts.append(slab(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, y - 0.09, 0.05, "border", 0.15, 1.5, 0.002))
        parts.append(slab(x0 + w, x1 - w, z0 + w, z1 - w, y, value=value))
        parts.extend(border(x0, x1, z0, z1, y, w, value))

    tones = [0.5, 0.53, 0.47, 0.5, 0.52, 0.48, 0.51]
    boxes = [s["box"] + [s["y"]] for s in squares]
    # The middle square gives up its back edge to the steps.
    floor(-3.3, 3.3, -1.05, 2.62, 1.9, tones[0])
    for i in (1, 2):
        floor(*boxes[i], tones[i])
    floor(-8.9, -3.86, -2.52, 2.62, 1.9, tones[3])
    floor(-7.9, -0.88, 3.18, 8.2, 0.9, tones[4])
    floor(*boxes[5], tones[5])
    floor(4.68, 9.3, 0.3, 7.8, 0.9, tones[6])
    parts.append(slab(3.86, 4.7, 0.3, 3.2, 0.888, paint="border", value=0.45))
    floor(6.02, 9.3, -2.6, 0.3, 0.9, tones[6])
    # The terrace behind, for the station and the tower, and the long podium.
    floor(-6.6, 2.7, -10.9, -8.2, 3.1, 0.49)
    parts.append(slab(-11.0, -8.88, -2.5, 8.1, 1.9, paint="border", value=0.47))
    parts += stairs(-8.9, -7.9, 3.2, 8.1, 0.9, 1.9, "-x", 0.5)
    # The passages under the arcades lie a hair lower than the squares.
    for x0, x1, y in ((-6.0, 6.0, 3.088),):
        parts.append(slab(x0, x1, -3.1, -2.5, y, paint="border", value=0.45))
    parts.append(slab(-8.9, 3.3, 2.6, 3.2, 1.888, paint="border", value=0.45))
    parts.append(slab(-3.88, -3.28, -1.05, 2.62, 1.888, paint="border", value=0.45))
    parts.append(slab(3.28, 3.88, -1.05, 2.62, 1.888, paint="border", value=0.45))
    for x0 in (-3.88, 3.28):
        parts.append(slab(x0, x0 + 0.6, -2.54, -1.05, 1.888, paint="border", value=0.45))
    parts.append(slab(-0.3, 0.3, -8.2, -3.08, 3.088, paint="border", value=0.45))
    parts.append(slab(-0.9, -0.3, 3.2, 8.2, 0.888, paint="border", value=0.45))
    parts.append(slab(4.1, 4.7, 3.18, 7.8, 0.888, paint="border", value=0.45))
    # Stairs.
    parts += stairs(-3.3, 3.3, -2.52, -1.05, 1.9, 3.1, "-z")
    parts += stairs(-6.2, -4.05, -2.52, -1.3, 1.9, 3.1, "-z", 0.52)
    parts += stairs(3.88, 6.02, -2.52, 0.3, 0.9, 3.1, "-z", 0.5)
    parts += stairs(-7.0, -4.0, 3.18, 4.42, 0.9, 1.9, "-z", 0.5)
    parts += stairs(-3.35, -1.35, 3.18, 4.42, 0.9, 1.9, "-z", 0.5)
    parts += stairs(-0.32, 1.45, 3.18, 4.42, 0.9, 1.9, "-z", 0.5)
    parts += stairs(3.86, 5.1, -0.1, 1.9, 0.9, 1.9, "-x", 0.5)
    put(by_hand(join(parts), 0.004, 0.8), "Floor")

    # Quays and retaining walls: from, to, facing, foot, top.
    walls = [
        ((-7.0, 8.2), (4.12, 8.2), (0, 1), SEA, 0.9),
        ((4.12, 7.8), (9.3, 7.8), (0, 1), SEA, 0.9),
        ((4.12, 7.8), (4.12, 8.2), (1, 0), SEA, 0.9),
        ((9.3, -2.6), (9.3, 7.8), (1, 0), SEA, 0.9),
        ((6.02, -2.6), (9.3, -2.6), (0, -1), SEA, 0.9),
        ((6.02, -8.2), (6.02, -2.5), (1, 0), SEA, 3.1),
        ((-7.9, 8.2), (-7.0, 8.2), (0, 1), SEA, 0.9),
        ((-11.0, 8.1), (-7.9, 8.1), (0, 1), SEA, 0.9),
        ((-11.0, 8.1), (-8.9, 8.1), (0, 1), 0.8, 1.9),
        ((-11.0, -2.5), (-11.0, 8.1), (-1, 0), SEA, 1.9),
        ((-11.0, -2.5), (-6.0, -2.5), (0, -1), SEA, 1.9),
        ((-8.9, 3.18), (-7.0, 3.18), (0, 1), 0.8, 1.9),
        ((2.7, -8.2), (6.02, -8.2), (0, -1), SEA, 3.1),
        ((-6.6, -10.9), (2.7, -10.9), (0, -1), SEA, 3.1),
        ((-6.6, -10.9), (-6.6, -8.2), (-1, 0), SEA, 3.1),
        ((2.7, -10.9), (2.7, -8.2), (1, 0), SEA, 3.1),
        ((-6.6, -8.2), (-6.0, -8.2), (0, 1), SEA, 3.1),
        ((-6.0, -8.2), (-6.0, -2.5), (-1, 0), SEA, 3.1),
        # Inside the town, where one square stands above the next.
        ((-6.0, -2.52), (-3.2, -2.52), (0, 1), 1.8, 3.1),
        ((3.3, 3.18), (-7.0, 3.18), (0, 1), 0.8, 1.9),
        ((3.86, 3.18), (3.86, -2.5), (1, 0), 0.8, 1.9),
        ((3.3, 3.18), (3.86, 3.18), (0, 1), 0.8, 1.9),
        ((3.2, -2.52), (3.94, -2.52), (0, 1), 1.8, 3.1),
    ]
    stones = []
    for i, (a, b, out, low, high) in enumerate(walls):
        stones += quay(a, b, out, low, high - 0.06, 0.5, i)
    # A strip of floor closes the gap above the wall between two squares.
    put(by_hand(join(stones), 0.012, 0.5), "Rock")

    low = []
    low.append(parapet((1.62, 2.9), (3.36, 2.9), 1.9))
    low.append(parapet((9.12, 0.4), (9.12, 7.7), 0.9, 0.32))
    low.append(parapet((2.52, -10.7), (2.52, -8.3), 3.1, 0.32))
    low.append(parapet((-6.42, -10.7), (-6.42, -8.1), 3.1, 0.32))
    low.append(parapet((5.86, -8.0), (5.86, -3.25), 3.1, 0.34))
    low.append(parapet((-8.75, 2.96), (-7.2, 2.96), 1.9, 0.32, posts=False))
    low.append(parapet((3.58, 2.2), (3.58, 2.9), 1.9, 0.36, posts=False))
    put(by_hand(join(low), 0.006, 0.8), "Stone")
