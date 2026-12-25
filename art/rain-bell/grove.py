"""Victoria pads, fan veins, silk cords and a floating evening lotus."""

from math import cos, sin, tau, pi
from random import Random
from studio import V, Y, UP, Model, white, G, B, tint, between, scale, dims
from ornament import leaf

r = Random(421)


def side(a):
    return V((sin(a), 0, cos(a)))


def pad(h, w, ink):
    def pos(a, u, b=0):
        edge = w * (1 + 0.024 * sin(a * 15) + 0.018 * sin(a * 7))
        return side(a) * u * edge + Y * (
            -dims["pearl"]
            - 0.003
            + b
            + 0.106 * max(0, 1 - 7.91 * (1 - u)) ** 2 * (0.717 + 0.226 * sin(7 * a))
        )

    vs = []
    fs = []
    col = []
    uv = []
    n = 108
    m = 14
    for j in range(m + 1):
        u = 0.001 + 0.999 * j / m
        for i in range(n):
            a = i * tau / n
            p = pos(a, u)
            vs.append(p)
            uv.append((0.5 + p.x / (2.16 * w), 0.5 + p.z / (2.16 * w)))
            color = between(tint(0x005C40), tint(ink), 0.021 + 0.69 * u**0.821)
            col.append(scale(color, 0.769 + 0.071 * sin(17 * a) + 0.113 * cos(36 * a)))
            if j:
                k = j * n + i
                l = j * n + (i + 1) % n
                fs.append((k - n, k, l, l - n))
    h.part("Cuticle", vs, fs, uv=uv, colors=col, smooth=True)
    for i in range(18):
        a = tau * i / 18
        path = [
            pos(a + 0.077 * sin(j / 12 * pi), j / 12, -0.129 * (1 - j / 12) - 0.061)
            for j in range(13)
        ]
        h.tube(path, [0.051 - 0.031 * j / 12 for j in range(13)], 0x983241, "Cuticle", 6)
        h.tube(
            [
                pos(a + 0.067 * sin(j / 12 * pi), j / 12, 0.021 if not i else 0.001)
                for j in range(2, 13)
            ],
            0.051 if not i else 0.013,
            white if not i else 0xC1F347,
            "Pollen" if not i else "Cuticle",
            6,
        )
        for sign in [-1, 1]:
            for j in range(4, 10, 2):
                h.tube(
                    [
                        pos(
                            a + 0.067 * sin((j + k * 0.38) / 12 * pi) + sign * 0.041 * k,
                            (j + k * 0.38) / 12,
                            0.003,
                        )
                        for k in range(5)
                    ],
                    0.006,
                    0x84C44B,
                    "Cuticle",
                    4,
                )
    h.tube([pos(i * tau / n, 1) for i in range(n + 1)], 0.037, white, G, 6)
    h.tube([pos(i * tau / n, 0.996, -0.087) for i in range(n + 1)], 0.076, 0xBA3931, "Cuticle", 6)
    h.pipe((0, -0.184, 0), 0.358, 0.019, white, G, UP, n=32)
    for d in [-1, 1]:
        h.tube(
            [pos(0.228 * d * (1 - j / 8), 0.542 + 0.392 * j / 8, 0.025) for j in range(9)],
            0.042,
            white,
            "Pollen",
            7,
        )
    for j in range(32):
        a = r.uniform(0.276, tau - 0.276)
        p = pos(a, r.uniform(0.463, 0.924), 0.012)
        w0 = r.uniform(0.011, 0.058)
        h.ball(p, (w0, w0 * 0.61, w0), white, "Dew", n=7, k=4)
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.071, -0.609),
            (0.081, -0.536),
            (0.308, -0.457),
            (0.481, -0.397),
            (0.557, -0.331),
            (0.269, -0.248),
        ],
        white,
        UP,
        25,
    )
    h.pipe((0, -0.414, 0), 0.471, 0.024, white, G, UP)
    for i in range(10):
        h.ball(side(i * tau / 10) * 0.478 - Y * 0.37, (0.068, 0.047, 0.063), white, "Nectar")
    h.finish()


def lotus(h, p, size=1):
    for j in range(3):
        n = 8 + j
        for i in range(n):
            a = i * tau / n + 1.376 * j
            t = side(a)
            u = side(a + pi * 0.5)
            vs = []
            fs = []
            cols = []
            for k in range(10):
                f = k / 9
                for l in range(7):
                    s = (l - 3) / 3
                    w = 0.029 + 0.28 * sin(pi * f) ** 0.643
                    b = p + size * (
                        t * (0.47 + j * 0.14 + (0.329 + j * 0.207) * f + w * 0.211 * (1 - s * s))
                        + u * s * w
                        + (f * (0.968 - 0.348 * j) + 0.231 * sin(f * pi)) * Y
                    )
                    vs.append(b)
                    cols.append(
                        between(
                            tint(0xD72A5F),
                            tint(0xFFFFAF),
                            min(1, 0.163 + 0.771 * f + 0.18 * (1 - s * s) - j * 0.071),
                        )
                    )
                    if k and l:
                        q = len(vs) - 1
                        fs.append((q - 8, q - 7, q, q - 1))
            h.part("Cattleya", vs, fs, colors=cols, smooth=True)


def build():
    for i, d in enumerate(dims["leaves"]):
        pad(Model("Frond" + str(i)), d["edge"], d["ink"])
    h = Model("Stems")
    for i, leaflet in enumerate(dims["leaves"]):
        p = V(leaflet["at"])
        s = side(i * 2.116 + 0.721)
        top = p - Y * 0.727
        base = V((p.x, -0.27, p.z)) + s * 0.694
        path = [
            between(top, base, j / 24) + s * 0.47 * sin(5.79 * j / 24) * sin(pi * j / 24)
            for j in range(25)
        ]
        h.tube(path, [0.141 + 0.147 * (k / 24) ** 2 for k in range(25)], 0x447724, "Cuticle", 13)
        for d in [-1, 1]:
            h.tube(
                [
                    node + side(d * pi / 2 + k * 0.292) * (0.14 + 0.14 * (k / 24) ** 2)
                    for k, node in enumerate(path)
                ],
                0.037,
                0x99AC23,
                "Cuticle",
                6,
            )
        h.turn(
            B,
            p,
            [(0.166, -1.156), (0.294, -0.974), (0.369, -0.86), (0.213, -0.766), (0.157, -0.674)],
            white,
            UP,
            25,
        )
        for j in range(5):
            a = tau * j / 5
            h.ball(p + side(a) * 0.309 - Y * 0.916, (0.107, 0.107, 0.107), white, G, UP, n=10, k=5)
            leaf(
                h,
                path[10] + Y * 0.027 * j,
                side(a) + Y * 0.164,
                r.uniform(0.53, 1.1),
                0.233,
                0x559637,
            )
        h.pipe(p - Y * 0.937, 0.303, 0.043, white, G, UP)
    # Each stem hands its twist to two others. The colour tells whether the vine
    # is crossed on the way.
    ends = [V(d["at"]) - Y * 0.913 for d in dims["leaves"]]
    for d in dims["vines"]:
        z, q, sense = ends[d["from"]], ends[d["to"]], d["sense"]
        across = (q - z).cross(Y)
        across = across.normalized() * -d["bow"]
        sag = d["sag"]
        # A steep vine hangs free of the lower leaf before it starts to climb.
        long = abs(z.y - q.y) > 2

        def slack(t):
            u = between(z, q, t)
            if long:
                u.y = z.y + (q.y - z.y) * t * t * (3 - 2 * t)
            return u + (across - Y * sag) * sin(pi * t)

        vine = [slack(j / 42) for j in range(43)]
        h.tube(vine, 0.064, 0x507029 if sense < 0 else 0xC04731, "Cuticle", 8)
        for j in range(4, 41, 2):
            leaf(
                h,
                vine[j],
                V((0.527 * sin(j * 3.4), -0.712, cos(j * 1.77))),
                r.uniform(0.167, 0.516),
                0.114,
                r.choice([0x58A735, 0xA8B31A] if sense < 0 else [0xD9652B, 0xE8A02E]),
            )
            if j % 4 == 0:
                h.ball(vine[j], (0.105, 0.092, 0.102), white, B, n=8, k=5)
    h.finish()
    h = Model("Pool")
    p = V(dims["cup"]) - Y * dims["pearl"]
    h.turn(
        "Enamel",
        p,
        [
            (0.107, -0.97),
            (0.531, -0.713),
            (0.857, -0.435),
            (1.03, 0.01),
            (0.931, 0.019),
            (0.747, -0.029),
            (0.364, -0.036),
        ],
        0x207364,
        UP,
        n=38,
    )
    for w, y in [(0.957, 0.022), (0.657, -0.14), (0.384, -0.738)]:
        h.pipe(p + Y * y, w, 0.031, white, G, UP)
    lotus(h, p - Y * 0.547, 1.19)
    for j in range(8):
        a = j * tau / 8
        h.ball(p + side(a) * 0.798 + Y * 0.097, (0.073, 0.154, 0.082), white, "Pollen")
    h.finish()
    h = Model("Bowl")
    h.rod(p - Y * 0.026, p - Y * 0.004, 0.713, white, "Nectar", n=48)
    for i in range(18):
        h.ball(p + side(i * tau / 18) * 0.628, (0.033, 0.024, 0.033), white, "Dew")
    h.finish()
