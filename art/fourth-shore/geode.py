"""Hollows in the polished flank, lined with crystals. The mouth lies in the plane
z = 0 and looks towards +z. The browser cuts the same oval out of the flank."""

from math import cos, pi, sin, tau
import numpy as np
from mesh import Shell, blend, noise, ramp, tone, unit

WIDE, HIGH, DEEP = 0.92, 0.56, 0.68


def mouth(a):
    """The rim is not a perfect oval. src/levels/fourth-shore/hollows.ts draws the same."""
    return 1 + 0.055 * np.sin(2 * a + 0.7) + 0.04 * np.sin(3 * a + 2.1) + 0.022 * np.sin(5 * a)


def prism(s, at, way, long, wide, r, root, colour, tip=0.36):
    """A quartz crystal: six sides, not quite alike, and a point that leans. Every
    face takes the light in its own way, so that each stays a face from afar."""
    way = unit(way)
    u = unit(np.cross(way, (0.31, 0.9, 0.2)))
    v = np.cross(way, u)
    a = np.arange(6) * tau / 6 + r.uniform(0, 1)
    k = wide * r.uniform(0.82, 1.15, 6)
    ring = np.outer(np.cos(a) * k, u) + np.outer(np.sin(a) * k, v)
    lean = (u * r.uniform(-0.3, 0.3) + v * r.uniform(-0.3, 0.3)) * wide
    base, neck, top = np.asarray(at) + ring * 0.9, np.asarray(at) + way * long * (1 - tip) + ring, np.asarray(at) + way * long + lean
    glance = r.uniform(0.45, 1.25, 6)
    glance[r.integers(6)] = 1.7
    for i in range(6):
        j = (i + 1) % 6
        c = np.array([root * 0.4, root * 0.4, colour * 0.7, colour * 0.7]) * glance[i]
        s.add("Crystal", [base[i], base[j], neck[j], neck[i]], [(0, 1, 2, 3)], c, extra=np.array([0.1, 0.1, 0.8, 0.8]))
        s.add("Crystal", [neck[i], neck[j], top], [(0, 1, 2)], np.array([colour * 0.8, colour * 0.8, colour * 1.15]) * glance[(i + 2) % 6], extra=np.array([0.8, 0.8, 1.0]))


def geode(name, seed, low, high):
    s = Shell(name)
    r = np.random.default_rng(seed)
    n = 72
    a = np.arange(n) * tau / n
    m = mouth(a)
    # A lip that is polished with the flank, then the bands bend inwards.
    rows, shade = [], []
    for f, z, c in ((1.035, -0.004, 0xE9DDD2), (1.0, -0.006, 0xF6EEE6), (0.985, -0.03, 0xF7F0EA), (0.965, -0.075, 0xC9DAD2), (0.945, -0.11, 0xF2E8E0), (0.93, -0.145, 0xD9B5AC), (0.90, -0.19, 0xF1E6E2)):
        w = 1 + 0.012 * noise(np.c_[np.cos(a) * 3, np.sin(a) * 3, a * 0 + z * 20], 0.7, seed)
        rows.append(np.c_[WIDE * f * m * w * np.cos(a), HIGH * f * m * w * np.sin(a), np.full(n, z)])
        shade.append(np.tile(tone(c), (n, 1)))
    s.grid("Geode", rows, np.array(shade), flip=True)
    t = np.linspace(0, 1, 12)
    bowl, tint = [], []
    for v in t:
        f = 0.90 * cos(v * pi / 2 * 0.985)
        z = -0.19 - (DEEP - 0.19) * sin(v * pi / 2)
        p = np.c_[WIDE * f * m * np.cos(a), HIGH * f * m * np.sin(a), np.full(n, z)]
        p += 0.022 * noise(p, 0.12, seed)[:, None] * ramp(0, 0.2, v)
        bowl.append(p)
        tint.append(blend(high, low, ramp(0, 0.5, np.full(n, v))) * (0.75 - 0.55 * v))
    s.grid("Geode", bowl, np.array(tint), caps=(False, True), flip=True)
    # Crystals stand on the lining and look towards the middle of the mouth.
    # Small ones crowd at the rim, the great ones have grown far down.
    for i in range(330):
        v = 0.02 + 0.96 * r.uniform() ** 0.9
        b = r.uniform(0, tau)
        k = 0.90 * cos(v * pi / 2 * 0.985) * mouth(b)
        at = np.array([WIDE * k * cos(b), HIGH * k * sin(b), -0.19 - (DEEP - 0.19) * sin(v * pi / 2)])
        way = unit(np.array([0, 0, 0.05]) - at) + r.normal(0, 0.16, 3)
        big = r.uniform() ** 2.2
        long = (0.070 + 0.30 * big) * (0.55 + 0.75 * v)
        c = blend(low, high, np.clip(0.35 + 0.45 * r.uniform() + 0.3 * big, 0, 1))
        prism(s, at - unit(way) * 0.02, way, long, long * r.uniform(0.12, 0.185) + 0.007, r, tone(low), c)
    s.finish()


def build():
    geode("GeodeRose", 4, 0x4A1E66, 0xD9B4F0)
    geode("GeodeSmoke", 9, 0x7A3208, 0xFFC26A)
    geode("GeodeMoss", 15, 0x04503C, 0x7FE8B4)
