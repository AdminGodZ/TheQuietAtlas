"""White cliffs with their fallen blocks, a natural arch and a stack in the sea."""

import bmesh
import numpy as np
from math import tau, cos, sin, pi
from random import Random
from kit import cells, edge, lay, mesh, wave, whole
from paint import linear
from sculpt import Clay, noise, ramp, rows
from studio import Q, V, X, Y, Z, dims

white = 0xF3F1E6
cream = 0xE4DDC3
grey = 0xB9BFC0
weed = 0x49563F
turf = 0x4F6A50


def weather(p, n, top):
    """Rain washes soil from the edge, and the sea stains the foot."""
    x, y, z = p.T
    broad, fine = noise(p, 1.7, 3), noise(p * rows((1, 0.3, 1)), 0.32, 4)
    c = np.tile(rows(linear(white)), (len(p), 1))
    c = lay(c, cream, 0.5 * ramp(-0.1, 0.7, broad) + 0.35 * ramp(0.2, 0.8, fine) * ramp(0.4, 1, y / top))
    c = lay(c, grey, 0.42 * ramp(0.05, 0.7, noise(p * rows((1, 0.55, 1)), 0.83, 5)))
    c = lay(c, 0x9FA98A, 0.35 * ramp(0.62, 0.3, y + 0.2 * fine))
    c = lay(c, weed, 0.86 * ramp(0.3, 0.06, y + 0.16 * fine + 0.07 * broad))
    # Ledges hold a little grass.
    ledge = ramp(0.72, 0.93, n[:, 1]) * ramp(0.55, 0.9, y)
    return lay(c, turf, 0.8 * ledge) * (1 + 0.05 * fine)[:, None]


def relief(U, T, y):
    """How far the face of the cliff stands out, at a length along it and a height."""
    ribs = 1 - np.abs(wave(U / 1.7 + 0.06 * y, 11, 2)) * 2.1
    out = 0.3 * np.clip(ribs, -0.6, 1) * ramp(0, 0.3, T)
    out += 0.42 * wave(U / 5.2, 12, 1) * ramp(0, 0.25, T)
    out += 0.07 * wave(U / 0.37 + 0.35 * y, 13, 2)
    # Chalk breaks along upright joints. Each block leans its own way.
    for size, tall, depth, seed in ((0.62, 1.15, 0.13, 21), (0.24, 0.44, 0.05, 22)):
        k, du, dv = cells(U / size + 0.12 * y, y / tall + 40, seed)
        lean = np.random.default_rng(seed + 5).uniform(-1, 1, (4096, 3))
        out += depth * (lean[k, 0] + 0.9 * lean[k, 1] * du + 0.8 * lean[k, 2] * dv) * ramp(0, 0.12, T)
    # Beds of harder chalk stand out between the flints.
    bed = (y / 0.41 + 0.18 * wave(U / 3.1, 15, 1)) % 1
    out += 0.045 * (ramp(0, 0.18, bed) * ramp(1, 0.55, bed) - 0.5) * ramp(0, 0.1, T)
    return out


def cliffs():
    top = dims["hill"]["foot"]
    # More columns in front, where the player looks.
    a = np.linspace(0, tau, 1500, endpoint=False)
    a = a - 0.42 * np.sin(a)
    r = edge(a)
    x0, z0 = r * np.sin(a), r * np.cos(a)
    step = np.hypot(np.roll(x0, -1) - x0, np.roll(z0, -1) - z0)
    u = np.r_[0, np.cumsum(step)[:-1]]
    around = step.sum()
    # The joint of the patterns lies behind the hill, where they melt into each other.
    u = (u - u[len(u) // 2]) % around
    rows_ = np.linspace(0, 1, 60) ** 0.94
    U, T = np.meshgrid(u, rows_)
    A = np.broadcast_to(a, U.shape)
    y = top - 0.05 + (-0.7 - top) * T
    melt = ramp(around - 4, around, U)
    out = 0.16 * T + 0.62 * ramp(0.66, 1.04, T) ** 1.5
    out = out + relief(U, T, y) * (1 - melt) + relief(U - around, T, y) * melt
    R = np.broadcast_to(r, U.shape) - 0.1 + out
    hill = dims["hill"]["at"]
    P = np.stack((R * np.sin(A) + hill[0], y, R * np.cos(A) + hill[1]), axis=-1)
    m, n = U.shape
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing="ij")
    k = (j + 1) % n
    faces = np.stack((i * n + j, (i + 1) * n + j, (i + 1) * n + k, i * n + k), axis=-1).reshape(-1, 4)
    ahead = np.roll(P, -1, axis=1) - np.roll(P, 1, axis=1)
    down = np.gradient(P, axis=0)
    normal = np.cross(down, ahead)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    P, normal = P.reshape(-1, 3), normal.reshape(-1, 3)
    mesh("Cliffs", P, faces, weather(P, normal, top), "Chalk")


def rubble():
    """Fresh falls below the cliff, split along the same joints."""
    random = Random(4)
    points, faces, colours = [], [], []
    hill = dims["hill"]["at"]
    spots = []
    falls = [random.uniform(-1.5, 1.5) for _ in range(9)] + [random.uniform(0, tau) for _ in range(6)]
    for f in falls:
        for _ in range(14):
            spots.append((f + random.gauss(0, 0.045), random.random() ** 1.6))
    for a, far in spots:
        size = (0.1 + 0.36 * random.random() ** 2.6) * (1 - 0.4 * far)
        d = float(edge(np.array(a))) + 0.3 + 1.15 * far
        at = V((d * sin(a) + hill[0], 0.06 + 0.1 * (1 - far) - 0.32 * size, d * cos(a) + hill[1]))
        b = bmesh.new()
        turn = Q(Y, random.uniform(0, tau)) @ Q(X, random.gauss(0, 0.5)) @ Q(Z, random.gauss(0, 0.4))
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    q = V((sx * random.uniform(0.7, 1.1), sy * random.uniform(0.5, 0.85), sz * random.uniform(0.55, 0.95)))
                    b.verts.new(at + turn @ q * size)
        for _ in range(5):
            q = V([random.gauss(0, 1) for _ in range(3)]).normalized() * random.uniform(0.95, 1.2)
            b.verts.new(at + turn @ V((q.x, q.y * 0.7, q.z * 0.85)) * size)
        hull = bmesh.ops.convex_hull(b, input=b.verts)
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context="VERTS")
        bmesh.ops.bevel(
            b, geom=list(b.edges), offset=size * 0.09, segments=2, profile=0.6, affect="EDGES", clamp_overlap=True
        )
        bmesh.ops.triangulate(b, faces=b.faces)
        # Broken chalk is rough. Only the larger blocks are close enough to show it.
        for _ in range(3 if size > 0.24 else 2 if size > 0.15 else 0):
            long = [e for e in b.edges if e.calc_length() > max(0.078, 0.24 * size)]
            bmesh.ops.subdivide_edges(b, edges=long, cuts=1)
            bmesh.ops.triangulate(b, faces=b.faces)
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
        b.normal_update()
        b.verts.index_update()
        q = np.array([v.co[:] for v in b.verts])
        rough = 0.11 * noise(q, 0.62 * size + 0.05, 41) + 0.05 * noise(q, 0.24 * size + 0.02, 42)
        for v, out in zip(b.verts, rough):
            v.co += v.normal * float(out) * size
        base = len(points)
        points += [v.co[:] for v in b.verts]
        faces += [tuple(base + v.index for v in f.verts) for f in b.faces]
        b.free()
    p = np.array(points)
    n = np.zeros_like(p)
    n[:, 1] = 0.2
    mesh("Rubble", p, faces, weather(p, n, 2.5), "Chalk")


def carved(name, clay, triangles, crown):
    """Joints, beds and weather, as on the cliffs. The crown tells where the turf lies."""
    p, body = clay.p, clay.d.copy()
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    along = x + 0.8 * z
    for size, tall, depth, seed in ((0.62, 1.15, 0.12, 21), (0.24, 0.44, 0.045, 22)):
        k, du, dv = cells(along / size + 0.12 * y, y / tall + 40, seed)
        lean = np.random.default_rng(seed + 5).uniform(-1, 1, (4096, 3))
        clay.d -= (depth * (lean[k, 0] + 0.9 * lean[k, 1] * du + 0.8 * lean[k, 2] * dv)).astype(np.float32)
    clay.d += 0.05 * noise(p * rows((1, 0.28, 1)), 0.36, 31) + 0.09 * noise(p, 1.1, 32)
    bed = (y / 0.41 + 0.18 * noise(p, 1.6, 33)) % 1
    clay.d -= 0.045 * (ramp(0, 0.18, bed) * ramp(1, 0.55, bed) - 0.5)
    # No block stands out so far that it would leave a thin fin.
    clay.d = np.maximum(clay.d, body - 0.1)
    top = crown(x)
    clay.d = np.maximum(clay.d, y - top).astype(np.float32)
    p, f, n = whole(*clay.skin(triangles, 1))
    c = weather(p, n, 2.5)
    c = lay(c, turf, ramp(0.5, 0.8, n[:, 1]) * ramp(0.4, 0.16, crown(p[:, 0]) - p[:, 1]))
    mesh(name, p, f, c, "Chalk")


def arch():
    """The sea has opened a gate in the last buttress of the headland."""
    c = Clay((-2.4, -0.7, -1.55), (7.0, 4.0, 1.55), 0.052)
    top = dims["hill"]["foot"]
    # A wall of chalk runs out to sea, sinks a little, and ends in a broad pier.
    c.press((-1.6, 0.9, 0), (1.9, 2.6, 1.35), soft=0.6)
    c.press((-0.8, 1.75, 0), (3.2, 1.9, 0.1), 1.02, 0.74, soft=0.5)
    c.press((3.0, 1.95, 0.05), (4.7, 1.7, 0.15), 0.74, 0.68, soft=0.35)
    c.press((4.75, 1.9, 0.15), (5.3, -0.9, 0.2), 0.74, 0.98, soft=0.3)
    c.press((5.6, 0.3, 0.2), (6.1, -0.8, 0.3), 0.5, 0.62, soft=0.25)
    # The gate: tall and a little askew, with a low sill of rock on one side.
    c.carve((2.85, -1.2, 0), (2.95, 0.62, 0), 1.06, 0.82, soft=0.2)
    c.press((1.55, -0.55, 0.35), (2.5, -0.5, 0.5), 0.42, 0.3, soft=0.2)
    # The flat top is the old surface of the down.
    x, y = c.p[..., 0], c.p[..., 1]
    c.d = np.maximum(c.d, y - (top - 0.06 - 0.075 * np.clip(x, 0, 9) + 0.05 * noise(c.p, 1.1, 34)))
    carved("Arch", c, 42000, lambda x: top - 0.075 * np.clip(x, 0, 9))


def stack():
    """What a gate leaves behind when its roof has fallen in."""
    c = Clay((-1.5, -0.7, -1.4), (2.9, 4.9, 1.7), 0.046)
    c.press((0, -0.7, 0), (0.06, 2.1, 0.02), 0.98, 0.74, soft=0.25)
    c.press((0.06, 1.9, 0), (-0.05, 3.7, 0.03), 0.78, 0.62, soft=0.3)
    c.press((0.45, -0.5, 0.4), (0.4, 1.35, 0.2), 0.56, 0.34, soft=0.16)
    c.press((-0.5, -0.5, 0.3), (-0.42, 0.9, 0.25), 0.5, 0.3, soft=0.14)
    # The sea eats at the foot of it.
    c.carve((0, 0.36, 0), (1.7, 0.2, 1.6), soft=0.34)
    c.press((0, 0.45, 0), (0, 0.2, 0), 0.66, 0.72, soft=0.2)
    # And a broken stump, long since too low for grass.
    c.press((2.05, -0.6, 0.7), (2.0, 0.55, 0.65), 0.58, 0.36, soft=0.2)
    y = c.p[..., 1]
    c.d = np.maximum(c.d, y - 4.05 - 0.17 * c.p[..., 0])
    c.d = np.maximum(c.d, np.where(c.p[..., 0] > 1.2, y - 0.92 + 0.3 * (c.p[..., 0] - 2), -9))
    carved("Stack", c, 26000, lambda x: np.where(x > 1.2, 9, 4.05 + 0.17 * x))


def build():
    cliffs()
    rubble()
    arch()
    stack()
