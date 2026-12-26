"""The shell on the quay and the hermit crab that has moved into it. Both are
built as they stand: the mouth of the shell looks along +Z, the ground is Y 0."""

from math import cos, pi, sin, tau
import numpy as np
import form
from mesh import Shell, blend, knots, noise, tone

CORAL, CREAM, WINE, TEAL = tone(0xD8572A), tone(0xF6DFC0), tone(0x6E1F1C), tone(0x2C7F86)
TURNS = 5.6
END = TURNS * tau
AHEAD = np.array([-sin(END), 0, cos(END)])


def stand():
    """Turns the shell from standing on its tip to lying behind its lodger."""
    z = np.array([0.1, -0.2, 0.97])
    z /= np.linalg.norm(z)
    y = np.array([-0.72, 0.56, -0.4])
    y -= z * (y @ z)
    y /= np.linalg.norm(y)
    x = np.cross(y, z)
    own = np.stack([np.cross((0, 1, 0), AHEAD), (0, 1, 0), AHEAD])
    return own.T @ np.stack([x, y, z])


TURN = stand()


def whorl(t, ring):
    """One cross section of the tube, shouldered above and drawn out below."""
    g = np.exp(0.112 * (t - END))
    c, d = np.cos(ring), np.sin(ring)
    x = 0.245 + 0.235 * c * (1 + 0.1 * np.cos(ring - 1.0))
    y = 0.27 * d - 0.13 * np.maximum(0, -d) ** 3 * (0.6 + 0.4 * c) - 0.6
    # A row of blunt knobs runs along the shoulder.
    knob = np.exp(-(((ring - 1.0) / 0.2) ** 2)) * (0.5 + 0.5 * np.cos(9 * t)) ** 1.5
    x, y = x + 0.035 * knob, y + 0.03 * knob
    k = g * (1 + 0.006 * np.sin(52 * t))
    return np.c_[x * k * np.cos(t), y * g, x * k * np.sin(t)], g, knob


def whelk():
    s = Shell("Whelk")
    n = 56
    ring = np.arange(n) * tau / n
    # The big whorls need more slices than the small ones at the tip.
    slices = END * np.linspace(0, 1, 460) ** 0.62
    rows, tones, uv = [], [], []
    for t in slices:
        p, g, knob = whorl(t, ring)
        rows.append(p)
        flame = form.ramp(0.35, 0.8, 0.5 + 0.5 * np.sin(5 * t + 2.2 * np.sin(2 * ring)))
        c = blend(blend(tone(0xF3E2C2), tone(0xB4602C), flame * 0.85), tone(0xF7EBD6), form.ramp(0.86, 1, g) * 0.5)
        c = blend(c, tone(0xFFF6E4), 0.6 * knob)
        # Lines of growth, and dirt in the seams.
        tones.append(c * (0.9 + 0.1 * np.sin(52 * t)) * (1 - 0.35 * np.exp(-(((ring - 2.5) / 0.3) ** 2)))[:, None])
        uv.append(np.c_[np.full(n, t), ring])
    last = rows[-1]
    mid = last.mean(0)

    def rim(k, out):
        return mid + (last - mid) * k + AHEAD * out

    lip = [last, rim(1.06, 0.02), rim(1.09, 0.045), rim(1.06, 0.07), rim(0.98, 0.066), rim(0.9, 0.03), rim(0.82, -0.08), rim(0.7, -0.24), rim(0.3, -0.34)]
    shades = [tone(c) for c in (0xF0DCC0, 0xF6E2CE, 0xF8DCC4, 0xF3C0A4, 0xE9A088, 0xC97A62, 0x7A3428, 0x2A0F0C, 0x0C0506)]
    place = lambda r: (np.asarray(r) - mid) @ TURN
    lift = -min(place(r)[:, 1].min() for r in rows + lip) - 0.012
    rows = [place(r) + (0, lift, 0) for r in rows]
    lip = [place(r) + (0, lift, 0) for r in lip]
    s.loft("Shell", rows, np.array(tones), np.array(uv) * 0.05, flip=False)
    s.loft("Shell", lip, np.stack([np.tile(c, (n, 1)) for c in shades]), caps=(False, True), flip=False)
    barnacle_ring(s, rows)
    s.finish()
    return lift


def barnacle_ring(s, rows):
    """A few barnacles have settled on the back of the old shell."""
    for i, j, r in ((338, 9, 0.03), (347, 12, 0.022), (330, 13, 0.018), (352, 6, 0.016)):
        p = rows[i][j]
        up = p - rows[i].mean(0)
        up /= np.linalg.norm(up)
        s.turn("Shell", tuple(p - up * 0.004), tuple(up), [(r, 0), (0.82 * r, 0.45 * r), (0.5 * r, 0.8 * r), (0.4 * r, 0.8 * r), (0.3 * r, 0.5 * r), (0, 0.4 * r)],
               np.array([CREAM * 0.7, CREAM * 0.9, CREAM, CREAM * 0.8, WINE * 0.4, WINE * 0.2]), 16)


def limb(s, points, radii, colours, n=14):
    """A jointed leg. The knuckles are where the radius swells."""
    p = np.array(points, dtype=float)
    k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    t = np.unique(np.r_[np.linspace(0, k[-1], 40), k])
    path = np.stack([np.interp(t, k, p[:, i]) for i in range(3)], axis=1)
    # The corners are rounded a little, as joints are.
    for _ in range(2):
        path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
    r = knots(t / k[-1], radii)
    c = np.stack([np.interp(t / k[-1], [q[0] for q in colours], [q[1][i] for q in colours]) for i in range(3)], axis=1)
    speck = noise(path, 0.02, 5)
    c = blend(c, CREAM, 0.7 * form.ramp(0.66, 0.74, speck))
    s.tube("Chitin", path, r, np.repeat(c[:, None], n, 1), n)


def hermit():
    """It looks out from under the edge of its house. The origin is the middle of
    the shell's mouth, so that the game can draw it in."""
    s = Shell("Hermit")
    banded = [(0, WINE), (0.25, CORAL), (0.42, CORAL), (0.46, CREAM), (0.5, CORAL), (0.72, CORAL), (0.76, CREAM), (0.8, CORAL), (0.92, WINE), (1, tone(0x2A0F0C))]
    # Four walking legs, spread wide, the front pair longer.
    ground = -REST
    # On one side the shell itself is in the way.
    for side in (-1, 1):
        for reach, ahead, k in ((0.33, 0.3, 1.0), (0.3, 0.13, 0.9)) if side > 0 else ((0.2, 0.47, 0.95), (0.27, 0.36, 0.85)):
            limb(s, [(side * 0.07, -0.03, -0.12), (side * 0.13, 0.0, 0.05 * k + 0.02), (side * reach * 0.82, 0.075 * k, ahead * 0.75), (side * reach * 1.05, -0.05, ahead), (side * reach * 1.16, ground, ahead * 1.18)],
                 [(0, 0.03), (0.2, 0.034), (0.3, 0.027), (0.45, 0.034), (0.53, 0.027), (0.66, 0.026), (0.78, 0.022), (0.92, 0.012), (1, 0.003)], banded)
    # The head: a small shield with a ridge.
    u = np.linspace(0, 1, 16)
    a = np.arange(26) * tau / 26
    rows, tones = [], []
    for v, w, h in zip(u, knots(u, [(0, 0.09), (0.4, 0.1), (0.8, 0.078), (1, 0.03)]), knots(u, [(0, 0.07), (0.4, 0.075), (0.8, 0.055), (1, 0.02)])):
        rows.append(np.c_[w * np.cos(a), 0.045 + h * np.sin(a) * (1 + 0.12 * np.cos(2 * a)), np.full(26, -0.14 + 0.3 * v)])
        tones.append(blend(blend(WINE, CORAL, np.full(26, 0.35 + 0.65 * v)), CREAM, 0.45 * form.ramp(0.62, 0.7, noise(rows[-1], 0.03, 8))))
    s.loft("Chitin", rows, np.array(tones), caps=(True, True), flip=True)
    # Two claws held in front like a shut door. The right one is the bigger.
    for side, k in ((-1, 1.3), (1, 0.85)):
        x = side * 0.105
        limb(s, [(side * 0.08, -0.04, -0.08), (side * 0.16, -0.03, 0.08), (x + side * 0.02, -0.055, 0.17)], [(0, 0.03), (0.4, 0.036 * k), (0.8, 0.032 * k), (1, 0.026 * k)], [(0, WINE), (0.5, CORAL), (0.9, CORAL), (1, CREAM)])
        z = np.linspace(0, 1, 18)
        wide = 0.05 * k * knots(z, [(0, 0.5), (0.15, 0.95), (0.4, 1.12), (0.6, 0.9), (0.62, 0.62), (0.85, 0.42), (1, 0.08)])
        rows, tones = [], []
        turn_ = side * -0.5
        for v, w in zip(z, wide):
            c, d = np.cos(a), np.sin(a)
            along = 0.19 * k * v
            q = np.c_[w * c - side * 0.012 * k * (v > 0.6), 0.78 * w * d - 0.1 * v * v * k, np.full(26, along)]
            rows.append(np.c_[x + side * 0.02 + q[:, 0] * cos(turn_) + q[:, 2] * sin(turn_), -0.055 + q[:, 1], 0.165 + q[:, 2] * cos(turn_) - q[:, 0] * sin(turn_)])
            c = blend(CORAL, CREAM, form.ramp(0.62, 0.95, np.full(26, v)))
            tones.append(blend(c, CREAM, 0.6 * form.ramp(0.6, 0.68, noise(rows[-1], 0.022, 3))))
        s.loft("Chitin", rows, np.array(tones), caps=(True, True), flip=True)
        # The free finger.
        f = np.linspace(0, 1, 14)
        local = np.c_[side * (0.034 + 0.016 * np.sin(pi * f)) * k, -0.03 * k - 0.075 * f * f * k, (0.105 + 0.085 * f) * k]
        path = np.c_[x + side * 0.02 + local[:, 0] * cos(turn_) + local[:, 2] * sin(turn_), -0.055 + local[:, 1], 0.165 + local[:, 2] * cos(turn_) - local[:, 0] * sin(turn_)]
        s.tube("Chitin", path, 0.017 * k * (1 - 0.75 * f**2), np.repeat(blend(CORAL, CREAM, form.ramp(0.3, 0.9, f))[:, None], 12, 1), 12)
    # Eyes on stalks, and feelers that never keep still in real life.
    for side in (-1, 1):
        t = np.linspace(0, 1, 12)
        stalk = np.c_[side * (0.032 + 0.04 * t), 0.085 + 0.135 * t, 0.12 + 0.05 * t]
        s.tube("Chitin", stalk, 0.0135 - 0.003 * np.sin(pi * t), np.repeat(blend(CORAL, CREAM, form.ramp(0.45, 0.6, t) * (1 - form.ramp(0.75, 0.85, t)))[:, None], 12, 1), 12)
        ball(s, stalk[-1] + (0, 0.016, 0.004), side)
        t = np.linspace(0, 1, 26)
        for lift, out, k in ((0.3, 0.34, 1), (0.13, 0.1, 0.55)):
            feeler = np.c_[side * (0.05 + out * t**1.3), 0.05 + lift * np.sin(1.9 * t), 0.13 + 0.3 * k * t]
            s.tube("Chitin", feeler, 0.0062 * (1 - 0.86 * t), np.repeat(blend(WINE, CORAL, 0.5 + 0.5 * np.sin(t * 60))[:, None], 6, 1), 6)
    s.finish()


def ball(s, at, side):
    n, m = 40, 28
    lon = np.arange(n) * tau / n
    rows, tones = [], []
    look = np.array([side * 0.22, 0.12, 1.0])
    look /= np.linalg.norm(look)
    for b in np.linspace(-pi / 2, pi / 2, m):
        d = np.c_[np.cos(b) * np.sin(lon), np.full(n, sin(b)), np.cos(b) * np.cos(lon)]
        rows.append(at + d * 0.031)
        near = d @ look
        c = blend(TEAL * 0.7, tone(0x8FD6CC), form.ramp(0.25, 0.8, near))
        tones.append(blend(c, tone(0x050304), form.ramp(0.82, 0.87, near)))
    s.loft("Cornea", rows, np.array(tones), flip=True)
    d = look + (-0.28, 0.34, 0)
    d /= np.linalg.norm(d)
    s.turn("Glint", tuple(at + d * 0.031), tuple(d), [(0.006, -0.001), (0.0048, 0.0014), (0.0025, 0.002), (0, 0.0022)], 0xFFFFFF, 12)


REST = 0.26  # height of the middle of the mouth over the ground


def build():
    global REST
    REST = whelk()
    print("The mouth of the whelk is at", round(REST, 3))
    hermit()
