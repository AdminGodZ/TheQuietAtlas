"""The three broken paintings, drawn the way blue and white china is painted.

Every picture covers 24 by 16 metres around the middle of the island, as seen
from the one spot it was painted from. The carp leaves its waves behind when it
comes alive, and the dragon its clouds, so those are pictures of their own.
Run: npm run art:paintings
"""

from math import sin, cos, pi, tau, atan2, hypot, radians
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parents[2] / "src/assets/porcelain-spring"
WIDE, HIGH, UNIT = 24, 16, 64
blue, deep, wash, pale, white = "#1c3f9a", "#12286b", "#6f8fd0", "#cfdcf3", "#f8f6ee"
red, rust, gold, amber = "#d5342a", "#e0592f", "#d99a2b", "#f3c65a"


class Page:
    def __init__(self, name):
        self.name, self.body, self.defs, self.n = name, [], [], 0
        for key, a, b, tones in [
            ("body", (0, 0), (0, 1), [(0, white), (1, "#dfe7f5")]),
            ("sheen", (0, 0), (1, 1), [(0, "#ffffff"), (1, pale)]),
        ]:
            self.gradient(key, a, b, tones)

    def gradient(self, key, a, b, tones, space=""):
        stops = "".join(
            '<stop offset="%.3f" stop-color="%s"%s/>' % (t, c[0] if isinstance(c, tuple) else c, ' stop-opacity="%.2f"' % c[1] if isinstance(c, tuple) else "")
            for t, c in tones
        )
        self.defs.append(
            '<linearGradient id="%s"%s x1="%.3f" y1="%.3f" x2="%.3f" y2="%.3f">%s</linearGradient>'
            % (key, space, *a, *b, stops)
        )
        return "url(#%s)" % key

    def add(self, d, fill="none", line=None, w=0, extra=""):
        self.body.append(
            '<path d="%s" fill="%s"%s%s/>'
            % (d, fill, ' stroke="%s" stroke-width="%.1f" stroke-linejoin="round" stroke-linecap="round"' % (line, w) if line else "", extra)
        )

    def group(self, attributes):
        self.body.append("<g %s>" % attributes)

    def end(self):
        self.body.append("</g>")

    def save(self):
        w, h = WIDE * UNIT, HIGH * UNIT
        text = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d"><defs>%s</defs>%s</svg>\n' % (
            w, h, w, h, "".join(self.defs), "\n".join(self.body),
        )
        (here / (self.name + ".svg")).write_text(text)
        print(self.name, len(text) // 1024, "kB")


def at(p):
    """Metres around the middle, up is up, to pixels."""
    return (WIDE / 2 + p[0]) * UNIT, (HIGH / 2 - p[1]) * UNIT


def fmt(p):
    return "%.1f %.1f" % p


def spline(points, n=12, closed=False):
    """A smooth line through all points."""
    out, m = [], len(points)
    span = m if closed else m - 1
    for i in range(span):
        a, b, c, d = [
            points[k % m] if closed else points[max(0, min(m - 1, k))] for k in (i - 1, i, i + 1, i + 2)
        ]
        for j in range(n):
            t = j / n
            out.append(
                tuple(
                    0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t**3)
                    for k in (0, 1)
                )
            )
    if not closed:
        out.append(points[-1])
    return out


def path(points, closed=True):
    return "M" + "L".join(fmt(at(p)) for p in points) + ("Z" if closed else "")


def sides(line, width):
    """Left and right edge of a line with a width that changes along it."""
    left, right = [], []
    n = len(line) - 1
    for i, p in enumerate(line):
        a, b = line[max(0, i - 1)], line[min(n, i + 1)]
        d = hypot(b[0] - a[0], b[1] - a[1]) or 1
        nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
        w = width(i / n)
        left.append((p[0] + nx * w, p[1] + ny * w))
        right.append((p[0] - nx * w, p[1] - ny * w))
    return left, right


def brush(page, points, w, colour=blue, swell=0.5, smooth=True, n=10):
    """One stroke of a loaded brush. It is thickest where the hand leans on it."""
    line = spline(points, n) if smooth and len(points) > 2 else points
    left, right = sides(line, lambda t: 0.5 * w * (0.12 + 0.88 * sin(pi * min(1, max(0, t)) ** (0.5 / max(0.05, 1 - swell))) ** 0.8))
    page.add(path(left + right[::-1]), colour)


def flame(page, root, angle, long, w, bend, fill, line=blue, edge=3.0):
    """A tongue of hair, fin or fire."""
    c, s = cos(angle), sin(angle)

    def put(x, y):
        y += bend * x * x / long
        return root[0] + c * x - s * y, root[1] + s * x + c * y

    top = [put(long * t, w * sin(pi * t**0.7) ** 0.9 * 0.5) for t in [i / 12 for i in range(13)]]
    low = [put(long * t, -w * sin(pi * t**0.7) ** 0.9 * 0.5) for t in [i / 12 for i in range(13)]]
    page.add(path(top + low[::-1]), fill, line, edge)
    brush(page, [put(long * t, 0) for t in (0.06, 0.4, 0.86)], w * 0.13, line)


# The crane --------------------------------------------------------------------
def crane():
    """Drawn in the pixels of its first sketch: 85.33 of them to the metre."""
    page = Page("crane")
    ox, oy = 0.44, 0.75 - 0.25
    k = UNIT / (2048 / 24)
    cx, cy = 1010, 640
    x, y = at((ox, oy))
    page.group('transform="translate(%.1f %.1f) scale(%.4f) translate(%d %d)"' % (x, y, k, -cx, -cy))
    tips = {}

    def tipped(tip):
        key = "tip%d" % round(tip * 100)
        if key not in tips:
            tips[key] = page.gradient(key, (0, 0), (1, 0), [(0, white), (tip, white), (tip + (1 - tip) * 0.35, blue), (1, deep)])
        return tips[key]

    def feather(px, py, a, long, w, tip):
        page.group('transform="translate(%.1f %.1f) rotate(%.2f)"' % (px, py, a * 180 / pi))
        d = "M0 %.1fC%.1f %.1f %.1f %.1f %.1f 0C%.1f %.1f %.1f %.1f 0 %.1fZ" % (
            -w * 0.35, long * 0.35, -w * 0.75, long * 0.8, -w * 0.62, long, long * 0.8, w * 0.5, long * 0.3, w * 0.55, w * 0.35,
        )
        page.add(d, tipped(tip) if tip else white, blue, 5)
        page.add("M8 0Q%.1f %.1f %.1f 0" % (long * 0.5, -w * 0.12, long * 0.92), "none", blue, 3)
        ribs = "".join(
            "M%.1f %.1fL%.1f %.1fM%.1f 0L%.1f %.1f"
            % (long * t, -w * 0.03, long * (t + 0.075), -w * 0.34 * (1 - t * 0.5), long * t, long * (t + 0.075), w * 0.3 * (1 - t * 0.5))
            for t in [i / 9.5 for i in range(1, 9)]
        )
        page.add(ribs, "none", blue, 1.8)
        page.end()

    for s in (-1, 1):
        page.group('transform="translate(%d %d) scale(%d 1)"' % (cx, cy, s))
        for i in range(13):
            t = i / 12
            feather(120 + t * 470, -40 - t * 235 + 60 * t * t, 0.98 - 1.32 * t, 330 + 130 * sin(t * 2.4) - 20 * t, 74, 0.5 if t > 0.18 else 0.68)
        for i in range(11):
            t = i / 10
            feather(70 + t * 400, -70 - t * 190 + 30 * t * t, 0.86 - 1.12 * t, 215 + 45 * sin(t * 2.6), 62, 0)
        for i in range(9):
            t = i / 8
            feather(30 + t * 330, -86 - t * 152, 0.72 - 0.94 * t, 130, 48, 0)
        page.add("M-10 -40C120 -150 300 -300 600 -292C430 -250 240 -130 120 -20Z", white, blue, 7)
        page.end()
    for i in range(7):
        t = i / 6 - 0.5
        feather(cx + t * 60, cy + 170, pi / 2 - t * 0.95, 250 - 90 * abs(t), 58, 0.42)
    for s in (-1, 1):
        page.add("M%d %dQ%d %d %d %d" % (cx + s * 16, cy + 190, cx + s * 26, cy + 380, cx + s * 8, cy + 560), "none", deep, 13)
    page.add(
        "M%d %dC%d %d %d %d %d %dC%d %d %d %d %d %dC%d %d %d %d %d %dZ"
        % (cx - 88, cy - 60, cx - 120, cy + 80, cx - 60, cy + 210, cx, cy + 232, cx + 60, cy + 210, cx + 120, cy + 80, cx + 88, cy - 60, cx + 50, cy - 120, cx - 50, cy - 120, cx - 88, cy - 60),
        white, blue, 7,
    )
    scales = ""
    for j in range(5):
        for i in range(-2, 3):
            u, v = cx + i * 30 + (15 if j % 2 else 0), cy - 10 + j * 36
            scales += "M%.1f %.1fA17 17 0 0 1 %.1f %.1f" % (u + 17 * cos(0.2), v + 17 * sin(0.2), u - 17 * cos(0.2), v + 17 * sin(0.2))
    page.add(scales, "none", blue, 3.5)
    neck = "M%d %dC%d %d %d %d %d %dC%d %d %d %d %d %dC%d %d %d %d %d %dZ" % (
        cx - 30, cy - 70, cx - 70, cy - 190, cx + 78, cy - 240, cx + 38, cy - 352, cx + 18, cy - 410, cx + 82, cy - 446, cx + 116, cy - 410, cx + 150, cy - 330, cx + 44, cy - 200, cx + 44, cy - 76,
    )
    page.add(neck, white, blue, 7)
    page.defs.append('<clipPath id="neck"><path d="%s"/></clipPath>' % neck)
    page.add(
        "M%d %dC%d %d %d %d %d %dL%d %dZ" % (cx + 8, cy - 240, cx + 90, cy - 300, cx + 10, cy - 380, cx + 60, cy - 420, cx + 30, cy - 300),
        blue, extra=' clip-path="url(#neck)"',
    )
    page.add("M%d %dL%d %dL%d %dZ" % (cx + 110, cy - 430, cx + 262, cy - 404, cx + 118, cy - 392), deep)
    page.body.append('<ellipse cx="%d" cy="%d" rx="42" ry="19" fill="%s" transform="rotate(-6.9 %d %d)"/>' % (cx + 76, cy - 436, red, cx + 76, cy - 436))
    page.body.append('<circle cx="%d" cy="%d" r="8" fill="%s"/>' % (cx + 94, cy - 412, deep))
    page.end()
    page.save()


# The carp ----------------------------------------------------------------------
def wave(page, x, y, size, way=1, rng=Random(3)):
    """A breaking wave: a striped back, a dark hollow, claws of foam."""

    def put(p):
        return x + way * size * p[0], y + size * p[1]

    back = spline([(-2.1, -1.15), (-1.35, -0.62), (-0.75, 0.12), (-0.15, 0.75), (0.55, 1.02), (1.15, 0.8), (1.42, 0.3)], 10)
    face = spline([(0.95, -1.15), (0.28, -0.86), (0.02, -0.36), (0.12, 0.12), (0.45, 0.4), (0.85, 0.42), (1.2, 0.16)], 10)
    page.add(path([put(q) for q in back + face[::-1]]), white, blue, 6)
    # The hollow under the crest.
    under = spline([(1.2, 0.16), (0.85, 0.42), (0.45, 0.4), (0.12, 0.12), (0.02, -0.36), (0.28, -0.86), (0.62, -0.62), (0.5, -0.24), (0.72, 0.02)], 8, True)
    page.add(path([put(q) for q in under]), "url(#hollow)", blue, 4)
    for k in range(1, 9):
        f = k / 9
        line = [put((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)) for a, b in zip(back, face)]
        brush(page, line[3 * (k % 3) : -2 - 2 * (k % 2)], size * (0.13 if k % 2 else 0.075), blue if k % 2 else wash, smooth=False)
    # Fingers of foam reach out from the crest.
    for i in range(12):
        q = back[len(back) - 1 - int(i * 3.1)]
        a = -1.25 + 0.21 * i
        root = put(q)
        long = size * (0.42 - 0.012 * i) * (0.8 + 0.4 * rng.random())
        for side in (-0.42, 0.1):
            c = a + side
            tip = (root[0] + way * long * cos(c), root[1] + long * sin(c))
            hook = (tip[0] + way * long * 0.42 * cos(c - 1.5), tip[1] + long * 0.42 * sin(c - 1.5))
            left, right = sides(spline([root, tip, hook], 7), lambda u: size * (0.085 * (1 - u) + 0.028))
            page.add(path(left + right[::-1]), white, blue, 3.5)
    for i in range(15):
        a, d = rng.uniform(-0.7, 1.5), size * rng.uniform(1.75, 2.5)
        page.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" stroke="%s" stroke-width="3.5"/>' % (*at((x + way * d * cos(a) * 0.9, y + d * sin(a) * 0.75)), rng.uniform(0.05, 0.13) * UNIT, white, blue))


def carp():
    page, sea = Page("carp"), Page("waves")
    rng = Random(77)
    sea.gradient("hollow", (0, 0), (0, 1), [(0, deep), (1, blue)])
    wave(sea, -4.6, -4.3, 2.15, -1)
    wave(sea, 6.0, -2.7, 2.45, 1)
    wave(sea, 0.2, -6.1, 1.6, -1)
    # From the root of the tail to the lips.
    spine = spline([(2.9, -6.0), (2.2, -4.5), (0.95, -2.4), (0.0, 0.1), (-0.35, 2.7), (-0.95, 4.9), (-2.05, 6.75)], 16)
    n = len(spine) - 1

    def half(t):
        if t < 0.72:
            return 0.42 + 1.38 * sin(pi * 0.5 * min(1, t / 0.56)) ** 1.35 - 0.22 * max(0, (t - 0.56) / 0.16) ** 2
        u = (t - 0.72) / 0.28
        return 1.58 * (1 - u**2.3) ** 0.62 + 0.1 * u

    def place(t, v):
        i = min(n - 1, int(t * n))
        f = t * n - i
        a, b = spine[i], spine[i + 1]
        d = hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
        w = half(t) * v
        return a[0] + (b[0] - a[0]) * f + nx * w, a[1] + (b[1] - a[1]) * f + ny * w

    def fin(root, tips, tone="url(#fin)", ribs=9, edge=5):
        """A fan of rays between two points of the body."""
        a, b = root
        outline = spline([a] + tips + [b], 10)
        page.add(path(outline), tone, blue, edge)
        for i in range(1, ribs):
            t = i / ribs
            foot = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            tip = outline[int(len(outline) * (0.1 + 0.8 * t))]
            mid = ((foot[0] + tip[0]) / 2 + 0.05 * (tip[1] - foot[1]), (foot[1] + tip[1]) / 2 - 0.05 * (tip[0] - foot[0]))
            brush(page, [foot, mid, (foot[0] + (tip[0] - foot[0]) * 0.94, foot[1] + (tip[1] - foot[1]) * 0.94)], 0.09, blue)

    page.gradient("hot", (0, 0), (0, 1), [(0, red), (1, rust)])
    page.gradient("fin", (0, 0), (0, 1), [(0, "#eaf0fb"), (0.55, "#a9bfe8"), (1, blue)])
    page.gradient("tail", (0, 0), (0, 1), [(0, "#eaf0fb"), (0.5, "#93aee2"), (1, deep)])
    # Tail: two lobes that whip the water.
    fin((place(0.02, 0.9), place(0.0, -0.1)), [(1.7, -6.9), (0.5, -7.75), (1.9, -7.7), (2.9, -7.2)], "url(#tail)", 8)
    fin((place(0.0, 0.1), place(0.03, -0.9)), [(3.4, -7.3), (4.9, -7.75), (5.35, -6.9), (4.2, -5.9)], "url(#tail)", 8)
    # Dorsal fin on the outside of the bend, the others inside.
    fin((place(0.34, -0.93), place(0.66, -0.93)), [(3.2, -1.7), (3.55, 0.4), (2.55, 1.6), (1.55, 2.7)], ribs=13)
    fin((place(0.2, 0.9), place(0.29, 0.93)), [(0.35, -4.95), (-0.7, -5.1), (-0.75, -3.9)], ribs=6)
    fin((place(0.45, 0.93), place(0.53, 0.93)), [(-2.6, -1.9), (-3.55, -1.35), (-3.1, -0.2)], ribs=7)
    fin((place(0.68, 0.92), place(0.755, 0.96)), [(-3.1, 1.6), (-4.75, 1.75), (-5.0, 3.05), (-3.6, 3.7)], ribs=9)
    fin((place(0.745, -0.95), place(0.69, -0.95)), [(1.9, 4.6), (3.0, 4.2), (2.7, 3.0), (1.7, 2.7)], ribs=7)
    edge = [place(t, 1) for t in [i / 60 for i in range(61)]] + [place(1 - t, -1) for t in [i / 60 for i in range(61)]]
    page.add(path(edge), white, blue, 8)

    def patch(t, v):
        """Where the glaze is iron red."""
        return (
            (t - 0.5 + 0.05 * sin(5 * v)) ** 2 / 0.0095 + (v + 0.35) ** 2 / 0.5 < 1
            or (t - 0.24) ** 2 / 0.0035 + (v - 0.35) ** 2 / 0.45 < 1
            or (t - 0.7) ** 2 / 0.0028 + (v - 0.6) ** 2 / 0.3 < 1
        )

    # Each scale lies on the one behind it, so they are laid from the tail.
    rows = 31
    for j in range(rows):
        t = 0.03 + 0.72 * j / (rows - 1)
        across = 4
        for i in range(-across - 1, across + 2):
            v = (i + (0.5 if j % 2 else 0)) / (across + 0.25)
            if abs(v) > 1.02:
                continue
            c, tail = place(t, v), place(max(0, t - 0.012), v)
            a = atan2(tail[1] - c[1], tail[0] - c[0])
            w = half(t) / across * 0.56 * (1 - 0.25 * abs(v) ** 3)
            long = 0.3 + 0.5 * half(t) / 1.8
            arc = [(sin(pi * k / 14), cos(pi * k / 14)) for k in range(15)]
            pts = [(c[0] + cos(a) * long * u - sin(a) * w * z * 1.1, c[1] + sin(a) * long * u + cos(a) * w * z * 1.1) for u, z in arc]
            hot = patch(t, v)
            shade = 0.5 + 0.5 * v
            tone = "url(#hot)" if hot else white if shade < 0.55 else "#e3ebf8" if shade < 0.8 else "#b5c8ec"
            page.add(path(pts, False), tone, blue, 4.2)
            brush(page, [(c[0] + cos(a) * long * 0.34, c[1] + sin(a) * long * 0.34), (c[0] + cos(a) * long * 0.84, c[1] + sin(a) * long * 0.84)], 0.1, deep if hot else blue, smooth=False)
    page.add(path(edge), "none", blue, 8)
    # The head has no scales. A gill, a cap of red, a watchful eye.
    head = [place(0.735 + 0.265 * t, 1) for t in [i / 24 for i in range(25)]] + [place(1 - 0.265 * t, -1) for t in [i / 24 for i in range(25)]]
    page.add(path(head), white, blue, 7)
    cap = [(0.752, -0.9), (0.76, -0.2), (0.79, 0.12), (0.85, 0.02), (0.9, -0.12), (0.955, -0.1), (0.965, -0.5), (0.9, -0.82), (0.82, -0.94)]
    page.add(path(spline([place(*q) for q in cap], 8, True)), "url(#hot)")
    brush(page, [place(0.735, 0.98), place(0.77, 0.6), place(0.775, 0.05), place(0.765, -0.5), place(0.735, -0.98)], 0.2, blue)
    brush(page, [place(0.77, 0.86), place(0.8, 0.5), place(0.805, 0.1)], 0.1, wash)
    ex, ey = place(0.885, 0.32)
    for r, c in [(0.36, blue), (0.29, white), (0.2, deep)]:
        page.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (*at((ex, ey)), r * UNIT, c))
    page.body.append('<circle cx="%.1f" cy="%.1f" r="4" fill="%s"/>' % (*at((ex + 0.07, ey + 0.07)), white))
    brush(page, [place(0.93, 0.86), place(0.955, 0.5), place(0.965, 0.1)], 0.12, blue)
    for side, reach in ((1, (-3.5, 5.9)), (-1, (-1.05, 7.75))):
        a = place(0.965, 0.7 * side)
        m = ((a[0] + reach[0]) / 2 - 0.25, (a[1] + reach[1]) / 2 + 0.3 * side)
        brush(page, [a, m, reach], 0.13, blue)
    # Spray.
    for _ in range(46):
        x, y = rng.uniform(-7.6, 9.2), rng.uniform(-4.6, 1.4)
        if -4.0 < x < 4.6 or (y < -1.2):
            continue
        r = rng.uniform(0.05, 0.16)
        sea.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" stroke="%s" stroke-width="3"/>' % (*at((x, y)), r * UNIT, white, blue))
    sea.save()
    page.save()


# The dragon --------------------------------------------------------------------
def cloud(page, x, y, s, way=1):
    """A little auspicious cloud with a tail."""
    pts = spline([(x - way * 1.9 * s, y - 0.34 * s), (x - way * 0.9 * s, y - 0.12 * s), (x - way * 0.62 * s, y + 0.38 * s), (x - way * 0.05 * s, y + 0.28 * s), (x + way * 0.2 * s, y + 0.72 * s), (x + way * 0.75 * s, y + 0.55 * s), (x + way * 0.95 * s, y + 0.05 * s), (x + way * 0.6 * s, y - 0.4 * s), (x - way * 0.3 * s, y - 0.42 * s)], 8, True)
    page.add(path(pts), white, blue, 4.5)
    for u, v, r in [(-0.4, 0.08, 0.2), (0.3, 0.3, 0.28), (0.52, -0.1, 0.18)]:
        swirl = [(x + way * s * (u + r * (1 - 0.13 * i) * cos(0.75 * i)), y + s * (v + r * (1 - 0.13 * i) * sin(0.75 * i))) for i in range(8)]
        brush(page, swirl, 0.07 * s + 0.02, blue)


def dragon():
    page, sky = Page("dragon"), Page("clouds")
    page.gradient("mane", (0, 0), (1, 0), [(0, "#a9bfe8"), (1, blue)])
    for sheet in (page, sky):
        sheet.gradient("fire", (0, 0), (0, 1), [(0, amber), (1, rust)])
    for x, y, s, w in [(-8.9, 1.3, 0.85, 1), (8.3, 5.7, 0.8, -1), (7.6, -2.0, 0.75, -1), (-3.3, 6.9, 0.7, 1), (-3.6, -5.3, 0.8, 1), (4.9, -6.6, 0.8, -1)]:
        cloud(sky, x, y, s, w)
    # From the neck to the tip of the tail.
    spine = spline([(2.0, 5.35), (4.0, 6.1), (6.0, 4.7), (5.2, 2.4), (2.4, 1.6), (-0.7, 2.3), (-3.4, 3.7), (-5.5, 2.9), (-5.5, 0.4), (-3.4, -1.7), (-0.4, -2.5), (2.6, -2.2), (4.0, -3.7), (2.9, -5.7), (0.9, -6.8), (-1.1, -6.3), (-1.9, -5.4)], 18)
    n = len(spine) - 1

    def half(t):
        return 0.86 * min(1, 0.72 + 1.6 * t) * (1 - 0.9 * max(0, (t - 0.55) / 0.45) ** 1.5) + 0.05

    def place(t, v):
        i = min(n - 1, int(t * n))
        f = t * n - i
        a, b = spine[max(0, i - 1)], spine[min(n, i + 2)]
        d = hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d
        p, q = spine[i], spine[i + 1]
        w = half(t) * v
        return p[0] + (q[0] - p[0]) * f + nx * w, p[1] + (q[1] - p[1]) * f + ny * w

    def heading(t):
        a, b = place(max(0, t - 0.008), 0), place(min(1, t + 0.008), 0)
        return atan2(b[1] - a[1], b[0] - a[0])

    def leg(t, side, bend, size=1.0):
        """Thigh, shin and four gilded claws."""
        a = heading(t) + side * bend
        root = place(t, side * 0.5)
        knee = (root[0] + cos(a) * 1.35 * size, root[1] + sin(a) * 1.35 * size)
        b = a - side * 1.25
        foot = (knee[0] + cos(b) * 1.15 * size, knee[1] + sin(b) * 1.15 * size)
        for i in range(4):
            c = b + (i - 1.5) * 0.52 + (0 if i else -0.5)
            tip = (foot[0] + cos(c) * 0.68 * size, foot[1] + sin(c) * 0.68 * size)
            mid = (foot[0] + cos(c + 0.25) * 0.42 * size, foot[1] + sin(c + 0.25) * 0.42 * size)
            left, right = sides(spline([foot, mid, tip], 8), lambda u: size * (0.15 * (1 - u) + 0.015))
            page.add(path(left + right[::-1]), white, blue, 4)
            left, right = sides(spline([mid, tip, (tip[0] + cos(c - 0.7) * 0.34 * size, tip[1] + sin(c - 0.7) * 0.34 * size)], 8), lambda u: size * 0.12 * (1 - u) + 0.01)
            page.add(path(left + right[::-1]), gold, deep, 3)
        line = spline([root, knee, foot], 12)
        left, right = sides(line, lambda u: size * (0.52 - 0.32 * u**0.7))
        hip = [(root[0] + 0.52 * size * cos(a + pi / 2 + pi * k / 12), root[1] + 0.52 * size * sin(a + pi / 2 + pi * k / 12)) for k in range(1, 12)]
        page.add(path(left[::-1] + hip + right), white, blue, 6)
        for k in (0.34, 0.2):
            brush(page, [(root[0] + k * size * cos(a + pi * 0.55 + 0.9 * pi * m / 8), root[1] + k * size * sin(a + pi * 0.55 + 0.9 * pi * m / 8)) for m in range(9)], 0.08, blue, smooth=False)
        for i in range(5):
            p = line[4 + i * 4]
            for j in (-1, 0, 1):
                r = 0.17 * size
                c = (p[0] - sin(a) * 0.2 * j * size, p[1] + cos(a) * 0.2 * j * size)
                arc = [(c[0] + r * cos(b + 1.5 - 3 * k / 8), c[1] + r * sin(b + 1.5 - 3 * k / 8)) for k in range(9)]
                brush(page, arc, 0.055, blue, smooth=False)
        for i in range(3):
            flame(page, knee, a + side * (0.5 - 0.45 * i), 0.95 * size, 0.3 * size, 0.25 * side, "url(#mane)", blue, 3)

    leg(0.225, 1, 1.0)
    leg(0.5, -1, 1.1)
    # Spikes run along the back, all in gold.
    for j in range(76):
        t = 0.012 + 0.955 * j / 75
        a, b, c = place(t, 0.93), place(min(1, t + 0.0125), 0.93), place(min(1, t + 0.017), 1.0)
        h = 0.26 + 0.34 * half(t)
        a2 = heading(t) + pi / 2 - 0.6
        tip = (c[0] + cos(a2) * h, c[1] + sin(a2) * h)
        page.add(path(spline([a, ((a[0] + tip[0]) / 2 + 0.02, (a[1] + tip[1]) / 2 + 0.03), tip], 5) + [b]), gold if j % 2 else amber, deep, 3)
    edge = [place(t, 1) for t in [i / 260 for i in range(261)]] + [place(1 - t, -1) for t in [i / 260 for i in range(261)]]
    page.add(path(edge), white, blue, 8)
    rows = 118
    for j in range(rows, -1, -1):
        t = 0.004 + 0.965 * j / rows
        for i in range(5):
            v = 0.8 - 0.33 * (i + (0.5 if j % 2 else 0))
            if v < -0.42:
                continue
            c = place(t, v)
            a = heading(t)
            r = half(t) * 0.27
            pts = [(c[0] + cos(a) * r * 1.35 * sin(pi * k / 10) - sin(a) * r * cos(pi * k / 10), c[1] + sin(a) * r * 1.35 * sin(pi * k / 10) + cos(a) * r * cos(pi * k / 10)) for k in range(11)]
            tone = [blue, "#7f9ddc", "#b9cbee", "#e4ebf8", white][i]
            page.add(path(pts), tone, deep if i == 0 else blue, 3)
    # Belly plates.
    for j in range(92):
        t = 0.01 + 0.95 * j / 91
        a, b = place(t, -0.46), place(max(0, t - 0.004), -0.97)
        m = place(t + 0.004, -0.74)
        brush(page, [a, m, b], 0.075, blue)
    line = [place(0.965 * i / 200, -0.46) for i in range(201)]
    left, right = sides(line, lambda u: 0.035)
    page.add(path(left + right[::-1]), blue)
    leg(0.27, -1, 0.95)
    leg(0.555, 1, 0.9)
    for i in range(7):
        a = heading(0.99) + (i - 3) * 0.34
        flame(page, place(0.985, 0), a, 1.5 - 0.13 * abs(i - 3), 0.36, 0.1 * (i - 3), "url(#mane)" if i % 2 else "url(#fire)", blue, 4)

    # The head looks back over the island. Local axes: it faces left.
    size, hx, hy, tilt = 1.36, 0.95, 4.75, 0.1

    def p(x, y):
        x, y = x * size, y * size
        return hx + cos(tilt) * x - sin(tilt) * y, hy + sin(tilt) * x + cos(tilt) * y

    def shape(points, fill, line=blue, w=6, smooth=8, closed=True):
        page.add(path(spline([p(*q) for q in points], smooth, closed), closed), fill, line, w)

    def hair(x, y, angle, long, w, bend, fill="url(#mane)"):
        flame(page, p(x, y), angle + tilt, long * size, w * size, bend, fill, blue, 4)

    for x, y, a, l, b in [(1.0, 0.75, 0.75, 1.5, -0.35), (1.15, 0.5, 0.42, 1.75, -0.3), (1.2, 0.2, 0.1, 1.7, -0.2), (1.2, -0.1, -0.2, 1.7, 0.2), (1.1, -0.4, -0.55, 1.6, 0.3), (0.85, -0.65, -0.95, 1.4, 0.35), (0.5, -0.78, -1.3, 1.1, 0.35)]:
        hair(x, y, a, l, 0.42, b)
    for points, w in [([(0.42, 0.85), (0.95, 1.45), (1.75, 1.75), (2.7, 1.6)], 0.3), ([(1.25, 1.58), (1.6, 1.95), (2.15, 2.05)], 0.2)]:
        left, right = sides(spline([p(*q) for q in points], 10), lambda u: size * w * 0.5 * (1 - 0.86 * u))
        page.add(path(left + right[::-1]), amber, deep, 5)
    # Lower jaw, tongue, then the skull over both.
    shape([(0.5, -0.2), (-0.2, -0.34), (-0.85, -0.52), (-1.32, -0.42), (-1.5, -0.6), (-1.2, -0.88), (-0.4, -0.9), (0.45, -0.78), (0.95, -0.45)], white)
    shape([(0.25, -0.16), (-0.5, -0.26), (-1.1, -0.2), (-1.75, -0.38), (-2.15, -0.16), (-1.7, -0.6), (-1.0, -0.46), (-0.3, -0.48)], red, deep, 3)
    for i in range(5):
        x = -0.3 - 0.24 * i
        shape([(x - 0.06, -0.4 - 0.05 * i + 0.02 * i * i), (x, -0.13 - 0.03 * i), (x + 0.07, -0.38 - 0.05 * i + 0.02 * i * i)], white, deep, 2.5, 1)
    shape(
        [(1.2, 0.35), (0.85, 0.85), (0.35, 0.98), (-0.05, 0.8), (-0.5, 0.52), (-0.95, 0.6), (-1.35, 0.82), (-1.72, 0.62), (-1.78, 0.28), (-1.5, 0.06), (-1.05, 0.12), (-0.6, -0.04), (-0.1, -0.12), (0.35, -0.2), (0.75, -0.5), (1.2, -0.3)],
        white,
    )
    for i in range(5):
        x = -0.35 - 0.25 * i
        shape([(x - 0.07, 0.0 + 0.02 * i), (x, -0.26 - (0.12 if i == 4 else 0)), (x + 0.07, -0.02 + 0.02 * i)], white, deep, 2.5, 1)
    # Cheek, snout and nostril.
    for points, w in [([(0.9, 0.5), (0.45, 0.25), (0.3, -0.12)], 0.12), ([(1.05, 0.2), (0.7, 0.02), (0.62, -0.32)], 0.09), ([(-0.45, 0.4), (-0.85, 0.42), (-1.2, 0.56)], 0.08), ([(-0.6, 0.24), (-1.0, 0.27), (-1.4, 0.24)], 0.07), ([(-1.35, 0.6), (-1.55, 0.62), (-1.6, 0.42), (-1.44, 0.4)], 0.1)]:
        brush(page, [p(*q) for q in points], w * size, blue)
    for i in range(3):
        hair(0.15 + 0.22 * i, 0.78 + 0.02 * i, 2.35 - 0.38 * i, 0.62, 0.24, -0.4, "url(#fire)")
    shape([(-0.32, 0.5), (-0.05, 0.74), (0.32, 0.66), (0.38, 0.42), (0.05, 0.3)], amber, deep, 5)
    x, y = p(0.04, 0.51)
    page.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (*at((x, y)), 0.15 * size * UNIT, deep))
    page.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/>' % (*at((x - 0.07, y + 0.07)), 0.045 * size * UNIT, white))
    shape([(0.72, 0.62), (1.05, 1.02), (1.6, 1.05), (1.3, 0.72), (0.95, 0.48)], pale, blue, 5)
    for i in range(4):
        hair(-0.55 - 0.24 * i, -0.86 + 0.03 * i, -1.9 - 0.12 * i, 0.8 - 0.08 * i, 0.2, 0.3)
    for points in [[(-1.62, 0.5), (-2.4, 1.05), (-3.1, 0.75), (-3.55, 1.25), (-4.1, 1.1)], [(-1.55, 0.2), (-2.3, -0.1), (-2.75, -0.75), (-3.4, -0.75), (-3.8, -1.25)]]:
        brush(page, [p(*q) for q in points], 0.17 * size, blue, 0.35)
    # The flaming pearl it is after.
    cx, cy = -8.0, -2.35
    for i in range(9):
        a = tau * i / 9 + 0.2
        flame(sky, (cx + 0.75 * cos(a), cy + 0.75 * sin(a)), a + 0.35, 1.35 if i % 2 else 0.95, 0.5, 0.35, "url(#fire)", deep, 4)
    for r, c, w in [(1.0, white, 7), (0.74, amber, 4), (0.42, rust, 0)]:
        sky.body.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" stroke="%s" stroke-width="%d"/>' % (*at((cx, cy)), r * UNIT, c, blue, w))
    brush(sky, [(cx + 0.86 * cos(a), cy + 0.86 * sin(a)) for a in (0.7, 1.2, 1.7, 2.2)], 0.1, blue)
    sky.save()
    page.save()


if __name__ == "__main__":
    crane()
    carp()
    dragon()
