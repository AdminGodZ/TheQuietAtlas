"""A barn owl and her downy owlets.

Bodies, heads and wings are sculpted as blended volumes and combed. The browser
lays feathers over the grown owl and grows down on the little ones. Only the
long quills of the wings and tail are modelled here, one by one.
"""

import numpy as np
from math import cos, pi, sin
from mathutils import Quaternion as Q, Vector as V
from features import eyeball
from sculpt import Clay, Coat, bell, flatten, noise, pelt, ramp, rows, settle, unit
from studio import Model, X, Y, Z, bez, frame, scale, tint

F = "Feathers"
gold = 0xCF8858
amber = 0xAA5836
ash = 0x9A8C90
cream = 0xF4E3C6
snow = 0xFFF8EC
umber = 0x4A2A1B
sable = 0x20130F
down = 0xF3EADC
dove = 0xC3B6AA

# The eyes, in the space of each head: centre, outward turn and size.
grown = dict(name="Owl", eye=V((0.098, 0.03, 0.142)), turn=0.2, size=1.5)
young = dict(name="Owlet", eye=V((0.084, 0.012, 0.128)), turn=0.2, size=1.38)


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


def eyes(kind, head, iris):
    at, size = kind["eye"], kind["size"]
    for s in (-1, 1):
        ball = eyeball(
            kind["name"] + "Eye" + "LR"[s > 0],
            (at.x * s, at.y, at.z),
            Q(Y, kind["turn"] * s) @ Q(X, -0.03),
            head,
            0.0382,
            iris,
            0.0,
            (0.0115, (0.0066, 0.0072, 0.002)),
        )
        ball.scale = (size,) * 3


def bill(kind, head, path, thick, colour):
    """A short hooked bill, half buried in bristles."""
    c = Clay((-0.06, -0.22, 0.1), (0.06, 0.06, 0.34), 0.003)
    n = 14
    line = [bez(*path, i / (n - 1)) for i in range(n)]
    girth = [thick * (1 - (i / (n - 1)) ** 2.2) ** 0.8 + 0.0015 for i in range(n)]
    for i in range(n - 1):
        c.press(line[i], line[i + 1], girth[i], girth[i + 1], soft=0.006)
    p, faces, n_ = c.skin(1200, 2)
    # Narrow from side to side, with a ridge along the top.
    p[:, 0] *= 0.82
    coat = Coat(len(p), colour)
    coat.lay(umber, 0.5 * ramp(path[-1][1] + 0.03, path[-1][1], p[:, 1]))
    coat.lay(snow, 0.35 * bell(p[:, 0], 0, 0.006) * ramp(0.3, 0.9, n_[:, 2]))
    root = frame(kind["name"] + "Beak", parent=head)
    return pelt(root, p, faces, coat.c, 0, n_, "Lacquer")


# --- The grown owl ---------------------------------------------------------


def body(root):
    c = Clay((-0.36, 0.05, -0.42), (0.36, 0.95, 0.32), 0.0095)
    c.press((0, 0.54, 0.01), (0.235, 0.23, 0.2), soft=0.05)
    c.press((0, 0.38, -0.015), (0.185, 0.2, 0.17), soft=0.08)
    c.press((0.12, 0.6, -0.035), (0.115, 0.115, 0.115), soft=0.08, both=True)
    c.press((0, 0.4, -0.1), (0, 0.19, -0.255), 0.125, 0.05, soft=0.08)
    c.press((0, 0.74, 0.0), (0.17, 0.14, 0.16), soft=0.08)
    c.press((0.092, 0.235, 0.0), (0.066, 0.115, 0.074), soft=0.035, both=True)
    p, faces, n = c.skin(7000, 2)
    x, y, z = p.T
    fine, broad = noise(p, 0.03, 41), noise(p, 0.12, 42)
    front = ramp(-0.2, 0.35, n[:, 2] + 0.1 * broad)
    coat = Coat(len(p), gold)
    coat.lay(amber, 0.35 + 0.4 * broad).lay(ash, 0.75 * ramp(0.0, 0.5, broad + 0.5 * fine) * ramp(0.2, -0.4, n[:, 2]))
    coat.lay(cream, front).lay(snow, front * ramp(0.62, 0.42, y))
    coat.dim(1 + 0.05 * fine)
    length = 0.044 + 0.03 * ramp(0.1, -0.5, n[:, 2]) - 0.014 * ramp(0.28, 0.16, y) * ramp(-0.1, 0.1, z)
    flow = rows((0, -1, 0)) + rows((0, 0, -0.5)) * ramp(0.1, -0.3, z)[:, None]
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
    part = frame("OwlWing" + "LR"[s > 0], (s * 0.185, 0.63, -0.02), parent=root)
    c = Clay((-0.2, -0.56, -0.36), (0.2, 0.16, 0.22), 0.008)
    c.press((s * 0.018, -0.05, 0.01), (0.07, 0.13, 0.115), soft=0.05)
    c.press((s * 0.045, -0.17, -0.005), (0.048, 0.17, 0.125), soft=0.05, rot=Q(X, 0.22))
    c.press((s * 0.03, -0.3, -0.085), (0.04, 0.14, 0.1), soft=0.06, rot=Q(X, 0.45))
    p, faces, n = c.skin(3600, 2)
    x, y, z = p.T
    fine, broad = noise(p, 0.03, 43), noise(p + 0.3 * s, 0.09, 44)
    coat = Coat(len(p), gold)
    coat.lay(amber, 0.45 + 0.45 * broad)
    coat.lay(ash, 0.85 * ramp(-0.05, 0.45, broad + 0.55 * fine))
    coat.lay(cream, 0.5 * ramp(0.06, 0.11, z))
    length = 0.058 + 0.04 * ramp(-0.08, -0.34, y)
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
        tip = V((s * (0.06 - 0.12 * f**1.5), -0.43 - 0.12 * f**0.8, -0.06 - 0.32 * f))
        side = (tip - base).cross(X * s).normalized()
        quill(h, base, tip, side, X * (s * 0.012), 0.03, amber if i % 2 else 0xBC8560, 4.4)
    h.finish()
    return skin


def heart(x, y, lobes, chin):
    """One on the rim of the heart-shaped face, and less inside it."""
    (lx, ly, rx, ry), (cy, cx, ch) = lobes, chin
    a = np.sqrt(((np.abs(x) - lx) / rx) ** 2 + ((y - ly) / ry) ** 2)
    b = np.sqrt((x / cx) ** 2 + ((y - cy) / ch) ** 2)
    k = 0.12
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def disc_flow(p, eye):
    """Bristles stream away from each eye, and down beside the bill."""
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    away = q - rows(eye)
    away[:, 2] *= 0.3
    away[:, 0] *= np.where(p[:, 0] < 0, -1, 1)
    return away


def skull(root):
    head = frame("OwlHead", (0, 0.885, 0.03), parent=root)
    head.scale = (1.16,) * 3
    c = Clay((-0.34, -0.33, -0.31), (0.34, 0.31, 0.34), 0.0075)
    c.press((0, 0.03, -0.045), (0.225, 0.215, 0.205), soft=0.04)
    c.press((0, -0.12, -0.05), (0.175, 0.13, 0.155), soft=0.08)
    # The heart: two lobes that meet in a notch, and a rounded chin.
    c.press((0.106, 0.042, 0.075), (0.152, 0.176, 0.11), soft=0.035, both=True)
    c.press((0, -0.085, 0.085), (0.145, 0.15, 0.1), soft=0.05)
    # Each side is hollowed into a dish around the eye.
    c.carve((0.106, 0.022, 0.31), (0.128, 0.15, 0.15), soft=0.03, both=True)
    c.carve((0.05, -0.11, 0.3), (0.085, 0.1, 0.13), soft=0.03, both=True)
    # A feathered ridge runs from the brow down to the bill.
    c.press((0, 0.13, 0.13), (0, 0.02, 0.185), 0.022, 0.02, soft=0.035)
    c.press((0, 0.02, 0.185), (0, -0.06, 0.2), 0.02, 0.026, soft=0.03)
    c.carve(grown["eye"], (0.057, 0.055, 0.058), soft=0.016, both=True)
    p, faces, n = c.skin(9000, 1)
    x, y, z = p.T
    a = np.abs(x)
    fine, broad = noise(p, 0.016, 45), noise(p, 0.08, 46)
    rim = heart(x, y, (0.106, 0.042, 0.152, 0.176), (-0.085, 0.145, 0.15))
    face = (rim < 1.02) & (z > 0.04)
    coat = Coat(len(p), gold)
    coat.lay(amber, 0.4 + 0.4 * broad).lay(ash, 0.8 * ramp(0.0, 0.45, broad + 0.45 * fine) * ramp(0.12, 0.0, z))
    coat.lay(cream, 0.8 * ramp(-0.1, -0.2, y))
    # A fine dark seam and a rusty border frame the white dishes.
    inner = ramp(0.87, 0.79, rim + 0.02 * fine) * ramp(0.03, 0.08, z)
    ring = bell(rim, 0.92, 0.075) * ramp(0.0, 0.05, z)
    coat.lay(snow, inner).lay(amber, 0.95 * ring).lay(umber, 0.85 * bell(rim, 0.95, 0.036) * ramp(0.0, 0.05, z))
    eye = np.linalg.norm(np.stack((a, y, z), 1) - rows(grown["eye"]), axis=1)
    # Rust gathers between each eye and the bill.
    q = np.hypot((a - 0.05) / 0.024, (y + 0.02) / 0.05)
    coat.lay(0x7A3E20, 0.85 * ramp(1.3, 0.3, q) * inner)
    # Faint rays, as if every bristle were a little shaded at its root.
    ray = np.arctan2(y - grown["eye"].y, a - grown["eye"].x)
    coat.lay(0xD8B68E, 0.5 * inner * ramp(0.2, 1, np.sin(ray * 34 + 3 * fine)) * ramp(0.07, 0.12, eye))
    coat.lay(umber, 0.8 * ramp(0.07, 0.058, eye))
    coat.dim(1 + 0.07 * fine)
    seam = bell(rim, 1.0, 0.06) * ramp(0.02, 0.08, z)
    length = np.where(face, 0.018 - 0.007 * ramp(0.75, 0.9, rim) + 0.012 * bell(x, 0, 0.02), 0)
    length = np.where(face, length * (0.3 + 0.7 * ramp(0.058, 0.08, eye)), 0.052 - 0.024 * seam + 0.022 * ramp(-0.05, -0.2, y))
    around = np.stack((x, y - 0.02, np.full(len(p), -0.12)), axis=1)
    flow = np.where(face[:, None], disc_flow(p, grown["eye"]), around)
    flow = flow + np.where(face, 0, 1)[:, None] * rows((0, -0.12, -0.1)) * ramp(0.1, -0.1, z)[:, None]
    skins = pieces(("OwlFace", "OwlCrown"), head, p, faces, coat.c, length, flatten(flow, n), face)
    beak = bill(
        grown,
        head,
        [(0, -0.03, 0.185), (0, -0.055, 0.232), (0, -0.1, 0.24), (0, -0.128, 0.2)],
        0.0235,
        0xE8CBA0,
    )
    eyes(grown, head, ((0.05, 0.02, 0.009), (0.022, 0.009, 0.006), (0.005, 0.003, 0.003)))
    return [*skins, beak]


# --- The owlets ------------------------------------------------------------


def chick(root):
    c = Clay((-0.36, 0.03, -0.34), (0.36, 0.8, 0.34), 0.0095)
    c.press((0, 0.3, 0.0), (0.21, 0.225, 0.195), soft=0.05)
    c.press((0, 0.235, 0.015), (0.205, 0.15, 0.185), soft=0.07)
    c.press((0, 0.5, 0.0), (0.15, 0.13, 0.145), soft=0.08)
    c.press((0, 0.2, -0.15), (0.07, 0.07, 0.09), soft=0.07)
    c.d += 0.006 * noise(c.p, 0.07, 51)
    p, faces, n = c.skin(5200, 2)
    x, y, z = p.T
    fine, broad = noise(p, 0.03, 52), noise(p, 0.11, 53)
    coat = Coat(len(p), down)
    coat.lay(dove, 0.55 * ramp(0.3, -0.6, n[:, 2]) + 0.3 * ramp(0.1, 0.6, broad))
    coat.lay(snow, 0.6 * ramp(0.3, 0.9, n[:, 2]))
    coat.dim(1 + 0.07 * fine)
    flow = flatten((0, -1, 0), n) + n * 0.75 + 0.35 * np.stack((fine, broad, -fine), 1)
    length = 0.07 + 0.014 * broad - 0.04 * ramp(0.17, 0.1, y) * ramp(-0.05, 0.05, z)
    skin = pelt(frame("OwletBody", parent=root), p, faces, coat.c, length, unit(flow), F)
    return skin


def stub(root, s):
    """A little paddle of a wing, all down."""
    part = frame("OwletWing" + "LR"[s > 0], (s * 0.185, 0.43, -0.01), parent=root)
    c = Clay((-0.14, -0.27, -0.17), (0.14, 0.1, 0.15), 0.008)
    c.press((s * 0.015, -0.02, 0.0), (0.045, 0.06, 0.065), soft=0.04)
    c.press((s * 0.03, -0.1, -0.01), (0.03, 0.1, 0.07), soft=0.04, rot=Q(X, 0.25))
    p, faces, n = c.skin(1400, 1)
    fine = noise(p, 0.03, 54)
    coat = Coat(len(p), down).lay(dove, 0.55 + 0.4 * fine)
    flow = flatten((0, -1, -0.3), n) + n * 0.45
    skin = frame("OwletPaddle" + "LR"[s > 0], parent=part)
    return pelt(skin, p, faces, coat.c, 0.055 + 0.02 * ramp(-0.08, -0.18, p[:, 1]), unit(flow), F)


def baby(root):
    head = frame("OwletHead", (0, 0.645, 0.02), parent=root)
    head.scale = (1.06,) * 3
    c = Clay((-0.33, -0.3, -0.31), (0.33, 0.31, 0.32), 0.0075)
    c.press((0, 0.03, -0.03), (0.215, 0.2, 0.195), soft=0.04)
    c.press((0, -0.1, -0.03), (0.165, 0.12, 0.15), soft=0.08)
    c.press((0.09, 0.022, 0.07), (0.13, 0.145, 0.1), soft=0.035, both=True)
    c.press((0, -0.085, 0.075), (0.12, 0.12, 0.09), soft=0.05)
    c.carve((0.092, 0.006, 0.285), (0.112, 0.128, 0.145), soft=0.03, both=True)
    c.carve((0.045, -0.1, 0.275), (0.075, 0.085, 0.125), soft=0.03, both=True)
    c.press((0, 0.1, 0.115), (0, 0.0, 0.165), 0.02, 0.02, soft=0.035)
    c.press((0, 0.0, 0.165), (0, -0.05, 0.175), 0.02, 0.024, soft=0.03)
    c.carve(young["eye"], (0.0525, 0.051, 0.054), soft=0.016, both=True)
    p, faces, n = c.skin(7500, 1)
    x, y, z = p.T
    a = np.abs(x)
    fine, broad = noise(p, 0.016, 55), noise(p, 0.08, 56)
    rim = heart(x, y, (0.09, 0.022, 0.13, 0.145), (-0.085, 0.12, 0.12))
    coat = Coat(len(p), down)
    coat.lay(dove, 0.35 + 0.35 * ramp(0.05, -0.15, z) + 0.3 * ramp(0.1, 0.6, broad))
    inner = ramp(0.93, 0.84, rim + 0.03 * fine) * ramp(0.03, 0.08, z)
    coat.lay(snow, inner).lay(0x9A7350, 0.85 * bell(rim, 0.97, 0.07) * ramp(0.0, 0.05, z))
    eye = np.linalg.norm(np.stack((a, y, z), 1) - rows(young["eye"]), axis=1)
    q = np.hypot((a - 0.046) / 0.024, (y + 0.022) / 0.034)
    coat.lay(0xA3785A, 0.55 * ramp(1.2, 0.3, q) * inner).lay(umber, 0.7 * ramp(0.066, 0.054, eye))
    coat.dim(1 + 0.06 * fine)
    face = ramp(1.06, 0.97, rim) * ramp(0.03, 0.07, z)
    out = unit(p - rows((0, -0.02, -0.02)))
    fluff = flatten(np.stack((x, y - 0.06, np.full(len(p), -0.1)), 1), n) * 0.7 + out * 0.8
    fluff = fluff + 0.35 * np.stack((fine, broad, fine), 1)
    flow = unit(flatten(disc_flow(p, young["eye"]), n)) * face[:, None] + unit(fluff) * (1 - face[:, None])
    length = 0.06 * (1 - face) + 0.017 * face + 0.012 * bell(x, 0, 0.02) * face + 0.012 * broad * (1 - face)
    length = length * (0.3 + 0.7 * ramp(0.054, 0.078, eye))
    skin = pelt(frame("OwletFace", parent=head), p, faces, coat.c, length, unit(flow), F)
    beak = bill(
        young,
        head,
        [(0, -0.03, 0.165), (0, -0.048, 0.205), (0, -0.082, 0.212), (0, -0.104, 0.18)],
        0.02,
        0xC99A86,
    )
    eyes(young, head, ((0.04, 0.018, 0.01), (0.018, 0.009, 0.007), (0.004, 0.003, 0.003)))
    return [skin, beak]


animals = ("Owl", "Owlet")


def build():
    owl, owlet = frame("Owl"), frame("Owlet")
    settle(
        [
            body(owl),
            toes("Owl", owl, 0.09, 0.2, 0.045, 0xC2A08C, 1.12),
            *skull(owl),
            *(wing(owl, s) for s in (-1, 1)),
        ],
        depth=0.5,
    )
    settle(
        [
            chick(owlet),
            toes("Owlet", owlet, 0.09, 0.14, 0.05, 0xD0A596, 1.15, 0.085),
            *baby(owlet),
            *(stub(owlet, s) for s in (-1, 1)),
        ],
        depth=0.45,
    )
