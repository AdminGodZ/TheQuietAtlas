"""The red tower. Its arcades are drawn flat and then rolled around it."""

import numpy as np
from math import cos, pi, sin, tau
from gates import BAND, cornice
from mason import *

BASE = 3.1


def roll(shape, r):
    """Wrap a wall around a drum. X becomes the way around, Z the radius."""

    def bent(p):
        a = p[:, 0] / r
        return np.column_stack(((r + p[:, 2]) * np.sin(a), p[:, 1], (r + p[:, 2]) * np.cos(a)))

    return shape.bend(bent)


def girdle(r, y, out, high, n=72, paint="course", value=0.55, dip=0.03):
    """A cornice that runs all the way round."""
    line = [(r - 0.06, 0)] + [(r + a, b) for a, b in cornice(out, high)] + [(r - 0.3, high + dip)]
    return lathe(line, n, paint, value).move((0, y, 0))


def ring_of_arches(r, count, half, spring, top, depth, paint, value=0.5, band="course", foot=0.0):
    round_ = tau * r
    pitch = round_ / count
    parts = []
    for k in range(count):
        c = (k + 0.5) * pitch - round_ / 2
        line = [(c - pitch / 2, foot)] + [tuple(p) for p in arch(c, half, spring, foot, 14)]
        line += [(c + pitch / 2, foot), (c + pitch / 2, top), (c - pitch / 2, top)]
        w = prism([split(line, 0.14)], depth, 0.012, 0.16, paint, value, back=False)
        # The joints between two bays stay invisible.
        parts.append(w)
        curve = arch(c, half + 0.005, spring, n=16)[1:-1]
        narrow = [(a * 0.62, b * 0.62) for a, b in BAND]
        parts.append(moulding(curve, narrow, False, band, value + 0.08, 9).move((0, 0, depth / 2)))
        parts.append(
            block((pitch - 2 * half + 0.03, 0.05, depth + 0.05), 0.01, 0.12, band, value + 0.08).move(
                (c + pitch / 2, spring - 0.03, 0)
            )
        )
        parts.append(
            block((pitch - 2 * half + 0.03, 0.1, depth + 0.05), 0.012, 0.12, band, value).move((c + pitch / 2, foot + 0.05, 0))
        )
    whole = join(parts)
    return roll(whole, r)


def pennant(x, z, y, long, turn_, seed):
    pole = [tube([(x, y, z), (x, y + 1.25, z)], [0.022, 0.013], 8, "iron", 0.6), ball(0.035, 12, 8, "gold").move((x, y + 1.27, z))]
    m = 14
    p = np.zeros((m + 1, 5, 3))
    for i in range(m + 1):
        t = i / m
        wave = 0.07 * sin(5.6 * t + seed) * t ** 0.7
        for j in range(5):
            v = (j / 4 - 0.5) * (0.34 * (1 - t) + 0.015)
            p[i, j] = (long * t, v - 0.05 * t * t, wave + 0.02 * v)
    n = np.zeros_like(p)
    du, dv = np.gradient(p, axis=0), np.gradient(p, axis=1)
    n = unit(np.cross(du, dv))
    cloth = grid(p, n, "flag", 0.5).move((x + 0.015, y + 1.05, z), None)
    # The wind needs to know how far it is to the pole.
    cloth.v = np.repeat(np.linspace(0.3, 0.8, m + 1), 5)
    rot = turn((0, 1, 0), turn_)
    cloth.move((-x, 0, -z)).move((x, 0, z), rot)
    return pole, cloth


def build(dims):
    at = np.array(dims["tower"], dtype=float)
    r = 1.12
    parts, bricks = [], []
    # Foot: three round steps of stone, then a battered drum.
    for k, (a, h) in enumerate(((r + 0.62, 0.16), (r + 0.42, 0.16), (r + 0.24, 0.2))):
        y = sum((0.16, 0.16, 0.2)[:k])
        parts.append(lathe([(a - 0.02, 0), (a, 0.02), (a, h - 0.025), (a - 0.025, h), (r - 0.3, h)], 56, "step", 0.5).move((0, y, 0)))
    y0 = 0.52
    bricks.append(lathe([(r - 0.08, y0), (r - 0.09, 3.05)], 64, "brick", 0.36))
    low = ring_of_arches(r, 8, 0.25, 1.58, 2.2, 0.16, "brick", 0.52)
    bricks.append(low.move((0, y0, 0)))
    parts.append(girdle(r + 0.08, y0 + 2.2, 0.16, 0.2))
    # Corbels carry the walk.
    for k in range(24):
        a = tau * k / 24
        c = block((0.08, 0.15, 0.2), 0.012, 9, "course", 0.5).move((0, 0, r + 0.17))
        parts.append(c.move((0, y0 + 2.12, 0), turn((0, 1, 0), a)))
    y1 = y0 + 2.42
    # A loggia of white columns around a dark core.
    parts.append(lathe([(r + 0.2, 0), (r + 0.2, 0.05), (r + 0.17, 0.07), (0.6, 0.07)], 64, "border", 0.5).move((0, y1, 0)))
    bricks.append(lathe([(0.66, y1), (0.66, y1 + 2.0)], 40, "brick", 0.24))
    n = 10
    for k in range(n):
        a = tau * (k + 0.5) / n
        x, z = (r - 0.06) * sin(a), (r - 0.06) * cos(a)
        col = lathe(
            [
                (0.115, 0),
                (0.115, 0.04),
                (0.09, 0.055),
                (0.1, 0.08),
                (0.08, 0.1),
                (0.074, 0.5),
                (0.064, 1.02),
                (0.075, 1.03),
                (0.075, 1.05),
                (0.066, 1.06),
                (0.1, 1.11),
                (0.115, 1.12),
                (0.115, 1.17),
                (0, 1.17),
            ],
            18,
            "course",
            0.62,
        )
        parts.append(col.move((x, y1 + 0.07, z)))
    crown = ring_of_arches(r - 0.06, n, 0.235, 0.0, 0.42, 0.18, "wall", 0.55, "course", -0.001)
    parts.append(crown.move((0, y1 + 1.24, 0)))
    inner = ring_of_arches(r - 0.06, n, 0.235, 0.0, 0.42, 0.18, "wall", 0.4, "wall", -0.001)
    parts.append(lathe([(0.6, 0.38), (r - 0.05, 0.4)][::-1], 48, "soffit", 0.4).move((0, y1 + 1.24, 0)))
    y2 = y1 + 1.66
    parts.append(girdle(r + 0.02, y2, 0.17, 0.19))
    # The upper drum with its lit windows.
    r3 = 0.8
    y3 = y2 + 0.2
    parts.append(lathe([(r3 + 0.12, 0), (r3 + 0.12, 0.06), (r3 + 0.05, 0.09), (r3, 0.09)], 48, "course", 0.5).move((0, y3, 0)))
    bricks.append(lathe([(r3 - 0.07, y3), (r3 - 0.07, y3 + 1.1)], 40, "pane", 0.5))
    bricks.append(ring_of_arches(r3, 8, 0.14, 0.6, 1.06, 0.14, "brick", 0.52).move((0, y3 + 0.07, 0)))
    y4 = y3 + 1.13
    parts.append(girdle(r3 + 0.05, y4, 0.16, 0.18, 56))
    # Merlons, and a low cap of tiles behind them.
    for k in range(10):
        a = tau * k / 10
        m = prism([np.array([(-0.13, 0), (0.13, 0), (0.13, 0.26), (0.0, 0.19), (-0.13, 0.26)])], 0.13, 0.012, 9, "brick", 0.55)
        bricks.append(m.move((0, 0, r3 + 0.06)).move((0, y4 + 0.2, 0), turn((0, 1, 0), a)))
    tiles = lathe([(r3 - 0.04, 0.0), (0.42, 0.24), (0.08, 0.42), (0.0, 0.44)], 48, "tile", 0.5, wave=lambda a, y: 1 + 0.02 * np.cos(a * 24))
    parts.append(tiles.move((0, y4 + 0.2, 0)))
    parts.append(ball(0.09, 18, 12, "gold").move((0, y4 + 0.7, 0)))
    put(by_hand(join(parts), 0.005, 0.6).move(at), "Stone")
    put(by_hand(join(bricks), 0.005, 0.6).move(at), "Brick")
    flags = []
    for k, (a, long) in enumerate(((0.6, 1.25), (2.7, 1.1), (4.7, 1.15))):
        x, z = (r3 - 0.02) * sin(a), (r3 - 0.02) * cos(a)
        pole, cloth = pennant(x, z, y4 + 0.12, long, -0.25 + 0.1 * k, k * 1.7)
        flags.append(cloth.move(at))
        put(join(pole).move(at), "Fine")
    put(flags, "Fine", node="Flags")


def top(dims):
    return dims["tower"][1] + 8
