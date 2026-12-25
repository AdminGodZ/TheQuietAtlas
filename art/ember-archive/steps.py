"""Basalt steps, the lava channel with its sluices, three fire bowls and the horn."""

from math import cos, sin, pi, tau, sqrt, exp
from random import Random
from studio import Model, V, X, Y, Z, Q, white, scale, UP, SIDE, polar, dims, bez, B, G, I, C
from dragon import E, A, F, deep, verdigris, red
from ornament import lantern
from rim import escarpment, char, dark

r = Random(2207)
s = dims
ROW = sqrt(0.75)


def mix(a, b, t):
    p = [(a >> k & 255, b >> k & 255) for k in (16, 8, 0)]
    return sum(int(u + (v - u) * t) << k for (u, v), k in zip(p, (16, 8, 0)))


# The stone pales as it leaves the reach of the sea, so height reads from afar.
def tone(height):
    stops = [0x2E4A5C, 0x4C5A74, 0x6D6784, 0x8D7B8D, 0xAF938F, 0xCDA992]
    t = max(0, min(4.999, height * 5 / 7))
    return mix(stops[int(t)], stops[int(t) + 1], t % 1)


def cells():
    d = dims["steps"]
    k = 0
    for j, n in enumerate(d["rows"]):
        for i in range(n):
            x = i - (n - 1) / 2
            y = d["at"][1] + d["heights"][k] * d["step"] - x * d["lean"][0] - j * d["lean"][1]
            yield k, d["heights"][k], V(
                (d["at"][0] + x * d["pitch"], y, d["at"][2] + j * d["pitch"] * ROW)
            )
            k += 1


def column(h, at, radius, level, step, base, broken=0.0):
    """One cooled column. Its joints lie exactly one step apart, like a ruler."""
    n = 18
    corner = [r.uniform(0.968, 1.004) for _ in range(6)]
    phase = pi / 6 + r.uniform(-0.013, 0.013)

    def ring(y, w, k, dx, dz, hue):
        for i in range(n):
            c, side = divmod(i, 3)
            a = phase + c * pi / 3 + (side - 1) * (0.075 if side != 2 else 0.075)
            q = radius * corner[c] * w * (0.988 if side != 1 else 1.0)
            vs.append((at.x + dx + q * cos(a), y, at.z + dz + q * sin(a)))
            cs.append(scale(hue, k * r.uniform(0.94, 1.05)))

    vs = []
    fs = []
    cs = []
    rings = 0
    hue = tone(level)
    joints = max(1, int((at.y - base) / step) + 1)
    for j in range(joints, -1, -1):
        lo = max(base, at.y - (j + 1) * step)
        hi = at.y - j * step
        if hi <= base + 0.02:
            continue
        dx, dz = r.uniform(-0.007, 0.007), r.uniform(-0.007, 0.007)
        shade = r.uniform(0.86, 1.06)
        wet = 0.58 + 0.42 * min(1, max(0, (hi - 0.02) / 0.42))
        loops = [(lo + 0.004, 0.948, 0.3), (lo + 0.026, 0.989, 0.74), (hi - 0.061, 1, 0.97)]
        loops += [(hi - 0.021, 0.992, 1.12), (hi - 0.004, 0.952, 0.66 if j else 1.42)]
        for y, w, k in loops:
            ring(y, w, k * shade * wet, dx, dz, hue)
            rings += 1
    # The top is worn into a shallow dish with a pale, chipped edge.
    for w, dy, k in [(0.895, 0.0, 1.31), (0.81, -0.011, 1.02), (0.55, -0.02, 0.9), (0.26, -0.023, 0.86)]:
        ring(at.y + dy - broken * r.random(), w, k, 0, 0, hue)
        rings += 1
    for j in range(rings - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    fs.append(tuple(reversed(range((rings - 1) * n, rings * n))))
    h.part("Scoria", vs, fs, colors=cs)


def causeway():
    d = dims["steps"]
    h = Model("Causeway")
    spots = []
    for k, level, p in cells():
        column(h, p, d["radius"], level, d["step"], -0.62)
        spots.append(p)
    # Drowned and broken stumps carry the slope into the water. They stay well
    # below the steps, dark and ragged, so nobody counts them as part of it.
    for j in range(-1, 6):
        for i in range(-6, 7):
            x = d["at"][0] + (i + (0 if j % 2 else 0.5)) * d["pitch"]
            z = d["at"][2] + j * d["pitch"] * ROW
            away = min((V((x, 0, z)) - V((p.x, 0, p.z))).length for p in spots)
            if away < 0.9 or away > 2.7 or z < 6.9 or x < -2.9:
                continue
            if r.random() < 0.12 + 0.24 * (away - 0.9):
                continue
            y = r.uniform(-0.16, 0.13) - 0.07 * (away - 0.9)
            escarpment(h, x, z, -0.7, y, r.uniform(0.49, 0.68), tilt=0.19, colour=r.choice(char))
            if r.random() < 0.45:
                a = r.random() * tau
                escarpment(
                    h,
                    x + 0.71 * cos(a),
                    z + 0.71 * sin(a),
                    -0.7,
                    y - r.uniform(0.02, 0.12),
                    r.uniform(0.16, 0.29),
                    tilt=0.4,
                    colour=r.choice(dark),
                )
    # A rough retaining course ties the first row to the hillside.
    for i in range(11):
        x = -0.86 + 0.71 * i
        escarpment(
            h, x, 5.36 + 0.07 * sin(i * 2.6), -0.6, r.uniform(0.52, 0.86), 0.43, tilt=0.11
        )
    h.finish()


def sweep(h, path, profile, colour, m):
    """Extrude a closed (across, up) outline along a path in the channel plane."""
    n = len(profile)
    vs = []
    for j, p in enumerate(path):
        a = (V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])).normalized()
        up = V((-a.y, a.x, 0))
        vs.extend(V(p) + Z * u + up * w for u, w in profile)
    fs = [tuple(range(n)), tuple(reversed(range(len(vs) - n, len(vs))))]
    for j in range(len(path) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    h.part(m, vs, fs, colour)


def sluices():
    d = dims["steps"]
    return [d["at"][0] + (c - 2) * d["pitch"] for c in d["sluices"]]


def channel():
    t = dims["steps"]["trough"]
    y, z = t["y"], t["z"]
    h = Model("Channel")
    fall = [(-2.47, y + 0.73, z), (-1.9, y + 0.53, z), (-1.36, y + 0.3, z), (-0.97, y + 0.1, z)]
    line = fall + [(t["from"], y + 0.012, z), (t["to"], y, z)]
    # Floor and hillside wall are one casting. The seaward wall has four gaps.
    sweep(
        h,
        line,
        [(-0.39, -0.1), (0.33, -0.1), (0.33, -0.02), (-0.27, -0.02), (-0.27, 0.31), (-0.39, 0.31)],
        white,
        A,
    )
    front = [(0.27, -0.09), (0.39, -0.09), (0.39, 0.31), (0.27, 0.31)]
    sweep(h, fall + [(t["from"], y + 0.012, z)], front, white, A)
    edges = [t["from"]] + [x + e * 0.19 for x in sluices() for e in (-1, 1)] + [t["to"]]
    for a, b in zip(edges[::2], edges[1::2]):
        sweep(h, [(a, y, z), (b, y, z)], front, white, A)
        for e in [0.02, 0.98]:
            x = a + (b - a) * e
            h.rod((x, y - 0.08, z + 0.4), (x, y + 0.29, z + 0.4), 0.026, white, F, n=9)
        count = max(1, round((b - a) / 0.29))
        for i in range(count):
            x = a + (b - a) * (i + 0.5) / count
            h.ball((x, y + 0.12, z + 0.392), (0.046, 0.062, 0.027), white, G, n=9, k=5)
        h.tube([(a - 0.01, y + 0.325, z + 0.33), (b + 0.01, y + 0.325, z + 0.33)], 0.044, white, F, 8)
        h.beam((a, y - 0.055, z + 0.4), (b, y - 0.055, z + 0.4), 0.05, 0.035, white, B, 0.006)
    for side in [-0.33, 0.33]:
        path = [V(p) + V((0, 0.325, side)) for p in (fall if side > 0 else line)]
        h.tube(path + ([V((t["from"], y + 0.33, z + side))] if side > 0 else []), 0.046, white, F, 8)
    h.box((t["to"] + 0.03, y + 0.11, z), (0.12, 0.44, 0.8), white, B, 0.03)
    h.pipe((t["to"] + 0.1, y + 0.13, z), 0.15, 0.03, white, F, SIDE, n=22)
    h.ball((t["to"] + 0.1, y + 0.13, z), (0.06, 0.11, 0.11), white, "Heat", n=14)
    for j in range(12):
        x = -0.4 + 0.55 * j
        if x < t["to"] - 0.1:
            h.beam((x, y - 0.125, z - 0.41), (x, y - 0.125, z + 0.41), 0.07, 0.06, white, B, 0.01)
    # Cast posts with scrolled brackets stand clear of every sluice.
    for x, foot in [(-1.28, 0.62), (0.98, 0.34), (2.6, 0.34), (4.47, 0.34), (5.73, 0.34)]:
        head = y - 0.15 if x > -1 else y + 0.13
        length = head - foot
        h.turn(
            B,
            (x, foot, z),
            [
                (0.19, -0.5),
                (0.21, 0.02),
                (0.15, 0.09),
                (0.105, 0.17),
                (0.078, 0.46),
                (0.07, length - 0.34),
                (0.095, length - 0.27),
                (0.075, length - 0.22),
                (0.14, length - 0.05),
                (0.16, length),
            ],
            white,
            UP,
            n=16,
        )
        for k in [0.13, length - 0.27]:
            h.pipe((x, foot + k, z), 0.1, 0.021, white, F, UP, n=18)
        for e in [-1, 1]:
            curl = [
                V((x + e * (0.07 + 0.36 * sin(u * pi / 2)), head - 0.42 + 0.4 * (1 - cos(u * pi / 2)), z))
                for u in [k / 8 for k in range(9)]
            ]
            h.tube(curl, [0.034 - 0.002 * k for k in range(9)], white, B, 7)
            h.pipe(curl[-1] + V((-0.05 * e, -0.07, 0)), 0.052, 0.017, white, F, n=14)
    for x in sluices():
        gate(h, x, y, z)
    for x, side in [(-0.36, -1), (2.6, 1), (5.74, 1)]:
        h.tube(
            [(x, y + 0.31, z - 0.34), (x, y + 0.72, z - 0.35), (x, y + 0.86, z - 0.24), (x, y + 0.82, z - 0.12)],
            0.024,
            white,
            B,
            7,
        )
        lantern(h, (x, y + 0.63, z - 0.12), 0.13, "Fire")
    h.finish()


def gate(h, x, y, z):
    t = dims["steps"]["trough"]
    front = z + 0.33
    for e in [-1, 1]:
        h.box((x + e * 0.225, y + 0.28, front + 0.02), (0.075, 0.82, 0.19), white, B, 0.014)
        h.box((x + e * 0.225, y + 0.28, front + 0.12), (0.03, 0.72, 0.03), white, F, 0.008)
        h.ball((x + e * 0.225, y + 0.76, front + 0.02), (0.055, 0.075, 0.055), white, G, n=12, k=7)
    # Two bars leave a slot for the threaded spindle.
    for e in [-1, 1]:
        h.box((x, y + 0.7, front + 0.02 + 0.073 * e), (0.56, 0.1, 0.064), white, B, 0.014)
    h.box((x, y + 0.7, front + 0.13), (0.4, 0.05, 0.03), deep, E, 0.008)
    # A half-round chute carries the stream clear of the casting.
    lip = t["lip"]
    q = Q(X, 0.13)
    mid = V((x, y + 0.13 - 0.045, front + 0.08 + (lip - 0.33) / 2))
    h.ring(mid, 0.205, 0.158, lip - 0.34, white, A, q, n=20, start=pi, sweep=pi, lip=0.012)
    end = mid + q @ V((0, 0, (lip - 0.34) / 2))
    h.pipe(end, 0.182, 0.034, white, F, q, n=20, start=pi, sweep=pi)
    for a in [pi, tau]:
        rim = [mid + q @ V((0.182 * cos(a), 0, u * (lip - 0.34) / 2)) for u in (-1, 1)]
        h.tube(rim, 0.03, white, F, 8)
    # Three gilt claws hold the chute from below.
    for k in range(3):
        a = pi + pi * (k + 1) / 4
        claw = [
            mid + q @ V((w * cos(a), w * sin(a), u))
            for w, u in [(0.21, -0.2), (0.245, -0.05), (0.232, 0.1), (0.19, 0.2)]
        ]
        h.tube(claw, [0.03, 0.036, 0.027, 0.008], white, F, 7)


def moving():
    h = Model("Sluice")
    h.box((0, 0.17, 0), (0.35, 0.34, 0.045), white, I, 0.012)
    h.box((0, 0.17, 0.027), (0.28, 0.26, 0.02), red, E, 0.012)
    h.pipe((0, 0.17, 0.038), 0.075, 0.014, white, F, n=22)
    h.ball((0, 0.17, 0.038), (0.045, 0.045, 0.02), white, "Ruby", n=14)
    h.rod((0, 0.33, 0), (0, 0.74, 0), 0.022, white, G, n=9)
    for k in range(9):
        h.pipe((0, 0.38 + 0.035 * k, 0), 0.023, 0.006, white, B, UP, n=9, k=4)
    h.finish()
    h = Model("Valve")
    h.pipe((0, 0, 0), 0.232, 0.031, red, E, n=36, k=9)
    h.pipe((0, 0, 0.028), 0.232, 0.009, white, F, n=36, k=5)
    for k in range(6):
        a = tau * k / 6
        h.tube(
            [polar(0.05, a), polar(0.13, a + 0.09, 0.012), polar(0.212, a)],
            [0.022, 0.016, 0.02],
            white,
            B,
            7,
        )
        h.ball(polar(0.262, a), (0.028, 0.028, 0.028), white, F, n=9, k=6)
    h.rod((0, 0, -0.15), (0, 0, 0.045), 0.03, white, I, n=11)
    h.rod((0, 0, -0.04), (0, 0, 0.05), 0.062, white, B, n=16)
    h.ball((0, 0, 0.055), (0.043, 0.043, 0.026), white, "Ruby", n=13)
    h.finish()


def brazier():
    """Stands on whatever its column has grown to. The middle stays open to the lava."""
    h = Model("Brazier")
    h.pipe((0, 0.158, 0), 0.52, 0.036, white, B, UP, n=48, k=9)
    h.pipe((0, 0.196, 0), 0.527, 0.022, white, F, UP, n=48, k=7)
    h.pipe((0, 0.121, 0), 0.512, 0.017, white, F, UP, n=48, k=6)
    for k in range(6):
        a = pi / 6 + k * pi / 3
        o = V((cos(a), 0, sin(a)))
        t = V((-sin(a), 0, cos(a)))
        # A talon grips the stone below each cup.
        leg = [o * 0.525 + Y * 0.16, o * 0.585 + Y * 0.12, o * 0.592 + Y * 0.055, o * 0.55 + Y * 0.006]
        h.tube(leg, [0.042, 0.046, 0.034, 0.019], white, B, 9)
        for e in [-1, 1]:
            toe = [o * 0.585 + Y * 0.06, o * 0.6 + t * 0.055 * e + Y * 0.032, o * 0.575 + t * 0.09 * e]
            h.tube(toe, [0.024, 0.019, 0.007], white, F, 6)
        cup = o * 0.53
        h.turn(
            F,
            cup,
            [(0.024, 0.18), (0.034, 0.205), (0.026, 0.225), (0.062, 0.262), (0.075, 0.302), (0.058, 0.302)],
            white,
            UP,
            n=14,
        )
        h.ball(cup + Y * 0.327, (0.055, 0.055, 0.055), white, "Opal", n=14, k=9)
        for i in range(3):
            q = a + (i + 0.5) * pi / 9 + pi / 36
            stud = V((0.553 * cos(q), 0.158, 0.553 * sin(q)))
            h.ball(stud, (0.02, 0.02, 0.02), white, "Ruby" if i == 1 else G, n=9, k=5)
    h.finish()


def horn():
    x, y, z = dims["steps"]["horn"]
    h = Model("Warhorn", (x, y, z))
    h.turn(
        B,
        (0, 0, 0),
        [
            (0.3, -2.3),
            (0.31, -1.62),
            (0.21, -1.52),
            (0.12, -1.42),
            (0.075, -1.1),
            (0.068, -0.52),
            (0.1, -0.44),
            (0.075, -0.38),
            (0.06, -0.2),
        ],
        white,
        UP,
        n=18,
    )
    for k in [-1.56, -1.36, -0.45]:
        h.pipe((0, k, 0), 0.125 if k > -1.5 else 0.25, 0.022, white, F, UP, n=22)
    for e in [-1, 1]:
        fork = [V((0, -0.24, 0)), V((0.1 * e, -0.15, 0.07 * e)), V((0.15 * e, -0.02, 0.1 * e)), V((0.13 * e, 0.12, 0.09 * e))]
        h.tube(fork, [0.045, 0.038, 0.032, 0.022], white, B, 8)
        h.ball(fork[-1], (0.034, 0.045, 0.034), white, F, n=10, k=6)
    # The bell opens towards the dragon on the roof.
    n = 30
    path = [bez(V((0.82, -0.3, 0.52)), V((0.42, -0.36, 0.27)), V((-0.33, 0.05, -0.22)), V((-0.78, 0.92, -0.5)), k / n) for k in range(n + 1)]
    width = [0.032 + 0.115 * (k / n) ** 1.35 + 0.2 * max(0, k / n - 0.78) ** 1.7 / 0.22**1.7 for k in range(n + 1)]
    h.tube(path, width, 0xE6C9A0, "Ivory", 20)
    # An inner skin makes the bell hollow.
    axis = (path[-1] - path[-2]).normalized()
    inner = path[n - 9 :]
    h.tube(list(reversed(inner)), [w * 0.86 for w in reversed(width[n - 9 :])], 0x4A2018, "Ivory", 20)
    lip = X.rotation_difference(V((1, 0, 0)))
    turn = Z.rotation_difference(axis)
    h.pipe(path[-1], width[-1] * 0.95, 0.034, white, F, turn, n=30, k=9)
    for k in [2, 9, 10, 17, 24, 25]:
        u = Z.rotation_difference((path[k + 1] - path[k - 1]).normalized())
        h.pipe(path[k], width[k], 0.016 if k in (9, 24) else 0.024, white, F, u, n=24)
    u = Z.rotation_difference((path[1] - path[0]).normalized())
    h.turn(F, path[0], [(0.05, -0.05), (0.058, -0.03), (0.032, 0.02), (0.036, 0.08)], white, u, n=16)
    for k in range(7):
        a = tau * k / 7
        p = path[21] + (Z.rotation_difference((path[22] - path[20]).normalized()) @ polar(width[21], a))
        h.ball(p, (0.024, 0.024, 0.024), white, "Ruby", n=9, k=5)
    # A red cord with two tassels.
    cord = [path[9] + V((0, -0.09, 0)), path[9] + V((0.03, -0.31, 0.04)), path[13] + V((0.02, -0.42, 0.03)), path[17] + V((0, -0.14, 0))]
    fine = [bez(*cord, k / 12) for k in range(13)]
    h.tube(fine, 0.015, red, "Wool", 6)
    for k in [5, 8]:
        p = fine[k]
        h.ball(p - Y * 0.03, (0.031, 0.036, 0.031), white, F, n=9, k=6)
        h.turn("Wool", p - Y * 0.23, [(0.047, 0), (0.04, 0.09), (0.02, 0.18)], red, UP, n=11)
    h.finish()


def crust(name, seed):
    """Ropy lava, one step thick. Folds pile up behind the cooling front."""
    d = dims["steps"]
    q = Random(seed)
    R = d["radius"]
    t = d["step"]
    h = Model(name)
    n = 48
    phase = [q.random() * tau for _ in range(5)]
    drip = [q.uniform(0, tau) for _ in range(5)]

    def outline(a):
        # Between the hexagon below and a round pool.
        c = pi / 6
        k = (a % (pi / 3)) - c
        hexagon = cos(c) / cos(k)
        wave = 0.012 * sin(5 * a + phase[0]) + 0.01 * sin(9 * a + phase[1])
        return R * (0.62 * hexagon + 0.38 * 0.95 + wave)

    def rope(x, z):
        u = x / R + 0.13 * sin(3.1 * z / R + phase[2])
        w = z / R
        bow = u * 7.6 + 3.3 * w * w + 0.35 * sin(4.3 * w + phase[3])
        fold = abs(sin(bow)) ** 0.62
        return fold * (0.72 + 0.28 * sin(2.3 * w + phase[4]))

    vs = []
    cs = []
    fs = []
    rows = [(0.93, 0.0, 0.42), (0.995, 0.05, 0.62), (1.012, 0.14, 0.78), (0.985, 0.222, 0.92), (0.93, 0.262, 1.06)]
    for w, y, k in rows:
        for i in range(n):
            a = tau * i / n
            sag = sum(exp(-(((a - m + pi) % tau - pi) ** 2) * 38) for m in drip)
            o = outline(a) * (w + 0.02 * sag * (1 - y / t))
            down = -0.085 * sag * max(0, 1 - y / 0.12)
            vs.append((o * cos(a), y * t / 0.3 + down, o * sin(a)))
            cs.append(scale(0x4A3E48, k * q.uniform(0.92, 1.07)))
    inner = [0.84, 0.72, 0.6, 0.48, 0.36, 0.24, 0.12]
    for w in inner:
        for i in range(n):
            a = tau * i / n
            o = outline(a) * w
            f = rope(o * cos(a), o * sin(a))
            edge = min(1, (0.93 - w) / 0.2)
            vs.append((o * cos(a), t - 0.038 + 0.044 * f * edge, o * sin(a)))
            cs.append(scale(0x54464F, 0.5 + 0.86 * f))
    vs.append((0, t - 0.038 + 0.044 * rope(0, 0), 0))
    cs.append(scale(0x54464F, 1))
    count = len(rows) + len(inner)
    for j in range(count - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            fs.append((a, a + n, b + n, b))
    last = (count - 1) * n
    for i in range(n):
        fs.append((last + i, len(vs) - 1, last + (i + 1) % n))
    fs.append(tuple(range(n)))
    h.part("Cinder", vs, fs, colors=cs, smooth=True)
    h.finish()


def build():
    causeway()
    channel()
    moving()
    brazier()
    horn()
    for i in range(2):
        crust("Crust" + str(i), 71 + 13 * i)
