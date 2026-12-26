"""The mouse who skippers the boat and the mole who keeps the light."""

from kit import *
from mathutils import Quaternion as Q
from sculpt import Clay, curve
from things import cast

YELLOW, SHADE, RUBBER = 0xF2B62C, 0xC47F14, 0x27505A
FUR, CREAM, PINK = 0xA67A55, 0xF3E3CB, 0xE79C8B
MOLE, PALM = 0x4A4148, 0xE8A394


def polar(p, x=0.0, z=0.0):
    """Distance from an upright axis, and the way round it."""
    u, w = p[..., 0] - x, p[..., 2] - z
    return np.hypot(u, w), np.arctan2(u, w)


def hair(p, n, tone, dark, size=0.012, seed=3):
    """Short fur: fine strokes that run down the body."""
    q = p * np.array([1, 0.28, 1])
    s = 0.5 + 0.5 * noise(q, size, seed)
    big = 0.5 + 0.5 * noise(p, 0.07, seed + 1)
    return blend(tone, dark, 0.62 * s * (0.5 + 0.7 * big) + 0.2 * step(0.2, -0.8, n[:, 1]))


def fingers(h, at, r, side, turn, tone, m="Paint", k=0.0105, reach=1.9, along=0.021):
    """Four small fingers around a tube that points to +z."""
    for i in range(4):
        z = at[2] + along * (i - 1.5)
        line = []
        for j in range(8):
            a = turn + side * reach * j / 7
            line.append(V((at[0] + (r + k * 0.6) * cos(a), at[1] + (r + k * 0.6) * sin(a), z)))
        h.tube(line, [k * 0.9, k, k, k * 0.95, k, k * 0.95, k * 0.85, k * 0.45], vary(tone, 0.04), m, 7)


def lantern(h, at, k=1.0):
    """A ship's lantern hanging by its ring. "at" is the ring, the flame burns 0.2 below."""
    p = V(at)
    brass = rgb(0xE0AE4C)
    h.pipe(p - Y * 0.02 * k, 0.022 * k, 0.005 * k, brass, "Brass", None, 16, k=6)
    lathe(h, "Brass", p - Y * 0.3 * k, [(0.062 * k, 0), (0.074 * k, 0.006 * k), (0.074 * k, 0.026 * k), (0.058 * k, 0.034 * k), (0.052 * k, 0.05 * k), (0.02 * k, 0.052 * k), (0.017 * k, 0.074 * k), (0.001, 0.076 * k)], brass, None, 22, [0.7, 1, 1, 0.9, 0.8, 0.8, 1, 1])
    lathe(h, "Brass", p - Y * 0.3 * k, [(0.05 * k, 0.186 * k), (0.066 * k, 0.188 * k), (0.07 * k, 0.2 * k), (0.052 * k, 0.222 * k), (0.03 * k, 0.232 * k), (0.03 * k, 0.246 * k), (0.038 * k, 0.25 * k), (0.02 * k, 0.262 * k), (0.001, 0.264 * k)], brass, None, 22, [0.6, 0.9, 1, 1, 0.8, 0.8, 1, 1, 1])
    lathe(h, "Pane", p - Y * 0.3 * k, [(0.045 * k, 0.05 * k), (0.054 * k, 0.09 * k), (0.054 * k, 0.15 * k), (0.046 * k, 0.188 * k)], (1, 1, 1), None, 22)
    for i in range(4):
        a = tau * i / 4 + pi / 4
        c, s = cos(a) * k, sin(a) * k
        h.tube([p + V((0.06 * c, -0.27 * k, 0.06 * s)), p + V((0.068 * c, -0.19 * k, 0.068 * s)), p + V((0.06 * c, -0.108 * k, 0.06 * s))], 0.0042 * k, brass, "Brass", 6)
    h.pipe(p - Y * 0.18 * k, 0.066 * k, 0.0036 * k, brass, "Brass", Z.rotation_difference(Y), 24, k=5)


def skipper():
    """A mouse in oilskins. It faces +z and stands on 0. Everything above the belt can lean."""
    h = Make("Skipper")
    c = Clay((-0.27, -0.01, -0.27), (0.27, 0.43, 0.3), 0.0068)
    p = c.p
    r, a = polar(p, 0, -0.005)
    y = p[..., 1]
    wide = 0.205 - 0.26 * (y - 0.13) + 0.007 * np.sin(7 * a + 1) * step(0.4, 0.15, y)
    skirt = np.maximum((r - wide) * 0.96, np.maximum(0.14 - y, y - 0.4))
    skirt = np.maximum(skirt, -np.maximum((r - wide + 0.022) * 0.96, y - 0.24))
    c.add(skirt, 0.004)
    for s in (-1, 1):
        c.press((0.075 * s, 0.045, 0.04), (0.055, 0.042, 0.092), soft=0.02, rot=Q(Y, 0.14 * s))
        c.press((0.073 * s, 0.05, -0.005), (0.07 * s, 0.26, 0), 0.046, 0.045, soft=0.03)
        c.add(np.maximum(np.abs(y - 0.012) - 0.012, np.hypot((p[..., 0] - 0.075 * s) / 1.0, (p[..., 2] - 0.04) / 1.7) - 0.058), 0.004)
    c.floor(0.0, 0.004)
    # Flaps over the pockets, a seam down the front, and the belt.
    for s in (-1, 1):
        c.press((0.125 * s, 0.255, 0.105), (0.045, 0.022, 0.03), soft=0.004, rot=Q(Y, 0.85 * s))
    c.carve((0.006, 0.12, 0.215), (0.006, 0.4, 0.14), 0.005, 0.004, soft=0.006)
    belt = np.maximum(r - (0.205 - 0.26 * 0.24) - 0.008, np.abs(y - 0.372) - 0.017)
    c.add(belt, 0.003)

    def paint(q, n, hollow, ridge):
        t = blend(YELLOW, 0xFFD25E, 0.5 * step(0.4, 0.9, ridge))
        t = blend(t, SHADE, np.clip(0.9 * step(0.12, 0.6, hollow) + 0.3 * step(0.25, 0.12, q[:, 1]), 0, 1))
        inside = step(0.205, 0.19, np.hypot(q[:, 0], q[:, 2] + 0.005) + 0.26 * (q[:, 1] - 0.13)) * step(-0.1, 0.1, -(n[:, 0] * q[:, 0] + n[:, 2] * q[:, 2]))
        t = blend(t, 0x7A4A12, 0.7 * inside * (q[:, 1] < 0.25))
        t = blend(t, 0x6D4527, step(0.02, 0.016, np.abs(q[:, 1] - 0.372)))
        boot = (q[:, 1] < 0.135) | ((q[:, 1] < 0.25) & (np.hypot(np.abs(q[:, 0]) - 0.072, q[:, 2]) < 0.055))
        t = np.where(boot[:, None], blend(RUBBER, 0x12282F, step(0.03, 0.02, q[:, 1])), t)
        return t

    cast(h, c, 5200, "Gloss", paint)
    h.stone((0.0, 0.372, 0.156), (0.044, 0.044, 0.014), rgb(0xE0AE4C), "Gloss", None, 5, 0.0, 3)
    for v in (0.315, 0.235):
        w = 0.2035 - 0.26 * (v - 0.13)
        h.rod(V((-0.024, v, w)), V((0.034, v, w)), 0.0085, rgb(0x8A5A30), "Gloss", 0.007, 8)
    tail = arc([(0, 0.2, -0.13), (0.0, 0.12, -0.25), (0.05, 0.075, -0.37), (0.17, 0.085, -0.43), (0.27, 0.15, -0.38), (0.29, 0.25, -0.31), (0.24, 0.31, -0.29), (0.21, 0.27, -0.31)], 34)
    h.tube(tail, [0.021 - 0.0165 * (i / 33) ** 0.8 for i in range(34)], rgb(PINK), "Paint", 9)
    h.finish()

    h = Make("SkipperTop", (0, 0.37, 0))
    c = Clay((-0.35, -0.08, -0.22), (0.35, 0.38, 0.5), 0.0066)
    y = c.p[..., 1]
    c.press((0, -0.02, -0.005), (0, 0.13, -0.005), 0.142, 0.107, soft=0.03)
    for s in (-1, 1):
        c.press((0.085 * s, 0.125, 0.0), (0.065, 0.05, 0.065), soft=0.05)
    # One hand steadies the eyepiece, the other one carries the tube.
    arms = (((0.11, 0.125, 0.0), (0.235, 0.115, 0.1), (0.13, 0.25, 0.2)), ((-0.11, 0.125, 0.02), (-0.135, 0.1, 0.225), (0.01, 0.245, 0.365)))
    for a, b, d in arms:
        a, b, d = map(np.array, (a, b, d))
        c.press(tuple(a), tuple(b), 0.056, 0.05, soft=0.035)
        c.press(tuple(b), tuple(d), 0.049, 0.043, soft=0.02)
        e = d - (d - b) / np.linalg.norm(d - b) * 0.025
        c.press(tuple(e), tuple(d + (d - b) * 0.02), 0.05, 0.051, soft=0.004)
        f = (d - b) / np.linalg.norm(d - b)
        c.carve(tuple(d + f * 0.03), tuple(d + f * 0.09), 0.036, 0.04, soft=0.004)
    # Creases inside the elbows, and a stand-up collar.
    q = c.p
    c.d += 0.0035 * np.sin((q[..., 0] * 1.1 + q[..., 2] + q[..., 1] * 0.6) * 95) * np.exp(-((np.abs(q[..., 0]) - 0.18) / 0.06) ** 2) * (np.abs(c.d) < 0.03)
    r, a = polar(c.p, 0, 0.0)
    collar = np.maximum(np.abs(r - 0.095 - 0.35 * (y - 0.16)) - 0.011, np.abs(y - 0.185) - 0.035)
    c.add(collar, 0.008)
    c.cut(y + 0.03, 0.004)

    def coat(q, n, hollow, ridge):
        t = blend(YELLOW, 0xFFD25E, 0.5 * step(0.4, 0.9, ridge))
        t = blend(t, SHADE, np.clip(1.0 * step(0.1, 0.55, hollow), 0, 1))
        return t

    cast(h, c, 5200, "Gloss", coat)
    for _, b, d in arms:
        f = (V(d) - V(b)).normalized()
        h.pipe(V(d) + f * 0.004, 0.043, 0.0125, rgb(0xF6C142), "Gloss", Z.rotation_difference(f), 22, k=8)
        h.ball(V(d) + f * 0.0, (0.035, 0.035, 0.03), rgb(PINK), "Paint", n=12, k=8)
    # The sou'wester hangs low behind. Two round ears have found a way out.
    c = Clay((-0.25, 0.3, -0.33), (0.25, 0.58, 0.24), 0.0062)
    q = c.p
    r, a = polar(q, 0, -0.005)
    dome = c.egg((0, 0.385, -0.01), (0.146, 0.125, 0.155))
    dome = np.maximum(dome, 0.385 - q[..., 1])
    c.add(dome, 0.012)
    seam = np.exp(-((((a / (pi / 3)) % 1) - 0.5) / 0.045) ** 2) * step(0.02, 0.06, r)
    c.d -= 0.0035 * seam * (q[..., 1] > 0.41) * (np.abs(c.d) < 0.03)
    c.cut(c.egg((0, 0.375, -0.01), (0.128, 0.105, 0.137)), 0.004)
    cast(h, c, 3000, "Gloss", coat)
    brim(h)
    head(h)
    spyglass(h)
    h.finish()


def brim(h):
    """Turned up in front, and long enough behind to keep the rain out of the collar."""
    rows, tones, hem = [], [], []
    for i in range(48):
        a = tau * i / 48
        back = 0.5 - 0.5 * cos(a)
        far = 0.182 + 0.1 * back**1.5
        row, tone = [], []
        for f in np.linspace(0, 1, 9):
            r = 0.132 + (far - 0.132) * f
            y = 0.393 + 0.012 * cos(2 * a) - (0.085 * back**1.6 - 0.014) * f**1.25 + 0.004 * sin(6 * a) * f
            row.append(V((r * sin(a), y, r * cos(a) - 0.005)))
            tone.append(blend(YELLOW, SHADE, 0.55 * float(step(0.3, 0.0, f)) + 0.25 * float(step(0.02, 0.0, abs((f * 4) % 1 - 0.5))) * (f > 0.3)))
        rows.append([tuple(p) for p in row])
        tones.append(tone)
        hem.append(row[-1])
    rows, tones = np.array(rows + rows[:1]), np.array(tones + tones[:1])
    h.grid("Gloss", rows + np.array([0, 0.005, 0]), colors=tones, face=Y)
    h.grid("Gloss", rows - np.array([0, 0.004, 0]), colors=tones * 0.62, face=-Y)
    h.tube(hem + hem[:1], 0.0072, rgb(YELLOW), "Gloss", 8)


def head(h):
    c = Clay((-0.29, 0.14, -0.17), (0.29, 0.66, 0.29), 0.0054)
    c.press((0, 0.31, 0.0), (0.128, 0.115, 0.13), soft=0.02)
    c.press((0, 0.29, 0.08), (0, 0.272, 0.215), 0.076, 0.03, soft=0.05)
    c.press((0, 0.2, 0.0), (0.085, 0.07, 0.085), soft=0.05)
    for s in (-1, 1):
        c.press((0.064 * s, 0.262, 0.088), (0.046, 0.042, 0.05), soft=0.03)
        c.press((0.019 * s, 0.262, 0.2), (0.022, 0.02, 0.028), soft=0.012)
        tip = Q(Z, -0.42 * s) @ Q(Y, 0.3 * s)
        at = np.array([0.158 * s, 0.505, -0.025])
        c.press(tuple(at), (0.092, 0.098, 0.023), soft=0.02, rot=tip)
        c.press((0.1 * s, 0.41, -0.02), tuple(at - np.array([0.03 * s, 0.06, 0])), 0.03, 0.026, soft=0.03)
        c.carve(tuple(at + np.array([0.004 * s, 0.004, 0.024])), (0.069, 0.075, 0.02), soft=0.008, rot=tip)
    c.carve((-0.07, 0.334, 0.118), (0.02, 0.021, 0.018), soft=0.012)
    c.press((-0.068, 0.362, 0.115), (0.03, 0.011, 0.022), soft=0.012)
    near = np.abs(c.d) < 0.02
    q = c.p[near].astype(float)
    c.d[near] += (0.0022 * noise(q * np.array([1, 0.4, 0.5]), 0.013, 5)).astype(np.float32)

    def paint(q, n, hollow, ridge):
        t = hair(q, n, FUR, 0x6B482F)
        pale = np.clip(step(0.3, 0.255, q[:, 1] + 0.12 * np.maximum(0, 0.12 - q[:, 2])) * step(0.03, 0.09, q[:, 2]) + step(0.25, 0.2, q[:, 1]), 0, 1)
        t = blend(t, CREAM, 0.9 * pale)
        ear = step(0.42, 0.45, q[:, 1]) * step(0.35, 0.75, n[:, 2]) * step(0.1, 0.32, hollow + 0.25 * step(0.09, 0.06, np.hypot(np.abs(q[:, 0]) - 0.162, q[:, 1] - 0.509)))
        t = blend(t, 0xF0AFA0, 0.92 * ear)
        t = blend(t, PINK, step(0.215, 0.235, q[:, 2]))
        return blend(t, 0x4A3122, 0.6 * step(0.034, 0.02, np.hypot(q[:, 0] + 0.07, q[:, 1] - 0.334)) * (q[:, 2] > 0.07))

    cast(h, c, 6000, "Paint", paint)
    h.ball((-0.0705, 0.334, 0.112), (0.0205, 0.0215, 0.0205), rgb(0x17110F), "Gloss", n=16, k=10)
    h.ball((0, 0.281, 0.243), (0.0175, 0.013, 0.013), rgb(0xC9665C), "Gloss", n=14, k=8)
    for s in (-1, 1):
        for i in range(4):
            a = V((0.03 * s, 0.262 - 0.006 * i, 0.205 - 0.006 * i))
            b = a + V((0.15 * s, 0.045 - 0.028 * i, -0.035 + 0.012 * i))
            h.tube(arc([a, a.lerp(b, 0.5) + Y * 0.012, b], 6), [0.0019, 0.0018, 0.0016, 0.0014, 0.001, 0.0005], rgb(0xF7EEDD), "Paint", 4)


def spyglass(h):
    x, y = 0.076, 0.334
    brass = rgb(0xE3B04A)
    draws = [(0.034, 0.118, 0), (0.036, 0.13, 0), (0.026, 0.14, 0), (0.026, 0.262, 0), (0.0315, 0.264, 0), (0.033, 0.276, 0), (0.0315, 0.288, 0), (0.0315, 0.4, 0), (0.038, 0.402, 0), (0.04, 0.416, 0), (0.038, 0.43, 0)]
    front = [(0.038, 0.575), (0.042, 0.578), (0.047, 0.6), (0.047, 0.622), (0.042, 0.624), (0.0385, 0.606)]
    stand = Y.rotation_difference(Z)
    lathe(h, "Brass", (x, y, 0), [(r, z) for r, z, _ in draws], brass, stand, 22, [0.8, 1, 1, 0.85, 1, 1.05, 1, 0.85, 1, 1.05, 1])
    lathe(h, "Gloss", (x, y, 0), [(0.0375, 0.428), (0.0395, 0.434), (0.0395, 0.57), (0.0375, 0.576)], rgb(0x7A3420), stand, 22, [0.6, 1, 1, 0.6])
    lathe(h, "Brass", (x, y, 0), front, brass, stand, 22, [0.9, 1, 1.05, 1.05, 0.9, 0.5])
    lathe(h, "Gloss", (x, y, 0), [(0.04, 0.607), (0.02, 0.612), (0.001, 0.6135)], rgb(0x9FD3E6), stand, 22)
    fur = PINK
    # Hands: a small palm under the tube and fingers around it.
    h.ball((0.115, 0.3, 0.215), (0.026, 0.031, 0.036), rgb(fur), "Paint", n=14, k=9)
    fingers(h, (x, y, 0.215), 0.027, 1, -0.75, fur, along=0.019)
    h.ball((0.047, 0.29, 0.378), (0.03, 0.026, 0.037), rgb(fur), "Paint", n=14, k=9)
    fingers(h, (x, y, 0.378), 0.0325, -1, -2.3, fur, along=0.02)


def knit(h, path, radii, stripe, off=0.0, squash=1.0, around=36):
    """Rings of wool along a path. Every stripe ends on a ring, so its edge stays sharp."""
    line = curve([(*p, r) for p, r in zip(path, radii)], 90)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line[:, :3], axis=0), axis=1))]
    marks = [0.0]
    k = int(np.floor(off / stripe)) + 1
    while k * stripe - off < s[-1]:
        m = k * stripe - off
        marks += [m - 0.0008, m + 0.0008]
        k += 1
    marks.append(s[-1])
    spots = sorted({m for a, b in zip(marks, marks[1:]) for m in (np.linspace(a, b, 5)[:-1] if b - a > 0.01 else [a])} | {marks[-1]})
    rows, tones = [], []
    side = None
    for m in spots:
        p = np.array([np.interp(m, s, line[:, i]) for i in range(4)])
        d = np.array([np.interp(min(s[-1], m + 0.01), s, line[:, i]) - np.interp(max(0, m - 0.01), s, line[:, i]) for i in range(3)])
        d = V(d).normalized()
        side = (side - d * side.dot(d)).normalized() if side else (Z - d * Z.dot(d)).normalized()
        up = d.cross(side)
        dark = int(np.floor((m + off) / stripe)) % 2 == 0
        # Each stripe swells a little, and the stitches stand in columns.
        swell = 1 + 0.018 * abs(sin(pi * ((m + off) / stripe))) ** 0.5
        row, tone = [], []
        for j in range(around):
            a = tau * j / around
            r = p[3] * swell * (1 + 0.012 * (j % 2))
            row.append(tuple(V(p[:3]) + side * (r * squash * cos(a)) + up * (r * sin(a))))
            c = rgb(0x27466F if dark else 0xF4ECDA)
            tone.append(np.array(c)[:3] * ((0.86 if j % 2 == 0 else 1.06) * (0.94 + 0.1 * random.random())))
        rows.append(row)
        tones.append(tone)
    h.grid("Paint", rows, colors=np.array(tones), wrap=True, face="out")


def keeper():
    """The mole at the lighthouse. Lantern in one hand, everything it owns in the other."""
    h = Make("Keeper")
    up, down = np.array([-0.288, 0.6, 0.215]), np.array([0.265, 0.19, 0.052])
    # A thick striped jumper with a rolled collar and a ribbed hem.
    knit(h, [(0, 0.14, 0), (0, 0.2, 0), (0, 0.3, -0.004), (0, 0.4, 0), (0, 0.47, 0.006), (0, 0.545, 0.01)], [0.198, 0.213, 0.217, 0.192, 0.158, 0.112], 0.0345, 0.02, 0.93)
    arms = (((-0.1, 0.44, 0.015), (-0.2, 0.425, 0.045), (-0.275, 0.425, 0.095), (-0.288, 0.5, 0.155), (-0.288, 0.555, 0.19)), ((0.1, 0.45, 0.015), (0.18, 0.415, 0.018), (0.235, 0.35, 0.022), (0.256, 0.28, 0.036), (0.264, 0.232, 0.045)))
    for line in arms:
        knit(h, line, [0.082, 0.074, 0.063, 0.055, 0.053], 0.0345, 0.03, around=26)
        f = (V(line[-1]) - V(line[-2])).normalized()
        h.pipe(V(line[-1]), 0.047, 0.0135, rgb(0x27466F), "Paint", Z.rotation_difference(f), 22, k=8)
    for y, r, w in ((0.142, 0.196, 0.021), (0.548, 0.112, 0.026), (0.572, 0.108, 0.023)):
        ring = [V((r * cos(a), y + (0.012 * sin(a) if y > 0.5 else 0), 0.93 * r * sin(a) + (0.008 if y > 0.5 else 0))) for a in np.linspace(0, tau, 45)]
        h.tube(ring, [w * (1 + 0.05 * (i % 2)) for i in range(45)], rgb(0x27466F), "Paint", 9)
    # Dark fur below, broad feet and spades for hands, all pink.
    c = Clay((-0.38, -0.01, -0.24), (0.34, 0.7, 0.32), 0.0068)
    c.press((0, 0.135, 0.0), (0.178, 0.1, 0.165), soft=0.02)
    for s in (-1, 1):
        c.press((0.1 * s, 0.03, 0.05), (0.07, 0.032, 0.085), soft=0.015, rot=Q(Y, 0.3 * s))
        for i in range(4):
            u = (i - 1.5) * 0.034
            c.press((0.1 * s + u + 0.018 * s, 0.024, 0.11), (0.1 * s + 1.35 * u + 0.03 * s, 0.018, 0.155 - 0.3 * abs(u)), 0.017, 0.012, soft=0.008)
    c.press(tuple(up), (0.05, 0.05, 0.032), soft=0.012, rot=Q(X, -0.3))
    c.press(tuple(up - np.array([0, 0.05, 0.028])), tuple(up), 0.036, 0.034, soft=0.012)
    c.press(tuple(down), (0.032, 0.05, 0.048), soft=0.012)
    c.press(tuple(down + np.array([0, 0.045, -0.006])), tuple(down), 0.036, 0.034, soft=0.012)
    c.floor(0.0, 0.004)

    def paint(q, n, hollow, ridge):
        t = hair(q, n, MOLE, 0x1E191D, 0.012, 6)
        pink = blend(PALM, 0xC97968, 0.7 * step(0.1, 0.5, hollow))
        foot = (q[:, 1] < 0.062) & (q[:, 2] > -0.03)
        t = np.where((foot | (np.abs(q[:, 0]) > 0.215))[:, None], pink, t)
        return blend(t, t * 0.55, 0.6 * step(0.15, 0.7, hollow))

    cast(h, c, 5200, "Paint", paint)
    # Claws curl over the ring of the lantern and round the handle of the case.
    for i in range(5):
        u = (i - 2) * 0.019
        h.tube([V(up) + V((u * 1.2, 0.032, 0.012)), V(up) + V((u * 1.5, 0.056 - 4 * u * u, 0.03)), V(up) + V((u * 1.5, 0.045 - 4 * u * u, 0.052)), V(up) + V((u * 1.4, 0.02, 0.054))], [0.0115, 0.0115, 0.01, 0.006], rgb(0xF2C4B4), "Paint", 7)
        h.tube([V(down) + V((0.028, -0.01, u * 1.3)), V(down) + V((0.03, -0.045, u * 1.4)), V(down) + V((0.008, -0.064, u * 1.4)), V(down) + V((-0.016, -0.05, u * 1.3))], [0.011, 0.011, 0.01, 0.006], rgb(0xF2C4B4), "Paint", 7)
    case(h, V((0.27, 0.0, 0.052)))
    h.finish()

    h = Make("KeeperHead", (0, 0.545, 0.01))
    c = Clay((-0.2, -0.08, -0.2), (0.2, 0.32, 0.36), 0.0062)
    c.press((0, 0.08, 0.0), (0.138, 0.13, 0.14), soft=0.03)
    c.press((0, 0.0, 0.0), (0.1, 0.09, 0.1), soft=0.05)
    c.press((0, 0.075, 0.09), (0, 0.1, 0.255), 0.088, 0.03, soft=0.05)
    c.press((0, 0.106, 0.268), (0.034, 0.028, 0.026), soft=0.012)
    for s in (-1, 1):
        c.press((0.06 * s, 0.045, 0.1), (0.05, 0.042, 0.06), soft=0.03)
        c.carve((0.013 * s, 0.107, 0.294), (0.0065, 0.0065, 0.012), soft=0.005)
        c.carve((0.068 * s, 0.122, 0.12), (0.016, 0.016, 0.016), soft=0.012)
    near = np.abs(c.d) < 0.02
    q = c.p[near].astype(float)
    c.d[near] += (0.0024 * noise(q * np.array([1, 0.45, 0.5]), 0.013, 5)).astype(np.float32)

    def face(q, n, hollow, ridge):
        t = hair(q, n, MOLE, 0x1E191D, 0.012, 9)
        t = blend(t, 0x857680, 0.45 * step(0.05, 0.0, q[:, 1]) * step(0.05, 0.12, q[:, 2]))
        return blend(t, blend(PALM, 0xB9604F, step(0.1, 0.6, hollow)), step(0.19, 0.225, q[:, 2] + 0.006 * noise(q, 0.02, 2)))

    cast(h, c, 5200, "Paint", face)
    for s in (-1, 1):
        h.ball((0.0655 * s, 0.122, 0.117), (0.0145, 0.015, 0.014), rgb(0x120E10), "Gloss", n=14, k=9)
        for i in range(3):
            a = V((0.03 * s, 0.09 - 0.006 * i, 0.235))
            b = a + V((0.105 * s, 0.03 - 0.028 * i, -0.02))
            h.tube(arc([a, a.lerp(b, 0.5) + Y * 0.008, b], 5), [0.0018, 0.0016, 0.0013, 0.001, 0.0005], rgb(0xD9CDD0), "Paint", 4)
    # The cap of the service: worn proudly and a little too big.
    c = Clay((-0.2, 0.12, -0.21), (0.2, 0.34, 0.27), 0.006)
    q = c.p
    lean = (q[..., 1] - 0.18 - 0.1 * q[..., 2]) / 1.005
    r, a = polar(q, 0, -0.012)
    c.add(np.maximum(r - 0.137, np.abs(lean - 0.022) - 0.03), 0.003)
    c.add(np.maximum(c.egg((0, 0.232, -0.012), (0.172, 0.052, 0.172)), 0.045 - lean), 0.012)

    def cap(q, n, hollow, ridge):
        lift = (q[:, 1] - 0.18 - 0.1 * q[:, 2]) / 1.005
        t = blend(0x223A63, 0x34548A, 0.5 * step(0.2, 0.9, n[:, 1]))
        t = blend(t, 0x16294A, step(0.047, 0.043, lift))
        return blend(t, t * 0.5, 0.6 * step(0.2, 0.7, hollow))

    cast(h, c, 3000, "Paint", cap)
    tilt = Q(X, -0.1)
    on = lambda a, r, y: V((0, 0.18, -0.012)) + tilt @ V((r * sin(a), y, r * cos(a)))
    h.tube([on(a, 0.1405, 0.05) for a in np.linspace(0, tau, 41)], 0.0052, rgb(0xE0AE4C), "Gloss", 7)
    peak = []
    for a in np.linspace(-1.2, 1.2, 25):
        out = 0.082 * cos(a * 1.3) ** 0.6
        peak.append([tuple(on(a, 0.13 + (out + 0.007) * f, 0.004 - 0.42 * out * f**1.3)) for f in np.linspace(0, 1, 7)])
    peak = np.array(peak)
    h.grid("Gloss", peak + np.array([0, 0.004, 0]), 0x16181E, face=Y)
    h.grid("Gloss", peak - np.array([0, 0.003, 0]), 0x101115, face=-Y)
    h.tube([V(p[-1]) for p in peak], 0.005, rgb(0x16181E), "Gloss", 7)
    q = Z.rotation_difference(V((0, 0.12, 1)).normalized())
    h.turn("Gloss", (0, 0.219, 0.121), [(0.027, 0), (0.027, 0.006), (0.021, 0.0095), (0.001, 0.011)], rgb(0xE8B84E), q, 18)
    h.board((0, 0.205, 0.133), (0, 0.235, 0.136), 0.013, 0.005, 0xC4532F, "Gloss", Z, 0.001)
    h.finish()

    h = Make("KeeperLamp", tuple(up + np.array([0, 0.03, 0.036])))
    lantern(h, (0, 0.0, 0), 1.0)
    h.finish()


def case(h, at):
    """A leather suitcase that has seen many harbours."""
    q = Q(Y, 0.08)
    p = lambda x, y, z: at + q @ V((x, y, z))
    h.slab(p(0, 0.066, 0), (0.105, 0.132, 0.3), 0xA9693A, "Gloss", q, 0.014, 3)
    for z in (-0.095, 0.095):
        h.slab(p(0, 0.066, z), (0.113, 0.138, 0.022), 0x6B3D20, "Gloss", q, 0.004, 1)
        h.slab(p(0.056, 0.092, z), (0.008, 0.024, 0.03), 0xE0AE4C, "Gloss", q, 0.002, 1)
    for x in (-1, 1):
        for z in (-1, 1):
            for y in (0.012, 0.12):
                h.ball(p(0.046 * x, y, 0.143 * z), (0.013, 0.014, 0.013), rgb(0x6B3D20), "Gloss", n=9, k=6)
    h.tube(arc([p(0, 0.13, -0.05), p(0, 0.155, -0.043), p(0, 0.163, 0), p(0, 0.155, 0.043), p(0, 0.13, 0.05)], 12), 0.0085, rgb(0x6B3D20), "Gloss", 7)
    h.turn("Paint", p(0.0525, 0.055, 0.02), [(0.028, 0), (0.028, 0.0022), (0.001, 0.0024)], rgb(0xF3ECDC), Z.rotation_difference(X), 16)
    h.turn("Paint", p(0.0542, 0.055, 0.02), [(0.018, 0), (0.018, 0.0012), (0.001, 0.0014)], rgb(0x2E8F8C), Z.rotation_difference(X), 14)


def gear():
    """The lamp on the bow with its crook, and one link of the mooring chain."""
    h = Make("BowLamp")
    lantern(h, (0, 0, 0), 1.25)
    h.finish()
    h = Make("Link")
    # One link lies along +z. The browser hangs forty of them between boat and shore.
    n, k = 14, 5
    rows = []
    for i in range(n):
        a = tau * i / n
        c, s = cos(a), sin(a)
        mid = V((0.034 * c, 0, 0.034 * s + (0.036 if s > 0 else -0.036) * min(1, abs(s) * 6)))
        out = V((c, 0, s))
        rows.append([tuple(mid + (out * cos(b) + Y * sin(b)) * 0.0135) for b in np.linspace(0, tau, k, endpoint=False)])
    rows.append(rows[0])
    h.grid("Steel", rows, rgb(0x5E5F64), wrap=True, face="out")
    h.finish()


def build():
    skipper()
    keeper()
    gear()
