"""Layered travertine, natural weirs and cedar paths down to the lake."""

from math import sin, cos, tau, pi
from random import Random
from studio import dims, Model, Q, Z, UP, V, scale, white, B, C, G, TIM, I
from inn import post, rail, lantern, ink, red, wine

r = Random(6725)
stone = "Stone"
grass = 0x789331
dry = [0xBCAF87, 0xB5977A, 0x8E8D7F, 0x596F6A, 0x7C8077, 0x78735B, 0x9E8569, 0xBCAB92]
wet = [0x415451, 0x4E5551, 0x5D786E, 0x465F59, 0x635944]


def rock(h, x, y, z, w, t, d, colour=None, n=9, moss=False):
    # Split, water-worn blocks with tilted strata and softened edges.
    if not colour:
        colour = r.choice(dry)
    vs = []
    colors = []
    fs = []
    offset = r.uniform(0, tau)
    dx, dz = r.uniform(-0.147, 0.147), r.uniform(-0.13, 0.13)
    rough = [r.uniform(0.807, 1.193) for i in range(n)]
    for j, (height, radius, tint) in enumerate(
        [
            (-1, 0.697, 0.348),
            (-0.51, 1, 0.607),
            (0.533, 0.994, 0.844),
            (0.866, 0.808, 0.932),
            (0.997, 0.563, 1.032),
        ]
    ):
        for i in range(n):
            a = tau * i / n + offset
            k = radius * rough[i] * r.uniform(0.916, 1.11)
            u = cos(a) * k
            v = sin(a) * k
            vs.append(
                (
                    x + w * (u + dx * height),
                    y + t * (height + dz * u + dx * v + r.uniform(-0.062, 0.062)),
                    z + d * (v + dz * height),
                )
            )
            col = colour
            if moss and j >= 3 and (j == 4 or r.random() < 0.63):
                col = r.choice([0x688340, 0x899C36, 0x73912F, 0x536B34])
            colors.append(scale(col, tint * r.uniform(0.808, 1.111)))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((a, a + n, b + n, b))
    fs.extend([tuple(range(n)), tuple(reversed(range(n * 4, n * 5)))])
    h.part(stone, vs, fs, colors=colors, smooth=True)


def weir(i, a):
    spec = dims["baths"][i]
    x, y, z = spec["center"]
    rx = spec["rx"]
    rz = spec["rz"]
    return V((x + rx * cos(a), y, z + rz * sin(a)))


def sluice(i, a):
    u = weir(i, a)
    return min(
        (
            (u - weir(i, m["angle"])).length - m["width"] * 0.5
            for m in dims["drops"]
            if m["source"] == i
        ),
        default=999,
    )


def pools(h):
    for i, b in enumerate(dims["baths"]):
        x, y, z = b["center"]
        rx = b["rx"]
        rz = b["rz"]
        n = 106 if i == 0 else 74
        # Closed floor, wet inner arc, mineral crust and darker shelves.
        vs = []
        fs = []
        color = []
        courses = [
            (0.81, -0.784, 0x286D69),
            (1.016, -0.576, 0x43766D),
            (1.004, -0.176, 0x468584),
            (1.002, 0.028, 0x7F9684),
            (1.015, 0.078, 0xD1BC94),
            (1.094, 0.122, 0xB3AB84),
            (1.12, -0.031, 0x9B936D),
            (1.143, -0.379, 0x858063),
            (1.123, -0.71, 0x80695B),
        ]
        for j, (rad, dy, col) in enumerate(courses):
            for k in range(n):
                a = k * tau / n
                off = rad + (r.uniform(-0.026, 0.038) if j > 4 else 0.003 * sin(18 * a))
                f = dy if j < 3 else min(dy, -0.136 + max(0, sluice(i, a)) * 0.615)
                vs.append((x + rx * cos(a) * off, y + f, z + rz * sin(a) * off))
                color.append(scale(col, r.uniform(0.749, 1.071)))
                if j:
                    b0 = (j - 1) * n + k
                    c = (j - 1) * n + (k + 1) % n
                    fs.append((b0, c, c + n, b0 + n))
        fs.append(tuple(reversed(range(n))))
        h.part(stone, vs, fs, colors=color, smooth=True)
        # Rim stones leave the spillways open. There is a distinct high
        # bank behind every bath and a low edge at the water's outfall.
        count = int(pi * (rx + rz) / 0.489)
        for j in range(count):
            a = tau * (j + r.uniform(-0.21, 0.21)) / count
            u = weir(i, a)
            normal = (u - V((x, y, z))).normalized()
            gap = sluice(i, a)
            if gap > 0.286:
                amount = r.uniform(0.17, 0.44) * (0.68 + max(0, -sin(a)))
                p = u + normal * (0.175 + amount * 0.336)
                if not (i == 0 and p.z < 3.69 and abs(p.x) < 3.2):
                    rock(
                        h,
                        p.x,
                        y + 0.022,
                        p.z,
                        0.409,
                        amount,
                        0.373,
                        r.choice(dry),
                        9,
                        r.random() < 0.691,
                    )
            for k in range(2 if i in [1, 2] else 1):
                depth = 0.333 + r.uniform(0.33, 0.664)
                p = u + normal * (0.237 + 0.114 * k)
                if gap > -0.226:
                    rock(
                        h,
                        p.x,
                        y - depth - 0.437 * k,
                        p.z,
                        r.uniform(0.351, 0.581),
                        r.uniform(0.326, 0.561),
                        r.uniform(0.354, 0.595),
                        r.choice(wet),
                        8,
                        True,
                    )
        # A foundation of weathered limestone down to the lake.
        rock(h, x, y * 0.5 - 0.391, z, rx * 0.941, y * 0.5 - 0.318, rz * 0.947, 0x6A705C, n=22)
        for j in range(count):
            a = tau * j / count
            p = weir(i, a)
            if sluice(i, a) > 0.427:
                height = r.uniform(0.365, 0.688) * y
                rock(
                    h,
                    p.x,
                    height * 0.5 - 0.164,
                    p.z,
                    0.652,
                    height * 0.652,
                    0.68,
                    r.choice(wet),
                    r.choice([7, 8, 9]),
                    True,
                )


def crag():
    h = Model("Foundations")
    # Under the central plinth and the path to the workshop.
    rock(h, 0, 0.449, -1.18, 4.396, 1.189, 4.234, 0x5A6849, 24, True)
    h.turn(
        stone,
        (0, 0, -1.071),
        [(3.11, 0.479), (3.291, 1.332), (3.122, 1.511), (2.97, 1.701), (2.94, 1.955)],
        0x767257,
        UP,
        53,
    )
    for i in range(28):
        t = tau * i / 28
        rock(
            h,
            cos(t) * 3.17,
            1.358,
            -1.07 + sin(t) * 3.19,
            0.76,
            r.uniform(0.562, 0.759),
            0.723,
            None,
            10,
            True,
        )
    for x, y, z, w, d in [
        (-5.229, 2.74, -1.91, 1.91, 2.093),
        (-7.07, 2.68, -1.642, 1.79, 1.71),
        (-8.326, 3.389, -2.625, 1.617, 1.377),
        (-5.488, 1.762, 0.854, 2.632, 1.732),
        (-6.017, 1.687, -3.749, 1.92, 1.778),
        (4.027, 2.127, 1.612, 1.221, 1.616),
        (4.193, 1.477, -1.664, 1.212, 2.111),
        (6.683, 1.582, -1.318, 2.221, 2.158),
        (8.822, 1.58, -1.176, 1.817, 2.277),
        (6.136, 1.391, -3.581, 1.958, 1.744),
        (4.352, 1.406, 5.279, 1.617, 1.751),
        (-3.941, 1.147, -4.46, 1.959, 1.71),
        (4.319, 1.046, -4.702, 1.947, 1.315),
    ]:
        rock(h, x, y * 0.5 - 0.071, z, w, y * 0.5 + 0.112, d, 0x59703E, 15, True)
        for i in range(13):
            a = i * tau / 13
            size = r.uniform(0.417, 0.9)
            height = y * r.uniform(0.61, 1.13)
            if z < -3 and abs(x) < 5:
                height *= 0.66
            rock(
                h,
                x + w * 0.842 * cos(a),
                height * 0.41 - 0.08,
                z + d * 0.85 * sin(a),
                size,
                height * 0.613,
                size * 0.892,
                r.choice(wet),
                9,
                True,
            )
    h.finish()
    h = Model("Stonework")
    pools(h)
    h.finish()
    h = Model("Shore")
    for x, z, s in [
        (-9.21, 3.249, 1.31),
        (-7.17, 5.49, 0.831),
        (-6.44, 6.9, 0.788),
        (-4.754, 7.539, 0.58),
        (-0.815, 8.187, 0.402),
        (2.594, 7.032, 0.787),
        (8.595, 5.416, 0.567),
        (9.452, 3.746, 0.739),
        (10.331, 1.052, 0.911),
        (10.812, -1.479, 0.655),
        (8.353, -4.77, 0.872),
        (6.414, -5.741, 0.652),
        (-5.217, -6.457, 0.87),
        (-7.432, -4.972, 1.027),
        (-10.432, -2.649, 1.128),
        (-10.112, 2.276, 0.917),
    ]:
        for j in range(13):
            k = s * (1 - j / 16) * r.uniform(0.749, 1.224)
            u = x + cos(j * 2.4) * s * j * 0.172
            v = z + sin(j * 2.4) * s * j * 0.149
            rock(
                h,
                u,
                k * 0.112 - 0.054,
                v,
                k,
                k * r.uniform(0.427, 1.379),
                k * 0.992,
                r.choice(wet),
                8,
                j < 7,
            )
    h.finish()


def paths():
    h = Model("Boardwalk")
    # A side landing, with a flight to the south dock and one around the
    # back wall of the inn. Individual sleepers sit on paired stringers.
    for i in range(12):
        h.box(
            (3.997 + (0.416 if i > 5 else 0), 3.364, 4.021 - i * 0.244),
            (2.322 if i < 6 else 1.468, 0.137, 0.239),
            r.uniform(0.626, 0.941),
            TIM,
            d=0.011,
        )
    for x in [3.075, 4.868]:
        h.box((x, 3.23, 3.249), (0.13, 0.153, 1.896), 0.484, TIM, 0.013)
        for z in [2.691, 3.838]:
            post(h, x, z, 1.076, 3.237, 0.098, False)
        h.beam((x, 3.187, 3.762), (x + 0.118, 1.738, 5.976), 0.162, 0.177, 0.751, TIM, 0.016)
    rail(h, (2.86, 3.44, 2.662), (3.818, 3.44, 2.662), 4)
    rail(h, (5.046, 3.44, 1.413), (5.046, 3.44, 4.175), 10)
    for i in range(10):
        y = 3.13 - i * 0.192
        z = 4.227 + i * 0.235
        h.box((4.196, y, z), (1.762, 0.136, 0.254), r.uniform(0.661, 0.96), TIM, 0.014)
        for sign in [-1, 1]:
            x = 4.2 + 0.779 * sign
            h.box((x, y + 0.275, z), (0.085, 0.621, 0.085), 0.572, TIM, 0.008)
            h.bolt((x - sign * 0.111, y + 0.073, z), 0.023, B, UP)
    for x in [3.421, 4.979]:
        h.beam((x, 3.725, 4.127), (x, 1.902, 6.347), 0.101, 0.107, red, C, 0.016)
        h.beam((x, 3.119, 4.065), (x, 1.216, 6.376), 0.184, 0.155, 0.451, TIM, 0.018)
    for i in range(20):
        z = 1.183 - i * 0.298
        y = 3.363 - 0.127 * i
        h.box((4.553, y, z), (1.397, 0.142, 0.31), r.uniform(0.53, 0.927), TIM, 0.014)
        if i % 3 == 0:
            for x in [3.946, 5.181]:
                post(h, x, z, 0.09, y + 0.419, 0.077, False)
    for x in [3.946, 5.181]:
        h.beam((x, 3.841, 1.272), (x, 1.382, -4.53), 0.088, 0.097, red, C)
        h.beam((x, 3.164, 1.19), (x, 0.71, -4.533), 0.17, 0.16, 0.511, TIM)
    for i in range(10):
        h.box(
            (4.31, 1.07, 6.451 + i * 0.245),
            (2.441, 0.121, 0.241),
            r.uniform(0.61, 0.876),
            TIM,
            d=0.009,
        )
    for d in [-1, 1]:
        h.box((4.31 + d * 0.857, 0.952, 7.496), (0.152, 0.164, 2.63), 0.431, TIM)
        for z in [6.773, 8.532]:
            post(h, 4.31 + d * 1.01, z, -0.088, 1.287, 0.114, False)
    h.finish()
    h = Model("Torii", (4.292, 1.121, 7.292))
    for d in [-1, 1]:
        x = d * 1.007
        h.rod((x, 0, 0), (x * 0.923, 2.675, 0), 0.119, red, C, 0.091, n=16)
        h.turn(
            I,
            (x, 0, 0),
            [(0.166, 0), (0.164, 0.091), (0.149, 0.123), (0.131, 0.579)],
            white,
            UP,
            n=14,
        )
        h.pipe((x, 0.556, 0), 0.133, 0.024, white, B, UP, n=15)
        lantern(h, d * 1.358, 2.493, 0.021, 0.189)
    h.box((0, 2.079, 0), (2.56, 0.153, 0.156), red, C, 0.012)
    h.box((0, 2.551, 0), (2.996, 0.181, 0.273), red, C, 0.015)
    h.box((0, 2.307, 0.041), (0.347, 0.391, 0.178), white, B, 0.019)
    h.box((0, 2.307, 0.143), (0.301, 0.354, 0.07), ink, C, 0.019)
    h.pipe((0, 2.311, 0.19), 0.087, 0.019, white, G, n=22)
    for y, th, col in [(2.693, 0.089, wine), (2.81, 0.121, ink)]:
        for j in range(-8, 8):

            def top(k):
                return (k * 0.209, y + 0.144 * (k / 8) ** 4, 0)

            h.beam(top(j), top(j + 1), th, 0.419, col, C, 0.008)
    h.finish()
    h = Model("Bridge", (7.378, 0, 6.767))
    for d in [-1, 1]:
        for z in [d * 0.646]:
            for j in range(-10, 10):

                def span(k, y):
                    return (k * 0.191, y + 0.533 * (1 - (k / 10) ** 2), z)

                h.beam(span(j, 0.902), span(j + 1, 0.902), 0.254, 0.17, wine, C, d=0.014)
                h.beam(span(j, 1.752), span(j + 1, 1.752), 0.096, 0.106, red, C, d=0.006)
                if j % 2 == 0:
                    h.beam(span(j, 1.03), span(j, 1.816), 0.077, 0.073, red, C, 0.005)
                if j % 4 == 0:
                    h.ball(span(j, 1.873), (0.063, 0.081, 0.063), white, G, n=9, k=5)
    for j in range(-10, 11):
        h.box(
            (j * 0.188, 1.074 + 0.533 * (1 - (j / 10.3) ** 2), 0),
            (0.191, 0.108, 1.451),
            r.uniform(0.62, 1.05),
            TIM,
            0.009,
            Q(Z, -0.052 * j),
        )
    for i in [-1, 1]:
        for d in [-1, 1]:
            post(h, i * 1.884, d * 0.627, -0.162, 1.874, 0.101)
    h.finish()


def build():
    crag()
    paths()
