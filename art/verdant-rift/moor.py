"""Shingled basalt skerries, a hanging winter garden and the churchyard."""

from math import sin, cos, tau
from random import Random
from studio import Model, V, Q, X, Y, Z, UP, white, B, dims
from coast import Shore, Rock
from ornament import leaf, lantern
from keep import black, magic, ink, gloom, ash, stone, night, gilt

r = Random(131415)
dye = [0x4D6028, 0x264731, 0x387044, 0x486D37, 0x849535, 0x49302E]


def shore():
    h = Model("Crags")
    b = Shore(
        h, Rock([gloom, night, ink, 0x193B41, 0x3B3A41], [0x15313D, 0x131424, 0x1A2D31], dye), 735
    )
    for s in [-1, 1]:
        b.mound(s * 9.63, -1.922, 5.488, 5.781, 2.192, ring=31)
        b.mound(s * 8.614, 5.716, 4.71, 4.336, 2.148, ring=24)
        b.mound(s * 6.726, -7.341, 4.59, 3.587, 1.934, ring=24)
        b.mound(s * 4.433, 10.834, 3.419, 2.754, 1.529, ring=15)
    b.mound(0, -4.817, 6.753, 7.467, 1.123, ring=28)
    b.mound(0, 4.69, 8.757, 6.711, 1.682, ring=23)
    b.mound(0, 11.813, 5.573, 1.897, 1.114, ring=15)
    for i in range(7):
        a = V(dims["altars"][i])
        b.mound(a.x, a.z, 1.431, 1.413, 1.599, ring=6)
    b.gravel(
        [
            (14.386 * sin(i * 2.391), 12.036 * cos(i * 2.391), r.uniform(0.443, 1.051))
            for i in range(31)
        ],
        7,
    )
    h.finish()


def graves():
    h = Model("Silent")
    lamps = Model("Candles")
    for s in [-1, 1]:
        for j in range(9):
            u = 9.969 + r.random() * 2.921
            p = V((s * u, 1.478, -7.564 + 1.727 * j))
            q = Q(Y, r.uniform(-1, 1)) @ Q(Z, r.uniform(-0.237, 0.237))
            d = r.uniform(0.734, 1.53)
            for x, y, z, w, l, b in [
                (0, 0.231, 0, 0.941, 0.488, 0.61),
                (0, 1.31, 0, 0.669, 1.921, 0.314),
                (0, 2.176, 0, 0.724, 0.281, 0.364),
            ]:
                h.box(
                    p + q @ V((x, d * y, z)),
                    (w, d * l, b),
                    r.choice([ink, gloom, ash]),
                    stone,
                    0.058,
                    q,
                )
            h.ring(p + q @ V((0, 1.681 * d, 0.179)), 0.244, 0.194, 0.061, white, B, q, 8)
            h.rod(
                p + q @ V((0, 0.66 * d, 0.181)),
                p + q @ V((0, 1.98 * d, 0.181)),
                0.041,
                white,
                gilt,
                n=6,
            )
            if j % 2 == 0:
                lantern(lamps, p + q @ V((0, 2.27 * d + 0.312, 0)), 0.291, "Lantern")
        for j in range(4):
            p = V((s * (6.869 + j * 1.774), 1.1, -10.286 + j * 0.627))
            h.turn(
                stone,
                p,
                [
                    (0.531, -0.394),
                    (0.514, 0.37),
                    (0.327, 0.617),
                    (0.341, 1.047),
                    (0.564, 1.328),
                    (0.59, 1.604),
                ],
                ink,
                UP,
                8,
                smooth=False,
            )
            for i in range(5):
                angle = 2.4 * i
                a = p + V((0.261 * sin(angle), 1.601, 0.261 * cos(angle)))
                b = a + Y * r.uniform(0.23, 0.718)
                lamps.rod(a, b, 0.11, 0xC19B71, "Enamel", n=7)
                lamps.ball(b + Y * 0.1, (0.074, 0.182, 0.071), white, "Lantern", n=7, k=5)
    for i in range(14):
        x = r.uniform(0.743, 5.413) * (-1) ** i
        p = V((x, 3.439, r.uniform(-0.187, 3.157)))
        for j in range(4):
            a = p + V((0.259 * sin(j * 2.39), 0, 0.259 * cos(j * 2.39)))
            b = a + Y * r.uniform(0.376, 1.314)
            lamps.rod(a, b, 0.093, 0xCFA768, "Enamel", n=8)
            lamps.ball(b + Y * 0.113, (0.066, 0.163, 0.066), white, "Lantern", n=7, k=4)
    h.finish()
    lamps.finish()


def vines():
    h = Model("Ivy")
    for s in [-1, 1]:
        for k in range(7):
            x = s * (r.uniform(7.281, 9.97) if k > 2 else r.uniform(1.573, 5.139))
            z = r.choice([-0.964, -7.83, -3.386]) if k > 2 else -7.816
            height = r.uniform(5.37, 8.189)
            for j in range(4):
                l = r.uniform(1.23, 4.19)
                p = V((x + 0.171 * j, height - r.random() * 0.461, z))
                path = [
                    p + V((0.094 * cos(i * 1.361), -l * i / 17, 0.128 * sin(i * 1.051)))
                    for i in range(18)
                ]
                h.tube(path, 0.028, 0x414D2F, "OldBark", 4)
                for i, a in enumerate(path):
                    if i % 2:
                        continue
                    leaf(
                        h,
                        a,
                        ((-1) ** (i // 2) * 0.87, r.uniform(-1, -0.211), r.uniform(-1, 1)),
                        r.uniform(0.297, 0.561),
                        r.uniform(0.118, 0.184),
                        r.choice(dye),
                        curl=0.197,
                    )
    h.finish()
    h = Model("Thicket")
    for j in range(136):
        a = j * 2.417
        x = sin(a) * r.uniform(10.674, 14.127)
        z = cos(a) * r.uniform(9.113, 13.571)
        if abs(x) < 7.937 and z > 0:
            continue
        p = V((x, 1.307 - 0.411 * r.random(), z))
        for i in range(8):
            u = i * 2.411 + j
            d = V((cos(u), r.uniform(0.194, 1.742), sin(u)))
            leaf(h, p, d, r.uniform(0.858, 1.816), r.uniform(0.116, 0.376), r.choice(dye), curl=0.216)
        if j % 5 == 0:
            for i in range(6):
                a = p + V((r.uniform(-0.717, 0.717), 0.116, r.uniform(-0.714, 0.714)))
                q = Q(Z, r.uniform(-0.497, 0.497)) @ UP
                l = r.uniform(0.41, 1.396)
                h.turn(
                    black,
                    a,
                    [(0.146, 0), (0.188, l * 0.743), (0.011, l)],
                    [0x1D5052, 0x233844, 0x476557][i % 3],
                    q,
                    6,
                    smooth=False,
                )
                h.turn(
                    magic,
                    a + q @ Z * (l * 0.744),
                    [(0.164, -0.043), (0.172, 0.009), (0.015, 0.274 * l)],
                    white,
                    q,
                    6,
                    smooth=False,
                )
    h.finish()


def build():
    shore()
    graves()
    vines()
    heath()


def heath():
    # Luminous starwort roots among the fractured stone. The growing tips
    # are placed on the authored shelf with a downwards surface query.
    import bpy
    from mathutils.bvhtree import BVHTree
    from studio import AXES

    bpy.context.view_layer.update()
    m = bpy.data.objects["CragsSurface"].data
    bvh = BVHTree.FromPolygons(
        [v.co[:] for v in m.vertices], [f.vertices[:] for f in m.polygons], all_triangles=False
    )
    h = Model("Starwort")
    centers = [(x, z) for x, _, z in dims["altars"]]
    for i in range(876):
        u = r.uniform(-16.543, 16.542)
        v = r.uniform(-13.614, 16.783)
        if abs(u) < 8.543 and -11.617 < v < 10.74:
            continue
        if any((u - x) ** 2 + (v - z) ** 2 < 2.137 for x, z in centers):
            continue
        loc, n, *_ = bvh.ray_cast(V((u, -v, 12)), V((0, 0, -1)), 11.86)
        if loc is None or n.z < 0.126:
            continue
        a = AXES.transposed() @ loc
        l = r.uniform(0.237, 0.827)
        for j in range(7):
            q = j * 2.381
            d = V((cos(q), r.uniform(0.317, 1.811), sin(q)))
            leaf(
                h,
                a - Y * 0.063,
                d,
                l * r.uniform(0.631, 1.051),
                l * 0.168,
                r.choice([0x1C4346, 0x298162, 0x72A338, 0x4B743C, 0x335F68]),
                curl=0.164,
            )
        if r.random() < 0.547:
            for j in range(3):
                q = j * tau / 3
                b = a + V((0.214 * sin(q), l * r.uniform(0.68, 1.217), 0.233 * cos(q)))
                h.rod(a, b, 0.014, 0x3C623E, "Reeds", n=4)
                h.ball(
                    b,
                    (0.096, 0.141, 0.089),
                    r.choice([0xE07222, 0xCF5221, 0xBE4E72, 0xE1B52B]),
                    "Lacquer",
                    Q(Z, r.uniform(-0.77, 0.77)),
                    n=6,
                    k=4,
                )
                h.ball(b + Y * 0.127, (0.043, 0.052, 0.041), white, "Lantern", n=5, k=3)
    # Tall wind-swept dark cypress silhouettes on the exposed headlands.
    for s in [-1, 1]:
        for x, z, length in [
            (14.363, -1.641, 6.873),
            (13.13, 2.871, 4.896),
            (11.728, 8.967, 2.891),
            (9.66, -9.396, 4.796),
            (6.181, -10.354, 3.171),
        ]:
            p = V((x * s, 0.614, z))
            end = p + Y * length + s * 0.362 * X
            h.rod(p, end, 0.264, 0x36272D, "OldBark", 0.021, 7)
            for j in range(93):
                f = j / 93
                t = 2.381 * j
                a = p.lerp(end, f)
                b = V((cos(t), r.uniform(0.319, 0.69), sin(t)))
                l = (length * 0.16 + 0.426) * (1 - f) ** 0.681 * r.uniform(0.661, 1.143)
                shade = r.choice([0x193638, 0x29363B, 0x195444, 0x2B6952, 0x363447])
                h.tube(
                    [a, a + b * l * 0.473 + Y * 0.117, a + b * l + Y * (0.279 + 0.671 * f)],
                    [0.201 * l, 0.289 * l, 0.014],
                    shade,
                    "Reeds",
                    5,
                )
    h.finish()
