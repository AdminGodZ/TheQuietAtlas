"""Short-range cosine-weighted sky visibility, stored with the vertex tint.
Bake in local mechanical groups. Moving objects must not leave baked shadows
on the fixed scenery.
"""

import bpy
import math
import time
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree


def bake(fixed, joints=(), unshaded=()):
    start = time.monotonic()
    bpy.context.view_layer.update()
    groups = {}
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        obj.data.update()
        parent = obj
        while parent.parent:
            parent = parent.parent
            if parent.name.startswith(joints):
                break
        if parent.name in unshaded:
            continue
        name = "static" if parent.name in fixed else parent.name
        groups.setdefault(name, []).append(obj)
    count = 26
    directions = []
    for i in range(count):
        z = math.sqrt((i + 0.5) / count)
        angle = i * 2.39996
        r = math.sqrt(1 - z * z)
        directions.append(V((r * math.cos(angle), r * math.sin(angle), z)))
    up = V((0, 0, 1))
    for group, objs in groups.items():
        positions = []
        faces = []
        for obj in objs:
            geom = obj.data
            base = len(positions)
            positions.extend(obj.matrix_world @ v.co for v in geom.vertices)
            faces.extend(tuple(base + i for i in f.vertices) for f in geom.polygons)
        tree = BVHTree.FromPolygons(positions, faces, epsilon=0.00001)
        radius = 0.719 if group == "static" else 0.301
        cache = {}
        for obj in objs:
            geom = obj.data
            attr = geom.color_attributes.get("Tint")
            if not attr:
                continue
            rotation = obj.matrix_world.to_quaternion()
            factors = np.empty(len(geom.vertices), dtype=np.float32)
            colors = np.empty(len(geom.vertices) * 4, dtype=np.float32)
            attr.data.foreach_get("color", colors)
            for j, v in enumerate(geom.vertices):
                n = rotation @ v.normal
                p = obj.matrix_world @ v.co + n * 0.006
                index = (*[round(x * 112) for x in p], *[round(x * 8) for x in n])
                if index not in cache:
                    q = up.rotation_difference(n)
                    loss = 0
                    for d in directions:
                        t = tree.ray_cast(p, q @ d, radius)[3]
                        if t is not None:
                            loss += (1 - t / radius) ** 2
                    cache[index] = 0.31 + 0.69 * (1 - loss / count) ** 1.34
                factors[j] = cache[index]
            colors.reshape(-1, 4)[:, :3] *= factors[:, None]
            attr.data.foreach_set("color", colors)
    print("Baked visibility in", round(time.monotonic() - start, 2), "seconds")
