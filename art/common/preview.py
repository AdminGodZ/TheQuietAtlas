"""Import live Three.js surfaces for editable rest poses in Blender."""

import bpy
from mathutils import Vector as V
from studio import AXES, materials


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


def landscape(folder, squint=()):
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
    for eye in squint:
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


def finish_water(geo):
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
