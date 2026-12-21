"""The metalwork around each medal, one setting for each rank.

The dish has unit radius. Angles run clockwise from the top. The mask of the
rank hangs at the foot of every setting.
"""

from math import cos, pi, radians, sin, tau
from random import Random

import bpy
from mathutils import Vector as V

from forge import (
    ball,
    blend,
    crystal,
    curve,
    diamond,
    enamel,
    gem,
    glow,
    leaf,
    mesh,
    metal,
    molten,
    place,
    plate,
    ramp,
    rgb,
    ring,
    shader,
    stone,
    sweep,
    turned,
)
from masks import both, flame, flare, glint, gold, horn, sculpt, steel


def spoke(angle, radius, z=0.0):
    a = radians(angle)
    return V((radius * sin(a), radius * cos(a), z))


def blade(name, angle, start, end, width, mat, bend=0.0, z=0.0, depth=0.09, lift=0.0, n=20, power=1.5):
    """A faceted spike on the rim. `bend` swings the tip around the ring."""
    path = [spoke(angle, start, z), spoke(angle + bend * 0.28, (start + end) / 2, z + 0.05), spoke(angle + bend, end, z + lift)]
    return sweep(name, path, lambda t: width * (1 - t**power) + 0.003, lambda t: depth * (1 - t) + 0.003, mat, n, 4)


def studs(mat, count, radius, size, z, skip=0.0, faces=8, phase=0.0):
    """Stones around the rim, leaving a gap for the mask at the foot."""
    for i in range(count):
        a = (i + phase) * 360 / count
        if abs((a % 360) - 180) >= skip:
            gem("Stud", mat, ring(a, radius, z, size, 0, -8), faces, seed=i + 1)


def beads(mat, count, radius, size, z):
    for i in range(count):
        ball("Bead", mat, ring(i * 360 / count, radius, z, size), 8)


def band(name, inner, outer, z, mat, height=0.09, wave=None):
    """A half-round moulding."""
    mid, half = (inner + outer) / 2, (outer - inner) / 2
    profile = [(inner, z - 0.1)]
    profile += [(mid - half * cos(pi * i / 10), z + height * sin(pi * i / 10) ** 0.8) for i in range(11)]
    profile += [(outer, z - 0.1)]
    return turned(name, list(reversed(profile)), mat, 240, True, wave=wave)


def channel(name, inner, outer, z, mat):
    """A hollow enamel track between two mouldings."""
    mid, half = (inner + outer) / 2, (outer - inner) / 2
    dip = [(mid + half * cos(pi * i / 10), z - 0.035 * sin(pi * i / 10)) for i in range(11)]
    return turned(name, [(outer, z - 0.1), *dip, (inner, z - 0.1)], mat, 200)


def rope(mat, radius, z, girth, twists=60):
    for strand in range(2):
        n = twists * 10
        verts, faces = [], []
        for i in range(n):
            t = i * tau / n
            b = twists * t / 2 + strand * pi
            centre = V(((radius + girth * 0.5 * cos(b)) * sin(t), (radius + girth * 0.5 * cos(b)) * cos(t), z + girth * 0.5 * sin(b)))
            out = V((sin(t), cos(t), 0))
            for j in range(7):
                a = j * tau / 7
                verts.append(centre + out * (cos(a) * girth * 0.62) + V((0, 0, 1)) * (sin(a) * girth * 0.62))
        for i in range(n):
            for j in range(7):
                k, m = (i + 1) % n, (j + 1) % 7
                faces.append((i * 7 + j, i * 7 + m, k * 7 + m, k * 7 + j))
        mesh("Rope", verts, faces, mat, True)


def easy():
    bronze = metal("Bronze", (0.82, 0.42, 0.17), 0.2, 0.75)
    trim = gold(0.6)
    green = enamel("Leaf", rgb("#43c95f"), rgb("#0c5130"))
    band("Rim", 0.98, 1.17, 0.12, bronze, 0.1)
    rope(trim, 0.985, 0.17, 0.035, 66)
    band("Edge", 1.16, 1.215, 0.05, trim, 0.06)

    def wreath(s):
        for i in range(9):
            a = 156 - i * 15.2
            k = 0.36 - 0.016 * i
            leaf("Outer", green if i % 2 else trim, ring(s * a, 1.12, 0.12, k, -s * 58, 24), 1, 0.5, -s * 0.16, 18)
            leaf("Inner", trim if i % 2 else green, ring(s * (a - 6), 1.09, 0.2, k * 0.72, -s * 98, 20), 1, 0.5, -s * 0.12, 18)
            if i % 2 == 0:
                ball("Berry", stone("Berry", rgb("#ff9d2e"), rgb("#fff0a8"), 0.35), ring(s * (a - 4), 1.21, 0.2, 0.036), 10)

    both(wreath)
    bud = stone("Emerald", rgb("#17c77a"), rgb("#d2ffe9"), 0.5)
    gem("Crown", bud, place(0, 1.13, 0.26, 0, (0.13, 0.13, 0.12)), 8)
    both(lambda s: leaf("Sprout", green, place(s * 0.08, 1.2, 0.16, -s * 44, 0.36, 20), 1, 0.52, s * 0.14, 18))


def normal():
    trim, bright = steel(0.75), metal("Bright", (0.82, 0.88, 0.94), 0.12, 0.5)
    blue = enamel("Lagoon", rgb("#1c8fd6"), rgb("#052f68"))
    aqua = stone("Aqua", rgb("#10b2ea"), rgb("#e2ffff"), 0.5)
    band("Rim", 0.98, 1.05, 0.14, bright, 0.09)
    channel("Track", 1.03, 1.17, 0.14, blue)
    band("Edge", 1.15, 1.23, 0.1, trim, 0.09)
    beads(bright, 60, 1.1, 0.021, 0.16)
    for a in range(0, 360, 45):
        if a != 180:
            long = a % 90 == 0
            blade("Point", a, 1.12, 1.54 if a == 0 else 1.44 if long else 1.32, 0.17 if long else 0.1, bright if long else trim, z=0.02, depth=0.12)

    def fan(s):
        for i in range(6):
            a = 57 + i * 13
            tip = 1.46 - abs(i - 2) * 0.05
            blade("Web", s * a, 1.05, tip, 0.17, blue, s * -9, -0.03, 0.03, 0, 16, 2.2)
            blade("Ray", s * a, 1.1, tip + 0.05, 0.035, bright, s * -9, 0.03, 0.05)

    both(fan)
    studs(aqua, 8, 1.1, 0.062, 0.2, 30, phase=0.5)
    gem("Crown", aqua, place(0, 1.18, 0.3, 0, (0.13, 0.19, 0.12)), 8)
    both(lambda s: gem("East", aqua, place(s * 1.15, 0, 0.27, 0, (0.09, 0.12, 0.1)), 8))


def sword(s, edge, hilt, jewel):
    """A longsword running from low on one side to high on the other."""
    path = [(-s * 1.22, 1.3), (s * 1.34, -1.24)]
    a, b = (V((*p, -0.16)) for p in path)
    along = (b - a).normalized()
    across = V((-along.y, along.x, 0))
    guard = a + along * 0.42
    sweep("Blade", [guard, (guard + b) / 2, b], lambda t: 0.085 * (1 - max(0, t - 0.86) / 0.14) + 0.002, lambda t: 0.035, edge, 28, 4)
    sweep("Grip", [a + along * 0.05, a + along * 0.23, guard], lambda t: 0.042, lambda t: 0.042, metal("Leather", (0.12, 0.03, 0.02), 0.5, 0.4), 20, 10, ridge=lambda t: 0.14 * abs(sin(t * 28)))
    sweep("Guard", [guard - across * 0.29 - along * 0.1, guard, guard + across * 0.29 - along * 0.1], lambda t: 0.05 + 0.03 * abs(2 * t - 1), lambda t: 0.05, hilt, 20, 8)
    ball("Pommel", hilt, place(a.x, a.y, -0.16, 0, 0.082), 14)
    gem("Pommel stone", jewel, place(a.x, a.y, -0.06, 0, 0.052), 8)
    gem("Guard stone", jewel, place(guard.x, guard.y, -0.08, 0, 0.055), 8)


def hard():
    trim, bright = steel(0.8), metal("Bright", (0.82, 0.88, 0.96), 0.1, 0.55)
    blue = enamel("Sapphire", rgb("#2a4fe0"), rgb("#0a1156"))
    star = stone("Star", rgb("#2f6dff"), rgb("#d2eaff"), 0.5)
    brass = gold(0.7)
    both(lambda s: sword(s, bright, brass, star))

    def shield(k, drop=0.0):
        half = [(0, 1.32), (0.3, 1.2), (0.72, 1.24), (1.14, 1.12), (1.27, 0.55), (1.24, -0.12), (1.04, -0.72), (0.62, -1.17), (0, -1.5)]
        path = [(p.x, p.y) for p in curve(half, 50)]
        path = [(x * k, y * k - drop) for x, y in path]
        return path + [(-x, y) for x, y in reversed(path[1:-1])]

    hole = [[(0.99 * cos(-i * tau / 90), 0.99 * sin(-i * tau / 90)) for i in range(90)]]
    plate("Shield back", shield(1.0), bright, 0.1, 0.035, place(0, 0, -0.06), hole)
    plate("Shield field", shield(0.93, 0.0), blue, 0.1, 0.02, place(0, 0, 0.0), hole)
    band("Rim", 0.97, 1.08, 0.16, bright, 0.1)
    band("Edge", 1.07, 1.12, 0.1, brass, 0.05)
    studs(star, 16, 1.025, 0.04, 0.265, 24, phase=0.5)
    both(lambda s: gem("Corner", star, place(s * 1.0, 0.93, 0.08, s * 30, (0.085, 0.12, 0.1)), 6))
    both(lambda s: gem("Flank", star, place(s * 1.0, -0.62, 0.08, -s * 34, (0.06, 0.12, 0.1)), 6))
    gem("Crown", star, place(0, 1.16, 0.26, 0, (0.13, 0.17, 0.13)), 6)
    for x, y, tall in ((0, 1.24, 0.34), (0.17, 1.2, 0.24), (0.33, 1.17, 0.18)):
        for s in (1, -1) if x else (1,):
            sweep("Crest", [(s * x, y - 0.12, 0.02), (s * x * 1.15, y + tall * 0.5, 0.05), (s * x * 1.3, y + tall, 0)], lambda t: 0.085 * (1 - t**1.4) + 0.003, lambda t: 0.06 * (1 - t) + 0.003, bright, 14, 4)


def very_hard():
    dark = metal("Gunmetal", (0.17, 0.12, 0.22), 0.19, 0.85, bright=2.6)
    brass = metal("Brass", (0.92, 0.55, 0.2), 0.17, 0.8)
    violet = enamel("Amethyst", rgb("#8a2bd0"), rgb("#28044a"))
    orchid = stone("Orchid", rgb("#b533f2"), rgb("#ffdcff"), 0.5)
    band("Rim", 0.97, 1.06, 0.16, brass, 0.1)
    channel("Track", 1.04, 1.18, 0.15, violet)
    band("Edge", 1.16, 1.26, 0.1, dark, 0.1)
    # Twelve daggers fill the gaps between brass horns.
    for i in range(24):
        a = i * 15
        if abs(a - 180) > 24:
            deep = i % 2 == 0
            blade("Dagger", a, 1.16, 1.52 if deep else 1.38, 0.115 if deep else 0.075, dark if deep else brass, 0, -0.02 if deep else 0.03, 0.09)

    def tusks(s):
        for a, length, girth in ((34, 0.52, 0.1), (68, 0.5, 0.1), (102, 0.46, 0.095), (136, 0.42, 0.09)):
            root, mid, tip = spoke(a, 1.1, 0.14), spoke(a - 4, 1.1 + length * 0.55, 0.26), spoke(a - 24, 1.1 + length * 0.92, 0.2)
            horn("Tusk", [(s * p.x, p.y, p.z) for p in (root, mid, tip)], girth, brass, 10, 0.12, 50, 0.8)
            ball("Socket", dark, place(s * root.x, root.y, 0.13, 0, 0.125), 14)

    both(tusks)
    studs(orchid, 12, 1.11, 0.058, 0.21, 30, phase=0.5)
    gem("Crown", orchid, place(0, 1.2, 0.32, 0, (0.15, 0.21, 0.14)), 8)
    for s in (1, -1):
        horn("Crown horn", [(s * 0.12, 1.14, 0.2), (s * 0.3, 1.36, 0.28), (s * 0.24, 1.62, 0.16)], 0.085, brass, 9, 0.12, 50, 0.8)


def extreme():
    trim = gold(0.8)
    red = enamel("Crimson", rgb("#d81a22"), rgb("#42020d"))
    ruby = stone("Ruby", rgb("#f5142f"), rgb("#ffc7b0"), 0.5)
    black = metal("Black", (0.09, 0.05, 0.055), 0.2, 0.8, bright=3)
    band("Rim", 0.97, 1.07, 0.17, trim, 0.1)
    channel("Track", 1.05, 1.17, 0.15, red)
    band("Edge", 1.15, 1.25, 0.1, trim, 0.1)

    # Claws rake upwards in three overlapping rows.
    def claws(s):
        for i in range(6):
            a = 149 - i * 22.5
            reach = 1.6 + 0.16 * sin((i + 1) / 7 * pi)
            blade("Claw", s * a, 1.06, reach, 0.21, red, -s * 27, -0.06, 0.13, 0.08, 34, 1.15)
            blade("Edge claw", s * (a + 9), 1.1, reach - 0.2, 0.11, trim, -s * 22, 0.05, 0.09, 0.08, 34, 1.2)
            blade("Scale", s * (a - 9), 1.1, 1.34, 0.1, black, -s * 10, 0.08, 0.08, 0.02, 14, 1.4)
        horn("Horn", [(s * 0.2, 1.12, 0.18), (s * 0.5, 1.3, 0.3), (s * 0.66, 1.52, 0.24), (s * 0.55, 1.78, 0.1)], 0.115, trim, 15, 0.14, 70, 0.85)

    both(claws)
    studs(ruby, 14, 1.11, 0.055, 0.22, 30, phase=0.5)
    gem("Crown", ruby, place(0, 1.18, 0.34, 0, (0.17, 0.22, 0.15)), 8)
    both(lambda s: gem("Crown side", ruby, place(s * 0.24, 1.13, 0.27, -s * 14, (0.07, 0.11, 0.09)), 8))


def insane():
    trim = metal("Sun gold", (1.0, 0.62, 0.15), 0.14, 0.7)
    hot = enamel("Amber", rgb("#ff7a0c"), rgb("#7a1802"))
    opal = stone("Fire opal", rgb("#ff4a12"), rgb("#ffe98a"), 0.6)
    fire = flare("Flare", rgb("#ffc23c"), rgb("#ff4204"), 0.7, 1.12, 1.6)
    band("Rim", 0.97, 1.07, 0.17, trim, 0.1)
    channel("Track", 1.05, 1.18, 0.15, hot)
    band("Edge", 1.16, 1.26, 0.1, trim, 0.1, wave=lambda t, r, z: 0.014 * sin(36 * t) * (r > 1.2))
    count = 26
    for i in range(count):
        a = i * 360 / count
        if abs(a - 180) < 12:
            continue
        tall = 0.56 if i % 2 == 0 else 0.4
        p = spoke(a, 1.12)
        flame("Flare", p.x, p.y, -0.05 if i % 2 == 0 else 0.02, tall, 0.06, 0.13 if i % 2 == 0 else 0.095, fire if i % 2 == 0 else trim, -a, 1 if a < 180 else -1)
    for i in range(48):
        a = i * 7.5
        gem("Ray", trim, ring(a, 1.115, 0.155, (0.022, 0.05, 0.04)), 4)
    studs(opal, 12, 1.115, 0.066, 0.21, 30, phase=0.5)
    gem("Crown", opal, place(0, 1.18, 0.33, 0, 0.18), 10)
    for i in range(12):
        gem("Halo", trim, place(0.22 * sin(i * tau / 12), 1.18 + 0.22 * cos(i * tau / 12), 0.3, -i * 30, (0.035, 0.055, 0.05)), 4)


def nightmare():
    dusk = metal("Dusk", (0.12, 0.06, 0.25), 0.18, 0.88, coat=0.7, bright=3.6)
    bone = metal("Pewter", (0.55, 0.46, 0.8), 0.2, 0.92, bright=1.6)
    umbra = stone("Umbra", rgb("#9226ff"), rgb("#f0c8ff"), 0.9)
    skin = enamel("Membrane", rgb("#4b1496"), rgb("#0e0226"), 0.3)
    band("Rim", 0.97, 1.06, 0.17, bone, 0.1)
    channel("Track", 1.04, 1.17, 0.14, dusk)
    band("Edge", 1.15, 1.25, 0.1, dusk, 0.11)

    def bat(s):
        joint = V((1.0, 0.86, -0.04))
        tips = [V((1.4, 1.62, -0.06)), V((1.84, 1.02, -0.06)), V((1.84, 0.34, -0.06)), V((1.62, -0.3, -0.06)), V((1.2, -0.82, -0.06))]
        outline = [(0.7, 0.78), (joint.x, joint.y + 0.06)]
        outline.append((tips[0].x, tips[0].y))
        for a, b in zip(tips, tips[1:]):
            for k in range(1, 9):
                t = k / 8
                p = a.lerp(b, t)
                pull = 0.24 * sin(pi * t) ** 0.8
                towards = (joint - p).normalized()
                outline.append((p.x + towards.x * pull, p.y + towards.y * pull))
        outline.append((0.8, -0.6))
        outline = [(s * x, y) for x, y in outline]
        plate("Wing", outline if s > 0 else outline[::-1], skin, 0.02, 0.008, place(0, 0, -0.12))
        for i, tip in enumerate(tips):
            bow = joint.lerp(tip, 0.5) + V((0.05, 0.1 - i * 0.012, 0.07))
            horn("Finger", [(s * p.x, p.y, p.z) for p in (joint, bow, tip)], 0.062, bone if i == 0 else dusk, 7, 0.1, 50, 0.6)
            crystal("Claw", bone, place(s * tip.x, tip.y, tip.z, -s * (18 + i * 32), (0.035, 0.15, 0.035)), 5, seed=i + 1)
        ball("Knuckle", bone, place(s * joint.x, joint.y, 0, 0, 0.1), 14)
        gem("Knuckle stone", umbra, place(s * joint.x, joint.y, 0.1, 0, 0.075), 6)

    both(bat)
    for i in range(20):
        a = i * 18
        if 20 < a < 160 or 200 < a < 340:
            blade("Thorn", a, 1.18, 1.36, 0.07, bone, 0, 0.06, 0.07)
    # The moon hangs in the crown, points upward.
    moon = []
    for i in range(33):
        t = radians(-128 + 256 * i / 32)
        moon.append((0.33 * sin(t), -0.33 * cos(t)))
    for i in range(1, 32):
        t = radians(118 - 236 * i / 32)
        moon.append((0.27 * sin(t), 0.12 - 0.27 * cos(t)))
    plate("Moon", moon, metal("Moon", (0.86, 0.78, 1.0), 0.15, 0.7), 0.08, 0.025, place(0, 1.42, 0.16))
    gem("Crown", umbra, place(0, 1.42, 0.22, 0, (0.11, 0.19, 0.11)), 6)
    studs(umbra, 14, 1.105, 0.055, 0.21, 30, 6, 0.5)


def hell():
    crust = molten("Crust", (0.12, 0.05, 0.042), rgb("#ff3000"), 3.0, 8, 0.055)
    char = metal("Char", (0.17, 0.07, 0.05), 0.24, 0.9, bright=3.2)
    iron = metal("Hot iron", (0.62, 0.23, 0.12), 0.2, 0.9, bright=1.9)
    fire = flare("Fire", rgb("#ff9a1c"), rgb("#c40c02"), 1.5, 1.1, 1.85)
    heart = flare("Heart", rgb("#ffe07a"), rgb("#ff5c06"), 1.9, 1.05, 1.55)
    coal = stone("Coal", rgb("#ff3a0a"), rgb("#ffe27a"), 1.8)
    band("Rim", 0.97, 1.07, 0.18, iron, 0.11)
    channel("Track", 1.05, 1.2, 0.15, crust)
    band("Edge", 1.17, 1.3, 0.1, crust, 0.13)
    dice = Random(3)
    for i in range(30):
        a = -128 + i * 256 / 29
        tall = (0.44 + 0.3 * abs(cos(radians(a) * 1.3))) * (0.8 + 0.4 * dice.random())
        p = spoke(a, 1.12)
        lean = 0.2 * (-1 if a > 0 else 1) * sin(radians(abs(a)))
        flame("Fire", p.x, p.y, -0.2, tall, lean, 0.17, fire, -a * 0.86, 1 if i % 2 else -1)
        if i % 2:
            flame("Heart", p.x, p.y, -0.1, tall * 0.62, lean * 0.7, 0.1, heart, -a * 0.86, -1)

    def side(s):
        ram = [(0.66, 0.96, 0.12), (1.06, 1.38, 0.16), (1.52, 1.3, 0.12), (1.68, 0.8, 0.12), (1.46, 0.38, 0.28), (1.2, 0.5, 0.42), (1.27, 0.78, 0.46)]
        horn("Ram horn", [(s * x, y, z) for x, y, z in ram], 0.23, char, 34, 0.2, 150, 0.58)
        for a in (98, 116, 134, 152):
            blade("Spike", s * a, 1.2, 1.52, 0.11, iron, -s * 8, 0.04, 0.1, 0.05)

    both(side)
    studs(coal, 14, 1.125, 0.055, 0.21, 30, phase=0.5)
    for x, tall, w in ((0, 0.48, 0.12), (0.2, 0.36, 0.09), (0.38, 0.25, 0.07)):
        for s in (1, -1) if x else (1,):
            sweep("Crown", [(s * x, 1.16 - x * 0.1, 0.18), (s * x * 1.1, 1.2 + tall * 0.5, 0.26), (s * x * 1.3, 1.2 + tall, 0.16)], lambda t: w * (1 - t**1.4) + 0.003, lambda t: w * (1 - t) + 0.003, iron, 16, 4)
    gem("Crown stone", coal, place(0, 1.2, 0.36, 0, (0.1, 0.15, 0.1)), 8)


def near_impossible():
    ebon = metal("Ebon", (0.035, 0.14, 0.11), 0.16, 0.9, coat=0.6, bright=4.4)
    verd = metal("Verdigris", (0.24, 0.74, 0.52), 0.18, 0.92, bright=1.6)
    aura = glow("Aura", rgb("#22ff8c"), 3.6)
    emerald = stone("Emerald", rgb("#04c069"), rgb("#ccffe4"), 0.85)
    band("Rim", 0.97, 1.05, 0.18, verd, 0.1)
    channel("Track", 1.03, 1.19, 0.12, ebon)
    band("Edge", 1.17, 1.26, 0.1, ebon, 0.11)
    # An unread script burns in the track.
    dice = Random(21)
    for i in range(36):
        a = i * 10 + 5
        if abs(a - 180) < 26:
            continue
        strokes = [((-0.02, -0.042), (-0.02, 0.042))] + [
            ((dice.choice((-0.02, 0.022)), dice.choice((-0.042, 0, 0.042))), (0.022, dice.choice((-0.03, 0.01, 0.042)))) for _ in range(2)
        ]
        for start, end in strokes:
            if start != end:
                sweep("Rune", [(*start, 0), (*end, 0)], lambda t: 0.007, lambda t: 0.007, aura, 2, 6, ring(a, 1.11, 0.13))

    def briar(s):
        # Two thorned stems plait themselves around the ring.
        for phase in (0, pi):
            path = [spoke(s * (162 - 148 * i / 26), 1.27 + 0.07 * sin(i * 0.95 + phase), 0.1 + 0.08 * cos(i * 0.95 + phase)) for i in range(27)]
            sweep("Briar", path, lambda t: 0.045 * (1 - 0.6 * t), lambda t: 0.045 * (1 - 0.6 * t), ebon if phase else verd, 130, 10, ridge=lambda t: 0.16 * sin(t * 60))
        for i in range(12):
            a = 154 - i * 12.4
            blade("Thorn", s * a, 1.26, 1.5 + 0.08 * (i % 2), 0.05, verd if i % 2 else ebon, -s * 9, 0.08, 0.05, 0.03)
        for i, (a, r, k, turn) in enumerate(((24, 1.66, 0.14, 6), (49, 1.72, 0.13, 10), (76, 1.74, 0.17, -8), (100, 1.72, 0.12, 14), (122, 1.7, 0.15, -6), (145, 1.66, 0.11, 10))):
            p = spoke(s * a, r, 0.05)
            crystal("Shard", emerald, place(p.x, p.y - k, p.z, -s * turn, (k * 0.42, k * 2.2, k * 0.42)), 6, seed=i + 3)

    both(briar)
    for k in range(3):
        path = [spoke(120 * k + j * 9, 1.62 + 0.05 * sin(j * 0.8 + k), -0.25) for j in range(12)]
        sweep("Rite", path, lambda t: 0.017 * sin(pi * t) + 0.002, lambda t: 0.017 * sin(pi * t) + 0.002, aura, 70, 8)
    gem("Crown", emerald, place(0, 1.24, 0.32, 0, (0.13, 0.25, 0.13)), 6)
    both(lambda s: gem("Crown side", emerald, place(s * 0.2, 1.18, 0.26, -s * 16, (0.065, 0.13, 0.08)), 6))


def impossible():
    silver = metal("Platinum", (0.88, 0.91, 0.97), 0.1, 0.8, bright=1.15)
    ice = diamond("Midnight", (0.2, 0.42, 1.0), 0.2)
    pale = diamond("Diamond", (0.7, 0.85, 1.0), 0.16)
    blue = stone("Star", rgb("#2f7dff"), rgb("#eafcff"), 0.9)
    rose = diamond("Aurora", (0.55, 0.3, 1.0), 0.2, 300)
    band("Rim", 0.97, 1.04, 0.18, silver, 0.1)
    channel("Track", 1.02, 1.2, 0.13, metal("Night", (0.03, 0.06, 0.2), 0.12, 0.5, coat=1))
    band("Edge", 1.18, 1.26, 0.12, silver, 0.1)
    for i in range(36):
        a = i * 10
        if abs(a - 180) > 22:
            gem("Pave", pale if i % 3 else blue, ring(a, 1.11, 0.2, 0.074, 0, -6), 8, seed=i + 1)

    def wing(s):
        rows = ((11, 26, 13.2, 1.02, 0.115, -0.16, 1.08), (9, 38, 13.6, 0.66, 0.1, -0.04, 1.1), (8, 46, 13.6, 0.36, 0.085, 0.07, 1.14))
        for row, (count, first, gap, length, width, z, start) in enumerate(rows):
            for i in range(count):
                a = first + i * gap
                k = length * (1 - 0.055 * i) * (1.0 if i else 0.88)
                root = spoke(a + 8, start, z)
                heading = a - 16 + i * 1.6
                tip = root + spoke(heading, k)
                mid = root.lerp(tip, 0.52) + spoke(heading + 90, 0.09 * k) + V((0, 0, 0.07))
                sweep("Feather", [(s * p.x, p.y, p.z) for p in (root, mid, tip)], lambda t: width * (1 - t**2.6) * (0.6 + 0.7 * t) + 0.003, lambda t: 0.05 * (1 - t**2) + 0.003, (pale, ice, ice)[i % 3] if row != 1 else (ice, rose, ice)[i % 3], 7, 4)

    both(wing)
    for i in range(-4, 5):
        tall = 0.72 - 0.115 * abs(i)
        crystal("Crown", ice if i % 2 == 0 else rose, place(0.155 * i, 1.16 - 0.012 * i * i, 0.16, -i * 8, (0.085, tall, 0.085)), 6, seed=abs(i) + 4)
    gem("Crown stone", blue, place(0, 1.2, 0.34, 0, (0.15, 0.2, 0.14)), 8)
    both(lambda s: gem("Crown side", pale, place(s * 0.23, 1.16, 0.3, -s * 12, (0.08, 0.12, 0.1)), 8))
    for x, y, z, r in ((-1.3, 1.44, 0.5, 0.26), (0.05, 1.84, 0.5, 0.3), (1.52, 0.72, 0.5, 0.22), (-1.02, -0.52, 0.6, 0.17), (0.92, -0.72, 0.6, 0.15)):
        glint(x, y, z, r)


SETTINGS = [easy, normal, hard, very_hard, extreme, insane, nightmare, hell, near_impossible, impossible]
# Vertical centre and height of the whole medal.
FRAME = [(-0.04, 3.42), (-0.02, 3.35), (-0.05, 3.4), (0.05, 3.55), (0.12, 3.75), (-0.02, 3.6), (0.12, 4.05), (0.1, 3.9), (0.1, 3.75), (0.2, 4.0)]


def mount(rank):
    SETTINGS[rank - 1]()
    sculpt(rank, place(0, -1.2, 0.36, 0, 0.36 if rank not in (8, 9) else 0.34, 0))


def dish(mark, pattern):
    """The enamelled face, engraved under the glass."""
    base, tint, hue = rgb(mark["base"]), rgb(mark["tint"]), rgb(mark["hue"])
    mat, tree, bs = shader("Dish")
    where = tree.nodes.new("ShaderNodeAttribute")
    where.attribute_name = "reach"
    tone = ramp(tree, where.outputs["Fac"], [(0.0, blend(tint, hue, 0.5)), (0.42, tint), (0.86, base), (1.0, blend(base, (0, 0, 0), 0.6))])
    tree.links.new(tone, bs.inputs["Base Color"])
    tree.links.new(tone, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = 0.17
    bs.inputs["Metallic"].default_value = 0.82
    bs.inputs["Roughness"].default_value = 0.26
    bs.inputs["Coat Weight"].default_value = 1
    bs.inputs["Coat Roughness"].default_value = 0.03
    rows, columns = 110, 540
    verts, faces = [(0, 0, -0.32)], []
    for i in range(1, rows + 1):
        r = i / rows
        for j in range(columns):
            t = j * tau / columns
            x, y = r * sin(t), r * cos(t)
            cut = {
                "rays": lambda: 0.5 + 0.5 * sin(t * 36),
                "swirl": lambda: 0.5 + 0.5 * sin(t * 24 + r * 9),
                "waves": lambda: 0.5 + 0.5 * sin((y + 0.035 * sin(x * 15)) * 46),
                "scales": lambda: 1 - min(1, (((x * 9 + (int((y + 2) * 7) % 2) * 0.5) % 1 - 0.5) ** 2 * 4 + (((y + 2) * 7) % 1) ** 2) ** 0.5),
                "ripples": lambda: 0.5 + 0.5 * sin(r * 62 + 1.7 * sin(t * 12)),
                "facets": lambda: abs(((t * 16 / tau + r * 2.0) % 1) - 0.5) + abs(((t * 16 / tau - r * 2.0) % 1) - 0.5),
            }[pattern]()
            fade = min(1, r * 5) * min(1, (1 - r) * 12)
            verts.append((x, y, -0.32 + 0.27 * r**3 + 0.017 * cut * fade))
    for j in range(columns):
        faces.append((0, 1 + (j + 1) % columns, 1 + j))
    for i in range(rows - 1):
        for j in range(columns):
            a, b = 1 + i * columns + j, 1 + i * columns + (j + 1) % columns
            faces.append((a, b, b + columns, a + columns))
    obj = mesh("Dish", verts, faces, mat, True)
    reach = obj.data.attributes.new("reach", "FLOAT", "POINT")
    reach.data.foreach_set("value", [min(1, (v[0] ** 2 + (v[1] - 0.12) ** 2) ** 0.5) for v in verts])
    turned("Backplate", [(1.2, -0.02), (1.2, -0.3), (0.9, -0.38), (0.9, -0.1)], metal("Back", (0.3, 0.26, 0.24), 0.3), 96)
