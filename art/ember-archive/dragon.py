"""The founder's dragon. Gilt antlers, enamel scales and a hinged fire throat."""

from math import cos, sin, tau, pi
from random import Random
import numpy as np
from studio import V, X, Y, Z, Q, Model, UP, B, G, C, D, white, dims
from wild import blend
from fauna import iris, vane
from paint import field, mix, maps, rgb, threshold

r = Random(479)
verdigris = 0x115B58
deep = 0x0E2934
turquoise = 0x208E7E
ink = 0x172439
rose = 0x841F2A
red = 0xB9321E
gold = 0xC3892A
salmon = 0xFC7A26
cream = 0xFFDC9C
purple = 0x5D2A63
E = "Enamel"
A = "Copper"
T = "Scales"
F = "Gilt"


def extras(surface):
    # Fired copper and celadon with hairline cracks in the glaze.
    x, y, f, dot = field(768, 768)
    curl = 0.71 * f(5) + 0.218 * f(19) + 0.11 * f(51)
    fissure = np.exp(-211 * (f(29, 34, x=x + 0.03 * curl) - 0.11 * curl) ** 2)
    spots = threshold(0.32, 0.71, f(9) + 0.19 * f(37) + dot * 0.067)
    pigment = mix(rgb(0xFBFFF6), rgb(0x72B9C4), 0.514 * spots)
    relief = 0.069 * dot + 0.484 * curl - 0.179 * fissure
    surface(
        "Scales",
        textures=maps(
            "Celadon",
            pigment * (0.939 + 0.151 * curl - 0.171 * fissure + 0.042 * dot)[..., None],
            0.556 * relief,
            0.241 + 0.163 * curl + 0.137 * spots,
            0.277 + 0.218 * spots,
        ),
        strength=0.614,
    )
    x, y, f, dot = field(512, 512)
    grain = 0.537 * f(6) + 0.222 * f(31) + 0.12 * f(84) + 0.16 * dot
    ash = np.exp(-171 * (f(14, 27, y=y + 0.041 * grain) - 0.109 * grain) ** 2)
    heat = threshold(0.476, 0.716, grain + 0.134 * dot)
    pits = 0.621 * grain - 0.193 * ash - 0.071 * heat
    albedo = rgb(0xFBCDAC) * (0.813 + 0.173 * grain - 0.151 * ash)[..., None]
    surface(
        "Scoria",
        textures=maps("Scoria", albedo, pits, 0.663 + 0.184 * grain, 0.143 + 0.148 * grain),
        strength=0.894,
    )
    # Young crust. Glassy skin, fine bubbles and dull metal where it folded.
    x, y, f, dot = field(512, 512)
    skin = 0.46 * f(9, 13) + 0.27 * f(37) + 0.17 * f(88)
    bubble = threshold(0.41, 0.63, f(61, 67) + 0.2 * dot)
    seam = np.exp(-150 * (f(11, 17, x=x + 0.05 * skin) + 0.08 * skin) ** 2)
    surface(
        "Cinder",
        textures=maps(
            "Cinder",
            rgb(0xD9CAD0) * (0.72 + 0.24 * skin - 0.3 * bubble - 0.26 * seam + 0.05 * dot)[..., None],
            0.42 * skin - 0.36 * bubble - 0.31 * seam,
            0.47 + 0.2 * skin + 0.27 * bubble,
            0.12 + 0.1 * skin,
        ),
        strength=0.83,
    )
    surface("Gilt", 0xFFC269, 0.753, 0.233)
    surface("Ivory", 0xFFF6D3, 0.091, 0.471)
    surface("BrassPlate", 0xD0803E, 0.737, 0.216)
    surface("FireEye", 0xFFFFFF, 0.096, 0.146)
    surface("Fire", 0xFFD478, 0.069, 0.193, lit=0xFF6019)
    surface("Heat", 0xFF8732, 0.046, 0.251, lit=0xDB2506)
    surface("Ruby", 0xFF592D, 0.227, 0.177, lit=0xA51306)
    surface("Violet", 0xC392FF, 0.137, 0.147, lit=0x6735BB)
    surface("Opal", 0x7BEFEA, 0.178, 0.134, lit=0x0C8697)
    surface("Obsidian", 0xD1E8FF, 0.421, 0.172)
    surface("KilnGreen", 0x186051, 0.331, 0.291)


def spline(points, t):
    # C1 interpolating spine for the brass ribs, horns and whiskers.
    u = max(0, min(0.99999999, t)) * (len(points) - 1)
    k = int(u)
    f = u - k
    p0 = points[max(0, k - 1)]
    p1 = points[k]
    p2 = points[k + 1]
    p3 = points[min(len(points) - 1, k + 2)]
    return (
        p1
        + (
            (p2 - p0) * f
            + (p0 * 2 - p1 * 5 + p2 * 4 - p3) * f * f
            + (-p0 + p1 * 3 - p2 * 3 + p3) * f * f * f
        )
        * 0.5
    )


def curl(h, path, w0, w1, m=F, c=white, n=22, k=8):
    p = [V(t) for t in path]
    h.tube(
        [spline(p, j / n) for j in range(n + 1)],
        [w0 + (w1 - w0) * j / n for j in range(n + 1)],
        c,
        m,
        n=k,
    )


def profile(h, rows, c, m, n=31):
    vs = []
    fs = []
    colors = []
    pts = np.array(rows, dtype=float)
    for j in range(len(rows) * 3 + 1):
        z, w, y, deep, high = spline(pts, j / (len(rows) * 3))
        for i in range(n):
            a = tau * i / n
            p = (w * cos(a), y + sin(a) * (high if sin(a) > 0 else deep), z)
            vs.append(p)
            colors.append(c(p, a) if callable(c) else c)
            if j:
                x = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((x, b, b + n, x + n))
    fs.extend([tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))])
    h.part(m, vs, fs, colors=colors, smooth=True)


def antler(h, d):
    pts = [
        (0.616 * d, 0.752, -0.436),
        (0.963 * d, 1.324, -0.633),
        (1.361 * d, 1.783, -1.029),
        (1.712 * d, 2.103, -1.601),
        (1.833 * d, 2.721, -1.926),
        (1.732 * d, 3.01, -2.011),
    ]
    branches = [
        [
            (1.101 * d, 1.419, -0.729),
            (1.083 * d, 1.966, -0.739),
            (0.927 * d, 2.32, -0.817),
            (0.968 * d, 2.493, -0.764),
        ],
        [
            (1.411 * d, 1.812, -1.092),
            (1.964 * d, 1.991, -1.244),
            (2.197 * d, 2.329, -1.427),
            (2.213 * d, 2.537, -1.68),
        ],
        [(1.829 * d, 2.531, -1.811), (1.526 * d, 2.814, -1.814), (1.486 * d, 3.153, -2.113)],
    ]
    curl(h, pts, 0.286, 0.017, "Ivory", cream, n=41, k=13)
    for p in branches:
        curl(h, p, 0.146, 0.006, "Ivory", cream, n=19, k=10)
    for t, w in [
        (0.041, 0.301),
        (0.112, 0.274),
        (0.157, 0.256),
        (0.299, 0.228),
        (0.643, 0.123),
        (0.679, 0.118),
    ]:
        p = [V(x) for x in pts]
        axis = spline(p, t + 0.01) - spline(p, t - 0.01)
        h.pipe(
            spline(p, t), w, 0.035, white, B, Z.rotation_difference(axis.normalized()), n=17, k=6
        )
    # Flared ear and bronze concha.
    q = Q(Y, d * 0.216) @ Q(Z, d * -0.919) @ Q(X, -0.451)
    p = (d * 1.296, 0.547, -0.526)
    h.ball(p, (0.293, 0.739, 0.123), deep, T, q, n=17, k=9)
    h.ball(V(p) + q @ Z * 0.058, (0.219, 0.641, 0.101), red, D, q, n=15, k=8)
    h.tube(
        [
            V(p) + q @ V((0.291 * cos(a), 0.704 * sin(a), 0.074))
            for a in (j * tau / 32 for j in range(33))
        ],
        0.024,
        white,
        F,
        n=6,
    )
    h.pipe(V(p) + q @ X * 0.249 * d + q @ Y * 0.223, 0.16, 0.031, white, G, n=17)


def head():
    h = Model("Head")

    def lacquer(p, a):
        return blend(verdigris, turquoise, 0.418 * (1 + sin(a)) + 0.089 * cos(p[2] * 14))

    # Broad skull, recessed throat and rising nasal bridge.
    profile(
        h,
        [
            (-1.538, 0.173, 0.231, 0.217, 0.297),
            (-1.406, 0.636, 0.111, 0.472, 0.587),
            (-1.046, 1.042, 0.063, 0.774, 0.871),
            (-0.361, 1.291, 0.047, 0.779, 1.067),
            (0.226, 1.233, 0.024, 0.581, 0.941),
            (0.551, 1.133, 0.023, 0.419, 0.771),
            (0.936, 0.868, -0.038, 0.309, 0.594),
            (1.219, 0.693, -0.071, 0.211, 0.391),
            (1.626, 0.612, -0.031, 0.244, 0.393),
            (1.939, 0.783, 0.049, 0.347, 0.463),
            (2.163, 0.631, 0.066, 0.314, 0.338),
            (2.307, 0.347, 0.041, 0.243, 0.241),
            (2.336, 0.042, 0.034, 0.171, 0.19),
        ],
        lacquer,
        T,
        n=46,
    )
    for d in [-1, 1]:
        antler(h, d)
        # A double row of enamel cheek fins, swept back like tongues of fire.
        for j in range(8):
            u = j / 7
            p = V((1.049 * d, 0.559 - u * 0.821, 0.061))
            k = V(((1.49 + 0.143 * sin(pi * u)) * d, 0.647 - 1.161 * u, -0.121))
            tip = V(((1.64 + 0.367 * sin(pi * u)) * d, 0.927 - 1.726 * u, -0.761 + 0.38 * u))
            vane(h, p, k, tip, Z, 0.152, blend(verdigris, rose, u), tip=salmon, mat=T)
            vane(
                h,
                p + Z * 0.156,
                k + Z * 0.16,
                tip.lerp(k, 0.36) + Z * 0.18,
                Z,
                0.094,
                turquoise if j % 2 else ink,
                tip=gold,
                mat=T,
            )
        # Gold brow plates, cheek spirals and carved nasal ridges.
        curl(
            h,
            [
                (d * 0.21, 0.421, 1.061),
                (d * 0.563, 0.598, 1.143),
                (d * 0.921, 0.717, 0.917),
                (d * 1.271, 0.771, 0.524),
                (d * 1.436, 0.667, 0.173),
                (d * 1.599, 0.921, -0.044),
            ],
            0.138,
            0.022,
            F,
        )
        curl(
            h,
            [
                (d * 0.247, 0.517, 1.061),
                (d * 0.531, 0.79, 0.884),
                (d * 0.776, 0.868, 0.697),
                (d * 1.051, 0.958, 0.483),
                (d * 1.149, 1.221, 0.314),
            ],
            0.169,
            0.016,
            T,
            verdigris,
        )
        for j in range(3):
            p = V((d * 1.131, 0.214 - 0.191 * j, 0.403 - 0.046 * j))
            q = Q(Y, d * 0.897) @ Q(X, -0.617 - 0.194 * j)
            h.ball(p, (0.407, 0.202, 0.129), [turquoise, verdigris, deep][j], T, q, n=13, k=7)
            h.tube(
                [
                    p + q @ V((0.377 * cos(a), 0.174 * sin(a), 0.074))
                    for a in (k * tau / 26 for k in range(27))
                ],
                0.018,
                white,
                F,
                n=6,
            )
        # Nasal tip castings with inset dark vents.
        q = Q(Y, d * 0.577) @ Q(X, -0.311)
        p = V((d * 0.329, 0.216, 2.136))
        h.ball(p, (0.261, 0.152, 0.079), deep, C, q, n=16, k=9)
        h.tube(
            [
                p + q @ V((0.241 * cos(a), 0.147 * sin(a), 0.084))
                for a in (j * tau / 27 for j in range(28))
            ],
            0.049,
            white,
            F,
            n=9,
        )
        curl(
            h,
            [
                (0.777 * d, -0.114, 0.851),
                (0.724 * d, -0.167, 1.187),
                (0.589 * d, -0.146, 1.575),
                (0.704 * d, -0.121, 1.996),
                (0.312 * d, -0.159, 2.269),
                (0.001 * d, -0.167, 2.273),
            ],
            0.059,
            0.042,
            F,
        )
        # Two whiskers are drawn as swept solids. They clear the opening jaw.
        curl(
            h,
            [
                (d * 0.629, -0.018, 1.967),
                (d * 1.146, 0.053, 2.106),
                (d * 1.616, 0.334, 2.017),
                (d * 1.931, 0.693, 1.561),
                (d * 2.329, 0.517, 1.213),
                (d * 2.253, 0.111, 1.138),
                (d * 2.061, 0.073, 1.291),
                (d * 2.008, 0.249, 1.397),
            ],
            0.067,
            0.011,
            F,
            n=48,
        )
        curl(
            h,
            [
                (d * 0.744, 0.004, 1.948),
                (d * 0.923, -0.312, 1.944),
                (d * 1.321, -0.623, 1.613),
                (d * 1.571, -0.577, 1.173),
                (d * 1.644, -0.219, 1.082),
            ],
            0.036,
            0.009,
            G,
            n=31,
        )
        for j in range(6):
            u = 0.101 * j
            h.ball(
                (d * (0.546 + 0.189 * u), 0.144 + 0.047 * sin(13 * u), 1.241 + 0.837 * u),
                (0.047, 0.047, 0.051),
                white,
                G,
                n=8,
                k=5,
            )
        # Paired canine teeth wrap around the narrower lower mandible.
        curl(
            h,
            [(d * 0.637, -0.179, 1.939), (d * 0.683, -0.391, 1.928), (d * 0.652, -0.647, 1.863)],
            0.119,
            0.013,
            "Ivory",
            white,
            14,
            9,
        )
        for j in range(4):
            z = 0.826 + 0.2 * j
            h.rod((d * 0.661, -0.239, z), (d * 0.671, -0.416, z), 0.077, white, "Ivory", 0.016, n=9)
    # Inlaid bronze scales across the snout, smaller towards the nostrils.
    for j in range(7):
        for k in range(-1, 2):
            off = abs(k)
            p = V((k * 0.132, 0.441 - j * 0.026 - 0.042 * off, 1.161 + 0.106 * j + 0.058 * off))
            q = Q(X, -1.31) @ Q(Z, -k * 0.33)
            h.ball(p, (0.103, 0.145, 0.046), turquoise if k else deep, T, q, 14, 8)
            h.tube(
                [
                    p + q @ V((0.092 * cos(a), 0.134 * sin(a), 0.022))
                    for a in (n * pi / 13 for n in range(14))
                ],
                0.009,
                white,
                F,
                5,
            )
    # Ornamental shield plates rising up the forehead.
    for i in range(5):
        p = V((0, 0.401 + i * 0.197, 1.176 - 0.271 * i))
        q = Q(X, -0.498 - 0.168 * i)
        h.ball(p, (0.271 + 0.027 * i, 0.275, 0.063), deep, T, q, n=17)
        h.tube(
            [
                p + q @ V(((0.277 + 0.024 * i) * cos(a), 0.271 * sin(a), 0.041))
                for a in (j * tau / 24 for j in range(25))
            ],
            0.022,
            white,
            F,
            n=6,
        )
        h.ball(p + q @ Z * 0.046, (0.109, 0.11, 0.069), white, "Ruby" if i == 2 else B, q, n=12)
    h.finish()


def masks():
    # Median-free bearing. The bronze jaw pivots on the pins behind the fangs.
    h = Model("Jaw")
    profile(
        h,
        [
            (0.006, 0.216, -0.203, 0.187, 0.111),
            (0.311, 0.652, -0.196, 0.181, 0.139),
            (0.628, 0.598, -0.212, 0.189, 0.136),
            (1.134, 0.534, -0.226, 0.207, 0.181),
            (1.53, 0.541, -0.187, 0.213, 0.144),
            (1.724, 0.346, -0.181, 0.157, 0.14),
            (1.779, 0.183, -0.186, 0.122, 0.087),
        ],
        verdigris,
        T,
    )
    h.ball((0, -0.086, 0.896), (0.472, 0.082, 0.719), 0x8C3023, E, n=21, k=9)
    for d in [-1, 1]:
        curl(
            h,
            [
                (d * 0.594, -0.121, 0.31),
                (d * 0.611, -0.123, 0.548),
                (d * 0.517, -0.143, 1.113),
                (d * 0.486, -0.082, 1.482),
                (d * 0.101, -0.111, 1.757),
            ],
            0.053,
            0.039,
            G,
            n=26,
        )
        for j in range(5):
            u = j / 4
            p = V((d * (0.433 - 0.066 * u), -0.277, 1.452 - 1.112 * u))
            curl(
                h,
                [
                    p,
                    p + V((0.044 * d, -0.211, 0.084)),
                    p + V((0.145 * d, -0.539, -0.154)),
                    p + V((0.041 * d, -0.688, -0.366)),
                ],
                0.126,
                0.014,
                F if j % 2 == 0 else B,
                n=14,
            )
    for j in range(3):
        p = V((j * 0.157 - 0.157, -0.307, 1.386))
        curl(
            h,
            [p, p + V((0, -0.301, 0.016)), p + V((0, -0.537, -0.211)), p + V((0, -0.681, -0.451))],
            0.14,
            0.017,
            E,
            salmon,
            n=14,
        )
    h.finish()
    h = Model("DragonEye")
    h.ball((0, 0, 0), (0.367, 0.323, 0.241), deep, T, n=22, k=11)
    iris(
        h,
        (0, 0, 0.157),
        0.299,
        0xFF9119,
        depth=0.646,
        pupil=0.794,
        shape=(0.298, 1.198),
        count=76,
        mat="FireEye",
        glint="Wick",
    )
    h.pipe((0, 0, 0.154), 0.311, 0.033, white, F, n=42)
    h.pipe((0, 0, 0.238), 0.262, 0.013, white, G, n=36)
    for i in range(16):
        a = tau * i / 16
        h.ball(
            (0.317 * cos(a), 0.317 * sin(a), 0.193),
            (0.022,) * 3,
            white,
            "Heat" if i % 4 == 0 else B,
            n=8,
            k=4,
        )
    h.finish()


def coils():
    # Spread the scale rows along arc length, so the shoulders and turns
    # have the same overlap as the straight stretches between them.
    spine = [V(x) for x in dims["dragon"]["spine"]]
    n = 420
    sample = [spline(spine, j / n) for j in range(n + 1)]
    length = [0.0]
    for i in range(n):
        length.append(length[-1] + (sample[i + 1].xyz - sample[i].xyz).length)
    from bisect import bisect_right

    def at(d):
        j = max(0, min(n - 1, bisect_right(length, d) - 1))
        loc = (d - length[j]) / (length[j + 1] - length[j])
        return sample[j].lerp(sample[j + 1], loc)

    def axes(d):
        q = at(d)
        forward = (at(d + 0.04).xyz - at(d - 0.04).xyz).normalized()
        side = forward.cross(Y).normalized()
        vertical = side.cross(forward)
        return q.xyz, side, vertical, q.w

    def shell(frame, a, k=1.0):
        o, x, y, w = frame
        return o + (sin(a) * x + cos(a) * y) * (w * k)

    h = Model("Dragon")
    frames = [axes(j * length[-1] / 193) for j in range(194)]
    vs = []
    fs = []
    cs = []
    for j, frame in enumerate(frames):
        for k in range(32):
            a = k * tau / 32
            vs.append(shell(frame, a))
            cs.append(0xA75622 if cos(a) < -0.527 else deep)
            if j:
                u = (j - 1) * 32 + k
                v = (j - 1) * 32 + (k + 1) % 32
                fs.append((u, v, v + 32, u + 32))
    h.part(T, vs, fs, colors=cs, smooth=True)
    # Gilt and deep green overlapping almond-shaped plates.
    d = 0
    row = 0
    while d < length[-1] - 0.146:
        _, _, _, w = axes(d)
        step = 0.551 * w + 0.118
        ring = [axes(d + step * (1.327 * u / 6 - 0.236)) for u in range(7)]
        for idx in range(-5, 6):
            a = (idx + 0.5 * (row % 2)) * 0.417
            c = r.choice([0x267C71, 0x0D5350, 0x196B66, 0x3A8B72, 0x195056])
            if abs(a) > 1.97:
                c = 0xAB6927
            vs = []
            fs = []
            cs = []
            for j in range(7):
                t = j / 6
                wj = 0.254 * (0.031 + sin(pi * (t * 0.846 + 0.154)) ** 0.61)
                for k in range(5):
                    u = k * 0.5 - 1
                    p = shell(
                        ring[j], a + u * wj, 1.032 + 0.116 * t + 0.083 * (1 - u * u) * sin(t * pi)
                    )
                    vs.append(p)
                    cs.append(blend(c, turquoise, 0.276 * (1 - t) * (1 - u * u)))
                    b = j * 5 + k
                    if j and k:
                        fs.append((b - 6, b - 5, b, b - 1))
            h.part(T, vs, fs, colors=cs, smooth=True)
            # A raised edge on the exposed end of each plate.
            path = [vs[5 * j] for j in range(2, 7)] + [vs[5 * j + 4] for j in range(6, 1, -1)]
            h.tube(
                path, 0.017 * w, white if (idx + row) % 5 == 0 else 0.84, F if idx % 2 else B, n=5
            )
        # The ventral side uses transverse articulated bands.
        vs = []
        fs = []
        for k in range(14):
            a = pi - 1.091 + 2.182 * k / 13
            for j in range(4):
                vs.append(shell(ring[j + 1], a, 1.061 + 0.041 * sin(j * pi / 3)))
                b = k * 4 + j
                if k and j:
                    fs.append((b - 5, b - 4, b, b - 1))
        h.part(F, vs, fs, 0.876, smooth=True)
        if row % 6 == 1:
            frame = axes(d)
            for gap, rad, m in [(0, 0.087, B), (0.11, 0.031, G), (-0.11, 0.031, F)]:
                edge = axes(d + gap * w)
                h.tube(
                    [shell(edge, tau * i / 33, 1.159) for i in range(34)], rad * w, white, m, n=7
                )
            for j in range(15):
                a = tau * j / 15
                p = shell(frame, a, 1.213)
                h.ball(
                    p,
                    (0.07 * w, 0.069 * w, 0.074 * w),
                    white,
                    "Heat" if j % 3 == 1 else G,
                    n=7,
                    k=4,
                )
        o, lat, up, w = axes(d)
        axis = up.cross(lat)
        # A ridge of fluted flame-shaped fins runs from the mane to the tail.
        if d > 1.337:
            base = o + w * up
            amount = 1 + 0.181 * sin(0.941 * d)
            path = [
                base,
                base + up * 0.273 * w,
                base + (0.561 * up + 0.176 * axis) * w * amount,
                base + (0.769 * up + 0.386 * axis) * w * amount,
            ]
            h.tube(path, [0.261 * w, 0.234 * w, 0.113 * w, 0.009], red, E, n=8)
            curl(
                h,
                [p - 0.126 * axis * w * (1 - i / 3) for i, p in enumerate(path)],
                0.117 * w,
                0.006,
                F,
                white,
                9,
                6,
            )
        row += 1
        d += step
    o = sample[-1].xyz
    socket = o - X * 0.229 - Y * 0.314
    h.rod(o + X * 0.056, socket + X * 0.099, 0.061, white, B, n=14)
    h.ring(socket, 0.143, 0.063, 0.132, white, G, UP, n=21)
    h.finish()
    o = sample[-1].xyz - X * 0.229
    h = Model("TailFan", o)
    h.rod((0, -0.406, 0), (0, 0.083, 0), 0.041, white, B, n=12)
    for j in range(7):
        a = j / 6
        path = [
            V((0, 0, 0)),
            V((-0.389, 0.021 + 0.074 * j, 0.176 * sin(j))),
            V((-0.711 + 0.062 * j, 0.247 + 0.166 * j, 0.213 * cos(j))),
            V((-0.876 + 0.163 * j, 0.579 + 0.197 * j, 0.131 * cos(j + 0.61))),
        ]
        curl(h, path, 0.117, 0.007, E, red if j % 2 == 0 else salmon, 17)
        curl(
            h,
            [p + Z * (0.082 * (1 - k / 3)) for k, p in enumerate(path)],
            0.041,
            0.004,
            F,
            n=15,
            k=6,
        )
    h.finish()


def build():
    head()
    masks()
    coils()
