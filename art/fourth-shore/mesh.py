"""Fast meshes for the garden. Everything is painted by corner, nothing by picture:
the browser gives stone, moss and bark their grain, because it alone knows where in
the body of the island a slice lies. Metres, Y up, +Z towards the viewer."""

from math import cos, pi, sin, tau
import bpy
import numpy as np
from paint import linear
from studio import frame, materials


def tone(c):
    return np.array(linear(c) if isinstance(c, int) else c, dtype=float)


def blend(a, b, t):
    t = np.asarray(t, dtype=float)
    return tone(a) + (tone(b) - tone(a)) * (t[..., None] if t.ndim else t)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def ramp(a, b, x):
    u = np.clip((np.asarray(x, dtype=float) - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def noise(p, size, seed=0):
    """Smooth noise between -1 and 1 for rows of points."""
    grid = np.random.default_rng(seed).uniform(-1, 1, (32, 32, 32))
    q = np.asarray(p, dtype=float) / size + 100.37
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = 0
    for corner in range(8):
        o = np.array([corner & 1, corner >> 1 & 1, corner >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        c = (i + o) % 32
        total = total + w * grid[c[..., 0], c[..., 1], c[..., 2]]
    return total


def spline(points, count):
    """Even steps along a smooth curve. Further columns, such as a radius, come along."""
    k = np.asarray(points, dtype=float)
    k = np.vstack((2 * k[0] - k[1], k, 2 * k[-1] - k[-2]))
    t = np.linspace(0, len(points) - 1 - 1e-9, count * 8)
    i = t.astype(int)
    f = (t - i)[:, None]
    a, b, c, d = k[i], k[i + 1], k[i + 2], k[i + 3]
    p = 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, :3], axis=0), axis=1))]
    at = np.linspace(0, s[-1], count)
    return np.stack([np.interp(at, s, p[:, j]) for j in range(p.shape[1])], axis=1)


def frames(path):
    """Two directions across a path at every point, without sudden twists."""
    way = unit(np.gradient(path, axis=0))
    u = np.cross(way[0], (0, 0, 1) if abs(way[0][2]) < 0.9 else (1, 0, 0))
    us = []
    for w in way:
        u = u - w * (u @ w)
        u = u / max(np.linalg.norm(u), 1e-9)
        us.append(u)
    us = np.array(us)
    return us, np.cross(way, us)


class Shell:
    """One piece of the island with a corner list for every material."""

    def __init__(self, name):
        self.name = name
        self.parts = []

    def add(self, mat, points, faces, colour=(1, 1, 1), smooth=True, extra=1.0, uv=None):
        points = np.asarray(points, dtype=float).reshape(-1, 3)
        colour = np.broadcast_to(tone(colour) if not isinstance(colour, np.ndarray) else colour, (len(points), 3))
        extra = np.broadcast_to(np.asarray(extra, dtype=float), (len(points),))
        self.parts.append((mat, points, faces, colour, extra, smooth, uv))
        return self

    def grid(self, mat, rows, colour=(1, 1, 1), closed=True, caps=(False, False), flip=False, smooth=True, extra=1.0, uv=None):
        """A skin over rows of points that all have the same length."""
        rows = np.asarray(rows, dtype=float)
        n, m = rows.shape[:2]
        k = m if closed else m - 1
        i, j = np.meshgrid(np.arange(n - 1), np.arange(k), indexing="ij")
        a, b = i * m + j, i * m + (j + 1) % m
        q = np.stack((a, b, b + m, a + m), axis=-1).reshape(-1, 4)
        faces = [tuple(f) for f in (q[:, ::-1] if flip else q)]
        ends = []
        if caps[0]:
            ends.append(tuple(range(m))[:: 1 if flip else -1])
        if caps[1]:
            ends.append(tuple(range((n - 1) * m, n * m))[:: -1 if flip else 1])
        if isinstance(colour, np.ndarray) and colour.ndim == 3:
            colour = colour.reshape(-1, 3)
        extra = np.asarray(extra, dtype=float)
        return self.add(mat, rows.reshape(-1, 3), faces + ends, colour, smooth, extra.reshape(-1) if extra.ndim > 1 else extra, None if uv is None else np.asarray(uv).reshape(-1, 2))

    def tube(self, mat, path, radius, colour=(1, 1, 1), sides=8, caps=(True, True), extra=1.0, shape=None, uv=None):
        path = np.asarray(path, dtype=float)
        r = np.broadcast_to(np.asarray(radius, dtype=float), (len(path),))
        u, v = frames(path)
        a = np.arange(sides) * tau / sides
        k = np.ones((len(path), sides)) if shape is None else shape(np.linspace(0, 1, len(path))[:, None], a[None])
        rows = path[:, None] + (r[:, None] * k)[..., None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * v[:, None])
        if isinstance(colour, np.ndarray) and colour.ndim == 2:
            colour = np.repeat(colour, sides, axis=0)
        if uv is not None:
            # Metres along the path and around it, for a knitted pattern.
            s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
            uv = np.stack((np.broadcast_to(uv + s[:, None], k.shape), np.broadcast_to(np.minimum(a, tau - a)[None] * r.max(), k.shape)), -1)
        return self.grid(mat, rows, colour, True, caps, extra=np.repeat(np.broadcast_to(extra, (len(path),)), sides), uv=uv)

    def turn(self, mat, profile, colour=(1, 1, 1), n=32, at=(0, 0, 0), smooth=True, wave=None, caps=(False, False), spin=0.0, extra=1.0):
        """A lathe around the upright axis. A wave may change the radius on the way round."""
        p = np.asarray(profile, dtype=float)
        a = np.arange(n) * tau / n + spin
        w = np.ones((len(p), n)) if wave is None else wave(np.arange(len(p))[:, None], a[None])
        r = p[:, 0, None] * w
        rows = np.stack((r * np.cos(a), np.broadcast_to(p[:, 1, None], r.shape), -r * np.sin(a)), axis=-1) + np.asarray(at)
        if isinstance(colour, np.ndarray) and colour.ndim == 2:
            colour = np.repeat(colour, n, axis=0)
        return self.grid(mat, rows, colour, True, caps, smooth=smooth, extra=extra)

    def ball(self, mat, at, r, colour=(1, 1, 1), n=14, k=9, extra=1.0):
        t = np.linspace(-pi / 2, pi / 2, k)
        r = np.broadcast_to(np.asarray(r, dtype=float), (3,))
        a = np.arange(n) * tau / n
        rows = np.stack(
            (np.cos(t)[:, None] * np.cos(a) * r[0], np.broadcast_to(np.sin(t)[:, None] * r[1], (k, n)), -np.cos(t)[:, None] * np.sin(a) * r[2]),
            axis=-1,
        )
        return self.grid(mat, rows + np.asarray(at), colour, extra=extra)

    def scatter(self, mat, shape, faces, at, axis, up, size, colour, extra=1.0, smooth=True):
        """Many copies of one small flat shape. Its own x runs along "axis", its z along "up"."""
        shape, at = np.asarray(shape, dtype=float), np.asarray(at, dtype=float)
        x = unit(axis)
        z = np.asarray(up, dtype=float)
        z = unit(z - x * (z * x).sum(-1, keepdims=True))
        y = np.cross(z, x)
        size = np.broadcast_to(np.asarray(size, dtype=float), (len(at),))[:, None, None]
        p = at[:, None] + size * (shape[None, :, 0, None] * x[:, None] + shape[None, :, 1, None] * y[:, None] + shape[None, :, 2, None] * z[:, None])
        m = len(shape)
        faces = np.asarray(faces)
        f = (faces[None] + (np.arange(len(at)) * m)[:, None, None]).reshape(-1, faces.shape[1])
        colour = np.repeat(np.broadcast_to(colour, (len(at), 3)), m, axis=0)
        extra = np.repeat(np.broadcast_to(extra, (len(at),)), m)
        return self.add(mat, p.reshape(-1, 3), [tuple(i) for i in f], colour, smooth, extra)

    def tinted(self, f):
        """Paint over everything so far: f(points, colours) gives new colours."""
        self.parts = [(m, p, q, f(p, np.array(c)), *rest) for m, p, q, c, *rest in self.parts]
        return self

    def moved(self, f):
        self.parts = [(m, f(p), *rest) for m, p, *rest in self.parts]
        return self

    def join(self, other):
        self.parts += other.parts
        return self

    def finish(self, parent=None):
        root = frame(self.name, parent=parent)
        mats = list(dict.fromkeys(p[0] for p in self.parts))
        points, faces, slots, soft, paint, chart = [], [], [], [], [], []
        base = 0
        for mat, p, f, c, e, s, uv in self.parts:
            points.append(np.stack((p[:, 0], -p[:, 2], p[:, 1]), axis=1))
            faces += [tuple(base + int(i) for i in q) for q in f]
            slots += [mats.index(mat)] * len(f)
            soft += [s] * len(f)
            paint.append(np.c_[np.clip(c, 0, 1), np.clip(e, 0, 1)])
            chart.append(np.zeros((len(p), 2)) if uv is None else uv)
            base += len(p)
        mesh = bpy.data.meshes.new(self.name + "Geometry")
        mesh.from_pydata(np.concatenate(points), [], faces)
        for m in mats:
            mesh.materials.append(materials[m])
        mesh.polygons.foreach_set("material_index", slots)
        mesh.polygons.foreach_set("use_smooth", soft)
        layer = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
        layer.data.foreach_set("color", np.concatenate(paint).astype(np.float32).ravel())
        mesh.color_attributes.active_color = layer
        if any(p[6] is not None for p in self.parts):
            corner = np.empty(len(mesh.loops), dtype=np.int32)
            mesh.loops.foreach_get("vertex_index", corner)
            mesh.uv_layers.new(name="Chart").data.foreach_set("uv", np.concatenate(chart)[corner].astype(np.float32).ravel())
        obj = bpy.data.objects.new(self.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        return root


def outline(corner, half, radius, n=6):
    """A square with round corners as a closed loop, seen from above."""
    pts = []
    for k in range(4):
        a0 = k * pi / 2
        cx, cz = [(1, 1), (-1, 1), (-1, -1), (1, -1)][k]
        for i in range(n + 1):
            a = a0 + (pi / 2) * i / n
            pts.append((cx * (half - radius) + radius * cos(a), cz * (half - radius) + radius * sin(a)))
    return np.array(pts)
