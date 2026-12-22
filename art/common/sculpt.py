"""Sculpt animals as blended volumes and comb their coats.

A Clay block holds signed distances on a grid. Muscles are pressed in with a
soft seam, sockets and creases are carved out, and the surface is taken off
once. Colour, fur length and the lie of the hair are then functions of the
finished skin, so they stay sharp however few triangles it keeps.

Coordinates follow studio.py: metres, Y up, +Z towards the viewer.
"""

import bpy
import numpy as np
import openvdb
from math import sqrt, cos, sin
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from paint import linear
from studio import materials

# Longest hair a coat can ask for. Its share is stored in the alpha channel.
# The same number is in src/world/pelt.ts.
LONGEST = 0.16


def rows(p):
    return np.asarray(p, dtype=np.float32)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


def ramp(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def bell(x, centre, width):
    return np.exp(-(((x - centre) / width) ** 2))


def noise(p, size, seed=0):
    """Smooth value noise in [-1, 1] for an array of points."""
    lattice = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32)).astype(np.float32)
    q = p / size + 100.37
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = 0
    for corner in range(8):
        o = np.array([corner & 1, corner >> 1 & 1, corner >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        c = (i + o) % 32
        total = total + w * lattice[c[..., 0], c[..., 1], c[..., 2]]
    return total


def curve(knots, count):
    """Even samples of a smooth path, with any extra columns carried along."""
    k = np.asarray(knots, dtype=float)
    k = np.vstack((2 * k[0] - k[1], k, 2 * k[-1] - k[-2]))
    out = []
    for t in np.linspace(0, len(knots) - 1 - 1e-9, count * 8):
        i = int(t)
        f = t - i
        a, b, c, d = k[i : i + 4]
        out.append(
            0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)
        )
    out = np.array(out)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out[:, :3], axis=0), axis=1))]
    at = np.linspace(0, s[-1], count)
    return np.stack([np.interp(at, s, out[:, j]) for j in range(out.shape[1])], axis=1)


def along(p, path):
    """Nearest sample of a path as a share of its length, and its direction there."""
    best = np.full(len(p), 9e9)
    index = np.zeros(len(p), dtype=int)
    for i, q in enumerate(path):
        d = ((p - q[:3]) ** 2).sum(axis=1)
        near = d < best
        best[near], index[near] = d[near], i
    way = unit(np.gradient(path[:, :3], axis=0))
    return index / (len(path) - 1), way[index]


class Clay:
    def __init__(self, low, high, voxel):
        self.low, self.voxel = np.array(low, dtype=float), voxel
        n = np.ceil((np.array(high) - self.low) / voxel).astype(int) + 1
        axes = [self.low[i] + voxel * np.arange(n[i]) for i in range(3)]
        self.p = np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1).astype(np.float32)
        self.d = np.full(self.p.shape[:3], 9.0, dtype=np.float32)

    def egg(self, at, r, rot=None):
        q = self.p - rows(at)
        if rot:
            q = q @ rows(rot.to_matrix())
        r = rows(r)
        a = np.linalg.norm(q / r, axis=-1)
        b = np.linalg.norm(q / (r * r), axis=-1)
        return a * (a - 1) / np.maximum(b, 1e-6)

    def limb(self, a, b, ra, rb):
        a, b = rows(a), rows(b)
        q, e = self.p - a, b - a
        t = np.clip(q @ e / (e @ e), 0, 1)
        return np.linalg.norm(q - t[..., None] * e, axis=-1) - (ra + (rb - ra) * t)

    def add(self, d, soft=0.05):
        h = np.maximum(soft - np.abs(self.d - d), 0) / soft
        self.d = np.minimum(self.d, d) - h * h * soft / 4

    def cut(self, d, soft=0.02):
        h = np.maximum(soft - np.abs(self.d + d), 0) / soft
        self.d = np.maximum(self.d, -d) + h * h * soft / 4

    def press(self, *shape, soft=0.05, rot=None, both=False):
        """Add an egg, or with four arguments a tapering limb."""
        for side in (1, -1) if both else (1,):
            m = rows((side, 1, 1))
            if len(shape) == 2:
                q = rot
                if q and side < 0:
                    q = q.copy()
                    q.y, q.z = -q.y, -q.z
                self.add(self.egg(rows(shape[0]) * m, shape[1], q), soft)
            else:
                a, b, ra, rb = shape
                self.add(self.limb(rows(a) * m, rows(b) * m, ra, rb), soft)

    def carve(self, *shape, soft=0.02, rot=None, both=False):
        for side in (1, -1) if both else (1,):
            m = rows((side, 1, 1))
            if len(shape) == 2:
                q = rot
                if q and side < 0:
                    q = q.copy()
                    q.y, q.z = -q.y, -q.z
                self.cut(self.egg(rows(shape[0]) * m, shape[1], q), soft)
            else:
                a, b, ra, rb = shape
                self.cut(self.limb(rows(a) * m, rows(b) * m, ra, rb), soft)

    def floor(self, y, soft=0.03):
        self.cut(self.p[..., 1] - y, soft)

    def skin(self, triangles, smooth=1):
        """Take the surface off as (points, faces, normals)."""
        grid = openvdb.FloatGrid(9.0)
        grid.copyFromArray(self.d)
        points, quads = grid.convertToQuads(isovalue=0.0)
        mesh = bpy.data.meshes.new("Clay")
        # OpenVDB winds its quads the other way round.
        mesh.from_pydata(points * self.voxel + self.low, [], quads[:, ::-1])
        mesh.update()
        obj = bpy.data.objects.new("Clay", mesh)
        bpy.context.collection.objects.link(obj)
        if smooth:
            m = obj.modifiers.new("Relax", "SMOOTH")
            m.factor, m.iterations = 0.5, smooth
        m = obj.modifiers.new("Thin", "DECIMATE")
        m.ratio = min(1, triangles / (2 * len(quads)))
        done = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        n = len(done.vertices)
        co, no = np.empty(n * 3, np.float32), np.empty(n * 3, np.float32)
        done.vertices.foreach_get("co", co)
        done.vertices.foreach_get("normal", no)
        faces = [tuple(f.vertices) for f in done.polygons]
        bpy.data.objects.remove(obj, do_unlink=True)
        no = no.reshape(-1, 3)
        co = co.reshape(-1, 3)
        # Point the faces outwards, whichever way the library wound them.
        f = np.array([t[:3] for t in faces])
        face = np.cross(co[f[:, 1]] - co[f[:, 0]], co[f[:, 2]] - co[f[:, 0]])
        inside = co[f].mean(axis=1) + unit(face) * self.voxel
        if self.sample(inside).mean() < 0:
            faces = [t[::-1] for t in faces]
            no = -no
        return co, faces, no

    def sample(self, p):
        i = np.clip(np.rint((p - self.low) / self.voxel).astype(int), 0, np.array(self.d.shape) - 1)
        return self.d[i[:, 0], i[:, 1], i[:, 2]]


class Coat:
    """Layered paint. Every coat is laid over the last by a weight in [0, 1]."""

    def __init__(self, count, colour):
        self.c = np.tile(rows(linear(colour)), (count, 1))

    def lay(self, colour, weight):
        w = np.clip(np.broadcast_to(weight, len(self.c)), 0, 1)[:, None]
        self.c = self.c + (rows(linear(colour)) - self.c) * w
        return self

    def dim(self, k):
        self.c = self.c * np.broadcast_to(k, len(self.c))[:, None]
        return self


def flatten(flow, normal):
    """Lay a direction along the skin."""
    flow = np.broadcast_to(rows(flow), normal.shape)
    return unit(flow - normal * (flow * normal).sum(axis=1, keepdims=True))


def octahedral(d):
    d = d / np.maximum(np.abs(d).sum(axis=1, keepdims=True), 1e-9)
    x, y, z = d.T
    fold = z < 0
    sx, sy = np.where(x < 0, -1, 1), np.where(y < 0, -1, 1)
    return np.stack(
        (np.where(fold, (1 - np.abs(y)) * sx, x), np.where(fold, (1 - np.abs(x)) * sy, y)), axis=1
    )


def pelt(root, points, faces, colour, length, flow, material="Fur"):
    """One combed skin. The coat itself is grown in the browser."""
    mesh = bpy.data.meshes.new(root.name + "Geometry")
    p = np.asarray(points)
    mesh.from_pydata(np.stack((p[:, 0], -p[:, 2], p[:, 1]), axis=1), [], [tuple(map(int, f)) for f in faces])
    mesh.materials.append(materials[material])
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    index = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", index)
    comb = octahedral(np.asarray(flow)) * 0.5 + 0.5
    mesh.uv_layers.new(name="Comb").data.foreach_set("uv", comb[index].astype(np.float32).ravel())
    paint = np.ones((len(p), 4), dtype=np.float32)
    paint[:, :3] = np.clip(colour, 0, 1)
    paint[:, 3] = np.clip(np.asarray(length) / LONGEST, 0, 1)
    layer = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    layer.data.foreach_set("color", paint.ravel())
    mesh.color_attributes.active_color = layer
    obj = bpy.data.objects.new(root.name + "Surface", mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    return obj


def settle(objects, radius=0.24, depth=0.62, count=40):
    """Darken the folds where parts of a resting animal meet."""
    bpy.context.view_layer.update()
    points, faces = [], []
    for o in objects:
        base = len(points)
        points += [o.matrix_world @ v.co for v in o.data.vertices]
        faces += [tuple(base + i for i in f.vertices) for f in o.data.polygons]
    tree = BVHTree.FromPolygons(points, faces)
    rays = []
    for i in range(count):
        z = sqrt((i + 0.5) / count)
        r = sqrt(1 - z * z)
        rays.append(V((r * cos(i * 2.39996), r * sin(i * 2.39996), z)))
    for o in objects:
        layer = o.data.color_attributes["Tint"]
        paint = np.empty(len(o.data.vertices) * 4, dtype=np.float32)
        layer.data.foreach_get("color", paint)
        paint = paint.reshape(-1, 4)
        turn = o.matrix_world.to_quaternion()
        for i, v in enumerate(o.data.vertices):
            n = (turn @ v.normal).normalized()
            q = V((0, 0, 1)).rotation_difference(n)
            p = o.matrix_world @ v.co + n * 0.012
            loss = 0
            for d in rays:
                t = tree.ray_cast(p, q @ d, radius)[3]
                if t is not None:
                    loss += 1 - t / radius
            paint[i, :3] *= 1 - depth * min(1, 1.35 * loss / count)
        layer.data.foreach_set("color", paint.ravel())
