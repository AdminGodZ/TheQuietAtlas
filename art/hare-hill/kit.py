"""Rock, chalk and other sculpted surfaces of Hare Hill, taken off as single skins."""

import bpy
import numpy as np
from paint import linear
from sculpt import rows
from studio import frame, materials, dims
from math import atan2, cos, hypot, sin, sqrt


def mesh(root, points, faces, colour, material, smooth=True):
    """Hang a painted skin on a frame. Occlusion is baked into the paint later."""
    if isinstance(root, str):
        root = frame(root)
    p = np.asarray(points, dtype=np.float32)
    data = bpy.data.meshes.new(root.name + "Geometry")
    data.from_pydata(
        np.stack((p[:, 0], -p[:, 2], p[:, 1]), axis=1), [], [tuple(map(int, f)) for f in faces]
    )
    data.materials.append(materials[material])
    data.polygons.foreach_set("use_smooth", np.full(len(faces), smooth))
    corner = np.empty(len(data.loops), dtype=np.int32)
    data.loops.foreach_get("vertex_index", corner)
    flat = np.stack((p[:, 0] * 0.46 + p[:, 2] * 0.27, p[:, 1] * 0.61 + p[:, 2] * 0.53), axis=1)
    data.uv_layers.new(name="Flow").data.foreach_set("uv", flat[corner].ravel())
    paint = np.ones((len(p), 4), dtype=np.float32)
    paint[:, :3] = np.clip(colour, 0, 1)
    layer = data.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    layer.data.foreach_set("color", paint.ravel())
    data.color_attributes.active_color = layer
    obj = bpy.data.objects.new(root.name + "Surface", data)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    return root


def chisel(clay, normal, distance, soft=0.03):
    """Take off everything beyond a plane, as frost and wedges do."""
    n = rows(normal)
    n = n / np.linalg.norm(n)
    d = clay.p @ n - distance
    h = np.maximum(soft - np.abs(clay.d - d), 0) / soft
    clay.d = np.maximum(clay.d, d) + h * h * soft / 4


def whole(points, faces, normals, share=0.03):
    """Leave out crumbs that hang in the air beside the rock they were cut from."""
    root = list(range(len(points)))

    def find(i):
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i

    for t in faces:
        a = find(int(t[0]))
        for i in t[1:]:
            b = find(int(i))
            root[max(a, b)] = a = min(a, b)
    group = np.array([find(i) for i in range(len(points))])
    size = np.bincount(group, minlength=len(points))
    keep = size[group] > share * len(points)
    fresh = np.cumsum(keep) - 1
    return points[keep], [tuple(int(fresh[i]) for i in t) for t in faces if keep[int(t[0])]], normals[keep]


def lay(base, colour, weight):
    w = np.clip(weight, 0, 1)[:, None]
    return base + (rows(linear(colour)) - base) * w


def edge(a):
    """How far the turf reaches in a direction, as in src/levels/hare-hill/ground.ts."""
    h = dims["hill"]
    x, z = np.sin(a), np.cos(a)
    k = 1 + sum(size * np.sin(count * a + phase) for size, count, phase in h["lobes"])
    deep = np.where(z > 0, h["front"], h["back"])
    return k / np.sqrt((x / h["side"]) ** 2 + (z / deep) ** 2)


def cells(u, v, seed, count=4096):
    """Nearest point of a jittered lattice: its number, and the way to it."""
    r = np.random.default_rng(seed).random((count, 2))
    iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    best = np.full(u.shape, 9.0)
    pick = np.zeros(u.shape, dtype=int)
    du, dv = np.zeros(u.shape), np.zeros(u.shape)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            k = ((iu + a) * 73 + (iv + b) * 1511) % count
            x, y = iu + a + r[k, 0] - u, iv + b + r[k, 1] - v
            d = x * x + y * y
            near = d < best
            best = np.where(near, d, best)
            pick = np.where(near, k, pick)
            du, dv = np.where(near, x, du), np.where(near, y, dv)
    return pick, du, dv


def wave(x, seed, octaves=3):
    """Smooth one-dimensional noise in [-1, 1]."""
    r = np.random.default_rng(seed).uniform(-1, 1, 1024)
    total, size = 0, 0
    for o in range(octaves):
        q = x * 2**o + 17.3 * o
        i = np.floor(q).astype(int)
        f = q - i
        f = f * f * (3 - 2 * f)
        total = total + (r[i % 1024] * (1 - f) + r[(i + 1) % 1024] * f) / 2**o
        size += 1 / 2**o
    return total / size
