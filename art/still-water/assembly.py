"""Arrange an editable, packed model assembly after browser export.

The game instances these pieces itself. Linked copies, studio lighting and
Blender-specific material previews stay out of the shipping GLB.
"""

import bpy
from mathutils import Vector as V
from studio import AXES, dims, materials


def preview_materials():
    for surface in materials.values():
        graph = surface.node_tree
        bs = graph.nodes.get("Principled BSDF")
        if not bs:
            continue
        vertex = graph.nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = "Tint"
        vertex.location = (-851, 272)
        color = bs.inputs["Base Color"]
        pigment = color.links[0].from_socket if color.is_linked else None
        mix = graph.nodes.new("ShaderNodeMixRGB")
        mix.blend_type = "MULTIPLY"
        mix.inputs["Fac"].default_value = 1.0
        mix.location = (-412, 462)
        if pigment:
            graph.links.new(pigment, mix.inputs[1])
        else:
            mix.inputs[1].default_value = color.default_value
        graph.links.new(vertex.outputs["Color"], mix.inputs[2])
        graph.links.new(mix.outputs[0], color)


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
    landscape(folder)
    studio_lake()
    lights()
    organize()
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)


def landscape(folder):
    # The WebGL layer supplies a single resting pose of the live vegetation,
    # coat, clock and rigging. Read arrays in bulk to avoid constructing
    # millions of temporary Python tuples.
    import json
    import numpy as np
    from mathutils import Matrix

    data = json.loads((folder / "pose.json").read_text())
    basis = AXES.to_4x4()
    for name, values in data["pose"].items():
        mat = Matrix(np.array(values).reshape(4, 4).T.tolist())
        bpy.data.objects[name].matrix_local = basis @ mat @ basis.transposed()
    for eye in ["EyeL", "EyeR"]:
        bpy.data.objects[eye + "Surface"].scale.y = 0.763
    bpy.context.view_layer.update()
    ordinary = bpy.data.materials.new("Garden tint")
    ordinary.use_nodes = True
    graph = ordinary.node_tree
    colors = graph.nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Tint"
    colors.location = (-492, 426)
    bs = graph.nodes.get("Principled BSDF")
    graph.links.new(colors.outputs["Color"], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.82
    glow = ordinary.copy()
    glow.name = "Enamel glow"
    graph = glow.node_tree
    bs = graph.nodes.get("Principled BSDF")
    bs.inputs["Emission Strength"].default_value = 0.78
    graph.links.new(bs.inputs["Base Color"].links[0].from_socket, bs.inputs["Emission Color"])
    for entry in data["surfaces"]:
        count = entry["vertices"]
        path = folder / entry["file"]
        vertices = np.fromfile(path, dtype="<f4", count=count * 3)
        rgb = np.fromfile(path, dtype="<f4", count=count * 3, offset=count * 12)
        triangles = np.fromfile(path, dtype="<i4", offset=count * 24)
        if (
            not np.isfinite(vertices).all()
            or not np.isfinite(rgb).all()
            or triangles.size % 3
            or triangles.max() >= count
        ):
            raise ValueError(entry["label"])
        geo = bpy.data.meshes.new(entry["label"] + " pose")
        geo.vertices.add(count)
        geo.vertices.foreach_set("co", vertices)
        geo.loops.add(triangles.size)
        geo.loops.foreach_set("vertex_index", triangles)
        geo.polygons.add(triangles.size // 3)
        geo.polygons.foreach_set("loop_start", np.arange(0, triangles.size, 3, dtype=np.int32))
        geo.update(calc_edges=True)
        geo.materials.append(glow if entry["glow"] else ordinary)
        colors = geo.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        rgba = np.ones((count, 4), dtype=np.float32)
        rgba[:, :3] = rgb.reshape(-1, 3)
        colors.data.foreach_set("color", rgba.ravel())
        geo.color_attributes.active_color = colors
        name = entry["label"]
        obj = bpy.data.objects.new("Pose · " + name, geo)
        bpy.context.scene.collection.objects.link(obj)
        center = V(vertices.reshape(-1, 3).mean(axis=0))
        geo.transform(Matrix.Translation(-center))
        obj.location = center
        if entry.get("owner"):
            obj.parent = bpy.data.objects[entry["owner"]]
            obj.matrix_parent_inverse = obj.parent.matrix_world.inverted()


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
    water = bpy.data.materials.new("Blue hour")
    water.diffuse_color = (0.021, 0.061, 0.096, 1)
    water.use_nodes = True
    graph = water.node_tree
    bs = graph.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (0.009, 0.041, 0.065, 1)
    bs.inputs["Roughness"].default_value = 0.206
    bs.inputs["Metallic"].default_value = 0.478
    texture = graph.nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 5.75
    texture.location = (-796, 182)
    position = graph.nodes.new("ShaderNodeTexCoord")
    position.location = (-1104, 182)
    graph.links.new(position.outputs["Object"], texture.inputs["Vector"])
    relief = graph.nodes.new("ShaderNodeBump")
    relief.location = (-425, 171)
    relief.inputs["Strength"].default_value = 0.221
    relief.inputs["Distance"].default_value = 0.041
    graph.links.new(texture.outputs["Fac"], relief.inputs["Height"])
    graph.links.new(relief.outputs[0], bs.inputs["Normal"])
    geo.materials.append(water)
    obj = bpy.data.objects.new("Studio water", geo)
    bpy.context.scene.collection.objects.link(obj)
