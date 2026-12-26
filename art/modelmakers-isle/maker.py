"""The modelmaker: a very old tortoise at the table, tweezers in hand."""

from kit import *
from mathutils import Quaternion as Q
from sculpt import Clay
from scutes import scutes

LEATHER, STRAP, HORN = 0x9C5D34, 0x6E3F24, 0xD8BE8C
BRASS = 0xE0AE50

# The shell stands upright and leans over the table.
lean = 0.2
middle = np.array([0, 1.27, -0.14])
along_, across_, back_ = np.array([0, cos(lean), sin(lean)]), np.array([1.0, 0, 0]), np.array([0, sin(lean), -cos(lean)])
LONG, WIDE, HIGH = 0.95, 0.77, 0.66
X_ = np.array([1.0, 0, 0])


def local(x, y, z):
    """A point of the island as the tortoise sees it."""
    m = layout["maker"]
    t = m["turn"]
    dx, dy, dz = x - m["at"][0], y - m["at"][1], z - m["at"][2]
    return np.array([dx * cos(t) - dz * sin(t), dy, dx * sin(t) + dz * cos(t)]) / m["size"]


def shell(u, v, lift=0.0):
    """A point on the back, with u along the spine and v across it, both to 1."""
    u, v = np.asarray(u, dtype=float), np.asarray(v, dtype=float)
    r = np.minimum(1, np.hypot(u, v))
    high = HIGH * (1 - r**2.6) ** 0.52 + lift
    return middle + u[..., None] * LONG * along_ + v[..., None] * WIDE * across_ + high[..., None] * back_


def belly(x, y, lift=0.0):
    """The front of the belly plate, as a depth over the height and the width."""
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    t = (y - 1.02) / 0.68
    round_ = np.clip(1 - np.abs(t) ** 2.8 - (np.abs(x) / 0.63) ** 2.6, 0, 1)
    return -0.06 + 0.42 * round_**0.5 + 0.07 * t * (np.abs(t) < 1.2) + lift


def carapace(root):
    h = Make("MakerShell", parent=root)
    nr, na = 60, 200
    r = np.linspace(0.001, 1, nr) ** 0.9
    a = np.linspace(0, tau, na, endpoint=False)
    R, A = np.meshgrid(r, a, indexing="ij")
    u, v = R * np.cos(A), R * np.sin(A)
    seam, _, _, rim = scutes(u, v)
    mound = 0.05 * step(0, 0.16, seam) * np.where(rim, 0.42, 1) - 0.016 * np.exp(-((seam / 0.016) ** 2))
    p = shell(u, v)
    # Push along the slope of a plain dome, and let the rim flare out.
    dome = p - middle
    n = unit((dome @ along_)[..., None] / LONG**2 * along_ + (dome @ across_)[..., None] / WIDE**2 * across_ + (dome @ back_)[..., None] / HIGH**2 * back_)
    p = p + n * mound[..., None]
    flare = step(0.84, 1.0, R)
    p = p + (np.cos(A)[..., None] * along_ + np.sin(A)[..., None] * across_) * (flare * 0.045 * (1 + 0.3 * np.cos(25 * A + pi)))[..., None]
    uv = np.stack((v / 2.06 + 0.5, u / 2.06 + 0.5), -1)
    shade = (0.8 + 0.25 * step(0.0, 0.1, seam))[..., None] * np.ones(3)
    h.grid("Shell", p, colors=shade, uv=uv, wrap=True, face="out")
    # The rim folds under and runs to the belly plate.
    rows, tones = [], []
    edge = p[-1]
    out = np.cos(a)[:, None] * along_ + np.sin(a)[:, None] * across_
    lobe = 0.5 + 0.5 * np.cos(25 * a + pi)
    for d, k, t in ((0.0, 0.0, 1.0), (-0.006, -0.018, 1.0), (-0.02, -0.036, 0.96), (-0.05, -0.044, 0.88), (-0.085, -0.045, 0.74), (-0.13, -0.042, 0.55), (-0.34, -0.02, 0.24)):
        rows.append(edge + out * d + back_ * k)
        # From below every shield of the rim is honey coloured, with a dark wedge at its seam.
        wedge = step(0.34 + 2.4 * d, 0.12 + 2.4 * d, lobe) + 0.4 * step(0.16, 0.0, lobe)
        ring = 1 + 0.05 * np.sin(150 * d + 5 * lobe)
        tones.append(blend(0xD9AF68, 0x4A2F1C, np.clip(wedge, 0, 1)) * (t * ring)[:, None])
    h.grid("Horn", rows, colors=np.array(tones), wrap=True, face=-back_)
    # The belly plate: pale horn with a seam down the middle and five across.
    xs, ys = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-1, 1, 53), indexing="ij")
    squeeze = np.sqrt(np.clip(1 - 0.5 * xs**2, 0, 1)), np.sqrt(np.clip(1 - 0.5 * ys**2, 0, 1))
    x, y = 0.63 * xs * squeeze[1], 1.02 + 0.68 * ys * squeeze[0]
    z = belly(x, y)
    lines = np.min([np.abs(y - k - 0.03 * np.cos(7 * x)) for k in (0.62, 0.84, 1.06, 1.3, 1.5)], axis=0)
    seam = np.minimum(np.abs(x + 0.008 * np.sin(9 * y)), lines)
    p = np.stack((x, y, z - 0.012 * np.exp(-((seam / 0.012) ** 2))), -1)
    c = blend(0xE9D09A, 0xC2954F, step(-0.3, 0.7, noise(p, 0.2, 9)))
    c = blend(c, 0xF3E3BC, 0.6 * step(0.02, 0.09, seam))
    c = blend(c, 0x5E3D22, 0.85 * np.exp(-((seam / 0.011) ** 2)))
    h.grid("Horn", p, colors=c, face=Z)
    # Its edge turns back to the shell, so the two close around him.
    loop = np.concatenate((p[:, 0], p[-1, 1:], p[-2::-1, -1], p[0, -2:0:-1]))
    tone = np.concatenate((c[:, 0], c[-1, 1:], c[-2::-1, -1], c[0, -2:0:-1]))
    mid = np.array([0, 1.02, 0])
    back = [loop + (mid - loop) * np.array([k, k, 0]) + np.array([0, 0, -d]) for k, d in ((0, 0), (0.02, 0.05), (0.07, 0.13), (0.12, 0.26))]
    h.grid("Horn", back, colors=np.array([tone * k for k in (1, 0.8, 0.55, 0.3)]), wrap=True, face="out")
    patch(h)
    drawers(h)
    h.finish()


def seat(u, v, lift=0.0):
    """Where something can be fixed to the shell: a point and three axes."""
    p = V(shell(u, v, lift=lift))
    a = V(shell(u + 0.02, v)) - V(shell(u - 0.02, v))
    b = V(shell(u, v + 0.02)) - V(shell(u, v - 0.02))
    n = a.cross(b).normalized()
    if n.dot(p - V(middle)) < 0:
        n = -n
    up = (V((0, 1, 0)) - n * n.y).normalized()
    return p, n, up, up.cross(n)


def patch(h):
    """A brass patch with rivets where the shell once cracked."""
    p, n, up, side = seat(0.36, -0.36, 0.045)
    n_ = 5
    pts = lambda k, d: [p + side * (0.105 * k * cos(t) * (1 + 0.12 * cos(3 * t))) + up * (0.085 * k * sin(t) * (1 + 0.1 * sin(2 * t))) + n * (d - 0.35 * (0.105 * k * cos(t)) ** 2 / 0.6) for t in np.linspace(0, tau, 28, endpoint=False)]
    h.grid("Brass", [pts(1.0, -0.02), pts(1.0, 0.004), pts(0.95, 0.01), pts(0.02, 0.012)], 0xC98E45, wrap=True, face=n)
    for i in range(n_ * 2):
        t = tau * i / (n_ * 2)
        q = p + side * (0.088 * cos(t)) + up * (0.07 * sin(t)) + n * 0.008
        h.pin(q, 0.008, 0xF2D18A, "Brass", n)


def drawers(h):
    """Little drawers for screws, eyes and window frames, built into his flank."""
    for u, v, w, t, open_ in ((0.3, -0.78, 0.24, 0.13, 0.0), (0.09, -0.83, 0.28, 0.13, 0.1), (-0.12, -0.83, 0.28, 0.13, 0.0), (-0.33, -0.77, 0.24, 0.13, 0.03),
                              (0.24, 0.79, 0.24, 0.13, 0.0), (0.03, 0.83, 0.28, 0.13, 0.05), (-0.18, 0.81, 0.26, 0.13, 0.0)):
        p, n, up, side = seat(u, v, 0.02)
        n = (n + V(back_) * -0.1 + Y * 0.0).normalized()
        up = (Y - n * n.y).normalized()
        side = up.cross(n)
        c = p + n * 0.02
        for s in (-1, 1):
            h.board(c + side * s * (w / 2 + 0.012) - n * 0.12, c + side * s * (w / 2 + 0.012) + n * 0.045, t + 0.05, 0.022, 0x5A3823, "Oak", side, 0.005)
            h.board(c + up * s * (t / 2 + 0.012) - side * (w / 2 + 0.02) - n * 0.035, c + up * s * (t / 2 + 0.012) + side * (w / 2 + 0.02) - n * 0.035, 0.16, 0.02, 0x5A3823, "Oak", up, 0.005)
        f = c + n * (0.03 + open_)
        h.board(f - side * w / 2, f + side * w / 2, 0.022, t, vary(0xC98F52, 0.06), "Oak", up, 0.006)
        h.turn("Brass", f + n * 0.01, [(0.017, 0), (0.007, 0.006), (0.006, 0.014), (0.017, 0.024), (0.013, 0.034), (0.001, 0.037)], rgb(BRASS), Z.rotation_difference(n), 12)
        if open_ > 0.02:
            for s in (-1, 1):
                h.board(f + side * s * (w / 2 - 0.008) - n * open_, f + side * s * (w / 2 - 0.008), t * 0.8, 0.012, 0xB98448, "Oak", side, 0.003)
            for i in range(6):
                q = f - n * open_ * 0.55 + side * (-0.09 + 0.036 * i) + up * 0.02
                h.rod(q, q + up * (0.08 + 0.02 * (i % 3)) + side * 0.02 * (i % 2), 0.006, vary([0xC9432E, 0xE8C25A, 0x3E7FA8][i % 3], 0.1), "Paint", n=6)


def hide(p, n, hollow, ridge, pale=0.0):
    """Old skin: warm grey and olive, ochre where light falls, dark in the wrinkles."""
    c = blend(0xA99F78, 0x868763, step(-0.5, 0.7, noise(p, 0.2, 5)))
    c = blend(c, 0xBFA17C, 0.4 * step(0.0, 0.8, noise(p, 0.24, 31)))
    c = blend(c, 0xCDBE8C, 0.6 * step(0.05, 0.8, 0.6 * noise(p, 0.09, 9) + 0.5 * ridge))
    c = blend(c, 0xE3D0A0, np.clip(pale, 0, 1) * 0.75)
    c = blend(c, 0x5A4833, 0.8 * step(0.1, 0.65, hollow))
    c = blend(c, 0xEEDFB2, 0.45 * step(0.35, 0.8, ridge))
    return blend(c, 0x6B5F44, 0.22 * step(0.45, 0.8, noise(p, 0.04, 17)))


def scales(p, size, seed):
    """How far each point is from the border between two scales."""
    r = np.random.default_rng(seed)
    i = np.floor(p / size).astype(int)
    f1, f2 = np.full(p.shape[:-1], 9.0), np.full(p.shape[:-1], 9.0)
    table = r.random((17, 17, 17, 3))
    for a in range(-1, 2):
        for b in range(-1, 2):
            for c in range(-1, 2):
                k = i + np.array([a, b, c])
                q = (k + 0.15 + 0.7 * table[k[..., 0] % 17, k[..., 1] % 17, k[..., 2] % 17]) * size
                d = np.linalg.norm(p - q, axis=-1)
                near = d < f1
                f2 = np.where(near, f1, np.minimum(f2, d))
                f1 = np.where(near, d, f1)
    return (f2 - f1) / size


def cast(h, clay, triangles, paint, pivot=(0, 0, 0), smooth=1, mat="Hide"):
    p, faces, n = clay.skin(triangles, smooth)
    d = clay.voxel * 3.5
    hollow = np.clip(1 - clay.sample(p + n * d) / d, 0, 1)
    ridge = np.clip(1 + clay.sample(p - n * d) / d, 0, 1)
    h.part(mat, p - np.array(pivot), faces, colors=np.clip(paint(p, n, hollow, ridge), 0, 1), normals=n, smooth=True)


def emboss(clay, make, reach=0.05):
    """Add relief, but only to the cells close to the surface."""
    near = np.abs(clay.d) < reach
    clay.d[near] += make(clay.p[near].astype(float)).astype(np.float32)


def body(root):
    h = Make("MakerBody", parent=root)
    c = Clay((-0.8, -0.05, -0.62), (0.8, 2.4, 0.86), 0.0138)
    c.press(middle + np.array([0, 0.0, 0.02]), (0.52, 0.72, 0.2), soft=0.05)
    for s in (-1, 1):
        # Legs like tree trunks, bent a little at the knee.
        c.press((0.31 * s, 0.66, 0.0), (0.42 * s, 0.42, 0.14), 0.24, 0.215, soft=0.1)
        c.press((0.42 * s, 0.42, 0.14), (0.42 * s, 0.14, 0.05), 0.205, 0.195, soft=0.07)
        c.press((0.43 * s, 0.1, 0.12), (0.22, 0.125, 0.26), soft=0.09)
        c.press((0.47 * s, 1.62, 0.1), (0.2, 0.19, 0.2), soft=0.12)
    # The neck comes out of loose folds and stretches forward.
    path = arc([(0, 1.62, 0.1), (0, 1.86, 0.25), (0, 2.05, 0.43), (0, 2.18, 0.6)], 12)
    for i in range(11):
        r0, r1 = 0.205 - 0.0072 * i, 0.205 - 0.0072 * (i + 1)
        c.press(tuple(path[i]), tuple(path[i + 1]), r0, r1, soft=0.05)
    c.press((0, 1.72, 0.14), (0.38, 0.15, 0.22), soft=0.12)
    c.press((0, 1.8, 0.31), (0.15, 0.13, 0.1), soft=0.09)
    c.floor(0.0, 0.025)
    line = np.array([tuple(q) for q in path])

    def relief(p):
        d = ((p[:, None, :] - line[None]) ** 2).sum(-1)
        # Rings around the neck. They hang lower under the chin and fork here and there.
        near = d.argmin(1)
        way = unit(np.gradient(line, axis=0))[near]
        k = near / 11 + ((p - line[near]) * way).sum(-1) / 0.78
        k = k + 0.05 * noise(p, 0.2, 5) + 0.018 * noise(p, 0.07, 8)
        on = step(1.6, 1.78, p[:, 1] + 0.5 * np.maximum(0, p[:, 2] - 0.12))
        wave = 1 - np.abs(np.sin(k * 24)) ** 0.7 * 2
        out = -0.0165 * wave * on * (0.75 + 0.4 * noise(p, 0.16, 3)) * -1
        legs = step(0.75, 0.5, p[:, 1])
        out = out + legs * (0.013 * np.exp(-((scales(p, 0.085, 3) / 0.14) ** 2)) - 0.005)
        knee = np.exp(-(((p[:, 1] - 0.42) / 0.12) ** 2))
        return out + 0.012 * knee * np.sin(p[:, 1] * 95 + 3 * noise(p, 0.13, 7))

    emboss(c, relief, 0.05)
    cast(h, c, 30000, lambda p, n, a, b: hide(p, n, a, b, 0.8 * step(0.2, 0.9, n[:, 2] - 0.5 * n[:, 1]) * step(1.6, 1.9, p[:, 1])))
    # Four blunt nails on each foot.
    for s in (-1, 1):
        for i in range(4):
            a = (i - 1.5) * 0.42 + 0.1 * s
            p = V((0.43 * s + 0.21 * sin(a), 0.058, 0.12 + 0.24 * cos(a)))
            h.ball(p, (0.042, 0.03, 0.045), blend(HORN, 0x6B5236, 0.3), "Horn", Q(Y, a) @ Q(X, 0.35), 12, 8)
    shirt(h, c)
    apron(h, c)
    h.finish()


def shirt(h, clay):
    """The striped shirt between the neck and the sleeves, with a soft open collar."""
    core = np.array([0, 1.6, 0.06])
    up, ahead = unit(np.array([0, 0.82, 0.57])), unit(np.array([0, -0.57, 0.82]))
    n, m = 120, 22
    turn = np.linspace(0, tau, n, endpoint=False)
    reach = np.zeros((m, n))
    ways = np.zeros((m, n, 3))
    for i in range(m):
        t = 0.64 + 1.2 * i / (m - 1)
        ways[i] = cos(t) * up + sin(t) * (np.cos(turn)[:, None] * ahead + np.sin(turn)[:, None] * X_)
        far = np.full(n, 0.72)
        for _ in range(140):
            free = clay.sample(core + ways[i] * far[:, None]) > 0.02
            far = np.where(free, far - 0.005, far)
        reach[i] = far
    # Cloth bridges the small dents of the skin below it.
    for _ in range(5):
        wide = np.pad(reach, ((1, 1), (0, 0)), mode="edge")
        soft = (np.roll(reach, 1, 1) + np.roll(reach, -1, 1) + wide[:-2] + wide[2:]) / 4
        reach = np.maximum(reach, soft)
    # The collar is an even ring, whatever the folds of the neck do below it.
    for _ in range(40):
        ease = np.array([1.0, 0.7, 0.4, 0.15])[:, None]
        reach[:4] += ease * ((np.roll(reach[:4], 2, 1) + np.roll(reach[:4], -2, 1)) / 2 - reach[:4])
    f = np.linspace(0, 1, m)[:, None]
    fold = 0.007 * np.sin(9 * turn + 5 * f) * np.sin(pi * f) + 0.005 * np.sin(23 * turn + 9 * f + 2 * np.sin(3 * turn)) * f
    p = core + ways * (reach + fold)[..., None]
    blue = (np.arange(n) % 6 == 0)[None, :, None]
    tone = np.where(blue, rgb(0x5E8FB8), rgb(0xF6EFDF)) * (0.93 + 7 * fold)[..., None]
    h.grid("Cloth", p, colors=np.clip(tone, 0, 1), wrap=True, face="out")
    # The collar stands up a little and falls open in front.
    ring = p[0]
    out = unit(ring - core - ((ring - core) @ up)[:, None] * up)
    open_ = np.exp(-((np.minimum(turn, tau - turn) / 0.3) ** 2))[:, None]
    rows = [ring - out * 0.004, ring + up * 0.05 * (1 - open_) - out * 0.012, ring + up * 0.062 * (1 - open_) + out * 0.006, ring + up * 0.04 * (1 - open_) + out * 0.03, ring - up * 0.03 + out * (0.05 + 0.02 * open_)]
    shade = [np.where(blue[0], rgb(0x5E8FB8), rgb(0xF6EFDF)) * k for k in (0.7, 0.85, 1.0, 1.0, 0.92)]
    h.grid("Cloth", rows, colors=np.array(shade), wrap=True, face="out")


def onto(clay, points, lift=0.0):
    """Lay a line on the sculpted skin: each point moves out from the body's axis until it is clear."""
    out = []
    for q in points:
        q = np.array(tuple(q), dtype=float)
        way = unit(q - np.array([0, q[1] - 0.05, 0.02]))
        for _ in range(60):
            if clay.sample(q[None])[0] > lift:
                break
            q = q + way * 0.006
        out.append(tuple(q))
    return out


def ribbon(h, pts, w, t, tone, m="Leather", side=None, stitch=False):
    """A leather strap along a path, with rounded edges and a row of stitches."""
    n = len(pts)
    rows, shade = [], []
    for i, p in enumerate(pts):
        p = V(p)
        d = (V(pts[min(n - 1, i + 1)]) - V(pts[max(0, i - 1)])).normalized()
        o = V(side[i]) if isinstance(side, list) else V(side)
        s = d.cross(o).normalized()
        o = s.cross(d).normalized()
        rows.append([tuple(p + s * w * a + o * t * b) for a, b in ((-0.5, 0), (-0.48, 0.8), (-0.4, 1), (0.4, 1), (0.48, 0.8), (0.5, 0), (0.4, -0.2), (-0.4, -0.2))])
        k = 0.94 + 0.08 * sin(i * 0.9)
        shade.append([[k * q] * 3 for q in (0.75, 1.12, 1, 1, 1.12, 0.75, 0.5, 0.5)])
    h.grid(m, rows, tone, shade, wrap=True, face="out")
    if stitch:
        for i in range(1, n - 1):
            p, q = V(pts[i]), V(pts[i + 1])
            d = (q - p).normalized()
            o = V(side[i]) if isinstance(side, list) else V(side)
            s = d.cross(o).normalized()
            for e in (-0.38, 0.38):
                a = p + s * w * e + o * t * 1.02
                h.rod(a, a + d * min(0.022, (q - p).length * 0.6), 0.0028, rgb(0xE8CF9C), "Paint", n=4)


def apron(h, clay):
    """A leather apron over the belly, with a pocket for pencils and a rule."""
    nu, nv = 34, 27
    rows, shade = [], []
    for i in range(nu):
        f = i / (nu - 1)
        y = 1.55 - 1.27 * f
        half = 0.25 + 0.3 * float(step(0.02, 0.36, f)) - 0.02 * f
        row, tones = [], []
        for j in range(nv):
            v = 2 * j / (nv - 1) - 1
            x = half * v
            # It lies on the belly and hangs free below it.
            low = max(y, 0.86)
            z = float(belly(x * 0.98, low)) + 0.026
            free = max(0.0, 0.86 - y)
            z += 0.02 * sin(9 * v + 1) * min(1, free * 2.4) + 0.1 * free
            z = max(z, 0.2 + 0.25 * free) + 0.006 * sin(11 * v + 5 * f)
            row.append((x, y, z))
            edge = min(j, nv - 1 - j, i, nu - 1 - i)
            tones.append([(1.18 if edge == 1 else 0.7 if edge == 0 else 0.94 + 0.09 * float(fractal(np.array([x, y, 0.0]), 0.16, 3)))] * 3)
        rows.append(row)
        shade.append(tones)
    p = np.array(rows)
    h.grid("Leather", p, LEATHER, shade, flip=True)
    h.grid("Leather", p - np.array([0, 0, 0.014]), 0x6B3F25, 0.7 * np.ones_like(p))
    at = lambda i, j: p[i, j]
    # Stitches along the edge.
    line = [at(i, 1) for i in range(1, nu - 1)] + [at(nu - 2, j) for j in range(1, nv - 1)] + [at(i, nv - 2) for i in range(nu - 2, 0, -1)] + [at(1, j) for j in range(nv - 2, 0, -1)]
    line = arc([tuple(q + np.array([0, 0, 0.004])) for q in line[::3]], 200)
    for a, b in zip(line[::2], line[1::2]):
        h.rod(a, b, 0.0036, rgb(0xEBD3A0), "Paint", n=4)
    # The pocket bulges a little and has a stitched seam of its own.
    i0, i1, j0, j1 = 15, 24, 6, 20
    quad, tones = [], []
    for i in range(i0, i1 + 1):
        row, line = [], []
        for j in range(j0, j1 + 1):
            u, v = (i - i0) / (i1 - i0), (j - j0) / (j1 - j0)
            rise = 0.012 + 0.03 * sin(pi * v) ** 0.6 * (1 - u**3)
            row.append(at(i, j) + np.array([0, 0, rise]))
            line.append([0.72 if j in (j0, j1) or i == i1 else 1.16 if i == i0 else 1.03] * 3)
        quad.append(row)
        tones.append(line)
    h.grid("Leather", quad, 0xB4713F, tones, flip=True)
    h.grid("Leather", np.array(quad) - np.array([0, 0, 0.006]), 0x5E3820, tones)
    top = [V(q) - V((0, 0, 0.014)) for q in quad[0]]
    for j, tall, r, tone, kind in ((2, 0.17, 0.0125, 0xE8B53C, "pencil"), (4, 0.13, 0.0125, 0x3E7FA8, "pencil"), (10, 0.13, 0.03, 0xE6C27C, "rule"), (7, 0.18, 0.01, 0xB5703C, "brush")):
        b = top[j]
        d = V((0.12 * (j - 7) / 7, 1, 0.1)).normalized()
        if kind == "rule":
            for s in (-0.5, 0.5):
                h.board(b - d * 0.1 + X * 0.034 * s, b + d * (tall - 0.03 * s) + X * 0.034 * s, 0.032, 0.01, tone, "Oak", Z, 0.003)
            h.pin(b + d * (tall - 0.03), 0.012, BRASS, "Brass", Z)
            continue
        h.rod(b - d * 0.1, b + d * tall, r, rgb(tone), "Paint", n=7)
        if kind == "pencil":
            h.rod(b + d * tall, b + d * (tall + 0.035), r, rgb(0xF0D6A8), "Paint", 0.003, 7)
            h.rod(b + d * (tall + 0.028), b + d * (tall + 0.042), 0.005, rgb(0x3A3030), "Paint", 0.001, 6)
        else:
            h.turn("Paint", b + d * tall, [(0.01, 0), (0.017, 0.02), (0.014, 0.05), (0.001, 0.07)], rgb(0x4A3A30), Z.rotation_difference(d), 10)
    # Straps from the bib over the shoulders to the back of the neck.
    for s, j in ((-1, 2), (1, nv - 3)):
        a = at(1, j) + np.array([0, 0, 0.012])
        pts = arc([tuple(a), (0.24 * s, 1.66, 0.3), (0.27 * s, 1.78, 0.2), (0.27 * s, 1.88, 0.06), (0.2 * s, 1.94, -0.06), (0.05 * s, 1.97, -0.1)], 22)
        pts = [pts[0], *[V(q) for q in onto(clay, pts[1:], 0.034)]]
        ribbon(h, pts, 0.055, 0.011, STRAP, "Leather", [tuple((q - V((0, 1.68, 0.02))).normalized()) for q in pts])
        h.pin(V(a) + Z * 0.012, 0.02, BRASS, "Brass", Z)


def sleeve(h, a, b, ra, rb, pivot):
    """A striped linen sleeve, rolled up above the elbow."""
    a, b = V(a) - V(pivot), V(b) - V(pivot)
    d = (b - a).normalized()
    u = d.cross(Y).normalized() if abs(d.y) < 0.9 else d.cross(X).normalized()
    w = u.cross(d)
    n, m = 40, 13
    rows, shade = [], []
    for i in range(m):
        f = i / (m - 1)
        row, tones = [], []
        for j in range(n):
            t = tau * j / n
            crease = 0.013 * sin(3 * t + 9 * f) * sin(pi * f) + 0.009 * sin(7 * f * tau * 0.6 + 2 * sin(t))
            r = ra + (rb - ra) * f + 0.03 * sin(pi * f) + crease
            row.append(tuple(a + d * ((b - a).length * f) + (u * cos(t) + w * sin(t)) * r))
            stripe = rgb(0x5E8FB8) if j % 5 == 0 else rgb(0xF6EFDF)
            tones.append(stripe * (0.9 + 5 * crease))
        rows.append(row)
        shade.append(tones)
    h.grid("Cloth", rows, colors=np.clip(np.array(shade), 0, 1), wrap=True, face="out")
    # Three soft turns of the roll.
    for k, (g, big) in enumerate(((0.93, 0.036), (1.03, 0.04), (1.12, 0.033))):
        rows, shade = [], []
        for j in range(n):
            t = tau * j / n
            o = u * cos(t) + w * sin(t)
            c = a + d * ((b - a).length * g + 0.008 * sin(2 * t + k)) + o * (rb + 0.018 + 0.004 * sin(5 * t + 2 * k))
            rows.append([tuple(c + o * big * cos(s) + d * big * 0.9 * sin(s)) for s in np.linspace(0, tau, 9)])
            shade.append([(rgb(0x5E8FB8) if j % 5 == 0 else rgb(0xF6EFDF)) * (0.75 + 0.27 * max(0, cos(s))) for s in np.linspace(0, tau, 9)])
        rows.append(rows[0])
        shade.append(shade[0])
        h.grid("Cloth", rows, colors=np.clip(np.array(shade), 0, 1), face="out")


def arm(root, side):
    """One arm with its hand. The right one rests, the left one holds the tweezers."""
    s = side
    pivot = np.array([0.5 * s, 1.62, 0.12])
    if s < 0:
        elbow, wrist = np.array([-0.93, 1.3, 0.06]), local(-2.62, 3.63, 1.32)
        grip = local(-2.56, 3.56, 1.5)
    else:
        elbow, wrist = np.array([0.86, 1.3, 0.38]), local(-0.92, 4.08, 1.5)
        grip = local(-0.98, 4.1, 1.68)
    h = Make("MakerArmRight" if s < 0 else "MakerArmLeft", tuple(pivot), parent=root)
    low = np.minimum.reduce([pivot, elbow, wrist, grip]) - 0.24
    high = np.maximum.reduce([pivot, elbow, wrist, grip]) + 0.26
    c = Clay(low, high, 0.0105)
    c.press(tuple(pivot), tuple(elbow), 0.15, 0.125, soft=0.05)
    c.press(tuple(elbow), tuple(elbow + (wrist - elbow) * 0.4), 0.125, 0.132, soft=0.05)
    c.press(tuple(elbow + (wrist - elbow) * 0.4), tuple(wrist), 0.13, 0.088, soft=0.05)
    way = unit(grip - wrist)
    flat = np.array([0.0, 1.0, 0.0])
    flat = unit(flat - way * (flat @ way))
    wide = np.cross(flat, way)
    c.press(tuple(wrist), tuple(grip - way * 0.03), 0.085, 0.075, soft=0.05)
    claws = []
    if s < 0:
        # Four short fingers spread on the frame of the tray, and a thumb.
        for i in range(4):
            o = (i - 1.5) * 0.052
            a = grip + wide * o
            b = a + way * (0.085 - 0.012 * abs(i - 1.4)) + wide * o * 0.45 - flat * 0.012
            c.press(tuple(a), tuple(b), 0.041, 0.034, soft=0.02)
            claws.append((b, unit(way + wide * o * 3 - flat * 0.35)))
        b = grip - wide * 0.115 + way * 0.01 - flat * 0.012
        c.press(tuple(grip - wide * 0.05 - way * 0.04), tuple(b), 0.04, 0.034, soft=0.025)
        claws.append((b, unit(way - wide * 0.9 - flat * 0.3)))
    else:
        # The tweezers lie between thumb and finger; the others curl away.
        tip = grip + way * 0.11 - flat * 0.075
        for i in range(4):
            o = (i - 1.2) * 0.05
            a = grip + wide * o + flat * 0.015
            m = a + way * (0.085 - 0.014 * i) + flat * 0.01
            b = tip + wide * 0.018 if i == 0 else m + way * 0.02 - flat * (0.07 + 0.006 * i)
            c.press(tuple(a), tuple(m), 0.042, 0.037, soft=0.02)
            c.press(tuple(m), tuple(b), 0.037, 0.031, soft=0.02)
            claws.append((b, unit(b - m)))
        a, b = grip - wide * 0.05 - flat * 0.03, tip - wide * 0.05 - way * 0.01
        c.press(tuple(a), tuple(b), 0.043, 0.032, soft=0.025)
        claws.append((b, unit(b - a)))
    axis = unit(wrist - elbow)

    def relief(p):
        # Big overlapping scales on the forearm and wrinkles at the wrist.
        t = (p - elbow) @ axis / np.linalg.norm(wrist - elbow)
        on = step(-0.1, 0.12, t) * step(1.15, 0.85, t)
        out = on * (0.012 * np.exp(-((scales(p, 0.07, 8) / 0.16) ** 2)) - 0.006 * step(0.1, 0.5, scales(p, 0.07, 8)))
        ring = np.exp(-(((t - 0.98) / 0.09) ** 2))
        out = out + 0.005 * ring * np.sin(t * 130 + 3 * noise(p, 0.05, 2))
        hand = step(1.02, 1.2, t)
        return out + hand * (0.004 * np.exp(-((scales(p, 0.03, 5) / 0.16) ** 2)) - 0.0015)

    emboss(c, relief, 0.035)
    cast(h, c, 15000, lambda p, n, a, b: hide(p, n, a, b, 0.2), pivot)
    for b, d in claws:
        q = Z.rotation_difference(V(d))
        h.turn("Horn", V(b - pivot) + V(d) * 0.012, [(0.026, 0), (0.026, 0.01), (0.021, 0.026), (0.011, 0.042), (0.001, 0.048)], blend(HORN, 0x7A5C3A, 0.25), q, 12)
    cut = pivot + (elbow - pivot) * 0.78
    sleeve(h, pivot - (elbow - pivot) * 0.12, cut, 0.2, 0.172, pivot)
    if s > 0:
        # Steel tweezers with a tree that is looking for its place.
        end = V(tip - pivot) + V(way) * 0.2 - V(flat) * 0.13
        top = V(tip - pivot) - V(way) * 0.12 + V(flat) * 0.14
        for k in (-1, 1):
            m = V(tip - pivot) + V(wide) * (0.016 * k - 0.02)
            h.tube(arc([top, m, end + V(wide) * 0.004 * k], 14), [0.008, 0.009, 0.0095, 0.0095, 0.0095, 0.009, 0.0085, 0.008, 0.007, 0.006, 0.005, 0.0045, 0.004, 0.0035], rgb(0xD5D9DC), "Steel", 7)
        h.rod(end - Y * 0.045, end + Y * 0.02, 0.005, rgb(0x7A5636), "Paint", n=6)
        g = np.random.default_rng(6)
        for i in range(7):
            d = V((g.normal(), g.normal() * 0.6, g.normal())).normalized()
            h.ball(end + Y * 0.05 + d * 0.022, (0.028, 0.026, 0.028), vary(0x5E9A35, 0.12), "Leaf", n=9, k=6)
    h.finish()


neck = np.array([0, 2.17, 0.6])
EYE = np.array([0.122, 0.085, 0.25])
GAZE = unit(np.array([0.56, 0.02, 0.83]))
BALL = 0.07


def smile(z):
    """The height of the mouth along the head: a small hook in front, turned up at the corners."""
    front = 0.012 * np.cos((z - 0.3) * 13) * step(0.5, 0.36, z) - 0.014 * step(0.44, 0.48, z)
    return -0.056 + front + 0.03 * step(0.4, 0.26, z) + 0.066 * step(0.235, 0.12, z)


def face(root):
    h = Make("MakerHead", tuple(neck), Q(Y, 0.12) @ Q(X, 0.3), root)
    c = Clay((-0.29, -0.29, -0.24), (0.29, 0.27, 0.54), 0.0062)
    c.press((0, 0.045, 0.12), (0.178, 0.15, 0.22), soft=0.04)
    c.press((0, 0.02, 0.3), (0.132, 0.118, 0.18), soft=0.07)
    c.press((0, 0.0, 0.4), (0.084, 0.082, 0.08), soft=0.05)
    c.press((0, -0.05, 0.452), (0.026, 0.04, 0.022), soft=0.03)
    c.press((0, -0.078, 0.26), (0.115, 0.055, 0.19), soft=0.05)
    c.press((0, -0.02, 0.03), (0, -0.07, -0.1), 0.145, 0.108, soft=0.06)
    c.press((0, -0.125, 0.12), (0.085, 0.05, 0.12), soft=0.06)
    for s in (-1, 1):
        c.press((0.122 * s, -0.035, 0.12), (0.075, 0.09, 0.12), soft=0.05)
        # Brow, cheekbone and the bag under the eye.
        # The inner end of the brow stands higher, which makes the whole face kind.
        c.press((0.11 * s, 0.16, 0.25), (0.058, 0.021, 0.085), soft=0.035, rot=Q(Y, 0.7 * s) @ Q(Z, -0.34 * s))
        # A full cheek above the corner of the mouth.
        c.press((0.128 * s, -0.028, 0.196), (0.034, 0.03, 0.045), soft=0.03)
        c.press((0.142 * s, 0.018, 0.262), (0.034, 0.018, 0.062), soft=0.02, rot=Q(Y, 0.75 * s))
        eye = EYE * np.array([s, 1, 1])
        c.carve(tuple(eye + GAZE * np.array([s, 1, 1]) * 0.012), (BALL + 0.006,) * 3, soft=0.014)
        # A nostril, high on the beak.
        c.carve((0.027 * s, 0.045, 0.468), (0.01, 0.008, 0.018), soft=0.008)
    q = c.p
    # The mouth runs back from the beak and ends in the hint of a smile.
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    line = smile(z)
    slit = np.abs(y - line) - 0.0048
    slit = np.maximum(slit, 0.125 - z)
    slit = np.maximum(slit, -(c.d + 0.028))
    c.cut(slit.astype(np.float32), 0.006)

    def relief(p):
        x, y, z = p.T
        a = np.abs(x)
        out = 0.004 * np.sin(z * 170 + 4 * noise(p, 0.08, 3)) * step(0.06, -0.02, z)
        # Crow's feet behind each eye, and the shields on top of the head.
        d = np.hypot(y - EYE[1], z - EYE[2] + 0.02)
        foot = step(0.075, 0.1, d) * step(0.17, 0.11, d) * step(0.25, 0.16, z) * step(0.05, 0.1, a)
        out = out + 0.0034 * foot * np.sin(np.arctan2(y - EYE[1], EYE[2] - z) * 15)
        ringed = np.exp(-(((d - 0.083) / 0.007) ** 2)) + 0.8 * np.exp(-(((d - 0.1) / 0.006) ** 2)) * (y < EYE[1])
        out = out + 0.003 * ringed * step(0.06, 0.1, a)
        crown = step(0.08, 0.13, y) * step(0.4, 0.3, z)
        out = out + crown * (0.005 * np.exp(-((scales(p, 0.075, 12) / 0.12) ** 2)) - 0.001)
        jowl = step(-0.02, -0.07, y) * step(0.32, 0.2, z)
        out = out + 0.0045 * jowl * np.sin((z + 0.4 * y) * 120 + 5 * noise(p, 0.07, 6))
        side = step(-0.03, 0.0, y) * step(0.1, 0.06, y) * step(0.02, 0.06, a) * (1 - crown)
        out = out + 0.0022 * side * np.exp(-((scales(p, 0.036, 15) / 0.16) ** 2))
        # The round, thin skin of the ear.
        e = np.hypot(y - 0.005, z - 0.045)
        return out + step(0.1, 0.13, a) * (0.007 * np.exp(-(((e - 0.042) / 0.009) ** 2)) * -1 + 0.003 * step(0.036, 0.02, e))

    emboss(c, relief, 0.028)

    def paint(p, n, hollow, ridge):
        x, y, z = p.T
        c_ = hide(p, n, hollow, ridge, 0.95 * step(0.02, -0.08, y) + 0.4 * step(0.1, 0.0, y) * step(0.12, 0.2, z))
        beak = 0.94 * step(0.36, 0.4, z + 0.3 * np.maximum(0, -y - 0.01) - 0.25 * np.maximum(0, y - 0.05) + 0.012 * noise(p, 0.05, 4))
        horn = blend(0xD9BC84, 0xA88452, 0.75 * step(-0.1, 0.9, 0.5 * noise(p * np.array([1, 0.22, 1]), 0.02, 6) + 0.8 * step(0.03, -0.06, y)))
        c_ = blend(c_, horn, beak)
        lip = np.exp(-(((y - smile(z)) / 0.0085) ** 2)) * step(0.11, 0.14, z)
        c_ = blend(c_, 0x3A2A20, 0.85 * lip * step(0.05, 0.5, hollow + 0.3))
        d = np.sqrt(((np.stack((np.abs(x), y, z), 1) - EYE) ** 2).sum(1))
        c_ = blend(c_, 0x6B5740, 0.6 * step(0.09, 0.07, d))
        return blend(c_, 0xCF8F72, 0.22 * step(0.09, 0.03, np.hypot(z - 0.15, y + 0.01)))

    cast(h, c, 24000, paint)
    spectacles(h)
    h.finish()
    for s, name in ((-1, "Right"), (1, "Left")):
        eyeball(h.root, s, name)


def eyeball(root, s, name):
    at = EYE * np.array([s, 1, 1])
    way = V(GAZE * np.array([s, 1, 1]))
    # Both eyes look at the same thing, a little more forward than their sockets.
    look = V(unit(np.array([0.4 * s, 0.02, 0.9])))
    h = Make(f"MakerEye{name}", tuple(at), Z.rotation_difference(look), root)
    n, k = 36, 30
    rows, tones = [], []
    for j in range(k):
        t = pi * 0.72 * (j / (k - 1)) ** 1.15
        rows.append([(BALL * sin(t) * cos(tau * i / n), BALL * sin(t) * sin(tau * i / n), BALL * cos(t) + 0.004 * max(0, 1 - t / 0.75) ** 0.5) for i in range(n)])
        line = []
        for i in range(n):
            a = tau * i / n
            fibre = 0.5 + 0.5 * float(noise(np.array([cos(a) * 3, sin(a) * 3, t * 1.5]), 0.22, 3))
            c = blend(0xA4611C, 0xFFC765, (0.35 + 0.65 * fibre) * float(step(0.34, 0.68, t)))
            c = blend(c, 0x0E0806, float(step(0.43, 0.37, t)))
            c = blend(c, 0x3A2214, 0.8 * float(np.exp(-(((t - 0.81) / 0.06) ** 2))))
            line.append(blend(c, blend(0xF6EDD6, 0xC9AC88, float(step(1.05, 1.6, t))), float(step(0.8, 0.9, t))))
        tones.append(line)
    h.grid("Gloss", rows, colors=np.array(tones), wrap=True, face="out")
    for x, y, r in ((0.019, 0.026, 0.0115), (-0.015, -0.016, 0.0052)):
        z = (BALL**2 - x * x - y * y) ** 0.5 + 0.0045
        h.ball((x, y, z), (r, r, 0.0016), rgb(0xFFFFFF), "Glow", n=12, k=5)
    h.finish()
    # Heavy lids. The upper one turns down when he blinks.
    for upper in (True, False):
        l = Make(f"Maker{'Lid' if upper else 'Bag'}{name}", tuple(at), Z.rotation_difference(way), root)
        rows, tones = [], []
        r0 = BALL + 0.0045
        for i in range(25):
            a = pi * i / 24
            row, line = [], []
            for j in range(9):
                f = j / 8
                # From the edge of the lid back into the socket.
                if upper:
                    t = 0.58 + 0.08 * abs(cos(a)) ** 2 + 1.2 * f
                    y, x = sin(a), cos(a)
                else:
                    # It is pushed up in the middle, as in somebody who smiles.
                    t = 0.76 + 0.22 * abs(cos(a)) ** 2 + 0.8 * f
                    y, x = -sin(a), cos(a)
                r = r0 + 0.0075 * sin(pi * min(1, f * 3)) * (f < 0.34) + 0.002 * sin(f * 26)
                # The two halves meet at the corners of the eye.
                m = V((x, y * 0.98, 0))
                e = V((x * sin(t), 0, 0)) if False else V((m.x * sin(t) * (1.0), m.y * sin(t), cos(t)))
                row.append(tuple(e * r))
                line.append(blend(0xA99C72, 0x5A4C33, 0.6 * (f < 0.05) + 0.3 * max(0, sin(f * 26))))
            rows.append(row)
            tones.append(line)
        l.grid("Hide", rows, colors=np.array(tones), flip=not upper)
        l.finish()


def spectacles(h):
    """Round brass spectacles with thick lenses, a loupe on a swing arm and a strap."""
    rim = 0.091
    for s in (-1, 1):
        m = np.array([s, 1, 1])
        way = V(unit(GAZE * np.array([0.72, 1, 1.2])) * m)
        c = V((EYE + GAZE * 0.088 + np.array([-0.006, -0.002, 0.012])) * m)
        q = Z.rotation_difference(way)
        h.pipe(c, rim, 0.0085, rgb(BRASS), "Brass", q, 40, k=9)
        h.turn("Lens", c, [(rim, -0.002), (rim * 0.75, 0.008), (rim * 0.4, 0.0135), (0.001, 0.0155)], (1, 1, 1), q, 36)
        inner = c + q @ V((-rim * s, 0.02, 0))
        outer = c + q @ V((rim * s, 0.012, 0))
        # Half of the bridge over the beak, then the arm to the strap.
        h.tube(arc([inner, (0.075 * s, 0.122, 0.385), (0.03 * s, 0.146, 0.38), (0, 0.15, 0.378)], 12), 0.0075, rgb(BRASS), "Brass", 9)
        h.tube(arc([outer, (0.222 * s, 0.098, 0.18), (0.2 * s, 0.088, 0.05)], 10), 0.0065, rgb(BRASS), "Brass", 8)
        h.pin(outer, 0.012, 0xF2D18A, "Brass", X * s)
        ribbon(h, arc([(0.203 * s, 0.088, 0.06), (0.202 * s, 0.075, -0.01), (0.176 * s, 0.05, -0.1), (0.1 * s, 0.03, -0.165), (0, 0.022, -0.185)], 14), 0.034, 0.007, STRAP, side=[(s * (1 - i / 13) + 1e-3, 0.05, -i / 13) for i in range(14)])
    # The loupe is folded up over the right eye.
    q = Z.rotation_difference(V((-0.55, 0.62, 0.55)).normalized())
    c = V((-0.2, 0.235, 0.27))
    h.pipe(c, 0.056, 0.007, rgb(0xC9CDD0), "Steel", q, 30, k=8)
    h.turn("Lens", c, [(0.055, -0.002), (0.035, 0.008), (0.001, 0.012)], (1, 1, 1), q, 28)
    h.tube(arc([c + V((0, -0.055, -0.01)), (-0.235, 0.15, 0.235), (-0.236, 0.108, 0.222)], 8), 0.006, rgb(0xC9CDD0), "Steel", 7)
    # And a pencil behind the strap.
    a, b = V((0.199, 0.098, -0.14)), V((0.209, 0.128, 0.13))
    d = (b - a).normalized()
    h.rod(a, b, 0.0115, rgb(0xC9432E), "Paint", n=6)
    h.rod(b, b + d * 0.032, 0.0115, rgb(0xF0D6A8), "Paint", 0.003, 6)
    h.rod(b + d * 0.026, b + d * 0.038, 0.005, rgb(0x2E2622), "Paint", 0.001, 5)
    h.ring(a - d * 0.006, 0.0125, 0.004, 0.02, rgb(BRASS), "Brass", Z.rotation_difference(d), 10, 0.002)


def build():
    m = layout["maker"]
    root = Make("Maker", tuple(m["at"]), Q(Y, m["turn"]))
    root.root.scale = (m["size"],) * 3
    body(root.root)
    carapace(root.root)
    arm(root.root, -1)
    arm(root.root, 1)
    face(root.root)
