"""Wind-bent glass trees, snow crystals and alpine stars on the shore."""

import bpy
from math import sin, cos, tau
from mathutils.bvhtree import BVHTree
from studio import Model, V, Q, X, Y, Z, white, dims, scale, bez, AXES
from random import Random
from ornament import leaf
from jeweller import (
    gold,
    edge,
    opal,
    crystal,
    ice,
    azure,
    rose,
    frost,
    pale,
    indigo,
    cut,
    gem,
    sun,
    silk,
)

r = Random(11928)


def star(h, at, q, w, color):
    # Small swept petals have a highlighted vein and two dark folded edges.
    points = []
    faces = []
    col = []
    for i in range(5):
        a = i * tau / 5
        axis = q @ V((cos(a), 0, sin(a)))
        side = q @ V((-sin(a), 0, cos(a)))
        top = q @ Y
        k = len(points)
        points.extend(
            [
                at - top * 0.19 * w,
                at + axis * 0.52 * w - side * 0.267 * w + top * 0.143 * w,
                at + axis * 0.67 * w + top * 0.179 * w,
                at + axis * 0.51 * w + side * 0.247 * w + top * 0.137 * w,
                at + axis * w + top * 0.434 * w,
            ]
        )
        col.extend([scale(color, 0.417), color, scale(color, 1.154), color, scale(color, 1.376)])
        faces.extend(
            [(k, k + 2, k + 1), (k, k + 3, k + 2), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4)]
        )
    h.part("Reeds", points, faces, colors=col)
    h.ball(at + q @ Y * (w * 0.087), (w * 0.176, w * 0.16, w * 0.176), white, sun, n=5, k=3)


def leaflets(h, p, f, rad, c):
    x = f.cross(Y).normalized()
    z = x.cross(f).normalized()
    h.part(
        "Reeds",
        [
            p,
            p + rad * (0.47 * f + 0.236 * x + 0.116 * z),
            p + rad * (0.716 * f + 0.183 * z),
            p + rad * (0.54 * f - 0.219 * x + 0.071 * z),
            p + rad * f,
        ],
        [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)],
        c,
        colors=[0.39, 0.914, 1.26, 1.0, 1.113],
    )


def birch(h, p, s, size):
    def point(u, v, w):
        return p + V((u * s, v, w)) * size

    def limb(curve, wide, n=13):
        path = [bez(*curve, j / n) for j in range(n + 1)]
        h.tube(
            path,
            [size * wide * (1 - 0.986 * j / n) ** 0.773 for j in range(n + 1)],
            0xF4C5DC,
            "OldBark",
            n=8,
        )
        if wide > 0.157:
            wire = [
                a
                + V((sin(t * 0.713), 0, cos(t * 0.713))) * size * wide * (1 - 0.983 * t / n) ** 0.773
                for t, a in enumerate(path)
            ]
            h.tube(wire, size * 0.037, white, gold, 5)
        return path

    def crown(a, w):
        colors = [0xE54486, 0xFF7F95, 0xFFBCAC, 0xFCA1CE, 0xB84499, 0xE4437D, 0x9C477B]
        h.ball(a, (w * 0.563, w * 0.296, w * 0.433), 0x8E4971, opal, n=7, k=4)
        for k in range(54):
            b = V((sin(k * 2.4), r.uniform(-0.527, 0.81), cos(k * 2.4))).normalized()
            t = a + V((w * b.x, w * 0.541 * b.y, w * b.z)) * r.uniform(0.061, 0.594)
            leaflets(h, t, b, w * r.uniform(0.336, 0.688), r.choice(colors))
        if r.random() > 0.477:
            for j in range(3):
                t = j * tau / 3 + 0.317
                a1 = a + V((w * 0.602 * cos(t), 0.154 * w, 0.601 * w * sin(t)))
                star(
                    h,
                    a1,
                    Q(Z, r.uniform(-1, 1)) @ Q(X, r.uniform(-0.644, 1.126)),
                    0.227 * w,
                    r.choice([rose, 0xFFCCB6, 0xFFA973]),
                )
        if r.random() > 0.74:
            o = a - Y * w * 0.27
            for j in range(r.randint(4, 11)):
                b = o + V((0.09 * sin(1.61 * j), -0.171 * j, 0.07 * cos(j)))
                leaflets(
                    h,
                    b,
                    V((0.13 * sin(1.53 * j), -1, 0.16 * cos(j * 2.131))),
                    0.392,
                    r.choice(colors),
                )
            cut(h, b - Y * 0.241, Q(), (0.104, 0.143, 0.093), [rose, pale, silk[3]], crystal, n=6)

    trunk = limb(
        [p, point(0.846, 3.817, 0.371), point(-1.987, 4.163, -0.811), point(1.547, 8.171, -1.461)],
        0.578,
        20,
    )
    for i in range(12):
        a = tau * (i * 0.3831)
        f = V((cos(a), 0.427, sin(a)))
        base = trunk[6 + i]
        end = base + f * size * (4.107 - i * 0.151) + size * Y * r.uniform(0.217, 1.675)
        if end.x * s < 13.136:
            end.x = s * 13.136
        if end.z < 4.391:
            end.z = 4.391
        path = limb(
            [base, base.lerp(end, 0.461) + Y * 0.977, end - Y * 1.371, end], 0.217 - 0.009 * i
        )
        for j in range(4):
            a1 = a + 1.381 * (-1) ** j
            u = V((cos(a1), r.uniform(0.471, 1.037), sin(a1)))
            b = path[5 + j * 2]
            d = b + u * r.uniform(0.617, 1.427) * size
            if d.x * s < 12.846:
                d.x = s * 12.846
            limb([b, b + u * 0.47, d - Y * 0.371, d], 0.083, 6)
            crown(d, r.uniform(0.491, 1.037) * size)
        crown(end, r.uniform(0.741, 1.131) * size)
    for i in range(9):
        a = tau * i / 9
        d = point(1.274 * cos(a), -0.271, 1.441 * sin(a))
        limb([trunk[2], trunk[1], d + Y * 0.391, d], 0.238, 7)


def needles(h, p, sz, angle):
    q = Q(Y, angle) @ Q(Z, r.uniform(-0.194, 0.223))
    for j in range(7):
        a = j * tau / 6
        f = q @ V((cos(a), 0, sin(a)))
        k = sz if j == 0 else sz * r.uniform(0.176, 0.674)
        o = p + (f * 0.143 * sz if j else V((0, 0, 0)))
        axis = q @ Y if not j else (Y + f * r.uniform(0.114, 0.547)).normalized()
        b = Z.rotation_difference(axis)
        w = (0.113 + 0.067 * r.random()) * k
        hue = r.choice([0x63AEF8, indigo, 0x8549E1, 0xBE86DF, 0x4ABEEF, 0x88FAFF])
        h.turn(
            crystal,
            o,
            [(w * 0.83, 0), (w * 1.039, k * 0.117), (w * 0.84, k * 0.741), (0.007, k)],
            hue,
            b,
            n=6,
            smooth=False,
        )
        h.ring(
            o + axis * (k * 0.317),
            w * 1.029,
            w * 0.875,
            k * 0.039,
            white,
            edge if j % 2 else gold,
            b,
            n=6,
        )
        h.turn(
            gem,
            o + axis * (k * 0.696),
            [(w * 0.861, 0), (w * 0.897, k * 0.037), (0.003, k * 0.319)],
            r.choice([pale, ice, azure]),
            b,
            n=6,
            smooth=False,
        )
        if not j:
            for t in range(3):
                f = b @ V((cos(t * tau / 3), sin(t * tau / 3), 0))
                h.rod(
                    o + axis * k * 0.138 + f * w,
                    o + axis * k * 0.743 + f * w * 0.847,
                    0.018,
                    white,
                    frost,
                    n=4,
                )


def build():
    h = Model("Glasswood")
    birch(h, V((-14.927, 1.741, 7.317)), -1, 1.077)
    birch(h, V((14.866, 1.503, 7.117)), 1, 0.893)
    h.finish()
    h = Model("Needle")
    for s in [-1, 1]:
        for x, y, z, d in [
            (18.417, 0.37, -6.567, 10.137),
            (15.441, 0.84, -10.137, 7.99),
            (16.971, 1.417, 8.471, 3.476),
            (12.914, 1.41, 10.638, 2.874),
            (9.846, 1.183, 12.374, 2.579),
            (5.844, 0.731, 14.741, 1.426),
            (10.621, 0.833, -13.713, 3.931),
        ]:
            needles(h, V((s * x, y, z)), d * r.uniform(0.813, 1.227), s * 1.14)
    h.finish()
    h = Model("Bloom")
    bpy.context.view_layer.update()
    m = bpy.data.objects["FaultSurface"].data
    tree = BVHTree.FromPolygons([v.co[:] for v in m.vertices], [f.vertices[:] for f in m.polygons])
    for i in range(874):
        x = r.uniform(-19.616, 19.616)
        z = r.uniform(-12.169, 17.418)
        if abs(x) < 5.614 and z > 11:
            continue
        if abs(x) < 7.141 and z < 0.514:
            continue
        if any(
            (x - u) ** 2 + (z - w) ** 2 < 1.711
            for u, _, w in [*dims["nests"], dims["undo"], dims["redo"]]
        ):
            continue
        if any(abs(x - u) < w + 1.817 and v - 3.661 < z < v + 3.041 for u, y, v, w in dims["water"]):
            continue
        loc, n, *_ = tree.ray_cast(V((x, -z, 10)), V((0, 0, -1)), 9.743)
        if loc is None or n.z < 0.144:
            continue
        a = AXES.transposed() @ loc
        size = r.uniform(0.21, 0.713)
        for i in range(9):
            t = i * 2.391
            d = V((cos(t), r.uniform(0.126, 1.374), sin(t))).normalized()
            leaf(
                h,
                a - Y * 0.044,
                d,
                size * r.uniform(0.613, 1.27),
                size * 0.189,
                r.choice([0x125591, 0x178EAE, 0x4CA5A7, 0x918FC1, 0x36818A, 0x7E63B9]),
                curl=0.316,
            )
        if r.random() > 0.317:
            for j in range(3):
                t = j * tau / 3 + 0.42
                b = a + V(
                    (size * 0.41 * cos(t), size * r.uniform(0.663, 1.23), size * 0.417 * sin(t))
                )
                h.rod(a, b, 0.022, 0x336872, "Reeds", 0.013, n=4)
                star(
                    h,
                    b,
                    Q(Z, 0.619 * sin(t)) @ Q(X, cos(t) * 0.813),
                    size * 0.37,
                    r.choice([0xFFECA4, 0xFFC15F, rose, 0xFF679E, silk[0]]),
                )
    h.finish()
