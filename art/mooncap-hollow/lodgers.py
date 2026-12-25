"""The other six lodgers. They sit on a ledge at y = 0 and look towards +Z."""

from math import cos, pi, sin, tau
from random import Random

import numpy as np
from fauna import groom, iris, lip, vane, whiskers
from hamlet import rose, teal
from mathutils.bvhtree import BVHTree
from ornament import blossom, leaf
from sculpt import Clay, Coat, bell, noise, ramp
from studio import B, C, D, G, Q, UP, V, X, Y, Z, Model, bez, scale, white

fur = "Fur"
cream = 0xFFEBC8


def globe(count):
    """Even directions on a sphere."""
    for i in range(count):
        y = 1 - 2 * (i + 0.5) / count
        a = i * 2.399963
        w = (1 - y * y) ** 0.5
        yield V((w * cos(a), y, w * sin(a)))


def eyes(h, at, turn, colour, pupil=0.534):
    """Seats for the eyes. The lids are added in the browser."""
    for d in [-1, 1]:
        name = h.root.name.replace("Face", "Eye") + ("R" if d > 0 else "L")
        eye = Model(name, (at[0] * d, at[1], at[2]), Q(Y, turn * d), h.root)
        iris(eye, (0, 0, 0), 0.0382, colour, depth=1, pupil=pupil)
        eye.finish()


def quill(h, p, axis, length, width, dark=0x3A2418, pale=0xF6DDAE):
    """A spine with a pale band below its dark tip."""
    axis = V(axis).normalized()
    side = axis.cross(X if abs(axis.x) < 0.8 else Y).normalized()
    other = axis.cross(side)
    pts, tones, faces = [], [], []
    for j, (t, w, c) in enumerate([(0, 1, dark), (0.42, 1.04, 0x7E4E2B), (0.72, 0.68, pale), (0.9, 0.3, 0x5B3520)]):
        for i in range(3):
            a = tau * i / 3
            pts.append(p + axis * length * t + (side * cos(a) + other * sin(a)) * width * w)
            tones.append(scale(c, 1))
            if j:
                a0, b0 = (j - 1) * 3 + i, (j - 1) * 3 + (i + 1) % 3
                faces.append((a0, b0, b0 + 3, a0 + 3))
    pts.append(p + axis * length)
    tones.append(scale(dark, 0.7))
    faces += [(9 + i, 9 + (i + 1) % 3, 12) for i in range(3)]
    h.part(C, pts, faces, colors=tones, smooth=True)


def hedgehog():
    r = Random(41)
    h = Model("Hog")
    c = Clay((-0.62, -0.03, -0.62), (0.62, 1.06, 0.62), 0.023)
    c.press((0, 0.46, -0.04), (0.452, 0.45, 0.43))
    c.press((0, 0.36, 0.13), (0.39, 0.34, 0.35), soft=0.12)
    c.press((0.24, 0.1, 0.3), (0.135, 0.1, 0.2), soft=0.05, both=True)
    c.floor(0.012, 0.01)

    def belly(p, n):
        x, y, z = p.T
        front = ramp(-0.06, 0.24, z - 0.3 * np.abs(x))
        grain = noise(p, 0.03, 5)
        coat = Coat(len(p), 0x6A4227).lay(0xE8C593, front * ramp(0.08, 0.22, y))
        coat.lay(0xC98A54, 0.42 * bell(np.abs(x), 0.3, 0.08) * front).dim(1 + 0.13 * grain)
        return coat.c, 0.02 + 0.045 * front, np.stack((x * 0.9, -1 + 0 * x, z * 0.2), 1)

    groom(h, c, belly, 5200)
    # The spines start behind the flanks and all lean towards the tail.
    for d in globe(980):
        if d.z > 0.34 - 0.5 * d.y or d.y < -0.72:
            continue
        p = V((d.x * 0.45, 0.46 + d.y * 0.45, -0.04 + d.z * 0.43))
        lean = V((r.uniform(-0.12, 0.12), 0.24 + r.uniform(-0.1, 0.1), -0.34))
        quill(h, p, d + lean, r.uniform(0.19, 0.27), 0.0145)
    for d in [-1, 1]:
        for j in range(4):
            h.ball((d * 0.24 + (j - 1.5) * 0.056, 0.05, 0.49), (0.027, 0.03, 0.05), 0xC47C5B, C, n=9, k=5)
    # A knitted scarf with fringed ends.
    h.pipe((0, 0.83, 0.02), 0.33, 0.085, 0xE0A030, D, UP @ Q(X, 0.1), n=33, k=9)
    h.pipe((0, 0.835, 0.02), 0.352, 0.031, 0xB4412F, D, UP @ Q(X, 0.1), n=33, k=6)
    h.tube([(0.13, 0.8, 0.35), (0.2, 0.68, 0.44), (0.21, 0.52, 0.46)], [0.075, 0.07, 0.08], 0xE0A030, D, 8)
    for j in range(5):
        h.rod((0.155 + j * 0.028, 0.52, 0.46), (0.15 + j * 0.031, 0.44, 0.46), 0.011, 0xB4412F, D, n=5)
    h.finish()
    h = Model("HogFace", (0, 0.97, 0.12))
    c = Clay((-0.45, -0.38, -0.42), (0.45, 0.42, 0.68), 0.016)
    c.press((0, 0.02, 0), (0.345, 0.31, 0.32))
    c.press((0, -0.04, 0.18), (0, -0.055, 0.5), 0.2, 0.072, soft=0.12)
    c.press((0.16, -0.09, 0.19), (0.14, 0.12, 0.14), both=True, soft=0.08)
    c.press((0.27, 0.19, 0.06), (0.1, 0.11, 0.05), both=True, soft=0.03)
    seat = (0.163, 0.056, 0.262)
    c.carve(seat, (0.082, 0.083, 0.083), both=True, soft=0.026)

    def face(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine = noise(p, 0.02, 9)
        coat = Coat(len(p), 0x8E552F)
        coat.lay(0xEBC994, ramp(0.04, 0.19, z - 0.24 * y + 0.02 * fine))
        coat.lay(0x84492A, 0.85 * bell(a, 0.0, 0.075) * ramp(-0.02, 0.14, y) * ramp(0.05, 0.2, z))
        coat.lay(0x84492A, 0.7 * ramp(0.24, 0.42, z) * ramp(-0.1, 0.02, y))
        coat.lay(0xE8A074, 0.5 * bell(a, 0.23, 0.07) * bell(y, -0.05, 0.06) * ramp(0.1, 0.2, z))
        d = np.linalg.norm(np.stack((a, y, z), 1) - seat, axis=1)
        coat.lay(0x4A2A1C, ramp(0.13, 0.078, d)).dim(1 + 0.1 * fine)
        return (
            coat.c,
            (0.04 - 0.028 * ramp(0.24, 0.5, z)) * ramp(0.07, 0.13, d),
            np.stack((x * 1.4, y - 0.08, -0.6 + 0 * x), 1),
        )

    skin = groom(h, c, face, 8200)
    lip(h, skin, -0.105, -0.145, 0.0055, 0x5A3022)
    whiskers(h, (0.07, -0.085, 0.48), 0.26, count=6)
    for d in globe(620):
        if d.y < -0.1 or d.z > 0.2 + 0.24 * d.y:
            continue
        p = V((d.x * 0.35, 0.02 + d.y * 0.315, d.z * 0.32))
        lean = V((r.uniform(-0.12, 0.12), 0.16, -0.5))
        quill(h, p, d + lean, r.uniform(0.15, 0.22), 0.0125)
    h.ball((0, -0.035, 0.572), (0.062, 0.054, 0.05), 0x2B1714, C, n=18, k=10)
    h.ball((-0.018, -0.012, 0.609), (0.017, 0.011, 0.005), 0xF3C9B4, C, n=9, k=5)
    eyes(h, seat, 0.42, 0x6B3B22, 0.62)
    h.finish()
    h = Model("HogPaws", (0, 0.56, 0.36))
    for d in [-1, 1]:
        h.ball((d * 0.27, 0.02, -0.08), (0.09, 0.15, 0.1), 0x8A573A, fur, Q(X, -0.7), 14, 8)
        h.ball((d * 0.2, -0.04, 0.05), (0.066, 0.07, 0.09), 0xD8916F, C, Q(Y, -d * 0.4), 13, 7)
        for j in range(4):
            h.ball((d * (0.155 + 0.031 * j), -0.045, 0.125), (0.018, 0.022, 0.036), 0xE7A987, C, n=8, k=5)
    h.finish()


def mole():
    h = Model("Mole")
    plum, sheen = 0x51404F, 0x9A8393
    c = Clay((-0.6, -0.03, -0.6), (0.6, 1.12, 0.6), 0.023)
    c.press((0, 0.5, -0.03), (0.45, 0.5, 0.425))
    c.press((0, 0.33, 0.06), (0.47, 0.32, 0.42), soft=0.13)
    c.press((0, 0.3, -0.42), (0, 0.36, -0.55), 0.07, 0.04, soft=0.05)
    c.floor(0.012, 0.01)

    def velvet(p, n):
        x, y, z = p.T
        coat = Coat(len(p), plum).lay(sheen, 0.5 * ramp(0.1, 0.42, z) * ramp(0.75, 0.3, y))
        coat.lay(sheen, 0.36 * np.clip(noise(p, 0.12, 4), 0, 1)).dim(1 + 0.12 * noise(p, 0.03, 6))
        return coat.c, 0.034 + 0 * y, np.stack((x * 0.5, -1 + 0 * x, z * 0.2), 1)

    groom(h, c, velvet, 5200)
    for d in [-1, 1]:
        h.ball((d * 0.21, 0.056, 0.4), (0.105, 0.058, 0.16), 0xE79C93, C, Q(Y, d * 0.24), 16, 8)
        for j in range(5):
            p = V((d * 0.21 + (j - 2) * 0.041 + d * 0.03, 0.045, 0.53 - 0.016 * abs(j - 2)))
            h.rod(p, p + V(((j - 2) * 0.012, -0.012, 0.075)), 0.017, cream, C, 0.004, 7)
    # A neckerchief knotted at the side, and a worn leather belt with a trowel.
    h.pipe((0, 0.86, 0), 0.352, 0.068, 0xC23A32, D, UP @ Q(X, 0.12), n=33, k=8)
    h.part(
        D,
        [(-0.19, 0.83, 0.375), (0.19, 0.83, 0.375), (0, 0.56, 0.47), (-0.19, 0.83, 0.35), (0.19, 0.83, 0.35), (0, 0.56, 0.445)],
        [(0, 2, 1), (3, 4, 5), (0, 3, 5, 2), (1, 2, 5, 4), (0, 1, 4, 3)],
        0xC23A32,
    )
    for i in range(9):
        a = V((-0.13 + 0.032 * i, 0.79, 0.394))
        h.ball(a - Y * 0.05 * (1 - abs(i - 4) / 4), (0.012, 0.012, 0.006), cream, D, n=7, k=4)
    h.pipe((0, 0.36, 0.02), 0.475, 0.036, 0x6B3D22, "Timber", UP, n=39, k=6)
    h.box((0, 0.36, 0.5), (0.12, 0.1, 0.03), white, G, 0.01)
    h.rod((0.42, 0.42, 0.26), (0.42, 0.29, 0.27), 0.026, 0x8A5430, "Timber", n=9)
    h.ball((0.42, 0.2, 0.275), (0.06, 0.1, 0.016), white, "Iron", n=12, k=6)
    h.finish()
    h = Model("MoleFace", (0, 1, 0.08))
    c = Clay((-0.45, -0.36, -0.42), (0.45, 0.4, 0.74), 0.016)
    c.press((0, 0.01, 0), (0.335, 0.295, 0.33))
    c.press((0, -0.02, 0.16), (0, -0.03, 0.57), 0.2, 0.078, soft=0.13)
    c.press((0.13, -0.1, 0.2), (0.14, 0.1, 0.15), both=True, soft=0.07)
    seat = (0.148, 0.074, 0.276)
    c.carve(seat, (0.056, 0.057, 0.057), both=True, soft=0.02)

    def face(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat = Coat(len(p), plum).lay(sheen, 0.6 * ramp(0.05, 0.36, z) * ramp(0.12, -0.1, y))
        coat.lay(0xE9A79C, ramp(0.44, 0.55, z)).dim(1 + 0.12 * noise(p, 0.022, 3))
        d = np.linalg.norm(np.stack((a, y, z), 1) - seat, axis=1)
        return (
            coat.c,
            0.032 * ramp(0.55, 0.4, z) * ramp(0.05, 0.1, d) + 0.004,
            np.stack((x * 1.3, y - 0.02, -0.7 + 0 * x), 1),
        )

    skin = groom(h, c, face, 7600)
    lip(h, skin, -0.095, -0.135, 0.006, 0x2A1C30)
    whiskers(h, (0.075, -0.06, 0.53), 0.36, count=8)
    # A soft pink nose with a frill of feelers.
    h.ball((0, -0.026, 0.645), (0.083, 0.074, 0.062), 0xF08F8B, C, n=20, k=11)
    for d in [-1, 1]:
        h.ball((d * 0.031, -0.028, 0.697), (0.017, 0.02, 0.012), 0x8F3B45, C, n=9, k=5)
    for i in range(12):
        a = tau * i / 12
        p = V((0.07 * cos(a), -0.026 + 0.064 * sin(a), 0.647))
        h.ball(p, (0.016, 0.016, 0.028), 0xF7AAA0, C, Q(Z, a), 7, 5)
    eyes(h, seat, 0.44, 0x3A2A55, 0.66)
    # A flat cap, pushed back.
    q = Q(X, -0.34) @ Q(Z, 0.12)
    h.turn(D, (0.02, 0.2, -0.05), [(0.3, 0), (0.335, 0.04), (0.3, 0.12), (0.16, 0.175), (0.012, 0.18)], 0x5C6B3A, q @ UP, 30)
    h.ball(V((0.02, 0.2, -0.05)) + q @ V((0, 0.02, 0.27)), (0.2, 0.022, 0.13), 0x46532B, D, q, 20, 6)
    h.ball(V((0.02, 0.2, -0.05)) + q @ V((0, 0.185, 0)), (0.03, 0.02, 0.03), 0x46532B, D, q, 10, 5)
    h.finish()
    h = Model("MolePaws", (0, 0.68, 0.3))
    for d in [-1, 1]:
        h.ball((d * 0.36, 0.02, -0.07), (0.11, 0.17, 0.11), plum, fur, Q(Z, d * 0.5) @ Q(X, -0.5), 14, 8)
        q = Q(Y, -d * 0.42) @ Q(Z, d * 0.36)
        at = V((d * 0.3, -0.07, 0.1))
        h.ball(at, (0.125, 0.145, 0.055), 0xEFA097, C, q, 18, 10)
        for j in range(5):
            a = (j - 2) * 0.4
            p = at + q @ V((0.108 * sin(a), 0.118 * cos(a), 0.012))
            tip = p + q @ V((0.13 * sin(a), 0.14 * cos(a), 0.02))
            h.ball(p, (0.03, 0.036, 0.03), 0xF6B4A6, C, q, 9, 6)
            h.rod(p, tip, 0.024, cream, C, 0.006, 8)
    h.finish()


green, lime, moss = 0x5E9E2B, 0xA9D645, 0x2E5A26


def cricket():
    h = Model("Cricket")
    # A plated abdomen, kept upright like a small person in a tailcoat.
    q = Q(X, 0.16)
    plates = []
    for i in range(29):
        t = i / 28
        w = 0.262 * sin(pi * (0.12 + 0.8 * t)) ** 0.62 * (1 - 0.16 * t)
        plates.append((w * (1 + 0.035 * abs(sin(t * pi * 6))), 0.12 + 0.66 * t))
    h.turn(C, (0, 0, -0.06), plates, 0xCBE27A, q @ UP, 30)
    h.ball((0, 0.86, -0.0), (0.215, 0.2, 0.19), green, C, n=26, k=15)
    h.ball((0, 0.83, 0.075), (0.15, 0.16, 0.14), 0xF6F1D8, C, n=20, k=12)
    # Wing cases with raised veins form the tails of the coat.
    for d in [-1, 1]:
        w = Q(X, 0.2) @ Q(Z, d * 0.1) @ Q(Y, d * 0.5)
        at = V((d * 0.125, 0.52, -0.2))
        h.ball(at, (0.15, 0.46, 0.055), 0x6E4A1E, C, w, 24, 14)
        for j in range(4):
            line = [at + w @ V(((j - 1.5) * 0.056 * sin(pi * k / 9) ** 0.5, 0.42 - 0.84 * k / 9, -0.058 * sin(pi * k / 9) ** 0.6)) for k in range(10)]
            h.tube(line, 0.007, 0xC79547, C, 5)
        # Folded jumping legs: a heavy thigh, a knee above the hip and a thin shin.
        hip, knee, foot = V((d * 0.19, 0.33, -0.02)), V((d * 0.52, 0.83, -0.3)), V((d * 0.44, 0.035, 0.12))
        h.tube([hip.lerp(knee, k / 9) for k in range(10)], [0.055 + 0.055 * sin(pi * min(1, k / 7)) ** 0.8 - 0.004 * k for k in range(10)], green, C, 12)
        for k in range(6):
            p = hip.lerp(knee, 0.2 + k * 0.11)
            h.pipe(p, 0.106 - 0.006 * k, 0.008, lime, C, Z.rotation_difference((knee - hip).normalized()), n=16, k=5)
        h.ball(knee, (0.045, 0.045, 0.045), moss, C, n=11, k=7)
        h.tube([knee, knee.lerp(foot, 0.5) + V((d * 0.05, 0, -0.03)), foot], [0.034, 0.024, 0.02], green, C, 8)
        for k in range(5):
            p = knee.lerp(foot, 0.25 + 0.12 * k) + V((d * 0.04, 0, -0.03))
            h.rod(p, p + V((d * 0.045, 0.012, -0.035)), 0.008, lime, C, 0.002, 5)
        h.ball(foot + V((0, -0.008, 0.055)), (0.05, 0.028, 0.095), moss, C, n=12, k=6)
        h.tube([(d * 0.17, 0.5, 0.05), (d * 0.3, 0.36, 0.2), (d * 0.2, 0.04, 0.26)], [0.03, 0.022, 0.017], green, C, 8)
        h.ball((d * 0.2, 0.03, 0.29), (0.035, 0.024, 0.06), moss, C, n=10, k=5)
    # A bow tie, two studs and the fiddle under its chin.
    for d in [-1, 1]:
        h.ball((d * 0.062, 0.975, 0.16), (0.066, 0.045, 0.027), 0xD0333C, D, Q(Z, d * 0.2), 12, 6)
    h.ball((0, 0.975, 0.175), (0.024, 0.026, 0.022), 0xA31F2F, D, n=9, k=5)
    for y in [0.78, 0.86]:
        h.ball((0, y, 0.215), (0.013,) * 3, white, G, n=8, k=5)
    f = Q(Y, -0.62) @ Q(X, -0.72) @ Q(Z, 0.5)
    o = V((-0.23, 0.93, 0.24))
    for (x, y, sx, sy) in [(0, -0.1, 0.125, 0.115), (0, 0.075, 0.1, 0.095), (0, -0.01, 0.076, 0.1)]:
        h.ball(o + f @ V((x, y, 0)), (sx, sy, 0.034), 0xB4501B, C, f, 22, 9)
        h.ball(o + f @ V((x, y, 0.006)), (sx * 0.93, sy * 0.93, 0.034), 0xDD7E2C, C, f, 22, 9)
    h.box(o + f @ V((0, 0.24, 0.04)), (0.04, 0.36, 0.024), 0x2C1810, C, 0.005, f)
    h.box(o + f @ V((0, -0.12, 0.052)), (0.056, 0.012, 0.03), 0xF1D7A0, C, 0.003, f)
    h.pipe(o + f @ V((0, 0.445, 0.034)), 0.021, 0.013, 0x7A3514, C, f @ Q(Y, pi / 2), n=14)
    for k in range(4):
        x = (k - 1.5) * 0.009
        h.rod(o + f @ V((x, -0.18, 0.05)), o + f @ V((x, 0.42, 0.055)), 0.0022, white, G, n=4)
    for d in [-1, 1]:
        h.tube([o + f @ V((d * 0.048, 0.03, 0.04)), o + f @ V((d * 0.04, -0.03, 0.043)), o + f @ V((d * 0.052, -0.075, 0.04))], 0.005, 0x2A120A, C, 5)
        h.rod(o + f @ V((0, 0.4 + 0.022 * d, 0.03)), o + f @ V((d * 0.05, 0.4 + 0.022 * d, 0.03)), 0.007, 0x2A120A, C, n=6)
    hand = o + f @ V((0.0, 0.3, 0.02))
    h.tube([(-0.17, 0.92, 0.04), (-0.37, 0.8, 0.12), hand], [0.036, 0.028, 0.024], green, C, 9)
    h.ball(hand, (0.038, 0.034, 0.038), lime, C, n=11, k=7)
    h.finish()
    h = Model("CricketFace", (0, 1.19, 0.05))
    c = Clay((-0.4, -0.34, -0.34), (0.4, 0.36, 0.4), 0.014)
    c.press((0, 0.01, 0), (0.245, 0.235, 0.215))
    c.press((0, -0.11, 0.075), (0.175, 0.13, 0.155), soft=0.07)
    c.press((0.165, 0.05, 0.1), (0.13, 0.142, 0.12), both=True, soft=0.04)
    p, faces, n = c.skin(7600, 2)
    x, y, z = p.T
    tone = Coat(len(p), green).lay(lime, 0.75 * ramp(0.06, 0.22, z)).lay(0xE7F0A6, ramp(-0.05, -0.12, y) * ramp(0.02, 0.14, z))
    tone.lay(0xE99F63, 0.55 * bell(np.abs(x), 0.15, 0.045) * bell(y, -0.09, 0.035) * ramp(0.05, 0.14, z))
    tone.lay(moss, 0.7 * ramp(0.05, -0.16, z)).dim(1 + 0.07 * noise(p, 0.04, 8))
    h.part(C, p, faces, colors=tone.c.tolist(), smooth=True)
    lip(h, (p, faces), -0.085, -0.118, 0.006, 0x27401B)
    tree = BVHTree.FromPolygons(p, faces)
    eyes(h, (0.17, 0.055, 0.196), 0.36, 0xD89A2A, 0.6)
    for d in [-1, 1]:
        root = tree.ray_cast((d * 0.075, 0.15, 1), -Z)[0]
        h.ball(root, (0.022, 0.022, 0.022), moss, C, n=9, k=6)
        h.tube(
            [bez(root, root + V((d * 0.06, 0.42, 0.24)), root + V((d * 0.42, 0.66, 0.02)), root + V((d * 0.7, 0.4, -0.16)), k / 20) for k in range(21)],
            [0.013 - 0.0005 * k for k in range(21)],
            0x3C5A22,
            C,
            6,
        )
    # A small opera hat with a red band.
    q = Q(X, -0.2) @ Q(Z, -0.18)
    o = V((0.02, 0.215, -0.045))
    h.turn(D, o, [(0.02, 0), (0.205, 0.0), (0.215, 0.014), (0.13, 0.026), (0.122, 0.14), (0.137, 0.246), (0.128, 0.254), (0.012, 0.25)], 0x2A2338, q @ UP, 28)
    h.pipe(o + q @ Y * 0.052, 0.128, 0.018, 0xC22F3B, D, q @ UP, n=26, k=6)
    h.finish()
    h = Model("CricketPaws", (0.17, 0.93, 0.07))
    elbow, wrist = V((0.22, -0.16, 0.1)), V((0.05, -0.02, 0.31))
    h.tube([(0, 0, 0), elbow, wrist], [0.036, 0.028, 0.022], green, C, 9)
    h.ball(elbow, (0.036, 0.036, 0.036), moss, C, n=10, k=6)
    h.ball(wrist, (0.038, 0.034, 0.038), lime, C, n=11, k=7)
    stick = V((-0.62, 0.1, 0.0))
    a, b = wrist + V((0.06, 0.0, 0.01)), wrist + stick
    h.tube([a.lerp(b, k / 8) + Y * 0.022 * sin(pi * k / 8) for k in range(9)], 0.009, 0x7A3514, C, 6)
    h.box((a + b) * 0.5 - Y * 0.026, ((b - a).length * 0.95, 0.004, 0.012), 0xFFF6E0, C, 0, X.rotation_difference((b - a).normalized()))
    h.box(a + V((-0.02, -0.018, 0)), (0.05, 0.032, 0.018), 0x2A120A, C, 0.004)
    h.finish()


def frog():
    leafy, dark, throat = 0x6FAE3A, 0x2F6B34, 0xFBF0B4
    h = Model("Frog")
    c = Clay((-0.92, -0.03, -0.72), (0.92, 1.0, 0.78), 0.024)
    c.press((0, 0.47, -0.05), (0.47, 0.43, 0.46))
    c.press((0, 0.36, 0.13), (0.43, 0.32, 0.37), soft=0.12)
    c.press((0.47, 0.27, -0.02), (0.2, 0.235, 0.39), soft=0.06, both=True, rot=Q(Y, 0.32))
    c.press((0.36, 0.56, 0.2), (0.41, 0.3, 0.42), 0.115, 0.085, soft=0.07, both=True)
    c.press((0.41, 0.3, 0.42), (0.27, 0.07, 0.5), 0.085, 0.06, soft=0.04, both=True)
    c.floor(0.012, 0.01)
    p, faces, n = c.skin(9800, 2)

    def paint(p, n, low):
        x, y, z = p.T
        mottle = noise(p, 0.1, 21)
        coat = Coat(len(p), leafy).lay(0x97CB4A, ramp(0.1, 0.6, n[:, 1]))
        coat.lay(dark, 0.86 * ramp(0.3, 0.42, mottle) * ramp(-0.2, 0.3, n[:, 1] - 0.4 * n[:, 2] + 0.3))
        coat.lay(throat, low(x, y, z))
        return coat.dim(1 + 0.08 * noise(p, 0.03, 2)).c.tolist()

    belly = lambda x, y, z: ramp(0.32, 0.18, np.abs(x) + 0.35 * np.abs(y - 0.4)) * ramp(0.12, 0.28, z)
    h.part(C, p, faces, colors=paint(p, n, belly), smooth=True)
    for d in [-1, 1]:
        for (at, turn, count, w) in [(V((d * 0.27, 0.035, 0.5)), d * 0.15, 4, 0.18), (V((d * 0.6, 0.035, 0.26)), d * 0.5, 5, 0.27)]:
            tips = []
            for j in range(count):
                a = turn + (j - (count - 1) / 2) * 0.42
                tips.append(at + V((w * sin(a), -0.012, w * cos(a))))
                h.tube([at, at.lerp(tips[-1], 0.6) + Y * 0.02, tips[-1]], [0.034, 0.024, 0.02], leafy, C, 7)
                h.ball(tips[-1], (0.036, 0.023, 0.036), 0xC9E27A, C, n=10, k=6)
            for u, v in zip(tips, tips[1:]):
                h.part(C, [at, u, at.lerp((u + v) / 2, 0.8), v], [(0, 1, 2), (0, 2, 3), (2, 1, 0), (3, 2, 0)], 0x8FBE4C)
    h.finish()
    h = Model("FrogFace", (0, 0.92, 0.12))
    c = Clay((-0.72, -0.4, -0.55), (0.72, 0.62, 0.62), 0.019)
    c.press((0, 0, 0), (0.53, 0.29, 0.42))
    c.press((0, -0.07, 0.13), (0.5, 0.21, 0.36), soft=0.1)
    c.press((0.31, 0.235, 0.075), (0.205, 0.2, 0.19), both=True, soft=0.08)
    c.carve((0.345, 0.262, 0.2), (0.142, 0.142, 0.13), both=True, soft=0.02)
    p, faces, n = c.skin(9000, 2)
    curve = lambda x: -0.075 + 0.3 * x * x
    low = lambda x, y, z: ramp(0.012, -0.03, y - curve(x)) * ramp(-0.3, 0.05, z)
    h.part(C, p, faces, colors=paint(p, n, low), smooth=True)
    tree = BVHTree.FromPolygons(p, faces)
    line = []
    for x in np.linspace(-0.43, 0.43, 35):
        hit = tree.ray_cast((x, curve(x), 1), -Z)[0]
        line.append(hit + Z * 0.002)
    h.tube(line, [0.004 + 0.008 * sin(pi * j / 34) for j in range(35)], 0x34401A, C, 7)
    for d in [-1, 1]:
        at = tree.ray_cast((d * 0.075, 0.07, 1), -Z)[0]
        h.ball(at, (0.02, 0.013, 0.012), dark, C, n=8, k=5)
        at = tree.ray_cast((d * 0.36, 0.0, 1), -Z)[0]
        h.ball(at, (0.075, 0.045, 0.014), 0xE9A25A, C, Q(Y, d * 0.75), 14, 6)
    # A lily bud on a leaf serves as a hat.
    q = Q(X, -0.24) @ Q(Z, 0.16)
    o = V((-0.03, 0.3, -0.12))
    h.turn("Reeds", o, [(0.012, 0.02), (0.13, 0.008), (0.215, 0.024), (0.222, 0.036), (0.12, 0.03), (0.012, 0.045)], 0x3F8F4B, q @ UP, 30)
    for ring, (count, tilt, size, col) in enumerate([(9, 1.05, 0.165, 0xF9A6C8), (7, 0.66, 0.15, 0xFFD0E2), (5, 0.3, 0.12, 0xFFF0F2)]):
        for j in range(count):
            a = tau * j / count + ring * 0.4
            way = q @ V((sin(a) * sin(tilt), cos(tilt), cos(a) * sin(tilt)))
            leaf(h, o + q @ Y * 0.04, way, size, 0.043, col, C, 0.3)
    h.ball(o + q @ Y * 0.07, (0.03, 0.03, 0.03), 0xFFC83A, G, n=9, k=6)
    h.finish()
    h = Model("FrogEye")
    iris(h, (0, 0, 0), 0.128, 0xF0B030, depth=0.95, pupil=0.6, shape=(1.16, 0.62), count=52)
    h.finish()
    h = Model("FrogSac")
    h.ball((0, 0, 0), (0.25, 0.2, 0.2), 0xFFF6CF, C, n=26, k=15)
    h.finish()


def owl():
    tawny, umber, honey = 0xA8622F, 0x4A2A1C, 0xF0B45E
    h = Model("Owl")
    c = Clay((-0.7, -0.03, -0.72), (0.7, 1.24, 0.66), 0.027)
    c.press((0, 0.55, 0), (0.505, 0.51, 0.48))
    c.press((0, 0.8, -0.03), (0.44, 0.34, 0.41), soft=0.17)
    c.press((0, 0.32, -0.4), (0.24, 0.1, 0.3), soft=0.1, rot=Q(X, 0.35))
    c.floor(0.05, 0.02)

    def mantle(p, n):
        x, y, z = p.T
        chest = ramp(0.05, 0.36, z + 0.05 * noise(p, 0.08))
        coat = Coat(len(p), tawny).lay(0xFFF0D0, chest).lay(umber, 0.5 * ramp(0.62, 1.0, y) * (1 - chest))
        coat.lay(honey, 0.4 * ramp(0.1, 0.5, noise(p, 0.12, 3)) * (1 - chest)).dim(1 + 0.16 * noise(p, 0.07, 7))
        return coat.c, 0.1 + 0.02 * chest, np.stack((x * 0.6, -1 + 0 * x, z * 0.36 - 0.1), 1)

    groom(h, c, mantle, 6200)
    for d in [-1, 1]:
        for k in range(3):
            q = Q(Y, 0.24 * (k - 1))
            p = V((0.21 * d + (k - 1) * 0.075, 0.052, 0.34))
            h.ball(p, (0.05, 0.05, 0.125), 0xE8962C, C, q, 11, 7)
            h.rod(p + q @ V((0, 0, 0.1)), p + q @ V((0, -0.035, 0.185)), 0.024, 0x37251E, C, 0.004, 8)
    h.finish()
    h = Model("OwlFace", (0, 1.14, 0.04))
    c = Clay((-0.72, -0.44, -0.56), (0.72, 0.66, 0.66), 0.02)
    c.press((0, 0.05, -0.02), (0.555, 0.4, 0.44))
    c.press((0.23, 0.03, 0.26), (0.29, 0.285, 0.19), both=True, soft=0.12)
    c.press((0.32, 0.27, -0.03), (0.46, 0.56, -0.08), 0.13, 0.03, both=True, soft=0.09)

    def disc(p, n):
        x, y, z = p.T
        a = np.abs(x)
        r = np.hypot(a - 0.25, y - 0.03)
        front = ramp(0.13, 0.31, z)
        coat = Coat(len(p), tawny).lay(umber, 0.8 * ramp(0.24, 0.46, y))
        coat.lay(0xFFEED2, front * ramp(0.34, 0.27, r + 0.02 * noise(p, 0.04)))
        coat.lay(honey, 0.62 * front * ramp(0.29, 0.21, r)).lay(umber, front * ramp(0.225, 0.195, r))
        flow = np.stack((x * 0.7 + np.sign(x) * (a - 0.24) * front, y - 0.015, np.full(len(x), -0.4)), 1)
        return coat.c, 0.045 + 0.04 * ramp(0.26, -0.12, z), flow

    groom(h, c, disc, 8200)
    for s in [-1, 1]:
        q = Q(Y, 0.24 * s)
        rim = V((s * 0.272, 0.04, 0.462))
        h.ball(rim - q @ Z * 0.045, (0.205, 0.206, 0.085), umber, C, q, n=26, k=13)
        h.pipe(rim + q @ Z * 0.012, 0.212, 0.017, white, G, q, n=40)
        h.rod(rim + q @ X * (0.21 * s), (0.5 * s, 0.05, 0.04), 0.011, white, G, n=7)
        for j in range(5):
            vane(
                h,
                (s * (0.2 + j * 0.055), 0.21, 0.1),
                (s * (0.28 + j * 0.05), 0.35, 0.17),
                (s * (0.44 + 0.036 * j), 0.56 - 0.03 * j, -0.1),
                Z,
                0.066,
                umber if j % 2 else tawny,
                tip=honey,
            )
    h.tube([V((s * 0.075, 0.075 + 0.02 * (1 - abs(s)), 0.53)) for s in [-1, -0.4, 0.4, 1]], 0.012, white, G, 6)
    h.tube([(0, 0.05, 0.4), (0, 0.02, 0.5), (0, -0.045, 0.57), (0, -0.14, 0.595)], [0.06, 0.086, 0.055, 0.008], 0xF4A83A, C, 14)
    eyes(h, (0.272, 0.042, 0.418), 0.24, 0xF59529, 0.515)
    h.finish()
    h = Model("OwlWing", (0.37, 0.84, 0.02))
    h.ball((0.12, -0.18, 0), (0.115, 0.27, 0.25), tawny, C, Q(Z, 0.12), n=19, k=10)
    for row in range(3):
        for j in range(9 - row):
            f = j / (8 - row)
            z = 0.25 - 0.5 * f
            vane(
                h,
                (0.1, 0.02, z * 0.5),
                (0.26 + 0.03 * row, -0.18, z),
                (0.17 + 0.05 * row, -0.52 - 0.11 * f + 0.17 * row, z - 0.12 + 0.04 * row),
                X,
                0.066,
                [umber, tawny, 0xC27C3E][row],
                tip=0xFFE9C2 if (j + row) % 3 else honey,
            )
    h.finish()
    # The book lies open on both wings. Its pages catch the lamp.
    h = Model("OwlPaws", (0, 0.56, 0.52))
    q = Q(X, -0.72)
    for d in [-1, 1]:
        t = q @ Q(Z, d * 0.13)
        h.box(t @ V((d * 0.165, -0.012, 0)), (0.33, 0.018, 0.42), 0x8E2430, C, 0.004, t)
        for j in range(4):
            h.box(t @ V((d * 0.155, 0.006 + 0.013 * j, 0)), (0.295 - 0.012 * j, 0.011, 0.385), 0xFFF3D6 if j % 2 else 0xEAD6AC, "Parchment", 0.002, t)
        for j in range(8):
            if j == 3 and d > 0:
                continue
            h.box(t @ V((d * (0.15 - 0.014 * (j % 3)), 0.053, -0.145 + 0.041 * j)), (0.2 - 0.028 * (j % 3), 0.002, 0.009), 0x5B3A26, C, 0, t)
        h.ball(t @ V((d * 0.3, -0.03, 0.05)), (0.075, 0.045, 0.12), tawny, C, t, 14, 8)
    h.rod(q @ V((0, -0.016, -0.2)), q @ V((0, -0.016, 0.2)), 0.022, white, G, n=9)
    h.box(q @ V((0.02, 0.01, 0.26)), (0.03, 0.004, 0.13), 0xD94A3E, D, 0, q)
    h.finish()


def moth():
    h = Model("Luna")
    c = Clay((-0.5, -0.03, -0.5), (0.5, 1.16, 0.5), 0.021)
    c.press((0, 0.42, -0.03), (0.225, 0.42, 0.225))
    c.press((0, 0.79, 0), (0.285, 0.2, 0.262), soft=0.1)
    c.floor(0.03, 0.02)

    def ruff(p, n):
        x, y, z = p.T
        bands = 0.5 + 0.5 * np.sin(y * 33)
        coat = Coat(len(p), 0xF7F4DE).lay(0xF1B9C6, 0.62 * bands * ramp(0.68, 0.56, y))
        coat.lay(0xFFFDF2, ramp(0.62, 0.76, y)).lay(0xBDE8CF, 0.5 * ramp(0.0, -0.2, z) * ramp(0.62, 0.76, y))
        return coat.dim(1 + 0.08 * noise(p, 0.04, 5)).c, 0.045 + 0.075 * ramp(0.58, 0.72, y), np.stack((x * 1.1, -0.9 + 0 * x, z * 1.1), 1)

    groom(h, c, ruff, 4200)
    for d in [-1, 1]:
        h.tube([(d * 0.13, 0.42, 0.13), (d * 0.24, 0.3, 0.24), (d * 0.16, 0.03, 0.29)], [0.034, 0.026, 0.02], 0xE9A3B3, C, 8)
        h.ball((d * 0.16, 0.024, 0.32), (0.045, 0.026, 0.07), 0xC9768C, C, n=11, k=6)
    h.finish()
    h = Model("LunaFace", (0, 1.07, 0.06))
    c = Clay((-0.42, -0.34, -0.38), (0.42, 0.36, 0.42), 0.015)
    c.press((0, 0, 0), (0.265, 0.235, 0.23))
    c.press((0, -0.09, 0.12), (0.13, 0.09, 0.11), soft=0.07)
    seat = (0.155, 0.02, 0.158)
    c.carve(seat, (0.108, 0.115, 0.1), both=True, soft=0.02)

    def face(p, n):
        x, y, z = p.T
        d = np.linalg.norm(np.stack((np.abs(x), y, z), 1) - seat, axis=1)
        coat = Coat(len(p), 0xFFFBEE).lay(0xF3B5C4, 0.75 * bell(d, 0.135, 0.025) * ramp(0.02, -0.08, y))
        coat.lay(0xBDE8CF, 0.55 * ramp(0.1, 0.24, y)).dim(1 + 0.06 * noise(p, 0.02, 5))
        return coat.c, 0.05 * ramp(0.1, 0.16, d) * ramp(0.24, 0.13, z) + 0.008, np.stack((x * 1.2, y + 0.15, -0.6 + 0 * x), 1)

    skin = groom(h, c, face, 6600)
    lip(h, skin, -0.088, -0.118, 0.0055, 0x7A3B4C)
    eyes(h, seat, 0.5, 0x4B3A8E, 0.74)
    # Combed antennae, like two small ferns.
    for d in [-1, 1]:
        path = [bez((d * 0.07, 0.19, 0.08), (d * 0.12, 0.4, 0.2), (d * 0.34, 0.52, 0.12), (d * 0.52, 0.44, -0.02), k / 16) for k in range(17)]
        h.tube(path, [0.013 - 0.0005 * k for k in range(17)], 0xD59A3E, C, 6)
        for k in range(2, 17):
            along = (path[k] - path[k - 1]).normalized()
            side = along.cross(Z).normalized()
            w = 0.115 * sin(pi * (k - 1) / 17) ** 0.7
            for s in [-1, 1]:
                h.tube([path[k], path[k] + side * s * w * 0.6 + along * 0.02, path[k] + side * s * w + along * 0.055], [0.0065, 0.005, 0.002], 0xE9B95C, C, 5)
    h.finish()
    h = Model("LunaPaws", (0, 0.6, 0.2))
    for d in [-1, 1]:
        h.tube([(d * 0.17, 0.06, -0.06), (d * 0.24, -0.06, 0.08), (d * 0.09, -0.02, 0.17)], [0.032, 0.026, 0.021], 0xE9A3B3, C, 8)
        h.ball((d * 0.08, -0.018, 0.18), (0.036, 0.033, 0.036), 0xF4C1CC, C, n=11, k=7)
    h.finish()


def build():
    owl()
    moth()
    frog()
    mole()
    hedgehog()
    cricket()
