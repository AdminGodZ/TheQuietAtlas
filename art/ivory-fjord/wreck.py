"""Timber sections of the stranded polar ship, deck houses and tethered sail remnants."""

from math import sin, cos, pi, tau, atan2, hypot
from random import Random
from studio import V, Q, X, Y, Z, UP, G, B, TIM, white, dims, Model, scale, between
from ornament import lantern
from glacier import snow, rust, cream

r = Random(1077)
whitepine = 0xBE8246
pine = 0x875033
tar = 0x37242A
wine = 0x8D2A29
blue = 0x114D70


def local(name):
    s = dims["wreck"]
    return Model(name, s["at"], Q(Y, s["yaw"]) @ Q(Z, s["pitch"]) @ Q(X, s["roll"]))


def beam(x):
    return 2.139 * max(0.012, 1 - (x / 7.917) ** 2) ** 0.628 + 0.077


def sheer(x):
    return 3.071 + 0.876 * (x / 7.81) ** 4 - 0.031 * x


def skin(x, d, f):
    base = 0.047 + 1.822 * (x / 7.828) ** 6
    return V(
        (x, base + (sheer(x) - base) * f, d * beam(x) * (0.039 + 0.97 * sin(pi * 0.637 * f) ** 0.69))
    )


def hull():
    h = local("Keel")
    for d in [-1, 1]:
        k = 57

        def pt(t, f):
            return skin(-7.837 + 15.674 * t / k, d, f)

        for j in range(13):
            planks = [0, 9 + j % 4, 20 + j % 3, 33 + j % 4, 45 + j % 5, k]
            for part in range(len(planks) - 1):
                vs = []
                fs = []
                uv = []
                cols = []
                tone = (
                    r.choice([0x653321, 0x814A29, 0x8D4727]) if j < 6 else blue if j != 11 else wine
                )
                start, end = planks[part], planks[part + 1]
                if d == 1 and part == 3 and j in [5, 6, 7]:
                    end -= 6
                for i in range(start, end + 1):
                    for a, b in [
                        (0.026, -0.183),
                        (0.061, -0.016),
                        (0.149, 0.019),
                        (0.873, 0.014),
                        (0.963, -0.016),
                        (0.976, -0.169),
                    ]:
                        p = pt(i, (j + a) / 13) + Z * (d * b)
                        vs.append(p)
                        uv.append((p.x * 0.321, a * 0.531))
                        cols.append(r.uniform(0.791, 1.126) * (1 if b > 0 else 0.711))
                    if i > start:
                        a = len(vs) - 6
                        for m in range(6):
                            q = a + m
                            w = a + (m + 1) % 6
                            face = (q - 6, q, w, w - 6)
                            fs.append(face if d > 0 else tuple(reversed(face)))
                fs += [tuple(range(6)), tuple(range(len(vs) - 6, len(vs)))]
                h.part(TIM if j < 6 else "Enamel", vs, fs, tone, uv, cols)
        for f, w, m in [
            (0.521, 0.071, B),
            (0.611, 0.096, TIM),
            (0.682, 0.041, G),
            (0.934, 0.079, B),
            (0.981, 0.089, TIM),
        ]:
            h.tube(
                [pt(i, f) + Z * d * 0.044 for i in range(k + 1)], w, white if m != TIM else tar, m, 8
            )
        for j in range(14):
            x = -6.787 + 1.033 * j
            if d == 1 and 2.5 < x < 4.7:
                continue
            p = skin(x, d, 0.769) + Z * 0.074 * d
            angle = Q(Y, (pi if d < 0 else 0) + d * x * 0.076)
            h.ring(p, 0.211, 0.169, 0.11, white, B, angle, n=19)
            h.ball(p, (0.161, 0.161, 0.031), white, "Light" if j % 3 else "Onyx", angle, n=13, k=8)
            h.tube(
                [skin(x, d, 0.517 + f * 0.047) + Z * 0.091 * d for f in range(10)],
                0.029,
                white,
                B,
                n=6,
            )
        for j in range(31):
            x = -7.13 + 14.26 * j / 30
            v = skin(x, d, 1)
            w = skin(x + 0.442, d, 1)
            if d == -1 or not (1.7 < x < 3.61):
                h.rod(v, v + Y * 0.716, 0.054, tar, TIM, n=8)
                h.beam(v + Y * 0.623, w + Y * 0.623, 0.083, 0.119, whitepine, TIM)
                h.beam(v + Y * 0.237, w + Y * 0.237, 0.066, 0.071, tar, TIM)
                h.beam(v + Y * 0.713, w + Y * 0.713, 0.046, 0.114, white, snow)
                if j % 4 == 0:
                    lantern(h, v + Y * 0.866, 0.116)
            if r.random() < 0.694:
                for i in range(4):
                    q = between(v, w, i / 4) + Z * (0.054 * d)
                    h.rod(q, q - Y * r.uniform(0.173, 0.804), 0.046, white, "Glacier", 0.004, 6)
    # Deck boards run athwartships. The port bow has a snapped run of ribs.
    for i in range(68):
        x = -7.764 + 0.231 * i
        h.box(
            (x, sheer(x), 0),
            (0.224, 0.103, 1.88 * beam(x)),
            r.choice([pine, whitepine, 0x8F5333]),
            TIM,
            0.013,
            Q(Z, 0.374 * (x / 7.8) ** 3 - 0.031),
        )
    h.tube([skin(-7.929 + i * 15.858 / 69, 0, 0) for i in range(70)], 0.164, tar, TIM, 9)
    for x in [2.626, 2.983, 3.606, 4.114]:
        a = skin(x, 1, 0.369)
        b = skin(x, 1, r.uniform(0.474, 0.864))
        h.beam(a, b + V((0.043, 0, 0.197)), 0.128, 0.119, 0x704121, TIM)
    for d in [-1, 1]:
        p = V((d * 7.816, sheer(d * 7.816), 0))
        h.tube([p - Y * 1.69, p + X * 0.11 * d, p + Y * 0.79 + X * 0.16 * d], 0.161, tar, TIM, 11)
        h.ball(p + Y * 0.791 + X * 0.149 * d, (0.213, 0.191, 0.233), white, G)
    h.rod((5.476, 3.426, 0), (10.874, 5.103, 0), 0.143, pine, TIM, 0.066, n=12)
    lantern(h, (10.816, 5.183, 0.077), 0.167)
    h.finish()


def cabins():
    h = local("Cabins")
    for i in range(2):
        q = V((-4.493 - 0.39 * i, 3.697 + 1.207 * i, 0))
        w = 3.366 - 0.829 * i
        d = 2.796 - 0.587 * i
        h.box(q, (w + 0.41, 0.194, d + 0.426), pine, TIM, 0.023)
        h.box(q + Y * 0.621, (w, 1.211, d), wine if i else blue, "Enamel", 0.054)
        for j in [-1, 1]:
            for k in range(5):
                p = q + V((w * 0.179 * (k - 2), 0.627, j * d * 0.51))
                h.box(p, (w * 0.161, 0.741, 0.096), tar, TIM, 0.023)
                h.box(p + Z * 0.051 * j, (w * 0.137, 0.599, 0.053), white, "Light", 0.002)
                for s in [-1, 1]:
                    h.box(
                        p + Z * 0.094 * j + Y * 0.096 * s, (w * 0.146, 0.027, 0.024), tar, TIM, 0.002
                    )
                h.box(p + Z * 0.086 * j, (0.027, 0.616, 0.031), pine, TIM)
            for k in range(3):
                p = q + V((j * w * 0.51, 0.633, d * (k - 1) * 0.284))
                h.box(p, (0.127, 0.782, 0.277 * d), tar, TIM)
                h.box(p + X * 0.071 * j, (0.029, 0.617, 0.219 * d), white, "Pearl", 0.008)
                h.box(p + X * 0.086 * j, (0.031, 0.033, 0.219 * d), pine, TIM)
        for j in [0, 1]:
            h.box(q + Y * (0.117 + 1.031 * j), (w + 0.114, 0.079, d + 0.143), white, B, 0.014)
        h.box(q + Y * 1.239, (w + 0.288, 0.163, d + 0.367), 0x563533, TIM, 0.016)
        h.box(q + Y * 1.357, (w + 0.306, 0.131, d + 0.378), white, snow, 0.044)
        for j in range(23):
            p = q + V((r.uniform(-0.539, 0.539) * w, 1.311, (d * 0.51 + 0.139) * (-1) ** j))
            h.rod(p, p - Y * r.uniform(0.107, 0.439), 0.031, pale, "Glacier", 0.002, n=6)
    h.turn(
        B,
        (-5.277, 6.134, -0.339),
        [(0.233, 0), (0.206, 0.457), (0.167, 0.589), (0.167, 1.397), (0.217, 1.416), (0.227, 1.591)],
        white,
        UP,
        n=22,
    )
    for j in range(12):
        x = -2.317 + 0.333 * (j % 4)
        z = -1.261 + 0.516 * (j // 4)
        h.box((x, 3.527, z), (0.321, 0.629, 0.486), r.choice([whitepine, pine, blue]), TIM, 0.023)
        h.box((x, 3.866, z), (0.333, 0.067, 0.501), white, snow, 0.017)
    for x in [1.716, 4.871]:
        for d in [-1, 1]:
            q = V((x, sheer(x) + 0.073, d * 0.76))
            h.turn(
                TIM,
                q,
                [(0.251, 0), (0.319, 0.136), (0.34, 0.413), (0.311, 0.617), (0.26, 0.741)],
                whitepine,
                UP,
                n=14,
            )
            for dy in [0.147, 0.563]:
                h.ring(q + Y * dy, 0.351, 0.317, 0.073, white, B, UP, n=14)
    h.finish()


pale = 0xC7EFFF


def build():
    hull()
    cabins()
    rigging()


def compass(u, t):
    # Cut into the sail pigment so the entire compass deforms with the cloth.
    x = u * 2.193
    y = t * 2.137 - 1.009
    a = atan2(y, x)
    f = hypot(x, y)
    limit = 0.241 + 0.577 * abs(cos(2 * a)) ** 17 + 0.244 * max(0, -cos(4 * a)) ** 9
    if f < 0.111:
        return 0xF3AE23
    if f < limit:
        return 0x155478 if cos(a * 4) * sin(a * 4) < 0 else 0x051C38
    if 0.552 < f < 0.637 or (0.676 < f < 0.771 and cos(40 * a) > 0.211):
        return 0xB34927
    return 0xFFE496


def rigging():
    h = local("Mast")
    sails = local("Canvas")
    for x, peak, girth in [(-0.531, 16.846, 0.186), (4.317, 11.573, 0.138)]:
        q = V((x, peak, 0))
        h.rod((x, 2.717, 0), q, girth, pine, TIM, 0.077, n=13)
        for i in range(16):
            h.ring(
                (x, 3.56 + (peak - 4.181) * i / 15, 0),
                0.031 + girth - 0.079 * i / 15,
                girth - 0.099 * i / 15,
                0.134,
                white,
                B,
                UP,
                n=11,
            )
        h.ball(q, (0.147, 0.214, 0.147), white, G)
        # Beacon and reefed signal colours above the crow's nest.
        for k in range(2):
            vs = []
            fs = []
            for t in range(16):
                u = t / 15
                p = q + V((-1.963 * u, -0.118 - 0.376 * k + 0.163 * sin(6 * u), 0.229 * sin(8 * u)))
                vs.extend([p, p - Y * 0.247 * (1 - u * 0.917)])
                if t:
                    fs.append((t * 2 - 2, t * 2 - 1, t * 2 + 1, t * 2))
            sails.part("Wool", vs, fs, rust if not k else cream, smooth=True)
        y0 = peak - 2.276
        h.turn(
            TIM,
            (x, y0, 0),
            [(0.217, -0.496), (0.763, -0.217), (0.914, -0.091), (0.916, 0.061)],
            pine,
            UP,
            n=21,
        )
        for j in range(13):
            p = V((x, y0, 0)) + V((0.87 * sin(j * tau / 13), 0, 0.87 * cos(j * tau / 13)))
            h.rod(p, p + Y * 0.547, 0.031, tar, TIM, n=6)
        h.pipe((x, y0 + 0.551, 0), 0.868, 0.047, white, B, UP, n=24)
        h.pipe((x, y0 - 0.079, 0), 0.916, 0.047, white, G, UP, n=24)
        lantern(h, (x, y0 + 0.334, 0.154), 0.318)
        for d in [-1, 1]:
            for j in range(4):
                p = V((x - 0.874 + 0.511 * j, 3.517, d * beam(x) * 0.933))
                h.rod(p, q - Y * 2.293, 0.013, cream, "Wool", n=5)
                if j == 0:
                    for k in range(18):
                        a = between(p, q - Y * 2.293, k / 19)
                        h.rod(a, a + X * (1.537 * (1 - k / 19)), 0.019, tar, "Wool", n=5)
        for j in range(2 if x < 0 else 1):
            w = 4.616 - j * 0.849 if x < 0 else 2.384
            length = 4.231 if x < 0 and not j else 3.171
            u = V((x, 9.714 + 4.19 * j if x < 0 else 8.817, 0.211))
            slant = V((0.856, 0.091, 0.509 if x < 0 else -0.509))
            h.rod(u - slant * (w + 0.407), u + slant * (w + 0.407), 0.097, whitepine, TIM, n=12)
            for d in [-1, 1]:
                h.rod(u + slant * (w + 0.191) * d, q - Y * 0.91, 0.017, cream, "Wool", n=6)
            for strip in range(21):
                vs = []
                fs = []
                col = []
                uv = []
                fray = r.uniform(0.077, 0.613) if r.random() < 0.43 else 0.017
                gap = strip in ([1, 17] if not j and x < 0 else [5])
                m, n = (9, 81) if j else (4, 15)
                for k in range(n):
                    t = k / (n - 1)
                    for s in range(m):
                        b = (strip + s / (m - 1)) / 21 * 2 - 1
                        flutter = (
                            0.156 * sin(b * 5.13 + 1.517 * t) * t + 0.046 * sin(31 * b - 3 * t) * t
                        )
                        ft = t * (1 - (0.594 if gap else 0) - fray * (0.126 + 0.176 * s / (m - 1)))
                        dip = 0.179 * cos(0.91 * pi * b) * t * t
                        p = (
                            u
                            + slant * w * b * (1 - 0.041 * t)
                            + Z * (0.791 * sin(pi * ft) * (0.966 - 0.623 * b * b) + flutter)
                            - Y * (length * ft + dip)
                        )
                        vs.append(p)
                        stripe = (strip % 4 == 1 and j == 0) or (
                            j == 1 and strip in [2, 3, 4, 16, 17, 18]
                        )
                        tone = (
                            rust if stripe or k in (1, n - 2) else compass(b, ft) if j else 0xFFEBA3
                        )
                        col.append(scale(tone, r.uniform(0.813, 1.036) * (0.99 - 0.167 * abs(b))))
                        uv.append(((s / (m - 1) + strip) * 0.129, t))
                        a = len(vs) - 1
                        if k and s:
                            fs.append((a - m - 1, a - m, a, a - 1))
                sails.part("Wool", vs, fs, uv=uv, colors=col, smooth=True)
                h.tube([vs[m * k] for k in range(n)], 0.013, 0x8A542C, "Wool", 5)
                if r.random() < 0.441:
                    h.tube(
                        [
                            vs[-m] + V((0.161 * sin(t * 2.731), -t * 0.671, t * 0.33))
                            for t in [j / 9 for j in range(10)]
                        ],
                        0.013,
                        cream,
                        "Wool",
                        4,
                    )
    for d in [-1, 1]:
        for j in range(2):
            a = V((-7.681, 4.67, 0.247 * d))
            b = V((-0.541, 16.25 - 0.57 * j, 0))
            h.tube(
                [
                    between(a, b, t) - Y * 0.717 * sin(pi * t) + Z * (0.461 * d * j * sin(t * pi))
                    for t in [l / 25 for l in range(26)]
                ],
                0.019,
                tar,
                "Wool",
            )
    h.rod((-0.54, 16.347, 0), (4.317, 11.41, 0), 0.023, tar, "Wool")
    h.rod((10.748, 5.05, 0), (4.317, 11.276, 0), 0.026, tar, "Wool")
    # Ratlines on the forward stays and a running row of brass blocks.
    for j in range(5):
        a = V((-0.571, 16.173 - 0.341 * j, 0))
        b = V((4.277, 11.287 - 0.077 * j, 0))
        h.tube(
            [between(a, b, k / 20) - Y * sin(pi * k / 20) * 1.169 for k in range(21)],
            0.014,
            tar,
            "Wool",
            n=5,
        )
    for j in range(14):
        t = j / 13
        p = between((-6.976, 4.716, 0), (-0.691, 15.931, 0.077), t) - Y * 0.473 * sin(pi * t)
        h.ball(p, (0.097, 0.114, 0.069), white, B, n=9, k=5)
    h.finish()
    sails.finish()
