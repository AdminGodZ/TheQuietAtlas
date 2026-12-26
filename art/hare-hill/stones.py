"""A ring of old sarsens on the crown, and five seats with a sign."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from kit import cells, chisel, lay, mesh, whole
from paint import linear
from sculpt import Clay, bell, noise, ramp, rows
from studio import dims

rock = 0x8A8A8C
warm = 0x9F978A
pale = 0xC4C8BA
gold = 0xB08A34
moss = 0x59664A
dark = 0x4B4B53


def lichen(p, n, seed, bald=0):
    """Old stone in clean air: grey rosettes with a pale rim, a little gold, streaks of rain."""
    x, y, z = p.T
    broad, mid = noise(p, 0.6, seed), noise(p, 0.17, seed + 1)
    fine = noise(p, 0.045, seed + 2)
    c = np.tile(rows(linear(rock)), (len(p), 1))
    c = lay(c, warm, 0.7 * ramp(-0.2, 0.6, broad))
    c = lay(c, dark, 0.5 * ramp(0.1, 0.6, noise(p * rows((1, 0.1, 1)), 0.1, seed + 3)) * ramp(0.8, 0.1, n[:, 1]))
    # Rosettes of three sizes, thicker where the weather comes from.
    for size, colour, share, k in ((0.21, pale, 0.42, 1), (0.1, pale, 0.4, 2), (0.085, gold, 0.07, 3)):
        side = np.abs(n[:, 2]) > np.abs(n[:, 0])
        u = np.where(side, x, z) / size + 9 * k + 0.4 * mid
        v = np.where(np.abs(n[:, 1]) > 0.8, x + z, y) / size + 7 * k + 0.4 * fine
        pick, du, dv = cells(u, v, seed + 40 + k)
        r = np.random.default_rng(seed + 50 + k).random((4096, 2))
        grown = r[pick, 0] < share * (0.8 + 0.7 * np.clip(n[:, 1] + 0.3 * broad, -0.6, 1))
        reach = 0.2 + 0.3 * r[pick, 1]
        d = np.hypot(du, dv) + 0.13 * fine + 0.12 * mid
        disc = ramp(reach, reach * 0.86, d) * grown * np.clip(1 - bald, 0, 1)
        rim = 0.55 + 0.45 * ramp(reach * 0.45, reach * 0.9, d)
        c = lay(c, colour, 0.8 * disc * rim)
    c = lay(c, moss, 0.55 * ramp(0.5, 0.95, n[:, 1]) * ramp(0.1, 0.5, mid + 0.4 * broad) * np.clip(1 - bald, 0, 1))
    c = lay(c, moss, 0.6 * ramp(0.22 + 0.1 * mid, 0.02, y))
    return c * (1 + 0.09 * fine)[:, None]


def weather(c, seed, strength=1.0, keep=1.0):
    """What ten thousand winters leave: swellings, hollows, pits and hairline cracks."""
    r = Random(seed)
    p = c.p
    lumps = 0.055 * noise(p, 0.5, seed) + 0.022 * noise(p, 0.19, seed + 7) + 0.006 * noise(p, 0.055, seed + 8)
    pits = 0.02 * ramp(0.42, 0.85, noise(p, 0.05, seed + 9)) + 0.03 * ramp(0.5, 0.9, noise(p, 0.12, seed + 10))
    c.d += (strength * keep * (lumps + pits)).astype(np.float32)
    for _ in range(3):
        a, b = r.uniform(0, tau), r.uniform(-0.5, 0.5)
        n = rows((cos(a) * cos(b), sin(b), sin(a) * cos(b)))
        at = p @ n - r.uniform(-0.25, 0.25) - r.uniform(0, 0.5) * n[1]
        at = at + 0.07 * noise(p, 0.25, seed + 11) + 0.02 * noise(p, 0.07, seed + 12)
        here = ramp(0.05, 0.45, noise(p, 0.7, seed + 13 + _))
        c.d += (keep * 0.035 * np.exp(-((at / 0.012) ** 2)) * here).astype(np.float32)


def slab(p, w, h, d, r, lean=0.0, taper=0.2):
    """A rounded slab: distance to a cushion whose waist and shoulders vary with the height."""
    t = np.clip(p[..., 1] / h, -0.2, 1.1)
    k = [r.uniform(0, tau) for _ in range(4)]
    a = w / 2 * (1 - taper * t * t) * (1 + 0.06 * np.sin(4.1 * t + k[0]) + 0.03 * np.sin(9 * t + k[1]))
    b = d / 2 * (1 - 0.7 * taper * t * t) * (1 + 0.08 * np.sin(3.3 * t + k[2]) + 0.04 * np.sin(8 * t + k[3]))
    x = p[..., 0] - lean * w * t - 0.03 * w * np.sin(5 * t + k[2])
    z = p[..., 2] - 0.04 * d * np.sin(4 * t + k[1])
    q = (np.abs(x / a) ** 3.4 + np.abs(z / b) ** 3) ** (1 / 3.2)
    return (q - 1) * np.minimum(a, b)


def menhir(name, size, seed, triangles=15000, lean=0.0, point=0.4, voxel=0.015):
    """A standing slab, split from its bed and never dressed. Its foot is in the ground."""
    w, h, d = size
    r = Random(seed)
    c = Clay((-w * 0.75 - 0.1, -0.6, -d * 0.75 - 0.12), (w * 0.75 + 0.1, h + 0.12, d * 0.75 + 0.12), voxel)
    c.d = slab(c.p, w, h, d, r, lean).astype(np.float32)
    chisel(c, (point, 1, 0.12), h * 0.94, 0.16)
    chisel(c, (-1.4 * point, 1, -0.2), h * 0.98, 0.14)
    # One shoulder has gone, and there are holes where roots once grew through the bed.
    s = r.choice((-1, 1))
    c.carve((s * w * 0.52, h * r.uniform(0.72, 0.86), 0), (w * 0.2, h * 0.09, d * 0.7), soft=0.12)
    for _ in range(9):
        front = r.random() < 0.7
        k = r.uniform(0.045, 0.12)
        at = (r.uniform(-0.42, 0.42) * w, r.uniform(0.12, 0.95) * h, (0.5 if r.random() < 0.5 else -0.5) * d)
        if not front:
            at = (r.choice((-0.5, 0.5)) * w, at[1], r.uniform(-0.3, 0.3) * d)
        c.carve(at, (k, k * r.uniform(0.8, 2.1), k * 0.75), soft=0.06)
    # Rain has run down from the top for so long that it has cut its own gutters.
    a = np.arctan2(c.p[..., 2] / d, c.p[..., 0] / w)
    runs = np.maximum(0, np.sin(a * 9 + 1.5 * noise(c.p, 0.6, seed + 20))) ** 2
    sides = ramp(0.55, 0.95, np.hypot(c.p[..., 0] * 2 / w, c.p[..., 2] * 2 / d))
    c.d += (0.024 * runs * sides * ramp(h * 0.55, h * 0.9, c.p[..., 1])).astype(np.float32)
    weather(c, seed)
    p, f, n = whole(*c.skin(triangles, 1))
    mesh(name, p, f, lichen(p, n, seed), "Sarsen")


def gate():
    """Two uprights still carry their lintel."""
    c = Clay((-1.4, -0.6, -0.5), (1.4, 2.6, 0.5), 0.0165)
    r = Random(61)
    for x, w, lean in ((-0.72, 0.52, 0.1), (0.74, 0.58, -0.08)):
        q = c.p - rows((x, 0, 0))
        d = slab(q, w, 2.05, 0.42, r, lean, 0.12)
        c.d = np.minimum(c.d, np.maximum(d, q[..., 1] - 2.02)).astype(np.float32)
    q = c.p - rows((0.02, 2.17, 0.01))
    bow = 0.05 * (c.p[..., 0] / 1.2) ** 2
    beam = (np.abs(q[..., 0] / 1.2) ** 5 + np.abs((q[..., 1] + bow) / 0.21) ** 3 + np.abs(q[..., 2] / 0.27) ** 3) ** (1 / 3)
    c.d = np.minimum(c.d, (beam - 1) * 0.2).astype(np.float32)
    for _ in range(12):
        k = r.uniform(0.04, 0.1)
        x = r.choice((-0.72, 0.74)) + r.uniform(-0.2, 0.2)
        c.carve((x, r.uniform(0.2, 2.3), r.choice((-0.23, 0.23))), (k, k * 1.4, k * 0.7), soft=0.05)
    weather(c, 61, 0.7)
    p, f, n = whole(*c.skin(22000, 1))
    mesh("Gate", p, f, lichen(p, n, 61), "Sarsen")


# The flat face of a seat, the middle of its sign above the ground in front, and the size
# of that sign. src/levels/hare-hill/stones.ts repeats them.
face, sign_at, sign_size, groove = 0.47, 0.34, 0.47, 0.07


def seat(i, strokes):
    """A low broad stone. Something small has polished the top by sitting there."""
    r = Random(80 + i)
    c = Clay((-1.02, -0.85, -0.7), (1.02, 1.05, 0.66), 0.0125)
    x, y, z = c.p[..., 0], c.p[..., 1], c.p[..., 2]
    k = [r.uniform(0, tau) for _ in range(3)]
    a = 0.8 * (1 - 0.1 * ramp(0.1, 0.9, y)) * (1 + 0.035 * np.sin(5 * y + k[0]))
    b = face * (1 + 0.05 * np.sin(3 * x + k[1]))
    q = (np.abs(x / a) ** 4.5 + np.abs(z / b) ** 7) ** (1 / 5)
    c.d = ((q - 1) * 0.5).astype(np.float32)
    chisel(c, (r.uniform(-0.07, 0.07), 1, 0.06), 0.84, 0.13)
    for s in (-1, 1):
        chisel(c, (s, 0.7 + 0.3 * r.random(), r.uniform(-0.1, 0.2)), 1.1 + 0.07 * r.random(), 0.12)
    # The dressed face stays flat, the rest is as rough as it was found.
    dressed = ramp(face - 0.2, face - 0.05, z) * ramp(0.86, 0.6, np.hypot(x, 1.1 * (y - sign_at)))
    polish = np.maximum(dressed * 0.9, 0.8 * ramp(0.72, 0.82, y) * ramp(0.55, 0.34, np.abs(x)))
    c.d = np.where(dressed > 0.02, np.maximum(c.d, z - face + 0.012 * noise(c.p, 0.3, 91 + i)), c.d).astype(np.float32)
    for _ in range(7):
        h = r.uniform(0.05, 0.11)
        s = r.choice((-1, 1))
        c.carve((s * r.uniform(0.62, 0.8), r.uniform(0, 0.75), r.uniform(-0.3, 0.42)), (h, h * 1.5, h), soft=0.06)
    weather(c, 70 + i, 0.85, 1 - polish)
    # A shallow bowl on top, just the size of a hare.
    c.carve((0, 0.98, -0.04), (0.46, 0.18, 0.36), soft=0.1)
    for line in strokes:
        for (ax, ay, aw), (bx, by, bw) in zip(line, line[1:]):
            ra, rb = aw * sign_size + 0.014, bw * sign_size + 0.014
            za, zb = face + max(-0.012, ra - groove), face + max(-0.012, rb - groove)
            c.carve(
                (ax * sign_size, ay * sign_size + sign_at, za),
                (bx * sign_size + 1e-4, by * sign_size + sign_at, zb),
                ra,
                rb,
                soft=0.01,
            )
    p, f, n = whole(*c.skin(26000, 1))
    clear = ramp(0.86, 0.6, np.hypot(p[:, 0], 1.1 * (p[:, 1] - sign_at))) * (p[:, 2] > 0.25)
    colour = lichen(p, n, 70 + i, 0.92 * clear)
    colour = lay(colour, 0x7E7E82, 0.45 * clear)
    # Generations of paws and feet.
    colour = lay(colour, 0xB8B2A8, 0.5 * ramp(0.7, 0.8, p[:, 1]) * ramp(0.5, 0.25, np.abs(p[:, 0])))
    mesh("Seat%d" % i, p, f, colour, "Sarsen")


def hours():
    """Twelve small white stones, one for each place of the shadow."""
    for i in range(3):
        random = Random(40 + i)
        c = Clay((-0.24, -0.25, -0.22), (0.24, 0.52, 0.22), 0.0105)
        c.press((0, -0.2, 0), (random.gauss(0, 0.02), 0.26, 0), 0.155, 0.1, soft=0.1)
        for _ in range(9):
            a = random.uniform(0, tau)
            chisel(c, (cos(a), random.uniform(0.05, 0.9), sin(a)), random.uniform(0.12, 0.2), 0.03)
        c.d += 0.009 * noise(c.p, 0.09, 41 + i)
        p, f, n = c.skin(1800, 1)
        colour = np.tile(rows(linear(0xEFEDE6)), (len(p), 1))
        colour = lay(colour, 0xB9BDC2, 0.5 * ramp(0, 0.6, noise(p, 0.08, 45 + i)))
        mesh("Hour%d" % i, p, f, colour, "Quartz")


def build():
    menhir("Needle", (0.92, 3.6, 0.6), 7, 30000, 0.14, 0.5, 0.0165)
    for i, size in enumerate(
        [(0.9, 1.75, 0.5), (1.05, 1.45, 0.55), (0.72, 1.95, 0.5), (1.15, 1.2, 0.6), (0.78, 1.6, 0.48)]
    ):
        menhir("Elder%d" % i, size, 11 + 9 * i, 13000, (-1) ** i * 0.1, 0.25 + 0.12 * (i % 3))
    gate()
    for i, strokes in enumerate(dims["signs"]):
        seat(i, strokes)
    hours()
