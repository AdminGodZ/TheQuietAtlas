"""Six stones that whistle. The sea made each of them once and never again.

They stand on the beach in front of the cliff, in their own coordinates: the
ground is at height zero and the wind comes through along Z.
"""

import json
from pathlib import Path

import numpy as np
from rock import Rock, bell, block, egg, limb, meet, ramp

site = json.loads(
    (Path(__file__).resolve().parents[2] / "src/levels/whistling-cliffs/layout.json").read_text()
)


def ring(r):
    # A heavy hoop, thinner at the top, on a wide foot.
    def hoop(p):
        x, y, z = p[0], p[1] - 1.12, p[2]
        a = np.arctan2(x, y)
        thick = 0.31 + 0.13 * np.abs(a) / np.pi + 0.05 * np.sin(3 * a + 1)
        q = np.sqrt(x**2 + (y * 0.93) ** 2) - 0.76 - 0.05 * np.sin(2 * a)
        return np.sqrt(q**2 + (z * 0.86) ** 2) - thick

    r.add(hoop, 0.1)
    r.add(lambda p: egg(p, (0.05, -0.02, 0), (0.98, 0.42, 0.62)), 0.3)


def needle(r):
    # A finger bent by the wind, with an eye near its tip.
    path = [(-0.12, -0.5, 0, 0.62), (-0.1, 0.5, 0, 0.5), (0.0, 1.35, 0, 0.45), (0.2, 2.1, 0, 0.4), (0.52, 2.72, 0, 0.13)]
    for a, b in zip(path, path[1:]):
        r.add(lambda p: limb((p[0], p[1], p[2] * 1.32), a[:3], b[:3], a[3], b[3]), 0.12)
    r.cut(lambda p: egg(p, (0.13, 1.82, 0), (0.17, 0.4, 2)), 0.1)
    r.cut(lambda p: egg(p, (-0.42, 0.82, 0.15), (0.24, 0.5, 0.5)), 0.2)


def whale(r):
    # Low and long, bored through by two round windows of different size.
    r.add(lambda p: egg(p, (0, 0.42, 0), (1.12, 0.84, 0.66)))
    r.add(lambda p: egg(p, (-0.66, 0.66, 0), (0.52, 0.62, 0.52)), 0.3)
    r.add(lambda p: egg(p, (1.0, 0.26, 0), (0.44, 0.38, 0.4)), 0.3)
    r.cut(lambda p: egg(p, (-0.46, 0.72, 0), (0.33, 0.3, 2)), 0.1)
    r.cut(lambda p: egg(p, (0.42, 0.62, 0), (0.2, 0.19, 2)), 0.1)


def ammonite(r):
    # A giant of the old sea floor, worn through where its youngest coils were.
    last = 18.0

    def coil(p):
        x, y, z = p[0], p[1] - 1.02, p[2]
        a = np.arctan2(y, x)
        rad = np.sqrt(x**2 + y**2) + 1e-6
        d = np.full(np.broadcast(x, y, z).shape, 9.0, dtype=np.float32)
        for k in range(4):
            # The coil's middle moves out by the same share every turn, so
            # neighbouring turns just touch.
            t = a + 2 * np.pi * k - 1.1
            mid = 0.92 * np.exp(0.066 * (t - last))
            tube = 0.232 * mid * (1 + 0.11 * np.cos(15 * t))
            f = np.sqrt((rad - mid) ** 2 + (z * 0.62) ** 2) - tube
            d = np.minimum(d, np.maximum(f, (t - last) * rad))
        return d

    r.add(coil, 0.03)
    r.add(lambda p: egg(p, (0, 1.02, 0), (0.98, 0.98, 0.2)), 0.03)
    r.add(lambda p: egg(p, (-0.05, -0.02, 0), (0.92, 0.36, 0.52)), 0.2)
    r.cut(lambda p: egg(p, (0.88, 1.12, 0), (0.13, 0.24, 0.24)), 0.05)
    r.cut(lambda p: egg(p, (0.0, 1.02, 0), (0.27, 0.27, 2)), 0.05)


def organ(r):
    # A curtain of old dripstone. The wind plays it like a mouth organ.
    r.add(lambda p: block(p, (0, 0.86, 0), (0.86, 1.02, 0.36), 0.3))
    r.add(lambda p: egg(p, (0, 0, 0), (1.05, 0.36, 0.58)), 0.25)
    for k, (x, low, high) in enumerate([(-0.56, 0.72, 1.36), (-0.2, 0.52, 1.6), (0.17, 0.62, 1.5), (0.53, 0.82, 1.28)]):
        r.cut(lambda p: limb((p[0], p[1], p[2] * 0.04), (x, low, 0), (x + 0.03, high, 0), 0.095, 0.11), 0.05)
        r.add(lambda p: limb(p, (x - 0.18, 0.4, 0.26), (x - 0.16, 1.55, 0.24), 0.12, 0.15), 0.12)
    r.cut(lambda p: egg(p, (0.62, 2.0, 0), (0.42, 0.32, 0.8)), 0.2)


def mushroom(r):
    # A table on a waist, with a slanting tear in it.
    r.add(lambda p: limb(p, (0.05, -0.4, 0), (-0.04, 1.0, 0), 0.62, 0.42))
    r.add(lambda p: egg((p[0], p[1] - 0.1 * p[0], p[2]), (-0.05, 1.42, 0), (1.06, 0.42, 0.74)), 0.32)
    r.add(lambda p: egg(p, (0.35, 1.66, -0.02), (0.55, 0.28, 0.5)), 0.2)
    r.cut(lambda p: limb((p[0], p[1], p[2] * 0.04), (-0.16, 0.5, 0), (0.1, 0.98, 0), 0.12, 0.23), 0.08)


# How deeply the weather has bitten. The coils of the fossil are harder.
worn = [1, 1, 1, 0.42, 1, 1]
makers = [ring, needle, whale, ammonite, organ, mushroom]


def shape(i, voxel):
    r = Rock((-1.7, -0.55, -1.1), (1.75, 3.1, 1.1), voxel)
    r.warp([(1.1, 0.07, 80 + i), (0.4, 0.035 * worn[i], 90 + i)])
    makers[i](r)
    x, y, z = r.p
    steep = 1 - ramp(0.6, 0.95, np.abs(np.gradient(r.d, voxel, axis=1)))
    line = np.linspace(-1, 4, 600)
    knots = np.arange(-1, 4.2, 0.085)
    beds = np.interp(line, knots, np.random.default_rng(i).uniform(-1, 1, len(knots)))
    w = worn[i]
    r.d += (0.03 * w * np.interp(y + 0.12 * r.noise(1.3, 70 + i), line, beds) * steep).astype(np.float32)
    r.d += 0.034 * w * r.noise(0.3, 50 + i) + 0.017 * w * r.noise(0.13, 51 + i)
    r.d += (0.05 * w * ramp(0.75, 1, 1 - np.abs(r.noise((0.11, 1.1, 0.11), 52 + i))) * steep).astype(np.float32)
    # Shells have bored into the soft parts.
    choose = np.random.default_rng(300 + i)
    places = np.argwhere(np.abs(r.d) < voxel * 0.7)
    spots = r.low + places[choose.integers(0, len(places), 420)] * voxel
    soft = np.sin(3.1 * spots[:, 0] + i) + np.sin(4.3 * spots[:, 1] + 2 * i) + 0.6 * np.sin(5 * spots[:, 2])
    for at, k in zip(spots, soft):
        if k > 0.5 + 1.1 * (w < 1) and at[1] > 0.1:
            r.bite(at, choose.uniform(0.022, 0.062) * (1 + 0.35 * (k > 1.4)), 0.02)
    r.steep = steep
    return r



# Every stone comes from another bed: chalk, coral, slate blue, honey, rust, blood.
beds = [
    (0.90, 0.87, 0.80),
    (0.78, 0.45, 0.38),
    (0.40, 0.46, 0.50),
    (0.80, 0.57, 0.28),
    (0.84, 0.74, 0.58),
    (0.43, 0.17, 0.13),
]


def build():
    import ground

    for i, spot in enumerate(site["stones"]):
        r = shape(i, 0.034 if ground.draft else 0.018)
        p, f, n = r.skin(9000 if ground.draft else 26000)
        used, f = ground.trim(p, f, (p[:, 1] > -0.42)[f].any(axis=1))
        p, n = p[used], n[used]
        tears = 0.75 * ramp(2.4, 0.9, p[:, 1]) * ramp(0.2, 0.7, p[:, 1])
        c = ground.limestone(p, n, r, beds[i], sea=-1.1, drips=tears, seed=i)
        # Hands, wool and wind have polished the rim of the hole.
        r.d = np.minimum(r.d, r.p[1] + 0.02)
        small, big = r.sky(p, n, 0.3, 16, 5), r.sky(p, n, 1.9, 24, 7)
        foot = ramp(0.0, 0.4, p[:, 1] + 0.1 * ground.cloud(p, 0.3, 60))
        c = c * (0.38 + 0.62 * ramp(0.2, 0.95, small))[:, None] * (0.72 + 0.28 * foot)[:, None]
        ground.sheet(f"Stone{i}", "Chalk", p, f, np.column_stack((c, big)), n, spot["at"])


if __name__ == "__main__":
    import sys

    sys.path.insert(0, sys.argv[1])
    from look import look

    for i in range(6):
        look(shape(i, 0.032), f"{sys.argv[2]}/stone-{i}.png", (0, 1.15, 0), 0.3, 0.15, 3.6, 3.4, 20, px=420, sea=None)
