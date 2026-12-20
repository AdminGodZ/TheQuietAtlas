"""Repair UVs on the end faces of textured solids."""

import numpy as np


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
