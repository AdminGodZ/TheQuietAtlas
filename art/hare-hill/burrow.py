"""The chalk chamber at the foot of the hill where five hares sleep."""

import numpy as np
from math import atan2, cos, pi, sin, tau
from random import Random
from kit import edge, lay, mesh
from paint import linear
from sculpt import Clay, noise, ramp, rows
from studio import Model, V, bez, dims

chalk = 0xEFEDE2
dust = 0xCBC7B8
humus = 0x2C2622
straw = [0xC9B27A, 0xB59A62, 0xDCC994, 0x9C8658, 0xBFB28A]


def roof(x, z):
    """The turf over the chamber, as in src/levels/hare-hill/ground.ts."""
    h, b = dims["hill"], dims["burrow"]
    dx, dz = x - h["at"][0], z - h["at"][1]
    s = np.hypot(dx, dz) / edge(np.arctan2(dx, dz))
    dome = np.where(s < 1, np.maximum(1 - np.minimum(s, 1) ** 2.25, 0) ** 1.75, 0)
    ox, oz = x - b["lip"][0], z - b["lip"][1]
    return h["foot"] + h["rise"] * dome + b["mound"] * np.exp(-((ox / 1.9) ** 2) - ((oz + 0.4) / 1.15) ** 2)


def build():
    b = dims["burrow"]
    lx, lz = b["lip"]
    floor = b["floor"]
    c = Clay((lx - 2.3, 2.18, 8.55), (lx + 2.3, 3.85, 12.0), 0.03)
    x, y, z = c.p[..., 0], c.p[..., 1], c.p[..., 2]
    step = z - lz + 0.16 * ((x - lx) / 1.5) ** 2
    bank = np.maximum(
        y - roof(x, z) + 0.05, step - 0.03 + 0.05 * (y - floor) + 0.12 * ramp(1.36, 1.5, np.abs(x - lx))
    )
    shelf = np.maximum(y - floor - 0.012 + 0.2 * ramp(0.42, 0.72, step), step - 1.0)
    solid = np.minimum(bank, shelf)
    solid = np.maximum(solid, np.abs(x - lx) - 2.18)
    c.d = np.maximum(solid, np.maximum(2.24 - y, 8.62 - z)).astype(np.float32)
    # One wide room with a low vault, a round mouth, and a passage at the back.
    c.carve((lx, floor + 0.2, 10.02), (1.68, 0.92, 1.12), soft=0.1)
    c.carve((lx, floor + 0.24, 10.95), (1.42, 0.7, 0.62), soft=0.12)
    c.carve((lx + 0.75, floor + 0.36, 9.4), (lx + 1.05, floor + 0.45, 8.98), 0.27, 0.2, soft=0.08)
    # Put the floor back under the round room, with a hollow for every sleeper.
    ground = y - floor - 0.012 + 0.02 * noise(c.p, 0.4, 5)
    for nx, nz, _ in dims["nests"]:
        ground += 0.07 * np.exp(-(((x - nx) ** 2 + (z - nz) ** 2) / 0.3**2))
    ground = np.maximum(ground + 0.2 * ramp(0.42, 0.72, step), step - 1.0)
    ground = np.maximum(ground, np.maximum(8.62 - z, np.maximum(2.24 - y, np.abs(x - lx) - 2.18)))
    c.add(ground.astype(np.float32), 0.12)
    # Scraped out with the paws: short grooves, all much alike.
    scrape = np.sin(x * 23 + 4 * noise(c.p, 0.5, 6)) * noise(c.p * rows((1, 0.35, 0.6)), 0.12, 7)
    c.d += 0.016 * scrape * ramp(floor + 0.08, floor + 0.3, y) + 0.022 * noise(c.p, 0.21, 8)
    p, faces, n = c.skin(21000, 1)
    x, y, z = p.T
    step = z - lz + 0.16 * ((x - lx) / 1.5) ** 2
    f = np.array([t[:3] for t in faces])
    mid = p[f].mean(axis=1)
    mx, my, mz = mid.T
    front = mz - lz + 0.16 * ((mx - lx) / 1.5) ** 2 > -0.1
    buried = (roof(mx, mz) - my < 0.1) | (np.abs(mx - lx) > 2.1) | (mz < 8.7) | (my < 2.3)
    faces = [t for t, gone in zip(faces, buried & ~front) if not gone]
    tone = np.tile(rows(linear(chalk)), (len(p), 1))
    fine, broad = noise(p, 0.06, 9), noise(p, 0.5, 10)
    tone = lay(tone, dust, 0.6 * ramp(0.4, 0.9, n[:, 1]) + 0.3 * ramp(0, 0.6, broad))
    # Dark soil under the turf, washed down over the chalk in places.
    deep = roof(x, z) - y
    tone = lay(tone, humus, 0.93 * ramp(0.24 + 0.05 * broad, 0.12, deep + 0.05 * fine) * ramp(-0.14, -0.04, step))
    tone = lay(tone, 0x7B7264, 0.5 * ramp(0.42, 0.2, deep + 0.09 * fine) * ramp(-0.14, -0.04, step))
    tone *= (1 + 0.06 * fine)[:, None]
    mesh("Den", p, faces, tone, "Den")

    r = Random(77)
    h = Model("Nests")
    for nx, nz, _ in dims["nests"]:
        points, tris, shades = [], [], []
        for i in range(420):
            a = r.uniform(0, tau)
            d = r.gauss(0.43, 0.09)
            long = r.uniform(0.16, 0.36)
            turn = a + pi / 2 + r.gauss(0, 0.4)
            rise = r.uniform(0.0, 0.13) * (1 - abs(d - 0.45) / 0.4)
            at = V((nx + d * 1.08 * cos(a), floor - 0.02 + 0.02 + rise, nz + d * 0.86 * sin(a)))
            way = V((cos(turn), r.gauss(0.03, 0.1), sin(turn)))
            bend = V((-cos(a), 0, -sin(a))) * long * 0.16
            side = V((-way.z, 0.4, way.x)).normalized() * r.uniform(0.004, 0.007)
            base = len(points)
            colour = r.choice(straw)
            for k in range(4):
                t = k / 3 - 0.5
                q = at + way * long * t + bend * (1 - 4 * t * t)
                w = side * (1 - 1.1 * abs(t))
                points += [q - w, q + w]
                shades += [colour, colour]
                if k:
                    tris.append((base + 2 * k - 2, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k))
        h.part("Reeds", points, tris, colors=shades)
    h.finish()

    h = Model("Roots")
    for i in range(46):
        x = lx + r.uniform(-1.62, 1.62)
        front = i % 3 != 0
        z = lz - 0.16 * ((x - lx) / 1.5) ** 2 + (r.uniform(-0.04, 0.05) if front else -r.uniform(0.2, 1.1))
        top = float(roof(np.array(x), np.array(z))) - (0.1 if front else 0.2)
        long = r.uniform(0.1, 0.42) * (1 if front else 0.6)
        a = V((x, top, z))
        sway = r.gauss(0, 0.05)
        end = a + V((r.gauss(0, 0.09), -long, r.uniform(-0.02, 0.09)))
        path = [
            bez(a, a + V((sway, -long * 0.4, 0.05)), end + V((-sway * 0.7, long * 0.35, 0)), end, k / 9)
            for k in range(10)
        ]
        size = r.uniform(0.006, 0.015)
        h.tube(path, [size * (1 - 0.86 * k / 9) for k in range(10)], r.choice([0x9C7F64, 0x86694F, 0xB79A7C]), "Reeds", 5)
    h.finish()
