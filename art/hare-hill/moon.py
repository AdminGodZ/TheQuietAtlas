"""The moon, close enough to count its craters."""

import bmesh
import numpy as np
from kit import lay, mesh
from paint import linear
from sculpt import noise, ramp, rows, unit


def build():
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=6, radius=1)
    p = np.array([v.co[:] for v in b.verts], dtype=np.float32)
    faces = [tuple(v.index for v in f.verts) for f in b.faces]
    b.free()
    r = np.random.default_rng(31)
    p = unit(p)
    # Dark seas of old lava, smooth and a little lower than the bright highlands.
    low = noise(p, 0.62, 5) + 0.55 * noise(p, 0.29, 6) + 0.22 * noise(p, 0.12, 7)
    side = p @ unit(rows((-0.25, 0.3, 0.92)))
    sea = ramp(0.02, 0.36, low + 0.28 * side)
    high = 0.003 * noise(p, 0.11, 8) + 0.0022 * noise(p, 0.045, 9)
    lift = high * (1 - 0.75 * sea) - 0.007 * sea
    tone = np.zeros(len(p))
    count = 420
    size = np.clip(0.021 * r.pareto(1.35, count) + 0.02, 0.02, 0.21)
    at = unit(r.normal(size=(count, 3)))
    for i, (c, s) in enumerate(zip(at, size)):
        d = np.linalg.norm(p - c, axis=1) / s
        near = d < 3.4
        if not near.any():
            continue
        q = d[near]
        # Later floods have drowned most craters of the seas.
        fresh = np.where(sea[near] > 0.5, 0.35 if s > 0.05 else 0.7, 1)
        bowl = np.where(q < 1, np.maximum(q * q - 1, -0.62), 0)
        rim = 0.36 * np.exp(-(((q - 1.03) / 0.17) ** 2)) + 0.1 * np.exp(-((q - 1) ** 2) / 0.5) * (q > 1)
        peak = 0.3 * np.exp(-((q / 0.16) ** 2)) * (s > 0.085)
        lift[near] += fresh * 0.115 * s**0.86 * (0.62 * bowl + rim + peak)
        tone[near] += fresh * (0.12 * np.exp(-((q - 1) ** 2) / 0.05) - 0.06 * (q < 0.8))
    # Three young ones still wear their rays.
    for c, s in (((0.32, -0.71, 0.62), 0.075), ((-0.52, 0.12, 0.85), 0.05), ((0.6, 0.42, -0.68), 0.06)):
        c = unit(rows(c))
        d = p - c
        l = np.linalg.norm(d, axis=1)
        u = unit(np.cross(c, rows((0.3, 1, 0.2))))
        a = np.arctan2(d @ np.cross(c, u), d @ u)
        ray = np.maximum(0, np.sin(a * 7 + 2 * np.sin(a * 3))) ** 3 + 0.5 * np.maximum(0, np.sin(a * 17 + 1)) ** 5
        tone += 0.24 * ray * np.exp(-l / 0.34) * ramp(s * 0.9, s * 1.6, l) + 0.24 * np.exp(-((l / (s * 1.5)) ** 2))
    c = np.tile(rows(linear(0xEAE5D6)), (len(p), 1))
    c = lay(c, 0x8D93A6, 0.8 * sea * (0.75 + 0.35 * noise(p, 0.17, 12)))
    c = lay(c, 0xC9C6BD, 0.4 * ramp(-0.2, 0.7, noise(p, 0.08, 13)))
    c = c * (1 + tone + 0.05 * noise(p, 0.03, 14))[:, None]
    mesh("Moon", p * (1 + lift)[:, None], faces, c, "Moon")
