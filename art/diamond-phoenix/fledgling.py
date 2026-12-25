"""The three ages of the summit flock, sharing a body and a pair of wings.

For the Bird material, RGB stores the proportions of the age colour, its
sunlit tips and ivory down. A landing can change all three without replacing
the meshes. Coordinates are local to the cup, the neck or the wing hinge.
"""

from math import cos, pi, sin, tau

import numpy as np
from mathutils import Quaternion as Q, Vector as V
from sculpt import Clay, bell, flatten, noise, pelt, ramp
from studio import Model, X, Y, Z, bez, frame, white
from jeweller import cut, gold, velvet

parts = ("Nestling", "ChickHead", "Vane", "Tuft1", "Tuft2", "Tuft3")
BIRD = "Bird"
shade = (0.32, 0.012, 0.006)
bright = (0.53, 0.44, 0.02)
ivory = (0.03, 0.089, 0.87)


def plumage(root, clay, count, face):
    p, faces, n = clay.skin(count, 2)
    x, y, z = p.T
    a = np.abs(x)
    fine = noise(p, 0.042, 453)
    if face:
        # Pale scalloped cheeks and a dark rim around the eye sockets.
        front = ramp(0.024, 0.331, z)
        cheek = -0.108 - 0.077 * bell(a, 0.277, 0.11) + 0.027 * np.sin(25 * a) + 0.023 * fine
        bib = ramp(cheek + 0.036, cheek - 0.042, y) * front
        eye = np.linalg.norm((np.stack((a, y, z), 1) - (0.298, 0.031, 0.383)), axis=1)
        brow = bell(a, 0.293, 0.153) * bell(y + 0.22 * (a - 0.29), 0.208, 0.042) * front
        tint = 0.138 * ramp(-0.25, 0.474, y) + 0.53 * brow + 0.18 * front * bell(a, 0, 0.124)
        tone = 0.86 - 0.58 * ramp(0.214, 0.14, eye)
        flow = np.stack((1.54 * x, 1.34 * y - 0.27 * a, -0.72 + 0.09 * fine), 1)
        length = (0.047 + 0.049 * ramp(0.37, 0.04, z) + 0.026 * bib) * ramp(0.142, 0.198, eye)
        length *= 1 - 0.89 * ramp(0.32, 0.48, z)
    else:
        # A high V of white breast feathers, tapering under both wings.
        rim = 0.068 + 0.72 * a + 0.026 * np.sin(31 * a) + 0.033 * fine
        bib = ramp(rim, rim + 0.116, z) * ramp(0.91, 0.68, y)
        tint = 0.23 * ramp(0.37, 0.91, y)
        tone = 0.56 + 0.29 * ramp(-0.6, 0.242, z) - 0.26 * ramp(0.54, 0.86, y)
        flow = np.stack((0.73 * x, -0.9 + 0.13 * fine, -0.93 + 0.63 * bib), 1)
        length = (0.081 + 0.018 * fine) * ramp(0.11, 0.232, y)
    base = tone * (1 - bib)
    paint = np.stack((base * (1 - tint), base * tint, 0.99 * bib), 1)
    paint *= (1 + 0.14 * fine)[:, None]
    pelt(root, p, faces, paint, length, flatten(flow, n), BIRD)


def feather(h, root, bend, tip, front, width, light=0.48, gilded=False):
    """An arched quill and two unequal vanes folded around the rachis."""
    a, b, c = map(V, (root, bend, tip))
    points, faces, colours, shaft = [], [], [], []
    for j in range(9):
        t = j / 8
        centre = bez(a, a.lerp(b, 0.87), b.lerp(c, 0.21), c, t)
        d = (b - a).lerp(c - b, t).normalized()
        side = front.cross(d).normalized()
        normal = d.cross(side)
        w = width * (0.016 + sin(pi * t**1.27) ** 0.62)
        shaft.append(centre + normal * (0.385 * w))
        for k in range(6):
            u, v = cos(tau * k / 6), sin(tau * k / 6)
            points.append(
                centre + side * w * (u + 0.083 * abs(u)) + normal * w * (0.38 * v - 0.12 * abs(u))
            )
            glow = (0.18 + 0.82 * t) * light
            value = (0.41 + 0.55 * t) * (1 - 0.23 * abs(u))
            colours.append(ivory if gilded and j >= 7 else (value * (1 - glow), value * glow, 0.006))
            if j:
                i, l = 6 * j + k, 6 * j + (k + 1) % 6
                faces.append((i - 6, l - 6, l, i))
    faces.extend([tuple(range(5, -1, -1)), tuple(range(48, 54))])
    h.part(BIRD, points, faces, colors=colours, smooth=True)
    h.tube(shaft[1:-1], [0.009 - 0.001 * i for i in range(7)], bright, BIRD, 4)


def body():
    root = frame("Nestling")
    c = Clay((-0.7, -0.06, -1.04), (0.7, 1.25, 0.702), 0.026)
    c.press((0, 0.588, -0.137), (0.559, 0.497, 0.717), rot=Q(X, 0.163))
    c.press((0, 0.529, 0.152), (0.478, 0.419, 0.437), soft=0.143)
    plumage(root, c, 2100, False)
    h = Model("Fan", parent=root)
    for j in range(-2, 3):
        feather(
            h,
            # Low enough to stay behind the head. Only the crest is there to be counted.
            (j * 0.074, 0.519, -0.46),
            (j * 0.164, 0.461, -0.787),
            (j * 0.247, 0.531 - 0.061 * abs(j), -1.043 + 0.071 * abs(j)),
            Y,
            0.143,
            0.71,
            True,
        )
    for s in (-1, 1):
        h.rod((s * 0.205, 0.082, 0.038), (s * 0.188, 0.284, -0.008), 0.061, 0xBA5225, velvet, n=9)
        for j in range(-1, 2):
            base = V((s * 0.203, 0.077, 0.048))
            point = V((s * 0.217 + j * 0.117, 0.049, 0.348 - 0.053 * abs(j)))
            h.tube(
                [base, base.lerp(point, 0.42) + Y * 0.019, point, point + Z * 0.047 - Y * 0.019],
                [0.042, 0.054, 0.031, 0.006],
                0xFFB049,
                velvet,
                7,
            )
    h.finish()


def wing():
    h = Model("Vane")
    h.ball((0.118, -0.102, -0.026), (0.183, 0.294, 0.461), shade, BIRD, Q(X, -0.366), n=14, k=8)
    # Long primaries emerge beneath two overlapping rows of coverts.
    outward = V((0.84, 0.52, 0.15)).normalized()
    for j in range(6):
        t = j / 5
        feather(
            h,
            (0.111, 0.062, 0.158),
            (0.26 + 0.069 * t, -0.299 + 0.259 * t, -0.279),
            (0.249 + 0.206 * t, -0.505 + 0.522 * t, -0.521 - 0.336 * t),
            outward,
            0.138,
            0.38,
            True,
        )
    for layer in range(2):
        for j in range(5 - layer):
            t = j / 4
            feather(
                h,
                (0.118, 0.129, 0.261),
                (0.387, 0.037 - 0.2 * t, 0.071 - 0.198 * t),
                (
                    0.271 + 0.067 * layer,
                    -0.356 + 0.389 * t + 0.089 * layer,
                    -0.207 - 0.341 * t + 0.249 * layer,
                ),
                outward,
                0.128 - layer * 0.011,
                0.61 + 0.18 * layer,
            )
    h.finish()


def crest(count):
    h = Model("Tuft" + str(count))
    for i in range(count):
        x = i - 0.5 * (count - 1)
        # Countable, fire-tipped plumes. Each holds a tiny cut of the sun.
        peak = V((x * 0.395, 0.966 - 0.16 * abs(x), -0.419 + 0.121 * abs(x)))
        feather(h, (x * 0.107, 0.371, -0.025), (x * 0.268, 0.788, 0.072), peak, Z, 0.129, 0.84)
        cut(
            h,
            peak,
            Q(X, -0.507) @ Q(Z, -0.49 * x),
            (0.074, 0.127, 0.076),
            [0xFF9D29, 0xFFDD67, 0xFFFFD1],
            velvet,
            n=6,
        )
    h.finish()


def eye(h, s):
    # A shared, dark limbal ring with a blue iris catching light from below.
    centre = V((s * 0.298, 0.031, 0.383))
    q = Q(Y, 0.515 * s) @ Q(X, -0.107)
    r = 0.145
    points, faces, colours = [centre + q @ (Z * r)], [], [0x0C0A1A]
    for j, (a, col) in enumerate(
        [
            (0.397, 0x0E0A20),
            (0.58, 0x100B20),
            (0.64, 0x533983),
            (0.817, 0x5685B2),
            (0.93, 0x271435),
            (1.24, 0x140A1B),
            (1.74, 0x160F1B),
        ]
    ):
        for i in range(24):
            t = tau * i / 24
            points.append(centre + q @ V((r * sin(a) * cos(t), r * sin(a) * sin(t), r * cos(a))))
            colours.append(col if sin(t) < -0.14 or j not in (2, 3) else 0x271D40)
            u, v = j * 24 + 1 + i, j * 24 + 1 + (i + 1) % 24
            faces.append((u - 24, u, v, v - 24) if j else (0, u, v))
    h.part("Iris", points, faces, colors=colours, smooth=True)
    for x, y, w in [(-0.044, 0.052, 0.029), (0.056, -0.049, 0.013)]:
        h.ball(centre + q @ V((x, y, 0.126)), (w, w, 0.009), white, "Iris", q, n=10, k=6)

    # An eyelid sweeps over the glass without changing the shape of the pupil.
    lid = Model("LidL" if s < 0 else "LidR", centre, q, h.root)
    surface, faces = [], []
    for j in range(9):
        theta = -1.671 + 2.337 * j / 8
        for i in range(17):
            a = (i / 16 - 0.5) * 3.11
            surface.append((0.159 * sin(a), 0.159 * cos(a) * cos(theta), 0.159 * cos(a) * sin(theta)))
            k = len(surface) - 1
            if j and i:
                faces.append((k - 18, k - 1, k, k - 17))
    lid.part(BIRD, surface, faces, (0.66, 0.106, 0), smooth=True)
    lid.tube(surface[-17:], 0.009, (0.039, 0, 0), BIRD, 5)
    lid.finish()


def bill(h):
    # A hooked culmen and a separate curved lower mandible.
    for upper in (True, False):
        sections = [
            (0.39, 0.136, 0.116, -0.059),
            (0.505, 0.151, 0.119, -0.066),
            (0.619, 0.109, 0.093, -0.097),
            (0.682, 0.056, 0.056, -0.137),
            (0.704, 0.012, 0.012, -0.174),
        ]
        points, faces, tones = [], [], []
        for j, (z, w, height, y) in enumerate(sections):
            for i in range(12):
                a = tau * i / 12
                if upper:
                    lift = height * max(0, sin(a)) + min(0, sin(a)) * 0.008
                    col = 0xFFAD2F if sin(a) > 0.03 else 0xCE6322
                    points.append((w * cos(a), y + lift, z))
                else:
                    col = 0xE98024 if sin(a) < -0.02 else 0x651E14
                    points.append(
                        (0.88 * w * cos(a), y - 0.016 + 0.586 * height * min(0, sin(a)), z - 0.052)
                    )
                tones.append(col)
                u, v = 12 * j + i, 12 * j + (i + 1) % 12
                if j:
                    faces.append((u - 12, v - 12, v, u))
        faces.append(tuple(range(48, 60)))
        h.part(velvet, points, faces, colors=tones, smooth=True)
    for s in (-1, 1):
        h.ball(
            (s * 0.087, 0.017, 0.533), (0.012, 0.009, 0.024), 0x773323, velvet, Q(Y, -s * 0.24), 8, 4
        )


def head():
    root = frame("ChickHead")
    c = Clay((-0.74, -0.56, -0.607), (0.74, 0.61, 0.62), 0.021)
    c.press((0, 0.026, -0.013), (0.561, 0.487, 0.514))
    c.press((0.293, -0.132, 0.163), (0.264, 0.208, 0.274), soft=0.119, both=True)
    c.press((0, -0.163, 0.278), (0.283, 0.19, 0.233), soft=0.114)
    c.carve((0.298, 0.031, 0.383), (0.148, 0.148, 0.15), soft=0.036, both=True)
    plumage(root, c, 4210, True)
    h = Model("ChickFace", parent=root)
    for s in (-1, 1):
        eye(h, s)
        # Tufted cheeks sweep back from the eyes.
        for j in range(3):
            feather(
                h,
                (0.328 * s, -0.12, 0.264),
                (0.479 * s, -0.107 - j * 0.043, 0.277),
                ((0.657 - 0.023 * j) * s, -0.096 - j * 0.108, 0.024 - j * 0.027),
                Z,
                0.073,
                0.789 - j * 0.09,
            )
        for j in range(3):
            x = 0.356 + 0.042 * j
            h.ball(
                (s * x, -0.131 - 0.018 * (j % 2), 0.452 - 0.019 * j),
                (0.024, 0.019, 0.024),
                0xFF9864,
                velvet,
                Q(Y, 0.46 * s),
                8,
                5,
            )
    bill(h)
    # A little version of the star in the parent's breast.
    q = Q(X, -0.544)
    p = V((0, 0.279, 0.441))
    h.ring(p, 0.123, 0.084, 0.042, white, gold, q, n=4)
    cut(h, p + q @ Z * 0.023, q, (0.098, 0.106, 0.073), [0xB8FFFF, 0x83BFFF, 0xFFFFFF], "Iris", n=8)
    h.finish()


def build():
    body()
    head()
    wing()
    for count in range(1, 4):
        crest(count)
    return parts
