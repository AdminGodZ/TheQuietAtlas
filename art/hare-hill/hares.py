"""The brown hares of the hill: three bodies, one head, one pair of ears.

Every body is modelled in its own posture, because no single sculpt bends from
sitting to sleeping without tearing its haunches. They all look along +Z. The
browser hangs the head on the neck and grows the coats.
"""

import numpy as np
from math import cos, pi, sin
from random import Random
from fauna import _coats, iris
from sculpt import Clay, Coat, bell, flatten, noise, ramp, rows, settle, unit
from studio import Model, X, Y, Z, Q, V, bez, frame

tawny = 0x8E6848
ginger = 0x9E744C
umber = 0x35241A
buff = 0xD8BE96
cream = 0xF4E8D2
soot = 0x120D0C
rose = 0xB98272


def keep(name, clay, paint, triangles, relax=2):
    points, faces, normals = clay.skin(triangles, relax)
    tones, length, flow = paint(points, normals)
    _coats[name] = (points, faces, tones, length, flatten(flow, normals))
    return points, faces


def ticked(p, base, seed):
    """Every hair of a hare has a dark band and a light tip."""
    fine, lock, broad = noise(p, 0.013, seed), noise(p, 0.034, seed + 1), noise(p, 0.12, seed + 2)
    coat = Coat(len(p), base)
    coat.lay(ginger, 0.3 + 0.25 * broad)
    coat.lay(umber, 0.72 * ramp(-0.2, 0.7, fine + 0.5 * lock))
    coat.lay(buff, 0.6 * ramp(0.05, 0.75, -fine + 0.35 * lock))
    return coat, fine, broad


def toes(c, at, turn, size=1.0, spread=0.021):
    for j in range(4):
        s = j - 1.5
        c.press(
            at + V((s * spread * size, -0.002, 0.03 * size - 0.008 * abs(s))),
            (0.0125 * size, 0.017 * size, 0.026 * size),
            soft=0.008,
            rot=Q(Y, turn + s * 0.1),
        )


def sitting():
    c = Clay((-0.33, -0.02, -0.56), (0.33, 0.86, 0.4), 0.0085)
    # A strong round rump, a back that rises in one long line, a narrow chest.
    c.press((0, 0.225, -0.2), (0.165, 0.2, 0.225), soft=0.05)
    c.press((0, 0.335, -0.075), (0.148, 0.19, 0.205), soft=0.12, rot=Q(X, -0.55))
    c.press((0, 0.44, 0.055), (0.125, 0.2, 0.135), soft=0.1, rot=Q(X, -0.2))
    c.press((0, 0.42, 0.115), (0.098, 0.165, 0.095), soft=0.07)
    c.press((0, 0.53, 0.075), (0, 0.72, 0.13), 0.1, 0.075, soft=0.09)
    c.press((0.082, 0.43, 0.075), (0.06, 0.135, 0.092), soft=0.035, rot=Q(X, 0.2), both=True)
    # The thigh is most of a hare.
    c.press((0.128, 0.205, -0.11), (0.082, 0.18, 0.2), soft=0.03, rot=Q(X, 0.5), both=True)
    c.press((0.142, 0.12, 0.03), (0.055, 0.085, 0.08), soft=0.04, both=True)
    c.press((0.152, 0.05, -0.23), (0.152, 0.036, 0.1), 0.045, 0.033, soft=0.03, both=True)
    c.press((0.085, 0.36, 0.115), (0.07, 0.2, 0.168), 0.052, 0.034, soft=0.05, both=True)
    c.press((0.07, 0.2, 0.168), (0.062, 0.05, 0.2), 0.033, 0.026, soft=0.03, both=True)
    for s in (-1, 1):
        c.press((s * 0.154, 0.03, 0.125), (0.038, 0.026, 0.05), soft=0.02)
        toes(c, V((s * 0.154, 0.026, 0.145)), s * 0.06, 1.05)
        c.press((s * 0.062, 0.03, 0.222), (0.029, 0.024, 0.036), soft=0.02)
        toes(c, V((s * 0.062, 0.026, 0.232)), 0, 0.82, 0.018)
    # The scut, turned up against the rump.
    c.press((0, 0.2, -0.43), (0.052, 0.075, 0.046), soft=0.025, rot=Q(X, 0.35))
    c.floor(0.008)
    c.d += 0.004 * noise(c.p * rows((1, 1.4, 1)), 0.07, 3) * ramp(0.12, 0.25, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 21)
        back = ramp(0.15, 0.85, n[:, 1] - 0.55 * n[:, 2])
        coat.lay(umber, 0.42 * back * ramp(-0.5, 0.6, fine))
        side = ramp(0.4, 0.95, np.abs(n[:, 0])) * ramp(0.5, 0.25, y)
        coat.lay(ginger, 0.55 * side)
        # Breast and forelegs glow, the belly between the thighs is white.
        breast = ramp(0.3, 0.8, n[:, 2]) * ramp(0.12, 0.22, y) * ramp(0.02, 0.07, z)
        coat.lay(ginger, 0.62 * breast)
        coat.lay(cream, 0.92 * ramp(0.33, 0.2, y) * ramp(0.075, 0.035, a) * ramp(-0.05, 0.03, z) * ramp(0.17, 0.13, z))
        leg = ramp(0.33, 0.24, y) * ramp(0.1, 0.13, z) * ramp(0.12, 0.1, a)
        coat.lay(ginger, 0.5 * leg).lay(buff, (0.35 + 0.3 * fine) * leg * ramp(0.2, 0.7, n[:, 2]))
        foot = ramp(0.095, 0.065, y) * ramp(0.1, 0.13, a)
        coat.lay(ginger, 0.45 * foot).lay(buff, (0.5 + 0.3 * fine) * foot * ramp(0.3, 0.9, n[:, 1]))
        paw = ramp(0.06, 0.03, y)
        coat.lay(umber, 0.35 * paw * ramp(0.2, 0.7, fine))
        scut = np.linalg.norm((p - (0, 0.205, -0.44)) / (1, 1.3, 1), axis=1)
        tail = ramp(0.085, 0.06, scut) * ramp(-0.36, -0.39, z)
        coat.lay(cream, tail).lay(soot, tail * ramp(0.03, 0.018, a) * ramp(0.21, 0.24, y))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        length = 0.036 + 0.008 * broad + 0.014 * breast * ramp(0.35, 0.5, y) + 0.01 * back
        length = length + 0.022 * tail
        length = length * (1 - np.maximum(leg, foot)) + 0.017 * np.maximum(leg, foot)
        length = np.where(y < 0.03, 0.008, length)
        # Down the back, round the thigh, straight down the breast and legs.
        flow = np.stack((x * 0.6, -0.75 + 0 * y, -0.85 * ramp(0.12, -0.02, z)), 1)
        around = np.cross(np.stack((np.sign(x), 0 * x, 0 * x), 1), p - rows((0, 0.2, -0.1)))
        haunch = side * ramp(0.12, 0.02, z)
        flow = flow + unit(around) * (0.7 * haunch)[:, None]
        flow = flow * (1 - foot[:, None]) + rows((0, -0.1, 1)) * foot[:, None]
        flow = flow * (1 - tail[:, None]) + rows((0, 0.9, -0.5)) * tail[:, None]
        return coat.c, length, flow

    keep("SitCoat", c, paint, 9500)


def standing():
    c = Clay((-0.26, -0.02, -0.66), (0.26, 0.82, 0.52), 0.0085)
    # All leg: a deep narrow chest, a tucked belly, long levers behind.
    c.press((0, 0.53, -0.3), (0.112, 0.14, 0.18), soft=0.05)
    c.press((0, 0.56, -0.08), (0.105, 0.105, 0.22), soft=0.1)
    c.press((0, 0.515, 0.14), (0.108, 0.148, 0.185), soft=0.1)
    c.press((0, 0.5, 0.25), (0.082, 0.115, 0.09), soft=0.06)
    c.press((0, 0.56, 0.23), (0, 0.7, 0.36), 0.094, 0.07, soft=0.08)
    c.press((0.075, 0.5, 0.19), (0.05, 0.125, 0.085), soft=0.035, rot=Q(X, 0.35), both=True)
    c.press((0.088, 0.46, -0.3), (0.062, 0.155, 0.135), soft=0.035, rot=Q(X, -0.5), both=True)
    c.press((0.094, 0.44, -0.27), (0.102, 0.31, -0.18), 0.085, 0.052, soft=0.05, both=True)
    c.press((0.102, 0.31, -0.18), (0.098, 0.2, -0.42), 0.05, 0.026, soft=0.04, both=True)
    c.press((0.098, 0.2, -0.425), (0.098, 0.045, -0.35), 0.028, 0.025, soft=0.018, both=True)
    c.press((0.07, 0.43, 0.2), (0.066, 0.25, 0.185), 0.05, 0.031, soft=0.05, both=True)
    c.press((0.066, 0.25, 0.185), (0.062, 0.045, 0.215), 0.03, 0.022, soft=0.025, both=True)
    for s in (-1, 1):
        c.press((s * 0.098, 0.028, -0.3), (0.03, 0.023, 0.055), soft=0.02)
        toes(c, V((s * 0.098, 0.024, -0.27)), 0, 0.95)
        c.press((s * 0.062, 0.027, 0.232), (0.026, 0.022, 0.034), soft=0.018)
        toes(c, V((s * 0.062, 0.023, 0.242)), 0, 0.78, 0.017)
    c.press((0, 0.6, -0.49), (0.045, 0.062, 0.05), soft=0.025, rot=Q(X, 0.5))
    c.floor(0.006)
    c.d += 0.0035 * noise(c.p * rows((1, 1, 0.7)), 0.07, 5) * ramp(0.35, 0.45, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 31)
        back = ramp(0.2, 0.9, n[:, 1]) * ramp(0.5, 0.58, y)
        coat.lay(umber, 0.42 * back * ramp(-0.5, 0.6, fine))
        coat.lay(ginger, 0.55 * ramp(0.4, 0.95, np.abs(n[:, 0])) * ramp(0.6, 0.45, y))
        under = ramp(-0.3, -0.75, n[:, 1]) * ramp(0.35, 0.4, y) * ramp(0.22, 0.12, z)
        coat.lay(cream, 0.95 * under)
        limb = ramp(0.37, 0.27, y)
        coat.lay(ginger, 0.45 * limb).lay(buff, (0.35 + 0.35 * fine) * limb * ramp(0.2, 0.8, n[:, 2]))
        coat.lay(cream, 0.6 * limb * ramp(0.075, 0.05, a) * ramp(-0.05, -0.15, z))
        scut = np.linalg.norm((p - (0, 0.605, -0.5)) / (1, 1.2, 1), axis=1)
        tail = ramp(0.08, 0.055, scut) * ramp(-0.42, -0.45, z)
        coat.lay(cream, tail).lay(soot, tail * ramp(0.03, 0.018, a) * ramp(0.61, 0.64, y))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        length = 0.031 + 0.006 * broad + 0.012 * ramp(0.24, 0.3, z) * ramp(0.4, 0.5, y) + 0.018 * tail
        length = length * (1 - limb) + 0.016 * limb
        length = np.where(y < 0.028, 0.007, length)
        flow = np.stack((0 * x, -0.32 - 0.6 * limb, -1 + 0.95 * limb), 1)
        flow = flow * (1 - tail[:, None]) + rows((0, 0.7, -0.7)) * tail[:, None]
        return coat.c, length, flow

    keep("StandCoat", c, paint, 10500)


def sleeping():
    c = Clay((-0.34, -0.02, -0.56), (0.34, 0.5, 0.46), 0.0085)
    c.press((0, 0.2, -0.17), (0.185, 0.19, 0.24), soft=0.05)
    c.press((0, 0.21, 0.02), (0.165, 0.185, 0.24), soft=0.1)
    c.press((0, 0.18, 0.19), (0.125, 0.145, 0.12), soft=0.08)
    c.press((0, 0.2, 0.18), (0, 0.235, 0.315), 0.105, 0.08, soft=0.07)
    c.press((0.13, 0.165, -0.14), (0.095, 0.158, 0.195), soft=0.03, both=True)
    c.press((0.158, 0.045, -0.2), (0.17, 0.034, 0.05), 0.042, 0.03, soft=0.03, both=True)
    c.press((0.08, 0.13, 0.17), (0.06, 0.05, 0.27), 0.06, 0.034, soft=0.05, both=True)
    c.press((0.058, 0.042, 0.27), (0.05, 0.034, 0.36), 0.032, 0.026, soft=0.02, both=True)
    for s in (-1, 1):
        toes(c, V((s * 0.17, 0.026, 0.07)), s * 0.06, 1)
        toes(c, V((s * 0.05, 0.026, 0.372)), 0, 0.8, 0.018)
    c.press((0, 0.16, -0.42), (0.05, 0.06, 0.05), soft=0.025)
    c.floor(0.006)
    c.d += 0.004 * noise(c.p, 0.075, 7) * ramp(0.1, 0.2, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        coat, fine, broad = ticked(p, tawny, 41)
        back = ramp(0.25, 0.9, n[:, 1])
        coat.lay(umber, 0.4 * back * ramp(-0.5, 0.6, fine))
        coat.lay(ginger, 0.55 * ramp(0.35, 0.9, np.abs(n[:, 0])) * ramp(0.3, 0.12, y))
        breast = ramp(0.2, 0.8, n[:, 2]) * ramp(0.1, 0.2, z)
        coat.lay(ginger, 0.6 * breast)
        foot = np.maximum(ramp(0.085, 0.055, y), ramp(0.27, 0.3, z) * ramp(0.12, 0.09, y))
        coat.lay(ginger, 0.6 * foot).lay(buff, 0.6 * foot)
        coat.lay(cream, ramp(0.075, 0.05, np.linalg.norm(p - (0, 0.15, -0.43), axis=1)))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        length = (0.04 + 0.008 * broad) * (1 - foot) + 0.012 * foot
        flow = np.stack((x * 1.2, -0.42 + 0 * y, -0.9 + 0 * z), 1)
        flow = flow * (1 - foot[:, None]) + rows((0, 0, 1)) * foot[:, None]
        return coat.c, length, flow

    keep("SleepCoat", c, paint, 7500)


# In the space of the skull, whose origin is where the neck meets it.
eye_at, eye_turn, eye_size = V((0.0665, 0.066, 0.094)), Q(Y, 1.02) @ Q(X, -0.08), 0.031


def skull():
    c = Clay((-0.17, -0.15, -0.16), (0.17, 0.2, 0.31), 0.0046)
    c.press((0, 0.052, 0.005), (0.08, 0.077, 0.1), soft=0.04)
    c.press((0, 0.072, 0.075), (0.061, 0.052, 0.085), soft=0.05)
    c.press((0, -0.015, -0.03), (0.074, 0.075, 0.08), soft=0.06)
    # A long straight nose and a deep cheek.
    c.press((0, 0.05, 0.1), (0, 0.012, 0.225), 0.056, 0.036, soft=0.045)
    c.press((0.036, 0.002, 0.075), (0.042, 0.056, 0.072), soft=0.045, both=True)
    c.press((0, -0.03, 0.07), (0, -0.036, 0.19), 0.044, 0.022, soft=0.03)
    # Whisker pads, split by the lip.
    c.press((0.0195, -0.006, 0.217), (0.0235, 0.0245, 0.035), soft=0.016, rot=Q(Y, -0.12), both=True)
    c.press((0, -0.041, 0.2), (0.017, 0.012, 0.024), soft=0.012)
    c.press((0.058, 0.096, 0.092), (0.019, 0.0105, 0.037), soft=0.028, rot=Q(Y, 0.2), both=True)
    c.press((0.056, 0.034, 0.1), (0.016, 0.011, 0.034), soft=0.028, rot=Q(Y, 0.2), both=True)
    c.carve(eye_at + V((0.002, 0, 0)), (0.029, 0.0285, 0.0315), soft=0.011, both=True)
    # The lip runs back from the split.
    c.carve((0, -0.012, 0.258), (0, -0.034, 0.238), 0.0036, 0.003, soft=0.008)
    for s in (-1, 1):
        lip = [(0.001, -0.03, 0.243), (0.019, -0.034, 0.224), (0.033, -0.03, 0.19), (0.041, -0.021, 0.155)]
        for a, b in zip(lip, lip[1:]):
            c.carve((a[0] * s, *a[1:]), (b[0] * s, *b[1:]), 0.0034, 0.0026, soft=0.008)

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 51)
        fine = noise(p, 0.009, 52)
        crown = ramp(0.06, 0.11, y)
        coat.lay(umber, 0.35 * crown * ramp(-0.4, 0.5, fine))
        coat.lay(ginger, 0.4 * ramp(0.02, 0.06, a) * ramp(0.05, 0.0, y))
        # A pale ring round the eye runs out towards the nose.
        eye = np.linalg.norm((np.stack((a, y, z), 1) - rows(eye_at)) / (1.2, 0.94, 1.12), axis=1)
        coat.lay(cream, 0.82 * ramp(0.054, 0.04, eye))
        q = np.clip((z - 0.12) / 0.09, 0, 1)
        dash = bell(y, 0.05 - 0.035 * q, 0.012) * ramp(0.11, 0.135, z) * ramp(0.225, 0.19, z) * ramp(0.02, 0.035, a)
        coat.lay(buff, 0.75 * dash)
        coat.lay(soot, ramp(0.033, 0.0295, eye))
        # Lips, chin and throat are nearly white.
        low = ramp(-0.018, -0.036, y + 0.006 * fine) * ramp(-0.02, 0.05, z)
        coat.lay(cream, 0.92 * low)
        coat.lay(buff, 0.6 * ramp(0.2, 0.235, z) * ramp(0.012, -0.008, y))
        # Only the tip of the nose is bare.
        pad = ramp(0.246, 0.252, z) * ramp(0.004, 0.012, y) * ramp(0.024, 0.016, a) * ramp(0.03, 0.022, y)
        coat.lay(rose, 0.85 * pad)
        lip = ramp(0.007, 0.003, np.abs(y + 0.032)) * ramp(0.2, 0.225, z) * ramp(0.026, 0.02, a)
        coat.lay(umber, 0.6 * lip)
        coat.dim(1 + 0.1 * fine + 0.08 * broad)
        flow = np.stack((x * 2.2, 0.35 * (y - 0.03) + 0.05, -0.5 + 0 * z), 1)
        length = 0.0075 + 0.011 * ramp(0.17, 0.02, z) + 0.014 * ramp(0.02, -0.08, z)
        length = length * (0.3 + 0.7 * ramp(0.034, 0.05, eye))
        length = np.where((z > 0.243) & (y > -0.004), 0.0045, length)
        length = np.where(pad > 0.3, 0, length)
        return coat.c, length, flow

    points, faces, normals = c.skin(9500, 1)
    tones, length, flow = paint(points, normals)
    skins = [(points, faces, tones, length, flatten(flow, normals))]
    skins += [ear(s) for s in (-1, 1)]
    joined, base = [[] for _ in range(5)], 0
    for p, f, tone, long, comb in skins:
        joined[0].append(p)
        joined[1] += [tuple(int(i) + base for i in t) for t in f]
        joined[2].append(tone)
        joined[3].append(np.broadcast_to(long, len(p)))
        joined[4].append(comb)
        base += len(p)
    _coats["HeadCoat"] = tuple(j if i == 1 else np.concatenate(j) for i, j in enumerate(joined))


# Roots of the ears and how they stand when a hare listens.
ear_at, ear_turn = V((0.034, 0.108, -0.012)), Q(Y, 0.55) @ Q(Z, -0.17) @ Q(X, -0.2)
ear_long = 0.4


def ear(s, tall=40, across=25):
    """A long leaf, rolled to a tube at the root and open like a spoon above."""
    front, back, info = [], [], []
    for j in range(tall):
        f = j / (tall - 1)
        wide = (0.021 + 0.026 * sin(pi * min(1, f * 1.02) ** 0.82) ** 0.9) * (1 - f**7) ** 0.62
        roll = 2.75 - 1.5 * float(ramp(0.02, 0.5, f)) - 0.2 * f
        for i in range(across):
            a = 2 * i / (across - 1) - 1
            t = a * roll
            # The outer edge is fuller than the inner one.
            r = wide * (1.12 if a * s > 0 else 0.92) * 1.45 / max(1.0, sin(min(roll, pi / 2)) + 0.45)
            x = r * sin(t)
            z = -r * (cos(t) - 1) * 0.8 - 0.03 * sin(pi * f) - 0.02 * f * f
            y = ear_long * f - 0.02 + 0.012 * (1 - a * a) * f
            thin = 0.0055 * (1 - a * a) ** 0.4 * (1 - 0.6 * f) + 0.001
            front.append((x, y, z))
            back.append((x + thin * sin(t), y, z - thin * cos(t)))
            info.append((f, a))
    quads = []
    for j in range(tall - 1):
        for i in range(across - 1):
            q = j * across + i
            quads += [(q, q + 1, q + across + 1), (q, q + across + 1, q + across)]
    m = len(front)
    p = np.array(front + back)
    faces = quads + [(b + m, a + m, c + m) for a, b, c in quads]
    n = np.zeros_like(p)
    for t in faces:
        v = np.cross(p[t[1]] - p[t[0]], p[t[2]] - p[t[0]])
        for i in t:
            n[i] += v
    n = unit(n)
    f, a = np.tile(np.array(info), (2, 1)).T
    inside = np.r_[np.ones(m), np.zeros(m)]
    rim = np.abs(a)
    coat, fine, _ = ticked(p, tawny, 61)
    fine = noise(p, 0.01, 62)
    coat.lay(buff, 0.5 * (1 - inside) * ramp(0.35, 0.8, rim))
    coat.lay(0xD8A48E, inside * 0.96)
    coat.lay(0x8D5445, inside * ramp(0.55, 0.0, rim) * ramp(0.75, 0.15, f))
    coat.lay(cream, inside * ramp(0.55, 0.85, rim + 0.1 * fine) * 0.95)
    coat.lay(soot, (1 - inside) * ramp(0.74, 0.83, f + 0.035 * fine - 0.05 * rim))
    coat.lay(soot, inside * ramp(0.88, 0.95, f + 0.02 * fine))
    coat.dim(1 + 0.1 * fine)
    up = np.tile(rows((0, 1, 0)), (len(p), 1))
    lean = np.stack((-np.sign(a) * 0.5, 0.95 + 0 * a, 0.3 + 0 * a), axis=1)
    flow = np.where((inside * (rim > 0.4))[:, None] > 0, unit(lean), up)
    length = 0.0095 + 0.02 * inside * ramp(0.5, 0.8, rim) * ramp(0.8, 0.3, f)
    length = length + 0.012 * (1 - inside) * ramp(0.2, 0, f)
    length = np.where((inside < 1) & (rim > 0.9), 0.004, length)
    comb = np.where((inside > 0)[:, None], flow, flatten(flow, n))
    turn = ear_turn if s > 0 else Q((ear_turn.w, ear_turn.x, -ear_turn.y, -ear_turn.z))
    m3 = rows(turn.to_matrix())
    at = rows((ear_at.x * s, ear_at.y, ear_at.z))
    return p @ m3.T + at, faces, coat.c, length, unit(comb @ m3.T)


def face():
    # The nose is a small soft wedge over the split lip.
    c = Clay((-0.035, -0.035, 0.2), (0.035, 0.035, 0.29), 0.0017)
    c.press((0, 0.0075, 0.2495), (0.0145, 0.0085, 0.0125), soft=0.006)
    c.press((0, -0.002, 0.2525), (0.0062, 0.0075, 0.0075), soft=0.007)
    c.carve((0.0068, 0.0045, 0.2625), (0.0135, 0.0095, 0.2555), 0.0016, 0.001, soft=0.003, both=True)
    c.carve((0, -0.012, 0.263), (0, -0.001, 0.264), 0.0012, 0.0008, soft=0.003)
    p, faces, n = c.skin(1700, 1)
    coat = Coat(len(p), 0x8C5348).dim(1 + 0.1 * noise(p, 0.004, 71))
    coat.lay(0xD79C8E, 0.4 * ramp(0.2, 0.9, n[:, 1]))
    _coats["Nose"] = (p, faces, coat.c, 0, n, "Lacquer")
    h = Model("Whiskers")
    r = Random(17)
    for s in (-1, 1):
        for j in range(12):
            row, step = j % 3, j // 3
            root = V((s * (0.03 + 0.003 * step), 0.0 - 0.0085 * row, 0.234 - 0.0125 * step))
            tip = root + V((s * (0.105 + 0.03 * step + 0.02 * r.random()), 0.03 - 0.034 * row + 0.03 * r.random(), -0.015 - 0.02 * step + 0.03 * r.random()))
            mid = root.lerp(tip, 0.5) + V((0, 0.018 + 0.008 * r.random(), 0.014))
            path = [bez(root, root.lerp(mid, 0.7), mid.lerp(tip, 0.45), tip, i / 8) for i in range(9)]
            h.tube(path, [0.0012 * (1 - 0.86 * i / 8) for i in range(9)], 0xE9DFCB if j % 4 else 0x2A1D18, "Lacquer", 4)
    h.finish()
    h = Model("HareEye")
    iris(h, (0, 0, 0), 0.0382, 0xD98A24, pupil=0.62, depth=1)
    h.finish()


def build():
    sitting()
    standing()
    sleeping()
    skull()
    face()


def groomed():
    """The combed skins, with the light taken out of their folds."""
    import bpy
    from fauna import skins

    names = skins()
    for name in names:
        if name.endswith("Coat"):
            settle([bpy.data.objects[name + "Surface"]], 0.16, 0.62)
    return names
