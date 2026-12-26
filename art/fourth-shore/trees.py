"""Five trees for five seasons, each once as the great tree of a corner and once as a
small one that stands on a stone. Branches reach for the places where leaves will be,
and grow as thick as what they carry."""

from math import cos, pi, sin, tau
import numpy as np
from mathutils.kdtree import KDTree
from mesh import Shell, blend, noise, ramp, spline, tone, unit

SEASONS = ("Winter", "Spring", "Summer", "Gold", "Autumn")


# The trunks were drawn a little too stout.
SLIM = 0.7


def reach(trunk, pads, seed, step, count):
    """Let branches grow from a trunk towards points spread over flat clouds."""
    r = np.random.default_rng(seed)
    goals, owner = [], []
    size = np.array([p[3] * p[3] * p[4] for p in pads]) ** 0.6
    for k, (x, y, z, wide, high) in enumerate(pads):
        n = max(5, int(count * size[k] / size.sum()))
        d = unit(r.normal(size=(n, 3))) * r.uniform(0, 1, (n, 1)) ** 0.42
        goals.append(np.array([x, y, z]) + d * (wide, high, wide))
        owner += [k] * n
    goals = np.concatenate(goals)
    nodes = [np.array(p[:3]) for p in trunk]
    parent = [-1] + list(range(len(trunk) - 1))
    left = np.arange(len(goals))
    first = len(trunk) // 3
    for _ in range(260):
        if not len(left):
            break
        p = np.array(nodes)
        d = goals[left][:, None] - p[None, first:]
        l = np.linalg.norm(d, axis=2)
        near = l.argmin(axis=1)
        pull = {}
        for g, n in enumerate(near):
            pull.setdefault(int(n), []).append(d[g, n] / l[g, n])
        grown = False
        for n, ways in pull.items():
            way = np.sum(ways, axis=0) + r.normal(0, 0.12, 3)
            way = way + np.array([0, 0.18, 0]) * len(ways)
            way /= max(np.linalg.norm(way), 1e-9)
            q = p[first + n] + way * step
            if np.min(np.linalg.norm(np.array(nodes) - q, axis=1)) < step * 0.35:
                continue
            nodes.append(q)
            parent.append(first + n)
            grown = True
        p = np.array(nodes)
        l = np.linalg.norm(goals[left][:, None] - p[None, first:], axis=2).min(axis=1)
        left = left[l > step * 1.35]
        if not grown:
            break
    return np.array(nodes), np.array(parent), goals


def limbs(s, nodes, parent, trunk, tip, power, bark, seed, sides=10, gnarl=0.0):
    """Turn the skeleton into limbs. Returns the thickness at every node."""
    n = len(nodes)
    kids = [[] for _ in range(n)]
    for i, p in enumerate(parent):
        if p >= 0:
            kids[p].append(i)
    thick = np.zeros(n)
    for i in range(n - 1, -1, -1):
        thick[i] = (sum(thick[k] ** power for k in kids[i]) or tip**power) ** (1 / power)
    # A trunk keeps the shape it was drawn with, but is never thinner than its load.
    for i, p in enumerate(trunk):
        thick[i] = max(p[3], min(thick[i], p[3] * 1.15))
    order = [(0, -1)]
    while order:
        i, start = order.pop()
        line = [start] if start >= 0 else []
        while True:
            line.append(i)
            if not kids[i]:
                break
            ahead = sorted(kids[i], key=lambda k: -thick[k])
            order += [(k, i) for k in ahead[1:]]
            i = ahead[0]
        if len(line) < 2:
            continue
        q = np.c_[nodes[line], thick[line]]
        if start >= 0:
            # A branch leaves the middle of the limb it grows from.
            q[0, 3] = min(q[0, 3], q[1, 3] * 1.35)
        m = max(3, min(90, int(len(line) * (2.0 if q[:, 3].max() > 0.05 else 1.3))))
        q = spline(q, m)
        q[:, 3] = np.maximum(q[:, 3], tip * 0.45)
        k = sides if q[:, 3].max() > 0.09 else 7 if q[:, 3].max() > 0.03 else 5
        shape = None
        if gnarl and q[:, 3].max() > 0.05:
            lobes = noise(np.c_[q[:, 1] * 0.7, np.zeros(m), np.zeros(m)], 0.5, seed)
            shape = lambda t, a, lobes=lobes: 1 + gnarl * (np.sin(3 * a + 5 * t + lobes[:, None]) * 0.6 + np.sin(5 * a - 9 * t) * 0.4)
        shade = 0.72 + 0.3 * ramp(0, 0.25, 1 - q[:, 3] / thick.max())
        s.tube("Bark", q[:, :3], q[:, 3], tone(bark)[None] * shade[:, None], k, shape=shape)
    return thick, kids


def star(points, long, waist, droop, skew=0.0):
    """A flat leaf with several tips around its stalk, folded a little along each."""
    out = [(0, 0, 0)]
    for i in range(points):
        a = (i - (points - 1) / 2) * (4.6 / points)
        l = long[i]
        out.append((l * cos(a), l * sin(a), -droop * l * l))
        if i + 1 < points:
            b = a + 2.3 / points
            out.append((waist * cos(b), waist * sin(b), 0.05))
    n = len(out)
    out.append((-0.16, 0, 0.02))
    faces = [(0, i, i + 1) for i in range(1, n - 1)] + [(0, n, 1), (0, n - 1, n)]
    return np.array(out), faces


MAPLE = star(5, (0.62, 0.9, 1.06, 0.9, 0.62), 0.36, 0.2)
FAN = (np.array([(-0.55, 0, 0), (0.12, -0.72, -0.08), (0.42, -0.42, 0.02), (0.5, -0.05, -0.03), (0.42, 0.42, 0.02), (0.12, 0.72, -0.08)]),
       [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 5)])
_a = np.arange(5) * tau / 5
BLOSSOM = (np.array([(0, 0, -0.12)] + [q for a in _a for q in ((0.62 * cos(a - 0.42), 0.62 * sin(a - 0.42), 0.12), (0.98 * cos(a), 0.98 * sin(a), 0.22), (0.62 * cos(a + 0.42), 0.62 * sin(a + 0.42), 0.12))]),
           [f for i in range(5) for f in ((0, 1 + 3 * i, 2 + 3 * i), (0, 2 + 3 * i, 3 + 3 * i))])


def needles(r, n=9):
    """A tuft of pine needles, pointing up and out."""
    pts, faces = [], []
    for i in range(n):
        a = tau * i / n + r.uniform(-0.2, 0.2)
        e = 0.35 + 0.75 * (i % 3) / 2
        d = np.array([cos(a) * cos(e), sin(a) * cos(e), sin(e)])
        w = np.array([-sin(a), cos(a), 0]) * 0.055
        k = len(pts)
        pts += [-w, w, d * r.uniform(0.85, 1.1)]
        faces.append((k, k + 1, k + 2))
    return np.array(pts), faces


def foliage(s, season, goals, pads, nodes, r, count, size, small):
    """Leaves gather around the goals of the branches."""
    middle = np.array([p[:3] for p in pads])
    wide = np.array([(p[3], p[4], p[3]) for p in pads])
    pick = r.integers(0, len(goals), count)
    spread = size * (1.7 if season in (1, 4) else 1.35)
    at = goals[pick] + r.normal(0, 1, (count, 3)) * spread * (1, 0.55, 1)
    # Which cloud a leaf belongs to, and how near its surface it hangs.
    d = (at[:, None] - middle[None]) / wide[None]
    depth = np.linalg.norm(d, axis=2)
    near = depth.argmin(axis=1)
    out = unit(d[np.arange(count), near] * (1, 1.2, 1))
    lift = np.clip(out[:, 1] * 0.5 + 0.5, 0, 1)
    edge = np.clip(depth.min(axis=1), 0, 1.3)
    tree = KDTree(count)
    for i, p in enumerate(at):
        tree.insert(p, i)
    tree.balance()
    # What hangs above takes the light.
    over = np.array([sum(1 for q, _, _ in tree.find_range((p[0], p[1] + size * 1.6, p[2]), size * 1.7)) for p in at])
    light = np.clip(1.08 - 0.055 * over * (1 if small else 0.8), 0.42, 1.08) * (0.80 + 0.22 * lift)
    any_ = r.uniform(0, 1, count)
    wild = noise(at, 1.1 if not small else 0.5, 5) * 0.5 + 0.5
    way = unit(np.c_[r.normal(0, 1, count), r.normal(-0.25, 0.3, count), r.normal(0, 1, count)] + out * 1.1)
    up = unit(out * 0.7 + np.array([0, 1.0, 0]) + r.normal(0, 0.42, (count, 3)))
    scale = size * r.uniform(0.72, 1.22, count)
    if season == 1:
        c = blend(0xF7C3CC, 0xE9849B, ramp(0.35, 1.0, any_ * 0.6 + wild * 0.5))
        c = np.where((any_ > 0.82)[:, None], tone(0xFFF1F0), c)
        up = unit(out + r.normal(0, 0.55, (count, 3)) + np.array([0, 0.35, 0]))
        s.scatter("Leaf", *BLOSSOM, at, way, up, scale * 0.8, c * light[:, None], 0.75)
        k = np.arange(0, count, 7)
        s.scatter("Leaf", *FAN, at[k] + r.normal(0, size * 0.6, (len(k), 3)), way[k], up[k], scale[k] * 0.5, tone(0xA6603C) * light[k, None], 0.5)
    elif season == 2:
        c = blend(0x2F6A2C, 0x8DB23F, ramp(0.15, 1.0, wild * 0.45 + any_ * 0.35 + 0.35 * lift))
        shape = needles(np.random.default_rng(4), 11 if not small else 9)
        up = unit(out * 0.75 + np.array([0, 0.85, 0]) + r.normal(0, 0.2, (count, 3)))
        s.scatter("Leaf", *shape, at, way, up, scale * 1.25, c * light[:, None], 0.4)
    elif season == 3:
        c = blend(0xF2B21C, 0xFFE07A, ramp(0.2, 1.0, wild * 0.6 + any_ * 0.5))
        c = np.where((any_ < 0.12)[:, None], blend(0xB9B23A, 0xD9C24A, wild), c)
        s.scatter("Leaf", *FAN, at, way, up, scale * 0.95, c * light[:, None], 0.8)
    elif season == 4:
        c = blend(0x9E1410, 0xE8401A, ramp(0.2, 0.95, wild * 0.7 + any_ * 0.4))
        c = np.where((any_ > 0.9)[:, None], tone(0xF58A2A), c)
        up = unit(out * 0.35 + np.array([0, 1.0, 0]) + r.normal(0, 0.34, (count, 3)))
        s.scatter("Leaf", *MAPLE, at, way, up, scale * 0.92, c * light[:, None], 0.85)
    return at


def snowed(s, nodes, parent, thick, kids, r, least):
    """Snow lies along the upper side of whatever is flat enough to hold it."""
    for i, p in enumerate(parent):
        if p < 0 or thick[i] < least:
            continue
        a, b = nodes[p], nodes[i]
        way = b - a
        flat = 1 - abs(way[1]) / max(np.linalg.norm(way), 1e-9)
        if flat < 0.42 or noise(b[None], 0.33, 8)[0] < -0.28:
            continue
        t = thick[i]
        w = min(0.07, t * 0.95 + 0.009) * (0.55 + 0.6 * flat)
        m = 5
        line = np.linspace(a - way * 0.12, b + way * 0.12, m)
        line[:, 1] += t * 0.62 + w * 0.3
        line += r.normal(0, w * 0.1, (m, 3))
        bulge = np.sin(np.linspace(0.12, pi - 0.12, m)) ** 0.5
        s.tube("Snow", line, w * bulge, tone(0xF6F9FF), 7, extra=1.0)


# Trunks as a drawn line with a thickness, and the clouds the leaves form.
GREAT = {
    0: dict(trunk=[(0, -0.1, 0, 0.34), (0.05, 0.7, 0.02, 0.27), (-0.18, 1.5, 0.12, 0.23), (-0.10, 2.3, 0.16, 0.18), (0.16, 3.1, 0.02, 0.13), (0.10, 3.8, -0.02, 0.09)],
            pads=[(-1.75, 2.75, 0.75, 0.85, 0.42), (-1.2, 3.7, -0.35, 0.8, 0.4), (1.25, 3.15, 0.5, 0.95, 0.42), (0.35, 4.6, 0.15, 0.95, 0.5), (0.2, 3.4, -1.1, 0.8, 0.4), (-0.2, 3.3, 1.35, 0.8, 0.36), (1.35, 4.2, -0.4, 0.6, 0.34)],
            bark=0x5A4A45, step=0.13, goals=640, tip=0.009, power=2.25),
    1: dict(trunk=[(0, -0.1, 0, 0.36), (-0.16, 0.6, 0.06, 0.29), (-0.05, 1.3, 0.14, 0.25), (0.22, 2.0, 0.08, 0.2), (0.16, 2.7, -0.02, 0.14)],
            pads=[(-1.8, 2.7, 0.9, 1.0, 0.52), (-1.05, 3.65, -0.1, 1.05, 0.6), (1.45, 2.9, 0.55, 1.05, 0.55), (0.35, 4.25, 0.1, 1.15, 0.62), (0.15, 3.2, -1.25, 0.95, 0.5), (0.05, 2.95, 1.55, 0.95, 0.46), (1.55, 3.85, -0.45, 0.8, 0.46), (-2.55, 2.15, 1.35, 0.55, 0.28)],
            bark=0x4B3733, step=0.2, goals=460, tip=0.009, power=2.35, count=4600, size=0.098),
    2: dict(trunk=[(0, -0.1, 0, 0.38), (0.24, 0.55, 0.05, 0.3), (0.12, 1.25, 0.16, 0.26), (-0.34, 1.9, 0.2, 0.22), (-0.42, 2.6, 0.05, 0.17), (-0.05, 3.3, -0.05, 0.13), (0.12, 4.0, 0.0, 0.08)],
            pads=[(-1.95, 2.35, 0.95, 0.92, 0.22), (1.35, 2.0, 0.7, 0.98, 0.24), (-1.35, 3.35, -0.55, 0.82, 0.21), (1.1, 3.3, -0.25, 0.86, 0.22), (-0.35, 3.05, 1.35, 0.8, 0.2), (0.1, 4.45, 0.0, 0.88, 0.27), (0.35, 2.6, -1.35, 0.8, 0.2)],
            bark=0x5B3F33, step=0.19, goals=330, tip=0.012, power=2.3, count=3100, size=0.142),
    3: dict(trunk=[(0, -0.1, 0, 0.33), (0.03, 0.8, 0.03, 0.26), (-0.05, 1.7, 0.05, 0.21), (0.05, 2.7, -0.02, 0.16), (0.0, 3.7, 0.03, 0.11), (0.03, 4.7, 0.0, 0.06)],
            pads=[(-0.95, 2.35, 0.5, 0.86, 0.6), (0.95, 2.55, 0.35, 0.86, 0.62), (0.05, 2.5, -0.95, 0.85, 0.6), (0.0, 2.45, 1.05, 0.8, 0.5), (-0.62, 3.6, -0.1, 0.82, 0.66), (0.62, 3.75, 0.05, 0.78, 0.66), (0.0, 4.85, 0.0, 0.72, 0.8), (-0.1, 3.5, 0.75, 0.6, 0.5)],
            bark=0x6A5648, step=0.2, goals=420, tip=0.009, power=2.3, count=4700, size=0.112),
    4: dict(trunk=[(0, -0.1, 0, 0.35), (-0.14, 0.5, 0.06, 0.28), (-0.38, 1.1, 0.16, 0.24), (-0.42, 1.75, 0.18, 0.2), (-0.12, 2.45, 0.08, 0.16), (0.1, 3.1, 0.0, 0.11)],
            pads=[(-2.2, 2.25, 1.1, 1.0, 0.27), (-1.45, 3.1, 0.1, 1.08, 0.3), (1.25, 2.4, 0.8, 1.02, 0.29), (0.1, 3.95, 0.05, 1.25, 0.38), (0.4, 2.85, -1.3, 1.0, 0.27), (-0.35, 2.75, 1.6, 0.95, 0.25), (1.5, 3.3, -0.3, 0.92, 0.29), (-2.9, 1.75, 1.7, 0.5, 0.17)],
            bark=0x574138, step=0.2, goals=460, tip=0.008, power=2.4, count=4900, size=0.118),
}


def small(season):
    """The same habit on the scale of a stone, simpler and a little rounder."""
    lean = (-0.12, 0.1, 0.16, 0.02, -0.14)[season]
    if season == 3:
        trunk = [(0, -0.05, 0, 0.075), (lean, 0.35, 0.02, 0.055), (0.0, 0.8, 0, 0.04), (0.02, 1.2, 0, 0.022)]
        pads = [(-0.22, 0.72, 0.1, 0.3, 0.2), (0.24, 0.82, 0.05, 0.29, 0.21), (0.0, 0.8, -0.24, 0.28, 0.2), (0.02, 1.16, 0.02, 0.27, 0.27)]
    else:
        trunk = [(0, -0.05, 0, 0.085), (lean, 0.24, 0.03, 0.066), (lean * -0.4, 0.5, 0.05, 0.05), (lean * 0.5, 0.78, 0, 0.032)]
        flat = {0: 0.15, 1: 0.19, 2: 0.10, 4: 0.12}[season]
        pads = [(-0.42, 0.66, 0.18, 0.32, flat), (0.38, 0.76, 0.12, 0.34, flat), (0.02, 1.04, 0.0, 0.37, flat * 1.2), (0.05, 0.72, -0.4, 0.3, flat), (-0.08, 0.62, 0.45, 0.25, flat * 0.9)]
    g = GREAT[season]
    return dict(g, trunk=trunk, pads=pads, step=0.075, goals=170 if season == 0 else 120, tip=0.0048, count={1: 520, 2: 430, 3: 620, 4: 560}.get(season), size={1: 0.058, 2: 0.078, 3: 0.066, 4: 0.075}.get(season))


def tree(name, season, plan, seed, tiny=False, far=False):
    s = Shell(name)
    r = np.random.default_rng(seed)
    drawn = np.array(plan["trunk"])
    drawn[:, 3] *= 0.8 if tiny else SLIM
    line = spline(drawn, 12 if tiny else 22)
    line[:, 3] *= 1 + 0.45 * np.exp(-np.maximum(line[:, 1], 0) / (0.06 if tiny else 0.2))
    nodes, parent, goals = reach(line, plan["pads"], seed, plan["step"], plan["goals"])
    thick, kids = limbs(s, nodes, parent, line, plan["tip"] * (1.9 if far else 1), plan["power"], plan["bark"], seed, sides=6 if far else 12, gnarl=0 if far or tiny else 0.13)
    if not tiny and not far:
        # Roots flow out of the trunk and dive into the moss.
        w = plan["trunk"][0][3] * SLIM
        for i in range(9):
            a = tau * i / 9 + r.uniform(-0.2, 0.2)
            l = r.uniform(0.28, 0.5) * (1.4 if i % 3 == 0 else 0.8)
            b = a + r.uniform(-0.35, 0.35)
            p = [(cos(a) * w * 0.55, 0.75, sin(a) * w * 0.55, w * 0.10), (cos(a) * w * 0.78, 0.42, sin(a) * w * 0.78, w * 0.26), (cos(a) * (w + 0.07), 0.12, sin(a) * (w + 0.07), w * 0.36), (cos(b) * (w + l * 0.6), 0.0, sin(b) * (w + l * 0.6), w * 0.24), (cos(b) * (w + l), -0.1, sin(b) * (w + l), w * 0.12)]
            # They follow the trunk where it leans.
            shift = [np.array([np.interp(v[1], line[:, 1], line[:, j]) for j in (0, 2)]) for v in p]
            p = [(v[0] + d[0], v[1], v[2] + d[1], v[3]) for v, d in zip(p, shift)]
            q = spline(p, 14)
            s.tube("Bark", q[:, :3], q[:, 3], tone(plan["bark"]) * 0.8, 9)
    if season == 0:
        snowed(s, nodes, parent, thick, kids, r, plan["tip"] * (2.2 if far else 1.0))
    else:
        n, size = plan["count"], plan["size"]
        if far:
            n, size = n // 5, size * 2.0
        foliage(s, season, goals, plan["pads"], nodes, r, n, size, tiny)
    s.finish()


def build():
    for k, name in enumerate(SEASONS):
        for far in (False, True):
            end = "Far" if far else ""
            tree(name + "Great" + end, k, GREAT[k], 40 + k, far=far)
            tree(name + "Tree" + end, k, small(k), 70 + k, tiny=True, far=far)
