"""Trees in tubs, lamps, and the few things that only exist in one world."""

import numpy as np
from math import cos, pi, sin, tau
from fountain import MORNING, NIGHT, NOON, STORM, WINTER
from gates import gate
from mason import *

GREEN = MORNING | NOON | STORM | NIGHT


def tub(r=0.34, h=0.46):
    parts = [
        lathe(
            [(r * 0.66, 0), (r * 0.72, 0.02), (r * 0.74, 0.05), (r * 0.72, 0.07), (r * 0.86, h * 0.55), (r * 0.98, h * 0.82), (r * 1.0, h * 0.86), (r * 1.09, h * 0.88), (r * 1.12, h * 0.94), (r * 1.09, h), (r * 0.98, h), (r * 0.93, h - 0.06)],
            40,
            "pot",
            0.5,
        ),
        lathe([(r * 0.95, h - 0.05), (0, h - 0.025)], 28, "earth", 0.2),
    ]
    # A garland pressed into the clay, held up by four rings.
    for k in range(4):
        a = tau * k / 4 + 0.4
        path = []
        for j in range(9):
            t = j / 8
            b = a + t * tau / 4
            rr = r * (0.955 - 0.03 * sin(pi * t))
            path.append((rr * sin(b), h * (0.72 - 0.2 * sin(pi * t)), rr * cos(b)))
        parts.append(tube(path, [0.011 + 0.011 * sin(pi * j / 8) for j in range(9)], 7, "pot", 0.62))
        parts.append(ball(0.028, 12, 8, "pot", 0.66).move((r * 0.95 * sin(a), h * 0.72, r * 0.95 * cos(a))))
    return parts


def branches(seed, height, spread, levels=4):
    """A small tree without leaves. Returns its wood and the ends of its twigs."""
    r = Random(seed)
    wood, tips = [], []

    def grow(p, d, long, thick, level):
        n = 6
        path, q, way = [p], np.array(p, dtype=float), np.array(d, dtype=float)
        for _ in range(n):
            way = unit(way + np.array([r.uniform(-1, 1), r.uniform(-0.35, 0.6), r.uniform(-1, 1)]) * (0.13 + 0.05 * level))
            q = q + way * long / n
            path.append(q.copy())
        end = thick * (0.62 if level < levels else 0.25)
        wood.append(tube(path, np.linspace(thick, end, n + 1), 8 if level < 2 else 6 if level < 3 else 5, "bark", 0.5 + 0.08 * level, caps=level == levels))
        if level == levels:
            tips.append((path[-1], way))
            return
        if level >= levels - 1:
            tips.append((path[3], way))
        count = 3 if level else 4
        for k in range(count):
            a = tau * (k + r.uniform(-0.25, 0.25)) / count + level
            side = unit(np.cross(way, (0.3, 1, 0.1) if abs(way[1]) < 0.9 else (1, 0, 0.2)))
            other = np.cross(way, side)
            lean = spread * r.uniform(0.75, 1.2)
            new = unit(way * cos(lean) + (side * cos(a) + other * sin(a)) * sin(lean) + np.array((0, 0.16, 0)))
            start = path[-1] if k or level else path[-1]
            grow(tuple(start), new, long * r.uniform(0.62, 0.8), end, level + 1)

    grow((0, 0, 0), (0.03, 1, 0.02), height, 0.055, 0)
    return wood, tips


def leaf(size, bend):
    """One laurel leaf: two halves folded along the rib, with a drooping tip."""
    p, n = [], []
    for t, w in ((0, 0.05), (0.3, 0.92), (0.62, 0.86), (1, 0.0)):
        for s in (-1, 0, 1):
            p.append((s * w * 0.27 * size, -bend * size * t * t + (0.07 * abs(s) * w * size), t * size))
            n.append(unit((-s * 0.35, 1, 0.5 * bend * t)))
    f = []
    for i in range(3):
        for j in range(2):
            a = i * 3 + j
            f += [(a, a + 1, a + 4), (a, a + 4, a + 3)]
    return Shape(p, n, f, "leaf", 0.5)


def crown(tips, seed, size=0.13, each=9):
    r = Random(seed)
    middle = np.mean([t for t, _ in tips], axis=0)
    parts = []
    for tip, way in tips:
        for k in range(each):
            at = np.array(tip) + np.array([r.gauss(0, 1) for _ in range(3)]) * 0.085 - way * r.uniform(0, 0.12)
            out = unit(unit(at - middle) + np.array([r.uniform(-1, 1) for _ in range(3)]) * 0.75 + np.array((0, 0.2, 0)))
            s = leaf(size * r.uniform(0.75, 1.25), r.uniform(0.1, 0.5))
            deep = np.linalg.norm(at - middle)
            s.v[:] = np.clip(0.18 + 0.75 * deep + r.uniform(-0.12, 0.12) + 0.2 * out[1], 0.05, 0.95)
            roll = turn((0, 0, 1), r.uniform(-0.8, 0.8))
            s.move((0, 0, 0), aim(out) @ roll)
            # Lit like one soft body, not like a heap of splinters.
            s.n = unit(s.n * 0.55 + unit(at - middle) * 0.8)
            parts.append(s.move(at))
    return parts


def tree(at, seed, fruit=True, height=0.62, size=1.0):
    put(by_hand(join(tub()), 0.004, 0.3).move(at), "Stone")
    wood, tips = branches(seed, height, 0.62, 3)
    base = np.array(at) + (0, 0.43, 0)
    put(join(wood).move(base, None, size), "Fine")
    put(join(crown(tips, seed)).move(base, None, size), "Leaf", GREEN)
    r = Random(seed + 5)
    if fruit:
        balls = []
        for tip, _ in r.sample(tips, min(len(tips), 15)):
            p = np.array(tip) + np.array((r.uniform(-0.05, 0.05), -0.06, r.uniform(-0.05, 0.05)))
            balls.append(ball(0.042, 14, 10, "fruit", r.uniform(0.4, 0.65)).move(p))
        put(join(balls).move(base, None, size), "Fine", MORNING | NOON | NIGHT)
    # In winter a line of snow lies on every branch, and a cushion in the tub.
    snow = []
    for w in wood[:26]:
        s = w.copy()
        top = s.n[:, 1] > 0.25
        s.p[top] += s.n[top] * 0.017
        s.p[~top] += (0, 0.004, 0)
        s.c[:] = paints["snow"]
        keep = top[s.f].sum(1) >= 2
        s.f = s.f[keep]
        snow.append(s)
    snow.append(lathe([(0.35, 0.45), (0.34, 0.49), (0.26, 0.525), (0, 0.54)], 28, "snow", 0.6).move((0, -0.43, 0)))
    put(join(snow).move(base, None, size), "Fine", WINTER)


def lantern(at, tall=2.1):
    """A street lamp with six panes. It only burns at night."""
    p = [
        lathe(
            [(0.17, 0), (0.17, 0.05), (0.13, 0.08), (0.12, 0.2), (0.085, 0.26), (0.06, 0.32), (0.075, 0.36), (0.045, 0.42), (0.036, tall * 0.72), (0.055, tall * 0.74), (0.055, tall * 0.76), (0.034, tall * 0.78), (0.03, tall - 0.06), (0.07, tall - 0.02), (0.08, tall)],
            20,
            "iron",
            0.45,
        )
    ]
    for s in (-1, 1):
        p.append(tube([(s * 0.03, tall * 0.8, 0), (s * 0.2, tall * 0.8, 0)], 0.011, 7, "iron", 0.5))
        p.append(ball(0.02, 10, 8, "iron", 0.5).move((s * 0.21, tall * 0.8, 0)))
    glass = lathe([(0.075, 0.02), (0.13, 0.28)], 6, "pane", 0.6, smooth=0.1).move((0, tall, 0))
    for k in range(6):
        a = tau * k / 6
        p.append(tube([(0.08 * sin(a), tall + 0.01, 0.08 * cos(a)), (0.137 * sin(a), tall + 0.29, 0.137 * cos(a))], 0.009, 6, "iron", 0.5))
    p.append(lathe([(0.17, 0.27), (0.18, 0.29), (0.16, 0.31), (0.07, 0.4), (0.06, 0.43), (0.075, 0.45), (0.03, 0.49), (0.0, 0.53)], 24, "iron", 0.5).move((0, tall, 0)))
    p.append(glass)
    put(join(p).move(at), "Fine")
    cap = lathe([(0.19, 0.3), (0.185, 0.34), (0.1, 0.42), (0.04, 0.47), (0.0, 0.56)], 24, "snow", 0.6).move((0, tall, 0))
    put(cap.move(at), "Fine", WINTER)


def build(dims):
    for t in dims["trees"]:
        tree(t[:3], t[3])
    for l in dims["lanterns"]:
        lantern(l)
    extra = dims["finds"]

    # Morning: a hoop leans against a wall. Nobody holds it.
    x, y, z = extra["hoop"]
    hoop = tube([(0.34 * cos(a), 0.34 * sin(a), 0) for a in np.linspace(0, tau, 49)], 0.012, 8, "wood", 0.6, caps=False)
    put(hoop.move((x, y + 0.352, z), turn((0, 1, 0), 0.5) @ turn((1, 0, 0), -0.16)), "Fine", MORNING)

    # Noon: two great artichokes on a crate.
    x, y, z = extra["artichokes"]
    parts = []
    for i, (dx, dz, s) in enumerate(((-0.17, 0.04, 1.0), (0.2, -0.05, 0.86))):
        bud = []
        for ring in range(8):
            t = ring / 7
            m = 9 - ring // 2
            for k in range(m):
                a = tau * (k + 0.5 * (ring % 2)) / m
                scale_ = []
                for j in range(5):
                    q = j / 4
                    r = 0.155 * sin(0.5 + 1.95 * (0.12 + 0.62 * t + 0.2 * q)) + 0.02 * q * (1 - t)
                    h = 0.02 + 0.3 * t + 0.15 * q
                    w = 0.085 * (1 - 0.35 * t) * (sin(pi * min(1, 0.24 + 0.76 * q)) ** 0.7 if q < 1 else 0.02)
                    for e in (-1, 0, 1):
                        b = a + e * w / max(0.05, r)
                        scale_.append(((r - 0.006 * abs(e)) * sin(b), h - 0.008 * abs(e), (r - 0.006 * abs(e)) * cos(b)))
                pts = np.array(scale_).reshape(5, 3, 3)
                n = unit(pts * (1, 0.2, 1) + (0, 0.02, 0))
                g = grid(pts, n, "leaf", 0.5 + 0.25 * (1 - t))
                g.v += np.repeat(np.linspace(-0.25, 0.25, 5), 3)
                bud.append(g)
        bud.append(tube([(0, -0.1, 0), (0, 0.06, 0)], 0.035, 10, "leaf", 0.5))
        parts.append(join(bud).move((dx, 0.42 if i == 0 else 0.4, dz), turn((0, 0, 1), 0.12 - 0.3 * i) @ (np.eye(3) * s)))
    for k in range(4):
        parts.append(block((0.78, 0.075, 0.02), 0.005, 9, "wood", 0.55 + 0.05 * k).move((0, 0.05 + 0.092 * k, 0.24)))
        parts.append(block((0.78, 0.075, 0.02), 0.005, 9, "wood", 0.5).move((0, 0.05 + 0.092 * k, -0.24)))
        for s in (-1, 1):
            parts.append(block((0.02, 0.075, 0.48), 0.005, 9, "wood", 0.5).move((s * 0.39, 0.05 + 0.092 * k, 0)))
    parts.append(block((0.74, 0.02, 0.44), 0.004, 9, "wood", 0.3).move((0, 0.31, 0)))
    put(join(parts).move((x, y, z), turn((0, 1, 0), 0.4)), "Fine", NOON)

    # Storm: an umbrella, blown inside out and left behind.
    x, y, z = extra["umbrella"]
    n = 8
    ribs, cloth = [], []
    for k in range(n):
        a0, a1 = tau * k / n, tau * (k + 1) / n
        g = np.zeros((7, 5, 3))
        for i in range(7):
            t = i / 6
            r = 0.52 * t
            h = 0.2 * (1 - t**2)
            for j in range(5):
                b = a0 + (a1 - a0) * j / 4
                sag = 1 - 0.09 * t * sin(pi * j / 4)
                g[i, j] = (r * sag * sin(b), h - 0.02 * t * sin(pi * j / 4), r * sag * cos(b))
        m = unit(np.cross(np.gradient(g, axis=1), np.gradient(g, axis=0)) + 1e-9)
        m = m * np.sign(m[..., 1:2] + 1e-6)
        cloth.append(grid(g, m, "cloth", 0.5 + 0.07 * (k % 2)))
        ribs.append(tube([(0.52 * t * sin(a0), 0.2 * (1 - t * t) - 0.006, 0.52 * t * cos(a0)) for t in np.linspace(0, 1.02, 8)], 0.005, 5, "iron", 0.6))
    ribs.append(tube([(0, 0.26, 0), (0, -0.46, 0)], 0.009, 8, "wood", 0.5))
    ribs.append(tube([(0.045 * (1 - cos(t)), -0.46 - 0.045 * sin(t), 0) for t in np.linspace(0, pi * 1.15, 10)], 0.011, 8, "wood", 0.65))
    put(join(cloth + ribs).move((x, y + 0.36, z), turn((0, 1, 0), 0.7) @ turn((1, 0, 0), 2.16)), "Fine", STORM)

    # Morning again: the shadow of a girl with a hoop. There is no girl.
    x, y, z = extra["girl"]
    girl = [
        ball((0.1, 0.115, 0.1), 16, 10, "dark").move((0, 1.0, 0)),
        lathe([(0.0, 0.42), (0.27, 0.42), (0.2, 0.6), (0.075, 0.74), (0.1, 0.86), (0.05, 0.92), (0.0, 0.94)], 20, "dark"),
        tube([(0, 1.06, -0.05), (0.02, 1.02, -0.2), (0.0, 1.05, -0.36)], [0.07, 0.06, 0.01], 8, "dark"),
        tube([(0.05, 0.5, 0), (0.06, 0.3, 0.16), (0.06, 0.06, 0.1), (0.06, 0.02, 0.2)], [0.055, 0.045, 0.03, 0.025], 8, "dark"),
        tube([(-0.05, 0.5, 0), (-0.06, 0.28, -0.1), (-0.06, 0.2, -0.36), (-0.06, 0.12, -0.38)], [0.055, 0.045, 0.03, 0.025], 8, "dark"),
        tube([(0.08, 0.83, 0), (0.12, 0.68, 0.16), (0.08, 0.72, 0.36), (0.05, 0.6, 0.6)], [0.035, 0.03, 0.022, 0.01], 8, "dark"),
        tube([(-0.08, 0.83, 0), (-0.13, 0.66, -0.1), (-0.12, 0.6, -0.24)], [0.035, 0.03, 0.022], 8, "dark"),
        tube([(0.05, 0.36 + 0.36 * cos(a), 0.9 + 0.36 * sin(a)) for a in np.linspace(0, tau, 41)], 0.022, 8, "dark", caps=False),
    ]
    put(join(girl).move((x, y, z), turn((0, 1, 0), extra["heading"])), "Shade", MORNING)

    # Winter: icicles under the cornices, in groups as the melt water found them.
    t = dims["thick"] / 2
    under = dims["gates"][0]["at"][1] + dims["gates"][0]["top"] - 0.18
    edges = [((-3.3, under, -2.8 + t + 0.1), (3.3, under, -2.8 + t + 0.1))]
    for i in (4, 6, 7, 8, 9, 10):
        g = gate(dims, i)
        (gx, gy, gz), high = g["at"], g["top"] - 0.17
        half = g["bays"] * g["pitch"] / 2 + 0.1
        if g["axis"] == "x":
            edges.append(((gx + t + 0.07, gy + high, gz - half), (gx + t + 0.07, gy + high, gz + half)))
        else:
            edges.append(((gx - half, gy + high, gz + t + 0.07), (gx + half, gy + high, gz + t + 0.07)))
    r = Random(404)
    ice = []
    for a, b in edges:
        a, b = np.array(a), np.array(b)
        long = np.linalg.norm(b - a)
        s = r.uniform(0, 0.2)
        while s < long:
            group = 0.5 + 0.5 * sin(s * 3.1 + a[0]) * sin(s * 1.3 + 2 * a[2])
            if r.random() < 0.25 + 0.75 * group:
                l = 0.04 + 0.3 * group**2 * r.uniform(0.4, 1)
                w = 0.012 + 0.03 * l
                p = a + (b - a) * s / long
                ice.append(lathe([(0.0, -l), (w * 0.35, -l * 0.6), (w * 0.8, -l * 0.18), (w, 0.02)], 6, "ice", 0.6, smooth=1.5).move(p))
            s += r.uniform(0.035, 0.1)
    put(join(ice), "Fine", WINTER)
