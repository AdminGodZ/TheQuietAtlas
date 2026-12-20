"""An electric car with elliptical end bays, door pockets and a clerestory."""

from math import sin, cos, pi, tau
from studio import Model, V, Q, X, Y, Z, UP, SIDE, rng, dims, white, B, G, C, TIM, I

green = 0x0C5145
jade = 0x126257
dark = 0x112C2C
ink = 0x181920
pearl = 0xFFE5B9
red = 0x9E3226
blush = 0xF9C6B6
E = "Enamel"
L = "Leather"
CU = "Copper"


def petal(h, p, r, rot=Q(), col=white, m=G):
    p = V(p)
    for j in range(5):
        a = tau * j / 5
        h.ball(
            p + rot @ V((r * 0.54 * sin(a), r * 0.54 * cos(a), 0)),
            (r * 0.264, r * 0.462, r * 0.081),
            col,
            m,
            rot @ Q(Z, -a),
            n=8,
            k=4,
        )
    h.ball(p + rot @ Z * 0.003, (r * 0.187, r * 0.187, r * 0.154), white, B, rot, n=9, k=5)


def body(h, y, thickness, lip, color=green, mat=E):
    # A rolled edge follows the same ellipse as the end windows.
    s = dims["tram"]
    n = 28
    vs = []
    fs = []
    shade = []
    loop = 2 * n + 2
    k = min(0.021, thickness * 0.244)
    for j, (dy, w, f) in enumerate(
        [
            (-thickness / 2, -k, 0.618),
            (k - thickness / 2, 0, 0.917),
            (thickness / 2 - k, 0, 1.0),
            (thickness / 2, -k, 0.873),
        ]
    ):
        for d in [1, -1]:
            for i in range(n + 1):
                a = -pi / 2 + pi * i / n
                x = d * (s["half"] + (s["nose"] + lip + w) * cos(a))
                z = d * (s["width"] + lip + w) * sin(a)
                vs.append((x, y + dy, z))
                shade.append(f)
        if j:
            for i in range(loop):
                a = (j - 1) * loop + i
                b = (j - 1) * loop + (i + 1) % loop
                fs.append((a, a + loop, b + loop, b))
    fs.extend([tuple(range(loop)), tuple(reversed(range(3 * loop, 4 * loop)))])
    h.part(mat, vs, fs, color, colors=shade)


def gear():
    h = Model("Gear")
    for axle in [-2.386, 2.386]:
        for i in [-1, 1]:
            x = axle + 0.526 * i
            h.rod((x, 0.347, -0.887), (x, 0.347, 0.887), 0.067, white, I, n=12)
            for side in [-1, 1]:
                point = V((x, 0.348, side * 0.65))
                q = Q(Y, pi if side < 0 else 0)
                h.ring(point, 0.346, 0.25, 0.124, white, I, q, n=37, lip=0.016)
                h.ring(point - Z * side * 0.062, 0.384, 0.314, 0.024, white, I, q, n=32)
                h.pipe(point + Z * side * 0.049, 0.313, 0.013, white, B, q, n=28)
                for j in range(8):
                    a = j * tau / 8
                    h.rod(point, point + V((0.276 * cos(a), 0.276 * sin(a), 0)), 0.032, dark, C, n=6)
                h.rod(point, point + Z * side * 0.273, 0.123, white, I, n=17)
                h.box(point + Z * side * 0.238, (0.262, 0.209, 0.207), dark, E, 0.021)
                h.bolt(point + Z * side * 0.349, 0.077, B, q)
                for j in [-1, 1]:
                    h.box(
                        point + V((0.111 * j, 0.081, 0.262 * side)),
                        (0.035, 0.31, 0.116),
                        white,
                        B,
                        d=0.006,
                    )
        for side in [-1, 1]:
            z = 0.878 * side
            h.box((axle, 0.51, z), (1.587, 0.14, 0.181), dark, E, 0.014)
            h.beam((axle - 0.772, 0.539, z), (axle - 0.465, 0.217, z), 0.104, 0.106, white, I)
            h.beam((axle + 0.772, 0.539, z), (axle + 0.465, 0.217, z), 0.104, 0.106, white, I)
            h.box((axle, 0.196, z), (1.124, 0.064, 0.161), white, I, d=0.009)
            for x in [axle - 0.171, axle + 0.171]:
                pts = [
                    (x + 0.083 * cos(j * 0.741), 0.214 + 0.0048 * j, z + 0.083 * sin(j * 0.741))
                    for j in range(52)
                ]
                h.tube(pts, 0.016, white, B, n=6)
    for sign in [-1, 1]:
        h.box((0, 0.466, sign * 0.791), (2.541, 0.157, 0.224), white, I)
        h.box((0, 0.295, sign * 0.863), (1.426, 0.331, 0.449), dark, E, 0.038)
        h.box((0, 0.317, sign * 1.097), (1.25, 0.223, 0.036), white, I, 0.017)
        for j in range(-8, 9):
            h.box(
                (j * 0.071, 0.312, sign * 1.123), (0.029, 0.133, 0.026), 0.687, B, 0.004, Q(Z, 0.211)
            )
        for a in range(3):
            h.tube(
                [
                    (-2.732, 0.454 + a * 0.033, 0.971 * sign),
                    (-1.219, 0.418 + a * 0.029, 0.992 * sign),
                    (-0.89, 0.494 + a * 0.031, 0.992 * sign),
                    (0.96, 0.494 + a * 0.031, 0.992 * sign),
                    (1.219, 0.38 + a * 0.029, 0.991 * sign),
                    (2.732, 0.454 + a * 0.033, 0.992 * sign),
                ],
                0.013,
                0.78,
                B,
                n=6,
            )
    h.finish()


def foundation():
    h = Model("Chassis")
    body(h, 0.575, 0.126, 0.038, dark)
    body(h, 0.673, 0.113, 0.047, green)
    body(h, 0.711, 0.019, 0.061, white, B)
    body(h, 0.753, 0.081, 0, 0.643, TIM)
    for i in range(-9, 10):
        z = i * 0.117
        length = dims["tram"]["half"] + dims["tram"]["nose"] * (1 - (z / 1.147) ** 2) ** 0.5 - 0.104
        h.box((0, 0.816, z), (2 * length, 0.049, 0.114), rng.uniform(0.613, 0.951), TIM, 0.006)
    for d in [-1, 1]:
        for x in [-2.741, 2.741]:
            h.box((x, 0.603, 1.257 * d), (1.18, 0.084, 0.214), 0.828, TIM, 0.011)
            h.box((x, 0.423, 1.413 * d), (1.19, 0.063, 0.173), 0.572, TIM, 0.009)
            for dx in [-0.468, 0.468]:
                h.beam((x + dx, 0.393, 1.478 * d), (x + dx, 0.56, 0.992 * d), 0.039, 0.048, white, I)
            h.box((x, 0.432, d * 1.501), (1.2, 0.044, 0.037), white, B, 0.004)
    h.finish()
    gear()


def wall():
    s = dims["tram"]
    h = Model("CarWall")
    for c in [0, 1, 2]:
        x = [0, -3.356, 3.356][c]
        l = [4.388, 0.168, 0.168][c]
        h.box((x, 1.129, 0), (l, 0.666, 0.099), green, E, d=0.014)
        for y in [0.892, 1.413]:
            h.box((x, y, 0.061), (l, 0.026, 0.015), white, G, d=0.004)
    h.box((0, 2.844, 0), (6.89, 0.117, 0.168), green, E, d=0.022)
    h.box((0, 2.892, 0.101), (6.945, 0.039, 0.027), white, G, d=0.008)
    for x in [-3.379, -2.182, 2.182, 3.379]:
        h.box((x, 2.001, 0), (0.114, 1.974, 0.109), 0.732, TIM, 0.013)
        h.box((x, 2.096, 0.059), (0.086, 1.362, 0.016), pearl, E, 0.004)
        h.box((x, 2.101, 0.067), (0.021, 1.382, 0.022), white, B, 0.002)
    for i in range(6):
        x = (i - 2.5) * 0.711
        h.box((x, 1.461, 0.016), (0.72, 0.073, 0.182), 0.931, TIM, d=0.01)
        h.box((x, 2.718, 0.009), (0.715, 0.151, 0.113), pearl, E, 0.009)
        h.box((x, 2.61, 0), (0.712, 0.064, 0.127), 0.731, TIM, d=0.009)
        h.box((x, 2.554, 0.031), (0.657, 0.043, 0.042), white, B, 0.003)
        for d in [-1, 1]:
            h.box((x + 0.327 * d, 2.083, 0), (0.064, 1.247, 0.107), 0.761, TIM, d=0.008)
            h.box((x + 0.338 * d, 2.126, 0.064), (0.034, 1.204, 0.048), pearl, E, d=0.006)
            h.bolt((x + 0.329 * d, 1.592, 0.094), 0.017, B)
        h.box((x, 2.049, 0), (0.599, 1.108, 0.017), white, "Glass", d=0.003)
        h.box((x, 1.088, 0.059), (0.661, 0.324, 0.024), jade, E, d=0.009)
        h.box((x, 1.089, 0.076), (0.609, 0.271, 0.014), green, E, d=0.004)
        for j in range(6):
            h.box((x + j * 0.094 - 0.237, 2.731, 0.068), (0.057, 0.064, 0.018), dark, C, d=0.005)
    # Twin gold pinstripes with corner fans flank the car number.
    for d in [-1, 1]:
        for y in [1.31, 1.34, 0.972]:
            h.box((1.382 * d, y, 0.087), (1.381, 0.013, 0.014), white, G, 0.003)
        h.pipe((1.419 * d, 1.151, 0.091), 0.127, 0.012, white, G, n=26)
        petal(h, (1.419 * d, 1.151, 0.096), 0.093)
    h.box((0, 1.147, 0.098), (1.214, 0.451, 0.056), white, B, d=0.026)
    h.box((0, 1.147, 0.139), (1.164, 0.391, 0.052), dark, C, d=0.014)
    for d in [-1, 1]:
        petal(h, (d * 0.388, 1.147, 0.176), 0.122)
        h.bolt((d * 0.516, 1.147, 0.168), 0.017, B)
    h.turn(
        G,
        (-0.112, 1.147, 0.184),
        [(0.123, -0.012), (0.123, 0.008), (0.088, 0.011), (0.088, -0.012)],
        white,
        None,
        32,
        True,
    )
    h.tube(
        [
            (0.021, 1.211, 0.184),
            (0.061, 1.264, 0.184),
            (0.147, 1.264, 0.184),
            (0.193, 1.218, 0.184),
            (0.176, 1.163, 0.184),
            (0.038, 1.044, 0.184),
            (0.19, 1.044, 0.184),
        ],
        0.021,
        white,
        G,
        n=7,
    )
    h.finish()
    # Place once in each wall bay. Their stops, handles and slides are local.
    for d in [-1, 1]:
        h = Model("Slider" + ("R" if d > 0 else "L"))
        width = s["doorWidth"]
        h.box((0, 1.226, 0), (width, 0.759, 0.064), 0.81, TIM, 0.013)
        h.box((0, 1.23, 0.047), (width - 0.082, 0.58, 0.033), red, E, 0.014)
        h.box((0, 1.224, 0.071), (width - 0.137, 0.504, 0.021), 0.652, TIM, 0.008)
        for j in range(4):
            h.box((j * 0.078 - 0.116, 1.226, 0.088), (0.014, 0.42, 0.011), 0.384, TIM, 0)
        h.box((0, 2.146, 0), (width - 0.093, 1.02, 0.024), white, "Glass")
        for k in [-1, 1]:
            h.box((k * (width * 0.5 - 0.028), 2.191, 0), (0.051, 1.179, 0.069), 0.72, TIM, 0.008)
            h.box((k * (width * 0.5 - 0.042), 2.18, 0.036), (0.016, 1.113, 0.019), white, B, 0.003)
        for y in [1.581, 2.728]:
            h.box((0, y, 0), (width, 0.086, 0.081), 0.792, TIM, d=0.009)
        for y in [1.459, 1.775]:
            h.rod((-d * 0.161, y, 0.062), (-d * 0.161, y, 0.151), 0.017, white, B, n=8)
        h.rod((-d * 0.161, 1.459, 0.148), (-d * 0.161, 1.775, 0.148), 0.018, white, G, n=9)
        h.finish()


def vestibule():
    s = dims["tram"]
    r = s["nose"]
    w = s["width"]
    h = Model("Vestibule")

    def curve(a, y, b=0):
        return V(((r + b) * cos(a), y, (w + b) * sin(a)))

    def mould(y, t, lip, c, m, n=39):
        h.tube([curve(i * pi / (n - 1) - pi / 2, y, lip) for i in range(n)], t, c, m, n=8)

    def strip(y0, y1, offset, c, m, a=-pi / 2, b=pi / 2, n=36):
        vs = []
        fs = []
        uv = []
        for j in range(n + 1):
            a0 = a + (b - a) * j / n
            for y in [y0, y1]:
                vs.append(curve(a0, y, offset))
                uv.append((j / n * 1.88, y * 0.611))
            if j:
                k = 2 * j
                fs.append((k - 2, k - 1, k + 1, k))
        h.part(m, vs, fs, c, uv=uv, smooth=True)

    strip(0.783, 1.573, 0, green, E)
    strip(0.794, 1.541, -0.044, 0.72, TIM)
    strip(2.682, 2.912, 0, green, E)
    strip(2.682, 2.912, -0.034, 0.573, TIM)
    for y, t, k, c, m in [
        (0.809, 0.038, 0.01, dark, C),
        (0.897, 0.019, 0.011, white, G),
        (0.938, 0.012, 0.013, white, B),
        (1.403, 0.014, 0.009, white, G),
        (1.443, 0.014, 0.013, white, G),
        (1.523, 0.058, 0.016, 0.837, TIM),
        (1.57, 0.037, 0.038, white, B),
        (2.684, 0.053, 0, 0.846, TIM),
        (2.729, 0.017, 0.049, white, G),
        (2.881, 0.024, 0.036, white, B),
    ]:
        mould(y, t, k, c, m)
    for i in range(7):
        t = pi * i / 6 - pi / 2
        if i != 6:
            strip(1.567, 2.632, -0.019, white, "Glass", t, t + pi / 6, 8)
        for y, dy, th, c, m, dist in [
            (2.14, 1.18, 0.092, 0.741, TIM, 0),
            (2.143, 1.074, 0.084, pearl, E, 0.054),
            (2.173, 1.081, 0.017, white, G, 0.102),
        ]:
            h.box(curve(t, y, dist), (th, dy, th), c, m, 0.009, Q(Y, -t))
        if i != 6:
            strip(2.494, 2.643, 0.011, 0xC2A278, E, t + 0.027, t + pi / 6 - 0.027, 8)
    for y in [2.494, 2.544]:
        mould(y, 0.018, 0.023, white, B)
    for i in range(19):
        a = (i - 9) * 0.156
        h.bolt(curve(a, 0.848, 0.014), 0.019, B, Q(Y, pi / 2 - a))
    for d in [-1, 1]:
        q = Q(Y, pi / 2 - 0.854 * d)
        p = curve(0.854 * d, 1.214, 0.021)
        h.ring(p, 0.128, 0.089, 0.062, white, B, q, n=23)
        h.ball(
            p + q @ Z * 0.018, (0.091, 0.091, 0.066), white, "Lamp" if d > 0 else "Shade", q, 14, 8
        )
        petal(h, curve(1.296 * d, 1.218, 0.024), 0.139, Q(Y, pi / 2 - 1.296 * d))
        h.rod(curve(d * 1.406, 0.941, 0.051), curve(d * 1.406, 1.441, 0.051), 0.021, white, B, n=7)
    # Riveted lifeguard and a sprung centre coupling.
    for j in range(-8, 9):
        t = j * 0.134
        h.beam(curve(t, 0.142, 0.176), curve(t, 0.533, 0.056), 0.041, 0.051, white, I, 0.003)
    for y, k in [(0.137, 0.178), (0.284, 0.144), (0.469, 0.083), (0.53, 0.063)]:
        mould(y, 0.047, k, dark, C, 29)
    mould(0.419, 0.019, 0.11, white, B, 27)
    h.rod((r - 0.113, 0.495, 0), (r + 0.257, 0.495, 0), 0.104, white, I, n=16)
    h.box((r + 0.268, 0.512, 0), (0.161, 0.178, 0.241), white, I, 0.034)
    h.box((r + 0.324, 0.514, 0), (0.072, 0.059, 0.164), dark, C, 0.01)
    for d in [-1, 1]:
        h.pipe((r + 0.228, 0.413, d * 0.113), 0.057, 0.014, 0.837, B, SIDE, n=14)
    h.finish()
    h = Model("Headlamp", (r + 0.012, 1.207, 0))
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.181, -0.031),
            (0.212, 0.046),
            (0.263, 0.096),
            (0.275, 0.173),
            (0.246, 0.231),
            (0.199, 0.236),
            (0.152, 0.152),
        ],
        white,
        SIDE,
        n=36,
    )
    h.pipe((0.188, 0, 0), 0.254, 0.026, white, G, SIDE, n=38)
    h.ball((0.212, 0, 0), (0.079, 0.207, 0.207), white, "Lamp", n=22, k=14)
    for i in range(6):
        t = tau * i / 6
        h.bolt((0.239, 0.228 * cos(t), 0.228 * sin(t)), 0.016, B, SIDE)
    h.finish()
    h = Model("RollBox", (r + 0.371, 2.773, 0), SIDE)
    h.box((0, 0, -0.209), (1.421, 0.376, 0.064), green, E, 0.013)
    for d in [-1, 1]:
        h.box((d * 0.396, 0, -0.334), (0.086, 0.173, 0.296), white, B, 0.011)
    for d in [-1, 1]:
        h.box((d * 0.684, 0, 0), (0.084, 0.384, 0.351), dark, E, 0.021)
        h.box((0, d * 0.184, 0), (1.398, 0.048, 0.361), green, E, 0.013)
        h.box((0, d * 0.199, 0.146), (1.391, 0.031, 0.037), white, B, 0.006)
    h.finish()
    h = Model("Rollsign")
    for j in range(3):
        q = Q(X, -j * tau / 3)
        h.box(q @ Z * 0.077, (1.241, 0.234, 0.013), [dark, red, jade][j], C, d=0.004, rot=q)
        for d in [-1, 1]:
            petal(h, q @ V((d * 0.456, 0, 0.089)), 0.086, q, pearl, C)
        for i in range(3):
            # The top panel carries small pressed pictograms.
            mark = q @ V(((i - 1) * 0.21, 0, 0.091))
            if i == 1:
                h.pipe(mark, 0.072, 0.012, pearl, "Shade", q, n=19)
            elif i == 0:
                h.box(mark, (0.12, 0.027, 0.011), white, "Shade", 0.003, q)
                h.box(mark, (0.029, 0.142, 0.012), white, "Shade", 0.002, q)
            else:
                h.tube(
                    [
                        mark + q @ V((a, b, 0))
                        for a, b in [(-0.063, -0.043), (0.002, 0.073), (0.071, -0.043)]
                    ],
                    0.013,
                    white,
                    "Shade",
                    n=6,
                )
    h.finish()


def roof():
    h = Model("Crown")
    body(h, 2.968, 0.109, 0.121, dark)
    body(h, 3.051, 0.102, 0.176, green)
    body(h, 3.082, 0.026, 0.183, white, B)
    body(h, 3.138, 0.082, 0.121, 0xE1CB94, CU)
    for x in [-3.409, 3.409]:
        h.box((x, 3.16, 0), (0.116, 0.048, 2.459), white, B, 0.009)
    h.box((-0.407, 3.26, 0), (5.358, 0.184, 1.068), dark, E, 0.038)
    for side in [-1, 1]:
        for i in range(12):
            x = -2.861 + i * 0.446
            h.box((x, 3.266, side * 0.54), (0.359, 0.106, 0.044), white, "Shade", 0.017)
            h.box((x, 3.268, side * 0.571), (0.021, 0.119, 0.024), 0.876, B, 0.004)
        for i in range(29):
            x = 0.226 * (i - 14)
            if x > 2.21:
                continue
            h.box((x, 3.168, side * 0.866), (0.033, 0.067, 0.726), 0.571, CU, 0.008)
    h.box((-0.407, 3.372, 0), (5.572, 0.093, 1.208), 0.91, CU, 0.035)
    for side in [-1, 1]:
        h.box((-0.407, 3.401, 0.601 * side), (5.56, 0.042, 0.066), white, B, 0.009)
    for x in [-1.873, -1.126, 0.426, 1.7]:
        # Strung, fluted glass shades.
        h.turn(B, (x, 2.902, 0), [(0.186, -0.091), (0.146, -0.013), (0.132, 0.066)], white, UP, n=19)
        h.ball((x, 2.813, 0), (0.155, 0.098, 0.154), white, "Lamp", n=17, k=9)
        h.pipe((x, 2.816, 0), 0.167, 0.02, white, B, UP, n=20)
    x, y, z = dims["tram"]["collector"]
    for d in [-1, 1]:
        h.turn(B, (x, 3.414, 0.397 * d), [(0.134, 0), (0.114, 0.052), (0.079, 0.071)], white, UP, 13)
    h.finish()
    h = Model("Bow", (x, y, z))
    h.rod((0, 0, -0.482), (0, 0, 0.482), 0.064, white, I, n=16)
    for sign in [-1, 1]:
        z = sign * 0.408
        h.rod((0, 0, z), (1.071, 0.88, z), 0.041, white, I, 0.033)
        h.rod((1.071, 0.88, z), (1.683, 0.946, z), 0.033, white, I)
        h.rod((0.311, 0.269, z), (0.843, 0.744, -z), 0.013, white, B)
        h.ball((1.071, 0.88, z), (0.064, 0.071, 0.064), white, B, n=12, k=7)
        h.rod((0.041, 0.004, z), (0.501, 0.409, z), 0.05, green, E)
        h.bolt((0, 0, sign * 0.49), 0.051, G, Q(Y, pi if sign < 0 else 0))
    h.tube(
        [
            (1.609, 0.911, -0.711),
            (1.681, 0.946, -0.552),
            (1.683, 0.946, 0.551),
            (1.609, 0.911, 0.711),
        ],
        0.038,
        white,
        I,
        n=11,
    )
    h.finish()


def cabin():
    h = Model("Cabin")
    # Deep buttoned leather squabs, piping and turned legs.
    for d in [-1, 1]:
        for i in range(6):
            x = (i - 2.5) * 0.776
            for z in [0.603, 0.976]:
                h.turn(
                    B,
                    (x, 0.841, d * z),
                    [(0.072, 0), (0.061, 0.086), (0.036, 0.13), (0.039, 0.247), (0.066, 0.322)],
                    white,
                    UP,
                    n=11,
                )
        h.box((0, 1.149, d * 0.796), (4.218, 0.109, 0.581), 0.689, TIM, d=0.019)
        for j in range(8):
            x = (j - 3.5) * 0.507
            h.box((x, 1.244, d * 0.792), (0.494, 0.146, 0.536), 0x9A3E2F, L, 0.064)
            h.box((x, 1.472, d * 1.011), (0.493, 0.442, 0.104), 0x9A3E2F, L, 0.049, Q(X, -0.147 * d))
            h.box((x, 1.272, d * 0.519), (0.416, 0.014, 0.014), 0xD09A4A, L, d=0.004)
            for k in [-1, 1]:
                h.bolt((x + k * 0.091, 1.491, d * 0.949), 0.017, B, Q(Y, pi if d > 0 else 0))
        for side in [-1, 1]:
            x = side * 2.093
            h.rod((x, 0.837, 0.573 * d), (x, 2.9, 0.573 * d), 0.026, white, B, n=10)
            h.rod((x, 1.505, 0.573 * d), (x, 1.505, 1.046 * d), 0.031, white, B, n=10)
            for y in [1.147, 1.527, 2.442, 2.681]:
                h.ball((x, y, 0.574 * d), (0.052, 0.067, 0.052), white, B, n=9, k=5)
        h.rod((-2.108, 2.742, d * 0.595), (2.108, 2.742, d * 0.595), 0.022, white, B, n=10)
    h.finish()
    h = Model("Strap")
    h.pipe((0, 0, 0), 0.047, 0.011, white, B, SIDE, n=18)
    h.box((0, -0.154, 0), (0.048, 0.199, 0.022), 0x63271C, L, d=0.004)
    h.box((0, -0.16, 0), (0.057, 0.043, 0.031), white, G, 0.005)
    h.pipe((0, -0.324, 0), 0.092, 0.018, pearl, C, n=25)
    h.finish()
    h = Model("Console", (3.756, 0, 0), SIDE)
    h.box((0, 1.197, 0), (1.192, 0.711, 0.363), 0.72, TIM, d=0.021)
    h.box((0, 1.591, 0), (1.316, 0.083, 0.507), 0.516, TIM, 0.024)
    h.rod((0, 1.624, -0.071), (0, 1.73, -0.071), 0.187, white, I, n=19)
    h.pipe((0, 1.723, -0.071), 0.148, 0.017, white, G, UP, n=20)
    for d in [-1, 1]:
        h.turn(
            B, (d * 0.467, 1.631, -0.044), [(0.134, 0), (0.134, 0.044), (0.116, 0.049)], white, UP, 22
        )
        h.rod((d * 0.467, 1.681, -0.044), (d * 0.467, 1.687, -0.044), 0.104, pearl, C, n=19)
        h.rod((d * 0.467, 1.691, -0.044), (d * 0.489, 1.691, 0.026), 0.009, dark, C, n=6)
        for j in range(9):
            t = j * tau / 9
            h.bolt((d * 0.467 + 0.082 * cos(t), 1.69, -0.044 + 0.082 * sin(t)), 0.007, I, UP)
    h.finish()
    h = Model("Dial", (0, 1.757, -0.071))
    h.rod((0, 0.023, 0), (0, 0.023, -0.261), 0.031, white, B, n=11)
    h.turn(
        C, (0, 0, -0.261), [(0.043, 0), (0.062, 0.052), (0.071, 0.113), (0.044, 0.151)], red, UP, n=16
    )
    h.bolt((0, 0.043, 0), 0.054, G, UP)
    h.finish()
    h = Model("Whistle", (3.374, 1.55, 0.754))
    h.rod((0, -0.611, 0), (0, 0, 0), 0.05, white, B, n=12)
    h.ball((0, 0, 0), (0.109, 0.106, 0.111), red, C, n=17, k=9)
    h.pipe((0, -0.047, 0), 0.101, 0.014, white, G, UP, n=19)
    h.finish()
    h = Model("Punch", (-3.594, 0, 0))
    h.box((0, 1.269, 0), (0.461, 0.851, 0.726), green, E, 0.029)
    h.box((0, 1.709, 0), (0.518, 0.064, 0.779), white, B, 0.017)
    h.box((0, 1.751, 0), (0.061, 0.051, 0.386), ink, C, 0.011)
    for i in range(8):
        h.rod(
            (0.237, 1.151 + i * 0.051, -0.216),
            (0.237, 1.151 + i * 0.051, 0.216),
            0.012,
            white,
            B,
            n=8,
        )
    h.finish()


def build():
    foundation()
    wall()
    vestibule()
    cabin()
    roof()
