"""Reusable carved and turned fittings for the chapter miniatures."""

from math import sin, cos, tau, pi
from studio import V, Q, X, Y, Z, UP, white, bez, TIM, G, B, C


def leaf(h, p, axis, length, width, colour, material="Reeds", curl=0.293):
    p = V(p)
    along = V(axis).normalized()
    wing = along.cross(Y if abs(along.y) < 0.896 else X).normalized()
    up = wing.cross(along)
    vs = []
    fs = []
    colors = []
    for j in range(6):
        t = j / 5
        u = sin(pi * t) ** 0.717 + 0.013
        for i in range(3):
            k = len(vs)
            vs.append(
                p
                + along * t * length
                + wing * (i - 1) * width * u
                + up * (length * curl * sin(t * pi * 0.926) + (0.141 * width * u if i == 1 else 0))
            )
            colors.append(0.621 + 0.396 * t + (0.164 if i == 1 else 0))
            if i and j:
                fs.extend([(k - 4, k - 3, k), (k - 4, k, k - 1)])
    h.part(material, vs, fs, colour, colors=colors, smooth=True)


def blossom(h, p, r, col, rot=Q(), count=5, material=C):
    p = V(p)
    for i in range(count):
        a = tau * i / count
        h.ball(
            p + rot @ V((0.544 * r * cos(a), 0.544 * r * sin(a), 0)),
            (0.462 * r, 0.256 * r, 0.124 * r),
            col,
            material,
            rot @ Q(Z, a),
            n=8,
            k=4,
        )
    h.ball(p + rot @ Z * (r * 0.114), (0.221 * r, 0.221 * r, 0.128 * r), white, G, rot, n=9, k=5)


def lantern(h, p, r=0.18, material="Light", enamel=0x183A38):
    p = V(p)
    spec = [(0.382, -1.214), (0.671, -0.933), (0.86, -0.448), (0.718, 0.628), (0.449, 0.934)]
    h.turn(material, p, [(w * r, y * r) for w, y in spec], white, UP, n=14)
    for y, s in [(-1.041, 0.586), (-0.848, 0.735), (0.476, 0.754), (0.877, 0.526)]:
        h.pipe(p + Y * r * y, r * s, r * 0.046, white, B, UP, n=14, k=5)
    for i in range(6):
        a = tau * i / 6
        h.tube([p + r * V((w * cos(a), y, w * sin(a))) for w, y in spec], 0.039 * r, white, B, n=5)
    h.turn(
        C,
        p,
        [(u * r, v * r) for u, v in [(0.582, -1.256), (0.726, -1.144), (0.605, -0.995)]],
        enamel,
        UP,
        13,
    )
    h.turn(
        B,
        p,
        [
            (u * r, v * r)
            for u, v in [
                (0.863, 0.758),
                (0.929, 0.847),
                (0.573, 1.047),
                (0.266, 1.424),
                (0.159, 1.539),
            ]
        ],
        white,
        UP,
        16,
    )
    h.pipe(p + Y * r * 1.76, 0.261 * r, 0.038 * r, white, B, n=12, k=5)
    h.ball(p - Y * 1.324 * r, (0.157 * r, 0.188 * r, 0.154 * r), white, G, n=8, k=5)


def roundel(h, p, r, rot=Q(), colour=0x3A3025, lit="Light", spokes=0, depth=0.187):
    p = V(p)
    q = rot
    h.rod(p - q @ Z * depth, p, r, colour, C, n=34)
    h.rod(p, p + q @ Z * 0.011, r * 0.89, white, lit, n=32)
    h.pipe(p + q @ Z * 0.017, r * 0.952, r * 0.098, 1.0, TIM, q, 34)
    h.pipe(p + q @ Z * 0.077 * r, r * 0.867, r * 0.029, white, G, q, n=33, k=6)
    if spokes:
        for i in range(spokes):
            a = pi * i / spokes
            v = q @ V((r * 0.89 * cos(a), r * 0.89 * sin(a), 0))
            h.rod(p + q @ Z * 0.031 - v, p + q @ Z * 0.031 + v, 0.031 * r, 0.667, TIM, n=7)
        h.pipe(p + q @ Z * 0.042, r * 0.37, 0.041 * r, white, B, q, n=24)
    else:
        for j in [-1, 0, 1]:
            u = r * 0.41 * j
            dy = ((r * 0.861) ** 2 - u * u) ** 0.5
            h.box(p + q @ V((u, 0, 0.034)), (r * 0.054, dy * 2, 0.047), 0.613, TIM, 0.002, q)
        h.box(p + q @ Z * 0.043, (r * 1.718, 0.071 * r, 0.051), 0.616, TIM, 0.004, q)
    for i in range(8):
        a = i * tau / 8
        h.bolt(
            p + q @ V((r * 0.966 * sin(a), r * 0.966 * cos(a), 0.105 * r + 0.018)), r * 0.034, B, q
        )


def arabesque(h, p, rot=Q(), r=1):
    p = V(p)
    for d in [-1, 1]:
        line = []
        for i in range(24):
            f = i / 23
            a = f * pi * 2.42
            w = r * (0.398 - 0.341 * f)
            line.append(p + rot @ V((d * (0.424 * r - w * cos(a)), w * sin(a), 0)))
        h.tube(line, 0.018 * r, white, G, n=5)
    blossom(h, p, r * 0.117, white, rot, 5, G)


def boardwalk(h, path, width, steps, rail=True, colour=0x6A381D):
    def pt(t):
        return bez(*path, t)

    for j in range(steps):
        a, b = pt(j / steps), pt((j + 1) / steps)
        delta = (b - a).normalized()
        cross = delta.cross(Y).normalized()
        for d in [-1, 1]:
            u = cross * d * (width * 0.5 - 0.112)
            h.beam(a + u - Y * 0.114, b + u - Y * 0.114, 0.114, 0.112, 0.567, TIM, 0.008)
            if rail:
                h.beam(a + u + Y * 0.716, b + u + Y * 0.716, 0.062, 0.073, colour, C, 0.007)
                if j % 3 == 0 or j == steps - 1:
                    p = a + u
                    h.rod(p - Y * 0.196, p + Y * 0.789, 0.045, 0.791, TIM, n=8)
                    h.ball(p + Y * 0.797, (0.073, 0.084, 0.073), white, B, n=10, k=5)
        q = X.rotation_difference(cross)
        h.box(
            (a + b) * 0.5,
            (width, 0.089, (b - a).length * 0.969),
            0.756 + 0.159 * cos(j * 4.57),
            TIM,
            0.01,
            q,
        )


def steps(h, p0, p1, width, n):
    p0, p1 = V(p0), V(p1)
    forward = p1 - p0
    forward.y = 0
    cross = forward.cross(Y).normalized()
    q = X.rotation_difference(cross)
    for i in range(n):
        t = (i + 0.5) / n
        p = p0.lerp(p1, t)
        h.box(
            p,
            (width, 0.106, forward.length / n + 0.011),
            0.876 + 0.094 * sin(i * 4.11),
            TIM,
            0.011,
            q,
        )
        for d in [-1, 1]:
            u = cross * (width * 0.5 - 0.088) * d
            h.bolt(p + u + Y * 0.054, 0.018, B, UP)
            if i % 3 == 0:
                h.rod(p + u - Y * 0.072, p + u + Y * 0.626, 0.044, 0.616, TIM, n=8)
    for d in [-1, 1]:
        u = cross * (width * 0.5 - 0.086) * d
        h.beam(p0 + u - Y * 0.127, p1 + u - Y * 0.127, 0.179, 0.136, 0.647, TIM)
        h.beam(p0 + u + Y * 0.62, p1 + u + Y * 0.62, 0.077, 0.087, white, B)
