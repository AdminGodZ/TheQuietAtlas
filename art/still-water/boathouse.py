"""Joinery and curved porcelain tiling of the ferry keeper's house."""

import math
from math import pi, sin, cos, sqrt, tau
from mathutils import Quaternion as Q, Vector as V
from studio import B, G, I, Model, S, SIDE, TIM, X, Y, Z, between, dims, polar, rng, white

pine = [0.424, 0.581, 0.734, 0.698, 0.912, 0.63, 0.569]
dark = (0.314, 0.289, 0.272)
beams = (0.456, 0.41, 0.382)
lacquer = 0x783119
blue = 0x253639
leaf = 0xB08049


def rosette(h, pos, r, mat=B, n=8):
    center = V(pos)
    for i in range(n):
        a = i * tau / n
        h.ball(
            center + polar(0.641 * r, a), [0.379 * r, 0.137 * r, 0.056 * r], white, mat, Q(Z, a), 8, 4
        )
    h.pipe(pos, 0.218 * r, 0.05 * r, white, mat, n=16, k=5)
    h.bolt(pos, 0.12 * r, mat)


def portals():
    spec = dims["porthole"]
    y = spec["center"][1]
    door = Model("MoonDoor", [spec["hinge"], y, spec["center"][2]])
    dx = -spec["hinge"]
    r = spec["radius"]
    door.rod([dx, 0, -0.074], [dx, 0, 0.013], r - 0.016, 0.379, TIM, n=72)
    # The lintel carries a curved rebate. Each radial end of a stave
    # is scribed to fit inside the circular iron band.
    for j in range(-6, 7):
        a = j * 0.148
        length = 2 * sqrt(0.986**2 - (abs(a) + 0.072) ** 2)
        door.box([dx + a, 0, 0.032], [0.146, length, 0.071], rng.choice(pine) * 0.87, TIM, 0.009)
        door.box([dx + a, 0, -0.068], [0.145, length, 0.022], rng.choice(pine), TIM, 0.005)
        if j % 2 == 0:
            for sign in [-1, 1]:
                door.bolt([dx + a, sign * (length * 0.5 - 0.048), 0.071], 0.018, I)
    door.ring([dx, 0, 0.051], 1.013, 0.916, 0.087, white, I, n=96, lip=0.012)
    door.ring([dx, 0, 0.099], 1.002, 0.959, 0.023, white, B, n=96)
    door.pipe([dx, 0, 0.094], 0.916, 0.009, 0.78, G, n=84)
    door.ring([dx, 0, -0.077], 1.012, 0.893, 0.02, white, I, n=80)
    for i in range(28):
        a = tau * i / 28
        door.bolt((dx + 0.943 * cos(a), 0.943 * sin(a), 0.102), 0.024, B)
    for s in [-1, 1]:
        for j in range(2):
            length = 0.757 if j == 0 else 0.511
            y1 = s * (0.436 + 0.098 * j)
            door.box([dx - 0.835 + length / 2, y1, 0.088], [length, 0.082, 0.041], 0.791, I, 0.011)
            door.ball([dx - 0.835 + length, y1, 0.089], [0.072, 0.061, 0.017], white, B)
            for k in range(4):
                door.bolt([dx - 0.773 + k * length * 0.265, y1, 0.111], 0.014, B)
        door.rod([0, s * 0.413, -0.007], [0, s * 0.611, -0.007], 0.045, white, B)
        door.beam([0.021, s * 0.492, -0.009], [dx - 0.815, s * 0.493, 0.083], 0.111, 0.076, 0.634, I)
        door.box([dx + 0.849, s * 0.01, -0.079], [0.097, 0.267, 0.031], white, I)
    for inner, outer, z, m in [
        (0, 0.214, 0.102, I),
        (0.119, 0.194, 0.127, B),
        (0.087, 0.123, 0.152, G),
    ]:
        if inner:
            door.ring([dx, 0, z], outer, inner, 0.048, white, m, n=44)
        else:
            door.rod([dx, 0, 0.077], [dx, 0, z], outer, white, m, n=44)
    for j in range(12):
        a = tau * j / 12
        door.bolt([dx + 0.174 * cos(a), 0.174 * sin(a), 0.156], 0.016, I)
    door.ball([dx, 0, 0.152], [0.103, 0.103, 0.061], white, B, n=19, k=11)
    for s in [-1, 1]:
        door.box([dx + 0.077 * s, 0, 0.222], [0.044, 0.061, 0.147], white, B, 0.007)
        door.bolt([dx + 0.077 * s, 0, 0.296], 0.019, G)
    door.rod([dx - 0.118, 0, 0.28], [dx + 0.118, 0, 0.28], 0.016, white, G)
    door.finish()
    knock = Model("Knocker", spec["knocker"], parent=door.root)
    knock.ring([0, 0, 0], 0.041, 0.02, 0.094, white, B, SIDE, n=20)
    knock.rod([0, -0.031, 0], [0, -0.078, 0], 0.021, white, B)
    knock.pipe([0, -0.191, 0], 0.128, 0.022, white, B, n=42, k=9)
    for s in [-1, 1]:
        knock.ball([0.122 * s, -0.189, 0], [0.027, 0.058, 0.028], white, G)
    knock.finish()


def window(h, side, x, idx):
    spec = dims["window"]
    y = spec["y"]
    form = Model("Paper" + str(idx), [x, y, 0], parent=h.root)
    form.box([0, 0, 0.016], [1.084, 1.038, 0.018], white, "Silk", 0)
    for s in [-1, 1]:
        form.box([s * 0.57, 0, 0.033], [0.096, 1.231, 0.169], dark, TIM, 0.007)
        form.box([0, s * 0.542, 0.043], [1.236, 0.074, 0.137], beams, TIM, 0.009)
        for i in range(2):
            z = 0.058 if i == 0 else -0.029
            form.box([s * 0.496, 0, z], [0.029, 1.062, 0.049], dark)
            form.box([0, s * 0.462, z], [1.021, 0.025, 0.04], dark)
        for f in [-1, 1]:
            form.rod([s * 0.568, f * 0.524, 0.23], [s * 0.568, f * 0.557, 0.23], 0.029, white, B)
            form.box([s * 0.569, f * 0.54, 0.137], [0.056, 0.028, 0.188], white, I)
    for z in [-0.009, 0.053]:
        for i in [-1, 0, 1]:
            form.box([i * 0.242, 0, z], [0.035, 1.027, 0.042], beams, TIM, 0.004)
        for sy in [-0.239, 0.0, 0.239]:
            form.box([0, sy, z], [1.019, 0.026, 0.044], dark, TIM, 0.003)
        for i in [-1, 1]:
            for j in [-1, 1]:
                form.box(
                    [i * 0.366, j * 0.349, z], [0.109, 0.109, 0.013], dark, TIM, 0.005, Q(Z, pi / 4)
                )
                form.bolt([i * 0.366, j * 0.349, z + 0.01], 0.034, B)
    form.box([0, -0.602, 0.072], [1.497, 0.091, 0.372], beams, TIM, 0.011)
    form.box([0, 0.645, 0.138], [1.52, 0.083, 0.48], dark, TIM, 0.011, Q(X, 0.157))
    form.box([0, 0.608, 0.37], [1.52, 0.051, 0.018], white, B)
    form.finish()
    for s in [-1, 1]:
        shutter = Model(
            "Shutter" + str(idx) + ("A" if s < 0 else "B"),
            [s * spec["hinge"], 0, spec["offset"]],
            Q(Y, s * 2.88),
            form.root,
        )
        mid = -s * (spec["width"] / 2 + 0.009)
        for i in range(4):
            a = -s * (0.076 + 0.133 * i)
            shutter.box([a, 0, 0], [0.131, 1.037, 0.044], 0.47 + 0.242 * rng.random(), TIM, 0.006)
        for b in [-1, 1]:
            for k in [-1, 1]:
                shutter.box([mid, k * 0.352, 0.032 * b], [0.529, 0.074, 0.018], 0.536, TIM, 0.004)
                shutter.box([mid, k * 0.352, 0.043 * b], [0.512, 0.046, 0.009], white, I, 0.003)
            shutter.box([mid, 0, -0.022 * b], [0.032, 0.956, 0.017], 0.53, TIM, 0.002, Q(Z, 0.439))
            for k in [-1, 1]:
                for t in [0, 0.154, 0.356]:
                    shutter.bolt(
                        [-s * (0.056 + t), k * 0.352, 0.047 * b], 0.014, B, Q(X, pi if b < 0 else 0)
                    )
        shutter.finish()


def wall(side):
    front = side == 0
    end = side % 2 == 1
    span = 1.81 if end else 3.574
    yaw = Q(Y, side * pi / 2)
    origin = yaw @ V((0, 0, 3.574 if end else 1.814))
    h = Model("Wall" + str(side), origin, yaw)
    win = [] if side == 1 else [0] if end else [-2.282, 2.282]
    num = 16 if end else 34
    board = 2 * span / num
    for i in range(num):
        x = (i + 0.5) * board - span
        a = abs(x)
        low = 0.467
        high = 2.937 if not end else 4.29 - 1.003 * a + 0.183 * a * a
        if front and a < 1.071:
            low = 1.626 + sqrt(max(0, 1.132**2 - max(0, a - 0.105) ** 2))
        parts = [(low, high)]
        if any(abs(x - w) < 0.572 for w in win):
            parts = [(0.467, 1.319), (2.29, high)]
        for p, q in parts:
            if q - p < 0.01:
                continue
            shade = rng.choice(pine)
            h.box(
                [x, (p + q) / 2, -0.064 - rng.random() * 0.014],
                [board - 0.003, q - p, 0.13],
                shade,
                TIM,
                0.005,
            )
            if p < 0.61:
                for yy in [0.669, 0.993]:
                    h.bolt([x, yy, 0.008], 0.013, I)
        if front and a < 1.04 and a > 0.17:
            limit = 1.626 - sqrt(max(0, 1.083**2 - max(0, a - 0.102) ** 2))
            if limit > 0.483:
                h.box([x, (0.474 + limit) / 2, -0.068], [board - 0.005, limit - 0.473, 0.134], 0.56)
    for s in [-1, 1]:

        def post(a, H, thick):
            h.box([a, H * 0.5 + 0.388, 0.022], [thick, H, 0.196], dark, TIM, 0.013)
            for y in [0.618, 2.62, 2.791]:
                h.box([a, y, 0.041], [thick + 0.032, 0.085, 0.207], white, I, 0.006)
                h.bolt([a, y, 0.147], 0.022, B)
            h.box([a, 0.523, 0.036], [thick + 0.062, 0.172, 0.217], white, I, 0.006)

        post(s * (span - 0.08), 2.477, 0.179)
        if not end:
            post(s * 1.274, 2.553, 0.159)
            for y in [0.581, 0.849]:
                h.box([s * 2.379, y, 0.031], [2.219, 0.113, 0.149], beams)
        elif side == 1:
            h.box([s * 0.65, 1.678, 0.032], [0.16, 2.339, 0.143], beams)
    for y in [2.682, 2.841]:
        h.box([0, y, 0.007], [span * 2 + 0.25, 0.123, 0.22], dark, TIM, 0.013)
    if end:
        for i in range(8):
            h.box([0, 2.947 + i * 0.148, 0.061], [3.279 - 0.407 * i, 0.137, 0.121], beams)
        for s in [-1, 1]:
            h.beam([s * 1.433, 2.891, 0.128], [0, 4.081, 0.128], 0.111, 0.115, 0.46, TIM, 0.009)
        h.rod([0, 3.346, 0.093], [0, 3.346, 0.166], 0.326, 0.557, I, n=28)
        h.pipe([0, 3.346, 0.177], 0.316, 0.033, white, B, n=32)
        rosette(h, [0, 3.346, 0.181], 0.241, B, 10)
    if front:
        # A real annular bronze rebate, separated from the rotating door.
        h.ring([0, 1.626, 0], 1.224, 1.038, 0.187, 0.643, TIM, n=104, lip=0.019)
        h.ring([0, 1.626, 0.107], 1.179, 1.023, 0.088, white, B, n=104, lip=0.011)
        h.pipe([0, 1.626, 0.142], 1.163, 0.017, white, G, n=108)
        h.ring([0, 1.626, 0.071], 1.036, 0.979, 0.051, 0.586, I, n=88)
        for i in range(32):
            angle = tau * i / 32
            h.bolt([1.102 * cos(angle), 1.626 + 1.102 * sin(angle), 0.16], 0.03, I)
        h.box([0, 0.512, 0.19], [1.671, 0.099, 0.557], 0.893, TIM, 0.011)
        for x in [-0.751, 0.751]:
            h.box([x, 0.566, 0.23], [0.07, 0.018, 0.443], white, B)
    for j, x in enumerate(win):
        window(h, side, x, 4 if end else side + j)
    h.finish()


def floor():
    h = Model("HouseFloor")
    for i in range(29):
        x = (i - 14) * 0.242
        h.box([x, 0.409, -0.0935], [0.238, 0.093, 3.277], 0.581 + 0.26 * rng.random(), TIM, 0.005)
    for z in [-1.612, -0.698, 0.656, 1.341]:
        h.box([0, 0.256, z], [7.15, 0.224, 0.177], dark)
    for x in [-3.54, -2.338, -1.124, 1.124, 2.338, 3.54]:
        for z in [-1.612, 1.326]:
            h.rod([x, -0.539, z], [x, 0.421, z], 0.168, dark, TIM, 0.143)
    h.finish()


def height(x, z):
    u = abs(x) / 4.258
    a = abs(z)
    return 4.384 - 1.006 * a + 0.178 * a * a + (0.218 + 0.148 * a / 2.631) * u**5


def pantile(h, loc, i, j, shade, reverse=False):
    vs = []
    uv = []
    faces = []
    light = []
    k = 8
    for row, (b, y, fade) in enumerate(
        [
            (0, 0, 0.636),
            (0.916, 0.021, 1.0),
            (1, 0.017, 0.954),
            (1, -0.019, 0.715),
            (0.904, -0.038, 0.448),
        ]
    ):
        for v in range(k + 1):
            a = v / k
            flute = 0.061 * cos(a * tau) * 0.744 + 0.008 * cos(a * tau * 2)
            q = loc(a, b, flute + y)
            vs.append(q)
            uv.append(((i + a) * 0.201, (j + b) * 0.246))
            light.append((0.78 + 0.22 * cos(a * tau)) * fade)
            n = len(vs) - 1
            if v and row:
                f = (n - k - 2, n - 1, n, n - k - 1)
                faces.append(tuple(reversed(f)) if reverse else f)
    h.part(S, vs, faces, shade, uv, light, smooth=True)


def roof():
    h = Model("Eaves")
    # Splayed timber rafters and visible tongue-and-groove underboarding.
    for s in [-1, 1]:
        for i in range(19):
            x = (i - 9) * 0.456
            for j in range(8):
                a, b = j * 0.327, (j + 1) * 0.327 + 0.014
                h.beam(
                    [x, height(x, a) - 0.251, s * a],
                    [x, height(x, b) - 0.251, s * b],
                    0.155,
                    0.137,
                    dark,
                    TIM,
                    0.007,
                )
            y = height(x, 2.611)
            h.box([x, y - 0.229, s * 2.586], [0.153, 0.199, 0.281], 0.471)
            h.box([x, y - 0.213, s * 2.741], [0.13, 0.141, 0.039], white, B)
            h.bolt([x, y - 0.208, s * 2.759], 0.023, I, Q(Y, 0 if s == 1 else pi))
        for j in range(10):
            z0, z1 = j * 0.263, (j + 1) * 0.263
            for i in range(12):
                x = (i - 5.5) * 0.701
                z = (z0 + z1) / 2
                pitch = math.atan(1.006 - 0.356 * z)
                slope = math.atan(5 * (x / 4.258) ** 4 / 4.258 * (0.218 + 0.148 * z / 2.631)) * (
                    1 if x > 0 else -1
                )
                h.box(
                    (x, height(x, z) - 0.126, s * z),
                    (0.718, 0.105, 0.268 / cos(pitch)),
                    0.442,
                    TIM,
                    0.0013,
                    Q(Z, slope) @ Q(X, s * pitch),
                )
        for j in range(11):
            for i in range(32):

                def point(u, v, d):
                    x = (i + u - 16) * 0.265
                    z = (j + v * 1.147) * 0.239
                    return (x, height(x, z) + d, s * z)

                tone = 0.75 + 0.25 * rng.random()
                shade = (tone * (0.89 + 0.111 * rng.random()), tone, tone)
                pantile(h, point, i, j, shade, s < 0)
                if j == 10:
                    x, y, z = point(0, 1, 0)
                    h.rod([x, y, z - 0.074 * s], [x, y, z + 0.021 * s], 0.071, white, S, n=14)
                    h.pipe([x, y, z + 0.022 * s], 0.052, 0.009, white, B, n=12, k=4)
                    h.bolt([x, y, z + s * 0.031], 0.023, B, Q(Y, 0 if s > 0 else pi))
        for i in range(36):
            x = (i - 17.5) * 0.235
            y = height(x, 2.626) - 0.099
            q = Q(Z, math.atan((height(x + 0.121, 2.626) - height(x - 0.121, 2.626)) / 0.242))
            h.box((x, y, s * 2.643), (0.246, 0.149, 0.148), beams, TIM, 0.007, q)
            h.box((x, y - 0.02, s * 2.724), (0.246, 0.022, 0.016), white, B, 0.002, q)
    for i in range(32):
        x = -4.352 + 0.272 * i
        a = (x, height(x, 0) + 0.114, 0)
        b = (x + 0.284, height(x + 0.284, 0) + 0.114, 0)
        h.rod(a, b, 0.178, white, S, n=16)
        h.rod(a, between(a, b, 0.16), 0.19, 0.644, S, n=16)
        if i % 2 == 0:
            h.pipe(a, 0.189, 0.012, white, B, SIDE, 22, k=5)
    for s in [-1, 1]:
        x = 4.389 * s
        y = height(x, 0) + 0.178
        h.rod([x - 0.055 * s, y, 0], [x + 0.055 * s, y, 0], 0.207, white, B, n=32)
        h.ball([x, y + 0.149, 0], [0.122, 0.169, 0.12], white, B)
        h.rod([x, y + 0.283, 0], [x, y + (0.351 if s < 0 else 0.526), 0], 0.06, white, G, 0.003)
        h.pipe([x + 0.064 * s, y, 0], 0.147, 0.019, white, I, SIDE)
        for side in [-1, 1]:
            for i in range(10):
                z = side * i * 0.264
                z1 = z + 0.279 * side
                h.beam(
                    (4.196 * s, height(4.198, z) - 0.146, z),
                    (4.196 * s, height(4.198, z1) - 0.146, z1),
                    0.127,
                    0.159,
                    dark,
                )
                h.beam(
                    (4.244 * s, height(4.21, z) - 0.111, z),
                    (4.244 * s, height(4.21, z1) - 0.111, z1),
                    0.041,
                    0.098,
                    0.836,
                    B,
                )

    # Small cross gable shading the portal. Each tile follows the valley
    # where the canopy runs into the main roof.
    def crest(x, z):
        u = abs(x) / 1.519
        return 3.851 - 0.999 * u + 0.207 * u * u + 0.03 * (z - 2)

    for side in [-1, 1]:
        for j in range(6):
            for i in range(9):

                def point(u, v, d):
                    x = (j + v * 1.098) * 0.248 * side
                    start = 0.602 + 0.689 * (abs(x) / 1.522)
                    z = start + (3.014 - start) * (i + u) / 9
                    return (x, crest(x, z) + d, z)

                pantile(h, point, i, j, rng.uniform(0.638, 0.941), side > 0)
        h.beam([0, 3.646, 2.917], [1.554 * side, 2.911, 2.917], 0.157, 0.142, 0.512, TIM, 0.013)
        h.beam([0, 3.733, 3.042], [1.554 * side, 2.982, 3.042], 0.041, 0.053, white, B, 0.006)
        h.beam([1.128 * side, 2.531, 1.931], [1.213 * side, 2.893, 2.784], 0.13, 0.127, 0.421)
        h.box([1.289 * side, 2.891, 2.373], [0.173, 0.162, 1.167], 0.55)
        h.box([1.289 * side, 2.886, 2.962], [0.164, 0.162, 0.058], white, B)
        h.bolt([1.289 * side, 2.883, 2.998], 0.047, I)
    for j in range(-6, 7):
        x = j * 0.207
        hh = 0.763 - 0.452 * abs(x)
        h.box((x, 2.852 + 0.5 * hh, 2.872), (0.201, hh, 0.111), rng.uniform(0.421, 0.63))
    h.box((0, 2.884, 2.929), (2.904, 0.147, 0.11), dark)
    h.box((0, 3.246, 2.961), (0.129, 0.672, 0.073), beams)
    h.rod((0, 3.696, 0.56), (0, 3.852, 3.095), 0.105, white, S, n=20)
    h.rod((0, 3.847, 3.012), (0, 3.858, 3.133), 0.153, white, B, n=28)
    for i in [0, 1]:
        y = [3.224, 3.851][i]
        h.pipe((0, y, 3.007 + i * 0.133), 0.146 - i * 0.051, 0.017, white, G)
        rosette(h, [0, y, 3.029 + 0.122 * i], 0.128 - 0.041 * i, B, 9)
    h.finish()


def build():
    floor()
    for i in range(4):
        wall(i)
    portals()
    roof()
