"""Joinery for this island: boards, stones, tiles and sheets with soft edges.

Every flat face keeps its own normal and hands it to the narrow bevels around it,
so an edge catches light like a rounded one without the triangles for it.
"""

from math import cos, pi, sin, tau
from random import Random

import bpy
import numpy as np
import studio
from studio import Model, V, X, Y, Z, linear

random = Random(7071)
layout = studio.dims


def rgb(c):
    """A colour as linear light, from a hex number, a grey or a triple."""
    if isinstance(c, int):
        return np.array(linear(c))
    if isinstance(c, (float, np.floating)):
        return np.array([c, c, c], dtype=float)
    return np.asarray(c, dtype=float)


def blend(a, b, f):
    a, b = rgb(a), rgb(b)
    f = np.clip(np.asarray(f, dtype=float), 0, 1)
    return a + (b - a) * (f[..., None] if f.ndim else f)


def vary(c, by=0.1, warm=0.04):
    k = random.uniform(1 - by, 1 + by)
    w = random.uniform(-warm, warm)
    return rgb(c) * k * np.array([1 + w, 1, 1 - w])


def step(a, b, x):
    u = np.clip((np.asarray(x, dtype=float) - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def unit(a):
    a = np.asarray(a, dtype=float)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)


_lattice = np.random.default_rng(97).uniform(-1, 1, (64, 64, 64))


def noise(p, size=1.0, seed=0):
    """Smooth value noise in [-1, 1]."""
    q = np.asarray(p, dtype=float) / size + 31.7 + 7.13 * seed
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    total = 0
    for corner in range(8):
        o = np.array([corner & 1, corner >> 1 & 1, corner >> 2 & 1])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        c = (i + o) % 64
        total = total + w * _lattice[c[..., 0], c[..., 1], c[..., 2]]
    return total


def fractal(p, size=1.0, seed=0, octaves=3):
    total, k = 0, 1.0
    for j in range(octaves):
        total = total + k * noise(p, size * 0.5**j, seed + 3 * j)
        k *= 0.5
    return total / 1.75


class Make(Model):
    """The shared model workshop with normals, alpha and quicker meshes."""

    def __init__(self, name, at=(0, 0, 0), rot=None, parent=None):
        super().__init__(name, at, rot, parent)
        self.chunks = []
        self.count = 0

    def part(
        self, mat, vs, fs, colour=(1, 1, 1), uv=None, colors=None, smooth=False, at=None, rot=None,
        normals=None, alpha=None,
    ):
        p = np.array([tuple(v) for v in vs], dtype=float).reshape(-1, 3)
        n = np.zeros_like(p) if normals is None else np.array([tuple(v) for v in normals], dtype=float)
        if rot:
            m = np.array(rot.to_matrix())
            p, n = p @ m.T, n @ m.T
        if at is not None:
            p = p + np.array(tuple(at))
        if uv is None:
            uv = np.stack(
                (p[:, 0] * 0.463 + p[:, 2] * 0.256, p[:, 1] * 0.666 - p[:, 0] * 0.153 + p[:, 2] * 0.623), 1
            )
        c = np.tile(rgb(colour), (len(p), 1))
        if colors is not None:
            c = c * (colors if isinstance(colors, np.ndarray) and colors.ndim == 2 else
                     np.array([rgb(k) for k in colors]))
        a = np.ones(len(p)) if alpha is None else np.asarray(alpha, dtype=float)
        if mat not in self.slots:
            self.slots.append(mat)
        slot = self.slots.index(mat)
        base = self.count
        self.count += len(p)
        self.verts.append(np.stack((p[:, 0], -p[:, 2], p[:, 1]), 1))
        self.tex.append(np.asarray(uv, dtype=float).reshape(-1, 2))
        self.col.append(np.concatenate((np.clip(c, 0, 1), a[:, None]), 1))
        self.chunks.append(np.stack((n[:, 0], -n[:, 2], n[:, 1]), 1))
        for f in fs:
            self.faces.append(tuple(base + int(i) for i in f))
            self.inds.append(slot)
            self.smooth.append(smooth)

    def finish(self):
        mesh = bpy.data.meshes.new(self.root.name + "Geometry")
        verts = np.concatenate(self.verts)
        mesh.from_pydata(verts, [], self.faces)
        mesh.update()
        for mat in self.slots:
            mesh.materials.append(studio.materials[mat])
        mesh.polygons.foreach_set("material_index", self.inds)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        index = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get("vertex_index", index)
        layer = mesh.uv_layers.new(name="Flow")
        layer.data.foreach_set("uv", np.concatenate(self.tex)[index].astype(np.float32).ravel())
        col = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
        col.data.foreach_set("color", np.concatenate(self.col).astype(np.float32).ravel())
        mesh.color_attributes.active_color = col
        normals = np.concatenate(self.chunks)
        if np.abs(normals).sum() > 0:
            mesh.normals_split_custom_set_from_vertices(normals.tolist())
        obj = bpy.data.objects.new(self.root.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = self.root
        return self.root

    # A sawn board from a to b. "w" lies across, "h" along "up".
    def board(self, a, b, w, h, colour=0xC68B4E, m="Oak", up=Y, edge=0.012, seg=1, bow=0.0, taper=1):
        a, b, up = V(a), V(b), V(up)
        axis = b - a
        length = axis.length
        axis.normalize()
        if abs(axis.dot(up)) > 0.98:
            up = X if abs(axis.x) < 0.9 else Z
        side = axis.cross(up).normalized()
        up = side.cross(axis)
        e = min(edge, 0.42 * w, 0.42 * h, 0.4 * length)
        y, z = w / 2, h / 2
        loop = [
            (y - e, z, up), (-y + e, z, up), (-y, z - e, -side), (-y, -z + e, -side),
            (-y + e, -z, -up), (y - e, -z, -up), (y, -z + e, side), (y, z - e, side),
        ]
        tone = rgb(colour)
        vs, ns, uv, shade = [], [], [], []
        u0, v0 = random.random() * 7, random.random() * 7
        drift = random.uniform(-1, 1)
        rows = [0.0] + [e + (length - 2 * e) * i / seg for i in range(seg + 1)] + [length]
        for j, t in enumerate(rows):
            tip = j == 0 or j == len(rows) - 1
            f = t / length
            k = 1 + (taper - 1) * f
            sway = bow * sin(pi * f)
            wet = 0.86 if tip else 1.0
            for p, q, n in loop:
                if tip:
                    p, q = p * (1 - e / y), q * (1 - e / z)
                    n = -axis if j == 0 else axis
                vs.append(a + axis * t + side * p * k + up * (q * k + sway))
                ns.append(n)
                uv.append((u0 + t / 3.1, v0 + (p + 0.83 * q) / 1.6))
                shade.append(wet * (1 + 0.05 * drift * cos(5 * f + drift * 9)))
        k = 8
        fs = []
        for j in range(len(rows) - 1):
            for i in range(k):
                q = j * k + i
                r = j * k + (i + 1) % k
                fs.append((q, r, r + k, q + k))
        fs = [tuple(reversed(f)) for f in fs]
        # Sawn ends show the growth rings, in a paler tone.
        for side_, row in ((-1, 0), (1, len(rows) - 1)):
            ring = [len(vs) + i for i in range(k)]
            for i in range(k):
                p = vs[row * k + i]
                vs.append(p)
                ns.append(axis * side_)
                d = p - (a if side_ < 0 else b)
                uv.append((u0 + 0.21 * d.dot(side), v0 + 1.9 * d.dot(up)))
                shade.append(1.12)
            fs.append(tuple(ring) if side_ < 0 else tuple(reversed(ring)))
        self.part(m, vs, fs, tone, uv, shade, smooth=True, normals=ns)

    def slab(self, at, size, colour=0xC68B4E, m="Oak", rot=None, edge=0.012, seg=1):
        """A board given by its middle and size, with the grain along the longest side."""
        size = V(size)
        axes = [X, Y, Z]
        if rot:
            axes = [rot @ a for a in axes]
        i = max(range(3), key=lambda k: size[k])
        j, k = [n for n in range(3) if n != i]
        half = axes[i] * size[i] / 2
        # "up" is the thinner of the other two sides.
        if size[j] > size[k]:
            j, k = k, j
        self.board(V(at) - half, V(at) + half, size[k], size[j], colour, m, axes[j], edge, seg)

    def grid(self, m, points, colour=(1, 1, 1), colors=None, uv=None, wrap=False, alpha=None, normals=None, flip=False, face=None):
        """A surface from rows of points, smooth all over.

        "face" says which side is the front: "out" or "in" as seen from its
        middle, or a direction. The browser only draws that side.
        """
        p = np.asarray(points, dtype=float)
        nu, nv = p.shape[:2]
        if face is not None:
            q = np.concatenate((p, p[:, :1]), 1) if wrap else p
            n = np.cross(q[1:, 1:] - q[:-1, :-1], q[1:, :-1] - q[:-1, 1:])
            to = q[:-1, :-1] + q[1:, 1:] - 2 * p.reshape(-1, 3).mean(0) if isinstance(face, str) else np.array(tuple(face), dtype=float)
            flip = bool((n * to).sum() * (-1 if isinstance(face, str) and face == "in" else 1) < 0)
        fs = []
        for i in range(nu - 1):
            for j in range(nv if wrap else nv - 1):
                a, b = i * nv + j, i * nv + (j + 1) % nv
                f = (a, b, b + nv, a + nv)
                fs.append(f[::-1] if flip else f)
        c = None if colors is None else np.asarray(colors, dtype=float).reshape(-1, 3)
        self.part(
            m, p.reshape(-1, 3), fs, colour,
            None if uv is None else np.asarray(uv).reshape(-1, 2), c, True,
            alpha=None if alpha is None else np.asarray(alpha).ravel(),
            normals=None if normals is None else np.asarray(normals).reshape(-1, 3),
        )

    def stone(self, at, size, colour=0xD8CDB8, m="Stone", rot=None, block=3.2, rough=0.08, n=4, seed=None, up=None):
        """A worn block: a cube swollen towards a ball, with chips."""
        seed = random.random() * 90 if seed is None else seed
        pts, fs, index = [], [], {}
        for axis in range(3):
            for s in (-1, 1):
                for i in range(n):
                    for j in range(n):
                        quad = []
                        for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                            q = [0, 0, 0]
                            q[axis] = s * n
                            q[(axis + 1) % 3] = 2 * a - n
                            q[(axis + 2) % 3] = 2 * b - n
                            key = tuple(q)
                            if key not in index:
                                index[key] = len(pts)
                                pts.append(key)
                            quad.append(index[key])
                        fs.append(tuple(quad) if s > 0 else tuple(reversed(quad)))
        p = np.array(pts, dtype=float) / n
        p = np.tan(p * pi / 4.6) / np.tan(pi / 4.6)
        p = p / (np.abs(p) ** block).sum(axis=1, keepdims=True) ** (1 / block)
        size = np.array(tuple(size), dtype=float)
        wob = noise(p * size / size.max() * 2 + seed, 0.9) + 0.5 * noise(p * 3 + seed, 0.8)
        p = p * (1 + rough * wob[:, None])
        shade = 0.93 + 0.12 * noise(p * 2 + seed, 0.7) + 0.05 * p[:, 1]
        self.part(m, p * size / 2, fs, colour, colors=np.repeat(shade[:, None], 3, 1), smooth=True, at=at, rot=rot)

    def masonry(self, origin, across, up, width, height, colours, holes=(), course=0.3, depth=0.045, m="Stone",
                mortar=0xE9DEC9, bond=0.62, joint=0.022):
        """Bulging stones in courses over a bed of mortar, facing across × up."""
        origin, across, up = V(origin), V(across).normalized(), V(up).normalized()
        out = across.cross(up)
        rows = max(1, round(height / course))
        tall = height / rows
        cells = [(j * tall, tall) for j in range(rows)]
        inside = lambda u0, u1, v0, v1: any(a < u1 and u0 < b and c < v1 and v0 < d for a, b, c, d in holes)
        nu, nv = max(1, round(width / 0.7)), max(1, round(height / 0.7))
        bed, fs, tones = [], [], []
        for v, high in cells:
            u = -random.random() * bond * 0.5
            while u < width - 0.02:
                wide = random.uniform(0.6, 1.35) * bond
                u0, u1 = max(0, u), min(width, u + wide)
                if width - u1 < 0.12:
                    u1 = width
                u += wide
                if u1 - u0 < 0.07 or inside(u0 + 0.01, u1 - 0.01, v + 0.01, v + high - 0.01):
                    if u1 >= width:
                        break
                    continue
                w, k = (u1 - u0) / 2 - joint / 2, high / 2 - joint / 2
                mid = origin + across * ((u0 + u1) / 2) + up * (v + high / 2)
                bump = depth * random.uniform(0.6, 1.25)
                tone = vary(random.choice(colours), 0.09)
                pts, shade, quads = [], [], []
                lean = [random.uniform(-0.14, 0.14) for _ in range(4)]
                levels = [(1.0, -0.3), (0.97, 0.45), (0.8, 0.9), (0.34, 1.05)]
                for r, h in levels:
                    for i in range(8):
                        t = tau * (i + 0.5) / 8
                        c, s = cos(t), sin(t)
                        x = np.sign(c) * abs(c) ** 0.35
                        y = np.sign(s) * abs(s) ** 0.35
                        x *= 1 + 0.05 * lean[i % 4] * 3
                        pts.append(mid + across * x * w * r + up * y * k * r + out * bump * h)
                        shade.append(0.74 if h < 0 else 0.95 + 0.07 * h)
                for j in range(3):
                    for i in range(8):
                        a, b = j * 8 + i, j * 8 + (i + 1) % 8
                        quads.append((a, b, b + 8, a + 8))
                quads.append(tuple(range(24, 32)))
                self.part(m, pts, quads, tone, colors=shade, smooth=True)
                if u1 >= width:
                    break
        # The bed of mortar is cut around windows and doors.
        us = sorted({0, width, *[c for h in holes for c in h[:2]], *[width * i / nu for i in range(nu + 1)]})
        vs = sorted({0, height, *[c for h in holes for c in h[2:]], *[height * i / nv for i in range(nv + 1)]})
        us, vs = [u for u in us if 0 <= u <= width], [v for v in vs if 0 <= v <= height]
        for i, u in enumerate(us):
            for v in vs:
                bed.append(origin + across * u + up * v)
                tones.append(0.92)
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                if inside(us[i] + 1e-3, us[i + 1] - 1e-3, vs[j] + 1e-3, vs[j + 1] - 1e-3):
                    continue
                a = i * len(vs) + j
                fs.append((a, a + len(vs), a + len(vs) + 1, a + 1))
        self.part(m, bed, fs, mortar, colors=tones, normals=[out] * len(bed), smooth=True)

    def letters(self, text, at, size, colour, m="Paint", rot=None):
        """Flat letters around a point, readable along +z before turning."""
        curve = bpy.data.curves.new("Letters", "FONT")
        curve.body, curve.size = text, size
        curve.align_x, curve.align_y = "CENTER", "CENTER"
        obj = bpy.data.objects.new("Letters", curve)
        mesh = bpy.data.meshes.new_from_object(obj)
        vs = [V((v.co.x, v.co.y, 0)) for v in mesh.vertices]
        fs = [tuple(f.vertices) for f in mesh.polygons]
        front = [f if (vs[f[1]] - vs[f[0]]).cross(vs[f[2]] - vs[f[0]]).z > 0 else f[::-1] for f in fs]
        self.part(m, vs, front, colour, at=at, rot=rot, normals=[Z] * len(vs), smooth=True)
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.meshes.remove(mesh)
        bpy.data.curves.remove(curve)

    def pin(self, at, r=0.02, colour=0xD8A648, m="Brass", axis=Z):
        """A domed nail head."""
        q = Z.rotation_difference(V(axis).normalized())
        self.turn(m, at, [(r, 0), (r * 0.92, r * 0.34), (r * 0.5, r * 0.62), (r * 0.06, r * 0.7)], colour, q, 8)


def lathe(h, m, at, profile, colour=(1, 1, 1), rot=None, n=36, shades=None, squash=1.0):
    """A turned shape about the vertical axis, shaded along its profile."""
    rows = []
    tones = []
    for i, (r, y) in enumerate(profile):
        k = 1.0 if shades is None else shades[i]
        rows.append([(r * cos(tau * j / n), y, squash * r * sin(tau * j / n)) for j in range(n)])
        tones.append([[k, k, k]] * n)
    p = np.array(rows)
    if rot:
        p = p @ np.array(rot.to_matrix()).T
    p = p + np.array(tuple(at))
    length = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(profile), axis=0).T))]
    uv = [[(j / n * 2 * max(0.2, max(r for r, _ in profile)) * 3, length[i]) for j in range(n)] for i in range(len(rows))]
    h.grid(m, p, colour, tones, uv, wrap=True, flip=True)


def arc(points, count):
    from sculpt import curve

    return [V(p) for p in curve(points, count)]


__all__ = [
    "Make", "V", "X", "Y", "Z", "arc", "blend", "cos", "fractal", "lathe", "layout", "noise", "np", "pi",
    "random", "rgb", "sin", "step", "tau", "unit", "vary",
]
