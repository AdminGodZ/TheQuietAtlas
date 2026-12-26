"""Three pairs of old hawthorn trunks that lean on each other across a path."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from kit import lay, mesh
from paint import linear
from sculpt import Clay, curve, noise, ramp, rows

bark = 0x6E675C
deep = 0x2A2724
crust = 0xA9AD9C


def strands(c, r, side):
    """One trunk: a few sinews that wind around each other, as old thorns grow."""
    foot, lean = 0.8 + r.uniform(-0.02, 0.04), r.uniform(-0.03, 0.03)
    # Out from the root, a knee, and over to the other one.
    knots = [
        (foot + 0.03, -0.42, 0.0, 1.0),
        (foot, 0.02, 0.0, 1.0),
        (foot + 0.05 + lean, 0.42, r.uniform(-0.05, 0.05), 0.86),
        (foot - 0.07 + lean, 0.86, r.uniform(-0.06, 0.06), 0.8),
        (0.54, 1.24, r.uniform(-0.04, 0.04), 0.72),
        (0.27, 1.5, -0.05 * side, 0.58),
        (-0.06, 1.66, 0.07 * side, 0.42),
        (-0.38, 1.76, 0.05 * side, 0.2),
    ]
    core = curve(knots, 34)
    turns, start = r.uniform(2.6, 3.8), r.uniform(0, tau)
    for k in range(4):
        path = []
        for i, (x, y, z, fat) in enumerate(core):
            t = i / 33
            a = start + k * tau / 4 + turns * t + 0.5 * sin(t * 9 + k)
            out = (0.062 + 0.05 * max(0, 0.16 - t) / 0.16) * fat
            path.append((side * (x + out * cos(a)), y + 0.35 * out * sin(a) * t, z + out * sin(a), fat))
        for i, (a, b) in enumerate(zip(path, path[1:])):
            swell = 1 + 0.16 * sin(i * 1.3 + k * 2)
            c.press(a[:3], b[:3], 0.052 * a[3] * swell, 0.052 * b[3] * swell, soft=0.018)
    # Roots spread out like the toes of a bird.
    for k in range(6):
        a = k * tau / 6 + r.uniform(-0.3, 0.3)
        reach = r.uniform(0.17, 0.27)
        at = (side * foot + 0.05 * cos(a), 0.12, 0.05 * sin(a))
        mid = (side * foot + reach * 0.6 * cos(a), -0.02, reach * 0.6 * sin(a))
        end = (side * foot + reach * cos(a), -0.3, reach * sin(a))
        c.press(at, mid, 0.05, 0.036, soft=0.05)
        c.press(mid, end, 0.036, 0.018, soft=0.02)
    # Knees, stumps, and the first boughs of the crown.
    for i, long in ((9, 0.1), (15, 0.16), (20, 0.3), (24, 0.34), (28, 0.26)):
        x, y, z, fat = core[i]
        a = r.uniform(-0.5, 0.9) + (0.5 if i < 18 else 1.2)
        b = r.uniform(-0.6, 0.6)
        tip = (side * (x + long * cos(a)), y + long * sin(a), z + long * sin(b))
        bend = (side * (x + long * 0.5 * cos(a + 0.4)), y + long * 0.5 * sin(a + 0.4), z + long * 0.4 * sin(b))
        c.press((side * x, y, z), bend, 0.044 * fat + 0.008, 0.03 * fat + 0.006, soft=0.03)
        c.press(bend, tip, 0.03 * fat + 0.006, 0.012, soft=0.01)
    for _ in range(3):
        i = r.randrange(8, 20)
        x, y, z, fat = core[i]
        a = r.uniform(0, tau)
        c.carve((side * x + 0.11 * fat * cos(a), y, z + 0.11 * fat * sin(a)), (0.03, 0.045, 0.03), soft=0.02)


def build():
    for i in range(3):
        r = Random(300 + i)
        c = Clay((-1.16, -0.4, -0.4), (1.16, 2.12, 0.4), 0.0125)
        for side in (-1, 1):
            strands(c, r, side)
        p = c.p
        grain = noise(p * rows((1, 0.13, 1)), 0.03, 11 + i)
        c.d += 0.0055 * grain + 0.006 * noise(p, 0.09, 14 + i)
        p, f, n = c.skin(17000, 1)
        fine, mid = noise(p * rows((1, 0.2, 1)), 0.02, 17 + i), noise(p, 0.11, 20 + i)
        tone = np.tile(rows(linear(bark)), (len(p), 1))
        tone = lay(tone, deep, 0.75 * ramp(0.05, 0.7, fine) + 0.3 * ramp(0, 0.6, mid))
        tone = lay(tone, crust, 0.6 * ramp(0.2, 0.6, noise(p, 0.05, 23 + i) + 0.5 * mid) * ramp(-0.3, 0.6, n[:, 1] + 0.4))
        tone = lay(tone, deep, 0.6 * ramp(0.14, -0.05, p[:, 1]))
        mesh("Trunks%d" % i, p, f, tone, "Bark")
