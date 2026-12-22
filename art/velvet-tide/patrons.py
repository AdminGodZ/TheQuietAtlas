"""The two river otters on the landing, waiting for the curtain to rise."""

from math import pi, sin
from random import Random

import numpy as np
from mathutils import Quaternion as Q, Vector as V
from mathutils.bvhtree import BVHTree

from features import eyeball
from sculpt import Clay, Coat, along, bell, curve, flatten, noise, pelt, ramp, settle
from studio import C, D, Model, X, Y, Z, bez, dims, frame
from keepsakes import acorn, cravat, programme

WALNUT = 0x562D23
MINK = 0x361F1C
HONEY = 0xC48A55
BUFF = 0xEDC497
CREAM = 0xFFF0D4


def brown(p, kit, seed):
    """Chestnut guard coat over a cool, dark undercoat."""
    broad = noise(p, 0.083, seed)
    fine = noise(p, 0.017, seed + 1)
    coat = Coat(len(p), 0x804529 if kit else WALNUT)
    coat.lay(0xC27F47 if kit else 0x965130, 0.43 + 0.38 * broad)
    return coat.dim(1 + 0.19 * fine), fine


def nose(head, name, kit):
    # The top is almost horizontal. Two nostrils cut back into the wings.
    clay = Clay((-0.115, -0.076, 0.282), (0.115, 0.069, 0.455), 0.003)
    clay.press((0, 0.002, 0.365), (0.082, 0.044, 0.049))
    clay.press((0.051, 0.003, 0.366), (0.035, 0.033, 0.039), both=True, soft=0.02)
    clay.press((0, -0.025, 0.368), (0.039, 0.031, 0.039), soft=0.023)
    clay.carve((0.041, -0.008, 0.405), (0.017, 0.012, 0.022), both=True, rot=Q(Z, 0.27), soft=0.007)
    clay.carve((0.048, -0.009, 0.396), (0.082, -0.017, 0.378), 0.007, 0.001, both=True, soft=0.005)
    clay.carve((0, -0.063, 0.389), (0, -0.023, 0.418), 0.004, 0.002, soft=0.006)
    p, faces, n = clay.skin(2300, 2)
    coat = Coat(len(p), 0x281818).lay(0x62403A, 0.37 * ramp(0.36, 1, n[:, 1]))
    coat.dim(1 + 0.17 * noise(p, 0.004, 812))
    if kit:
        p = (p - (0, 0, 0.365)) * (0.87, 0.85, 0.87) + (0, -0.006, 0.365)
    return pelt(frame(name + "Nose", parent=head), p, faces, coat.c, 0, n, C)


def whiskers(head, name, p, faces, kit):
    """Fit the lip and the staggered rows of follicles directly to the pads."""
    h = Model(name + "Whiskers", parent=head)
    tree = BVHTree.FromPolygons(p, faces)
    rng = Random(614 + kit)

    def at(x, y):
        return tree.ray_cast((x, y, 0.5), -Z)[0]

    path = [at(0, y) for y in np.linspace(-0.039, -0.106, 9)]
    h.tube(path, 0.0037, 0x30151B, D, 6)
    for s in (-1, 1):
        lip = []
        for t in np.linspace(0, 1, 19):
            y = -0.106 - 0.019 * sin(t * pi) + 0.008 * t * t
            lip.append(at(s * 0.107 * t, y) + Z * 0.001)
        h.tube(lip, np.linspace(0.0057, 0.0018, len(lip)).tolist(), 0x34191A, D, 6)
        for j in range(13):
            row, col = j % 3, j // 3
            root = at(s * (0.077 + 0.022 * col + row * 0.009), -0.079 + 0.021 * row + 0.003 * col)
            h.ball(root, (0.0037, 0.0034, 0.0035), 0x69412C, D, n=7, k=4)
            length = (0.196 if kit else 0.242) * rng.uniform(0.76, 1.12)
            end = root + V(
                (
                    s * length,
                    (row - 1) * 0.056 - 0.054 + 0.049 * rng.random(),
                    0.064 - 0.032 * col + 0.05 * rng.random(),
                )
            )
            arch = V((0, 0.021 + 0.019 * rng.random(), 0.047))
            line = [
                bez(root, root.lerp(end, 0.37) + arch, end + arch - s * X * 0.075, end, i / 10)
                for i in range(11)
            ]
            h.tube(
                line, np.linspace(0.00185, 0.00018, len(line)).tolist(), 0xFFE8C4 if col else BUFF, D, 4
            )
    h.finish()


def face(root, name, kit):
    head = frame(name + "Head", (0, 0.92 if kit else 0.987, 0.051), parent=root)
    c = Clay((-0.45, -0.35, -0.375), (0.45, 0.37, 0.446), 0.0078)
    # A long, low crown behind the eyes, full cheeks and a small tucked chin.
    c.press((0, 0.022, -0.049), (0.326, 0.282 if kit else 0.251, 0.278))
    c.press((0, 0.047, 0.077), (0.28, 0.213 if kit else 0.19, 0.184), soft=0.091)
    c.press((0, -0.111, 0.035), (0.263, 0.131, 0.235), soft=0.078)
    c.press((0.195, -0.051, 0.066), (0.141, 0.137, 0.161), both=True, soft=0.076)
    c.press((0.143, 0.106, 0.157), (0.097, 0.059, 0.078), both=True, soft=0.067, rot=Q(Z, -0.21))
    c.press((0, 0.034, 0.191), (0, -0.019, 0.312), 0.117, 0.067, soft=0.065)
    c.press((0, -0.118, 0.207), (0.15, 0.078, 0.115), soft=0.044)
    c.press((0.079, -0.058, 0.269), (0.112, 0.088, 0.101), both=True, soft=0.042, rot=Q(Y, -0.19))
    c.carve((0, -0.111, 0.377), (0, -0.056, 0.397), 0.04, 0.026, soft=0.014)
    # Small folded ears, cupped towards the front.
    c.press((0.316, 0.076, -0.053), (0.082, 0.083, 0.057), rot=Q(Y, 0.63), both=True, soft=0.037)
    c.carve((0.347, 0.082, -0.012), (0.058, 0.058, 0.046), rot=Q(Y, 0.63), both=True, soft=0.018)
    c.press((0.339, 0.052, -0.024), (0.031, 0.024, 0.022), both=True, soft=0.012)
    eye = (0.158, 0.037 if kit else 0.046, 0.202 if kit else 0.198)
    radius = 0.071 if kit else 0.062
    c.carve(eye, (radius, 0.95 * radius, radius), soft=0.018, both=True)
    p, faces, n = c.skin(14900, 2)
    x, y, z = p.T
    a = np.abs(x)
    coat, fine = brown(p, kit, 511)
    # The pale throat flows up into a scalloped cheek and luminous whisker pads.
    front = ramp(0.04, 0.19, z)
    cheek = ramp(0.016, -0.058, y + 0.073 * bell(a, 0.159, 0.093) + 0.015 * fine)
    pale = cheek * ramp(-0.12, 0.18, z)
    coat.lay(0xC59165, pale).lay(BUFF, 0.87 * pale * ramp(0.055, 0.23, z))
    coat.lay(CREAM, ramp(0.247, 0.335, z + 0.009 * fine) * ramp(0.038, -0.015, y))
    coat.lay(HONEY, 0.48 * front * bell(x, 0, 0.07) * bell(y, 0.079, 0.12))
    orbit = np.linalg.norm((np.stack((a, y, z), 1) - eye) / (1.16, 0.94, 1), axis=1)
    coat.lay(MINK, ramp(radius + 0.05, radius - 0.003, orbit))
    brow = bell(a, 0.163, 0.063) * bell(y + 0.25 * (a - 0.16), 0.14, 0.031)
    coat.lay(0xDEA05F, 0.62 * brow * front)
    if kit:
        coat.lay(0xFCD28C, 0.53 * front * bell(x, 0, 0.055) * bell(y, 0.105, 0.064))
        coat.lay(CREAM, 0.55 * pale * ramp(0.13, 0.275, z))
    ear = ramp(0.302, 0.333, a) * ramp(0.012, 0.055, y) * ramp(-0.122, -0.056, z)
    coat.lay(0x512521, ear).lay(0xAE6943, ear * ramp(0.361, 0.39, a))
    # Fur radiates from the bridge, turning down into a longer ruff at the jaw.
    flow = np.stack((x * 2.35, 1.5 * y + 0.04 - 0.23 * pale, -0.49 + 0.08 * fine), axis=1)
    length = 0.012 + 0.024 * ramp(0.311, 0.062, z) + 0.018 * pale * ramp(0.217, 0.022, z)
    if kit:
        # One small cowlick breaks the pup's round silhouette.
        tuft = bell(x + 0.055, 0, 0.081) * bell(z, 0.011, 0.089) * ramp(0.225, 0.293, y)
        flow[:, 0] += 0.69 * tuft
        length += 0.052 * tuft
    length *= ramp(radius - 0.007, radius + 0.024, orbit) * (1 - 0.67 * ear)
    length *= 1 - 0.8 * ramp(0.29, 0.344, z) * ramp(-0.08, -0.105, y)
    skin = pelt(head, p, faces, coat.c, length * (1.24 if kit else 1), flatten(flow, n))
    snout = nose(head, name, kit)
    whiskers(head, name, p, faces, kit)
    iris = ((0.085, 0.034, 0.015), (0.042, 0.014, 0.007), (0.008, 0.004, 0.004))
    for s in (-1, 1):
        at = (s * eye[0], *eye[1:])
        turn = Q(Y, s * 0.418) @ Q(X, -0.107)
        globe = eyeball(
            name + "Eye" + ("L" if s < 0 else "R"),
            at,
            turn,
            head,
            0.0382,
            iris,
            0.015,
            (0.011, (0.0057, 0.0058, 0.0023)),
            pupil=0.538 if kit else 0.511,
            material="Cornea",
        )
        globe.scale = (radius / 0.0382,) * 3
    return skin, snout


def torso(root, name, kit):
    c = Clay((-0.44, -0.063, -0.51), (0.44, 1.071, 0.467), 0.009)
    c.press((0, 0.368, -0.101), (0.289, 0.346, 0.31))
    c.press((0, 0.446, -0.025), (0.266, 0.33, 0.262), soft=0.087)
    c.press((0, 0.526, -0.023), (0, 0.855, 0.029), 0.239, 0.197, soft=0.069)
    c.press((0.191, 0.219, -0.087), (0.137, 0.201, 0.209), soft=0.039, both=True)
    # A webbed hind foot, with five toes spreading out from each ankle.
    c.press((0.193, 0.108, -0.067), (0.21, 0.069, 0.12), 0.094, 0.073, both=True)
    c.press((0.223, 0.059, 0.167), (0.111, 0.058, 0.134), soft=0.03, both=True, rot=Q(Y, 0.27))
    claws = Model(name + "Claws", parent=root)
    for j in range(-2, 3):
        toe = (0.242 + j * 0.044, 0.045, 0.274 - 0.012 * j - 0.01 * j * j)
        c.press(toe, (0.026, 0.037, 0.063), both=True, rot=Q(Y, 0.25 + j * 0.104), soft=0.009)
        for s in (-1, 1):
            tip = Q(Y, s * (0.25 + j * 0.104)) @ Z
            at = V((toe[0] * s, toe[1], toe[2]))
            claws.tube(
                [
                    at + tip * 0.047 + Y * 0.012,
                    at + tip * 0.063 + Y * 0.008,
                    at + tip * 0.077 - Y * 0.005,
                ],
                [0.011, 0.008, 0.001],
                0x442A21,
                C,
                7,
            )
    claws.finish()
    c.floor(0.006, 0.012)
    p, faces, n = c.skin(8700, 2)
    x, y, z = p.T
    coat, fine = brown(p, kit, 706)
    bib = ramp(0.06, 0.178, z) * ramp(0.201, 0.565, y + 0.029 * fine)
    coat.lay(BUFF, bib).lay(CREAM, bib * ramp(0.47, 0.902, y))
    foot = ramp(0.18, 0.095, y) * ramp(-0.17, 0.11, z)
    coat.lay(MINK, foot).lay(0x93523B, foot * 0.38 * ramp(0.23, 0.3, z))
    length = (0.044 + 0.013 * bib + 0.006 * fine) * (1 - 0.67 * foot) * ramp(0.016, 0.071, y)
    flow = np.stack((x * 0.86, -1 + 0.083 * fine, -0.38 + 1.57 * foot), axis=1)
    if kit:
        p[:, 1] *= 0.909
        p[:, 0] *= 1.035
        length *= 1.26
    return pelt(frame(name + "Torso", parent=root), p, faces, coat.c, length, flatten(flow, n))


def forelegs(root, name, kit):
    hands = frame(name + "Paws", (0, 0.626 if kit else 0.684, 0.025), parent=root)
    c = Clay((-0.381, -0.341, -0.163), (0.381, 0.139, 0.45), 0.0073)
    c.press((0.183, -0.022, -0.031), (0.241, -0.133, 0.123), 0.09, 0.087, both=True)
    grip = 0.109 if kit else 0.155
    c.press((0.241, -0.134, 0.117), (grip, -0.205, 0.281), 0.086, 0.058, both=True, soft=0.053)
    c.press((grip, -0.194, 0.272), (0.056, 0.069, 0.047), both=True, soft=0.025)
    # Fingers curl around the prop. The thumbs stay behind it.
    c.press((grip, -0.169, 0.266), (grip - 0.046, -0.138, 0.267), 0.025, 0.019, both=True, soft=0.017)
    for j in range(4):
        y = -0.144 - 0.034 * j
        span = 0.071 - 0.008 * (j - 1.23) ** 2
        z = 0.341 - 0.007 * j
        c.press(
            (grip + 0.018, y, 0.301), (grip - span, y + 0.005, z), 0.019, 0.015, both=True, soft=0.006
        )
    p, faces, n = c.skin(6600, 1)
    x, y, z = p.T
    coat, fine = brown(p, kit, 731)
    finger = ramp(0.153, 0.31, z)
    coat.lay(MINK, 0.94 * finger).lay(0x985A43, ramp(0.318, 0.355, z) * 0.53)
    flow = np.stack(
        (-np.sign(x) * ramp(0.08, 0.32, z), -0.84 + 0.86 * finger, 0.91 + 0.11 * fine), axis=1
    )
    length = 0.037 - 0.031 * finger
    if kit:
        acorn(hands)
    else:
        programme(hands)
    return pelt(hands, p, faces, coat.c, length, flatten(flow, n))


def tail(root, name, kit):
    # Flatten the last third of the taper where it rests on the planks.
    c = Clay((-0.692, -0.055, -1.068), (0.235, 0.42, 0.217), 0.012)
    path = curve(
        [
            (0, 0.243, 0, 0.121),
            (-0.041, 0.154, -0.204, 0.136),
            (-0.117, 0.112, -0.427, 0.105),
            (-0.292, 0.091, -0.649, 0.081),
            (-0.467, 0.062, -0.771, 0.052),
            (-0.579, 0.039, -0.904, 0.018),
        ],
        15,
    )
    for a, b in zip(path, path[1:]):
        c.press(a[:3], b[:3], a[3], b[3], soft=0.019)
    c.floor(0.008, 0.018)
    p, faces, n = c.skin(2400, 2)
    t, way = along(p, path)
    coat, fine = brown(p, kit, 678)
    coat.lay(MINK, 0.7 * t)
    length = (0.032 - 0.01 * t + 0.004 * fine) * ramp(0.015, 0.061, p[:, 1])
    joint = frame(name + "Tail", (0, 0, -0.202), parent=root)
    return pelt(joint, p, faces, coat.c, length, flatten(way, n))


def build():
    for i, name in enumerate(("Otter", "Kit")):
        spec = dims["animals"][i]
        root = frame(name, spec["at"], Q(Y, spec["yaw"]))
        kit = i == 1
        body = torso(root, name, kit)
        skull, snout = face(root, name, kit)
        if not kit:
            cravat(root)
        settle(
            [body, skull, snout, forelegs(root, name, kit), tail(root, name, kit)], depth=0.5, count=24
        )
