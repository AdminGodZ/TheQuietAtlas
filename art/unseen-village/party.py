"""Everybody who lives here, dressed for the evening they have waited for, and
the boat that brings the last guest. Nobody sees them before the end."""

from math import cos, pi, sin, tau
from joinery import BRASS, CLOTH, IRON, PAINT, PETAL, ROPE, WOOD
from studio import Q, UP, V, X, Y, Z, Model, scale, white
from weatherhouse import SKIN, canopy, hand, head, pleated

half = pi / 2
INK, CREAM = 0x23262E, 0xFFF6E2


class Doll(Model):
    """One coat of paint over everything, so that a whole crowd is one draw."""

    def part(self, m, vs, fs, colour=white, uv=None, colors=None, smooth=False, at=None, rot=None):
        super().part(PAINT, vs, fs, colour, None, colors, smooth, at, rot)


def arm(h, a, b, c, sleeve, w=0.034, cuff=None):
    """From shoulder over elbow to hand."""
    h.tube([a, (V(a) + V(b)) / 2 + Y * 0.004, b], [w * 1.08, w, w * 0.94], sleeve, PAINT, 8)
    h.ball(b, (w * 0.94,) * 3, sleeve, PAINT, n=8, k=5)
    h.tube([b, V(b).lerp(V(c), 0.86)], [w * 0.92, w * 0.8], sleeve, PAINT, 8)
    if cuff:
        d = (V(c) - V(b)).normalized()
        h.pipe(V(b).lerp(V(c), 0.82), w * 0.84, w * 0.24, cuff, PAINT, Z.rotation_difference(d), 12, k=5)
    hand(h, c, 0.03)


def legs(h, cloth, shoe, tall=0.3, apart=0.066, wide=0.05):
    for s in (-1, 1):
        h.turn(PAINT, (s * apart, 0.03, 0), [(wide * 0.82, 0), (wide * 0.9, 0.05), (wide, tall)], cloth, UP, 12)
        h.ball((s * apart, 0.03, 0.022), (0.04, 0.032, 0.066), shoe, PAINT, n=12, k=7)


def baker():
    h = Doll("Baker")
    legs(h, 0x7C8DA8, 0x4A2E22, 0.26, 0.08)
    h.turn(PAINT, (0, 0.22, 0), [(0.12, 0), (0.185, 0.04), (0.21, 0.13), (0.195, 0.24), (0.15, 0.34), (0.09, 0.4), (0.05, 0.42)], 0xFFFFFF, UP, 28)
    # The apron is tied at the back, and has seen some flour.
    vs, fs = [], []
    for j in range(8):
        y = 0.2 + 0.24 * j / 7
        r = (0.17, 0.193, 0.208, 0.217, 0.219, 0.215, 0.206, 0.192)[j] + 0.004
        for i in range(11):
            a = half + (i / 10 - 0.5) * (2.2 - 0.1 * j)
            vs.append((r * cos(a), y, r * sin(a)))
            if i and j:
                k = j * 11 + i
                fs.append((k - 12, k - 1, k, k - 11))
    h.part(PAINT, vs, fs, 0xC8553D, colors=None, smooth=True)
    h.pipe((0, 0.44, 0), 0.196, 0.011, 0x9A3A2A, PAINT, UP, 28, k=6)
    head(h, (0, 0.72, 0.01), 0.098, 0x8A5A3A)
    # A proud moustache and a tall hat.
    for s in (-1, 1):
        h.tube([(0, 0.697, 0.108), (s * 0.03, 0.69, 0.108), (s * 0.062, 0.702, 0.09)], [0.012, 0.012, 0.003], 0x8A5A3A, PAINT, 7)
    h.turn(PAINT, (0, 0.785, 0), [(0.088, 0), (0.09, 0.075), (0.105, 0.085)], 0xFFFFFF, UP, 24)
    for i in range(7):
        a = tau * i / 7
        h.ball((0.062 * cos(a), 0.885, 0.062 * sin(a)), (0.055, 0.05, 0.055), 0xFFFFFF, PAINT, n=12, k=8)
    h.ball((0, 0.915, 0), (0.07, 0.045, 0.07), 0xFFFFFF, PAINT, n=14, k=8)
    # He holds a tray of buns up high.
    arm(h, (0.15, 0.56, 0), (0.25, 0.62, 0.06), (0.24, 0.79, 0.1), 0xFFFFFF)
    arm(h, (-0.15, 0.56, 0), (-0.25, 0.47, 0.06), (-0.2, 0.37, 0.13), 0xFFFFFF)
    h.turn(PAINT, (0.24, 0.82, 0.1), [(0, 0), (0.15, 0.0), (0.165, 0.02), (0.15, 0.02), (0.14, 0.01), (0, 0.01)], 0xD9A75A, UP, 24)
    for i in range(7):
        a, r = tau * i / 6, (0.09 if i < 6 else 0)
        h.ball((0.24 + r * cos(a), 0.852, 0.1 + r * sin(a)), (0.043, 0.032, 0.043), scale(0xC98440, 0.94 + 0.03 * (i % 3)), PAINT, n=10, k=6)
    h.finish()


def dress(h, top, skirt, hem, waist=0.42, flare=0.2):
    pleated(h, PAINT, (0, 0.02, 0), [(flare, 0.0), (flare * 0.97, 0.03), (flare * 0.76, waist * 0.5), (0.085, waist - 0.02)], 13, 0.07, [skirt])
    h.pipe((0, 0.045, 0), flare * 0.99, 0.012, hem, PAINT, UP, 40, k=5)
    h.turn(PAINT, (0, waist, 0), [(0.085, -0.02), (0.088, 0.02), (0.105, 0.1), (0.1, 0.155), (0.055, 0.19), (0.036, 0.215)], top, UP, 22)


def milkmaid():
    h = Doll("Milkmaid")
    for s in (-1, 1):
        h.ball((s * 0.05, 0.02, 0.05), (0.035, 0.028, 0.06), 0xD9B06A, PAINT, n=10, k=6)
    dress(h, 0x2B66B8, 0x3F86D0, CREAM)
    # The apron in front, with a scalloped edge.
    vs = [(x * (0.05 + 0.085 * f), 0.4 - 0.31 * f, 0.09 + 0.108 * f ** 0.8 - 0.05 * x * x * f) for f in [j / 6 for j in range(7)] for x in [i / 5 - 1 for i in range(11)]]
    h.part(PAINT, vs, [(k - 12, k - 1, k, k - 11) for j in range(1, 7) for k in [j * 11 + i for i in range(1, 11)]], 0xFFFFFF, smooth=True)
    head(h, (0, 0.715, 0.008), 0.09, 0xE7B64C)
    h.ball((0, 0.738, -0.012), (0.097, 0.09, 0.094), 0xE7B64C, PAINT, n=22, k=12)
    # A cap with two wings, and braids that end in ribbons.
    h.turn(PAINT, (0, 0.77, -0.02), [(0.093, 0), (0.09, 0.03), (0.06, 0.085), (0.012, 0.115), (0, 0.116)], 0xFFFFFF, UP, 22)
    for s in (-1, 1):
        h.part(PAINT, [(s * 0.075, 0.78, 0.03), (s * 0.17, 0.82, 0.02), (s * 0.155, 0.765, 0.05), (s * 0.085, 0.745, 0.05)], [(0, 1, 2, 3), (3, 2, 1, 0)], 0xFFFFFF)
        for i in range(6):
            h.ball((s * (0.085 + 0.004 * i), 0.7 - 0.034 * i, 0.03 + 0.006 * i), (0.021 - 0.0015 * i, 0.021, 0.02), scale(0xE7B64C, 0.9 + 0.1 * (i % 2)), PAINT, n=8, k=6)
        h.ball((s * 0.108, 0.49, 0.062), (0.022, 0.012, 0.012), 0xE03A4E, PAINT, n=8, k=5)
        arm(h, (s * 0.09, 0.585, 0), (s * 0.185, 0.63, 0.03), (s * 0.2, 0.8, 0.05), CREAM, 0.026, 0x2B66B8)
    h.finish()


def captain():
    h = Doll("Captain")
    legs(h, 0xF4F1EA, INK, 0.3)
    navy, gold = 0x1F3566, 0xE7B64C
    h.turn(PAINT, (0, 0.26, 0), [(0.142, 0), (0.15, 0.02), (0.135, 0.16), (0.142, 0.26), (0.118, 0.33), (0.05, 0.37)], navy, UP, 26)
    h.pipe((0, 0.285, 0), 0.15, 0.008, gold, PAINT, UP, 30, k=5)
    for j in range(4):
        for s in (-1, 1):
            h.ball((s * 0.045, 0.34 + 0.055 * j, 0.137 - 0.002 * j), (0.011, 0.011, 0.007), gold, PAINT, n=8, k=5)
    head(h, (0, 0.725, 0.006), 0.092, 0xF3EFE6)
    h.ball((0, 0.665, 0.052), (0.078, 0.072, 0.056), 0xF3EFE6, PAINT, n=18, k=10)
    for s in (-1, 1):
        h.tube([(0, 0.7, 0.106), (s * 0.03, 0.694, 0.106), (s * 0.056, 0.68, 0.092)], [0.013, 0.013, 0.004], 0xFFFFFF, PAINT, 7)
    h.turn(PAINT, (0, 0.79, 0), [(0.09, 0), (0.092, 0.03), (0.12, 0.062), (0.1, 0.08), (0, 0.086)], 0xFFFFFF, Q(X, 0.1) @ UP, 24)
    h.pipe((0, 0.802, 0), 0.091, 0.012, navy, PAINT, Q(X, 0.1) @ UP, 24, k=5)
    h.part(PAINT, [(0.095 * cos(a) * k, 0.79 - 0.03 * (k - 1), 0.095 * sin(a) * k) for k in (0.95, 1.4) for a in [half + (i / 8 - 0.5) * 2.1 for i in range(9)]], [f for i in range(8) for f in ((i, i + 1, i + 10, i + 9), (i + 9, i + 10, i + 1, i))], INK, smooth=True)
    arm(h, (0.13, 0.56, 0), (0.23, 0.6, 0.02), (0.22, 0.79, 0.05), navy, 0.034, gold)
    arm(h, (-0.13, 0.56, 0), (-0.21, 0.47, 0.03), (-0.13, 0.4, 0.13), navy, 0.034, gold)
    h.finish()


def girl():
    h = Doll("Girl")
    legs(h, SKIN, 0xD8322C, 0.2, 0.045, 0.03)
    dress(h, 0xF2B22C, 0xF7C548, 0xFFFFFF, 0.31, 0.15)
    head(h, (0, 0.585, 0.008), 0.083, 0x7A3F22)
    h.ball((0, 0.605, -0.014), (0.09, 0.083, 0.086), 0x8E4A28, PAINT, n=20, k=11)
    for s in (-1, 1):
        for i in range(4):
            h.ball((s * (0.1 + 0.02 * i), 0.61 - 0.012 * i * i, -0.01), (0.028 - 0.004 * i,) * 3, 0x8E4A28, PAINT, n=9, k=6)
        h.ball((s * 0.093, 0.612, -0.008), (0.012, 0.024, 0.024), 0xE03A4E, PAINT, n=8, k=5)
    arm(h, (0.08, 0.465, 0), (0.14, 0.5, 0.03), (0.13, 0.63, 0.06), 0xF2B22C, 0.022)
    arm(h, (-0.08, 0.465, 0), (-0.15, 0.42, 0.02), (-0.19, 0.5, 0.05), 0xF2B22C, 0.022)
    # The balloon is as big as she is.
    line = [V((0.13, 0.63, 0.06)).lerp(V((0.2, 1.16, 0.02)), i / 8) + X * 0.03 * sin(pi * i / 8) for i in range(9)]
    h.tube(line, 0.0035, 0xF4EAD6, PAINT, 4)
    h.turn(PAINT, (0.2, 1.15, 0.02), [(0.0, 0), (0.018, 0.0), (0.01, 0.018), (0.06, 0.07), (0.125, 0.17), (0.138, 0.24), (0.11, 0.32), (0.05, 0.365), (0, 0.375)], 0xE93A50, UP, 24)
    h.finish()


def player():
    """An accordion, a striped jersey and a flat cap."""
    h = Doll("Player")
    legs(h, 0x3F4A5E, 0x5A3422, 0.31)
    for j in range(8):
        y0, y1 = 0.29 + 0.042 * j, 0.29 + 0.042 * (j + 1)
        r = lambda y: 0.112 + 0.028 * sin((y - 0.25) * 7) - 0.24 * max(0, y - 0.56)
        h.turn(PAINT, (0, 0, 0), [(r(y0), y0), (r(y1), y1)], (0xFFFFFF, 0x2D6EA8)[j % 2], UP, 24)
    h.turn(PAINT, (0, 0.62, 0), [(0.085, 0), (0.04, 0.03)], 0x2D6EA8, UP, 20)
    head(h, (0, 0.735, 0.006), 0.09, 0x3A2A22)
    h.ball((0, 0.752, -0.016), (0.096, 0.086, 0.092), 0x3A2A22, PAINT, n=20, k=11)
    h.ball((0, 0.808, 0.012), (0.118, 0.034, 0.125), 0x6E8F5C, PAINT, Q(X, 0.12), 22, 9)
    h.ball((0, 0.79, 0.105), (0.07, 0.01, 0.04), 0x5B7A4C, PAINT, Q(X, 0.2), 14, 6)
    # Bellows between two pearly boxes, held a little fan-wise.
    n = 11
    for i in range(n):
        a = (i / (n - 1) - 0.5) * 0.86
        q = Q(Z, -a)
        c = V((0, 0.24, 0.17)) + q @ V((0, 0.24, 0))
        h.box(c, (0.017, 0.2 + 0.012 * (i % 2), 0.12 + 0.014 * (i % 2)), (0xB4202F, 0x8E1826)[i % 2], PAINT, 0.004, q)
    for s in (-1, 1):
        q = Q(Z, -s * 0.5)
        c = V((0, 0.24, 0.17)) + q @ V((0, 0.24, 0))
        h.box(c, (0.05, 0.23, 0.15), 0xF4E9DC, PAINT, 0.014, q)
        for k in range(5):
            h.box(c + q @ V((s * 0.028, -0.08 + 0.04 * k, 0.03)), (0.012, 0.028, 0.07), INK if k % 2 else 0xFFFFFF, PAINT, 0.004, q)
        arm(h, (s * 0.12, 0.575, 0), (s * 0.225, 0.47, 0.05), (s * 0.18, 0.44, 0.17), 0xFFFFFF, 0.031, 0x2D6EA8)
    h.finish()


def grandmother():
    h = Doll("Grandmother")
    dress(h, 0x6B4A8C, 0x7E5BA2, 0xE9D7F2, 0.38, 0.21)
    pleated(h, PAINT, (0, 0.36, 0), [(0.165, 0.0), (0.15, 0.06), (0.11, 0.16), (0.05, 0.225)], 15, 0.05, [0xF0A9B8, 0xF7C6CF])
    head(h, (0, 0.655, 0.012), 0.086, 0xEDEAF0, old=True)
    h.ball((0, 0.676, -0.012), (0.094, 0.085, 0.09), 0xEDEAF0, PAINT, n=20, k=11)
    h.ball((0, 0.77, -0.026), (0.045, 0.04, 0.045), 0xEDEAF0, PAINT, n=14, k=9)
    h.pipe((0, 0.742, -0.024), 0.036, 0.008, 0x6B4A8C, PAINT, Q(X, -0.3) @ UP, 16, k=5)
    # She claps.
    for s in (-1, 1):
        arm(h, (s * 0.1, 0.53, 0.02), (s * 0.16, 0.45, 0.1), (s * 0.026, 0.56, 0.17), 0x7E5BA2, 0.026)
    h.finish()


def boy():
    h = Doll("Boy")
    legs(h, 0x7A5236, 0x3A2A22, 0.24, 0.045, 0.036)
    h.turn(PAINT, (0, 0.23, 0), [(0.085, 0), (0.092, 0.04), (0.088, 0.17), (0.05, 0.24), (0.03, 0.25)], 0x43A07A, UP, 20)
    head(h, (0, 0.555, 0.006), 0.082, 0xD07A34)
    h.ball((0, 0.573, -0.014), (0.088, 0.08, 0.085), 0xD07A34, PAINT, n=18, k=10)
    for i in range(6):
        a = tau * i / 6
        h.ball((0.04 * cos(a), 0.63, 0.02 + 0.04 * sin(a)), (0.03, 0.028, 0.03), scale(0xD07A34, 0.95 + 0.05 * (i % 2)), PAINT, n=8, k=5)
    arm(h, (-0.075, 0.43, 0), (-0.14, 0.47, 0.03), (-0.13, 0.6, 0.05), 0x43A07A, 0.023)
    arm(h, (0.075, 0.43, 0), (0.15, 0.4, 0.02), (0.16, 0.5, 0.07), 0x43A07A, 0.023)
    # A paper flag on a stick, bigger than sensible.
    h.rod((-0.13, 0.5, 0.05), (-0.17, 1.0, 0.03), 0.008, 0xE4C48E, PAINT, n=7)
    vs = [(-0.168 - 0.27 * f, 0.98 - 0.2 * g + 0.03 * sin(5 * f), 0.03 + 0.035 * sin(7 * f + 1)) for g in (0, 0.34, 0.66, 1) for f in [i / 8 for i in range(9)]]
    fs = []
    for j in range(3):
        for i in range(8):
            k = j * 9 + i
            fs += [(k, k + 9, k + 10, k + 1), (k + 1, k + 10, k + 9, k)]
    tones = [c for c in (0xE93A50, 0xFFFFFF, 0xFFFFFF, 0x2D6EA8) for _ in range(9)]
    h.part(PAINT, vs, fs, colors=tones, smooth=True)
    h.finish()


def boat():
    """A clinker dinghy with a striped sail, a lantern and far too many flowers."""
    h = Model("Boat")
    long, beam, deep = 3.3, 1.22, 0.62
    n, m = 34, 9

    def rib(f, g, more=0.0):
        """f runs from stern to bow, g from keel to gunwale."""
        full = (1 - (2 * abs(f - 0.42) / 1.16) ** 2.4) if f > 0.42 else 1 - 0.34 * ((0.42 - f) / 0.42) ** 2
        full = max(0.0, full)
        sheer = 0.12 * (f - 0.45) ** 2 * 4 + 0.16 * max(0, f - 0.6)
        keel = 0.34 * max(0, f - 0.72) ** 1.3 * 3
        w = beam / 2 * full * (1 - (1 - g) ** 2.1) ** 0.62 + more
        return V(((f - 0.45) * long + 0.1 * max(0, f - 0.8) * g, -0.22 + keel + (deep + sheer - keel) * g, w))

    for side in (-1, 1):
        for j in range(m - 1):
            # Each plank overlaps the one below it.
            vs, fs, tones = [], [], []
            for i in range(n + 1):
                f = i / n
                a, b = rib(f, j / (m - 1), 0.016), rib(f, (j + 1.12) / (m - 1) if j < m - 2 else 1, 0.0)
                for p in (a, b):
                    vs.append((p.x, p.y, side * p.z))
                    c = 0xFFFFFF if j >= m - 3 else 0x2F8F8B
                    tones.append(scale(c, 0.9 + 0.12 * (p is b)))
                if i:
                    k = 2 * i
                    quad = (k - 2, k, k + 1, k - 1)
                    fs.append(quad if side > 0 else quad[::-1])
            h.part(PAINT, vs, fs, colors=tones, smooth=True)
            inner = [(x, y, z - side * 0.03) for x, y, z in vs]
            h.part(WOOD, inner, [f[::-1] for f in fs], 0xC79A6A, uv=[(x * 0.8, y * 0.8) for x, y, z in inner], smooth=True)
        h.tube([tuple(V((rib(i / 24, 1).x, rib(i / 24, 1).y + 0.012, side * (rib(i / 24, 1).z - 0.012)))) for i in range(25)], 0.028, 0xA8683C, WOOD, 7)
    # Transom, stem and thwarts.
    e = [rib(0, g / 8) for g in range(9)]
    ring = [(p.x, p.y, p.z) for p in e] + [(p.x, p.y, -p.z) for p in e[::-1]]
    h.part(WOOD, ring, [tuple(range(18)), tuple(range(18))[::-1]], 0xB07A4A, uv=[(z, y) for x, y, z in ring])
    h.tube([tuple(rib(0.82 + 0.18 * i / 8, 0.0) - Y * 0.02) for i in range(9)] + [tuple(rib(1, g / 5) + X * 0.02) for g in range(1, 6)] + [tuple(rib(1, 1) + V((0.03, 0.12, 0)))], 0.034, 0xA8683C, WOOD, 8)
    for f in (0.16, 0.42, 0.7):
        p = rib(f, 0.72)
        h.box((p.x, p.y, 0), (0.24, 0.035, 2 * p.z - 0.05), 0xD0A272, WOOD, 0.008)
    # Mast, yard and a sail that has caught the morning wind.
    foot, top = V((0.42, -0.1, 0)), V((0.36, 2.75, 0))
    h.rod(foot, top, 0.036, 0xD9B07C, WOOD, r2=0.022, n=12)
    h.ball(top + Y * 0.03, (0.036, 0.04, 0.036), white, BRASS, n=12, k=8)
    a, b = V((1.02, 1.84, -0.07)), V((-0.92, 2.72, -0.07))
    h.rod(a, b, 0.024, 0xC99A62, WOOD, n=9)
    tack, clew = V((0.92, 0.72, -0.07)), V((-1.04, 0.84, 0.1))
    rows, cols = 14, 16
    for face in (1, -1):
        vs, fs, tones = [], [], []
        for j in range(rows + 1):
            for i in range(cols + 1):
                u, v = i / cols, j / rows
                p = a.lerp(b, u).lerp(tack.lerp(clew, u), v)
                p += Z * (0.36 * sin(pi * u) ** 0.8 * sin(pi * min(1, 0.12 + v * 0.8)) + 0.004 * face)
                vs.append(tuple(p))
                tones.append(scale((0xE8415A, 0xFFF8EA)[int(u * 7.999) % 2], 0.94 + 0.06 * cos(v * 9)))
                if i and j:
                    k = j * (cols + 1) + i
                    quad = (k - cols - 2, k - cols - 1, k, k - 1)
                    fs.append(quad if face > 0 else quad[::-1])
        h.part(CLOTH, vs, fs, colors=tones, uv=[(x * 2, y * 2) for x, y, z in vs], smooth=True)
    for p, q in ((clew, V((-1.2, 0.42, 0.3))), (top, tuple(rib(1, 1) + Y * 0.1)), (top, V((-1.35, 0.5, 0.0)))):
        h.rod(p, q, 0.008, 0xE4D3AE, ROPE, n=5)
    # Pennants on the forestay.
    s, t = top, rib(1, 1) + Y * 0.1
    for i in range(9):
        p = s.lerp(t, (i + 1) / 10)
        d = (t - s).normalized() * 0.075
        c = (0xF2B22C, 0x3F86D0, 0xE93A50, 0x43A07A)[i % 4]
        tri = [p - d, p + d, p + V((-0.03, -0.17, 0.02 * (-1) ** i))]
        h.part(CLOTH, tri, [(0, 1, 2), (2, 1, 0)], c)
    # A lantern at the bow and baskets of flowers amidships.
    p = rib(0.985, 1) + Y * 0.1
    h.rod(p, p + Y * 0.32, 0.013, INK, IRON, n=7)
    h.turn("Glow", p + Y * 0.32, [(0.04, 0), (0.055, 0.04), (0.05, 0.12), (0.03, 0.135)], white, UP, 12)
    h.turn(BRASS, p + Y * 0.45, [(0.065, 0), (0.04, 0.035), (0.012, 0.06), (0, 0.062)], white, UP, 14)
    from random import Random
    from joinery import LEAF, blossom, leaf

    r = Random(31)
    for x, z, s in ((-0.32, 0.2, 1.0), (-0.36, -0.22, 0.85), (0.86, 0.0, 0.9)):
        y = rib(0.45, 0.35).y
        h.turn(WOOD, (x, y, z), [(0.0, 0.0), (0.12 * s, 0), (0.17 * s, 0.24 * s), (0.15 * s, 0.24 * s), (0.0, 0.2 * s)], 0xB98755, UP, 18)
        for i in range(34):
            t, k = r.random() * tau, r.random() ** 0.5
            d = V((cos(t) * k, 1.1 - 0.5 * k, sin(t) * k)).normalized()
            q = V((x, y + 0.22 * s, z)) + V((cos(t) * k * 0.14 * s, 0, sin(t) * k * 0.14 * s))
            leaf(h, q, d, 0.16 * s, 0.03, r.choice([0x4E8F4A, 0x6FA55A]))
            blossom(h, q + d * r.uniform(0.14, 0.22) * s, 0.052, r.choice([0xF2577D, 0xFFFFFF, 0xF8B93A, 0xF07B3E]), tuple(d), r)
    h.finish()


def build():
    baker()
    milkmaid()
    captain()
    girl()
    player()
    grandmother()
    boy()
    boat()
