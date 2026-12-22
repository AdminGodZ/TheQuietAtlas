"""The red pandas: one curled up on the streetcar roof, two on their feet.

Every skin is sculpted as a blended volume and combed. The browser grows the
coat, bends the necks and legs, and lays the one straight tail along a curve.
"""

import numpy as np
from math import cos, pi, sin, sqrt, tau
from mathutils import Quaternion as Q, Vector as V
from random import Random
from coach import E, green, petal
from features import cup, eyeball
from sculpt import Clay, Coat, along, bell, curve, flatten, noise, pelt, ramp, rows, settle, unit
from studio import B, C, G, Model, UP, X, Y, Z, bez, frame, scale, white

F = "Fur"
rust = 0xBE4A1B
amber = 0xDC6E2C
russet = 0x74240F
honey = 0xE8954A
buff = 0xE9A866
cream = 0xF7DFC0
snow = 0xFFF6EA
sable = 0x2A1814
umber = 0x4A2018


def cap():
    h = Model("PorterCap")
    h.turn(
        E,
        (0, 0, 0),
        [(0.119, 0.007), (0.132, 0.021), (0.143, 0.081), (0.139, 0.112), (0.106, 0.123)],
        0x271719,
        UP,
        n=22,
    )
    h.rod((0, 0.016, 0), (0, 0.049, 0), 0.141, green, E, n=22)
    h.pipe((0, 0.049, 0), 0.14, 0.006, white, B, UP, n=21)
    h.ball((0, 0.023, 0.103), (0.137, 0.018, 0.088), 0x201B1C, C, n=19, k=7)
    petal(h, (0, 0.078, 0.146), 0.027)
    h.finish()


# Eyes in the space of the skull: centre and outward turn.
eye_at, eye_turn = V((0.083, 0.0088, 0.1198)), Q(Y, 0.42) @ Q(X, -0.06)


def smile(t):
    """One half of the mouth, from below the nose out to the cheek."""
    x = np.interp(t, [0, 0.25, 0.5, 0.78, 1], [0, 0.015, 0.034, 0.053, 0.065])
    y = np.interp(t, [0, 0.25, 0.5, 0.78, 1], [-0.0865, -0.0945, -0.095, -0.0865, -0.0745])
    return float(x), float(y)


def front_of(c, x, y):
    return reach(c, (x, y, 0), (0, 0, 1), 0)


def mouth(head, c):
    """A fine dark line in the crease of the lips and up to the nose."""
    h = Model("Mouth", parent=head)
    n = 18
    for s in (-1, 1):
        path = []
        for i in range(n):
            x, y = smile(i / (n - 1))
            path.append(V((s * x, y, front_of(c, x, y) + 0.0012)))
        path = [path[0]] + [(a + 2 * b + d) / 4 for a, b, d in zip(path, path[1:], path[2:])] + [path[-1]]
        h.tube(path, [0.0026 * (1 - 0.75 * (i / (n - 1)) ** 2) for i in range(n)], 0x24120E, F, 6)
    lip = [V((0, y, front_of(c, 0, y) + 0.0008)) for y in np.linspace(-0.062, -0.0865, 6)]
    h.tube(lip, 0.0018, 0x24120E, F, 6)
    h.finish()


def skull():
    c = Clay((-0.34, -0.27, -0.29), (0.34, 0.28, 0.36), 0.0066)
    # A broad, low skull with a full brow.
    c.press((0, 0.038, -0.045), (0.178, 0.142, 0.165), soft=0.04)
    c.press((0, 0.05, 0.05), (0.138, 0.088, 0.105), soft=0.06)
    c.press((0, -0.06, -0.075), (0.14, 0.12, 0.15), soft=0.08)
    # Round cheeks that carry the white fans.
    c.press((0.115, -0.038, 0.035), (0.094, 0.088, 0.1), soft=0.06, both=True)
    c.press((0.172, -0.05, -0.02), (0.07, 0.086, 0.075), soft=0.07, rot=Q(Y, 0.4) @ Q(Z, -0.3), both=True)
    c.press((0.075, -0.022, 0.115), (0.05, 0.04, 0.05), soft=0.05, both=True)
    # Short, blunt muzzle with a soft stop and full lips.
    c.press((0, 0.008, 0.11), (0, -0.034, 0.203), 0.06, 0.038, soft=0.05)
    c.press((0, -0.06, 0.115), (0, -0.068, 0.187), 0.08, 0.052, soft=0.045)
    c.press((0.032, -0.07, 0.19), (0.041, 0.034, 0.045), soft=0.03, rot=Q(Y, -0.18), both=True)
    c.press((0, -0.108, 0.165), (0.04, 0.024, 0.04), soft=0.03)
    c.press((0.088, 0.066, 0.1), (0.046, 0.019, 0.034), soft=0.04, rot=Q(Z, -0.12) @ Q(Y, 0.4), both=True)
    c.carve(eye_at + V((0, -0.001, 0)), (0.0385, 0.0365, 0.04), soft=0.013, both=True)
    # The lips part below the nose and curl up into the cheek.
    for t in np.linspace(0, 1, 24):
        x, y = smile(t)
        c.carve((x, y, front_of(c, x, y)), (0.004, 0.004, 0.004), soft=0.009, both=True)
    c.d += 0.0035 * noise(c.p, 0.045, 11) * ramp(0.1, -0.05, c.p[..., 2])
    p, faces, n = c.skin(11500, 1)

    x, y, z = p.T
    s, a = np.sign(x), np.abs(x)
    fine, broad = noise(p * rows((1.6, 1.6, 0.7)), 0.011, 12), noise(p, 0.05, 13)
    front = ramp(0.0, 0.07, z)
    coat = Coat(len(p), rust)
    coat.lay(amber, 0.45 + 0.3 * broad + 0.3 * ramp(0.06, 0.16, y))
    coat.lay(honey, 0.35 * bell(x, 0, 0.05) * bell(y, 0.09, 0.05) * front)
    coat.lay(russet, 0.45 * ramp(0.14, 0.2, a) * ramp(-0.02, 0.05, y))
    # The dark tear runs from the eye past the corner of the mouth to the throat.
    path = np.interp(y, [-0.17, -0.12, -0.07, -0.015, 0.02], [0.128, 0.115, 0.1, 0.09, 0.088])
    width = np.interp(y, [-0.17, -0.1, -0.03, 0.02], [0.05, 0.03, 0.026, 0.027])
    # White cheeks, a white brow above each eye and a white muzzle.
    cheek = np.sqrt(((a - 0.186) / 0.064) ** 2 + ((y + 0.026 - 0.25 * (a - 0.186)) / 0.066) ** 2)
    coat.lay(cream, ramp(1.12, 0.82, cheek + 0.1 * fine) * ramp(-0.08, 0.0, z))
    coat.lay(snow, ramp(0.95, 0.5, cheek) * ramp(-0.05, 0.03, z))
    q, r = a - 0.086, y - 0.073
    brow = np.sqrt(((q + 0.15 * r) / 0.038) ** 2 + ((r + 0.16 * q) / 0.026) ** 2)
    coat.lay(snow, ramp(1.2, 0.72, brow + 0.12 * fine) * front)
    coat.lay(cream, 0.6 * bell(x, 0, 0.03) * ramp(0.075, 0.0, y) * front)
    muzzle = np.sqrt((a / 0.079) ** 2 + ((y + 0.07) / 0.064) ** 2)
    white_ = ramp(1.12, 0.86, muzzle + 0.07 * fine) * ramp(0.08, 0.13, z)
    tear = np.exp(-np.abs((a - path) / width) ** 2.6) * ramp(0.012, -0.012, y) * ramp(0.02, 0.09, z)
    coat.lay(russet, tear * (1 - 0.92 * white_))
    coat.lay(umber, 0.75 * tear * ramp(-0.13, -0.03, y) * (1 - white_))
    coat.lay(snow, white_)
    # Below the chin the coat turns black like the chest.
    throat = ramp(-0.105, -0.15, y + 0.02 * fine) * ramp(0.2, 0.15, z)
    coat.lay(umber, throat).lay(sable, 0.8 * ramp(-0.13, -0.18, y))
    eye = np.linalg.norm((np.stack((a, y, z), 1) - rows(eye_at)) / (1.16, 0.88, 1), axis=1)
    coat.lay(russet, 0.8 * ramp(0.058, 0.042, eye)).lay(umber, 0.7 * ramp(0.054, 0.04, eye) * ramp(0.03, 0.0, y))
    coat.lay(sable, ramp(0.0385, 0.034, eye))
    line = np.array([smile(t) for t in np.linspace(0, 1, 24)])
    seam = np.min([np.hypot(a - u, y - v) for u, v in line], axis=0)
    coat.dim(1 + 0.12 * fine + 0.06 * broad)

    # Hair leaves the nose in every direction and fans out over the cheek.
    ruff = ramp(0.115, 0.185, a) * ramp(0.06, -0.01, y) * ramp(0.13, 0.03, z)
    under = ramp(-0.09, -0.14, y) * ramp(0.17, 0.07, z)
    flow = np.stack((x * 1.9, 0.6 * (y + 0.04) + 0.1, np.full(len(p), -0.5)), axis=1)
    flow = flow * (1 - ruff[:, None]) + np.stack((s * 0.85, -0.55 + 0 * x, -0.3 + 0 * x), 1) * ruff[:, None]
    flow = flow * (1 - under[:, None]) + rows((0, -0.6, -0.7)) * under[:, None]
    length = 0.0085 + 0.012 * ramp(0.2, 0.08, z) + 0.016 * ramp(0.04, -0.12, z)
    length = length + 0.05 * ruff + 0.024 * under + 0.011 * ramp(1.1, 0.6, brow) * front
    length = length * (0.4 + 0.6 * ramp(0.036, 0.058, eye))
    # Short hair along the lips keeps the smile clean.
    length = length * (1 - 0.85 * ramp(0.013, 0.005, seam) * ramp(0.1, 0.13, z))
    length = np.where((np.linalg.norm((p - (0, -0.034, 0.24)) / (1.25, 0.9, 1), axis=1) < 0.029), 0, length)
    head = frame("PandaMask")
    mouth(head, c)
    return head, pelt(head, p, faces, coat.c, length, flatten(flow, n))


def nose(head):
    c = Clay((-0.06, -0.1, 0.17), (0.06, 0.03, 0.3), 0.0024)
    # Broad and round on top, with a groove and comma nostrils.
    c.press((0, -0.03, 0.229), (0.033, 0.023, 0.026), soft=0.012)
    c.press((0.017, -0.039, 0.235), (0.0165, 0.0165, 0.0185), soft=0.012, both=True)
    c.press((0, -0.052, 0.232), (0.012, 0.013, 0.013), soft=0.014)
    c.carve((0, -0.074, 0.2565), (0, -0.046, 0.2595), 0.0018, 0.0012, soft=0.006)
    c.carve((0.0165, -0.042, 0.257), (0.0064, 0.0052, 0.012), soft=0.005, both=True)
    c.carve((0.0195, -0.044, 0.2535), (0.029, -0.0475, 0.244), 0.0028, 0.0008, soft=0.005, both=True)
    p, faces, n = c.skin(2400, 1)
    coat = Coat(len(p), 0x1D1514).dim(1 + 0.14 * noise(p, 0.0045, 14))
    coat.lay(0x4A3530, 0.35 * ramp(0.3, 0.9, n[:, 1]))
    root = frame("Nose", parent=head)
    return pelt(root, p, faces, coat.c, 0, n, C)


def ear(head, s):
    at = V((s * 0.152, 0.106, -0.045))
    root = frame("Ear" + "LR"[s > 0], at, Q(Y, s * 0.22) @ Q(Z, -s * 0.54) @ Q(X, -0.06), head)
    p, faces, n, f, a, inside = cup(s, 0.198, 0.092, taper=2.7, blunt=0.6, depth=0.062, lean=0.008, tall=28)
    rim, fine = np.abs(a), noise(p, 0.012, 15)
    edge = np.maximum(rim, ramp(0.55, 0.98, f))
    coat = Coat(len(p), 0x5A2A20)
    # A dark cup with a broad white border, rusty behind.
    coat.lay(sable, inside * ramp(0.75, 0.2, rim) * ramp(0.75, 0.1, f))
    coat.lay(snow, inside * ramp(0.46, 0.7, edge + 0.1 * fine))
    coat.lay(russet, (1 - inside) * 0.9)
    coat.lay(rust, (1 - inside) * ramp(0.5, 0.1, f))
    coat.lay(snow, (1 - inside) * ramp(0.62, 0.86, edge + 0.08 * fine))
    coat.dim(1 + 0.08 * fine)
    lean = np.stack((-np.sign(a) * 0.3 * (rim < 0.8) + np.sign(a) * 0.4 * (rim >= 0.8), 1 + 0 * a, 0.3 + 0 * a), axis=1)
    up = np.stack((0.35 * a, 1 + 0 * a, 0 * a), axis=1)
    length = 0.013 + 0.034 * inside * ramp(0.3, 0.75, rim) * ramp(1, 0.5, f) + 0.013 * ramp(0.6, 0.95, edge)
    length = length + 0.014 * (1 - inside) * ramp(0.4, 0, f)
    comb = np.where((inside > 0)[:, None], unit(lean), flatten(up, n))
    return pelt(root, p, faces, coat.c, length, comb)


def whiskers(head):
    h = Model("Whiskers", parent=head)
    r = Random(91)
    for s in (-1, 1):
        for j in range(8):
            row, step = j % 3, j // 3
            root = V((s * (0.056 + 0.003 * step), -0.061 - 0.009 * row, 0.212 - 0.014 * step))
            tip = root + V(
                (
                    s * (0.115 + 0.022 * step + 0.02 * r.random()),
                    0.006 - 0.032 * row + 0.025 * r.random(),
                    -0.02 - 0.025 * step + 0.02 * r.random(),
                )
            )
            mid = root.lerp(tip, 0.5) + V((0, 0.016 + 0.008 * r.random(), 0.016))
            path = [bez(root, root.lerp(mid, 0.7), mid.lerp(tip, 0.45), tip, i / 8) for i in range(9)]
            h.tube(path, [0.001 * (1 - 0.88 * i / 8) for i in range(9)], 0xE9DCCB, F, 4)
    h.finish()


def head():
    root, mask = skull()
    ears = [ear(root, s) for s in (-1, 1)]
    snout = nose(root)
    for s in (-1, 1):
        turn = eye_turn if s > 0 else Q((eye_turn.w, eye_turn.x, -eye_turn.y, -eye_turn.z))
        dark = ((0.075, 0.026, 0.011), (0.034, 0.012, 0.007), (0.006, 0.004, 0.003))
        eyeball("Iris" + "LR"[s > 0], (eye_at.x * s, eye_at.y, eye_at.z), turn, root, 0.0382, dark, 0.05, (0.0125, (0.0062, 0.0068, 0.002)))
    whiskers(root)
    settle([mask, *ears, snout])


def toes(c, paw, turn, wide=0.05, long=0.066):
    """Four round toes in front of a broad, furry sole."""
    paw = V(paw)
    c.press(paw, (wide, 0.034, long), soft=0.03, rot=Q(Y, turn))
    for j in range(4):
        s = j - 1.5
        q = Q(Y, turn) @ V((s * 0.0255, -0.004, long * 0.8 - 0.008 * abs(s)))
        c.press(paw + q, (0.0155, 0.021, 0.027), soft=0.009, rot=Q(Y, turn + s * 0.14))


def dress(p, n, spine, seed, black, limb, down):
    """The body coat: fox red above, black below and on the legs."""
    x, y, z = p.T
    t, way = along(p, spine)
    fine, broad = noise(p, 0.021, seed), noise(p, 0.11, seed + 1)
    ridge = np.linalg.norm((p - spine[(t * (len(spine) - 1)).round().astype(int), :3]) * (1, 0.25, 1), axis=1)
    coat = Coat(len(p), rust)
    coat.lay(amber, 0.4 + 0.35 * broad)
    coat.lay(honey, 0.34 * ramp(0.35, 0.95, n[:, 1]) * ramp(-0.3, 0.5, fine))
    coat.lay(russet, 0.6 * bell(black, -0.045, 0.05))
    dark = ramp(-0.02, 0.022, black + 0.018 * fine)
    coat.lay(umber, dark).lay(sable, 0.85 * ramp(0, 0.05, black))
    coat.dim(1 + 0.09 * fine + 0.04 * broad + 0.35 * dark * ramp(0.0, 0.9, n[:, 1]))
    flow = -way + rows((0, -1, 0)) * (0.7 * ramp(0.05, 0.17, ridge))[:, None]
    flow = flow * (1 - limb[:, None]) + down * limb[:, None]
    length = 0.05 + 0.01 * broad
    length = length * (1 - limb) + 0.02 * limb
    return coat, length, flow, t


def nap():
    spine = curve(
        [
            (0.3, 0.17, 0.17),
            (0.345, 0.205, 0.02),
            (0.27, 0.235, -0.15),
            (0.08, 0.25, -0.25),
            (-0.12, 0.262, -0.21),
            (-0.21, 0.28, -0.08),
            (-0.215, 0.31, 0.08),
        ],
        60,
    )
    c = Clay((-0.52, -0.03, -0.54), (0.62, 0.56, 0.52), 0.0095)
    girth = [0.12, 0.155, 0.165, 0.175, 0.17, 0.148, 0.125]
    at = np.interp(np.linspace(0, 6, 13), range(7), girth)
    line = spine[np.linspace(0, 59, 13).astype(int)]
    for i in range(12):
        c.press(line[i], line[i + 1], at[i], at[i + 1], soft=0.05)
    c.press((0.05, 0.15, -0.09), (0.26, 0.15, 0.2), soft=0.1)
    c.press((0.09, 0.235, -0.06), (0.21, 0.135, 0.17), soft=0.1)
    # Thigh, shoulder and breast.
    c.press((0.215, 0.175, 0.1), (0.175, 0.165, 0.155), soft=0.035, rot=Q(Y, 0.5) @ Q(Z, 0.2))
    c.press((-0.265, 0.2, -0.05), (0.115, 0.155, 0.13), soft=0.045, rot=Q(X, 0.3))
    c.press((-0.215, 0.18, 0.06), (0.11, 0.13, 0.1), soft=0.06)
    # Hind paw and folded forepaws, tucked behind the tail.
    c.press((0.13, 0.06, 0.2), (0.0, 0.045, 0.27), 0.055, 0.04, soft=0.05)
    toes(c, (-0.02, 0.042, 0.285), -1.2)
    for x, turn in ((-0.305, -0.08), (-0.135, 0.1)):
        c.press((x, 0.13, 0.02), (x + 0.01, 0.062, 0.17), 0.078, 0.052, soft=0.06)
        c.press((x + 0.01, 0.062, 0.17), (x, 0.05, 0.28), 0.05, 0.042, soft=0.03)
        toes(c, (x, 0.043, 0.315), turn)
    c.floor(0.012)
    ruffle = noise(c.p * rows((1, 1.5, 1)), 0.075, 3) + 0.5 * noise(c.p, 0.034, 4)
    c.d += 0.0035 * ramp(0.1, 0.2, c.p[..., 1]) * ruffle
    p, faces, n = c.skin(13000, 2)
    x, y, z = p.T
    fore = ramp(0.03, 0.1, z) * ramp(-0.04, -0.09, x)
    hind = ramp(0.17, 0.11, x) * ramp(0.2, 0.25, z) * ramp(0.12, 0.09, y)
    limb = np.clip(fore * ramp(0.12, 0.08, y) + hind, 0, 1)
    black = np.maximum(0.105 - y, 0.25 * np.maximum(fore, hind) - 0.2)
    black = np.where((z > 0) & (x < -0.05), np.maximum(black, 0.19 - y), black)
    coat, length, flow, t = dress(p, n, spine, 5, black, limb, rows((0, -0.15, 1)))
    haunch = bell(np.linalg.norm(p - (0.235, 0.3, 0.1), axis=1), 0, 0.14)
    around = np.cross(rows((0.25, 0.95, 0.1)), p - rows((0.215, 0.2, 0.08)))
    flow = flow + unit(around) * (0.3 * haunch)[:, None]
    breast = (fore * ramp(0.09, 0.14, y))[:, None]
    flow = flow * (1 - breast) + rows((0, -1, 0.05)) * breast
    length = length + 0.016 * haunch + 0.015 * ramp(0.75, 0.95, t) * (1 - limb)
    root = frame("Napping")
    settle([pelt(frame("RestCoat", parent=root), p, faces, coat.c, length, flatten(flow, n))])


# Joints of the standing body, repeated in src/levels/blossom-line/pandas.ts.
hip, ankle, bone = 0.3, 0.062, 0.142
stance = {"Fore": (0.108, 0.165, -1), "Rear": (0.112, -0.205, 1)}


def walk():
    spine = curve(
        [
            (0, 0.3, -0.33),
            (0, 0.36, -0.24),
            (0, 0.39, -0.08),
            (0, 0.378, 0.08),
            (0, 0.4, 0.19),
            (0, 0.47, 0.285),
        ],
        60,
    )
    c = Clay((-0.32, -0.03, -0.54), (0.32, 0.68, 0.48), 0.0085)
    girth = [0.09, 0.142, 0.15, 0.155, 0.142, 0.115]
    at = np.interp(np.linspace(0, 5, 11), range(6), girth)
    line = spine[np.linspace(0, 59, 11).astype(int)]
    for i in range(10):
        c.press(line[i], line[i + 1], at[i], at[i + 1], soft=0.05)
    c.press((0, 0.3, -0.02), (0.145, 0.12, 0.21), soft=0.07)
    c.press((0, 0.32, 0.17), (0.105, 0.12, 0.09), soft=0.06)
    for name, (x, z, bend) in stance.items():
        knee = V((x, (hip + ankle) / 2, z + bend * sqrt(bone**2 - ((hip - ankle) / 2) ** 2)))
        rear = name == "Rear"
        c.press(
            (x - 0.012, hip - 0.01, z + bend * 0.02),
            (0.07, 0.112, 0.1) if rear else (0.062, 0.115, 0.08),
            soft=0.04,
            rot=Q(X, -0.35 * bend),
            both=True,
        )
        c.press((x, hip - 0.04, z + bend * 0.02), knee, 0.07, 0.058, soft=0.045, both=True)
        c.press(knee, (x + 0.004, ankle + 0.01, z), 0.055, 0.045, soft=0.035, both=True)
        for s in (-1, 1):
            toes(c, (s * (x + 0.005), 0.04, z + 0.032), s * 0.1)
    c.floor(0.008)
    ruffle = noise(c.p * rows((1, 1.5, 1)), 0.075, 3) + 0.5 * noise(c.p, 0.034, 4)
    c.d += 0.0035 * ramp(0.18, 0.28, c.p[..., 1]) * ruffle
    p, faces, n = c.skin(14000, 2)
    x, y, z = p.T
    limb = ramp(0.27, 0.18, y) * ramp(0.03, 0.07, np.abs(x))
    # The black of the legs climbs over the shoulder and the whole breast.
    line_ = 0.255 + 0.1 * ramp(0.06, 0.2, z) - 0.03 * bell(z, -0.05, 0.08)
    coat, length, flow, t = dress(p, n, spine, 25, line_ - y, limb, rows((0, -1, 0.05)))
    foot = ramp(0.085, 0.05, y)[:, None]
    flow = flow * (1 - foot) + rows((0, -0.15, 1)) * foot
    breast = ramp(0.17, 0.25, z) * ramp(0.42, 0.34, y)
    flow = flow * (1 - breast[:, None]) + rows((0, -1, 0.05)) * breast[:, None]
    length = length + 0.012 * ramp(0.8, 0.97, t) - 0.006 * foot[:, 0]
    root = frame("Walking")
    cloth, under = kerchief(root, c, p)
    length = length * (1 - 0.8 * under)
    skin = pelt(frame("Flank", parent=root), p, faces, coat.c, length, flatten(flow, n))
    settle([skin, cloth])


def reach(c, a, d, gap):
    """How far from a point the cloth lies above the skin in one direction."""
    t = np.linspace(0.02, 0.32, 121)
    q = (rows(a) + t[:, None] * rows(d) - c.low) / c.voxel
    i = np.floor(q).astype(int)
    i = np.clip(i, 0, np.array(c.d.shape) - 2)
    f = q - i
    total = 0
    for k in range(8):
        o = np.array([k & 1, k >> 1 & 1, k >> 2 & 1])
        j = i + o
        total = total + np.prod(np.where(o, f, 1 - f), axis=1) * c.d[j[:, 0], j[:, 1], j[:, 2]]
    out = np.nonzero(total > gap)[0]
    return t[out[0]] if len(out) else t[-1]


scarlet = 0xD02A22


def kerchief(root, c, skin):
    """A red neckerchief draped over the breast, with a bell at the knot."""
    h = Model("Kerchief", parent=root)
    centre, axis = V((0, 0.4, 0.2)), V((0, 0.62, 0.78)).normalized()
    low = axis.cross(X).normalized()
    if low.y > 0:
        low = -low
    around, down = 40, 9
    outer = []
    for i in range(around):
        a = tau * i / around - pi
        fall = 0.012 + 0.024 * ramp(2.6, 1.4, abs(a)) + 0.135 * max(0, 1 - abs(a) / 1.15) ** 0.9
        ray = low * cos(a) + X * sin(a)
        for j in range(down):
            s = j / (down - 1)
            at = centre + axis * (0.03 - fall * s)
            fold = 0.0045 * sin(a * 9 + 2.4 * s) * s + 0.003 * sin(a * 17 + 1)
            r = reach(c, at, ray, (0.027 + 0.006 * sin(pi * s)) * (0.25 + 0.75 * ramp(2.4, 1.1, abs(a)))) + fold
            outer.append(at + ray * r)
    pts = np.array(outer).reshape(around, down, 3)
    # Relax the cloth so it bridges the hollows of the coat.
    for _ in range(5):
        pts = 0.5 * pts + 0.25 * (np.roll(pts, 1, 0) + np.roll(pts, -1, 0))
        pts[:, 1:-1] = 0.6 * pts[:, 1:-1] + 0.2 * (pts[:, :-2] + pts[:, 2:])
    outer = pts.reshape(-1, 3)
    inner = outer - np.repeat(unit(pts.mean(axis=1) - rows(centre)), down, axis=0) * 0.006
    vs = np.concatenate((outer, inner))
    m = len(outer)
    fs, tones, uv = [], [], []
    for i in range(around):
        for j in range(down):
            hem = 0.86 < j / (down - 1) < 0.97
            tones.append(scale(cream, 0.9) if hem else scale(scarlet, 0.86 + 0.2 * sin(i * 9 * tau / around + 1.2)))
            uv.append((i / around * 1.6, j / down * 0.42))
            a0, a1 = i * down + j, (i + 1) % around * down + j
            if j + 1 < down:
                fs += [(a0, a0 + 1, a1 + 1, a1), (a0 + m, a1 + m, a1 + 1 + m, a0 + 1 + m)]
            else:
                fs.append((a0, a0 + m, a1 + m, a1))
    h.part(F, vs, fs, colors=tones + [scale(scarlet, 0.5)] * m, uv=uv + uv, smooth=True)
    # The rolled edge around the neck.
    roll = [V(pts[i % around, 0]) + axis * 0.004 for i in range(around + 1)]
    h.tube(roll, [0.0165 + 0.003 * sin(i * 1.9) for i in range(around + 1)], scarlet, F, 7)
    front = V(pts[around // 2, 1])
    h.ball(front + V((0, -0.004, 0.012)), (0.026, 0.02, 0.016), scarlet, F, n=14, k=8)
    h.ball(front + V((0, -0.034, 0.024)), (0.023, 0.022, 0.021), white, G, n=18, k=10)
    h.pipe(front + V((0, -0.034, 0.024)), 0.0225, 0.0024, white, G, UP, n=24)
    h.ball(front + V((0, -0.052, 0.03)), (0.0045, 0.004, 0.011), 0x140C08, C, n=8, k=5)
    h.finish()
    surface = next(o for o in h.root.children)
    d = np.full(len(skin), 9.0)
    for q in outer[::2]:
        d = np.minimum(d, np.linalg.norm(skin - q, axis=1))
    return surface, ramp(0.05, 0.034, d)


def tail():
    """A straight brush along -Z. The game bends it around the animal."""
    long, k, m = 1.1, 24, 66
    t = np.linspace(0, 1, m)
    r = np.interp(t, [0, 0.06, 0.2, 0.5, 0.8, 0.93, 0.98, 1], [0.05, 0.066, 0.08, 0.088, 0.084, 0.066, 0.04, 0.004])
    points, n, faces = [], [], []
    for j in range(m):
        for i in range(k):
            a = tau * i / k
            out = np.array((cos(a), sin(a), 0))
            bump = 1 + 0.05 * sin(3 * a + j * 0.21) + 0.035 * sin(5 * a - j * 0.33)
            points.append(out * r[j] * bump + (0, 0, -long * t[j]))
            n.append(out)
            if j:
                a0, a1 = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                faces += [(a0, a1 + k, a1), (a0, a0 + k, a1 + k)]
    p, n = np.array(points), np.array(n)
    a, b, c = (p[[f[i] for f in faces]] for i in range(3))
    if (np.cross(b - a, c - a) * n[[f[0] for f in faces]]).sum() < 0:
        faces = [f[::-1] for f in faces]
    t = np.repeat(t, k)
    fine, broad = noise(p, 0.026, 7), noise(p, 0.09, 8)
    coat = Coat(len(p), buff)
    coat.lay(amber, 0.45 + 0.4 * broad)
    # Dark rings with ragged edges, and a dark tip.
    wave = np.cos(tau * (6.5 * t + 0.012 * fine))
    ring = ramp(-0.05, 0.3, wave) * ramp(0.02, 0.1, t)
    coat.lay(russet, 0.96 * ring).lay(umber, 0.35 * ring * ramp(-0.2, 0.9, n[:, 1]))
    coat.lay(rust, 0.8 * ramp(0.09, 0.03, t))
    coat.lay(umber, ramp(0.94, 0.975, t))
    coat.dim(1 + 0.09 * fine + 0.05 * broad)
    flow = rows((0, 0, -1)) + n * 0.16
    length = 0.045 + 0.022 * ramp(0.03, 0.3, t) + 0.008 * broad
    root = frame("Tail")
    pelt(root, p, faces, coat.c, length, flatten(flow, n))


# What build.py packs as combed skins.
animals = ("PandaMask", "Napping", "Walking", "Tail")


def build():
    head()
    nap()
    walk()
    tail()
