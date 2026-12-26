"""The gull that guards the lighthouse, and the swallows that live in the key."""

from kit import *
from mathutils import Quaternion as Q
from sculpt import Clay
from things import cast, sizes

WHITE, GREY, INK = 0xF8F6F0, 0x8E9DAB, 0x25272C


def gull():
    """A herring gull, a little too fat and very sure of itself. It faces +z."""
    h = Make("Gull")
    c = Clay((-0.26, 0.12, -0.62), (0.26, 0.74, 0.42), 0.0066)
    c.press((0, 0.4, 0.02), (0.15, 0.165, 0.27), soft=0.05, rot=Q(X, -0.2))
    c.press((0, 0.4, 0.17), (0.142, 0.155, 0.15), soft=0.08)
    c.press((0, 0.38, -0.2), (0.105, 0.09, 0.2), soft=0.09, rot=Q(X, -0.1))
    c.press((0, 0.48, 0.17), (0, 0.55, 0.203), 0.12, 0.098, soft=0.07)
    for s in (-1, 1):
        c.press((0.075 * s, 0.27, 0.0), (0.06, 0.075, 0.07), soft=0.05)
    # The tail is a stiff little fan.
    c.press((0, 0.375, -0.4), (0.075, 0.016, 0.16), soft=0.05, rot=Q(X, 0.05))
    # Folded wings lie on the sides like the halves of a shell.
    fold = Q(X, -0.12)
    seat, size = np.array([0.108, 0.425, -0.07]), np.array([0.062, 0.12, 0.27])
    m = np.array(fold.to_matrix())
    for s in (-1, 1):
        c.press(tuple(seat * np.array([s, 1, 1])), tuple(size), soft=0.012, rot=fold)

    def wing(p):
        """Where a point lies on the folded wing: how deep inside, along it and across it."""
        q = np.stack((np.abs(p[:, 0]), p[:, 1], p[:, 2]), 1) - seat
        q = q @ m
        return 1 - ((q / (size + 0.006)) ** 2).sum(1), 0.5 - q[:, 2] / size[2] / 2, 0.5 - q[:, 1] / size[1] / 2

    def tiles(p):
        """Rows of feathers. Each one covers the root of the next."""
        _, f, v = wing(p)
        band = 8.5 * f + 1.1 * v
        return (band + 0.2 * np.abs(np.sin(pi * (5.5 * v + 0.5 * np.floor(band))))) % 1

    near = np.abs(c.d) < 0.03
    q = c.p[near].astype(float)
    on, f, v = wing(q)
    c.d[near] -= (0.0058 * tiles(q) * step(0.0, 0.12, on) * step(0.03, 0.12, f)).astype(np.float32)
    soft = step(0.0, -0.1, on) * step(0.16, 0.05, q[:, 2])
    c.d[near] += (0.0016 * np.sin(q[:, 2] * 90 + 5 * noise(q, 0.05, 3)) * soft).astype(np.float32)

    def paint(p, n, hollow, ridge):
        t = blend(WHITE, 0xD3DAE0, step(0.2, -0.9, n[:, 1]) * 0.75)
        t = blend(t, 0xC4CCD4, 0.22 * step(0.05, 0.5, hollow))
        on, f, v = wing(p)
        # The mantle joins both wings across the back.
        back = step(0.3, 0.55, n[:, 1]) * step(0.15, 0.08, p[:, 2] + 0.02 * noise(p, 0.05, 2)) * step(-0.3, -0.24, p[:, 2]) * step(0.43, 0.47, p[:, 1])
        k = tiles(p)
        grey = blend(GREY, 0xB4C0CB, 0.75 * k) * (0.86 + 0.16 * k)[:, None]
        grey = blend(grey, 0xFBF9F3, step(0.86, 0.93, f + 0.05 * v) * step(0.2, 0.4, v))
        grey = blend(grey, 0xFBF9F3, 0.9 * step(0.9, 0.97, v) * step(0.2, 0.4, f))
        return blend(t, grey, np.maximum(back, step(0.0, 0.05, on)))

    cast(h, c, 9000, "Paint", paint)
    for s in (-1, 1):
        for i in range(5):
            # Long black feathers reach past the tail, each with a white tip.
            u = i / 4
            a = (s * (0.115 - 0.012 * i), 0.4 + 0.012 * i, -0.24 + 0.01 * i)
            b = (s * (0.052 - 0.026 * u), 0.355 + 0.028 * u, -0.45 - 0.17 * u)
            quill(h, a, b, 0.05 - 0.004 * i, s, 0.004 * i)
        leg(h, s)
    h.finish()
    head()
    for s, name in ((-1, "Right"), (1, "Left")):
        spread(s, name)


def quill(h, a, b, wide, s, lift):
    """One long wing feather, a little curved, seen from both sides."""
    a, b = V(a), V(b)
    d = (b - a).normalized()
    n = (V((0.82 * s, 0.57, 0)) - d * V((0.82 * s, 0.57, 0)).dot(d)).normalized()
    side = d.cross(n)
    rows, tones = [], []
    for i in range(15):
        f = i / 14
        w = wide * (1 - 0.35 * f) * (1 - max(0, (f - 0.8) / 0.2) ** 2.2) ** 0.5 + 0.0006
        row, line = [], []
        for j in range(5):
            v = j / 2 - 1
            row.append(tuple(a + (b - a) * f + side * (w * v / 2) + n * (lift + 0.008 * (1 - v * v) + 0.012 * sin(pi * f))))
            c = blend(0x6F7B87, INK, float(step(0.08, 0.3, f)))
            c = blend(c, 0xFBF9F3, float(step(0.9, 0.94, f)))
            line.append(c * (1.15 if j == 2 else 0.95))
        rows.append(row)
        tones.append(line)
    h.grid("Paint", rows, colors=np.array(tones), face=n)
    h.grid("Paint", np.array(rows) - np.array(tuple(n)) * 0.0015, colors=np.array(tones) * 0.7, face=-n)


def leg(h, s):
    pink = 0xE3A08C
    x = 0.07 * s
    h.tube(arc([(x, 0.25, 0.0), (x, 0.17, -0.025), (x, 0.1, -0.005), (x, 0.02, 0.0)], 9), [0.02, 0.016, 0.014, 0.017, 0.016, 0.0125, 0.0125, 0.013, 0.015], rgb(pink), "Paint", 9)
    toes = [V((x + 0.09 * sin(a), 0.008, 0.115 * cos(a))) for a in (-0.55, 0, 0.55)]
    root = V((x, 0.016, 0.0))
    for t in toes:
        h.rod(root, t, 0.0105, rgb(pink), "Paint", 0.006, 7)
        h.rod(t, t + (t - root).normalized() * 0.018, 0.005, rgb(INK), "Paint", 0.001, 5)
    for a, b in zip(toes, toes[1:]):
        m = (a + b) / 2 - (a + b - 2 * root) * 0.07
        pts = [root, a, m, b]
        h.part("Paint", [p + Y * 0.001 for p in pts], [(0, 2, 1), (0, 3, 2)], blend(pink, 0xF4C9B4, 0.4), normals=[Y] * 4, smooth=True)
        h.part("Paint", [p + Y * 0.001 for p in pts], [(0, 1, 2), (0, 2, 3)], blend(pink, 0xF4C9B4, 0.4), normals=[Y] * 4, smooth=True)
    h.rod(root + Y * 0.012, root + V((0, 0.0, -0.035)), 0.007, rgb(pink), "Paint", 0.003, 6)


def head():
    base = np.array([0, 0.55, 0.215])
    h = Make("GullHead", tuple(base))
    c = Clay((-0.15, -0.11, -0.2), (0.15, 0.33, 0.26), 0.0048)
    # The breast and the neck are those of the body, a hair thicker, so that no seam shows.
    c.press(tuple(np.array([0, 0.4, 0.17]) - base), (0.142, 0.155, 0.15), soft=0.08)
    c.press(tuple(np.array([0, 0.48, 0.17]) - base), tuple(np.array([0, 0.55, 0.203]) - base), 0.12, 0.098, soft=0.07)
    c.press((0, -0.02, -0.012), (0, 0.16, 0.035), 0.099, 0.072, soft=0.04)
    # It dives into the breast with a slant, or a ring would show round the neck.
    c.d -= (0.0165 * step(-0.09, 0.05, c.p[..., 1] - 0.12 * c.p[..., 2]) - 0.015).astype(np.float32)
    c.cut(c.p[..., 1] + 0.07 - 0.12 * c.p[..., 2], 0.004)
    c.press((0, 0.2, 0.055), (0.073, 0.074, 0.095), soft=0.045)
    c.press((0, 0.185, 0.115), (0.046, 0.045, 0.07), soft=0.04)
    for s in (-1, 1):
        c.press((0.052 * s, 0.232, 0.075), (0.02, 0.012, 0.04), soft=0.02)
        c.carve((0.074 * s, 0.206, 0.085), (0.016, 0.017, 0.017), soft=0.012)

    def paint(p, n, hollow, ridge):
        # Below the throat it wears the paint of the breast.
        t = blend(WHITE, 0xD3DAE0, 0.75 * step(0.2, -0.9, n[:, 1]))
        d = np.hypot(p[:, 1] - 0.206, p[:, 2] - 0.085)
        t = blend(t, 0x6B6660, 0.55 * step(0.034, 0.018, d) * step(0.03, 0.05, np.abs(p[:, 0])))
        streak = step(0.35, 0.7, noise(p * np.array([1, 0.35, 1]), 0.016, 4)) * step(0.13, 0.05, p[:, 1]) * step(-0.05, 0.02, p[:, 1])
        return blend(t, 0xB9B2A6, 0.25 * streak)

    cast(h, c, 5200, "Paint", paint)
    # The beak: a hooked upper half and a lower one with the red spot.
    n = 18
    for upper in (True, False):
        rows, tones = [], []
        for i in range(n):
            f = i / (n - 1)
            f = f**0.8
            end = 1.0 if upper else 0.84
            z = 0.15 + 0.128 * f * end
            half = 0.0215 * (1 - f**1.7) ** 0.8 + 0.0012
            # The ridge runs straight and then bends down over the lower half.
            bend = 0.012 * max(0, (f - 0.62) / 0.38) ** 2
            tall = (0.027 * (1 - 0.35 * f) * (1 - f**5) ** 0.7 + 0.001) if upper else (0.0165 * (1 - 0.3 * f) * (1 - f**4) + 0.001)
            mid = 0.184 - 0.006 * f - (bend if upper else 0)
            row, line = [], []
            for j in range(13):
                a = pi * j / 12
                row.append((half * cos(a), mid + tall * sin(a) * (1 if upper else -1), z))
                t = blend(0xF6C043, 0xE39A20, 0.5 * f)
                if not upper:
                    t = blend(t, 0xD9331F, float(step(0.17, 0.11, abs(f - 0.72)) * step(0.3, 0.7, sin(a))))
                line.append(blend(t, 0x9C6A18, 0.55 * float(step(0.22, 0.0, sin(a)))))
            rows.append(row + [row[0]])
            tones.append(line + [line[0]])
        h.grid("Gloss", rows, colors=np.array(tones), face="out")
    for s in (-1, 1):
        way = V((0.93 * s, 0.05, 0.36)).normalized()
        at = V((0.061 * s, 0.206, 0.087))
        q = Z.rotation_difference(way)
        rows, tones = [], []
        for t in np.linspace(0, 1.5, 9):
            rows.append([tuple(at + q @ V((0.0175 * sin(t) * cos(a), 0.0175 * sin(t) * sin(a), 0.0175 * cos(t)))) for a in np.linspace(0, tau, 20, endpoint=False)])
            tones.append([blend(blend(0x0E0D0E, 0xF2D77A, float(step(0.42, 0.5, t))), 0xC9562E, float(step(1.12, 1.25, t)))] * 20)
        h.grid("Gloss", rows, colors=np.array(tones), wrap=True, face=way)
    h.finish()


def spread(s, name):
    """An open wing for flying, pointing sideways from the shoulder."""
    at = (0.1 * s, 0.5, 0.08)
    h = Make("GullWing" + name, at)
    nu, nv = 40, 14
    rows, tones = [], []
    for i in range(nu):
        f = i / (nu - 1)
        x = 1.02 * f
        front = 0.1 + 0.11 * sin(pi * min(1, f / 0.8)) - 0.26 * max(0, f - 0.45) ** 1.4 * 1.8
        chord = 0.27 * (1 - 0.35 * f) * (1 - step(0.72, 1.02, f) * 0.86)
        row, line = [], []
        for j in range(nv):
            v = j / (nv - 1)
            finger = 0.035 * abs(sin(pi * (f * 15))) * v**4
            z = front - (chord - finger) * v
            y = 0.055 * sin(pi * v) ** 0.7 * (1 - f) + 0.16 * sin(f * pi * 0.75) * 0.55
            row.append((s * x, float(y), float(z)))
            c = blend(GREY, 0xAAB7C3, 0.5 + 0.5 * sin(v * 17))
            c = blend(c, WHITE, float(step(0.84, 0.95, v)))
            c = blend(c, INK, float(step(0.78, 0.84, f + 0.04 * v)))
            line.append(blend(c, WHITE, float(step(0.965, 0.985, f))))
        rows.append(row)
        tones.append(line)
    h.grid("Paint", rows, colors=np.array(tones), flip=s > 0)
    h.grid("Paint", np.array(rows) - np.array([0, 0.006, 0]), colors=0.6 * np.array(tones) + 0.36, flip=s < 0)
    h.finish()


def swallow(h, at, turn, k=1.0):
    """One swallow, small enough for the bow of a key. It faces +z before turning."""
    q = Q(Y, turn)
    p = lambda x, y, z: V(at) + q @ (V((x, y, z)) * k)
    blue, rust, cream = 0x27406E, 0xB4512C, 0xF4E9D5
    rows, tones = [], []
    n = 14
    # A slim body from the tail to the crown, turned about a bent line.
    line = [(-0.017, 0.0075, 0.0012), (-0.012, 0.0088, 0.0034), (-0.005, 0.0105, 0.0054), (0.002, 0.013, 0.006), (0.0065, 0.0162, 0.0051), (0.0092, 0.0192, 0.0048), (0.0112, 0.0208, 0.0043), (0.0136, 0.0212, 0.0026), (0.0149, 0.0211, 0.0004)]
    for i, (z, y, r) in enumerate(line):
        row, tone = [], []
        for j in range(n):
            a = tau * j / n
            row.append(tuple(p(r * cos(a), y + r * sin(a), z)))
            up = sin(a)
            c = blend(cream, blue, float(step(-0.15, 0.2, up)))
            if z > 0.006:
                c = blend(rust, blue, float(step(0.05, 0.35, up)))
            tone.append(c)
        rows.append(row)
        tones.append(tone)
    h.grid("Paint", rows, colors=np.array(tones), wrap=True)
    h.rod(p(0, 0.0209, 0.0143), p(0, 0.0205, 0.0172), 0.0011 * k, rgb(INK), "Paint", 0.0002 * k, 6)
    for s in (-1, 1):
        h.ball(p(0.0037 * s, 0.0217, 0.0115), (0.0009 * k,) * 3, rgb(0x101014), "Gloss", n=7, k=5)
        # Long wings, crossed over a forked tail.
        pts = [p(0.0052 * s, 0.0155, 0.004), p(0.0066 * s, 0.0118, -0.004), p(0.0028 * s, 0.0112, -0.016), p(-0.0012 * s, 0.0115, -0.026), p(0.0012 * s, 0.0128, -0.015), p(0.003 * s, 0.0158, -0.003)]
        n_ = (q @ V((0.8 * s, 0.6, 0))).normalized()
        for flip in (1, -1):
            f = tuple(range(6))
            h.part("Paint", pts, [f if flip > 0 else f[::-1]], 0x1E3158, normals=[n_ * flip] * 6, smooth=True)
        h.rod(p(0.0006 * s, 0.0078, -0.015), p(0.0042 * s, 0.0052, -0.031), 0.0011 * k, rgb(0x1E3158), "Paint", 0.0002 * k, 5)
        h.rod(p(0.0018 * s, 0.0082, -0.002), p(0.0018 * s, 0.0, 0.0), 0.0005 * k, rgb(0x3A2A22), "Paint", n=5)


def swallows():
    h = Make("Swallows")
    k = sizes()["key"]["length"] / 2
    b = -k + 0.105
    swallow(h, (b + 0.03, 0.0148, 0.109), 2.4)
    swallow(h, (b - 0.03, 0.0158, -0.062), 0.5)
    h.finish()


def build():
    gull()
    swallows()
