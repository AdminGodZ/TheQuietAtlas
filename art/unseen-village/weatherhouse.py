"""A Black Forest weather house as tall as a shed, with four figures that take
turns: a lady for the sun, a man for the rain, a child for the snow and an old
woman for the fog. Carved limewood, painted by somebody who enjoyed it."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
import numpy as np
from mathutils import Matrix
from joinery import BRASS, CLOTH, IRON, LEAF, PAINT, PETAL, ROPE, STONE, TILE, WOOD, arch, blossom, flowers, leaf, plate, rect, tiles, trim, window
from sculpt import Clay, curve, noise
from hide import strip
from snowfall import settle
from studio import Q, UP, V, X, Y, Z, Model, dims, scale, white

half = pi / 2
CREAM, RED, GREEN, NAVY, INK = 0xFFF4DC, 0xC8322F, 0x2F6B45, 0x24407A, 0x1E1B22
OAK, HONEY = 0x6A3E26, 0xB9773F
SKIN = 0xF4C7A3
# One colour and one sign for each weather, in the order of the rules.
niches = [0xF2A91F, 0x1F4F9A, 0xDCEBFA, 0x8F86A8]


class Wooden:
    """Lets the tiler lay shingles instead of clay."""

    def __init__(self, h):
        self.h = h

    def part(self, m, *a, **k):
        self.h.part(WOOD if m == TILE else m, *a, **k)


def pleated(h, m, at, prof, folds, deep, colours, n=None, rot=None, lean=(0, 0)):
    """A turned cloth with folds that open towards the hem."""
    n = n or folds * 6
    vs, tones, fs = [], [], []
    top, low = prof[-1][1], prof[0][1]
    for j, (r, y) in enumerate(prof):
        f = (top - y) / max(1e-6, top - low)
        for i in range(n):
            a = tau * i / n
            w = r * (1 + deep * f * cos(folds * a) + 0.4 * deep * f * cos(folds * 2 * a + 1.1))
            vs.append((w * cos(a) + lean[0] * (1 - f), y, w * sin(a) + lean[1] * (1 - f)))
            c = colours[int(folds * a / tau + 0.5) % len(colours)]
            tones.append(scale(c, 0.78 + 0.26 * (0.5 + 0.5 * cos(folds * a)) * min(1, 2 * f) + 0.14 * (1 - min(1, 2 * f))))
            if j:
                p, q = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((p, p + n, q + n, q))
    fs.append(tuple(range((len(prof) - 1) * n, len(prof) * n))[::-1])
    fs.append(tuple(range(n)))
    h.part(m, vs, fs, colors=tones, smooth=True, at=at, rot=rot)


def canopy(h, at, r, tall, ribs, colours, rot=None, scallop=0.05, stick_=0x5A3422, drop=0.0):
    """A parasol: taut cloth between ribs, sagging a little at the hem."""
    q = rot or Q()
    k, rows = 6, 8
    n = ribs * k
    for inside in (0, 1):
        vs, tones, fs = [], [], []
        for j in range(rows + 1):
            f = j / rows
            for i in range(n):
                a = tau * i / n
                u = (i % k) / k
                sag = 4 * u * (1 - u)
                rad = r * f * (1 - 0.075 * sag * f)
                y = tall * (1 - f**1.9) + scallop * sag * f**2 * 0.6 - inside * 0.006
                vs.append((rad * cos(a), y, rad * sin(a)))
                c = colours[(i // k) % len(colours)]
                tones.append(scale(c, (0.62 if inside else 0.86) + 0.16 * (1 - sag) + 0.06 * f))
                if j:
                    p, s = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                    fs.append((p, p + n, s + n, s) if inside else (p, s, s + n, p + n))
        h.part(CLOTH, vs, fs, colors=tones, smooth=True, at=at, rot=q, uv=[(x * 2, z * 2) for x, y, z in vs])
    for i in range(ribs):
        a = tau * i / ribs
        line = [V(at) + q @ V((r * f * cos(a), tall * (1 - f**1.9) - 0.004, r * f * sin(a))) for f in [t / 7 for t in range(8)]]
        h.tube(line, 0.0036, 0x3A2A22, WOOD, 5)
        h.ball(line[-1], (0.007, 0.007, 0.007), white, BRASS, n=8, k=5)
    h.rod(V(at) + q @ V((0, tall - 0.01, 0)), V(at) + q @ V((0, tall + 0.055, 0)), 0.008, white, BRASS, r2=0.003, n=8)
    h.rod(V(at) + q @ V((0, tall, 0)), V(at) - q @ V((0, drop, 0)), 0.0085, stick_, WOOD, n=8)


def head(h, at, r, hair=None, q=None, smile=1.0, old=False, cheeks=0xE8756B):
    """A turned head with a painted face."""
    q = q or Q()
    c = V(at)
    h.ball(c, (r, r * 1.08, r * 0.98), SKIN, PAINT, q, 26, 16)
    put = lambda x, y, z: c + q @ V((x * r, y * r, z * r))
    for s in (-1, 1):
        if old:
            # Eyes narrowed to two friendly curves.
            h.tube([put(s * (0.36 + 0.17 * cos(t)), 0.1 + 0.09 * sin(t), 0.93 - 0.05 * abs(cos(t))) for t in [pi * i / 8 for i in range(9)]], r * 0.032, INK, PAINT, 6)
        else:
            h.ball(put(s * 0.36, 0.13, 0.905), (r * 0.095, r * 0.135, r * 0.05), INK, "Hide", q, 12, 8)
            h.ball(put(s * 0.36 + 0.035, 0.19, 0.95), (r * 0.034,) * 3, white, "Hide", q, 8, 5)
        h.tube([put(s * 0.2, 0.37, 0.92), put(s * 0.38, 0.43, 0.88), put(s * 0.54, 0.36, 0.8)], [r * 0.025, r * 0.036, r * 0.018], hair or 0x7A4A2C, PAINT, 6)
        h.ball(put(s * 0.6, -0.17, 0.765), (r * 0.17, r * 0.13, r * 0.05), cheeks, PAINT, q @ Q(Y, s * 0.62), 14, 6)
        h.ball(put(s * 0.99, -0.02, 0.0), (r * 0.1, r * 0.17, r * 0.12), scale(SKIN, 0.93), PAINT, q, 10, 6)
    h.ball(put(0, -0.08, 0.99), (r * 0.12, r * 0.11, r * 0.13), scale(SKIN, 0.95), PAINT, q, 12, 8)
    h.tube([put(0.3 * u, -0.4 + 0.1 * smile * u * u, 0.905 - 0.06 * u * u) for u in [i / 5 - 1 for i in range(11)]], r * 0.028, 0xA8342F, PAINT, 6)


def hand(h, at, r=0.022, colour=SKIN):
    h.ball(at, (r, r * 1.05, r), colour, PAINT, n=12, k=8)


def disc(h, colour, band, r=0.27):
    """Each figure stands on a turned plate at the end of a sliding arm."""
    h.turn(WOOD, (0, 0, 0), [(r - 0.02, 0.0), (r, 0.012), (r, 0.036), (r - 0.016, 0.048), (0, 0.05)], colour, UP, 40)
    h.pipe((0, 0.024, 0), r, 0.0085, band, PAINT, UP, 40, k=6)
    for i in range(14):
        a = tau * i / 14
        h.ball(((r - 0.045) * cos(a), 0.0495, (r - 0.045) * sin(a)), (0.011, 0.004, 0.011), band, PAINT, n=8, k=4)
    h.box((0, 0.012, -0.4), (0.09, 0.024, 0.72), OAK, WOOD, 0.004)


def lady():
    h = Model("Lady")
    disc(h, GREEN, 0xFFD35A)
    y = 0.05
    for s in (-1, 1):
        h.ball((s * 0.032, y + 0.016, 0.105), (0.022, 0.017, 0.04), RED, PAINT, n=12, k=7)
    # Three skirts, one longer than the next.
    pleated(h, CLOTH, (0, y, 0), [(0.142, 0.012), (0.14, 0.03), (0.118, 0.12), (0.07, 0.24)], 16, 0.05, [0xFFFDF2])
    pleated(h, CLOTH, (0, y, 0), [(0.156, 0.045), (0.153, 0.062), (0.128, 0.15), (0.088, 0.225), (0.05, 0.285)], 14, 0.075, [0xF7B52B, 0xF2A21C])
    for i in range(28):
        a = tau * i / 28
        h.ball((0.156 * cos(a) * (1 + 0.075 * cos(14 * a)), y + 0.066, 0.156 * sin(a) * (1 + 0.075 * cos(14 * a))), (0.0075,) * 3, RED, PAINT, n=7, k=4)
    # The apron follows the front of the skirt.
    vs, fs, tones = [], [], []
    for j in range(7):
        f = j / 6
        for i in range(9):
            a = half + (i / 8 - 0.5) * (1.15 - 0.5 * (1 - f))
            r = 0.056 + 0.106 * f**0.85 + 0.004 * cos(i * 2.4) * f
            vs.append((r * cos(a), y + 0.283 - 0.205 * f, r * sin(a)))
            tones.append(scale(0xFFFFFF, 0.86 + 0.14 * (0.5 + 0.5 * cos(i * 2.4))))
            if i and j:
                b = j * 9 + i
                fs.append((b - 10, b - 1, b, b - 9)[::-1])
    h.part(CLOTH, vs, [f[::-1] for f in fs], colors=tones, smooth=True)
    h.turn(PAINT, (0, y, 0), [(0.052, 0.275), (0.05, 0.29), (0.06, 0.33), (0.069, 0.375), (0.062, 0.41), (0.038, 0.435), (0.028, 0.45), (0.027, 0.475)], RED, UP, 26)
    h.ball((0, y + 0.4, 0.012), (0.058, 0.043, 0.054), 0xFFFDF2, CLOTH, n=20, k=10)
    for i in range(4):
        v = y + 0.303 + i * 0.022
        for s in (-1, 1):
            h.tube([(s * 0.02, v, 0.058 + i * 0.003), (-s * 0.02, v + 0.02, 0.06 + i * 0.003)], 0.0028, 0xFFE9A8, ROPE, 5)
    h.pipe((0, y + 0.287, 0), 0.052, 0.009, 0x2F6B45, CLOTH, UP, 26, k=6)
    for s in (-1, 1):
        h.ball((s * 0.082, y + 0.39, 0), (0.036, 0.04, 0.036), 0xFFFDF2, CLOTH, n=16, k=9)
        h.pipe((s * 0.094, y + 0.36, 0.005), 0.024, 0.006, RED, CLOTH, Q(Z, s * 0.5) @ UP, 14, k=5)
    # One hand on the parasol, the other holds a posy.
    h.tube([(0.095, y + 0.365, 0.005), (0.128, y + 0.33, 0.04), (0.112, y + 0.355, 0.092)], [0.019, 0.017, 0.014], SKIN, PAINT, 9)
    hand(h, (0.108, y + 0.36, 0.1))
    h.tube([(-0.095, y + 0.365, 0.005), (-0.118, y + 0.31, 0.04), (-0.07, y + 0.3, 0.092)], [0.019, 0.017, 0.014], SKIN, PAINT, 9)
    hand(h, (-0.062, y + 0.3, 0.096))
    r = Random(4)
    for i in range(11):
        p = V((-0.062 + r.gauss(0, 0.02), y + 0.345 + r.gauss(0, 0.012), 0.108 + r.gauss(0, 0.014)))
        h.rod((-0.062, y + 0.3, 0.1), p, 0.0022, 0x4F8A3D, LEAF, n=4)
        blossom(h, p, 0.016, r.choice([0xFFFFFF, 0xF25C7F, 0x5B7FE0]), (r.uniform(-0.5, 0.5), 0.7, 0.7), r)
    at = V((0, y + 0.545, 0.002))
    head(h, at, 0.078, 0xB4622B)
    # Plaits pinned round the head, and a straw hat with a poppy.
    for i in range(22):
        a = pi * (i / 21) * 1.24 - 0.12 * pi + pi
        h.ball(at + V((0.081 * cos(a), 0.012 + 0.012 * sin(3 * a), 0.074 * sin(a))), (0.019, 0.019, 0.017), scale(0xC57334, 0.9 + 0.2 * (i % 2)), PAINT, n=9, k=6)
    h.ball(at + V((0, 0.02, -0.012)), (0.081, 0.078, 0.076), 0xC57334, PAINT, n=22, k=12)
    tilt = Q(X, -0.12) @ Q(Z, 0.07)
    crown = at + V((0, 0.054, -0.004))
    h.turn(ROPE, crown, [(0.05, 0.004), (0.138, -0.01), (0.143, -0.004), (0.138, 0.003), (0.066, 0.018), (0.064, 0.048), (0.05, 0.066), (0, 0.071)], 0xF1CF85, tilt @ UP, 34)
    h.pipe(crown + tilt @ V((0, 0.026, 0)), 0.0665, 0.009, RED, CLOTH, tilt @ UP, 30, k=6)
    blossom(h, crown + tilt @ V((0.05, 0.034, 0.052)), 0.026, RED, (0.6, 0.4, 0.8), r)
    canopy(h, (0.115, y + 0.74, 0.085), 0.235, 0.105, 10, [0xFFFFFF, 0xF7B52B], Q(X, 0.09) @ Q(Z, 0.05), 0.05, 0x8A5230, 0.46)
    h.finish()


def gent():
    h = Model("Gent")
    disc(h, GREEN, 0x7FB2E8)
    y = 0.05
    for s in (-1, 1):
        h.ball((s * 0.04, y + 0.02, 0.035), (0.03, 0.022, 0.056), 0x2A1D1A, PAINT, n=14, k=8)
        h.turn(PAINT, (s * 0.04, y + 0.02, 0.0), [(0.03, 0), (0.031, 0.05), (0.034, 0.09), (0.029, 0.1)], 0x2A1D1A, UP, 14)
        h.turn(CLOTH, (s * 0.038, y + 0.1, 0.0), [(0.03, 0), (0.034, 0.02), (0.034, 0.1)], 0x6E6A78, UP, 14)
    navy = 0x1D3E86
    pleated(h, CLOTH, (0, y, 0), [(0.126, 0.1), (0.124, 0.115), (0.1, 0.2), (0.08, 0.27), (0.083, 0.33), (0.09, 0.39), (0.076, 0.43), (0.04, 0.455)], 9, 0.045, [navy])
    # Front edge, brass buttons, belt and deep pockets.
    h.tube([(0.004, y + 0.44, 0.052), (0.004, y + 0.39, 0.092), (0.003, y + 0.29, 0.083), (0.002, y + 0.19, 0.106), (0.0, y + 0.11, 0.128)], 0.0045, scale(navy, 0.6), CLOTH, 6)
    for i in range(4):
        h.ball((0.024, y + 0.385 - 0.052 * i, 0.09 - 0.004 * (i % 2)), (0.0095, 0.0095, 0.006), white, BRASS, n=10, k=6)
    h.pipe((0, y + 0.265, 0), 0.0835, 0.009, 0x5A3422, PAINT, UP, 28, k=6)
    h.box((0, y + 0.265, 0.091), (0.028, 0.024, 0.008), white, BRASS, 0.004)
    for s in (-1, 1):
        h.box((s * 0.066, y + 0.215, 0.082), (0.05, 0.01, 0.012), scale(navy, 0.75), CLOTH, 0.004, Q(Y, s * 0.66))
        h.tube([(s * 0.078, y + 0.405, -0.002), (s * 0.122, y + 0.345, 0.022), (s * 0.098, y + 0.315, 0.084)], [0.033, 0.031, 0.026], navy, CLOTH, 12)
        h.pipe((s * 0.1, y + 0.317, 0.076), 0.0255, 0.0065, 0xE9DDC2, CLOTH, Z.rotation_difference(V((-0.024 * s, -0.03, 0.062)).normalized()), 14, k=5)
        hand(h, (s * 0.092, y + 0.312, 0.098))
    # A yellow scarf wound twice.
    for i, r in enumerate((0.05, 0.046)):
        h.pipe((0, y + 0.45 + 0.02 * i, 0.002), r, 0.0165, 0xE9A91E, CLOTH, Q(X, 0.12 * (1 - 2 * i)) @ UP, 26, k=8)
    h.box((0.034, y + 0.39, 0.088), (0.042, 0.12, 0.016), 0xE9A91E, CLOTH, 0.006, Q(Z, 0.16) @ Q(X, -0.1))
    at = V((0, y + 0.545, 0))
    head(h, at, 0.078, 0x4A3326)
    for s in (-1, 1):
        h.tube([at + V((s * 0.004, -0.018, 0.081)), at + V((s * 0.028, -0.026, 0.08)), at + V((s * 0.052, -0.016, 0.068)), at + V((s * 0.062, -0.002, 0.06))], [0.011, 0.012, 0.008, 0.002], 0x4A3326, PAINT, 8)
        h.ball(at + V((s * 0.068, 0.0, 0.004)), (0.018, 0.04, 0.03), 0x4A3326, PAINT, n=10, k=7)
    h.ball(at + V((0, 0.012, -0.014)), (0.08, 0.076, 0.072), 0x4A3326, PAINT, n=20, k=10)
    hat = at + V((0, 0.04, -0.002))
    h.turn(PAINT, hat, [(0.06, 0.004), (0.11, 0.0), (0.116, 0.006), (0.11, 0.013), (0.072, 0.012), (0.072, 0.05), (0.06, 0.082), (0.03, 0.1), (0, 0.104)], 0x24222C, Q(X, -0.07) @ UP, 32)
    h.pipe(hat + V((0, 0.02, 0)), 0.073, 0.008, RED, CLOTH, Q(X, -0.07) @ UP, 28, k=6)
    canopy(h, (0.1, y + 0.735, 0.09), 0.255, 0.115, 8, [0x1F6A55, 0x267A62], Q(X, 0.07) @ Q(Z, 0.04), 0.075, 0x6A3E26, 0.5)
    # The crook of the handle.
    h.tube([(0.098, y + 0.24, 0.056), (0.098, y + 0.205, 0.056), (0.098, y + 0.188, 0.074), (0.098, y + 0.2, 0.092)], 0.0105, 0x6A3E26, WOOD, 8)
    h.finish()


def child():
    h = Model("Child")
    disc(h, GREEN, 0xFFFFFF)
    y = 0.05
    # The sledge, with runners that curl up in front.
    for s in (-1, 1):
        line = [(s * 0.085, y + 0.012, -0.2), (s * 0.085, y + 0.01, 0.06), (s * 0.085, y + 0.02, 0.15), (s * 0.085, y + 0.075, 0.215), (s * 0.085, y + 0.13, 0.2), (s * 0.085, y + 0.135, 0.165)]
        path = [tuple(p) for p in curve(line, 26)]
        h.tube(path, 0.0105, RED, PAINT, 8)
        for z in (-0.14, -0.02, 0.09):
            h.rod((s * 0.085, y + 0.012, z), (s * 0.075, y + 0.098, z), 0.0085, RED, PAINT, n=8)
    for x in (-0.066, -0.022, 0.022, 0.066):
        h.box((x, y + 0.104, -0.025), (0.036, 0.013, 0.32), 0xD9A867, WOOD, 0.004)
    h.rod((-0.1, y + 0.132, 0.165), (0.1, y + 0.132, 0.165), 0.009, 0x8A5230, WOOD, n=8)
    coat, trim_ = 0xD93A34, 0xFFFDF6
    # Legs stretched out over the front, in blue breeches.
    for s in (-1, 1):
        h.tube([(s * 0.036, y + 0.155, -0.02), (s * 0.044, y + 0.17, 0.08), (s * 0.05, y + 0.142, 0.165)], [0.037, 0.033, 0.026], 0x2C5AA8, CLOTH, 12)
        h.ball((s * 0.052, y + 0.158, 0.2), (0.026, 0.044, 0.026), 0x3A2A22, PAINT, Q(X, -0.35), 12, 8)
        h.pipe((s * 0.05, y + 0.146, 0.168), 0.027, 0.01, trim_, CLOTH, Q(X, 0.32), 14, k=6)
    pleated(h, CLOTH, (0, y, -0.035), [(0.098, 0.125), (0.096, 0.14), (0.084, 0.2), (0.077, 0.27), (0.058, 0.318), (0.034, 0.334)], 7, 0.03, [coat])
    h.pipe((0, y + 0.134, -0.035), 0.097, 0.0155, trim_, CLOTH, UP, 30, k=8)
    h.pipe((0, y + 0.328, -0.034), 0.047, 0.018, trim_, CLOTH, UP, 26, k=8)
    for i in range(3):
        h.ball((0, y + 0.29 - 0.045 * i, 0.043 + 0.008 * i), (0.0105,) * 3, 0xFFD35A, PAINT, n=9, k=6)
    # Arms thrown up for joy.
    for s in (-1, 1):
        h.tube([(s * 0.06, y + 0.292, -0.035), (s * 0.118, y + 0.33, -0.01), (s * 0.136, y + 0.415, 0.015)], [0.03, 0.029, 0.025], coat, CLOTH, 12)
        h.pipe((s * 0.136, y + 0.416, 0.015), 0.024, 0.0105, trim_, CLOTH, Q(Z, -s * 0.15) @ UP, 14, k=6)
        h.ball((s * 0.138, y + 0.446, 0.019), (0.025, 0.031, 0.022), 0x2C5AA8, CLOTH, n=12, k=8)
        h.ball((s * 0.118, y + 0.44, 0.03), (0.009, 0.017, 0.009), 0x2C5AA8, CLOTH, n=8, k=6)
    at = V((0, y + 0.415, -0.03))
    head(h, at, 0.082, 0xD9A04A, cheeks=0xEE6A5E)
    cap = at + V((0, 0.03, -0.006))
    pleated(h, CLOTH, cap, [(0.088, 0.0), (0.09, 0.02), (0.08, 0.05), (0.054, 0.08), (0.016, 0.098)], 18, 0.045, [0x2C5AA8, 0xFFFDF6])
    h.pipe(cap + V((0, 0.008, 0)), 0.0865, 0.015, 0xFFFDF6, CLOTH, Q(X, -0.08) @ UP, 32, k=8)
    r = Random(8)
    for i in range(34):
        a, b = r.random() * tau, r.uniform(-1, 1)
        d = V((cos(a) * (1 - b * b) ** 0.5, b, sin(a) * (1 - b * b) ** 0.5))
        h.ball(cap + V((0, 0.118, 0)) + d * 0.017, (0.012,) * 3, scale(0xFFFFFF, r.uniform(0.86, 1)), CLOTH, n=6, k=4)
    # A scarf that has not caught up yet.
    h.tube([(0.03, y + 0.325, -0.07), (0.07, y + 0.335, -0.13), (0.09, y + 0.31, -0.19), (0.12, y + 0.33, -0.24)], [0.014, 0.018, 0.018, 0.015], 0xFFD35A, CLOTH, 8)
    h.finish()


def granny():
    h = Model("Granny")
    disc(h, GREEN, 0xC9BCE6)
    y = 0.05
    for s in (-1, 1):
        h.ball((s * 0.036, y + 0.016, 0.1), (0.026, 0.018, 0.042), 0x3A2A22, PAINT, n=12, k=7)
    pleated(h, CLOTH, (0, y, 0), [(0.142, 0.014), (0.14, 0.03), (0.124, 0.13), (0.11, 0.24)], 13, 0.05, [0x4B3A5E, 0x554469])
    # The shawl is one big cloth round head and shoulders, bent forward.
    c = Clay((-0.2, 0.08, -0.2), (0.2, 0.68, 0.26), 0.0065)
    c.press((0, 0.27, -0.005), (0.142, 0.15, 0.128))
    c.press((0, 0.36, 0.012), (0.126, 0.1, 0.112), soft=0.06)
    c.press((0, 0.49, 0.052), (0.096, 0.105, 0.098), soft=0.05)
    c.press((0.1, 0.3, 0.075), (0.048, 0.06, 0.06), both=True, soft=0.05)
    p = c.p
    a = np.arctan2(p[..., 0], p[..., 2])
    c.d += 0.0055 * np.cos(11 * a + 9 * p[..., 1]) * np.clip((0.44 - p[..., 1]) * 6, 0, 1)
    c.carve((0, 0.487, 0.132), (0.071, 0.08, 0.075), soft=0.02)
    c.cut(p[..., 1] - 0.165 - 0.0275 * np.cos(4 * a) + 0.05 * np.cos(a), 0.01)
    pts, faces, no = c.skin(9000, 1)
    tones = []
    lilac, dark_, pale = 0xA79AC6, 0x6D5F94, 0xE9E1F4
    for q in pts:
        t = atan2(q[0], q[2])
        u, v = t * 5.2 + q[1] * 5, q[1] * 24 - abs(t) * 2.2
        k = lilac
        if u % 2 < 0.36 or v % 2 < 0.34:
            k = dark_
        if u % 2 > 1.05 and u % 2 < 1.18 or v % 2 > 1.05 and v % 2 < 1.17:
            k = pale
        tones.append(k)
    h.part(CLOTH, [(x, w + y - 0.05, z) for x, w, z in pts], faces, colors=tones, smooth=True, uv=[(q[0] * 3 + q[2] * 3, q[1] * 3) for q in pts])
    # Fringes along the hem.
    for i in range(46):
        t = tau * i / 46
        w = 0.165 + 0.0275 * cos(4 * t) - 0.05 * cos(t)
        k = 0.118 + 0.05 * w
        p0 = V((sin(t) * k * 1.08, w + y - 0.046, cos(t) * k * 0.98 - 0.004))
        h.tube([p0, p0 + V((sin(t) * 0.008, -0.018, cos(t) * 0.008)), p0 + V((sin(t) * 0.004, -0.04, cos(t) * 0.004))], [0.0035, 0.004, 0.0015], pale, ROPE, 4)
    at = V((0, y + 0.437, 0.08))
    head(h, at, 0.07, 0xE4E0E4, Q(X, 0.1), 0.9, True)
    for s in (-1, 1):
        h.ball(at + V((s * 0.036, 0.05, 0.032)), (0.036, 0.022, 0.03), 0xEDEAEE, PAINT, Q(Z, s * 0.5), 14, 8)
    # Stick in one hand, a small lantern in the other.
    hand(h, (0.108, y + 0.255, 0.142), 0.021)
    h.tube([(0.118, y + 0.002, 0.168), (0.108, y + 0.24, 0.146), (0.104, y + 0.3, 0.14), (0.088, y + 0.322, 0.13), (0.07, y + 0.306, 0.122)], [0.0085, 0.0095, 0.0105, 0.0105, 0.009], 0x7A4A2C, WOOD, 8)
    hand(h, (-0.1, y + 0.26, 0.142), 0.021)
    l = V((-0.106, y + 0.15, 0.162))
    h.tube([l + V((-0.028, 0.05, 0)), l + V((-0.018, 0.095, 0)), l + V((0.006, 0.108, -0.008)), l + V((0.018, 0.095, 0)), l + V((0.028, 0.05, 0))], 0.003, INK, IRON, 5)
    h.turn(IRON, l, [(0.034, -0.05), (0.036, -0.042), (0.026, -0.038)], INK, UP, 12)
    h.turn("Glow", l, [(0.022, -0.038), (0.029, 0.0), (0.022, 0.036)], 0xFFD890, UP, 14)
    for i in range(6):
        a = tau * i / 6
        h.rod(l + V((0.03 * cos(a), -0.04, 0.03 * sin(a))), l + V((0.03 * cos(a), 0.038, 0.03 * sin(a))), 0.0025, INK, IRON, n=5)
    h.turn(IRON, l, [(0.036, 0.036), (0.034, 0.042), (0.018, 0.058), (0.0, 0.062)], INK, UP, 14)
    h.finish()


def heart(h, at, s, colour, q=None, m=PAINT, thick=0.012):
    line = [(0.0, -0.95), (0.55, -0.35), (0.92, 0.12), (0.88, 0.52), (0.58, 0.74), (0.24, 0.66), (0.0, 0.36)]
    line += [(-x, y) for x, y in line[-2:0:-1]]
    plate(h, m, [(x * s, y * s) for x, y in line], [], 0, thick, colour, at, q)


def edelweiss(h, at, r, q):
    for i in range(9):
        a = tau * i / 9
        k = r * (1.0 if i % 2 else 0.78)
        h.ball(V(at) + q @ V((cos(a) * k * 0.55, sin(a) * k * 0.55, 0.004)), (k * 0.52, r * 0.17, r * 0.09), 0xFFFDF4, PAINT, q @ Q(Z, a), 10, 6)
    for i in range(7):
        a = tau * i / 7
        k = r * 0.2 if i else 0
        h.ball(V(at) + q @ V((cos(a) * k, sin(a) * k, r * 0.1)), (r * 0.12,) * 3, 0xF2B933, PAINT, n=8, k=5)


def motif(h, i, at, s):
    """The sign on the back wall of a niche, seen when its figure is out."""
    p = V(at)
    if i == 0:
        h.turn(PAINT, p, [(0.72 * s, 0.0), (0.6 * s, 0.018), (0, 0.02)], 0xFFF3C4, None, 28)
        for k in range(16):
            a = tau * k / 16
            b = s * (1.5 if k % 2 else 1.2)
            d = V((cos(a), sin(a), 0))
            n = V((-sin(a), cos(a), 0)) * 0.13 * s
            h.part(PAINT, [p + d * 0.84 * s + n + Z * 0.008, p + d * b + Z * 0.008, p + d * 0.84 * s - n + Z * 0.008], [(2, 1, 0)], 0xFFF3C4)
    if i == 1:
        for x, y, k in ((-0.8, 0.7, 1), (0.1, 0.95, 0.8), (0.85, 0.55, 1), (-0.35, -0.15, 0.85), (0.5, -0.3, 1), (-0.95, -0.65, 0.8)):
            line = [(0, 0.42), (0.11, 0.08), (0.16, -0.1), (0.1, -0.24), (0, -0.28), (-0.1, -0.24), (-0.16, -0.1), (-0.11, 0.08)]
            plate(h, PAINT, [(u * s * k, v * s * k) for u, v in line], [], 0, 0.01, 0xCFE4FF, p + V((x * s, y * s, 0)))
    if i == 2:
        for k in range(6):
            a = tau * k / 6
            d = V((cos(a), sin(a), 0))
            h.rod(p + Z * 0.006, p + d * 1.3 * s + Z * 0.006, 0.055 * s, 0x2C5AA8, PAINT, n=6)
            for f in (0.62, 0.92):
                for b in (-1, 1):
                    e = V((cos(a + b * 0.95), sin(a + b * 0.95), 0))
                    h.rod(p + d * f * s + Z * 0.006, p + d * f * s + e * 0.36 * s + Z * 0.006, 0.045 * s, 0x2C5AA8, PAINT, n=6)
    if i == 3:
        for k in range(4):
            y = (0.75 - 0.5 * k) * s
            h.tube([p + V(((u * 2.2 - 1.1) * s, y + 0.13 * s * sin(u * 9 + k * 1.4), 0.006)) for u in [j / 16 for j in range(17)]], 0.06 * s, 0xEFEAFA, PAINT, 6)


def shingled(h, corner, along, up, wide, tall, r):
    """Split shingles, silver where the weather gets at them."""
    along, up = V(along).normalized(), V(up).normalized()
    out = along.cross(up)
    row = 0.115
    rows = round(tall / row)
    row = tall / rows
    corner = V(corner)
    q = Matrix((along, up, out)).transposed().to_quaternion()
    h.part(WOOD, [corner, corner + along * wide, corner + along * wide + up * tall, corner + up * tall], [(0, 1, 2, 3)], 0x3A2A22)
    for j in range(rows):
        u = -r.uniform(0, 0.05)
        while u < wide - 0.012:
            w = min(r.uniform(0.07, 0.125), wide - u)
            a = max(0, u)
            c = r.choice([0x7B5B48, 0x8C6B55, 0x6B4D3D, 0x97796A, 0x7E6A60])
            if r.random() < 0.12:
                c = 0x6F7A52
            long = 0.24 + r.uniform(-0.012, 0.012)
            at = corner + along * (a + (u + w - a) / 2) + up * (j * row + long / 2 - 0.045 + r.uniform(-0.009, 0.009)) + out * 0.03
            h.box(at, (u + w - a - 0.006, long, 0.017), scale(c, r.uniform(0.86, 1.12)), WOOD, 0.0, q @ Q(X, -0.075) @ Q(Z, r.gauss(0, 0.012)))
            u += w


def house():
    d = dims["weatherHouse"]
    h = Model("WeatherHouse", d["at"], Q(Y, d["turn"]))
    r = Random(31)
    W, zf, zb = 2.5, 0.42, -0.72
    a = W / 2
    y0, ym, ye, yr = 0.13, 1.36, 2.52, 3.42
    doors = d["doors"]
    # A footing of fieldstones, and a broad step of oak along the front.
    x = -a - 0.12
    while x < a + 0.1:
        w = r.uniform(0.2, 0.36)
        for z, t in ((zf + 0.02, 0), (zb - 0.02, pi)):
            h.box((x + w / 2, 0.045, z), (w - 0.012, 0.2 + r.uniform(-0.02, 0.02), 0.2), scale(0xB9AEA4, r.uniform(0.8, 1.05)), STONE, 0.035, Q(Y, r.gauss(0, 0.03)))
        x += w
    for s in (-1, 1):
        z = zb
        while z < zf:
            w = r.uniform(0.2, 0.34)
            h.box((s * (a + 0.02), 0.045, z + w / 2), (0.2, 0.2, w - 0.012), scale(0xB9AEA4, r.uniform(0.8, 1.05)), STONE, 0.035)
            z += w
    for i in range(3):
        h.box((0, 0.105, zf + 0.17 + 0.165 * i), (W + 0.16, 0.05, 0.158), scale(HONEY, r.uniform(0.82, 1.0)), WOOD, 0.012)
    for x in (-1.1, 0, 1.1):
        h.box((x, 0.035, zf + 0.32), (0.12, 0.1, 0.5), scale(OAK, 0.8), WOOD, 0.01)
    # The front is one thick wall, so that the niches are truly deep.
    front = [(-a, y0), (a, y0), (a, ye), (0, yr), (-a, ye)]
    holes = [arch(dx, dy + 0.002, 0.68, 1.02, 0.34, 18) for dx, dy in doors]
    eyelet = arch(0, 2.72, 0.24, 0.24, 0.119, 10)
    plate(h, WOOD, front, holes + [eyelet], zf - 0.55, zf, OAK, shade=lambda x, y: 0.9 + 0.1 * (y > 1.3))
    plate(h, WOOD, front, [], zb, zb + 0.08, OAK)
    h.box((0, 2.84, zf - 0.02), (0.22, 0.22, 0.02), 0xFFD890, "Glow", 0.0)
    for s in (-0.5, 0.5):
        h.box((0, 2.84, zf + 0.012), (0.024 if s > 0 else 0.26, 0.26 if s > 0 else 0.024, 0.02), CREAM, PAINT, 0.004)
    # Log walls at the sides, notched over one another at the corners.
    n = 12
    for i in range(n):
        y = y0 + (ye - y0) * (i + 0.5) / n
        t = (ye - y0) / n - 0.006
        for s in (-1, 1):
            c = scale(OAK, r.uniform(0.9, 1.25))
            h.box((s * (a + 0.0), y, (zf + zb) / 2 + (0.05 if i % 2 else 0)), (0.17, t, zf - zb + (0.3 if i % 2 else 0.04)), c, WOOD, 0.035)
            if not i % 2:
                h.box((s * (a + 0.02), y, zf - 0.02), (0.36, t, 0.15), c, WOOD, 0.035)
    # Boards in the gable, planted on with round heads.
    for i in range(15):
        x = -a + 0.09 + i * (W - 0.18) / 14
        t = yr - abs(x) * (yr - ye) / a - 0.1
        if abs(x) < 0.17 or t < ye + 0.1:
            continue
        h.box((x, (ye + 0.02 + t) / 2, zf + 0.012), (0.13, t - ye - 0.02, 0.03), scale(0x8A5230, r.uniform(0.86, 1.1)), WOOD, 0.008)
    h.box((0, ye - 0.03, zf + 0.035), (W + 0.1, 0.1, 0.07), CREAM, PAINT, 0.014)
    for i in range(17):
        heart(h, (-a + 0.09 + i * (W - 0.18) / 16, ye - 0.035, zf + 0.068), 0.032, RED if i % 2 else GREEN)
    # Each niche has its colour, its sign and a carved frame.
    for i, ((dx, dy), line) in enumerate(zip(doors, holes)):
        h.box((dx, dy + 0.51, zf - 0.56), (0.76, 1.1, 0.03), niches[i], PAINT, 0.004)
        motif(h, i, (dx, dy + 0.62, zf - 0.543), 0.17)
        h.box((dx, dy - 0.012, zf - 0.26), (0.66, 0.03, 0.56), 0xB08256, WOOD, 0.004)
        ring = line[1:] + line[:1]
        trim(h, PAINT, ring, [(-0.012, -0.03), (-0.012, 0.03), (0.012, 0.046), (0.062, 0.046), (0.078, 0.03), (0.078, 0.0)], CREAM, False, at=(0, 0, zf))
        trim(h, PAINT, ring, [(0.03, 0.045), (0.034, 0.056), (0.046, 0.056), (0.05, 0.045)], [RED, 0x2A67B8, 0x3FA0C8, 0x7C6AB0][i], False, at=(0, 0, zf))
        # Painted buds follow the arch.
        for k in range(13):
            t = pi * (k + 0.5) / 13
            p = V((dx + cos(t) * 0.475, dy + 0.68 + sin(t) * 0.475, zf + 0.012))
            if k % 3 == 1:
                edelweiss(h, p, 0.05, Q())
            else:
                way = V((cos(t), sin(t), 0))
                side = V((-sin(t), cos(t), 0)) * (1 if k % 3 else -1)
                h.ball(p + side * 0.012, (0.036, 0.0145, 0.008), 0x5FA05A, PAINT, Q(Z, atan2((way * 0.5 + side).y, (way * 0.5 + side).x)), 10, 5)
    # The balcony on carved brackets, with a gap before each upper door.
    out = zf + 0.4
    for i in range(3):
        h.box((0, ym - 0.03, zf + 0.07 + 0.13 * i), (W + 0.2, 0.05, 0.125), scale(HONEY, r.uniform(0.85, 1.0)), WOOD, 0.01)
    h.box((0, ym - 0.07, out + 0.0), (W + 0.24, 0.13, 0.05), 0x8A3A2A, PAINT, 0.014)
    for i in range(25):
        h.ball((-a + W * i / 24, ym - 0.14, out + 0.004), (0.034, 0.03, 0.018), CREAM, PAINT, n=10, k=6)
    for x in (-a + 0.06, 0, a - 0.06):
        line = [(0, 0), (0.38, 0), (0.37, -0.06), (0.24, -0.1), (0.2, -0.2), (0.1, -0.24), (0.07, -0.38), (0, -0.42)]
        plate(h, WOOD, line, [], -0.045, 0.045, HONEY, at=(x, ym - 0.06, zf), rot=Q(Y, -half))
    rails = [(-a - 0.06, doors[2][0] - 0.36), (doors[2][0] + 0.36, doors[3][0] - 0.36), (doors[3][0] + 0.36, a + 0.06)]
    for x0, x1 in rails:
        h.box(((x0 + x1) / 2, ym + 0.4, out), (x1 - x0, 0.045, 0.06), CREAM, PAINT, 0.012)
        h.box(((x0 + x1) / 2, ym + 0.06, out), (x1 - x0, 0.035, 0.04), CREAM, PAINT, 0.01)
        n = max(1, round((x1 - x0) / 0.14))
        for i in range(n):
            x = x0 + (x1 - x0) * (i + 0.5) / n
            w = (x1 - x0) / n / 2 - 0.006
            line = [(-w, 0), (w, 0), (w, 0.09), (w * 0.55, 0.13), (w, 0.18), (w, 0.32), (-w, 0.32), (-w, 0.18), (-w * 0.55, 0.13), (-w, 0.09)]
            plate(h, PAINT, line, [[(0.0, 0.2), (0.016, 0.225), (0.022, 0.245), (0.012, 0.262), (0.0, 0.25), (-0.012, 0.262), (-0.022, 0.245), (-0.016, 0.225)]], -0.011, 0.011, 0x3F7F57, at=(x, ym + 0.07, out))
        for x in (x0, x1):
            h.box((x, ym + 0.23, out), (0.055, 0.46, 0.065), CREAM, PAINT, 0.012)
            h.ball((x, ym + 0.485, out), (0.034, 0.036, 0.034), RED, PAINT, n=14, k=8)
    flowers(h, 0, ym + 0.14, out + 0.03, 0.4, [0xE22B3B, 0xFF5A5F, 0xC81E3A], r, (0, 0, 0), None, 0.7, 0.1)
    for s in (-1, 1):
        h.box((s * (a + 0.07), ym + 0.4, zf + 0.2), (0.045, 0.045, 0.42), CREAM, PAINT, 0.012)
        for i in range(3):
            h.box((s * (a + 0.07), ym + 0.22, zf + 0.08 + 0.12 * i), (0.02, 0.32, 0.085), 0x3F7F57, PAINT, 0.006)
    # The thermometer that nobody needs, since the figures know better.
    h.box((0, 0.74, zf + 0.018), (0.17, 0.98, 0.034), CREAM, PAINT, 0.02)
    heart(h, (0, 1.17, zf + 0.034), 0.05, RED)
    h.rod((0, 0.36, zf + 0.05), (0, 1.07, zf + 0.05), 0.0165, 0xF4F8FF, "Lens", n=12)
    h.rod((0, 0.36, zf + 0.05), (0, 0.79, zf + 0.05), 0.0085, 0xD8232B, PAINT, n=10)
    h.ball((0, 0.345, zf + 0.052), (0.036, 0.036, 0.03), 0xD8232B, "Hide", n=18, k=10)
    for i in range(23):
        y = 0.43 + i * 0.028
        w = 0.034 if i % 5 == 0 else 0.018
        for s in (-1, 1):
            h.box((s * (0.03 + w / 2), y, zf + 0.0365), (w, 0.0045, 0.004), INK, PAINT, 0.0)
    for y in (0.29, 1.09):
        h.pipe((0, y + 0.02, zf + 0.05), 0.024, 0.006, white, BRASS, UP, 16, k=6)
    edelweiss(h, (0, 1.86, zf + 0.01), 0.13, Q())
    for s in (-1, 1):
        for k in range(4):
            t = 0.5 + 0.32 * k
            h.ball((s * 0.075 * (1 + k * 0.35), 1.86 - 0.12 - 0.05 * k, zf + 0.012), (0.055, 0.02, 0.01), [0x4B8F52, 0x3F7F57][k % 2], PAINT, Q(Z, s * (-0.5 - 0.25 * k)), 12, 6)
    h.tube([(0, 1.74, zf + 0.012), (0.015, 1.62, zf + 0.012), (-0.012, 1.5, zf + 0.012)], 0.0075, 0x3F7F57, PAINT, 6)
    roof(h, r, a, zf, zb, ye, yr)
    garden(h, r, a, zf)
    strip(h)
    h.finish()
    settle(h, "WeatherHouseSnow", d["at"], Q(Y, d["turn"]), 0.13, 0.028)


def roof(h, r, a, zf, zb, ye, yr):
    tan = (yr - ye) / a
    over, z0, z1 = 0.36, zb - 0.22, zf + 0.56
    wide = a + over
    low, top = V((wide, ye - over * tan + 0.09, 0)), V((0, yr + 0.09, 0))
    up = top - low
    for s in (1, -1):
        u = V((s * up.x, up.y, 0))
        shingled(h, (s * low.x, low.y, z1 if s > 0 else z0), -Z * s, u, z1 - z0, up.length + 0.02, r)
        # Sheathing seen from below, with rafters.
        mid = (V((s * low.x, low.y, 0)) + top) / 2
        n = V((s * up.y, abs(up.x), 0)).normalized()
        h.box((mid.x - n.x * 0.025, mid.y - n.y * 0.025, (z0 + z1) / 2), (up.length, 0.035, z1 - z0 - 0.02), HONEY, WOOD, 0.004, Q(Z, -s * atan2(yr - ye, a)))
        for i in range(6):
            z = z0 + 0.1 + (z1 - z0 - 0.2) * i / 5
            h.box((mid.x - n.x * 0.07, mid.y - n.y * 0.07, z), (up.length - 0.04, 0.075, 0.06), OAK, WOOD, 0.01, Q(Z, -s * atan2(yr - ye, a)))
    # Bargeboards cut into waves, painted white with red berries.
    tilt = atan2(yr - ye, a)
    long = up.length
    for s in (1, -1):
        k = 9
        lower = []
        for i in range(k):
            for j in range(8):
                f = (i + j / 8) / k
                lower.append((f * long, -0.055 - 0.05 * abs(sin(pi * j / 8)) ** 0.7))
        line = [(0, 0.05)] + lower + [(long, -0.055), (long, 0.05)]
        base = V((s * low.x, low.y, z1 + 0.015))
        if s > 0:
            q = Q(Z, pi - tilt)
            line = [(x, -y) for x, y in line]
        else:
            q = Q(Z, tilt)
        plate(h, PAINT, line, [], -0.015, 0.02, CREAM, base, q)
        for i in range(k):
            p = base + q @ V(((i + 0.5) / k * long, (0.055 if s > 0 else -0.055), 0.022))
            h.ball(p, (0.02, 0.02, 0.01), RED, PAINT, n=10, k=6)
            for b in (-1, 1):
                h.ball(p + q @ V((b * 0.034, (-0.02 if s > 0 else 0.02), -0.002)), (0.02, 0.009, 0.006), GREEN, PAINT, q @ Q(Z, b * 0.5), 8, 5)
        h.box(base + q @ V((long / 2, (-0.05 if s > 0 else 0.05), 0.01)), (long, 0.028, 0.055), 0x8A3A2A, PAINT, 0.008, q)
    h.box((0, yr + 0.12, (z0 + z1) / 2), (0.13, 0.07, z1 - z0 + 0.04), 0x6B4D3D, WOOD, 0.02)
    # A carved bird over oak leaves crowns the gable.
    p = V((0, yr + 0.0, z1 + 0.05))
    for i in range(7):
        t = pi * (0.5 + (i - 3) * 0.24)
        leafy(h, p + V((0, -0.02, 0.012 * (i % 2))), t, 0.3 - 0.025 * abs(i - 3), scale(0xA86A38, 0.9 + 0.08 * (i % 3)))
    c = Clay((-0.2, -0.16, -0.22), (0.2, 0.28, 0.26), 0.008)
    c.press((0, 0.03, 0), (0.075, 0.075, 0.115), rot=Q(X, -0.5))
    c.press((0, 0.12, 0.075), (0.052, 0.052, 0.056), soft=0.05)
    c.press((0, 0.12, 0.12), (0, 0.112, 0.165), 0.02, 0.003, soft=0.012)
    c.press((0, 0.0, -0.08), (0, -0.06, -0.19), 0.038, 0.018, soft=0.04)
    c.press((0.066, 0.045, -0.02), (0.022, 0.05, 0.095), rot=Q(X, -0.55), both=True, soft=0.012)
    pts, faces, no = c.skin(3000, 1)
    h.part(WOOD, [p + Q(Y, 0.5) @ (V(map(float, q)) + V((0, 0.2, -0.03))) for q in pts], faces, 0xC48A4E, uv=[(q[0] * 2 + q[2] * 2, q[1] * 2) for q in pts], smooth=True)
    for s in (-1, 1):
        h.ball(p + Q(Y, 0.5) @ V((s * 0.046, 0.335, 0.065)), (0.009,) * 3, INK, "Hide", n=8, k=6)
    # The chimney, for the stove inside.
    x, z = 0.62, zb + 0.35
    y = yr - x * tan
    for j in range(5):
        for k, (ox, oz, w, d_) in enumerate(((0, 0.09, 0.28, 0.1), (0, -0.09, 0.28, 0.1), (0.09, 0, 0.1, 0.1), (-0.09, 0, 0.1, 0.1))):
            h.box((x + ox, y + 0.02 + j * 0.105, z + oz), (w, 0.1, d_), scale(0xA9968A, r.uniform(0.82, 1.1)), STONE, 0.02)
    h.box((x, y + 0.53, z), (0.36, 0.045, 0.36), 0xB9AEA4, STONE, 0.016)


def leafy(h, at, turn, long, colour):
    """One lobed oak leaf in low relief."""
    n = 26
    edge = []
    for i in range(n + 1):
        f = i / n
        w = 0.3 * sin(pi * f**0.8) ** 0.8 * (0.72 + 0.34 * cos(f * tau * 3.2)) + 0.015
        edge.append((f * long, w * long))
    vs = [(x, w, 0.0) for x, w in edge] + [(x, 0, 0.03 * sin(pi * min(1, x / long)) + 0.012) for x, w in edge] + [(x, -w, 0.0) for x, w in edge]
    m = n + 1
    fs = []
    for i in range(n):
        fs += [(m + i, m + i + 1, i + 1, i), (2 * m + i, 2 * m + i + 1, m + i + 1, m + i)]
    tones = [scale(colour, 0.7)] * m + [scale(colour, 1.1)] * m + [scale(colour, 0.7)] * m
    h.part(WOOD, vs, fs, colors=tones, smooth=True, at=at, rot=Q(Z, turn), uv=[(x * 2, y * 2) for x, y, z in vs])


def garden(h, r, a, zf):
    """Pickets, a path of round stones, toadstools and hollyhocks."""
    posts = [(-1.5, 0.62), (-1.52, 0.95), (-1.44, 1.27), (-1.24, 1.54), (-0.95, 1.7), (-0.62, 1.76)]
    pts = [V((x, 0, z)) for x, z in posts]
    for p, q in zip(pts, pts[1:]):
        d = q - p
        t = Q(Y, atan2(-d.z, d.x))
        for y in (0.1, 0.27):
            h.box((p + q) / 2 + Y * (y - 0.03), (d.length + 0.03, 0.035, 0.022), CREAM, PAINT, 0.005, t)
        for i in range(3):
            c = p + d * ((i + 0.5) / 3)
            plate(h, PAINT, [(-0.034, -0.08), (0.034, -0.08), (0.034, 0.3), (0.0, 0.365), (-0.034, 0.3)], [], 0.012, 0.03, scale(CREAM, r.uniform(0.92, 1.03)), c, t @ Q(Z, r.gauss(0, 0.02)))
    for p in (pts[0], pts[-1]):
        h.box(p + Y * 0.17, (0.07, 0.5, 0.07), CREAM, PAINT, 0.012)
        h.ball(p + Y * 0.45, (0.045, 0.045, 0.045), RED, PAINT, n=14, k=8)
    # Beds of moss and grass.
    for i in range(150):
        x, z = r.uniform(-1.42, -0.55), r.uniform(0.95, 1.6)
        if hypot(x + 0.95, z - 0.85) > 0.76 or (x + 0.62) ** 2 + (z - 1.2) ** 2 < 0.03:
            continue
        leaf(h, (x, -0.02, z), (r.uniform(-0.5, 0.5), 1, r.uniform(-0.5, 0.5)), r.uniform(0.07, 0.16), 0.011, r.choice([0x5E8C4A, 0x7BA356, 0x4B7743, 0x93B565]))
    for x, z, s in ((-1.28, 1.2, 1.0), (-1.18, 1.31, 0.7), (-1.33, 1.05, 0.55), (-0.72, 1.55, 0.8)):
        h.turn(PAINT, (x, -0.02, z), [(0.034 * s, 0), (0.024 * s, 0.03), (0.021 * s, 0.1 * s), (0.03 * s, 0.12 * s)], 0xFFF9EC, UP, 14)
        h.turn(PAINT, (x, -0.02 + 0.11 * s, z), [(0.03 * s, 0.0), (0.082 * s, 0.0), (0.09 * s, 0.012 * s), (0.078 * s, 0.045 * s), (0.046 * s, 0.072 * s), (0, 0.082 * s)], 0xD8322C, UP, 24)
        for i in range(9):
            t, k = r.random() * tau, r.uniform(0.2, 0.85)
            h.ball((x + cos(t) * 0.075 * s * k, -0.02 + 0.11 * s + 0.08 * s * (1 - k * k) + 0.004, z + sin(t) * 0.075 * s * k), (0.0105 * s, 0.005 * s, 0.0105 * s), 0xFFFDF6, PAINT, n=8, k=4)
    # Hollyhocks lean on the corner of the house.
    for x, z, t, c in ((-1.48, 0.42, 1.15, 0xF25C7F), (-1.56, 0.3, 0.92, 0xFFFFFF), (-1.42, 0.55, 0.78, 0xC63B7C)):
        top = V((x + r.uniform(-0.05, 0.05), t, z + 0.05))
        h.tube([(x, 0, z), (x - 0.015, t * 0.5, z + 0.02), top], [0.013, 0.01, 0.004], 0x5E8C4A, LEAF, 6)
        for i in range(14):
            f = 0.3 + 0.68 * i / 13
            p = V((x, 0, z)).lerp(top, f)
            w = r.random() * tau
            blossom(h, p + V((cos(w) * 0.035, 0, abs(sin(w)) * 0.045)), 0.05 * (1.15 - 0.75 * f), scale(c, r.uniform(0.9, 1.05)), (cos(w), 0.25, abs(sin(w)) + 0.3), r)
        for i in range(8):
            w = r.random() * tau
            leaf(h, (x, 0.05 + 0.05 * i, z), (cos(w), 0.4, sin(w)), 0.16, 0.06, r.choice([0x4B7743, 0x5E8C4A]))
    # A barrel catches what runs from the roof.
    b = V((1.55, 0, 0.12))
    for i in range(14):
        t = tau * i / 14
        h.tube([b + V((cos(t) * k, y, sin(t) * k)) for k, y in ((0.17, 0.0), (0.198, 0.14), (0.207, 0.28), (0.198, 0.42), (0.176, 0.56))], 0.043, scale(0x9A6A44, r.uniform(0.86, 1.1)), WOOD, 6)
    for y, k in ((0.1, 0.236), (0.28, 0.25), (0.46, 0.236)):
        h.pipe(b + Y * y, k, 0.012, 0x3A3B45, IRON, UP, 32, k=6)
    h.turn("Lens", b + Y * 0.5, [(0.18, 0), (0, 0.001)], 0xBFD6E6, UP, 24)
    # Split logs under the eave.
    for j in range(6):
        for i in range(5):
            h.rod((1.32 + 0.0, 0.1 + 0.105 * j, -0.6 + 0.105 * i + 0.05 * (j % 2)), (1.62, 0.1 + 0.105 * j, -0.6 + 0.105 * i + 0.05 * (j % 2)), 0.05, r.choice([0xC79A66, 0xB98755, 0xD8B07C]), WOOD, n=9)


def hedgehog():
    """Lives between the toadstools and comes out when it likes."""
    d = dims["weatherHouse"]
    q = Q(Y, d["turn"])
    h = Model("Hedgehog", V(d["at"]) + q @ V((-0.96, -0.01, 1.32)), q @ Q(Y, 0.75))
    c = Clay((-0.14, -0.03, -0.2), (0.14, 0.22, 0.24), 0.0055)
    c.press((0, 0.085, -0.015), (0.09, 0.08, 0.13))
    c.press((0, 0.07, 0.1), (0.05, 0.05, 0.062), soft=0.05)
    c.press((0, 0.064, 0.13), (0, 0.058, 0.186), 0.031, 0.011, soft=0.02)
    c.press((0.043, 0.112, 0.092), (0.02, 0.022, 0.009), both=True, soft=0.008)
    c.press((0.05, 0.016, 0.07), (0.018, 0.018, 0.028), both=True, soft=0.015)
    c.press((0.056, 0.016, -0.07), (0.02, 0.018, 0.03), both=True, soft=0.015)
    pts, faces, no = c.skin(5200, 1)
    tones = []
    for x, y, z in pts:
        face = min(1, max(0, (z - 0.06) / 0.05))
        tones.append(scale(0xB98E68, 0.8 + 0.3 * face + 0.1 * noise(np.array([[x, y, z]]), 0.012)[0]))
    h.part("Hide", [tuple(map(float, p)) for p in pts], faces, colors=tones, smooth=True)
    h.ball((0, 0.061, 0.189), (0.0125, 0.011, 0.0115), 0x1A1418, "Hide", n=14, k=8)
    for s in (-1, 1):
        h.ball((s * 0.03, 0.088, 0.142), (0.0088, 0.0095, 0.0085), 0x120E14, "Hide", n=12, k=8)
        h.ball((s * 0.0325, 0.0915, 0.149), (0.0026,) * 3, white, "Hide", n=6, k=4)
    r = Random(77)
    n = 820
    for i in range(n):
        # Even rows over the back, combed towards the tail.
        t = (i + 0.5) / n
        up = 1 - 1.18 * t
        a = i * 2.39996
        d_ = V((cos(a) * (1 - up * up) ** 0.5, up, sin(a) * (1 - up * up) ** 0.5))
        if d_.z > 0.62 - 0.25 * abs(d_.y) or (d_.z > 0.3 and d_.y < 0.2):
            continue
        p = V((d_.x * 0.086, 0.085 + d_.y * 0.076, -0.015 + d_.z * 0.125))
        way = (V((d_.x, d_.y * 0.9 + 0.15, d_.z)) + V((0, 0.0, -0.75))).normalized()
        long = r.uniform(0.042, 0.06) * (0.72 if d_.z > 0.2 else 1)
        way = (way + V((r.gauss(0, 0.13), r.gauss(0, 0.13), r.gauss(0, 0.1)))).normalized()
        s = way.cross(X if abs(way.x) < 0.9 else Y).normalized()
        e = way.cross(s)
        w = 0.0026
        ring = [p + (s * cos(k * tau / 3) + e * sin(k * tau / 3)) * w for k in range(3)]
        mid = [q_ + way * long * 0.6 for q_ in ring]
        vs = ring + mid + [p + way * long]
        fs = [(k, (k + 1) % 3, (k + 1) % 3 + 3, k + 3) for k in range(3)] + [(k + 3, (k + 1) % 3 + 3, 6) for k in range(3)]
        h.part("Hide", vs, fs, colors=[0x4A3428] * 3 + [0x6B4C38] * 3 + [0xF0DCB8])
    h.finish()


def build():
    house()
    lady()
    gent()
    child()
    granny()
    hedgehog()
