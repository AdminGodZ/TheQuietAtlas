"""Chambered nautilus in nacre, gilded ribs, glass and riveted copper."""

from math import sin, cos, tau, pi, exp, tanh
from random import Random
import numpy as np
from studio import V, Y, Z, Q, Model, white, scale, dims, B, C, G, polar, between
from paint import field, mix, maps, rgb

r = Random(829)
ink = 0x0C2837
green = 0x135D59
red = 0x812B2F
pine = 0x0E433F
blue = 0x1A4872
cream = 0xFFECC9
jade = 0x28A68F
pale = 0xDFE7E8
E = "Enamel"
A = "Copper"


def extras(surface):
    x, y, f, dot = field(1024, 768)
    ripple = 0.547 * f(4, 7) + 0.348 * f(9, 12) + 0.134 * f(53, 43) + 0.071 * f(121, 143)
    lamella = y + (f(23, 4) * 0.013 + 0.014 * ripple + 0.0016 * f(111, 43))
    stria = np.sin(tau * lamella * 87) * 0.31 + np.sin(tau * lamella * 163 + 0.719 * ripple) * 0.156
    pearl = 0.7 * f(5, 9) + 0.241 * f(21, 29) + 0.116 * f(102)
    gleam = 0.5 + 0.5 * np.cos(17.5 * pearl)
    base = mix(rgb(0xD2F4F9), rgb(0xFDF6D9), 0.56 + 0.465 * ripple)
    layer = mix(base, rgb(0xF3CBDF), 0.271 * gleam)
    pigment = layer * (0.963 + 0.046 * dot + 0.057 * ripple + 0.083 * stria)[..., None]
    surface(
        "Nacre",
        textures=maps(
            "Aragonite",
            pigment,
            0.184 * stria + 0.061 * dot + 0.171 * pearl,
            0.226 + 0.13 * gleam + 0.118 * ripple,
            0.137 + 0.022 * gleam,
        ),
        strength=0.787,
    )
    x, y, f, dot = field(512, 512)
    dev = 0.576 * f(5) + 0.231 * f(33) + 0.133 * f(98) + 0.146 * dot
    crack = np.exp(-361 * (f(9, 27, y=y + 0.012 * dev) - dev * 0.061) ** 2)
    spray = 0.792 + 0.234 * dev - 0.17 * crack
    surface(
        "Basalt",
        textures=maps(
            "Volcanic shore",
            spray[..., None] * rgb(0xFAFEFF),
            0.451 * dev - 0.237 * crack,
            0.543 + 0.235 * dev,
            0.169 + 0.073 * dev,
        ),
        strength=0.768,
    )
    surface("OrganGold", 0xFFC071, 0.758, 0.198)
    surface("Silver", 0xE2EEF7, 0.797, 0.211)
    surface("SeaFire", 0x6BEFDB, 0.077, 0.211, lit=0x17817E)
    surface("CoralGlass", 0xFEAD76, 0.082, 0.171, lit=0xB82A08)
    surface("BlueGlass", 0x5CADD6, 0.176, 0.218, lit=0x0D407B)


def radius(t):
    s = dims["shell"]
    return s["outer"] * exp(-t * s["rate"])


def site(t, b, lift=0, pleat=True):
    # One full whorl changes the radius by e^(tau*rate). This ratio of
    # radial semiaxes just closes the seam between successive chambers.
    s = dims["shell"]
    cr = tanh(pi * s["rate"]) + 0.011
    a = s["lip"] - t
    rho = radius(t)
    rib = (
        (0.017 * (0.5 + 0.5 * cos(t * 42 + 0.6 * cos(b))) ** 2 + 0.002 * cos(131 * t)) if pleat else 0
    )
    flare = 0.081 * exp(-t * 11)
    radial = rho * (1 + (cr + rib + flare) * cos(b)) + lift * cos(b)
    depth = (rho**0.698) * (1.154 + rib + flare)
    return V((cos(a) * radial, sin(a) * radial, (depth + lift) * sin(b)))


def casing():
    s = dims["shell"]
    h = Model("Nacre", s["at"])
    n = 437
    k = 46
    vs = []
    fs = []
    colors = []
    uv = []
    for j in range(n + 1):
        f = j / n
        # Finer divisions on the large lip where the light runs sideways.
        t = s["heart"] * (0.548 * f + 0.452 * f * f)
        for i in range(k + 1):
            b = i * tau / k
            vs.append(site(t, b))
            silk = 0.45 + 0.55 * sin(4.27 * b + 0.63 * t + sin(t * 1.739))
            streak = 0.69 + 0.13 * cos(t * 36.4 + 0.61 * b) + 0.129 * sin(11 * b + t * 0.376)
            val = 0.927 + 0.056 * cos(12 * t) + 0.057 * sin(7 * b + 3 * t)
            detail = max(0, cos(19.3 * t + 2.731 * cos(b) + 0.221 * sin(9 * b))) ** 2
            gold = 0.317 * (0.5 + 0.5 * cos(b - 0.177)) + 0.363 * detail
            c = between(
                scale(0xAFDBCF, 1.0),
                scale(0xFFF3DD, 1.0),
                min(1, max(0, silk * 0.332 + streak * 0.823)),
            )
            c = between(c, scale(0xDE815C, 0.91), gold)
            colors.append(tuple(c * val))
            uv.append((b * 0.894, t * 0.821))
            if i and j:
                a = j * (k + 1) + i
                fs.append((a - k - 2, a - k - 1, a, a - 1))
    h.part("Nacre", vs, fs, colors=colors, uv=uv, smooth=True)
    # Deep aperture, with a dark teal copper lining and a pair of raised rims.
    for j, l in enumerate([0.0, 0.26, 0.438, 0.716, 1.28]):
        vs = []
        fs = []
        for i in range(k + 1):
            b = i * tau / k
            for w in [l, [0.26, 0.438, 0.716, 1.28, 1.712][j]]:
                vs.append(site(0, b, -w) - V((0.421 * w, 0.371 * w, 0)))
            if i:
                fs.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        h.part(A if j == 2 else E, vs, fs, white if j == 2 else green, smooth=True)
    for t, b, rad, m in [
        (0, -0.042, 0.148, G),
        (0.057, 0.014, 0.052, B),
        (0.084, 0.028, 0.016, G),
        (0, -0.26, 0.046, G),
    ]:
        h.tube([site(t, tau * i / 81, b) for i in range(82)], rad, white, m, n=11)
    h.finish()
    # An oval fanlight closes the mouth of the shell behind the organ.
    a = s["lip"]
    q = Q(Z, a + pi / 2) @ Q(Y, pi / 2)
    p = V(s["at"]) + V((s["outer"] * cos(a), s["outer"] * sin(a), 0))
    h = Model("GlassFan", p - q @ Z * 0.361, q)
    h.ring((0, 0, -0.426), 2.782, 1.117, 0.171, pine, E, n=51)
    h.rod((0, 0, -0.477), (0, 0, -0.301), 1.32, white, "BlueGlass", n=60)
    h.ball((0, 0, -0.249), (2.428, 2.129, 0.297), white, "Pearl", n=47, k=11)
    for i in range(24):
        b = i * tau / 24
        path = [
            polar(0.333 + 1.735 * t, b + 0.359 * sin(pi * t), 0.169 - 0.361 * t * t)
            for t in (j / 18 for j in range(19))
        ]
        h.tube(path, 0.044, white, B, n=6)
        if i % 2 == 0:
            h.ball(
                polar(1.367, b + 0.273, 0.073),
                (0.371, 0.124, 0.071),
                white,
                "CoralGlass",
                Q(Z, b + 0.117),
                n=11,
                k=6,
            )
    h.ball((0, 0, 0.117), (0.317, 0.317, 0.176), white, G, n=16, k=8)
    for rim in [0.411, 1.008, 1.943, 2.107]:
        h.pipe((0, 0, 0.154 - 0.082 * rim * rim), rim, 0.041, white, G, n=49)
    h.finish()


def seams():
    h = Model("Bands", dims["shell"]["at"])
    # Dark marine enamel, gilded longitudinal welts and little brass studs.
    for sign in [1, -1]:
        for b, w, m, c in [
            (1.673, 0.053, A, white),
            (2.546, 0.041, G, white),
            (0.743, 0.025, G, white),
            (1.669, 0.021, G, white),
        ]:
            path = []
            rs = []
            for i in range(291):
                t = 0.031 + 14.732 * i / 290
                p = radius(t)
                path.append(site(t, sign * b, 0.052 if w == 0.021 else 0.006))
                rs.append(w * (p / 2.727) ** 0.682)
            h.tube(path, rs, c, m, n=7)
    for i in range(41):
        t = 0.153 + 0.278 * i
        rho = radius(t)
        f = (rho / 4) ** 0.664

        def seam(b, o=0):
            return site(t + 0.058 * sin(b * 1.467) + o, b, 0.012 * f)

        # Each chamber is bound by a curving bronze hoop.
        for off, rad, m, c in [
            (0, 0.069, A, white),
            (-0.018, 0.023, G, white),
            (0.019, 0.018, B, white),
        ]:
            h.tube([seam(tau * j / 36, off) for j in range(37)], rad * f, c, m, n=5)
        for sign in [-1, 1]:
            for b in [0.657, 0.774, 1.672, 2.491]:
                p = seam(b * sign)
                h.ball(p, (0.091 * f, 0.086 * f, 0.098 * f), white, G, n=7, k=4)
        if i > 24:
            continue
        # Windows set into the shell. Each rim follows the local tangent.
        for sign in [-1, 1]:
            b = 1.314 * sign
            p = site(t + 0.127, b, 0.042 * f)
            u = (site(t + 0.142, b) - site(t + 0.112, b)).normalized()
            v = (site(t + 0.127, b + 0.05) - site(t + 0.127, b - 0.05)).normalized()
            normal = v.cross(u).normalized()
            q = Z.rotation_difference(normal)
            size = min(0.344, rho * 0.094)
            h.rod(p - normal * size * 0.39, p + normal * 0.029, size, ink, C, n=18)
            h.ball(
                p + normal * 0.026,
                (size * 0.866, size * 0.871, size * 0.143),
                white,
                "Pearl" if i % 3 != 1 else "SeaFire",
                q,
                n=16,
                k=6,
            )
            h.pipe(p + normal * 0.029, size * 0.932, 0.142 * size, white, B, q, n=21, k=6)
            h.pipe(p + normal * 0.035, size * 0.763, 0.043 * size, white, G, q, n=18, k=5)
            if size > 0.147:
                for l in [u, v]:
                    h.rod(
                        p - size * 0.84 * l + normal * size * 0.283,
                        p + size * 0.84 * l + normal * size * 0.283,
                        0.019,
                        white,
                        B,
                        n=7,
                    )
    h.finish()


def iris():
    x, y, z = dims["shell"]["at"]
    h = Model("Porthole", (x, y, z))
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.05, -0.317),
            (0.649, 0.133),
            (0.913, 0.666),
            (0.875, 1.171),
            (1.023, 1.211),
            (0.997, 1.351),
            (0.682, 1.361),
            (0.68, 0.699),
        ],
        white,
        n=57,
    )
    h.rod((0, 0, 1.166), (0, 0, 1.341), 0.934, white, "SeaFire", n=48)
    for j, rad in enumerate([1.057, 0.916, 0.853]):
        h.pipe((0, 0, 1.341), rad, 0.029, white, G, n=51)
    for j in range(18):
        a = tau * j / 18
        p = polar(1.053, a, 1.334)
        h.ball(p, (0.061, 0.058, 0.071), white, G, n=8, k=5)
    h.finish()
    h = Model("Iris", (x, y, z + 1.471))
    for j in range(8):
        a = tau * j / 8
        path = [
            polar(0.211 + 0.597 * sin(t * pi), a + 0.55 * (t - 0.5), 0)
            for t in (i / 21 for i in range(22))
        ]
        h.tube(path, 0.023, white, G, n=6)
        h.ball(polar(0.501, a, 0), (0.211, 0.059, 0.052), white, "Wick", Q(Z, a), n=14, k=6)
    h.rod((0, 0, -0.042), (0, 0, 0.068), 0.24, white, B, n=21)
    h.ball((0, 0, 0.052), (0.163, 0.163, 0.134), white, "Pearl", n=13)
    h.finish()


def build():
    casing()
    seams()
    iris()
