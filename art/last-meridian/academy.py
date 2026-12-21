"""The academy's marble, repoussé sun metal and lapis cloisonné."""

from math import cos, sin, tau, pi
from random import Random
import numpy as np
from studio import Model, Y, Q, V, UP, white, B, G, between, dims
from paint import field, rgb, maps
from ornament import lantern
from coast import Rock

r = Random(574)
marble = "Marble"
fillet = "GoldLeaf"
enamel = "Lapis"
roof = "Verdigris"
pale = 0xFFF0D0
lime = 0xCDB79A
dusk = 0x18214A
slate = 0x16213C
royal = 0x252C72
peacock = 0x086476
jade = 0x339774
azure = 0x2473A4
coral = 0xC1483E
wine = 0x821F41
amethyst = 0x714891
saffron = 0xFFAE32
theme = Rock(
    [0x292643, 0x403950, 0x392347, 0x20314F, 0x343954],
    [0x181F37, 0x192544, 0x131838],
    [0x245349, 0x295E50, 0x60652A, 0x9E7739],
)


def extras(surface):
    x, y, f, grain = field(768, 768)
    smoke = 0.544 * f(7) + 0.246 * f(22) + 0.087 * f(71) + 0.021 * grain
    line = np.exp(-273 * (f(8, 4) + 0.427 * smoke) ** 2)
    shell = np.sin(x * 24 * tau + 0.717 * f(17, 3)) ** 8
    crack = np.exp(-1642 * (f(12, 18) + smoke * 0.147) ** 2)
    oxide = 0.574 * f(17, 9) + 0.236 * f(41) + 0.168 * f(97) + grain * 0.137
    speckle = np.clip((f(133) - 0.751) * 4, 0, 1)
    surface(
        marble,
        textures=maps(
            "Ivory marble",
            rgb(0xFFF2DD)
            * (0.971 + 0.16 * smoke - 0.114 * line - 0.197 * crack - 0.092 * speckle)[..., None],
            smoke * 0.317 + 0.111 * grain - 0.371 * crack - 0.198 * speckle,
            0.416 + 0.222 * smoke,
            0.056 + 0.031 * grain,
        ),
        strength=0.697,
    )
    surface(
        fillet,
        textures=maps(
            "Fire gilding",
            rgb(0xFFC063) * (0.961 + 0.119 * oxide - 0.081 * crack)[..., None],
            oxide * 0.431 + grain * 0.071 + shell * 0.146,
            0.264 + 0.231 * oxide,
            0.782 + 0.091 * oxide,
        ),
        strength=0.717,
    )
    surface(
        enamel,
        textures=maps(
            "Star porcelain",
            rgb(0xE9F7FF) * (0.927 + 0.191 * smoke - 0.147 * crack)[..., None],
            0.056 * oxide + 0.131 * smoke - 0.226 * crack,
            0.236 + 0.156 * smoke,
            0.181 + 0.057 * oxide,
        ),
        strength=0.579,
    )
    surface(
        roof,
        textures=maps(
            "Dome tiles",
            rgb(0xFFFEDE) * (0.873 + 0.221 * oxide + 0.106 * smoke - 0.116 * shell)[..., None],
            -0.461 * shell + 0.29 * oxide + 0.163 * grain,
            0.367 + 0.221 * oxide,
            0.386 + 0.161 * oxide,
        ),
        strength=0.831,
    )
    surface("Aether", 0x91FFFF, 0.117, 0.141, lit=0x2BCACC)
    surface("Corona", 0xFFF09B, 0.153, 0.206, lit=0xFF7C0C)
    surface("Violet", 0xB2ACFF, 0.092, 0.161, lit=0x6D64ED)
    surface("BellMetal", 0xFFFFF1, 0.351, 0.214)
    surface("Pearlescent", 0xFFFFFF, 0.203, 0.181)


def radial(a, r=1):
    return V((r * sin(a), 0, r * cos(a)))


def plumb(a, r=1):
    return V((r * sin(a), r * cos(a), 0))


def crown(h, at, w, hgt, tone, facets=12, cap=True):
    p = V(at)
    pf = [
        (1, 0),
        (1.06, 0.11),
        (0.873, 0.176),
        (0.996, 0.334),
        (0.882, 0.493),
        (0.641, 0.669),
        (0.413, 0.743),
        (0.229, 0.837),
        (0.067, 1),
    ]
    h.turn(roof, p, [(w * a, hgt * b) for a, b in pf], tone, UP, n=facets * 2)
    for j in range(facets):
        v = radial(j * tau / facets)
        h.tube([p + v * a * w + Y * hgt * b for a, b in pf[1:]], 0.027 * w, white, fillet, n=6)
    for width, y in [(1.064, 0.119), (0.914, 0.214), (0.294, 0.803)]:
        h.pipe(p + Y * hgt * y, width * w, 0.034 * w, white, fillet, UP, n=facets * 2, k=6)
    if cap:
        h.rod(p + Y * hgt * 0.774, p + Y * hgt * 1.337, 0.109 * w, white, fillet, 0.011 * w, n=10)
        h.ball(p + Y * hgt * 1.108, (0.102 * w, 0.136 * w, 0.099 * w), white, "Corona")


def arcade(h, p, w, hgt, count, tone=royal, colour=pale, glaze="Light"):
    p = V(p)
    h.turn(
        marble,
        p,
        [
            (0.881 * w, 0),
            (w, 0.146 * hgt),
            (0.871 * w, 0.226 * hgt),
            (0.849 * w, 0.961 * hgt),
            (0.936 * w, hgt),
        ],
        colour,
        UP,
        n=count * 2,
    )
    h.turn(enamel, p, [(0.879 * w, 0.223 * hgt), (0.882 * w, 0.88 * hgt)], tone, UP, n=count * 2)
    for t, u in [(0.13, 0.997), (0.227, 0.936), (0.904, 0.919), (0.987, 1.041)]:
        h.pipe(p + Y * hgt * t, w * u, 0.043 * w, white, fillet, UP, n=count * 2, k=6)
    for j in range(count):
        a = j * tau / count
        v = radial(a)
        s = radial(a + pi / 2)
        q = p + v * w * 0.88
        rot = Q(Y, a)
        width = 1.584 * w * sin(pi / count)
        h.box(q + Y * hgt * 0.476, (width, 0.431 * hgt, 0.044), white, glaze, 0.013, rot)
        h.ball(q + Y * hgt * 0.679, (width * 0.493, 0.181 * hgt, 0.046), white, glaze, rot, 11, 7)
        h.rod(
            q + v * 0.041 + Y * hgt * 0.257, q + v * 0.041 + Y * hgt * 0.837, 0.016 * w, white, B, n=6
        )
        for y in [0.411, 0.627]:
            h.box(q + Y * hgt * y + v * 0.043, (width, 0.026 * w, 0.031 * w), white, B, 0.006, rot)
        q = p + radial(a + pi / count, w * 0.907)
        h.turn(
            marble,
            q,
            [
                (0.106 * w, 0.18 * hgt),
                (0.086 * w, 0.321 * hgt),
                (0.077 * w, 0.783 * hgt),
                (0.139 * w, 0.931 * hgt),
            ],
            colour,
            UP,
            n=8,
        )
        h.pipe(q + Y * hgt * 0.787, 0.096 * w, 0.019 * w, white, G, UP, n=9, k=5)
        q = p + radial(a, w * 0.954)
        h.tube(
            [
                q
                + s * width * 0.614 * cos(k * pi / 14)
                + Y * hgt * (0.629 + 0.236 * sin(pi * k / 14))
                for k in range(15)
            ],
            0.033 * w,
            white,
            fillet,
            n=5,
        )


def build():
    h = Model("Academy")
    palace = V(dims["dial"])
    base = V((palace.x, 2.921, -14.637))
    # The high tabernacle carries the ring above a lantern-lit undercroft.
    h.turn(
        marble,
        base,
        [
            (0.47, -2.216),
            (2.64, -1.764),
            (3.471, -0.439),
            (3.682, 0.31),
            (2.337, 1.461),
            (2.56, 8.677),
            (1.637, 10.163),
            (1.181, 12.31),
        ],
        lime,
        UP,
        n=17,
    )
    arcade(h, base + Y * 3.231, 3.476, 4.761, 16, peacock)
    arcade(h, base + Y * 8.136, 2.396, 2.161, 16, royal)
    h.turn(
        B,
        base + Y * 10.317,
        [(1.711, 0), (1.987, 0.71), (2.061, 1.023), (1.961, 1.346)],
        white,
        UP,
        n=20,
    )
    for d in [-1, 1]:
        foot = V((d * 8.976, 3.654, -14.393))
        h.turn(
            marble,
            foot,
            [
                (0.041, -2.641),
                (0.921, -1.326),
                (1.86, -0.177),
                (1.971, 0.553),
                (1.281, 2.413),
                (1.186, 8.347),
            ],
            lime,
            UP,
            n=10,
        )
        for i in range(7):
            q = foot + radial(i * tau / 7, 1.381)
            h.rod(q + Y * 0.33, q + Y * 7.971, 0.111, white, fillet, 0.053, n=8)
        arcade(h, foot + Y * 5.447, 1.819, 3.619, 10, peacock)
        crown(h, foot + Y * 9.237, 1.756, 3.397, royal)
        for i in range(4):
            q = foot + radial(i * pi * 0.5 + 0.37, 1.31)
            h.turn(marble, q, [(0.161, 1.478), (0.411, 3.198), (0.336, 6.121)], pale, UP, n=9)
            crown(h, q + Y * 6.191, 0.407, 1.319, coral, 8)
        for j in range(3):
            q = base + Y * (6.46 + j * 1.307)
            u = foot + Y * (6.71 + j * 1.113)
            h.tube(
                [
                    between(q, u, k / 24) - Y * (1.477 - j * 0.43) * sin(pi * k / 24)
                    for k in range(25)
                ],
                0.106,
                white,
                fillet,
                n=8,
            )
            lantern(h, between(q, u, 0.5) - Y * (1.643 - j * 0.43), 0.22)
    h.finish()
    h = Model("CrownPillars")
    for d in [-1, 1]:
        p = V((d * 13.473, 1.684, -14.516))
        for j in range(3):
            q = p + V((d * (j * 0.913 - 1.642), 0, -0.47 * j))
            bottom = 12.74 + j * 2.697 if d == 1 else 15.331 - j * 2.571
            h.turn(
                marble, q, [(0.32, 0), (1.113, 3.571), (0.943, 6.941), (0.739, bottom)], pale, UP, n=9
            )
            arcade(h, q + Y * (bottom - 2.691), 1.384, 2.471, 9, coral if d > 0 else royal)
            crown(h, q + Y * bottom, 1.316, 3.178 if j == 1 else 4.446, royal if d > 0 else peacock)
            for k in range(4):
                h.pipe(
                    q + Y * (bottom - 3.416 - k * 0.177), 1.171 - k * 0.073, 0.044, white, B, UP, n=16
                )
    h.finish()
