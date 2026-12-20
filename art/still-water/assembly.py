"""Arrange an editable, packed model assembly after browser export.

The game instances these pieces itself. Linked copies, studio lighting and
Blender-specific material previews stay out of the shipping GLB.
"""

import bpy
from mathutils import Vector as V
from studio import AXES, dims, materials


from preview import landscape, preview_materials, finish_water


def instance(source, name, parent=None):
    obj = source.copy()
    obj.name = name
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    for child in source.children:
        instance(child, name + "Surface", obj)
    return obj


def arrange():
    objects = bpy.data.objects
    for i in range(1, 6):
        light = instance(objects["Beacon"], "Lantern " + str(i + 1))
        light.location.x = (i - 2.5) * 1.86
    pendulum = objects["Pendulum"]
    for k in [-2, -1, 1, 2]:
        weight = instance(pendulum, "Pendulum " + str(k + 3))
        weight.location.x += k * dims["cradle"]["spacing"]
    glass = materials["Glass"]

    def glass_tint(obj, label, rgb):
        part = obj.children[0]
        slot = next(s for s in part.material_slots if s.material.name.startswith("Glass"))
        color = glass.copy()
        color.name = label
        mix = next(n for n in color.node_tree.nodes if n.type == "MIX_RGB")
        mix.inputs[1].default_value = (*rgb, 1)
        slot.link = "OBJECT"
        slot.material = color

    ball = objects["FishingFloat"]
    tray = dims["tray"]
    for j, x in enumerate([-0.441, 0, 0.446]):
        b = ball if j == 0 else instance(ball, "Float " + str(j + 1))
        point = V(tray["origin"]) + V((x, 0.139 + tray["thickness"], (j - 1) * 0.077))
        b.location = AXES @ point
        glass_tint(
            b,
            "Glass float " + str(j + 1),
            [(0.036, 0.385, 0.336), (0.569, 0.179, 0.049), (0.032, 0.141, 0.367)][j],
        )
    buoy = instance(ball, "Water buoy")
    buoy.scale *= 0.251 / 0.134
    buoy.location = AXES @ V((6.35, 0.061, 4.883))
    glass_tint(buoy, "Glass buoy", (0.042, 0.212, 0.219))
    mix = next(n for n in glass.node_tree.nodes if n.type == "MIX_RGB")
    mix.inputs[1].default_value = (0.071, 0.173, 0.202, 1)


def lights():
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("Deep blue")
    scene.world.color = (0.044, 0.087, 0.144)
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    subject = V((-0.41, -0.12, 2.826))

    def place(name, data, xyz):
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = V(xyz)
        obj.rotation_euler = (subject - obj.location).to_track_quat("-Z", "Y").to_euler()
        return obj

    scene.camera = place("Model camera", bpy.data.cameras.new("Model lens"), (8.29, -27.31, 12.243))
    scene.camera.data.lens = 45.15
    scene.camera.data.clip_end = 4200
    for name, pos, energy, size, color in [
        ("Warm window", (-7, -8, 13), 2228, 7, (1, 0.787, 0.517)),
        ("Sky fill", (9, -6, 8), 1558, 8, (0.631, 0.797, 1)),
        ("Rim", (-1, 6, 12), 2410, 5, (0.867, 0.928, 1)),
    ]:
        lamp = bpy.data.lights.new(name, "AREA")
        lamp.energy = energy
        lamp.color = color
        lamp.shape = "DISK"
        lamp.size = size
        place(name, lamp, pos)
    for screen in bpy.data.screens:
        for view in screen.areas:
            if view.type != "VIEW_3D":
                continue
            space = view.spaces.active
            space.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
            space.region_3d.view_location = subject
            space.region_3d.view_distance = 15.75
            space.shading.color_type = "VERTEX"
            space.shading.show_cavity = True
            space.overlay.show_overlays = False


def organize():
    scene = bpy.context.scene
    systems = {
        "01   Cedar house": ("Eaves", "Wall", "MoonDoor", "HouseFloor"),
        "02   Keeper’s workshop": (
            "Alcove",
            "Workshop",
            "Cabinet",
            "Drawer",
            "Cradle",
            "Pendulum",
            "Teapot",
        ),
        "03   Landing and lamps": ("Beacon", "Lantern", "Jetty", "FishingFloat", "Float"),
        "04   Mill and weather instruments": ("Wheel", "Bell", "Koi", "Mast", "MillMount"),
        "05   Moorings": ("Skiff", "Water buoy"),
        "06   Fox": ("Fox",),
        "07   Maple": ("MountainMaple",),
        "08   Landscape and fittings": ("Pose · ", "Studio water"),
    }
    folders = {}
    for label in [*systems, "09   Studio"]:
        folder = bpy.data.collections.new(label)
        scene.collection.children.link(folder)
        folders[label] = folder
    for obj in list(scene.objects):
        owner = obj
        while owner.parent:
            owner = owner.parent
        key = next(
            (k for k, prefixes in systems.items() if owner.name.startswith(prefixes)), "09   Studio"
        )
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        folders[key].objects.link(obj)
        if obj.type == "EMPTY":
            obj.empty_display_size = 0.036
        if obj.type == "MESH":
            for mod in list(obj.modifiers):
                if mod.name == "Browser triangulation":
                    obj.modifiers.remove(mod)
    bpy.context.view_layer.update()


def save(path, folder):
    preview_materials()
    arrange()
    landscape(folder, ("EyeL", "EyeR"))
    studio_lake()
    lights()
    organize()
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def studio_lake():
    from math import cos, sin

    # Annular water mesh with the floating hull removed at its design draft.
    spec = dims["boat"]
    x, _, z = spec["origin"]
    t = spec["heading"]
    points = []
    sections = spec["stations"]
    for sign in [1, -1]:
        for zz, w, k, r in sections[::sign]:
            if k > 0:
                continue
            a = w * (-k / (r - k)) ** (1 / 2.18) * sign
            points.append((a * cos(t) + zz * sin(t), a * sin(t) - zz * cos(t)))
    n = len(points)
    vs = [(x + q * d, -z + q * f, 0) for q in (1, 945) for d, f in points]
    geo = bpy.data.meshes.new("Still surface")
    geo.from_pydata(vs, [], [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
    geo.update()
    finish_water(geo)
