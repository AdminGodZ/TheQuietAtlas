"""Editable studio assembly of the at-rest island. Three.js owns the live effects."""

from math import sin, cos, tau
from collections import Counter
import bpy
import json
from mathutils import Matrix, Vector as V
import numpy as np
from preview import landscape, preview_materials, finish_water
from studio import AXES


def arrange(actors):
    # Use linked meshes but retain a local transform hierarchy for each instance.
    copies = Counter()
    basis = AXES.to_4x4()

    def twin(source, suffix, parent, objects):
        obj = source.copy()
        bpy.context.collection.objects.link(obj)
        obj.name = source.name + suffix
        obj.parent = parent
        objects[source.name] = obj
        for child in source.children:
            twin(child, suffix, obj, objects)

    for actor in actors:
        key = actor["name"]
        number = copies[key]
        copies[key] += 1
        objects = bpy.data.objects
        if number > 0:
            objects = {}
            twin(bpy.data.objects[key], " " + str(number + 1), None, objects)
        for name, values in actor["transforms"].items():
            mat = Matrix(np.array(values).reshape(4, 4).T.tolist())
            objects[name].matrix_local = basis @ mat @ basis.transposed()
    bpy.context.view_layer.update()


def photography(lights, setup):
    scene = bpy.context.scene
    world = bpy.data.worlds.new(setup["sky"])
    scene.world = world
    world.color = setup["ambient"]
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (*setup["ambient"], 1)
    background.inputs["Strength"].default_value = 1.21
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 44
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.377
    target = V(setup["target"])
    yaw, pitch, distance, lens = setup["framing"]

    def place(data, name, at):
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = V(at)
        obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
        return obj

    pos = target + distance * V((sin(yaw) * cos(pitch), -cos(yaw) * cos(pitch), sin(pitch)))
    scene.camera = place(bpy.data.cameras.new("Main lens"), setup["name"], pos)
    scene.camera.data.lens = lens
    scene.camera.data.clip_end = 4500
    for name, pos, energy, size, tint in setup["softboxes"]:
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.color = tint
        data.shape = "DISK"
        data.size = size
        place(data, name, pos)
    for spec in lights:
        data = bpy.data.lights.new(spec["label"], "POINT")
        data.energy = spec["power"] * 36.2
        data.color = spec["color"]
        data.shadow_soft_size = 0.192
        place(data, spec["label"] + " light", AXES @ V(spec["position"]))
    for screen in bpy.data.screens:
        for region in screen.areas:
            if region.type == "VIEW_3D":
                space = region.spaces.active
                space.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
                space.region_3d.view_location = target
                space.region_3d.view_distance = 18
                space.overlay.show_overlays = False
                space.shading.color_type = "VERTEX"
                space.shading.show_cavity = True


def organize(groups):
    scene = bpy.context.scene
    folders = {}

    def category(obj):
        if obj.type in ("LIGHT", "CAMERA"):
            return "Light and camera"
        root = obj
        while root.parent:
            root = root.parent
        key = root.name
        for name, prefixes in groups.items():
            if key.startswith(prefixes):
                return name
        return "Details"

    for obj in list(scene.objects):
        key = category(obj)
        if key not in folders:
            col = bpy.data.collections.new(key)
            scene.collection.children.link(col)
            folders[key] = col
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        folders[key].objects.link(obj)


def cutout(water, hull):
    """Leave the hull interior open at the equilibrium waterline."""
    x, _, z = hull["at"]
    t = hull["yaw"]
    points = []
    for sign in (1, -1):
        for depth, width, keel, rail in hull["sections"][::sign]:
            if keel > 0:
                continue
            a = width * (-keel / (rail - keel)) ** (1 / 2.18) * sign
            points.append((a * cos(t) + depth * sin(t), a * sin(t) - depth * cos(t)))
    n = len(points)
    vertices = [(x + q * u, -z + q * v, 0) for q in (1, 2380) for u, v in points]
    faces = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    water.from_pydata(vertices, [], faces)


def assemble(path, folder, setup, groups):
    preview_materials()
    data = json.loads((folder / "pose.json").read_text())
    arrange(data["actors"])
    landscape(folder)
    if decorate := setup.get("decorate"):
        decorate()
    water = bpy.data.meshes.new(setup["water"])
    if setup.get("hull"):
        cutout(water, setup["hull"])
    else:
        water.from_pydata(
            [(1832 * cos(tau * i / 64), 1832 * sin(tau * i / 64), 0) for i in range(64)],
            [],
            [tuple(range(64))],
        )
    water.update()
    finish_water(water)
    photography(data["lights"], setup)
    organize(groups)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)
