"""Coarse copies of everything that never moves, for the model in the model.

Level three of the island is as large as a thumbnail and level four a crumb.
They need the right colours and outlines, and very few triangles.
"""

import bpy
import numpy as np
import openvdb
import studio
from kit import *
import garden
from mathutils.kdtree import KDTree


def mean(material):
    """The average colour of a surface, as linear light."""
    nodes = material.node_tree.nodes
    base = next(n for n in nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]
    stack, image = [base], None
    while stack and image is None:
        for link in stack.pop().links:
            if link.from_node.type == "TEX_IMAGE":
                image = link.from_node.image
                break
            stack += list(link.from_node.inputs)
    if image is None:
        return np.array(base.default_value[:3]) if not base.links else np.ones(3)
    px = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(px)
    c = px.reshape(-1, image.channels)[:, :3]
    if image.colorspace_settings.name == "sRGB":
        c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c.mean(0)


def gather(names):
    """All points of some roots with their final colours, and all their faces."""
    tones = {}
    verts, faces, colours = [], [], []
    base = 0
    for name in names:
        root = bpy.data.objects[name]
        for obj in (o for o in root.children_recursive if o.type == "MESH"):
            mesh = obj.data
            if all(m.name in ("Pane", "Lens") for m in mesh.materials):
                continue
            m = np.array(obj.matrix_world)
            p = np.empty(len(mesh.vertices) * 3, np.float32)
            mesh.vertices.foreach_get("co", p)
            p = p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
            c = np.empty(len(mesh.vertices) * 4, np.float32)
            mesh.color_attributes["Tint"].data.foreach_get("color", c)
            c = c.reshape(-1, 4)[:, :3].copy()
            share = np.ones((len(p), 3))
            for f in mesh.polygons:
                mat = mesh.materials[f.material_index]
                if mat.name not in tones:
                    tones[mat.name] = mean(mat)
                for i in f.vertices:
                    share[i] = tones[mat.name]
            verts.append(p)
            colours.append(c * share)
            faces += [tuple(base + i for i in f.vertices) for f in mesh.polygons]
            base += len(p)
    return np.concatenate(verts), faces, np.clip(np.concatenate(colours), 0, 1)


def cast(points, faces, cell, triangles, coat=0.85):
    """Dip all the small parts in thick paint, then thin the skin out. Tiles and
    planks grow together, so no roof falls apart into splinters, and an open
    sheet such as the meadow becomes a slab instead of falling through."""
    tris = np.array([(t[0], t[i], t[i + 1]) for t in faces for i in range(1, len(t) - 1)], np.uint32)
    grid = openvdb.FloatGrid.createLevelSetFromPolygons(
        points.astype(np.float32), triangles=tris, transform=openvdb.createLinearTransform(voxelSize=cell), halfWidth=3.0
    )
    p, quads = grid.convertToQuads(isovalue=coat * cell)
    # OpenVDB winds its quads the other way round.
    quads = quads[:, ::-1]
    # Nobody looks at the island from below.
    n = np.cross(p[quads[:, 2]] - p[quads[:, 0]], p[quads[:, 3]] - p[quads[:, 1]])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    quads = quads[n[:, 2] > -0.75]
    mesh = bpy.data.meshes.new("Cast")
    mesh.from_pydata(p, [], quads)
    mesh.update()
    obj = bpy.data.objects.new("Cast", mesh)
    bpy.context.collection.objects.link(obj)
    count = 2 * len(quads)
    m = obj.modifiers.new("Thin", "DECIMATE")
    m.ratio = min(1, triangles / max(1, count))
    m.use_collapse_triangulate = True
    done = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj, do_unlink=True)
    q = np.empty(len(done.vertices) * 3, np.float32)
    done.vertices.foreach_get("co", q)
    return q.reshape(-1, 3), [tuple(f.vertices) for f in done.polygons], count


def copy(groups, target, cell):
    verts, faces, colours = [], [], []
    base = 0
    for names, triangles in groups:
        p, f, c = gather(names)
        # The tiles need a thicker coat, or the boards below them show through.
        q, g, count = cast(p, f, cell, triangles, 1.7 if names == ["Roof"] else 0.85)
        tree = KDTree(len(p))
        for i, v in enumerate(p):
            tree.insert(v, i)
        tree.balance()
        # The average of what lies near each corner, so that no odd nail gives its colour to a wall.
        tone = np.array([np.mean([c[i] for _, i, _ in tree.find_n(v, 6)], axis=0) for v in q])
        verts.append(q)
        colours.append(tone)
        faces += [tuple(base + i for i in t) for t in g]
        base += len(q)
        print(target, names[0], count, "to", len(g))
    done = bpy.data.meshes.new(target + "Geometry")
    done.from_pydata(np.concatenate(verts), [], faces)
    paint_ = np.ones((base, 4), np.float32)
    paint_[:, :3] = np.concatenate(colours)
    layer = done.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    layer.data.foreach_set("color", paint_.ravel())
    done.color_attributes.active_color = layer
    done.materials.append(studio.materials["Coarse"])
    done.polygons.foreach_set("use_smooth", np.ones(len(done.polygons), bool))
    done.uv_layers.new(name="Flow")
    done.update()
    root = studio.frame(target)
    final = bpy.data.objects.new(target + "Surface", done)
    bpy.context.collection.objects.link(final)
    final.parent = root


def join(names, target):
    """One root for everything that never moves, so every surface is drawn in one go."""
    bpy.ops.object.select_all(action="DESELECT")
    first = None
    for name in names:
        root = bpy.data.objects[name]
        for obj in [o for o in root.children_recursive if o.type == "MESH"]:
            place = obj.matrix_world.copy()
            obj.parent = None
            obj.matrix_world = place
            obj.select_set(True)
            first = first or obj
    bpy.context.view_layer.objects.active = first
    bpy.ops.object.join()
    first.name = target + "Surface"
    for name in names:
        root = bpy.data.objects[name]
        for o in [*root.children_recursive, root]:
            bpy.data.objects.remove(o, do_unlink=True)
    root = studio.frame(target)
    # The first part may have stood somewhere else than at the origin.
    bpy.context.view_layer.update()
    first.parent = root
    first.matrix_parent_inverse = root.matrix_world.inverted()


fixed = ["Land", "Workshop", "Roof", "Terrace", "Table", "Bench", "Perch", "Inside", "Cabinet", "Stove", "Well", "Pump", "Garden", "Harbour", "Bridge", "Tower", "Pier", "Yard", "Quay", "Ledges"]


def build():
    garden.trees(True)
    bpy.context.view_layer.update()
    groups = [
        (["Land", "Ledges"], 12000), (["Roof"], 3200), (["Workshop"], 2600), (["Terrace", "Yard"], 2300), (["Table", "Bench", "Perch"], 2600),
        (["Inside", "Cabinet", "Stove"], 2200), (["Well", "Pump"], 2400), (["Garden"], 4200), (["Harbour", "Pier", "Bridge", "Quay"], 4600),
        (["Tower"], 2600), (["Bushes"], 2400), (["Maker"], 1800),
    ]
    copy(groups, "Coarse", 0.07)
    copy([(names, max(90, count // 13)) for names, count in groups], "Crumb", 0.14)
    root = bpy.data.objects["Bushes"]
    for o in [*root.children_recursive, root]:
        bpy.data.objects.remove(o, do_unlink=True)
    join([*fixed, "Trees"], "Island")
