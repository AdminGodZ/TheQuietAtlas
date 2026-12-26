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

tawny = 0x957547
ginger = 0xA07C4C
umber = 0x33261C
buff = 0xDCC38E
cream = 0xF4E8D2
soot = 0x120D0C
rose = 0xB98272


def keep(name, clay, paint, triangles, relax=2):
    points, faces, normals = clay.skin(triangles, relax)
    tones, length, flow = paint(points, normals)
    _coats[name] = (points, faces, tones, length, flatten(flow, normals))
    return points, faces


def ticked(p, base, seed):
    """Every hair of a hare has a dark band and a light tip, so its back looks like dry grass."""
    fine, lock, broad = noise(p, 0.012, seed), noise(p, 0.032, seed + 1), noise(p, 0.12, seed + 2)
    coat = Coat(len(p), base)
    coat.lay(ginger, 0.3 + 0.25 * broad)
    coat.lay(umber, 0.72 * ramp(-0.12, 0.6, fine + 0.55 * lock))
    coat.lay(buff, 0.75 * ramp(0.05, 0.6, -fine + 0.4 * lock))
    return coat, fine, broad


def ruffle(p, flow, seed, much=1.0):
    """No coat lies quite straight: tufts part, cross and stand up a little."""
    wide = np.stack([noise(p, 0.075, seed + k) for k in range(3)], 1)
    small = np.stack([noise(p, 0.026, seed + 3 + k) for k in range(3)], 1)
    return flow + (0.42 * wide + 0.34 * small) * np.broadcast_to(much, len(p))[:, None]


def tufts(p, seed):
    """Longer and shorter hair side by side, in locks."""
    return 1 + 0.5 * noise(p, 0.03, seed) + 0.28 * noise(p, 0.011, seed + 1)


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
    c = Clay((-0.3, -0.02, -0.52), (0.3, 0.88, 0.34), 0.0078)
    # One long arch from the rump over the loins up to the withers.
    c.press((0, 0.2, -0.235), (0.128, 0.172, 0.175), soft=0.05)
    c.press((0, 0.235, -0.245), (0, 0.4, -0.18), 0.13, 0.13, soft=0.1)
    c.press((0, 0.4, -0.18), (0, 0.545, -0.045), 0.128, 0.108, soft=0.08)
    # A deep, narrow chest that stands well clear of the ground.
    c.press((0, 0.45, 0.01), (0.092, 0.118, 0.178), soft=0.06, rot=Q(X, -0.95))
    c.press((0, 0.415, 0.075), (0.076, 0.128, 0.082), soft=0.05, rot=Q(X, 0.15))
    c.press((0, 0.55, 0.01), (0, 0.72, 0.1), 0.1, 0.066, soft=0.08)
    c.press((0.066, 0.445, 0.055), (0.046, 0.13, 0.076), soft=0.03, rot=Q(X, 0.3), both=True)
    # The thigh is most of a hare.
    c.press((0.108, 0.198, -0.165), (0.066, 0.168, 0.185), soft=0.026, rot=Q(X, 0.55), both=True)
    c.press((0.124, 0.135, -0.03), (0.045, 0.08, 0.075), soft=0.035, both=True)
    c.press((0.136, 0.05, -0.29), (0.142, 0.033, 0.06), 0.041, 0.028, soft=0.024, both=True)
    # Forelegs as long and straight as a deer has them.
    c.press((0.074, 0.41, 0.075), (0.064, 0.3, 0.078), 0.05, 0.039, soft=0.04, both=True)
    c.press((0.064, 0.3, 0.08), (0.054, 0.15, 0.142), 0.036, 0.0235, soft=0.03, both=True)
    c.press((0.054, 0.15, 0.142), (0.051, 0.04, 0.156), 0.0235, 0.02, soft=0.016, both=True)
    for s in (-1, 1):
        c.press((s * 0.144, 0.027, 0.08), (0.031, 0.022, 0.05), soft=0.018)
        toes(c, V((s * 0.144, 0.022, 0.1)), s * 0.07, 0.95)
        c.press((s * 0.051, 0.025, 0.172), (0.024, 0.02, 0.034), soft=0.016)
        toes(c, V((s * 0.051, 0.021, 0.182)), 0, 0.72, 0.017)
    # The scut lies turned up against the rump.
    c.press((0, 0.165, -0.42), (0.04, 0.075, 0.038), soft=0.02, rot=Q(X, 0.4))
    c.floor(0.007)
    c.d += 0.0035 * noise(c.p * rows((1, 1.4, 1)), 0.07, 3) * ramp(0.2, 0.32, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 21)
        back = ramp(0.1, 0.85, n[:, 1] - 0.6 * n[:, 2])
        coat.lay(umber, 0.5 * back * ramp(-0.5, 0.6, fine))
        side = ramp(0.4, 0.95, np.abs(n[:, 0])) * ramp(0.48, 0.25, y)
        coat.lay(ginger, 0.5 * side)
        # The nape and the breast glow, the belly is white.
        nape = ramp(0.55, 0.64, y) * ramp(0.02, -0.03, z - 0.45 * (y - 0.55))
        coat.lay(ginger, 0.5 * nape)
        breast = ramp(0.15, 0.7, n[:, 2]) * ramp(0.26, 0.34, y)
        coat.lay(ginger, 0.66 * breast)
        belly = ramp(0.36, 0.3, y) * ramp(0.1, 0.06, a) * ramp(-0.12, -0.05, z)
        coat.lay(cream, 0.94 * belly * ramp(0.17, 0.12, z - 0.4 * ramp(0.32, 0.2, y)))
        leg = ramp(0.36, 0.27, y) * ramp(0.05, 0.08, z) * ramp(0.1, 0.085, a)
        coat.lay(ginger, 0.6 * leg).lay(buff, (0.3 + 0.3 * fine) * leg * ramp(0.2, 0.7, n[:, 2]))
        coat.lay(cream, 0.75 * leg * ramp(0.3, 0.8, -np.sign(x) * n[:, 0]))
        foot = ramp(0.09, 0.062, y) * ramp(0.085, 0.11, a)
        coat.lay(ginger, 0.45 * foot).lay(buff, (0.5 + 0.3 * fine) * foot * ramp(0.3, 0.9, n[:, 1]))
        coat.lay(umber, 0.3 * ramp(0.05, 0.025, y) * ramp(0.2, 0.7, fine))
        scut = np.linalg.norm((p - (0, 0.17, -0.43)) / (1, 1.6, 1), axis=1)
        tail = ramp(0.066, 0.046, scut) * ramp(-0.38, -0.4, z)
        coat.lay(cream, tail).lay(soot, tail * ramp(0.026, 0.014, a))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        # Long guard hairs along the back, a deep ruff on the breast, close velvet on the legs.
        ruff = breast * ramp(0.32, 0.44, y) * ramp(0.72, 0.62, y)
        length = 0.02 + 0.004 * broad + 0.03 * ruff + 0.017 * back + 0.01 * nape
        length = length * tufts(p, 25) + 0.02 * tail
        short = np.maximum(leg, foot)
        length = length * (1 - short) + 0.0075 * short
        length = np.where(y < 0.028, 0.006, length)
        # Down the back, round the thigh, straight down the breast and legs.
        flow = np.stack((x * 0.5, -0.8 + 0 * y, -0.8 * ramp(0.1, -0.04, z)), 1)
        around = np.cross(np.stack((np.sign(x), 0 * x, 0 * x), 1), p - rows((0, 0.2, -0.14)))
        haunch = side * ramp(0.06, -0.04, z)
        flow = flow + unit(around) * (0.7 * haunch)[:, None]
        # The two halves of the ruff meet in a crest.
        flow = flow + rows((-0.7, 0, 0.25)) * (np.sign(x) * ruff * ramp(0.06, 0.02, a))[:, None]
        flow = ruffle(p, flow, 26, 1 - 0.75 * short)
        flow = flow * (1 - foot[:, None]) + rows((0, -0.1, 1)) * foot[:, None]
        flow = flow * (1 - tail[:, None]) + rows((0, 0.9, -0.5)) * tail[:, None]
        return coat.c, length, flow

    keep("SitCoat", c, paint, 12000)


def standing():
    c = Clay((-0.24, -0.02, -0.66), (0.24, 0.84, 0.5), 0.0078)
    # All leg: a deep narrow chest, a tucked belly, an arched loin, long levers behind.
    c.press((0, 0.53, -0.3), (0.094, 0.115, 0.155), soft=0.05, rot=Q(X, 0.3))
    c.press((0, 0.57, -0.24), (0, 0.585, -0.02), 0.092, 0.088, soft=0.07)
    c.press((0, 0.515, 0.12), (0.09, 0.142, 0.2), soft=0.08, rot=Q(X, 0.12))
    c.press((0, 0.495, 0.235), (0.066, 0.1, 0.08), soft=0.05)
    c.press((0, 0.56, 0.17), (0, 0.675, 0.335), 0.097, 0.065, soft=0.08)
    c.press((0.062, 0.51, 0.18), (0.042, 0.12, 0.078), soft=0.028, rot=Q(X, 0.35), both=True)
    c.press((0.072, 0.465, -0.3), (0.054, 0.165, 0.14), soft=0.03, rot=Q(X, -0.5), both=True)
    c.press((0.08, 0.44, -0.27), (0.088, 0.315, -0.18), 0.074, 0.044, soft=0.045, both=True)
    c.press((0.088, 0.31, -0.18), (0.086, 0.2, -0.42), 0.042, 0.021, soft=0.034, both=True)
    c.press((0.086, 0.2, -0.425), (0.086, 0.04, -0.35), 0.023, 0.021, soft=0.014, both=True)
    c.press((0.062, 0.43, 0.2), (0.058, 0.27, 0.185), 0.043, 0.026, soft=0.045, both=True)
    c.press((0.058, 0.27, 0.185), (0.054, 0.04, 0.212), 0.025, 0.018, soft=0.02, both=True)
    for s in (-1, 1):
        c.press((s * 0.086, 0.025, -0.3), (0.026, 0.02, 0.056), soft=0.018)
        toes(c, V((s * 0.086, 0.021, -0.27)), 0, 0.86)
        c.press((s * 0.054, 0.024, 0.228), (0.023, 0.019, 0.033), soft=0.016)
        toes(c, V((s * 0.054, 0.02, 0.238)), 0, 0.7, 0.017)
    c.press((0, 0.59, -0.47), (0.034, 0.05, 0.062), soft=0.02, rot=Q(X, -0.7))
    c.floor(0.006)
    c.d += 0.003 * noise(c.p * rows((1, 1, 0.7)), 0.07, 5) * ramp(0.38, 0.47, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 31)
        back = ramp(0.2, 0.9, n[:, 1]) * ramp(0.5, 0.58, y)
        coat.lay(umber, 0.5 * back * ramp(-0.5, 0.6, fine))
        coat.lay(ginger, 0.55 * ramp(0.4, 0.95, np.abs(n[:, 0])) * ramp(0.6, 0.45, y))
        coat.lay(ginger, 0.6 * ramp(0.2, 0.26, z) * ramp(0.4, 0.48, y))
        under = ramp(-0.15, -0.65, n[:, 1]) * ramp(0.35, 0.4, y) * ramp(0.26, 0.16, z)
        coat.lay(cream, 0.95 * under)
        limb = ramp(0.38, 0.28, y)
        coat.lay(ginger, 0.45 * limb).lay(buff, (0.35 + 0.35 * fine) * limb * ramp(0.2, 0.8, n[:, 2]))
        coat.lay(cream, 0.7 * limb * ramp(0.3, 0.8, -np.sign(x) * n[:, 0]))
        scut = np.linalg.norm((p - (0, 0.6, -0.48)) / (1, 1.2, 1.2), axis=1)
        tail = ramp(0.066, 0.046, scut) * ramp(-0.42, -0.44, z)
        coat.lay(cream, tail).lay(soot, tail * ramp(0.2, 0.5, n[:, 1] - 0.4 * n[:, 2]))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        ruff = ramp(0.2, 0.28, z) * ramp(0.4, 0.5, y)
        length = (0.019 + 0.004 * broad + 0.024 * ruff + 0.014 * back) * tufts(p, 35) + 0.018 * tail
        length = length * (1 - limb) + 0.0075 * limb
        length = np.where(y < 0.026, 0.006, length)
        flow = np.stack((0 * x, -0.32 - 0.6 * limb, -1 + 0.95 * limb), 1)
        flow = ruffle(p, flow, 36, 1 - 0.75 * limb)
        flow = flow * (1 - tail[:, None]) + rows((0, 0.4, -0.9)) * tail[:, None]
        return coat.c, length, flow

    keep("StandCoat", c, paint, 12000)


def sleeping():
    c = Clay((-0.3, -0.02, -0.52), (0.3, 0.46, 0.5), 0.0078)
    # Pressed into its form like a loaf, the chin on the forepaws.
    c.press((0, 0.165, -0.2), (0.14, 0.158, 0.2), soft=0.05)
    c.press((0, 0.21, -0.03), (0.13, 0.168, 0.21), soft=0.09)
    c.press((0, 0.15, 0.14), (0.102, 0.125, 0.13), soft=0.07)
    c.press((0, 0.18, 0.12), (0, 0.15, 0.3), 0.1, 0.068, soft=0.06)
    c.press((0.103, 0.145, -0.155), (0.08, 0.138, 0.178), soft=0.026, rot=Q(X, 0.3), both=True)
    c.press((0.128, 0.09, -0.01), (0.048, 0.066, 0.075), soft=0.03, both=True)
    c.press((0.134, 0.036, -0.2), (0.142, 0.03, 0.05), 0.036, 0.027, soft=0.024, both=True)
    c.press((0.072, 0.12, 0.13), (0.054, 0.05, 0.24), 0.05, 0.03, soft=0.04, both=True)
    c.press((0.054, 0.036, 0.25), (0.042, 0.028, 0.4), 0.028, 0.022, soft=0.018, both=True)
    for s in (-1, 1):
        toes(c, V((s * 0.143, 0.023, 0.075)), s * 0.07, 0.95)
        toes(c, V((s * 0.042, 0.021, 0.412)), 0, 0.72, 0.017)
    c.press((0, 0.12, -0.4), (0.042, 0.055, 0.042), soft=0.02)
    c.floor(0.006)
    c.d += 0.0035 * noise(c.p, 0.075, 7) * ramp(0.1, 0.2, c.p[..., 1])

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 41)
        back = ramp(0.25, 0.9, n[:, 1])
        coat.lay(umber, 0.48 * back * ramp(-0.5, 0.6, fine))
        coat.lay(ginger, 0.55 * ramp(0.35, 0.9, np.abs(n[:, 0])) * ramp(0.28, 0.12, y))
        breast = ramp(0.2, 0.8, n[:, 2]) * ramp(0.1, 0.2, z)
        coat.lay(ginger, 0.6 * breast)
        foot = np.maximum(ramp(0.08, 0.05, y), ramp(0.25, 0.28, z) * ramp(0.1, 0.075, y))
        coat.lay(ginger, 0.6 * foot).lay(buff, 0.6 * foot)
        scut = np.linalg.norm(p - (0, 0.12, -0.41), axis=1)
        tail = ramp(0.07, 0.05, scut) * ramp(-0.36, -0.38, z)
        coat.lay(cream, tail).lay(soot, tail * ramp(0.026, 0.014, a))
        coat.dim(1 + 0.12 * fine + 0.1 * broad)
        length = (0.024 + 0.005 * broad + 0.014 * back) * tufts(p, 45) * (1 - foot) + 0.008 * foot
        flow = ruffle(p, np.stack((x * 1.2, -0.42 + 0 * y, -0.9 + 0 * z), 1), 46, 1 - 0.75 * foot)
        flow = flow * (1 - foot[:, None]) + rows((0, 0, 1)) * foot[:, None]
        return coat.c, length, flow

    keep("SleepCoat", c, paint, 9000)


# In the space of the skull, whose origin is where the neck meets it.
eye_at, eye_turn, eye_size = V((0.0435, 0.0765, 0.094)), Q(Y, 1.12) @ Q(X, -0.06), 0.0325


def skull():
    c = Clay((-0.13, -0.14, -0.15), (0.13, 0.2, 0.36), 0.0043)
    # Long and narrow, with one slightly arched line from the ears to the nose.
    c.press((0, 0.058, 0.002), (0.059, 0.066, 0.092), soft=0.04)
    c.press((0, 0.08, 0.076), (0.051, 0.047, 0.09), soft=0.04, rot=Q(X, 0.1))
    c.press((0, -0.012, -0.03), (0.06, 0.066, 0.072), soft=0.05)
    c.press((0, 0.07, 0.12), (0, 0.034, 0.25), 0.044, 0.0315, soft=0.04)
    c.press((0, 0.014, 0.12), (0, -0.002, 0.24), 0.043, 0.0305, soft=0.035)
    # The cheek is deep but flat.
    c.press((0.0275, 0.0, 0.06), (0.036, 0.074, 0.08), soft=0.04, both=True)
    c.press((0, -0.038, 0.06), (0, -0.034, 0.222), 0.036, 0.018, soft=0.028)
    # Whisker pads, split by the lip.
    c.press((0.017, 0.004, 0.252), (0.0205, 0.0255, 0.036), soft=0.014, rot=Q(Y, -0.12), both=True)
    c.press((0, -0.036, 0.234), (0.016, 0.012, 0.025), soft=0.01)
    c.press((0.042, 0.109, 0.094), (0.017, 0.0095, 0.038), soft=0.022, rot=Q(Y, 0.14), both=True)
    c.press((0.043, 0.042, 0.1), (0.015, 0.0095, 0.036), soft=0.022, rot=Q(Y, 0.16), both=True)
    c.carve(eye_at + V((0.002, 0, 0)), (0.0275, 0.0295, 0.033), soft=0.01, both=True)
    # The lip runs back from the split.
    c.carve((0, 0, 0.297), (0, -0.024, 0.276), 0.0034, 0.0028, soft=0.007)
    for s in (-1, 1):
        lip = [(0.001, -0.021, 0.28), (0.016, -0.0255, 0.262), (0.0265, -0.023, 0.228), (0.033, -0.016, 0.192)]
        for a, b in zip(lip, lip[1:]):
            c.carve((a[0] * s, *a[1:]), (b[0] * s, *b[1:]), 0.0031, 0.0024, soft=0.007)

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat, fine, broad = ticked(p, tawny, 51)
        fine = noise(p, 0.009, 52)
        crown = ramp(0.075, 0.115, y + 0.35 * np.maximum(0, z - 0.12))
        coat.lay(umber, 0.45 * crown * ramp(-0.4, 0.5, fine))
        coat.lay(ginger, 0.5 * ramp(0.02, 0.05, a) * ramp(0.05, 0.0, y))
        # A pale ring round the eye runs out towards the nose, a dark line in front of it.
        eye = np.linalg.norm((np.stack((a, y, z), 1) - rows(eye_at)) / (1.2, 0.94, 1.12), axis=1)
        coat.lay(cream, 0.85 * ramp(0.053, 0.04, eye))
        q = np.clip((z - 0.13) / 0.11, 0, 1)
        dash = bell(y, 0.068 - 0.03 * q, 0.011) * ramp(0.115, 0.14, z) * ramp(0.26, 0.21, z) * ramp(0.014, 0.028, a)
        coat.lay(buff, 0.8 * dash)
        coat.lay(umber, 0.5 * bell(y, 0.044 - 0.024 * q, 0.009) * ramp(0.12, 0.15, z) * ramp(0.25, 0.2, z) * ramp(0.014, 0.028, a))
        coat.lay(soot, ramp(0.0325, 0.0295, eye))
        # Lips, chin and throat are nearly white.
        low = ramp(-0.008, -0.026, y + 0.006 * fine) * ramp(-0.02, 0.05, z)
        coat.lay(cream, 0.92 * low)
        coat.lay(buff, 0.55 * ramp(0.24, 0.275, z) * ramp(0.02, 0.0, y))
        # Only the tip of the nose is bare.
        pad = ramp(0.283, 0.288, z) * ramp(0.014, 0.021, y) * ramp(0.02, 0.013, a) * ramp(0.042, 0.034, y)
        coat.lay(rose, 0.85 * pad)
        lip = ramp(0.006, 0.0025, np.abs(y + 0.0235)) * ramp(0.24, 0.26, z) * ramp(0.022, 0.016, a)
        coat.lay(umber, 0.6 * lip)
        coat.dim(1 + 0.1 * fine + 0.08 * broad)
        flow = np.stack((x * 2.2, 0.35 * (y - 0.03) + 0.05, -0.5 + 0 * z), 1)
        # Velvet on the nose, fuller on the brow, and a beard of soft hair behind the cheek.
        cheek = ramp(0.03, 0.055, a) * ramp(0.05, -0.02, y) * ramp(0.12, 0.02, z)
        length = 0.0042 + 0.006 * ramp(0.17, 0.04, z) + 0.016 * ramp(0.02, -0.07, z) + 0.009 * cheek
        length = length * (1 + (tufts(p, 55) - 1) * ramp(0.16, 0.06, z))
        flow = ruffle(p, flow, 56, 0.55 * ramp(0.2, 0.06, z))
        length = length * (0.3 + 0.7 * ramp(0.035, 0.05, eye))
        length = np.where((z > 0.277) & (y > 0.004), 0.004, length)
        length = np.where(pad > 0.3, 0, length)
        return coat.c, length, flow

    points, faces, normals = c.skin(11000, 1)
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
ear_at, ear_turn = V((0.027, 0.106, -0.018)), Q(Y, 0.5) @ Q(Z, -0.17) @ Q(X, -0.16)
ear_long = 0.5


def ear(s, tall=48, across=25):
    """A long leaf, rolled to a tube at the root and open like a spoon above."""
    front, back, info = [], [], []
    for j in range(tall):
        f = j / (tall - 1)
        wide = (0.0185 + 0.028 * sin(pi * min(1, f * 1.02) ** 0.82) ** 0.9) * (1 - f**7) ** 0.62
        roll = 2.75 - 1.5 * float(ramp(0.02, 0.5, f)) - 0.2 * f
        for i in range(across):
            a = 2 * i / (across - 1) - 1
            t = a * roll
            # The outer edge is fuller than the inner one.
            r = wide * (1.12 if a * s > 0 else 0.92) * 1.45 / max(1.0, sin(min(roll, pi / 2)) + 0.45)
            x = r * sin(t)
            z = -r * (cos(t) - 1) * 0.8 - 0.034 * sin(pi * f) - 0.01 * f * f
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
    coat.lay(soot, (1 - inside) * ramp(0.77, 0.84, f + 0.035 * fine - 0.05 * rim))
    coat.lay(soot, inside * ramp(0.9, 0.96, f + 0.02 * fine))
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
    c = Clay((-0.03, -0.025, 0.24), (0.03, 0.05, 0.33), 0.0015)
    c.press((0, 0.0205, 0.2855), (0.0125, 0.0078, 0.0115), soft=0.006)
    c.press((0, 0.0115, 0.288), (0.0055, 0.007, 0.007), soft=0.007)
    c.carve((0.0058, 0.0175, 0.2975), (0.0118, 0.022, 0.291), 0.0015, 0.0009, soft=0.003, both=True)
    c.carve((0, 0.002, 0.2975), (0, 0.0125, 0.2985), 0.0012, 0.0008, soft=0.003)
    p, faces, n = c.skin(1700, 1)
    coat = Coat(len(p), 0x8C5348).dim(1 + 0.1 * noise(p, 0.004, 71))
    coat.lay(0xD79C8E, 0.4 * ramp(0.2, 0.9, n[:, 1]))
    _coats["Nose"] = (p, faces, coat.c, 0, n, "Lacquer")
    h = Model("Whiskers")
    r = Random(17)
    for s in (-1, 1):
        for j in range(12):
            row, step = j % 3, j // 3
            root = V((s * (0.0245 + 0.0024 * step), 0.011 - 0.008 * row, 0.272 - 0.0125 * step))
            tip = root + V((s * (0.105 + 0.03 * step + 0.02 * r.random()), 0.03 - 0.034 * row + 0.03 * r.random(), -0.015 - 0.02 * step + 0.03 * r.random()))
            mid = root.lerp(tip, 0.5) + V((0, 0.018 + 0.008 * r.random(), 0.014))
            path = [bez(root, root.lerp(mid, 0.7), mid.lerp(tip, 0.45), tip, i / 8) for i in range(9)]
            h.tube(path, [0.0012 * (1 - 0.86 * i / 8) for i in range(9)], 0xE9DFCB if j % 4 else 0x2A1D18, "Lacquer", 4)
    h.finish()
    h = Model("HareEye")
    # Dark brown, and almost all pupil at night.
    iris(h, (0, 0, 0), 0.0382, 0x8A5520, pupil=0.7, depth=1, shine=0.62)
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
