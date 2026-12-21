"""The court of the seven seals. Wards, castings and the great talons."""

from math import sin, cos, tau, pi
from random import Random
from studio import Model, V, Q, X, Y, Z, white, UP, scale, dims, B
from keep import ash, night, ink, gloom, stone, black, gilt, bone, magic

r = Random(9171)
# Shared marks, from small embossed reliefs to full-size paving stones.
glyphs = [
    [(-0.79, -0.291), (0, -0.936), (0.713, -0.324), (-0.733, 0.271), (0.0, 0.964), (0.814, 0.367)],
    [(0, -0.915), (0, 0.114), (-0.533, 0.558), (-0.031, 0.971), (0.554, 0.526), (0, 0.114)],
    [
        (-0.491, -0.903),
        (0.509, -0.903),
        (0, -0.903),
        (0, -0.246),
        (-0.737, 0.224),
        (-0.83, 0.89),
        (0.831, 0.89),
        (0.737, 0.224),
        (0, -0.246),
    ],
    [
        (-0.36, 0),
        (-0.895, 0.516),
        (-0.91, 0.913),
        (-0.484, 0.919),
        (0, 0.343),
        (0.516, 0.919),
        (0.909, 0.918),
        (0.909, 0.516),
        (0.342, 0),
        (0.916, -0.553),
        (0.916, -0.948),
        (0.469, -0.941),
        (0, -0.367),
        (-0.481, -0.941),
        (-0.912, -0.929),
        (-0.912, -0.531),
        (-0.36, 0),
    ],
    [
        (-0.679, -0.411),
        (-0.423, 0.56),
        (0, 0.942),
        (0.464, 0.56),
        (0.679, -0.411),
        (-0.679, -0.411),
        (0, -0.822),
        (0.679, -0.411),
    ],
    [
        (0, -0.917),
        (0.674, 0.347),
        (0.674, 0.821),
        (0, 0.381),
        (-0.69, 0.829),
        (-0.69, 0.347),
        (0, -0.917),
    ],
    [
        (0, -0.968),
        (0, 0.921),
        (-0.667, 0.273),
        (0.671, 0.273),
        (0, 0.921),
        (0, 0.081),
        (-0.861, -0.529),
        (0.866, -0.529),
        (0, 0.081),
    ],
]


def glyph(h, p, q, k, size, col=white, m="Spell"):
    h.tube([p + (q @ V((x * size, y * size, 0))) for x, y in glyphs[k]], size * 0.112, col, m, 5)


def cube(h, p, index, neighbors):
    u = dims["unit"]
    rgb = dims["inks"][index] if index >= 0 else 0x484458
    h.box(p, (u - 0.174,) * 3, rgb if index >= 0 else night, black, 0.088)
    for d in [Z, X, -X, -Z, Y, -Y]:
        q = Z.rotation_difference(d)
        a = p + q @ Z * 0.522
        if tuple(d) in neighbors:
            h.box(a, (0.879, 0.879, 0.178), scale(rgb, 0.56), black, 0.027, q)
            continue
        h.box(a, (0.963, 0.963, 0.044), white, gilt, 0.017, q)
        h.box(a + d * 0.026, (0.874, 0.874, 0.041), scale(rgb, 0.47), "Ebon", 0.017, q)
        h.ring(a + d * 0.043, 0.384, 0.336, 0.039, white, gilt, q, 8, lip=0.007)
        if index >= 0:
            glyph(h, a + d * 0.051, q, index, 0.238, rgb)
        else:
            h.box(a + d * 0.059, (0.262, 0.262, 0.027), white, "Silver", 0.01, q @ Q(Z, pi / 4))
        for i in range(4):
            t = q @ Q(Z, (2 * i + 1) * pi / 4)
            h.box(a + t @ V((0.475, 0, 0.057)), (0.108, 0.108, 0.039), white, gilt, 0.012, t)


def fragments():
    for i, tiles in enumerate(dims["pieces"]):
        h = Model("Shard" + str(i))
        mid = V([max(p[k] for p in tiles) * 0.5 for k in range(3)])
        for xyz in tiles:
            cube(h, (V(xyz) - mid) * dims["unit"], i, {tuple(V(t) - V(xyz)) for t in tiles})
        h.finish()
        h = Model("Seal" + str(i))
        x, y, z = dims["altars"][i]
        c = dims["inks"][i]
        h.turn(
            stone,
            (0, 0, 0),
            [
                (1.483, -y + 0.874),
                (1.396, -y + 1.131),
                (0.779, -0.721),
                (0.727, -0.446),
                (1.067, -0.23),
                (1.251, -0.186),
                (1.251, -0.041),
            ],
            gloom,
            UP,
            10,
            smooth=False,
        )
        h.turn(
            black,
            (0, 0, 0),
            [(1.196, -0.097), (1.24, -0.066), (1.24, -0.017), (1.071, 0.0)],
            night,
            UP,
            20,
        )
        for d, a, w, m in [
            (-0.173, 1.256, 0.057, gilt),
            (-0.427, 0.859, 0.046, B),
            (-0.616, 0.79, 0.086, gilt),
            (0.007, 1.071, 0.041, gilt),
            (0.012, 0.87, 0.029, "Spell"),
        ]:
            h.pipe((0, d, 0), a, w, c if m == "Spell" else white, m, UP, n=30, k=5)
        glyph(h, V((0, 0.034, 0)), UP, i, 0.597, c)
        for j in range(10):
            q = Q(Y, tau * j / 10)
            p = q @ V((0, -0.166, 1.248))
            h.box(p, (0.25, 0.25, 0.077), white, gilt, 0.026, q @ Q(Z, pi / 4))
            h.box(p + q @ Z * 0.047, (0.144, 0.144, 0.084), c, "Spell", 0.013, q @ Q(Z, pi / 4))
        h.finish()


def crossing():
    h = Model("Foundation")
    u = dims["unit"]
    o = V(dims["base"])
    for j in range(5):
        sz = 4.612 - j * 0.153
        h.box(o - Y * (1.15 - 0.223 * j), (sz, 0.238, sz), ash if j % 2 else ink, stone, 0.079)
    for k, n in enumerate(dims["floor"]):
        x = k % 3
        z = k // 3
        p = o + u * ((x - 1) * X + (z - 1) * Z) - 0.047 * Y
        h.box(p - 0.127 * Y, (u - 0.015, 0.252, u - 0.013), night, black, 0.033)
        h.ring(p - 0.017 * Y, 0.753, 0.716, 0.056, white, gilt, UP @ Q(Z, pi / 4), 4)
        if n:
            cube(h, p + (0.047 + 0.5 * u) * Y, -1, set())
        else:
            h.pipe(p, 0.36, 0.022, white, B, UP, n=16, k=5)
            if k in (0, 5, 7):
                i = {0: 5, 5: 3, 7: 1}[k]
                glyph(h, p + Y * 0.019, UP, i, 0.264, dims["inks"][i])
            else:
                h.box(p, (0.226, 0.059, 0.226), white, gilt, 0.017, Q(Y, pi / 4))
    for s in [-1, 1]:
        for t in [-1, 1]:
            p = o + V((s * 1.999, -0.234, t * 1.999))
            h.turn(
                B,
                p,
                [(0.233, -0.344), (0.217, 0.139), (0.119, 0.318), (0.089, 0.543)],
                white,
                UP,
                8,
                smooth=False,
            )
            h.rod(p + Y * 0.534, p + Y * (4 * u + 0.273), 0.047, white, gilt, n=7)
            for j in range(1, 5):
                a = p + Y * (0.234 + j * u)
                h.ring(a, 0.126, 0.033, 0.117, white, B, UP, 8, lip=0.018)
                h.pipe(a, 0.125, 0.034, white, magic, UP, 12, k=5)
            h.turn(
                "Aurora",
                a,
                [(0.035, 0.056), (0.134, 0.221), (0.011, 0.517)],
                white,
                UP,
                6,
                smooth=False,
            )
    h.finish()
    h = Model("Terrace")
    # A fan of ascending ledges and flagstones, ending at the apse.
    for j in range(19):
        z = 11.157 - 0.643 * j
        y = 1.619 + min(j, 8) * 0.213
        radius = 7.817 if j > 6 else 5.917 - 0.047 * (6 - j) ** 2
        h.box((0, y * 0.5, z), (radius * 2, y, 0.656), gloom, stone, 0.026)
        for k in range(10):
            x = radius * (2 * (k + 0.5) / 10 - 1)
            h.box(
                (x, y + 0.064, z),
                (0.2 * radius - 0.018, 0.131, 0.633),
                r.choice([ink, ash, gloom, 0x59576A]),
                stone,
                0.029,
            )
            if j % 4 == 0:
                h.box((x, y + 0.128, z + 0.263), (0.2 * radius - 0.052, 0.024, 0.046), white, B)
    for s in [-1, 1]:
        h.box((2.894 * s, 2.394, 8.69), (2.11, 2.813, 2.17), ink, stone, 0.079)
        h.box((2.894 * s, 3.812, 8.69), (2.23, 0.23, 2.24), ash, stone, 0.063)
    h.box((0, 2.911, 9.173), (3.983, 1.364, 3.286), night, stone, 0.057)
    h.box((0, 3.619, 9.173), (4.069, 0.199, 3.399), ash, stone, 0.046)
    h.finish()


def hands():
    h = Model("Talons")
    for s in [-1, 1]:
        p = V(dims["controls"]["tip" if s > 0 else "turn"])
        point = lambda x, y, z: p + V((s * x, y, z))
        h.turn(
            stone,
            point(0.139, -2.466, 0),
            [(1.386, -0.977), (1.181, 0.371), (0.917, 0.773), (0.847, 0.981)],
            ink,
            UP,
            n=9,
            smooth=False,
        )
        h.turn(
            B,
            point(0.127, -1.931, 0),
            [
                (1.127, -0.083),
                (1.109, 0.074),
                (0.841, 0.251),
                (0.869, 0.48),
                (1.149, 0.597),
                (1.129, 0.743),
            ],
            white,
            UP,
            n=10,
            smooth=False,
        )
        for j in range(3):
            h.pipe(
                point(0.127, -1.923 + 0.317 * j, 0),
                1.109 if j != 1 else 0.854,
                0.077,
                white,
                gilt,
                UP,
                n=20,
            )
        h.ball(point(0.263, -0.946, 0), (1.039, 0.63, 1.299), night, black, Q(Z, s * 0.318), n=17)
        for j in range(5):
            d = j * 0.723 - 1.581
            a = V((s * cos(d), 0, sin(d)))
            b = p + a * 0.691 - Y * 1.014
            end = p + a * (1.394 if j == 0 else 1.28) + Y * (0.316 + 0.626 * sin(0.831 * j))
            path = [
                b,
                p + a * 1.318 - Y * 0.733,
                p + a * 1.566 - Y * 0.227,
                p + a * 1.51 + Y * 0.296,
                end,
            ]
            for k in range(4):
                u, w = path[k : k + 2]
                v = (w - u).normalized()
                h.rod(u, w, 0.331 - 0.041 * k, night, black, 0.291 - 0.034 * k, n=7, smooth=False)
                h.ball(w, (0.273 - 0.021 * k,) * 3, white, B, n=8, k=5)
                h.ring(
                    u + v * 0.097,
                    0.339 - 0.043 * k,
                    0.229 - 0.034 * k,
                    0.103,
                    white,
                    gilt,
                    Z.rotation_difference(v),
                    n=7,
                    lip=0.019,
                )
            h.rod(end, end + 0.548 * Y - 0.237 * a, 0.189, white, bone, 0.012, n=8, smooth=False)
            h.rod(end - 0.253 * Y + a * 0.197, end + a * 0.14, 0.048, white, magic, 0.019, n=5)
        q = Q(X, -0.9)
        h.pipe(p, 1.104, 0.029, white, magic, q, n=44)
    h.finish()


def seals():
    for name, xyz in dims["controls"].items():
        h = Model("Key" + name)
        spin = name in ("turn", "tip")
        large = name in ("rewind", "release")
        size = 0.976 if spin else 0.746 if large else 0.608
        q = Q(X, -0.921 if spin else -1.253)
        if not spin:
            h.turn(
                stone,
                (0, 0, 0),
                [(size * 0.84, -0.636), (size * 0.921, -0.297), (size * 0.69, -0.191)],
                ink,
                UP,
                n=8,
                smooth=False,
            )
        h.turn(
            black,
            (0, 0, 0),
            [
                (size * 0.41, -0.452 if spin else -0.217),
                (size * 0.966, -0.16),
                (size, 0.086),
                (0.81 * size, 0.172),
            ],
            night,
            q,
            18,
        )
        h.pipe(q @ Z * 0.064, size * 0.977, 0.051, white, B, q, n=22)
        h.pipe(q @ Z * 0.154, size * 0.806, 0.033, white, gilt, q, n=34)
        at = lambda x, y: q @ V((x * size, y * size, 0.197))
        if spin:
            # Deliberately different ellipses around two perpendicular axles.
            flip = name == "tip"

            def arc(t):
                x = 0.626 * cos(t)
                y = 0.447 * sin(t)
                return at(y, x) if flip else at(x, y)

            points = [arc(-0.664 + j * 5.184 / 29) for j in range(30)]
            h.tube(points, 0.067, white, magic, 8)
            h.rod(points[-3], arc(4.956), 0.196, white, magic, 0.017, n=9)
            h.rod(
                at(-0.634, 0) if flip else at(0, -0.637),
                at(0.634, 0) if flip else at(0, 0.641),
                0.051,
                white,
                bone,
                n=7,
            )
            h.ball(q @ Z * 0.216, (0.157, 0.157, 0.157), white, "Wick", n=8, k=4)
        elif name == "rewind":
            h.tube(
                [
                    at(x, y)
                    for x, y in [
                        (-0.431, -0.56),
                        (0.431, -0.56),
                        (0.391, -0.327),
                        (-0.391, 0.327),
                        (-0.431, 0.56),
                        (0.431, 0.56),
                        (0.391, 0.327),
                        (-0.391, -0.327),
                        (-0.431, -0.56),
                    ]
                ],
                0.051,
                white,
                "Lantern",
                6,
            )
            h.rod(at(0.123, 0.189), at(-0.123, 0.189), 0.042, white, "Wick")
        elif name == "release":
            for j in [-1, 1]:
                h.rod(at(-0.43, j * 0.43), at(0.43, -j * 0.43), 0.068, white, "Lantern", n=7)
        else:
            face = q @ Q(Z, {"north": 0, "south": pi, "west": pi / 2, "east": -pi / 2}[name])
            for j in [-1, 1]:
                h.tube(
                    [
                        face @ V((-0.241, 0.119 * j - 0.069, 0.207)),
                        face @ V((0, 0.119 * j + 0.118, 0.207)),
                        face @ V((0.241, 0.119 * j - 0.069, 0.207)),
                    ],
                    0.056,
                    white,
                    magic,
                    n=7,
                )
        h.finish()


def build():
    fragments()
    crossing()
    hands()
    seals()
