"""The vegetable garden and the fruit trees."""

from kit import *
from mathutils import Quaternion as Q
from land import ground1

BRASS = 0xDDAA4C


def garden():
    g = layout["places"]["garden"]
    h = Make("Garden")
    x0, x1, z0, z1 = g[0] - 2.55, g[0] + 2.55, g[2] - 1.75, g[2] + 1.62
    at = lambda x, z: V((x, ground1(x, z), z))
    # A picket fence with a gap where the bow of the key came down.
    def pickets(a, b, gate=()):
        a, b = V(a), V(b)
        n = max(2, round((b - a).length / 0.2))
        d = (b - a).normalized()
        for i in range(n + 1):
            p = a.lerp(b, i / n)
            if any(u < (p - a).length < v for u, v in gate):
                continue
            p = at(p.x, p.z)
            q = p + V((random.gauss(0, 0.018), 0.62 + 0.02 * sin(i * 1.7), random.gauss(0, 0.018)))
            h.board(p - Y * 0.08, q, 0.085, 0.024, vary(0xF2ECDD, 0.05), "Paint", d.cross(Y), 0.006)
            tip = d.cross(Y).normalized()
            h.part("Paint", [q - d * 0.042 - tip * 0.012, q + d * 0.042 - tip * 0.012, q + Y * 0.06 - tip * 0.012, q - d * 0.042 + tip * 0.012, q + d * 0.042 + tip * 0.012, q + Y * 0.06 + tip * 0.012], [(2, 1, 0), (3, 4, 5), (2, 5, 4, 1), (5, 2, 0, 3)], 0xF2ECDD)
        spans = []
        u = 0.0
        for v, w in sorted(gate):
            spans.append((u, v))
            u = w
        spans.append((u, (b - a).length))
        for u, v in spans:
            if v - u < 0.2:
                continue
            for y in (0.2, 0.46):
                m = max(1, round((v - u) / 0.8))
                for i in range(m):
                    p, q = a + d * (u + (v - u) * i / m), a + d * (u + (v - u) * (i + 1) / m)
                    p, q = at(p.x, p.z) + Y * y, at(q.x, q.z) + Y * y
                    h.board(p, q, 0.028, 0.055, 0xE9E1CF, "Paint", Y, 0.006)
    pickets((x0, 0, z1), (x1, 0, z1), [(0.55, 1.35)])
    pickets((x0, 0, z0), (x0, 0, z1))
    pickets((x0, 0, z0), (x1, 0, z0))
    pickets((x1, 0, z0), (x1, 0, z1))
    # Rows of earth, with the tall plants kept to the back.
    for j, z in enumerate(np.arange(z0 + 0.32, z1 - 0.2, 0.42)):
        rows, shade = [], []
        for i in range(30):
            x = x0 + 0.3 + (x1 - x0 - 0.6) * i / 29
            y = ground1(x, z)
            r = 0.11 * (1 + 0.2 * sin(i * 1.3 + j) + 0.15 * sin(i * 3.1)) * min(1, i / 2, (29 - i) / 2)
            rows.append([(x, y - 0.03 + r * k, z + w) for w, k in ((-0.18, 0), (-0.11, 0.75), (0, 1.1), (0.11, 0.75), (0.18, 0))])
            shade.append([[k] * 3 for k in (0.6, 0.9, 1.1, 1.0, 0.65)])
        h.grid("Crumb", rows, 0x7A5136, shade, face=Y)
    middle = lambda x, z: abs(z - g[2]) < 0.75 and abs(x - g[0]) < 2.4
    for j, z in enumerate(np.arange(z0 + 0.32, z1 - 0.2, 0.42)):
        x = x0 + 0.42
        while x < x1 - 0.3:
            p = at(x, z) + Y * 0.06
            if not middle(x, z):
                (cabbage if j % 2 else lettuce)(h, p, random.uniform(0.15, 0.2)) if j < 6 or j % 2 else carrot(h, p)
                x += 0.42
            else:
                if random.random() < 0.3:
                    cabbage(h, p - Y * 0.05, 0.12, True)
                x += 0.5
    # Beans on canes along the north fence, and three sunflowers.
    for i in range(7):
        x = x0 + 0.5 + 0.62 * i
        p = at(x, z0 + 0.14)
        top = p + V((0.31, 1.45, 0.05))
        for d in (0, 0.62):
            h.rod(at(x + d, z0 + 0.14 + 0.1 * (d > 0)), top + V((0.03 * (d > 0), 0.1, 0)), 0.013, vary(0xC9A15E, 0.1), "Paint", 0.01, 6)
        for k in range(74):
            f = random.random()
            c = p.lerp(top, f) + V((random.gauss(0, 0.07) + (0.31 * (1 - f) * random.choice((0, 2))), 0, random.gauss(0, 0.07)))
            leafy(h, c, random.uniform(0.1, 0.17), random.choice([0x4E8A2E, 0x6BA53A, 0x3E7428]))
        for k in range(6):
            f = random.uniform(0.3, 0.95)
            c = p.lerp(top, f) + V((0.05, 0, 0.08))
            h.ball(c, (0.032, 0.03, 0.026), rgb(0xE2512F), "Paint", n=8, k=5)
    for x, tall in ((x1 - 0.35, 1.7), (x1 - 0.75, 1.95), (x1 - 0.2, 1.35)):
        sunflower(h, at(x, z0 + 0.3), tall)
    # Watering can left by the gate.
    p = at(x0 + 0.25, z1 + 0.4)
    lathe(h, "Steel", p, [(0.12, 0), (0.125, 0.01), (0.12, 0.2), (0.085, 0.24), (0.08, 0.24)], rgb(0x9FB2B0), None, 20)
    h.tube([p + V(q) for q in ((0.1, 0.05, 0), (0.2, 0.13, 0), (0.29, 0.25, 0))], [0.025, 0.019, 0.015], rgb(0x9FB2B0), "Steel", 9)
    h.turn("Steel", p + V((0.285, 0.24, 0)), [(0.016, 0), (0.045, 0.045), (0.04, 0.052), (0.001, 0.056)], rgb(BRASS), Z.rotation_difference(V((1, 1.2, 0)).normalized()), 14)
    h.tube(arc([p + V(q) for q in ((-0.11, 0.06, 0), (-0.2, 0.14, 0), (-0.14, 0.27, 0), (0.0, 0.31, 0), (0.07, 0.23, 0))], 14), 0.011, rgb(0x9FB2B0), "Steel", 7)
    h.finish()


def leafy(h, p, size, tone, tilt=None):
    """One leaf with a folded middle and a drooping tip."""
    q = Q(Y, random.uniform(0, tau)) @ Q(X, random.uniform(-0.5, 0.35) if tilt is None else tilt)
    line = ((0.0, 0.0, 0.02), (0.12, 0.2, 0.05), (0.42, 0.3, 0.03), (0.75, 0.17, -0.06), (1.0, 0.0, -0.17))
    vs, shade = [], []
    for z, w, y in line:
        for s in (-1, 0, 1):
            vs.append(V(p) + q @ (V((w * s, y + 0.34 * w * abs(s), z)) * size))
            shade.append((0.78 + 0.3 * z) * (1.16 if s == 0 else 0.98 + 0.05 * s))
    fs = [(3 * i + s, 3 * i + s + 3, 3 * i + s + 4, 3 * i + s + 1) for i in range(4) for s in (0, 1)]
    h.part("Leaf", vs, fs, vary(tone, 0.13), colors=shade, smooth=True)


def head(h, p, r, layers, tone, open_, curl=0.25, flat=False):
    """Overlapping, veined leaves around a heart."""
    for j in range(layers):
        f = j / max(1, layers - 1)
        n = 6 - j
        for i in range(max(3, n)):
            a = tau * (i + 0.5 * j) / max(3, n) + random.uniform(-0.1, 0.1)
            lean = open_ * (1 - f) + 0.12
            size = r * (1.25 - 0.55 * f)
            rows, shade = [], []
            for v in range(5):
                t = v / 4
                row, tones = [], []
                for u in range(5):
                    s = (u - 2) / 2
                    wide = size * 0.75 * sin(pi * min(1, 0.16 + 0.8 * t)) ** 0.8
                    out = size * (0.12 + lean * 1.15 * t - 0.2 * t * t * (1 - lean))
                    up = size * (0.05 + (1.25 - lean) * t) * (0.35 if flat else 1) + 0.12 * size * s * s * (1 - lean) + curl * size * 0.28 * sin(5 * s + 7 * t + i) * t
                    row.append(tuple(V(p) + V((cos(a) * out - sin(a) * wide * s, up, sin(a) * out + cos(a) * wide * s))))
                    tones.append([(0.62 + 0.42 * t) * (1.18 if u == 2 else 1.0)] * 3)
                rows.append(row)
                shade.append(tones)
            h.grid("Leaf", rows, blend(vary(tone, 0.08), 0xD6E79A, 0.4 * f), shade)
    if not flat:
        h.ball(V(p) + Y * r * 0.55, (r * 0.52, r * 0.5, r * 0.52), blend(tone, 0xDDEBA8, 0.55), "Leaf", n=12, k=8)


def cabbage(h, p, r, flat=False):
    head(h, p, r, 3, 0x6FA48A if not flat else 0x7F9A55, 1.0 if not flat else 1.5, 0.3, flat)


def lettuce(h, p, r):
    head(h, p, r * 0.9, 3, 0x86B93F, 0.85, 0.7)


def carrot(h, p):
    for i in range(6):
        leafy(h, p, random.uniform(0.13, 0.2), 0x5FA236, random.uniform(-1.4, -0.7))


def sunflower(h, p, tall):
    p = V(p)
    top = p + V((0.03, tall, 0.06))
    h.tube(arc([p, p + V((0.02, tall * 0.5, -0.02)), top], 8), [0.024, 0.023, 0.022, 0.021, 0.02, 0.019, 0.018, 0.016], rgb(0x5E8F35), "Leaf", 7)
    for i in range(6):
        leafy(h, p.lerp(top, 0.25 + 0.1 * i), 0.2, 0x5E9A35, -0.2)
    q = Z.rotation_difference(V((0.35, 0.28, 0.9)).normalized())
    for i in range(26):
        a = tau * i / 26
        r = 0.16 if i % 2 else 0.19
        d = q @ V((cos(a), sin(a), 0.12 if i % 2 else 0.0))
        s = q @ V((-sin(a), cos(a), 0))
        c = top + q @ Z * 0.02
        h.part("Leaf", [c + d * 0.07 - s * 0.018, c + d * 0.07 + s * 0.018, c + d * r * 0.7 + s * 0.026, c + d * r, c + d * r * 0.7 - s * 0.026], [(0, 1, 2, 3, 4)], vary(0xF2B52A, 0.08), colors=[0.7, 0.7, 1, 1.1, 1], smooth=True)
    h.turn("Crumb", top, [(0.05, -0.02), (0.085, 0.0), (0.08, 0.025), (0.045, 0.036), (0.001, 0.03)], rgb(0x5A3520), q, 18)


def apple(h, p, tone):
    rows, shade = [], []
    for r, y in ((0.004, -0.058), (0.03, -0.064), (0.06, -0.044), (0.077, 0.0), (0.074, 0.03), (0.05, 0.055), (0.022, 0.056), (0.004, 0.04)):
        rows.append([tuple(p + V((r * cos(a), y, r * sin(a)))) for a in np.linspace(0, tau, 14, endpoint=False)])
        shade.append([blend(tone, 0xE9B84A, 0.35 * float(step(0.2, 1.0, sin(a) * 0.6 + y * 6)))for a in np.linspace(0, tau, 14, endpoint=False)])
    h.grid("Gloss", rows, colors=np.array(shade), wrap=True, face="out")
    h.rod(p + Y * 0.038, p + V((0.012, 0.1, 0.005)), 0.006, rgb(0x5E4228), "Paint", 0.004, 5)


def trees(plain=False):
    """Limes behind the workshop, apple trees and a small olive.

    The plain ones are balls. They stand in the models in the model."""
    h = Make("Bushes" if plain else "Trees")
    g = np.random.default_rng(58)
    def tree(x, z, tall, wide, tones, fruit=None, lean=0.0, dense=1.0):
        y = ground1(x, z) - 0.05
        base = V((x, y, z))
        crown = base + V((lean, tall * 0.63, 0.0))
        up = tall * 0.35
        trunk = arc([base, base + V((lean * 0.2, tall * 0.16, 0.05)), base + V((lean * 0.6, tall * 0.36, -0.04)), crown], 14)
        r = 0.052 * tall
        h.tube(trunk, [r * (1.55 - 0.55 * min(1, i / 2)) * (1 - 0.6 * i / 13) for i in range(14)], rgb(0xC7AA86), "OldBark", 14, lambda t, a, s: (s * (1 + 0.13 * sin(3 * a + 6 * t) + 0.3 * max(0, 0.12 - t) / 0.12 * sin(5 * a) ** 2), 0.8 + 0.2 * sin(5 * a)))
        # Balls of leaves: an even spread over an egg that is wider below.
        balls = [(crown + Y * up * 0.05, wide * 0.6)]
        count = 15
        for i in range(count):
            v = 1 - 1.72 * (i + 0.5) / count
            a = i * 2.39996 + g.uniform(-0.25, 0.25)
            k = (1 - v * v) ** 0.5 * (1.06 - 0.16 * v)
            size = wide * g.uniform(0.3, 0.42)
            balls.append((crown + V((cos(a) * k * (wide - size * 0.72), v * (up - size * 0.45), sin(a) * k * (wide - size * 0.72))), size))
        for i in range(6):
            s, (c, _) = trunk[5 + i], balls[4 + 2 * i]
            m = s.lerp(c, 0.5) - Y * 0.06 * tall
            h.tube(arc([s, m, s.lerp(c, 0.9)], 7), [r * 0.45 * (1 - 0.11 * k) for k in range(7)], rgb(0xBFA27E), "OldBark", 7)
        for c, k in balls:
            if plain:
                shade = 0.72 + 0.28 * (c.y - crown.y) / up
                h.ball(c, (k, k * 0.95, k), rgb(tones[1]) * shade, "Leaf", n=9, k=6)
                continue
            h.ball(c, (k * 0.72, k * 0.7, k * 0.72), rgb(tones[0]) * 0.34, "Leaf", n=12, k=8)
            many = int(265 * dense * (k / 0.6) ** 1.7)
            for i in range(many):
                inside = i < many * 0.36
                u = g.normal(size=3)
                u = V(u / np.linalg.norm(u))
                p = c + V((u.x * k, u.y * k * 0.95, u.z * k)) * (g.uniform(0.68, 0.84) if inside else g.uniform(0.86, 1.08))
                deep = min([(p - b).length / q for b, q in balls if b is not c] + [2])
                if deep < (0.7 if inside else 0.8) or (u.y < -0.75 and g.random() < 0.5):
                    continue
                n = (((p - crown) * (1 / wide)) * 0.35 + u * 0.8 + Y * 0.1).normalized()
                size = g.uniform(0.27, 0.4) * (0.75 + 0.05 * tall)
                a = V(g.normal(size=3))
                s = n.cross(a).normalized()
                t = s.cross(n)
                q = n * g.uniform(0.0, 0.55)
                # Each ball is light on top and dim where it meets the next.
                height = (p.y - crown.y) / up
                lit = (0.62 + 0.3 * u.y + 0.2 * height + 0.07 * g.normal()) * min(1, 0.55 + 1.1 * (deep - 0.8))
                tone = blend(tones[int(g.integers(len(tones)))], 0xD6E070, 0.42 * max(0, u.y * 0.8 + height * 0.3 + 0.2 * g.normal() - 0.2)) * min(1.12, max(0.3, lit + 0.12)) * (0.62 if inside else 1)
                # A card for one twig, bent a little. The browser cuts its leaves out.
                u_, v_ = s * size * 0.56, t * size * 0.5
                pts = [p - u_ - v_, p + u_ - v_ + q * size * 0.2, p + u_ + v_ + q * size * 0.45, p - u_ + v_ + q * size * 0.12]
                h.part("Foliage", pts, [(0, 1, 2, 3)], tone, uv=[(0, 0), (1, 0), (1, 1), (0, 1)], normals=[n] * 4, smooth=True)
        if fruit and not plain:
            for i in range(30):
                c, k = balls[int(g.integers(len(balls)))]
                u = V(g.normal(size=3)).normalized()
                p = c + u * k * 1.02
                if any((p - b).length < q * 0.9 for b, q in balls if b is not c) or u.y > 0.7:
                    continue
                apple(h, p, vary(fruit, 0.12))
    tree(-9.6, -7.5, 6.8, 2.25, [0x5B8F33, 0x4B7E2C, 0x74A541], lean=-0.2)
    tree(-6.0, -8.5, 6.5, 1.9, [0x6FA53A, 0x5C9334, 0x88B84A], lean=0.15)
    tree(3.9, -8.2, 3.7, 1.32, [0x4E8A34, 0x5F9A3A, 0x7DB049], 0xD8422A, 0.1)
    tree(9.7, -6.7, 3.2, 1.12, [0x4E8A34, 0x5F9A3A, 0x7DB049], 0xD8422A, 0.15)
    tree(-10.35, 5.3, 2.7, 0.92, [0x6A8F57, 0x7FA468, 0x5B8048], lean=-0.1)
    h.finish()
