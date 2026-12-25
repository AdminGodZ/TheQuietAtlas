"""Three garlands that tie the nests together, the gilded hoop and the royal egg."""

from math import cos, pi, sin, sqrt, tau
from random import Random

from jeweller import crystal, cut, edge, gold, opal, pale, sun, velvet
from ornament import leaf
from studio import Model, Q, V, X, Y, Z, UP, dims, white

r = Random(4127)
moss = [0x2E7D63, 0x3C9A6E, 0x57B27A, 0x1F6B5B]


def flyway(ring):
    """The same closed curve that the flock follows in the game."""
    pts = [V(dims["nests"][i]) for i in ring]
    n = len(pts)
    heading = [
        (
            (pts[i] - pts[i - 1]).normalized() + (pts[(i + 1) % n] - pts[i]).normalized()
        ).normalized()
        for i in range(n)
    ]

    def at(j, t):
        a, b = pts[j], pts[(j + 1) % n]
        k = (b - a).length
        s = 1 - t
        return (
            a * ((1 + 2 * t) * s * s)
            + heading[j] * (k * t * s * s)
            + b * (t * t * (3 - 2 * t))
            - heading[(j + 1) % n] * (k * t * t * s)
        )

    return at


def spans(ring, pace):
    """Evenly spaced points between the lips of two neighbouring cups."""
    at = flyway(ring)
    for j in range(len(ring)):
        a, b = V(dims["nests"][ring[j]]), V(dims["nests"][ring[(j + 1) % len(ring)]])
        fine = []
        for i in range(97):
            t = i / 96
            p = at(j, t)
            p = p - Y * (0.131 + 0.093 * sin(pi * t))
            low = a if a.y < b.y else b
            rim = [V((p.x - q.x, 0, p.z - q.z)).length for q in (low, a, b)]
            if min(rim) < 0.997:
                continue
            # A steep garland leaves room for the tail of the bird below it.
            over = p.y - (low.y - 0.151 + 0.83 * (rim[0] - 0.997))
            p.y -= 0.5 * (over + sqrt(over * over + 0.02))
            fine.append(p)
        length = [0]
        for p, q in zip(fine, fine[1:]):
            length.append(length[-1] + (q - p).length)
        count = max(3, round(length[-1] / pace))
        path, k = [], 0
        for i in range(count + 1):
            want = length[-1] * i / count
            while k < len(fine) - 2 and length[k + 1] < want:
                k += 1
            f = (want - length[k]) / max(1e-6, length[k + 1] - length[k])
            path.append(fine[k].lerp(fine[k + 1], f))
        yield path


def across(path, i):
    d = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
    side = d.cross(Y).normalized()
    return d, side, side.cross(d)


def braid(h, ring):
    # Two bright cords wound round each other, with a tassel of sun at the joints.
    for path in spans(ring, 0.177):
        for s in range(2):
            cord = []
            for i, p in enumerate(path):
                _, x, y = across(path, i)
                a = i * 0.83 + s * pi
                cord.append(p + 0.107 * (x * cos(a) + y * sin(a)))
            h.tube(cord, 0.092, white if s else 0xFFE2A8, gold, 5)
        for i in (0, len(path) - 1):
            h.ball(path[i], (0.187, 0.187, 0.187), white, gold, n=8, k=5)


def pearls(h, ring):
    for path in spans(ring, 0.313):
        h.tube(path, 0.037, white, edge, 4)
        for i, p in enumerate(path):
            big = i % 3 == 1
            w = 0.189 if big else 0.137
            h.ball(p, (w, w, w), 0xFFF6F2 if big else 0xE3E4FF, velvet, n=7, k=5)


def laurel(h, ring):
    for path in spans(ring, 0.233):
        h.tube(path, 0.071, 0x2D5B4C, velvet, 5)
        for i in range(1, len(path) - 1):
            d, x, y = across(path, i)
            for s in (-1, 1):
                turn = 0.42 * sin(i * 2.17 + s)
                leaf(
                    h,
                    path[i],
                    d * 0.74 + x * s * 0.81 + y * (0.31 + turn),
                    r.uniform(0.39, 0.51),
                    0.128,
                    r.choice(moss),
                    curl=0.21,
                )


def garlands():
    h = Model("Garland")
    for weave, ring in zip((braid, pearls, laurel), dims["wreaths"]):
        weave(h, ring)
    h.finish()


def hoop():
    h = Model("Hoop", dims["gate"], Q(Y, dims["gateTurn"]) @ Q(X, dims["gateLean"]))
    w = dims["gateWidth"]
    h.pipe((0, 0, 0), w, 0.128, white, gold, n=52, k=9)
    h.pipe((0, 0, 0.097), w - 0.081, 0.031, white, edge, n=48, k=5)
    h.pipe((0, 0, -0.097), w - 0.081, 0.031, white, edge, n=48, k=5)
    for i in range(16):
        q = Q(Z, tau * (i + 0.5) / 16)
        far = 0.637 if i % 2 else 0.371
        # Tongues of cast gold, bent by the draught of a passing wing.
        tongue = [(0, 0), (0.21, 0.066), (0.43, 0.081), (0.66, 0.023), (0.84, -0.037), (1, 0.027)]
        h.tube(
            [q @ V((w + far * x, far * y, 0)) for x, y in tongue],
            [0.077, 0.121, 0.113, 0.071, 0.034, 0.006],
            white,
            gold,
            7,
        )
        q = Q(Z, tau * i / 16)
        for s in (-1, 1):
            cut(
                h,
                q @ V((w, 0, 0.113 * s)),
                q @ (Q() if s > 0 else Q(X, pi)),
                (0.137, 0.088, 0.081),
                [0xFFFFFF, 0xF3E9DA, 0xFFF1D6],
                "Shine",
                6,
            )
    h.finish()
    # The stem leans away behind the hoop and is rooted in the rock.
    h = Model("Hoopstand")
    q = Q(Y, dims["gateTurn"]) @ Q(X, dims["gateLean"])
    c = V(dims["gate"])
    foot = c + q @ V((0, -w - 0.03, 0))
    back = q @ Z
    ground = V((foot.x - back.x * 0.46, 0.413, foot.z - back.z * 0.46))
    path = [
        foot,
        foot - Y * 0.51 - back * 0.13,
        foot.lerp(ground, 0.57) - back * 0.21,
        ground,
    ]
    h.tube(path, [0.067, 0.087, 0.104, 0.167], white, gold, 8)
    h.ball(foot - Y * 0.06, (0.161, 0.161, 0.161), white, gold, n=10, k=6)
    h.turn(
        opal,
        ground - Y * 0.317,
        [(0.71, 0), (0.647, 0.214), (0.387, 0.337), (0.211, 0.516)],
        pale,
        UP,
        12,
        smooth=False,
    )
    h.pipe(ground - Y * 0.06, 0.463, 0.049, white, gold, UP, 16, k=6)
    h.finish()


def shell(t):
    """Radius and height of the egg from pole to pole."""
    a = pi * t
    return 0.697 * sin(a) * (1 + 0.127 * cos(a)), 0.931 - 0.931 * cos(a)


def egg():
    # The crack is already there. It only opens for a full flock.
    seam = [0.567 + (0.047 if i % 2 else -0.043) for i in range(24)]
    for name, top in (("EggCup", False), ("EggCap", True)):
        h = Model(name)
        n = 24
        rows = 7
        vs, fs, tones = [], [], []
        for i in range(n):
            for j in range(rows + 1):
                u = j / rows
                t = seam[i] + (0.985 - seam[i]) * u if top else 0.043 + (seam[i] - 0.043) * u
                w, y = shell(t)
                a = tau * i / n
                vs.append((w * sin(a), y, w * cos(a)))
                tones.append((0.93, 0.965, 1) if (i // 2 + j) % 2 else (0.71, 0.8, 0.97))
                if j:
                    k = i * (rows + 1) + j
                    l = (i + 1) % n * (rows + 1) + j
                    fs.extend([(k - 1, l - 1, l), (k - 1, l, k)])
        pole = [i * (rows + 1) + (rows if top else 0) for i in range(n)]
        fs.append(tuple(pole if top else reversed(pole)))
        # A shallow floor closes each half where it breaks open.
        lip = [i * (rows + 1) + (0 if top else rows) for i in range(n)]
        w, y = shell(0.567)
        vs.append((0, y + (0.17 if top else -0.17), 0))
        tones.append((1, 0.83, 0.52))
        for i in range(n):
            a, b = lip[i], lip[(i + 1) % n]
            fs.append((len(vs) - 1, b, a) if top else (len(vs) - 1, a, b))
        h.part(crystal, vs, fs, colors=tones)
        path = []
        for i in range(n + 1):
            w, y = shell(seam[i % n])
            path.append(V((w * 1.012 * sin(tau * i / n), y, w * 1.012 * cos(tau * i / n))))
        h.tube(path, 0.027, white, gold, 5)
        for i in range(6):
            a = tau * (i + 0.25) / 6
            line = []
            for j in range(8):
                t = (0.62 + 0.347 * j / 7) if top else (0.06 + 0.447 * j / 7)
                w, y = shell(t)
                b = a + 0.17 * sin(j * 0.9)
                line.append(V((w * 1.014 * sin(b), y, w * 1.014 * cos(b))))
            h.tube(line, [0.011 + 0.016 * sin(pi * (j + 0.4) / 8) for j in range(8)], white, gold, 5)
            t = 0.727 if top else 0.361
            w, y = shell(t)
            b = a + tau / 12
            q = Q(Y, b) @ Q(X, -0.51 if top else 0.31)
            cut(
                h,
                V((w * sin(b), y, w * cos(b))),
                q,
                (0.101, 0.147, 0.087),
                [0xFFFFFF, 0xFFF3DC],
                "Shine",
                8,
            )
        if top:
            w, y = shell(0.985)
            h.ball((0, y + 0.041, 0), (0.079, 0.121, 0.079), white, sun, n=8, k=6)
            h.pipe((0, y - 0.021, 0), 0.107, 0.024, white, gold, UP, 14, k=5)
        h.finish()


def build():
    garlands()
    hoop()
    egg()
