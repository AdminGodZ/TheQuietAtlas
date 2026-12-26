"""One fountain, five states: it runs, it is dry, it overflows, it is frozen,
and at night it shines."""

import numpy as np
from math import cos, pi, sin, tau
from gates import cornice
from mason import *
from sculpt import curve

MORNING, NOON, STORM, WINTER, NIGHT = (1 << i for i in range(5))


def octagon(r, n=8, off=0.5):
    return np.array([(r * cos(tau * (k + off) / n), r * sin(tau * (k + off) / n)) for k in range(n)])


def basin(parts):
    # An eight-sided basin with panels, a rounded lip and a step around it.
    parts.append(ground(prism([split(octagon(1.32), 0.4)], 0.13, 0.02, 0.35, "step", 0.5), 0.065))
    outer, inner = octagon(1.08), octagon(0.92)[::-1]
    parts.append(ground(prism([split(outer, 0.3), split(inner, 0.3)], 0.42, 0.02, 0.3, "wall", 0.52), 0.34))
    parts.append(ground(prism([split(octagon(1.0), 0.3)], 0.1, 0.01, 0.22, "soffit", 0.35), 0.19))
    lip = [(0, 0), (0.03, 0.0), (0.075, 0.035), (0.09, 0.07), (0.07, 0.105), (0.02, 0.115), (-0.13, 0.115), (-0.19, 0.1), (-0.21, 0.06), (-0.2, 0.0)]
    ring = moulding(octagon(1.08), lip, True, "trim", 0.6, 0.3)
    parts.append(ground(ring, 0.53))
    foot = moulding(octagon(1.08), [(0, 0), (0.05, 0), (0.05, 0.05), (0.02, 0.08), (0, 0.09)], True, "trim", 0.5, 0.3)
    parts.append(ground(foot, 0.13))
    for k in range(8):
        a = tau * k / 8
        d = 1.08 * cos(pi / 8)
        frame = moulding([(0.29, -0.11), (0.29, 0.11), (-0.29, 0.11), (-0.29, -0.11)], [(0, 0), (0, 0.012), (0.016, 0.018), (0.03, 0)], True, "trim", 0.5, 9)
        parts.append(frame.move((0, 0.345, d)).move((0, 0, 0), turn((0, 1, 0), a)))
        boss = lathe([(0.075, 0), (0.07, 0.012), (0.045, 0.014), (0.03, 0.03), (0, 0.034)], 16, "trim", 0.55)
        parts.append(boss.move((0, 0, 0), turn((1, 0, 0), pi / 2)).move((0, 0.345, d)).move((0, 0, 0), turn((0, 1, 0), a)))


def pillar(parts):
    def turned(line, count, n=48):
        """A soft profile drawn through a few points."""
        soft = curve([(r, y, 0) for r, y in line], count)[:, :2]
        return lathe([tuple(q) for q in soft], n, "trim", 0.55, smooth=2)

    parts.append(lathe([(0.31, 0.2), (0.31, 0.27), (0.295, 0.285), (0.25, 0.29)], 48, "trim", 0.5))
    parts.append(turned([(0.25, 0.29), (0.262, 0.33), (0.24, 0.375), (0.19, 0.39)], 9))
    parts.append(turned([(0.17, 0.39), (0.125, 0.44), (0.11, 0.5), (0.14, 0.6), (0.172, 0.69), (0.165, 0.78), (0.12, 0.88), (0.085, 0.97), (0.082, 1.02)], 26))
    parts.append(turned([(0.09, 1.015), (0.118, 1.035), (0.118, 1.06), (0.09, 1.08)], 8))
    parts.append(turned([(0.085, 1.07), (0.12, 1.1), (0.17, 1.12)], 6))

    # The upper bowl is a shell with sixteen flutes.
    def flute(a, y):
        return 1 + 0.035 * np.cos(a * 16) * min(1, max(0, (y - 1.1) / 0.12))

    parts.append(lathe([(0.12, 1.1), (0.26, 1.13), (0.42, 1.2), (0.54, 1.3), (0.58, 1.35), (0.565, 1.375)], 128, "trim", 0.6, wave=flute))
    parts.append(lathe([(0.565, 1.375), (0.52, 1.345), (0.4, 1.27), (0.2, 1.22), (0, 1.21)], 128, "soffit", 0.45, wave=flute))
    parts.append(turned([(0.12, 1.18), (0.075, 1.27), (0.058, 1.4), (0.08, 1.47), (0.098, 1.5), (0.05, 1.53)], 16, 32))
    # A pine cone of stone on top.
    cone = ball((0.115, 0.17, 0.115), 24, 16, "trim", 0.6)
    d = np.cos(np.arctan2(cone.p[:, 0], cone.p[:, 2]) * 8 + cone.p[:, 1] * 40) * np.cos(np.arctan2(cone.p[:, 0], cone.p[:, 2]) * 8 - cone.p[:, 1] * 40)
    cone.p *= (1 + 0.07 * d)[:, None]
    parts.append(cone.move((0, 1.68, 0)))


def threads(r0, r1, y0, y1, n, thick, paint, value, seed=0, up=0.12):
    """Water falling from a lip, in separate cords that thin out."""
    r = Random(seed)
    parts = []
    for k in range(n):
        a = tau * (k + r.uniform(-0.3, 0.3)) / n
        t = np.linspace(0, 1, 11)
        out = r0 + (r1 - r0) * t
        y = y0 + up * 4 * t * (1 - t) + (y1 - y0) * t**2
        path = np.stack((out * sin(a), y, out * cos(a)), 1)
        w = thick * r.uniform(0.7, 1.25)
        parts.append(tube(path, w * (1 - 0.35 * t + 0.12 * np.sin(t * 9 + k)), 7, paint, value))
    return parts


def build(dims):
    at = np.array(dims["fountain"], dtype=float)
    stone = []
    basin(stone)
    pillar(stone)
    put(by_hand(join(stone), 0.004, 0.5).move(at), "Stone")

    def level(r, y):
        return ground(prism([split(octagon(r), 0.2)], 0.01, 0.002, 0.16, "water", 0.5, back=False), y)

    bowl = lathe([(0, 1.35), (0.5, 1.35)][::-1], 40, "water", 0.5)
    run = MORNING | NIGHT
    put(join([level(0.93, 0.53), bowl]).move(at), "Water", MORNING | NIGHT | STORM)
    falls = threads(0.565, 0.74, 1.37, 0.53, 16, 0.013, "water", 0.6, 1, 0.03)
    falls += threads(0.02, 0.36, 1.86, 1.36, 8, 0.012, "water", 0.65, 2, 0.16)
    put(join(falls).move(at), "Water", run)
    # In the storm it runs over on all sides.
    flood = threads(0.565, 0.86, 1.37, 0.53, 34, 0.021, "water", 0.6, 3, 0.05)
    flood += threads(0.02, 0.5, 1.86, 1.36, 14, 0.02, "water", 0.65, 4, 0.3)
    sheet_ = moulding(octagon(1.16), [(0.0, -0.43), (0.022, -0.3), (0.018, -0.1), (0.0, 0.02), (-0.1, 0.03)], True, "water", 0.5, 0.12)
    p = sheet_.p
    p[:, :2] *= (1 + 0.012 * np.sin(np.arctan2(p[:, 0], p[:, 1]) * 41 + p[:, 2] * 9))[:, None]
    flood.append(ground(sheet_, 0.64))
    put(join(flood).move(at), "Water", STORM)
    # Frozen: thick cords, a cap of ice, icicles along the bowl.
    ice = threads(0.565, 0.7, 1.37, 0.55, 22, 0.034, "ice", 0.55, 5, 0.02)
    ice += threads(0.03, 0.3, 1.84, 1.38, 9, 0.032, "ice", 0.6, 6, 0.1)
    r = Random(8)
    for k in range(30):
        a = tau * (k + r.uniform(-0.3, 0.3)) / 30
        long = r.uniform(0.12, 0.34)
        x, z = 0.575 * sin(a), 0.575 * cos(a)
        ice.append(tube([(x, 1.375, z), (x * 1.01, 1.375 - long * 0.5, z * 1.01), (x * 1.01, 1.375 - long, z * 1.01)], [0.021, 0.013, 0.002], 7, "ice", 0.6))
    ice.append(level(0.93, 0.56).move())
    for s in ice[-1:]:
        s.c[:] = paints["ice"]
    put(join(ice).move(at), "Water", WINTER)
    caps = lathe([(0.6, 1.375), (0.585, 1.42), (0.5, 1.45), (0.2, 1.5), (0.09, 1.52)], 40, "snow", 0.6)
    top = ball((0.14, 0.09, 0.14), 20, 10, "snow", 0.6).move((0, 1.84, 0))
    rim_ = ground(moulding(octagon(1.0), [(-0.13, -0.01), (0.17, -0.01), (0.15, 0.05), (0.06, 0.085), (-0.05, 0.08), (-0.12, 0.04)], True, "snow", 0.6, 0.15), 0.645)
    put(by_hand(join([caps, top, rim_]), 0.03, 0.25).move(at), "Fine", WINTER)
    # At noon somebody left a leaf and a lemon in the empty bowl.
    lemon = ball((0.055, 0.05, 0.05), 18, 12, "fruit", 0.6)
    put(lemon.move((0.62, 0.29, 0.35)).move(at), "Fine", NOON)
