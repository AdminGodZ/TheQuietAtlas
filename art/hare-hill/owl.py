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
umber = 0x8A5F35


def plume(h, a, b, c, width, base, tip, bars=0, seed=0, lift=Y, n=12):
    """A cambered feather with a fine shaft, darker bars and a rounded end. White below."""
    r = Random(seed)
    a, b, c = V(a), V(b), V(c)
    base, tip, dark = (np.array(linear(k)) for k in (base, tip, umber))
    k = 6
    for under in (0, 1):
        pts, faces, tones = [], [], []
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
                pts.append(q + side * w * u + up * (w * (0.16 - 0.34 * s * s) - 0.0035 * under))
                tone = base + (tip - base) * min(1, abs(s) * 0.45 + 0.5 * t * t)
                if bars:
                    tone = tone + (dark - tone) * 0.6 * max(0, sin(t * bars * 2 * pi - 1.1 - 0.7 * abs(s))) ** 3
                if under:
                    tone = np.array(linear(pearl)) * 0.9 + tone * 0.08
                shaft = max(0, 1 - abs(s) * k * 0.55)
                tones.append(tuple(np.clip(tone * (1 - 0.3 * shaft) * r.uniform(0.94, 1.05), 0, 1)))
                if i and j:
                    e = j * (k + 1) + i
                    face = (e - k - 2, e - k - 1, e, e - 1)
                    faces.append(face if under else face[::-1])
        h.part("Lacquer", pts, faces, colors=tones, smooth=True)


def sleeve(h, lead, trail, height, thick, seed, across=84, tiles=30):
    """The arm inside the wing: a smooth wedge under rows of small scalloped feathers.
    lead, trail, height and thick are knots of (x, value)."""
    r = np.random.default_rng(seed)
    around = 72
    x = np.linspace(lead[0][0], lead[-1][0], across)
    front, rear, middle, deep = (np.interp(x, *zip(*k)) for k in (lead, trail, height, thick))
    # Round the corners of the knots a little.
    soft = np.exp(-(np.linspace(-2, 2, 15) ** 2))
    front, rear, middle, deep = (
        np.convolve(np.pad(v, 7, mode="reflect", reflect_type="odd"), soft / soft.sum(), "valid")
        for v in (front, rear, middle, deep)
    )
    turn = np.linspace(0, 2 * pi, around, endpoint=False)
    c = 0.5 + 0.5 * np.cos(turn)
    top = np.sin(turn) >= 0
    foil = 5 * (0.2969 * np.sqrt(c) - 0.126 * c - 0.3516 * c**2 + 0.2843 * c**3 - 0.1036 * c**4)
    X_, C = np.meshgrid(x, c, indexing="ij")
    over = np.broadcast_to(top, X_.shape)
    row = np.floor(C**0.8 * 6.999)
    along = X_ * tiles + 0.5 * (row % 2)
    fx, fc = along % 1 - 0.5, (C**0.8 * 6.999) % 1
    # Each scallop is pale at its rim and stands a little proud of the next.
    rim = np.clip(np.hypot(fx * 1.7, fc) - 0.35, 0, 1)
    pick = r.random((97,))[(np.floor(along) * 13 + row * 29).astype(int) % 97]
    lift = 0.0045 * fc * (1 - (2 * fx) ** 2) * over
    side = np.where(over, 1, -0.55)
    y = middle[:, None] + side * deep[:, None] * foil[None, :] + lift + 0.3 * deep[:, None] * (1 - (2 * C - 1) ** 2)
    z = front[:, None] + (rear - front)[:, None] * C
    points = np.stack((X_, y, z), -1).reshape(-1, 3)
    tone = np.array(linear(honey)) + (np.array(linear(ash)) - np.array(linear(honey))) * (0.75 * (pick > 0.62))[..., None]
    tone = tone + (np.array(linear(0xF0D6A2)) - tone) * (0.75 * rim)[..., None]
    fleck = np.exp(-((fx / 0.12) ** 2) - ((fc - 0.62) / 0.16) ** 2) * (pick % 0.3 > 0.12)
    tone = tone + (np.array(linear(ink)) - tone) * (0.7 * fleck)[..., None]
    tone = np.where(over[..., None], tone, np.array(linear(pearl)))
    faces = []
    for i in range(across - 1):
        for j in range(around):
            k = (j + 1) % around
            faces.append((i * around + j, i * around + k, (i + 1) * around + k, (i + 1) * around + j))
    for i in (0, across - 1):
        ring = [i * around + j for j in range(around)]
        faces.append(tuple(ring if i else ring[::-1]))
    h.part("Lacquer", [V(q) for q in points], faces, colors=[tuple(t) for t in tone.reshape(-1, 3)], smooth=True)


def body():
    c = Clay((-0.26, -0.24, -0.5), (0.26, 0.26, 0.54), 0.0082)
    # Deep in the breast, and slim where the tail begins.
    c.press((0, -0.012, 0.11), (0.137, 0.132, 0.17), soft=0.08)
    c.press((0, -0.002, 0.04), (0, 0.012, -0.36), 0.116, 0.044, soft=0.07)
    c.press((0, 0.012, 0.25), (0.104, 0.098, 0.1), soft=0.08)
    c.press((0, 0.03, 0.34), (0.122, 0.12, 0.088), soft=0.06)
    # Shoulders.
    c.press((0.06, 0.04, 0.07), (0.165, 0.052, 0.062), 0.068, 0.05, soft=0.06, both=True)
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
        coat.lay(0x9A5626, 0.92 * rim * ramp(0.004, 0.02, a + np.maximum(0, y)))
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
        [(0, 0.004, 0.42), (0, -0.012, 0.431), (0, -0.03, 0.432), (0, -0.043, 0.424)],
        [0.007, 0.0085, 0.0065, 0.0015], 0xE9D3B4, "Lacquer", 8,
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
    """The arm carries the secondaries, the hand the primaries. Both are of the right wing.
    Their hind edges run on into each other, so the wing is one broad, blunt sail."""
    arm, hand = Model("OwlArm"), Model("OwlHand")
    long = 0.46
    count = 13
    for i in range(count):
        f = i / (count - 1)
        a = (-0.03 + f * (long + 0.03), 0.001 * i, 0.0)
        reach = 0.31 + 0.07 * f
        plume(arm, a, (a[0] + 0.01 + 0.03 * f, 0.012, -reach * 0.5), (a[0] + 0.02 + 0.075 * f, -0.012, -reach), 0.05, 0xD9AE6C, 0xF0DDB4, 3, i)
    count = 11
    for i in range(count):
        f = i / (count - 1)
        turn = 1.36 - 1.27 * f**0.92
        g = min(1, f / 0.72)
        size = 0.4 + 0.33 * g * g * (3 - 2 * g) - 0.06 * max(0, f - 0.72) / 0.28
        way = V((cos(turn), 0, -sin(turn)))
        a = V((0.0 + 0.09 * f, 0.013 + 0.0025 * i, -0.005 + 0.045 * f))
        bend = V((0.03, 0.02, -0.035)) * (1 - f)
        plume(hand, a, a + way * size * 0.55 + bend * 0.2 + V((0, 0.012, 0)), a + way * size + V((0, 0.03 * f, -0.06 * f)), 0.062, 0xD2A362, 0xEFD9AC, 4, 40 + i, n=16)
    r = Random(5)
    # Two rows of coverts lie over the quills like tiles.
    for row in range(2):
        for i in range(17):
            f = (i + 0.5 * row) / 17
            a = V((-0.03 + f * (long + 0.04), 0.022 + 0.006 * row, -0.045 + 0.03 * row))
            size = 0.185 - 0.05 * row
            way = V((0.09 * f, -0.09, -1)).normalized()
            tone = r.choice([honey, 0xC99B5C, 0xD6A765, 0xA99AA0])
            plume(arm, a, a + way * size * 0.5 + V((0, 0.008, 0)), a + way * size, 0.026, tone, 0xEBCB92, 1.3, 90 + i + 20 * row, n=8)
        for i in range(11):
            f = (i + 0.5 * row) / 11
            turn = 1.45 - 1.24 * f
            way = V((cos(turn), -0.07, -sin(turn)))
            a = V((0.02 + 0.15 * f, 0.012 + 0.005 * row + 0.012 * f, -0.03 + 0.03 * row + 0.02 * f))
            size = (0.2 - 0.055 * row) * (1 + 0.35 * f)
            tone = r.choice([honey, 0xC99B5C, 0xB98B55, 0xA99AA0])
            plume(hand, a, a + way * size * 0.5 + V((0, 0.008, 0)), a + way * size, 0.029, tone, 0xE6C388, 1.3, 140 + i + 20 * row, n=8)
    for part, reach, count in ((arm, long, 14), (hand, 0.2, 9)):
        for i in range(count):
            f = i / (count - 1)
            turn = 1.5 if part is arm else 1.4 - 1.2 * f
            a = V((f * reach, -0.012, -0.02 + (0.02 * f if part is hand else 0)))
            way = V((cos(turn), 0.05, -sin(turn)))
            plume(part, a, a + way * 0.09, a + way * 0.18, 0.03, pearl, pearl, 0, 200 + i, n=6)
    sleeve(
        arm,
        [(-0.1, 0.04), (0, 0.06), (0.16, 0.086), (0.34, 0.088), (0.5, 0.066)],
        [(-0.1, -0.13), (0.5, -0.115)],
        [(-0.1, 0.0), (0.2, 0.004), (0.5, 0.004)],
        [(-0.1, 0.044), (0.2, 0.034), (0.5, 0.026)],
        11,
    )
    sleeve(
        hand,
        [(-0.05, 0.072), (0.04, 0.066), (0.16, 0.042), (0.34, -0.018)],
        [(-0.05, -0.115), (0.1, -0.085), (0.34, -0.034)],
        [(-0.05, 0.004), (0.34, 0.022)],
        [(-0.05, 0.026), (0.16, 0.017), (0.34, 0.003)],
        12,
        across=60,
    )
    arm.finish()
    hand.finish()


def build():
    body()
    tail()
    wings()
