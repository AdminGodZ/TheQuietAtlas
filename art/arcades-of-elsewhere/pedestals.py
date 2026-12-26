"""Five pedestals, one in every world, and the three lights that lie on them.

Three of them hold up a gilded wire in the shape of the light that belongs
there. The other two only offer an empty dish. The rules say who gets what.
"""

import numpy as np
from math import cos, pi, sin, tau
from mason import *
from sculpt import ramp

HIGH = 0.82


def outline(kind, n=96):
    """The edge of a light, in the XY plane around its middle."""
    if kind == "sun":
        a = np.linspace(0, tau, n * 2, endpoint=False)
        r = 0.25 + 0.075 * (0.5 + 0.5 * np.cos(a * 12)) ** 1.5
        return np.stack((r * np.sin(a), r * np.cos(a)), 1)
    if kind == "moon":
        b = np.linspace(-1.02 * pi * 0.72, 1.02 * pi * 0.72, n)
        out = np.stack((-0.3 * np.cos(b), 0.3 * np.sin(b)), 1)
        tip = out[-1]
        c = np.linspace(1, -1, n // 2)[1:-1]
        ang = np.arctan2(tip[1], tip[0] - 0.13)
        r = np.hypot(tip[0] - 0.13, tip[1])
        inner = np.linspace(ang, 2 * pi - ang, n // 2)[1:-1]
        return np.vstack((out, np.stack((0.13 + r * np.cos(inner), r * np.sin(inner)), 1)))
    a = np.arange(16) * tau / 16
    r = np.where(np.arange(16) % 4 == 0, 0.34, np.where(np.arange(16) % 2 == 0, 0.23, 0.105))
    return np.stack((r * np.sin(a), r * np.cos(a)), 1)


def light(kind):
    """The lights themselves, made by a goldsmith. Their middle is the origin."""
    if kind == "sun":
        # The disc is chased: swirling rays around a smooth boss, inside a rim.
        face = ball((0.2, 0.2, 0.13), 144, 72, "gold", 0.6)
        q, a = np.hypot(face.p[:, 0], face.p[:, 1]) / 0.2, np.arctan2(face.p[:, 0], face.p[:, 1])
        swirl = np.cos(a * 18 + 7 * q * np.sign(face.p[:, 2] + 1e-9)) * ramp(0.3, 0.42, q) * (1 - ramp(0.8, 0.9, q))
        lines = np.exp(-(((q - 0.33) / 0.022) ** 2)) + np.exp(-(((q - 0.87) / 0.02) ** 2))
        face.p += face.n * (0.0045 * swirl - 0.006 * lines)[:, None]
        face.v = np.clip(0.66 + 0.3 * swirl - 0.5 * lines + 0.12 * (1 - q), 0, 1)
        parts = [face]
        for k in range(12):
            a = tau * k / 12
            wavy = k % 2 == 1
            pts = []
            for j in range(9):
                t = j / 8
                r = 0.18 + (0.15 if wavy else 0.135) * t
                s = 0.018 * sin(t * tau) if wavy else 0
                pts.append((r * sin(a) + s * cos(a), r * cos(a) - s * sin(a), 0))
            parts.append(tube(pts, [0.036 * (1 - 0.93 * (j / 8) ** 1.2) for j in range(9)], 8, "gold", 0.6, flat=0.55, up=(cos(a), -sin(a), 0)))
        ring = tube([(0.205 * cos(t), 0.205 * sin(t), 0) for t in np.linspace(0, tau, 61)], 0.012, 8, "brass", 0.6, caps=False)
        parts.append(ring)
        for ray in parts[1:-1]:
            ray.v = np.interp(np.hypot(ray.p[:, 0], ray.p[:, 1]), (0.19, 0.25, 0.33), (0.12, 0.5, 0.95))
        return join(parts)
    if kind == "moon":
        edge = outline("moon", 80)
        body = []
        rings = 7
        n = len(edge)
        half = n // 2
        # Swell the crescent between its outer and its inner edge.
        outer = edge[:80]
        inner = edge[80:][::-1]
        u = np.linspace(0, 1, 56)
        o = np.stack([np.interp(u, np.linspace(0, 1, len(outer)), outer[:, k]) for k in (0, 1)], 1)
        i = np.stack([np.interp(u, np.linspace(0, 1, len(inner)), inner[:, k]) for k in (0, 1)], 1)
        i[0], i[-1] = o[0], o[-1]
        m = 17
        p = np.zeros((56, m, 3))
        for j in range(m):
            a = tau * j / (m - 1)
            w = 0.5 - 0.5 * cos(a)
            p[:, j, :2] = o + (i - o) * w
            p[:, j, 2] = np.linalg.norm(i - o, axis=1) * 0.36 * sin(a)
        c = p.mean(1, keepdims=True)
        normal = unit(p - c + np.array((0, 0, 1e-6)))
        whole = grid(p, normal, "silver", 0.6)
        # Seas and craters, hammered lightly into the metal.
        dents = noise(whole.p, 0.075, 3)
        whole.p += whole.n * (0.004 * np.minimum(0, dents))[:, None]
        whole.v = np.clip(0.62 + 0.42 * np.minimum(0.1, dents) + 0.12 * noise(whole.p, 0.03, 8), 0, 1)
        return whole
    # A star of sixteen long facets on each side.
    e = outline("star")
    p, n, f = [], [], []
    for s in (1, -1):
        for k in range(16):
            a, b = np.append(e[k], 0), np.append(e[(k + 1) % 16], 0)
            top = np.array((0, 0, 0.115 * s))
            m = unit(np.cross(a - top, b - top))
            m = m if m[2] * s > 0 else -m
            f.append((len(p), len(p) + 1, len(p) + 2))
            p += [top, a, b]
            n += [m] * 3
    whole = Shape(p, n, f, "star", 0.6)
    # One side of every ray is dark, like the rose on an old sea chart.
    whole.v = np.repeat([0.92 if (k + (s < 0)) % 2 else 0.2 for s in (1, -1) for k in range(16)], 3).astype(float)
    return whole


def build(dims):
    lights = ("sun", "moon", "star")
    kinds = [lights[dims["home"].index(w)] if w in dims["home"] else None for w in range(dims["worlds"])]
    for w, at in enumerate(dims["pedestals"]):
        # Worlds can keep their pedestals on the same square, each its own.
        square = dims["squares"][at]
        (x, z), y = square["plinth"], square["y"]
        parts = [
            block((0.62, 0.1, 0.62), 0.02, 9, "border", 0.5).move((0, 0.05, 0)),
            block((0.5, 0.06, 0.5), 0.02, 9, "trim", 0.55).move((0, 0.13, 0)),
        ]

        def flutes(a, h):
            return 1 - 0.055 * np.clip(np.cos(a * 14), 0, 1) ** 0.7 * (0.2 < h < HIGH - 0.12)

        parts.append(
            lathe([(0.215, 0.16), (0.225, 0.18), (0.215, 0.205), (0.19, 0.21), (0.185, 0.225), (0.172, HIGH - 0.13), (0.176, HIGH - 0.115), (0.2, HIGH - 0.1), (0.2, HIGH - 0.08), (0.24, HIGH - 0.04), (0.25, HIGH - 0.03)], 112, "marble", 0.6, wave=flutes)
        )
        parts.append(block((0.56, 0.07, 0.56), 0.022, 9, "trim", 0.6).move((0, HIGH, 0)))
        dish = lathe([(0.1, 0), (0.13, 0.015), (0.2, 0.05), (0.235, 0.085), (0.23, 0.095), (0.18, 0.065), (0.0, 0.035)], 36, "brass", 0.55)
        parts.append(dish.move((0, HIGH + 0.035, 0)))
        shape = join(parts).move((x, y, z), turn((0, 1, 0), 0.62))
        put(shape, "Fine", 1 << w)
        if kinds[w]:
            e = outline(kinds[w])
            if kinds[w] != "star":
                e = e * 1.1
            else:
                e = e * 1.13
            line = np.column_stack((e, np.zeros(len(e))))
            line = np.vstack((line, line[:2]))
            wire = [tube(line, 0.0125, 8, "gold", 0.62, caps=False)]
            foot = e[:, 1].min()
            wire.append(tube([(0, foot - 0.09, 0), (0, foot + 0.01, 0)], 0.0125, 8, "gold", 0.6))
            up = HIGH + 0.115 - foot + 0.03
            put(join(wire).move((x, y + up, z), turn((0, 1, 0), 0.62)), "Fine", 1 << w)
    for k, kind in enumerate(lights):
        put(light(kind), "Fine", node=f"Light{k}")
