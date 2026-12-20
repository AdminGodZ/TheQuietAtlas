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
    # Use linked meshes but retain an independent armature per bird.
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


def photography(lights):
    scene = bpy.context.scene
    world = bpy.data.worlds.new("December sky")
    scene.world = world
    world.color = (0.033, 0.080, 0.149)
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.021, 0.059, 0.114, 1)
    background.inputs["Strength"].default_value = 1.21
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 44
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = 0.377
    target = V((0.164, 0.02, 4.128))

    def place(data, name, at):
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        obj.location = V(at)
        obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
        return obj

    pos = target + 30 * V((sin(0.367) * cos(0.344), -cos(0.367) * cos(0.344), sin(0.344)))
    scene.camera = place(bpy.data.cameras.new("Main lens"), "The northern sound", pos)
    scene.camera.data.lens = 33.8
    scene.camera.data.clip_end = 4500
    for name, pos, energy, size, tint in (
        ("Moon", (-8, -4, 16), 3550, 6, (0.52, 0.764, 1.0)),
        ("Rim", (5, 11, 9), 3140, 5, (0.319, 0.71, 1.0)),
        ("Blue fill", (8, -9, 6), 846, 5, (0.62, 0.78, 1.0)),
    ):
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


def organize():
    scene = bpy.context.scene
    folders = {}

    def category(obj):
        if obj.type in ("LIGHT", "CAMERA"):
            return "Light and camera"
        root = obj
        while root.parent:
            root = root.parent
        key = root.name
        if key in ("Visor", "Vault"):
            return "The surveyor"
        if key.startswith(("Hand", "Pose · Wrist", "Pose · Pushrod")):
            return "The hand"
        if key.startswith(("Owl", "Eyrie", "Brazier", "Archive")):
            return "Shelter"
        if key in ("Recorder", "Trestle", "CopperPot", "Sledge", "Outfit"):
            return "Expedition"
        if key.startswith(("Pose ·", "Studio water")):
            return "Island and fittings"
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


def save(path, folder):
    preview_materials()
    data = json.loads((folder / "pose.json").read_text())
    arrange(data["actors"])
    landscape(folder)
    water = bpy.data.meshes.new("Winter lake")
    water.from_pydata(
        [(1832 * cos(tau * i / 64), 1832 * sin(tau * i / 64), 0) for i in range(64)],
        [],
        [tuple(range(64))],
    )
    water.update()
    finish_water(water)
    photography(data["lights"])
    organize()
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()), compress=True)
