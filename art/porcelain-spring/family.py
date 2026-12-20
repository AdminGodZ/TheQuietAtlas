"""Sculpted bathers, in head-local coordinates. The three poses share a rig."""

from math import pi, cos, sin, tau
from random import Random
from studio import V, Q, Y, Z, Model, D, white, scale

F = "Fur"
nose = 0x4B2823
muzzle = 0x8E4A2F


def signpow(x, k):
    return (1 if x > 0 else -1) * abs(x) ** k


def pelt(h, rows, tints, seed, clumps, power=1):
    # Rings run from the chest to the crown. Each ring has non-concentric
    # front and rear radii so the snout can protrude without swelling the nape.
    r = Random(seed)
    n = 38
    k = len(rows)
    vs = []
    fs = []
    color = []
    uv = []
    for j, (y, x, z, front, back) in enumerate(rows):
        for i in range(n):
            a = tau * i / n
            u, v = sin(a), cos(a)
            p = V((x * signpow(u, power), y, z + (front if v >= 0 else back) * signpow(v, power)))
            vs.append(p)
            uv.append((i / n, j / k))
            q = 0.941 + 0.041 * cos(11 * a + 0.2 * y) + r.uniform(-0.112, 0.099)
            if abs(u) > 0.6 and v > 0:
                q += 0.049
            color.append(scale(tints[j], q))
            if j:
                a0 = (j - 1) * n + i
                a1 = (j - 1) * n + (i + 1) % n
                fs.append((a0, a1, a1 + n, a0 + n))
    fs.extend([tuple(reversed(range(n))), tuple(range(n * (k - 1), n * k))])
    h.part(F, vs, fs, colors=color, uv=uv, smooth=True)
    # Individually inclined locks. Use the surface tangents for both their
    # direction and their occlusion gradient, including along the silhouette.
    fibers = []
    tones = []
    quads = []
    for _ in range(clumps):
        a, b, c, d = r.choice(fs[:-2])
        u = r.random()
        v = r.random()
        p = vs[a].lerp(vs[b], u).lerp(vs[d].lerp(vs[c], u), v)
        t = vs[b] - vs[a]
        up = vs[d] - vs[a]
        nrm = t.cross(up).normalized()
        if nrm.length < 0.97:
            continue
        direction = V((r.uniform(-0.24, 0.24), -0.55, -0.981))
        direction -= nrm * direction.dot(nrm)
        direction.normalize()
        left = direction.cross(nrm).normalized()
        radius = r.uniform(0.0022, 0.0076)
        base = p - nrm * 0.005
        tip = p + direction * r.uniform(0.025, 0.073) + nrm * r.uniform(0.004, 0.022)
        j = len(fibers)
        fibers.extend([base - left * radius, base + left * radius, tip])
        dye = color[a] if v < 0.62 else color[d]
        tones.extend([scale(dye, 0.619), scale(dye, 0.685), scale(dye, r.uniform(0.73, 1.77))])
        quads.append((j, j + 1, j + 2))
    h.part(F, fibers, quads, colors=tones)


def fruit():
    h = Model("Yuzu")
    n = 23
    k = 12
    vs = []
    fs = []
    colors = []
    r = Random(44)
    for i in range(k + 1):
        a = pi * (i / k - 0.5)
        for j in range(n):
            t = tau * j / n
            rad = 0.163 * cos(a) * (1 + 0.032 * sin(8 * t) * sin(a) ** 2 + r.uniform(-0.014, 0.014))
            vs.append((rad * sin(t), 0.144 * sin(a) * (1 - 0.136 * sin(a) ** 14), rad * cos(t)))
            colors.append(scale(0xFF9711, 0.846 + 0.147 * sin(a) + r.uniform(-0.149, 0.196)))
            if i:
                b = (i - 1) * n + j
                c = (i - 1) * n + (j + 1) % n
                if i == 1:
                    fs.append((b, c + n, b + n))
                elif i == k:
                    fs.append((b, c, b + n))
                else:
                    fs.append((b, c, c + n, b + n))
    h.part("Bamboo", vs, fs, colors=colors, smooth=True)
    h.rod((0, 0.126, 0), (-0.021, 0.178, 0), 0.014, 0x674A21, D, n=7)
    h.ball((0, 0.134, 0), (0.045, 0.013, 0.037), 0x52611F, D, n=8, k=5)
    for d in [-1, 1]:
        h.ball(
            (d * 0.081, 0.171, 0.006),
            (0.093, 0.017, 0.044),
            0x71822B if d == 1 else 0x39742C,
            D,
            Q(Z, d * 0.347),
            10,
            5,
        )
    h.finish()


def build():
    h = Model("Capybara")
    pelt(
        h,
        [
            (-0.528, 0.247, -0.367, 0.364, 0.49),
            (-0.473, 0.497, -0.295, 0.723, 0.844),
            (-0.281, 0.646, -0.224, 0.754, 0.962),
            (-0.013, 0.686, -0.182, 0.746, 0.977),
            (0.182, 0.669, -0.178, 0.717, 0.918),
            (0.298, 0.637, -0.193, 0.681, 0.824),
            (0.423, 0.578, -0.207, 0.643, 0.717),
            (0.521, 0.484, -0.154, 0.572, 0.507),
            (0.612, 0.418, -0.079, 0.47, 0.418),
            (0.7, 0.296, -0.021, 0.306, 0.36),
            (0.749, 0.153, 0.027, 0.174, 0.205),
        ],
        [
            0x633A27,
            0x894A28,
            0x764025,
            0x78391C,
            0x8F4323,
            0xA9512B,
            0xB76837,
            0xC4793B,
            0x9D4A28,
            0x904027,
            0x843A19,
        ],
        412,
        3331,
    )
    for sign in [-1, 1]:
        paw = Model("Paw" + ("R" if sign == 1 else "L"), (0.453 * sign, 0.217, 0.206), parent=h.root)
        paw.ball((0, -0.113, 0.128), (0.149, 0.141, 0.242), 0xA95528, F, Q(Y, sign * 0.13), 15, 8)
        for j in range(3):
            paw.ball(((j - 1) * 0.069, -0.129, 0.318), (0.042, 0.05, 0.083), 0x6D321F, F, n=10, k=6)
        paw.finish()
    head = Model("CapyHead", (0, 0.704, 0.168), parent=h.root)
    pelt(
        head,
        [
            (-0.368, 0.135, 0.147, 0.229, 0.319),
            (-0.329, 0.261, 0.114, 0.445, 0.512),
            (-0.272, 0.375, 0.111, 0.566, 0.592),
            (-0.163, 0.476, 0.092, 0.672, 0.61),
            (-0.045, 0.517, 0.082, 0.703, 0.64),
            (0.075, 0.519, 0.049, 0.703, 0.621),
            (0.173, 0.479, 0.021, 0.602, 0.566),
            (0.261, 0.445, 0, 0.504, 0.496),
            (0.353, 0.379, -0.031, 0.412, 0.422),
            (0.423, 0.304, -0.063, 0.332, 0.327),
            (0.47, 0.211, -0.062, 0.234, 0.256),
            (0.485, 0.071, -0.062, 0.124, 0.116),
        ],
        [
            0xB67842,
            0xCD8D50,
            0xD0965B,
            0xDA9049,
            0xD28640,
            0xBA6231,
            0xAD552D,
            0xB56737,
            0xBD7037,
            0xCF8348,
            0xCC814A,
            0xC87C42,
        ],
        5947,
        4783,
        0.886,
    )
    # The dark velvet muzzle, twin nostrils and forked lip are sculpted
    # separately so the mouth keeps its shape as the head nods.
    head.ball((0, -0.027, 0.655), (0.349, 0.223, 0.197), muzzle, F, n=30, k=14)
    head.ball((0, 0.05, 0.741), (0.301, 0.161, 0.138), 0x78402D, F, n=28, k=12)
    for sign in [-1, 1]:
        label = "R" if sign == 1 else "L"
        head.ball(
            (sign * 0.147, 0.065, 0.856),
            (0.044, 0.025, 0.017),
            0x2C1614,
            D,
            Q(Z, sign * 0.241),
            12,
            7,
        )
        head.ball((sign * 0.144, 0.085, 0.856), (0.021, 0.006, 0.009), 0xCD8451, D, n=8, k=4)
        head.ball((sign * 0.127, -0.115, 0.766), (0.165, 0.095, 0.091), 0xA86039, F, n=18, k=8)
        head.tube(
            [
                (0, -0.146, 0.85),
                (sign * 0.035, -0.174, 0.852),
                (sign * 0.077, -0.186, 0.846),
                (sign * 0.136, -0.177, 0.844),
                (sign * 0.171, -0.152, 0.842),
            ],
            [0.01, 0.013, 0.012, 0.009, 0.003],
            nose,
            D,
        )
        for j in range(3):
            anchor = V((sign * (0.209 - 0.009 * j), -0.089 - j * 0.029, 0.839))
            head.ball(anchor, (0.014, 0.012, 0.012), 0x64311A, D, n=7, k=4)
            head.tube(
                [
                    anchor,
                    anchor + V((0.112 * sign, 0.022 - j * 0.016, 0.003)),
                    anchor + V((sign * (0.274 + j * 0.027), 0.034 - 0.042 * j, -0.051)),
                ],
                [0.0058, 0.004, 0.0012],
                0x4D2D1E,
                D,
                n=4,
            )
        # Eye pads turn out from the long face. Lids close independently.
        anchor = V((sign * 0.426, 0.122, 0.404))
        q = Q(Y, sign * 0.896)
        head.ball(anchor, (0.147, 0.088, 0.051), 0x9F5329, F, q, 18, 8)
        lid = Model("Iris" + label, anchor + q @ Z * 0.038, q, parent=head.root)
        lid.ball((0, 0, 0), (0.061, 0.069, 0.041), white, "Onyx", n=18, k=10)
        lid.ball((-0.012, 0.026, 0.037), (0.013, 0.014, 0.006), white, "Wick", n=7, k=5)
        lid.finish()
        head.tube(
            [
                anchor + q @ V((i * 0.029, 0.011 * (i * 0.31) ** 2 - 0.005, 0.056))
                for i in range(-3, 4)
            ],
            [0.004, 0.011, 0.012, 0.012, 0.012, 0.011, 0.004],
            0x351B19,
            D,
        )
        head.ball(anchor + q @ V((0, 0.109, 0.017)), (0.114, 0.024, 0.018), 0xDB8E45, F, q, 12, 6)
        ear = Model("Ear" + label, (sign * 0.307, 0.317, -0.209), parent=head.root)
        q = Q(Z, -sign * 0.606)
        ear.ball((sign * 0.074, 0.092, -0.031), (0.117, 0.166, 0.081), 0x713A23, F, q, 16, 10)
        ear.ball((sign * 0.078, 0.098, 0.011), (0.091, 0.121, 0.049), 0x3D241D, F, q, 15, 8)
        ear.ball((sign * 0.071, 0.088, 0.039), (0.052, 0.079, 0.032), 0xB36043, F, q, 12, 7)
        ear.finish()
    head.tube([(0, -0.05, 0.876), (0, -0.115, 0.862), (0, -0.151, 0.852)], 0.011, nose, D)
    head.finish()
    h.finish()
    fruit()
