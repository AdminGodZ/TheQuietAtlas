"""The settlement. Caps grow in concentric whorls above the pleated gills."""

from math import sin, cos, pi, tau
import numpy as np
from studio import Model, V, Q, X, Y, Z, UP, white, dims, scale, bez, B, G, TIM, C, K
from random import Random
from paint import field, mix, maps, rgb, threshold
from ornament import roundel, lantern, arabesque

r = Random(171)
teal = 0x164344
dark = 0x392332
rose = 0xA32E32
honey = 0xF0AF56
bone = 0xF7D9AA


def extras(surface):
    x, y, f, fleck = field(1024, 512)
    wide = 0.512 * f(14, 4) + 0.251 * f(41, 8) + 0.132 * f(117, 24) + 0.085 * f(66, 44)
    fine = 0.417 * f(194, 9) + 0.291 * f(536, 17) + 0.281 * f(333, 46)
    grain = 0.529 * f(74) + 0.229 * f(132) + 0.174 * f(369) + 0.087 * fleck
    p = 0.064 * f(311) + 0.021 * fleck + 0.076 * wide + 0.132 * grain + 0.053 * fine
    gold = threshold(0.321, 0.654, grain * 0.62 + fine * 0.196 + wide * 0.415)
    col = (
        mix(rgb(0xFFFEED), rgb(0xDAB382), gold)
        * (0.917 + 0.197 * grain + 0.097 * wide + 0.066 * fleck)[..., None]
    )
    surface(
        "Cuticle",
        textures=maps("Velvet cap", col, p, 0.497 + 0.17 * wide + 0.21 * grain, np.zeros_like(p)),
        strength=0.747,
    )
    surface("Shroom", 0x549395, 0.09, 0.376, lit=0x138C94)
    surface("Morel", 0xA681E1, 0.067, 0.351, lit=0x6343AD)
    surface("Gill", 0xFFE1A0, 0.016, 0.81, lit=0xDA6724)
    surface("Parchment", 0xFFE8C7, 0.018, 0.643, lit=0xF59437)
    surface("Paper", 0xFFFFFF, 0, 0.92, lit=0x94846A)
    surface("Dream", 0xFFFFFF, 0, 0.6, lit=0x5F86D8)
    surface("Song", 0xFFE3A0, 0, 0.5, lit=0xF0A430)


def mixrgb(a, b, t):
    return tuple(x * (1 - t) + y * t for x, y in zip(scale(a, 1), scale(b, 1)))


def cap(
    h,
    at,
    R,
    H,
    top=0xB82927,
    brim=0xFF6226,
    lean=(0.083, -0.117),
    flutes=84,
    spots=56,
    stem=0.24,
    glow=True,
    seam=pi,
):
    # Work in polar coordinates aligned to the gills. The crown is asymmetrical
    # and its rough edge is gently scalloped. A full lip turns under at the rim.
    origin = V(at)
    phase = r.random() * tau

    def loc(a, u, z):
        rim = (
            1
            + (
                0.017 * sin(7 * a + phase)
                + 0.042 * cos(3 * a + 0.42 + phase)
                + 0.025 * cos(4 * a - 1.204)
            )
            * u**1.7
        )
        x = R * u * sin(a) * rim
        y = R * u * cos(a) * rim
        lifted = (
            lean[0] * x
            + lean[1] * y
            + R * (0.047 * sin(4 * a + phase) + 0.018 * cos(11 * a) + 0.006 * cos(27 * a)) * u**2
        )
        f = (z / H) ** 2
        return origin + V((x + R * 0.126 * f, z + lifted, y - 0.047 * R * f))

    def crown(a, v):
        u = sin(v * pi / 2)
        return loc(a, u, H * (max(0, cos(v * pi / 2))) ** 1.274)

    n = flutes * 2
    k = 21 if R > 3 else 13
    vs = []
    fs = []
    color = []
    uv = []
    for i in range(n + 1):
        a = seam + i * tau / n
        for j in range(k + 1):
            v = j / k
            point = crown(a, max(0.002, v))
            f = 0.926 + 0.049 * sin(3 * a + v * 7) + 0.061 * sin(13 * a) * v + 0.066 * r.random()
            shade = mixrgb(top, brim, min(0.983, v**3 + 0.072 * sin(7 * a) * v))
            color.append(scale(shade, f))
            vs.append(point)
            uv.append((i / n, v))
            if i and j:
                b = len(vs) - 1
                fs.append((b - k - 2, b - k - 1, b, b - 1))
    fs.append(tuple(i * (k + 1) for i in range(n)))
    h.part("Cuticle", vs, fs, uv=uv, colors=color, smooth=True)
    h.tube([crown(i * tau / n, 1) for i in range(n + 1)], 0.034 * R, brim, "Cuticle", n=10)
    vs = []
    fs = []
    colors = []
    for i in range(n):
        a = tau * i / n
        for j in range(8):
            t = j / 7
            u = stem + (1 - stem) * t
            z = R * (-0.031 - 0.115 * (1 - t) ** 2 - 0.062 * (i % 2) * sin(pi * t) ** 0.643)
            vs.append(loc(a, u, z))
            colors.append(0.481 + 0.257 * (i % 2) + 0.159 * sin(t * pi) + 0.083 * r.random())
    for i in range(n):
        b = 8 * i
        c = 8 * ((i + 1) % n)
        for j in range(7):
            fs.append((b + j, c + j, c + j + 1, b + j + 1))
    h.part("Gill" if glow else "Cuticle", vs, fs, white if glow else bone, colors=colors, smooth=True)
    # Ivory scales sit on the analytic tangent of the crown. Scatter with a
    # minimum geodesic separation instead of a repeating spotted texture.
    drawn = []
    for _ in range(4 * spots):
        a = r.random() * tau
        v = r.uniform(0.107, 0.919) ** 0.844
        center = crown(a, v)
        s = R * r.uniform(0.019, 0.079) * (1.06 - 0.253 * v)
        if any((center - p).length < (s + d) * 1.29 for p, d in drawn):
            continue
        tangent = crown(a + 0.016, v) - crown(a - 0.016, v)
        radial = crown(a, v + 0.011) - crown(a, v - 0.011)
        normal = radial.cross(tangent).normalized()
        if normal.y < 0:
            normal = -normal
        q = Z.rotation_difference(normal)
        h.ball(
            center + normal * 0.028 * s,
            (s, s * r.uniform(0.67, 1.36), s * r.uniform(0.172, 0.347)),
            r.choice([0xFFE0A0, 0xFDF0D5, 0xFFCB83, 0xFEE5BE]),
            "Cuticle",
            q @ Q(Z, a),
            n=10,
            k=5,
        )
        drawn.append((center, s))
        if len(drawn) >= spots:
            break
    for _ in range(spots // 2):
        a = r.random() * tau
        p = loc(a, r.uniform(0.772, 0.968), -0.128 * R)
        size = R * r.uniform(0.004, 0.013)
        h.ball(p, (size, 0.928 * size, size), white, "Wick", n=7, k=4)


def stem(house, t):
    """A point on the middle line of a toadstool. The same line holds its window."""
    (x, y, z), bend = house["foot"], house["bend"]
    return V((x + bend * sin(pi * t), y + house["height"] * t, z + 0.4 * bend * sin(tau * t)))


def girth(house, t):
    stout = 1.16 if house["cap"] < 2 else 1
    return house["cap"] * stout * (0.37 + 0.25 * max(0, 1 - t) ** 2.2)


def toadstool(h, house, tint, lip):
    R = house["cap"]
    at = [i / 17 - 0.12 * (1 - i / 17) for i in range(18)]
    path = [stem(house, max(0, t)) + Y * min(0, t) * house["height"] for t in at]
    h.tube(
        path,
        [girth(house, max(0, t)) * (1 + 0.026 * sin(t * 11)) for t in at],
        0xEED3A9,
        "Cuticle",
        n=30,
        shape=lambda t, a, s: (s * (1 + 0.03 * cos(9 * a + 3 * t)), 0.9 + 0.085 * cos(9 * a + 3 * t)),
    )
    # A torn skirt below the gills, as on a real fly agaric.
    c, w = stem(house, 0.93), girth(house, 0.93)
    n = 44
    pts, faces, tones = [], [], []
    for i in range(n):
        a = tau * i / n
        for j in range(5):
            f = j / 4
            k = w * (1.0 + 0.62 * f**0.8) + 0.02 * f * sin(9 * a)
            drop = -0.3 * w * f**1.7 * (1 + 0.36 * sin(5 * a + 1) * f)
            pts.append(c + V((k * sin(a), drop, k * cos(a))))
            tones.append(0.72 + 0.3 * f + 0.07 * cos(9 * a))
            if j:
                u, v = i * 5 + j, (i + 1) % n * 5 + j
                faces.append((u, v, v - 1, u - 1))
    m = len(pts)
    h.part("Cuticle", pts + [p - Y * 0.012 for p in pts], faces + [tuple(m + k for k in reversed(f)) for f in faces], 0xFFEFCF, colors=tones * 2, smooth=True)
    cap(h, stem(house, 1), R, 0.741 * R, tint, lip, (0.03, 0.02), 40 if R > 2 else 30, 26, 0.3, seam=house["yaw"] + pi)


def main_cap():
    p = V(dims["heart"])
    h = Model("Cap", p)
    cap(h, (0, 9.384, 0), 4.638, 3.728, 0xAC182B, 0xFF7B36, (-0.106, 0.079), 118, 129, 0.372)
    h.finish()
    h = Model("Stalk", p)
    start = 1.622
    # The lower stem is hollow. Its front sector opens to the apothecary.
    profile = [
        (1.442, 3.218),
        (1.777, 3.283),
        (2.136, 2.912),
        (2.862, 2.548),
        (3.564, 2.414),
        (4.68, 2.364),
        (5.769, 2.432),
        (6.164, 2.257),
        (6.614, 1.903),
        (7.22, 1.722),
        (8.433, 1.647),
        (8.887, 1.873),
        (9.281, 2.141),
        (9.593, 1.837),
    ]

    def pt(t, y, k):
        f = (y - start) / 8
        return V((k * sin(t) - 0.384 * sin(pi * f) * f, y, k * cos(t) + 0.114 * sin(f * tau)))

    for a, b in [(-pi, -0.874), (-0.874, 0.874), (0.874, pi)]:
        vs = []
        fs = []
        tints = []
        uv = []
        n = 47
        for i in range(n + 1):
            t = a + (b - a) * i / n
            for j, (y, rad) in enumerate(profile):
                k = rad * (1 + 0.011 * cos(21 * t + 0.462 * y) + 0.014 * sin(5 * t + 0.947 * y))
                vs.append(pt(t, y, k))
                uv.append((t * 0.517, y * 0.191))
                tints.append(
                    scale(0xEDD6B9, 0.731 + 0.236 * sin(16 * t + 0.32 * y) ** 2 + 0.051 * cos(37 * t))
                )
                if i and j and not (a == -0.874 and 4 <= j <= 6):
                    q = len(vs) - 1
                    fs.append((q - len(profile) - 1, q - 1, q, q - len(profile)))
        h.part("Cuticle", vs, fs, colors=tints, uv=uv, smooth=True)
    for j in range(16):
        a = j * tau / 16
        if min(a, tau - a) < 1.17:
            continue
        r0 = r.uniform(3.341, 4.092)

        def f(w, y, q=0):
            return (w * sin(a + q), y, w * cos(a + q))

        path = [
            bez(
                f(2.267, 3.368),
                f(2.852, 2.108, 0.146),
                f(3.381, 2.193, 0.07),
                f(r0, 1.138, 0.127),
                k / 11,
            )
            for k in range(12)
        ]
        h.tube(path, [0.407 * (1 - 0.834 * i / 11) for i in range(12)], 0.786, K, n=12)
    for i, t in enumerate([1.247, 1.951, 2.774, 3.441, 4.201, 5.017]):
        q = Q(Y, t)
        center = pt(t, 4.461 + 0.204 * cos(t * 6), 2.397)
        roundel(h, center + q @ Z * 0.186, 0.571, q, teal, "Parchment", 4, 0.452)
        h.box(center + q @ V((0, -0.627, 0.141)), (1.413, 0.129, 0.571), 1.0, TIM, 0.016, q)
    # The front belongs to a lodger. The small lights continue around the back.
    for i in range(7):
        t = 0.2 + 0.96 + i * (tau - 1.92) / 6
        center = pt(t, 7.441, 1.79)
        q = Q(Y, t)
        roundel(h, center + q @ Z * 0.123, 0.417, q, teal, "Light", 0, 0.418)
        h.box(center + q @ V((0, -0.472, 0.136)), (1.028, 0.092, 0.458), 0.659, TIM, 0.015, q)
        h.tube(
            [
                center + q @ V((0.53 * cos(j * pi / 10), 0.471 * sin(j * pi / 10) + 0.119, 0.076))
                for j in range(11)
            ],
            0.067,
            teal,
            C,
            n=9,
        )
    h.finish()


def balcony():
    c = V(dims["heart"])
    h = Model("Stairs", c)
    # A rising wooden walk coils around the stem. Its brackets run radially
    # into the timber collar so the outer posts and rope stay over the treads.
    count = 57
    points = []
    for j in range(count + 1):
        a = 0.271 + j * 0.105
        y = 2.441 + 0.0694 * j
        t = j / count
        rad = 3.252 - 0.54 * (t**2)
        q = Q(Y, a)
        center = q @ V((0, y, rad))
        if j >= 6:
            h.box(center, (rad * 0.107, 0.114, 1.007), r.uniform(0.602, 1.026), TIM, 0.013, q)
        # The rail ends before it would stand in front of the great window.
        if j % 3 == 0 and 6 <= j < count:
            post = center + q @ Z * 0.422
            points.append(post + Y * 0.659)
            h.rod(post - Y * 0.069, post + Y * 0.698, 0.044, 0.624, TIM, n=9)
            h.ball(post + Y * 0.684, (0.079, 0.113, 0.077), white, B, n=10, k=6)
            if j < 52:
                h.beam(
                    center + q @ V((0, -0.058, 0.429)),
                    center + q @ V((0, -0.947, -1.134)),
                    0.112,
                    0.115,
                    0.531,
                    TIM,
                )
            if j % 12 == 0:
                lantern(h, post + Y * 1.057, 0.158, "Light", teal)
    h.tube(points, 0.055, teal, C, 9)
    h.tube([p - Y * 0.254 for p in points], 0.023, white, B, 6)
    for i in range(48):
        t = i * tau / 48
        q = Q(Y, t)
        a = V((-0.298, 6.472, -0.067)) + q @ Z * 2.252
        h.box(a, (0.334, 0.183, 1.236), r.uniform(0.566, 0.943), TIM, 0.016, q)
        if i % 2 == 0:
            h.beam(a + q @ Z * 0.491, a + q @ V((0, -0.528, -0.534)), 0.102, 0.114, 0.641, TIM)
    for k, z in enumerate([6.431, 6.518]):
        h.pipe(
            (-0.298, z, -0.067),
            2.863,
            0.069 if not k else 0.038,
            teal if not k else white,
            C if not k else G,
            UP,
            n=87,
        )
    h.finish()
    h = Model("Porch")
    for i in range(24):
        x = (i - 11.5) * 0.225
        d = 2.11 - 0.536 * (x / 2.657) ** 4
        h.box((x - 1.132, 2.793, 1.957), (0.222, 0.172, d), r.uniform(0.743, 1.0), TIM, 0.017)
    for x in [-3.384, 1.123]:
        h.rod((x, 5.534, 2.767), (x, 5.283, 2.767), 0.018, white, B)
        h.box((x, 4.268, 2.619), (0.196, 2.964, 0.194), 0.607, K, 0.024)
        for y in [3.052, 5.596]:
            h.box((x, y, 2.619), (0.23, 0.115, 0.221), white, B, 0.012)
        h.beam((x, 4.975, 2.637), (x, 5.585, 3.346), 0.123, 0.153, 0.66, TIM)
        h.box((x, 5.631, 2.447), (0.147, 0.166, 2.01), 0.586, TIM, 0.017)
        lantern(h, (x, 4.841, 2.767), 0.253, "Light", teal)
    h.finish()
    h = Model("Awning")
    for i in range(14):
        x = (i - 6.5) * 0.414
        for j in range(6):
            z = 3.27 - 0.293 * j
            y = 5.558 + j * 0.171 + 0.082 * cos(0.639 * x)
            h.box((x - 1.133, y, z), (0.409, 0.121, 0.411), 1.0, "Copper", 0.012, Q(X, 0.479))
            if j == 0:
                h.bolt((x - 1.133, y, 3.459), 0.034, G)
    h.box((-1.131, 5.519, 3.218), (5.933, 0.171, 0.211), teal, C, 0.034)
    h.box((-1.131, 5.511, 3.337), (5.953, 0.031, 0.021), white, G, 0.006)
    h.box((-1.131, 5.422, 3.41), (1.78, 0.576, 0.106), 0.49, TIM, 0.036)
    arabesque(h, (-1.131, 5.441, 3.486))
    h.finish()


def build():
    main_cap()
    balcony()
