"""Tileable verdigris, salt-worn painted boards and brocade."""

import numpy as np
from paint import field, mix, rgb, threshold, maps, create_palette, cedar, burnished, bark


def copper():
    x, y, f, grain = field(1024, 1024)
    coarse = 0.58 * f(5, 4) + 0.34 * f(13, 19) + 0.17 * f(26, 37)
    rain = 0.541 * f(61, 8) + 0.344 * f(124, 8) + 0.116 * grain
    pit = 0.46 * f(59) + 0.34 * f(163) + 0.2 * f(376) + 0.08 * grain
    bare = threshold(0.204, 0.516, 0.611 * coarse + 0.393 * rain + 0.51 * pit)
    oxide = threshold(-0.487, 0.601, coarse + 0.41 * rain + 0.283 * pit)
    blue = mix(rgb(0x0F3138), rgb(0x44958C), 0.11 + 0.988 * oxide)
    metal = mix(rgb(0x633219), rgb(0xC88146), 0.529 + pit)
    pigment = mix(blue, metal, bare) * (0.873 + 0.071 * grain + 0.15 * rain + 0.331 * pit)[..., None]
    return maps(
        "Sea air copper",
        pigment,
        0.094 * rain + 0.17 * pit + 0.062 * grain - 0.33 * bare,
        0.408 + 0.176 * oxide - 0.271 * bare + 0.107 * pit,
        0.456 + 0.414 * bare - 0.234 * oxide,
    )


def paint():
    x, y, f, grain = field(512, 512)
    bends = y + 0.038 * f(3, 5) + 0.013 * f(8, 19)
    knots = 0.549 * f(4, 66, y=bends) + 0.24 * f(13, 104, y=bends) + 0.154 * f(35, 201, y=bends)
    chip = threshold(0.441, 0.571, 0.33 * f(24) + 0.38 * f(54) + 0.461 * knots + 0.143 * grain)
    b = 0.876 + 0.092 * f(11, 7) + 0.103 * knots + 0.055 * grain - 0.21 * chip
    return maps(
        "Salt on painted oak",
        mix(rgb(0x7A6763), rgb(0xFFFFFF), b),
        knots * 0.273 + 0.064 * grain - 0.35 * chip,
        0.437 - 0.18 * knots + 0.291 * chip,
        np.full_like(y, 0.069),
    )


def palette():
    mats, surface = create_palette()
    surface("Bronze", textures=burnished(), strength=0.805)
    surface("Timber", textures=cedar(), strength=0.893)
    surface("Copper", textures=copper(), strength=0.691)
    surface("Paint", textures=paint(), strength=0.551)
    surface("OldBark", textures=bark(), strength=0.913)
    surface("Iron", 0x393644, 0.753, 0.382)
    surface("Inlay", 0xFAC66E, 0.648, 0.265)
    surface("Lacquer", 0xFFFFFF, 0.14, 0.384)
    surface("Wool", 0xFFFFFF, 0, 0.831)
    surface("Reeds", 0xFFFFFF, 0, 0.86)
    surface("Glass", 0x26475A, 0.38, 0.152)
    surface("Pearl", 0xFFDFA3, 0.02, 0.316, lit=0xFFA044)
    surface("Ocean", 0x237578, 0.12, 0.298, lit=0x207977)
    surface("Fur", 0xFFFFFF, 0.0, 0.88)
    surface("Spark", 0xFFFFFF, 0.017, 0.187, lit=0xFFECD2)
    surface("Jet", 0x161019, 0.234, 0.135)
    return mats


def end_grain():
    """Give exposed end caps their own planar texture coordinates.

    Timber boards are mapped along the grain. On a sawn end that collapses
    the entire face onto a single U coordinate, making its tangent undefined.
    Detect singular UV triangles before baking and reproject their parent
    faces in the plane of the cut. A bad normal here can poison a whole
    neighbourhood in the half-resolution lens pass.
    """
    import bpy
    from mathutils import Vector

    count = 0
    for mesh in bpy.data.meshes:
        if not mesh.uv_layers.active:
            continue
        layer = mesh.uv_layers.active.data
        points = np.empty((len(layer), 2), dtype=np.float32)
        layer.foreach_get("uv", points.ravel())
        mesh.calc_loop_triangles()
        n = len(mesh.loop_triangles)
        ix = np.empty((n, 3), dtype=np.int32)
        mesh.loop_triangles.foreach_get("loops", ix.ravel())
        edges = points[ix[:, 1:]] - points[ix[:, 0, None]]
        area = np.abs(edges[:, 0, 0] * edges[:, 1, 1] - edges[:, 1, 0] * edges[:, 0, 1])
        span = np.sum(edges * edges, axis=(1, 2))
        repair = set(
            mesh.loop_triangles[int(i)].polygon_index
            for i in np.where(area <= span * 0.00001 + 1e-10)[0]
        )
        for i in repair:
            f = mesh.polygons[i]
            normal = f.normal
            ref = Vector((0, 0, 1)) if abs(normal.z) < 0.83 else Vector((0, 1, 0))
            u = ref.cross(normal).normalized()
            v = normal.cross(u)
            for j in f.loop_indices:
                pt = mesh.vertices[mesh.loops[j].vertex_index].co
                layer[j].uv = (u.dot(pt) * 0.913, v.dot(pt) * 0.913)
        count += len(repair)
    print("Planar projections:", count)
