"""Where the fiddler crab lives: a slice of cork, afloat in the round eye of the
east hole, with the things on it that it has collected. The water is Y 0."""

from math import cos, pi, sin, tau
import numpy as np
import form
import whelk
from mesh import Shell, blend, noise, tone

CORK, BURNT = tone(0xC79A62), tone(0x6B4326)
R = 0.37


def hollow(r):
    """The cork is worn down in the middle by a sleeping crab."""
    return 0.105 - 0.05 * np.exp(-((r / 0.2) ** 4))


def cork(s):
    n = 96
    a = np.arange(n) * tau / n
    round_ = 1 + 0.012 * np.sin(3 * a + 1) + 0.008 * np.sin(7 * a)
    # One bite is missing from the edge.
    round_ -= 0.05 * np.exp(-(((a - 4.1) / 0.13) ** 2))
    rows, tones = [], []
    profile = [(f * R, None) for f in np.linspace(0.01, 0.94, 26)] + [(R * 0.965, 0.102), (R * 0.985, 0.096), (R * 0.997, 0.08), (R * 1.0, 0.055), (R * 1.004, 0.02), (R * 1.0, -0.02), (R * 0.97, -0.07), (R * 0.9, -0.09)]
    for r, y in profile:
        p = np.c_[r * round_ * np.cos(a), np.full(n, hollow(r) if y is None else y), r * round_ * np.sin(a)]
        # Cork is full of short dark pores.
        pore = form.ramp(0.62, 0.72, noise(p * (1, 1, 2.6), 0.022, 21))
        p[:, 1] -= 0.006 * pore * (y is None) * form.ramp(0.02, 0.08, r)
        g = noise(p, 0.12, 22)
        c = blend(blend(CORK, tone(0xE0BC85), g), BURNT, 0.75 * pore * form.ramp(0.01, 0.06, r))
        # A faint ring for every year the tree was left in peace.
        c = c * (1 - 0.13 * np.maximum(0, np.sin(p[:, 2:3] * 95 + 4 * g[:, None])) ** 3)
        wet = form.ramp(0.05, 0.0, p[:, 1])
        rows.append(p)
        tones.append(blend(c, c * 0.45, wet))
    s.loft("Pale", rows, np.array(tones), caps=(True, False), flip=True)


def down(s):
    """A curled breast feather to sleep on."""
    t = np.linspace(0, 1, 60)
    bend = 0.55 + 2.1 * t
    spine = np.c_[0.17 * np.cos(bend) - 0.02, 0.072 + 0.05 * t**2, 0.17 * np.sin(bend) - 0.06]
    s.tube("Pale", spine[::3], 0.0045 * (1 - 0.8 * t[::3]), 0xF4E6C6, 6)
    for side in (-1, 1):
        wide = 0.085 * np.sin(np.clip(t, 0, 1) ** 0.6 * pi) ** 0.6
        out = np.c_[np.cos(bend), 0 * t, np.sin(bend)] * side
        rows, tones = [], []
        for f in np.linspace(0, 1, 6):
            q = spine + out * (wide * f)[:, None]
            q[:, 1] += 0.03 * f * f + 0.008 * np.sin(t * 60) * f
            rows.append(q)
            tones.append(blend(tone(0xFFFFFF), tone(0xC9BFAE), 0.5 * f + 0.4 * np.maximum(0, np.sin(t * 95)) * f))
        s.loft("Feather", rows, np.array(tones), closed=False)


def treasures(s):
    # A pearl.
    lay = 0.105
    b = np.linspace(-pi / 2, pi / 2, 26)
    s.turn("Nacre", (0.2, lay + 0.045, 0.16), (0.1, 1, 0.1), [(0.05 * cos(q), 0.05 * sin(q)) for q in b], 0xF7F0E4, 36)
    # A chip of green bottle glass, worn round by the sea.
    n = 40
    a = np.arange(n) * tau / n
    rows = []
    for q in np.linspace(-pi / 2, pi / 2, 14):
        k = abs(cos(q)) ** 0.55
        r = 0.062 * (1 + 0.16 * np.cos(2 * a + 0.6) + 0.09 * np.cos(3 * a)) * k
        rows.append(np.c_[-0.235 + 1.25 * r * np.cos(a), lay + 0.02 + 0.022 * sin(q) + 0.008 * np.cos(a), 0.1 + r * np.sin(a)])
    s.loft("Cornea", rows, np.stack([np.tile(blend(tone(0x3E9C86), tone(0xA8E3CB), f), (n, 1)) for f in np.linspace(0.1, 0.9, 14)]), caps=(True, True), flip=True)
    # A periwinkle no bigger than its own eye.
    ring = np.arange(20) * tau / 20
    k = 0.13
    rows, tones = [], []
    c, d = cos(0.8), sin(0.8)
    for t in whelk.END * np.linspace(0, 1, 170) ** 0.62:
        p, g, _ = whelk.whorl(t, ring)
        p = p * k
        q = np.c_[p[:, 0], p[:, 1] * c - p[:, 2] * d, p[:, 1] * d + p[:, 2] * c]
        rows.append(q + (-0.12, lay + 0.105, 0.235))
        band = form.ramp(0.3, 0.7, 0.5 + 0.5 * np.sin(ring * 3))
        tones.append(blend(blend(tone(0xE9B23C), tone(0x8A4A1C), band), tone(0xFFF0CF), 0.4 * g * (1 - band)))
    s.loft("Shell", rows, np.array(tones), caps=(True, True), flip=False)
    # A brass tack, stuck in to hang things on.
    s.turn("Gilt", (0.06, lay - 0.005, 0.285), (0.12, 1, 0.1), [(0.007, 0), (0.007, 0.05), (0.03, 0.05), (0.034, 0.055), (0.026, 0.066), (0, 0.072)], 0xE2AE55, 24)


def build():
    s = Shell("Nest")
    cork(s)
    down(s)
    treasures(s)
    s.finish()
