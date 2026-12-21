"""A cast enamel sewing machine. Distances in the part models match the crank."""

from math import sin, cos, tau, pi
from random import Random
import numpy as np
from studio import V, X, Y, Z, Q, Model, white, scale, UP, SIDE, bez, dims, TIM, B, C, I, D, G
from paint import field, mix, maps, rgb, threshold
from ornament import blossom, arabesque, roundel

r = Random(55371)
ink = 0x102D3A
green = 0x0C554E
red = 0xC33823
azure = 0x1D659E
cream = 0xFFF0BD
saffron = 0xEFB125
E = "Enamel"


def extras(surface):
    x, y, f, dot = field(1024, 512)
    curl = f(6, 18) * 0.353 + f(18, 71) * 0.124 + f(62, 172) * 0.022
    stripe = (x + y) * 612 + curl * 4.83
    knot = 0.431 * np.sin(stripe) + 0.329 * np.sin(1.891 * stripe)
    thread = 0.223 * f(16, 335) + 0.487 * f(7, 142) + 0.111 * dot
    grain = knot * 0.055 + thread * 0.197 + 0.087 * dot
    surface(
        "Yarn",
        textures=maps(
            "Thread",
            rgb(0xFFFAEC) * (0.928 + grain)[..., None],
            grain * 0.472,
            0.743 + 0.241 * grain,
            np.zeros_like(x),
        ),
        strength=0.782,
    )
    plaster = 0.432 * f(7) + 0.291 * f(17) + 0.083 * f(73) + 0.077 * f(241) + 0.127 * dot
    pits = threshold(0.346, 0.653, plaster + dot * 0.336)
    sun = mix(rgb(0xFFFFFB), rgb(0xBCA179), 0.673 * pits)
    surface(
        "Lime",
        textures=maps(
            "Limewash",
            sun * (0.954 + 0.133 * plaster + 0.038 * dot)[..., None],
            plaster * 0.179 - pits * 0.122,
            0.848 + 0.169 * plaster,
            np.zeros_like(x),
        ),
        strength=0.863,
    )
    surface("Brushed", 0xBFC8C6, 0.796, 0.203)
    surface("Canvas", 0xFFFFFF, 0.011, 0.807)


def cabinet():
    s = dims["machine"]
    h = Model("Cabinet", s["at"])
    h.box((0, -0.659, 0), (11.921, 1.109, 5.54), 0.689, TIM, d=0.116)
    for y, dx, dz, dy, c, m in [
        (-1.234, 12.26, 5.765, 0.147, 0.611, TIM),
        (-1.116, 12.061, 5.711, 0.044, white, G),
        (-0.166, 12.221, 5.864, 0.236, 0.581, TIM),
        (-0.01, 12.297, 5.893, 0.071, white, B),
        (0.056, 12.263, 5.877, 0.094, green, E),
    ]:
        h.box((0, y, 0), (dx, dy, dz), c, m, 0.026)
    # The needle has an actual opening through the plate, behind the feed dog.
    nx, _, nz = s["guide"]
    h.box(((-6.04 + nx - 0.077) / 2, 0.129, 0), (nx - 0.077 + 6.04, 0.052, 5.837), ink, E, 0.013)
    h.box(((6.04 + nx + 0.077) / 2, 0.129, 0), (6.04 - nx - 0.077, 0.052, 5.837), ink, E, 0.013)
    for sign in [-1, 1]:
        z0, z1 = sorted([nz + 0.077 * sign, sign * 2.917])
        h.box((nx, 0.129, (z0 + z1) * 0.5), (0.154, 0.051, z1 - z0), ink, E, 0.009)
        h.box((0, 0.167, sign * 2.761), (11.75, 0.022, 0.046), white, G, d=0.004)
        for x in [-5.821, 5.821]:
            h.box((x, 0.168, 0), (0.027, 0.023, 5.497), white, G, d=0.006)
    for j in range(7):
        x = j * 1.642 - 4.924
        for d in [-1, 1]:
            z = d * 2.811
            h.box((x, -0.643, z), (1.479, 0.713, 0.067), 0.521, TIM, 0.029)
            h.box((x, -0.643, z + d * 0.044), (1.346, 0.584, 0.053), 0.91, TIM, 0.018)
            h.box((x, -0.642, z + d * 0.067), (1.184, 0.451, 0.044), 0.622, TIM, 0.009)
        h.rod((x, -0.642, 2.87), (x, -0.642, 2.986), 0.119, white, B, n=19)
        h.pipe((x, -0.741, 3.047), 0.131, 0.028, white, G, n=23)
    for sign in [-1, 1]:
        for z in [-2.282, -0.291, 2.301]:
            x = sign * 5.046
            h.turn(
                TIM,
                (x, 0, z),
                [
                    (0.264, -3.148),
                    (0.337, -2.883),
                    (0.246, -2.338),
                    (0.276, -2.173),
                    (0.179, -2.054),
                    (0.134, -1.766),
                    (0.27, -1.457),
                    (0.273, -1.244),
                ],
                0.67,
                UP,
                n=18,
            )
            for y in [-2.671, -1.483]:
                h.pipe((x, y, z), 0.297, 0.032, white, B, UP, n=19)
            h.beam((x, -2.037, z), (x - sign * 0.967, -1.206, z), 0.176, 0.145, 0.691, TIM)
    h.finish()


def outline():
    border = []

    def arc(a, b, c, d, n=11):
        for j in range(n):
            border.append(
                bez((a[0], a[1], 0), (b[0], b[1], 0), (c[0], c[1], 0), (d[0], d[1], 0), j / n)
            )

    arc((1.637, 0.23), (2.743, 0.224), (4.176, 0.224), (5.197, 0.226), 5)
    arc((5.197, 0.226), (5.672, 0.548), (5.132, 1.167), (5.087, 1.903))
    arc((5.087, 1.903), (4.916, 4.232), (5.499, 5.896), (3.285, 5.901), 18)
    arc((3.285, 5.901), (0.859, 5.876), (-2.406, 5.7), (-3.921, 5.796), 19)
    arc((-3.921, 5.796), (-5.63, 5.923), (-5.469, 4.013), (-5.036, 3.236), 12)
    arc((-5.036, 3.236), (-4.852, 2.794), (-3.636, 2.742), (-3.574, 3.031), 9)
    arc((-3.574, 3.031), (-3.006, 4.221), (-2.174, 4.026), (-1.321, 4.026))
    arc((-1.321, 4.026), (0.336, 3.974), (1.944, 4.242), (2.092, 2.347), 12)
    arc((2.092, 2.347), (2.216, 1.068), (1.211, 0.761), (1.637, 0.23))
    return border


def frame():
    h = Model("Frame", dims["machine"]["at"])
    path = outline()
    n = len(path)
    normals = [(path[(i + 1) % n] - path[i - 1]).cross(Z).normalized() for i in range(n)]
    vs = []
    fs = []
    colors = []
    loops = [
        (-1.027, -0.164),
        (-1.001, -0.082),
        (-0.936, -0.022),
        (-0.853, 0),
        (0.853, 0),
        (0.936, -0.022),
        (1.001, -0.082),
        (1.027, -0.164),
    ]
    for j, (z, radius) in enumerate(loops):
        for i, p in enumerate(path):
            vs.append(p + normals[i] * radius + Z * z)
            colors.append(0.851 + 0.149 * abs(z))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))
    fs.append(tuple(reversed(range(n))))
    fs.append(tuple(range(n * (len(loops) - 1), n * len(loops))))
    h.part(E, vs, fs, green, colors=colors, smooth=True)
    # Thin tracing lines are set in the enamel rather than mapped on a plane.
    for d in [-1, 1]:
        for radius, w in [(0.236, 0.028), (0.321, 0.012)]:
            lip = [p - normals[i] * radius + Z * 1.032 * d for i, p in enumerate(path)]
            h.tube(lip + [lip[0]], w, white, G, n=7)
    for i in range(4):
        h.box(
            (3.497, 0.273 + i * 0.105, 0),
            (4.382 - 0.167 * i, 0.131, 2.729 - 0.124 * i),
            white if i % 2 else ink,
            B if i % 2 else E,
            0.041,
        )
    h.box((-4.311, 2.887, 0), (1.247, 0.193, 1.756), white, B, d=0.047)
    h.box((-4.279, 2.754, 0), (0.861, 0.143, 1.417), ink, E, 0.041)
    h.turn(
        B,
        (-4.184, 2.954, 0.343),
        [(0.271, -0.295), (0.317, -0.191), (0.326, 0.048), (0.249, 0.19)],
        white,
        UP,
        n=31,
    )
    for d in [-1, 1]:
        for x in [-4.41, 4.355]:
            for i in range(7):
                y = 4.038 + 0.151 * i
                h.box((x, y, d * 1.047), (0.552, 0.057, 0.041), ink, C, d=0.007)
    h.rod((-5.408, 4.746, 0), (-5.027, 4.746, 0), 0.212, white, B, n=18)
    h.finish()


def filigree():
    h = Model("Filigree", dims["machine"]["at"])
    # Hand-set sprays, sun roundel and enamel swallows.
    for face in [-1, 1]:
        q = Q(Y, pi if face < 0 else 0)
        for x in [-2.44, 0.648, 2.591]:
            y = 4.904
            arabesque(h, (x, y, 1.079 * face), q, 0.982)
        for i in range(31):
            x = -3.241 + 0.207 * i
            y = 4.437 + 0.024 * cos(0.83 * x)
            h.ball((x, y, 1.065 * face), (0.034, 0.019, 0.027), white, G, n=8, k=5)
        for x in [-3.581, 1.594]:
            for d in [-1, 1]:
                line = [
                    (x + d * j * 0.036, 5.017 + 0.186 * sin(j * 0.266), 1.071 * face)
                    for j in range(13)
                ]
                h.tube(line, 0.021, white, G, n=6)
            blossom(h, (x, 5.01, 1.109 * face), 0.141, cream, q, 7)
        p = V((-0.888, 4.923, 1.117 * face))
        h.rod(p - q @ Z * 0.119, p, 0.651, white, B, n=51)
        h.rod(p, p + q @ Z * 0.061, 0.58, ink, E, n=47)
        h.pipe(p + q @ Z * 0.056, 0.583, 0.026, white, G, q, 49)
        h.ball(p + q @ Z * 0.082, (0.294, 0.291, 0.089), white, G, n=25, k=13)
        for i in range(24):
            t = i * tau / 24
            h.rod(
                p + V((0.322 * cos(t), 0.322 * sin(t), 0.081 * face)),
                p
                + V(
                    (
                        (0.459 + 0.069 * (i % 2)) * cos(t),
                        (0.459 + 0.069 * (i % 2)) * sin(t),
                        0.081 * face,
                    )
                ),
                0.031,
                white,
                G,
                0.009,
                n=8,
            )
    # Opening over the workshop with a clock-like pierced grille.
    roundel(h, (3.543, 2.716, 1.203), 0.873, Q(), ink, "Pearl", 6, 0.213)
    h.pipe((3.543, 2.716, 1.251), 1.019, 0.043, white, G, n=48)
    for i in range(12):
        t = i * tau / 12
        h.bolt((3.543 + 1.026 * sin(t), 2.716 + 1.026 * cos(t), 1.298), 0.036, G)
    for y, w in [(1.014, 1.681), (1.24, 1.443), (1.46, 1.237)]:
        h.box((3.514, y, 1.072), (w, 0.153, 0.078), ink, E, 0.018)
        h.box((3.514, y + 0.068, 1.142), (w, 0.027, 0.031), white, G, 0.006)
    for d in [-1, 1]:
        x = -4.227 + d * 0.436
        h.rod((x, 3.742, 1.013), (x, 3.742, 1.238), 0.143, white, B, n=16)
        h.pipe((x, 3.742, 1.238), 0.124, 0.031, white, G, n=22)
        h.bolt((x, 3.742, 1.273), 0.041, I)
    h.finish()


def drive():
    s = dims["machine"]
    h = Model("Flywheel")
    R = s["radius"]
    for d in [-1, 1]:
        h.ring((d * 0.161, 0, 0), R, R - 0.189, 0.097, white, B, SIDE, 72, 0.021)
        h.pipe((d * 0.212, 0, 0), R - 0.097, 0.028, white, G, SIDE, n=63)
        h.ring((d * 0.103, 0, 0), 0.503, 0.282, 0.131, white, B, SIDE, 36, 0.033)
    h.ring((0, 0, 0), R - 0.049, R - 0.314, 0.271, green, E, SIDE, 64, 0.026)
    h.rod((-0.279, 0, 0), (0.276, 0, 0), 0.318, white, B, n=28)
    h.pipe((0.296, 0, 0), 0.236, 0.048, white, G, SIDE, 23)
    h.bolt((0.28, 0, 0), 0.149, G, SIDE)
    for i in range(12):
        t = i * tau / 12

        def put(r, a=0, x=0):
            return V((x, r * cos(t + a), r * sin(t + a)))

        h.tube(
            [put(0.418), put(0.987, 0.174), put(1.263, 0.203), put(1.846, 0.126)],
            [0.162, 0.087, 0.092, 0.163],
            white,
            B,
            n=10,
        )
        h.tube(
            [
                put(0.423, 0, 0.109),
                put(0.974, 0.173, 0.077),
                put(1.276, 0.202, 0.081),
                put(1.837, 0.133, 0.119),
            ],
            0.019,
            white,
            G,
        )
        h.pipe(put(1.51, 0.419, 0.018), 0.254, 0.036, white, G, SIDE, n=21)
        h.bolt(put(2.009, 0.174, 0.219), 0.043, G, SIDE)
    h.rod((0.193, 1.984, 0), (0.743, 1.984, 0), 0.093, white, B, n=14)
    h.turn(
        TIM,
        (0.453, 1.984, 0),
        [(0.134, 0), (0.166, 0.066), (0.117, 0.247), (0.154, 0.516), (0.071, 0.588)],
        0.762,
        SIDE,
        n=17,
    )
    h.finish()
    h = Model("Bearing")
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.282, -1.051),
            (0.391, -0.816),
            (0.333, -0.744),
            (0.323, -0.517),
            (0.181, -0.481),
            (0.172, -0.286),
        ],
        white,
        SIDE,
        n=28,
    )
    h.finish()
    h = Model("Pinion")
    h.rod((0.052, 0, 0), (0.254, 0, 0), 0.661, white, B, n=43)
    h.rod((0.027, 0, 0), (0.056, 0, 0), 0.557, ink, C, n=36)
    h.pipe((0.019, 0, 0), 0.593, 0.037, white, G, SIDE, n=41)
    h.rod((-0.019, s["eccentric"], 0), (0.051, s["eccentric"], 0), 0.106, white, B, n=14)
    h.rod((0.251, 0, 0), (0.316, 0, 0), 0.184, white, I, n=17)
    h.finish()
    h = Model("Rod")
    h.rod((0, 0, 0), (0, s["rod"], 0), 0.064, white, B, n=12)
    for dy in [0, s["rod"]]:
        h.rod((-0.093, dy, 0), (0.072, dy, 0), 0.146, white, B, n=18)
        h.bolt((-0.09, dy, 0), 0.068, G, Q(Y, -pi / 2))
    h.finish()
    h = Model("Needle")
    h.rod((s["pinionX"] - 0.071, 0, 0.343), (-4.186, 0, 0.343), 0.099, white, B, n=13)
    h.rod((-4.186, 0.067, 0.343), (-4.186, -0.376, 0.343), 0.161, white, B, n=16)
    h.pipe((-4.186, -0.276, 0.343), 0.166, 0.021, white, G, UP, n=19)
    h.rod((-4.186, -0.359, 0.343), (-4.186, -1.351, 0.343), 0.048, white, "Brushed", 0.033, n=11)
    h.rod((-4.186, -1.349, 0.343), (-4.186, -s["shaft"], 0.343), 0.033, white, "Brushed", 0.001, n=9)
    h.pipe((-4.177, -1.367, 0.386), 0.032, 0.009, white, G, n=17)
    h.finish()


def spindle():
    h = Model("Bobbin")
    h.turn(
        TIM,
        (0, 0, 0),
        [
            (1.236, 0),
            (1.303, 0.084),
            (1.279, 0.196),
            (0.452, 0.286),
            (0.452, 2.496),
            (1.217, 2.554),
            (1.298, 2.615),
            (1.274, 2.791),
            (0.411, 2.791),
            (0.362, 2.699),
            (0.36, 0.118),
        ],
        0.849,
        UP,
        56,
        True,
    )
    h.turn(
        "Yarn",
        (0, 0, 0),
        [
            (1.107, 0.246),
            (1.137, 0.282),
            (1.137, 2.46),
            (1.083, 2.55),
            (0.461, 2.545),
            (0.461, 0.247),
        ],
        red,
        UP,
        56,
        True,
    )
    for i in range(44):
        y = 0.254 + i * 0.051
        h.pipe(
            (0, y, 0),
            1.139,
            0.028,
            scale(red, r.uniform(0.691, 1.06)),
            "Yarn",
            Q(X, r.uniform(-0.066, 0.066)) @ UP,
            43,
            k=5,
        )
    for y in [0.076, 2.681]:
        h.pipe((0, y, 0), 1.301, 0.036, white, G, UP, n=59)
    h.finish()
    h = Model("Thread", dims["machine"]["at"])
    x, y, z = dims["machine"]["spool"]
    h.ring((x, 5.901, z), 0.616, 0.281, 0.138, white, B, UP, n=24)
    h.rod((x, 5.672, z), (x, 8.982, z), 0.264, white, B, n=24)
    h.ball((x, 8.941, z), (0.271, 0.311, 0.265), white, G, n=19, k=10)
    for dx, dy in [(-3.921, 6.531), (-0.847, 6.388)]:
        h.turn(
            B,
            (dx, 5.72, 0.572),
            [(0.131, 0), (0.123, 0.091), (0.07, 0.146), (0.053, dy - 5.721)],
            white,
            UP,
            16,
        )
        h.pipe((dx, dy + 0.178, 0.576), 0.167, 0.034, white, G, SIDE, n=24)
    h.tube(
        [
            (2.396, 7.227, 1.222),
            (1.226, 7.219, 1.219),
            (-0.842, 6.558, 0.583),
            (-2.674, 6.446, 0.521),
            (-3.911, 6.709, 0.591),
            (-4.556, 6.178, 1.21),
            (-4.737, 4.576, 1.25),
            (-4.664, 3.74, 1.292),
            (-4.203, 3.147, 1.234),
        ],
        0.028,
        red,
        D,
        n=7,
    )
    h.finish()


def build():
    cabinet()
    frame()
    filigree()
    drive()
    spindle()


def studio_silk():
    """Paint the editable UV fabric with the same warp and border as the live shader."""
    import bpy
    from paint import image

    cloth = bpy.data.objects["Pose · Brocade"].data
    uv = cloth.uv_layers.new(name="Warp")
    columns, rows = dims["cloth"]["segments"]
    assert len(cloth.vertices) == (columns + 1) * (rows + 1)
    for loop in cloth.loops:
        y, x = divmod(loop.vertex_index, columns + 1)
        uv.data[loop.index].uv = (x / columns, y / rows)
    mat = bpy.data.materials.new("Saffron damask")
    mat.use_nodes = True
    graph = mat.node_tree
    x, y, _, fiber = field(512, 1536)
    w = np.minimum(x, 1 - x)
    dx = x - 0.5
    dy = (y - 0.804) * 2.776
    d = np.hypot(dx, dy)
    a = np.arctan2(dx, dy)
    repeat = abs((17 * y) % 1 - 0.5)
    petals = abs(d - 0.203 - 0.046 * np.cos(9 * a)) < 0.007
    rim = abs(d - 0.304) < 0.008
    rays = abs(np.hypot(0.072 * np.sin(11 * a), d - 0.23) - 0.041) < 0.008
    edge = abs(w - 0.107) < 0.01
    zig = abs(w - 0.061 - 0.028 * (2 * repeat - 0.5)) < 0.006
    trim = np.minimum(abs(w - 0.021), abs(w - 0.127)) < 0.003
    tip = (d > 0.09) & (d < 0.194) & (np.cos(12 * a + 3 * d) > 0.646)
    line = np.minimum(abs(y - 0.936), abs(y - 0.961)) < 0.004
    stamp = (w > 0.134) & (y < 0.667) & (np.hypot(6 * x % 1 - 0.5, 21 * y % 1 - 0.5) < 0.13)
    gold = (
        edge
        | zig
        | trim
        | petals
        | rim
        | rays
        | (abs(d - 0.116) < 0.008)
        | tip
        | line
        | (y > 0.972)
        | stamp
    )
    ink = mix(rgb(0xD2331C), rgb(0x1F437B), (w < 0.11) | (y > 0.914))
    ink = mix(ink, rgb(0xFFBB29), gold)
    ink = mix(ink, rgb(0xFFE992), d < 0.088)
    dye = graph.nodes.new("ShaderNodeTexImage")
    dye.image = image("Sunloom embroidery", ink * (0.974 + 0.056 * fiber)[..., None])
    dye.location = (-564, 321)
    bs = graph.nodes.get("Principled BSDF")
    graph.links.new(dye.outputs["Color"], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.648
    bs.inputs["Sheen Weight"].default_value = 0.231
    cloth.materials[0] = mat
