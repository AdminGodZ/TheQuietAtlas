"""The plants of a dry island: dragon trees, desert roses, aloes and grass.

The alpha channel of a colour says how far the wind moves that corner.
"""

from math import cos, sin, sqrt, tau
from random import Random

import numpy as np
from studio import Model, Q, V, X, Y, Z, bez, scale
from wild import blend

leafy = "Leaf"


class Sheaf:
    """Blades and petals by the thousand, with their sway in the alpha."""

    def __init__(self, name, at=(0, 0, 0)):
        self.name, self.at = name, at
        self.p, self.f, self.c, self.m, self.slots = [], [], [], [], []

    def add(self, mat, points, faces, colours):
        base = len(self.p)
        if mat not in self.slots:
            self.slots.append(mat)
        k = self.slots.index(mat)
        self.p.extend(tuple(q) for q in points)
        self.c.extend(colours)
        self.f.extend(tuple(base + i for i in f) for f in faces)
        self.m.extend([k] * len(faces))

    def finish(self, smooth=True):
        import bpy
        from studio import frame, materials

        root = frame(self.name, self.at)
        mesh = bpy.data.meshes.new(self.name + "Geometry")
        mesh.from_pydata([(x, -z, y) for x, y, z in self.p], [], self.f)
        for m in self.slots:
            mesh.materials.append(materials[m])
        mesh.polygons.foreach_set("material_index", self.m)
        mesh.polygons.foreach_set("use_smooth", [smooth] * len(self.f))
        tint = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
        tint.data.foreach_set("color", np.clip(np.array(self.c, dtype=np.float32), 0, 1).ravel())
        mesh.color_attributes.active_color = tint
        mesh.update()
        obj = bpy.data.objects.new(self.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        return root


def tone(c, k=1.0, sway=0.0):
    return (*scale(c, k), sway)


def blade(s, a, way, bend, length, width, colours, sway=1.0, mat=leafy, across=None):
    """A stiff leaf: broad at the foot, folded a little, drawn to a point."""
    way = V(way).normalized()
    side = (across or way.cross(Y if abs(way.y) < 0.95 else X)).normalized()
    b = V(a) + way * length * 0.5 + V(bend) * 0.3
    c = V(a) + way * length + V(bend)
    root, middle, tip = colours
    s.add(
        mat,
        [V(a) - side * width * 0.4, V(a) + side * width * 0.4, b - side * width * 0.5, b + side * width * 0.5, c],
        [(0, 1, 3), (0, 3, 2), (2, 3, 4)],
        [(*root, 0.0), (*root, 0.0), (*middle, 0.45 * sway), (*middle, 0.45 * sway), (*tip, sway)],
    )


def dragon(name, seed, height, spread, lean, tips=118):
    """A dragon tree. It forks in two again and again and ends in an umbrella."""
    r = Random(seed)
    h = Model(name)
    top = V((lean * 0.42, height, 0.08 * sin(seed)))
    trunk = [bez((0, -0.45, 0), (0.02, height * 0.3, 0), (lean * 0.12, height * 0.68, 0), top, i / 22) for i in range(23)]
    girth = 0.1 + 0.05 * height + 0.02 * spread
    knots = [r.uniform(0, tau) for _ in range(4)]

    def bark(t, a, k):
        ring = 0.022 * sin(t * 61 + 0.8 * sin(a * 2)) + 0.03 * sin(3 * a + knots[0] + 4 * t) + 0.02 * sin(5 * a + knots[1])
        flare = 0.62 * (1 - min(1, t * 4.2)) ** 2 * (1 + 0.32 * cos(4 * a + knots[2]))
        c = 0.78 + 7 * ring + 0.2 * sin(a + knots[3])
        return k * (1 + ring + flare), scale(0xFFFFFF, max(0.4, min(1.15, c)))

    h.tube(trunk, [girth * (1 - 0.2 * i / 22) for i in range(23)], 0xA59A8C, "Bark", 20, bark)

    # Every tip is a place on the umbrella. Neighbours share a branch.
    points = []
    for k in range(tips):
        f = sqrt((k + 0.5) / tips)
        a = k * 2.399963 + r.uniform(-0.2, 0.2)
        q = spread * f * r.uniform(0.95, 1.05)
        y = height + spread * (0.6 - 0.27 * f**2.6) - 0.1 * q * cos(a) + r.uniform(-0.04, 0.04)
        points.append(V((top.x + lean * 0.5 + q * cos(a), y, top.z + q * sin(a) * 0.93)))
    crown = V((top.x + lean * 0.5, height + spread * 0.12, top.z))

    def fork(group, start, way, depth, k):
        middle = V((0, 0, 0))
        for i in group:
            middle += points[i]
        middle /= len(group)
        thick = girth * 0.86 * (len(group) / tips) ** 0.43 + 0.006
        if len(group) == 1:
            end = points[group[0]]
        else:
            share = (0.3, 0.36, 0.4, 0.44, 0.48, 0.52, 0.56, 0.6, 0.6)[min(depth, 8)]
            end = start.lerp(middle, share) + V((r.uniform(-1, 1), r.uniform(-0.6, 0.4), r.uniform(-1, 1))) * 0.02
        l = (end - start).length
        out = (middle - end).normalized() if len(group) > 1 else Y
        path = [bez(start, start + way * l * 0.36, end - (out * 0.5 + (end - start).normalized() * 0.5) * l * 0.3, end, i / 4) for i in range(5)]
        n = max(5, min(10, 5 + len(group) // 12))
        h.tube(path, [k, thick * 1.02, thick * 0.94, thick * 0.96, thick * 1.12], 0xA89D90, "Bark", n)
        if len(group) == 1:
            return
        q = np.array([[*points[i]] for i in group])
        q = q - q.mean(axis=0)
        axis = np.linalg.svd(q, full_matrices=False)[2][0]
        order = [group[i] for i in np.argsort(q @ axis)]
        half = len(order) // 2 + (r.random() < 0.5 and len(order) > 4)
        for part in (order[:half], order[half:]):
            fork(part, end, (end - path[-2]).normalized(), depth + 1, thick * 0.96)

    quarter = sorted(range(tips), key=lambda i: np.arctan2(points[i].z - top.z, points[i].x - top.x - lean * 0.5))
    third = tips // 3
    for part in (quarter[:third], quarter[third : 2 * third], quarter[2 * third :]):
        fork(part, top - Y * 0.05, (Y * 1.2 + V((lean * 0.3, 0, 0))).normalized(), 0, girth * 0.62)

    # Dragon's blood runs from old cuts and dries in beads.
    for k in range(5):
        a = r.uniform(-0.9, 2.2)
        i = r.randint(9, 17)
        c, k2 = trunk[i], girth * (1 - 0.2 * i / 22)
        out = V((sin(a), 0, cos(a)))
        h.ball(c + out * k2 * 0.98, (0.035, 0.012, 0.012), 0x7A0F12, "Resin", Q(Y, a), 10, 6)
        n = r.randint(3, 6)
        line = [trunk[i - j] + out * girth * (1 - 0.2 * (i - j) / 22) * 1.045 + V((0.01 * sin(j * 2 + k), 0, 0)) for j in range(n)]
        h.tube(line, [0.013 - 0.0012 * j for j in range(n)], 0x9C1418, "Resin", 6)
        h.ball(line[-1] - Y * 0.012, (0.018, 0.026, 0.017), 0xB3181C, "Resin", None, 10, 7)
    h.finish()

    s = Sheaf(name + "Crown", crown)
    dark, fresh, worn = 0x24503A, 0x7FA65C, 0x9A8A4C
    for i, p in enumerate(points):
        out = V((p.x - crown.x, 0, p.z - crown.z)) / spread
        axis = (Y + out * 0.75).normalized()
        u = axis.cross(Z if abs(axis.z) < 0.9 else X).normalized()
        v = axis.cross(u)
        for k in range(27):
            f = (k + 0.5) / 27
            tilt = 0.16 + 1.5 * f**0.8
            a = k * 2.399963 + i
            way = axis * cos(tilt) + (u * cos(a) + v * sin(a)) * sin(tilt)
            l = r.uniform(0.34, 0.47) * (0.82 + 0.3 * f)
            old = f > 0.93 and r.random() < 0.4
            shade = r.uniform(0.8, 1.2) * (1.1 - 0.35 * f)
            c = worn if old else blend(dark, fresh, 0.16 + 0.3 * r.random() * (1 - f))
            blade(s, p - crown, way, (0.05, -0.05 * f, 0), l, 0.046, (scale(0x9FA877, 0.7 * shade), scale(c, shade), scale(blend(c, 0xC9D68A, 0.3), shade)))
    # Ripe berries stand above the leaves in some of the rosettes.
    for i in r.sample(range(tips), 9):
        p = points[i] - crown
        for k in range(9):
            q = p + V((r.uniform(-0.09, 0.09), r.uniform(0.13, 0.27), r.uniform(-0.09, 0.09)))
            pip(s, q, r.uniform(0.02, 0.03), r.choice([0xC92A1C, 0xD8441F, 0xA81C18]), "Petal", 0.6)
    s.finish()


def pip(s, at, r, colour, mat="Petal", sway=0.0, tall=1.0):
    """A small round thing: berry, bud or pebble-sized fruit."""
    p = [V(at) + V(k) * r for k in ((0, tall, 0), (1, 0, 0), (0, 0, 1), (-1, 0, 0), (0, 0, -1), (0, -tall, 0))]
    faces = [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)]
    s.add(mat, p, faces, [tone(colour, k, sway) for k in (1.25, 1, 1, 0.9, 0.85, 0.6)])


def petals(s, at, axis, count, length, width, inner, outer, cup=0.35, turn=0.0, sway=0.7, tipped=None):
    """An open flower. Each petal is a folded kite with a paler throat."""
    axis = V(axis).normalized()
    u = axis.cross(Z if abs(axis.z) < 0.9 else X).normalized()
    v = axis.cross(u)
    for k in range(count):
        a = tau * k / count + turn
        out = u * cos(a) + v * sin(a)
        side = axis.cross(out)
        b = V(at) + out * length * 0.55 + axis * length * cup * 0.62
        t = V(at) + out * length + axis * length * cup * (0.75 if tipped is None else tipped)
        s.add(
            "Petal",
            [V(at) + out * length * 0.06, b - side * width, b + side * width, t, b + axis * length * 0.05],
            [(0, 4, 1), (0, 2, 4), (1, 4, 3), (4, 2, 3)],
            [tone(inner, 1, sway), tone(outer, 0.94, sway), tone(outer, 1.06, sway), tone(outer, 1.12, sway), tone(blend(inner, outer, 0.7), 1, sway)],
        )


def rose(h, s, at, size, seed, lean=(0.2, 0, 0.1)):
    """A desert rose: a swollen bottle that keeps its water, and pink trumpets."""
    r = Random(seed)
    at, lean = V(at), V(lean) * size
    neck = at + V((0, size * 0.62, 0)) + lean * 0.6
    line = [bez(at - Y * size * 0.2, at + Y * size * 0.12, neck - Y * size * 0.24 - lean * 0.1, neck, i / 28) for i in range(29)]
    rings = [0.3, 0.33, 0.37, 0.395, 0.4, 0.385, 0.36, 0.325, 0.285, 0.245, 0.21, 0.18, 0.16, 0.148, 0.14]
    full = [(rings[i // 2] + rings[(i + 1) // 2]) / 2 for i in range(29)]
    j0, j1 = r.uniform(0, 6), r.uniform(0, 6)

    def skin(t, a, k):
        f = 0.07 * sin(2 * a + j0) + 0.045 * sin(5 * a + j1 + 3 * t)
        # The skin has folded wherever the bottle once held more water.
        fold = abs(sin(27 * t + 1.9 * sin(2 * a + j1) + 1.1 * sin(3 * a + j0))) ** 9 * (0.5 + 0.5 * sin(3 * a + 9 * t + j0))
        return k * (1 + f - 0.018 * fold), scale(0xFFFFFF, (0.8 + 1.4 * f + 0.22 * t) * (1 - 0.2 * fold))

    h.tube(line, [k * size for k in full], 0xBBA596, "Bark", 28, skin)
    limbs = r.randint(5, 7)
    for k in range(limbs):
        a = tau * k / limbs + r.uniform(-0.3, 0.3)
        out = V((cos(a), 0, sin(a)))
        l = size * r.uniform(0.42, 0.66)
        end = neck + out * l * r.uniform(0.62, 0.9) + Y * l * r.uniform(0.5, 1.0) + lean * 0.5
        path = [bez(neck - Y * 0.06 * size, neck + out * l * 0.42 + Y * 0.02 * size, end - Y * l * 0.36, end, i / 6) for i in range(7)]
        h.tube(path, [size * (0.085 - 0.0085 * i) for i in range(7)], 0xB8A79A, "Bark", 12)
        ends = [end]
        if r.random() < 0.75:
            e2 = path[3] + (Y * 0.8 + V((-out.z, 0, out.x)) * r.choice([-0.7, 0.7])) * l * 0.42
            h.tube([bez(path[3], path[3].lerp(e2, 0.4), e2 - Y * 0.03 * size, e2, i / 4) for i in range(5)], [size * (0.05 - 0.006 * i) for i in range(5)], 0xB8A79A, "Bark", 7)
            ends.append(e2)
        for e in ends:
            for j in range(7):
                b = j * 2.4 + a
                way = V((cos(b), r.uniform(0.15, 0.8), sin(b)))
                blade(s, e, way, (0, -0.02 * size, 0), size * r.uniform(0.13, 0.2), size * 0.06, (scale(0x4E7A3A, 1), scale(0x5F9145, r.uniform(0.8, 1.15)), scale(0x8DB65C, 1)), 0.6)
            for j in range(r.randint(3, 6)):
                b = j * 2.4 + r.random()
                way = (Y * 0.8 + V((cos(b), 0, sin(b))) * r.uniform(0.2, 1.0) + Z * 0.25).normalized()
                q = e + way * size * r.uniform(0.09, 0.15)
                pink = r.choice([0xF0417E, 0xE8326B, 0xF76A9A, 0xF58BB0])
                petals(s, q, way, 5, size * r.uniform(0.1, 0.125), size * 0.042, 0xFFF3D8, pink, 0.32, r.random() * 6)


def aloe(s, at, size, seed, spikes=2, colour=0xE8431F):
    r = Random(seed)
    at = V(at)
    for k in range(17):
        f = k / 17
        a = k * 2.399963
        out = V((cos(a), 0, sin(a)))
        rise = 1.25 - 1.12 * f
        l = size * (0.42 + 0.34 * f)
        way = (out + Y * rise).normalized()
        side = Y.cross(out).normalized()
        c = blend(0x5D8F7A, 0x8FB79A, r.random())
        pts, cols, w = [], [], size * 0.075
        for j, (t, k2) in enumerate(((0, 0.8), (0.3, 1), (0.64, 0.66), (1, 0.02))):
            m = at + out * size * 0.05 + way * l * t + out * l * 0.16 * t * t - Y * l * 0.1 * t * t
            red = blend(c, 0xC5563A, 0.75 * t**3)
            pts += [m - side * w * k2, m - Y * w * 0.55 * k2 - out * w * 0.2 * k2, m + side * w * k2, m + Y * w * 0.08 * k2]
            cols += [tone(red, 1.12, 0.15 * t), tone(red, 0.6, 0.15 * t), tone(red, 1.12, 0.15 * t), tone(red, 0.86, 0.15 * t)]
        faces = []
        for j in range(3):
            for i in range(4):
                a0, b0 = j * 4 + i, j * 4 + (i + 1) % 4
                faces.append((a0, a0 + 4, b0 + 4, b0))
        s.add("Leaf", pts, faces, cols)
    for k in range(spikes):
        a = r.uniform(0, tau)
        top = at + V((cos(a) * 0.16, r.uniform(1.0, 1.25), sin(a) * 0.16)) * size
        stalk(s, at + Y * size * 0.1, top, size * 0.014, 0x7C6A4A)
        torch(s, top, size * 0.34, colour, r.randint(0, 999))


def stalk(s, a, b, k, colour, sway=0.6):
    a, b = V(a), V(b)
    way = (b - a).normalized()
    u = way.cross(X if abs(way.x) < 0.8 else Z).normalized()
    v = way.cross(u)
    ring = [u * cos(tau * i / 3) + v * sin(tau * i / 3) for i in range(3)]
    s.add(
        "Leaf",
        [a + q * k for q in ring] + [b + q * k * 0.7 for q in ring],
        [(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4), (2, 0, 3), (2, 3, 5)],
        [tone(colour, 0.8, 0)] * 3 + [tone(colour, 1.05, sway)] * 3,
    )


def torch(s, at, size, colour, seed):
    """A spike of hanging tubes, opening from below."""
    r = Random(seed)
    for k in range(46):
        f = k / 46
        a = k * 2.399963
        out = V((cos(a), 0, sin(a)))
        w = size * (0.24 * (1 - f) ** 0.55 + 0.035)
        p = V(at) + Y * size * (f - 0.35)
        q = p + out * w - Y * size * 0.16 * (1 - f)
        c = blend(blend(0xF6B63C, colour, min(1, f * 2.4)), 0x9C2C1A, max(0, f - 0.8) * 3)
        side = Y.cross(out) * size * 0.03
        s.add("Petal", [p - side, p + side, q + side * 1.2, q - side * 1.2, (p + q) / 2 + Y * size * 0.035], [(0, 4, 3), (1, 2, 4), (0, 1, 4), (3, 4, 2)], [tone(c, 1.0, 0.7)] * 2 + [tone(c, 1.15, 0.7)] * 2 + [tone(c, 1.2, 0.7)])


def grass(s, at, size, count, seed, palette=(0xD9C98A, 0xB9BE6E, 0x8FA356), lean=0.35):
    r = Random(seed)
    for k in range(count):
        a = r.uniform(0, tau)
        d = r.random() ** 0.7 * size * 0.42
        root = V(at) + V((cos(a) * d, -0.03, sin(a) * d))
        out = V((cos(a), 0, sin(a))) * r.uniform(0.1, 0.62)
        l = size * r.uniform(0.55, 1.15)
        c = r.choice(palette)
        way = Y + out + X * lean * r.uniform(0.4, 1.2)
        blade(s, root, way, X * l * lean * 0.5 - Y * l * 0.14, l, size * 0.042, (scale(c, 0.42), scale(c, 0.86), scale(blend(c, 0xFFF3C8, 0.4), 1.1)), 1.0)


def cushion(s, at, size, seed, leaf=0x7E9C6E, bloom=0xF3EFE2, share=0.5, up=Y):
    """A dome of tiny leaves with small flowers, as the salt wind leaves it."""
    r = Random(seed)
    up = V(up).normalized()
    u = up.cross(Z if abs(up.z) < 0.9 else X).normalized()
    v = up.cross(u)
    count = int(150 * size / 0.3)
    for k in range(count):
        f = (k + 0.5) / count
        lift = 1 - f
        a = k * 2.399963
        n = (u * cos(a) + v * sin(a)) * sqrt(1 - lift * lift) + up * lift
        p = V(at) + (n - up * lift * 0.45) * size * r.uniform(0.86, 1.0)
        c = scale(blend(leaf, 0xB9C98E, r.random() * 0.45), 0.55 + 0.6 * lift)
        blade(s, p - n * size * 0.1, n + V((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1))) * 0.5, (0, 0, 0), size * 0.3, size * 0.13, (scale(c, 0.5), c, scale(c, 1.25)), 0.12)
        if r.random() < share * 0.3 and lift > 0.12:
            petals(s, p + n * size * 0.14, n, 5, size * 0.13, size * 0.05, 0xF7D25A, bloom, 0.2, a, 0.25)


def vine(s, at, length, seed, bloom=0xF58BB0):
    """A trailing plant that hangs over the lip of a ledge."""
    r = Random(seed)
    for k in range(5):
        p = V(at) + V((r.uniform(-0.2, 0.2), 0, r.uniform(-0.04, 0.06)))
        n = int(length * r.uniform(0.6, 1.1) / 0.055)
        for j in range(n):
            t = j / n
            last, p = p, p + V((0.012 * sin(j * 0.7 + k), -0.055, 0.02 * (1 - t) ** 3))
            stalk(s, last, p, 0.0055, 0x6E8A4E, 0.5 * t)
            for side in (-1, 1):
                way = V((side, r.uniform(-0.5, 0.3), 0.5))
                c = blend(0x5C8A4E, 0x9CBB68, r.random())
                blade(s, p, way, (0, -0.02, 0), 0.075 * (1.1 - 0.5 * t), 0.05, (scale(c, 0.5), scale(c, 0.9), scale(c, 1.15)), 0.5 * t)
            if r.random() < 0.09:
                petals(s, p + Z * 0.05, Z + Y * 0.3, 5, 0.05, 0.022, 0xFFF3D8, bloom, 0.25, r.random() * 6, 0.5 * t)
