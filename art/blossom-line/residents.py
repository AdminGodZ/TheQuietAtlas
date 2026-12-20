"""Two red panda poses with separate eyelids, paws, ears and ringed tails."""

from math import sin, cos, tau, pi, exp
from random import Random
from studio import Model, V, Q, Y, Z, UP, scale, B, G, C, white
from coach import E, green, red, petal

F = "Fur"
rust = 0xC04A1C
tawny = 0xF07426
cream = 0xFFEDCE
umber = 0x421E1C
dark = 0x271719
rng = Random(33641)


def mix(a, b, t):
    s = max(0, min(1, t))
    return tuple(i + (j - i) * s for i, j in zip(scale(a, 1), scale(b, 1)))


def fur(h, vs, fs, col, count, length):
    h.part(F, vs, fs, colors=col, smooth=True)
    pts = []
    face = []
    tint = []
    for _ in range(count):
        f = rng.choice(fs)
        if len(f) != 4:
            continue
        a, b, c, d = f
        u, v = rng.random(), rng.random()
        n = (vs[b] - vs[a]).cross(vs[d] - vs[a]).normalized()
        if n.length < 0.95:
            continue
        p = vs[a].lerp(vs[b], u).lerp(vs[d].lerp(vs[c], u), v)
        stroke = V((rng.uniform(-0.35, 0.35), -0.821, -0.361))
        flow = (stroke - n * n.dot(stroke)).normalized()
        w = flow.cross(n).normalized()
        s = rng.uniform(0.54, 1.273) * length
        root = p - n * 0.003
        tip = p + flow * s + n * s * rng.uniform(0.214, 0.724)
        j = len(pts)
        pts.extend([root - w * s * 0.154, root + w * s * 0.154, tip])
        dye = mix(mix(col[a], col[b], u), mix(col[d], col[c], u), v)
        tint.extend([scale(dye, 0.816), scale(dye, 0.638), scale(dye, rng.uniform(0.661, 1.644))])
        face.append((j, j + 1, j + 2))
    h.part(F, pts, face, colors=tint)


def coat(h, at, size, style, count=1000, n=25, k=17, length=0.022):
    vs = []
    fs = []
    col = []
    for j in range(k + 1):
        a = pi * (j / k - 0.5)
        for i in range(n):
            b = i * tau / n
            x = cos(a) * sin(b)
            y = sin(a)
            z = cos(a) * cos(b)
            base = style
            if style == "mask":
                # The cheek crescents taper into dark tear marks. Colour is
                # applied to the same skin that the guard hairs are rooted in.
                q = abs(x)
                shade = 0.73 + 0.26 * z + 0.09 * y
                base = mix(rust, tawny, 0.161 + 0.71 * y)
                light = max(
                    exp(-((q - 0.478) ** 2 / 0.047 + (y - 0.319) ** 2 / 0.024)),
                    exp(-((q - 0.673) ** 2 / 0.141 + (y + 0.243) ** 2 / 0.127)),
                )
                base = mix(base, cream, (light - 0.204) * 3.873 * max(0, z + 0.136))
                bridge = exp(-((x) ** 2 / 0.037 + (y + 0.241) ** 2 / 0.186))
                base = mix(base, cream, min(1, bridge * 3.44) * max(0.0, z))
                eye = q - 0.468 + 0.318 * min(y, 0)
                tear = exp(-(eye * eye / 0.021 + (y + 0.138) ** 2 / 0.163))
                base = mix(base, umber, tear * 1.673 * max(0, z + 0.161))
                base = scale(base, shade)
                x *= 1 + 0.134 * exp(-((y + 0.221) ** 2) / 0.198)
                z += 0.069 * bridge
            if style == "mantle":
                base = mix(0xAC3F1E, 0xDD6520, 0.512 + 0.489 * y + 0.06 * sin(x * 12))
                base = mix(base, dark, max(0, -y + 0.237 * z) * 1.391)
            vs.append(V(at) + V((x * size[0], y * size[1], z * size[2])))
            col.append(scale(base, rng.uniform(0.808, 1.108)))
            if j:
                a0 = (j - 1) * n + i
                b0 = (j - 1) * n + (i + 1) % n
                if j == 1:
                    fs.append((a0, b0 + n, a0 + n))
                elif j == k:
                    fs.append((a0, b0, b0 + n))
                else:
                    fs.append((a0, b0, b0 + n, a0 + n))
    fur(h, vs, fs, col, count, length)


def face():
    h = Model("PandaMask")
    coat(h, (0, 0, 0), (0.242, 0.203, 0.208), "mask", 3900, 62, 46, 0.024)
    coat(h, (0, -0.067, 0.199), (0.107, 0.076, 0.085), cream, 416, 24, 13, 0.011)
    h.ball((0, -0.033, 0.277), (0.047, 0.031, 0.029), white, "Onyx", n=18, k=10)
    h.ball((-0.01, -0.024, 0.302), (0.016, 0.005, 0.003), 0xDCA980, C, n=8, k=5)
    h.rod((0, -0.058, 0.283), (0, -0.082, 0.283), 0.004, dark, F, n=7)
    for d in [-1, 1]:
        h.tube(
            [
                (0, -0.079, 0.283),
                (0.019 * d, -0.091, 0.279),
                (0.043 * d, -0.088, 0.274),
                (0.058 * d, -0.073, 0.263),
            ],
            [0.004, 0.005, 0.004, 0.001],
            dark,
            C,
            n=6,
        )
        h.tube(
            [
                (0.077 * d, -0.006, 0.221),
                (0.112 * d, -0.012, 0.207),
                (0.14 * d, -0.003, 0.184),
                (0.161 * d, 0.018, 0.162),
            ],
            [0.002, 0.009, 0.007, 0.002],
            dark,
            F,
        )
        # A tuft at the outer edge of the pale brow.
        h.ball((0.123 * d, 0.075, 0.172), (0.051, 0.022, 0.013), cream, F, Q(Z, -0.172 * d), 14, 7)
        for j in range(3):
            p = V((d * (0.066 + 0.009 * j), -0.063 - 0.014 * j, 0.26))
            h.ball(p, (0.005, 0.005, 0.005), umber, F, n=7, k=4)
            h.tube(
                [
                    p,
                    p + V((d * 0.091, 0.021 - j * 0.008, 0.016)),
                    p + V((d * 0.173, 0.038 - j * 0.029, -0.017)),
                ],
                [0.0024, 0.0017, 0.0006],
                umber,
                F,
                n=4,
            )
        tag = "R" if d > 0 else "L"
        ear = Model("Ear" + tag, (d * 0.154, 0.107, -0.029), parent=h.root)
        coat(ear, (0, 0.059, 0), (0.096, 0.129, 0.071), cream, 626, 20, 14, 0.017)
        ear.ball((0, 0.054, 0.047), (0.076, 0.093, 0.039), dark, F, n=19, k=10)
        ear.ball((0, 0.038, 0.076), (0.053, 0.048, 0.016), 0x763A30, F, n=15, k=8)
        ear.finish()
        eye = Model("Iris" + tag, (d * 0.112, 0.008, 0.195), Q(Y, d * 0.447), parent=h.root)
        eye.ball((0, 0, 0), (0.036, 0.043, 0.029), white, "Onyx", n=18, k=11)
        eye.ball((-0.007, 0.009, 0.028), (0.008, 0.009, 0.004), white, "Wick", n=9, k=4)
        eye.ball((0.01, -0.013, 0.026), (0.004, 0.004, 0.003), 0xFBD3AA, C, n=7, k=5)
        eye.finish()
    h.finish()
    h = Model("PorterCap")
    h.turn(
        E,
        (0, 0, 0),
        [(0.119, 0.007), (0.132, 0.021), (0.143, 0.081), (0.139, 0.112), (0.106, 0.123)],
        dark,
        UP,
        n=22,
    )
    h.rod((0, 0.016, 0), (0, 0.049, 0), 0.141, green, E, n=22)
    h.pipe((0, 0.049, 0), 0.14, 0.006, white, B, UP, n=21)
    h.ball((0, 0.023, 0.103), (0.137, 0.018, 0.088), 0x201B1C, C, n=19, k=7)
    petal(h, (0, 0.078, 0.146), 0.027)
    h.finish()


def tail(h, sleeping):
    knots = (
        [
            (0.216, 0.237, -0.216),
            (0.411, 0.199, -0.067),
            (0.417, 0.169, 0.131),
            (0.287, 0.139, 0.323),
            (0.082, 0.143, 0.483),
            (-0.157, 0.129, 0.518),
            (-0.333, 0.105, 0.512),
        ]
        if sleeping
        else [
            (0, 0.348, -0.267),
            (0.124, 0.241, -0.392),
            (0.247, 0.162, -0.361),
            (0.304, 0.151, -0.189),
            (0.322, 0.134, -0.023),
            (0.317, 0.129, 0.156),
            (0.296, 0.104, 0.261),
        ]
    )
    start = V(knots[0])
    out = Model("TailNap" if sleeping else "Tail", start, parent=h.root)
    pts = [V(a) - start for a in knots]
    path = []
    for j in range(len(pts) - 1):
        a, b, c, d = pts[max(0, j - 1)], pts[j], pts[j + 1], pts[min(j + 2, len(pts) - 1)]
        for i in range(7):
            t = i / 7
            path.append(
                0.5
                * (
                    2 * b
                    + t * ((c - a) + t * (2 * a - 5 * b + 4 * c - d + t * (-a + 3 * b - 3 * c + d)))
                )
            )
    path.append(pts[-1])
    vs = []
    fs = []
    cols = []
    up = Y.copy()
    n = 21
    for j, p in enumerate(path):
        axis = (path[min(j + 1, len(path) - 1)] - path[max(0, j - 1)]).normalized()
        side = axis.cross(up).normalized()
        up = side.cross(axis).normalized()
        t = j / (len(path) - 1)
        width = (0.091 + 0.039 * sin(pi * t)) * ((1 - 0.201 * t) if sleeping else 0.734)
        if j >= len(path) - 4:
            width *= [0.982, 0.917, 0.681, 0.071][j - (len(path) - 4)]
        tint = 0x85281A if (j + 1) // 4 % 2 else 0xE67025
        for i in range(n):
            angle = i * tau / n
            q = up * cos(angle) + side * sin(angle)
            vs.append(p + q * width)
            cols.append(scale(tint, 0.776 + 0.219 * q.y + rng.uniform(-0.142, 0.139)))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))
    fs.append(tuple(range(len(vs) - n, len(vs))))
    fur(out, vs, fs, cols, 2266, 0.018)
    out.finish()


def body(sleeping):
    h = Model("Napping" if sleeping else "Walking")
    shell = Model("RestCoat" if sleeping else "Flank", parent=h.root)
    if sleeping:
        coat(shell, (0.092, 0.252, -0.071), (0.401, 0.224, 0.364), "mantle", 2840, 31, 18)
        coat(shell, (0.231, 0.209, 0.139), (0.219, 0.193, 0.197), rust, 689)
        for d in [-1, 1]:
            coat(
                h, (-0.229 + d * 0.114, 0.073, 0.277), (0.061, 0.066, 0.112), dark, 230, 18, 11, 0.008
            )
    else:
        coat(shell, (0, 0.341, -0.061), (0.212, 0.224, 0.351), "mantle", 1976, 28, 17)
        coat(shell, (0, 0.314, 0.124), (0.191, 0.154, 0.167), dark, 490, 18, 12, 0.014)
        for d in [-1, 1]:
            for f in [-1, 1]:
                k = ("R" if d > 0 else "L") + ("Fore" if f > 0 else "Rear")
                bone = Model("Leg" + k, (d * 0.123, 0.292, f * 0.195), parent=h.root)
                coat(bone, (0, -0.099, 0), (0.078, 0.126, 0.081), dark, 318, 15, 9, 0.013)
                paw = Model("Paw" + k, (0, -0.237, 0), parent=bone.root)
                paw.ball((0, 0, 0.009), (0.076, 0.054, 0.104), dark, F, n=14, k=8)
                for i in [-1, 0, 1]:
                    paw.ball((i * 0.039, -0.019, 0.083), (0.023, 0.027, 0.043), 0x38201D, F, n=9, k=6)
                paw.finish()
                bone.finish()
        h.pipe((0, 0.42, 0.156), 0.164, 0.027, red, LACE, UP, n=19)
        h.ball((0, 0.367, 0.304), (0.064, 0.047, 0.046), red, LACE, n=12, k=8)
        h.bolt((0, 0.364, 0.352), 0.021, G)
    shell.finish()
    tail(h, sleeping)
    h.finish()


LACE = "Leather"


def build():
    face()
    body(True)
    body(False)
