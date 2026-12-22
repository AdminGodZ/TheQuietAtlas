"""The red fox asleep on the boathouse roof.

Body, head and brush are three combed skins, sculpted as blended volumes.
The browser grows the coat from their colour, hair length and lie. The neck
reaches into the head, so the game can bend it when the fox wakes.
"""

import numpy as np
from math import cos, pi, sin, tau
from mathutils import Quaternion as Q, Vector as V
from random import Random
from sculpt import Clay, Coat, bell, curve, flatten, noise, pelt, ramp, rows, settle, unit
from studio import Model, X, Y, Z, bez, frame

F = "Fur"
rust = 0xBC4F10
amber = 0xE0741E
russet = 0x7E2C10
honey = 0xEE9A32
cream = 0xF6DDB6
snow = 0xFFF4E2
sable = 0x24130F
smoke = 0x5B3323

# Where the skull sits while the fox sleeps, and which way it looks.
head_at = V((-0.235, 0.292, 0.06))
head_turn = Q(Y, 0.16) @ Q(X, 0.02) @ Q(Z, 0.07)

spine = curve(
    [
        (0.41, 0.19, 0.17),
        (0.38, 0.25, 0.03),
        (0.27, 0.285, -0.14),
        (0.07, 0.3, -0.265),
        (-0.13, 0.31, -0.245),
        (-0.235, 0.31, -0.12),
        (-0.24, 0.3, 0.03),
    ],
    60,
)


def along(p, path):
    """Nearest sample of a path, and its direction there."""
    best = np.full(len(p), 9e9)
    index = np.zeros(len(p), dtype=int)
    for i, q in enumerate(path):
        d = ((p - q[:3]) ** 2).sum(axis=1)
        near = d < best
        best[near], index[near] = d[near], i
    way = unit(np.gradient(path[:, :3], axis=0))
    return index / (len(path) - 1), way[index]


def body(fox):
    c = Clay((-0.62, -0.03, -0.56), (0.7, 0.62, 0.5), 0.0095)
    # Hips, loin, ribs, withers and neck, seen from the brush to the skull.
    girth = [0.135, 0.17, 0.158, 0.172, 0.168, 0.142, 0.122]
    at = np.interp(np.linspace(0, 6, 13), range(7), girth)
    line = spine[np.linspace(0, 59, 13).astype(int)]
    for i in range(12):
        c.press(line[i], line[i + 1], at[i], at[i + 1], soft=0.05)
    c.press((0.06, 0.17, -0.2), (0.27, 0.17, 0.2), soft=0.1)
    c.press((0.1, 0.09, 0.0), (0.23, 0.1, 0.17), soft=0.08)
    # Thigh and shoulder stand proud of the flank. A tight seam keeps the
    # crease between muscle and ribs.
    c.press((0.3, 0.215, 0.05), (0.205, 0.2, 0.175), soft=0.035, rot=Q(Y, 0.5) @ Q(Z, 0.25))
    c.press((0.16, 0.12, 0.17), (0.13, 0.095, 0.085), soft=0.06, rot=Q(Y, 0.35))
    c.press((-0.275, 0.235, -0.12), (0.125, 0.165, 0.135), soft=0.04, rot=Q(X, 0.3))
    c.press((-0.235, 0.2, 0.0), (0.12, 0.12, 0.115), soft=0.07)
    c.press((-0.243, 0.165, 0.055), (0.092, 0.1, 0.075), soft=0.06)
    # Hind foot, tucked forward under the brush.
    c.press((0.2, 0.075, 0.24), (0.0, 0.05, 0.3), 0.05, 0.034, soft=0.05)
    c.press((-0.035, 0.044, 0.305), (0.052, 0.034, 0.038), soft=0.025)
    # Forelegs folded side by side below the chin.
    for x, turn in ((-0.325, -0.1), (-0.17, 0.06)):
        c.press((x, 0.12, -0.03), (x + 0.01, 0.062, 0.14), 0.072, 0.047, soft=0.06)
        c.press((x + 0.01, 0.062, 0.14), (x + turn * 0.2, 0.046, 0.325), 0.045, 0.034, soft=0.03)
        paw = V((x + turn * 0.3, 0.043, 0.375))
        c.press(paw, (0.046, 0.034, 0.056), soft=0.025, rot=Q(Y, turn))
        for j in range(4):
            s = j - 1.5
            c.press(
                paw + V((s * 0.0235, -0.003, 0.043 - 0.009 * abs(s))),
                (0.0145, 0.02, 0.026),
                soft=0.009,
                rot=Q(Y, turn + s * 0.12),
            )
    c.floor(0.014)
    # Loose locks give the outline some life before a single hair is grown.
    ruffle = noise(c.p * rows((1, 1.5, 1)), 0.075, 3) + 0.5 * noise(c.p, 0.034, 4)
    high = ramp(0.1, 0.2, c.p[..., 1])
    c.d += 0.0055 * high * ruffle
    p, faces, n = c.skin(17000, 2)

    x, y, z = p.T
    t, way = along(p, spine)
    up = n[:, 1]
    fine, broad = noise(p, 0.021, 5), noise(p, 0.11, 6)
    # Seen from above the coat runs from russet along the spine through a
    # clear orange to honey on the flanks and cream underneath.
    ridge = np.sqrt((((p - spine[(t * 59).round().astype(int), :3]) * (1, 0.25, 1)) ** 2).sum(axis=1))
    coat = Coat(len(p), amber)
    coat.lay(rust, 0.55 + 0.35 * broad)
    coat.lay(honey, 0.36 * ramp(0.27, 0.13, y + 0.02 * fine))
    coat.lay(russet, 0.72 * ramp(0.1, 0.02, ridge + 0.012 * fine) * ramp(0.2, 0.75, up))
    coat.lay(honey, 0.3 * bell(ridge, 0.15, 0.05) * (0.6 + 0.4 * broad))
    # A frosting of pale guard hair over the haunch, as on a real fox.
    haunch = bell(np.linalg.norm((p - (0.33, 0.33, 0.07)) / (1, 1, 1.1), axis=1), 0, 0.15)
    coat.lay(honey, 0.3 * haunch * ramp(-0.1, 0.6, fine))
    leg = ramp(0.0, 0.08, z) * ramp(0.125, 0.075, y) * ramp(-0.06, -0.12, x)
    foot = ramp(0.16, 0.05, x) * ramp(0.2, 0.25, z) * ramp(0.11, 0.08, y)
    coat.lay(cream, ramp(0.13, 0.075, y + 0.02 * fine) * (1 - leg) * (1 - foot))
    # The bib runs from the throat to the breast between the forelegs.
    bib = ramp(-0.06, 0.02, z + 0.02 * fine) * bell(x, -0.242, 0.11) * ramp(0.36, 0.3, y)
    coat.lay(snow, 1.25 * bib * (1 - leg))
    sock = ramp(0.0, 0.14, z + 0.03 * fine)
    coat.lay(rust, leg).lay(sable, 0.97 * leg * sock).lay(sable, 0.95 * foot)
    coat.dim(1 + 0.09 * fine + 0.07 * broad)

    # From the neck back to the hips, and down over the ribs.
    flow = -way + rows((0, -1, 0)) * (0.75 * ramp(0.06, 0.2, ridge))[:, None]
    # The thigh is combed down and back around its own curve.
    around = np.cross(rows((0.25, 0.95, 0.1)), p - rows((0.3, 0.2, 0.05)))
    flow = flow + unit(around) * (0.35 * haunch)[:, None]
    limb = np.maximum(leg, foot)[:, None]
    flow = flow * (1 - limb) + rows((0, -0.15, 1)) * leg[:, None] + rows((-1, -0.1, 0.3)) * foot[:, None]
    flow = flow * (1 - bib[:, None]) + rows((0, -1, 0.05)) * bib[:, None]
    length = 0.062 + 0.012 * broad + 0.02 * haunch
    length = length + 0.028 * ramp(0.72, 0.9, t)
    length = length * (1 - limb[:, 0]) + 0.013 * limb[:, 0]
    length = np.maximum(length, 0.058 * bib * (1 - leg))
    root = frame("Flank", parent=fox)
    return pelt(root, p, faces, coat.c, length, flatten(flow, n))


def brush(fox):
    at = V((0.42, 0.18, 0.2))
    path = curve(
        [
            (0.4, 0.185, 0.15, 0.05),
            (0.475, 0.17, 0.27, 0.074),
            (0.485, 0.158, 0.4, 0.104),
            (0.375, 0.15, 0.515, 0.122),
            (0.19, 0.143, 0.565, 0.126),
            (0.0, 0.131, 0.57, 0.12),
            (-0.17, 0.112, 0.55, 0.101),
            (-0.32, 0.088, 0.505, 0.07),
            (-0.43, 0.064, 0.44, 0.03),
            (-0.475, 0.055, 0.4, 0.006),
        ],
        72,
    )
    k = 30
    way = unit(np.gradient(path[:, :3], axis=0))
    points, faces, n = [], [], []
    for j, (q, d) in enumerate(zip(path, way)):
        side = unit(np.cross(d, (0, 1, 0)))
        up = np.cross(side, d)
        for i in range(k):
            a = tau * i / k
            out = side * cos(a) + up * sin(a)
            # Fullest below and to the outside, like a brush at rest.
            r = q[3] * (1 + 0.06 * sin(3 * a + j * 0.21) + 0.04 * sin(5 * a - j * 0.33))
            points.append(q[:3] + out * r * (1, 0.93, 1))
            n.append(out)
            if j:
                a0, a1 = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                faces += [(a0, a1, a1 + k), (a0, a1 + k, a0 + k)]
    p, n = np.array(points), unit(np.array(n))
    p[:, 1] = np.maximum(p[:, 1], 0.02)
    t = np.repeat(np.linspace(0, 1, len(path)), k)
    # Wind the faces outwards.
    a, b, c = (p[[f[i] for f in faces]] for i in range(3))
    if (np.cross(b - a, c - a) * n[[f[0] for f in faces]]).sum() < 0:
        faces = [f[::-1] for f in faces]
    fine, broad = noise(p, 0.026, 7), noise(p, 0.09, 8)
    up = n[:, 1]
    coat = Coat(len(p), amber)
    coat.lay(rust, 0.26 + 0.35 * broad)
    coat.lay(honey, 0.4 * ramp(0.3, -0.5, up))
    coat.lay(russet, 0.75 * ramp(0.35, 0.95, up + 0.2 * fine) * bell(t, 0.42, 0.33))
    # Black guard hairs gather in front of the white tip.
    coat.lay(sable, 0.62 * bell(t + 0.028 * fine, 0.665, 0.07) * ramp(-0.5, 0.5, up))
    coat.lay(smoke, 0.45 * bell(t, 0.24, 0.05) * ramp(0.3, 0.9, up))
    coat.lay(snow, ramp(0.69, 0.755, t + 0.055 * fine + 0.02 * broad))
    coat.dim(1 + 0.1 * fine + 0.06 * broad)
    flow = np.repeat(way, k, axis=0) + n * 0.1 + rows((0, -0.22, 0))
    length = 0.06 + 0.072 * ramp(0.05, 0.4, t) - 0.03 * ramp(0.8, 1, t) + 0.012 * broad
    root = frame("Brush", at, parent=fox)
    return pelt(root, p - rows(at), faces, coat.c, length, flatten(flow, n))


# Eyes in the space of the skull: centre, outward turn and size.
eye_at, eye_turn, eye_size = V((0.081, 0.037, 0.119)), Q(Y, 0.46) @ Q(X, -0.12), 0.04


def skull(fox):
    c = Clay((-0.33, -0.27, -0.29), (0.33, 0.28, 0.42), 0.0066)
    c.press((0, 0.045, -0.065), (0.15, 0.128, 0.155), soft=0.04)
    c.press((0, 0.062, 0.045), (0.112, 0.082, 0.115), soft=0.06)
    c.press((0, -0.055, -0.08), (0.13, 0.12, 0.15), soft=0.08)
    # Broad cheeks that sweep into the ruff.
    c.press((0.105, -0.028, 0.01), (0.088, 0.082, 0.112), soft=0.06, both=True)
    c.press((0.158, -0.052, -0.045), (0.078, 0.09, 0.075), soft=0.07, rot=Q(Y, 0.5) @ Q(Z, -0.35), both=True)
    c.press((0.07, 0.012, 0.105), (0.052, 0.04, 0.06), soft=0.05, both=True)
    # A slim muzzle, a soft stop, and full lips either side of the nose.
    c.press((0, -0.006, 0.13), (0, -0.042, 0.329), 0.062, 0.03, soft=0.055)
    c.press((0.025, -0.054, 0.285), (0.031, 0.026, 0.066), soft=0.026, rot=Q(Y, -0.13), both=True)
    c.press((0, -0.075, 0.1), (0, -0.082, 0.275), 0.052, 0.021, soft=0.03)
    # Brow ridge above, socket below.
    c.press((0.08, 0.079, 0.1), (0.042, 0.017, 0.03), soft=0.04, rot=Q(Z, -0.05) @ Q(Y, 0.4), both=True)
    c.carve(eye_at + V((0, -0.002, 0)), (0.039, 0.035, 0.0405), soft=0.014, both=True)
    # The parting of the lips.
    for s in (-1, 1):
        lip = [(0.004, -0.078, 0.352), (0.026, -0.086, 0.31), (0.044, -0.086, 0.25), (0.062, -0.074, 0.19)]
        for a, b in zip(lip, lip[1:]):
            c.carve((a[0] * s, *a[1:]), (b[0] * s, *b[1:]), 0.0055, 0.0045, soft=0.012)
    c.d += 0.0035 * noise(c.p, 0.045, 11) * ramp(0.1, -0.05, c.p[..., 2])
    p, faces, n = c.skin(11500, 1)

    x, y, z = p.T
    s = np.sign(x)
    a = np.abs(x)
    fine, broad = noise(p * rows((1.6, 1.6, 0.7)), 0.011, 12), noise(p, 0.05, 13)
    coat = Coat(len(p), amber)
    coat.lay(rust, 0.42 + 0.3 * broad + 0.35 * ramp(0.05, 0.15, y))
    coat.lay(honey, 0.5 * bell(a, 0.075, 0.035) * bell(y, 0.088, 0.025) * ramp(0.02, 0.1, z))
    coat.lay(russet, 0.5 * bell(x, 0, 0.026) * ramp(0.04, 0.12, y) * ramp(0.2, 0.05, z))
    coat.lay(honey, 0.45 * ramp(0.1, 0.17, a) * ramp(0.1, 0.02, y))
    # The white of the muzzle runs along the lip, under the eye and out
    # to a point at the edge of the cheek.
    edge = -0.018 - 0.13 * np.maximum(0, z - 0.12) + 0.16 * np.maximum(0, a - 0.05) - 0.05 * ramp(0, -0.12, z)
    edge = np.where(z > 0.2, np.minimum(edge, -0.03 - 0.15 * (z - 0.2)), edge)
    white = ramp(0.014, -0.012, y - edge + 0.006 * fine)
    coat.lay(cream, white).lay(snow, white * ramp(0.03, -0.03, y - edge))
    # A dark tear line leads from the inner corner of the eye to the nose.
    q = np.clip((z - 0.15) / 0.13, 0, 1)
    tear = np.exp(-(((a - (0.058 - 0.022 * q)) / 0.0125) ** 2) - ((y - (0.014 - 0.05 * q)) / 0.017) ** 2)
    coat.lay(smoke, 0.78 * tear * ramp(0.135, 0.165, z) * ramp(0.31, 0.23, z))
    eye = np.linalg.norm((np.stack((a, y, z), 1) - rows(eye_at)) / (1.12, 0.86, 1), axis=1)
    coat.lay(sable, ramp(0.039, 0.035, eye))
    coat.lay(sable, 0.95 * ramp(0.332, 0.344, z) * ramp(-0.074, -0.062, y))
    lip = ramp(0.012, 0.004, np.abs(y + 0.082 - 0.1 * np.maximum(0, 0.24 - z))) * ramp(0.17, 0.21, z)
    coat.lay(sable, 0.8 * lip * ramp(0.075, 0.05, a))
    coat.dim(1 + 0.13 * fine + 0.07 * broad)

    # Hair leaves the nose in every direction and fans out over the cheek.
    ruff = ramp(0.1, 0.175, a) * ramp(0.07, 0.0, y) * ramp(0.13, 0.02, z)
    throat = ramp(-0.08, -0.13, y) * ramp(0.2, 0.08, z)
    flow = np.stack((x * 1.9, 0.6 * (y + 0.03) + 0.1, np.full(len(p), -0.5)), axis=1)
    flow = flow * (1 - ruff[:, None]) + np.stack((s * 0.8, -0.62 + 0 * x, -0.42 + 0 * x), 1) * ruff[:, None]
    flow = flow * (1 - throat[:, None]) + rows((0, -0.6, -0.7)) * throat[:, None]
    length = 0.0105 - 0.003 * ramp(0.27, 0.34, z) + 0.013 * ramp(0.22, 0.07, z) + 0.016 * ramp(0.04, -0.12, z)
    length = length + 0.062 * ruff + 0.024 * throat
    length = length * (0.35 + 0.65 * ramp(0.044, 0.066, eye))
    length = np.where((z > 0.33) & (y > -0.07), 0, length)
    head = frame("Mask", head_at, head_turn, fox)
    return head, pelt(head, p, faces, coat.c, length, flatten(flow, n))


def nose(head):
    c = Clay((-0.06, -0.09, 0.3), (0.06, 0.02, 0.41), 0.0024)
    # A wide top that narrows to the lip, with a groove and comma nostrils.
    c.press((0, -0.031, 0.352), (0.026, 0.0165, 0.026), soft=0.01)
    c.press((0.0145, -0.038, 0.358), (0.0145, 0.0135, 0.0175), soft=0.01, both=True)
    c.press((0, -0.047, 0.355), (0.0095, 0.0105, 0.012), soft=0.012)
    c.carve((0, -0.066, 0.379), (0, -0.042, 0.3805), 0.0018, 0.0014, soft=0.005)
    c.carve((0.0135, -0.0395, 0.381), (0.0052, 0.0046, 0.012), soft=0.004, both=True)
    c.carve((0.0165, -0.0415, 0.376), (0.029, -0.0455, 0.361), 0.0038, 0.002, soft=0.004, both=True)
    p, faces, n = c.skin(2600, 1)
    coat = Coat(len(p), 0x1D1514).dim(1 + 0.14 * noise(p, 0.0045, 14))
    coat.lay(0x4A3530, 0.35 * ramp(0.3, 0.9, n[:, 1]))
    coat.lay(0x080505, 0.9 * ramp(0.373, 0.366, p[:, 2]) * ramp(0.2, 0.6, n[:, 2]))
    root = frame("Nose", parent=head)
    return pelt(root, p, faces, coat.c, 0, n, "Lacquer")


def eye(head, s):
    turn = eye_turn if s > 0 else Q((eye_turn.w, eye_turn.x, -eye_turn.y, -eye_turn.z))
    h = Model("Eye" + "LR"[s > 0], (eye_at.x * s, eye_at.y, eye_at.z), turn, head)
    r = eye_size * 0.955
    rings = [0, 0.16, 0.3, 0.355, 0.39, 0.46, 0.54, 0.62, 0.68, 0.72, 0.78, 0.9, 1.1, 1.5]
    k = 56
    points, tones, faces = [], [], []
    lit = Random(5)
    streak = [lit.random() for _ in range(k)]
    for j, a in enumerate(rings):
        for i in range(k):
            t = tau * i / k
            # The pupil is an upright oval, open for the evening light.
            squeeze = 1 - 0.32 * abs(cos(t)) ** 1.5 * (a < 0.37)
            b = a * squeeze
            points.append((r * sin(b) * cos(t), r * sin(b) * sin(t), r * cos(b)))
            if a <= 0.355:
                tone = (0.004, 0.003, 0.003)
            else:
                u = min(1, (a - 0.355) / 0.36)
                inner, outer, rim = (0.72, 0.27, 0.03), (0.3, 0.085, 0.01), (0.02, 0.008, 0.005)
                mix = [o + (q - o) * (1 - u) ** 0.8 for q, o in zip(inner, outer)]
                w = max(0, min(1, (a - 0.64) / 0.08))
                shade = 0.62 + 0.6 * streak[i] * sin(pi * min(1, u)) + 0.3 * max(0, -sin(t))
                tone = tuple((m + (q - m) * w) * shade for m, q in zip(mix, rim))
            tones.append(tone)
            if j:
                b0, b1 = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                faces.append((b0, b0 + k, b1 + k, b1) if j > 1 else (b0, b0 + k, b1 + k))
    h.part("Lacquer", points, faces, colors=tones, smooth=True)
    h.ball((-0.0085, 0.0085, r * 0.95), (0.0042, 0.0046, 0.0014), 0xFFF8E8, "Lacquer", n=12, k=6)
    h.finish()


def ear(head, s):
    at = V((s * 0.108, 0.118, -0.062))
    root = frame("Ear" + "LR"[s > 0], at, Q(Y, s * 0.3) @ Q(Z, -s * 0.3) @ Q(X, -0.1), head)
    high, wide, tall, across = 0.285, 0.084, 34, 27
    front, back, info = [], [], []
    for j in range(tall):
        f = j / (tall - 1)
        # A rounded tip, a full outer edge and a straighter inner one.
        w = wide * max(0, 1 - f**1.75) ** 0.86 * (0.98 + 0.16 * sin(pi * min(1, f * 1.3)) ** 1.2)
        for i in range(across):
            a = 2 * i / (across - 1) - 1
            bulge = 1.13 if a * s > 0 else 0.9
            x = w * a * bulge + s * 0.018 * f * f
            y = high * f - 0.05
            depth = (1 - a * a) ** 0.62 * (0.07 * (1 - f) ** 0.7 + 0.006)
            z = -depth + 0.022 * sin(pi * f) - 0.03 * f * f + 0.012 * a * a * (1 - f)
            thick = 0.0085 * (1 - a * a) ** 0.4 * (1 - 0.6 * f) + 0.0012
            front.append((x, y, z))
            back.append((x, y - 0.002 * f, z - thick))
            info.append((f, a, a * s))
    quads = []
    for j in range(tall - 1):
        for i in range(across - 1):
            q = j * across + i
            quads += [(q, q + 1, q + across + 1), (q, q + across + 1, q + across)]
    m = len(front)
    p = np.array(front + back)
    faces = quads + [(b + m, a + m, c + m) for a, b, c in quads]
    n = np.zeros_like(p)
    for f in faces:
        v = np.cross(p[f[1]] - p[f[0]], p[f[2]] - p[f[0]])
        for i in f:
            n[i] += v
    n = unit(n)
    f, a, outer = np.tile(np.array(info), (2, 1)).T
    inside = np.r_[np.ones(m), np.zeros(m)]
    rim = np.abs(a)
    fine = noise(p, 0.012, 15)
    coat = Coat(len(p), 0x8E5040)
    # Bare, warm skin deep in the cup, pale hair from the edges inwards.
    coat.lay(0x3A1C16, inside * ramp(0.75, 0.1, rim) * ramp(0.7, 0.1, f))
    coat.lay(cream, inside * ramp(0.3, 0.68, rim + 0.1 * fine) * 0.95)
    coat.lay(amber, inside * ramp(0.93, 1.0, rim))
    coat.lay(rust, (1 - inside))
    coat.lay(sable, (1 - inside) * ramp(0.2, 0.42, f + 0.06 * fine))
    coat.lay(sable, inside * ramp(0.86, 0.97, f + 0.03 * fine))
    coat.dim(1 + 0.1 * fine)
    up = np.tile(rows((0, 1, 0)), (len(p), 1))
    # Tufts lean from both edges across the opening.
    lean = np.stack((-np.sign(a) * 0.62, 0.95 + 0 * a, 0.35 + 0 * a), axis=1)
    flow = np.where((inside * (rim > 0.25))[:, None] > 0, lean, up)
    length = 0.012 + 0.066 * inside * ramp(0.3, 0.75, rim) * ramp(0.86, 0.35, f)
    length = length + 0.012 * (1 - inside) * ramp(0.3, 0, f)
    length = np.where((inside < 1) & (rim > 0.78), 0, length)
    comb = np.where((inside > 0)[:, None], unit(flow), flatten(flow, n))
    return pelt(root, p, faces, coat.c, length, comb)


def whiskers(head):
    h = Model("Whiskers", parent=head)
    r = Random(91)
    for s in (-1, 1):
        for j in range(11):
            row, step = j % 3, j // 3
            root = V((s * (0.043 + 0.003 * step), -0.05 - 0.0085 * row, 0.318 - 0.019 * step))
            tip = root + V(
                (
                    s * (0.13 + 0.03 * step + 0.02 * r.random()),
                    0.012 - 0.035 * row + 0.03 * r.random(),
                    -0.03 - 0.03 * step + 0.02 * r.random(),
                )
            )
            mid = root.lerp(tip, 0.5) + V((0, 0.02 + 0.008 * r.random(), 0.018))
            path = [bez(root, root.lerp(mid, 0.7), mid.lerp(tip, 0.45), tip, i / 8) for i in range(9)]
            h.tube(path, [0.0011 * (1 - 0.9 * i / 8) for i in range(9)], 0x1C1210, F, 4)
    h.finish()


def build():
    # The slope is tangent to the tile at the centre of the sleeping hollow.
    root = frame("Fox", [1.983, 3.563, 1.368], Q(X, 0.449) @ Q(Y, 0.105))
    root.scale = (1.13,) * 3
    flank = body(root)
    tail = brush(root)
    head, mask = skull(root)
    ears = [ear(head, s) for s in (-1, 1)]
    snout = nose(head)
    for s in (-1, 1):
        eye(head, s)
    whiskers(head)
    settle([flank, tail, mask, *ears, snout])
