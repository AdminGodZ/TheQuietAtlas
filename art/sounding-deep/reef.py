"""Rock pools the tide can climb, three scallops, and the mast of the moon."""

from math import sin, cos, pi, tau, atan2, hypot
from random import Random
import numpy as np
from studio import V, Q, X, Y, Z, Model, white, UP, dims, TIM, B, G, C, I, D
from nautilus import cream, green, E, A
from coast import Shore, Rock
from sculpt import Clay, noise, ramp, bell, unit
from paint import linear, field, mix, rgb, maps
from ornament import blossom

r = Random(6151)
dry = [0x5A6576, 0x455868, 0x514F69, 0x786676]
wet = [0x344554, 0x395164, 0x373A49, 0x2E3D51]
lichen = [0x34665C, 0x61804D, 0x2D7560]
seabed = -1.62


def extras(surface):
    # Old, soft moonlight with darker seas and a few bright craters.
    x, y, f, dot = field(768, 384)
    seas = np.clip(0.62 + 1.9 * f(4, 7) + 0.7 * f(11, 15), 0, 1)
    rim, pit = np.zeros_like(x), np.zeros_like(x)
    rng = np.random.default_rng(12)
    for i in range(74):
        w = 0.012 + 0.05 * rng.random() ** 3
        u, v0 = rng.random(), 0.12 + 0.76 * rng.random()
        dx = np.abs(x - u)
        dx = np.minimum(dx, 1 - dx) * 2 * np.sin(np.pi * v0)
        d = np.hypot(dx, y - v0) / w
        rim += np.exp(-28 * (d - 1) ** 2)
        pit += np.clip(1 - d, 0, 1) ** 0.5
    rays = np.clip(rim, 0, 1)
    glow = mix(rgb(0x7F8CB0), rgb(0xFFF4DA), seas) * (
        0.9 + 0.05 * dot + 0.2 * rays - 0.24 * np.clip(pit, 0, 1)
    )[..., None]
    pits = rays - np.clip(pit, 0, 1)
    surface(
        "Moonstone",
        textures=maps(
            "Moon", glow, 0.5 * seas + 0.4 * pits + 0.1 * dot, 0.62 + 0.1 * seas, np.zeros_like(x)
        ),
        strength=0.8,
    )


def brim(rim):
    s = dims["sea"]
    return s["low"] + s["step"] * (rim + 0.5)


def survey():
    """Pools with the height their water keeps, and the channels between them."""
    s = dims["reef"]
    pools = [dict(x=x, z=z, r=w, rest=9) for x, z, w in s["pools"]]
    ways = []
    for a, b, rim in s["gates"]:
        p, q = pools[a], pools[b]
        for o in (p, q):
            o["rest"] = min(o["rest"], brim(rim))
        d = np.array((q["x"] - p["x"], q["z"] - p["z"]))
        length = np.linalg.norm(d)
        d = d / length
        middle = (p["r"] + length - q["r"]) / 2
        ways.append(
            dict(
                a=p, b=q, rim=rim, way=d, length=length, middle=middle,
                x=p["x"] + d[0] * middle, z=p["z"] + d[1] * middle,
            )
        )
    for i, p in enumerate(pools):
        p["shell"] = i in s["homes"]
        p["top"] = p["rest"] + 0.17
        p["open"] = [atan2(*(o["way"][::-1] * (1 if o["a"] is p else -1))) for o in ways if p in (o["a"], o["b"])]
    return pools, ways


def bedrock(pools, ways, w):
    """One shelf of rock with the pools and channels cut into it."""
    c = Clay((-7.7, seabed, 6.0), (9.4, 1.0, 14.4), 0.078)
    x, y, z = c.p[..., 0], c.p[..., 1], c.p[..., 2]
    ragged = 0.11 * noise(c.p, 0.71) + 0.05 * noise(c.p, 0.23, 4)
    for p in pools:
        d = np.hypot(x - p["x"], z - p["z"])
        c.add(np.maximum((d - p["r"] - 0.34 + ragged - 0.42 * (p["top"] - y)) * 0.84, y - p["top"] + ragged * 0.6), 0.22)

    def halves(o):
        u = (x - o["a"]["x"]) * o["way"][0] + (z - o["a"]["z"]) * o["way"][1]
        v = np.abs((x - o["a"]["x"]) * o["way"][1] - (z - o["a"]["z"]) * o["way"][0])
        yield o["a"], np.maximum(-u, u - o["middle"]), v
        yield o["b"], np.maximum(o["middle"] - u, u - o["length"]), v

    for o in ways:
        for p, span, v in halves(o):
            c.add(
                np.maximum(
                    np.maximum((v - w - 0.29 + ragged - 0.38 * (p["top"] - y)) * 0.86, span - 0.04),
                    y - p["top"] + ragged * 0.6,
                ),
                0.16,
            )
    for p in pools:
        d = np.hypot(x - p["x"], z - p["z"])
        floor = p["rest"] - 0.47 + 0.05 * noise(c.p, 0.34, 7)
        c.cut(np.maximum(d - p["r"] + 0.3 * ragged - 0.12 * (y - floor), floor - y), 0.07)
    for o in ways:
        v0 = np.abs((x - o["x"]) * o["way"][1] - (z - o["z"]) * o["way"][0])
        for p, span, v in halves(o):
            floor = p["rest"] - 0.4 + 0.04 * noise(c.p, 0.29, 9)
            c.cut(np.maximum(np.maximum(v - w + 0.25 * ragged, span + 0.03), floor - y), 0.05)
        # Above the boards nothing may stand in the way of a float.
        u = (x - o["x"]) * o["way"][0] + (z - o["z"]) * o["way"][1]
        c.cut(np.maximum(np.maximum(v0 - w, np.abs(u) - 0.24), brim(o["rim"]) - 0.06 - y), 0.03)
    points, faces, normals = c.skin(31000)
    p = points
    # Wet below the high-water mark, pale sand in the pools, a white line of
    # barnacles where the sea stands longest, and moss on what stays dry.
    up = normals[:, 1]
    tone = 0.5 + 0.5 * noise(p, 0.52, 3)
    colour = np.array([linear(v) for v in (0x2E4152, 0x55677A, 0xC9C2A4, 0x2F7D6A, 0xE8E1CC)])
    base = colour[0] + (colour[1] - colour[0]) * tone[:, None]

    def lay(k, weight):
        nonlocal base
        base = base + (colour[k] - base) * np.clip(weight, 0, 1)[:, None]

    low = p[:, 1]
    lay(3, 0.75 * ramp(0.35, 0.9, up) * ramp(-0.2, 0.6, noise(p, 0.37, 5)))
    lay(4, 0.62 * bell(low, -0.4, 0.05) * ramp(0.1, 0.5, noise(p, 0.09, 6)) * ramp(0.8, 0.3, up))
    for q in pools:
        d = np.hypot(p[:, 0] - q["x"], p[:, 2] - q["z"])
        lay(2, 0.86 * ramp(q["r"], q["r"] - 0.2, d) * ramp(q["rest"] - 0.2, q["rest"] - 0.36, low))
    base *= (0.66 + 0.34 * ramp(-1.0, 0.3, low))[:, None] * (0.93 + 0.09 * noise(p, 0.06, 8))[:, None]
    return p, faces, base


def shelf():
    s = dims["reef"]
    w = s["trough"]
    pools, ways = survey()
    h = Model("Reef")
    points, faces, colour = bedrock(pools, ways, w)
    h.part("Basalt", points, faces, colors=[tuple(k) for k in colour], smooth=True)
    q = Shore(h, Rock(dry, wet, lichen), 7717)

    def clear(x, z, size):
        """Keep the boulders out of the water the floats travel on."""
        for p in pools:
            if hypot(x - p["x"], z - p["z"]) < p["r"] + size * 0.92:
                return False
        for o in ways:
            u = (x - o["a"]["x"]) * o["way"][0] + (z - o["a"]["z"]) * o["way"][1]
            v = abs((x - o["a"]["x"]) * o["way"][1] - (z - o["a"]["z"]) * o["way"][0])
            if 0 < u < o["length"] and v < w + size * 1.12:
                return False
        return True

    for p in pools:
        n = 8 if p["shell"] else 10
        for i in range(n):
            a = tau * i / n + r.uniform(-0.13, 0.13)
            behind = 0.5 - 0.5 * sin(a)
            size = r.uniform(0.3, 0.52)
            top = p["top"] + (0.02 + 0.2 * behind) * r.uniform(0.3, 1.2)
            if p["shell"]:
                size *= 0.8
                top = p["top"] - 0.04
            d = p["r"] + size * r.uniform(0.98, 1.12)
            x, z = p["x"] + d * cos(a), p["z"] + d * sin(a)
            if clear(x, z, size):
                tall = r.uniform(0.26, 0.42)
                q.block((x, top - tall, z), (size, tall, size * r.uniform(0.8, 1.1)), r.choice(dry), r.choice([6, 7, 8]), 0.5, 0.24)
            # A second course further down breaks the slope to the sea floor.
            if i % 2 or p["top"] < -0.2:
                continue
            d = p["r"] + r.uniform(0.7, 0.95)
            x, z = p["x"] + d * cos(a + 0.24), p["z"] + d * sin(a + 0.24)
            size = r.uniform(0.42, 0.68)
            tall = r.uniform(0.4, 0.62)
            if clear(x, z, size):
                q.block((x, min(p["top"] - 0.5, -0.55) - tall * r.uniform(0.35, 0.9), z), (size, tall, size), r.choice(wet), 7, 0.2, 0.24)
    # Two dressed posts hold the boards of every gate. Each board is as high
    # as one step of the tide, so their number is the mark that opens them.
    for o in ways:
        across = V((-o["way"][1], 0, o["way"][0]))
        turn = Q(Y, atan2(-across.z, across.x))
        at = V((o["x"], 0, o["z"]))
        top = brim(o["rim"])
        step = dims["sea"]["step"]
        for side in (-1, 1):
            p = at + across * side * (w + 0.13)
            h.box(p + Y * -0.16, (0.225, 2.5, 0.225), 0x7E8FA0, "Basalt", 0.045, turn)
            h.box(p + Y * 1.12, (0.29, 0.1, 0.29), 0x9FB0BC, "Basalt", 0.035, turn)
            h.box(p + Y * 0.99, (0.255, 0.035, 0.255), white, B, 0.01, turn)
        for k in range(o["rim"] + 1):
            h.box(
                at + Y * (top - step * (k + 0.5)),
                (2 * w + 0.06, step * 0.955, 0.1),
                0xE8D9B4 if k % 2 == 0 else 0x2F7F7A,
                E,
                0.018,
                turn,
            )
            for side in (-1, 1):
                for face in (-1, 1):
                    h.bolt(
                        at + across * side * (w - 0.12) + Y * (top - step * (k + 0.5))
                        + V((o["way"][0], 0, o["way"][1])) * face * 0.052,
                        0.03,
                        B,
                        Q(Y, atan2(o["way"][0] * face, o["way"][1] * face)),
                    )
        h.box(at + Y * (top - step * (o["rim"] + 1) - 0.3), (2 * w + 0.1, 0.62, 0.2), wet[1], "Basalt", 0.04, turn)
    # Kelp holds on to the seaward side.
    for p in pools:
        for j in range(16):
            a = r.uniform(0, tau)
            d = p["r"] + r.uniform(0.5, 1.0)
            x, z = p["x"] + d * cos(a), p["z"] + d * sin(a)
            if not clear(x, z, 0.12):
                continue
            y = p["top"] - 0.42 * (d - p["r"]) / 0.42 - 0.12
            for k in range(4):
                b = a + r.uniform(-0.9, 0.9)
                long = r.uniform(0.3, 0.62)
                h.tube(
                    [
                        V((x + 0.05 * k, y, z))
                        + V((cos(b), 0, sin(b))) * long * t * 0.8
                        + Y * (0.12 * sin(pi * t) - 0.55 * long * t * t)
                        for t in (0, 0.3, 0.65, 1)
                    ],
                    [0.018, 0.034, 0.03, 0.006],
                    r.choice([0x5B6B2C, 0x7B7230, 0x3E6A3C, 0x8A5A2E]),
                    "Reeds",
                    n=5,
                )
    h.finish()


def valve(h, at, size, rot, tone, ribs=9, bowl=0.24, thick=0.035, spread=1.32):
    """One ribbed half of a scallop. Its hinge is at the origin, it opens along +Z."""
    at = V(at)
    n, k = ribs * 6, 14
    vs, colours, fs = [], [], []
    for face in (1, 0):
        for j in range(k + 1):
            u = j / k
            for i in range(n + 1):
                f = 2 * i / n - 1
                a = f * spread * (0.45 + 0.55 * min(1, u * 1.7))
                rib = 0.5 + 0.5 * cos(pi * f * ribs)
                rim = 1 - 0.16 * f**4 + 0.035 * rib * u**3
                d = size * u * rim
                dome = bowl * size * sin(pi * u) ** 0.8 * (1 - 0.55 * f * f)
                y = -dome + size * (0.05 * rib * u**0.7) - (0 if face else thick)
                vs.append(at + rot @ V((d * sin(a), y, d * cos(a))))
                shine = 0.8 + 0.2 * rib
                growth = 0.93 + 0.07 * cos(u * 31)
                pale = np.array(linear(cream))
                deep = np.array(linear(tone))
                blend = (0.15 + 0.75 * u * u) * (0.55 + 0.45 * (1 - rib))
                colours.append(tuple((pale + (deep - pale) * blend) * shine * growth * (1 if face else 0.7)))
    row = n + 1
    base = (k + 1) * row
    for j in range(k):
        for i in range(n):
            a = j * row + i
            fs.append((a, a + row, a + row + 1, a + 1))
            b = base + a
            fs.append((b, b + 1, b + row + 1, b + row))
    for i in range(n):
        a = k * row + i
        fs.append((a, a + base, a + base + 1, a + 1))
    for j in range(k):
        a, b = j * row, j * row + n
        fs.append((a, a + base, a + base + row, a + row))
        fs.append((b, b + row, b + base + row, b + base))
    h.part("Enamel", vs, fs, colors=colours, smooth=True)


def scallops():
    s = dims["reef"]
    pools, ways = survey()
    for i, place in enumerate(s["homes"]):
        p = pools[place]
        tone = s["colors"][i]
        at = (p["x"], p["rest"], p["z"])
        # The lower half lies in the rock. It faces a way that lets it open wide.
        face = s["faces"][i]
        h = Model("Scallop" + str(i), at, Q(Y, face))
        valve(h, (0, 0.18, -0.62), 1.24, Q(X, 0.16), tone, bowl=0.3, thick=0.05)
        for side in (-1, 1):
            h.ball((side * 0.17, 0.2, -0.66), (0.17, 0.1, 0.13), cream, E, Q(Y, side * 0.4), n=14, k=8)
        h.finish()
        h = Model("Fan" + str(i))
        valve(h, (0, 0, 0), 1.2, Q(X, 0), tone, bowl=-0.2, thick=0.045)
        h.rod((-0.24, 0, -0.01), (0.24, 0, -0.01), 0.05, white, B, n=14)
        for side in (-1, 1):
            h.ball((side * 0.25, 0, -0.01), (0.066, 0.066, 0.066), white, G, n=12, k=7)
        h.finish()


def floats():
    """Fishing floats of blown glass, netted in rope."""
    h = Model("Float")
    w = 0.375
    h.ball((0, 0, 0), (w, w, w), white, "Pearl", n=40, k=24)
    for i in range(6):
        a = pi * i / 6
        h.tube(
            [
                (w * 1.02 * cos(a) * sin(t), w * 1.02 * cos(t), w * 1.02 * sin(a) * sin(t))
                for t in np.linspace(0.25, tau + 0.25, 41)
            ],
            0.0135, 0xD9BE8A, D, n=6,
        )
    for y in (-0.2, 0, 0.2):
        h.pipe((0, y, 0), (w * w - y * y) ** 0.5 * 1.02, 0.0135, 0xD9BE8A, D, UP, n=40, k=6)
    h.turn(
        B, (0, w - 0.035, 0),
        [(0.15, 0), (0.16, 0.03), (0.135, 0.066), (0.09, 0.083), (0.075, 0.12), (0.03, 0.135)],
        white, UP, n=24,
    )
    h.pipe((0, w + 0.142, 0), 0.052, 0.014, white, G, n=18)
    h.finish()


def mast():
    """The moon rides on a mast with one mark for every step of the tide."""
    s = dims["moon"]
    x, y, z = s["at"]
    marks = dims["sea"]["marks"]
    top = s["low"] + s["step"] * marks - y
    h = Model("MoonMast", s["at"])
    q = Shore(h, Rock(dry, wet, lichen), 311)
    # The turquoise shell opens right beside it, so its rock leans away.
    q.block((0.16, -0.78, -0.06), (0.58, 0.68, 0.54), 0x4A5D6E, 11, 0.5)
    q.block((0.74, -0.95, 0.24), (0.42, 0.5, 0.42), None, 9, 0.4)
    for width, height, base, tone, mat in [
        (0.84, 0.15, -0.075, 0x6B7C8B, "Basalt"),
        (0.68, 0.16, 0.08, 0x57687A, "Basalt"),
    ]:
        h.box((0, base, 0), (width, height, width), tone, mat, 0.045)
    h.turn(
        B, (0, 0.15, 0),
        [(0.29, 0), (0.3, 0.04), (0.2, 0.09), (0.15, 0.2), (0.17, 0.25), (0.115, 0.3)],
        white, UP, n=30,
    )
    # A slim striped pole. The moon hangs in front of it and never touches it.
    count = 34
    for i in range(count):
        a, b = 0.4 + (top + 0.35) * i / count, 0.4 + (top + 0.35) * (i + 1) / count
        h.rod((0, a, 0), (0, b, 0), 0.085 - 0.02 * i / count, cream if i % 4 < 2 else green, E, 0.085 - 0.02 * (i + 1) / count, n=18)
    for k in range(marks + 1):
        at = s["low"] + s["step"] * k - y
        h.pipe((0, at, 0), 0.1, 0.026, white, G, UP, n=24)
        for side in (-1, 1):
            h.rod((side * 0.09, at, 0), (side * 0.6, at, 0), 0.021, white, B, n=8)
            h.ball((side * 0.61, at, 0), (0.035, 0.035, 0.035), white, G, n=10, k=6)
    end = top + 0.76
    h.turn(
        B, (0, end - 0.05, 0),
        [(0.075, 0), (0.15, 0.03), (0.16, 0.08), (0.09, 0.13), (0.05, 0.2)],
        white, UP, n=24,
    )
    h.pipe((0, end + 0.32, 0), 0.17, 0.024, white, B, n=30)
    for i in range(8):
        a = tau * i / 8
        h.rod(
            (0.05 * cos(a), end + 0.32 + 0.05 * sin(a), 0),
            ((0.29 if i % 2 == 0 else 0.22) * cos(a), end + 0.32 + (0.29 if i % 2 == 0 else 0.22) * sin(a), 0),
            0.03, white, G, 0.004, n=8,
        )
    h.ball((0, end + 0.32, 0), (0.075, 0.075, 0.05), white, "Pearl", n=16, k=10)
    # Stays, so that it looks as if it would survive a gale.
    for a in (0.9, 2.3, 4.0, 5.4):
        foot = V((0.42 * cos(a), 0.17, 0.42 * sin(a)))
        h.rod(foot, (0.02 * cos(a), 1.5, 0.02 * sin(a)), 0.012, 0xC9A66B, D, n=6)
        h.pipe(foot, 0.035, 0.012, white, B, n=12)
    h.finish()
    w = s["radius"]
    h = Model("Moon")
    h.ball((0, 0, 0), (w, w, w), white, "Moonstone", Q(X, -0.2), n=56, k=34)
    h.finish()
    h = Model("Cradle")
    # A crescent of gilded brass that carries the moon up and down the mast.
    n = 46
    vs, fs = [], []
    for i in range(n + 1):
        f = i / n
        a = pi * (1.03 + 0.94 * f)
        fat = 0.012 + 0.15 * sin(pi * f) ** 0.8
        for depth, inner in ((0.055, 0), (0.055, 1), (-0.055, 1), (-0.055, 0)):
            d = w + 0.05 + inner * fat
            vs.append((d * cos(a), d * sin(a), depth * (0.35 + 0.65 * sin(pi * f))))
        if i:
            for j in range(4):
                p, q2 = 4 * (i - 1) + j, 4 * (i - 1) + (j + 1) % 4
                fs.append((p, p + 4, q2 + 4, q2))
    fs += [(0, 1, 2, 3), (4 * n + 3, 4 * n + 2, 4 * n + 1, 4 * n)]
    h.part(G, vs, fs, white, smooth=False)
    for side in (-1, 1):
        h.ball((side * (w + 0.055), -0.03, 0), (0.05, 0.05, 0.05), white, B, n=14, k=8)
    h.rod((0, -w - 0.21, 0), (0, -w - 0.33, 0), 0.02, white, B, n=10)
    h.pipe((0, -w - 0.43, 0), 0.1, 0.022, white, G, n=26)
    h.tube([(0, -w - 0.53, 0), (0.01, -w - 0.66, 0.01), (0, -w - 0.78, 0)], [0.02, 0.05, 0.03], 0xB5384C, D, n=10)
    # The shoe behind it runs down the front of the mast, clear of its rings.
    h.box((0, -w - 0.03, -w - 0.03), (0.12, 0.14, 0.045), white, B, 0.015)
    h.rod((0, -w - 0.06, -w - 0.02), (0, -w - 0.1, -0.03), 0.034, white, B, n=12)
    h.finish()


def build():
    shelf()
    scallops()
    floats()
    mast()
