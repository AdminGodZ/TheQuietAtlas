"""Limestone, carved as a block of distances.

Everything the salt has eaten is taken out of one solid piece: ledges, windows,
flutes and the thousand small hollows between them. The block is much larger
than an animal, so unlike Clay in sculpt.py it works on parts of its grid.
Only skin() needs Blender. The rest is plain arithmetic.
"""

import numpy as np


def ramp(a, b, x):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def bell(x, centre, width):
    return np.exp(-(((x - centre) / width) ** 2))


def join(a, b, soft):
    h = np.maximum(soft - np.abs(a - b), 0) / soft
    return np.minimum(a, b) - h * h * soft / 4


def carve(a, b, soft):
    h = np.maximum(soft - np.abs(a + b), 0) / soft
    return np.maximum(a, -b) + h * h * soft / 4


def meet(a, b, soft):
    """The part two solids share, with a rounded edge."""
    return np.maximum(a, b) + np.maximum(soft - np.abs(a - b), 0) ** 2 / (4 * soft)


def egg(p, at, r):
    x, y, z = (p[i] - at[i] for i in range(3))
    a = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2)
    b = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2)
    return a * (a - 1) / np.maximum(b, 1e-6)


def limb(p, a, b, ra, rb):
    e = [b[i] - a[i] for i in range(3)]
    q = [p[i] - a[i] for i in range(3)]
    t = np.clip(sum(q[i] * e[i] for i in range(3)) / sum(k * k for k in e), 0, 1)
    return np.sqrt(sum((q[i] - t * e[i]) ** 2 for i in range(3))) - (ra + (rb - ra) * t)


def block(p, at, half, r):
    q = [np.abs(p[i] - at[i]) - half[i] + r for i in range(3)]
    out = np.sqrt(sum(np.maximum(k, 0) ** 2 for k in q))
    return out + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r


def spin(p, at, yaw=0.0, pitch=0.0, roll=0.0):
    """The same points seen from a block that was turned about a place."""
    x, y, z = (p[i] - at[i] for i in range(3))
    c, s = np.cos(yaw), np.sin(yaw)
    x, z = c * x - s * z, s * x + c * z
    c, s = np.cos(pitch), np.sin(pitch)
    y, z = c * y + s * z, -s * y + c * z
    c, s = np.cos(roll), np.sin(roll)
    x, y = c * x + s * y, -s * x + c * y
    return x, y, z


def soften(a, times):
    """Blur a grid in place, one axis after the other."""
    for _ in range(times):
        for k in range(3):
            d = np.moveaxis(a, k, 0)
            d[1:-1] = 0.5 * d[1:-1] + 0.25 * (d[:-2] + d[2:])
    return a


class Rock:
    def __init__(self, low, high, voxel):
        self.low, self.voxel = np.array(low, dtype=np.float32), voxel
        n = np.ceil((np.array(high) - self.low) / voxel).astype(int) + 1
        x, y, z = (self.low[i] + voxel * np.arange(n[i], dtype=np.float32) for i in range(3))
        self.axes = x, y, z
        # Straight axes, broadcast on demand. warp() bends them.
        self.p = [x[:, None, None], y[None, :, None], z[None, None, :]]
        self.d = np.full(tuple(n), 9.0, dtype=np.float32)

    def noise(self, size, seed, where=None):
        """Value noise in [-1, 1]. A regular grid can blend one axis at a time."""
        size = (size,) * 3 if np.isscalar(size) else size
        a = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32)).astype(np.float32)
        for k in range(3):
            line = self.axes[k] if where is None else self.axes[k][where[k]]
            q = line / size[k] + 100.37
            i = np.floor(q).astype(int)
            f = (q - i).astype(np.float32)
            f = f * f * (3 - 2 * f)
            shape = [1, 1, 1]
            shape[k] = len(line)
            f = f.reshape(shape)
            a = np.take(a, i % 32, axis=k) * (1 - f) + np.take(a, (i + 1) % 32, axis=k) * f
        return a

    def warp(self, amounts):
        """Bend space a little before anything is drawn in it."""
        for k in range(3):
            self.p[k] = self.p[k] + sum(
                a * self.noise(size, seed * 3 + k) for size, a, seed in amounts
            )

    def near(self, low, high):
        out = []
        for k in range(3):
            i = int(np.clip(np.floor((low[k] - self.low[k]) / self.voxel), 0, self.d.shape[k] - 1))
            j = int(np.clip(np.ceil((high[k] - self.low[k]) / self.voxel) + 1, i + 1, self.d.shape[k]))
            out.append(slice(i, j))
        return tuple(out)

    def points(self, where):
        return [
            a[tuple(where[k] if a.shape[k] > 1 else slice(None) for k in range(3))] for a in self.p
        ]

    def add(self, shape, soft=0.2, box=None):
        w = self.near(*box) if box else (slice(None),) * 3
        self.d[w] = join(self.d[w], shape(self.points(w)), soft)

    def cut(self, shape, soft=0.1, box=None):
        w = self.near(*box) if box else (slice(None),) * 3
        self.d[w] = carve(self.d[w], shape(self.points(w)), soft)

    def bite(self, at, r, soft=0.06):
        """A small hollow. Thousands of them stay cheap, as each touches few cells."""
        r = np.broadcast_to(np.asarray(r, dtype=float), 3)
        reach = r + soft + 0.35
        self.cut(lambda p: egg(p, at, r), soft, (np.asarray(at) - reach, np.asarray(at) + reach))

    def at(self, p):
        """Distances at any points, blended between the eight nearest cells."""
        q = (np.asarray(p, dtype=np.float32) - self.low) / self.voxel
        top = np.array(self.d.shape) - 1.001
        q = np.clip(q, 0, top)
        i = q.astype(np.int32)
        f = q - i
        nx, ny, nz = self.d.shape
        flat = self.d.ravel()
        base = (i[..., 0] * ny + i[..., 1]) * nz + i[..., 2]
        fx, fy, fz = f[..., 0], f[..., 1], f[..., 2]

        def line(o):
            return flat[base + o] * (1 - fz) + flat[base + o + 1] * fz

        low = line(0) * (1 - fy) + line(nz) * fy
        high = line(ny * nz) * (1 - fy) + line(ny * nz + nz) * fy
        return low * (1 - fx) + high * fx

    def slope(self, p, h=None):
        h = h or self.voxel
        n = np.stack(
            [
                self.at(p + np.eye(3, dtype=np.float32)[k] * h) - self.at(p - np.eye(3, dtype=np.float32)[k] * h)
                for k in range(3)
            ],
            axis=-1,
        )
        return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)

    def ground(self, x, z, top, bottom=-6.0):
        """The first surface below a point, going down."""
        y = np.arange(top, bottom, -self.voxel * 0.5, dtype=np.float32)
        d = self.at(np.stack((np.full_like(y, x), y, np.full_like(y, z)), axis=1))
        inside = np.nonzero(d < 0)[0]
        if not len(inside) or not inside[0]:
            return None
        i = inside[0]
        f = d[i - 1] / max(d[i - 1] - d[i], 1e-6)
        return float(y[i - 1] + (y[i] - y[i - 1]) * f)

    def sky(self, p, n, reach, count=20, steps=7):
        """How much of the open half of the world a point can see, from 0 to 1."""
        k = np.arange(count) + 0.5
        lift = np.sqrt(k / count)
        flat = np.sqrt(1 - lift**2)
        turn = k * 2.399963
        rays = np.stack((flat * np.cos(turn), flat * np.sin(turn), lift), axis=1).astype(np.float32)
        side = np.where(np.abs(n[:, :1]) < 0.8, [[1, 0, 0]], [[0, 0, 1]]).astype(np.float32)
        u = np.cross(n, side)
        u /= np.linalg.norm(u, axis=1, keepdims=True)
        v = np.cross(n, u)
        total = np.zeros(len(p), dtype=np.float32)
        for r in rays:
            way = u * r[0] + v * r[1] + n * r[2]
            open_ = np.ones(len(p), dtype=np.float32)
            for j in range(steps):
                t = reach * ((j + 1) / steps) ** 1.7
                gap = self.at(p + n * (0.7 * self.voxel) + way * t)
                open_ = np.minimum(open_, np.clip(0.5 + gap / (0.42 * t + self.voxel), 0, 1))
            total += open_
        return total / count

    def skin(self, triangles):
        """Take the surface off as (points, faces, normals)."""
        import bpy
        import openvdb

        far = 5 * self.voxel
        grid = openvdb.FloatGrid(far)
        grid.copyFromArray(np.clip(self.d, -far, far))
        points, quads = grid.convertToQuads(isovalue=0.0)
        mesh = bpy.data.meshes.new("Rock")
        mesh.from_pydata(points * self.voxel + self.low, [], quads[:, ::-1])
        mesh.update()
        obj = bpy.data.objects.new("Rock", mesh)
        bpy.context.collection.objects.link(obj)
        m = obj.modifiers.new("Thin", "DECIMATE")
        m.ratio = min(1, triangles / max(1, 2 * len(quads)))
        done = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        co = np.empty(len(done.vertices) * 3, np.float32)
        done.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        done.calc_loop_triangles()
        tri = np.empty(len(done.loop_triangles) * 3, np.int32)
        done.loop_triangles.foreach_get("vertices", tri)
        tri = tri.reshape(-1, 3)
        bpy.data.objects.remove(obj, do_unlink=True)
        # Face outwards, whichever way the library wound them.
        c = co[tri]
        face = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
        n = self.slope(co, 0.6 * self.voxel)
        if (face * n[tri[:, 0]]).sum() < 0:
            tri = tri[:, ::-1]
        return co, tri, n
