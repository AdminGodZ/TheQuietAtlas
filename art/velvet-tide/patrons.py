"""Two regulars. Elliptical body sections, layered coats and glass eyes."""

from math import tau, sin, cos, exp, sqrt
from random import Random
from mathutils import Vector as V, Quaternion as Q
from studio import Model, white, C, D, X, Y, Z, scale, tint, dims
from joinery import P, wine, claret, marine, star, scroll

F = "Fur"
jet = "Jet"
under = 0xF4D1A6
honey = 0xC58A56
cocoa = 0x693E2E
edge = 0x422520
rng = Random(609)


def mix(a, b, k):
    return tuple(u * (1 - k) + v * k for u, v in zip(tint(a), tint(b)))


def tuft(h, p, d, side, w, color):
    a = V(p)
    d = V(d)
    l = V(side).normalized() * w
    h.part(
        F,
        [a - l, a + l, a + d * 0.36 + l * 0.736, a + d * 0.57 - l * 0.624, a + d],
        [(0, 1, 2, 3), (3, 2, 4), (3, 2, 1, 0), (4, 2, 3)],
        color,
        colors=[0.716, 0.763, 0.891, 0.968, 1.123],
    )


def patch(h, site, shade, n, m, hairs):
    vs = []
    cs = []
    fs = []
    uv = []
    for j in range(m + 1):
        y = 2 * j / m - 1
        for i in range(n):
            a = i * tau / n
            vs.append(site(y, a))
            uv.append((i / n, j / m))
            cs.append(shade(y, a))
            if j:
                u = (j - 1) * n + i
                v = (j - 1) * n + (i + 1) % n
                fs.append((u, v, v + n, u + n))
    h.part(F, vs, fs, colors=cs, uv=uv, smooth=True)
    # Guard hairs follow the skin normals, then sweep down the flanks.
    for i in range(hairs):
        y = rng.uniform(-0.939, 0.923)
        a = rng.uniform(0, tau)
        p = site(y, a)
        u = (site(y, a + 0.008) - p).normalized()
        v = (site(y + 0.007, a) - p).normalized()
        norm = u.cross(v).normalized()
        grain = (v * -1.17 + norm * 0.722 + u * (0.495 * rng.random() - 0.245)).normalized()
        length = rng.uniform(0.014, 0.038)
        tuft(
            h,
            p - norm * 0.003,
            grain * length,
            u,
            rng.uniform(0.0024, 0.0058),
            scale(shade(y, a), rng.uniform(0.552, 1.19)),
        )


def belly(parent, name, kit):
    h = Model(name + "Torso", parent=parent)

    def surface(y, a):
        f = sqrt(max(0.0001, 1 - y * y)) * (0.942 - 0.288 * y)
        return V((f * sin(a) * 0.303, 0.526 + y * 0.485, 0.318 * f * cos(a) - 0.062 + 0.082 * y))

    def shade(y, a):
        bib = exp(-(((cos(a) - 1) * 6) ** 2)) * min(1, max(0, (y + 0.464) * 1.688))
        return mix(0x894D31 if kit else 0x77402A, 0xF1C492, bib)

    patch(h, surface, shade, 31, 23, 1123)
    for s in (-1, 1):
        h.ball(
            (s * 0.191, 0.239, -0.093), (0.133, 0.198, 0.204), 0x61362A, F, Q(X, -0.384), n=17, k=10
        )
    h.finish()
    feet = Model(name + "Feet", parent=parent)
    for sign in (-1, 1):
        feet.ball(
            (sign * 0.181, 0.074, 0.049),
            (0.108, 0.073, 0.207),
            edge,
            F,
            Q(Y, sign * 0.413),
            n=17,
            k=10,
        )
        for j in (-1, 0, 1):
            x = sign * (0.228 + 0.051 * j)
            p = V((x, 0.048, 0.256 - 0.021 * abs(j)))
            feet.ball(
                p, (0.034, 0.041, 0.071), 0x633222, F, Q(Y, sign * (0.361 + 0.174 * j)), n=10, k=6
            )
            feet.rod(p + Z * 0.044, p + Z * 0.082 - Y * 0.017, 0.014, honey, C, 0.003, n=5)
    feet.finish()


def muzzle(h, kit):
    for s in (-1, 1):
        h.ball(
            (s * 0.085, -0.056, 0.303),
            (0.131, 0.094, 0.089),
            0xFFE1BC if kit else 0xF1C18D,
            F,
            Q(Z, s * 0.094),
            n=21,
            k=13,
        )
        for k in range(3):
            a = s * (0.061 + k * 0.03)
            h.ball(
                (a, -0.065 - 0.012 * cos(3.14 * k), 0.392 - 0.004 * k),
                (0.007, 0.008, 0.005),
                0x5C3426,
                F,
                n=7,
                k=5,
            )
        for k in range(5):
            t = k / 4
            p = V((s * (0.114 + 0.031 * t), -0.073 + 0.04 * t, 0.384 - 0.02 * t))
            end = V((s * (0.36 + 0.057 * sin(3 * t)), 0.153 * t - 0.141, 0.391 - 0.104 * t))
            scroll(
                h,
                [p, p + V((0.106 * s, 0.007, 0)), end + V((-0.116 * s, 0.021, 0.003)), end],
                0.0028,
                0xFFDFAC,
                D,
                n=8,
                k=4,
            )
        for i in range(83):
            a = rng.uniform(-1.27, 1.24)
            p = V(
                (s * (0.118 + 0.086 * cos(a)), 0.069 * sin(a) - 0.052, 0.299 + 0.027 * rng.random())
            )
            tuft(h, p, V((s * 0.021, rng.uniform(-0.03, 0.004), 0.023)), Y, 0.003, under)
    # Soft triangular nose and lower lip.
    h.ball((0, -0.011, 0.387), (0.088, 0.056, 0.052), 0x301C1C, C, n=21, k=13)
    h.ball((0, -0.041, 0.396), (0.046, 0.034, 0.033), 0x2E1B1C, C, n=13, k=8)
    for s in (-1, 1):
        h.ball(
            (s * 0.045, -0.019, 0.431), (0.019, 0.012, 0.01), white, jet, Q(Z, 0.291 * s), n=9, k=6
        )
        scroll(
            h,
            [
                (0, -0.059, 0.392),
                (0, -0.123, 0.398),
                (0.067 * s, -0.136, 0.373),
                (0.097 * s, -0.105, 0.366),
            ],
            0.006,
            0x482520,
            F,
            n=7,
            k=5,
        )
    h.ball((-0.017, 0.015, 0.432), (0.024, 0.009, 0.006), 0xDDAA8C, C, n=8, k=5)


def eye(parent, s, name, kit):
    q = Q(Y, s * 0.356) @ Q(X, -0.191)
    h = Model(name + "Eye" + ("L" if s < 0 else "R"), (s * 0.154, 0.071, 0.274), q, parent)
    r = 0.064 if kit else 0.058
    h.ball((0, 0, 0), (1.047 * r, r, r), white, jet, n=20, k=14)
    h.pipe((0, 0, r * 0.643), r * 0.747, r * 0.078, 0x714021, F, n=22, k=5)
    h.ball((-0.27 * r, 0.361 * r, 0.899 * r), (r * 0.164, r * 0.16, 0.006), white, "Spark", n=9, k=6)
    h.ball((0.321 * r, 0.134 * r, 0.921 * r), (r * 0.061, r * 0.069, 0.004), white, "Spark", n=7, k=4)
    lid = Model(name + "Eyelid" + ("L" if s < 0 else "R"), parent=h.root)
    vs = []
    fs = []

    def at(u, v):
        return (r * 1.157 * sin(u), r * 1.132 * cos(u) * cos(v), r * 1.129 * cos(u) * sin(v))

    for j in range(10):
        theta = j * 1.788 / 9
        for i in range(17):
            vs.append(at((i / 16 - 0.5) * 3.093, theta))
            k = len(vs) - 1
            if j * i:
                fs.append((k - 18, k - 1, k, k - 17))
    lid.part(F, vs, fs, cocoa, smooth=True)
    lid.tube([at((j / 14 - 0.5) * 3.076, 1.788) for j in range(15)], 0.0045, edge, F, n=5)
    lid.finish()
    h.finish()


def head(parent, name, kit):
    h = Model(name + "Head", (0, 0.986, 0.043), parent=parent)

    def site(y, t):
        f = sqrt(max(0.00001, 1 - y * y))
        return V((0.351 * sin(t) * f * (1 - 0.112 * y), 0.296 * y, 0.317 * cos(t) * f - 0.011 * y))

    def color(y, t):
        warm = min(1, max(0, 1 - (y + 0.078 + 0.266 * (1 - cos(t)) - 0.119 * cos(4 * t)) / 0.239))
        sun = max(0, 0.5 + y) * 0.261
        base = mix(0x875335 if kit else 0x6E3E29, honey, sun)
        mask = exp(-(((y - 0.227) * 4.76) ** 2) - ((abs(sin(t)) - 0.428) * 5.21) ** 2) * max(
            0, cos(t)
        )
        return mix(mix(base, edge, mask), 0xEBC296, warm)

    patch(h, site, color, 44, 29, 1073)
    muzzle(h, kit)
    for s in (-1, 1):
        q = Q(Y, 0.657 * s) @ Q(Z, -0.377 * s)
        h.ball((s * 0.294, 0.105, -0.029), (0.091, 0.099, 0.064), edge, F, q, n=14, k=10)
        h.ball((s * 0.317, 0.106, 0.006), (0.066, 0.076, 0.044), honey, F, q, n=14, k=10)
        h.ball((s * 0.32, 0.11, 0.023), (0.051, 0.056, 0.039), 0x5B2724, F, q, n=12, k=9)
        scroll(
            h,
            [
                (s * 0.108, 0.133, 0.268),
                (s * 0.14, 0.191, 0.257),
                (s * 0.187, 0.157, 0.219),
                (s * 0.232, 0.139, 0.183),
            ],
            0.012,
            0xC48652,
            F,
            n=8,
            k=5,
        )
        eye(h.root, s, name, kit)
    h.finish()


def birdwatcher(name, index):
    spec = dims["animals"][index]
    # Pose is adjusted per animal in Three. Linked subparts have their own
    # local joint centres so a blink never scales the eyeball or its glint.
    root = Model(name, spec["at"], Q(Y, spec["yaw"]))
    kit = index == 1
    belly(root.root, name, kit)
    head(root.root, name, kit)
    hands = Model(name + "Paws", (0, 0.698, 0.033), parent=root.root)
    for s in (-1, 1):
        p = [
            (0.198 * s, 0, -0.046),
            (0.217 * s, -0.081, 0.058),
            (0.21 * s, -0.141, 0.134),
            (0.173 * s, -0.208, 0.219),
            (0.101 * s, -0.203, 0.284),
        ]
        hands.tube(p, [0.078, 0.09, 0.088, 0.071, 0.059], cocoa, F, 10)
        for j in (-1, 0, 1):
            hands.ball(
                (0.098 * s, -0.209 + 0.033 * j, 0.287),
                (0.049, 0.022, 0.051),
                edge,
                F,
                Q(Y, s * 0.212),
                n=9,
                k=5,
            )
    if not kit:
        ticket = Model("OperaTicket", (0, -0.197, 0.271), Q(X, -0.208) @ Q(Z, 0.109), hands.root)
        ticket.box((0, 0, 0), (0.268, 0.317, 0.018), 0xF1C179, D, 0.006)
        for s in (-1, 1):
            ticket.box((0, s * 0.125, 0.012), (0.231, 0.016, 0.005), claret, P, 0.001)
        star(ticket, (0, 0.027, 0.019), 0.085, wine, P, n=8, depth=0.003)
        for k in range(4):
            ticket.box(
                (0, -0.096 + 0.011 * k, 0.012),
                (0.173 - 0.023 * abs(k - 2), 0.004, 0.006),
                marine,
                C,
                0.001,
            )
        ticket.finish()
        hands.tube(
            [
                (
                    0.237 * cos(tau * i / 28),
                    0.014 + 0.011 * sin(3 * tau * i / 28),
                    0.192 * sin(tau * i / 28),
                )
                for i in range(29)
            ],
            0.039,
            0x973625,
            D,
            n=7,
        )
    else:
        hands.ball((0, -0.182, 0.242), (0.081, 0.11, 0.075), 0xE99731, F, n=11, k=6)
        hands.ball((0, -0.081, 0.242), (0.083, 0.053, 0.083), edge, F, n=10, k=6)
        hands.rod((0, -0.06, 0.242), (0.034, 0.003, 0.249), 0.014, edge, F, 0.004, n=6)
    hands.finish()
    tail = Model(name + "Tail", (0, 0.237, -0.206), parent=root.root)
    tail.tube(
        [
            (0, 0, 0),
            (-0.021, -0.083, -0.193),
            (-0.052, -0.119, -0.458),
            (-0.157, -0.144, -0.673),
            (-0.288, -0.166, -0.796),
            (-0.432, -0.186, -0.897),
            (-0.49, -0.217, -0.942),
        ],
        [0.126, 0.139, 0.109, 0.093, 0.065, 0.042, 0.015],
        cocoa,
        F,
        n=12,
    )
    tail.finish()


def build():
    birdwatcher("Otter", 0)
    birdwatcher("Kit", 1)
