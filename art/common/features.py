"""Eyes and ears for the animals that sculpt.py takes the skin of."""

import numpy as np
from math import cos, pi, sin, tau
from random import Random
from sculpt import unit
from studio import Model


def eyeball(
    name, at, turn, head, r, iris, slit=0.32, spark=(0.0085, (0.0042, 0.0046, 0.0014)),
    pupil=0.355, material="Lacquer",
):
    """A wet eye. The iris is painted from its inner, outer and rim colours.

    The spark is a highlight, given as its offset from the middle and its size.
    Pupil is the angle from the forward axis to its edge, in radians.
    """
    h = Model(name, at, turn, head)
    rings = [0, 0.16, 0.3, 0.355, 0.39, 0.46, 0.54, 0.62, 0.68, 0.72, 0.78, 0.9, 1.1, 1.5]
    k = 56
    points, tones, faces = [], [], []
    lit = Random(5)
    streak = [lit.random() for _ in range(k)]
    inner, outer, rim = iris
    for j, a in enumerate(rings):
        # Dilate the pupil without displacing the outer rim of the iris.
        shift = (pupil - 0.355) * max(0, min(a / 0.355, (0.72 - a) / 0.365))
        for i in range(k):
            t = tau * i / k
            # The pupil is an upright oval, open for the evening light.
            squeeze = 1 - slit * abs(cos(t)) ** 1.5 * (a < 0.37)
            b = (a + shift) * squeeze
            points.append((r * sin(b) * cos(t), r * sin(b) * sin(t), r * cos(b)))
            if a <= 0.355:
                tone = (0.004, 0.003, 0.003)
            else:
                u = min(1, (a - 0.355) / 0.36)
                mix = [o + (q - o) * (1 - u) ** 0.8 for q, o in zip(inner, outer)]
                w = max(0, min(1, (a - 0.64) / 0.08))
                shade = 0.62 + 0.6 * streak[i] * sin(pi * min(1, u)) + 0.3 * max(0, -sin(t))
                tone = tuple((m + (q - m) * w) * shade for m, q in zip(mix, rim))
            tones.append(tone)
            if j:
                b0, b1 = (j - 1) * k + i, (j - 1) * k + (i + 1) % k
                faces.append((b0, b0 + k, b1 + k, b1) if j > 1 else (b0, b0 + k, b1 + k))
    h.part(material, points, faces, colors=tones, smooth=True)
    aside, size = spark
    h.ball((-aside, aside, r * 0.95), size, 0xFFF8E8, material, n=12, k=6)
    return h.finish()


def cup(s, high, wide, taper=1.75, blunt=0.86, depth=0.07, lean=0.018, tall=34, across=27):
    """An open ear as (points, faces, normals, height, breadth, inside).

    Height runs from 0 at the root to 1 at the tip, and breadth from -1 to 1
    between the two edges. The second half of the points is the back.
    """
    front, back, info = [], [], []
    for j in range(tall):
        f = j / (tall - 1)
        # A rounded tip, a full outer edge and a straighter inner one.
        w = wide * max(0, 1 - f**taper) ** blunt * (0.98 + 0.16 * sin(pi * min(1, f * 1.3)) ** 1.2)
        for i in range(across):
            a = 2 * i / (across - 1) - 1
            bulge = 1.13 if a * s > 0 else 0.9
            x = w * a * bulge + s * lean * f * f
            y = high * f - 0.05
            deep = (1 - a * a) ** 0.62 * (depth * (1 - f) ** 0.7 + 0.006)
            z = -deep + 0.022 * sin(pi * f) - 0.03 * f * f + 0.012 * a * a * (1 - f)
            thick = 0.0085 * (1 - a * a) ** 0.4 * (1 - 0.6 * f) + 0.0012
            front.append((x, y, z))
            back.append((x, y - 0.002 * f, z - thick))
            info.append((f, a))
    quads = []
    for j in range(tall - 1):
        for i in range(across - 1):
            q = j * across + i
            quads += [(q, q + 1, q + across + 1), (q, q + across + 1, q + across)]
    m = len(front)
    p = np.array(front + back)
    faces = quads + [(b + m, a + m, c + m) for a, b, c in quads]
    n = np.zeros_like(p)
    for f in faces:
        v = np.cross(p[f[1]] - p[f[0]], p[f[2]] - p[f[0]])
        for i in f:
            n[i] += v
    f, a = np.tile(np.array(info), (2, 1)).T
    return p, faces, unit(n), f, a, np.r_[np.ones(m), np.zeros(m)]
