"""A ring of old sarsens on the crown, and five seats with a sign."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from kit import chisel, lay, mesh
from paint import linear
from sculpt import Clay, noise, ramp, rows
from studio import Q, V, X, Y, Z, dims

rock = 0x8D8C8E
warm = 0xA59C8D
pale = 0xCBCCBC
gold = 0xA98F46
dark = 0x57565F


def lichen(p, n, seed, bald=0):
    """Old stone in clean air: grey crusts, a few golden rosettes, streaks of rain."""
    broad, mid = noise(p, 0.6, seed), noise(p, 0.17, seed + 1)
    fine = noise(p, 0.05, seed + 2)
    c = np.tile(rows(linear(rock)), (len(p), 1))
    c = lay(c, warm, 0.7 * ramp(-0.2, 0.6, broad))
    c = lay(c, dark, 0.5 * ramp(0.1, 0.6, noise(p * rows((1, 0.12, 1)), 0.12, seed + 3)) * ramp(0.8, 0.1, n[:, 1]))
    crust = ramp(0.16, 0.34, mid + 0.35 * fine + 0.2 * n[:, 1] - bald)
    c = lay(c, pale, 0.78 * crust)
    c = lay(c, gold, 0.6 * ramp(0.42, 0.55, noise(p, 0.21, seed + 5) + 0.3 * fine - bald) * ramp(-0.2, 0.5, n[:, 1]))
    return c * (1 + 0.1 * fine)[:, None]


def rough(c, seed, big=0.045, small=0.013):
    c.d += big * noise(c.p, 0.52, seed) + small * noise(c.p, 0.13, seed + 7) + 0.4 * small * noise(c.p, 0.05, seed + 8)


def menhir(name, size, seed, triangles=5200, lean=0.0, point=0.4):
    """A standing slab, split from its bed and never dressed. Its foot is in the ground."""
    w, h, d = size
    random = Random(seed)
    c = Clay((-w * 0.8 - 0.1, -0.5, -d * 0.8 - 0.1), (w * 0.8 + 0.1, h + 0.15, d * 0.8 + 0.1), max(0.02, h * 0.0125))
    c.d = np.max(np.abs(c.p - rows((0, h / 2 - 0.3, 0))) - rows((w / 2, h / 2 + 0.3, d / 2)), axis=-1)
    y = c.p[..., 1] / h
    # Narrower towards the top, with one shoulder lower than the other.
    c.d = np.maximum(c.d, np.abs(c.p[..., 0] - lean * y * w) - w * (0.5 - 0.16 * y * y))
    chisel(c, (point, 1, 0.1), h * 0.93, 0.08)
    chisel(c, (-1.3 * point, 1, -0.15), h * 0.97, 0.08)
    for _ in range(9):
        a = random.uniform(0, tau)
        n = (cos(a) / w, random.uniform(-0.25, 0.35), sin(a) / d)
        l = (n[0] ** 2 + n[1] ** 2 + n[2] ** 2) ** 0.5
        reach = 0.5 * (abs(cos(a)) + abs(sin(a))) / l * random.uniform(0.86, 1.02) + n[1] / l * h * 0.5
        chisel(c, n, reach, 0.05)
    # Hollows where water stands in winter.
    for _ in range(5):
        a = random.choice((0, pi)) + random.gauss(0, 0.5)
        at = (0.5 * w * sin(a) * 0.8, random.uniform(0.25, 0.95) * h, 0.5 * d * cos(a) * 1.05)
        k = random.uniform(0.05, 0.12)
        c.carve(at, (k, k * random.uniform(0.8, 1.8), k * 0.7), soft=0.05)
    rough(c, seed)
    p, f, n = c.skin(triangles, 1)
    mesh(name, p, f, lichen(p, n, seed), "Sarsen")


def gate():
    """Two uprights still carry their lintel."""
    c = Clay((-1.35, -0.5, -0.5), (1.35, 2.55, 0.5), 0.028)
    for x, w, lean in ((-0.72, 0.5, 0.05), (0.74, 0.56, -0.04)):
        q = c.p - rows((x, 0.7, 0))
        q[..., 0] -= lean * c.p[..., 1]
        d = np.max(np.abs(q) - rows((w / 2 - 0.05, 1.2, 0.17)), axis=-1) - 0.05
        d = np.maximum(d, np.abs(q[..., 0]) - w * (0.5 - 0.06 * q[..., 1]))
        c.d = np.minimum(c.d, d)
    q = c.p - rows((0.02, 2.1, 0.01))
    bow = 0.05 * (c.p[..., 0] / 1.2) ** 2
    c.d = np.minimum(c.d, np.max(np.abs(q + np.stack((bow * 0, bow, bow * 0), -1)) - rows((1.12, 0.15, 0.2)), axis=-1) - 0.05)
    chisel(c, (1, 0.5, 0.2), 2.0, 0.06)
    chisel(c, (-1, 0.8, 0.1), 2.45, 0.06)
    rough(c, 61, 0.035)
    p, f, n = c.skin(9000, 1)
    mesh("Gate", p, f, lichen(p, n, 61), "Sarsen")


# The flat face of a seat, its height above the ground in front, and the sign on it.
face, sign_at, sign_size = 0.44, 0.24, 0.43


def seat(i, strokes):
    """A low broad stone. Something small has polished the top by sitting there."""
    random = Random(80 + i)
    c = Clay((-0.92, -0.85, -0.62), (0.92, 0.98, 0.62), 0.0155)
    w = 0.69 + 0.04 * random.uniform(-1, 1)
    c.d = np.max(np.abs(c.p - rows((0, -0.05, 0))) - rows((w - 0.09, 0.71, face - 0.09)), axis=-1) - 0.09
    chisel(c, (random.uniform(-0.04, 0.04), 1, 0.05), 0.735, 0.09)
    for _ in range(8):
        a = random.choice((-1, 1)) * random.uniform(0.62, 2.4)
        n = (sin(a), random.uniform(-0.1, 0.42), 0.55 * cos(a))
        chisel(c, n, 0.665 * random.uniform(0.93, 1.06) + 0.1 * n[1], 0.05)
    for s in (-1, 1):
        chisel(c, (s, 0.62 + 0.16 * random.random(), 0.12), 0.9 + 0.05 * random.random(), 0.06)
    x, y, z = np.moveaxis(c.p, -1, 0)
    # The dressed face stays flat, the rest is as rough as it was found.
    dressed = ramp(face - 0.16, face - 0.02, z) * ramp(0.8, 0.5, np.hypot(x, y - sign_at))
    polish = np.maximum(dressed * 0.85, 0.75 * ramp(0.66, 0.74, y) * ramp(0.5, 0.3, np.abs(x)))
    keep = 1 - polish
    c.d += keep * (0.05 * noise(c.p, 0.47, 70 + i) + 0.017 * noise(c.p, 0.13, 77 + i)) + 0.004 * noise(c.p, 0.05, 90)
    c.carve((0, 0.86, -0.04), (0.42, 0.16, 0.34), soft=0.08)
    for line in strokes:
        for (ax, ay, aw), (bx, by, bw) in zip(line, line[1:]):
            a = (ax * sign_size, ay * sign_size + sign_at, face + 0.008)
            b = (bx * sign_size + 1e-4, by * sign_size + sign_at, face + 0.008)
            c.carve(a, b, aw * sign_size + 0.012, bw * sign_size + 0.012, soft=0.012)
    p, f, n = c.skin(11000, 1)
    colour = lichen(p, n, 70 + i, 0.16 * ramp(0.75, 0.5, np.hypot(p[:, 0], p[:, 1] - sign_at)) * (p[:, 2] > 0.3))
    # Generations of paws and feet.
    colour = lay(colour, 0xB8B2A8, 0.5 * ramp(0.62, 0.7, p[:, 1]) * ramp(0.45, 0.2, np.abs(p[:, 0])))
    mesh("Seat%d" % i, p, f, colour, "Sarsen")


def hours():
    """Twelve small white stones, one for each place of the shadow."""
    for i in range(3):
        random = Random(40 + i)
        c = Clay((-0.24, -0.25, -0.22), (0.24, 0.52, 0.22), 0.0125)
        c.press((0, -0.2, 0), (random.gauss(0, 0.02), 0.26, 0), 0.155, 0.1, soft=0.1)
        for _ in range(9):
            a = random.uniform(0, tau)
            chisel(c, (cos(a), random.uniform(0.05, 0.9), sin(a)), random.uniform(0.12, 0.2), 0.022)
        c.d += 0.007 * noise(c.p, 0.09, 41 + i)
        p, f, n = c.skin(900, 1)
        colour = np.tile(rows(linear(0xEFEDE6)), (len(p), 1))
        colour = lay(colour, 0xB9BDC2, 0.5 * ramp(0, 0.6, noise(p, 0.08, 45 + i)))
        mesh("Hour%d" % i, p, f, colour, "Quartz")


def build():
    menhir("Needle", (0.78, 3.25, 0.5), 7, 8000, 0.12, 0.55)
    for i, size in enumerate(
        [(0.8, 1.75, 0.4), (0.95, 1.45, 0.45), (0.62, 1.95, 0.42), (1.05, 1.2, 0.5), (0.7, 1.6, 0.38)]
    ):
        menhir("Elder%d" % i, size, 11 + 9 * i, 4600, (-1) ** i * 0.1, 0.25 + 0.12 * (i % 3))
    gate()
    for i, strokes in enumerate(dims["signs"]):
        seat(i, strokes)
    hours()
