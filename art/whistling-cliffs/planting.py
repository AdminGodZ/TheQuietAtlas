"""Where everything grows. Plants look for level places, as seeds do."""

from math import cos, sin, tau
from random import Random

import numpy as np
import flowers
import ground
import studio
from cliff import sand, shelves, site
from herder import boulder
from plants import Sheaf, aloe, cushion, dragon, grass, rose, vine
from rock import ramp
from studio import Model, Q, V, X, Y, Z, frame, scale

# x, z, kind, size and turn of the trees that make the crown of the cliff.
wood = [
    (-7.1, -2.5, 0, 1.12, 0.0), (-5.0, -4.3, 1, 1.0, 0.7), (-4.1, -1.9, 2, 0.95, 0.3), (0.5, -3.4, 1, 0.98, 2.6),
    (2.0, -2.0, 2, 0.8, 1.4), (3.7, -4.0, 0, 0.72, 2.2), (-11.0, -1.75, 2, 0.74, 0.5), (5.5, -2.9, 2, 0.6, 2.9),
]


def trees():
    _, whole = ground.rock(ground.draft)
    few = 80 if ground.draft else 165
    dragon("Dragon0", 3, 1.95, 2.25, 0.95, few)
    dragon("Dragon1", 11, 1.6, 1.85, 0.8, int(few * 0.8))
    dragon("Dragon2", 23, 1.1, 1.5, 0.62, int(few * 0.62))
    for i, (x, z, kind, size, turn) in enumerate(wood):
        y = whole.ground(x, z, 15.2)
        root = frame(f"Tree{i}Kind{kind}", (x, y - 0.03, z), Q(Y, 0.32 * sin(3 * turn)))
        root.scale = (size,) * 3


def free(p):
    """No plant may stand where a goat has to."""
    for x, y, z in shelves:
        if abs(p[0] - x) < 1.2 and -0.35 < p[1] - y < 1.9 and p[2] > z - 1.0:
            return False
    return True


def flat(whole, spots, seed):
    """Level places on the rock, in a random order."""
    x, y, z = whole.axes
    r = np.random.default_rng(seed)
    p = np.stack((r.uniform(-9.6, 10.6, spots), r.uniform(0.9, 14.2, spots), r.uniform(-5.6, 3.6, spots)), axis=1).astype(np.float32)
    # Let every seed fall until it lands, then lift it back out of the rock.
    alive = whole.at(p) > 0.05
    fall = alive.copy()
    for _ in range(240):
        p[fall, 1] -= 0.06
        fall &= whole.at(p) > 0
        if not fall.any():
            break
    for _ in range(8):
        p[:, 1] += np.clip(-whole.at(p), -0.06, 0.06)
    n = whole.slope(p, 0.12)
    good = alive & (np.abs(whole.at(p)) < 0.04) & (n[:, 1] > 0.74) & (p[:, 1] > 0.75)
    return p[good], n[good]


def herbs():
    _, whole = ground.rock(ground.draft)
    r = Random(17)
    p, n = flat(whole, 5200, 5)
    s = Sheaf("Herbs")
    taken = [V((x, whole.ground(x, z, 15.2), z)) for x, z, *_ in wood]
    counts = dict(aloe=0, cushion=0, grass=0)
    for a, up in zip(p, n):
        a = V([float(k) for k in a])
        if not free(a):
            continue
        near = min((a - b).length for b in taken)
        top = a.y > 9.6
        # Growth gathers in some places and leaves others bare.
        lush = 0.5 + 0.5 * sin(1.7 * a.x + 0.9 * a.z) * cos(0.8 * a.y + a.x * 0.6)
        if near < 0.34 or r.random() > 0.35 + 0.65 * lush:
            continue
        kind = r.random()
        if kind < 0.12 and near > 0.75 and counts["aloe"] < 26:
            aloe(s, a - Y * 0.03, r.uniform(0.36, 0.56), r.randint(0, 9999), 2 if r.random() < 0.6 else 1)
            counts["aloe"] += 1
        elif kind < 0.42 and counts["cushion"] < 60:
            bloom, leaf = r.choice([(0xF58BB0, 0x7E9C6E), (0xFFFFFF, 0x6F9468), (0xFFD34A, 0x8FA662), (0xE0486E, 0x64885C)])
            cushion(s, a - Y * 0.03, r.uniform(0.13, 0.3), r.randint(0, 9999), leaf, bloom, 0.6, V([float(k) for k in up]))
            counts["cushion"] += 1
        elif counts["grass"] < (230 if top else 330):
            grass(s, a, r.uniform(0.22, 0.46), r.randint(12, 26), r.randint(0, 9999))
            counts["grass"] += 1
        else:
            continue
        taken.append(a)
    # Curtains of flowers from the lips of a few ledges, beside the goats' feet.
    for i, side, long in ((0, 1, 1.0), (2, -1, 0.8), (4, 1, 1.15), (6, 1, 0.9), (8, -1, 0.75), (10, 1, 1.0), (13, 1, 1.1), (12, -1, 0.7)):
        x, y, z = shelves[i]
        x = x + side * 0.72
        lip = z + 1.5
        while lip > z - 1 and (whole.ground(x, lip, y + 0.5) or -9) < y - 0.22:
            lip -= 0.04
        vine(s, (x, (whole.ground(x, lip, y + 0.5) or y) + 0.03, lip), long, 90 + i, [0xF0417E, 0xF58BB0][i % 2])
    s.finish()
    print("Herbs:", counts, len(s.f), "faces")

    # Desert roses: at the foot of the cliff, by the hut and on the brow.
    h, s = Model("Roses"), Sheaf("RoseLeaves")
    for k, (x, z, high, size) in enumerate((
        (-1.75, 3.75, 2.6, 1.1), (4.15, 3.75, 2.6, 0.92), (8.15, 3.55, 2.4, 1.25), (7.08, -1.2, 8.4, 0.72),
        (1.28, -0.6, 15, 0.9), (4.1, -0.8, 15, 0.78), (-4.2, 0.1, 15, 0.8), (-8.6, -0.7, 15, 0.7), (9.42, -1.15, 9, 0.56),
    )):
        # The whole foot has to find ground, not only its middle.
        d = 0.17 * size
        feet = [whole.ground(x + a, z + b, high) for a, b in ((0, 0), (d, 0), (-d, 0), (0, d), (0, -d))]
        y = None if None in feet else max(min(feet), feet[0] - 0.25 * size)
        if y is not None and free((x, y, z)):
            rose(h, s, (x, y - 0.05, z), size, 30 + k)
    h.finish()
    s.finish()


def gardens():
    """Each stone stands among flowers that grow nowhere else."""
    r = Random(29)
    s = Sheaf("Gardens")
    for i, stone in enumerate(site["stones"]):
        x, y, z = stone["at"]
        spots = []
        wide = [0.95, 0.72, 1.15, 0.98, 1.0, 0.95][i]
        for k in range(22):
            a = -1.0 + 5.2 * k / 21 + r.uniform(-0.12, 0.12)
            d = r.uniform(0.94, 1.34) * wide
            px, pz = x + d * cos(a), z + 0.75 * d * sin(a)
            ground_y = float(sand(px, pz))
            if ground_y > 0.1:
                spots.append(((px, ground_y - 0.02, pz), (0, 1, 0), r.uniform(0.17, 0.32)))
        flowers.garden(s, i, spots, 50 + i)
    for k in range(70):
        a, d = r.uniform(0, tau), r.uniform(0.35, 0.86) ** 0.5
        x, z = 2.2 + 7.4 * d * cos(a), 5.1 + 4.1 * d * sin(a)
        y = float(sand(x, z))
        if y > 0.2 and min(np.hypot(x - q["at"][0], z - q["at"][2]) for q in site["stones"]) > 0.9:
            grass(s, (x, y, z), r.uniform(0.25, 0.5), r.randint(14, 30), k)
    s.finish()


def shingle():
    """Pebbles gather at the foot of the rock and along the last line of the waves."""
    r = Random(6)
    h = Model("Shingle")
    colours = [0xEFE7DA, 0xD9CBB6, 0xBFB4A6, 0xC98F7A, 0xA9A6A4, 0xF6F0E6, 0x8F8379]
    count = 0
    while count < (120 if ground.draft else 420):
        x, z = r.uniform(-6.2, 10.4), r.uniform(1.9, 10.2)
        y = float(sand(x, z))
        if not -0.3 < y < 0.8:
            continue
        gather = ramp(0.7, 0.25, abs(float(y) - 0.2) * 3) + 0.9 * ramp(3.9, 2.6, z)
        if r.random() > gather * 0.8:
            continue
        size = 0.03 + 0.075 * r.random() ** 2.6
        boulder(h, (x, y + 0.2 * size, z), (size * r.uniform(0.9, 1.5), size * r.uniform(0.5, 0.8), size), scale(r.choice(colours), r.uniform(0.8, 1.05)), Q(Y, r.uniform(0, 6)), r.randint(0, 9999), 7, 4)
        count += 1
    for k in range(6):
        # A few larger ones have come down from the ledges.
        x, z = [(-2.3, 4.3), (0.4, 4.1), (2.6, 4.4), (5.9, 4.0), (8.9, 3.9), (-0.7, 4.6)][k]
        boulder(h, (x, float(sand(x, z)) + 0.05, z), (0.3 - 0.02 * k, 0.2, 0.24), greys(k), Q(Y, k), 700 + k, 14, 9)
    h.finish()


def greys(k):
    return [0xEDE5D8, 0xD9C8B2, 0xE6DACB, 0xC9B5A0, 0xF0EADF, 0xD2C4B4][k]


def build():
    trees()
    herbs()
    gardens()
    shingle()
