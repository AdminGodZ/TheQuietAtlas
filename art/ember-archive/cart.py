"""The cliff tramway carries ingots between the cutting room and the kiln."""

from math import tau
from random import Random
from studio import Model, Y, Z, Q, V, white, UP, TIM, B, G, I, D, C, polar, dims
from dragon import E, verdigris, deep, red, ink
from ornament import lantern

r = Random(775)


def track():
    s = dims["lift"]
    q = Q(Z, s["angle"])
    face = s["face"]
    h = Model("Tracks")
    d = s["span"]
    p = V(s["at"])

    def at(x, y, z):
        return p + q @ V((x, y, z))

    # Rails sit above individual cross ties on timber bents.
    for sign in [-1, 1]:
        z = sign * s["half"]
        h.beam(
            at(-1.417, -0.081 - s["radius"], z),
            at(d + 1.567, -0.081 - s["radius"], z),
            0.086,
            0.061,
            white,
            I,
        )
        for y in [-0.029, -0.148]:
            h.beam(
                at(-1.426, y - s["radius"], z),
                at(d + 1.586, y - s["radius"], z),
                0.047,
                0.151,
                white,
                B,
            )
        h.beam(at(-1.466, -0.597, z), at(d + 2.694, -0.597, z), 0.197, 0.223, 0.673, TIM, 0.023)
    for j in range(34):
        x = -1.371 + 0.254 * j
        h.box(at(x, -0.447, 0), (0.219, 0.106, 1.996), r.uniform(0.681, 1.076), TIM, 0.009, q)
        for sign in [-1, 1]:
            z = sign * 0.831
            h.bolt(at(x, -0.396, z), 0.023, B, UP)
    for i in range(8):
        x = -1.257 + 1.146 * i
        a = at(x, -0.644, 0.636)
        for sign in [-1, 1]:
            p0 = a.copy()
            p0.z = p.z + sign * 0.667
            h.rod((p0.x, -0.651, p0.z), p0, 0.106, 0.673, TIM, 0.127, n=11)
            h.pipe(p0 - Y * 0.134, 0.136, 0.027, white, B, UP, n=13)
            if i < 7:
                h.beam(
                    p0 + V((0, -p0.y - 0.246, 0)),
                    at(x + 1.146, -0.632, 0.667 * sign),
                    0.083,
                    0.077,
                    0.516,
                    TIM,
                )
        if i in (0, 3, 5, 7):
            h.rod(at(x, -0.446, -0.951 * face), at(x, 0.321, -0.951 * face), 0.053, white, B, n=11)
            lantern(h, at(x, 0.616, -0.951 * face), 0.217, "Fire")
    for sign in [-1, 1]:
        x = -1.363 if sign < 0 else d + 1.379
        for z in [-0.547, 0.547]:
            h.box(at(x, 0.133, z), (0.161, 1.033, 0.24), 0.612, TIM, 0.02, q)
            h.box(at(x - sign * 0.087, 0.213, z), (0.164, 0.296, 0.276), white, B, 0.014, q)
            h.box(at(x - sign * 0.146, 0.239, z), (0.081, 0.19, 0.226), ink, C, 0.008, q)
        h.box(at(x, 0.623, 0), (0.188, 0.167, 1.338), 0.781, TIM, 0.017, q)
    x = s["drive"]
    for sign in [-1, 1]:
        h.box(at(x, -0.094, 0.657 * sign), (0.697, 0.573, 0.136), verdigris, E, 0.037, q)
        h.rod(at(x, 0.111, 0.566 * sign), at(x, 0.111, 0.834 * sign), 0.091, white, I)
    h.finish()
    h = Model("Winch", at(x, 0.111, 0))
    h.rod((0, 0, -0.47), (0, 0, 0.47), s["drum"], 0.684, TIM, n=28)
    for j in range(18):
        h.pipe((0, 0, -0.401 + 0.047 * j), 0.297, 0.024, 0xB46933, D, n=21, k=5)
    for sign in [-1, 1]:
        h.rod((0, 0, 0.448 * sign), (0, 0, 0.524 * sign), 0.374, white, B, n=22)
    h.pipe((0, 0, 0.926 * face), 0.439, 0.046, red, E, n=31)
    for j in range(6):
        a = tau * j / 6
        h.rod((0, 0, 0.926 * face), polar(0.413, a, 0.926 * face), 0.037, white, B, n=7)
    h.rod((0, 0, 0.843 * face), (0, 0, 1.087 * face), 0.114, white, G, n=12)
    h.rod((0.366, 0, 0.927 * face), (0.366, 0, 1.19 * face), 0.034, white, B, n=9)
    h.ball((0.366, 0, 1.121 * face), (0.076, 0.073, 0.139), deep, C)
    h.finish()


def cart():
    s = dims["lift"]
    h = Model("Cart")
    h.box((0, 0.311, 0), (2.192, 0.103, 1.314), 0.714, TIM, 0.021)
    for d in [-1, 1]:
        x = s["axle"] * d
        h.rod((x, 0, -0.729), (x, 0, 0.729), 0.049, white, I, n=11)
        for z in [-0.316, 0.316]:
            h.box((x, 0.132, z), (0.236, 0.318, 0.16), white, B, 0.027)
    for y, w, z, k, c, m in [
        (0.329, 2.076, 1.122, 0.088, white, B),
        (0.481, 1.917, 1.019, 0.293, verdigris, E),
        (0.642, 2.046, 1.156, 0.187, deep, E),
        (0.761, 2.087, 1.239, 0.081, white, G),
    ]:
        for d in [-1, 1]:
            h.box((0, y, z * 0.5 * d), (w, k, 0.079), c, m, 0.014)
            h.box((d * (w - 0.081) * 0.5, y, 0), (0.077, k, z), c, m, 0.014)
    for d in [-1, 1]:
        for i in range(5):
            x = (i - 2) * 0.479
            h.beam((x, 0.342, 0.596 * d), (x, 0.799, 0.664 * d), 0.047, 0.069, white, B)
            h.ball((x, 0.696, 0.673 * d), (0.041, 0.041, 0.029), white, G, n=8, k=4)
        h.rod((0, 0.543, 0.574 * d), (0, 0.543, 0.693 * d), 0.197, white, B, n=21)
        h.pipe((0, 0.543, 0.696 * d), 0.181, 0.023, white, G, n=19)
        h.ball((0, 0.543, 0.691 * d), (0.149, 0.146, 0.043), white, "Fire")
    h.box((1.019, 0.061, 0), (0.077, 0.457, 0.143), white, B, 0.016)
    h.ball((1.028, -0.191, 0), (0.073, 0.069, 0.069), white, G, n=11, k=5)
    for j in range(23):
        x = r.uniform(-0.764, 0.766)
        z = r.uniform(-0.349, 0.348)
        w = r.uniform(0.117, 0.246)
        m = r.choice(["Opal", "Violet", "Ruby", "Fire"])
        h.turn(
            m,
            (x, 0.527, z),
            [
                (w * 0.77, 0),
                (w, 0.186),
                (w, 0.271 + 0.193 * r.random()),
                (0.014, r.uniform(0.471, 0.931)),
            ],
            white,
            Q(Z, r.uniform(-0.291, 0.285)) @ UP,
            n=6,
            smooth=False,
        )
    h.finish()
    h = Model("Wheel")
    w = s["radius"]
    h.ring((0, 0, 0), w, 0.166, 0.127, white, I, n=24, lip=0.006)
    h.ring((0, 0, 0), 0.098, 0.059, 0.213, white, B, n=18)
    for i in range(8):
        a = i * tau / 8
        h.rod(polar(0.078, a), polar(0.194, a), 0.018, white, G, n=7)
    h.pipe((0, 0, 0.057), 0.204, 0.012, white, B, n=23)
    h.finish()


def build():
    track()
    cart()
