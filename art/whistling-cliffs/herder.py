"""What people have left here: a hut, a rope ladder, a reed boat and the salt."""

from math import cos, pi, sin, tau
from random import Random

import numpy as np
import ground
from cliff import shelves, site
from goats import ribbons
from plants import Sheaf, blade
from studio import Model, Q, V, X, Y, Z, bez, frame, scale
from wild import blend

hut_at = (8.45, 6.72, -3.1)


def boulder(h, at, size, colour, rot=None, seed=0, n=9, k=6, mat="Walling"):
    """A field stone: a box that has been rolled about for a long time."""
    r = Random(seed)
    lean = [r.uniform(-1, 1) for _ in range(6)]
    pts, tones, faces = [], [], []
    for j in range(k + 1):
        t = pi * (j / k - 0.5)
        for i in range(n):
            a = tau * i / n
            q = V((cos(a) * cos(t), sin(t), sin(a) * cos(t)))
            m = max(abs(q.x), abs(q.y), abs(q.z))
            q = q * (0.24 + 0.76 / m * 0.84)
            q *= 1 + 0.07 * sin(3 * q.x + 5 * lean[0]) + 0.07 * sin(4 * q.z + 5 * lean[1]) + 0.05 * sin(5 * q.y + 5 * lean[2])
            pts.append((q.x * size[0], q.y * size[1], q.z * size[2]))
            tones.append(scale(0xFFFFFF, 0.72 + 0.3 * max(0, sin(t)) + 0.08 * r.uniform(-1, 1)))
            if j:
                a0, b0 = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.append((a0, a0 + n, b0 + n, b0))
    h.part(mat, pts, faces, colour, colors=tones, smooth=True, at=at, rot=rot)


greys = [0xE9E1D2, 0xD8CCB8, 0xC9BFAF, 0xF0E9DC, 0xCDB79A, 0xB9B2A8, 0xDFC9B4]


def wall(h, line, height, seed, thick=0.17, door=None, taper=0.0):
    """Dry stone, laid in courses. No joint sits above another."""
    r = Random(seed)
    line = [V(p) for p in line]
    lengths = [0.0]
    for a, b in zip(line, line[1:]):
        lengths.append(lengths[-1] + (b - a).length)

    def place(s):
        for i in range(len(line) - 1):
            if s <= lengths[i + 1] or i == len(line) - 2:
                f = (s - lengths[i]) / (lengths[i + 1] - lengths[i])
                return line[i].lerp(line[i + 1], f), (line[i + 1] - line[i]).normalized()

    y, course = 0.0, 0
    while y < height:
        tall = r.uniform(0.1, 0.16) * (1.1 - 0.25 * y / height)
        s = -r.uniform(0, 0.2)
        while s < lengths[-1]:
            long = r.uniform(0.15, 0.33)
            middle = s + long / 2
            s += long
            if not 0 < middle < lengths[-1]:
                continue
            if door and abs(middle - door[0]) < door[1] and y < door[2]:
                continue
            p, way = place(middle)
            turn = Q(Y, np.arctan2(-way.z, way.x) + r.uniform(-0.09, 0.09)) @ Q(X, r.uniform(-0.07, 0.07))
            inward = V((way.z, 0, -way.x)) * taper * y
            boulder(
                h, p + inward + Y * (y + tall / 2) + V((r.uniform(-0.012, 0.012), 0, r.uniform(-0.012, 0.012))),
                (long * 0.53, tall * 0.56, thick * r.uniform(0.9, 1.12)), scale(r.choice(greys), r.uniform(0.82, 1.06)),
                turn, r.randint(0, 9999),
            )
        y += tall * 0.93
        course += 1


def hut():
    h = Model("Hut", hut_at)
    rx, rz, high = 1.12, 0.92, 1.12
    oval = [(rx * cos(a), 0, rz * sin(a)) for a in (tau * i / 40 + pi / 2 + 0.2 for i in range(41))]
    around = sum((V(a) - V(b)).length for a, b in zip(oval, oval[1:]))
    wall(h, oval, high, 4, door=(around * 0.968, 0.26, 0.86), taper=0.07)
    # Inside it is dark. Nobody can look round this corner.
    h.turn("Clay", (0, 0, 0), [(0.8, 0.02), (0.76, 1.1)], 0x1B120E, rot=Q(X, -pi / 2), n=30)
    face = tau * 0.968 + pi / 2 + 0.2
    d, out = V((rx * cos(face), 0, rz * sin(face))), V((cos(face) * rz, 0, sin(face) * rx)).normalized()
    side = V((out.z, 0, -out.x))
    for s in (-1, 1):
        h.tube([d + side * s * 0.25 + Y * y + out * (0.02 - 0.03 * y) for y in (-0.05, 0.3, 0.6, 0.92)], [0.045, 0.04, 0.038, 0.042], 0xA58E72, "Wood", 9)
    h.tube([d + side * s * 0.42 + Y * (0.91 + 0.02 * s) - out * 0.02 for s in (-1, -0.3, 0.4, 1)], [0.05, 0.056, 0.052, 0.047], 0x9C8468, "Wood", 9)
    # A door of driftwood boards, once painted with dragon's blood.
    turn = Q(Y, np.arctan2(out.x, out.z) + 0.75)
    hinge = d - side * 0.22 + out * 0.06
    for k in range(5):
        c = blend(0xA3231F, 0xC98A6A, [0.1, 0.45, 0.2, 0.05, 0.6][k])
        h.box(hinge + turn @ V((0.045 + 0.088 * k, 0.43 + 0.008 * (k % 2), 0)), (0.082, 0.82 - 0.02 * (k % 3), 0.028), c, "Wood", 0.008, turn)
    for y in (0.2, 0.66):
        h.box(hinge + turn @ V((0.22, y, 0.024)), (0.42, 0.055, 0.02), 0x8E5A44, "Wood", 0.006, turn)
    h.finish()

    # Thatch of palm straw, roped down against the wind with hanging stones.
    s, r = Sheaf("Thatch", hut_at), Random(8)
    top = 1.66
    rows = 24

    def roof(f, a):
        swell = f ** 0.9
        return V(((rx + 0.3) * swell * cos(a), top - 0.74 * f**1.7, (rz + 0.3) * swell * sin(a)))

    for j in range(rows):
        f = 1 - j / rows * 0.94
        n = int(36 + 190 * f)
        for i in range(n):
            a = tau * (i + r.random() * 0.8) / n
            g = f + r.uniform(-0.03, 0.03)
            p, q = roof(max(0.02, g - 0.24), a), roof(min(1.12, g + 0.03), a + r.uniform(-0.03, 0.03))
            way = q - p
            c = blend(0xD9B878, 0x9C7E50, r.random() ** 1.5)
            c = scale(c, r.uniform(0.84, 1.1))
            blade(s, p + Y * r.uniform(0.02, 0.045), way, (0, 0.012, 0), way.length * r.uniform(0.95, 1.2), 0.034, (scale(c, 0.55), c, scale(c, 1.12)), 0.1 if f > 0.9 else 0, "Straw", V((-sin(a), 0, cos(a))))
    s.finish()
    h = Model("Ropes", hut_at)
    lift = lambda f, a: roof(f, a) + Y * 0.062
    h.turn("Straw", (0, top + 0.02, 0), [(0.17, -0.03), (0.16, 0.05), (0.06, 0.13), (0.02, 0.15)], 0xB08B52, rot=Q(X, -pi / 2), n=16)
    for k in range(9):
        a = tau * k / 9 + 0.2
        path = [lift(0.12 + 0.93 * i / 9, a) for i in range(10)]
        path.append(path[-1] + V((0.02 * cos(a), -0.07, 0.02 * sin(a))))
        end = path[-1] + V((0, -0.24 - 0.08 * sin(3 * k), 0))
        h.tube(path + [end], 0.0125, 0x8A6E48, "Straw", 6, lambda t, b, q: (q * (1 + 0.16 * sin(3 * b + 210 * t)), scale(0xFFFFFF, 1 + 0.2 * sin(3 * b + 210 * t))))
        boulder(h, end - Y * 0.07, (0.085, 0.1, 0.08), greys[k % 7], None, 70 + k)
        h.pipe(end - Y * 0.07, 0.083, 0.012, 0x8A6E48, "Straw", Q(Y, a), 14, k=5)
    for f in (0.5, 0.86):
        h.tube([lift(f, tau * i / 40) for i in range(41)], 0.011, 0x8A6E48, "Straw", 6)
    h.finish()

    # In the yard: a washing line, and the pots for the red resin.
    h = Model("Yard", (0, 0, 0))
    _, whole = ground.rock(ground.draft)
    y = lambda x, z: whole.ground(x, z, 8.4) or 6.7
    # The herder's line with wool that was washed red, blue and saffron.
    a, b = V((7.1, y(7.1, -1.75), -1.75)), V((9.75, y(9.75, -1.6), -1.6))
    for p, tip in ((a, V((-0.06, 1.18, 0))), (b, V((0.07, 1.12, 0)))):
        h.tube([p - Y * 0.12, p + tip * 0.5 + X * 0.02, p + tip], [0.034, 0.028, 0.024], 0xB6A184, "Wood", 9)
    p, q = a + V((-0.05, 1.1, 0)), b + V((0.06, 1.05, 0))
    rope = [p.lerp(q, i / 16) - Y * 0.2 * (1 - (i / 8 - 1) ** 2) for i in range(17)]
    h.tube(rope, 0.009, 0x8A6E48, "Straw", 6)
    pots = [((9.55, -2.35), 0.17, 0xB5603C), ((9.82, -2.62), 0.12, 0xC57A4E), ((9.3, -2.1), 0.1, 0x9A4B30)]
    for k, ((x, z), size, colour) in enumerate(pots):
        profile = [(0.5, 0), (0.62, 0.05), (0.92, 0.5), (1, 0.85), (0.9, 1.2), (0.6, 1.48), (0.5, 1.6), (0.56, 1.72), (0.62, 1.78), (0.52, 1.78), (0.44, 1.62), (0.42, 1.5)]
        h.turn("Clay", (x, y(x, z) - 0.01, z), [(a * size, b * size) for a, b in profile], colour, Q(X, -pi / 2), 26)
        h.ball((x, y(x, z) + 1.5 * size, z), (0.44 * size, 0.44 * size, 0.1 * size), 0x8E1216, "Resin", Q(X, -pi / 2), 16, 6)
        for j in range(3):
            t = 2.2 * j + k
            h.tube([V((x + size * m * cos(t), y(x, z) + size * n, z + size * m * sin(t))) for m, n in ((0.6, 1.77), (0.66, 1.62), (0.86, 1.25), (0.99, 0.95 - 0.1 * j))], [0.012, 0.011, 0.012, 0.016], 0xA0141A, "Resin", 6)
    h.finish()
    for k, (t, colour) in enumerate(((3, 0xC8202E), (6, 0xF3EAD8), (9, 0x1C8FA6), (12, 0xF2B233))):
        banner(f"Washing{k}", rope[t], rope[t + 2], 0.5 - 0.05 * (k % 2), colour)


def banner(name, a, b, drop, colour, folds=3.0):
    """A cloth with one free edge. Its alpha tells how loosely each point hangs."""
    s = Sheaf(name, a)
    a0, b0 = V((0, 0, 0)), V(b) - V(a)
    n, m = 12, 10
    pts, cols = [], []
    for j in range(m + 1):
        f = j / m
        for i in range(n + 1):
            t = i / n
            wave = 0.035 * f * sin(folds * tau * t + 1.4 * f)
            pts.append(a0.lerp(b0, t) - Y * drop * f + Z * wave)
            stripe = 0.72 if 0.72 < f < 0.8 or 0.86 < f < 0.9 else 1.0
            cols.append((*scale(blend(0xFFF1DC, colour, 0.12) if stripe < 1 else colour, 0.92 + 0.14 * sin(folds * tau * t)), f))
    faces = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)]
    s.add("Banner", pts, faces, cols)
    s.finish()


def ladder():
    r, whole = ground.rock(ground.draft)
    h = Model("Ladder")
    x0 = 7.55
    ys = np.arange(6.95, 0.35, -0.12)
    zs = np.arange(5.5, -3.2, -0.04)
    hang, z = [], -2.0
    for y in ys:
        d = min((np.argmax(r.at(np.stack((np.full_like(zs, x0 + dx), np.full_like(zs, y), zs), axis=1)) < 0) or len(zs) - 1) for dx in (-0.2, 0, 0.2))
        # Rope hangs straight from the outermost lip it has touched so far.
        z = max(z, float(zs[d]) + 0.07)
        hang.append((float(y), z))
    foot = whole.ground(x0, hang[-1][1], 1.5) or 0.3
    hang = [(y, z) for y, z in hang if y > foot]
    sway = lambda y: 0.05 * sin(1.1 * y)
    for s in (-1, 1):
        path = [V((x0 + s * 0.2 + sway(y), y, z)) for y, z in hang]
        path.insert(0, path[0] + V((0.02 * s, 0.05, -0.5)))
        post = path[0] + V((0.03 * s, 0.02, -0.5))
        post.y = max(post.y, (whole.ground(post.x, post.z, 8.6) or 0) + 0.12)
        path.insert(0, post)
        h.tube(path, 0.021, 0xC2A06A, "Straw", 7, lambda t, a, q: (q * (1 + 0.15 * sin(3 * a + 300 * t)), scale(0xFFFFFF, 1 + 0.2 * sin(3 * a + 300 * t))))
        h.tube([path[0] + V((0, -0.3, 0)), path[0] + V((0, 0.0, 0)), path[0] + V((-0.02 * s, 0.4, -0.02))], [0.045, 0.04, 0.034], 0xA58E72, "Wood", 9)
        h.pipe(path[0] + Y * 0.03, 0.044, 0.017, 0xC2A06A, "Straw", Q(X, pi / 2), 12)
    for k, (y, z) in enumerate(hang[2::2]):
        tilt = 0.02 * sin(4.3 * k)
        a, b = V((x0 - 0.27 + sway(y), y - tilt, z)), V((x0 + 0.27 + sway(y), y + tilt, z + 0.01))
        h.tube([a, a.lerp(b, 0.5) - Y * 0.008, b], [0.021, 0.024, 0.02], scale(0xB99A74, 0.86 + 0.13 * sin(7 * k)), "Wood", 8)
        for s in (-0.2, 0.2):
            h.ball((x0 + s + sway(y), y, z), (0.036, 0.034, 0.036), 0xD0B07A, "Straw", None, 9, 6)
    h.finish()


def boat():
    """Four bundles of reed, tied and curled up at both ends."""
    h = Model("Boat")

    def bundle(x, lift, r, ends, colour):
        n = 30
        path, rad = [], []
        for i in range(n + 1):
            t = 2 * i / n - 1
            e = abs(t)
            path.append(V((x * (1 - e**3.0), lift + 0.12 * e**2 + ends * e**4.6, t * (1.36 - 0.12 * e**4))))
            rad.append(r * (1 - 0.8 * e**3.2) + 0.008)

        def reed(t, a, q):
            stalk = cos(17 * a + 1.3 * sin(9 * t))
            bind = min(abs((t * 11) % 1 - 0.5) * 12, 1)
            return q * (1 + 0.045 * stalk) * (0.9 + 0.1 * bind), scale(0xFFFFFF, (0.86 + 0.22 * stalk) * (0.8 + 0.2 * bind))

        h.tube(path, rad, colour, "Straw", 52, reed)
        for k in range(12):
            f = k / 11.0 * 0.92 + 0.04
            j = min(n - 1, int(f * n))
            at = path[j].lerp(path[j + 1], f * n - j)
            way = (path[j + 1] - path[j]).normalized()
            h.pipe(at, (rad[j] + (rad[j + 1] - rad[j]) * (f * n - j)) * 0.96, 0.011, 0x7A4F2C, "Straw", Z.rotation_difference(way), 26, k=5)

    for s in (-1, 1):
        bundle(0.18 * s, 0.02, 0.18, 0.62, 0xD8AE62)
        bundle(0.33 * s, 0.2, 0.085, 0.46, 0xE4C27A)
    # Mast and yard for a sail with three corners, a paddle and the catch.
    h.tube([(0, 0.05, 0.12), (0.004, 0.9, 0.12), (0.012, 1.72, 0.13)], [0.036, 0.031, 0.021], 0xA98E6A, "Wood", 10)
    tack, clew, peak = V((0.05, 0.6, 1.16)), V((0.05, 0.62, -0.98)), V((0.05, 2.5, -0.62))
    h.tube([tack.lerp(peak, t) + Z * 0.05 * sin(pi * t) for t in (-0.04, 0.25, 0.5, 0.75, 1.03)], [0.015, 0.021, 0.023, 0.019, 0.011], 0xB79C76, "Wood", 9)
    s = Sheaf("Sail")
    n = 22
    pts, cols, faces, index = [], [], [], {}
    for j in range(n + 1):
        for i in range(n + 1 - j):
            u, v = i / n, j / n
            w = 1 - u - v
            belly = 27 * u * v * w * 0.32 + 0.9 * u * w * 0.12
            seam = abs((v * 9) % 1 - 0.5) > 0.44
            red = 0.34 < v < 0.45 or 0.5 < v < 0.535
            c = scale(0xB4202A if red else 0xF7ECD8, 0.86 if seam else 1.0)
            index[i, j] = len(pts)
            pts.append(tack * w + clew * u + peak * v + X * (belly + 0.012))
            cols.append((*c, 0.25 * u * (1 - u) + 0.3 * u * v))
    for j in range(n):
        for i in range(n - j):
            faces.append((index[i, j], index[i, j + 1], index[i + 1, j]))
            if i + j < n - 1:
                faces.append((index[i + 1, j], index[i, j + 1], index[i + 1, j + 1]))
    s.add("Banner", pts, faces, cols)
    s.finish()
    h.tube([clew, V((0.02, 0.42, -1.1))], 0.007, 0x8A6E48, "Straw", 5)
    for s in (-1, 1):
        h.tube([(0.01, 1.66, 0.13), (0.17 * s, 0.9, 0.0), (0.33 * s, 0.26, -0.12)], 0.006, 0x8A6E48, "Straw", 5)
    turn = Q(Y, 0.14) @ Q(X, -0.08)
    h.tube([V((0.16, 0.28, -0.66)) + turn @ V((0, 0, t)) for t in (0, 0.4, 0.86)], [0.014, 0.016, 0.014], 0xB79C76, "Wood", 8)
    h.box(V((0.16, 0.28, -0.66)) + turn @ V((0, 0, -0.12)), (0.12, 0.018, 0.3), 0xAD2A24, "Wood", 0.02, turn)
    h.turn("Straw", (-0.02, 0.17, -0.42), [(0.1, 0), (0.15, 0.06), (0.165, 0.14), (0.16, 0.17), (0.145, 0.16), (0.12, 0.05)], 0xB88B4C, Q(X, -pi / 2), 26)
    r = Random(3)
    for k in range(9):
        a, d = 2.4 * k, 0.034 * k**0.5
        h.ball((-0.02 + d * cos(a), 0.33 + 0.02 * (k < 3), -0.42 + d * sin(a)), (0.046,) * 3, r.choice([0xC92A2A, 0xE0523A, 0xB51F35]), "Resin", None, 12, 8)
    h.finish()


def salt():
    """Rose salt grows in cubes. A peg beside it holds wool and a ribbon."""
    for i, ledge in enumerate(site["home"]):
        cx, cy, cz = shelves[ledge]
        s = -1 if ledge % 5 == 4 else 1
        r = Random(41 + i)
        h = Model(f"Salt{i}", (cx + 0.86 * s, cy, cz + 0.06))
        boulder(h, (0, 0.03, 0), (0.24, 0.07, 0.2), 0xCDB9A6, Q(Y, i), 60 + i, 14, 8)
        for k in range(15):
            a = 2.4 * k + i
            d = 0.055 * (k + 0.2) ** 0.42 * (k > 0)
            size = (0.2 - 0.0085 * k) * r.uniform(0.85, 1.1)
            y = 0.12 + (0.2 if k == 0 else r.uniform(0.0, 0.3 - 0.016 * k))
            turn = Q(Y, r.uniform(-0.5, 0.5)) @ Q(X, r.uniform(-0.35, 0.35)) @ Q(Z, r.uniform(-0.35, 0.35))
            c = blend(0xFFB7B4, 0xE8607E, r.random())
            hopper(h, V((d * cos(a), y, d * sin(a) * 0.8)), size, c, turn)
        h.finish()
        h = Model(f"Token{i}", (cx + 1.0 * s, cy, cz - 0.5))
        h.tube([(0, -0.1, 0), (0.02 * s, 0.5, 0.01), (-0.02 * s, 0.98, 0.04), (-0.12 * s, 1.2, 0.1)], [0.036, 0.03, 0.026, 0.017], 0xB59E80, "Wood", 9)
        h.pipe((-0.02 * s, 0.98, 0.04), 0.03, 0.014, ribbons[i], "Cloth", Q(X, pi / 2), 14)
        h.finish()
        tuft(f"Tuft{i}", V((cx + 0.95 * s, cy + 1.02, cz - 0.42)), [0xF6EEDF, 0x7B4323, 0x15110F][i], i)
        ribbon(f"Pennant{i}", V((cx + 0.98 * s, cy + 0.98, cz - 0.43)), ribbons[i], s)


def hopper(h, at, size, colour, rot):
    """A salt cube whose faces grow in steps from the edges."""
    pts, faces, tones = [], [], []
    for axis in range(3):
        for sign in (-1, 1):
            u, v = [k for k in range(3) if k != axis]
            for j, (w, d) in enumerate(((1, 0.93), (0.93, 1), (0.66, 1), (0.6, 0.88), (0.34, 0.88), (0.3, 0.78))):
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    p = [0, 0, 0]
                    p[axis], p[u], p[v] = sign * d, a * w, b * w
                    if j == 0:
                        p[axis] = sign * 0.93
                    pts.append([k * size / 2 for k in p])
                    tones.append(scale(0xFFFFFF, (1.1, 1.2, 1.05, 0.72, 0.92, 0.66)[j]))
            base = len(pts) - 24
            flip = (sign > 0) == (axis == 1)
            for j in range(5):
                for i in range(4):
                    f = (base + j * 4 + i, base + j * 4 + (i + 1) % 4, base + j * 4 + 4 + (i + 1) % 4, base + j * 4 + 4 + i)
                    faces.append(tuple(reversed(f)) if flip else f)
            f = tuple(range(base + 20, base + 24))
            faces.append(tuple(reversed(f)) if flip else f)
    h.part("Salt", pts, faces, colour, colors=tones, at=at, rot=rot)


def tuft(name, at, colour, seed):
    s, r = Sheaf(name, at), Random(seed)
    for k in range(260):
        a = r.uniform(0, tau)
        way = V((cos(a) * 0.8, r.uniform(-1.3, 0.35), sin(a) * 0.8 + 0.3))
        p = V((r.uniform(-0.05, 0.05), r.uniform(-0.05, 0.05), r.uniform(-0.03, 0.05)))
        c = scale(blend(colour, 0xFFFFFF, 0.06), r.uniform(0.7, 1.2))
        blade(s, p, way, (r.uniform(-0.04, 0.07), -0.06, r.uniform(-0.04, 0.04)), r.uniform(0.09, 0.2), 0.011, (scale(c, 0.6), c, scale(c, 1.15)), 0.5, "Banner")
    s.finish()


def ribbon(name, at, colour, side):
    """The sign of a goat: the same ribbon as on its bell."""
    s = Sheaf(name, at)
    for k, (long, fall) in enumerate(((0.62, 0.3), (0.5, 0.42))):
        n = 16
        pts, cols = [], []
        for i in range(n + 1):
            t = i / n
            w = 0.052 * (1 - 0.15 * t)
            x = long * t
            y = -fall * t**1.5 + 0.03 * sin(7 * t + 2 * k)
            z = 0.05 + 0.05 * sin(6 * t + k) + 0.03 * k
            for b in (-1, 1):
                notch = 0.06 if i == n and b > 0 else 0
                pts.append(V((x - notch, y + b * w, z + 0.02 * b * sin(5 * t))))
                cols.append((*scale(colour, 0.95 + 0.25 * sin(6 * t + k)), t))
        s.add("Banner", pts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], cols)
    s.finish()


def build():
    hut()
    ladder()
    boat()
    salt()
