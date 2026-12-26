"""What lives in the sea cave, and what somebody painted there long ago."""

from math import cos, pi, sin, tau
from random import Random

import bpy
import numpy as np
from ground import rock
from paint import field, image
from rock import ramp
from studio import Model, Q, V, X, Y, bez, scale
from wild import blend

red, coal, ochre = (0.42, 0.10, 0.045), (0.10, 0.075, 0.065), (0.72, 0.36, 0.10)
# The part of the wall behind the little beach that is smooth enough to paint.
wall = ((-7.35, 0.62), (-4.25, 2.0))


def picture():
    """Three goats in red and black. White means bare rock, because the paint
    is multiplied with whatever it lies on."""
    h, w = 456, 1024
    x, y, f, dot = field(w, h)
    # A hand is never quite steady, and stone is never flat.
    u, v = x * w / h + 0.006 * f(9) + 0.0025 * f(40), y + 0.006 * f(11, 13) + 0.0025 * f(43)
    out = np.ones((h, w, 3))
    worn = 0.5 * f(23) + 0.35 * f(71) + 0.3 * f(150) + 0.25 * dot + 0.5 * f(5)

    def lay(d, tone, strength=0.92):
        ink = ramp(0.0035, -0.0025, d + 0.0022 * f(60)) * strength * (0.35 + 0.65 * ramp(-0.75, 0.05, worn))
        out[:] = out * (1 - ink[..., None]) + out * np.array(tone) * ink[..., None]

    def line(points, wide):
        d = np.full_like(u, 9.0)
        wide = np.broadcast_to(wide, len(points))
        for (ax, ay), (bx, by), ra, rb in zip(points, points[1:], wide, wide[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((u - ax) * dx + (v - ay) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
            d = np.minimum(d, np.hypot(u - ax - t * dx, v - ay - t * dy) - ra - (rb - ra) * t)
        return d

    def goat(at, k, way, horn, tone, step):
        m = lambda pts: [(at[0] + way * k * a, at[1] + k * b) for a, b in pts]
        d = line(m([(-0.5, 0.52), (-0.25, 0.55), (0.1, 0.53), (0.36, 0.6)]), np.array((0.085, 0.11, 0.115, 0.095)) * k)
        d = np.minimum(d, line(m([(0.36, 0.62), (0.52, 0.86), (0.72, 0.8)]), np.array((0.08, 0.055, 0.025)) * k))
        for a, b, c in ((-0.52, -0.14, -0.05), (-0.42, 0.1, 0.0), (0.26, -0.1, 0.04), (0.38, 0.13, 0.02)):
            d = np.minimum(d, line(m([(a, 0.5), (a + 0.4 * b * step, 0.26), (a + b * step + c, 0.0)]), np.array((0.05, 0.026, 0.018)) * k))
        d = np.minimum(d, line(m([(-0.55, 0.6), (-0.68, 0.72)]), 0.018 * k))
        d = np.minimum(d, line(m([(0.66, 0.77), (0.64, 0.66)]), 0.014 * k))
        t = np.linspace(0, 1, 15)
        if horn == "spiral":
            for s in (0, 0.13):
                pts = [(0.52 - s * 0.4 - 0.26 * q + 0.045 * sin(15 * q), 0.92 + 0.62 * q) for q in t]
                d = np.minimum(d, line(m(pts), (0.032 - 0.022 * t) * k))
        elif horn == "scimitar":
            for s in (1, 0.8):
                pts = [(0.5 - 0.42 * s * (1 - cos(2.7 * q)), 0.9 + 0.44 * s * sin(2.7 * q)) for q in t]
                d = np.minimum(d, line(m(pts), (0.034 - 0.024 * t) * k))
        else:
            for s in (0, 0.1):
                d = np.minimum(d, line(m([(0.5 - s, 0.92), (0.44 - s, 1.14), (0.32 - s, 1.28)]), np.array((0.026, 0.018, 0.008)) * k))
        lay(d, tone)

    goat((0.52, 0.3), 0.40, 1, "spiral", red, 1.0)
    goat((1.18, 0.2), 0.42, 1, "scimitar", coal, 0.7)
    goat((1.78, 0.36), 0.30, -1, "spike", red, 1.25)
    # The sun, a man with a long pipe, and the hands of those who stood here.
    a = np.arctan2(v - 0.83, u - 1.08)
    r = np.hypot(u - 1.08, v - 0.83)
    lay(np.abs(r - 0.055) - 0.010, ochre)
    lay(np.where(np.abs(r - 0.098) < 0.022, np.abs(np.sin(5.5 * a)) * 0.02 - 0.006, 0.02), ochre)
    at = np.array((0.12, 0.2))
    lay(line([at + p for p in ((-0.03, 0), (0.0, 0.12), (0.005, 0.24))], (0.007, 0.011, 0.016)), coal)
    lay(line([at + p for p in ((0.045, 0), (0.02, 0.1), (0.0, 0.14))], (0.007, 0.01, 0.011)), coal)
    lay(np.hypot(u - at[0] - 0.012, v - at[1] - 0.29) - 0.022, coal)
    lay(line([at + p for p in ((0.005, 0.22), (0.05, 0.2), (0.075, 0.262))], 0.006), coal)
    lay(line([at + p for p in ((0.03, 0.285), (0.17, 0.235))], (0.0045, 0.0085)), coal)
    for cx, cy, turn, k in ((0.24, 0.80, 0.2, 1), (0.42, 0.86, -0.25, 0.92), (1.60, 0.86, 0.1, 1), (1.86, 0.80, -0.3, 0.85)):
        d = np.hypot((u - cx) / 0.9, v - cy) - 0.034 * k
        for j, (way, long) in enumerate(((-0.95, 0.062), (-0.36, 0.088), (-0.06, 0.096), (0.22, 0.088), (0.5, 0.07))):
            way = way + turn
            d = np.minimum(d, line([(cx, cy), (cx + sin(way) * long * k, cy + cos(way) * long * k)], (0.013 * k, 0.0085 * k)))
        # The hand was held to the wall and the paint was blown over it.
        halo = ramp(0.11, 0.0, np.maximum(d, 0) + 0.02 * f(17)) * ramp(-0.002, 0.004, d) * (0.45 + 0.4 * ramp(-0.4, 0.4, worn))
        out[:] = out * (1 - 0.8 * halo[..., None]) + out * np.array(red) * 1.3 * 0.8 * halo[..., None]
    edge = np.minimum(np.minimum(x, 1 - x) * w / h, np.minimum(y, 1 - y))
    out[:] = 1 - (1 - out) * ramp(0.0, 0.05, edge)[..., None]
    return image("Old paint / pigment", np.clip(out, 0, 1))


def painting():
    """The picture lies on the rock like a skin, a finger's breadth before it."""
    r, _ = rock()
    (x0, y0), (x1, y1) = wall
    nx, ny = 150, 68
    us, vs = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny), indexing="ij")
    x, y = x0 + (x1 - x0) * us, y0 + (y1 - y0) * vs
    depth = np.arange(-1.6, -6.0, -0.03, dtype=np.float32)
    p = np.stack(np.broadcast_arrays(x[..., None], y[..., None], depth), axis=-1).astype(np.float32)
    first = np.argmax(r.at(p) < 0, axis=-1)
    z = depth[first]
    p = np.stack((x, y, z), axis=-1).astype(np.float32).reshape(-1, 3)
    for _ in range(4):
        p[:, 2] -= r.at(p) / np.clip(r.slope(p)[:, 2], 0.4, 1)
    p = p + r.slope(p) * 0.012
    i = np.arange(nx * ny).reshape(nx, ny)
    quads = np.stack((i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]), axis=-1).reshape(-1, 4)
    # Leave out what would stretch over a step in the rock.
    q = p[quads]
    long = np.linalg.norm(q - np.roll(q, 1, axis=1), axis=2).max(axis=1)
    quads = quads[(long < 0.12) & (first.ravel()[quads] > 0).all(axis=1)]
    h = Model("Painting")
    h.part("Paint", [V(a) for a in p.tolist()], quads.tolist(), uv=np.stack((us, vs), axis=-1).reshape(-1, 2).tolist(), smooth=True)
    h.finish()


def bat(h, at, size, turn, lean, seed):
    """Asleep: it hangs by its feet, wrapped in its own wings."""
    lot = Random(seed)
    spin = Q(Y, turn) @ Q(X, lean)
    put = lambda p: V(at) + spin @ (V(p) * size)
    rows = [(0.0, 0.012, 0.010), (-0.04, 0.026, 0.022), (-0.09, 0.044, 0.04), (-0.15, 0.056, 0.052), (-0.2, 0.054, 0.052), (-0.235, 0.036, 0.036), (-0.245, 0.006, 0.006)]
    n, pts, tones, faces = 26, [], [], []
    for j, (y, w, d) in enumerate(rows):
        for k in range(n):
            a = tau * k / n
            # Long finger bones run down the leather. Between them it hangs in.
            rib = abs(sin(2.5 * (a if a < pi else tau - a)))
            m = 1 - 0.2 * rib * min(1, j / 2)
            seam = max(0, cos(a)) ** 40
            pts.append(put((sin(a) * w * m, y, cos(a) * d * m * (1 - 0.22 * seam))))
            c = blend(0x5E3F33, 0xC08E70, (1 - rib) ** 3)
            tones.append(scale(blend(c, 0x241614, seam), (0.75 + 0.35 * min(1, -y / 0.2)) * lot.uniform(0.94, 1.06)))
            if j:
                a0, b0 = (j - 1) * n + k, (j - 1) * n + (k + 1) % n
                faces.append((a0, a0 + n, b0 + n, b0))
    h.part("Dweller", pts, faces, colors=tones, smooth=True)
    ball = lambda p, r, c, rot=None, n=12, k=8: h.ball(tuple(put(p)), tuple(size * q for q in r), c, "Dweller", spin @ (rot or Q(X, 0)), n, k)
    # A collar of golden fur, then the sleeping face, upside down.
    for k in range(34):
        a = tau * (k + lot.uniform(-0.3, 0.3)) / 34
        root = V((sin(a) * 0.036, -0.205 - 0.014 * (k % 3), cos(a) * 0.036))
        tip = root + V((sin(a) * 0.012, -0.04 + 0.014 * lot.random(), cos(a) * 0.012))
        h.tube([put(root), put(root.lerp(tip, 0.6)), put(tip)], [0.0085 * size, 0.007 * size, 0.001], blend(0x8A4A22, 0xC9823E, lot.random()), "Dweller", 5)
    ball((0, -0.262, 0.012), (0.03, 0.032, 0.033), 0x9A5A2C)
    ball((0, -0.268, 0.043), (0.0145, 0.0135, 0.026), 0x5A3626)
    ball((0, -0.267, 0.066), (0.0085, 0.007, 0.007), 0x1A1112, n=8, k=5)
    for s in (-1, 1):
        ball((0.019 * s, -0.261, 0.036), (0.006, 0.0026, 0.006), 0x120B0B, n=8, k=4)
        h.tube([put((0.02 * s, -0.283, 0.0)), put((0.027 * s, -0.302, -0.002)), put((0.031 * s, -0.322, 0.004))], [0.013 * size, 0.012 * size, 0.0015], 0x4A302A, "Dweller", 7)
        h.tube([put((0.011 * s, 0.018, 0)), put((0.012 * s, -0.004, 0.002)), put((0.016 * s, -0.035, 0))], [0.005 * size, 0.0055 * size, 0.008 * size], 0x2A1D1B, "Dweller", 5)


def bats():
    r, _ = rock()
    lot = Random(17)
    h = Model("Bats")
    up = np.arange(1.2, 3.6, 0.02, dtype=np.float32)
    taken = []
    for _ in range(4000):
        if len(taken) >= 19:
            break
        x, z = lot.gauss(-5.0, 0.42), lot.gauss(-1.75, 0.42)
        d = r.at(np.stack((np.full_like(up, x), up, np.full_like(up, z)), axis=1))
        roof = int(np.argmax(d < 0))
        if d[0] < 0.45 or roof == 0 or any(np.hypot(x - a, z - b) < 0.155 for a, b in taken):
            continue
        taken.append((x, z))
        k = len(taken)
        bat(h, (x, float(up[roof]) + 0.005, z), lot.uniform(1.25, 1.6), lot.uniform(-0.9, 0.9), lot.uniform(-0.12, 0.12), k)
    print("Bats:", len(taken))
    h.finish()


def anemones():
    """Flowers of the sea that carry their own light."""
    _, whole = rock()
    lot = Random(29)
    h = Model("Anemones")
    tones = ((0x29D6C6, 0xD8FFF4), (0x8A4BE8, 0xF0D2FF), (0xF0508C, 0xFFE0EE), (0x52E07A, 0xF2FFD0), (0xFF8A3C, 0xFFF0C4))
    taken = []
    for _ in range(9000):
        if len(taken) >= 30:
            break
        x, z = lot.uniform(-8.1, -3.5), lot.uniform(-2.6, 3.6)
        y = whole.ground(x, z, -0.06)
        if y is None or not -0.85 < y < -0.14 or any((x - a) ** 2 + (z - b) ** 2 < (0.3 if len(taken) % 3 else 0.7) ** 2 for a, b in taken):
            continue
        p = np.array([[x, y, z]], dtype=np.float32)
        n = whole.slope(p)[0]
        if n[1] < 0.25:
            continue
        taken.append((x, z))
        size = lot.uniform(0.75, 1.35) * min(1, 0.45 - 1.1 * y)
        low, high = tones[lot.choice((0, 0, 1, 1, 2, 3, 4))]
        up = (V(n.tolist()) + Y * 0.8).normalized()
        side = up.cross(X).normalized()
        front = side.cross(up)
        at = V((x, y - 0.02, z))
        h.tube([at, at + up * 0.05 * size, at + up * 0.09 * size], [0.06 * size, 0.045 * size, 0.055 * size], scale(low, 0.5), "Glow", 14)
        for ring, count, long in ((0.022, 9, 0.1), (0.038, 14, 0.13), (0.052, 19, 0.15)):
            for k in range(count):
                a = tau * (k + lot.uniform(-0.25, 0.25)) / count
                out = side * cos(a) + front * sin(a)
                tall = long * size * lot.uniform(0.8, 1.15)
                a0 = at + up * 0.085 * size + out * ring * size
                lean = 0.35 + 10 * ring + lot.uniform(-0.12, 0.12)
                mid, end = a0 + up * tall * 0.6 + out * tall * 0.3 * lean, a0 + up * tall * (0.95 - 0.35 * lean) + out * tall * 0.85 * lean
                line = [bez(a0, a0.lerp(mid, 0.6), mid, end, i / 5) for i in range(6)]
                rad = [0.0085 * size, 0.0075 * size, 0.0065 * size, 0.0055 * size, 0.0065 * size, 0.0085 * size]
                h.tube(line, rad, 0xFFFFFF, "Glow", 5, lambda t, b, q, low=low, high=high: (q, blend(low, high, t**2)))
    print("Anemones:", len(taken))
    h.finish()


def flotsam():
    """What the sea has left on the little beach."""
    _, whole = rock()
    lot = Random(41)
    h = Model("Flotsam")
    ground = lambda x, z: whole.ground(x, z, 1.1) or 0.2
    for _ in range(70):
        x, z = lot.uniform(-7.4, -4.0), lot.uniform(-3.4, -1.0)
        y = ground(x, z)
        if not 0.02 < y < 0.6:
            continue
        k = lot.uniform(0.025, 0.07) * (1.7 if lot.random() < 0.12 else 1)
        tone = lot.choice((0xE8DFD0, 0xC9B39A, 0xB98574, 0x8F8A84, 0xF4EDE2, 0xD9A58C))
        h.ball((x, y + 0.2 * k, z), (k, k * 0.55, k * lot.uniform(0.7, 1)), tone, "Walling", Q(Y, lot.uniform(0, 3)), 12, 8)
    # A jar from some old ship, half buried, with a wide mouth.
    x, z = -4.62, -2.25
    turn = Q(Y, 0.9) @ Q(X, 1.16)
    profile = [(0.0, -0.3), (0.05, -0.29), (0.11, -0.2), (0.165, -0.05), (0.175, 0.06), (0.15, 0.17), (0.085, 0.25), (0.06, 0.31), (0.062, 0.37), (0.085, 0.4), (0.082, 0.412), (0.066, 0.405), (0.045, 0.36), (0.045, 0.28), (0.01, 0.2)]
    h.turn("Clay", (x, ground(x, z) + 0.07, z), profile, 0xC46A3C, turn @ Q(X, -pi / 2), 40)
    for s in (-1, 1):
        put = lambda p: V((x, ground(x, z) + 0.07, z)) + turn @ V(p)
        h.tube([put(bez((0.055 * s, 0.35, 0), (0.17 * s, 0.38, 0), (0.18 * s, 0.24, 0), (0.135 * s, 0.17, 0), i / 9)) for i in range(10)], 0.017, 0xB85F34, "Clay", 9)
    # A bleached branch.
    line = [(-6.95, 0.0, -2.75), (-6.72, 0.05, -2.62), (-6.42, 0.03, -2.6), (-6.2, 0.07, -2.45), (-5.98, 0.03, -2.42)]
    base = [V((a, ground(a, c) + 0.045 + b, c)) for a, b, c in line]
    h.tube(base, [0.05, 0.043, 0.036, 0.026, 0.008], 0xD8CBB8, "Wood", 12, lambda t, a, q: (q * (1 + 0.12 * sin(3 * a + 9 * t)), scale(0xFFFFFF, 0.8 + 0.2 * sin(7 * a + 5 * t))))
    h.tube([base[1], base[1] + V((0.05, 0.13, 0.05)), base[1] + V((0.16, 0.2, 0.03))], [0.025, 0.017, 0.005], 0xD8CBB8, "Wood", 9)
    h.finish()


def extras(surface):
    surface("Dweller", 0xFFFFFF, 0, 0.85)
    surface("Glow", 0xFFFFFF, 0, 0.4)
    surface("Paint", 0xFFFFFF, 0, 0.9)
    tree = bpy.data.materials["Paint"].node_tree
    tile = tree.nodes.new("ShaderNodeTexImage")
    tile.image = picture()
    tree.links.new(tile.outputs["Color"], tree.nodes.get("Principled BSDF").inputs["Base Color"])


def build():
    painting()
    bats()
    anemones()
    flotsam()
