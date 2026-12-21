"""Ten faces for ten degrees of difficulty.

The family starts with a contented jade sprite and ends with a crowned diamond
skull. Eyes carry their own light so the expression survives at text size.
"""

from math import cos, pi, radians, sin, tau
from random import Random

import bpy
import numpy as np
from mathutils import Matrix, Vector as V

from forge import (
    Clay,
    FACE,
    ball,
    carve,
    crystal,
    diamond,
    enamel,
    facet,
    gem,
    glow,
    join,
    leaf,
    mesh,
    meet,
    metal,
    molten,
    place,
    ramp,
    rgb,
    shader,
    stone,
    sweep,
)


def gold(age=0.75):
    return metal("Gold", (0.95, 0.56, 0.17), 0.17, age)


def steel(age=0.8):
    return metal("Steel", (0.62, 0.68, 0.76), 0.18, age)


def both(make):
    """Build a part on the right, then its mirror image on the left."""
    make(1)
    make(-1)


def horn(name, points, girth, mat, rings=16, depth=0.05, n=80, taper=0.85, flat=1.0):
    def body(t):
        return girth * max(0.0, 1 - t) ** taper + 0.004

    return sweep(
        name,
        points,
        body,
        lambda t: body(t) * flat,
        mat,
        n,
        20,
        ridge=lambda t: depth * (abs(sin(t * rings * pi)) - 0.5) * (1 - t * 0.7),
        smooth=True,
    )


def flame(name, x, y, z, height, lean, width, mat, turn=0.0, waves=1.0):
    """A tongue of fire with a sharp crest."""
    path = []
    for i in range(8):
        t = i / 7
        path.append((lean * t * t + width * 0.55 * waves * sin(t * tau * 0.95) * (0.25 + t * 0.6), height * t, 0.1 * sin(t * pi)))
    return sweep(
        name,
        path,
        lambda t: width * (1 - t) ** 0.8 * (0.55 + 1.5 * t * (1 - t) * 1.6),
        lambda t: width * 0.5 * (1 - t) ** 0.9,
        mat,
        30,
        4,
        place(x, y, z, turn),
    )


def flare(name, root, tip, power, low, high):
    """Fire that cools from its root to its tips, measured from the centre."""
    mat, tree, bs = shader(name)
    geo = tree.nodes.new("ShaderNodeNewGeometry")
    size = tree.nodes.new("ShaderNodeVectorMath")
    size.operation = "LENGTH"
    tree.links.new(geo.outputs["Position"], size.inputs[0])
    span = tree.nodes.new("ShaderNodeMapRange")
    span.inputs["From Min"].default_value = low
    span.inputs["From Max"].default_value = high
    tree.links.new(size.outputs["Value"], span.inputs["Value"])
    tone = ramp(tree, span.outputs["Result"], [(0.0, root), (1.0, tip)])
    tree.links.new(tone, bs.inputs["Base Color"])
    tree.links.new(tone, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = power
    bs.inputs["Metallic"].default_value = 0.8
    bs.inputs["Roughness"].default_value = 0.22
    return mat


def glint(x, y, z, r):
    """A four-pointed star of light resting on a facet."""
    points = []
    for i in range(16):
        a = i * tau / 16
        k = (1, 0.13, 0.17, 0.13)[i % 4] * (1 if i % 8 == 0 or i % 4 else 0.62)
        points.append((k * sin(a), k * cos(a), 0))
    mesh("Glint", points, [tuple(reversed(range(16)))], glow("Glint", (0.8, 0.94, 1.0), 5), False, place(x, y, z, 9, r))


def lids(clay, c, r, turn=0.0, lid=None, slope=0.0, floor=None, rise=0.0):
    """An eye opening cut by straight upper and lower lids."""
    shape = clay.ball(c, r, turn)
    if lid is not None:
        shape = meet(shape, clay.below(c[1] + lid - slope * c[0], slope), 0.015)
    if floor is not None:
        shape = meet(shape, -clay.below(c[1] + floor - rise * c[0], rise), 0.015)
    return shape


def tooth(name, x, y, z, length, width, mat, lean=0.0):
    return sweep(
        name,
        [(0, 0, 0), (lean * 0.3, -length * 0.55, 0.03), (lean, -length, 0)],
        lambda t: width * (1 - t**1.7) + 0.002,
        lambda t: width * 0.8 * (1 - t**1.7) + 0.002,
        mat,
        9,
        10,
        place(x, y, z),
    )


def easy():
    jade = enamel("Jade", rgb("#2fc878"), rgb("#0a5e3c"))
    trim, spark = gold(0.45), glow("Spark", rgb("#f4ffd0"), 1.9)
    c = Clay((1.15, 1.1, 0.8))
    head = join(c.ball((0, -0.06, 0), (0.9, 0.8, 0.56)), c.ball((0.42, -0.24, 0.16), (0.42, 0.36, 0.36)), 0.2)
    face = head.copy()
    arc = [radians(16 + 148 * i / 10) for i in range(11)]
    eye = c.chain([(0.38 + 0.2 * cos(a), -0.05 + 0.2 * sin(a), 0.5) for a in arc], [0.056] * 11, 0.01, flat=5)
    grin = [radians(-90 + 72 * i / 7) for i in range(8)]
    mouth = c.chain([(0.36 * cos(a), -0.12 + 0.3 * sin(a), 0.55) for a in grin], [0.06 - 0.003 * i for i in range(8)], 0.01, flat=5)
    head = carve(head, np.minimum(eye, mouth) - 0.012, 0.035)
    inset = face + 0.05
    head = join(head, c.ball((0, -0.13, 0.56), (0.08, 0.06, 0.07)), 0.05)
    c.cast("Face", head, jade)
    c.cast("Smile", meet(np.minimum(eye, mouth), inset, 0.01), spark)
    band = np.maximum(np.abs(face) - 0.034, np.abs(c.z - 0.01) - 0.06)
    c.cast("Rim", band, trim)
    fresh = enamel("Leaf", rgb("#76e04c"), rgb("#1d6f25"))
    sweep("Stem", [(0, 0.66, 0.1), (0.02, 0.8, 0.12), (0, 0.92, 0.14)], lambda t: 0.045, lambda t: 0.045, trim, 8, 10)
    both(lambda s: leaf("Leaf", fresh, place(0, 0.86, 0.14, -s * 58, 0.72, 22, 0), 1, 0.56, 0.2 * -s, 30))
    both(lambda s: gem("Freckle", stone("Dew", rgb("#ffd257"), (1, 1, 0.8), 0.8), place(s * 0.66, -0.2, 0.42, 0, 0.065, 0, s * 38)))


def normal():
    blue = enamel("Lagoon", rgb("#1c8fd6"), rgb("#052f68"))
    trim, spark = steel(0.6), glow("Spark", rgb("#c4f6ff"), 2.7)
    c = Clay((1.15, 1.15, 0.9))
    head = join(c.ball((0, 0.12, 0), (0.8, 0.74, 0.56)), c.ball((0, -0.42, 0.08), (0.44, 0.5, 0.42)), 0.26)
    head = join(head, c.ball((0.46, -0.12, 0.26), (0.24, 0.17, 0.2), 24), 0.16)
    brow = c.chain([(0.1, 0.2, 0.62), (0.34, 0.29, 0.56), (0.66, 0.25, 0.32)], [0.075, 0.085, 0.03], 0.03)
    head = join(head, brow, 0.07)
    head = join(head, c.chain([(0, 0.22, 0.58), (0, -0.08, 0.68), (0, -0.16, 0.7)], [0.055, 0.075, 0.1], 0.03), 0.07)
    head = join(head, c.ball((0, -0.47, 0.5), (0.2, 0.095, 0.1)), 0.08)
    face = head.copy()
    eye = lids(c, (0.35, 0.045, 0.5), (0.215, 0.13, 0.3), 5, 0.045, 0.06, -0.09, -0.1)
    mouth = c.chain([(0, -0.445, 0.62), (0.12, -0.45, 0.58), (0.25, -0.425, 0.46)], [0.022, 0.022, 0.012], 0.01, flat=5)
    head = carve(head, eye - 0.024, 0.03)
    head = carve(head, mouth, 0.03)
    c.cast("Face", head, blue)
    c.cast("Gaze", meet(eye, face + 0.055, 0.01), spark)
    # Tide lines set into the cheeks and chin.
    marks = None
    for i in range(2):
        line = c.chain([(0.3 + i * 0.1, -0.24 - i * 0.1, 0.5), (0.5 + i * 0.04, -0.16 - i * 0.12, 0.4), (0.68, 0.0 - i * 0.12, 0.2)], [0.024, 0.026, 0.01], 0.02, flat=9)
        marks = line if marks is None else np.minimum(marks, line)
    c.cast("Tide", meet(marks, np.abs(face) - 0.022, 0.01), trim)
    crown = np.maximum(np.abs(face - 0.035) - 0.045, np.abs(c.y - 0.5 - 0.1 * c.x) - 0.085)
    c.cast("Circlet", meet(crown, -(c.z + 0.1), 0.02), trim)
    gem("Tear", stone("Aqua", rgb("#12b4ea"), rgb("#e2ffff"), 0.6), place(0, 0.56, 0.57, 0, (0.15, 0.22, 0.13)), 8)
    for x, y in ((0.27, 0.0), (0.46, 0.02)):
        both(lambda s: gem("Bead", stone("Aqua", rgb("#12b4ea"), rgb("#e2ffff"), 0.6), place(s * x, 0.53 + 0.1 * x + y * 0.1, 0.62 - x * 0.42, 0, 0.062, 0, s * x * 70)))

    # Fins fold back over the ears, webbed between steel rays.
    def fin(s):
        for i in range(5):
            a = 34 + i * 24
            length = (0.72, 0.68, 0.56, 0.44, 0.34)[i]
            root = V((s * 0.66, 0.24 - i * 0.1, 0.02))
            tip = root + V((s * sin(radians(a)) * length, cos(radians(a)) * length, -0.1))
            mid = root.lerp(tip, 0.55) + V((s * 0.05, -0.04, 0.05))
            sweep("Web", [root, mid, root.lerp(tip, 0.86)], lambda t: 0.15 * (1 - t**2.4) + 0.004, lambda t: 0.03 * (1 - t) + 0.004, blue, 14, 4)
            sweep("Ray", [root + V((0, 0, 0.04)), mid + V((0, 0, 0.04)), tip], lambda t: 0.04 * (1 - t) + 0.004, lambda t: 0.04 * (1 - t) + 0.004, trim, 14, 8)

    both(fin)
    for x, tall in ((0, 0.56), (0.2, 0.4), (0.4, 0.26)):
        for s in (1, -1) if x else (1,):
            sweep("Crest", [(s * x, 0.6, 0.36 - x * 0.3), (s * x * 1.12, 0.66 + tall * 0.6, 0.3), (s * x * 1.3, 0.66 + tall, 0.05)], lambda t: 0.105 * (1 - t**1.5) + 0.003, lambda t: 0.1 * (1 - t) + 0.003, trim if x != 0.2 else blue, 14, 4)


def hard():
    blue = enamel("Sapphire", rgb("#2f54e0"), rgb("#0c145c"))
    trim, spark = steel(0.75), glow("Spark", rgb("#a9dcff"), 3.4)
    c = Clay((1.15, 1.3, 0.95))
    helm = join(c.ball((0, 0.22, -0.02), (0.82, 0.82, 0.62)), c.ball((0, -0.4, 0.04), (0.5, 0.62, 0.46)), 0.16)
    helm = join(helm, c.rod((0.42, -0.3, 0.12), (0, -0.92, 0.4), 0.13, 0.09), 0.14)
    keel = c.rod((0, 0.75, 0.3), (0, -0.95, 0.46), 0.12, 0.05)
    helm = join(helm, keel, 0.3)
    shell = helm.copy()
    brow = c.chain([(0, 0.02, 0.72), (0.34, 0.2, 0.6), (0.78, 0.42, 0.25)], [0.1, 0.1, 0.06], 0.03)
    slot = lids(c, (0.36, 0.05, 0.5), (0.33, 0.17, 0.5), 18, 0.075, 0.42)
    helm = carve(helm, slot, 0.02)
    for i in range(3):
        helm = carve(helm, c.rod((0.13, -0.42 - i * 0.14, 0.5), (0.34 - i * 0.05, -0.34 - i * 0.14, 0.44), 0.028, flat=6), 0.02)
    c.cast("Helm", helm, blue)
    c.cast("Gaze", meet(slot + 0.02, shell + 0.1, 0.01), spark)
    c.cast("Brow", meet(join(brow, c.rod((0, 0.02, 0.74), (0, -0.28, 0.68), 0.085, 0.05), 0.05), shell - 0.08, 0.03), trim)
    edge = np.maximum(np.abs(shell - 0.02) - 0.035, np.abs(c.z - 0.02) - 0.05)
    c.cast("Seam", edge, trim)
    sweep("Crest", [(0, 0.35, 0.68), (0, 0.85, 0.62), (0, 1.22, 0.2)], lambda t: 0.075 * (1 - t * 0.7), lambda t: 0.13 + 0.12 * sin(pi * t), trim, 22, 4, front=(0, 0.3, 1))

    def wing(s):
        for i in range(3):
            root = (s * 0.66, 0.3 - i * 0.2, 0.12)
            tip = (s * (1.1 - i * 0.05), 0.98 - i * 0.38, -0.16)
            sweep("Wing", [root, (s * (0.98 - i * 0.03), 0.46 - i * 0.26, 0.06), tip], lambda t: 0.13 * (1 - t**1.6) + 0.004, lambda t: 0.055 * (1 - t) + 0.004, trim if i != 1 else blue, 16, 4)
        gem("Stud", stone("Star", rgb("#3f7dff"), rgb("#d2eaff"), 0.6), place(s * 0.7, 0.16, 0.36, 0, 0.12, 0, s * 42))

    both(wing)


def very_hard():
    violet = enamel("Amethyst", rgb("#9130d6"), rgb("#2d0653"))
    trim, spark = metal("Brass", (0.86, 0.5, 0.2), 0.2, 0.85), glow("Spark", rgb("#ffb4f6"), 4.0)
    ivory = metal("Ivory", (0.86, 0.76, 0.62), 0.35, 0.5)
    c = Clay((1.15, 1.2, 0.95))
    head = join(c.ball((0, 0.16, 0), (0.84, 0.74, 0.58)), c.box((0, -0.46, 0.08), (0.46, 0.34, 0.36), 0.22), 0.24)
    head = join(head, c.ball((0.52, -0.16, 0.24), (0.24, 0.17, 0.2), 20), 0.14)
    brow = c.chain([(0.06, 0.1, 0.66), (0.4, 0.27, 0.56), (0.74, 0.5, 0.28)], [0.13, 0.13, 0.05], 0.03)
    head = join(head, brow, 0.08)
    face = head.copy()
    eye = lids(c, (0.36, 0.06, 0.52), (0.235, 0.15, 0.32), 14, 0.06, 0.46, -0.075, 0.12)
    mouth = c.chain([(0, -0.44, 0.5), (0.24, -0.455, 0.46), (0.41, -0.56, 0.4)], [0.135, 0.13, 0.08], 0.04, flat=3)
    head = carve(head, eye - 0.022, 0.03)
    head = carve(head, mouth, 0.03)
    head = join(head, c.rod((0, 0.05, 0.62), (0, -0.16, 0.74), 0.07, 0.115), 0.06)
    head = join(head, c.rod((0.1, -0.13, 0.6), (0.36, -0.36, 0.52), 0.03, 0.03), 0.09)
    c.cast("Face", head, violet)
    c.cast("Gaze", meet(eye, face + 0.075, 0.01), spark)
    for row, y in ((1, -0.385), (-1, -0.505)):
        for i in range(-3, 4):
            drop = 0.045 * (abs(i) / 3) ** 2 * 1.6
            box = Clay((0.075, 0.09, 0.09), 0.0075, (0, 0, 0))
            box.cast("Tooth", box.box((0, 0, 0), (0.052, 0.062, 0.05), 0.03, mirror=False), ivory, matrix=place(i * 0.108, y - drop, 0.5 - 0.016 * i * i, 0, 1, 0, i * 9))

    def side(s):
        horn("Horn", [(s * 0.44, 0.62, 0.2), (s * 0.68, 0.86, 0.22), (s * 0.7, 1.16, 0.1)], 0.17, trim, 9, 0.12)
        gem("Stud", stone("Orchid", rgb("#d04cff"), rgb("#ffdcff"), 0.55), place(s * 0.24, 0.56, 0.53, 0, 0.075, -20, s * 14))

    both(side)
    gem("Third", stone("Orchid", rgb("#d04cff"), rgb("#ffdcff"), 0.55), place(0, 0.5, 0.6, 0, (0.12, 0.19, 0.13), -14), 8)
    sweep("Mane", [(0, 0.66, 0.4), (0, 0.9, 0.36), (0, 1.1, 0.12)], lambda t: 0.09 * (1 - t) + 0.004, lambda t: 0.12 * (1 - t) + 0.004, trim, 12, 4)
    both(lambda s: sweep("Spike", [(s * 0.78, 0.12, 0), (s * 1.0, 0.16, 0.02), (s * 1.16, 0.32, -0.05)], lambda t: 0.12 * (1 - t) + 0.004, lambda t: 0.07 * (1 - t) + 0.004, trim, 12, 4))
    both(lambda s: sweep("Spike", [(s * 0.7, -0.24, 0.05), (s * 0.9, -0.3, 0.05), (s * 1.02, -0.2, 0)], lambda t: 0.1 * (1 - t) + 0.004, lambda t: 0.06 * (1 - t) + 0.004, trim, 12, 4))


def extreme():
    red = enamel("Crimson", rgb("#dd1f26"), rgb("#4a0310"))
    trim, spark = gold(0.85), glow("Spark", rgb("#ffd34d"), 5.0)
    ivory = metal("Ivory", (0.95, 0.85, 0.68), 0.3, 0.55)
    maw = glow("Maw", rgb("#3a0208"), 0.5)
    c = Clay((1.15, 1.3, 1.0))
    head = join(c.ball((0, 0.12, 0), (0.8, 0.7, 0.58)), c.box((0, -0.5, 0.1), (0.42, 0.42, 0.36), 0.26), 0.26)
    head = join(head, c.ball((0.52, -0.12, 0.3), (0.26, 0.2, 0.2), 28), 0.1)
    brow = c.chain([(0.05, 0.08, 0.72), (0.3, 0.26, 0.68), (0.6, 0.52, 0.45), (0.8, 0.8, 0.2)], [0.13, 0.15, 0.11, 0.03], 0.03)
    head = join(head, brow, 0.06)
    face = head.copy()
    eye = lids(c, (0.35, 0.05, 0.56), (0.25, 0.16, 0.32), 20, 0.05, 0.6, -0.08, 0.25)
    head = carve(head, eye - 0.02, 0.025)
    mouth = join(c.ball((0, -0.52, 0.5), (0.36, 0.2, 0.42)), c.rod((0.2, -0.45, 0.5), (0.47, -0.3, 0.44), 0.13, 0.05, flat=2), 0.05)
    head = carve(head, mouth, 0.03)
    lip = np.maximum(np.abs(mouth - 0.035) - 0.034, np.abs(face - 0.01) - 0.055)
    nose = join(c.rod((0, 0.02, 0.68), (0, -0.14, 0.84), 0.08, 0.12), c.ball((0.12, -0.17, 0.72), (0.1, 0.075, 0.1)), 0.05)
    nose = carve(nose, c.ball((0.12, -0.22, 0.78), 0.04), 0.02)
    head = join(head, nose, 0.05)
    c.cast("Face", head, red)
    c.cast("Gaze", meet(eye, face + 0.07, 0.01), spark)
    c.cast("Lip", lip, trim)
    c.cast("Maw", meet(mouth - 0.01, face + 0.26, 0.01), maw)
    for x, length, width in ((0.07, 0.12, 0.055), (0.18, 0.13, 0.055), (0.33, 0.34, 0.085)):
        both(lambda s: tooth("Fang", s * x, -0.335 + x * 0.11, 0.56 - x * 0.2, length, width, ivory, s * 0.03))
    for x, length, width in ((0.08, -0.12, 0.05), (0.21, -0.27, 0.075)):
        both(lambda s: tooth("Fang", s * x, -0.72 + x * 0.12, 0.5 - x * 0.15, length, width, ivory, s * 0.04))
    both(lambda s: horn("Horn", [(s * 0.36, 0.6, 0.28), (s * 0.66, 0.82, 0.36), (s * 0.84, 1.1, 0.24), (s * 0.74, 1.42, 0.05)], 0.17, trim, 14, 0.13))
    gem("Seal", stone("Ruby", rgb("#ff1b35"), rgb("#ffc7b0"), 0.6), place(0, 0.45, 0.66, 0, (0.13, 0.17, 0.12), -8), 8)

    def beard(s):
        for i in range(4):
            a = 98 + i * 21
            root = V((s * 0.62 * sin(radians(a)) * 1.12, 0.64 * cos(radians(a)) - 0.28, 0.1))
            tip = root + V((s * sin(radians(a - 26)) * 0.44, cos(radians(a - 26)) * 0.44, -0.05))
            mid = root.lerp(tip, 0.5) + V((s * 0.02, -0.09, 0.05))
            sweep("Barb", [root, mid, tip], lambda t: 0.105 * (1 - t) + 0.004, lambda t: 0.06 * (1 - t) + 0.004, trim if i % 2 else red, 14, 4)
        sweep("Ear", [(s * 0.72, 0.18, 0.1), (s * 0.98, 0.3, 0.1), (s * 1.14, 0.62, -0.06)], lambda t: 0.15 * (1 - t**1.4) + 0.004, lambda t: 0.06 * (1 - t) + 0.004, red, 14, 4)

    both(beard)


def insane():
    hot = enamel("Amber", rgb("#ff8a10"), rgb("#7a1c02"))
    trim, spark = gold(0.8), glow("Spark", rgb("#fff3a0"), 4.6)
    pupil = metal("Pupil", (0.02, 0.0, 0.01), 0.15, 0)
    ivory = metal("Ivory", (1.0, 0.93, 0.78), 0.26, 0.6)
    c = Clay((1.0, 1.0, 0.95))
    head = join(c.ball((0, 0.05, 0), (0.78, 0.76, 0.56)), c.ball((0, -0.4, 0.1), (0.52, 0.36, 0.42)), 0.2)
    head = join(head, c.ball((0.5, -0.2, 0.3), (0.2, 0.18, 0.18)), 0.12)
    face = head.copy()
    left = c.ball((-0.34, 0.14, 0.44), (0.27, 0.27, 0.27), mirror=False)
    right = c.ball((0.33, 0.12, 0.46), (0.19, 0.19, 0.22), mirror=False)
    arch = c.rod((-0.62, 0.53, 0.35), (-0.14, 0.42, 0.6), 0.05, 0.075, mirror=False)
    frown = c.rod((0.62, 0.42, 0.36), (0.1, 0.24, 0.62), 0.05, 0.085, mirror=False)
    head = join(head, np.minimum(arch, frown), 0.07)
    head = carve(head, np.minimum(left, right) - 0.02, 0.03)
    grin = c.ball((0, -0.14, 0.45), (0.62, 0.56, 0.6))
    grin = carve(grin, c.ball((0, 0.13, 0.5), (0.68, 0.56, 0.9)), 0.02)
    head = carve(head, grin, 0.025)
    head = join(head, c.rod((0, 0.02, 0.56), (0, -0.09, 0.68), 0.05, 0.075), 0.05)
    c.cast("Face", head, hot)
    socket = metal("Socket", rgb("#5a0b02"), 0.3, 0.2)
    c.cast("Throat", meet(grin - 0.01, face + 0.17, 0.01), socket)
    ball("Eye", spark, place(-0.34, 0.14, 0.38, 0, 0.235))
    ball("Eye", spark, place(0.33, 0.12, 0.42, 0, 0.165))
    ball("Pupil", pupil, place(-0.31, 0.12, 0.6, 0, (0.055, 0.055, 0.04)))
    ball("Pupil", pupil, place(0.3, 0.12, 0.575, 0, (0.036, 0.036, 0.03)))
    # Teeth follow the curve of the grin.
    for i in range(-5, 6):
        t = i / 5
        x = 0.5 * sin(t * 1.24)
        y = -0.455 + 0.235 * t * t
        size = 0.135 * (1 - 0.52 * t * t)
        box = Clay((0.09, 0.16, 0.09), 0.009)
        shape = box.box((0, 0, 0), (0.05 - 0.012 * abs(t), size, 0.045), 0.028, mirror=False)
        box.cast("Tooth", shape, ivory, matrix=place(x, y, 0.5 - 0.2 * t * t, t * 26, 1, 0, t * 34))
    fire = flare("Mane", rgb("#ffb52a"), rgb("#ff5a08"), 0.55, 0.62, 0.95)
    dice = Random(8)
    count = 18
    for i in range(count):
        a = i * 360 / count
        big = i % 2 == 0
        flame("Mane", 0, 0.62, -0.05 - 0.05 * (i % 3), (0.62 if big else 0.42) * (0.94 + 0.12 * dice.random()), 0.16, 0.17 if big else 0.12, fire if big else hot, 0, 1.0)
        obj = bpy.context.scene.collection.objects[-1]
        obj.matrix_world = FACE @ place(0, 0.02, 0, -a) @ FACE.inverted() @ obj.matrix_world
    gem("Seal", stone("Fire opal", rgb("#ff4a12"), rgb("#ffe98a"), 0.7), place(0, 0.57, 0.5, 0, 0.1, -20), 8)


def nightmare():
    dusk = metal("Dusk", (0.12, 0.055, 0.26), 0.2, 0.9, coat=0.7, bright=3.4)
    bone = metal("Bone", (0.6, 0.5, 0.86), 0.24, 0.94, bright=1.6)
    spark = glow("Spark", rgb("#cf4dff"), 7.5)
    void = metal("Void", (0.004, 0.0, 0.012), 0.5, 0)
    c = Clay((1.1, 1.35, 1.0))
    skull = join(c.ball((0, 0.24, 0), (0.7, 0.7, 0.58)), c.ball((0, -0.5, 0.12), (0.4, 0.62, 0.38)), 0.24)
    skull = join(skull, c.rod((0.52, -0.02, 0.3), (0.3, -0.3, 0.46), 0.1, 0.07), 0.08)
    skull = join(skull, c.chain([(0.04, 0.2, 0.62), (0.34, 0.36, 0.54), (0.64, 0.6, 0.24)], [0.07, 0.09, 0.04], 0.03), 0.07)
    face = skull.copy()
    socket = lids(c, (0.31, 0.08, 0.48), (0.25, 0.25, 0.42), 24, 0.17, 0.42)
    mouth = c.ball((0, -0.64, 0.4), (0.21, 0.4, 0.5))
    nose = meet(c.ball((0.07, -0.16, 0.6), (0.05, 0.11, 0.2), -14), face + 0.0, 0.01)
    skull = carve(skull, socket, 0.035)
    skull = carve(skull, mouth, 0.05)
    skull = carve(skull, nose, 0.02)
    for i in range(3):
        skull = carve(skull, c.rod((0.24 + i * 0.03, -0.42 - i * 0.16, 0.5), (0.5, -0.5 - i * 0.12, 0.3), 0.018, 0.01, flat=5), 0.02)
    c.cast("Skull", skull, bone)
    c.cast("Void", np.minimum(meet(socket - 0.01, face + 0.2, 0.01), meet(mouth - 0.01, face + 0.2, 0.01)), void)
    c.cast("Gaze", lids(c, (0.29, 0.06, 0.45), (0.135, 0.085, 0.09), 24, 0.04, 0.5), spark)
    for x, y, length in ((0.045, -0.29, 0.25), (0.115, -0.36, 0.31), (0.165, -0.47, 0.2)):
        both(lambda s: tooth("Needle", s * x, y, 0.52 - x * 0.5, length, 0.027, bone, -s * 0.02))
    for x, y, length in ((0.045, -1.02, -0.22), (0.12, -0.95, -0.27)):
        both(lambda s: tooth("Needle", s * x, y, 0.44 - x * 0.5, length, 0.027, bone, -s * 0.02))

    # A cowl of blades, like a bat closing its wings.
    def cowl(s):
        for i in range(7):
            a = 14 + i * 23
            root = V((s * 0.6 * sin(radians(a)), 0.2 + 0.66 * cos(radians(a)), -0.12))
            length = (0.72, 0.5, 0.62, 0.46, 0.52, 0.4, 0.42)[i]
            b = a - (18 if i < 3 else 34)
            tip = root + V((s * sin(radians(b)) * length, cos(radians(b)) * length, -0.02))
            mid = root.lerp(tip, 0.5) + V((s * 0.08, -0.02, 0.1))
            sweep("Cowl", [root, mid, tip], lambda t: 0.19 * (1 - t**1.25) + 0.004, lambda t: 0.07 * (1 - t) + 0.004, dusk, 18, 4)
        horn("Ear", [(s * 0.34, 0.74, 0.12), (s * 0.5, 1.02, 0.16), (s * 0.42, 1.36, 0.02)], 0.14, dusk, 10, 0.1)

    both(cowl)
    gem("Seal", stone("Umbra", rgb("#9a2dff"), rgb("#f0c8ff"), 1.0), place(0, 0.6, 0.55, 0, (0.09, 0.2, 0.1), -20), 6)


def hell():
    crust = molten("Crust", (0.13, 0.05, 0.04), rgb("#ff3000"), 2.3, 6, 0.05)
    char = metal("Char", (0.16, 0.065, 0.05), 0.26, 0.9, bright=3.0)
    ember = glow("Ember", rgb("#ff4a08"), 5.5)
    spark = glow("Spark", rgb("#ffc43a"), 10)
    tusk = metal("Tusk", (0.8, 0.52, 0.34), 0.28, 0.85)
    c = Clay((1.1, 1.3, 1.05))
    skull = join(c.ball((0, 0.26, 0), (0.74, 0.62, 0.58)), c.box((0, -0.28, 0.22), (0.3, 0.3, 0.32), 0.18), 0.22)
    skull = join(skull, c.rod((0.6, 0.02, 0.26), (0.26, -0.22, 0.56), 0.11, 0.08), 0.08)
    jaw = c.chain([(0.56, -0.08, 0.1), (0.5, -0.56, 0.18), (0.2, -0.92, 0.42), (0, -0.98, 0.48)], [0.1, 0.12, 0.13, 0.15], 0.08)
    skull = join(skull, jaw, 0.06)
    skull = join(skull, c.chain([(0, 0.12, 0.74), (0.3, 0.3, 0.68), (0.62, 0.58, 0.4), (0.72, 0.8, 0.2)], [0.11, 0.14, 0.09, 0.03], 0.03), 0.06)
    face = skull.copy()
    socket = lids(c, (0.33, 0.05, 0.6), (0.24, 0.2, 0.4), 22, 0.07, 0.55, -0.12, 0.3)
    skull = carve(skull, socket, 0.03)
    skull = carve(skull, c.ball((0.07, -0.18, 0.76), (0.052, 0.12, 0.16), -16), 0.02)
    c.cast("Skull", skull, crust)
    c.cast("Gaze", meet(socket + 0.004, face + 0.09, 0.01), spark)
    c.cast("Throat", c.ball((0, -0.58, 0.02), (0.44, 0.36, 0.22)), ember)
    for x, length, width in ((0.06, 0.17, 0.055), (0.17, 0.2, 0.06), (0.3, 0.42, 0.085)):
        both(lambda s: tooth("Fang", s * x, -0.42 + x * 0.16, 0.56 - x * 0.35, length, width, tusk, s * 0.03))
    for x, length, width in ((0.07, -0.17, 0.05), (0.19, -0.33, 0.075), (0.34, -0.2, 0.06)):
        both(lambda s: tooth("Fang", s * x, -0.87 + x * 0.3, 0.5 - x * 0.5, length, width, tusk, s * 0.03))

    def side(s):
        ram = [(0.42, 0.62, 0.22), (0.76, 0.96, 0.22), (1.16, 0.9, 0.16), (1.3, 0.48, 0.16), (1.1, 0.14, 0.32), (0.87, 0.24, 0.46), (0.93, 0.46, 0.5)]
        horn("Ram horn", [(s * x, y, z) for x, y, z in ram], 0.25, char, 30, 0.2, 130, 0.62)
        sweep("Chin", [(s * 0.3, -0.92, 0.3), (s * 0.46, -1.1, 0.34), (s * 0.44, -1.34, 0.22)], lambda t: 0.09 * (1 - t) + 0.004, lambda t: 0.07 * (1 - t) + 0.004, char, 12, 4)

    both(side)
    sweep("Chin", [(0, -1.02, 0.46), (0, -1.2, 0.48), (0, -1.46, 0.3)], lambda t: 0.11 * (1 - t) + 0.004, lambda t: 0.08 * (1 - t) + 0.004, char, 12, 4)
    fire = flare("Fire", rgb("#ff8a12"), rgb("#c80f02"), 1.35, 0.55, 1.45)
    heart = flare("Heart", rgb("#ffd96a"), rgb("#ff5c06"), 1.7, 0.55, 1.2)
    dice = Random(4)
    for i in range(9):
        k = (i - 4) / 4
        tall = (0.98 - 0.42 * abs(k)) * (0.9 + 0.2 * dice.random())
        flame("Flame", k * 0.62, 0.52 - 0.12 * k * k, -0.3, tall, k * 0.2, 0.2, fire, -k * 13, 1 if i % 2 else -1)
        if i % 2 == 0:
            flame("Flame", k * 0.55, 0.52, -0.2, tall * 0.66, k * 0.14, 0.13, heart, -k * 13, -1)


def near_impossible():
    ebon = metal("Ebon", (0.03, 0.12, 0.095), 0.17, 0.9, coat=0.6, bright=4.6)
    verd = metal("Verdigris", (0.2, 0.68, 0.48), 0.2, 0.94, bright=1.7)
    spark = glow("Spark", rgb("#5dffa4"), 10)
    aura = glow("Aura", rgb("#1dff86"), 3.6)
    c = Clay((1.0, 1.4, 1.0))
    # A long-jawed spirit with three eyes and no mouth, only a rent of light.
    skull = join(c.ball((0, 0.28, 0), (0.64, 0.62, 0.54)), c.ball((0, -0.46, 0.2), (0.32, 0.74, 0.36)), 0.26)
    skull = join(skull, c.rod((0.54, 0.0, 0.24), (0.24, -0.36, 0.5), 0.12, 0.05), 0.07)
    skull = join(skull, c.chain([(0.03, 0.1, 0.66), (0.3, 0.3, 0.58), (0.62, 0.66, 0.2)], [0.08, 0.1, 0.03], 0.03), 0.06)
    skull = join(skull, c.rod((0, 0.06, 0.66), (0, -0.55, 0.6), 0.055, 0.04), 0.07)
    face = skull.copy()
    eye = lids(c, (0.3, 0.02, 0.52), (0.225, 0.125, 0.34), 27, 0.05, 0.62)
    third = c.ball((0, 0.44, 0.52), (0.07, 0.17, 0.3))
    rent = c.ball((0, -0.86, 0.5), (0.035, 0.3, 0.4))
    slits = None
    for i in range(3):
        cut = c.rod((0.09, -0.62 - i * 0.13, 0.52), (0.27 - i * 0.05, -0.5 - i * 0.13, 0.4), 0.02, 0.012, flat=6)
        slits = cut if slits is None else np.minimum(slits, cut)
    light = np.minimum(np.minimum(eye, third), np.minimum(rent, slits))
    skull = carve(skull, light - 0.012, 0.02)
    c.cast("Spirit", skull, ebon)
    c.cast("Gaze", meet(light, face + 0.06, 0.01), spark)
    ridge = np.maximum(np.abs(light - 0.03) - 0.018, np.abs(face) - 0.034)
    c.cast("Filigree", ridge, verd)

    def antler(s):
        beam = [(0.34, 0.62, 0.14), (0.62, 0.84, 0.12), (0.92, 1.0, 0.04), (1.02, 1.34, 0.0), (0.86, 1.66, 0.04)]
        horn("Antler", [(s * x, y, z) for x, y, z in beam], 0.105, verd, 26, 0.08, 90, 0.6)
        for root, mid, tip in (
            ((0.5, 0.75, 0.13), (0.45, 1.0, 0.2), (0.52, 1.28, 0.16)),
            ((0.8, 0.94, 0.08), (0.74, 1.2, 0.14), (0.68, 1.5, 0.1)),
            ((0.94, 1.03, 0.04), (1.14, 1.02, 0.08), (1.3, 1.2, 0.04)),
            ((1.0, 1.26, 0.0), (1.16, 1.4, 0.04), (1.2, 1.62, 0.0)),
            ((0.62, 0.84, 0.12), (0.88, 0.76, 0.2), (1.08, 0.84, 0.2)),
        ):
            horn("Tine", [(s * p[0], p[1], p[2]) for p in (root, mid, tip)], 0.066, verd, 8, 0.05, 30, 0.75)
        # The cowl falls away in torn strips.
        for i in range(5):
            a = 74 + i * 22
            root = V((s * 0.56 * sin(radians(a)), 0.12 + 0.6 * cos(radians(a)), -0.1))
            tip = root + V((s * (0.44 - i * 0.07), -0.36 - i * 0.16, -0.05))
            mid = root.lerp(tip, 0.5) + V((s * 0.13, 0.05, 0.08))
            sweep("Veil", [root, mid, tip], lambda t: 0.14 * (1 - t**1.3) + 0.004, lambda t: 0.055 * (1 - t) + 0.004, ebon if i % 2 else verd, 16, 4)
        for i, (x, y, r, turn) in enumerate(((1.0, 0.3, 0.17, 20), (1.16, -0.16, 0.13, -12), (0.94, -0.6, 0.15, 24), (0.66, -1.02, 0.11, -18))):
            crystal("Shard", stone("Emerald", rgb("#05c76c"), rgb("#c8ffe0"), 0.9), place(s * x, y - r, 0.1, -s * turn, (r * 0.45, r * 2.1, r * 0.45)), 6, seed=i + 2)

    both(antler)
    dice = Random(11)
    for i in range(3):
        a0 = 90 + 120 * i + 10
        path = [V((1.08 * cos(radians(a0 + 11 * j)) * (1 + 0.05 * sin(j)), -0.16 + 1.08 * sin(radians(a0 + 11 * j)), -0.34 + 0.05 * dice.random())) for j in range(10)]
        sweep("Rite", path, lambda t: 0.03 * sin(pi * t) + 0.002, lambda t: 0.03 * sin(pi * t) + 0.002, aura, 50, 8)


def impossible():
    ice = diamond("Diamond", (0.7, 0.85, 1.0), 0.16)
    silver = metal("Platinum", (0.86, 0.89, 0.96), 0.12, 0.85, bright=1.2)
    spark = glow("Spark", rgb("#8fe4ff"), 13)
    void = metal("Void", (0.002, 0.006, 0.03), 0.3, 0)
    c = Clay((1.0, 1.25, 1.0))
    skull = join(c.ball((0, 0.2, -0.02), (0.7, 0.66, 0.6)), c.box((0, -0.4, 0.16), (0.3, 0.34, 0.32), 0.16), 0.2)
    skull = join(skull, c.rod((0.58, -0.02, 0.26), (0.28, -0.26, 0.52), 0.12, 0.08), 0.07)
    skull = join(skull, c.chain([(0.44, -0.3, 0.2), (0.34, -0.74, 0.3), (0, -0.88, 0.44)], [0.12, 0.13, 0.17], 0.08), 0.08)
    skull = join(skull, c.chain([(0.04, 0.1, 0.68), (0.32, 0.26, 0.6), (0.64, 0.5, 0.3)], [0.1, 0.12, 0.05], 0.03), 0.06)
    face = skull.copy()
    socket = lids(c, (0.31, 0.01, 0.56), (0.23, 0.2, 0.4), 20, 0.08, 0.5, -0.14, 0.2)
    skull = carve(skull, socket, 0.02)
    nose = c.ball((0.065, -0.24, 0.7), (0.055, 0.13, 0.2), -16)
    skull = carve(skull, nose, 0.01)
    bite = c.box((0, -0.6, 0.6), (0.36, 0.028, 0.3), 0.02)
    for i in range(4):
        bite = np.minimum(bite, c.box((0.095 * i + 0.0, -0.6, 0.62), (0.014, 0.12 - 0.012 * i, 0.3), 0.008))
    skull = carve(skull, bite, 0.012)
    facet(c.cast("Skull", skull, ice), 900)
    c.cast("Void", meet(np.minimum(socket - 0.02, np.minimum(nose, bite) - 0.004), face + 0.13, 0.01), void)
    c.cast("Gaze", lids(c, (0.3, -0.01, 0.52), (0.175, 0.12, 0.1), 20, 0.055, 0.55), spark)
    # Crown band and points.
    band = np.maximum(np.abs(c.ball((0, 0.2, -0.02), (0.72, 0.68, 0.62)) - 0.04) - 0.05, np.abs(c.y - 0.52 - 0.12 * c.x + 0.1 * c.z) - 0.075)
    c.cast("Band", band, silver)
    blue = stone("Star", rgb("#3a86ff"), rgb("#eafcff"), 0.9)
    for i in range(-3, 4):
        a = i * 23
        tall = 0.92 - 0.15 * abs(i) + (0.06 if i % 2 == 0 else 0)
        crystal("Point", ice, place(0.66 * sin(radians(a)), 0.6 + 0.05 * abs(i), 0.42 * cos(radians(a * 1.4)), -a * 0.62, (0.105, tall, 0.1), -4), 6, seed=5 + abs(i))
        if abs(i) < 3:
            gem("Set", blue if i % 2 == 0 else ice, place(0.68 * sin(radians(a)), 0.5 + 0.03 * abs(i), 0.63 * cos(radians(a)), 0, 0.1 if i % 2 == 0 else 0.07, -6, a), 8, seed=9 + i)

    # Two sprays of cut feathers complete the silhouette.
    def wing(s):
        for i in range(8):
            a = 28 + i * 15.5
            root = V((s * 0.6 * sin(radians(a + 12)), 0.08 + 0.52 * cos(radians(a + 12)), -0.18 - i * 0.012))
            length = 1.02 - 0.075 * i
            tip = root + V((s * sin(radians(a - 8)) * length, cos(radians(a - 8)) * length, -0.04))
            mid = root.lerp(tip, 0.52) + V((s * 0.09, -0.1, 0.09))
            sweep("Feather", [root, mid, tip], lambda t: 0.108 * (1 - t**2.4) * (0.55 + 0.75 * t) + 0.004, lambda t: 0.055 * (1 - t**2) + 0.004, ice if i % 2 == 0 else silver, 7, 4)

    both(wing)
    for x, y, z, r in ((-0.52, 0.66, 0.72, 0.34), (0.24, 1.32, 0.5, 0.42), (0.98, 0.42, 0.3, 0.27), (-0.88, 0.94, 0.2, 0.24), (0.3, -0.74, 0.7, 0.2)):
        glint(x, y, z, r)


FACES = [easy, normal, hard, very_hard, extreme, insane, nightmare, hell, near_impossible, impossible]
# Vertical centre and height, so all ten sit at the same optical size.
FRAME = [(0.2, 2.6), (0.12, 2.5), (0.1, 2.6), (0.1, 2.5), (0.14, 2.75), (0.03, 2.6), (0.12, 2.85), (0.06, 3.1), (0.16, 3.1), (0.33, 3.05)]


def sculpt(rank, matrix=None):
    """Build one mask and return its parts, moved as a group."""
    before = set(bpy.data.objects)
    FACES[rank - 1]()
    parts = [o for o in bpy.data.objects if o not in before]
    centre, _ = FRAME[rank - 1]
    shift = FACE @ (matrix or Matrix()) @ place(0, -centre) @ FACE.inverted()
    bpy.context.view_layer.update()
    for part in parts:
        part.matrix_world = shift @ part.matrix_world
    return parts
