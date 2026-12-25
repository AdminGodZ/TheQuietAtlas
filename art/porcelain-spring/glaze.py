"""Brushwork for a single continuous piece of blue-and-white china.

Each motif is laid out on the unrolled belly of the pot. Layer washes and
reserve the paper white of the porcelain, then feather the cobalt and glaze.
"""

import numpy as np
from math import pi, tau, sin, cos, hypot, ceil
from random import Random
from paint import field, mix, rgb, maps, create_palette, cedar, burnished, bark, ceramic, image


def mural():
    W, H = 4096, 1024
    page = np.zeros((H, W), dtype=np.float32)
    rng = Random(81977)

    def spot(x, y, rx, ry, t, ink):
        c, s = cos(t), sin(t)
        a, b = ceil(abs(rx * c) + abs(ry * s) + 1), ceil(abs(rx * s) + abs(ry * c) + 1)
        x = x % W
        for X in (x, x + W if x < a else x - W) if x < a or x > W - a else (x,):
            i, j = max(0, int(X) - a), max(0, int(y) - b)
            r, k = min(W, int(X) + a + 2), min(H, int(y) + b + 2)
            if i >= r or j >= k:
                continue
            v, u = np.ogrid[j:k, i:r]
            u = u - X
            v = v - y
            d = ((u * c + v * s) / rx) ** 2 + ((v * c - u * s) / ry) ** 2
            m = np.clip((1 - d) * (0.853 + 0.53 * min(rx, ry)), 0, 1)
            A = page[j:k, i:r]
            A += (ink - A) * m

    def brush(line, w, ink):
        for i, ((x, y), (u, v)) in enumerate(zip(line, line[1:])):
            dx, dy = u - x, v - y
            r = w if isinstance(w, (int, float)) else w(i / (len(line) - 1))
            spot(x + dx * 0.5, y + dy * 0.5, hypot(dx, dy) * 0.65 + r, r, np.arctan2(dy, dx), ink)

    def curve(a, b, c, d, w, ink, n=23):
        def bez(t):
            f = 1 - t
            return tuple(
                f**3 * i + 3 * t * f * f * j + 3 * t * t * f * k + t**3 * l
                for i, j, k, l in zip(a, b, c, d)
            )

        brush([bez(i / n) for i in range(n + 1)], w, ink)

    def ring(x, y, r, w, ink, start=0, sweep=tau):
        n = max(11, int(r * sweep / 6))
        brush(
            [
                (x + r * cos(start + sweep * i / n), y + r * sin(start + sweep * i / n))
                for i in range(n + 1)
            ],
            w,
            ink,
        )

    def plum(x, y, size, angle):
        r = size
        for i in range(5):
            t = i * tau / 5 + angle
            u, v = x + r * 0.57 * cos(t), y + r * 0.57 * sin(t)
            spot(u, v, r * 0.57, r * 0.436, t, 0.965)
            spot(u, v, r * 0.488, r * 0.363, t, 0.05)
            spot(u, v, r * 0.351, r * 0.275, t, rng.uniform(0.116, 0.336))
        spot(x, y, r * 0.22, r * 0.22, 0, 0.98)
        for i in range(10):
            t = i * tau / 10 + angle
            spot(x + r * 0.338 * cos(t), y + r * 0.338 * sin(t), r * 0.231, r * 0.029, t, 0.847)
            spot(x + r * 0.547 * cos(t), y + r * 0.547 * sin(t), r * 0.053, r * 0.053, t, 0.942)

    def scroll(x, y, f, d):
        for r, th in [(46, 4.6), (36, 2.5), (20, 2.4)]:
            line = []
            for j in range(28):
                a = (j / 27) * tau * 1.23
                q = r * (1.0 - j / 36)
                line.append((x + f * q * sin(a), y + d * q * cos(a)))
            brush(line, th, 0.84)
            x += f * 72
            y += d * 7
        for j in range(3):
            yi = y - d * (36 + 11 * j)
            curve(
                (x + 22, yi + 12 * d),
                (x - f * 84, yi),
                (x - f * 163, yi + 20 * d),
                (x - f * 315, yi - d * 7),
                lambda t: 3.6 * (1 - t) + 0.45,
                0.93,
            )

    def bough(x, y, a, length, thick, depth):
        branches = []
        p = (x, y)
        for i in range(5):
            x += length * 0.2 * cos(a)
            y += length * 0.2 * sin(a)
            u, v = x + rng.uniform(-5, 5), y + rng.uniform(-5, 5)
            brush([p, (u, v)], thick * (1 - i * 0.121), rng.uniform(0.69, 0.99))
            p = (u, v)
            a += rng.uniform(-0.36, 0.36)
            if i % 2 == 0:
                t = a + rng.uniform(0.39, 0.91) * (-1 if i == 2 else 1)
                if depth:
                    branches.append((u, v, t))
                else:
                    for h in [-1, 1]:
                        b = t + h * 0.59
                        spot(u + 18 * cos(b), v + 18 * sin(b), 21, 6.5, b, rng.uniform(0.457, 0.976))
                        spot(u + 18 * cos(b), v + 18 * sin(b), 16, 1.3, b, 0.176)
        if depth:
            for u, v, t in branches:
                bough(u, v, t, length * rng.uniform(0.46, 0.67), thick * 0.528, depth - 1)
        else:
            plum(x, y, rng.uniform(15, 32), a)
            if rng.random() < 0.41:
                plum(x - 26, y - 28, rng.uniform(9, 17), a + 0.26)

    # Ripples and scalloped waves above the foot.
    for j in range(3):
        for i in range(32):
            x = (i + 0.5 * (j % 2)) * 128
            y = 593 + 72 * j
            spot(x, y, 92, 92, 0, 0)
            for k in range(6):
                ring(x, y, 84 - 12 * k, 4 if not k else 3, 0.97 - k * 0.077, 0, pi)
            spot(x, y, 16, 16, 0, 0.951)

    # Swimming carp. Stroke coordinates follow the spine.
    def carp(x, y, a, size):
        def point(dx, dy):
            return x + size * (dx * cos(a) - dy * sin(a)), y + size * (dy * cos(a) + dx * sin(a))

        def mark(i, j, r, w, d, k):
            spot(*point(i, j), r * size, w * size, d + a, k)

        def fin(k, flip):
            for j in range(k):
                f = j / k
                p = point(33 if flip else -117, 1)
                b = point((19 if flip else -131) - 54 * f, (56 if flip else 62) * d)
                c = point((16 if flip else -161) - 57 * f, (96 - 44 * f) * d)
                end = point((-43 if flip else -219) + 26 * f, (88 - 75 * f) * d)
                curve(p, b, c, end, 2.94 if flip else 4.02, 0.936 if j % 3 else 0.31, 13)

        for d in [-1, 1]:
            fin(10, True)
            fin(13, False)
        for j in [0, 1]:
            for i in range(22):
                u = i / 21
                mark(
                    -121 + 198 * u,
                    0,
                    35 if j == 0 else 30,
                    (13 + 43 * (sin(pi * u * 0.772) ** 1.6)) * (1 - 0.12 * j),
                    0,
                    0.973 if j == 0 else 0.182,
                )
        for i in range(9):
            for j in range(-2, 3):
                u = 1 - i / 11
                c = point(43 - i * 18 - (j % 2) * 8, j * 14 * (0.55 + 0.653 * u))
                ring(*c, 14 * size * (0.5 + 0.64 * u), 1.95 * size, 0.837, pi * 0.5 + a, pi)
        mark(84, 0, 35, 46, 0, 0.877)
        mark(89, 0, 34, 42, 0, 0.106)
        for d in [-1, 1]:
            mark(103, 26 * d, 9, 9, 0, 0.943)
            mark(106, 29 * d, 3, 3, 0, 0.03)
            curve(
                point(116, d * 9),
                point(158, 15 * d),
                point(128, d * 61),
                point(165, d * 49),
                lambda t: 2.7 - 1.8 * t,
                0.923,
            )
        mark(122, 0, 6, 14, 0, 0.987)

    for i in range(6):
        u = i * W / 6
        scroll(u + 95, 449, 1, -1)
        scroll(u + 497, 639, -1, 1)
        carp(u + 356, 523, (-0.47 if i % 2 else 0.296) + i % 2 * pi, 0.819)
        for j in range(15):
            x = u + rng.random() * 644
            y = 321 + rng.random() * 417
            if abs(y - 551) > 144 or abs(x - u - 326) > 214:
                r = rng.random() * 6 + 2
                ring(x, y, r, 1.6, 0.81)
        bough(u + 43, 752, 1.121, 153, 11, 2)
        for j in range(3):
            xc = u + 446 + 88 * j
            plum(xc, 791 + 47 * cos(j * 3), 34 + 14 * sin(j * 3), rng.random())
    # Neck border, scalloped cloud collar, leaf finials.
    for j in range(32):
        x = (j + 0.5) * 128
        for d in [-1, 1]:
            for k in range(3):
                y = 878 + 9 * k
                curve((x + 63 * d, 945), (x + 63 * d, y), (x + d * 22, y + 11), (x, y - 28), 3, 0.96)
            spot(x + d * 24, 920, 28, 8, d * 0.914, 0.94)
        spot(x, 892, 9, 11, 0, 0.82)
    for y, w in [(43, 5), (107, 11), (133, 4), (194, 8), (219, 3), (943, 5), (966, 11), (998, 5)]:
        page[y - w : y + w] = 0.98
    for j in range(64):
        plum(64 * j, 165, 21, 0.31 * j)
    # Wash density, tint, granulation and pinholes under the glaze.
    x, y, f, dot = field(W, H)
    bloom = 0.63 * f(74, 19) + 0.21 * f(173, 47) + 0.152 * dot
    halo = (
        np.roll(page, 3, 0) + np.roll(page, 2, 1) + np.roll(page, -3, 0) + np.roll(page, -2, 1)
    ) * 0.25
    dye = np.maximum(page, halo * 0.311) * (0.956 + 0.142 * bloom + 0.053 * dot)
    pale = mix(rgb(0xBFDCD9), rgb(0xFFF9EA), 0.797 + 0.194 * bloom)
    under = mix(rgb(0x4C89A3), rgb(0x0F2D61), dye * 1.244 - 0.123 + 0.409 * bloom)
    return image(
        "Carp in the plum orchard", mix(pale, under, dye * 1.181) * (0.992 + 0.017 * dot)[..., None]
    )


def crackle():
    x, y, f, dot = field(512, 512)
    n = 0.519 * f(5) + 0.26 * f(13) + 0.16 * f(39) + 0.061 * f(99)
    a, b = 17 * x + 0.063 * n, 17 * y + 0.071 * f(19)
    i, j = np.floor(a).astype(int), np.floor(b).astype(int)
    uv = np.random.default_rng(9217).random((17, 17, 2))
    best, second = np.ones_like(x) * 99, np.ones_like(x) * 99
    for v in [-1, 0, 1]:
        for u in [-1, 0, 1]:
            h, k = i + u, j + v
            cell = uv[k % 17, h % 17]
            r = (h + cell[..., 0] - a) ** 2 + (k + cell[..., 1] - b) ** 2
            second = np.minimum(second, np.maximum(best, r))
            best = np.minimum(best, r)
    line = np.exp(-(second - best) * 36) * np.clip(0.497 + 0.729 * n, 0, 1)
    grain = 0.984 + 0.034 * n + 0.013 * dot - 0.157 * line
    return maps(
        "Crazed feldspar",
        grain[..., None] * rgb(0xFFFDF5),
        0.084 * n - 0.107 * line + 0.009 * dot,
        0.207 + 0.077 * n + 0.118 * line + 0.03 * dot,
        np.full_like(n, 0.045),
    )


def palette():
    mats, surface = create_palette()
    surface("Timber", textures=cedar(), strength=0.934)
    surface("OldBark", textures=bark(), strength=0.91)
    surface("Bronze", textures=burnished(), strength=0.74)
    surface("Kawara", textures=ceramic(), strength=0.733)
    surface("Porcelain", textures=crackle(), strength=0.872)
    surface("Underglaze", roughness=0.192)
    ink = mats["Underglaze"]
    bs = ink.node_tree.nodes.get("Principled BSDF")
    tex = ink.node_tree.nodes.new("ShaderNodeTexImage")
    tex.image = mural()
    tex.location = (-478, 207)
    ink.node_tree.links.new(tex.outputs["Color"], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.192
    surface("Lacquer", 0xFFFFFF, 0.068, 0.252)
    surface("Iron", 0x34433F, 0.728, 0.409)
    surface("Inlay", 0xFFCA64, 0.738, 0.236)
    surface("Wool", 0xFFFFFF, 0, 0.826)
    surface("Reeds", 0xFFFFFF, 0, 0.803)
    surface("Fur", 0xFFFFFF, 0, 0.972)
    surface("Onyx", 0x1B1011, 0.066, 0.193)
    surface("Silk", 0xFFBD62, 0.019, 0.712, lit=0xFF8B31)
    surface("Vellum", 0xF8F4E8, 0, 0.78, lit=0xFFE7C2)
    surface("Wick", 0xFFF2C6, 0.02, 0.323, lit=0xFFC767)
    surface("Washi", 0xFFFECA, 0, 0.705, lit=0xF29243)
    surface("Stone", 0xFFFFFF, 0.015, 0.822)
    surface("Bamboo", 0xFFFFFF, 0.024, 0.4)
    surface("Jade", 0x2A9089, 0.212, 0.193)
    surface("Water", 0x4ABDB0, 0.12, 0.161)
    surface("Crystal", 0xD3FFFB, 0.02, 0.109)
    return mats
