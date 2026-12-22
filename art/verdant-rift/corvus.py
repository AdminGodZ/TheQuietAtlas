"""The ravens of the eastern tower. One combed skin can either sit upright
on the ironwork or fly with the wings extended and feet tucked away.
"""

from math import pi, sin, cos, tau
from random import Random
import numpy as np
from features import eyeball
from sculpt import Clay, Coat, flatten, noise, pelt, ramp, settle
from studio import Model, V, Q, X, Y, white, scale, bez, frame, dims
from keep import gilt, black
from hart import gem

parts = ("Raven", "Wing", "Primaries", "Fold", "Perch", "Grasp", "Tucked")
coal = 0x101428
blue = 0x234064
aqua = 0x245959
violet = 0x393568
quill = "Feather"


def vane(h, root, arch, tip, front, w, tone):
    """Cambered, overlapping flight feathers, carrying a pale raised rachis."""
    a, b, c = V(root), V(arch), V(tip)
    pts, faces, colors, uv = [], [], [], []
    for j in range(10):
        t = j / 9
        p = bez(a, a.lerp(b, 0.75), b.lerp(c, 0.24), c, t)
        d = (b - a).lerp(c - b, t).normalized()
        side = front.cross(d).normalized()
        n = d.cross(side)
        width = w * (0.031 + sin(pi * t**1.49) ** 0.451)

        for i in range(6):
            f = cos(i * tau / 6)
            uv.append(((1 + f) / 2, t))
            pts.append(
                p
                + width
                * (side * (f - 0.161 * abs(f)) + n * (0.291 * sin(i * tau / 6) - 0.128 * abs(f)))
            )
            colors.append(scale(tone, (0.43 + 0.67 * t) * (1.0 - 0.37 * abs(f))))
            if j:
                u, v = 6 * j + i, 6 * j + (i + 1) % 6
                faces.append((u - 6, v - 6, v, u))
    faces.extend([tuple(range(5, -1, -1)), tuple(range(54, 60))])
    h.part("Remex", pts, faces, colors=colors, uv=uv, smooth=True)


def body(raven):
    c = Clay((-0.263, -0.266, -0.492), (0.263, 0.337, 0.471), 0.012)
    c.press((0, 0, -0.038), (0.177, 0.191, 0.397))
    c.press((0, -0.015, 0.11), (0.191, 0.187, 0.231), soft=0.065)
    c.press((0, 0.028, 0.168), (0, 0.142, 0.257), 0.167, 0.122, soft=0.064)
    p, faces, n = c.skin(2500, 2)
    x, y, z = p.T
    neck = ramp(0.117, 0.316, z)
    coat = Coat(len(p), coal).lay(blue, 0.69 * ramp(-0.161, 0.117, y)).lay(aqua, neck * 0.54)
    coat.dim(0.92 + 0.22 * noise(p, 0.038))
    way = np.stack((x * 1.7, -0.132 - 0.721 * neck, -1 + 0 * x), 1)
    return pelt(
        frame("RavenBreast", parent=raven),
        p,
        faces,
        coat.c,
        0.057 + 0.017 * neck,
        flatten(way, n),
        quill,
    )


def head(raven):
    skull = frame("RavenHead", (0, 0.126, 0.307), parent=raven)
    c = Clay((-0.222, -0.215, -0.226), (0.222, 0.211, 0.223), 0.0067)
    c.press((0, 0.031, -0.027), (0.154, 0.146, 0.171))
    c.press((0, -0.022, 0.035), (0.14, 0.119, 0.132), soft=0.053)
    c.press((0, -0.036, -0.082), (0.146, 0.10, 0.105), soft=0.04)
    c.press((0.079, 0.088, 0.076), (0.059, 0.027, 0.065), both=True, soft=0.023, rot=Q(X, 0.123))
    eye = V((0.117, 0.036, 0.085))
    c.carve(eye, (0.037, 0.037, 0.037), both=True, soft=0.009)
    p, faces, n = c.skin(3900, 2)
    x, y, z = p.T
    orbit = np.linalg.norm(np.stack((np.abs(x), y, z), 1) - eye, axis=1)
    coat = Coat(len(p), 0x111825)
    coat.lay(blue, 0.78 * ramp(0, 0.178, y)).lay(aqua, 0.51 * ramp(0, -0.123, y))
    coat.lay(0x060B19, ramp(0.068, 0.036, orbit)).dim(0.96 + 0.22 * noise(p, 0.012, 2))
    flow = np.stack((0.53 * x, 1.86 * y - 0.24, -0.71 + x * 0), 1)
    length = (0.012 + 0.029 * ramp(0.13, -0.121, z)) * ramp(0.036, 0.053, orbit)
    skin = pelt(frame("RavenSkull", parent=skull), p, faces, coat.c, length, flatten(flow, n), quill)
    for s in [-1, 1]:
        eyeball(
            "RavenEye" + ("L" if s < 0 else "R"),
            (s * eye.x, eye.y, eye.z),
            Q(Y, s * 1.031) @ Q(X, -0.079),
            skull,
            0.0382,
            ((0.91, 0.417, 0.043), (0.254, 0.057, 0.011), (0.012, 0.009, 0.007)),
            slit=0.0,
            spark=(0.012, (0.005, 0.0051, 0.0024)),
            pupil=0.411,
            material="Iris",
        )
    h = Model("Bill", parent=skull)
    # The arched upper bill hooks over a slimmer lower mandible.
    for top in (True, False):
        vs, fs, colors = [], [], []
        for j, (z, y, w, depth) in enumerate(
            [
                (0.092, 0.008, 0.08, 0.069),
                (0.155, 0.004, 0.074, 0.076),
                (0.207, 0.001, 0.061, 0.071),
                (0.259, -0.006, 0.049, 0.059),
                (0.305, -0.014, 0.03, 0.039),
                (0.331, -0.023, 0.014, 0.021),
                (0.342, -0.041, 0.002, 0.003),
            ]
        ):
            for i in range(16):
                a = i * tau / 16
                height = sin(a)
                if top:
                    vs.append((w * cos(a), y + max(0, height) * depth + min(0, height) * 0.006, z))
                else:
                    vs.append(
                        (w * cos(a) * 0.97, y - 0.008 + min(0, height) * depth * 0.611, z * 0.938)
                    )
                colors.append(0x394251 if top and height > 0.231 else 0x111624)
                if j:
                    u, v = j * 16 + i, j * 16 + (i + 1) % 16
                    fs.append((u - 16, v - 16, v, u))
        fs.append(tuple(range(96, 112)))
        if top:
            h.part("Horn", vs, fs, colors=colors, smooth=True)
        else:
            joint = V((0, 0, 0.087))
            jaw = Model("LowerBill", joint, parent=skull)
            jaw.part("Horn", [V(pt) - joint for pt in vs], fs, colors=colors, smooth=True)
            jaw.finish()
    for s in (-1, 1):
        h.ball(
            (0.059 * s, 0.041, 0.175), (0.006, 0.009, 0.022), 0x040510, "Dew", Q(Y, -0.235 * s), n=11
        )
        bristles = Random(530 + s)
        for j in range(41):
            p = V((s * bristles.uniform(0.012, 0.076), 0.061 + 0.036 * bristles.random(), 0.091))
            q = V((s * 0.049, 0.052 + bristles.uniform(-0.021, 0.017), bristles.uniform(0.164, 0.211)))
            h.tube([p, p.lerp(q, 0.54) + Y * 0.016, q], [0.0028, 0.0021, 0.00015], 0x202633, quill, 4)
        for i in range(6):
            vane(
                h,
                (s * 0.08, -0.054, 0.106),
                (s * 0.123, -0.101, 0.122 - 0.022 * i),
                (s * (0.091 + 0.008 * i), -0.191 + 0.012 * i, 0.088 - 0.034 * i),
                V((s, 0.1, 0.36)),
                0.024,
                blue if i % 2 else aqua,
            )
    h.finish()
    return skin


def extended():
    # The wrist is at the leading edge. The long primaries flex as one fan.
    h = Model("Wing")
    h.tube(
        [(0.079, 0.052, 0.132), (0.284, 0.101, 0.096), (0.471, 0.077, 0.162), (0.65, 0.081, 0.204)],
        [0.117, 0.09, 0.074, 0.045],
        coal,
        quill,
        12,
    )
    for j in range(9):
        u = j / 8
        vane(
            h,
            (0.124 + 0.465 * u, 0.076, 0.121),
            (0.161 + 0.493 * u, 0.138, -0.192),
            (0.151 + 0.635 * u, 0.026, -0.404 + 0.053 * u),
            Y,
            0.067,
            blue if j % 3 else violet,
        )
    for j in range(10):
        u = j / 9
        vane(
            h,
            (0.125 + 0.436 * u, 0.112, 0.169),
            (0.177 + 0.416 * u, 0.19, 0.122),
            (0.22 + 0.476 * u, 0.138, -0.174),
            Y,
            0.063,
            aqua if j % 3 else blue,
        )
    h.finish()
    h = Model("Primaries", (0.627, 0.082, 0.164))
    # Short coverts overlap the wrist throughout the recovery stroke.
    h.tube(
        [(-0.063, 0, -0.038), (0.061, 0.011, -0.06), (0.194, 0.047, -0.024)],
        [0.054, 0.059, 0.023],
        blue,
        quill,
        10,
    )
    for j in range(10):
        u = j / 9
        tip = (0.141 + 0.74 * sin(1.83 * u), 0.065 + 0.154 * u, -0.576 + 0.696 * u**2)
        vane(
            h,
            (0.019 * u, 0, -0.135 * (1 - u)),
            (0.21 + 0.379 * u, 0.079, -0.342 + 0.386 * u),
            tip,
            Y,
            0.072 - 0.019 * u,
            [blue, 0x13233C, violet][j % 3],
        )
        vane(
            h,
            (-0.053, 0.028, -0.154 * (1 - u)),
            (0.167, 0.102, -0.28 + 0.295 * u),
            (0.138 + 0.311 * u, 0.098, -0.432 + 0.543 * u),
            Y,
            0.056,
            aqua if j % 2 else blue,
        )
    h.finish()


def folded():
    h = Model("Fold")
    h.ball((0.149, 0.017, -0.053), (0.089, 0.172, 0.312), coal, quill, Q(X, 0.174), n=20, k=11)
    for i in range(8):
        u = i / 7
        vane(
            h,
            (0.136, 0.134 - 0.168 * u, 0.076),
            (0.245, 0.11 - 0.249 * u, -0.269),
            (0.082 + 0.071 * u, 0.146 - 0.157 * u, -0.687 + 0.246 * u),
            X,
            0.059,
            blue if i % 2 else violet,
        )
    for layer in range(4):
        for i in range(8 - layer):
            u = i / (7 - layer)
            sweep = 0.014 * sin(4.41 * i + layer)
            vane(
                h,
                (0.11, 0.111 - 0.109 * u, 0.11 + 0.048 * layer),
                (0.285, 0.154 - 0.273 * u, 0.101 * layer - 0.137),
                (0.22 + 0.011 * layer, 0.164 - 0.308 * u, -0.356 + 0.106 * layer + 0.048 * u + sweep),
                X,
                0.052,
                [blue, aqua, 0x293953, violet][(i + layer) % 4],
            )
    h.finish()


def feet():
    h = Model("Tucked")
    for s in (-1, 1):
        h.tube(
            [(s * 0.084, -0.137, 0), (s * 0.106, -0.181, -0.094), (s * 0.105, -0.196, -0.254)],
            [0.039, 0.027, 0.014],
            coal,
            "Dew",
            7,
        )
        for j in [-1, 0, 1]:
            h.tube(
                [
                    (s * 0.105, -0.196, -0.242),
                    (s * 0.105 + j * 0.027, -0.221, -0.28),
                    (s * 0.105 + j * 0.032, -0.196, -0.321),
                ],
                [0.013, 0.01, 0.002],
                0x292636,
                "Dew",
                6,
            )
    h.finish()
    h = Model("Grasp")
    for s in (-1, 1):
        x = s * 0.089
        h.tube(
            [(x, -0.132, 0.061), (x, -0.237, -0.032), (x, -0.369, 0.027)],
            [0.046, 0.021, 0.022],
            0x22303D,
            "Dew",
            10,
        )
        for i in range(5):
            h.pipe(
                (x, -0.272 - i * 0.017, -0.016 + i * 0.008),
                0.022,
                0.0035,
                white if not i else 0x48505A,
                gilt if not i else "Dew",
                Q(X, -1.146),
                n=12,
                k=5,
            )
        for j in (-1, 0, 1, 2):
            sign = -1 if j == 2 else 1
            spread = 0 if j == 2 else j * 0.046
            h.tube(
                [
                    (x, -0.364, 0.027),
                    (x + spread * 0.72, -0.369, 0.028 + sign * 0.042),
                    (x + spread, -0.407, 0.028 + sign * 0.081),
                    (x + spread, -0.471, 0.028 + sign * 0.076),
                    (x + spread, -0.493, 0.028 + sign * 0.048),
                ],
                [0.015, 0.014, 0.011, 0.008, 0.002],
                0x18212B,
                "Dew",
                9,
            )
    h.finish()


def perch():
    h = Model("Perch", dims["lookout"])
    # A cast bracket, fixed into the front wall of the east tower.
    h.rod((0, 0, -2.66), (0, 0, 0), 0.133, 0x151629, black, 0.092, n=14)
    h.rod((-0.743, 0, 0), (0.743, 0, 0), 0.11, 0x192732, black, n=18)
    for s in (-1, 1):
        h.ball((s * 0.748, 0, 0), (0.116, 0.129, 0.119), white, gilt, n=12)
        h.pipe((s * 0.589, 0, 0), 0.116, 0.024, white, gilt, Q(Y, pi / 2), n=16)
        h.tube(
            [(0, 0, -1.16), (s * 0.085, -0.284, -0.814), (s * 0.261, -0.213, -0.313), (s * 0.58, 0, 0)],
            [0.066, 0.051, 0.041, 0.023],
            white,
            gilt,
            8,
        )
    h.tube(
        [(0, -1.787, -2.787), (0, -1.314, -2.671), (0, -0.788, -1.231), (0, 0, -0.21)],
        [0.141, 0.116, 0.071, 0.064],
        0x13182A,
        black,
        10,
    )
    for j in range(7):
        h.pipe((0, 0, -0.19 - j * 0.302), 0.104 + j * 0.0041, 0.014, white, gilt, n=14, k=6)
    h.rod((0, -0.18, 0), (0, 0, 0.077), 0.041, white, gilt, n=9)
    gem(h, (0, -0.179, 0.125), Q(), 0.119, 0.177)
    h.finish()


def build():
    root = frame("Raven")
    settle([body(root), head(root)], radius=0.072, depth=0.49, count=16)
    fan = Model("TailFan", (0, 0.031, -0.187), parent=root)
    for j in range(-4, 5):
        vane(
            fan,
            (0.014 * j, 0, 0),
            (0.041 * j, 0.066, -0.326),
            (0.059 * j, 0.018, -0.684 + 0.041 * abs(j)),
            Y,
            0.056,
            blue if j % 2 else violet,
        )
    fan.finish()
    extended()
    folded()
    feet()
    perch()
