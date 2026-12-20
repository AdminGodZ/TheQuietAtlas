"""Cast knuckles, enamel scales, brass carriage and recessed planetarium."""

from math import sin, cos, pi, tau
from mathutils import Quaternion as Q, Vector as V
from studio import Model, dims, white, B, I, C, G, X, Y, Z, UP, SIDE, polar, bez
from automaton import H, snow

ink = 0x102433
ocean = 0x194251
loam = 0x673622
ruby = 0xAC3724


def spline(h, p, rad, tint=white, m=B, n=8):
    h.tube([bez(*p, k / n) for k in range(n + 1)], rad, tint, m)


def fender(h, rows, tint=white, m=H):
    """Roll a filleted, slightly crowned plate over each phalanx."""
    k = 16
    vs = []
    fs = []
    for j, (z, width, bottom, top) in enumerate(rows):
        for i in range(k):
            a = i * tau / k
            t = (0.5 if sin(a) >= 0 else -0.5) * abs(sin(a)) ** 0.631
            x = width * (1 if cos(a) >= 0 else -1) * abs(cos(a)) ** 0.474
            vs.append((x, (bottom + top) * 0.5 + t * (top - bottom), z))
            if j:
                u = (j - 1) * k + i
                v = (j - 1) * k + (i + 1) % k
                fs.append((u, v, v + k, u + k))
    fs.extend([tuple(reversed(range(k))), tuple(range(len(vs) - k, len(vs)))])
    h.part(m, vs, fs, tint, smooth=True)


def bearing(h, z, r, w, grooves=5):
    h.rod((-w, 0, z), (w, 0, z), r, white, I, n=20)
    for k in range(grooves):
        u = (k / (grooves - 1) - 0.5) * w * 1.513
        h.pipe((u, 0, z), r, 0.014, white, G if k % 2 == 0 else B, SIDE, n=18, k=5)
    for sign in (-1, 1):
        rot = Q(Y, sign * pi / 2)
        h.ring((sign * w, 0, z), r * 0.975, r * 0.54, 0.032, white, B, rot, n=20)
        h.rod((sign * w, 0, z), (sign * (w + 0.039), 0, z), r * 0.53, white, I, r * 0.423, n=10)
        h.bolt((sign * (w + 0.044), 0, z), r * 0.299, G, rot)


def digit(palm, i, L, deck):
    x = deck["offsets"][i]
    h = Model(
        "Digit" + str(i),
        (x, deck["pivotHeight"], deck["pivotZ"]),
        Q(Y, x * deck["splay"]) @ Q(X, deck["pitch"]),
        palm.root,
    )
    # The transverse sleeve is hollow. The fixed pin stays with the palm.
    h.ring((0, 0, 0), 0.167, 0.086, 0.514, white, I, SIDE, n=24, lip=0.009)
    for s in (-1, 1):
        h.ring((s * 0.289, 0, 0), 0.222, 0.084, 0.098, white, B, SIDE, n=24, lip=0.012)
        h.pipe((s * 0.289, 0, 0), 0.218, 0.013, white, G, SIDE, n=24)
    h.tube(
        [
            (-0.212 + 0.424 * k / 95, 0.18 * cos(k * tau / 12), 0.18 * sin(k * tau / 12))
            for k in range(96)
        ],
        0.016,
        white,
        G,
        6,
    )
    joint = L * 0.391
    h.box((0, -0.028, (L + 0.052) * 0.5), (0.437, 0.198, L - 0.298), 0.783, I, 0.033)
    fender(
        h,
        [
            (0.212, 0.242, -0.118, 0.094),
            (0.246, 0.343, -0.151, 0.154),
            (0.329, 0.36, -0.181, 0.194),
            (joint - 0.216, 0.34, -0.176, 0.196),
            (joint - 0.133, 0.302, -0.131, 0.141),
        ],
    )
    bearing(h, joint, 0.153, 0.317, 7)
    # Raised narrow stringers and rolled rib ends catch the grazing key light.
    for s in (-1, 1):
        for j in range(3):
            t = 0.421 + j * 0.069
            h.rod((s * 0.16, 0.188, t), (s * 0.299, 0.117, t + 0.092), 0.014, white, G, n=6)
        spline(
            h,
            [
                (s * 0.321, 0.084, 0.263),
                (s * 0.373, 0.118, 0.346),
                (s * 0.355, 0.079, joint - 0.163),
                (s * 0.294, 0.081, joint - 0.112),
            ],
            0.022,
        )
    tip = L - 0.108
    fender(
        h,
        [
            (joint + 0.134, 0.272, -0.112, 0.122),
            (joint + 0.159, 0.347, -0.155, 0.164),
            (joint + 0.256, 0.384, -0.17, 0.202),
            (tip - 0.247, 0.386, -0.174, 0.205),
            (tip - 0.096, 0.341, -0.136, 0.148),
            (tip - 0.06, 0.281, -0.089, 0.087),
        ],
    )
    bearing(h, tip, 0.151, 0.292, 5)
    z = L * deck["inlay"]
    h.turn(
        B,
        (0, 0, z),
        [(0.337, 0.139), (0.371, 0.18), (0.384, 0.218), (0.374, 0.239), (0.354, 0.249)],
        rot=UP,
        n=40,
    )
    h.pipe((0, 0.239, z), 0.366, 0.014, white, G, UP, n=36)
    h.turn(C, (0, 0, z), [(0.335, 0.245), (0.329, 0.253), (0.313, 0.261)], ink, UP, n=40)
    for t in range(36):
        a = t * tau / 36
        h.box(
            (0.316 * cos(a), 0.259, z + 0.316 * sin(a)),
            (0.017, 0.008, 0.0067),
            white,
            G,
            0.001,
            Q(Y, -a),
        )
    for s in (-1, 1):
        x = s * 0.32
        h.rod((x, 0.092, joint + 0.19), (x, 0.092, tip - 0.108), 0.027, white, B, n=8)
        h.rod(
            (s * 0.359, 0.043, joint + 0.256), (s * 0.359, 0.043, tip - 0.126), 0.011, white, G, n=7
        )
        for t in (joint + 0.217, tip - 0.173):
            h.bolt((s * 0.28, 0.137, t), 0.029, G, UP)
    if i != 1:
        x = -0.153 if i % 2 else 0.082
        for j in range(4):
            h.ball(
                (x + 0.063 * j, 0.164, tip - 0.124 + 0.029 * sin(j * 3)),
                (0.102, 0.037 + 0.015 * sin(4.1 * j), 0.076),
                white,
                snow,
                n=9,
                k=5,
            )
    # The vibrating tongue seats on a bridge above the proximal scale.
    h.box((0, 0.211, 0.365), (0.265, 0.063, 0.089), white, B, 0.012)
    for s in (-1, 1):
        h.bolt((s * 0.097, 0.239, 0.365), 0.022, G, UP)
    h.finish()


def carriage(h):
    # A single annular casting around the barrel. Its outer edge becomes a
    # chamfered rectangle. The chamber is open down to the bearing plate.
    n = 80

    def ring(out, z, inner=0):
        def pt(a):
            x = cos(a)
            y = sin(a)
            r = ((abs(x / 2.019) ** 6 + abs(y / 1.296) ** 6) ** (-1 / 6)) * out if out else inner
            return (r * x, r * y, z)

        return pt

    sections = [
        ring(0, -1.146, 0.797),
        ring(0.836, -1.146),
        ring(0.944, -1.072),
        ring(0.988, -0.867),
        ring(1, -0.34),
        ring(0.976, -0.191),
        ring(0.94, -0.089),
        ring(0.892, -0.041),
        ring(0, -0.041, 0.854),
        ring(0, -0.076, 0.795),
    ]
    for j, row in enumerate(sections):
        nxt = sections[(j + 1) % len(sections)]
        vs = []
        fs = []
        for i in range(n):
            a = tau * i / n
            vs.extend([row(a), nxt(a)])
            u = 2 * i
            v = 2 * ((i + 1) % n)
            fs.append((u, v, v + 1, u + 1))
        h.part(I if j in (0, 1, 9) else H, vs, fs, 0.83 if j % 2 == 1 else white, smooth=True)
    h.turn(I, (0, 0, -1.183), [(0.823, -0.03), (0.809, 0.03)], n=48)
    for z, r, mat in [
        (-1.001, 0.965, I),
        (-0.81, 0.994, B),
        (-0.247, 0.991, B),
        (-0.179, 0.98, G),
        (-0.123, 0.959, H),
    ]:
        path = ring(r, z)
        h.tube([path(k * tau / n) for k in range(n + 1)], 0.019 if mat == G else 0.036, white, mat, 6)
    h.ring((0, 0, -0.026), 1.014, 0.789, 0.111, white, B, n=60, lip=0.017)
    h.ring((0, 0, 0.021), 0.949, 0.815, 0.039, ink, C, n=60)
    h.pipe((0, 0, 0.038), 0.957, 0.013, white, G, n=56)
    for j in range(60):
        a = j * tau / 60
        h.box(
            polar(0.88, a, 0.041),
            (0.105 if j % 5 == 0 else 0.046, 0.013, 0.012),
            white,
            G,
            0.002,
            Q(Z, a),
        )
        if j % 5 == 0:
            h.bolt(polar(0.984, a, 0.027), 0.019, G)
    for s in (-1, 1):
        for i in range(7):
            y = -0.783 + i * 0.244
            # Recessed cooling flutes and copper returns.
            h.box((s * 1.982, y, -0.51), (0.062, 0.157, 0.326), white, I, 0.03)
            h.box((s * 2.012, y + 0.039, -0.544), (0.079, 0.057, 0.305), white, B, 0.011)
        h.box((s * 1.438, 0, -0.036), (0.694, 1.623, 0.064), white, I, 0.027)
        for i in range(10):
            y = (-4.5 + i) * 0.135
            h.box((s * 1.451, y, -0.003), (0.586, 0.079, 0.056), white, H, 0.017)
            h.box((s * 1.451, y, 0.021), (0.476, 0.019, 0.011), white, B, 0.0027)
        for y in (-0.878, 0.874):
            h.box((s * 1.393, y, -0.019), (0.847, 0.073, 0.091), white, B, 0.019)
            for x in (1.07, 1.706):
                h.bolt((s * x, y, 0.029), 0.037, G)
        # Keep the rails and the snow below or beyond the sliding shutters.
        for j in range(9):
            x = 1.651 - 0.141 * j
            h.ball(
                (s * x, 1.072 + 0.047 * sin(j * 3.1), -0.05),
                (0.29, 0.187, 0.098 + 0.046 * cos(j * 3.59)),
                white,
                snow,
                n=10,
                k=6,
            )
        for y in (-0.39, 0.39):
            h.box((s * 1.286, y, 0.047), (0.884, 0.039, 0.024), white, G, 0.006)


def leaves(stand):
    for s in (-1, 1):
        leaf = Model(
            "Shutter" + ("Right" if s > 0 else "Left"), (0.013 * s, 0, 0.083), parent=stand.root
        )
        a = -pi * s / 2
        leaf.turn(
            H,
            (0, 0, 0),
            [
                (0.783, -0.011),
                (0.793, -0.002),
                (0.793, 0.041),
                (0.766, 0.058),
                (0.001, 0.058),
                (0.001, -0.011),
            ],
            n=42,
            close=True,
            sweep=pi,
            start=a,
        )
        for r in (0.299, 0.342, 0.654, 0.743):
            leaf.pipe(
                (0, 0, 0.061),
                r,
                0.014 if r > 0.69 else 0.009,
                white,
                G if r in (0.342, 0.743) else B,
                n=32,
                k=5,
                sweep=pi,
                start=a,
            )
        leaf.box((s * 0.031, 0, 0.061), (0.044, 1.515, 0.028), white, B, 0.011)
        for j in range(17):
            z = a + (j + 0.5) * pi / 17
            leaf.rod(polar(0.68, z, 0.063), polar(0.725, z, 0.063), 0.009, white, G, n=5)
            if j % 2 == 0:
                continue
            r = 0.5 + 0.034 * sin(j * 2.31)
            c = polar(r, z, 0.062)
            leaf.ball(c, (0.037, 0.037, 0.014), white, G, n=8, k=4)
            for i in range(4):
                t = tau * i / 4 + z
                leaf.rod(c, c + polar(0.113 if i % 2 == 0 else 0.068, t), 0.023, white, G, 0.002, n=6)
        for j in range(5):
            t = a + 0.323 + j * 0.609
            leaf.pipe(polar(0.157, t, 0.063), 0.041, 0.007, white, G, n=10, k=5)
        leaf.finish()


def cuff(palm):
    wrist = Model("Wrist", (0, 1.05, -1.62), Q(X, -0.237), palm.root)
    wrist.turn(
        I,
        (0, 0, 0),
        [(0.986, -2.113), (1.105, -1.838), (1.02, -0.862), (0.776, -0.411), (0.743, 0.06)],
        n=40,
    )
    for j in range(6):
        r = 0.826 + 0.031 * j
        wrist.pipe((0, 0, -0.135 - 0.103 * j), r, 0.065, white, B if j % 2 == 0 else H, n=32)
    wrist.turn(
        H,
        (0, 0, 0),
        [
            (1.148, -1.998),
            (1.211, -1.943),
            (1.226, -1.84),
            (1.167, -1.063),
            (1.109, -0.864),
            (1.066, -0.733),
            (0.992, -0.688),
        ],
        n=40,
    )
    for z, r in ((-0.716, 1.061), (-0.826, 1.085), (-1.742, 1.222), (-1.961, 1.211)):
        wrist.pipe((0, 0, z), r, 0.044, white, B, n=34)
    for j in range(20):
        a = j * tau / 20
        wrist.rod(polar(1.193, a, -1.685), polar(1.118, a, -0.864), 0.051, white, I, n=7)
        wrist.bolt(polar(1.055, a, -0.676), 0.044, B)
    for j in range(11):
        a = 0.66 + j * 0.182
        wrist.ball(
            polar(1.141, a, -1.382),
            (0.317, 0.183 + 0.051 * cos(j * 2.166), 0.698),
            white,
            snow,
            Q(Z, a - pi / 2),
            n=10,
            k=6,
        )
    # A fluted coupling plate shows at the open end of the broken joint.
    wrist.ring((0, 0, -2.114), 1.018, 0.851, 0.094, white, B, n=46, lip=0.018)
    wrist.turn(H, (0, 0, 0), [(0.81, -2.171), (0.866, -2.143), (0.891, -2.093)], n=40)
    for r in (0.312, 0.432, 0.719, 0.823):
        wrist.pipe((0, 0, -2.176), r, 0.024, white, G if r == 0.719 else B, n=38)
    for j in range(16):
        a = tau * j / 16
        wrist.bolt(polar(0.919, a, -2.164), 0.051, I, Q(Y, pi))
        wrist.box(polar(0.575, a, -2.198), (0.246, 0.066, 0.056), white, I, 0.011, Q(Z, a))
    wrist.rod((0, 0, -2.158), (0, 0, -2.238), 0.297, white, I, 0.262, n=24)
    wrist.rod((0, 0, -2.217), (0, 0, -2.317), 0.159, white, B, 0.123, n=8)
    wrist.finish()


def thumb(palm, spec):
    p = V(spec["thumb"])
    q = Q(Y, spec["thumbYaw"])
    end = p + q @ X * 0.393
    palm.rod(end, (-1.876, p.y, end.z + 0.117), 0.061, white, I, 0.115, n=14)
    palm.ring(end, 0.125, 0.073, 0.078, white, B, q @ SIDE, n=22)
    palm.rod(p - q @ X * 0.391, p + q @ X * 0.391, 0.069, white, I, n=16)
    for s in (-1, 1):
        palm.bolt(p + q @ X * 0.39 * s, 0.098, B, q @ Q(Y, s * pi / 2))
    h = Model("Thumb", p, q @ Q(X, spec["thumbPitch"]), palm.root)
    h.ring((0, 0, 0), 0.241, 0.081, 0.648, white, B, SIDE, n=20)
    fender(
        h,
        [
            (0.137, 0.228, -0.116, 0.152),
            (0.281, 0.31, -0.222, 0.221),
            (0.742, 0.32, -0.232, 0.226),
            (0.854, 0.226, -0.157, 0.154),
        ],
    )
    h.ring((0, 0, 0.332), 0.317, 0.23, 0.09, white, B, n=24)
    tip = Model("ThumbTip", (0, 0, 0.951), Q(Y, 0.568), h.root)
    bearing(tip, 0, 0.244, 0.348)
    fender(
        tip,
        [
            (0.121, 0.188, -0.156, 0.096),
            (0.216, 0.293, -0.213, 0.181),
            (0.325, 0.355, -0.203, 0.204),
            (0.778, 0.341, -0.185, 0.211),
            (0.907, 0.3, -0.151, 0.135),
            (1.02, 0.191, -0.082, 0.071),
        ],
    )
    tip.box((0, 0.195, 0.558), (0.567, 0.089, 0.546), loam, C, 0.039)
    tip.turn(B, (0, 0.224, 0.558), [(0.223, -0.019), (0.239, 0.003), (0.217, 0.04)], rot=UP, n=32)
    tip.turn(C, (0, 0.26, 0.558), [(0.201, -0.004), (0.191, 0.014)], ruby, UP, n=32)
    tip.pipe((0, 0.276, 0.558), 0.113, 0.013, white, G, UP, n=22, sweep=1.579 * pi, start=-0.812)
    tip.rod((0.079, 0.276, 0.641), (0.018, 0.276, 0.691), 0.044, white, G, 0.001, n=5)
    for s in (-1, 1):
        tip.rod((s * 0.314, 0.073, 0.275), (s * 0.314, 0.073, 0.823), 0.023, white, B)
    h.finish()
    tip.finish()


def build():
    deck = dims["palm"]
    palm = Model("Hand", deck["at"], Q(Y, deck["heading"]))
    stand = Model("Observatory", deck["socket"], Q(X, deck["socketPitch"]) @ UP, palm.root)
    carriage(stand)
    leaves(stand)
    stand.finish()
    cuff(palm)
    thumb(palm, deck)
    drum = Model("Register", deck["drum"], Q(X, deck["drumPitch"]) @ UP, palm.root)
    drum.box((0, 0, -0.102), (3.783, 0.923, 0.199), white, I, 0.042)
    drum.box((0, 0, -0.037), (3.744, 0.907, 0.084), white, H, 0.028)
    for s in (-1, 1):
        drum.box((s * 1.844, 0, 0.013), (0.058, 0.887, 0.042), white, B, 0.014)
        drum.rod((-1.834, s * 0.431, 0.018), (1.834, s * 0.431, 0.018), 0.023, white, G)
        for j in range(-2, 3):
            drum.bolt((j * 0.901, s * 0.365, 0.018), 0.023, G)
    for i, x in enumerate(deck["offsets"]):
        drum.ring((x, 0, 0.022), 0.447, 0.329, 0.043, white, B, n=32, lip=0.009)
        drum.pipe((x, 0, 0.047), 0.423, 0.009, white, G, n=32)
        q = Q(Y, x * deck["splay"])
        joint = V((x, deck["pivotHeight"], deck["pivotZ"]))
        palm.rod(joint - q @ X * 0.414, joint + q @ X * 0.414, 0.069, white, B, n=12)
        for s in (-1, 1):
            pivot = joint + q @ X * (s * 0.383)
            palm.ring(pivot, 0.119, 0.074, 0.064, white, B, q @ SIDE, n=16)
            palm.rod(pivot, pivot + q @ V((0, -0.143, -0.617)), 0.032, white, B, 0.051, n=9)
            palm.beam(
                (x + s * 0.263, 1.326, 0.529),
                (x + s * 0.263, 2.118, 0.661),
                0.148,
                0.137,
                white,
                B,
                0.017,
            )
        digit(palm, i, deck["lengths"][i], deck)
    drum.finish()
    palm.finish()
