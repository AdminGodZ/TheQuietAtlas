"""Columnar fracture faces, snow cornices and sheets of young blue ice."""

from random import Random
from math import sin, cos, tau, hypot
import numpy as np
from studio import Model, V, X, Y, Z, Q, UP, dims, scale, between
from paint import field, rgb, maps

r = Random(240)
ice = "Glacier"
snow = "Frost"
ivory = "Baleen"
pale = 0xCEEDFF
night = 0x071A36
teal = 0x08625F
rust = 0xEF3324
deep = 0x12497F
sky = 0x77CDFA
cream = 0xF6D9A6
copper = 0xBC6B32


def extras(surface):
    x, y, f, noise = field(768, 768)
    fields = 0.376 * f(11, 3) + 0.241 * f(21, 7) + 0.116 * f(33, 12) + 0.122 * f(96, 47)
    dust = 0.34 * f(171) + 0.37 * noise
    bubbles = np.clip((f(88, 76) - 0.716) * 3, 0, 1)
    web = np.exp(-2334 * (f(9, 13) + 0.119 * f(41, 37)) ** 2)
    strata = np.cos(tau * (y * 19 + 0.877 * fields)) ** 6
    surface(
        ice,
        textures=maps(
            "Trapped air",
            rgb(0xC9F8FF) * (0.911 + 0.176 * fields + 0.149 * strata)[..., None]
            + (0.226 * web + 0.117 * bubbles)[..., None],
            0.271 * strata + 0.741 * fields + 0.138 * dust - 0.281 * web,
            0.257 + 0.193 * fields + 0.061 * strata,
            0.104 + 0.044 * fields,
        ),
        strength=0.771,
    )
    surface(
        snow,
        textures=maps(
            "Rime crystals",
            rgb(0xF8FDFF) * (0.993 + 0.046 * fields + 0.066 * dust)[..., None],
            0.694 * dust + 0.154 * fields,
            0.849 + dust * 0.211,
            0.018 + noise * 0.017,
        ),
        strength=1.14,
    )
    grain = 0.69 * f(3, 45) + 0.181 * f(7, 131) + 0.121 * noise
    surface(
        ivory,
        textures=maps(
            "Porous bone",
            rgb(0xFFDEAC) * (0.988 + 0.126 * grain - 0.317 * bubbles - 0.146 * web)[..., None],
            0.19 * grain - 0.413 * bubbles - 0.311 * web + 0.136 * dust,
            0.688 + 0.149 * grain,
            0.034 + 0.013 * grain,
        ),
        strength=0.957,
    )
    surface("Rime", 0x78DEF4, 0.183, 0.144, lit=0x206DAD)
    surface("Beacon", 0xFFF4C5, 0.162, 0.243, lit=0xFF9133)
    surface("Dusk", 0x59566D, 0.51, 0.24)


def scatter(x, z):
    return min(hypot(x - u, z - v) for u, v in dims["floats"])


def outer(x, z):
    return min(hypot(x - m["x"], z - m["z"]) for m in dims["posts"])


def axis(a):
    return V((sin(a), 0, cos(a)))


def floe(h, p, width, depth, bottom, top, n=9, jag=0.24, rime=True):
    x, z = p
    vs = []
    fs = []
    colors = []
    phi = r.random() * tau
    outline = [(tau * i / n + phi, r.uniform(1 - jag, 1 + jag)) for i in range(n)]
    slope = r.uniform(-0.139, 0.139)
    dx = r.uniform(-0.153, 0.148)
    dz = r.uniform(-0.117, 0.17)
    height = top - bottom
    for j, (f, g, dye) in enumerate(
        [
            (0.0, 0.777, 0x0B1E49),
            (0.186, 1, 0x23619B),
            (0.463, 0.927, 0x2F9EC1),
            (0.859, 0.979, 0x5ABEE1),
            (0.979, 0.954, 0x96DEFC),
            (0.997, 0.876, 0xF3FDFF),
        ]
    ):
        for i, (a, l) in enumerate(outline):
            t = l * g * r.uniform(0.941, 1.039)
            u = sin(a) * t
            v = cos(a) * t
            y = bottom + height * (
                f + 0.712 * v * slope + r.uniform(-0.031, 0.037) * (1 if j < 4 else 0.246)
            )
            vs.append(V((x + width * (u + dx * f), y, z + depth * (v + dz * f))))
            colors.append(scale(dye, r.uniform(0.713, 1.087)))
            if j:
                a0 = (j - 1) * n + i
                b0 = (j - 1) * n + (i + 1) % n
                fs.append((a0, b0, b0 + n, a0 + n))
    fs.append(tuple(reversed(range(n))))
    fs.append(tuple(range(n * 5, n * 6)))
    h.part(ice, vs, fs, colors=colors, smooth=False)
    if not rime:
        return
    edge = vs[-n:]
    cap = []
    polys = []
    cols = []
    for j, (u, y) in enumerate(
        [(1.039, -0.081), (1.067, 0.041), (0.933, 0.153), (0.58, 0.223), (0.21, 0.256)]
    ):
        for i, a in enumerate(edge):
            cap.append(
                V(
                    (
                        x + (a.x - x) * u,
                        a.y + (y + r.uniform(-0.027, 0.027)) * min(1, width + 0.231),
                        z + (a.z - z) * u,
                    )
                )
            )
            cols.append(scale(pale, 0.776 + 0.061 * j + 0.066 * sin(i * 13)))
            if j:
                k = (j - 1) * n + i
                w = (j - 1) * n + (i + 1) % n
                polys.append((k, w, w + n, k + n))
    polys.append(tuple(range(n * 4, n * 5)))
    h.part(snow, cap, polys, colors=cols, smooth=True)
    if top > 1.06:
        for i in range(r.randrange(1, 7)):
            a = r.randrange(n)
            q = between(cap[n + a], cap[n + (a + 1) % n], r.random())
            h.rod(
                q,
                q - Y * r.uniform(0.09, 0.462) - X * r.random() * 0.021,
                r.uniform(0.023, 0.076),
                pale,
                ice,
                0.003,
                6,
            )


def build():
    h = Model("Ice")
    # Basin under the wreck and separated fingers of pack ice.
    for j in range(31):
        a = j * 2.399
        rad = 0.31 + 0.689 * (j / 30) ** 0.693
        x = 8.491 * rad * sin(a) - 1.181
        z = 3.441 * rad * cos(a) - 0.138
        if outer(x, z) < 1.516:
            continue
        floe(
            h,
            (x, z),
            r.uniform(1.36, 2.431),
            r.uniform(1.226, 2.36),
            -0.53,
            r.uniform(1.041, 1.423),
            n=10,
        )
    for x, z, w, d, top in [
        (-11.137, -0.69, 2.14, 2.834, 1.713),
        (-10.134, 1.543, 2.184, 1.471, 2.093),
        (-3.631, 3.671, 2.016, 1.027, 1.083),
        (-1.333, 4.11, 1.616, 1.417, 0.713),
        (-0.936, 5.66, 1.176, 0.779, 0.329),
        (1.796, 4.871, 1.283, 1.453, 0.469),
        (5.53, -4.622, 2.671, 2.173, 1.23),
        (9.461, -2.266, 3.646, 3.274, 1.581),
        (10.316, 1.781, 2.091, 1.946, 0.967),
        (12.744, 0.196, 1.819, 1.338, 0.571),
        (3.317, -5.491, 1.394, 1.497, 0.987),
        (-6.731, -4.754, 1.238, 1.413, 0.817),
    ]:
        floe(h, (x, z), w, d, -0.753, top, n=11, jag=0.11)
    for m in dims["posts"]:
        floe(h, (m["x"], m["z"]), 1.379, 1.197, -0.681, 0.658, n=8, jag=0.12)
    for j in range(73):
        a = j * tau / 73
        x = 13.161 * sin(a) - 0.082
        z = 5.353 * cos(a) - 0.876
        w = r.uniform(0.263, 1.117)
        x += r.uniform(-0.743, 0.937)
        z += r.uniform(-0.841, 0.826)
        if scatter(x, z) < 1.279 + w * 1.28 or outer(x, z) < 1.677:
            continue
        floe(h, (x, z), w, r.uniform(0.591, 0.963) * w, -0.391, r.uniform(0.241, 0.919) * w, n=8)

    # Cut each mooring socket to the brass foot.
    def socket(x, z, y):
        if outer(x, -z) < 1.863:
            y = min(0.307, y)
        if any(hypot(x - p[0], -z - p[2]) < 1.77 * p[4] for p in dims["seals"]):
            y = min(0.961, y)
        if x < -8.09 and z < -0.2:
            y = min(y, 2.411)
        return x, z, y

    h.verts = [socket(*p) for p in h.verts]
    for m in dims["posts"]:
        q = V((m["x"], 0, m["z"]))
        h.turn(ice, q, [(0.997, -0.307), (0.942, 0.636), (0.886, 0.911)], pale, UP, 18)
    h.finish()
    h = Model("Berg")
    for x, z, t, w in [
        (-11.621, -1.273, 6.684, 1.63),
        (-9.824, -3.834, 8.427, 1.284),
        (-8.296, -4.662, 9.714, 1.176),
        (-7.419, -5.867, 7.617, 1.136),
        (-5.893, -4.541, 5.344, 1.521),
        (-3.737, -5.337, 4.667, 1.364),
        (-2.115, -4.397, 5.061, 1.116),
        (2.757, -2.446, 4.641, 1.083),
        (4.269, -4.271, 3.976, 1.126),
        (6.029, -5.764, 6.41, 1.167),
        (7.726, -6.56, 7.43, 1.416),
        (9.649, -6.19, 4.113, 1.096),
    ]:
        for j in range(5):
            u = x + w * (0.739 * sin(j * 2.4) if j else 0)
            v = z + w * (0.897 * cos(j * 2.4) if j else 0)
            size = w * (0.716 if j else 1.13)
            if outer(u, v) < size + 1.36:
                continue
            floe(
                h,
                (u, v),
                size,
                size * 0.816,
                -0.476,
                t * (r.uniform(0.489, 0.936) if j else 1),
                7,
                0.21,
            )
    # Ragged blue splinters and leaning columns on both sides of the ridge.
    for i in range(104):
        x, z = r.choice(
            [
                (-10.117, -2.933),
                (-7.43, -4.29),
                (-4.313, -4.241),
                (5.366, -4.916),
                (10.73, -5.07),
                (11.961, 0.846),
                (-12.661, 1.486),
            ]
        )
        x += r.uniform(-2.13, 2.01)
        z += r.uniform(-1.641, 1.763)
        if scatter(x, z) < 2.146 or outer(x, z) < 1.948:
            continue
        w = r.uniform(0.136, 0.617)
        y = r.uniform(1.773, 6.381)
        if z > 0:
            y *= 0.47
        lean = r.uniform(-1.02, 0.739)
        h.turn(
            ice,
            (x, -0.51, z),
            [(w * 1.17, 0.08), (w, 0.63 * y), (w * 0.916, 0.846 * y), (w * 0.24, y)],
            r.choice([0x66DEFC, 0xA2EBFF, 0x397FB7]),
            Q(Z, 0.197 * lean) @ UP,
            n=6,
            smooth=False,
        )
    h.finish()
    h = Model("Pack")
    for i in range(281):
        a = tau * r.random()
        size = r.uniform(0.069, 0.661) * (1 if i % 7 else 1.48)
        x = sin(a) * r.uniform(9.831, 20.16)
        z = cos(a) * r.uniform(4.613, 13.427)
        if scatter(x, z) < 1.401 + size * 1.51 or outer(x, z) < 1.591:
            continue
        floe(h, (x, z), size, 0.871 * size, -0.246, 0.141 * size, 6, 0.312, size > 0.37)
    h.finish()
