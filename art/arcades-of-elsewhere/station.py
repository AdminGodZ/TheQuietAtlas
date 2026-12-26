"""A station where nobody arrives: a clock without hands, a viaduct that ends
over the sea, and a small train with a long white plume."""

import numpy as np
from math import cos, pi, sin, tau
from gates import around, cornice, wall
from mason import *
from palace import door, tiles, window


def clock(r):
    """A face with twelve strokes and nothing to point at them."""
    parts = [
        lathe([(0, 0.0), (r * 0.98, 0.0)][::-1], 48, "dial", 0.5).move((0, 0, 0.03), turn((1, 0, 0), pi / 2)),
    ]
    rim_ = lathe([(r * 0.97, 0.0), (r * 0.99, 0.05), (r * 1.05, 0.075), (r * 1.13, 0.06), (r * 1.17, 0.0)][::-1], 48, "trim", 0.6)
    parts.append(rim_.move((0, 0, 0), turn((1, 0, 0), pi / 2)))
    for k in range(12):
        a = tau * k / 12
        long = 0.2 if k % 3 == 0 else 0.13
        bar = block((r * (0.075 if k % 3 == 0 else 0.05), r * long, 0.008), 0.002, 9, "iron", 0.3)
        parts.append(bar.move((0, r * 0.8, 0.036)).move((0, 0, 0), turn((0, 0, 1), -a)))
    parts.append(ball((r * 0.06, r * 0.06, 0.02), 14, 8, "brass").move((0, 0, 0.035)))
    return join(parts)


def wheel(r, spokes, wide=0.035, paint="crimson"):
    parts = [
        lathe([(r * 0.84, -wide / 2), (r, -wide / 2), (r, wide / 2 - 0.006), (r * 1.06, wide / 2 - 0.006), (r * 1.06, wide / 2 + 0.006), (r * 0.84, wide / 2)], 26, paint, 0.5),
        lathe([(0, -wide * 0.7), (r * 0.2, -wide * 0.7), (r * 0.2, wide * 0.7), (0, wide * 0.7)], 14, paint, 0.6),
    ]
    for k in range(spokes):
        a = tau * k / spokes
        parts.append(tube([(0, 0, 0), (r * 0.88 * sin(a), 0, r * 0.88 * cos(a))], r * 0.05, 5, paint, 0.5, caps=False))
    return join(parts).move((0, 0, 0), turn((1, 0, 0), pi / 2))


def engine():
    """A little tank engine, facing +X, standing on rails at zero."""
    p = []
    along = turn((0, 0, 1), -pi / 2)
    p.append(block((1.12, 0.07, 0.34), 0.01, 9, "crimson", 0.45).move((0, 0.2, 0)))
    boiler = [(0.0, 0), (0.135, 0), (0.14, 0.01), (0.14, 0.52), (0.146, 0.52), (0.146, 0.55), (0.14, 0.55), (0.14, 0.72), (0.12, 0.735), (0.0, 0.745)]
    p.append(lathe(boiler, 28, "engine", 0.5).move((-0.2, 0.39, 0), along))
    for x in (-0.08, 0.12, 0.32):
        p.append(lathe([(0.142, 0), (0.147, 0.004), (0.147, 0.02), (0.142, 0.024)], 28, "brass", 0.5).move((x, 0.39, 0), along))
    p.append(lathe([(0.05, 0), (0.045, 0.02), (0.042, 0.17), (0.055, 0.2), (0.075, 0.25), (0.075, 0.265), (0.05, 0.27)], 20, "engine", 0.4).move((0.4, 0.5, 0)))
    p.append(lathe([(0.055, 0), (0.05, 0.02), (0.05, 0.05), (0.032, 0.085), (0.0, 0.095)], 18, "brass", 0.5).move((0.13, 0.52, 0)))
    p.append(lathe([(0.03, 0), (0.028, 0.06), (0.034, 0.07), (0.0, 0.09)], 14, "brass", 0.5).move((-0.04, 0.52, 0)))
    for s in (-1, 1):
        p.append(block((0.44, 0.17, 0.07), 0.014, 9, "crimson", 0.55).move((0.0, 0.32, s * 0.165)))
        p.append(block((0.03, 0.42, 0.018), 0.004, 9, "crimson", 0.5).move((-0.22, 0.44, s * 0.17)))
        p.append(block((0.03, 0.42, 0.018), 0.004, 9, "crimson", 0.5).move((-0.52, 0.44, s * 0.17)))
        p.append(block((0.33, 0.16, 0.018), 0.004, 9, "crimson", 0.5).move((-0.37, 0.31, s * 0.17)))
        for x in (0.28, 0.02, -0.24):
            p.append(wheel(0.115, 9).move((x, 0.115, s * 0.15)))
        p.append(tube([(0.28, 0.1, s * 0.19), (-0.24, 0.1, s * 0.19)], 0.012, 6, "iron", 0.8))
        p.append(lathe([(0.035, 0), (0.035, 0.05)], 14, "iron", 0.5).move((0.565, 0.2, s * 0.11), along))
        p.append(block((0.17, 0.09, 0.08), 0.02, 9, "engine", 0.5).move((0.42, 0.16, s * 0.18)))
    p.append(block((0.42, 0.03, 0.42), 0.012, 9, "engine", 0.5).move((-0.37, 0.665, 0)))
    p.append(block((0.02, 0.3, 0.32), 0.004, 9, "crimson", 0.5).move((-0.22, 0.44, 0)))
    p.append(lathe([(0.04, 0), (0.045, 0.01), (0.045, 0.04), (0.035, 0.05), (0, 0.05)], 16, "brass", 0.7).move((0.54, 0.42, 0), along))
    return join(p)


def carriage(k):
    p = []
    p.append(block((0.98, 0.06, 0.34), 0.01, 9, "engine", 0.5).move((0, 0.19, 0)))
    p.append(block((0.94, 0.3, 0.36), 0.02, 9, "carriage", 0.5).move((0, 0.37, 0)))
    p.append(block((0.95, 0.028, 0.372), 0.006, 9, "brass", 0.5).move((0, 0.36, 0)))
    for s in (-1, 1):
        for i in range(5):
            x = -0.36 + 0.18 * i
            p.append(block((0.12, 0.12, 0.012), 0.004, 9, "pane", 0.5).move((x, 0.445, s * 0.18)))
            p.append(
                moulding([(0.06, -0.06), (0.06, 0.06), (-0.06, 0.06), (-0.06, -0.06)], [(0, 0), (0, 0.012), (0.014, 0.012), (0.014, 0)], True, "carriage", 0.75, 9)
                .move((x, 0.445, 0.18) if s > 0 else (x, 0.445, -0.18), None if s > 0 else turn((0, 1, 0), pi))
            )
        for x in (0.3, -0.3):
            p.append(wheel(0.075, 7, 0.03, "engine").move((x, 0.075, s * 0.15)))
    roof = [(-0.215, 0), (0.215, 0)] + [(0.215 * cos(t), 0.012 + 0.09 * sin(t)) for t in np.linspace(0, pi, 13)]
    p.append(prism([np.array(roof)], 1.02, 0.008, 9, "engine", 0.62).move((0, 0.52, 0), turn((0, 1, 0), pi / 2)))
    p.append(tube([(-0.56, 0.19, 0), (0.56, 0.19, 0)], 0.012, 6, "iron", 0.5))
    return join(p)


def plume(seed=3):
    """Steam that hangs in the air like something carved. It leans back from the funnel."""
    r = Random(seed)
    parts = []
    n = 30
    for k in range(n):
        t = k / (n - 1)
        size = 0.055 + 0.3 * t**0.72 * (1 - 0.55 * max(0, t - 0.7) / 0.3)
        at = (-2.9 * t**1.15 + r.uniform(-1, 1) * 0.06 * (1 + t), 0.05 + 0.95 * t**0.62 + r.uniform(-1, 1) * 0.1 * t, r.uniform(-1, 1) * 0.16 * t)
        b = ball((size, size * 0.84, size * 0.9), 18, 12, "plume", 0.55)
        d = noise(b.p + k * 3.1, 0.62 * size, 11)[:, None]
        b.p = b.p * (1 + 0.16 * d)
        parts.append(b.move(at))
    return join(parts)


def build(dims):
    x0, x1, z, y = dims["station"]
    length, deep, high = x1 - x0, 1.9, 2.72
    parts, roof = [], []
    centres = [-1.5, 0, 1.5]
    front = wall(-length / 2, length / 2, centres, 0.42, 1.36, high, 0.3, value=0.5)
    for p in front:
        p.move((0, 0, deep / 2 - 0.15))
    parts += front
    back = prism([split([(-length / 2, 0), (length / 2, 0), (length / 2, high), (-length / 2, high)], 0.4)], 0.2, 0.012, 0.4, "wall", 0.45)
    parts.append(back.move((0, 0, -deep / 2 + 0.1)))
    inner = prism([split([(-length / 2, 0), (length / 2, 0), (length / 2, high), (-length / 2, high)], 0.4)], 0.1, 0.012, 0.4, "soffit", 0.36)
    parts.append(inner.move((0, 0, deep / 2 - 0.95)))
    for c in centres:
        parts.append(door(0.6, 1.42).move((c, 0.04, deep / 2 - 0.88)))
    for s in (-1, 1):
        side = prism([split([(-deep / 2, 0), (deep / 2, 0), (deep / 2, high), (-deep / 2, high)], 0.4)], 0.24, 0.02, 0.4, "wall", 0.5)
        parts.append(side.move((0, 0, 0), turn((0, 1, 0), pi / 2)).move((s * (length / 2 - 0.12), 0, 0)))
        parts.append(window(0.36, 0.7).move((0, 1.1, 0), turn((0, 1, 0), s * pi / 2)).move((s * length / 2, 0, 0.1)))
    parts.append(block((length + 0.1, 0.1, deep + 0.1), 0.02, 0.4, "border", 0.5).move((0, 0.02, 0)))
    parts.append(around(-length / 2, length / 2, deep, high, cornice(0.17, 0.2), "trim", 0.56))
    t = tiles(length + 0.2, deep / 2 + 0.12, 0.36, 0.5, 8)
    roof.append(t.move((0, high + 0.52, 0)))
    b = tiles(length + 0.2, deep / 2 + 0.12, 0.36, 0.5, 9).move((0, 0, 0), turn((0, 1, 0), pi))
    roof.append(b.move((0, high + 0.52, 0)))
    for s in (-1, 1):
        gable = prism([np.array([(-deep / 2, 0), (deep / 2, 0), (0, 0.36)])], 0.2, 0.01, 0.4, "wall", 0.5)
        parts.append(gable.move((0, 0, 0), turn((0, 1, 0), pi / 2)).move((s * (length / 2 - 0.12), high + 0.18, 0)))
    # The clock stands above the middle of the roof in a house of its own.
    w, h = 1.36, 1.62
    house = [(-w / 2, 0), (w / 2, 0), (w / 2, h - 0.34)] + [(w / 2 * cos(a), h - 0.34 + 0.34 * sin(a)) for a in np.linspace(0, pi, 15)[1:-1]] + [(-w / 2, h - 0.34)]
    front_z = deep / 2 - 0.3
    parts.append(prism([split(np.array(house), 0.3)], 0.62, 0.02, 0.3, "wall", 0.56).move((0, high + 0.12, front_z - 0.12)))
    arc = [(w / 2 * cos(a), h - 0.34 + 0.34 * sin(a)) for a in np.linspace(0, pi, 21)]
    lip = [(0, -0.33), (0.05, -0.33), (0.09, -0.28), (0.09, 0.36), (0.05, 0.39), (0, 0.39)]
    parts.append(moulding(np.array(arc), lip, False, "trim", 0.6).move((0, high + 0.12, front_z - 0.12)))
    for s in (-1, 1):
        parts.append(block((0.16, 0.07, 0.76), 0.02, 9, "trim", 0.6).move((s * (w / 2 + 0.02), high + 0.12 + h - 0.36, front_z - 0.1)))
        scroll = [(0, 0), (0.62, 0), (0.5, 0.08), (0.3, 0.16), (0.16, 0.4), (0.1, 0.74), (0, 0.9)]
        wing = prism([split(np.array([(a, b) for a, b in scroll]), 0.2)], 0.24, 0.02, 0.3, "wall", 0.5)
        if s < 0:
            wing.mirror(0)
        parts.append(wing.move((s * (w / 2 - 0.02), high + 0.16, front_z)))
    parts.append(clock(0.48).move((0, high + 0.12 + 0.78, front_z + 0.19)))
    parts.append(ball(0.09, 18, 12, "gold").move((0, high + h + 0.2, front_z - 0.12)))
    at = ((x0 + x1) / 2, y, z)
    put(by_hand(join(parts), 0.005, 0.9).move(at), "Stone")
    put(by_hand(join(roof), 0.007, 0.6).move(at), "Tile")

    # The viaduct: piers in the sea, one arch after another, and then nothing.
    vx0, vx1, vz, deck = dims["viaduct"]
    bays, pitch = round((vx1 - vx0) / 1.9), 1.9
    vx1 = vx0 + bays * pitch
    mid = (vx0 + vx1) / 2
    rise = deck + 0.7
    line = [(vx0 - mid, 0)]
    for k in range(bays):
        c = vx0 - mid + pitch * (k + 0.5)
        line += [tuple(q) for q in arch(c, 0.64, rise - 1.28, 0, 16)]
    line += [(vx1 - mid, 0), (vx1 - mid, rise), (vx0 - mid, rise)]
    v = [prism([split(np.array(line), 0.5)], 0.86, 0.02, 0.5, "brick", 0.5)]
    for k in range(bays):
        c = vx0 - mid + pitch * (k + 0.5)
        for s in (1, -1):
            ring = moulding(arch(c, 0.65, rise - 1.28, n=18)[1:-1], [(0, 0), (0, 0.04), (-0.12, 0.04), (-0.14, 0)], False, "course", 0.45, 9)
            ring.move((0, 0, 0.43))
            v.append(ring if s > 0 else ring.mirror(2))
    for k in range(bays + 1):
        c = vx0 - mid + pitch * k
        v.append(block((0.52, 0.1, 0.98), 0.02, 9, "course", 0.45).move((c, rise - 1.3, 0)))
        v.append(block((0.5, 0.9, 1.06), 0.03, 9, "rock", 0.4).move((c, 0.45, 0)))
    v.append(around(vx0 - mid, vx1 - mid, 0.86, rise - 0.02, cornice(0.12, 0.13), "course", 0.5))
    for s in (-1, 1):
        n = int((vx1 - vx0) / 0.95)
        for k in range(n):
            w = (vx1 - vx0) / n
            v.append(block((w - 0.01, 0.16, 0.13), 0.02, 9, "course", 0.45 + 0.06 * ((k * 3) % 4 - 1.5)).move((vx0 - mid + w * (k + 0.5), rise + 0.17, s * 0.45)))
    v.append(block((vx1 - vx0 - 0.02, 0.06, 0.8), 0.01, 0.6, "earth", 0.4).move((0, rise + 0.11, 0)))
    r = Random(4)
    n = int((vx1 - vx0) / 0.2)
    for k in range(n):
        v.append(block((0.075, 0.035, 0.5), 0.008, 9, "wood", r.uniform(0.3, 0.6)).move((vx0 - mid + 0.1 + 0.2 * k, rise + 0.155, 0), turn((0, 1, 0), r.uniform(-0.03, 0.03))))
    for s in (-1, 1):
        # One rail reaches a little further than the last arch.
        out = 0.55 if s > 0 else 0.3
        v.append(block((vx1 - vx0 + out, 0.035, 0.028), 0.006, 9, "iron", 0.75).move((out / 2, rise + 0.19, s * 0.15)))
    # The last arch has broken off.
    for k in range(9):
        q = block((r.uniform(0.12, 0.3), r.uniform(0.09, 0.14), r.uniform(0.18, 0.4)), 0.012, 9, "brick", r.uniform(0.35, 0.6))
        q.move((vx1 - mid + r.uniform(0.0, 0.1), rise - 0.2 - k * 0.24, r.uniform(-0.28, 0.28)))
        v.append(q)
    put(by_hand(join(v), 0.006, 0.6).move((mid, -0.7, vz)), "Course")
    base = -0.7 + rise + 0.205
    train = [engine().move((0, 0, 0))]
    for k in range(3):
        train.append(carriage(k).move((-1.14 - 1.08 * k, 0, 0)))
    tx = dims["train"]
    put(join(train).move((tx, base, vz)), "Fine", node="Train")
    put(plume().move((tx + 0.4, base + 0.78, vz)), "Plume", node="Train")
