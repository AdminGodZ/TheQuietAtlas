"""Curled red fox. The head, tail, ears and shoulders have independent
attachment points. A voxel union removes the seams between muscle masses.
"""

import bmesh
import bpy
from math import pi, sin, cos, exp, tau
from mathutils import Quaternion as Q, Vector as V, Matrix as M
from studio import C, D, Model, X, Y, Z, bez, frame, rng, scale, tint, white

F = "Fur"
rust = 0xCD551D
amber = 0xED782D
chestnut = 0xA93810
cream = 0xFFE6BC
sable = 0x391C17
umber = 0x5E2519
soot = 0x25161A


def blend(a, b, f):
    return tuple(a + (b - a) * max(0, min(1, f)) for a, b in zip(tint(a), tint(b)))


def coat(fox):
    data = bpy.data.meshes.new("Muscle volumes")
    builder = bmesh.new()
    for p, r in [
        ((-0.265, 0.276, -0.143), (0.247, 0.279, 0.239)),
        ((-0.287, 0.347, -0.063), (0.211, 0.202, 0.234)),
        ((-0.129, 0.322, -0.177), (0.307, 0.241, 0.237)),
        ((0.014, 0.288, -0.199), (0.383, 0.272, 0.279)),
        ((0.222, 0.264, -0.116), (0.325, 0.257, 0.301)),
        ((0.303, 0.225, 0.024), (0.267, 0.219, 0.278)),
        ((0.251, 0.122, 0.163), (0.249, 0.119, 0.142)),
        ((-0.217, 0.172, 0.041), (0.231, 0.163, 0.189)),
    ]:
        mat = M.Translation(p) @ M.Diagonal(V((*r, 1)))
        bmesh.ops.create_uvsphere(builder, u_segments=24, v_segments=16, radius=1, matrix=mat)
    builder.to_mesh(data)
    builder.free()
    tmp = bpy.data.objects.new("Shoulder study", data)
    bpy.context.collection.objects.link(tmp)
    bpy.context.view_layer.objects.active = tmp
    tmp.select_set(True)
    data.remesh_voxel_size = 0.018
    bpy.ops.object.voxel_remesh()
    bm = bmesh.new()
    bm.from_mesh(tmp.data)
    for i in range(4):
        bmesh.ops.smooth_vert(
            bm, verts=list(bm.verts), factor=0.674, use_axis_x=True, use_axis_y=True, use_axis_z=True
        )
    bm.verts.index_update()
    vs = [tuple(v.co) for v in bm.verts]
    fs = [tuple(v.index for v in polygon.verts) for polygon in bm.faces]
    mesh = Model("Flank", parent=fox)

    def hue(x, y, z):
        n = 0.03 * sin(57 * x + 13 * y) + 0.026 * cos(61 * z - 15 * y)
        colour = blend(chestnut, amber, 0.39 + 0.49 * y + 0.22 * sin(5 * x - 7 * z) + n)
        colour = blend(colour, cream, 11 * (z - 0.023 - 0.96 * (x + 0.229) - 0.3 * (y - 0.08) + n))
        colour = blend(colour, sable, 1.19 * (0.34 - y) + 0.1 * cos(x * 7 + 9 * z))
        return scale(colour, 0.79 + 0.411 * y + 0.121 * rng.random())

    mesh.part(F, vs, fs, colors=[hue(*p) for p in vs], smooth=True)
    mesh.finish()
    bm.free()
    bpy.data.objects.remove(tmp, do_unlink=True)


def brush(fox):
    h = Model("Brush", [0.387, 0.183, -0.172], parent=fox)
    knots = [
        (0.359, 0.218, -0.239),
        (0.524, 0.168, -0.182),
        (0.601, 0.154, 0.043),
        (0.519, 0.163, 0.264),
        (0.342, 0.165, 0.409),
        (0.115, 0.149, 0.491),
        (-0.108, 0.121, 0.527),
        (-0.302, 0.101, 0.549),
        (-0.482, 0.058, 0.531),
    ]
    vs = []
    faces = []
    shades = []
    k = 24
    n = 72
    path = []
    for i in range(n + 1):
        j = min(int(i / 9), 7)
        t = i / 9 - j
        a, b, c, d = [V(knots[min(8, max(0, j + s))]) for s in [-1, 0, 1, 2]]
        path.append(bez(b, b + (c - a) * 0.162, c - (d - b) * 0.162, c, t))
    for j, center in enumerate(path):
        direction = (path[min(n, j + 1)] - path[max(0, j - 1)]).normalized()
        lateral = direction.cross(Y).normalized()
        up = lateral.cross(direction).normalized()
        t = j / n
        radius = 0.007 + (0.099 + 0.081 * sin(2.981 * t)) * (1 - t**5) ** 0.721
        for i in range(k):
            a = i * tau / k
            w = radius * (1 + 0.033 * sin(7 * a + 5 * t))
            p = center + lateral * (w * cos(a)) + up * (w * 0.849 * sin(a))
            p.y = max(0.018, p.y)
            vs.append(p - V((0.387, 0.183, -0.172)))
            shade = blend(rust, amber, 0.3 + 0.47 * sin(a) + 0.096 * rng.random())
            shade = blend(shade, sable, 0.367 + 0.265 * cos(3 * t) - 0.486 * sin(a))
            shade = blend(shade, cream, 20 * (t - 0.665 + 0.024 * cos(a * 7) + 0.043 * rng.random()))
            shades.append(scale(shade, 0.684 + 0.162 * sin(a) + 0.183 * rng.random()))
            if j:
                q = j * k + i
                r = j * k + (i + 1) % k
                faces.append((q - k, r - k, r, q))
    # Lateral cross up points against the tangent.
    h.part(F, vs, [tuple(reversed(f)) for f in faces], colors=shades, smooth=True)
    h.finish()


def face(fox):
    # The muzzle and forehead share one continuous loft. Positive Z points
    # towards the nose. Closely spaced sections soften the cheek transition.
    skull = Model("Mask", [-0.261, 0.328, 0.082], Q(Y, -0.139) @ Q(X, 0.196), fox)
    stations = [
        (-0.231, 0.042, 0.009, 0.011),
        (-0.204, 0.052, 0.118, 0.128),
        (-0.136, 0.058, 0.191, 0.182),
        (-0.057, 0.053, 0.226, 0.206),
        (0.014, 0.039, 0.241, 0.211),
        (0.084, 0.013, 0.228, 0.188),
        (0.142, -0.012, 0.188, 0.155),
        (0.185, -0.036, 0.135, 0.122),
        (0.219, -0.052, 0.104, 0.091),
        (0.264, -0.069, 0.09, 0.068),
        (0.316, -0.082, 0.073, 0.053),
        (0.357, -0.084, 0.047, 0.036),
        (0.371, -0.079, 0.009, 0.012),
    ]

    def point(row, a):
        z, base, w, h = row
        f = max(0, 1 - abs(z - 0.061) / 0.16)
        x = w * cos(a) * (1 + 0.111 * f * exp(-((sin(a) + 0.29) ** 2) / 0.108))
        y = base + h * sin(a)
        return V((x, y, z))

    vs = []
    fs = []
    col = []
    count = 54
    for j, row in enumerate(stations):
        for i in range(count):
            a = tau * i / count
            p = point(row, a)
            vs.append(p)
            x, y, z = p
            mid = blend(amber, rust, 0.241 + 0.472 * sin(a) + 0.176 * sin(9 * z))
            cheek = 0.067 * exp(-(((z - 0.112) / 0.114) ** 2))
            line = -0.072 + cheek - 0.146 * z + 0.012 * cos(53 * x) + rng.random() * 0.011
            mid = blend(mid, cream, (line - y) * 48 + 0.623)
            mid = blend(
                mid,
                umber,
                exp(
                    -(((abs(x) - 0.11) / 0.04) ** 2)
                    - ((z - 0.186) / 0.102) ** 2
                    - ((y - 0.006) / 0.059) ** 2
                ),
            )
            col.append(scale(mid, 0.842 + 0.133 * sin(a) + 0.156 * rng.random()))
            if j:
                l = j * count + i
                d = j * count + (i + 1) % count
                fs.append((l - count, d - count, d, l))
    skull.part(F, vs, fs, colors=col, smooth=True)
    skull.ball((0, -0.135, 0.269), (0.067, 0.027, 0.074), 0xDFB07C, F, n=18, k=9)
    skull.ball((0, -0.071, 0.359), (0.057, 0.038, 0.036), white, "Onyx", n=28, k=14)
    skull.ball((0, -0.092, 0.365), (0.033, 0.024, 0.021), white, "Onyx")
    for s in [-1, 1]:
        skull.ball((s * 0.025, -0.073, 0.387), (0.019, 0.01, 0.007), 0x0A0A09, D, Q(Z, s * 0.38))
        skull.tube(
            [
                (s * 0.023, -0.105, 0.368),
                (s * 0.062, -0.118, 0.313),
                (s * 0.084, -0.106, 0.267),
                (s * 0.095, -0.083, 0.217),
            ],
            [0.003, 0.0045, 0.004, 0.001],
            soot,
            F,
        )
        for j in range(9):
            x = s * (0.065 + 0.024 * rng.random())
            y = -0.077 + 0.031 * rng.random()
            z = 0.273 + rng.random() * 0.041
            skull.ball([x, y, z], [0.004, 0.004, 0.004], sable, F, n=6, k=4)
            end = V(
                (
                    s * (0.178 + rng.random() * 0.121),
                    -0.128 + 0.085 * rng.random(),
                    0.32 + rng.random() * 0.099,
                )
            )
            path = [
                bez(
                    [x, y, z],
                    [x + s * 0.046, y + 0.045, z + 0.028],
                    end + V((0, 0.039, 0)),
                    end,
                    i / 7,
                )
                for i in range(8)
            ]
            skull.tube(path, [0.00118 * (1 - 0.83 * i / 7) for i in range(8)], ivoryWhisker, F, 4)
        # The eye sockets are tied to head-space landmarks. Lids follow
        # the corneal curvature when the player approaches the roof.
        eye = Model(
            "Eye" + ("L" if s < 0 else "R"),
            [s * 0.119, 0.032, 0.144],
            Q(Y, s * 0.622) @ Q(X, -0.351) @ Q(Z, s * 0.143),
            skull.root,
        )
        eye.ball([0, 0, 0.014], [0.062, 0.042, 0.024], 0x2C1612, F, n=21, k=10)
        eye.ball([0, 0.002, 0.017], [0.047, 0.035, 0.024], 0x9D4D17, C, n=21, k=10)
        eye.ball([0, 0, 0.027], [0.024, 0.028, 0.016], white, "Onyx", n=32, k=17)
        eye.ball([-0.009, 0.012, 0.04], [0.0057, 0.006, 0.0028], 0xFFF1CC, C, n=12, k=7)
        eye.finish()
        for j in range(6):
            a = j / 5
            skull.ball(
                [s * (0.104 + 0.063 * a), 0.089 + 0.015 * sin(a * pi), 0.143 - 0.038 * a],
                [0.022, 0.012, 0.014],
                0xFFC98C,
                F,
                Q(Z, s * 0.141),
            )
        ear = Model(
            "Ear" + ("L" if s < 0 else "R"),
            (s * 0.155, 0.178, -0.055),
            Q(Z, -s * 0.342) @ Q(X, -0.164),
            skull.root,
        )
        pts = []
        tints = []
        polys = []
        for j in range(19):
            f = j / 18
            for i in range(23):
                a = 2 * i / 22 - 1
                x = 0.119 * a * (1 - f**1.391) + s * 0.037 * f
                y = 0.299 * f - 0.062
                z = (0.026 + 0.079 * abs(a) ** 1.8) * (1 - f**1.633) - 0.043 * f + 0.014 * sin(f * pi)
                pts.append((x, y, z))
                tip = max(abs(a), f)
                c = blend(0x5C3027, 0xC56C46, 0.25 + 0.27 * cos(6 * a) + 0.318 * f)
                c = blend(c, ivoryWhisker, (abs(a) - 0.398) * 3.119)
                c = blend(c, soot, (tip - 0.804) * 7)
                tints.append(c)
                if j * i:
                    n = j * 23 + i
                    polys.append((n - 24, n - 23, n, n - 1))
        ear.part(F, pts, polys, colors=tints, smooth=True)
        outer = []
        for x, y, z in pts:
            f = max(0, min(1, (y + 0.062) / 0.299))
            a = (x - s * 0.037 * f) / max(0.0001, 0.119 * (1 - f**1.391))
            outer.append((x, y, z - 0.092 * (1 - a * a) * (1 - f) - 0.007))
        ear.part(
            F,
            outer,
            [tuple(reversed(a)) for a in polys],
            colors=[blend(0x78280E, soot, (y + 0.061) * 6.312) for x, y, z in outer],
            smooth=True,
        )
        for a in [-1, 1]:
            path = [pts[i * 23 + (0 if a < 0 else 22)] for i in range(19)]
            ear.tube(path, [0.014 - 0.01 * i / 18 for i in range(19)], sable, F, 6)
        ear.finish()
    skull.finish()


ivoryWhisker = 0xFFE3AE


def build():
    # The slope is tangent to the tile at the centre of the sleeping hollow.
    root = frame("Fox", [1.983, 3.563, 1.368], Q(X, 0.449) @ Q(Y, 0.105))
    coat(root)
    brush(root)
    face(root)
    paws = Model("Paws", parent=root)
    for s in [-1, 1]:
        x = -0.279 + s * 0.104
        paws.ball([x, 0.083, 0.221], [0.081, 0.064, 0.169], 0x40231E, F, Q(X, 0.163), n=18, k=10)
        for j in range(4):
            a = x + (j - 1.5) * 0.034
            paws.ball(
                [a, 0.057, 0.339 - 0.017 * abs(j - 1.5)],
                [0.025, 0.034, 0.059],
                0x592D21,
                F,
                n=10,
                k=6,
            )
    paws.finish()
