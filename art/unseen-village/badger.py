"""The lamplighter: a stout old badger in a long bottle-green coat, with a
ladder on one shoulder and a pole that carries a small flame."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from mathutils.bvhtree import BVHTree
from fauna import groom, iris, lip, whiskers
from joinery import BRASS, CLOTH, IRON, PAINT, PETAL, WOOD, blossom, leaf
from sculpt import Clay, Coat, bell, curve, noise, ramp
from studio import Q, UP, V, X, Y, Z, Model, scale, white

GREEN, WINE, MUSTARD, INK = 0x1D5446, 0x8E1F3A, 0xE2A02C, 0x17151C
half = pi / 2


def wool(h, clay, triangles, colour, shade=None, grain=5.0):
    pts, faces, no = clay.skin(triangles, 1)
    tones = [scale(colour, shade(*map(float, p)) if shade else 1.0) for p in pts]
    # Lay the weave round the figure, so that it never stretches.
    uv = []
    for p, n in zip(pts, no):
        a = np.arctan2(p[0], p[2])
        r = 0.24
        uv.append((float(a * r * grain), float(p[1] * grain)))
    h.part(CLOTH, [tuple(map(float, p)) for p in pts], faces, colors=tones, uv=uv, smooth=True)
    return pts, faces


class Front:
    """Finds the cloth again, to lay lapels, pockets and buttons on it."""

    def __init__(self, *skins):
        self.trees = [BVHTree.FromPolygons([V(map(float, p)) for p in pts], [tuple(map(int, f)) for f in faces]) for pts, faces in skins]

    def at(self, x, y, lift=0.0, way=1):
        best = None
        for t in self.trees:
            p, n, _, _ = t.ray_cast(V((x, y, 1.0 * way)), V((0, 0, -way)))
            if p is not None and (best is None or p.z * way > best[0].z * way):
                best = (p, n if n.z * way > 0 else -n)
        p, n = best if best else (V((x, y, 0)), V((0, 0, way)))
        return p + n * lift, n


def gap(y):
    """Half the opening of the coat at a height."""
    return float(np.interp(y, [0.1, 0.3, 0.42, 0.52, 0.6, 0.68], [0.17, 0.125, 0.105, 0.09, 0.07, 0.05]))


def body():
    h = Model("Badger")
    t = Clay((-0.4, 0.08, -0.42), (0.4, 0.8, 0.4), 0.0085)
    t.press((0, 0.42, 0.0), (0.215, 0.25, 0.195))
    t.press((0, 0.37, 0.055), (0.205, 0.17, 0.185), soft=0.08)
    t.press((0, 0.6, -0.012), (0.185, 0.115, 0.14), soft=0.09)
    t.press((0, 0.69, 0.0), (0.105, 0.08, 0.1), soft=0.05)
    torso = t.d.copy()
    y = t.p[..., 1]
    # The points of the waistcoat, and a crease where the belly begins.
    x = np.abs(t.p[..., 0])
    t.cut(y - 0.225 - 0.32 * np.abs(x - 0.055), 0.008)
    waist = wool(h, t, 9000, WINE, lambda px, py, pz: 0.8 + 0.24 * min(1, max(0, (py - 0.2) / 0.3)))

    c = Clay((-0.4, 0.08, -0.42), (0.4, 0.8, 0.4), 0.0085)
    p = c.p
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    c.d = torso - 0.022
    c.press((0, 0.4, -0.03), (0, 0.12, -0.055), 0.214, 0.268, soft=0.08)
    fold = np.arctan2(x, -z)
    c.d += 0.011 * np.cos(fold * 9) * np.clip((0.4 - y) * 4, 0, 1)
    c.cut(torso - 0.004, 0.004)
    c.carve((0, 0.4, -0.03), (0, 0.06, -0.055), 0.19, 0.247, soft=0.01)
    wide = np.interp(y, [0.1, 0.3, 0.42, 0.52, 0.6, 0.68], [0.17, 0.125, 0.105, 0.09, 0.07, 0.05])
    c.cut(np.maximum(np.abs(x) - wide, 0.02 - z), 0.012)
    # A vent at the back, for a tail that is short but there.
    c.cut(np.maximum(np.maximum(np.abs(x) - 0.012 - 0.09 * np.clip(0.32 - y, 0, 1), z + 0.05), y - 0.34), 0.008)
    c.cut(y - 0.135, 0.008)
    c.cut(0.69 - y, 0.01)
    coat = wool(h, c, 17000, GREEN, lambda px, py, pz: 0.78 + 0.3 * min(1, max(0, (py - 0.12) / 0.45)))
    front = Front(coat, waist)

    # Lapels, folded back from the opening and faced in a lighter green.
    for s in (-1, 1):
        rows, cols = 12, 5
        vs, fs, tones = [], [], []
        for i in range(rows + 1):
            y = 0.675 - 0.215 * i / rows
            f = i / rows
            w = 0.082 * (1 - f) ** 0.5 * (1.0 if f > 0.32 else 0.72 + 0.28 * f / 0.32) * (1.12 if 0.3 < f < 0.36 else 1)
            for j in range(cols + 1):
                u = j / cols
                q, n = front.at(s * (gap(y) - 0.008 + w * u), y + 0.012 * u, 0.008 + 0.009 * sin(pi * min(1, u * 1.2)))
                vs.append(q)
                tones.append(scale(0x2B6B59, 0.82 + 0.25 * u))
                if i and j:
                    b = i * (cols + 1) + j
                    face = (b - cols - 2, b - 1, b, b - cols - 1)
                    fs.append(face if s > 0 else face[::-1])
        h.part(CLOTH, vs, fs, colors=tones, uv=[(q.x * 5, q.y * 5) for q in vs], smooth=True)
        # Piping along the whole edge, then two rows of brass.
        edge = [front.at(s * (gap(y) + 0.002), y, 0.004)[0] for y in [0.67 - 0.52 * i / 26 for i in range(27)]]
        h.tube(edge, 0.0052, 0x123B31, CLOTH, 6)
        for y in (0.44, 0.375, 0.31):
            q, n = front.at(s * (gap(y) + 0.032), y, 0.004)
            h.turn(BRASS, q, [(0.0155, 0), (0.0165, 0.004), (0.012, 0.008), (0.006, 0.0075), (0, 0.0085)], white, Z.rotation_difference(n), 16)
        q, n = front.at(s * 0.185, 0.29, 0.004)
        turn = Z.rotation_difference(n)
        h.box(q, (0.1, 0.042, 0.014), scale(GREEN, 0.9), CLOTH, 0.006, turn)
        h.turn(BRASS, q + turn @ V((0, -0.006, 0.008)), [(0.009, 0), (0.007, 0.005), (0, 0.006)], white, Z.rotation_difference(n), 12)
    for i in range(5):
        q, n = front.at(0.0, 0.575 - 0.066 * i, 0.002)
        h.turn(BRASS, q, [(0.0125, 0), (0.0135, 0.004), (0.009, 0.008), (0, 0.009)], white, Z.rotation_difference(n), 14)
    # The watch he never needs, on a chain across the belly.
    chain = [front.at(0.0 + 0.085 * f, 0.44 - 0.055 * sin(pi * f) - 0.012 * f, 0.007)[0] for f in [i / 18 for i in range(19)]]
    for i, q in enumerate(chain):
        h.ball(q, (0.0052, 0.0052, 0.004), white, BRASS, n=8, k=5)
    q, n = front.at(0.088, 0.425, 0.0)
    h.box(q, (0.05, 0.009, 0.01), scale(WINE, 0.7), CLOTH, 0.003, Z.rotation_difference(n))
    # A knitted scarf, wound once with both ends in front.
    for k, (r, y, tilt) in enumerate(((0.142, 0.688, 0.15), (0.13, 0.725, -0.06))):
        path, rad = [], []
        for i in range(41):
            a = tau * i / 40
            path.append(V((r * sin(a), y + tilt * 0.13 * cos(a), r * 0.95 * cos(a) + 0.012)))
            rad.append(0.031 + 0.0035 * cos(20 * a))
        h.tube(path, rad, [MUSTARD, 0xD39122][k], CLOTH, 10)
    for x, long, lean in ((-0.045, 0.2, -0.04), (-0.095, 0.15, -0.09)):
        rows = 16
        vs, fs, tones = [], [], []
        for i in range(rows + 1):
            f = i / rows
            y = 0.675 - long * f
            for j in range(5):
                u = j / 4 - 0.5
                q, n = front.at(x + lean * f * 0.5 + u * 0.062, y, 0.014 + 0.006 * cos(u * 3) + 0.003 * (i % 2))
                vs.append(q)
                tones.append(scale(WINE if 0.62 < f < 0.72 or 0.8 < f < 0.9 else MUSTARD, 0.9 + 0.12 * (i % 2)))
                if i and j:
                    b = i * 5 + j
                    fs.append((b - 6, b - 1, b, b - 5))
        h.part(CLOTH, vs, fs, colors=tones, smooth=True)
        for j in range(7):
            u = j / 6 - 0.5
            q, n = front.at(x + lean * 0.5 + u * 0.058, 0.675 - long, 0.016)
            h.tube([q, q + V((0.002, -0.016, 0.004)), q + V((0.0, -0.034, 0.002))], [0.0042, 0.0046, 0.002], MUSTARD, CLOTH, 5)
    # Checked trousers over broad black paws.
    legs = Clay((-0.26, -0.02, -0.16), (0.26, 0.3, 0.2), 0.0085)
    legs.press((0.098, 0.3, 0.0), (0.108, 0.06, 0.008), 0.115, 0.082, both=True, soft=0.03)
    legs.floor(0.052, 0.012)
    pts, faces, no = legs.skin(5200, 1)
    tones = []
    for px, py, pz in pts:
        a = np.arctan2(abs(px) - 0.1, pz)
        k = 0x5A5560
        if (a * 3.4) % 1 < 0.18 or (py * 26) % 1 < 0.2:
            k = 0x8D8694
        tones.append(k)
    h.part(CLOTH, [tuple(map(float, q)) for q in pts], faces, colors=tones, uv=[(q[0] * 5 + q[2] * 5, q[1] * 5) for q in pts], smooth=True)
    for s in (-1, 1):
        h.pipe((s * 0.108, 0.06, 0.008), 0.081, 0.011, 0x3E3A46, CLOTH, UP, 26, k=6)
    # An oil can hangs from the belt under the coat.
    can, n = front.at(0.215, 0.24, 0.045)
    h.turn(BRASS, can, [(0.0, -0.045), (0.04, -0.044), (0.043, -0.035), (0.04, 0.012), (0.018, 0.038), (0.012, 0.05), (0.016, 0.056), (0, 0.058)], white, UP, 22)
    h.tube([can + V((0.03, -0.02, 0.012)), can + V((0.062, 0.004, 0.028)), can + V((0.076, 0.044, 0.036)), can + V((0.092, 0.058, 0.044))], [0.009, 0.0065, 0.005, 0.0035], white, BRASS, 7)
    h.tube([can + V((0, 0.05, 0)), can + V((-0.012, 0.085, -0.02)), can + V((-0.022, 0.105, -0.045))], 0.0035, INK, IRON, 5)
    h.finish()


def feet():
    for s, name in ((-1, "BadgerFootR"), (1, "BadgerFootL")):
        h = Model(name, (s * 0.108, 0.03, 0.03))
        c = Clay((-0.13, -0.05, -0.12), (0.13, 0.08, 0.19), 0.0065)
        c.press((0, 0.0, 0.01), (0.072, 0.045, 0.092))
        for j in range(4):
            u = (j - 1.5) * 0.034
            c.press((u, -0.006, 0.075 - 0.09 * u * u * 10), (0.02, 0.022, 0.04), soft=0.016)
        c.floor(-0.028, 0.008)

        def pads(p, n):
            fine = noise(p, 0.012, 4)
            tint = Coat(len(p), 0x231E24).lay(0x4A424C, 0.35 * ramp(0.02, 0.05, p[:, 1]) + 0.1 * fine)
            return tint.c, 0.016 + 0 * fine, np.stack((p[:, 0] * 0.4, -0.25 + 0 * fine, 1 + 0 * fine), 1)

        groom(h, c, pads, 3200)
        for j in range(4):
            u = (j - 1.5) * 0.034
            z = 0.075 - 0.9 * u * u + 0.036
            h.tube([(u, -0.004, z), (u, -0.008, z + 0.024), (u, -0.022, z + 0.042)], [0.0075, 0.006, 0.0016], 0xD9CDB8, "Hide", 7)
        h.finish()


def head():
    h = Model("BadgerHead", (0, 0.74, 0.02))
    c = Clay((-0.27, -0.17, -0.25), (0.27, 0.31, 0.4), 0.0062)
    c.press((0, 0.085, -0.012), (0.138, 0.12, 0.148))
    c.press((0.078, 0.038, 0.012), (0.082, 0.082, 0.1), both=True, soft=0.05)
    c.press((0, -0.05, -0.03), (0.115, 0.1, 0.11), soft=0.06)
    c.press((0, 0.082, 0.09), (0, 0.045, 0.27), 0.084, 0.042, soft=0.055)
    c.press((0.027, 0.022, 0.232), (0.034, 0.029, 0.048), both=True, soft=0.02)
    c.press((0, -0.004, 0.17), (0.044, 0.027, 0.092), soft=0.03)
    c.press((0.058, 0.138, 0.082), (0.036, 0.024, 0.044), both=True, soft=0.03)
    c.press((0.137, 0.132, -0.045), (0.042, 0.046, 0.022), rot=Q(Y, 0.5) @ Q(Z, -0.5), both=True, soft=0.018)
    c.carve((0.146, 0.136, -0.024), (0.025, 0.028, 0.016), both=True, soft=0.008)
    eye = (0.0655, 0.1, 0.128)
    c.carve(eye, (0.0235, 0.022, 0.024), both=True, soft=0.008)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine = noise(p, 0.011, 31)
        broad = noise(p, 0.05, 12)
        orbit = np.linalg.norm(np.stack((a, y, z), 1) - eye, axis=1)
        tint = Coat(len(p), 0xFBF6EA)
        # Grey behind, black beneath the chin.
        tint.lay(0x8D8A92, ramp(-0.05, -0.12, z + 0.012 * fine))
        tint.lay(0x2A252C, ramp(-0.03, -0.075, y + 0.008 * fine))
        # One black band on either side, from the nose through the eye to the ear.
        mid = 0.031 + (0.262 - z) * 0.232
        wide = 0.0135 + np.clip(0.262 - z, 0, 0.3) * 0.092
        band = ramp(wide + 0.006, wide - 0.004, np.abs(a - mid) + 0.003 * fine) * ramp(0.028, 0.046, y + 0.1 * np.clip(z - 0.12, 0, 1)) * ramp(-0.13, -0.09, z)
        tint.lay(0x1B181E, band)
        ear = ramp(0.03, 0.02, np.linalg.norm(np.stack((a - 0.14, (y - 0.135) * 0.9, z + 0.04), 1), axis=1) - 0.024)
        tint.lay(0x1B181E, ear)
        tint.lay(0xFFFDF4, ear * ramp(0.158, 0.168, y + 0.004 * fine))
        tint.lay(0x141116, ramp(0.034, 0.027, orbit))
        tint.dim(1 + 0.06 * fine + 0.05 * broad)
        muzzle = ramp(0.12, 0.25, z)
        length = (0.024 + 0.02 * ramp(0.07, 0.13, a) * ramp(0.09, 0.0, y)) * (1 - 0.72 * muzzle) * ramp(0.025, 0.045, orbit) * (1 - 0.55 * ear)
        flow = np.stack((1.1 * x, y * 0.4 - 0.12 - 0.5 * ramp(0.08, 0.14, a), -0.62 + 0 * z), 1)
        return tint.c, length, flow

    skin = groom(h, c, mask, 15000)
    lip(h, skin, 0.018, -0.002, 0.0032, 0x2A2026)
    # A broad wet nose.
    pad = Clay((-0.07, -0.01, 0.22), (0.07, 0.1, 0.34), 0.0032)
    pad.press((0, 0.05, 0.285), (0.034, 0.025, 0.026))
    pad.press((0.017, 0.043, 0.29), (0.02, 0.017, 0.02), both=True, soft=0.012)
    pad.carve((0.0175, 0.044, 0.312), (0.009, 0.0062, 0.012), both=True, rot=Q(Y, 0.4), soft=0.004)
    pad.carve((0, 0.022, 0.316), (0, 0.046, 0.318), 0.002, 0.001, soft=0.003)
    pts, faces, no = pad.skin(3000, 1)
    tone = Coat(len(pts), 0x1A1519).lay(0x55464E, 0.55 * ramp(0.2, 0.95, no[:, 1]))
    h.part("Hide", [tuple(map(float, q)) for q in pts], faces, colors=tone.c.tolist(), smooth=True)
    whiskers(h, (0.045, 0.026, 0.25), 0.14, 0x4A4048, "Hide", 7)
    h.finish()
    h = Model("BadgerEye")
    iris(h, (0, 0, 0), 0.0382, 0xA8662C, pupil=0.5, depth=1, mat="Hide")
    h.finish()
    hat()


def hat():
    """A stovepipe that has seen weather, with a sprig of sea thrift."""
    h = Model("BadgerHat", (0, 0.185, -0.035))
    felt = 0x2B2830
    prof = [(0.07, 0.0), (0.124, -0.012), (0.14, -0.002), (0.139, 0.006), (0.122, 0.0), (0.09, 0.008), (0.086, 0.02), (0.084, 0.1), (0.09, 0.17), (0.097, 0.2), (0.094, 0.208), (0.05, 0.212), (0, 0.206)]
    n = 44
    vs, fs, tones = [], [], []
    for j, (r, y) in enumerate(prof):
        for i in range(n):
            a = tau * i / n
            dent = 0.0045 * sin(3 * a + y * 21) * min(1, max(0, y) * 14)
            roll = 0.014 * cos(2 * a) * (1 if j in (1, 2, 3) else 0)
            vs.append(((r + dent) * cos(a), y - roll, (r + dent) * sin(a) * 1.04))
            tones.append(scale(felt, 0.84 + 0.4 * min(1, max(0, y) / 0.2)))
            if j:
                p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, q + n, q))
    h.part(CLOTH, vs, fs, colors=tones, smooth=True, uv=[(x * 6 + z * 6, y * 6) for x, y, z in vs])
    h.turn(CLOTH, (0, 0.012, 0), [(0.0875, 0.0), (0.0885, 0.004), (0.0872, 0.036), (0.0862, 0.04)], WINE, UP, 40)
    # A brass badge in the shape of a lamp.
    h.turn(BRASS, (0, 0.036, 0.0905), [(0.021, 0), (0.022, 0.004), (0.018, 0.007), (0, 0.008)], white, None, 20)
    h.box((0, 0.036, 0.0985), (0.01, 0.02, 0.004), INK, IRON, 0.001)
    r = Random(6)
    at = V((0.088, 0.03, 0.01))
    for i in range(6):
        tip = at + V((0.02 + 0.012 * r.random(), 0.06 + 0.035 * r.random(), r.uniform(-0.035, 0.035)))
        h.rod(at, tip, 0.0018, 0x86A070, "Leaf", n=4)
        blossom(h, tip, 0.014, r.choice([0xF49AC1, 0xEE7FB0]), (0.6, 1, 0.1), r)
    for i in range(7):
        leaf(h, at, (0.4, r.uniform(0.4, 1), r.uniform(-1, 1)), 0.05, 0.006, 0x5E8C5A)
    h.finish()


def arm(name, s, elbow, wrist, hold):
    """A sleeve with a turned cuff, and a black paw closed round something."""
    h = Model(name, (s * 0.175, 0.605, -0.005))
    c = Clay((-0.3, -0.34, -0.2), (0.3, 0.24, 0.4), 0.0085)
    c.press((0, 0, 0), elbow, 0.076, 0.062)
    c.press(elbow, wrist, 0.06, 0.05, soft=0.03)
    e, w = V(elbow), V(wrist)
    p = c.p
    bend = np.linalg.norm(p - np.array(elbow, dtype=np.float32), axis=-1)
    c.d += 0.006 * np.sin(bend * 95) * np.exp(-((bend / 0.075) ** 2))
    d = (w - e).normalized()
    c.cut(-((p - np.array(tuple(w), dtype=np.float32)) @ np.array(tuple(d), dtype=np.float32)), 0.004)
    wool(h, c, 4200, GREEN, lambda x, y, z: 0.92)
    q = Y.rotation_difference(d)
    h.turn(CLOTH, w - d * 0.04, [(0.052, 0), (0.06, 0.004), (0.063, 0.02), (0.063, 0.045), (0.058, 0.051), (0.047, 0.048)], 0x2B6B59, q @ UP, 26)
    for k in (-1, 1):
        h.turn(BRASS, w - d * 0.017 + q @ V((s * 0.058, 0, k * 0.022)), [(0.008, 0), (0.006, 0.005), (0, 0.006)], white, Z.rotation_difference(q @ V((s, 0, k * 0.35)).normalized()), 10)
    h.turn(CLOTH, w - d * 0.004, [(0.043, 0), (0.044, 0.018), (0.036, 0.022)], 0xFFF9EC, q @ UP, 22)
    paw = Clay(tuple(w - V((0.1, 0.1, 0.1))), tuple(w + V((0.12, 0.12, 0.14))), 0.0056)
    at = V(hold)
    paw.press(tuple(w), tuple(at - d * 0.012), 0.034, 0.04)
    for j in range(4):
        # Fingers lie across the thing that is held.
        y = (j - 1.5) * 0.019
        root = at + V((s * -0.022, y, 0.012))
        paw.press(tuple(root), tuple(root + V((s * 0.03, 0.004, 0.022))), 0.0125, 0.0105, soft=0.01)
        h.tube([root + V((s * 0.034, 0.004, 0.022)), root + V((s * 0.05, 0.002, 0.014)), root + V((s * 0.056, -0.002, 0.0))], [0.0062, 0.005, 0.0014], 0xD9CDB8, "Hide", 6)

    def black(q_, n):
        fine = noise(q_, 0.01, 7)
        tint = Coat(len(q_), 0x221D24).lay(0x4A424C, 0.2 + 0.12 * fine)
        flow = np.tile(np.array(tuple(d)), (len(q_), 1))
        return tint.c, 0.013 + 0 * fine, flow

    groom(h, paw, black, 3200)
    h.finish()


def tools():
    h = Model("Pole")
    # The hand is at zero. A brass tip with a hook for the taps, and the flame.
    line = [(0, -0.52, 0), (0.002, -0.1, 0), (0, 0.4, 0), (-0.004, 0.86, 0)]
    h.tube([tuple(p) for p in curve(line, 14)], [0.0125] * 10 + [0.0115] * 5, 0x8A5A38, WOOD, 9)
    h.turn(BRASS, (0, -0.53, 0), [(0, -0.012), (0.012, -0.008), (0.0155, 0.01), (0.0145, 0.045)], white, UP, 14)
    h.turn(BRASS, (-0.004, 0.84, 0), [(0.0135, 0), (0.0155, 0.012), (0.0135, 0.03), (0.0165, 0.05), (0.024, 0.062), (0.026, 0.085), (0.02, 0.094), (0.0, 0.094)], white, UP, 18)
    h.tube([(0.01, 0.86, 0), (0.04, 0.87, 0), (0.058, 0.9, 0), (0.05, 0.93, 0), (0.034, 0.925, 0)], [0.0055, 0.0055, 0.005, 0.0045, 0.003], white, BRASS, 7)
    h.rod((-0.004, 0.93, 0), (-0.003, 0.95, 0), 0.0035, INK, IRON, n=6)
    h.finish()
    h = Model("Ladder")
    r = Random(3)
    long = 1.36
    for s in (-1, 1):
        h.beam((s * 0.098, 0, -long / 2), (s * 0.074, 0, long / 2), 0.026, 0.038, 0xB98755, WOOD, 0.006)
        for z in (-long / 2 + 0.03, long / 2 - 0.03):
            h.box((s * (0.098 - 0.024 * (z / long + 0.5)), 0, z), (0.031, 0.043, 0.035), INK, IRON, 0.004)
    for i in range(7):
        f = (i + 0.5) / 7
        w = 0.098 - 0.024 * f + 0.012
        h.rod((-w, 0, long * (f - 0.5)), (w, 0, long * (f - 0.5)), 0.0125, scale(0xD2A46E, r.uniform(0.9, 1.08)), WOOD, n=10)
    h.finish()


def build():
    body()
    feet()
    head()
    arm("BadgerArmR", -1, (-0.125, -0.13, 0.045), (-0.105, -0.075, 0.17), (-0.1, -0.055, 0.225))
    arm("BadgerArmL", 1, (0.12, -0.11, 0.09), (0.085, 0.02, 0.185), (0.07, 0.07, 0.205))
    tools()
