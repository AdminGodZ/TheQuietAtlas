"""The chalk chamber at the foot of the hill where five hares sleep."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from kit import edge, lay, mesh
from paint import linear
from sculpt import Clay, noise, ramp, rows
from studio import Model, V, bez, dims

chalk = 0xEFEDE2
dust = 0xCBC7B8
humus = 0x2C2622
straw = [0xC9A968, 0xB08C4E, 0xE0C483, 0x96733E, 0xBFA574]
down = [0xF6EBD6, 0xEAD7B4, 0xFBF5E8, 0xD9BE94]
wood = [0x9C7F64, 0x86694F, 0xB79A7C]


def roof(x, z):
    """The turf over the chamber, as in src/levels/hare-hill/ground.ts."""
    h, b = dims["hill"], dims["burrow"]
    dx, dz = x - h["at"][0], z - h["at"][1]
    s = np.hypot(dx, dz) / edge(np.arctan2(dx, dz))
    u = np.minimum(s / h["skirt"], 1)
    dome = (1 - u**2.2) ** 1.5
    ox, oz = x - b["lip"][0], z - b["lip"][1]
    return h["foot"] + h["rise"] * dome + b["mound"] * np.exp(-((ox / 1.9) ** 2) - ((oz + 0.4) / 1.15) ** 2)


def build():
    b = dims["burrow"]
    lx, lz = b["lip"]
    floor = b["floor"]
    c = Clay((lx - 2.3, floor - 0.28, 8.55), (lx + 2.3, floor + 1.6, 12.0), 0.03)
    x, y, z = c.p[..., 0], c.p[..., 1], c.p[..., 2]
    step = z - lz + 0.16 * ((x - lx) / 1.5) ** 2
    bank = np.maximum(
        y - roof(x, z) + 0.05, step - 0.03 + 0.05 * (y - floor) + 0.12 * ramp(1.36, 1.5, np.abs(x - lx))
    )
    shelf = np.maximum(y - floor - 0.012 + 0.2 * ramp(0.42, 0.72, step), step - 1.0)
    solid = np.minimum(bank, shelf)
    solid = np.maximum(solid, np.abs(x - lx) - 2.18)
    c.d = np.maximum(solid, np.maximum(floor - 0.22 - y, 8.62 - z)).astype(np.float32)
    # One wide room with a low vault, a round mouth, and a passage at the back.
    c.carve((lx, floor + 0.2, 10.02), (1.68, 0.92, 1.12), soft=0.1)
    c.carve((lx - 0.12, floor + 0.2, 10.95), (1.36, 0.72, 0.62), soft=0.14)
    c.carve((lx - 1.0, floor + 0.14, 11.02), (0.62, 0.4, 0.5), soft=0.12)
    c.carve((lx + 1.08, floor + 0.18, 11.0), (0.5, 0.34, 0.5), soft=0.12)
    c.carve((lx + 0.75, floor + 0.36, 9.4), (lx + 1.05, floor + 0.45, 8.98), 0.27, 0.2, soft=0.08)
    # Put the floor back under the round room, with a hollow for every sleeper.
    ground = y - floor - 0.012 + 0.02 * noise(c.p, 0.4, 5)
    for nx, nz, _ in dims["nests"]:
        ground += 0.07 * np.exp(-(((x - nx) ** 2 + (z - nz) ** 2) / 0.3**2))
    ground = np.maximum(ground + 0.2 * ramp(0.42, 0.72, step), step - 1.0)
    ground = np.maximum(ground, np.maximum(8.62 - z, np.maximum(floor - 0.22 - y, np.abs(x - lx) - 2.18)))
    c.add(ground.astype(np.float32), 0.12)
    # Scraped out with the paws: short grooves, all much alike.
    scrape = np.sin(x * 23 + 4 * noise(c.p, 0.5, 6)) * noise(c.p * rows((1, 0.35, 0.6)), 0.12, 7)
    c.d += 0.016 * scrape * ramp(floor + 0.08, floor + 0.3, y) + 0.022 * noise(c.p, 0.21, 8)
    # The walls bulge where the chalk is hard and hang over where frost got in.
    c.d += 0.055 * noise(c.p * rows((1, 1.5, 1)), 0.46, 11) * ramp(floor + 0.12, floor + 0.36, y)
    p, faces, n = c.skin(21000, 1)
    x, y, z = p.T
    step = z - lz + 0.16 * ((x - lx) / 1.5) ** 2
    f = np.array([t[:3] for t in faces])
    mid = p[f].mean(axis=1)
    mx, my, mz = mid.T
    front = mz - lz + 0.16 * ((mx - lx) / 1.5) ** 2 > -0.1
    buried = (roof(mx, mz) - my < 0.1) | (np.abs(mx - lx) > 2.1) | (mz < 8.7) | (my < floor - 0.16)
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

    stones(p, n, lx, lz, floor)
    nests(floor)
    roots(lx, lz)


def pebble(r, at, size, tones, sink=None, seed=0):
    """A lump with broken faces, turned at will. Its tone follows the breaks."""
    v, f = ball
    q = v.copy()
    for _ in range(7):
        way = rows([r.gauss(0, 1) for _ in range(3)])
        way = way / np.linalg.norm(way)
        over = np.maximum(q @ way - r.uniform(0.34, 0.72), 0)
        q = q - over[:, None] * way * 0.92
    q = q * (1 + 0.12 * noise(q + seed, 0.7, seed % 90))[:, None]
    a, b = r.uniform(0, tau), r.uniform(-0.6, 0.6)
    q = q * rows(size)
    turn = rows([[cos(a), 0, sin(a)], [0, 1, 0], [-sin(a), 0, cos(a)]])
    tilt = rows([[1, 0, 0], [0, cos(b), -sin(b)], [0, sin(b), cos(b)]])
    q = q @ tilt.T @ turn.T + rows(at)
    k = ramp(-0.15, 0.25, noise(v + seed * 1.7, 0.5, seed % 77))
    tone = rows(linear(tones[0])) * (1 - k)[:, None] + rows(linear(tones[1])) * k[:, None]
    return q, f, tone


def sphere(rings=9, around=14):
    v, f = [(0, 1, 0)], []
    for i in range(1, rings):
        a = pi * i / rings
        v += [(sin(a) * cos(tau * j / around), cos(a), sin(a) * sin(tau * j / around)) for j in range(around)]
    v.append((0, -1, 0))
    at = lambda i, j: 1 + (i - 1) * around + j % around
    for j in range(around):
        f.append((0, at(1, j + 1), at(1, j)))
        f.append((len(v) - 1, at(rings - 1, j), at(rings - 1, j + 1)))
        for i in range(1, rings - 1):
            f += [(at(i, j), at(i, j + 1), at(i + 1, j + 1)), (at(i, j), at(i + 1, j + 1), at(i + 1, j))]
    return rows(v), f


ball = sphere()


def stones(p, n, lx, lz, floor):
    """Beds of black flint in the wall, and what has fallen from it."""
    r = Random(41)
    lots, base = [[], [], []], 0

    def put(lump):
        nonlocal base
        q, f, tone = lump
        lots[0].append(q)
        lots[1] += [tuple(i + base for i in t) for t in f]
        lots[2].append(tone)
        base += len(q)

    wall = np.flatnonzero((p[:, 2] < lz - 0.02) & (p[:, 1] > floor + 0.16) & (np.abs(n[:, 1]) < 0.75) & (n[:, 2] > -0.3))
    taken = []
    for bed, count in ((0.27, 20), (0.5, 17), (0.72, 10)):
        near = wall[np.abs(p[wall, 1] - floor - bed - 0.05 * np.sin(p[wall, 0] * 2.1)) < 0.045]
        for _ in range(count * 6):
            if not len(near) or count <= 0:
                break
            i = int(near[r.randrange(len(near))])
            if any(np.linalg.norm(p[i] - q) < 0.17 for q in taken):
                continue
            taken.append(p[i])
            count -= 1
            size = r.uniform(0.032, 0.075)
            put(pebble(r, p[i] - n[i] * size * 0.25, (size * r.uniform(1.1, 1.9), size * 0.8, size), (0x15181D, 0xDDD8CB), seed=r.randrange(900)))
    for i in range(78):
        # Along the foot of the wall, and out over the doorstep.
        a = r.uniform(-1, 1)
        if i < 40:
            x = lx + 1.6 * sin(a * 1.5)
            z = 10.0 - 0.98 * cos(a * 1.5) + r.uniform(-0.05, 0.12)
        else:
            x = lx + a * 1.7
            z = lz - 0.16 * ((x - lx) / 1.5) ** 2 + r.uniform(0.02, 0.5)
        size = 0.022 + 0.07 * r.random() ** 2.4
        drop = 0.2 * float(ramp(0.42, 0.72, np.float32(z - lz + 0.16 * ((x - lx) / 1.5) ** 2)))
        tones = (0x1C2026, 0xCFCBBE) if r.random() < 0.16 else (0xD9D5C8, 0xF1EFE6)
        put(pebble(r, (x, floor + 0.02 + size * 0.35 - drop, z), (size * r.uniform(0.9, 1.5), size * 0.75, size), tones, seed=r.randrange(900)))
    mesh("Flints", np.concatenate(lots[0]), lots[1], np.concatenate(lots[2]), "Den")


def blade(points, tris, shades, at, way, bend, side, colour, steps=4):
    base = len(points)
    for k in range(steps):
        t = k / (steps - 1) - 0.5
        q = at + way * t + bend * (1 - 4 * t * t)
        w = side * (1 - 1.1 * abs(t))
        points += [q - w, q + w]
        shades += [colour, colour]
        if k:
            tris.append((base + 2 * k - 2, base + 2 * k - 1, base + 2 * k + 1, base + 2 * k))


def nests(floor):
    """A thick ring of hay for each, lined with the down of the last winter coat."""
    r = Random(77)
    h = Model("Nests")
    for nx, nz, _ in dims["nests"]:
        points, tris, shades = [], [], []
        for i in range(760):
            a = r.uniform(0, tau)
            # The ring is highest in the middle of its breadth.
            d = r.gauss(0.46, 0.075)
            crest = max(0.0, 1 - ((d - 0.46) / 0.19) ** 2)
            long = r.uniform(0.18, 0.42)
            turn = a + pi / 2 + r.gauss(0, 0.34)
            at = V((nx + d * 1.08 * cos(a), floor + 0.005 + 0.12 * crest * r.random() ** 0.6, nz + d * 0.86 * sin(a)))
            way = V((cos(turn), r.gauss(0.02, 0.13), sin(turn))) * long
            bend = V((cos(a), 0.12, sin(a))) * long * 0.17
            side = V((-way.z, 0.5 * long, way.x)).normalized() * r.uniform(0.004, 0.0075)
            blade(points, tris, shades, at, way, bend, side, r.choice(straw))
        for i in range(420):
            a = r.uniform(0, tau)
            d = 0.42 * r.random() ** 0.45
            long = r.uniform(0.035, 0.085)
            turn = r.uniform(0, tau)
            at = V((nx + d * 1.08 * cos(a), floor - 0.02 + 0.11 * (d / 0.42) ** 3 + 0.02 * r.random(), nz + d * 0.86 * sin(a)))
            way = V((cos(turn), r.uniform(-0.1, 0.7), sin(turn))) * long
            bend = V((r.gauss(0, 0.3), 0.4, r.gauss(0, 0.3))) * long
            side = V((-way.z, 0, way.x)).normalized() * r.uniform(0.005, 0.011)
            blade(points, tris, shades, at, way, bend, side, r.choice(down), 3)
        h.part("Hay", points, tris, colors=shades)
    h.finish()


def roots(lx, lz):
    """One old root spans the mouth. Finer ones feel their way down from it."""
    r = Random(23)
    h = Model("Roots")
    lip = lambda x: lz - 0.16 * ((x - lx) / 1.5) ** 2
    top = lambda x, z: float(roof(np.array(x), np.array(z)))
    beam = [(-1.86, -0.62, 0.06), (-1.5, -0.27, 0.05), (-0.95, -0.12, 0.03), (-0.3, -0.13, 0.05), (0.35, -0.08, 0.02), (0.95, -0.15, 0.05), (1.45, -0.3, 0.06), (1.84, -0.66, 0.04)]
    line = [V((lx + x, top(lx + x, lip(lx + x)) + y, lip(lx + x) + z)) for x, y, z in beam]
    path = []
    for i in range(len(line) - 1):
        a, b = line[i], line[i + 1]
        before, after = line[max(0, i - 1)], line[min(len(line) - 1, i + 2)]
        for k in range(7):
            t = k / 7
            path.append(bez(a, a + (b - before) / 6, b - (after - a) / 6, b, t) + V((0, 0.012 * sin(9.1 * (i + t)), 0.014 * sin(6.3 * (i + t) + 1))))
    path.append(line[-1])
    m = len(path) - 1
    girth = [0.03 + 0.036 * sin(pi * min(1, 0.12 + i / m * 0.9)) + 0.008 * sin(i * 1.9) for i in range(m + 1)]
    h.tube(path, girth, 0x5F544A, "Bark", 9)

    def feel(at, long, size, colour, sway=0.06, deep=0.06, material="Bark", sides=6):
        end = at + V((r.gauss(0, sway * 1.6), -long, r.uniform(-deep, deep)))
        bow = r.gauss(0, sway)
        way = [
            bez(at, at + V((bow, -long * 0.4, 0.05)), end + V((-bow * 0.8, long * 0.35, 0)), end, k / 11)
            + V((0.006 * sin(k * 2.3 + at.x * 9), 0, 0.005 * cos(k * 1.9)))
            for k in range(12)
        ]
        h.tube(way, [size * (1 - 0.86 * k / 11) for k in range(12)], colour, material, sides)
        return way

    for i in range(11):
        at = path[int((i + 0.2 + 0.6 * r.random()) / 11 * m)]
        way = feel(at, r.uniform(0.22, 0.5) * (1.25 if abs(at.x - lx) > 1.0 else 0.75), r.uniform(0.012, 0.021), r.choice(wood))
        for _ in range(2):
            feel(way[r.randrange(3, 8)], r.uniform(0.08, 0.2), 0.006, r.choice(wood), 0.08, sides=4)
    for i in range(64):
        x = lx + r.uniform(-1.6, 1.6)
        front = i % 3 != 0
        z = lip(x) + (r.uniform(-0.07, 0.03) if front else -r.uniform(0.2, 1.1))
        feel(V((x, top(x, z) - (0.1 if front else 0.2), z)), r.uniform(0.07, 0.3), r.uniform(0.0035, 0.007), r.choice(wood), 0.04, 0.05, "Reeds", 4)
    h.finish()
