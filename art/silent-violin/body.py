"""The body of the instrument: belly, edge, purfling, ribs and what they hold."""

from math import cos, sin, tau
import numpy as np
import form
from mesh import Shell, blend, fill, ground, inset, noise, tone
from studio import dims

GOLD, AMBER, CHESTNUT, BURNT = (tone(c) for c in (0xD89A4B, 0xB4682A, 0x7E3A17, 0x43190C))
BLACK, PALE = tone(0x120B09), tone(0xD9B98A)
BEAD = 0.27  # how far the rounded edge reaches in


def level(loop, lift=0.0):
    y = ground()(loop[:, 0], loop[:, 1]) + lift
    return np.c_[loop[:, 0], y, loop[:, 1]]


def aged(p, seed=3):
    """How much varnish is left. It wears off where a hand and a chin rest, along
    the edges, and stays thick in the channel and round the middle."""
    x, z = p[:, 0], p[:, 2]
    n = noise(p, 1.7, seed) * 0.5 + noise(p, 0.55, seed + 1) * 0.3 + noise(p, 0.19, seed + 2) * 0.2
    chin = np.exp(-(((x + 3.6) / 2.1) ** 2) - ((z - 8.4) / 1.9) ** 2)
    hand = np.exp(-(((x - 4.1) / 1.25) ** 2) - ((z + 7.3) / 2.1) ** 2)
    bow = 0.22 * np.exp(-((x / 0.9) ** 2) - ((z + 0.3) / 2.6) ** 2)
    return np.clip(1 - 0.8 * form.ramp(0.32, 0.9, chin + 0.42 * n) - 0.9 * form.ramp(0.36, 0.8, hand + 0.42 * n)
                   - bow, 0, 1)


def belly():
    rim = form.outline(0.06)
    inner = inset(rim, BEAD)
    left, right = form.hole(-1), form.hole(1)
    round_ = [inset(h, -0.035, 2) for h in (left, right)]
    points, faces = fill([inner], round_, 0.094)
    top = level(points)
    s = Shell("Belly")
    # The red channel tells the game how much varnish is left, the green one how
    # deep the shade of the workshop lies, and the blue one is kept for the bake.
    d = form.away(rim, points[:, 0], points[:, 1])
    paint = np.c_[aged(top), np.full(len(top), 1.0), np.clip(d / 2.5, 0, 1)]
    s.add("Spruce", top, faces, paint, points[:, :2] * 0.2)
    for edge, cut in zip(round_, (left, right)):
        rows = [level(edge), level(inset(edge, 0.0117, 1), -0.004), level(cut, -0.034)]
        rows += [level(cut, y) for y in (-0.1, -0.17, -0.235)]
        shade = [1, 0.95, 0.8, 0.55, 0.4, 0.3]
        colours = np.stack([np.tile((0.25 * k, k, 1.0), (len(cut), 1)) for k in shade])
        s.loft("Spruce", rows, colours, flip=True)
    s.finish()

    e = Shell("Edge")
    profile = [(0.2, -0.27), (0.07, -0.275), (0.015, -0.24), (-0.02, -0.17), (-0.024, -0.1), (-0.004, -0.035)]
    profile += [(0.04, 0.004), (0.1, 0.022), (0.17, 0.016), (0.225, 0.006), (BEAD, 0.0)]
    rows, colours = [], []
    for depth, y in profile:
        loop = inset(rim, depth)
        # The top of the edge follows the channel, its side hangs at one height.
        on = form.ramp(0.02, 0.1, depth) * (y > -0.05)
        lift = (form.EDGE + y) * (1 - on) + (ground()(loop[:, 0], loop[:, 1]) + y) * on
        q = np.c_[loop[:, 0], lift, loop[:, 1]]
        rows.append(q)
        n = noise(q, 0.8, 5) * 0.5 + noise(q, 0.24, 6) * 0.5
        worn = form.ramp(-0.1, 0.02, y) * (0.55 + 0.6 * n)
        colours.append(blend(CHESTNUT * 0.9, GOLD, worn * (0.9 if depth < 0.2 else 0.35)))
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rim, axis=0), axis=1))]
    uv = np.stack([np.c_[along * 0.16, np.full(len(along), i * 0.02)] for i in range(len(rows))])
    e.loft("Maple", rows, np.array(colours), uv, flip=True)
    # Three thin strips let into the channel. Two black, one white between them.
    for a, b, c in ((0.42, 0.475, BLACK), (0.475, 0.53, PALE), (0.53, 0.585, BLACK)):
        one, two = inset(rim, a), inset(rim, b)
        n = 0.86 + 0.2 * noise(level(one), 0.3, 9)[:, None]
        e.loft("Inset", [level(one, 0.007), level(two, 0.007)], np.stack((c * n, c * n)), flip=True, smooth=True)
    e.finish()


def ribs():
    """Flamed maple, bent round the body. The sea has bleached its foot."""
    r = Shell("Ribs")
    rim = form.outline(0.075)
    wall = inset(rim, 0.2)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(wall, axis=0), axis=1))]
    ys = np.array([-1.3, -0.5, -0.12, 0.05, 0.22, 0.42, 0.7, 0.95, form.EDGE - 0.25])
    rows, colours, uv = [], [], []
    for y in ys:
        p = np.c_[wall[:, 0], np.full(len(wall), y), wall[:, 1]]
        n = noise(p, 1.4, 11) * 0.6 + noise(p, 0.4, 12) * 0.4
        rows.append(p)
        c = blend(AMBER * 1.05, CHESTNUT, 0.35 + 0.5 * n + 0.4 * form.ramp(0.75, 1.1, y))
        line = 0.3 + 0.16 * n
        c = blend(c, tone(0x8C7A5C) * (0.75 + 0.3 * n[:, None]), form.ramp(line + 0.2, line - 0.06, np.full(len(p), y)))
        c = blend(c, tone(0x2C3A26), form.ramp(line - 0.12, line - 0.3, np.full(len(p), y)))
        colours.append(c)
        uv.append(np.c_[s * 0.16, np.full(len(s), y * 0.42)])
    r.loft("Maple", rows, np.array(colours), np.array(uv), flip=True)
    r.finish()


def fittings():
    """The saddle over which the tail gut runs, and the button it hangs from."""
    f = Shell("Fittings")
    # The saddle is let into the edge, a rounded bar of ebony.
    n = 34
    rows = []
    for i in range(n + 1):
        x = -1.18 + 2.36 * i / n
        k = 1 - 0.86 * max(0, abs(x) - 0.86) / 0.32 if abs(x) > 0.86 else 1.0
        z = 11.2
        y = form.EDGE - 0.02
        t = np.linspace(0, tau, 18, endpoint=False)
        h, w = 0.24 * k**0.6 + 0.02, 0.27
        ring = np.c_[np.full(18, x), y + h * np.maximum(-0.6, np.sin(t)) * np.abs(np.sin(t)) ** 0.1,
                     z + w * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** 0.6]
        rows.append(ring)
    f.loft("Ebony", rows, 0x6B5A50, caps=(True, True), flip=True)
    # A big turned knob in the end block. Boats tie up to it.
    knob = [(0.3, -0.3), (0.32, 0.0), (0.46, 0.05), (0.5, 0.11), (0.47, 0.17), (0.35, 0.2), (0.3, 0.27), (0.3, 0.44)]
    knob += [(0.36, 0.5), (0.5, 0.56), (0.62, 0.66), (0.66, 0.78), (0.6, 0.9), (0.44, 0.99), (0.24, 1.03), (0.2, 1.02)]
    knob += [(0.18, 1.0), (0.0, 1.0)]
    f.turn("Ebony", (0, 0.5, 11.24), (0, 0, 1), knob, 0x74635A, 56)
    f.turn("Nacre", (0, 0.5, 12.245), (0, 0, 1), [(0.17, 0), (0.15, 0.03), (0.07, 0.045), (0, 0.047)], 0xF2EFE4, 28)
    f.turn("Gilt", (0, 0.5, 11.24), (0, 0, 1), [(0.21, 1.0), (0.215, 1.03), (0.19, 1.04), (0.17, 1.0)], 0xF1C46B, 40)
    f.finish()


def mended():
    """An old crack in the belly, closed with little diamonds of maple."""
    m = Shell("Mended")
    way = [(3.05, 10.05), (3.12, 9.2), (3.02, 8.3), (3.14, 7.4), (3.06, 6.65), (3.1, 6.2)]
    way = np.array(way)
    t = np.linspace(0, len(way) - 1, 60)
    path = np.stack([form.spline(np.arange(len(way)), way[:, i], t) for i in (0, 1)], axis=1)
    path[:, 0] += 0.03 * np.sin(t * 7.1) + 0.02 * np.sin(t * 17.3)
    wide = 0.028 * np.sin(np.pi * np.linspace(0.06, 1, 60)) ** 0.5 + 0.004
    a, b = path - np.c_[wide, wide * 0], path + np.c_[wide, wide * 0]
    m.loft("Inset", [level(a, 0.009), level(b, 0.009)], BLACK, closed=False, flip=True)
    for z in (9.35, 8.15, 6.95):
        x = np.interp(z, path[::-1, 1], path[::-1, 0])
        for grow, lift, c in ((1.0, 0.012, 0x2A130B), (0.86, 0.02, 0xC98743)):
            u = np.linspace(0, 1, 9)[:-1]
            tips = [(0.44, 0), (0, 0.3), (-0.44, 0), (0, -0.3)]
            loop = []
            for (x0, z0), (x1, z1) in zip(tips, tips[1:] + tips[:1]):
                bow = 1 - 0.32 * np.sin(np.pi * u)
                loop += list(np.c_[(x0 + (x1 - x0) * u) * bow, (z0 + (z1 - z0) * u) * bow])
            loop = np.array(loop) * grow * 0.95 + (x, z)
            pts, faces = fill([loop], (), 0.06, 0.7)
            m.add("Inset" if grow == 1 else "Maple", level(pts, lift), faces, c, pts[:, ::-1] * 0.5)
        for s in (-1, 1):
            m.turn("Gilt", (x + s * 0.23, ground()(x, z) + 0.018, z), (0, 1, 0),
                   [(0.035, 0), (0.033, 0.012), (0.02, 0.02), (0, 0.022)], 0xE8B45C, 12)
    m.finish()


def lagoons():
    """Steps that hang from a beam across the round eye of the west hole. They lead
    down to a tiny landing. Whoever looks in from the tail sees it at the bottom."""
    w = Shell("Landing")
    y0 = dims["pool"]
    at = np.array([-1.84, 2.5])
    way = np.array([0.36, -1.0])
    way /= np.linalg.norm(way)
    across = np.array([-way[1], way[0]])
    deck = float(ground()(*at))
    top, run = deck - 0.1, 1.12
    bark, worn = tone(0x7A6048), tone(0xA58A66)

    def pole(points, r, seed, n=14):
        """A stick with knots in it, sawn off at both ends."""
        t = np.linspace(0, 1, 26)
        k = np.linspace(0, 1, len(points))
        p = np.stack([np.interp(t, k, np.array(points)[:, i]) for i in range(3)], axis=1)
        g = np.random.default_rng(seed)
        swell = 1 + 0.16 * np.exp(-(((t - g.uniform(0.2, 0.8)) / 0.05) ** 2)) + 0.05 * np.sin(t * 19 + seed)
        c = blend(bark, worn, 0.5 + 0.5 * np.sin(t * 31 + seed)) * g.uniform(0.85, 1.1)
        w.tube("Drift", p, r * swell, np.repeat(c[:, None], n, 1), n)

    def lash(p, axis, r, turns=5, thick=0.011):
        """Twine wound round a post."""
        a = np.linspace(0, turns * tau, turns * 16)
        axis = np.asarray(axis, dtype=float) / np.linalg.norm(axis)
        side = np.cross(axis, (0.31, 0.2, 0.93))
        side /= np.linalg.norm(side)
        other = np.cross(axis, side)
        path = np.asarray(p) + (r + thick * 0.6) * (np.cos(a)[:, None] * side + np.sin(a)[:, None] * other) + np.outer((a / tau - turns / 2) * thick * 1.9, axis)
        w.tube("Gut", path, thick, 0xD8C39A, 6)

    # The beam lies on the wood on both sides of the hole.
    ends = [at + across * s * 0.62 - way * 0.06 for s in (-1, 1)]
    beam = [(p[0], float(ground()(*p)) + 0.05, p[1]) for p in ends]
    pole(beam, 0.055, 3, 18)
    foot = at + way * run
    for s in (-1, 1):
        a, b = at + across * s * 0.17 - way * 0.06, foot + across * s * 0.17
        pole([(a[0], deck + 0.02, a[1]), (b[0], y0 + 0.1, b[1])], 0.034, 11 + s)
        lash((a[0], deck + 0.045, a[1]), (across[0], 0, across[1]), 0.06, 4)
    steps = 9
    for i in range(steps):
        f = (i + 0.7) / steps
        c = at + way * (run * f - 0.06)
        plank(w, (c[0], top + (y0 + 0.1 - top) * f + 0.03, c[1]), way, 0.4, 0.13, 0.036, i)
    land = foot + way * 0.3 + across * 0.02
    for k in range(5):
        c = land + way * (k - 2) * 0.112
        plank(w, (c[0], y0 + 0.13, c[1]), way, 0.54, 0.104, 0.038, 20 + k)
    for s in (-1, 1):
        q = land - across * s * 0.18
        pole([(*(q - way * 0.29),)[:1] + (y0 + 0.095,) + (*(q - way * 0.29),)[1:], (*(q + way * 0.29),)[:1] + (y0 + 0.095,) + (*(q + way * 0.29),)[1:]], 0.028, 30 + s)
    posts = {}
    for s in (-1, 1):
        for q in (-0.23, 0.23):
            c = land + across * s * 0.24 + way * q
            high = 0.46 if q < 0 or s > 0 else 0.26
            pole([(c[0], y0 - 0.4, c[1]), (c[0] + 0.01 * s, y0 + high, c[1])], 0.031, int(40 + 7 * s + 30 * q))
            posts[s, q] = np.array([c[0] + 0.01 * s, y0 + high, c[1]])
    # Handrails of twine sag from the beam to the landing.
    for s in (-1, 1):
        a = at + across * s * 0.24 - way * 0.05
        head = np.array([a[0], deck + 0.47, a[1]])
        pole([(a[0], deck - 0.02, a[1]), tuple(head)], 0.027, 50 + s)
        lash((a[0], deck + 0.07, a[1]), (0, 1, 0), 0.03, 3)
        last = posts[s, -0.23] - (0, 0.05, 0)
        t = np.linspace(0, 1, 24)
        for start, stop in ((head - (0, 0.05, 0), last), *([(posts[s, -0.23] - (0, 0.05, 0), posts[s, 0.23] - (0, 0.09, 0))] if s > 0 else [])):
            p = start + (stop - start) * t[:, None] - np.outer(0.09 * np.linalg.norm(stop - start) * 4 * t * (1 - t) * 0.55, (0, 1, 0))
            w.tube("Gut", p, 0.0125, 0xD8C39A, 8)
        lash(head - (0, 0.05, 0), (0, 1, 0), 0.028, 4)
        lash(last, (0, 1, 0), 0.032, 4)
    # A lamp the size of an acorn, for whoever comes home late.
    x, y, z = posts[1, 0.23]
    w.turn("Gilt", (x, y - 0.005, z), (0, 1, 0), [(0.02, 0), (0.05, 0.008), (0.055, 0.028), (0.04, 0.038)], 0xC9923F, 24)
    w.turn("Lamp", (x, y + 0.03, z), (0, 1, 0), [(0.035, 0), (0.05, 0.03), (0.045, 0.07), (0.02, 0.1), (0, 0.105)], 0xFFE0A0, 24)
    w.finish()


def plank(s, at, way, wide, deep, thick, seed):
    """One worn board, its long side across the way."""
    rng = np.random.default_rng(seed)
    across = np.array([-way[1], way[0]])
    a = rng.normal(0, 0.03)
    across = across * cos(a) + way * sin(a)
    ahead = np.array([across[1], -across[0]])
    rows = []
    half = wide / 2 + rng.normal(0, 0.012)
    for u in np.linspace(-1, 1, 7):
        e = 1 - 0.2 * max(0, abs(u) - 0.86) / 0.14
        t = np.linspace(0, tau, 20, endpoint=False)
        w = np.sign(np.cos(t)) * np.abs(np.cos(t)) ** 0.35 * deep / 2 * e
        h = np.sign(np.sin(t)) * np.abs(np.sin(t)) ** 0.35 * thick / 2 * e
        c = np.array([at[0], at[2]]) + across * u * half
        rows.append(np.c_[c[0] + ahead[0] * w, at[1] + h - 0.006 * (1 - u * u), c[1] + ahead[1] * w])
    c = blend(tone(0xB79A74), tone(0x7D6248), rng.random())
    s.loft("Drift", rows, c, caps=(True, True), flip=False)


def build():
    belly()
    ribs()
    fittings()
    mended()
    lagoons()
