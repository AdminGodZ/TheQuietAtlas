"""A barn owl and her downy owlets.

Bodies and wings are blended volumes. The heads are shaped around the heart
of the facial disc and the sockets of the moving eyes. The game grows contour
feathers and down on these combed skins.
"""

from math import cos, pi, sin

import numpy as np
from mathutils import Quaternion as Q
from mathutils import Vector as V
from sculpt import Clay, Coat, bell, flatten, noise, pelt, ramp, rows, settle, unit
from studio import Model, X, Y, Z, frame, scale, tint

F = "Feathers"
amber = 0xAA5836
ash = 0x9A8C90
cream = 0xF4E3C6
snow = 0xFFF8EC
umber = 0x4A2A1B
down = 0xF3EADC

# The eyes, in the space of each head: centre, outward turn and size.
grown = {"name": "Owl", "eye": V((0.102, 0.015, 0.161)), "turn": 0.24, "size": 1.82}
young = {"name": "Owlet", "eye": V((0.092, -0.002, 0.132)), "turn": 0.24, "size": 1.66}


def quill(h, base, tip, side, lift, wide, colour, bars=0, band=umber, rows_=16):
    """One long feather with a shaft, a rounded tip and dark bars."""
    base, tip, side, lift = V(base), V(tip), V(side).normalized(), V(lift)
    vs, tones, fs = [], [], []
    for j in range(rows_ + 1):
        t = j / rows_
        at = base.lerp(tip, t) + lift * (4 * t * (1 - t))
        w = wide * (0.45 + 0.55 * min(1, t * 3)) * max(0, 1 - max(0, (t - 0.8) / 0.2) ** 2.2) ** 0.5
        up = side.cross(tip - base).normalized()
        for k in (-1, -0.5, 0, 0.5, 1):
            vs.append(at + side * (w * k) + up * (0.16 * w * (1 - k * k)))
            tone = V(tint(colour))
            if bars:
                wave = cos(2 * pi * (bars * t + 0.09 * abs(k)))
                tone = tone.lerp(V(tint(band)), 0.86 * max(0, min(1, (wave - 0.45) * 4)))
            tone = tone.lerp(V(tint(cream)), 0.3 * max(0, (t - 0.93) / 0.07))
            tones.append(tuple(tone * (0.62 + 0.4 * min(1, 2.5 * t)) * (0.8 if k == 0 else 1)))
        if j:
            for k in range(4):
                a = (j - 1) * 5 + k
                fs.append((a, a + 1, a + 6, a + 5))
    h.part(F, vs, fs, colors=tones, smooth=True)


def pieces(name, parent, p, faces, colour, length, flow, mask):
    """Split one sculpted skin in two by a mask over its corners."""
    out = []
    faces = np.array([(f[0], f[i], f[i + 1]) for f in faces for i in range(1, len(f) - 1)])
    chosen = mask[faces].sum(axis=1) >= 2
    for label, part in zip(name, (faces[chosen], faces[~chosen])):
        used, index = np.unique(part, return_inverse=True)
        root = frame(label, parent=parent)
        out.append(
            pelt(root, p[used], index.reshape(-1, 3), colour[used], length[used], flow[used], F)
        )
    return out


def toes(name, parent, x, high, thick, colour, scale_, ahead=0):
    """Feathered shanks that end in four scaly toes with dark claws."""
    c = Clay((-0.24, -0.02, -0.16), (0.24, high + 0.06, 0.2), 0.0055)
    talons = []
    for s in (-1, 1):
        heel = V((s * x, 0.03, 0.0))
        c.press((s * x * 0.94, high, -0.02), heel + V((0, 0.03, 0)), thick, 0.021 * scale_, soft=0.02)
        c.press(heel, (0.024 * scale_, 0.02, 0.026 * scale_), soft=0.012)
        for turn, long in ((-0.5, 0.088), (0.02, 0.1), (0.52, 0.086), (pi - 0.25, 0.06)):
            way = Q(Y, turn * s) @ Z
            tip = heel + way * long * scale_ - Y * 0.015
            mid = heel.lerp(tip, 0.55) + Y * 0.012
            c.press(heel, mid, 0.0165 * scale_, 0.0135 * scale_, soft=0.012)
            c.press(mid, tip, 0.0145 * scale_, 0.0115 * scale_, soft=0.008)
            talons.append((tip, way))
    p, faces, n = c.skin(5200, 1)
    x_, y, z = p.T
    fine = noise(p, 0.012, 31)
    fluff = ramp(0.05, 0.085, y + 0.01 * fine)
    coat = Coat(len(p), colour).dim(1 + 0.12 * fine)
    # Scutes across the top of every toe.
    ring = np.hypot(np.abs(x_) - x, z)
    coat.dim(1 - 0.28 * (np.cos(ring * 420) > 0.72) * (1 - fluff))
    coat.lay(snow if name == "Owl" else down, fluff)
    root = frame(name + "Feet", (0, 0, ahead), parent=parent)
    skin = pelt(root, p, faces, coat.c, 0.026 * fluff, flatten((0, -1, 0.1), n), F)
    h = Model(name + "Talons", parent=root)
    for tip, way in talons:
        path = [tip - way * 0.004, tip + way * 0.016 + Y * 0.003, tip + way * 0.028 - Y * 0.009]
        h.tube(path, [0.0085 * scale_, 0.006 * scale_, 0.001], 0x2A1C18, "Lacquer", 7)
    h.finish()
    return skin


def eyes(kind, head):
    """Sloping sockets, with a chestnut iris that catches the fire along its lower rim."""
    at, size = kind["eye"], kind["size"]
    count = 56
    angles = np.arange(count) * 2 * pi / count
    flecks = np.random.default_rng(17).uniform(0.65, 1.25, count)
    radius = 0.0382  # Also used by the animated lids.
    for s in (-1, 1):
        h = Model(
            kind["name"] + "Eye" + "LR"[s > 0],
            (s * at.x, at.y, at.z),
            Q(Y, kind["turn"] * s) @ Q(X, -0.03),
            head,
        )
        points, tones, faces = [], [], []
        for j, (r, base) in enumerate(
            (
                (0, 0x090713),
                (0.25, 0x0F0C19),
                (0.551, 0x0E0914),
                (0.559, 0x73320F),
                (0.593, 0xF3AE4E),
                (0.64, 0xC37229),
                (0.72, 0xA8501B),
                (0.78, 0x73320F),
                (0.808, 0x341823),
                (0.84, 0x140D1A),
                (0.905, 0x160A15),
                (0.962, 0x261424),
                (1, 0x20101E),
            )
        ):
            x, y = r * np.cos(angles), r * np.sin(angles)
            z = np.sqrt(1 - r * r)
            paint = Coat(count, base)
            if 3 <= j <= 8:
                paint.dim((0.085 + 0.38 * ramp(0.4, -0.68, y)) * flecks)
            # A cool reflection of the snowy sky across the glass, above the pupil.
            paint.lay(0x6A91AA, 0.31 * ramp(0.18, 0.38, y + 0.25 * x * x) * ramp(0.87, 0.49, r))
            for i in range(count):
                points.append((radius * x[i], radius * y[i], radius * z))
                tones.append(paint.c[i])
                if j:
                    a, b = (j - 1) * count + i, (j - 1) * count + (i + 1) % count
                    faces.append((a, a + count, b + count, b) if j > 1 else (a, a + count, b + count))
        h.part("Iris", points, faces, colors=tones, smooth=True)
        for x, y, r in ((-0.295, 0.32, 0.133), (-0.055, 0.468, 0.054), (0.31, -0.39, 0.045)):
            axis = V((x, y, (1 - x * x - y * y) ** 0.5))
            h.ball(
                axis * (radius + 0.00012),
                V((r, r, r * 0.25)) * radius,
                snow,
                "Glimmer",
                Z.rotation_difference(axis),
                n=12,
                k=5,
            )
        # Blender depth is Y. Flatten both the lens and the attached moving lids.
        h.finish().scale = (size, 0.65 * size, size)


def bill(kind, head):
    """A hooked upper mandible with a broad base, narrow keel and smoky tip."""
    h = Model(kind["name"] + "Beak", parent=head)
    points, tones, faces = [], [], []
    count = 24
    for j, (y, z, w, d, colour) in enumerate(
        (
            (0.021, 0.192, 0.007, 0.011, 0x934822),
            (0.003, 0.205, 0.027, 0.031, 0xA55226),
            (-0.019, 0.218, 0.035, 0.042, 0xE59035),
            (-0.037, 0.231, 0.034, 0.044, 0xFFBF5C),
            (-0.056, 0.241, 0.026, 0.04, 0xF7AA48),
            (-0.077, 0.249, 0.017, 0.029, 0xCE722C),
            (-0.094, 0.245, 0.009, 0.021, 0x924422),
            (-0.107, 0.24, 0.003, 0.011, 0x562524),
            (-0.108, 0.222, 0.0005, 0.001, 0x301922),
        )
    ):
        for i in range(count):
            t = i * 2 * pi / count
            points.append((w * sin(t), y, z + d * (cos(t) - 0.21 * abs(sin(t)))))
            tones.append(scale(colour, 0.63 + 0.58 * max(0, cos(t)) ** 4))
            if j:
                a, b = (j - 1) * count + i, (j - 1) * count + (i + 1) % count
                faces.append((a, a + count, b + count, b))
    h.part("Lacquer", points, faces, colors=tones, smooth=True)
    for s in (-1, 1):
        h.ball(
            (s * 0.0235, -0.03, 0.251),
            (0.0037, 0.007, 0.003),
            umber,
            "Lacquer",
            Q(Y, s * 0.9) @ Q(Z, s * 0.36),
            n=10,
            k=5,
        )
    b = h.finish()
    if kind is young:
        b.scale = (0.82, 0.82, 0.77)


# --- The grown owl ---------------------------------------------------------


def body(root):
    c = Clay((-0.38, 0, -0.42), (0.38, 0.93, 0.36), 0.0095)
    # Broad shoulders and a deep chest, with the legs tucked under the belly.
    c.press((0, 0.464, 0.012), (0.281, 0.285, 0.241), soft=0.05)
    c.press((0, 0.323, -0.012), (0.237, 0.216, 0.208), soft=0.097)
    c.press((0.143, 0.541, -0.046), (0.125, 0.139, 0.154), soft=0.066, both=True)
    c.press((0, 0.384, -0.105), (0, 0.18, -0.254), 0.164, 0.062, soft=0.075)
    c.press((0, 0.69, 0.025), (0.197, 0.168, 0.198), soft=0.069)
    c.press((0.097, 0.152, 0.048), (0.086, 0.077, 0.096), soft=0.045, both=True)
    p, faces, n = c.skin(6400, 2)
    x, y, z = p.T
    fine, broad = noise(p, 0.019, 41), noise(p, 0.09, 42)
    front = ramp(-0.11, 0.14, z + 0.026 * broad)
    coat = Coat(len(p), 0x713932)
    coat.lay(amber, 0.35 + 0.4 * broad).lay(ash, 0.6 * ramp(0.0, 0.5, broad + 0.5 * fine))
    coat.lay(0xB76239, front)
    collar = y - 1.65 * x * x + 0.013 * fine
    coat.lay(cream, front * ramp(0.613, 0.445, collar + x * x))
    coat.lay(snow, front * ramp(0.482, 0.31, y + 0.05 * broad))
    coat.lay(0xED9B50, 0.49 * bell(collar, 0.446, 0.031) * front)
    coat.dim(1 + 0.09 * fine)
    length = 0.053 + 0.02 * ramp(0.1, -0.15, z) - 0.016 * ramp(0.235, 0.09, y)
    flow = np.stack((0.97 * x, -np.ones(len(x)), -0.66 * ramp(0.1, -0.1, z)), 1)
    part = frame("OwlBody", parent=root)
    skin = pelt(part, p, faces, coat.c, length, flatten(flow, n), F)
    h = Model("OwlTail", parent=root)
    for i in sorted(range(8), key=lambda i: -abs(i - 3.5)):
        a = (i - 3.5) / 3.5
        quill(
            h,
            (0.02 * a, 0.27, -0.2 + 0.006 * abs(a)),
            (0.1 * a, 0.085 + 0.012 * abs(a), -0.44 + 0.03 * abs(a)),
            X,
            (0, 0.012 - 0.01 * abs(a), 0),
            0.036,
            0xB4825F,
            3.35,
        )
    h.finish()
    return skin


def wing(root, s):
    part = frame("OwlWing" + "LR"[s > 0], (s * 0.232, 0.588, 0.006), parent=root)
    c = Clay((-0.2, -0.56, -0.36), (0.2, 0.16, 0.22), 0.008)
    c.press((s * 0.018, -0.05, 0.01), (0.074, 0.149, 0.155), soft=0.05)
    c.press((s * 0.045, -0.17, -0.005), (0.06, 0.173, 0.16), soft=0.05, rot=Q(X, 0.22))
    c.press((s * 0.03, -0.3, -0.085), (0.042, 0.14, 0.121), soft=0.06, rot=Q(X, 0.45))
    p, faces, n = c.skin(3600, 2)
    _x, y, z = p.T
    fine, broad = noise(p, 0.03, 43), noise(p + 0.3 * s, 0.09, 44)
    coat = Coat(len(p), 0xB55439)
    coat.lay(0x432337, ramp(-0.08, -0.29, y + 0.06 * fine))
    coat.lay(ash, 0.85 * ramp(0.03, 0.5, broad + 0.47 * fine))
    coat.lay(cream, 0.2 * ramp(0.08, 0.15, z))
    coat.lay(0x47252D, 0.58 * bell(y - 0.18 * z, -0.124, 0.037))
    coat.lay(0xE69959, 0.72 * bell(y - 0.18 * z, -0.17, 0.024))
    length = 0.075 + 0.035 * ramp(-0.08, -0.34, y)
    # None hang out below the wing, and those against the body stay short.
    length *= ramp(-0.8, -0.4, n[:, 1]) * (0.5 + 0.5 * ramp(-0.5, 0.1, n[:, 0] * s))
    skin = pelt(
        frame("OwlCoverts" + "LR"[s > 0], parent=part),
        p,
        faces,
        coat.c,
        length,
        flatten((0, -1, -0.42), n),
        F,
    )
    h = Model("OwlQuills" + "LR"[s > 0], parent=part)
    count = 15
    for i in range(count):
        f = i / (count - 1)
        base = V((s * (0.062 - 0.05 * f), -0.17 - 0.16 * f, 0.03 - 0.12 * f))
        tip = V((s * (0.06 - 0.12 * f**1.5), -0.445 - 0.084 * f**0.8, -0.06 - 0.32 * f))
        side = (tip - base).cross(X * s).normalized()
        quill(h, base, tip, side, X * (s * 0.012), 0.03, amber if i % 2 else 0xBC8560, 4.4)
    h.finish()
    return skin


def head_of(root, kind):
    """Concentric rings follow the facial disc, roll around the crown and close at the nape."""
    adult = kind is grown
    name, at = kind["name"], kind["eye"]
    head = frame(name + "Head", (0, 0.777, 0.081) if adult else (0, 0.537, 0.062), parent=root)
    head_scale = 1.19 if adult else 1.12
    head.scale = (head_scale,) * 3
    count = 144 if adult else 120
    latitude = np.r_[np.linspace(0, 1.25, 39), np.linspace(1.32, pi, 20)]
    u, t = np.meshgrid(latitude, np.arange(count) * 2 * pi / count, indexing="ij")
    u, t = u.ravel(), t.ravel()
    r = np.sin(u)
    x = r * np.cos(t)
    y = r * np.sin(t)
    # A soft widow's peak between two brows. The chin narrows into the bib.
    front = ramp(1.53, 1.07, u)
    x *= 1 - (0.25 if adult else 0.125) * ramp(0.05, -0.97, y) * front
    y -= (0.28 if adult else 0.19) * bell(x, 0, 0.21) * ramp(0.05, 0.84, y) * front
    x *= 0.297 if adult else 0.26
    y *= 0.249 if adult else 0.218
    z = np.cos(u) * (0.224 if adult else 0.191)
    a = np.abs(x)
    dx, dy = a - at.x, y - at.y
    eye = np.hypot(dx, dy) / kind["size"]
    angle = np.arctan2(dy, dx)
    # Dish the face and raise the outer ruff. Set each eye into a sloping
    # socket whose lip meets the moving eyelids, even when they are shut.
    rim = u / (1.02 if adult else 0.97)
    z += 0.019 * bell(rim, 0.9, 0.21)
    z += 0.021 * bell(x, 0, 0.036) * bell(y, 0.006, 0.074) * front
    socket = at.z + 0.024 - 0.24 * dx - 0.035 * dy - 0.033 * ramp(0.0355, 0.026, eye)
    z += (socket - z) * ramp(0.054, 0.032, eye) * front
    p = np.stack((x, y, z), 1)
    fine, broad = noise(p, 0.016, 45), noise(p, 0.069, 46)
    # Each pair of successive rings shares all of its vertices.
    index = np.arange(len(p) - count)
    nxt = index + 1 - count * (index % count == count - 1)
    faces = np.stack((index, index + count, nxt + count, nxt), 1)
    n = np.zeros_like(p)
    normal = np.cross(p[index + count] - p[nxt], p[nxt + count] - p[index])
    for corners in faces.T:
        np.add.at(n, corners, normal)
    n = unit(n)
    coat = Coat(len(p), 0x8A3429 if adult else 0xBB9478)
    coat.lay(0xCC7144 if adult else 0xFFDAAD, 0.45 + 0.4 * broad + 0.15 * fine)
    coat.lay(0x573842 if adult else 0x938796, 0.9 * ramp(1.02, 1.85, u + 0.33 * broad))
    # Dark trim and honey-coloured fringe following the curve of the face.
    edge = rim + 0.014 * fine + 0.016 * np.sin(32 * t + 3 * broad)
    coat.lay(0x572314 if adult else 0x855139, ramp(1.135, 0.999, edge))
    coat.lay(0xDC854A if adult else 0xF1D1A7, ramp(0.97, 0.897, edge))
    inside = ramp(0.875, 0.796, edge)
    coat.lay(snow, inside)
    ray = np.sin(angle * 21 + fine * 2.8)
    coat.lay(0xBB662D, (0.22 + 0.29 * ray) * inside * ramp(0.54, 0.95, rim))
    # Dark sockets, broken by the pale ridge between the eyes.
    tear = np.hypot((dx + 0.056) / 0.027, (dy + 0.054) / 0.037)
    coat.lay(0x9A4428, 0.92 * ramp(1.49, 0.33, tear) * front)
    coat.lay(0x9F5427, 0.68 * ramp(0.054, 0.034, eye) * front)
    coat.lay(0x49212A, ramp(0.042, 0.032, eye) * front)
    # Russet crescents along the cheeks and pale dashes on the brow.
    cheeks = bell(rim, 0.797, 0.114) * bell(y, -0.068, 0.058)
    coat.lay(0xB56236, 0.54 * cheeks)
    crown = bell(rim, 1.12, 0.115) * ramp(0.08, 0.17, y)
    coat.lay(cream, crown * ramp(0.45, 0.94, np.cos(39 * t + broad)))
    coat.lay(0xAC653C, 0.29 * ramp(0.47, 1.0, ray) * bell(rim, 0.768, 0.136))
    coat.dim(1 + 0.09 * fine)
    disc = rim <= 1.07
    short = 0.008 + 0.005 * inside + 0.004 * bell(x, 0, 0.02)
    long = (0.055 if adult else 0.041) + 0.01 * broad
    length = np.where(disc, short * ramp(0.029, 0.041, eye), long * ramp(1.02, 1.26, rim))
    outward = np.stack((np.sign(x) * dx, dy, np.zeros_like(x)), 1)
    # Blend the dark rim of the moving lid into the surrounding down.
    coat.lay(0x4C231D, 0.85 * ramp(0.042, 0.035, eye) * front)
    around = np.stack((x, y - 0.135 * ramp(0.16, -0.16, z), np.full(len(p), -0.2)), 1)
    flow = flatten(np.where(disc[:, None], outward, around), n)
    if not adult:
        # A cowlick of pale down, sweeping to one side across the crown.
        tuft = bell(x, 0, 0.066) * ramp(0.165, 0.212, y) * bell(z, 0.049, 0.073)
        flow = unit(flow + tuft[:, None] * rows((1.55, 0.58, 0.81)))
        length += 0.032 * tuft
        coat.lay(cream, tuft)
    skins = pieces((name + "Face", name + "Crown"), head, p, faces, coat.c, length, flow, disc)
    bill(kind, head)
    eyes(kind, head)
    return skins


# --- The owlets ------------------------------------------------------------


def chick(root):
    c = Clay((-0.36, 0, -0.34), (0.36, 0.72, 0.34), 0.0095)
    c.press((0, 0.273, 0.0), (0.242, 0.234, 0.207), soft=0.05)
    c.press((0, 0.201, 0.018), (0.216, 0.135, 0.181), soft=0.07)
    c.press((0, 0.429, 0.0), (0.178, 0.151, 0.16), soft=0.08)
    c.press((0, 0.142, -0.15), (0.081, 0.061, 0.074), soft=0.06)
    p, faces, n = c.skin(4200, 2)
    _x, y, z = p.T
    fine, broad = noise(p, 0.024, 52), noise(p, 0.11, 53)
    coat = Coat(len(p), 0x968173)
    coat.lay(0xDDA165, 0.74 * ramp(-0.09, 0.09, z + 0.039 * broad))
    coat.lay(snow, ramp(0.083, 0.157, z + 0.06 * broad))
    coat.dim(1 + 0.12 * fine)
    flow = flatten((0, -1, 0), n) + 0.25 * np.stack((fine, broad, -fine), 1)
    length = 0.038 + 0.009 * broad - 0.013 * ramp(0.14, 0.07, y)
    return pelt(frame("OwletBody", parent=root), p, faces, coat.c, length, unit(flow), F)


def stub(root, s):
    """A downy shoulder with the first flight feathers growing in below it."""
    part = frame("OwletWing" + "LR"[s > 0], (s * 0.195, 0.364, 0.035), parent=root)
    c = Clay((-0.17, -0.36, -0.22), (0.17, 0.15, 0.18), 0.008)
    c.press((s * 0.015, -0.05, 0.005), (0.065, 0.11, 0.107), soft=0.04)
    c.press((s * 0.041, -0.135, -0.015), (0.043, 0.111, 0.097), soft=0.04, rot=Q(X, 0.25))
    p, faces, n = c.skin(1800, 1)
    _x, y, z = p.T
    fine = noise(p, 0.03, 54)
    coat = Coat(len(p), 0xBC7757).lay(0x573230, ramp(-0.076, -0.181, y + 0.026 * fine))
    coat.lay(0xEFD6AA, 0.53 * ramp(0.04, 0.1, z + 0.046 * fine))
    flow = flatten((0, -1, -0.42), n)
    skin = frame("OwletPaddle" + "LR"[s > 0], parent=part)
    return pelt(skin, p, faces, coat.c, 0.052 + 0.015 * fine, flow, F)


animals = ("Owl", "Owlet")


def build():
    owl, owlet = frame("Owl"), frame("Owlet")
    settle(
        [
            body(owl),
            toes("Owl", owl, 0.098, 0.177, 0.055, 0xE49B4C, 1.28, 0.073),
            *head_of(owl, grown),
            *(wing(owl, s) for s in (-1, 1)),
        ],
        depth=0.5,
    )
    settle(
        [
            chick(owlet),
            toes("Owlet", owlet, 0.089, 0.128, 0.05, 0xE49B50, 1.11, 0.104),
            *head_of(owlet, young),
            *(stub(owlet, s) for s in (-1, 1)),
        ],
        depth=0.45,
    )
