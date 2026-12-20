"""A lantern-strung jetty with a ticket kiosk, folding stalls and gangway."""

from math import tau, pi, cos, sin
from random import Random
from mathutils import Vector as V, Quaternion as Q
from studio import Model, dims, white, B, I, TIM, G, C, D, X, Y, Z, UP, SIDE
from joinery import (
    P,
    L,
    N,
    teal,
    marine,
    wine,
    claret,
    green,
    vermilion,
    relief,
    frame,
    medallion,
    star,
    column,
    lamp,
)

rng = Random(4477)
linen = 0xEEC386
rope = 0xC3966B


def tie(h, x, z, y, t):
    p = V((x, y, z))
    h.rod((x, -0.781, z), p, 0.121, 0.638, TIM, 0.106, n=11)
    h.pipe(p - 0.039 * Y, 0.123, 0.016, white, B, UP, n=14, k=5)
    h.turn(B, p, [(0.144, -0.062), (0.137, 0.02), (0.074, 0.067)], rot=UP, n=12)
    for i in range(4):
        h.pipe((x, t + i * 0.054, z), 0.124, 0.029, rope, D, UP, n=16, k=5)


def pier():
    spec = dims["pier"]
    x, y, z = spec["center"]
    a, _, b = spec["half"]
    x0 = x - a
    z0 = z - b
    z1 = z + b
    h = Model("Landing")
    # Varied board widths and plugs at each of the three support lines.
    count = 42
    for i in range(count):
        u = x0 + 2 * a * (i + 0.5) / count
        w = 2 * a / count
        d = rng.uniform(-0.037, 0.025)
        h.box((u, y - 0.079, z), (w - 0.006, 0.158, 2 * b + d), rng.uniform(0.571, 1.162), TIM, 0.009)
        for j in [-1, 0, 1]:
            for s in [-1, 1]:
                h.bolt((u + s * w * 0.265, y - 0.006, z + b * j * 0.861), 0.014, I, UP)
    for j in [-1, 0, 1]:
        h.box((x, y - 0.221, z + b * j * 0.874), (2 * a, 0.186, 0.145), 0.58, TIM, 0.011)
    for i in range(8):
        u = x0 + (2 * a - 0.283) * i / 7 + 0.143
        h.box((u, y - 0.374, z), (0.151, 0.116, 2 * b - 0.027), 0.781, TIM)
        for s in (-1, 1):
            h.rod(
                (u, -0.813, z + s * 0.986), (u, 0.487, z + s * 0.953), 0.126, 0.651, TIM, 0.108, n=10
            )
            h.rod((u, 0.091, z + s * 0.976), (u, 0.197, z + s * 0.972), 0.133, white, I)
            if i < 7:
                h.beam(
                    (u, 0.089, z + s * 0.977),
                    (u + 0.73, 0.491, z + s * 0.977),
                    0.113,
                    0.098,
                    0.797,
                    TIM,
                    0.012,
                )
    for s in (-1, 1):
        h.box((x, y - 0.153, z + s * b), (2 * a + 0.041, 0.242, 0.092), teal, P, 0.009)
        for j in (y - 0.055, y - 0.232):
            h.box((x, j, z + s * (b + 0.046)), (2 * a, 0.027, 0.019), white, B, 0.002)
        for i in range(26):
            u = x0 + 0.175 + i * 0.35
            h.bolt((u, y - 0.136, z + s * (b + 0.052)), 0.031, B, Q(Y, pi if s < 0 else 0))
    # The low garland remains clear of sightlines from the water.
    posts = [-0.644, 1.467, 3.825, 5.764, 8.575]
    for i, u in enumerate(posts):
        tie(h, u, z1 + 0.089, 1.337 if i % 2 == 0 else 1.119, 0.719)
        if i % 2 == 0:
            lamp(h, (u, 1.378, z1 + 0.089), 0.839)
        if not i:
            continue
        xlo = posts[i - 1]

        def pos(t):
            return V(
                (
                    xlo + (u - xlo) * t,
                    1.044 - 0.27 * 4 * t * (1 - t),
                    z1 + 0.076 + 0.082 * sin(t * pi),
                )
            )

        h.tube([pos(j / 17) for j in range(18)], 0.025, rope, D, 6)
        for k in range(5):
            p = pos((k + 0.5) / 5)
            h.rod(p, p - Y * 0.047, 0.029, white, B, n=6)
            h.ball(p - 0.071 * Y, (0.039, 0.056, 0.039), white, L, n=7, k=5)
    for x0 in (-0.542, 2.124, 8.518):
        tie(h, x0, z0, 0.971, 0.712)
    for s in (-1, 1):
        for z2 in (z - 0.419, z + 0.376):
            x2 = x + 4.551 * s
            h.pipe((x2, 0.479, z2), 0.207, 0.074, 0x412C27, D, SIDE, n=21)
            h.rod((x2 - s * 0.132, 0.711, z2), (x2, 0.603, z2), 0.015, rope, D)
    # Curved boarding steps between the landing and the raised apron.
    x2 = spec["door"]
    for i in range(9):
        f = (i + 1) / 9
        xx = x2 - 0.776 * f
        zz = z0 - 0.184 * i
        yy = y + (1.991 - y) * f
        h.box((xx, yy - 0.046, zz), (1.253, 0.094, 0.241), 0.803, TIM, 0.014)
        h.box((xx, yy - 0.047, zz + 0.119), (1.247, 0.046, 0.019), white, B, 0.006)
    for s in (-1, 1):
        x = x2 + 0.609 * s
        h.beam((x, 0.536, z0 + 0.177), (x - 0.804, 1.811, z0 - 1.576), 0.14, 0.119, 0.719, TIM, 0.011)
        for j in range(5):
            p = V((x - 0.087 * (2 * j + 1), y + 0.141 * (2 * j + 1), z0 - 0.368 * j))
            h.rod(p - Y * 0.04, p + Y * 0.662, 0.029, white, I, n=8)
            h.ball(p + Y * 0.666, (0.052, 0.054, 0.052), white, B, n=8, k=5)
        h.rod((x - 0.039, 1.421, z0 + 0.042), (x - 0.803, 2.663, z0 - 1.507), 0.045, white, B)
    h.finish()


def seat(h, x, y, z):
    # Seat backs face the promenade. The upholstery and feet are separate.
    for s in (-1, 1):
        a = x + s * 0.282
        h.rod((a, y, z - 0.236), (a, y + 0.859, z + 0.212), 0.024, white, B, n=7)
        h.rod((a, y, z + 0.231), (a, y + 0.439, z - 0.096), 0.026, white, I, n=8)
        h.rod((a, y + 0.533, z - 0.214), (a, y + 0.568, z + 0.061), 0.037, 0.81, TIM, n=9)
        h.ball((a, y + 0.859, z + 0.212), (0.048, 0.049, 0.056), white, G, n=7, k=5)
    h.box((x, y + 0.356, z - 0.059), (0.537, 0.101, 0.437), wine, P, 0.024)
    h.box((x, y + 0.423, z - 0.067), (0.532, 0.096, 0.427), claret, D, 0.037)
    h.box((x, y + 0.647, z + 0.137), (0.526, 0.453, 0.092), 0.767, TIM, 0.026, Q(X, 0.285))
    h.ball((x, y + 0.832, z + 0.19), (0.263, 0.123, 0.064), wine, P, Q(X, 0.285), n=14, k=7)
    h.box((x, y + 0.666, z + 0.169), (0.491, 0.368, 0.067), claret, D, 0.028, Q(X, 0.285))
    h.pipe((x, y + 0.679, z + 0.207), 0.103, 0.011, white, B, Q(X, 0.285), n=19, k=5)
    star(h, (x, y + 0.679, z + 0.209), 0.084, white, G, 8, 0, Q(X, 0.285))
    for s in (-1, 1):
        h.bolt((x + s * 0.19, y + 0.773, z + 0.237), 0.017, G)


def stalls():
    h = Model("Stalls")
    y = dims["pier"]["center"][1]
    for z in (5.497, 6.196):
        for j in range(3):
            seat(h, 1.757 + j * 0.649, y, z)
    # Carved torch stands and a faded carpet marking the aisle.
    for u in (0.159, 3.116):
        for i in range(5):
            h.bolt((u + 0.116 * i, y + 0.009, 6.946), 0.023, B, UP)
    h.box((4.153, y + 0.008, 6.251), (0.943, 0.016, 2.294), 0x862032, D, 0.006)
    for s in (-1, 1):
        h.box((4.153 + s * 0.386, y + 0.018, 6.244), (0.027, 0.007, 2.281), linen, D, 0.002)
        for j in range(11):
            h.box(
                (4.153 + s * 0.323, y + 0.017, 5.267 + j * 0.201),
                (0.057, 0.009, 0.057),
                0xD78E52,
                D,
                0.002,
                Q(Y, pi / 4),
            )
    for j in range(4):
        star(h, (4.153, y + 0.019, 6.109 + j * 0.332), 0.123, linen, D, 8, 0, UP, 0.008)
    h.finish()


def kiosk():
    h = Model("Kiosk", dims["pier"]["kiosk"])
    h.box((0, 0.115, 0), (2.064, 0.23, 1.623), 0.761, TIM, 0.029)
    h.box((0, 0.577, 0), (1.956, 0.781, 1.437), teal, P, 0.018)
    for s in (-1, 1):
        h.box((s * 0.935, 1.613, -0.416), (0.149, 1.681, 0.687), marine, P, 0.021)
        h.box((s * 0.93, 1.721, -0.268), (0.162, 1.001, 0.73), white, N, 0.014)
        for j in range(4):
            h.box((s * 1.024, 1.721, -0.531 + 0.18 * j), (0.021, 0.986, 0.134), white, L, 0.006)
        column(h, (s * 0.962, 0.154, 0.662), 0.096, 2.142)
        column(h, (s * 0.963, 0.154, -0.677), 0.096, 2.137)
        for z in (0.642, -0.65):
            h.box((s * 1.041, 0.607, z), (0.037, 0.801, 0.067), white, B)
        frame(h, (s * 0.62, 0.557, 0.744), 0.424, 0.501, 0.027, 0.038)
        star(h, (s * 0.62, 0.559, 0.758), 0.147, white, G, 8)
        h.box((s * 0.774, 1.635, 0.619), (0.166, 1.233, 0.073), claret, P, 0.009)
        h.rod((s * 0.683, 0.976, 0.618), (s * 0.683, 2.283, 0.609), 0.023, white, B)
        for j in (-1, 1):
            h.box((s * 0.979, 1.734, -0.321 + j * 0.265), (0.109, 1.02, 0.038), white, B)
    frame(h, (0, 0.557, 0.737), 0.689, 0.502, 0.044, 0.027, white, B)
    medallion(h, (0, 0.554, 0.764), 0.214)
    h.box((0, 1.63, -0.734), (1.796, 1.473, 0.111), 0x441C22, P, 0.019)
    for j in range(3):
        h.box(((j - 1) * 0.531, 1.67, -0.648), (0.481, 0.849, 0.077), 0.7, TIM, 0.009)
        h.box(((j - 1) * 0.531, 1.68, -0.596), (0.409, 0.779, 0.051), linen, D, 0.006)
        medallion(h, ((j - 1) * 0.531, 1.804, -0.538), 0.14)
        for k in range(4):
            h.box(
                ((j - 1) * 0.531, 1.357 + k * 0.041, -0.556),
                (0.262 - 0.017 * k, 0.013, 0.012),
                wine,
                P,
                0.001,
            )
    h.box((0, 1.018, 0), (2.044, 0.099, 1.668), 0.782, TIM, 0.021)
    for k in (-1, 1):
        h.box((0, 1.019, 0.824 * k), (2.091, 0.051, 0.038), white, B, 0.007)
    h.box((0, 2.321, 0), (2.131, 0.175, 1.671), 0.767, TIM, 0.023)
    for j in range(4):
        x = -0.551 + j * 0.05
        h.box(
            (x, 1.181, 0.44),
            (0.041, 0.241, 0.198),
            [wine, linen, green, vermilion][j],
            D,
            0.008,
            Q(Z, 0.04 * j),
        )
    for j in range(11):
        x = 0.451
        y = 1.075 + j * 0.013
        h.box(
            (x, y, 0.558),
            (0.372, 0.013, 0.219),
            linen if j % 3 else 0xD28F59,
            D,
            0.002,
            Q(Y, 0.017 * j),
        )

    # Stitched canopy panels curve towards the four corners.
    def rim(a):
        return V((1.334 * cos(a), 0, 1.119 * sin(a)))

    n = 22
    for j in range(n):
        vs = []
        fs = []
        a = j * tau / n
        for k in range(10):
            u = k / 9
            t = a + u * tau / n
            q = rim(t)
            for i in range(8):
                r = 0.041 + 0.959 * i / 7
                v = q * r + Y * (2.491 + 0.772 * (1 - r) ** 1.523 + 0.041 * sin(pi * u) * sin(pi * r))
                vs.append(v)
                if i * k:
                    m = len(vs) - 1
                    fs.append((m - 10, m - 9, m, m - 1))
            vs.append(q + Y * (2.292 - 0.123 * sin(pi * u)))
            m = len(vs) - 1
            if k:
                fs.append((m - 10, m - 1, m, m - 9))
        tint = 0xB32C29 if j % 2 else 0xFFDC97
        h.part(D, vs, fs, tint, smooth=True)
        h.tube(
            [rim(a + k / 9 * tau / n) + Y * (2.292 - 0.123 * sin(pi * k / 9)) for k in range(10)],
            0.023,
            white,
            B,
            n=5,
        )
        h.rod((0, 2.373, 0), rim(a) + Y * 2.472, 0.024, white, I, n=6)
        h.ball(rim(a) + Y * 2.281, (0.047, 0.053, 0.047), white, L, n=7, k=5)
    h.turn(
        B, (0, 3.135, 0), [(0.193, 0), (0.126, 0.142), (0.071, 0.181), (0.036, 0.426)], rot=UP, n=14
    )
    h.ball((0, 3.536, 0), (0.087, 0.089, 0.087), white, G, n=10, k=5)
    for s in (-1, 1):
        h.rod((s * 0.394, 2.329, 0.761), (s * 0.394, 2.228, 1.219), 0.026, white, B)
    h.box((0, 2.101, 1.237), (1.142, 0.348, 0.087), marine, P, 0.031)
    frame(h, (0, 2.101, 1.293), 1.101, 0.319, 0.021, 0.023, white, B)
    relief(
        h,
        [
            (-0.4, 0.074),
            (-0.128, 0.031),
            (0.051, 0.147),
            (0.242, 0.058),
            (0.412, 0.023),
            (0.234, -0.047),
            (0.102, -0.083),
            (-0.148, -0.034),
            (-0.366, -0.103),
            (-0.318, -0.003),
        ],
        0.017,
        0.026,
        white,
        G,
        (0, 2.104, 1.298),
    )
    h.finish()


def press():
    h = Model("Press", (-0.013, 1.089, 0.507))
    h.box((0, 0.053, 0), (0.629, 0.117, 0.489), 0.694, TIM, 0.027)
    h.box((0, 0.132, 0.035), (0.584, 0.041, 0.414), white, B, 0.008)
    for s in (-1, 1):
        h.rod((0.253 * s, 0.121, -0.181), (0.253 * s, 0.576, -0.181), 0.024, white, I, n=8)
        h.box((0.253 * s, 0.536, -0.07), (0.057, 0.057, 0.341), white, B, 0.008)
    for s in (-1, 1):
        h.box((s * 0.17, 0.537, 0.051), (0.217, 0.081, 0.087), white, I, 0.018)
    h.ring((0, 0.537, 0.051), 0.077, 0.032, 0.089, white, B, UP, n=20)
    h.box((0, 0.17, 0.137), (0.317, 0.023, 0.357), linen, D, 0.003)
    for j in range(6):
        h.rod(
            (-0.103 + j * 0.041, 0.184, 0.279),
            (-0.103 + j * 0.041, 0.184, 0.239),
            0.009,
            wine,
            P,
            n=5,
        )
    p = Model("PressHead", (0, 0.343, 0.054), parent=h.root)
    p.rod((0, 0, 0), (0, 0.478, 0), 0.025, white, B)
    p.turn(B, (0, 0, 0), [(0.164, 0), (0.141, 0.047), (0.073, 0.061), (0.049, 0.106)], rot=UP, n=18)
    p.ball((0, 0.488, 0), (0.108, 0.071, 0.108), claret, C, n=14, k=7)
    p.finish()
    h.finish()


def build():
    pier()
    stalls()
    kiosk()
    press()
