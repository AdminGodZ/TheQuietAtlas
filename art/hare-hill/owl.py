"""A barn owl on the wing. It looks along +Z and spreads its wings along X."""

import numpy as np
from math import cos, pi, sin
from random import Random
from fauna import _coats
from paint import linear
from sculpt import Clay, Coat, flatten, noise, ramp, rows
from studio import Model, V, X, Y, Q, bez, frame

honey = 0xD8A45A
gold = 0xB98142
ash = 0x8E8798
pearl = 0xFBF6EA
ink = 0x2A211D


def plume(h, a, b, c, width, base, tip, bars=0, seed=0, lift=Y, n=12):
    """A cambered feather with a fine shaft, darker bars and a rounded end."""
    r = Random(seed)
    a, b, c = V(a), V(b), V(c)
    pts, faces, tones = [], [], []
    base, tip, dark = (np.array(linear(k)) for k in (base, tip, gold))
    k = 6
    for j in range(n + 1):
        t = j / n
        q = bez(a, a.lerp(b, 0.66), c.lerp(b, 0.66), c, t)
        d = (b - a).lerp(c - b, t).normalized()
        side = lift.cross(d).normalized()
        up = d.cross(side)
        w = width * min(1, 0.32 + 2.6 * t) * max(0.02, 1 - t**7) ** 0.5
        for i in range(k + 1):
            s = 2 * i / k - 1
            # The leading vane is the narrow one.
            u = s * (0.72 if s > 0 else 1.0)
            pts.append(q + side * w * u + up * w * (0.16 - 0.34 * s * s))
            tone = base + (tip - base) * min(1, abs(s) * 0.5 + 0.5 * t)
            if bars:
                tone = tone + (dark - tone) * 0.62 * max(0, sin(t * bars * 2 * pi - 1.1 - 0.7 * abs(s))) ** 3
            shaft = max(0, 1 - abs(s) * k * 0.55)
            tones.append(tuple(np.clip(tone * (1 - 0.3 * shaft) * r.uniform(0.94, 1.05), 0, 1)))
            if i and j:
                e = j * (k + 1) + i
                faces.append((e - k - 2, e - k - 1, e, e - 1))
    h.part("Lacquer", pts, faces, colors=tones, smooth=True)


def body():
    c = Clay((-0.26, -0.24, -0.5), (0.26, 0.26, 0.54), 0.0082)
    c.press((0, 0, -0.06), (0.128, 0.118, 0.27), soft=0.05)
    c.press((0, -0.02, 0.1), (0.128, 0.12, 0.17), soft=0.08)
    c.press((0, 0.012, 0.26), (0.108, 0.1, 0.11), soft=0.08)
    c.press((0, 0.03, 0.34), (0.122, 0.12, 0.088), soft=0.06)
    # Shoulders.
    c.press((0.09, 0.035, 0.06), (0.17, 0.03, 0.06), 0.062, 0.045, soft=0.05, both=True)
    # The face is a heart: two shallow dishes with a raised rim.
    c.carve((0.047, 0.034, 0.452), (0.062, 0.086, 0.046), soft=0.016, rot=Q(Y, 0.3), both=True)
    c.press((0, 0.02, 0.415), (0, -0.035, 0.432), 0.013, 0.011, soft=0.02)
    # Feet folded away under the tail.
    c.press((0.035, -0.1, -0.12), (0.04, -0.118, -0.26), 0.03, 0.013, soft=0.03, both=True)

    def paint(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine, broad = noise(p, 0.017, 81), noise(p, 0.05, 82)
        coat = Coat(len(p), pearl)
        back = ramp(-0.1, 0.35, n[:, 1] + 0.12 * broad) * ramp(0.44, 0.39, z)
        coat.lay(honey, 0.95 * back)
        coat.lay(ash, 0.6 * back * ramp(0.05, 0.6, broad))
        coat.lay(ink, 0.55 * back * ramp(0.62, 0.8, fine))
        # The rim of the heart is drawn in rust.
        d = np.hypot((a - 0.047) / 0.078, (y - 0.036) / 0.098)
        rim = np.exp(-(((d - 1.02) / 0.1) ** 2)) * ramp(0.34, 0.38, z)
        coat.lay(0xA8642F, 0.75 * rim * ramp(0.004, 0.02, a + np.maximum(0, y)))
        coat.lay(0xC98B62, 0.55 * np.exp(-(((a - 0.026) / 0.012) ** 2) - ((y - 0.022) / 0.018) ** 2) * ramp(0.38, 0.4, z))
        coat.lay(gold, 0.5 * ramp(0.55, 0.8, fine) * (1 - back) * ramp(0.32, 0.25, z))
        coat.dim(1 + 0.06 * fine)
        flow = np.stack((x * 0.4, 0 * y - 0.1, -1 + 0 * z), 1)
        face = ramp(0.37, 0.41, z)[:, None]
        away = np.stack((np.sign(x) * (a - 0.047), y - 0.036, -0.1 + 0 * z), 1)
        flow = flow * (1 - face) + away * 6 * face
        length = 0.02 + 0.008 * broad - 0.013 * face[:, 0]
        return coat.c, length, flow

    points, faces, normals = c.skin(6500, 2)
    tones, length, flow = paint(points, normals)
    _coats["OwlCoat"] = (points, faces, tones, length, flatten(flow, normals))
    h = Model("OwlFace")
    for s in (-1, 1):
        at = V((s * 0.05, 0.036, 0.405))
        h.ball(at, (0.021, 0.021, 0.016), 0x0B0708, "Lacquer", n=16, k=10)
        h.ball(at + V((-0.006, 0.008, 0.0145)), (0.0042, 0.0046, 0.002), 0xFFFFFF, "Lacquer", n=8, k=5)
    h.tube(
        [(0, 0.012, 0.428), (0, -0.006, 0.446), (0, -0.03, 0.449), (0, -0.046, 0.438)],
        [0.0095, 0.011, 0.0085, 0.002], 0xE9D3B4, "Lacquer", 8,
    )
    h.finish()


def tail():
    h = Model("OwlTail")
    for i in range(11):
        a = (i - 5) / 5
        tip = V((0.27 * sin(a * 0.52), -0.012 * a * a, -0.3 * cos(a * 0.52)))
        plume(h, (0.02 * a, 0.004 * (5 - abs(i - 5)), 0), tip * 0.5, tip, 0.036, 0xF2E2C4, pearl, 3, 300 + i)
    h.finish()


def wings():
    """The arm carries the secondaries, the hand the primaries. Both are of the right wing."""
    arm, hand = Model("OwlArm"), Model("OwlHand")
    long = 0.46
    for i in range(12):
        f = i / 11
        a = (0.02 + f * (long + 0.02), 0, 0.02)
        plume(arm, a, (a[0] + 0.02, 0.006, -0.17), (a[0] + 0.035 * f, -0.008, -0.33 - 0.03 * f), 0.036, 0xEAD2A4, pearl, 3, i)
    for i in range(10):
        f = i / 9
        turn = 1.42 - 1.36 * f**0.86
        size = 0.4 + 0.33 * sin(pi * (0.16 + 0.66 * f))
        way = V((cos(turn), 0, -sin(turn)))
        a = V((0.01 + 0.07 * f, 0.003 * i, 0.012 + 0.03 * f))
        bend = V((0.03, 0.02, -0.035)) * (1 - f)
        plume(hand, a, a + way * size * 0.55 + bend * 0.2, a + way * size + V((0, 0.03 * f, -0.05 * f)), 0.036, 0xE6CC9C, pearl, 4, 40 + i)
    r = Random(5)
    # Coverts lie over the quills like tiles, each row a little shorter.
    for part, reach, rows_ in ((arm, long, 4), (hand, 0.3, 4)):
        for row in range(rows_):
            count = 15 if part is arm else 9
            for i in range(count):
                f = (i + 0.5 * (row % 2)) / count
                z = 0.03 + 0.022 * row
                size = 0.17 - 0.032 * row
                turn = 1.5 if part is arm else 1.36 - 0.9 * f
                a = V((f * reach, 0.012 + 0.007 * row, z - (0.045 * f if part is hand else 0)))
                way = V((cos(turn), -0.05, -sin(turn)))
                tone = r.choice([honey, honey, 0xC79658, ash, 0xCDB49A])
                plume(part, a, a + way * size * 0.5 + V((0, 0.008, 0)), a + way * size, 0.026, tone, 0xEBC88D, 1.4, 90 + i + 20 * row, n=7)
        for i in range(12):
            f = i / 11
            # Under the wing everything is white.
            a = V((f * reach, -0.012, 0.03 - (0.045 * f if part is hand else 0)))
            turn = 1.5 if part is arm else 1.36 - 0.9 * f
            way = V((cos(turn), 0.03, -sin(turn)))
            plume(part, a, a + way * 0.09, a + way * 0.17, 0.03, pearl, pearl, 0, 200 + i, n=6)
    # The leading edge, softly rounded.
    arm.tube([(0, 0.004, 0.05), (0.16, 0.012, 0.075), (0.32, 0.012, 0.075), (long, 0.006, 0.05)], [0.038, 0.031, 0.027, 0.024], honey, "Lacquer", 10)
    hand.tube([(0, 0.006, 0.05), (0.12, 0.01, 0.038), (0.3, 0.012, -0.01)], [0.024, 0.017, 0.004], 0xE2BE86, "Lacquer", 9)
    arm.finish()
    hand.finish()


def build():
    body()
    tail()
    wings()
