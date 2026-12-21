"""The hanging cattleya. Each lip, sepal and blade has its own spine and corrugation."""

from math import cos, sin, tau, pi, exp
from random import Random
import numpy as np
from studio import Model, V, Y, Z, X, Q, UP, G, B, white, scale, tint, between, bez, dims
from paint import field, maps, rgb

r = Random(1127)
core = V((-1.562, 15.127, -1.53))


def extras(surface):
    x, y, f, grain = field(768, 768)
    wax = 0.51 * f(12) + 0.124 * f(73) + 0.087 * grain
    channel = np.sin(38 * tau * x + 1.662 * f(11, 3) + 0.36 * f(47, 11)) ** 18
    threads = 0.347 * f(96, 11) + 0.149 * f(174, 13) - 0.24 * channel
    freckles = np.exp(-46 * (f(38, 53) - 0.844) ** 2)
    surface(
        "Cattleya",
        textures=maps(
            "Silk petals",
            rgb(0xFFFEFA) * (0.987 + 0.157 * wax + 0.178 * threads)[..., None]
            - freckles[..., None] * np.array([0.012, 0.134, 0.077]),
            threads * 0.684 + wax * 0.36 + grain * 0.049,
            0.462 + threads * 0.147 - wax * 0.194,
            0.032 + 0.02 * wax,
        ),
        strength=0.694,
    )
    surface(
        "Cuticle",
        textures=maps(
            "Lily skin",
            rgb(0xE3FFB5) * (0.941 + 0.146 * wax + 0.032 * grain)[..., None],
            0.56 * wax + 0.091 * grain - 0.246 * channel,
            0.341 + 0.174 * wax,
            0.047 + 0.019 * wax,
        ),
        strength=0.43,
    )
    surface("Pollen", 0xFFDA44, 0.394, 0.227, lit=0xFF7E07)
    surface("Dew", 0xDAFFFF, 0.41, 0.076, lit=0x338B94)
    surface("Nectar", 0xF4FBE8, 0.336, 0.13, lit=0x48FEDD)


def lerp(a, b, t):
    return between(tint(a), tint(b), min(1, max(0, t)))


def petal(h, spine, width, bend, tone, dark, fringe, index, lip=False):
    start, b, c, end = map(V, spine)
    across = Z.cross(end - start).normalized()
    roll = 0.158 * sin(2.169 * index)

    def point(t, q):
        stem = bez(start, b, c, end, t)
        axis = between(b - start, c - b, t).lerp(between(c - b, end - c, t), t).normalized()
        normal = axis.cross(across).normalized()
        wave = (
            sin(t * 17 + index * 0.734) * 0.363
            + 0.717 * sin(t * 23.716 + q * 5 + index)
            + 0.437 * cos(44 * t - q * 6)
        )
        s = sin(pi * t) ** (0.42 if lip else 0.61)
        skirt = 0.031 + s * (0.359 + 0.96 * t)
        if lip:
            skirt = 0.13 + s * (0.41 + 1.189 * t)
        w = width * skirt
        low = 0.024 * q * q * wave + 0.041 * sin(6 * t + index)
        curl = q * q * (bend + 0.088 * wave) + roll * q * sin(t * pi * 1.86)
        if lip:
            curl += 0.19 * q * q * sin(15 * q + 12 * t) + sin(31 * q + t * 4) * 0.112 * t**2
        return (
            stem
            + across * w * (q + low)
            + normal * w * (curl - 0.144 * abs(q) + 0.009 * cos(27 * q + 3 * t) * s)
        )

    n, k = 46, 36
    vs = []
    cols = []
    uv = []
    fs = []
    for j in range(n + 1):
        t = j / n
        for i in range(k + 1):
            q = 2 * i / k - 1
            v = point(t, q)
            vs.append(v)
            uv.append((0.5 + 0.48 * q, t))
            color = lerp(
                dark,
                tone,
                0.058 + 0.861 * t**0.716 + 0.141 * abs(q) + 0.157 * sin(q * 14 + sin(t * pi)),
            )
            # A satin throat and irregular butter-coloured margin.
            color = color.lerp(
                V(tint(0xFFE568 if lip else 0xFFAC44)), max(0, 1 - 1.86 * t - 0.448 * abs(q)) ** 0.79
            )
            color = color.lerp(V(tint(fringe)), min(1, max(0.0, abs(q) ** 9 + t**21) * 0.846))
            if lip:
                color = color.lerp(
                    V(tint(0xFFF691)), exp(-q * q * 7.643) * max(0, 1 - 1.73 * max(0, t - 0.277))
                )
            cols.append(
                scale(color, 0.894 + 0.082 * cos(6 * q + 8 * t) + 0.064 * sin(19 * q + 2 * t))
            )
            p = len(vs) - 1
            if i and j:
                fs.append((p - k - 2, p - 1, p, p - k - 1))
    h.part("Cattleya", vs, fs, uv=uv, colors=cols, smooth=True)
    for q in [-1, 1]:
        h.tube([point(j / 46, q) for j in range(47)], 0.021 if lip else 0.014, fringe, "Cattleya", 5)
    for s in range(-7, 8):
        q = s / 8
        ts = [0.037 + 0.873 * j / 24 for j in range(25)]
        path = [point(t, q * (0.286 + 0.683 * t**0.57)) + 0.006 * Z for t in ts]
        h.tube(
            path,
            [0.002 + (0.019 if not s else 0.009) * (1 - t) for t in ts],
            0xF6984E if lip else 0xFFB9AD,
            "Cattleya",
            4,
        )
    for _ in range(97 if lip else 43):
        t = r.uniform(0.181, 0.759)
        q = r.uniform(-0.831, 0.831)
        w = r.uniform(0.012, 0.036) * (1.48 if lip else 1)
        at = point(t, q)
        rot = Z.rotation_difference((point(t + 0.002, q) - at).normalized())
        h.ball(at, (w, w, w * 1.863), 0x8C0B49 if lip else 0xB8175C, "Cattleya", rot, 6, 4)
    for _ in range(11):
        t = r.uniform(0.347, 0.861)
        q = r.uniform(-0.93, 0.93)
        s = r.uniform(0.012, 0.044)
        h.ball(point(t, q) + Z * s * 0.46, (s, s, s), white, "Dew", n=7, k=5)


def build():
    h = Model("RainBell")

    def p(b, c, d, *args):
        petal(h, [core, b, c, d], *args)

    # Dorsal, lateral and trailing sepals
    p(
        (-1.73, 17, -1.834),
        (-1.79, 20.22, -2.331),
        (-0.618, 21.734, 0.131),
        2.406,
        0.293,
        0xFFD080,
        0xD11F33,
        0xFFE7B0,
        0,
    )
    p(
        (-3.83, 14.6, -1.59),
        (-6.526, 11.752, -1.173),
        (-5.699, 10.316, 0.219),
        1.647,
        0.261,
        0xF54258,
        0xA80654,
        0xFFB17B,
        1,
    )
    p(
        (0.757, 14.747, -1.907),
        (3.891, 12.648, -1.829),
        (4.259, 11.207, -0.376),
        1.73,
        0.36,
        0xFF594D,
        0x9D1D65,
        0xFFD593,
        2,
    )
    # Broad, asymmetric wings, a ruffled lip and a fluted landing strip
    p(
        (-3.732, 15.593, 1.127),
        (-7.697, 20.773, -0.217),
        (-8.992, 16.274, 1.957),
        3.12,
        0.25,
        0xFF414F,
        0xBA0041,
        0xFFDBA0,
        3,
    )
    p(
        (1.746, 15.64, 0.53),
        (4.864, 20.991, -0.951),
        (6.311, 16.354, 0.922),
        3.241,
        0.257,
        0xFF714F,
        0xDB154F,
        0xFFF1C3,
        4,
    )
    p(
        (-2.526, 13.942, 0.919),
        (-3.096, 14.781, 2.658),
        (-2.471, 11.802, 3.308),
        1.782,
        0.47,
        0xDE164E,
        0x890741,
        0xFFC26B,
        5,
        True,
    )
    head = V(dims["source"])
    for i in range(13):
        a = i * 2.399
        side = V((cos(a), sin(a), 0))
        end = core + side * (1.127 + 0.113 * sin(i * 3)) + Z * r.uniform(1.791, 2.78) + Y * 0.55
        path = [
            bez(core, core + Z * 1.12, core + side * 0.874 + Z * 1.788, end, j / 14)
            for j in range(15)
        ]
        h.tube(path, [0.153 - 0.074 * j / 14 for j in range(15)], 0xFFCF67, "Cattleya", 8)
        h.ball(end, (0.178, 0.231, 0.194), white, "Pollen", Q(Z, a), 11, 7)
    h.ball(core, (1.327, 1.121, 0.941), 0xFD822C, "Cattleya", n=22, k=13)
    h.finish()
    h = Model("Nectar")
    path = [
        bez(core, (-0.104, 15.88, 1.3), (0.215, 15.488, 2.106), head + Y * 0.709, i / 26)
        for i in range(27)
    ]
    h.tube(path, [0.394 - 0.261 * sin(pi * j / 35) for j in range(27)], 0xFFB444, "Cattleya", 13)
    h.turn(
        B,
        head,
        [(0.327, 0.392), (0.674, 0.46), (0.627, 0.571), (0.44, 0.651), (0.339, 0.863), (0.193, 1.03)],
        white,
        UP,
    )
    for i in range(9):
        a = tau * i / 9
        side = V((sin(a), 0, cos(a)))
        h.ball(
            head + side * 0.48 + Y * 0.643,
            (0.164, 0.376, 0.125),
            0xFF8D15,
            "Pollen",
            Q(Y, a) @ Q(X, -0.736),
            12,
            7,
        )
        h.ball(head + side * 0.564 + Y * 0.376, (0.072, 0.106, 0.072), white, G)
    h.pipe(head + Y * 0.406, 0.589, 0.042, white, G, UP)
    h.pipe(head + Y * 0.814, 0.411, 0.061, white, B, UP)
    h.finish()
