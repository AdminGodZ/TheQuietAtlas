"""Surfaces of the modelmaker's island. The tint of every part is painted on
its corners, so these maps stay pale and only carry grain, pores and wear."""

import numpy as np
from paint import field, maps, mix, rgb, threshold
from scutes import scutes


def oak():
    x, y, f, dot = field(1024, 512)
    slow = 0.5 * f(4, 7) + 0.26 * f(9, 19) + 0.12 * f(21, 47)
    warp = y + 0.021 * slow + 0.006 * f(8, 33)
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * (warp * 34 + 1.4 * slow))
    pores = threshold(0.42, 0.85, f(26, 250, y=warp) * 0.8 + 0.35 * f(60, 330, y=warp) + 0.2 * dot)
    # Silver rays cross the grain in quarter-sawn oak.
    rays = threshold(0.5, 0.8, f(90, 60, y=y + 0.05 * f(7)) + 0.35 * f(14, 21))
    fine = f(40, 290, y=warp)
    tone = 0.86 + 0.06 * slow + 0.07 * (rings - 0.5) + 0.05 * fine + 0.03 * dot - 0.3 * pores + 0.07 * rays
    colour = mix(rgb(0xFFF3E2), rgb(0xE8C9A0), 0.42 + 0.5 * slow + 0.22 * (rings - 0.5))
    height = 0.05 * rings + 0.05 * fine - 0.34 * pores + 0.02 * dot
    return maps("Oak", colour * tone[..., None], height, 0.6 + 0.12 * pores - 0.12 * rays + 0.05 * fine, np.zeros_like(x))


def lime():
    x, y, f, dot = field(512, 512)
    broad = 0.5 * f(4) + 0.3 * f(9, 13) + 0.2 * f(23)
    trowel = f(11, 39, y=y + 0.05 * f(5)) * 0.5 + f(37, 90) * 0.3
    crack = np.exp(-420 * (f(5, 7, y=y + 0.03 * f(17)) + 0.12 * f(31)) ** 2) * threshold(-0.1, 0.4, broad)
    tone = 0.95 + 0.05 * broad + 0.03 * trowel + 0.025 * dot - 0.16 * crack
    return maps(
        "Limewash", mix(rgb(0xFFFFFB), rgb(0xF0E1C6), 0.3 + 0.8 * broad) * tone[..., None],
        0.1 * broad + 0.1 * trowel + 0.03 * dot - 0.2 * crack, 0.9 + 0.05 * trowel, np.zeros_like(x),
    )


def clay():
    x, y, f, dot = field(512, 512)
    broad = 0.5 * f(5) + 0.3 * f(13) + 0.2 * f(37)
    lichen = threshold(0.32, 0.52, 0.6 * f(9) + 0.45 * f(33) + 0.12 * dot)
    grit = threshold(0.55, 0.8, 0.5 * f(140) + 0.5 * dot)
    colour = mix(rgb(0xFFFFFF), rgb(0xE5C3A6), 0.45 + 0.8 * broad)
    colour = mix(colour, rgb(0xF3EBC9), lichen * 0.6)
    tone = 0.92 + 0.07 * broad + 0.05 * dot - 0.18 * grit
    return maps(
        "Fired clay", colour * tone[..., None], 0.1 * broad + 0.05 * dot - 0.2 * grit + 0.1 * lichen,
        0.82 + 0.1 * lichen + 0.05 * dot, np.zeros_like(x),
    )


def strata():
    """Sandstone: thin beds that come and go, grit, and pits where shells fell out."""
    x, y, f, dot = field(1024, 512)
    slow = 0.5 * f(5, 3) + 0.3 * f(13, 9) + 0.2 * f(31, 23)
    warp = y + 0.03 * slow + 0.008 * f(40, 21)
    beds = f(5, 34, y=warp) * 0.6 + f(13, 90, y=warp) * 0.4
    shows = threshold(-0.3, 0.6, f(7, 5) + 0.3 * f(19, 13))
    lump = 0.5 * f(24, 20) + 0.5 * f(61, 47)
    pits = threshold(0.46, 0.75, 0.6 * f(70, 52) + 0.3 * dot + 0.25 * slow)
    crack = np.exp(-900 * (f(9, 5, y=y + 0.05 * f(17)) + 0.15 * f(41, 30)) ** 2) * threshold(0.0, 0.5, f(6, 4))
    tone = 0.92 + 0.08 * beds * shows + 0.05 * lump + 0.05 * dot - 0.16 * pits - 0.22 * crack + 0.05 * slow
    colour = mix(rgb(0xFFFFFF), rgb(0xEBD3B0), 0.4 + 0.7 * slow + 0.2 * beds * shows)
    return maps(
        "Strata", colour * tone[..., None], 0.22 * beds * shows + 0.3 * lump - 0.35 * pits - 0.6 * crack + 0.04 * dot,
        0.88 + 0.05 * lump, np.zeros_like(x),
    )


def rubble():
    x, y, f, dot = field(512, 512)
    broad = 0.5 * f(5) + 0.3 * f(15) + 0.2 * f(47)
    pit = threshold(0.4, 0.66, 0.6 * f(60) + 0.3 * dot + 0.2 * broad)
    tone = 0.93 + 0.08 * broad + 0.05 * dot - 0.18 * pit
    return maps(
        "Rubble", mix(rgb(0xFFFFFF), rgb(0xE6D9BE), 0.4 + 0.8 * broad) * tone[..., None],
        0.14 * broad + 0.05 * dot - 0.24 * pit, 0.86 + 0.06 * broad, np.zeros_like(x),
    )


def linen():
    x, y, f, dot = field(512, 512)
    warp, weft = np.sin(2 * np.pi * 96 * x + 0.8 * f(20)), np.sin(2 * np.pi * 96 * y + 0.8 * f(20))
    weave = warp * weft
    tone = 0.93 + 0.05 * weave + 0.04 * f(9, 60) + 0.04 * f(60, 9) + 0.03 * f(5)
    return maps("Linen", rgb(0xFFFFFF) * tone[..., None], 0.12 * weave + 0.05 * dot, 0.92 + 0.03 * weave, np.zeros_like(x))


def brass():
    x, y, f, dot = field(512, 512)
    cloud = 0.5 * f(4) + 0.3 * f(11) + 0.2 * f(35)
    scratch = threshold(0.52, 0.8, f(9, 190) * 0.7 + 0.4 * f(170, 13) + 0.1 * dot)
    dull = threshold(-0.1, 0.5, cloud + 0.2 * f(70))
    pit = threshold(0.6, 0.8, 0.5 * f(120) + 0.5 * dot)
    colour = mix(rgb(0xFFF6DA), rgb(0xC79A62), 0.7 * dull) * (0.96 + 0.05 * cloud - 0.3 * pit)[..., None]
    return maps(
        "Worn brass", colour, 0.05 * cloud - 0.14 * scratch - 0.2 * pit,
        0.24 + 0.3 * dull + 0.18 * scratch + 0.2 * pit, 0.93 - 0.25 * dull - 0.3 * pit,
    )


def shell():
    """Every shield has a pale heart, dark growth rings and rays, as on a radiated tortoise."""
    n = 1024
    x, y, f, dot = field(n, n)
    u, v = (y - 0.5) * 2.06, (x - 0.5) * 2.06
    seam, seat, number, rim = scutes(u, v)
    q = np.stack((u, v), -1) - seat
    far, turn = np.hypot(q[..., 0], q[..., 1]), np.arctan2(q[..., 1], q[..., 0])
    wander = 0.5 * f(23) + 0.3 * f(61) + 0.2 * f(140)
    # A ray keeps its direction from the heart to the seam.
    phase = number * 2.399
    ray = np.sin(turn * 7 + phase + 1.3 * wander) * 0.5 + np.sin(turn * 12 - 2 * phase + 1.6 * wander) * 0.35
    ray = threshold(0.12, 0.5, ray + 0.35 * wander - 0.1 * rim)
    groove = np.exp(-((seam / 0.0085) ** 2))
    ring = np.sin(seam * 210 + 1.5 * wander + 1.2 * f(9))
    edge = threshold(0.0, 0.2, seam)
    base = mix(rgb(0x5A351D), rgb(0x8A5528), 0.5 + 0.9 * wander + 0.18 * ring)
    colour = mix(base, rgb(0xE9B659), 0.9 * ray * threshold(0.004, 0.03, seam))
    heart = threshold(0.1, 0.045, far + 0.02 * wander) * ~rim
    colour = mix(colour, rgb(0xF3CF85), 0.9 * heart)
    colour = mix(colour, rgb(0x24150D), 0.92 * np.clip(groove * 1.2, 0, 1))
    worn = threshold(0.45, 0.85, 0.7 * f(33) + 0.5 * f(90) + 0.15 * dot) * edge
    colour = mix(colour, rgb(0xE7D3A8), 0.35 * worn)
    tone = 0.93 + 0.05 * ring * (1 - heart) + 0.04 * dot
    height = 0.75 * ring * threshold(0.012, 0.03, seam) * (1 - heart) - 3.2 * groove + 0.5 * wander + 0.12 * dot
    return maps("Shell", colour * tone[..., None], height, 0.4 + 0.12 * worn + 0.2 * groove + 0.05 * ring, np.zeros_like(x))


def skin():
    """Small, pebbled scales with fine creases between them."""
    n = 512
    x, y, f, dot = field(n, n)
    r = np.random.default_rng(3)
    k = 22
    seeds = r.uniform(0.12, 0.88, (k, k, 2))
    i, j = np.floor(x * k).astype(int), np.floor(y * k).astype(int)
    f1, f2 = np.full((n, n), 9.0), np.full((n, n), 9.0)
    for a in range(-1, 2):
        for b in range(-1, 2):
            p = seeds[(j + b) % k, (i + a) % k]
            d = np.hypot(i + a + p[..., 0] - x * k, (j + b + p[..., 1] - y * k) * 1.0)
            near = d < f1
            f2 = np.where(near, f1, np.minimum(f2, d))
            f1 = np.where(near, d, f1)
    crease = np.exp(-(((f2 - f1) / 0.13) ** 2))
    dome = threshold(0.0, 0.7, f2 - f1)
    tone = 0.95 + 0.06 * f(9) + 0.05 * dome - 0.2 * crease + 0.04 * dot
    return maps(
        "Old hide", mix(rgb(0xFFFFFF), rgb(0xEAD9B6), 0.4 + 0.8 * f(6)) * tone[..., None],
        0.75 * dome - 0.45 * crease + 0.06 * dot, 0.74 + 0.1 * crease, np.zeros_like(x),
    )


def leaves():
    """Only a faint mottle. The browser draws the leaves themselves."""
    x, y, f, dot = field(256, 256)
    tone = 0.95 + 0.06 * f(6) + 0.05 * f(23) + 0.02 * dot
    return maps("Leaves", rgb(0xFFFFFF) * tone[..., None], 0.1 * f(23), 0.62 + 0.08 * f(11), np.zeros_like(x))


def extras(surface):
    surface("Foliage", textures=leaves(), strength=0.4)
    surface("Oak", textures=oak(), strength=0.7)
    surface("Lime", textures=lime(), strength=0.8)
    surface("Tile", textures=clay(), strength=0.8)
    surface("Strata", textures=strata(), strength=0.9)
    surface("Stone", textures=rubble(), strength=0.85)
    surface("Cloth", textures=linen(), strength=0.7)
    surface("Brass", textures=brass(), strength=0.5)
    surface("Meadow", 0xFFFFFF, 0, 0.95)
    surface("Paint", 0xFFFFFF, 0, 0.55)
    surface("Gloss", 0xFFFFFF, 0, 0.16)
    surface("Steel", 0xFFFFFF, 0.78, 0.38)
    surface("Hide", textures=skin(), strength=0.6)
    surface("Shell", textures=shell(), strength=0.8)
    surface("Horn", 0xFFFFFF, 0, 0.4)
    surface("Leather", 0xFFFFFF, 0, 0.62)
    surface("Leaf", 0xFFFFFF, 0, 0.7)
    surface("Wax", 0xFFFFFF, 0, 0.42)
    surface("Crumb", 0xFFFFFF, 0, 0.92)
    surface("Glow", 0xFFFFFF, 0, 0.6)
    surface("Cotton", 0xFFFFFF, 0, 1)
    surface("Pane", 0x9FC4CC, 0, 0.12)
    surface("Lens", 0xE8F4F4, 0, 0.05)
    surface("Lamp", 0x8FB4BE, 0, 0.2)
    surface("Night", 0x1B2A2C, 0, 0.3)
    surface("Mud", 0xFFFFFF, 0, 0.55)
    surface("Coarse", 0xFFFFFF, 0, 0.8)
