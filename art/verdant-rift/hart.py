"""The guardian of the breach. The head and ears are sculpted at one tenth
scale, so the length and lie of their coats are in the same units as a deer.
The antlers and jewels use the world dimensions of the great gate.
"""

from math import sin, cos, pi, tau
from random import Random

import numpy as np
from mathutils.bvhtree import BVHTree

from studio import Model, V, Q, X, Y, Z, white, scale, bez, frame
from sculpt import Clay, Coat, bell, flatten, noise, pelt, ramp, settle
from wild import blend
from keep import gilt, magic, bone

night = 0x0C1925
pine = 0x145047
peacock = 0x21786F
jade = 0x5BC69A
mist = 0xD8F3CF
eye_at = V((0.137, 0.015, 0.139))


def skull(root):
    clay = Clay((-0.29, -0.47, -0.193), (0.29, 0.359, 0.395), 0.006)
    # Domed poll, temple, cheek bones and the long bridge between the eyes.
    clay.press((0, 0.079, 0.014), (0.188, 0.22, 0.174))
    clay.press((0, 0.093, 0.113), (0.144, 0.173, 0.099), soft=0.071)
    clay.press((0, -0.146, 0.016), (0.154, 0.216, 0.129), soft=0.09)
    clay.press((0, -0.225, 0.011), (0, -0.349, 0.048), 0.113, 0.037, soft=0.069)
    clay.press((0, -0.068, 0.031), (0.151, 0.162, 0.155), soft=0.068)
    clay.press((0.114, -0.062, 0.083), (0.073, 0.116, 0.093), both=True, soft=0.056, rot=Q(Z, 0.25))
    clay.press(
        (0.116, 0.07, 0.128),
        (0.082, 0.032, 0.055),
        both=True,
        rot=Q(Z, 0.261) @ Q(Y, 0.558),
        soft=0.037,
    )
    clay.press((0, 0.041, 0.125), (0, -0.285, 0.245), 0.093, 0.074, soft=0.062)
    clay.press((0.083, -0.125, 0.064), (0.007, -0.309, 0.187), 0.069, 0.061, both=True, soft=0.062)
    # The muzzle widens again below the bridge. Leave a shallow notch for the lip.
    clay.press((0, -0.29, 0.22), (0.089, 0.083, 0.087), soft=0.036)
    clay.press((0.045, -0.318, 0.254), (0.046, 0.045, 0.048), both=True, soft=0.027)
    clay.press((0, -0.354, 0.237), (0.067, 0.046, 0.064), soft=0.03)
    clay.carve(eye_at, (0.044, 0.042, 0.046), both=True, soft=0.014)
    # These flared locks give the side of the face a ruff, long at the jaw.
    for j in range(5):
        a = (0.128, 0.076 - j * 0.046, 0.018 + j * 0.014)
        b = (0.209 - j * 0.018, -0.072 - j * 0.055, 0.021 + j * 0.006)
        clay.press(a, b, 0.065, 0.009, both=True, soft=0.033)
    p, faces, n = clay.skin(23200, 2)
    x, y, z = p.T
    a = np.abs(x)
    fine = noise(p, 0.012, 481)
    broad = noise(p, 0.056, 73)
    front = ramp(0.006, 0.125, z)
    coat = Coat(len(p), night)
    coat.lay(pine, 0.52 + 0.35 * broad + 0.16 * front)
    coat.lay(peacock, 0.54 * front * ramp(-0.15, 0.19, y))
    # Fine ash markings over the brows, pale orbital rings and dark tear lines.
    d = np.linalg.norm((np.stack((a, y, z), 1) - eye_at) / (1.18, 0.84, 1), axis=1)
    orbit = ramp(0.074, 0.046, d + 0.003 * fine)
    trail = bell(a, 0.113 + y * 0.272, 0.019) * ramp(0.014, -0.062, y) * ramp(-0.215, -0.07, y) * front
    coat.lay(jade, orbit).lay(mist, 0.7 * orbit * ramp(0.026, -0.011, y))
    coat.lay(night, ramp(0.046, 0.034, d)).lay(0x091420, 0.94 * trail)
    brow = bell(y, 0.08 + 0.256 * (a - 0.118), 0.017) * bell(a, 0.118, 0.054) * front
    coat.lay(0xA4E6BB, 0.79 * brow)
    ruff = ramp(0.105, 0.184, a) * ramp(0.025, -0.053, y) * ramp(0.168, 0.041, z)
    coat.lay(0x379E84, ruff * (0.66 + 0.25 * broad)).lay(
        0x86E7C0, 0.64 * ruff * ramp(-0.126, -0.274, y)
    )
    # A narrow flame of moonlight down the nose, widening at the nostrils.
    stripe_width = 0.016 + 0.041 * bell(y, 0.177, 0.089) + 0.047 * bell(y, -0.279, 0.064)
    blaze = ramp(1.14, 0.37, (a + 0.004 * fine) / stripe_width) * front
    coat.lay(0x72D8AA, 0.77 * blaze).lay(0xD1F7D9, 0.57 * blaze * ramp(-0.102, -0.263, y))
    muzzle = ramp(-0.25, -0.31, y + 0.009 * fine)
    coat.lay(0x81AF95, muzzle).lay(0xDEEBD2, muzzle * ramp(-0.303, -0.371, y))
    coat.lay(0x243337, ramp(-0.307, -0.233, y) * bell(y, -0.262, 0.029) * ramp(0.016, 0.069, a))
    chin = ramp(0.171, 0.076, z) * ramp(-0.19, -0.398, y)
    coat.lay(0x1E594F, chin).lay(0x368173, chin * bell(x, 0, 0.046))
    cheek = bell(a, 0.151 + 0.31 * y, 0.033) * bell(y, -0.149, 0.135) * front
    coat.lay(0x6DB893, 0.41 * cheek)
    leather = bell(y, -0.302, 0.025) * ramp(0.23, 0.293, z)
    coat.lay(0x050E14, ramp(0.12, 0.56, leather))
    coat.dim(0.96 + 0.11 * fine + 0.136 * broad)
    flow = np.stack((2.43 * x, -0.83 + 1.94 * y, -0.38 + 0.14 * broad), axis=1)
    flow[:, 1] += 1.646 * front * ramp(0.044, 0.137, y)
    length = 0.017 + 0.017 * ramp(0.197, 0.053, z) + 0.039 * ruff + 0.011 * ramp(-0.046, 0.246, y)
    length *= 0.22 + 0.78 * ramp(0.041, 0.072, d)
    length *= 1 - 0.65 * ramp(-0.244, -0.332, y)
    length *= 1 - 0.96 * ramp(0.12, 0.48, leather)
    length += 0.039 * chin
    coat_root = frame("HartCoat", parent=root)
    skin = pelt(coat_root, p, faces, coat.c, length, flatten(flow, n))
    return skin, BVHTree.FromPolygons(p, faces)


def nose(root):
    c = Clay((-0.105, -0.381, 0.222), (0.105, -0.23, 0.39), 0.0029)
    c.press((0, -0.299, 0.304), (0.071, 0.039, 0.043))
    c.press((0.052, -0.308, 0.301), (0.03, 0.032, 0.037), both=True, soft=0.021)
    c.press((0, -0.329, 0.315), (0.027, 0.023, 0.022), soft=0.015)
    c.carve(
        (0.047, -0.302, 0.339),
        (0.019, 0.009, 0.021),
        rot=Q(Z, -0.372) @ Q(Y, 0.362),
        both=True,
        soft=0.004,
    )
    c.carve((0.057, -0.303, 0.327), (0.079, -0.315, 0.30), 0.009, 0.002, both=True, soft=0.006)
    c.carve((0, -0.355, 0.334), (0, -0.291, 0.35), 0.004, 0.001, both=False, soft=0.004)
    p, faces, n = c.skin(3900, 2)
    colour = Coat(len(p), 0x07121A)
    colour.lay(0x38464A, 0.49 * ramp(0.31, 0.93, n[:, 1])).dim(1 + 0.23 * noise(p, 0.0044, 6))
    hollow = (
        bell(np.abs(p[:, 0]), 0.047, 0.021) * bell(p[:, 1], -0.303, 0.012) * ramp(0.332, 0.319, p[:, 2])
    )
    colour.lay(0x01040A, 1.35 * hollow)
    return pelt(frame("VelvetNose", parent=root), p, faces, colour.c, 0, n, "Dew")


def muzzle(root, tree):
    h = Model("Whiskers", parent=root)

    def front(x, y):
        return tree.ray_cast((x, y, 0.444), -Z)[0]

    random = Random(885)
    for s in (-1, 1):
        lip = []
        for i in range(22):
            t = i / 21
            lip.append(front(s * 0.078 * t, -0.348 - 0.009 * sin(pi * t) + 0.016 * t**3) + Z * 0.0018)
        h.tube(lip, [0.0035 - 0.0023 * i / 21 for i in range(22)], 0x10141C, "Dew", 6)
        for i in range(11):
            p = front(s * random.uniform(0.044, 0.077), random.uniform(-0.338, -0.315))
            h.ball(p, (0.0018, 0.0016, 0.002), 0x273335, "Dew", n=6, k=4)
            end = p + V(
                (
                    s * random.uniform(0.048, 0.115),
                    random.uniform(-0.046, 0.023),
                    random.uniform(-0.052, 0.029),
                )
            )
            arch = V((0, 0.021, 0.027))
            h.tube(
                [
                    bez(p, p.lerp(end, 0.28) + arch, end + arch - X * s * 0.026, end, j / 8)
                    for j in range(9)
                ],
                [0.00051 * (1 - 0.924 * j / 8) for j in range(9)],
                0xABE3C7,
                "Dew",
                4,
            )
    h.finish()


def eye(root, s):
    """A horizontal pupil with a fluted emerald iris and a warm inner ring."""
    q = Q(Y, s * 0.59) @ Q(Z, s * 0.102)
    h = Model("StagEye" + ("L" if s < 0 else "R"), (s * eye_at.x, eye_at.y, eye_at.z), q, root)
    h.root.scale = (1.18,) * 3
    radius = 0.0382
    points, tones, faces = [], [], []
    count = 64
    random = Random(451)
    grain = [random.uniform(0.59, 1.25) for _ in range(count)]
    for j, angle in enumerate(
        [0, 0.19, 0.411, 0.445, 0.484, 0.572, 0.681, 0.792, 0.86, 1.03, 1.32, 1.64]
    ):
        for i in range(count):
            t = tau * i / count
            f = max(0, min(1, (0.79 - angle) / 0.379))
            b = angle * (1 - 0.54 * abs(sin(t)) ** 1.6 * f)
            points.append((radius * sin(b) * cos(t), radius * sin(b) * sin(t), radius * cos(b)))
            tone = [
                0x03090E,
                0x030A0F,
                0x030A0F,
                0xD6ED98,
                0x97CD57,
                0x27C28D,
                0x198977,
                0x0C4B45,
                0x083839,
                0x030F1A,
                0x040E11,
                0x040B0F,
            ][j]
            tones.append(scale(tone, (0.78 - 0.36 * sin(t)) * grain[i] if 3 <= j <= 8 else 1.0))
            if j:
                a, b = (j - 1) * count + i, (j - 1) * count + (i + 1) % count
                faces.append((a, a + count, b + count, b) if j > 1 else (a, a + count, b + count))
    h.part("Iris", points, faces, colors=tones, smooth=True)
    for x, y, r in [(-0.013, 0.011, 0.0042), (0.008, 0.006, 0.0019)]:
        h.ball(
            (x, y, (radius**2 - x * x - y * y) ** 0.5), (r, r, r * 0.47), 0xFFF3D7, "Iris", n=10, k=6
        )
    h.finish()


def ear(root, s):
    """A rolled outer rim, a hollow, fur-lined shell and a swinging earring."""
    tag = "L" if s < 0 else "R"
    pivot = frame("HartEar" + tag, (s * 0.138, 0.071, 0.016), parent=root)

    def at(t, u, back=False):
        f = sin(pi * t) ** 0.765
        x = 0.341 * t - 0.027 * u * f
        y = 0.155 * t + 0.090 * u * f - 0.025 * sin(pi * t)
        z = 0.018 * t + f * ((0.083 * u * u + 0.016) if not back else (0.129 * u * u - 0.037))
        return V((s * x, y, z))

    pts, tones, length, flow, faces = [], [], [], [], []
    for back in (False, True):
        for i in range(31):
            t = i / 30
            for j in range(17):
                u = j / 8 - 1
                p = at(t, u, back)
                pts.append(p)
                rim = max(abs(u), t**3)
                c = blend(night, peacock, (0.34 if back else 0.11) + 0.36 * rim)
                tones.append(blend(c, mist, 0.72 * ramp(0.43, 0.97, rim) * (1 - 0.94 * back)))
                length.append(0.012 + 0.022 * (1 - back) * sin(t * pi) ** 0.8 * (0.53 + 0.47 * abs(u)))
                flow.append(
                    V((s * (0.96 + 0.36 * u), 0.41 - 0.65 * u, (-0.4 if back else 0.32))).normalized()
                )
                if i and j:
                    k = len(pts) - 1
                    f = (k - 18, k - 1, k, k - 17)
                    faces.append(f if (s > 0) != back else f[::-1])
    skin = pelt(pivot, pts, faces, tones, length, flow)
    h = Model("EarCuff" + tag, parent=pivot)
    for edge in (-1, 1):
        path = [at(j / 32, edge) for j in range(33)]
        h.tube(path, [0.002 + 0.006 * sin(pi * j / 32) for j in range(33)], 0xC7D688, gilt, 7)
    p = at(0.638, -1)
    h.pipe(p - Y * 0.013, 0.023, 0.0038, white, gilt, Q(Y, 0.328 * s), n=22)
    h.finish()
    charm = Model("Drop" + tag, p - Y * 0.037, parent=pivot)
    charm.pipe((0, -0.005, 0), 0.005, 0.0017, white, gilt, Q(Y, 1.17), n=12)
    gem(charm, (0, -0.034, 0), Q(), 0.014, 0.028)
    charm.finish()
    return skin


def mane(root):
    """Overlapping, swept locks taper into the light of the portal."""
    h = frame("HartMane", parent=root)
    random = Random(8147)
    vs, faces, flow, tones, length = [], [], [], [], []
    for s in (-1, 1):
        for j in range(23):
            u = j / 22
            t = 0.056 * sin(5.27 * j)
            end = random.uniform(-0.492, -0.281) + 0.054 * u
            spread = 0.051 + 0.184 * u + random.uniform(-0.024, 0.029)
            z = random.uniform(-0.058, 0.043)
            path = [
                (0.117 * s, 0.111 - 0.147 * u, 0.014 + z),
                ((0.295 - 0.069 * u) * s, -0.022 + 0.018 * u, z + 0.054),
                ((0.134 + 0.177 * u) * s, end * 0.739, z - 0.041),
                (spread * s, end, z + t),
            ]
            span = random.uniform(0.019, 0.033)
            tone = blend(0x0B172A, 0x065045, random.uniform(0.11, 0.94))
            for i in range(18):
                f = i / 17
                center = bez(*path, f)
                tangent = (bez(*path, min(1, f + 0.007)) - bez(*path, max(0, f - 0.007))).normalized()
                a = tangent.cross(Z).normalized()
                b = tangent.cross(a)
                radius = 0.0004 + span * (1 - f) ** 0.85 * (1 + 0.21 * sin(7 * f + j))
                for k in range(8):
                    angle = k * tau / 8 + 0.6 * f
                    n = a * cos(angle) + b * sin(angle)
                    vs.append(center + n * radius)
                    flow.append(tangent)
                    colour = blend(tone, 0x41AE91 if j % 5 else 0x97E3B2, 0.81 * f**2)
                    tones.append(scale(colour, 0.86 + 0.19 * cos(angle * 3)))
                    length.append((0.038 + 0.021 * f) * ramp(1.05, 0.72, f))
                    if i:
                        p = len(vs) - 1
                        q = p + 1 if k < 7 else p - 7
                        faces.append((p - 8, q - 8, q, p))
    return pelt(h, vs, faces, tones, length, flow)


def gem(h, center, q, w, height):
    """A bevelled gold bezel with a kite-cut emerald inside."""
    p = V(center)

    def at(x, y, z):
        return p + q @ V((x * w, y * height, z * w))

    for j in range(2):
        reach = 1.02 + j * 0.19
        path = [
            at(reach * cos(a * pi / 2), reach * sin(a * pi / 2), 0.081 - j * 0.11) for a in range(5)
        ]
        h.tube(path, w * (0.091 - j * 0.039), white, gilt, 8)
    vs, tones, faces = [], [], []
    for row, (span, z, offset) in enumerate(
        [(1.0, 0, 0), (0.97, 0.136, 0), (0.48, 0.39, 0.5), (0.24, 0.47, 0)]
    ):
        for i in range(4):
            a = (i + offset) * pi / 2
            vs.append(at(span * cos(a), span * sin(a), z))
            tones.append([0x054842, 0xACE473, 0x18C399, 0x0F8763][(i + row) % 4])
            k, l = row * 4 + i, row * 4 + (i + 1) % 4
            if row:
                faces += [(k - 4, l - 4, k), (k, l - 4, l)]
    faces.append((12, 13, 14, 15))
    h.part("Emerald", vs, faces, colors=tones)
    h.ball(at(-0.065, 0.04, 0.49), (w * 0.087, w * 0.123, w * 0.046), white, "Aurora", q, n=9, k=5)


def crown(root, tree):
    h = Model("Diadem", parent=root)

    def surface(x, y, high=0.011):
        return tree.ray_cast((x, y, 0.45), -Z)[0] + Z * high

    # Two filigree arches meet below the stone. Their thin leading edges
    # rest on the coat and follow the curvature of the forehead.
    for s in (-1, 1):

        def scroll(points, width, mat):
            path = []
            for k in range(21):
                x, y, _ = bez(*[(u, v, 0) for u, v in points], k / 20)
                path.append(surface(x * s, y, 0.017))
            h.tube(
                path,
                [width * (0.19 + 0.81 * sin(pi * i / 20) ** 0.73) for i in range(21)],
                white,
                mat,
                7,
            )

        scroll([(0, 0.039), (0.081, 0.091), (0.132, 0.139), (0.11, 0.236)], 0.0057, gilt)
        scroll([(0.023, 0.068), (0.061, 0.127), (0.123, 0.119), (0.124, 0.193)], 0.0038, bone)
        scroll([(0, 0.281), (0.021, 0.234), (0.102, 0.223), (0.103, 0.145)], 0.0047, gilt)
        scroll([(0.053, 0.071), (0.106, 0.127), (0.135, 0.078), (0.171, 0.103)], 0.0038, gilt)
        scroll([(0.154, -0.051), (0.167, -0.109), (0.087, -0.168), (0.064, -0.24)], 0.0029, gilt)
        for j in range(5):
            p = surface(s * (0.141 - 0.015 * j), -0.056 - 0.023 * j, 0.011)
            h.ball(p, (0.0048 - j * 0.0004,) * 3, white, "Aurora", n=9, k=6)
        for j in range(3):
            p = surface(s * (0.073 + 0.012 * j), 0.165 - 0.014 * j, 0.012)
            h.ball(p, (0.0035,) * 3, white, magic, n=8, k=5)
    gem(h, surface(0, 0.156, 0.028), Q(X, -0.322), 0.044, 0.078)
    for j in range(4):
        y = 0.016 - 0.043 * j
        size = 0.009 - 0.0013 * j
        p = surface(0, y, 0.012)
        h.box(
            p,
            (size * 1.31, size * 1.31, size * 0.61),
            white,
            magic,
            size * 0.08,
            Q(X, -0.276) @ Q(Z, pi / 4),
        )
    h.finish()


def beam(h, path, widths, side):
    # A fluted cross-section runs up every branch. Transport its local frame
    # through the fork so the flutes and their inlay turn with the tine.
    count = 24
    points, faces, tones, vein = [], [], [], []
    front = Z.copy()
    for j, (p, w) in enumerate(zip(path, widths)):
        tangent = (path[min(j + 1, len(path) - 1)] - path[max(0, j - 1)]).normalized()
        across = tangent.cross(front).normalized()
        front = across.cross(tangent).normalized()
        glow = ramp(2.3, 6.9, p.y)
        tint = blend(0x78583E, 0xE3F5D6, glow**0.73)
        offset = 0.26 * sin(j * 0.342) * side
        vein.append(p + (front * cos(offset) + across * sin(offset)) * w)
        for i in range(count):
            a = tau * i / count
            ridge = 0.5 + 0.5 * cos(7 * a + 0.12 * j)
            turn = front * cos(a) + across * sin(a)
            points.append(p + turn * w * (0.947 + 0.094 * ridge))
            tones.append(scale(tint, 0.62 + 0.41 * ridge + 0.056 * sin(j * 2.84 + i * 27)))
            if j:
                u = j * count + i
                v = j * count + (i + 1) % count
                faces.append((u - count, v - count, v, u))
    faces.extend([tuple(range(count - 1, -1, -1)), tuple(range(len(points) - count, len(points)))])
    h.part("Antler", points, faces, colors=tones, smooth=True)
    h.tube(vein, [w * 0.116 for w in widths], white, magic, 6)


def sprig(h, p, s, size):
    # Gold-veined leaves at the forks grow out of the antler itself.
    for i in range(3):
        turn = 0.22 + 0.573 * i
        d = V((s * cos(turn), sin(turn), 0.28)).normalized()
        side = Z.cross(d).normalized()
        tip = p + d * size * (0.768 if i != 1 else 1)
        points, faces, tones, vein = [], [], [], []
        for j in range(8):
            t = j / 7
            mid = p.lerp(tip, t) + Y * (0.131 * size * sin(t * pi))
            w = 0.146 * size * (sin(pi * t) ** 0.86 + 0.013)
            vein.append(mid + Z * (0.37 * w))
            points.extend([mid - side * w, vein[-1], mid + side * w])
            tones.extend([0x146347, 0x74EFB5, 0x1C9668])
            if j:
                k = 3 * j
                faces.extend([(k - 3, k, k + 1, k - 2), (k - 2, k + 1, k + 2, k - 1)])
        h.part("Emerald", points, faces, colors=tones)
        h.tube(vein, 0.017, white, gilt, 5)


def antlers(h, s):
    # Continuous beams with six upright tines on either side. Draw an inlaid
    # channel up the wood and finish each crown with a point of cold light.
    parts = [
        (
            [(1.089, 2.101, -0.18), (1.91, 3.91, -0.119), (3.56, 3.971, -0.2), (5.346, 4.254, 0.021)],
            0.487,
            0.297,
        ),
        (
            [
                (5.328, 4.249, 0.02),
                (7.37, 4.466, 0.478),
                (8.824, 5.787, 0.727),
                (8.217, 8.863, 1.126),
            ],
            0.303,
            0.004,
        ),
        (
            [
                (2.044, 3.352, -0.113),
                (3.233, 4.476, 0.161),
                (1.816, 5.356, 0.241),
                (2.29, 6.918, 0.318),
            ],
            0.327,
            0.004,
        ),
        (
            [
                (2.393, 4.373, 0.081),
                (2.151, 5.972, 0.279),
                (4.207, 6.46, 0.374),
                (3.956, 8.964, 0.493),
            ],
            0.211,
            0.005,
        ),
        (
            [
                (4.154, 4.118, -0.11),
                (5.319, 4.586, -0.376),
                (5.481, 6.514, -0.284),
                (5.218, 7.911, -0.139),
            ],
            0.271,
            0.002,
        ),
        (
            [
                (5.689, 4.336, 0.12),
                (6.817, 5.073, 0.177),
                (6.073, 6.863, 0.374),
                (6.614, 8.156, 0.213),
            ],
            0.252,
            0.003,
        ),
        (
            [
                (7.294, 5.321, 0.548),
                (8.073, 6.214, 0.414),
                (8.713, 5.651, 0.721),
                (9.161, 7.134, 0.493),
            ],
            0.196,
            0.002,
        ),
        (
            [
                (3.367, 3.977, -0.012),
                (4.174, 4.093, 1.281),
                (3.977, 5.361, 1.731),
                (3.351, 6.114, 1.611),
            ],
            0.227,
            0.003,
        ),
        (
            [
                (1.683, 3.107, 0.043),
                (1.931, 3.613, 0.931),
                (1.217, 4.386, 1.314),
                (1.312, 5.451, 1.287),
            ],
            0.211,
            0.002,
        ),
    ]
    for k, (curve, a, b) in enumerate(parts):
        curve = [(x * s, y, z) for x, y, z in curve]
        path = [bez(*curve, i / 18) for i in range(19)]
        widths = [a * (1 - i / 18) ** 0.86 + b * (i / 18) + 0.009 * sin(i * 2.11) for i in range(19)]
        widths[-1] = b
        beam(h, path, widths, s)
        if k in (0, 1, 2, 4, 7):
            sprig(
                h,
                path[7 if k else 5] + Z * widths[5],
                s if k in (0, 1, 4) else -s,
                0.68 if not k else 0.518,
            )
        if k:
            h.tube(
                [path[-4], path[-3], path[-2], path[-1]],
                [v * 1.09 for v in widths[-4:]],
                white,
                "Aurora",
                8,
            )
        for i in [2, 3, 4, 12, 13] if not k else [7, 9] if k % 2 else [4]:
            axis = (path[i + 1] - path[i - 1]).normalized()
            h.ring(
                path[i],
                widths[i] * 1.131,
                widths[i] * 0.913,
                0.076,
                white,
                gilt,
                Z.rotation_difference(axis),
                14,
                lip=0.013,
            )
    for i, c in enumerate([(4.147, 4.127, -0.157), (7.311, 5.041, 0.574)]):
        a = V((s * c[0], c[1], c[2]))
        for j in range(7 + i * 7):
            p = a - Y * (0.153 * j)
            h.pipe(p, 0.102, 0.021, white, gilt, Q(Y, pi / 2 * (j % 2) + 0.383), 10, k=4)
        gem(h, p - Y * (0.394 + 0.081 * i), Q(), 0.208 + 0.076 * i, 0.296 + 0.106 * i)


def build():
    root = frame("Wraith")
    sculpture = frame("HartScale", parent=root)
    skin, tree = skull(sculpture)
    muzzle(sculpture, tree)
    coat = [skin, nose(sculpture), mane(sculpture)]
    rack = Model("Rack", parent=root)
    for s in [-1, 1]:
        eye(sculpture, s)
        coat.append(ear(sculpture, s))
        antlers(rack, s)
    rack.finish()
    crown(sculpture, tree)
    settle(coat, radius=0.104, depth=0.54, count=22)
    sculpture.scale = (10,) * 3
