"""A sleeping figure in marble, one arm over the head, wrapped in heavy folds.

Three lumps of clay: a coarse one for the body and its cloth, a finer one for
the arms and the finest for the head. The folds are pressed into the clay before the skin comes
off, so they have real depth for the low sun to run into.
"""

import numpy as np
from math import cos, pi, sin
from gates import around, cornice
from mason import *
from sculpt import Clay, bell, ramp, rows


def skin_of(clay, triangles, paint="marble", value=0.55, smooth=1):
    p, f, n = clay.skin(triangles, smooth)
    tri = np.array([t[:3] for t in f] + [(t[0], t[2], t[3]) for t in f if len(t) == 4])
    s = Shape(p, n, tri, paint, value)
    return s


def ridged(x):
    """Rounded ridges with narrow valleys between them, like cloth that hangs.
    The valleys keep a small radius, or the clay cannot hold their line."""
    return (np.sqrt(np.sin(x) ** 2 + 0.035) - 0.187) / 0.83


def clay_noise(p, size, seed):
    shape = p.shape[:-1]
    return noise(p.reshape(-1, 3), size, seed).reshape(shape)


def around_axis(p, a, b):
    """Share along a line, angle about it and distance from it."""
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    d = b - a
    l = np.linalg.norm(d)
    d = d / l
    q = p - a
    t = q @ d
    side = unit(np.cross(d, (0, 1, 0)))
    up = np.cross(side, d)
    return t / l, np.arctan2(q @ side, q @ up), np.hypot(q @ side, q @ up)


def body():
    c = Clay((-1.12, -0.03, -0.5), (1.32, 0.9, 0.56), 0.0092)
    # A bed of rock under a heavy cloth. It rises towards the shoulders and
    # carries the whole back.
    c.press((0.05, 0.02, 0.0), (1.16, 0.1, 0.44), soft=0.02)
    c.press((-0.78, 0.12, 0.02), (0.3, 0.3, 0.36), soft=0.1)
    c.press((-0.8, 0.3, -0.06), (0.2, 0.17, 0.26), soft=0.12)
    c.press((-0.42, 0.2, -0.05), (0.36, 0.22, 0.31), soft=0.12)
    c.press((-0.12, 0.12, 0.0), (0.4, 0.16, 0.34), soft=0.12)
    # Trunk, half turned to the viewer.
    c.press((0.06, 0.29, 0.0), (0.22, 0.2, 0.2), soft=0.05)
    c.press((-0.2, 0.41, 0.02), (0.17, 0.145, 0.15), soft=0.09)
    c.press((-0.4, 0.545, 0.03), (0.16, 0.17, 0.17), soft=0.08)
    c.press((-0.385, 0.56, 0.165), (0.066, 0.07, 0.06), soft=0.05)
    c.press((-0.32, 0.49, 0.175), (0.066, 0.066, 0.055), soft=0.05)
    c.press((-0.49, 0.67, -0.12), (-0.47, 0.67, 0.17), 0.075, 0.072, soft=0.06)
    c.press((-0.5, 0.69, 0.03), (-0.6, 0.8, 0.06), 0.06, 0.055, soft=0.04)
    # Thighs and shins, one knee drawn up over the other leg.
    c.press((0.08, 0.31, 0.09), (0.56, 0.44, 0.17), 0.145, 0.098, soft=0.06)
    c.press((0.56, 0.44, 0.17), (0.98, 0.19, 0.13), 0.094, 0.056, soft=0.04)
    c.press((0.08, 0.24, -0.07), (0.62, 0.25, 0.01), 0.14, 0.1, soft=0.06)
    c.press((0.62, 0.25, 0.01), (1.08, 0.15, 0.0), 0.095, 0.055, soft=0.04)
    # The cloth spans the hollows between the legs and falls to the couch.
    c.press((0.3, 0.2, 0.12), (0.86, 0.16, 0.12), 0.18, 0.12, soft=0.12)
    c.press((0.2, 0.13, 0.24), (0.94, 0.1, 0.24), 0.11, 0.075, soft=0.1)
    c.press((-0.1, 0.15, 0.22), (0.3, 0.13, 0.27), 0.12, 0.1, soft=0.1)
    p = c.p
    t, a, r = around_axis(p, (0.0, 0.3, 0.05), (1.05, 0.14, 0.09))
    wobble = clay_noise(p, 0.21, 4)
    fine = clay_noise(p, 0.09, 9)
    legs = ramp(-0.1, 0.12, t) * (1 - ramp(0.93, 1.02, t))
    folds = 0.036 * ridged(a * 4.6 + 1.5 * t + 0.9 * wobble) + 0.015 * ridged(a * 10 - 1.7 * t + 1.5 * wobble + 0.5 * fine)
    # A few long ones run across from the raised knee to the hip.
    swag = 0.013 * ridged(17 * (p[..., 1] - 0.35 * p[..., 0] + 0.1 * wobble) + 2.2 * p[..., 2]) * bell(t, 0.36, 0.26)
    c.d = c.d - legs * (folds * ramp(0.03, 0.15, r) + swag * (p[..., 2] > 0)) + 0.012 * legs
    # Fine pleats over the chest, gathered under a girdle.
    t2, a2, r2 = around_axis(p, (0.0, 0.3, 0.02), (-0.5, 0.68, 0.02))
    chest = ramp(0.12, 0.3, t2) * (1 - ramp(0.86, 1.0, t2)) * (p[..., 0] > -0.56)
    c.d = c.d - chest * 0.014 * ridged(a2 * 9 + 1.9 * wobble + 1.4 * t2)
    # The cloth over the rock falls to the front in long folds.
    head = ramp(-0.02, -0.3, p[..., 0]) * ramp(0.02, 0.2, p[..., 2]) * (1 - ramp(0.33, 0.45, p[..., 1]))
    fan = p[..., 0] + 0.35 * (p[..., 0] + 0.62) * (0.4 - p[..., 1])
    deep = 0.7 + 0.45 * clay_noise(p, 0.3, 17)
    drape = 0.026 * ridged(fan * 15 + 2.4 * wobble + 0.4 * fine) + 0.013 * ridged(fan * 37 + 3.3 * wobble + 0.8 * fine)
    c.d = c.d - head * deep * drape * ramp(0.47, 0.24, p[..., 1])
    # Creases where it lies on the plinth.
    low = (1 - ramp(0.09, 0.15, p[..., 1])) * ramp(0.33, 0.4, np.abs(p[..., 2]))
    c.d = c.d - low * 0.008 * ridged(p[..., 0] * 21 + wobble)
    c.floor(0.0)
    # Feet, side by side.
    for z, x, y in ((0.13, 1.0, 0.17), (0.0, 1.1, 0.13)):
        c.press((x, y, z), (x + 0.13, y - 0.06, z + 0.045), 0.045, 0.034, soft=0.03)
        for k in range(5):
            c.press((x + 0.13, y - 0.055, z + 0.02 + 0.014 * k), (x + 0.172 - 0.007 * k, y - 0.068, z + 0.024 + 0.0155 * k), 0.013, 0.0105, soft=0.008)
    return skin_of(c, 72000, smooth=2)


def head():
    """The sleeping face, in the finest clay of the island."""
    c = Clay((-0.86, 0.66, -0.15), (-0.47, 1.06, 0.27), 0.0026)
    q = turn((0, 0, 1), 0.52) @ turn((0, 1, 0), 0.38)
    o = np.array((-0.655, 0.885, 0.085))

    def at(x, y, z):
        return tuple(o + q @ np.array((x, y, z)))

    from mathutils import Matrix

    rot = Matrix(q.tolist()).to_quaternion()
    # Skull, face and chin. The face looks along its own +Z.
    c.press(at(0, 0.015, -0.014), (0.079, 0.1, 0.097), rot=rot, soft=0.02)
    c.press(at(0, -0.022, 0.02), (0.061, 0.083, 0.069), rot=rot, soft=0.04)
    c.press(at(0, -0.09, 0.05), (0.024, 0.017, 0.022), rot=rot, soft=0.035)
    for s in (-1, 1):
        c.press(at(s * 0.035, -0.029, 0.055), (0.024, 0.021, 0.019), rot=rot, soft=0.04)
        c.carve(at(s * 0.032, 0.006, 0.093), (0.021, 0.011, 0.0135), rot=rot, soft=0.02)
    # A straight Greek nose runs down from the brow.
    c.press(at(0, 0.032, 0.0775), at(0, -0.029, 0.0945), 0.0078, 0.0088, soft=0.014)
    for s in (-1, 1):
        c.press(at(s * 0.0083, -0.0325, 0.0855), (0.0068, 0.0055, 0.0078), rot=rot, soft=0.005)
        c.press(at(s * 0.011, 0.0265, 0.0815), at(s * 0.05, 0.024, 0.0645), 0.004, 0.003, soft=0.014)
        # A closed lid, and the line where it meets the lower one.
        c.press(at(s * 0.0325, 0.0035, 0.0665), (0.0185, 0.0105, 0.013), rot=rot, soft=0.005)
        seam = []
        for k in range(9):
            u = k / 8
            x, y = 0.0165 + 0.033 * u, 0.0005 - 0.0052 * sin(pi * u) - 0.0015 * u
            z = 0.0665 + 0.013 * max(0.0, 1 - ((x - 0.0325) / 0.0185) ** 2 - ((y - 0.0035) / 0.0105) ** 2) ** 0.5
            seam.append(at(s * x, y, z + 0.0006))
        for a, b in zip(seam, seam[1:]):
            c.carve(a, b, 0.0019, 0.0019, soft=0.002)
    # The mouth, at rest.
    for s in (-1, 1):
        c.press(at(s * 0.002, -0.0535, 0.0815), at(s * 0.0195, -0.0572, 0.0735), 0.0045, 0.002, soft=0.005)
    c.press(at(-0.0095, -0.0635, 0.0788), at(0.0095, -0.0635, 0.0788), 0.0052, 0.0052, soft=0.007)
    for s in (-1, 1):
        c.carve(at(0, -0.0585, 0.0865), at(s * 0.0215, -0.0588, 0.0765), 0.0019, 0.0013, soft=0.002)
    c.press(at(0, -0.08, -0.02), at(0.05, -0.2, -0.05), 0.05, 0.056, soft=0.03)
    # Hair, combed back in waves from a parting to a knot at the nape.
    local = (c.p - o) @ q
    x, y, z = local[..., 0], local[..., 1], local[..., 2]
    shell = np.linalg.norm((local - rows((0, 0.018, -0.02))) / rows((0.094, 0.11, 0.108)), axis=-1)
    hair = (shell - 1) * 0.095
    line = ramp(0.004, -0.004, z - (0.062 - 0.42 * np.maximum(0, np.abs(x) - 0.012)) - 0.35 * (y - 0.075))
    hair = np.where((y > 0.05) | (z < 0.045), hair, 0.05) + 0.05 * (1 - np.clip(line, 0, 1))
    angle = np.arctan2(np.abs(x) + 0.004, y + 0.02)
    sway = 0.6 * clay_noise(c.p, 0.05, 2)
    waves = ridged(angle * 9 + 1.1 * np.sin(z * 50) + sway)
    strands = ridged(angle * 27 + 3.1 * np.sin(z * 50) + 2.2 * sway)
    c.add(hair - 0.003 - 0.0095 * waves - 0.0028 * strands, 0.005)
    c.press(at(0, 0.0, -0.125), (0.043, 0.04, 0.034), rot=rot, soft=0.02)
    # A ribbon.
    band = np.maximum(np.abs(z - 0.022 + 0.35 * y) - 0.0068, np.abs(shell - 1.05) * 0.095 - 0.0055)
    c.add(np.where(y > -0.01, band, 1.0), 0.003)
    # Heavy coils of hair over the ears.
    for s in (-1, 1):
        for k in range(5):
            u = k / 4
            c.press(at(s * (0.086 + 0.004 * sin(pi * u)), 0.045 - 0.1 * u, 0.012 - 0.075 * u), (0.021, 0.022, 0.026), rot=rot, soft=0.008)
    return skin_of(c, 46000, smooth=2)


def arms():
    c = Clay((-1.02, 0.36, -0.22), (-0.36, 1.2, 0.32), 0.005)
    # The round of the shoulders and the foot of the neck.
    c.press((-0.455, 0.655, 0.145), (0.078, 0.082, 0.072), soft=0.05)
    c.press((-0.5, 0.655, -0.02), (0.08, 0.075, 0.08), soft=0.05)
    c.press((-0.5, 0.69, 0.05), (-0.565, 0.765, 0.065), 0.07, 0.036, soft=0.05)
    # The arm that lies over the head.
    c.press((-0.46, 0.68, 0.16), (-0.5, 1.03, 0.13), 0.058, 0.047, soft=0.03)
    c.press((-0.5, 1.03, 0.13), (-0.775, 1.035, 0.03), 0.0455, 0.029, soft=0.02)
    hand(c, (-0.775, 1.035, 0.03), (-0.862, 0.985, 0.0), (0.02, 0.05, 1.0), 0.0)
    # The arm she leans on, with the back of the hand against her cheek.
    c.press((-0.53, 0.64, -0.04), (-0.86, 0.47, 0.1), 0.056, 0.048, soft=0.03)
    c.press((-0.86, 0.47, 0.1), (-0.8, 0.715, 0.115), 0.047, 0.029, soft=0.02)
    hand(c, (-0.8, 0.715, 0.115), (-0.765, 0.82, 0.11), (0.3, 0.0, 1.0), 0.25)
    return skin_of(c, 34000, smooth=2)


def hand(c, wrist, palm, across, curl):
    w, p, a = np.array(wrist), np.array(palm), unit(across)
    way = unit(p - w)
    a = unit(a - way * (a @ way))
    out = np.cross(way, a)
    mid = w - way * 0.03
    for k in range(4):
        s = (k - 1.5) * 0.0165
        root = p + a * s * 1.06
        c.press(tuple(mid + a * s * 0.62), tuple(root), 0.0175, 0.0128, soft=0.022)
        long = (0.058, 0.066, 0.062, 0.049)[k]
        one = root + unit(way + out * curl * 0.5 + a * s * 2) * long * 0.55
        two = one + unit(way + out * (curl + 0.35)) * long * 0.5
        c.press(tuple(root), tuple(one), 0.0114, 0.0098, soft=0.004)
        c.press(tuple(one), tuple(two), 0.0098, 0.0074, soft=0.003)
    thumb = w + (p - w) * 0.3 + a * 0.028
    c.press(tuple(thumb - a * 0.012), tuple(thumb + way * 0.035 + a * 0.016), 0.0125, 0.0105, soft=0.01)
    c.press(tuple(thumb + way * 0.035 + a * 0.016), tuple(thumb + way * 0.066 + a * 0.012), 0.0105, 0.0078, soft=0.005)


def fringe():
    """The end of the cloth hangs over the front of the plinth, longest in the
    middle, with a hem that swings in and out along the folds."""
    m, k = 150, 40
    p = np.zeros((k, m, 3))
    u = np.linspace(0, 1, m)
    # Broad folds and narrow ones, never two alike.
    way = u * 19 + 1.5 * np.sin(u * 5.3 + 0.6)
    small = u * 47 + 2.6 * np.sin(u * 7.1)
    long = 0.21 + 0.2 * np.sin(pi * np.clip(u * 0.9 + 0.06, 0, 1)) ** 0.8 + 0.03 * np.sin(u * 9 + 1)
    for i in range(k):
        t = i / (k - 1)
        over = min(1.0, t / 0.2)
        drop = max(0.0, (t - 0.17) / 0.83)
        free = ramp(0.0, 0.5, drop)
        broad = ridged(way + 0.5 * np.sin(drop * 2.4 + 3 * u))
        fold = 0.036 * broad * (0.35 + 0.65 * free) + 0.013 * ridged(small + 0.9 * drop) * (0.4 + 0.6 * free)
        # The folds swing sideways as well, so that one laps over the next.
        x = -0.24 + 0.76 * u + 0.05 * (u - 0.5) * drop + 0.014 * np.sin(2 * way) * free
        y = 0.052 - 0.034 * over + 0.3 * fold - drop * (long + 0.012 * np.cos(2 * way))
        z = 0.38 + 0.222 * sin(over * pi / 2) + fold - 0.018 * sin(pi * drop)
        p[i] = np.stack((x, np.broadcast_to(y, m), np.broadcast_to(z, m)), 1)
    n = unit(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0)))
    n = n * np.sign(n[..., 2:3] + 1e-6)
    front = grid(p, n, "marble", 0.55)
    q = p.copy()
    q[..., 2] -= 0.016
    q[..., 1] -= 0.004
    parts = [front, grid(q, -n, "marble", 0.35)]
    # The thickness of the cloth, along the hem and down both sides.
    for one, two, way_ in ((p[-1], q[-1], (0, -1, 0.35)), (p[:, 0], q[:, 0], (-1, 0, 0.35)), (p[:, -1], q[:, -1], (1, 0, 0.35))):
        rim = np.stack((one, two))
        parts.append(grid(rim, np.broadcast_to(unit(np.array(way_, dtype=float)), rim.shape), "marble", 0.5))
    return join(parts)


def build(dims):
    x, y, z, angle = dims["statue"]
    figure = join((body(), head(), arms(), fringe()))
    # Weather has darkened the hollows and polished what stands out.
    plinth = [
        block((2.6, 0.14, 1.22), 0.025, 0.3, "border", 0.45).move((0, 0.07, 0)),
        block((2.36, 0.46, 0.98), 0.018, 0.3, "wall", 0.55).move((0, 0.36, 0)),
        around(-1.18, 1.18, 0.98, 0.56, cornice(0.09, 0.12), "trim", 0.6),
        block((2.5, 0.06, 1.12), 0.02, 0.3, "border", 0.6).move((0, 0.7, 0)),
        around(-1.18, 1.18, 0.98, 0.14, [(0, 0), (0.06, 0), (0.05, 0.03), (0.02, 0.05), (0, 0.06)], "trim", 0.55),
    ]
    # A sunk panel on each long side, left empty. Whoever she is, it is not said.
    for s in (1, -1):
        frame = moulding([(0.92, -0.13), (0.92, 0.13), (-0.92, 0.13), (-0.92, -0.13)], [(0, 0), (0, 0.016), (0.02, 0.022), (0.035, 0.0)], True, "trim", 0.55, 0.4)
        plinth.append(frame.move((0, 0.36, 0.49)).move((0, 0, 0), None if s > 0 else turn((0, 1, 0), pi)))
    rot = turn((0, 1, 0), angle)
    put(by_hand(join(plinth), 0.004, 0.6).move((x, y, z), rot), "Stone")
    put(figure.move((x, y + 0.725, z), rot), "Marble")
