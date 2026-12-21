"""The creature in each medal, borrowed from its own island."""

from math import cos, pi, radians, sin, tau
from random import Random

import bpy
import numpy as np
from mathutils import Matrix, Vector as V

from forge import (
    Clay,
    FACE,
    ball,
    crystal,
    diamond,
    enamel,
    glow,
    join,
    leaf,
    matte,
    mesh,
    metal,
    place,
    rgb,
    shader,
    stone,
    sweep,
)
from masks import both, flame, flare, glint, gold, steel


def borrow(folder, title, roots):
    """Open an island and strip it down to the named figures."""
    bpy.ops.wm.open_mainfile(filepath=str(folder / (title + " Studio.blend")), load_ui=False)
    bpy.context.view_layer.update()

    def line(obj):
        while obj:
            yield obj.name
            obj = obj.parent

    parts, missing = [], set(roots)
    for obj in list(bpy.context.scene.objects):
        names = set(line(obj))
        if obj.type in ("MESH", "CURVE", "CURVES") and names & set(roots):
            missing -= names
            parts.append((obj, obj.matrix_world.copy()))
    if missing:
        raise ValueError(title + " has no " + ", ".join(sorted(missing)))
    for obj, matrix in parts:
        obj.parent = None
        obj.matrix_world = matrix
    chosen = {obj for obj, _ in parts}
    for obj in list(bpy.data.objects):
        if obj not in chosen:
            bpy.data.objects.remove(obj)
    bpy.context.view_layer.update()
    return [obj for obj, _ in parts]


def pose(parts, width=None, height=None, at=(0, 0, 0), yaw=0, pitch=0, roll=0, flat=1.0, back=True):
    """Turn a figure to the viewer and seat it in the dish. `flat` reduces
    its depth, as in a relief."""
    spin = Matrix.Rotation(radians(pitch), 4, "X") @ Matrix.Rotation(radians(yaw), 4, "Z")
    graph = bpy.context.evaluated_depsgraph_get()
    points = []
    for part in parts:
        shape = part.evaluated_get(graph).to_mesh()
        co = np.empty(len(shape.vertices) * 3, dtype=np.float32)
        shape.vertices.foreach_get("co", co)
        m = np.array(spin @ part.matrix_world)
        points.append(co.reshape(-1, 3)[:: max(1, len(co) // 60000)] @ m[:3, :3].T + m[:3, 3])
        part.evaluated_get(graph).to_mesh_clear()
    points = np.concatenate(points)
    low, high = points.min(0), points.max(0)
    centre = V(((low[0] + high[0]) / 2, high[1] if back else (low[1] + high[1]) / 2, (low[2] + high[2]) / 2))
    k = min([width / (high[0] - low[0])] if width else [height / (high[2] - low[2])])
    if width and height:
        k = min(k, height / (high[2] - low[2]))
    move = (
        FACE
        @ place(*at, roll)
        @ FACE.inverted()
        @ Matrix.Diagonal((k, k * flat, k, 1))
        @ Matrix.Translation(-centre)
        @ spin
    )
    for part in parts:
        part.matrix_world = move @ part.matrix_world
    bpy.context.view_layer.update()


def pick(parts, *names):
    chosen = [p for p in parts if any(p.name.startswith(n) for n in names)]
    if not chosen:
        raise ValueError("Nothing named " + ", ".join(names))
    return chosen


def dress(parts, mat):
    dice = Random(5)
    for part in parts:
        data = part.data
        data.materials.clear()
        data.materials.append(mat)
        if "facet" not in data.attributes:
            values = [dice.random() for _ in data.polygons]
            data.attributes.new("facet", "FLOAT", "FACE").data.foreach_set("value", values)


def lacquer(parts, coat=0.6, rough=None):
    """Give painted figures a wet, fired finish."""
    seen = set()
    for part in parts:
        for mat in part.data.materials:
            if mat and mat.use_nodes and mat not in seen:
                seen.add(mat)
                for node in mat.node_tree.nodes:
                    if node.type == "BSDF_PRINCIPLED":
                        node.inputs["Coat Weight"].default_value = coat
                        node.inputs["Coat Roughness"].default_value = 0.08


# Props -------------------------------------------------------------------


def blossom(x, y, z, size, turn, petal, heart, tilt=0):
    for i in range(5):
        where = place(x, y, z, turn + i * 72, size, 14 + tilt)
        ball("Petal", petal, where @ place(0.14, 0.52, 0.02, -8, (0.29, 0.46, 0.09)), 12)
        ball("Petal", petal, where @ place(-0.14, 0.52, 0.0, 8, (0.29, 0.46, 0.09)), 12)
        sweep("Vein", [(0, 0.05, 0.1), (0, 0.3, 0.12), (0, 0.66, 0.09)], lambda t: 0.02 * (1 - t) + 0.002, lambda t: 0.012, heart, 8, 6, where)
    ball("Heart", heart, place(x, y, z + size * 0.12, 0, size * 0.15), 10)
    for i in range(7):
        a = i * tau / 7
        ball("Stamen", heart, place(x + size * 0.3 * sin(a), y + size * 0.3 * cos(a), z + size * 0.24, 0, size * 0.045), 6)


def cloud(puffs, mat):
    c = Clay((1.3, 0.5, 0.42), 0.014)
    field = None
    for x, y, z, r in puffs:
        piece = c.ball((x, y, z), r, mirror=False)
        field = piece if field is None else join(field, piece, 0.045)
    return lambda matrix: c.cast("Cloud", field, mat, matrix=matrix)


def bubbles(spots, mat):
    for x, y, r in spots:
        ball("Bubble", mat, place(x, y, 0.18, 0, r), 16)


def glass(name, colour):
    mat, tree, bs = shader(name)
    bs.inputs["Base Color"].default_value = (*colour, 1)
    bs.inputs["Metallic"].default_value = 0.4
    bs.inputs["Roughness"].default_value = 0.04
    bs.inputs["Coat Weight"].default_value = 1
    bs.inputs["Emission Color"].default_value = (*colour, 1)
    bs.inputs["Emission Strength"].default_value = 0.25
    return mat


def star(x, y, z, r, mat, points=4, turn=0):
    verts = [(0, 0, 0.28 * r)]
    for i in range(points * 2):
        a = i * tau / (points * 2)
        k = r if i % 2 == 0 else r * 0.24
        verts.append((k * sin(a), k * cos(a), 0))
    faces = [(0, 1 + (i + 1) % (points * 2), 1 + i) for i in range(points * 2)]
    mesh("Star", verts, faces, mat, False, place(x, y, z, turn))


# Portraits ---------------------------------------------------------------


def still_water(folder):
    parts = borrow(folder, "Still Water", ["Fox", "Lantern 4"])
    lamp = pick(parts, "Lantern")
    fox = [p for p in parts if p not in lamp]
    pose(lamp, height=1.05, at=(0.0, 0.42, -0.2), flat=0.6)
    pose(fox, width=1.86, at=(0, -0.3, 0.0), pitch=14, flat=0.7)
    light = glow("Candle", rgb("#ffb545"), 7)
    ball("Flame", light, place(0, 0.4, 0.14, 0, (0.1, 0.17, 0.08)), 14)
    maple = enamel("Maple", rgb("#ff7a1a"), rgb("#8a1604"))
    for x, y, r, turn in ((-0.72, 0.44, 0.2, 30), (0.74, 0.5, 0.17, -20), (0.58, 0.16, 0.13, 50), (-0.55, 0.78, 0.13, 10)):
        for i in range(5):
            leaf("Maple", maple, place(x, y, 0.02, turn + (i - 2) * 50, r * (1 - 0.13 * abs(i - 2)), 10), 1, 0.4, 0, 10)


def blossom_line(folder):
    parts = borrow(folder, "The Blossom Line", ["PandaMask", "PorterCap"])
    cap = pick(parts, "PorterCap")
    face = [p for p in parts if p not in cap]
    pose(face, width=1.72, at=(0, -0.1, 0.02), yaw=-14, pitch=6, flat=0.85)
    pose(cap, width=0.98, at=(-0.02, 0.5, 0.42), yaw=-14, pitch=12)
    petal = matte("Petal", rgb("#ff9cc0"), 0.38, 0.12)
    heart = gold(0.3)
    for i, (x, y, r) in enumerate(((-0.78, -0.5, 0.3), (0.8, -0.46, 0.27), (-0.98, -0.12, 0.2), (0.99, -0.08, 0.22), (-0.45, -0.8, 0.21), (0.47, -0.78, 0.24), (0.72, 0.7, 0.18), (-0.74, 0.68, 0.17))):
        blossom(x, y, 0.32, r, i * 31, petal, heart)


def winter_quarters(folder):
    parts = borrow(folder, "Winter Quarters", ["Owl"])
    moon = metal("Moon", (0.8, 0.9, 1.0), 0.2, 0.4)
    ball("Moon", moon, place(0, 0.24, -0.22, 0, (0.72, 0.72, 0.1)), 40)
    pose(parts, height=2.02, at=(0, 0.02, 0.0), pitch=4, flat=0.75)
    ice = stone("Ice", rgb("#4db8ec"), rgb("#f0fdff"), 0.4)
    for i, (x, tall, turn) in enumerate(((-0.72, 0.62, 22), (-0.5, 0.44, 8), (-0.9, 0.42, 38), (0.72, 0.66, -22), (0.5, 0.42, -6), (0.9, 0.42, -40))):
        crystal("Ice", ice, place(x, -0.92 + 0.3 * abs(x) ** 2, 0.16, turn, (0.12, tall, 0.12)), 6, seed=i + 1)


def velvet_tide(folder):
    parts = borrow(folder, "The Velvet Tide", ["SunMask"])
    silk = enamel("Velvet", rgb("#c8143c"), rgb("#3f0216"), 0.4)
    trim = gold(0.6)

    def drape(s):
        for i in range(7):
            x = 0.2 + i * 0.125
            top = (1 - (x * 0.98) ** 2) ** 0.5 * 0.96
            hem = V((s * (0.8 + i * 0.022), -0.16 - i * 0.02, 0.1))
            path = [V((s * x, top, -0.02)), V((s * (x + 0.08), top * 0.55, 0.08)), hem]
            sweep("Drape", path, lambda t: 0.095 - 0.05 * t, lambda t: 0.09 - 0.03 * t, silk, 26, 14)
            sweep("Tail", [hem, V((s * (0.78 + i * 0.02), -0.36, 0.08)), V((s * (0.6 + i * 0.05), -0.62 + i * 0.05, 0.0))], lambda t: 0.045 + 0.04 * t, lambda t: 0.06, silk, 16, 14)
        sweep("Tie", [(s * 0.69, -0.14, 0.12), (s * 0.82, -0.19, 0.24), (s * 0.95, -0.13, 0.1)], lambda t: 0.045, lambda t: 0.045, trim, 14, 10)

    both(drape)
    for i in range(7):
        k = (i - 3) / 3
        sweep("Pelmet", [(k * 0.78 - 0.14, 0.98 - 0.46 * k * k, 0.1), (k * 0.78, 0.72 - 0.42 * k * k, 0.2), (k * 0.78 + 0.14, 0.98 - 0.46 * k * k, 0.1)], lambda t: 0.07, lambda t: 0.06, silk, 18, 12)
    pose(parts, width=1.9, at=(0, -0.03, 0.2), flat=0.8)
    dress(parts, metal("Gilt", (1.0, 0.62, 0.2), 0.2, 0.75, coat=0.4))


def porcelain_spring(folder):
    parts = borrow(folder, "The Porcelain Spring", ["Capybara", "Yuzu 12", "Yuzu 2"])
    fruit = pick(parts, "YuzuSurface 12")
    float_ = pick(parts, "YuzuSurface 2")
    body = [p for p in parts if p not in fruit + float_]
    pose(body, height=1.86, at=(0, -0.22, -0.2), yaw=-12, pitch=8, flat=0.45)
    pose(fruit, width=0.44, at=(0.01, 0.8, 0.1))
    pose(float_, width=0.34, at=(-0.68, -0.3, 0.5))
    foam = metal("Foam", (0.75, 0.93, 1.0), 0.12, 0.3)
    water = enamel("Water", rgb("#2aa6e8"), rgb("#064a8e"))
    for row in range(4):
        y = -0.36 - row * 0.16
        half = (1 - min(0.98, abs(y)) ** 2) ** 0.5
        path = [V((x * half, y + 0.045 * sin(x * 11 + row * 1.7), 0.5 + row * 0.05)) for x in [i / 14 - 1 for i in range(29)]]
        sweep("Water", path, lambda t: 0.13, lambda t: 0.06, water, 90, 10, front=(0, 0, 1))
        sweep("Foam", [p + V((0, 0.1, 0.03)) for p in path], lambda t: 0.02, lambda t: 0.02, foam, 90, 8)
    for x, s in ((-0.62, 1), (0.64, -1), (0.42, 1)):
        path = [V((x + 0.06 * s * sin(i * 0.9), 0.1 + i * 0.09, -0.02)) for i in range(8)]
        sweep("Steam", path, lambda t: 0.028 * sin(pi * t) + 0.002, lambda t: 0.028 * sin(pi * t) + 0.002, foam, 50, 8)


def mooncap_hollow(folder):
    parts = borrow(folder, "Mooncap Hollow", ["Paws", "Bonnet", "Face"])
    red = enamel("Cap", rgb("#e2262e"), rgb("#5f0512"), 0.22)
    cream = metal("Cream", (0.95, 0.86, 0.7), 0.34, 0.5)

    def mushroom(x, y, z, size, turn):
        where = place(x, y, z, turn, size)
        sweep("Stalk", [(0, -1.0, 0), (0.04, -0.45, 0), (0, 0.06, 0)], lambda t: 0.24 - 0.08 * t, lambda t: 0.2 - 0.07 * t, cream, 14, 16, where)
        c = Clay((0.85, 0.6, 0.6), 0.016)
        cap = np.maximum(c.ball((0, 0, 0), (0.8, 0.62, 0.5), mirror=False), -c.y - 0.02)
        c.cast("Cap", cap, red, matrix=where)
        for i, (u, v, r) in enumerate(((0, 0.36, 0.13), (-0.4, 0.2, 0.1), (0.42, 0.18, 0.11), (-0.2, 0.09, 0.07), (0.2, 0.52, 0.06), (0.19, 0.12, 0.06), (-0.27, 0.45, 0.07))):
            depth = 0.5 * max(0, 1 - (u / 0.8) ** 2 - (v / 0.62) ** 2) ** 0.5
            ball("Spot", cream, where @ place(u, v, depth, 0, (r, r, r * 0.5)), 10)

    mushroom(-0.6, 0.42, -0.02, 0.6, 14)
    mushroom(0.66, 0.3, -0.04, 0.5, -16)
    mushroom(0.04, 0.72, -0.16, 0.46, 0)
    pose(parts, width=1.75, at=(0.0, -0.2, 0.1), yaw=20, pitch=4, flat=0.8)
    spark = glow("Firefly", rgb("#ffe98a"), 7)
    for x, y in ((-0.2, 0.62), (0.36, 0.72), (-0.86, 0.0), (0.9, -0.12)):
        ball("Firefly", spark, place(x, y, 0.4, 0, 0.026), 8)


def sunloom(folder):
    parts = borrow(folder, "The Sunloom", ["CatHead"])
    thread = metal("Thread", (1.0, 0.64, 0.16), 0.2, 0.7)
    bright = steel(0.4)

    def needle(s):
        a, b = V((-s * 1.12, 0.92, 0.32)), V((s * 0.6, -0.8, 0.1))
        sweep("Needle", [a, (a + b) / 2, b], lambda t: 0.05 * (1 - max(0, t - 0.6) / 0.42) + 0.002, lambda t: 0.045 * (1 - max(0, t - 0.6) / 0.42) + 0.002, bright, 40, 12)
        eye = [a + (b - a).normalized() * (0.13 + 0.1 * cos(i * tau / 16)) + V((sin(i * tau / 16) * 0.04, sin(i * tau / 16) * 0.03, 0.05)) for i in range(17)]
        sweep("Eye", eye, lambda t: 0.013, lambda t: 0.013, bright, 40, 8)

    both(needle)
    # A sun wound from gold thread, with one loose end around the needles.
    for i in range(26):
        a = i * 180 / 26
        path = [V((0.9 * cos(t) * cos(radians(a)) - 0.2 * sin(t) * sin(radians(a)), 0.9 * cos(t) * sin(radians(a)) + 0.2 * sin(t) * cos(radians(a)), -0.12 + 0.05 * sin(t))) for t in [j * tau / 20 for j in range(21)]]
        sweep("Thread", path, lambda t: 0.013, lambda t: 0.013, thread, 60, 6)
    pose(parts, width=1.72, at=(0, -0.06, 0.12), yaw=-3, pitch=5, flat=0.8)
    loose = [(-0.94, -0.5, 0.45), (-0.62, -0.78, 0.6), (-0.2, -0.74, 0.7), (0.16, -0.86, 0.66), (0.55, -0.7, 0.62), (0.94, -0.62, 0.45)]
    for k in range(3):
        sweep("Yarn", [(x, y + 0.045 * k, z - 0.02 * k) for x, y, z in loose], lambda t: 0.024, lambda t: 0.024, thread, 80, 8)


def sounding_deep(folder):
    parts = borrow(folder, "The Sounding Deep", ["Nacre", "GlassFan", "Bands", "Porthole", "Iris"])
    pose(parts, width=2.0, at=(-0.02, 0.08, 0.0), flat=0.5)
    lacquer(parts, 1.0)
    coral = enamel("Coral", rgb("#ff5f7d"), rgb("#8a1038"), 0.34)

    def branch(root, heading, length, girth, depth):
        tip = root + V((sin(radians(heading)) * length, cos(radians(heading)) * length, 0.03))
        sweep("Coral", [root, root.lerp(tip, 0.5) + V((0.02, 0, 0.02)), tip], lambda t: girth * (1 - 0.35 * t), lambda t: girth * (1 - 0.35 * t), coral, 10, 10)
        ball("Bud", coral, place(*tip, 0, girth * 0.72), 8)
        if depth:
            for turn in (-34, 30):
                branch(root.lerp(tip, 0.82), heading + turn, length * 0.7, girth * 0.7, depth - 1)

    branch(V((-0.6, -0.92, 0.5)), 2, 0.34, 0.055, 2)
    branch(V((0.78, -0.78, 0.5)), 10, 0.3, 0.05, 2)
    ball("Pearl", matte("Pearl", (1.0, 0.86, 0.8), 0.14, 0.1), place(0.34, -0.56, 0.56, 0, 0.2), 26)
    bubbles(((-0.82, 0.42, 0.055), (0.78, 0.62, 0.06), (0.88, 0.4, 0.035), (-0.7, 0.66, 0.035)), glass("Bubble", rgb("#8ff0ff")))


def ember_archive(folder):
    parts = borrow(folder, "The Ember Archive", ["Head", "Jaw", "DragonEye", "DragonEye 2"])
    fire = flare("Fire", rgb("#ffc24a"), rgb("#e02404"), 1.5, 0.3, 1.15)
    for i in range(11):
        a = (i - 5) * 26
        flame("Fire", 0.42 * sin(radians(a)), -0.1 + 0.42 * cos(radians(a)), -0.16, 0.6 if i % 2 else 0.48, 0.06, 0.17, fire, -a, 1 if i % 2 else -1)
    pose(parts, height=2.3, at=(0, 0.24, 0.1), yaw=-24, pitch=-20, flat=0.7)
    lacquer(parts, 0.9)


def cloudbreak_quay(folder):
    parts = borrow(folder, "Cloudbreak Quay", ["Envelope", "Gondola", "Fin", "Screw"])
    sun = flare("Dawn", rgb("#ffe9a6"), rgb("#ff8a3a"), 0.9, 0.2, 0.8)
    ball("Sun", sun, place(0.3, 0.3, -0.22, 0, (0.52, 0.52, 0.06)), 40)
    pose(parts, width=2.25, at=(0.02, 0.14, 0.0), yaw=-34, pitch=4, flat=0.6)
    lacquer(parts, 0.7)
    white = matte("Cloud", (0.9, 0.93, 1.0), 0.7, 0.1)
    puffs = [(-0.75, 0, 0, 0.2), (-0.48, 0.09, 0.05, 0.25), (-0.15, 0.03, 0.08, 0.24), (0.2, 0.1, 0.04, 0.28), (0.55, 0.02, 0.05, 0.22), (0.82, -0.04, 0, 0.16)]
    make = cloud(puffs, white)
    make(place(-0.05, -0.76, 0.35, 0, 0.86))
    make(place(0.72, -0.5, 0.12, 0, 0.42))
    make(place(-0.72, 0.62, 0.0, 0, 0.36))


def rain_bell(folder):
    parts = borrow(folder, "The Rain Bell", ["Frog", "Mask", "Eye", "Eye 2"])
    orchid = matte("Orchid", rgb("#ff4f9a"), 0.32, 0.1)
    heart = gold(0.3)
    for i in range(5):
        leaf("Orchid", orchid, place(0, 0.12, -0.12, i * 72, 1.02 if i % 5 in (0, 1, 4) else 0.94, 8), 1, 0.74, 0, 20)
        sweep("Vein", [(0, 0, 0), (0, 0.4, 0.11), (0, 0.84, 0.06)], lambda t: 0.013 * (1 - t) + 0.002, lambda t: 0.013, heart, 14, 6, place(0, 0.12, -0.08, i * 72, 1.0, 8))
    pose(parts, width=1.9, at=(0, -0.14, 0.06), yaw=-12, pitch=8, flat=0.65)
    lacquer(parts, 1.0)
    dew = glass("Dew", rgb("#a4fff0"))
    for x, y, r in ((-0.6, 0.66, 0.07), (0.62, 0.7, 0.055), (0.82, 0.34, 0.045), (-0.84, 0.3, 0.05), (0.02, 0.86, 0.05)):
        ball("Dew", dew, place(x, y, 0.16, 0, r), 14)
    green = enamel("Frond", rgb("#1fb36a"), rgb("#054a30"))
    both(lambda s: [leaf("Frond", green, place(s * 0.3, -0.72, 0.24, -s * (58 + 26 * i), 0.7 - 0.08 * i, 18), 1, 0.34, s * 0.1, 18) for i in range(3)])


def saffron_sphinx(folder):
    parts = borrow(folder, "The Saffron Sphinx", ["Mask", "Nemes", "Crown"])
    sand = flare("Sun", rgb("#ffd860"), rgb("#ff8a1c"), 0.5, 0.4, 1.0)
    for i in range(24):
        a = i * 15
        sweep("Ray", [V((0.45 * sin(radians(a)), 0.45 * cos(radians(a)), -0.2)), V((0.95 * sin(radians(a)), 0.95 * cos(radians(a)), -0.12))], lambda t: 0.055 * (1 - t) + 0.004, lambda t: 0.03, sand, 6, 4)
    pose(parts, height=2.34, at=(0, 0.13, 0.0), pitch=3, flat=0.7)
    lacquer(parts, 0.9)


def ivory_fjord(folder):
    parts = borrow(folder, "The Ivory Fjord", ["Keel", "Cabins", "Mast", "Canvas"])
    for i in range(3):
        light = glow("Aurora", rgb(("#2dffb4", "#38c6ff", "#9a5bff")[i]), 1.3)
        for j in range(30):
            x = (j / 29 - 0.5) * 1.62
            y = 0.2 + 0.2 * i + 0.11 * sin(x * 5 + i * 1.3)
            tall = (0.3 + 0.1 * sin(j * 1.9 + i)) * (1 - (x / 0.95) ** 2)
            sweep("Aurora", [(x, y, -0.2), (x + 0.01, y + tall / 2, -0.2), (x + 0.03, y + tall, -0.2)], lambda t: 0.016 * (1 - t), lambda t: 0.006, light, 6, 6)
    pose(parts, height=2.14, at=(0.0, 0.04, 0.0), yaw=-42, pitch=3, flat=0.6)
    lacquer(parts, 0.5)
    ice = stone("Ice", rgb("#48b4e8"), rgb("#f4feff"), 0.42)
    for i, (x, y, tall, turn, girth) in enumerate(((-0.72, -0.72, 0.5, 12, 0.15), (-0.42, -0.88, 0.36, -4, 0.14), (-0.92, -0.46, 0.36, 28, 0.13), (0.74, -0.7, 0.54, -14, 0.16), (0.44, -0.9, 0.36, 6, 0.14), (0.93, -0.44, 0.38, -30, 0.13), (0.05, -0.98, 0.3, 0, 0.16))):
        crystal("Berg", ice, place(x, y, 0.36, turn, (girth, tall, girth)), 7, 1, 0.55, i + 2)


def last_meridian(folder):
    parts = borrow(folder, "The Last Meridian", ["Dial", "Owl0", "Mask0", "Wing0", "Wing0 2", "Pupil", "Pupil 2"])
    dial = pick(parts, "Dial")
    owl = [p for p in parts if p not in dial]
    pose(dial, width=1.94, at=(0, 0.0, -0.08), flat=0.4)
    pose(owl, height=1.66, at=(0, -0.08, 0.02), yaw=0, pitch=2, flat=0.85)
    lacquer(dial, 0.8)
    for x, y, r in ((-0.56, 0.62, 0.1), (0.6, 0.56, 0.12), (0.38, 0.8, 0.06), (-0.78, 0.26, 0.06), (0.8, 0.18, 0.05)):
        star(x, y, 0.1, r, glow("Star", rgb("#ffe6a0"), 2.6))


def sunken_crown(folder):
    roots = ["Mantle", "Eye", "Eye 2", "Coronet"]
    parts = borrow(folder, "The Sunken Crown", roots + ARMS)
    pose(parts, width=2.78, at=(0, 0.13, 0.0), pitch=4, flat=0.6)
    lacquer(parts, 1.0)
    bubbles(((-0.3, -0.72, 0.055), (0.34, -0.66, 0.07), (0.12, -0.84, 0.035), (-0.56, 0.72, 0.045), (0.62, 0.7, 0.035)), glass("Bubble", rgb("#6ff4ff")))


def verdant_rift(folder):
    parts = borrow(folder, "The Verdant Rift", ["Wraith"])
    aura = glow("Aura", rgb("#0fd66c"), 1.1)
    dice = Random(5)
    for k in range(7):
        a = k * 51 + 10
        path = [V(((0.2 + 0.105 * j) * sin(radians(a + j * 17)), (0.2 + 0.105 * j) * cos(radians(a + j * 17)), -0.17 + 0.02 * dice.random())) for j in range(8)]
        sweep("Rift", path, lambda t: 0.024 * sin(pi * t) + 0.002, lambda t: 0.01, aura, 50, 8)
    pose(parts, width=3.0, at=(0, 0.3, 0.12), pitch=0, flat=0.7)
    lacquer(parts, 0.9)


def diamond_phoenix(folder):
    names = ["Breast", "Neck", "Mask", "Talon", "Tail", "Pinion", "Pinion 2"]
    parts = borrow(folder, "The Diamond Phoenix", names)
    dress(parts, diamond("Plumage", (0.8, 0.92, 1.0), 0.3))
    pose(parts, height=2.72, at=(0, 0.2, 0.05), flat=0.7)
    for x, y, z, r in ((-0.66, 1.1, 0.7, 0.2), (0.4, 0.62, 0.8, 0.17), (0.1, -0.1, 0.8, 0.15), (0.74, 1.24, 0.6, 0.15)):
        glint(x, y, z, r)


ARMS = ["Arm" + str(i) for i in range(8)]
CAST = {
    "still-water": (still_water, "ripples"),
    "blossom-line": (blossom_line, "rays"),
    "winter-quarters": (winter_quarters, "facets"),
    "velvet-tide": (velvet_tide, "rays"),
    "porcelain-spring": (porcelain_spring, "scales"),
    "mooncap-hollow": (mooncap_hollow, "ripples"),
    "sunloom": (sunloom, "swirl"),
    "sounding-deep": (sounding_deep, "waves"),
    "ember-archive": (ember_archive, "scales"),
    "cloudbreak-quay": (cloudbreak_quay, "rays"),
    "rain-bell": (rain_bell, "ripples"),
    "saffron-sphinx": (saffron_sphinx, "rays"),
    "ivory-fjord": (ivory_fjord, "facets"),
    "last-meridian": (last_meridian, "swirl"),
    "sunken-crown": (sunken_crown, "waves"),
    "verdant-rift": (verdant_rift, "swirl"),
    "diamond-phoenix": (diamond_phoenix, "facets"),
}
