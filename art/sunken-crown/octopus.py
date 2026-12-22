"""A crown of sea gold. Curved arms have two rows of modeled suckers."""

from math import cos, sin, tau, pi
from random import Random
import numpy as np
from studio import Model, V, Y, Z, Q, UP, white, G, B, dims, scale, bez
from paint import field, rgb, maps
from wild import blend, coat
from fauna import iris
from sculpt import curve as smooth

r = Random(1182)
skin = "Chromatophore"
gilt = "SeaGold"
enamel = "Glaze"
sea = "Opaline"
stone = "ReefStone"
pearl = "Lustre"
blue = 0x0B4370
teal = 0x0B7F80
gold = 0xFFA724
coral = 0xFF3B36
ruby = 0xC20F58
violet = 0x73115B
saffron = 0xFF8D38
pale = 0xFFE7AF


def out(a):
    return V((sin(a), 0, cos(a)))


def extras(surface):
    x, y, f, d = field(768, 768)
    flesh = 0.57 * f(14) + 0.28 * f(22) + 0.251 * f(56) + 0.097 * d
    flecks = np.clip((f(73) + flesh * 0.714 - 0.537) * 3.1, 0, 1)
    cells = np.exp(-44 * (f(32) + 0.416 * f(83) + 0.127 * flesh) ** 2)
    freckles = np.exp(-137 * (f(41, 46) + 0.116 * flesh - 0.748) ** 2)
    surface(
        skin,
        textures=maps(
            "Chromatophore mosaics",
            rgb(0xFFE7CE)
            * (0.96 + 0.126 * flesh - 0.171 * flecks + 0.236 * freckles - 0.046 * cells)[..., None],
            0.114 * flecks + 0.084 * cells + 0.679 * flesh - 0.197 * freckles + 0.071 * d,
            0.293 + 0.136 * flesh + 0.126 * cells,
            0.027 + 0.028 * flecks,
        ),
        strength=0.737,
    )
    tarnish = f(63) * 0.176 + f(14) * 0.619 + f(38, 16) * 0.168
    shell = np.cos(tau * 36 * (x + 0.024 * f(9))) ** 6
    surface(
        gilt,
        textures=maps(
            "Drowned gold",
            rgb(0xFFC459) * (0.966 + 0.224 * tarnish - 0.246 * cells)[..., None],
            0.291 * tarnish - 0.236 * cells + 0.146 * shell + 0.097 * d,
            0.31 + 0.172 * tarnish,
            0.767 + 0.138 * flesh,
        ),
        strength=0.719,
    )
    surface(
        enamel,
        textures=maps(
            "Tidepool glaze",
            rgb(0xF2FCFF) * (0.954 + 0.137 * tarnish - 0.087 * flecks)[..., None],
            0.226 * flesh - 0.159 * cells + 0.092 * d,
            0.241 + 0.151 * tarnish,
            0.217 + 0.073 * flesh,
        ),
        strength=0.531,
    )
    pits = f(42) + flesh * 0.418
    surface(
        stone,
        textures=maps(
            "Sandstone reef",
            rgb(0xE3FFFA) * (0.943 + 0.186 * tarnish - 0.126 * cells + 0.147 * pits)[..., None],
            0.673 * tarnish + 0.416 * pits - 0.497 * cells + 0.211 * d,
            0.764 + 0.317 * flesh,
            0.071 + 0.029 * d,
        ),
        strength=0.981,
    )
    surface(sea, 0x71FEFD, 0.113, 0.147, lit=0x0CD4FE)
    surface("SunGlint", 0xFFEB76, 0.167, 0.201, lit=0xFF870A)
    surface(pearl, 0xF8FAFF, 0.247, 0.169)
    surface("PinkLight", 0xFFCFE7, 0.154, 0.147, lit=0xEE378B)
    surface("Ballast", 0xFFFFFF, 0.176, 0.117)
    surface("Jelly", 0xA789FF, 0.037, 0.096, lit=0x45236C)


def curve(nodes, t):
    x = (len(nodes) - 1) * t
    k = min(len(nodes) - 2, int(x))
    a, b, c, d = nodes[max(0, k - 1)], nodes[k], nodes[k + 1], nodes[min(len(nodes) - 1, k + 2)]
    return bez(b, b + (c - a) / 6, c - (d - b) / 6, c, x - k)


def arm(index, nodes):
    h = Model("Arm" + str(index))
    n = (len(nodes) - 1) * 9
    m = 24
    path = [curve(nodes, j / n) for j in range(n + 1)]
    lengths = [0]
    for a, b in zip(path, path[1:]):
        lengths.append(lengths[-1] + (a - b).length)
    stride = lengths[-1]
    radii = [0.119 + 1.177 * (1 - l / stride) ** 1.396 for l in lengths]
    frames = []
    vs = []
    cols = []
    fs = []
    uv = []
    # Parallel transport preserves the pallial side around each curl.
    direction = (Z if index < 6 else -Z) * 0.91 - Y * 0.516
    for j, p in enumerate(path):
        along = (path[min(n, j + 1)] - path[max(j - 1, 0)]).normalized()
        side = along.cross(direction).normalized()
        direction = side.cross(along).normalized()
        frames.append((direction, side))
        u = lengths[j] / stride
        for k in range(m):
            a = k * tau / m + 0.519 * sin(u * 7.231 + index)
            radius = radii[j] * (1 + 0.031 * cos(4 * a + u * 7.967))
            vs.append(p + radius * (direction * cos(a) + side * sin(a)))
            tint = blend(
                0xA61B5A, 0xFF6540, 0.617 + 0.367 * cos(4.176 * u + index) + 0.182 * sin(a * 3.674)
            )
            tint = blend(tint, 0xFFB245, max(0, min(1, ((cos(k * tau / m) - 0.526) * 3.867))))
            cols.append(scale(tint, 0.881 + 0.126 * sin(a * 5 + u * 4.631)))
            uv.append((k / m, lengths[j] / 4.696))
            if j:
                x0 = (j - 1) * m + k
                x1 = (j - 1) * m + (k + 1) % m
                fs.append((x0, x1, x1 + m, x0 + m))
    fs += [tuple(reversed(range(m))), tuple(range(n * m, n * m + m))]
    h.part(skin, vs, fs, uv=uv, colors=cols, smooth=True)
    # Each arm carries a tapering trail of blue-ringed ocelli.
    for j in range(4, n - 3, 5):
        p = path[j]
        u, v = frames[j]
        for sign in [-1, 1]:
            a = 0.519 * sin(lengths[j] / stride * 7.231 + index) + sign * 1.18
            normal = u * cos(a) + v * sin(a)
            w = radii[j]
            at = p + normal * w * 0.992
            q = Z.rotation_difference(normal)
            h.ball(at, (0.132 * w, 0.147 * w, 0.059 * w), 0x631049, skin, q, 10, 6)
            h.pipe(at + normal * w * 0.046, 0.083 * w, 0.018 * w, 0x6AF8EB, pearl, q, n=12, k=4)
    uv0 = 0.683
    j = 0
    while j < n:
        if lengths[j] < uv0:
            j += 1
            continue
        u = lengths[j] / stride
        width = radii[j]
        p = path[j]
        d, v = frames[j]
        for sign in [-1, 1]:
            a = 0.519 * sin(u * 7.231 + index) + 0.286 * sign
            normal = d * cos(a) + v * sin(a)
            q = p + normal * width * 0.973
            rad = width * 0.247
            orient = Z.rotation_difference(normal)
            h.turn(
                skin,
                q,
                [
                    (rad * 0.821, -rad * 0.231),
                    (rad, 0.071 * rad),
                    (rad * 0.934, 0.39 * rad),
                    (0.677 * rad, 0.353 * rad),
                    (0.531 * rad, -0.123 * rad),
                ],
                0xF67753,
                orient,
                12,
            )
            h.pipe(
                q + normal * 0.361 * rad,
                0.814 * rad,
                rad * 0.147,
                0xFFDB80,
                skin,
                orient,
                n=11,
                k=4,
            )
            h.ball(
                q + normal * 0.09 * rad,
                (0.593 * rad, 0.593 * rad, 0.177 * rad),
                violet,
                skin,
                orient,
                8,
                4,
            )
            a += sign * 1.083
            normal = d * cos(a) + v * sin(a)
            q = p + normal * width
            w = width * r.uniform(0.031, 0.092)
            h.ball(q, (w, w, w), white, "SunGlint" if r.random() < 0.116 else pearl, n=6, k=4)
        uv0 += max(0.251, width * 0.664)
        j += 1
    h.finish()


def head():
    h = Model("Mantle", V(dims["octo"]))
    profile = [
        (-1.946, 1.68, -0.617, 1.936, 1.927),
        (-1.563, 2.661, -0.23, 2.514, 2.49),
        (-1.307, 3.083, -0.241, 2.744, 2.671),
        (-0.816, 3.416, -0.063, 2.962, 3.337),
        (0.416, 3.683, -0.085, 3.064, 3.474),
        (1.382, 3.897, -0.467, 3.326, 3.513),
        (2.346, 3.667, -0.784, 3.091, 3.214),
        (3.216, 3.147, -0.837, 2.771, 2.731),
        (3.861, 2.476, -0.616, 2.047, 2.346),
        (4.399, 1.334, -0.764, 1.369, 1.317),
        (4.563, 0.531, -0.74, 0.651, 0.561),
    ]

    def dye(p, i, t):
        return blend(
            0xB2135E, 0xFF6739, 0.53 + 0.221 * cos(t * 5 + 0.436 * p.y) + 0.23 * sin(1.371 * p.y)
        )

    # Continuous folds across the mantle. Pairs of darker chromatophore
    # bands break up the silhouette where the arms join.
    def mantle(p, i, a):
        b = 0.5 + 0.5 * cos(12 * a + 0.94 * p.y + 0.85 * sin(3 * a))
        tone = blend(dye(p, i, a), 0x71104C, 0.41 * b**4)
        return blend(tone, 0xFFAD57, 0.44 * max(0, cos(5 * a - 0.7 * p.y)) ** 6)

    coat(h, smooth(profile, 45).tolist(), mantle, 0, n=108, mat=skin)
    for i in range(3, 9):
        y, w, z, fr, ba = profile[i]
        for j in range(61):
            a = tau * (j + 0.5 * (i % 2) + r.uniform(-0.39, 0.381)) / 61
            v = r.random()
            y, w, z, fr, ba = (a0 * (1 - v) + a1 * v for a0, a1 in zip(profile[i], profile[i + 1]))
            extent = fr if cos(a) > 0 else ba
            at = V((w * sin(a), y, z + extent * cos(a)))
            b = r.uniform(0.019, 0.122)
            h.ball(
                at,
                (b, b * 0.747, b * 0.571),
                r.choice([saffron, 0xFFD78B, coral, 0x9B1954]),
                skin,
                Q(Y, a),
                7,
                4,
            )
    for d in [-1, 1]:
        h.ball((d * 1.913, 0.793, 2.373), (1.46, 1.427, 1.171), coral, skin, n=36, k=27)
        h.ball((d * 1.964, 0.759, 2.887), (1.143, 1.113, 0.926), 0x530D38, enamel, n=35, k=23)
        h.pipe((d * 1.954, 0.735, 3.391), 1.039, 0.134, ruby, skin, Q(Y, d * 0.246), n=34)
        h.tube(
            [
                bez(
                    (d * 0.864, 1.728, 2.981),
                    (d * 1.413, 2.416, 3.299),
                    (d * 2.853, 2.482, 2.977),
                    (d * 3.561, 1.472, 1.616),
                    k / 21,
                )
                for k in range(22)
            ],
            [0.217 - 0.121 * k / 21 for k in range(22)],
            0xF65134,
            skin,
            11,
        )
        for j in range(7):
            q = V(
                (
                    d * (1.019 + 0.323 * j),
                    -1.167 + 0.117 * sin(j * 0.717),
                    2.79 + 0.337 * sin(j * 0.671),
                )
            )
            h.ball(q, (0.052, 0.083, 0.066), white, pearl, n=7, k=5)
        h.ball(
            (d * 3.16, -0.632, 1.873), (0.487, 0.494, 0.694), ruby, skin, Q(Y, d * 0.276), 17, 12
        )
    for j in range(3):
        q = V((0, 0.527 + 0.341 * j, 2.993 - 0.047 * j))
        h.ball(q, (0.181, 0.204, 0.051), white, sea if j == 2 else G, n=12, k=9)
    h.finish()
    h = Model("Eye")
    iris(
        h,
        (0, 0, 0),
        1.012,
        0x32FCE9,
        depth=0.681,
        pupil=0.696,
        shape=(1.07, 0.478),
        count=96,
        glint="Wick",
    )
    # A pair of fleshy, rolled rims frame the eye, with little copper flecks.
    for s in (-1, 1):
        arc = [
            V(
                (
                    1.037 * cos(i * pi / 30),
                    s * 0.871 * sin(i * pi / 30),
                    0.081 + 0.297 * sin(i * pi / 30),
                )
            )
            for i in range(31)
        ]
        h.tube(arc, [0.057 + 0.094 * sin(i * pi / 30) for i in range(31)], 0xDE3647, skin, 11)
        for j in range(4, 28, 3):
            h.ball(arc[j] + Z * 0.135, (0.036, 0.029, 0.023), 0xFFD38D, pearl, n=9, k=5)
    h.finish()


def build():
    head()
    crown()
    for i, nodes in enumerate(dims["arms"]):
        arm(i, list(map(V, nodes)))


def crown():
    h = Model("Coronet", V(dims["octo"]) + V((0, 3.551, -0.671)), Q(Z, -0.117))
    h.turn(
        gilt,
        (0, 0, 0),
        [
            (2.393, -0.136),
            (2.794, -0.027),
            (2.91, 0.176),
            (2.746, 0.293),
            (2.566, 0.994),
            (2.651, 1.163),
            (2.489, 1.223),
            (2.346, 1.003),
            (2.336, 0.027),
        ],
        white,
        UP,
        n=54,
        close=True,
    )
    h.turn(
        enamel,
        (0, 0, 0),
        [(2.793, 0.247), (2.651, 0.971), (2.376, 0.966), (2.336, 0.213)],
        blue,
        UP,
        n=54,
        close=True,
    )
    for w, y in [(2.917, 0.151), (2.746, 0.314), (2.626, 0.913), (2.691, 1.131)]:
        h.pipe((0, y, 0), w, 0.081, white, G, UP, n=52)
    for j in range(12):
        a = tau * j / 12
        u = out(a)
        axis = out(a + pi / 2)
        high = 3.349 if not j % 2 else 2.23
        p = u * 3.146 + Y * high
        for d in [-1, 1]:
            q = out(a + d * pi / 12) * 2.566 + Y * 1.061
            h.tube(
                [
                    bez(
                        q,
                        q + Y * 0.643 + axis * 0.13 * d,
                        p - Y * 1.291 - axis * 0.091 * d,
                        p,
                        k / 17,
                    )
                    for k in range(18)
                ],
                [0.146 - 0.051 * k / 17 for k in range(18)],
                white,
                gilt,
                8,
            )
        h.ball(p, (0.234, 0.216, 0.211), white, "SunGlint" if j % 2 else pearl, n=14, k=9)
        p = u * 2.766 + Y * 0.632
        h.box(p, (0.494, 0.494, 0.226), white, gilt, 0.039, Q(Y, a) @ Q(Z, 0.79))
        h.box(
            p + u * 0.147,
            (0.344, 0.344, 0.271),
            0x1BB59A if j % 2 else 0xDA2169,
            enamel,
            0.041,
            Q(Y, a) @ Q(Z, 0.79),
        )
        if not j % 2:
            q = out(a) * 2.721 + Y * 1.916
            h.tube([q - Y * 0.679, q + Y * 0.477], 0.063, white, B, n=8)
            h.ball(q, (0.373, 0.546, 0.291), white, gilt, Q(Y, a), 7, 5)
            h.ball(
                q + u * 0.219,
                (0.288, 0.466, 0.197),
                white,
                sea if j == 0 else "PinkLight",
                Q(Y, a),
                7,
                5,
            )
    for i in range(48):
        a = tau * i / 48
        q = out(a) * 2.847 + Y * 0.054
        h.ball(q, (0.081, 0.081, 0.081), white, pearl, n=8, k=4)
    h.finish()
