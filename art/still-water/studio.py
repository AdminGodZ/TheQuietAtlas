"""Small Blender mesh workshop. All lengths are in metres.
Construction coordinates use Y up and +Z towards the lake. Convert once
into Blender's right-handed frame. glTF restores the Y-up convention.
"""

import bpy
import json
from math import pi, tau, sin, cos
from pathlib import Path
from random import Random
from mathutils import Vector as V, Matrix as M, Quaternion as Q
from paint import linear

ROOT = Path(__file__).resolve().parents[2]
dims = json.loads((ROOT / "src/levels/still-water/dimensions.json").read_text())
rng = Random(855)
materials = {}
X, Y, Z = (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1)))
UP = Q(X, -pi / 2)
SIDE = Q(Y, pi / 2)
AXES = M(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
TIM = "Timber"
B = "Bronze"
I = "Iron"
G = "Inlay"
S = "Kawara"
C = "Lacquer"
D = "Wool"
R = "Reeds"
K = "OldBark"
white = (1, 1, 1)
black = 0x241E1B


def tint(color):
    if isinstance(color, int):
        return linear(color)
    if isinstance(color, float):
        return (color,) * 3
    return color


def scale(c, k):
    return tuple(a * k for a in tint(c))


def between(a, b, f):
    return V(a).lerp(V(b), f)


def polar(r, t, z=0):
    return V((r * cos(t), r * sin(t), z))


def bez(a, b, c, d, t):
    s = 1 - t
    return V(a) * (s**3) + V(b) * (3 * s * s * t) + V(c) * (3 * s * t * t) + V(d) * (t**3)


def orient(axis):
    return X.rotation_difference(V(axis).normalized())


def frame(name, at=(0, 0, 0), rot=None, parent=None):
    h = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(h)
    h.empty_display_size = 0.055
    h.parent = parent
    h.location = AXES @ V(at)
    h.rotation_mode = "QUATERNION"
    if rot:
        h.rotation_quaternion = (AXES @ rot.to_matrix() @ AXES.transposed()).to_quaternion()
    return h


class Model:
    """One mesh per rigid part with material slots, UVs and painted corners."""

    def __init__(self, name, at=(0, 0, 0), rot=None, parent=None):
        self.root = frame(name, at, rot, parent)
        self.verts = []
        self.faces = []
        self.slots = []
        self.inds = []
        self.col = []
        self.tex = []
        self.smooth = []

    def part(self, mat, vs, fs, colour=white, uv=None, colors=None, smooth=False, at=None, rot=None):
        start = len(self.verts)
        if mat not in self.slots:
            self.slots.append(mat)
        index = self.slots.index(mat)
        if at is None:
            at = (0, 0, 0)
        pos = V(at)
        tone = tint(colour)
        for j, xyz in enumerate(vs):
            p = V(xyz)
            if rot:
                p = rot @ p
            p += pos
            self.verts.append((p.x, -p.z, p.y))
            self.tex.append(
                uv[j]
                if uv is not None
                else (p.x * 0.463 + p.z * 0.256, p.y * 0.666 - p.x * 0.153 + p.z * 0.623)
            )
            self.col.append(
                tone if colors is None else tuple(a * b for a, b in zip(tone, tint(colors[j])))
            )
        for face in fs:
            self.faces.append(tuple(start + i for i in face))
            self.inds.append(index)
            self.smooth.append(smooth)

    def beam(self, a, b, w, h, color=white, m=TIM, d=0.007):
        delta = V(b) - V(a)
        q = orient(delta)
        self.box(between(a, b, 0.5), (delta.length, w, h), color, m, d, q)

    def box(self, at, size, color=white, m=TIM, d=0.004, rot=None):
        # Build with the board's physical long axis following the grain.
        half = V(size) * 0.5
        ix = max(range(3), key=lambda i: half[i])
        q = (rot or Q()) @ ([Q(), Q(Z, pi / 2), Q(Y, -pi / 2)][ix])
        a, b, c = [(half.x, half.y, half.z), (half.y, half.x, half.z), (half.z, half.y, half.x)][ix]
        bevel = min(min(a, b, c) * 0.48, d)
        u0, v0 = rng.random(), rng.random()
        pts = []
        uv = []
        shades = []

        # Each loop runs counterclockwise in the YZ plane.
        def ring(x, y, z, r, k):
            loop = (
                [
                    (y - r, z),
                    (-y + r, z),
                    (-y, z - r),
                    (-y, -z + r),
                    (-y + r, -z),
                    (y - r, -z),
                    (y, -z + r),
                    (y, z - r),
                ]
                if r
                else [(y, z), (-y, z), (-y, -z), (y, -z)]
            )
            for v, w in loop:
                pts.append((x, v, w))
                uv.append((u0 + x / 3.451, v0 + (v + 0.847 * w) / 1.287))
                shades.append(k)

        if bevel > 0:
            for side, cut, t in [(-1, 1, 0.732), (-1, 0, 1.0), (1, 0, 1.0), (1, 1, 0.782)]:
                ring(
                    side * (a - cut * bevel),
                    b - 0.69 * cut * bevel,
                    c - 0.69 * cut * bevel,
                    bevel * (1 - 0.684 * cut),
                    t,
                )
        else:
            for s in [-1, 1]:
                ring(s * a, b, c, 0, 1.0)
        sides = 8 if bevel > 0 else 4
        fs = [tuple(reversed(range(sides))), tuple(range(len(pts) - sides, len(pts)))]
        for i in range(len(pts) // sides - 1):
            for j in range(sides):
                p = i * sides + j
                f = i * sides + (j + 1) % sides
                fs.append((p, f, f + sides, p + sides))
        self.part(m, pts, fs, color, uv, shades, at=at, rot=q)

    def turn(
        self,
        m,
        at,
        profile,
        color=white,
        rot=None,
        n=36,
        close=False,
        sweep=tau,
        start=0,
        smooth=True,
    ):
        # Lathe profile in (radius, axial position), traversed up the outside.
        count = n if sweep == tau else n + 1
        k = len(profile)
        vs = []
        fs = []
        uv = []
        off = rng.random()
        for i in range(count):
            t = start + sweep * i / n
            for r, z in profile:
                p = polar(r, t, z)
                vs.append(p)
                uv.append((p.x * 0.824 + 0.327 * p.y + z * 0.678, off + p.y * 1.187 - 0.241 * z))
        for j in range(n):
            a = j * k
            b = (j + 1) % count * k
            for i in range(k if close else k - 1):
                p = (i + 1) % k
                fs.append((a + i, b + i, b + p, a + p))
        if not close and count == n:
            fs.extend([tuple(reversed(range(0, k * n, k))), tuple(range(k - 1, k * n, k))])
        if close and count != n:
            fs.extend([tuple(range(k)), tuple(reversed(range(k * n, k * n + k)))])
        self.part(m, vs, fs, color, uv, smooth=smooth, at=at, rot=rot)

    def pipe(self, at, r, w, color=white, m=B, rot=None, n=None, sweep=tau, start=0, k=7):
        profile = [(r + w * cos(tau * i / k), w * sin(tau * i / k)) for i in range(k)]
        self.turn(m, at, profile, color, rot, n or max(16, int(82 * r)), True, sweep, start)

    def ring(self, at, r, inner, l, color=white, m=B, rot=None, n=48, lip=0.004, sweep=tau, start=0):
        b = min((r - inner) * 0.43, l * 0.44, lip)
        self.turn(
            m,
            at,
            [
                (r - b, -l / 2),
                (r, -l / 2 + b),
                (r, l * 0.5 - b),
                (r - b, l * 0.5),
                (inner + b, l * 0.5),
                (inner, l * 0.5 - b),
                (inner, -l / 2 + b),
                (inner + b, -l / 2),
            ],
            color,
            rot,
            n,
            True,
            sweep,
            start,
        )

    def rod(self, a, b, r, color=white, m=B, r2=None, n=10, smooth=True):
        v = V(b) - V(a)
        if v.length < 1e-6:
            raise ValueError("Empty cylinder")
        self.turn(
            m,
            a,
            [(r, 0), (r2 if r2 is not None else r, v.length)],
            color,
            Z.rotation_difference(v.normalized()),
            n,
            smooth=smooth,
        )

    def ball(self, at, r, color=white, m=B, rot=None, n=12, k=7):
        vs = []
        fs = []
        uv = []
        for j in range(k + 1):
            t = pi * (j / k - 0.5)
            for i in range(n):
                w = tau * i / n
                vs.append((r[0] * cos(w) * cos(t), r[1] * sin(w) * cos(t), r[2] * sin(t)))
                uv.append((i / n, j / k))
                if j:
                    a = (j - 1) * n + i
                    b = (j - 1) * n + (i + 1) % n
                    if j == 1:
                        fs.append((a, b + n, a + n))
                    elif j == k:
                        fs.append((a, b, a + n))
                    else:
                        fs.append((a, b, b + n, a + n))
        self.part(m, vs, fs, color, uv, smooth=True, at=at, rot=rot)

    def tube(self, path, rad, color=white, m=B, n=7, shape=None):
        vs = []
        fs = []
        uv = []
        tones = []
        prev = None
        length = 0
        k = len(path)
        for j, p in enumerate(path):
            axis = (V(path[min(k - 1, j + 1)]) - V(path[max(j - 1, 0)])).normalized()
            u = prev if prev is not None else (Z if abs(axis.z) < 0.92 else X)
            v = axis.cross(u).normalized()
            u = v.cross(axis).normalized()
            prev = u
            if j:
                length += (V(p) - V(path[j - 1])).length
            for i in range(n):
                a = tau * i / n
                s = rad if isinstance(rad, (int, float)) else rad[j]
                q = (s, 1.0) if not shape else shape(j / (k - 1), a, s)
                vs.append(V(p) + q[0] * (u * cos(a) + v * sin(a)))
                uv.append((length / 2.391, i / n * 1.137))
                tones.append(q[1])
            if j:
                for i in range(n):
                    a = (j - 1) * n + i
                    b = (j - 1) * n + (i + 1) % n
                    fs.append((a, b, b + n, a + n))
        fs += [tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))]
        self.part(m, vs, fs, color, uv, tones, True)

    def bolt(self, p, r=0.024, m=B, rot=None):
        self.turn(m, p, [(r, -0.01), (r, 0.007), (r * 0.75, 0.013)], white, rot, 6, smooth=False)

    def finish(self):
        mesh = bpy.data.meshes.new(self.root.name + "Geometry")
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        for mat in self.slots:
            mesh.materials.append(materials[mat])
        mesh.polygons.foreach_set("material_index", self.inds)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        uv = mesh.uv_layers.new(name="Flow")
        for loop in mesh.loops:
            uv.data[loop.index].uv = self.tex[loop.vertex_index]
        col = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        for i, tone in enumerate(self.col):
            col.data[i].color = (*tone, 1.0)
        mesh.color_attributes.active_color = col
        obj = bpy.data.objects.new(self.root.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = self.root
        return self.root
