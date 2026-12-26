"""The twelve arcades between the squares.

Each one is a thin wall on piers. Half way through every opening runs a narrow
gilded rib. The world changes in its plane, so the picture behind it always
ends at a real edge. The rough bricks that close an arch are a second shape:
the browser only shows them in the worlds where nobody gets through.
"""

import numpy as np
from math import cos, pi, sin
from mason import *

BAND = [(0, 0.0), (-0.0, 0.045), (-0.03, 0.06), (-0.105, 0.06), (-0.125, 0.04), (-0.14, 0.0)]


def cornice(out, high):
    """Section of a small classical cornice, listed from its foot to its top."""
    return [
        (0, 0),
        (0.16 * out, 0.02 * high),
        (0.2 * out, 0.16 * high),
        (0.34 * out, 0.3 * high),
        (0.62 * out, 0.44 * high),
        (0.74 * out, 0.5 * high),
        (0.76 * out, 0.62 * high),
        (1.0 * out, 0.66 * high),
        (1.0 * out, 0.9 * high),
        (0.95 * out, high),
        (0, high),
    ]


def around(a, b, depth, y, profile, paint="trim", value=0.5):
    """Run a moulding around a wall that reaches from a to b along its own axis."""
    d = depth / 2
    path = [(a, -d), (b, -d), (b, d), (a, d)]
    s = moulding([(x, -z) for x, z in path][::-1], profile, True, paint, value)
    s.p, s.n = s.p[:, [0, 2, 1]] * (1, 1, -1), s.n[:, [0, 2, 1]] * (1, 1, -1)
    return s.move((0, y, 0))


def gate(dims, i):
    """The measures of an arcade. The rules say which ones are low."""
    g = dict(dims["gates"][i])
    if dims["arches"][i]["low"]:
        low = dims["low"]
        g.update(half=low["half"], spring=low["spring"])
        # The long wall behind the middle square keeps its height.
        if i not in (0, 2):
            g["top"] = low["top"]
    return g


def wall(a, b, centres, half, spring, top, depth, *, bevel=0.02, value=0.5, keystones=True, foot=0.0):
    """An arcade from a to b in its own coordinates: X along it, Z through it.
    An opening is a place along it, or a place with measures of its own."""
    parts = []
    size = {}
    for k, c in enumerate(centres):
        if isinstance(c, tuple):
            size[c[0]] = c[1:]
        else:
            size[c] = (half, spring)
    centres = sorted(size)
    line = [(a, foot)]
    for c in centres:
        line += [tuple(p) for p in arch(c, *size[c], foot)]
    line += [(b, foot), (b, top), (a, top)]
    body = prism([split(line, 0.36)], depth, bevel, 0.36, "wall", value)
    # The inside of the arches is a little darker, as if smoke had gone through.
    soffit = np.abs(body.n[:, 2]) < 0.4
    for c in centres:
        half, spring = size[c]
        near = (np.abs(body.p[:, 0] - c) < half + 0.03) & (body.p[:, 1] < spring + half + 0.03)
        body.c[soffit & near] = paints["soffit"]
    parts.append(body)
    d = depth / 2
    piers = [a] + [x for c in centres for x in (c - size[c][0], c + size[c][0])] + [b]
    # A pier between two different arches carries the impost of the lower one.
    rises = [size[c][1] for c in centres]
    rises = [min(p) for p in zip([rises[0], *rises], [*rises, rises[-1]])]
    for l, r, spring in zip(piers[::2], piers[1::2], rises):
        # A plinth where feet and carts reach, and an impost where the arch starts.
        parts.append(
            block((r - l + 0.07, 0.2, depth + 0.07), 0.022, 0.4, "border", value - 0.06).move(
                ((l + r) / 2, foot + 0.1, 0)
            )
        )
        rise = [(0, 0), (0.028, 0.012), (0.028, 0.04), (0.05, 0.062), (0.05, 0.1), (0.0, 0.115)]
        parts.append(around(l, r, depth, spring - 0.115, rise, "trim", value))
    for c in centres:
        half, spring = size[c]
        for s in (1, -1):
            k = pi / 26
            ring = arch(c, half + 0.012, spring, n=26)[1:-1]
            band = moulding(ring, BAND, False, "trim", value + 0.04, step=9)
            band.move((0, 0, d))
            if keystones:
                key = prism(
                    [
                        np.array(
                            [
                                (-0.062, 0),
                                (0.062, 0),
                                (0.1, 0.25),
                                (-0.1, 0.25),
                            ]
                        )
                    ],
                    0.1,
                    0.014,
                    9,
                    "trim",
                    value + 0.1,
                ).move((c, spring + half - 0.02, d + 0.045))
                band = join((band, key))
            if s < 0:
                band.mirror(2)
            parts.append(band)
    return parts


def threshold(c, half, spring, foot=0.0, i=0):
    """The gilded rib in the middle of an opening."""
    line = arch(c, half + 0.004, spring, foot, 30)
    lip = [(0, -0.034), (0.022, -0.034), (0.034, -0.02), (0.034, 0.02), (0.022, 0.034), (0, 0.034)]
    rib = moulding(line, lip, False, "gold", (i + 0.5) / 16, step=0.3, caps=False)
    sill = prism(
        [np.array([(c - half + 0.02, -0.034), (c + half - 0.02, -0.034), (c + half - 0.02, 0.034), (c - half + 0.02, 0.034)])],
        0.02,
        0.005,
        0.3,
        "gold",
        (i + 0.5) / 16,
    )
    return [rib, ground(sill, foot + 0.004)]


def face(w, h, s, i):
    """The front of one brick. Its sides stay behind the mortar."""
    p, n = [], []
    for inset, z in ((0.013, 0.0), (0.0, -0.011), (0.0, -0.03)):
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p.append((x * (w / 2 - inset), y * (h / 2 - inset), s * z))
            n.append((0, 0, s) if z == 0 else unit((x, y, 0.5 * s)))
    f = [(0, 1, 2), (0, 2, 3)]
    for ring in (0, 4):
        for k in range(4):
            a, b = ring + k, ring + (k + 1) % 4
            f += [(a, b, b + 4), (a, b + 4, a + 4)]
    return Shape(p, n, f, "fresh", (i + 0.5) / 16)


def masonry(c, half, spring, foot, depth, i):
    """Bricks somebody laid in a hurry: thick mortar, crooked courses."""
    r = Random(77 + i * 13)
    parts = []
    high, gap = 0.112, 0.022
    y, row = foot + 0.012, 0
    top = spring + half
    while y < top - 0.03:
        h = high * r.uniform(0.9, 1.06)
        mid = y + h / 2
        reach = half if mid < spring else (max(0, half**2 - (mid - spring) ** 2)) ** 0.5
        reach -= 0.012
        x = -reach - (0.12 if row % 2 else 0) - r.uniform(0, 0.03)
        while x < reach - 0.02:
            w = r.uniform(0.225, 0.262)
            l, e = max(x, -reach), min(x + w, reach)
            if e - l > 0.035:
                out = r.uniform(-0.012, 0.018)
                lean = turn((0, 0, 1), r.uniform(-0.018, 0.018)) @ turn((0, 1, 0), r.uniform(-0.03, 0.03))
                at = (c + (l + e) / 2, mid + r.uniform(-0.004, 0.004))
                for s in (1, -1):
                    parts.append(face(e - l, h - 0.006, s, i).move((*at, s * depth / 2 + out), lean))
            x += w + gap
        y += h + gap
        row += 1
    # Mortar that squeezed out between them and was never wiped off.
    line = arch(c, half - 0.004, spring, foot, 20)[::1]
    bed = prism([split(line, 0.2)], depth - 0.035, 0.004, 0.1, "mortar", (i + 0.5) / 16)
    p = bed.p
    p[:, 2] += np.sign(p[:, 2]) * 0.012 * noise(p, 0.05, 3)
    parts.append(bed)
    return parts


def build(dims):
    thick = dims["thick"]
    # The two arcades at the back of the middle square share one long wall, and
    # their neighbours carry it on to both sides.
    spans = {
        0: (0.0, 3.32),
        1: (-2.7, 2.1),
        2: (-3.32, 0.0),
        3: (-1.02, 1.3),
        4: (-1.12, 1.12),
        5: (-1.5, 1.56),
        6: (-1.02, 1.02),
        7: (-1.72, 1.72),
        8: (-1.02, 1.02),
        9: (-1.72, 1.72),
        10: (-1.12, 1.12),
        11: (-1.3, 1.02),
    }
    for i in range(len(dims["gates"])):
        g = gate(dims, i)
        n, pitch, half, spring, top = (g[k] for k in ("bays", "pitch", "half", "spring", "top"))
        centres = [(k - (n - 1) / 2) * pitch for k in range(n)]
        a, b = spans[i]
        if i in (0, 2):
            a, b = a - g["at"][0], b - g["at"][0]
        value = 0.46 + 0.03 * (i * 7 % 5)
        if i == 0:
            # The long wall is one piece with four openings, without a seam.
            other = gate(dims, 2)
            shift = other["at"][0] - g["at"][0]
            m = other["bays"]
            left = [((k - (m - 1) / 2) * other["pitch"] + shift, other["half"], other["spring"]) for k in range(m)]
            a, openings = spans[2][0] - g["at"][0], left + centres
        else:
            openings = centres
        parts = [] if i == 2 else wall(a, b, openings, half, spring, top - 0.16, thick, value=value)
        out, high = (0.13, 0.17) if i in (0, 2, 3, 11) else (0.1, 0.13)
        if i != 2:
            parts.append(around(a, b, thick, top - 0.16, cornice(out, high), "trim", value + 0.03))
            cap = block((b - a + 0.02, 0.07, thick + 0.03), 0.02, 0.5, "course", value + 0.05)
            parts.append(cap.move(((a + b) / 2, top - 0.16 + high + 0.02, 0)))
        if i in (7, 9):
            # Free-standing arcades end in a stone ball on each side.
            for x in (a + 0.2, b - 0.2):
                foot = top - 0.16 + high + 0.05
                parts.append(block((0.26, 0.08, 0.26), 0.015, 9, "border", value).move((x, foot + 0.04, 0)))
                parts.append(
                    lathe([(0.05, 0), (0.09, 0.02), (0.05, 0.05), (0.05, 0.07)], 20, "trim", value).move(
                        (x, foot + 0.08, 0)
                    )
                )
                parts.append(ball(0.13, 26, 16, "trim", value).move((x, foot + 0.26, 0)))
        stand = turn((0, 1, 0), pi / 2) if g["axis"] == "x" else None
        at = g["at"]
        if parts:
            put(by_hand(join(parts).move(at, stand), 0.007, 1.1), "Stone")
        ribs = [s for c in centres for s in threshold(c, half, spring, 0, i)]
        put(join(ribs).move(at, stand), "Rib")
        fill = [s for c in centres for s in masonry(c, half, spring, 0, 0.24, i)]
        put(join(fill).move(at, stand), "Fill")
