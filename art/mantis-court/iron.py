"""White cast iron: open ribs, cresting, columns, the lantern and the portals."""

from math import cos, pi, sin, tau, radians
from random import Random
from studio import V, Q, Y, Z, Model, scale, bez
from house import BASE, bays, dome, reach, ruin

IRON = "Castiron"
GOLD = "Gilding"
WHITE = 0xFFFFFF
dice = Random(41)


def worn(k=0.12):
    v = 1 - dice.random() * k
    return (v, v * (1 - 0.02 * dice.random()), v)


def frames(path, up):
    """The direction of a path at each point, and the two directions across it."""
    out = []
    for j, p in enumerate(path):
        d = (V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])).normalized()
        u = up(j) if callable(up) else V(up)
        side = d.cross(u).normalized()
        out.append((V(p), d, side.cross(d).normalized(), side))
    return out


def sweep(h, path, up, section, colour=WHITE, mat=IRON, size=None, smooth=True, close=False):
    """Draw a section along a path. Every run of the section has its own soft edge.

    Sections give (across, out) pairs. "up" is the direction called out.
    """
    fr = frames(path, up)
    length = [0]
    for a, b in zip(path, path[1:]):
        length.append(length[-1] + (V(b) - V(a)).length)
    shift = dice.random()
    for run in section:
        n = len(run)
        vs, uv, fs = [], [], []
        girth = [0]
        for a, b in zip(run, run[1:]):
            girth.append(girth[-1] + ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5)
        for j, (p, _, out, side) in enumerate(fr):
            k = 1 if size is None else size(j / (len(fr) - 1))
            for (a, b), g in zip(run, girth):
                vs.append(p + side * a * k + out * b * k)
                uv.append((length[j] * 0.8 + shift, g * 0.8 + shift * 3))
        for j in range(len(fr) - 1):
            for i in range(n - 1):
                a = j * n + i
                fs.append((a, a + 1, a + n + 1, a + n))
        h.part(mat, vs, fs, colour, uv, smooth=smooth)


def round_section(r, n=8, at=(0, 0)):
    return [[(at[0] + r * cos(tau * i / n), at[1] + r * sin(tau * i / n)) for i in range(n, -1, -1)]]


def bar(w, t, at=0.0, lip=0.3):
    """A rolled flat bar with rounded edges, as one closed run."""
    a, b = w / 2, t / 2
    e = b * lip * 2
    pts = [(-a, -b + e), (-a, b - e), (-a + e, b), (a - e, b), (a, b - e), (a, -b + e), (a - e, -b), (-a + e, -b), (-a, -b + e)]
    return [[(x, y + at) for x, y in pts]]


TEE = [
    [(-0.062, 0.0), (-0.066, 0.012), (-0.05, 0.03), (0.05, 0.03), (0.066, 0.012), (0.062, 0.0)],
    [(0.062, 0.0), (0.022, -0.006), (0.014, -0.02), (0.014, -0.05), (-0.014, -0.05), (-0.014, -0.02), (-0.022, -0.006), (-0.062, 0.0)],
]


def ring(h, at, axis, r, w, colour=WHITE, mat=IRON, n=14, k=5):
    q = Z.rotation_difference(V(axis).normalized())
    h.pipe(at, r, w, colour, mat, q, n=n, k=k)


def rib(h, path, out, deep=0.25, broken=False, rings=True):
    """Two chords, held apart by a row of cast rings and little bosses."""
    tone = worn()
    sweep(h, path, out, TEE, tone)
    fr = frames(path, out)
    inner = [p - o * deep for p, _, o, _ in fr]
    sweep(h, inner, out, round_section(0.026, 7), tone)
    if rings:
        r = (deep - 0.076) / 2
        length, gap = 0.0, 2 * r + 0.075
        want = gap * 0.6
        for (p, d, o, s), (q, *_) in zip(fr, fr[1:]):
            step = (q - p).length
            while want < length + step:
                f = (want - length) / step
                c = p.lerp(q, f) - o * (0.05 + r)
                ring(h, c, s, r - 0.004, 0.0125, tone, n=13, k=5)
                m = c + d * gap / 2
                h.rod(m + o * r, m - o * r, 0.013, tone, IRON, n=5)
                want += gap
            length += step
    if broken:
        # Snapped iron: rust, a bent end and a bright grain.
        p, d, o, s = fr[-1]
        for c, w in ((p, 0.05), (inner[-1], 0.028)):
            h.ball(c + d * 0.004, (w * 0.9, w * 0.62, 0.02), 0x8A4B33, "Rust", Z.rotation_difference(d), n=7, k=4)
            for j in range(3):
                q = c + s * (j - 1) * w * 0.55
                h.rod(q, q + d * dice.uniform(0.03, 0.08) + o * dice.uniform(-0.03, 0.02), 0.012, 0x9A5B40, "Rust", 0.002, 5)


def leaf(h, a, b, normal, w, colour=WHITE, mat=IRON, fold=0.3, n=6):
    """A cast leaf with a raised rib, thick enough to catch light on its edge."""
    a, b, normal = V(a), V(b), V(normal).normalized()
    d = b - a
    side = d.cross(normal).normalized()
    vs, fs = [], []
    for j in range(n + 1):
        t = j / n
        c = a + d * t + normal * (sin(t * pi) * 0.12 * d.length)
        r = w * (sin(pi * min(1, t * 0.92 + 0.06)) ** 0.8)
        for x, y in ((-1, 0), (0, fold), (1, 0), (0, -fold * 0.7)):
            vs.append(c + side * r * x + normal * r * y)
        if j:
            k = 4 * (j - 1)
            for i in range(4):
                fs.append((k + i, k + (i + 1) % 4, k + 4 + (i + 1) % 4, k + 4 + i))
    fs += [(3, 2, 1, 0), (4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3)]
    h.part(mat, vs, fs, colour, smooth=True)


def scroll(h, at, u, v, size, turns=1.35, r=0.016, colour=WHITE, mat=IRON, start=0.0, flip=1):
    """A C scroll in the plane of u and v that ends in a rolled eye."""
    at, u, v = V(at), V(u), V(v)
    n = 22
    pts, rad = [], []
    for j in range(n + 1):
        t = j / n
        a = start + flip * tau * turns * t
        k = size * (1 - t) ** 1.25 + size * 0.16
        pts.append(at + u * k * cos(a) + v * k * sin(a))
        rad.append(r * (1 - 0.45 * t))
    h.tube(pts, rad, colour, mat, 6)
    h.ball(pts[-1], (r * 1.9,) * 3, colour, mat, n=7, k=5)
    return pts


def fleur(h, at, up, side, size, gold=False):
    """One cresting piece: a fleur between two curls."""
    at, up, side = V(at), V(up).normalized(), V(side).normalized()
    front = side.cross(up)
    m, c = (GOLD, WHITE) if gold else (IRON, worn())
    leaf(h, at + up * size * 0.18, at + up * size * 1.05, front, size * 0.13, c, m)
    for s in (-1, 1):
        path = [
            at + up * size * y + side * s * size * x
            for x, y in ((0.02, 0.2), (0.1, 0.46), (0.27, 0.62), (0.4, 0.52), (0.36, 0.38), (0.28, 0.42))
        ]
        h.tube(path, [size * k for k in (0.05, 0.05, 0.045, 0.035, 0.028, 0.03)], c, m, 5)
    h.ball(at + up * size * 0.27, (size * 0.15, size * 0.055, size * 0.07), c, m, None, 7, 4)
    h.rod(at, at + up * size * 0.24, size * 0.035, c, m, n=5)


def cresting(h, path, up, size, gap, gold=0):
    length, want, count = 0.0, gap / 2, 0
    for a, b in zip(path, path[1:]):
        a, b = V(a), V(b)
        step = (b - a).length
        while want < length + step:
            if dice.random() > 0.09:
                p = a.lerp(b, (want - length) / step)
                fleur(h, p, up, (b - a), size * dice.uniform(0.95, 1.04), gold and count % gold == 0)
            count += 1
            want += gap
        length += step


GUTTER = [
    [(0.0, -0.09), (0.05, -0.085), (0.06, -0.06), (0.05, -0.04), (0.075, -0.02), (0.1, 0.03), (0.105, 0.05), (0.095, 0.058)],
    [(0.095, 0.058), (-0.05, 0.05)],
    [(-0.05, 0.05), (-0.055, -0.04), (-0.03, -0.09), (0.0, -0.09)],
]


def gutter(h, path, up=(0, 1, 0)):
    tone = worn(0.08)
    # The section is drawn with its first number outwards, to the left of the path.
    sweep(h, path, up, [[(-a, b) for a, b in reversed(run)] for run in GUTTER], tone)


def spandrel(h, foot, along, up, size):
    """The bracket under the eaves: two scrolls and a leaf inside a quarter ring."""
    foot, along, up = V(foot), V(along), V(up)
    tone = worn()
    arc = [foot + along * size * (1 - cos(a)) + up * size * (sin(a) - 1) for a in [pi / 2 * j / 10 for j in range(11)]]
    h.tube(arc, 0.018, tone, IRON, 6)
    side = along.cross(up)
    scroll(h, foot + along * size * 0.36 - up * size * 0.26, along, up, size * 0.22, 1.3, 0.014, tone, start=2.4)
    scroll(h, foot + along * size * 0.15 - up * size * 0.56, along, up, size * 0.13, 1.2, 0.012, tone, start=5.2, flip=-1)
    leaf(h, foot + along * size * 0.2 - up * size * 0.12, foot + along * size * 0.68 - up * size * 0.13, side, 0.03, tone)


def column(h, at, top, r=0.066, broken=False):
    """A slender fluted column on a turned base."""
    at = V(at)
    tone = worn()
    q = Q((1, 0, 0), -pi / 2)
    foot = [(r * 2.3, 0), (r * 2.3, 0.05), (r * 1.9, 0.075), (r * 1.95, 0.1), (r * 1.5, 0.15), (r * 1.62, 0.18), (r * 1.18, 0.23)]
    h.turn(IRON, at, foot, tone, q, 18)
    n, vs, fs = 24, [], []
    for j, y in enumerate((0.2, top * 0.5, top)):
        for i in range(n):
            k = r * (1.0 if i % 3 else 0.84) * (1.06 - 0.1 * j)
            vs.append((k * cos(tau * i / n), y, k * sin(tau * i / n)))
            if j:
                a, b = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                fs.append((a, a + n, b + n, b))
    h.part(IRON, vs, fs, tone, at=at, smooth=True)
    if broken:
        h.ball(at + V((0, top, 0)), (r, 0.03, r), 0x8A4B33, "Rust", None, 9, 4)
        return
    cap = [(r * 1.05, 0), (r * 1.5, 0.025), (r * 1.1, 0.05), (r * 1.2, 0.12), (r * 1.95, 0.22), (r * 2.05, 0.25), (r * 1.7, 0.27)]
    h.turn(IRON, at + V((0, top - 0.27, 0)), cap, tone, q, 18)
    for j in range(8):
        a = tau * j / 8
        o = V((cos(a), 0, sin(a)))
        leaf(h, at + V((0, top - 0.21, 0)) + o * r * 1.15, at + V((0, top - 0.05, 0)) + o * r * 2.1, o + V((0, 0.4, 0)), 0.03, tone, n=4)


def purlins(h, points, out, r=0.021):
    sweep(h, points, out, round_section(r, 6), worn())


def bar_path(h, path, out):
    sweep(h, path, out, [[(-0.017, 0.012), (0.017, 0.012), (0.012, -0.004), (0.005, -0.03), (-0.005, -0.03), (-0.012, -0.004), (-0.017, 0.012)]], worn(0.06), smooth=False)


def bay_iron(name, b, portals=(True, True), crest=True):
    h = Model(name)
    ends = b.d["ends"]
    last = b.count - 1

    def outward(i):
        return lambda j: normals[j]

    for i in range(b.count):
        end = ends[i]
        path = b.rib(i, end)
        normals = []
        for j, p in enumerate(path):
            a, c = path[max(j - 1, 0)], path[min(j + 1, len(path) - 1)]
            normals.append((V(c) - V(a)).cross(b.u).normalized())
        if normals[0].dot(b.n) > 0:
            normals = [-n for n in normals]
        rib(h, path, outward(i), broken=True)
        foot = b.site(b.across(i), BASE, -b.half)
        h.box(foot + V((0, 0.06, 0)), (0.2, 0.12, 0.2), worn(), IRON, 0.02, Q((0, 1, 0), b.d["face"]))
        spandrel(h, b.site(b.across(i), b.eaves - 0.1, -b.half + 0.25), b.n, V((0, 1, 0)), 0.55)
        # What is left of the front.
        if 0 < i < last:
            column(h, b.site(b.across(i), 0.2, b.half), dice.uniform(0.35, 1.15), broken=True)
    # Glazing bars between the ribs stop where the glass stopped.
    for i in range(last):
        end = min(ends[i], ends[i + 1]) - dice.choice((0, 8, 16, 27))
        path = [p for p in b.rib(i + 0.5, end)]
        normals = [(V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])).cross(b.u).normalized() for j in range(len(path))]
        if normals[0].dot(b.n) > 0:
            normals = [-n for n in normals]
        bar_path(h, path, lambda j: normals[j])
    for angle in (0, 34, 68, 90, 112):
        pts = [i for i in range(b.count) if ends[i] >= angle]
        run = []
        for i in range(b.count + 1):
            if i in pts:
                run.append(b.arch(i, angle) - (V((0, 1, 0)) * sin(radians(angle)) - b.n * cos(radians(angle))) * 0.05)
            else:
                if len(run) > 1:
                    purlins(h, run, V((0, 1, 0)) if 45 < angle < 135 else -b.n)
                run = []
    line = [b.site(b.across(-0.55), b.eaves, -b.half - 0.02), b.site(b.across(last + 0.55), b.eaves, -b.half - 0.02)]
    gutter(h, list(reversed(line)))
    for y in (1.6,):
        purlins(h, [b.site(b.across(-0.5), y, -b.half), b.site(b.across(last + 0.5), y, -b.half)], -b.n, 0.018)
    if crest:
        ridge = [b.arch(i, 90) - V((0, 0.035, 0)) for i in range(b.count) if ends[i] >= 90]
        cresting(h, ridge, (0, 1, 0), 0.3, 0.235, 5)
    cresting(h, [p + V((0, 0.05, 0)) - b.n * 0.03 for p in line], (0, 1, 0), 0.17, 0.19)
    for side, there in zip((-1, 1), portals):
        if there:
            portal(h, b, side)
    return h


def portal(h, b, side):
    """A whole arch at the end of a hall, with a fan of tracery above the way through."""
    i = 0 if side < 0 else b.count - 1
    reach = 0.62 * side / b.pitch
    path = b.rib(i + reach, 180)
    front = [b.site(b.across(i + reach), y, b.half) for y in (b.eaves - 0.02, 2.2, 1.5, 0.3)]
    whole = path + front
    middle = b.site(b.across(i + reach), b.eaves, 0)
    normals = []
    for j, p in enumerate(whole):
        d = V(whole[min(j + 1, len(whole) - 1)]) - V(whole[max(j - 1, 0)])
        n = d.cross(b.u).normalized()
        normals.append(n if n.dot(V(p) - middle) > 0 else -n)
    rib(h, whole, lambda j: normals[j], deep=0.3)
    high = b.crown(i) - b.eaves
    u = b.across(i + reach)

    def at(r, t):
        return b.site(u, b.eaves + high * r * sin(t), -b.half * r * cos(t))

    tone = worn(0.06)
    # The transom carries the fan. Its bars end in rings along an inner arch.
    beam = [b.site(u, b.eaves, s) for s in (-b.half, 0, b.half)]
    sweep(h, beam, (0, 1, 0), bar(0.09, 0.12), tone)
    sweep(h, [p - V((0, 0.2, 0)) for p in beam], (0, 1, 0), bar(0.05, 0.05), tone)
    for k in range(1, 22):
        s = b.half * (2 * k / 22 - 1)
        ring(h, b.site(u, b.eaves - 0.115, s), b.u, 0.064, 0.012, tone, n=11, k=4)
    for r, w in ((0.42, 0.02), (0.66, 0.016)):
        h.tube([at(r, pi * j / 26) for j in range(27)], w, tone, IRON, 6)
    for j in range(1, 12):
        t = pi * j / 12
        h.tube([at(0.16, t), at(0.9, t)], 0.016, tone, IRON, 5)
        ring(h, at(0.79, t + pi / 24), b.u, 0.12, 0.014, tone, n=14, k=5)
    ring(h, at(0.79, pi / 24), b.u, 0.12, 0.014, tone, n=14, k=5)
    h.tube([at(0.16, pi * j / 14) for j in range(15)], 0.022, WHITE, GOLD, 6)
    for j in range(5):
        t = pi * (j + 0.5) / 5
        leaf(h, at(0.02, t), at(0.145, t), b.u, 0.07, WHITE, GOLD)
    # Finials on the crown.
    finial(h, b.arch(i + reach, 90) + V((0, 0.02, 0)), 0.9)
    for s in (-1, 1):
        column(h, b.site(u, 0.3, s * b.half * 0.5), b.eaves - 0.5, 0.055)


def finial(h, at, size, gold=True):
    at = V(at)
    q = Q((1, 0, 0), -pi / 2)
    k = size
    h.turn(
        IRON,
        at,
        [(0.1 * k, 0), (0.11 * k, 0.05 * k), (0.06 * k, 0.09 * k), (0.05 * k, 0.2 * k), (0.1 * k, 0.25 * k), (0.11 * k, 0.3 * k), (0.04 * k, 0.38 * k), (0.028 * k, 0.6 * k)],
        worn(),
        q,
        16,
    )
    m = GOLD if gold else IRON
    h.ball(at + V((0, 0.66 * k, 0)), (0.075 * k, 0.085 * k, 0.075 * k), WHITE, m, None, 14, 9)
    h.turn(m, at + V((0, 0.72 * k, 0)), [(0.03 * k, 0), (0.036 * k, 0.05 * k), (0.012 * k, 0.16 * k), (0.002 * k, 0.4 * k)], WHITE, q, 10)
    for j in range(6):
        a = tau * j / 6
        o = V((cos(a), 0, sin(a)))
        leaf(h, at + V((0, 0.4 * k, 0)) + o * 0.03 * k, at + V((0, 0.58 * k, 0)) + o * 0.12 * k, o, 0.035 * k, WHITE, m, n=4)


def dome_iron(d):
    h = Model("DomeIron")
    whole = [k for k in range(16) if reach(k) >= 1]
    for k in range(16):
        r = reach(k)
        o = d.out(k)
        foot = d.ring(k, d.radius, BASE)
        turn = Q((0, 1, 0), d.d["face"] - tau * k / 16)
        if r <= 0:
            # The way in stays clear.
            if k == 8:
                continue
            column(h, foot - V((0, 0.4, 0)), 0.5, broken=True)
            continue
        path = d.rib(k, r)
        normals = []
        for j, p in enumerate(path):
            e = V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])
            n = e.cross(o.cross(V((0, 1, 0)))).normalized()
            normals.append(n if n.dot(o) + n.y > 0 else -n)
        rib(h, path, lambda j: normals[j], deep=0.27, broken=r < 1)
        h.box(foot + V((0, 0.07, 0)), (0.24, 0.14, 0.24), worn(), IRON, 0.02, turn)
        if r > 0.2:
            spandrel(h, d.ring(k, d.radius - 0.27, d.wall - 0.12), -o, V((0, 1, 0)), 0.6)
    # Glazing bars. Three lights between two ribs, then two, then one.
    for k in range(16):
        r = min(reach(k), reach(k + 1))
        if r < 0.2:
            continue
        for part, low, high in ((3, 0, 4 / 12), (2, 4 / 12, 8 / 12)):
            top = min(high, r - dice.choice((0, 0, 0.08)))
            if top <= low + 0.05:
                continue
            for m in range(1, part):
                f = k + m / part
                steps = max(2, round((top - low) * 30))
                pts = [d.shell(f, low + (top - low) * j / steps) for j in range(steps + 1)]
                if low == 0:
                    pts = [d.ring(f, d.radius, y) for y in (BASE, 2.0)] + pts
                o = d.out(f)
                bar_path(h, pts, lambda j: (o + V((0, 0.0 if j < 3 else 0.6, 0))).normalized())
    # Rings around the shell, wherever two neighbours still stand.
    for t, w in ((0.0, 0.03), (4 / 12, 0.026), (8 / 12, 0.026)):
        for k in range(16):
            if min(reach(k), reach(k + 1)) >= max(t, 0.05):
                pts = [d.shell(k + j / 6, t) - d.out(k + j / 6) * 0.05 for j in range(7)]
                purlins(h, pts, (0, 1, 0), w)
    for k in range(16):
        if min(reach(k), reach(k + 1)) > 0.05:
            pts = [d.ring(k + j / 8, d.radius + 0.02, d.wall) for j in range(9)]
            gutter(h, pts)
            cresting(h, [p + V((0, 0.05, 0)) + d.out(k + 0.5) * 0.03 for p in pts], (0, 1, 0), 0.2, 0.225)
            pts = [d.ring(k + j / 6, d.radius, 1.75) for j in range(7)]
            purlins(h, pts, (0, 1, 0), 0.018)
            # Round heads to the tall lights of the drum.
            for m in range(3):
                a, b = k + m / 3 + 0.03, k + (m + 1) / 3 - 0.03
                arc = [d.ring(a + (b - a) * (1 - cos(pi * j / 10)) / 2, d.radius, d.wall - 0.5 + 0.3 * sin(pi * j / 10)) for j in range(11)]
                h.tube(arc, 0.013, worn(), IRON, 5)
    lantern(h, d)
    return h


def lantern(h, d):
    """The little tower on the crown. It has lost some glass but stands straight."""
    c = V((d.at.x, 0, d.at.z))
    q = Q((1, 0, 0), -pi / 2)
    r, y = d.d["profile"][-1]
    tone = worn(0.05)
    h.turn(IRON, c + V((0, y - 0.09, 0)), [(r - 0.1, 0), (r + 0.09, 0), (r + 0.13, 0.05), (r + 0.1, 0.12), (r + 0.04, 0.17), (r - 0.1, 0.17)], tone, q, 48, close=True)
    top = y + 1.25
    for k in range(16):
        a = tau * k / 16
        o = V((cos(a), 0, sin(a)))
        side = V((-sin(a), 0, cos(a)))
        w = 0.026 if k % 2 == 0 else 0.013
        h.rod(c + o * r + V((0, y + 0.05, 0)), c + o * r + V((0, top, 0)), w, tone, IRON, n=7)
        if k % 2 == 0:
            leaf(h, c + o * (r + 0.03) + V((0, top - 0.26, 0)), c + o * (r + 0.2) + V((0, top - 0.02, 0)), o, 0.05, tone)
        b = tau * (k + 1) / 16
        arc = [c + V((r * cos(a + (b - a) * j / 8), top - 0.18 + 0.13 * sin(pi * j / 8), r * sin(a + (b - a) * j / 8))) for j in range(9)]
        h.tube(arc, 0.012, tone, IRON, 5)
    h.turn(IRON, c + V((0, top - 0.02, 0)), [(r - 0.08, 0), (r + 0.1, 0.0), (r + 0.17, 0.06), (r + 0.16, 0.1), (r + 0.05, 0.13), (r - 0.08, 0.13)], tone, q, 48, close=True)
    crown = [c + V(((r + 0.11) * cos(tau * j / 48), top + 0.1, (r + 0.11) * sin(tau * j / 48))) for j in range(49)]
    cresting(h, crown, (0, 1, 0), 0.2, 0.2, 4)
    # An ogee cap of eight ribs, open between them.
    cap = [(1.0, 0), (1.03, 0.2), (0.9, 0.48), (0.62, 0.72), (0.34, 0.92), (0.17, 1.14), (0.09, 1.42)]
    for k in range(16):
        a = tau * k / 16
        o = V((cos(a), 0, sin(a)))
        pts = [c + o * p * r * 0.98 + V((0, top + 0.1 + z, 0)) for p, z in cap]
        path = [bez(pts[i], pts[i].lerp(pts[i + 1], 0.35), pts[i].lerp(pts[i + 1], 0.65), pts[i + 1], j / 3) for i in range(6) for j in range(3)] + [pts[-1]]
        if k % 2 == 0:
            sweep(h, path, lambda j: (o + V((0, 0.7, 0))).normalized(), TEE, tone, size=lambda t: 0.62 - 0.2 * t)
        else:
            h.tube(path[:-5], 0.012, tone, IRON, 5)
    for p, z in (cap[1], cap[2], cap[3]):
        h.pipe(c + V((0, top + 0.1 + z, 0)), p * r * 0.98 - 0.02, 0.014, tone, IRON, q, n=40, k=5)
    h.turn(IRON, c + V((0, top + 1.45, 0)), [(0.12, 0), (0.15, 0.04), (0.11, 0.1), (0.07, 0.16)], tone, q, 18)
    finial(h, c + V((0, top + 1.58, 0)), 1.9)


def wreck(b):
    """The far hall has come down. Its ribs stand in the water like a whale's."""
    h = Model("RuinIron")
    ends = b.d["ends"]
    for i in range(b.count):
        path = b.rib(i, ends[i])
        lean = [0.0, 0.05, -0.12][i]
        path = [p + b.u * lean * (p.y - BASE) for p in path]
        normals = [(V(path[min(j + 1, len(path) - 1)]) - V(path[max(j - 1, 0)])).cross(b.u).normalized() for j in range(len(path))]
        if normals[0].dot(b.n) > 0:
            normals = [-n for n in normals]
        rib(h, path, lambda j: normals[j], broken=True)
        if i < 2:
            spandrel(h, b.site(b.across(i), b.eaves - 0.1, -b.half + 0.25) + b.u * lean * 2, b.n, V((0, 1, 0)), 0.55)
    line = [b.site(b.across(-0.4), b.eaves, -b.half), b.site(b.across(1.0), b.eaves, -b.half) + b.u * 0.1, b.site(b.across(1.5), b.eaves - 0.35, -b.half + 0.05)]
    gutter(h, list(reversed(line)))
    cresting(h, [p + V((0, 0.05, 0)) for p in line[:2]], (0, 1, 0), 0.17, 0.19)
    purlins(h, [b.arch(0, 34), b.arch(1, 34) + b.u * 0.15], -b.n)
    # The bars that still hold a few panes.
    for i in (0.5, 1.5):
        h.rod(b.site(b.across(i), BASE, -b.half), b.site(b.across(i), b.eaves - (0.3 if i > 1 else 0), -b.half), 0.017, worn(), IRON)
    h.rod(b.site(b.across(0), 1.6, -b.half), b.site(b.across(1.5), 1.6, -b.half), 0.015, worn(), IRON)
    # Two ribs and a piece of ridge that fell forward.
    for at, face, tilt, size, sweep_to in (
        ((9.1, -0.7, 3.4), 0.5, 0.2, 2.3, 2.5),
        ((11.5, -0.9, 3.2), -0.35, -0.24, 2.0, 2.3),
        ((7.4, -1.1, 4.6), 1.3, 0.34, 1.7, 2.7),
    ):
        u = V((cos(face), 0, -sin(face)))
        up = (V((0, 1, 0)) + V((sin(face), 0, cos(face))) * tilt).normalized()
        pts = [V(at) + u * size * -cos(a) + up * size * sin(a) * 1.15 for a in [0.1 + (sweep_to - 0.1) * j / 24 for j in range(25)]]
        c = V(at)
        rib(h, pts, lambda j: (pts[j] - c).normalized(), broken=True)
    return h


def hooks(h, at, drop, r=0.016):
    """A wrought hook on a rib: a collar, a twisted rod and a ring with a curl."""
    at = V(at)
    h.rod(at + V((0, 0.1, 0)), at, 0.03, WHITE, GOLD, n=9)
    h.ball(at, (0.045, 0.03, 0.045), WHITE, GOLD, None, 10, 6)
    n = max(6, round(drop / 0.05))
    h.tube([at - V((0, (drop - 0.09) * j / n, 0)) for j in range(n + 1)], r, WHITE, GOLD, 4, shape=lambda t, a, s: (s * (1 + 0.35 * cos(2 * (a + t * drop * 34))), 1.0))
    ring(h, at - V((0, drop - 0.03, 0)), (0, 0, 1), 0.062, 0.015, WHITE, GOLD, n=18, k=7)


def build():
    from studio import dims

    first, second = bays()
    bay_iron("FirstIron", first).finish()
    bay_iron("SecondIron", second, (True, False)).finish()
    d = dome()
    dome_iron(d).finish()
    wreck(ruin()).finish()
    h = Model("Hooks")
    for c, b in zip(dims["courts"], (first, second)):
        for i in range(c["columns"]):
            node = c["nodes"].get(str(i))
            top = b.crown(i) - 0.27
            y = node[1] if node else top - 0.3
            hooks(h, b.site(b.across(i), top, 0), top - y + 0.05)
    c = dims["courts"][2]
    for i in range(c["columns"]):
        node = c["nodes"].get(str(i))
        k = i - 3
        want = 3.05 if not node else (node[0] ** 2 + node[2] ** 2) ** 0.5
        lo, hi = 0.0, 1.0
        for _ in range(40):
            t = (lo + hi) / 2
            lo, hi = (t, hi) if d.along(t)[0] > want else (lo, t)
        top = d.ring(k, want, d.along(t)[1] - 0.36)
        y = node[1] if node else top.y - 0.35
        hooks(h, top, top.y - y + 0.05)
    h.finish()
