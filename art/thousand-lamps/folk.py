"""The marmots of the monastery: one very old abbot and his novices."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from fauna import groom, iris, whiskers, lip, brush
from sculpt import Clay, Coat, noise, ramp, bell, rows
from paint import linear
from studio import V, Q, X, Y, Z, UP, Model, bez, scale, white
from stuff import cobalt, malachite, maroon, ochre, saffron, shell, vermilion

F, C, W = "Fur", "Lacquer", "Weave"
brown, orange, cream, bark = 0xC48B56, 0xE0A561, 0xF7E8CB, 0x6B4936
eye = (0.258, 0.118, 0.352)


def cloth(h, clay, paint, triangles):
    """A garment: folds are pressed into the finished surface, so they stay sharp."""
    points, faces, normals = clay.skin(triangles, 2)
    tones, push = paint(points, normals)
    points = points + normals * push[:, None]
    h.part(W, points.tolist(), faces, colors=[tuple(t) for t in np.clip(tones, 0, 1).tolist()], smooth=True)


def robe(h, old):
    c = Clay((-0.78, -0.04, -0.72), (0.78, 1.16, 0.78), 0.021)
    c.press((0, 0.33, -0.05), (0.5, 0.42, 0.45))
    c.press((0, 0.4, 0.13), (0.4, 0.36, 0.36), soft=0.12)
    c.press((0, 0.72, -0.02), (0.385, 0.36, 0.33), soft=0.16)
    c.press((0.27, 0.84, 0.0), (0.16, 0.14, 0.17), both=True, soft=0.1)
    c.press((0, 0.06, 0.0), (0.53, 0.12, 0.49), soft=0.1)
    c.floor(0.012)

    def dye(p, n):
        x, y, z = p.T
        a = np.arctan2(x, z)
        r = np.hypot(x, z)
        fine = noise(p, 0.05, 3)
        # The shawl runs from the right hip over the left shoulder and hangs down the back.
        hem = 0.85 * x + (y - 0.44) + 0.05 * np.sin(2.3 * a + 0.4)
        over = ramp(-0.012, 0.012, hem) * ramp(1.03, 1.0, y)
        bare = (1 - over) * ramp(0.35, 0.375, y - 0.03 * np.cos(a))
        coat = Coat(len(p), 0xA8262A)
        # Pleats fall from the belt, deeper towards the floor.
        pleat = np.sin(15 * a + 2.2 * noise(p, 0.4, 7)) * ramp(0.4, 0.08, y)
        drape = np.sin(26 * hem + 3.0 * noise(p, 0.33, 9) + 1.2 * a) * over
        coat.lay(0x6A131B, 0.75 * ramp(0.1, -0.9, pleat) * (1 - over))
        coat.lay(0xF39A22, bare).lay(0xFFC64A, bare * bell(np.mod(x + 0.6 * y, 0.13), 0.065, 0.02))
        coat.lay(0x8E1B22, over).lay(0xC8352C, over * 0.6 * ramp(0.0, 0.95, drape))
        coat.lay(0x5A1019, over * 0.7 * ramp(-0.2, -0.95, drape))
        # Seams of the patches it is sewn from.
        seam = np.maximum(bell(np.mod(a * 0.42 + 0.1, 0.36), 0.18, 0.006), bell(np.mod(y + 0.1 * x, 0.23), 0.11, 0.006))
        coat.lay(0x4A0D14, 0.4 * seam * (1 - bare) * over)
        coat.lay(0xF0B04C, bell(hem, 0.03, 0.011) * over)
        coat.lay(0xF0B04C, bell(y, 0.05, 0.016) * (1 - over))
        belt = bell(y - 0.03 * np.cos(a), 0.36, 0.026) * (1 - over)
        coat.lay(0xF2A62B, belt)
        coat.dim(1 + 0.09 * fine)
        if old:
            coat.lay(0xD9A58A, 0.07 + 0.07 * ramp(0, 0.6, noise(p, 0.12, 11)))
        push = 0.024 * pleat * ramp(0.02, 0.2, r) + over * 0.026 + 0.012 * drape + 0.02 * belt - 0.012 * bare
        return coat.c, push

    cloth(h, c, dye, 15000 if old else 9000)
    # Toes under the hem.
    for s in (-1, 1):
        o = V((s * 0.21, 0.052, 0.42))
        h.ball(o, (0.13, 0.066, 0.2), bark, F, Q(Y, s * 0.22), 18, 9)
        for k in range(4):
            u = (k - 1.5) * 0.055
            t = o + V((u + s * 0.035, -0.012, 0.17 - 0.012 * abs(k - 1.5)))
            h.ball(t, (0.036, 0.036, 0.062), 0x5A3D2D, F, Q(Y, u * 2), 10, 6)
            h.tube([t + Z * 0.04, t + V((0, 0.002, 0.066)), t + V((0, -0.014, 0.084))], [0.012, 0.009, 0.002], 0x1E1512, C, 6)


def head(name, parent, old):
    h = Model(name, (0, 1.07, 0.04), parent=parent)
    c = Clay((-0.64, -0.5, -0.62), (0.64, 0.58, 0.84), 0.0165)
    c.press((0, 0.08, -0.05), (0.45, 0.37, 0.44))
    c.press((0, 0.23, 0.08), (0.36, 0.2, 0.35), soft=0.13)
    c.press((0.245, -0.11, 0.15), (0.235, 0.235, 0.27), both=True, soft=0.11)
    c.press((0, -0.07, 0.42), (0.23, 0.19, 0.24), soft=0.1)
    c.press((0.093, -0.118, 0.545), (0.122, 0.108, 0.115), both=True, soft=0.045)
    c.press((0, 0.06, 0.4), (0.13, 0.125, 0.25), soft=0.08)
    c.press((0, -0.235, 0.42), (0.125, 0.075, 0.135), soft=0.06)
    # The brow is lifted in the middle, which makes every face a friendly one.
    c.press((0.205, 0.246, 0.27), (0.12, 0.05, 0.11), both=True, rot=Q(Z, -0.22), soft=0.07)
    c.press((0, -0.3, -0.02), (0.34, 0.22, 0.32), soft=0.14)
    c.carve(eye, (0.084, 0.084, 0.086), both=True, soft=0.022)
    c.carve((0, -0.2, 0.62), (0, -0.1, 0.665), 0.007, 0.004, soft=0.01)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine = noise(p, 0.02, 41)
        orbit = np.linalg.norm(np.stack((a, y, z), 1) - eye, axis=1)
        coat = Coat(len(p), brown).lay(orange, 0.85 * ramp(0.09, 0.3, a) * ramp(0.12, -0.16, y))
        cap = ramp(0.16, 0.3, y + 0.05 * fine + 0.16 * (a - 0.24) - 0.05 + 0.12 * (z > 0.2) * z)
        coat.lay(bark, 0.88 * cap)
        coat.lay(bark, 0.9 * ramp(0.12, 0.05, a) * ramp(0.02, 0.1, y) * ramp(0.62, 0.3, z))
        coat.lay(cream, ramp(0.36, 0.52, z + 0.02 * fine) * ramp(0.05, -0.05, y))
        coat.lay(0xF3E2C0, 0.7 * bell(y, 0.02, 0.05) * ramp(0.4, 0.5, z) * ramp(0.02, 0.1, a))
        coat.lay(0x2A1B17, ramp(0.125, 0.088, orbit))
        coat.lay(0xE0B27A, 0.6 * bell(orbit, 0.15, 0.022))
        coat.lay(0xF0CB95, 0.8 * ramp(0.075, 0.03, np.hypot((a - 0.17) * 0.8, y - 0.262)) * (z > 0.1))
        if old:
            grey = 0.36 + 0.4 * ramp(0.0, 0.5, z) + 0.16 * noise(p, 0.09, 45)
            coat.lay(0xCFC4B6, grey * ramp(0.09, 0.14, orbit))
            coat.lay(0xF6F0E4, 0.85 * ramp(0.33, 0.5, z) * ramp(0.09, -0.02, y))
        coat.dim(1 + 0.15 * fine)
        length = 0.046 + 0.05 * ramp(0.12, 0.36, a) * ramp(0.4, 0.0, z) + 0.03 * ramp(0.1, -0.3, z)
        length = length * (1 - 0.74 * ramp(0.32, 0.55, z)) * ramp(0.082, 0.135, orbit)
        flow = np.stack((x * 1.5 + 0.0, y - 0.12 - 0.35 * ramp(0.0, 0.3, a), -0.62 + 0.0 * z), 1)
        return coat.c, length * (1.25 if old else 1), flow

    surface = groom(h, c, mask, 12000 if old else 9000)
    # The nose: broad, black, a little damp.
    pad = Clay((-0.14, -0.13, 0.54), (0.14, 0.12, 0.76), 0.0055)
    pad.press((0, 0.012, 0.632), (0.094, 0.06, 0.056))
    pad.press((0.044, -0.008, 0.636), (0.044, 0.04, 0.046), both=True, soft=0.02)
    pad.carve((0.046, -0.012, 0.684), (0.02, 0.012, 0.022), both=True, rot=Q(Z, 0.4), soft=0.008)
    pad.carve((0, -0.07, 0.68), (0, -0.01, 0.692), 0.004, 0.002, soft=0.006)
    p, faces, n = pad.skin(2600)
    tone = Coat(len(p), 0x15100F).lay(0x4E3A36, 0.8 * ramp(0.2, 0.95, n[:, 1])).dim(1 + 0.15 * noise(p, 0.01))
    h.part(C, p.tolist(), faces, colors=[tuple(t) for t in tone.c.tolist()], smooth=True)
    lip(h, surface, -0.06, -0.172, 0.0085, 0x2A1916)
    # Two long front teeth, never quite hidden.
    for s in (-1, 1):
        h.box((s * 0.023, -0.222, 0.592), (0.041, 0.085, 0.02), 0xF5E3B4 if not old else 0xE9CC8E, C, 0.008, Q(X, 0.14) @ Q(Z, s * 0.03))
    whiskers(h, (0.12, -0.115, 0.6), 0.34, 0xF4E9D4 if old else 0x3B2A22, count=9)
    for s in (-1, 1):
        tag = "L" if s < 0 else "R"
        lens = Model(name + "Iris" + tag, (s * eye[0], eye[1], eye[2]), Q(Y, s * 0.62) @ Q(X, -0.08), h.root)
        iris(lens, (0, 0, 0), 0.0382, 0x4A2A18, depth=1, pupil=0.66)
        lens.finish()
        ear = Model(name + "Ear" + tag, (s * 0.37, 0.245, -0.1), parent=h.root)
        e = Clay((-0.2, -0.12, -0.14), (0.2, 0.22, 0.14), 0.0085)
        e.press((s * 0.045, 0.055, 0), (0.105, 0.115, 0.05), rot=Q(Z, -s * 0.5))
        e.carve((s * 0.055, 0.06, 0.045), (0.066, 0.075, 0.042), rot=Q(Z, -s * 0.5), soft=0.014)

        def lining(p, n):
            x, y, z = p.T
            coat = Coat(len(p), 0xB88C6E if old else 0x9A633A).lay(0xD79A80, 0.8 * ramp(0.02, 0.05, z) * ramp(0.09, 0.04, np.abs(x - s * 0.05)))
            return coat.c, 0.03 + 0.012 * ramp(0.0, 0.04, z), np.stack((x, y + 0.05, z * 0.4), 1)

        groom(ear, e, lining, 1500 if old else 800)
        ear.finish()
    if old:
        beard(h, surface)
        crest(h)
    h.finish()


def tuft(h, root, tip, bend, w, colour, n=6, sides=4):
    """One lock of long hair."""
    a, b = V(root), V(tip)
    path = [bez(a, a.lerp(b, 0.35) + V(bend), a.lerp(b, 0.8) + V(bend) * 0.6, b, i / n) for i in range(n + 1)]
    h.tube(path, [w * (1 - (i / n) ** 2.2) + 0.0012 for i in range(n + 1)], colour, W, sides)


def beard(h, surface):
    r = Random(77)
    # Brows as long as a winter up here.
    for s in (-1, 1):
        for i in range(110):
            u = r.random()
            root = V((s * (0.14 + 0.2 * u), 0.292 - 0.03 * u, 0.375 - 0.13 * u * u))
            # They rise first, and only hang down beside the eye, never in front of it.
            tip = root + V((s * (0.1 + 0.27 * u + 0.05 * r.random()), 0.05 - 0.3 * u * u * r.uniform(0.5, 1.1), 0.09 - 0.05 * u + 0.03 * r.random()))
            tuft(h, root, tip, (s * 0.03, 0.1, 0.04), 0.0052, scale(0xF7F2E8, r.uniform(0.82, 1.05)), sides=3)
        for i in range(150):
            u = r.random() ** 0.8
            root = V((s * (0.035 + 0.24 * u), -0.222 - 0.03 * u + r.uniform(-0.02, 0.015), 0.5 - 0.24 * u))
            tip = root + V((s * (0.02 + 0.1 * u), -0.2 - 0.2 * r.random(), 0.1 - 0.02 * u))
            tuft(h, root, tip, (s * 0.02, -0.02, 0.06), 0.0062, scale(0xF4EEE2, r.uniform(0.78, 1.05)), sides=3)


def crest(h):
    """The yellow hat with its crest of wool."""
    r = Random(31)
    c = Clay((-0.55, 0.1, -0.62), (0.55, 0.72, 0.5), 0.016)
    c.press((0, 0.3, -0.06), (0.4, 0.2, 0.4))
    c.press((0, 0.28, -0.3), (0.36, 0.2, 0.2), soft=0.1)
    c.floor(0.27, 0.02)

    def dye(p, n):
        x, y, z = p.T
        coat = Coat(len(p), 0xF2A916).lay(0xC87A10, 0.7 * ramp(0.34, 0.28, y)).dim(1 + 0.12 * noise(p, 0.03, 5))
        coat.lay(0xFFD35A, 0.6 * bell(y, 0.31, 0.01))
        return coat.c, 0.006 * np.sin(60 * y)

    cloth(h, c, dye, 3600)
    for row in range(15):
        off = (row - 7) * 0.0125
        for i in range(44):
            t = i / 43
            a = 0.12 + t * 2.75
            thick = 0.25 + 0.75 * sin(min(pi, a + 0.12)) ** 0.7
            base = V((off * 2.0 * thick, 0.33 + 0.16 * sin(a), 0.33 * cos(a) - 0.05))
            out = V((off * 1.4 * thick, 0.35 + sin(a), 1.02 * cos(a) + 0.35)).normalized()
            reach = (0.13 + 0.24 * sin(a * 0.9)) * (1 - 0.35 * abs(row - 7) / 7) * r.uniform(0.94, 1.05)
            tip = base + out * reach + V((0, 0, 0.05))
            tuft(h, base, tip, (0, 0.01, -0.02), 0.0125, scale((0xFFC021, 0xF4A313, 0xFFD24C)[(i + row) % 3], r.uniform(0.82, 1.08)), 3)


def arm(name, parent, s, old):
    """Bare to the shoulder. It bends in front of the chest."""
    h = Model(name, (s * 0.36, 0.86, 0.05), parent=parent)
    c = Clay((-0.3, -0.46, -0.2), (0.3, 0.16, 0.58), 0.0125)
    c.press((0, 0, 0), (s * 0.06, -0.22, 0.06), 0.125, 0.098, soft=0.05)
    c.press((s * 0.06, -0.22, 0.06), (0, -0.2, 0.34), 0.098, 0.074, soft=0.05)
    c.press((-s * 0.01, -0.195, 0.39), (0.078, 0.062, 0.09), soft=0.05)

    def coat(p, n):
        x, y, z = p.T
        tint = Coat(len(p), 0xB09078 if old else brown).lay(0x6B452E, ramp(0.2, 0.38, z)).lay(orange if not old else 0xD8CBB8, 0.5 * ramp(0.02, 0.14, z) * ramp(-0.1, -0.25, y))
        return tint.dim(1 + 0.15 * noise(p, 0.02, 9)).c, 0.045 * ramp(0.44, 0.28, z) + 0.008, np.stack((x * 0.3, -0.5 - 0 * y, 0.7 + 0 * z), 1)

    groom(h, c, coat, 3000 if old else 1500)
    for k in range(4):
        u = (k - 1.5) * 0.036
        p = V((u - s * 0.01, -0.215, 0.455))
        h.tube([p, p + V((0, -0.012, 0.045)), p + V((0, -0.05, 0.062))], [0.024, 0.022, 0.016], 0x6B452E, F, 8)
        h.tube([p + V((0, -0.044, 0.062)), p + V((0, -0.06, 0.064)), p + V((0, -0.07, 0.056))], [0.0095, 0.007, 0.0015], 0x1A1210, C, 6)
    h.tube([(-s * 0.075, -0.2, 0.39), (-s * 0.09, -0.225, 0.43), (-s * 0.07, -0.25, 0.455)], [0.024, 0.02, 0.012], 0x6B452E, F, 8)
    h.finish()


def marmot(name, old):
    h = Model(name)
    robe(h, old)
    # The short tail comes out under the hem at the back.
    brushed = [(0, 0.09, -0.4), (0.03, 0.08, -0.56), (0.1, 0.09, -0.72), (0.2, 0.12, -0.82)]
    tail = Model(name + "Tail", parent=h.root)
    brush(tail, brushed, [0.06, 0.085, 0.09, 0.05], lambda p, t: Coat(len(p), bark if not old else 0x8D7B6C).dim(1 + 0.2 * noise(p, 0.03)).c, 0.09, 14)
    tail.finish()
    if old:
        beads(h)
    head(name + "Head", h.root, old)
    for s in (-1, 1):
        arm(name + "Arm" + ("L" if s < 0 else "R"), h.root, s, old)
    h.finish()


def beads(h):
    """A rosary of sandalwood with a few turquoises."""
    n = 40
    for i in range(n):
        a = tau * i / n
        drop = 0.5 - 0.5 * cos(a)
        p = V((0.3 * sin(a) * (1 - 0.25 * drop), 0.95 - 0.36 * drop, 0.02 + 0.44 * drop + 0.03 * sin(pi * drop)))
        big = i % 10 == 0
        h.ball(p, (0.03 if big else 0.022,) * 3, 0x2F9C93 if big else 0x7A3D22, "Eyes", n=9, k=6)


def tools():
    # Butter jug: a copper pot with a long spout.
    h = Model("Jug")
    h.turn("Bell", (0, 0, 0), [(0.09, 0), (0.15, 0.03), (0.175, 0.1), (0.16, 0.18), (0.1, 0.24), (0.085, 0.28), (0.11, 0.32), (0.1, 0.325), (0.07, 0.28)], white, UP, 26)
    h.tube([(0, 0.1, 0.14), (0, 0.16, 0.25), (0, 0.27, 0.31), (0, 0.3, 0.37)], [0.034, 0.026, 0.02, 0.017], white, "Bell", 9)
    h.tube([(0, 0.29, -0.09), (0, 0.27, -0.2), (0, 0.14, -0.22), (0, 0.07, -0.15)], 0.015, white, "Bell", 7)
    for y, r in ((0.05, 0.163), (0.225, 0.122)):
        h.pipe((0, y, 0), r, 0.008, white, "Gilt", UP, 26, k=5)
    h.finish()
    # A mouth wide open, for the one who should have gone to bed.
    h = Model("Yawn")
    h.ball((0, 0, 0), (0.062, 0.08, 0.03), 0x5A1F1C, C, n=18, k=12)
    h.ball((0, -0.034, 0.018), (0.04, 0.032, 0.016), 0xD9737A, C, n=14, k=8)
    h.finish()
    # A load for the long stairs: rolled blankets, a sack of flour and a kettle on a frame of willow.
    h = Model("Bundle")
    for s in (-1, 1):
        h.tube([(s * 0.2, 0.0, 0.03), (s * 0.21, 0.42, 0.02), (s * 0.17, 0.86, -0.03)], 0.02, 0x8A5C36, "Plank", 7)
        # Straps over both shoulders.
        h.tube([(s * 0.17, 0.62, 0.02), (s * 0.2, 0.72, 0.2), (s * 0.24, 0.62, 0.42), (s * 0.25, 0.4, 0.36), (s * 0.2, 0.18, 0.05)], 0.02, 0x6B3524, W, 7)
    for y in (0.06, 0.4, 0.74):
        h.tube([(-0.23, y, 0.02), (0.23, y, 0.02)], 0.016, 0x8A5C36, "Plank", 7)
    h.ball((0, 0.27, -0.19), (0.29, 0.27, 0.2), 0xD9C49A, W, n=22, k=14)
    for y, c, r, l in ((0.6, 0xB5342A, 0.13, 0.34), (0.82, 0x2C4C9A, 0.115, 0.3)):
        h.tube([(-l, y, -0.17), (-l * 0.98, y, -0.17), (l * 0.98, y, -0.17), (l, y, -0.17)], [r * 0.86, r, r, r * 0.86], c, W, 16)
        for s in (-1, 1):
            h.pipe((s * l * 0.55, y, -0.17), r + 0.006, 0.012, 0xE8C9A0, W, Q(Y, pi / 2), 18, k=5)
            h.pipe((s * l, y, -0.17), r * 0.5, 0.02, scale(c, 1.5), W, Q(Y, pi / 2), 16, k=5)
    for x in (-0.13, 0.13):
        h.tube([(x, 0.02, -0.02), (x * 1.1, 0.1, -0.36), (x * 1.1, 0.36, -0.41), (x, 0.6, -0.32), (x, 0.84, -0.3), (x, 0.96, -0.16), (x, 0.8, 0.0)], 0.011, 0xE8C9A0, W, 5)
    h.turn("Bell", (0.33, 0.24, -0.16), [(0.03, 0), (0.08, 0.015), (0.1, 0.07), (0.09, 0.12), (0.06, 0.15), (0.02, 0.165)], white, UP, 18)
    h.finish()
    h = Model("Broom")
    h.tube([(0, 1.05, 0), (0, 0.5, 0.01), (0, 0.3, 0)], 0.018, 0x8A5C36, "Plank", 7)
    r = Random(5)
    for i in range(70):
        a, q = r.uniform(0, tau), r.random() ** 0.5
        d = V((cos(a) * q, 0, sin(a) * q))
        h.tube([V((0, 0.42, 0)) + d * 0.03, V((0, 0.24, 0)) + d * 0.05, V((0, 0.0, 0)) + d * 0.15 + Y * r.uniform(0, 0.05)], [0.006, 0.006, 0.003], scale(0xC99A55, r.uniform(0.7, 1.15)), "Weave", 4)
    for y in (0.37, 0.32):
        h.pipe((0, y, 0), 0.038, 0.011, vermilion, W, UP, 14, k=5)
    h.finish()


def yak():
    """Shaggy to the ankles, with the tea bricks still on his back."""
    h = Model("Yak")
    c = Clay((-0.62, 0.0, -1.25), (0.62, 1.86, 1.0), 0.0235)
    c.press((0, 0.98, -0.62), (0, 1.02, 0.34), 0.42, 0.44)
    c.press((0, 1.32, 0.34), (0.26, 0.34, 0.42), soft=0.24)
    c.press((0, 1.12, -0.72), (0.36, 0.3, 0.34), soft=0.16)
    c.press((0, 1.16, 0.6), (0, 1.0, 0.92), 0.3, 0.2, soft=0.16)
    c.press((0.26, 0.55, 0.36), (0.27, 0.1, 0.38), 0.15, 0.085, both=True, soft=0.08)
    c.press((0.26, 0.55, -0.74), (0.27, 0.1, -0.76), 0.16, 0.085, both=True, soft=0.08)
    c.press((0, 0.62, -0.14), (0.4, 0.26, 0.86), soft=0.1)

    def hide(p, n):
        x, y, z = p.T
        fine = noise(p, 0.05, 61)
        coat = Coat(len(p), 0x64412E).lay(0x36221A, 0.8 * ramp(0.95, 0.35, y + 0.1 * fine))
        coat.lay(0xA57247, 0.75 * ramp(1.2, 1.6, y + 0.12 * fine)).lay(0x6B432B, 0.4 * ramp(0.2, 0.75, z) * ramp(0.8, 1.2, y))
        coat.lay(0xCDB9A0, 0.5 * ramp(0.24, 0.1, y))
        coat.dim(1 + 0.24 * fine + 0.14 * noise(p, 0.17, 62))
        long = 0.06 + 0.1 * ramp(1.15, 0.8, y) * ramp(0.16, 0.32, y)
        under = ramp(0.3, 0.8, y)
        flow = np.stack((x * 0.5 * under, -1.0 + 0 * y, -0.25 + 0.0 * z), 1)
        return coat.c, long, flow

    groom(h, c, hide, 11000)
    r = Random(17)
    # The skirt: locks as long as an arm along the belly, in three layers.
    for s in (-1, 1):
        for row in range(3):
            for i in range(210):
                z = -1.02 + 1.5 * (i + 0.33 * row) / 209 + r.uniform(-0.02, 0.02)
                y = 0.88 - 0.13 * row + r.uniform(-0.05, 0.05)
                root = V((s * (0.415 - 0.03 * row), y, z))
                tip = V((s * (0.41 + 0.02 * row + r.uniform(-0.02, 0.03)), 0.42 - 0.12 * row + r.uniform(-0.05, 0.07), z - 0.05 + r.uniform(-0.04, 0.04)))
                tuft(h, root, tip, (s * r.uniform(0.03, 0.08), 0.02, r.uniform(-0.03, 0.03)), 0.0066, scale((0x7A5240, 0x64412E, 0x8E6650)[(i + row) % 3], r.uniform(0.75, 1.25)), 5, 3)
    for s in (-1, 1):
        for z in (0.38, -0.76):
            h.turn(F, (s * 0.27, 0, z), [(0.1, 0.0), (0.098, 0.05), (0.08, 0.11)], 0x17100F, UP, 14)
            h.box((s * 0.27, 0.035, z + 0.09), (0.012, 0.07, 0.03), 0x060405, F, 0)
    tail = Model("YakTail", (0, 1.15, -1.02), parent=h.root)
    brush(tail, [(0, 0, 0), (0, -0.12, -0.12), (0.02, -0.42, -0.15), (0.03, -0.72, -0.1)], [0.05, 0.07, 0.13, 0.05], lambda p, t: Coat(len(p), 0x4A3024).dim(1 + 0.25 * noise(p, 0.05)).lay(0x6E4B36, 0.4 * ramp(0.6, 1, t)).c, 0.15, 14)
    tail.finish()
    # Saddle cloth, laid over the back in stripes.
    rows_, cols = 34, 88
    pts, faces, tones = [], [], []
    stripe = (0x8E1D22, 0xF3EBDA, 0x8E1D22, 0x23489C, 0xF2A72C, 0x23489C, 0x8E1D22, 0x1F7C68, 0x8E1D22, 0xF3EBDA, 0x8E1D22)
    for layer in (0, 1):
        for j in range(rows_):
            z = -0.72 + 0.86 * j / (rows_ - 1)
            for i in range(cols):
                a = pi * (i / (cols - 1) - 0.5) * 1.28
                rx, ry = 0.505 + 0.02 * layer, 0.5 + 0.02 * layer
                y = 1.02 + ry * cos(a) + 0.09 * ramp(-0.4, 0.2, np.array(z)) * cos(a)
                wave = 0.012 * sin(9 * z + 3 * a) * abs(sin(a))
                pts.append((rx * sin(a) + wave * (1 if a > 0 else -1), float(y), z + 0.012 * sin(6 * a)))
                band = stripe[int(i / cols * len(stripe))] if 4 < j < rows_ - 5 else (0xF2A72C if j in (3, 4, rows_ - 5, rows_ - 4) else 0x6E1319)
                if band == 0x8E1D22 and (i % 8 + j) % 8 < 2:
                    band = 0xB9322C
                tones.append(scale(band, r.uniform(0.88, 1.08)))
        base = layer * rows_ * cols
        for j in range(rows_ - 1):
            for i in range(cols - 1):
                p, q = base + j * cols + i, base + (j + 1) * cols + i
                faces.append((p, q, q + 1, p + 1) if layer else (p, p + 1, q + 1, q))
    h.part(W, pts, faces, colors=tones, smooth=True)
    for s in (-1, 1):
        for i in range(26):
            z = -0.71 + 0.84 * i / 25
            root = V((s * 0.475, 0.83, z))
            h.tube([root, root + V((s * 0.02, -0.06, 0)), root + V((s * 0.012, -0.13, 0.01))], [0.012, 0.015, 0.006], (0xB9322C, 0xF2A72C, 0x23489C)[i % 3], W, 5)
    # A pack of blankets and a bundle of juniper on top.
    for k, (z, w, colour) in enumerate(((-0.52, 0.16, 0x2B7E72), (-0.2, 0.17, 0xC4452C), (0.06, 0.145, 0xD98B2B))):
        o = V((0, 1.66 + 0.01 * k, z))
        h.turn(W, o - X * 0.42, [(0.02, 0), (w * 0.9, 0.006), (w, 0.03), (w * 0.985, 0.42), (w, 0.81), (w * 0.9, 0.834), (0.02, 0.84)], colour, Q(Y, pi / 2), 18)
        for x in (-0.2, 0.2):
            h.pipe(o + X * x, w + 0.005, 0.014, 0x4B3023, W, Q(Y, pi / 2), 20, k=5)
        for x in (-0.41, 0.41):
            for q in range(3):
                h.pipe(o + X * x * 1.02, w * (0.25 + 0.25 * q), 0.007, scale(colour, 0.5), W, Q(Y, pi / 2), 14, k=4)
    head_ = Model("YakHead", (0, 1.06, 0.86), parent=h.root)
    c = Clay((-0.42, -0.62, -0.3), (0.42, 0.42, 0.72), 0.0155)
    c.press((0, 0.02, 0.06), (0.215, 0.23, 0.24))
    c.press((0, 0.0, 0.14), (0, -0.3, 0.38), 0.185, 0.14, soft=0.08)
    c.press((0, -0.33, 0.42), (0.158, 0.118, 0.13), soft=0.05)
    c.press((0, 0.12, 0.13), (0.23, 0.09, 0.1), soft=0.06)
    c.press((0.17, 0.045, 0.24), (0.06, 0.052, 0.07), both=True, soft=0.05)
    c.press((0, -0.41, 0.36), (0.11, 0.06, 0.11), soft=0.05)
    c.press((0, 0.0, -0.1), (0.23, 0.25, 0.25), soft=0.1)
    c.carve((0.188, 0.0, 0.258), (0.052, 0.05, 0.055), both=True, soft=0.014)
    c.carve((0.085, -0.3, 0.53), (0.036, 0.03, 0.04), both=True, rot=Q(Z, 0.5), soft=0.014)

    def face(p, n):
        x, y, z = p.T
        a = np.abs(x)
        fine = noise(p, 0.03, 71)
        coat = Coat(len(p), 0x5F3F2D).lay(0x9A6A45, 0.6 * ramp(0.05, 0.25, y))
        snout = ramp(-0.17, -0.3, y - 0.3 * z + 0.12)
        coat.lay(0xDCCDBB, 0.92 * snout).lay(0x3B2B2A, ramp(0.055, 0.035, np.hypot(a - 0.085, y + 0.3)) * (z > 0.45))
        coat.lay(0x5B4742, 0.75 * ramp(0.1, 0.05, a) * ramp(0.49, 0.53, z) * bell(y, -0.31, 0.06))
        near = np.linalg.norm(np.stack((a - 0.188, y, z - 0.27), 1), axis=1)
        coat.lay(0xC79A6E, 0.75 * bell(near, 0.1, 0.022)).lay(0x150D0C, ramp(0.08, 0.06, near))
        coat.dim(1 + 0.2 * fine)
        length = 0.05 * ramp(-0.36, -0.1, y) + 0.09 * ramp(0.12, 0.26, y) * ramp(0.2, 0.05, z) + 0.004
        length = length * ramp(0.055, 0.1, np.linalg.norm(np.stack((a - 0.188, y, z - 0.258), 1), axis=1))
        return coat.c, length, np.stack((x * 1.2, -0.8 + 0 * y, 0.25 + 0 * z), 1)

    surface = groom(head_, c, face, 6400)
    lip(head_, surface, -0.345, -0.38, 0.0052, 0x33211F)
    for s in (-1, 1):
        # Horns sweep out, forward and up.
        path = [(s * 0.17, 0.17, 0.05), (s * 0.34, 0.19, 0.06), (s * 0.52, 0.26, 0.11), (s * 0.6, 0.42, 0.16), (s * 0.55, 0.6, 0.12), (s * 0.49, 0.69, 0.05)]
        fine_path, radii, colours = [], [], []
        steps = 44
        for i in range(steps):
            t = i / (steps - 1) * (len(path) - 1)
            j = min(int(t), len(path) - 2)
            f = t - j
            a = V(path[max(j - 1, 0)]), V(path[j]), V(path[j + 1]), V(path[min(j + 2, len(path) - 1)])
            fine_path.append(0.5 * (2 * a[1] + (a[2] - a[0]) * f + (2 * a[0] - 5 * a[1] + 4 * a[2] - a[3]) * f * f + (3 * a[1] - a[0] - 3 * a[2] + a[3]) * f ** 3))
            u = i / (steps - 1)
            radii.append((0.07 * (1 - u) ** 0.72 + 0.004) * (1 + 0.03 * sin(i * 1.9) * (1 - u) ** 2))
        for i, j, c in ((0, 13, 0xB3A08A), (12, 24, 0xA08D79), (23, 33, 0x6A5A50), (32, 44, 0x2C2422)):
            head_.tube(fine_path[i:j], radii[i:j], c, C, 14)
        # Ears hang below the horns, each with a red woollen tassel.
        ear = [(s * 0.2, 0.08, 0.02), (s * 0.31, 0.03, 0.03), (s * 0.42, -0.05, 0.05)]
        head_.tube(ear, [0.035, 0.055, 0.012], 0x3A251B, F, 9)
        o = V((s * 0.35, -0.01, 0.05))
        head_.ball(o, (0.034, 0.034, 0.034), 0xF2A72C, W, n=10, k=6)
        for i in range(12):
            a = tau * i / 12
            tuft(head_, o, o + V((0.03 * cos(a), -0.17, 0.03 * sin(a))), (0.02 * cos(a), 0, 0.02 * sin(a)), 0.012, scale(0xD3271F, r.uniform(0.8, 1.15)), 4)
        lens = Model("YakIris" + ("L" if s < 0 else "R"), (s * 0.188, 0.0, 0.262), Q(Y, s * 1.0), head_.root)
        iris(lens, (0, 0, 0), 0.0382, 0x3E2216, depth=1, pupil=0.72, shape=(1.25, 0.8))
        lens.finish()
    # Fringe over the forehead, a red band and a brass bell.
    for i in range(130):
        x = r.uniform(-0.17, 0.17)
        root = V((x, 0.24 - abs(x) * 0.2, 0.12 + r.uniform(-0.05, 0.03)))
        tuft(head_, root, V((x * 1.5, 0.0 + r.uniform(-0.09, 0.06), 0.31 + r.uniform(-0.03, 0.02) - abs(x) * 0.3)), (0, 0.06, 0.1), 0.0125, scale(0x8A5E3E, r.uniform(0.7, 1.25)), 5)
    head_.pipe((0, -0.17, 0.27), 0.187, 0.017, 0xC1281F, W, Z.rotation_difference(V((0, 0.76, -0.65))), 26, k=6)
    head_.finish()
    collar = [V((0.33 * sin(a), 0.93 - 0.3 * cos(a), 0.83 + 0.11 * cos(a))) for a in [tau * i / 28 for i in range(29)]]
    h.tube(collar, 0.03, 0xC1281F, W, 8)
    for i in range(0, 28, 2):
        h.ball(collar[i] + V((0, 0, 0.02)), (0.026,) * 3, 0xF2B632 if i % 4 else 0x2A9C93, "Gilt" if i % 4 else "Eyes", n=9, k=5)
    o = V((0, 0.58, 0.97))
    h.turn("Bell", o - Y * 0.17, [(0.112, 0), (0.12, 0.012), (0.098, 0.045), (0.088, 0.12), (0.06, 0.165), (0.02, 0.18)], white, UP, 24)
    h.ball(o - Y * 0.17, (0.03, 0.036, 0.03), white, "Iron", n=10, k=6)
    for i in range(16):
        a = tau * i / 16
        tuft(h, o + V((0, 0.02, 0.05)), o + V((0.13 * cos(a) , -0.05 + 0.05 * sin(a), 0.1 + 0.03 * sin(a))), (0, 0.02, 0.02), 0.014, scale(0xD3271F, r.uniform(0.8, 1.15)), 4)
    h.finish()


def leopard():
    """Lies on the highest ledge, paws crossed, tail hanging over the edge."""
    h = Model("Leopard")
    c = Clay((-0.95, -0.02, -0.45), (0.95, 0.78, 0.6), 0.0185)
    c.press((-0.5, 0.26, -0.05), (0.3, 0.27, 0.0), 0.215, 0.22)
    # A raised haunch, a deep chest and strong shoulders.
    c.press((-0.56, 0.3, 0.12), (0.29, 0.29, 0.17), rot=Q(Z, 0.35), soft=0.05)
    c.press((-0.62, 0.27, -0.08), (0.25, 0.26, 0.24), soft=0.1)
    c.press((0.4, 0.31, 0.02), (0.27, 0.27, 0.24), soft=0.1)
    c.press((0.34, 0.3, 0.17), (0.16, 0.25, 0.12), rot=Q(Z, -0.3), soft=0.05)
    c.press((0.46, 0.4, 0.06), (0.62, 0.48, 0.18), 0.19, 0.17, soft=0.1)
    # Long forelegs end in very large paws.
    c.press((0.36, 0.13, 0.28), (0.72, 0.085, 0.4), 0.1, 0.08, soft=0.05)
    c.press((0.8, 0.075, 0.42), (0.13, 0.075, 0.095), soft=0.04)
    c.press((0.5, 0.13, 0.12), (0.84, 0.085, 0.2), 0.1, 0.08, soft=0.05)
    c.press((0.9, 0.075, 0.21), (0.12, 0.072, 0.09), soft=0.04)
    c.press((-0.56, 0.1, 0.28), (-0.24, 0.07, 0.36), 0.1, 0.075, soft=0.05)
    c.press((-0.16, 0.068, 0.37), (0.125, 0.068, 0.085), soft=0.04)
    c.floor(0.004)
    r = Random(8)
    marks = [(r.uniform(-0.88, 0.75), r.uniform(0.05, 0.6), r.uniform(-0.35, 0.45)) for _ in range(2600)]

    def spots(p, scatter, gap):
        """Broken rings around points that keep their distance."""
        keep = []
        for m in scatter:
            q = rows(m)
            near = np.min(np.linalg.norm(p - q, axis=1))
            if near < 0.03 and all(np.linalg.norm(q - k) > gap for k in keep):
                keep.append(q)
        ring, core = np.zeros(len(p)), np.zeros(len(p))
        for k, m in enumerate(keep):
            d = p - m
            t = np.linalg.norm(d, axis=1) + 0.014 * noise(p, 0.05, 80)
            a = np.arctan2(d[:, 1], d[:, 0] + d[:, 2])
            size = 0.4 * gap
            gaps = 0.55 + 0.45 * np.sin(3 * a + k * 1.7)
            ring = np.maximum(ring, bell(t, size * 0.78, 0.13 * gap) * ramp(0.12, 0.3, gaps))
            core = np.maximum(core, ramp(size * 0.8, size * 0.5, t))
        return ring, core

    def coat_(p, n):
        x, y, z = p.T
        coat = Coat(len(p), 0xC9C0BB).lay(0xF3EFEA, ramp(0.24, 0.08, y)).lay(0xB2A79F, 0.6 * ramp(0.36, 0.52, y))
        ring, core = spots(p, marks, 0.128)
        coat.lay(0x8E8078, 0.5 * core).lay(0x231D22, 0.95 * ring)
        coat.dim(1 + 0.12 * noise(p, 0.02, 81))
        return coat.c, 0.034 + 0.02 * ramp(0.2, 0.05, y) * 0, np.stack((-1 + 0 * x, -0.25 + 0 * y, 0 * z), 1)

    groom(h, c, coat_, 17000)
    tail = Model("LeopardTail", (-0.85, 0.2, 0.0), parent=h.root)

    def bands(p, t):
        wave = np.sin(t * 44)
        coat = Coat(len(p), 0xCFC7C1).lay(0x231D22, 0.92 * ramp(0.2, 0.75, wave)).lay(0x1C171B, ramp(0.93, 0.97, t))
        return coat.dim(1 + 0.12 * noise(p, 0.02)).c

    brush(tail, [(0, 0, 0), (-0.16, -0.03, 0.12), (-0.2, -0.1, 0.46), (-0.12, -0.36, 0.66), (0.0, -0.74, 0.68), (0.14, -0.92, 0.7)], [0.085, 0.095, 0.1, 0.105, 0.11, 0.075], bands, 0.062, 26)
    tail.finish()
    skull = Model("LeopardHead", (0.66, 0.52, 0.26), parent=h.root)
    c = Clay((-0.4, -0.34, -0.3), (0.4, 0.34, 0.42), 0.0118)
    c.press((0, 0.02, 0.0), (0.205, 0.18, 0.2))
    c.press((0.09, -0.05, 0.07), (0.115, 0.11, 0.12), both=True, soft=0.05)
    c.press((0, -0.04, 0.155), (0.105, 0.082, 0.1), soft=0.05)
    c.press((0.052, -0.07, 0.205), (0.066, 0.054, 0.058), both=True, soft=0.025)
    c.press((0, -0.112, 0.17), (0.062, 0.04, 0.07), soft=0.03)
    c.press((0, 0.03, 0.185), (0.052, 0.05, 0.085), soft=0.05)
    c.press((0, -0.08, -0.12), (0.2, 0.2, 0.18), soft=0.08)
    c.press((0.155, 0.155, -0.03), (0.058, 0.052, 0.034), both=True, soft=0.03)
    c.carve((0.093, 0.036, 0.166), (0.04, 0.038, 0.04), both=True, soft=0.012)

    def mask(p, n):
        x, y, z = p.T
        a = np.abs(x)
        coat = Coat(len(p), 0xCCC3BD).lay(0xF6F2ED, ramp(-0.02, -0.08, y) * ramp(0.0, 0.1, z))
        ring, core = spots(p, [(m[0] * 0.35, m[1] * 0.6 - 0.1, m[2] * 0.5) for m in marks], 0.062)
        dots = np.maximum(ring, core) * ramp(0.03, 0.09, y + 0.3 * np.maximum(a - 0.1, 0)) * ramp(0.17, 0.12, z)
        orbit = np.linalg.norm(np.stack((a - 0.093, y - 0.036, z - 0.166), 1), axis=1)
        coat.lay(0x231D22, 0.9 * dots).lay(0xF8F4F0, 0.8 * bell(orbit, 0.062, 0.012)).lay(0x15100F, ramp(0.052, 0.042, orbit))
        coat.lay(0x2B2326, 0.8 * bell(a - 0.6 * (0.1 - y) * 0.3, 0.1, 0.012) * ramp(0.02, -0.03, y) * ramp(0.05, 0.12, z))
        coat.lay(0x3A2E30, ramp(0.21, 0.23, y) * 0.7)
        coat.dim(1 + 0.1 * noise(p, 0.015, 82))
        length = (0.02 + 0.04 * ramp(0.08, 0.2, a) * ramp(0.12, 0.0, z)) * (1 - 0.62 * ramp(0.13, 0.17, y) * ramp(0.09, 0.12, a)) * ramp(0.04, 0.07, orbit) * (1 - 0.7 * ramp(0.15, 0.24, z))
        return coat.c, length, np.stack((x * 2.0, y * 1.0, -0.6 + 0 * z), 1)

    surface = groom(skull, c, mask, 7000)
    skull.ball((0, -0.032, 0.262), (0.034, 0.021, 0.016), 0x8C5B58, C, Q(X, -0.3), 14, 8)
    lip(skull, surface, -0.05, -0.09, 0.004, 0x2A1916)
    whiskers(skull, (0.07, -0.07, 0.235), 0.2, 0xFFFDF6, count=9)
    for s in (-1, 1):
        lens = Model("LeopardIris" + ("L" if s < 0 else "R"), (s * 0.093, 0.036, 0.168), Q(Y, s * 0.42), skull.root)
        iris(lens, (0, 0, 0), 0.0382, 0xA7C08E, depth=1, pupil=0.4)
        lens.finish()
    skull.finish()
    h.finish()


def build():
    marmot("Novice", False)
    marmot("Abbot", True)
    tools()
    yak()
    leopard()
