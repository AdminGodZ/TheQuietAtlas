"""Two small tiles: the grain of the limestone, and light through waves."""

import numpy as np
from paint import field, maps, threshold
from studio import Model


def grain():
    """Pitted chalk. The pigment holds only light and dark, the rock has the colour."""
    n = 1024
    x, y, f, dot = field(n, n)
    warp = 0.012 * f(9) + 0.005 * f(31)
    big = 0.5 * f(7, 7) + 0.3 * f(17, 19) + 0.2 * f(41)
    fine = 0.42 * f(83) + 0.3 * f(167) + 0.2 * f(331) + 0.08 * dot
    # Round pits where shells and salt came out, crowded in some places.
    pits, r, k = np.zeros((n, n)), np.random.default_rng(4), 0
    crowd = f(6, 7) + 0.5 * f(15)
    while k < 1500:
        i, j = r.integers(0, n, 2)
        if crowd[j, i] < r.uniform(-0.5, 0.7):
            continue
        size = r.uniform(2.2, 5) if r.random() < 0.8 else r.uniform(5, 13)
        m = int(size * 1.6) + 2
        v, u = np.mgrid[-m : m + 1, -m : m + 1]
        d = np.hypot(u * r.uniform(0.75, 1.3), v) / size + 0.12 * np.sin(3 * np.arctan2(v, u) + r.uniform(0, 6))
        hole = np.clip(1.15 - d, 0, 1) ** 0.6 * min(1, size / 6)
        rows, cols = (j + v) % n, (i + u) % n
        pits[rows, cols] = np.maximum(pits[rows, cols], hole)
        k += 1
    crack = np.exp(-2600 * (f(6, 5, x=x + 3 * warp, y=y + 2 * warp) + 0.1 * f(37)) ** 2)
    crack += 0.6 * np.exp(-2200 * (f(13, 11, y=y + 2 * warp) + 0.08 * f(57)) ** 2)
    crack = crack * threshold(-0.2, 0.5, f(5) + 0.4 * f(19))
    height = 0.42 * big + 0.2 * fine - 1.0 * pits - 0.4 * crack
    tone = 0.88 + 0.045 * big + 0.05 * fine - 0.16 * pits - 0.13 * crack
    return maps(
        "Chalk grain",
        np.repeat(np.clip(tone, 0, 1)[..., None], 3, axis=2),
        1.9 * height,
        0.8 + 0.12 * fine,
        np.zeros_like(x),
    )


def ripples():
    """Send a grid of sunbeams through a rippled surface and count where they land.
    Red and green hold two depths, blue holds foam."""
    n, fine = 512, 1536
    k = np.arange(fine) / fine
    u, v = np.meshgrid(k, k, indexing="xy")
    r = np.random.default_rng(12)
    h, swell = np.zeros((2, fine, fine)), np.zeros((n, n))
    small = np.arange(n) / n
    for _ in range(46):
        a, b = r.integers(-9, 10, 2)
        size = np.hypot(a, b)
        if not 1.5 < size < 9.5:
            continue
        amp = r.uniform(0.5, 1) / size**1.9
        turn = r.uniform(0, 7)
        s = -np.sin(2 * np.pi * (a * u + b * v) + turn) * amp * 2 * np.pi
        swell += amp * np.cos(2 * np.pi * (a * small[None, :] + b * small[:, None]) + turn)
        h[0] += s * a
        h[1] += s * b
    out = []
    for depth in (0.0034, 0.0062):
        x = ((u + h[0] * depth) * n).astype(int) % n
        y = ((v + h[1] * depth) * n).astype(int) % n
        light = np.bincount((y * n + x).ravel(), minlength=n * n).reshape(n, n) / (fine / n) ** 2
        soft = light
        for axis in (0, 1):
            soft = (np.roll(soft, 1, axis) + 2 * soft + np.roll(soft, -1, axis)) / 4
        out.append(np.clip(soft / 4.2, 0, 1) ** 0.6)
    x, y, f, dot = field(n, n)
    warp = 0.03 * f(5) + 0.014 * f(13)
    net = np.minimum(np.abs(f(11, 11, x=x + warp, y=y + warp)), np.abs(f(17, 19, x=x - warp, y=y + warp)))
    foam = np.clip(1 - 4.5 * net, 0, 1) * (0.7 + 0.3 * f(60)) + 0.25 * np.maximum(f(90), 0)
    out.append(np.clip(foam, 0, 1))
    color = np.dstack(out)
    # The relief is that of the waves themselves, for the surface of the sea.
    return maps("Light on the sand", color, 5 * swell / np.abs(swell).max(), 0.7 * np.ones_like(x), np.zeros_like(x))


def extras(surface):
    surface("Grain", textures=grain(), strength=1.0)
    surface("Ripples", textures=ripples(), strength=1.0)
    for name, rough in dict(
        Chalk=0.9, Sand=0.95, Water=0.1, Leaf=0.62, Petal=0.7, Bark=0.86, Resin=0.2, Horn=0.5, Cloth=0.9,
        Hide=0.66, Banner=0.9, Eye=0.12, Glint=0.1, Salt=0.3, Plume=0.6, Wood=0.82, Straw=0.85, Clay=0.7, Walling=0.92, Shell=0.42,
    ).items():
        surface(name, 0xFFFFFF, 0, rough)
    surface("Brass", 0xC99A4A, 0.9, 0.34)


def build():
    # Nobody sees these squares. They only carry the tiles into the file.
    for name in ("Grain", "Ripples"):
        h = Model(name + "Tile", (0, -30, 0))
        h.part(name, [(0, 0, 0), (0.1, 0, 0), (0.1, 0.1, 0), (0, 0.1, 0)], [(0, 1, 2, 3)], uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
        h.finish()
