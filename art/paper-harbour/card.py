"""Die-cut card for Blender: sheets with thickness, printed fronts and white cores.

A Card is one rigid piece named like its pose in folding.ts. It is made of flat
or gently bent sheets, in its own coordinates: x and y in the plane, z towards
the reader. Every printed sheet gets a place on one shared printing plate, which
is drawn as SVG and photographed by print.mjs.

The alpha of the vertex tint says how much of the print shows: all of it on the
front, a trace on the back where the ink struck through, none on a cut edge.
"""

import hashlib
import json
import subprocess
import tempfile
from math import hypot, pi, cos, sin, tau
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt
import studio
from paint import linear
from draw import arc, area, bounds, brick, disc, figures, fill, hatch, holds, indigo, inside, line, moved, mustard, night, rect, red, slate, stock

here = Path(__file__).resolve().parent
cards = []
sheets = []
DENSITY = 178
# The camera comes close to these, so they get a finer print.
FINE = {"Mouse": 1.7, "Crane": 1.5, "Wing": 1.3, "Tip": 1.3, "Tower": 1.2, "Lantern": 1.3, "Gate": 1.22, "Door": 1.3, "Rows": 1.16, "Beacon": 1.4}
STRIKE = 0.13
# Seen from behind while the book is shut. A coarse print does for pencil marks.
BEHIND = ("Gate", "Door", "Rows", "Crown", "Wheel", "Mill", "Awning", "Cottage", "Rock", "Hull", "Masts", "Quay", "Beacon", "Crane", "Wing", "Tip", "Sail", "Boat", "Tree")
COARSE = 96


def colour(c):
    if isinstance(c, str):
        return linear(int(c[1:], 16))
    return linear(c) if isinstance(c, int) else tuple(c)


def flat(x, y):
    return x, y, np.zeros_like(x)


def wind(loop, way=1):
    loop = [(float(a), float(b)) for a, b in loop]
    clean = [p for p, q in zip(loop, loop[1:] + loop[:1]) if hypot(p[0] - q[0], p[1] - q[1]) > 1e-4]
    return clean if area(clean) * way > 0 else clean[::-1]


def pulled(loop, by):
    """Move an outline inwards. Works for holes too, as they run the other way."""
    p = np.asarray(loop)
    a, b = p - np.roll(p, 1, 0), np.roll(p, -1, 0) - p
    u = a / np.linalg.norm(a, axis=1, keepdims=True)
    v = b / np.linalg.norm(b, axis=1, keepdims=True)
    n = np.stack((-(u + v)[:, 1], (u + v)[:, 0]), axis=1)
    length = np.linalg.norm(n, axis=1, keepdims=True)
    n = np.where(length > 1e-3, n / np.maximum(length, 1e-9), 0)
    half = np.clip(length[:, 0] / 2, 0.45, 1)
    return p + n * (by / half)[:, None]


def fine(loop, step):
    """More points along the edges of a sheet that will be bent."""
    out = []
    for p, q in zip(loop, loop[1:] + loop[:1]):
        n = max(1, int(np.ceil(hypot(q[0] - p[0], q[1] - p[1]) / step)))
        out += [(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n) for i in range(n)]
    return out


class Card:
    def __init__(self, name):
        self.name = name
        self.fine = max([k for start, k in FINE.items() if name.startswith(start)] or [1.0])
        self.parts = []
        cards.append(self)

    def sheet(
        self, outline, holes=(), z=0.0, t=0.045, wash=(), key=(), tone="#ffffff", mat="Card", bend=None,
        grid=None, back=None, edge=stock, bevel=0.008, place=None, dense=1.0, plate=None, reverse=None,
    ):
        """One piece of card whose front lies at height z. "place" is a matrix
        for a piece that is glued on at an angle."""
        if grid:
            outline = fine(list(outline), grid)
        s = dict(
            outline=wind(outline), holes=[wind(h, -1) for h in holes], z=z, t=t, wash=list(wash),
            key=list(key), tone=colour(tone), mat=mat, bend=bend or flat, grid=grid,
            back=colour(back or tone), strike=STRIKE, edge=colour(edge), bevel=min(bevel, t * 0.4),
            place=place, dense=dense * self.fine, plate=plate, reverse=reverse,
        )
        s["printed"] = bool(wash or key or plate)
        s["card"] = self.name
        self.parts.append(("sheet", s))
        if s["printed"] and not plate:
            sheets.append(s)
            if mat == "Card" and self.name.startswith(BEHIND):
                verso(s)
        return s

    def tube(self, path, r, tone="#ffffff", mat="Thread", n=6, twist=0.0, strands=0, caps=True):
        self.parts.append(("tube", dict(path=path, r=r, tone=colour(tone), mat=mat, n=n, twist=twist, strands=strands, caps=caps)))

    def solid(self, verts, faces, tone="#ffffff", mat="Card", smooth=True, tones=None):
        self.parts.append(("solid", dict(verts=verts, faces=faces, tone=colour(tone), mat=mat, smooth=smooth, tones=tones)))

    def pin(self, x, y, z=0.0, r=0.05, mat="Brass", tone="#ffffff"):
        """A brass split pin: a domed head with a rolled rim."""
        n, k = 20, 6
        verts, faces = [], []
        for j in range(k + 1):
            a = j / k * pi / 2
            rr, h = r * cos(a), r * 0.5 * sin(a)
            for i in range(n):
                verts.append((x + rr * cos(tau * i / n), y + rr * sin(tau * i / n), z + h))
        for i in range(n):
            verts.append((x + r * cos(tau * i / n), y + r * sin(tau * i / n), z - 0.01))
        for j in range(k):
            for i in range(n):
                a, b = j * n + i, j * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
        for i in range(n):
            faces.append(((k + 1) * n + i, (k + 1) * n + (i + 1) % n, (i + 1) % n, i))
        self.solid(verts, faces, tone, mat)

    # Building

    def build(self):
        groups = {}
        for kind, s in self.parts:
            g = groups.setdefault(s["mat"], dict(v=[], c=[], uv=[], f=[], sm=[]))
            {"sheet": _sheet, "tube": _tube, "solid": _solid}[kind](g, s)
        mesh = bpy.data.meshes.new(self.name + "Geometry")
        v, c, uv, f, sm, ix = [], [], [], [], [], []
        for i, (mat, g) in enumerate(groups.items()):
            base = len(v)
            v += g["v"]
            c += g["c"]
            uv += g["uv"]
            f += [tuple(base + k for k in face) for face in g["f"]]
            sm += g["sm"]
            ix += [i] * len(g["f"])
            mesh.materials.append(studio.materials[mat])
        mesh.from_pydata([(x, -z, y) for x, y, z in v], [], f)
        mesh.polygons.foreach_set("material_index", ix)
        mesh.polygons.foreach_set("use_smooth", sm)
        loops = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get("vertex_index", loops)
        layer = mesh.uv_layers.new(name="Print")
        layer.data.foreach_set("uv", np.asarray(uv, dtype=np.float32)[loops].ravel())
        tint = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
        tint.data.foreach_set("color", np.asarray(c, dtype=np.float32).ravel())
        mesh.color_attributes.active_color = tint
        mesh.update()
        root = studio.frame(self.name)
        obj = bpy.data.objects.new(self.name + "Surface", mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        return obj


_numbers = [0]


def verso(s):
    """The other side, as the maker left it: a number, the strip where the glue
    goes with the crease above it, an arrow for the way it folds, and tabs."""
    x0, y0, x1, y1 = bounds(s["outline"])
    w, h = x1 - x0, y1 - y0
    if w * h < 0.3 or min(w, h) < 0.32:
        return
    _numbers[0] += 1
    n = _numbers[0] % 40 + 1
    big = min(1.0, 0.45 + 0.28 * min(w, h))
    cx, size = (x0 + x1) / 2, min(0.62, 0.3 * min(w, h) + 0.05)
    glue = min(0.24, 0.14 * h + 0.04)
    # Pattern paper, and the colours of the front come through a little.
    wash = [fill(s["outline"], "#efe0bd"), '<g opacity=".13">%s</g>' % "".join(s["wash"])]
    wash.append(fill(rect(x0, y0, w, glue), mustard, 0.5))
    key = [line([(x0 + 0.3 * i, y0), (x0 + 0.3 * i, y1)], 0.012, slate, 0.42) for i in range(1, int(w / 0.3) + 1)]
    key += [line([(x0, y0 + 0.3 * i), (x1, y0 + 0.3 * i)], 0.012, slate, 0.42) for i in range(1, int(h / 0.3) + 1)]
    key.append(hatch(rect(x0, y0, w, glue), 0.9, 0.09, 0.022, brick, 0.6, n))
    key.append(line([(x0, y0 + glue), (x1, y0 + glue)], 0.034, indigo, 0.9, dash=(0.12, 0.07)))
    # A pencil line along the edge, as the knife follows it, and one through the middle.
    key.append(line(s["outline"], 0.05 * big, slate, 0.5, True))
    key.append(line([(cx, y0), (cx, y1)], 0.024 * big, brick, 0.75, dash=(0.2, 0.06, 0.03, 0.06)))
    for i in range(int(w / 0.15) + 1):
        key.append(line([(x0 + 0.15 * i, y0 + glue), (x0 + 0.15 * i, y0 + glue + (0.13 if i % 2 == 0 else 0.07))], 0.016, indigo, 0.7))
    # From behind, left is right.
    side = -1 if n % 2 else 1
    wide = w > 1.4
    nx, ny = (cx + side * w * 0.24 if wide else cx), y0 + glue + 0.16 + (0.42 if h > 1.2 else 0.3) * (h - glue)
    ring = [line(disc(0, 0, size * 0.92, 30, size * 0.86), 0.034 * big, night, 0.8, True)]
    key.append(moved(figures(n, 0, -size / 2, size, night, 0.058 * big, 0.9) + ring, nx, ny, 0.06 * side, flip=True))
    if h > 0.7:
        # It falls forward, towards the crease.
        k = min(0.46, 0.2 * h)
        ax, ay = (cx - side * w * 0.22, ny) if wide else (cx, min(y1 - 1.4 * k, ny + size + k + 0.1))
        bow = arc(ax, ay, k, 0.5 * pi, -0.42 * pi, 14)
        tip = bow[-1]
        key.append(line(bow, 0.07 * big, red, 0.85))
        key.append(line([(tip[0] + 0.2 * big, tip[1] + 0.17 * big), tip, (tip[0] + 0.24 * big, tip[1] - 0.12 * big)], 0.07 * big, red, 0.85))
    if wide and h > 1.2:
        # Three tabs to hold the next layer, cut on three sides.
        for q in (0.14, 0.5, 0.86):
            tx, ty = x0 + w * q, y0 + h * 0.62
            tab = [(tx - 0.24, ty), (tx - 0.17, ty + 0.2), (tx + 0.17, ty + 0.2), (tx + 0.24, ty)]
            wash.append(fill(tab, mustard, 0.55))
            key += [hatch(tab, 0.9, 0.08, 0.018, brick, 0.6, n), line(tab, 0.026, night, 0.8), line([tab[0], tab[-1]], 0.026, indigo, 0.9, dash=(0.06, 0.04))]
    s["verso"] = dict(outline=s["outline"], wash=wash, key=[inside(s["outline"], key)], dense=COARSE / DENSITY)
    sheets.append(s["verso"])


def _add(g, verts, tone, alpha, uvs, faces, smooth):
    base = len(g["v"])
    g["v"] += [tuple(p) for p in verts]
    many = isinstance(tone, np.ndarray)
    for i in range(len(verts)):
        k = tone[i] if many else tone
        a = alpha[i] if isinstance(alpha, np.ndarray) else alpha
        g["c"].append((float(k[0]), float(k[1]), float(k[2]), float(a)))
    g["uv"] += [tuple(p) for p in uvs]
    g["f"] += [tuple(base + int(i) for i in f) for f in faces]
    g["sm"] += [smooth] * len(faces)


def standing(s, p, h):
    """Points of a sheet at height h above its middle layer, and which way they face."""
    p = np.asarray(p, dtype=float)
    x, y = p[:, 0], p[:, 1]
    e = 1e-3
    o = np.stack(np.broadcast_arrays(*s["bend"](x, y)), axis=1).astype(float)
    u = np.stack(np.broadcast_arrays(*s["bend"](x + e, y)), axis=1) - o
    v = np.stack(np.broadcast_arrays(*s["bend"](x, y + e)), axis=1) - o
    n = np.cross(u, v)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    out = o + n * np.broadcast_to(h, (len(p),))[:, None]
    if s["place"] is not None:
        q = np.asarray(s["place"])
        out, n = out @ q[:3, :3].T + q[:3, 3], n @ q[:3, :3].T
    return out, n


def _sheet(g, s):
    outline, holes = s["outline"], s["holes"]
    b, t, z = s["bevel"], s["t"], s["z"]
    loops = [outline, *holes]
    inner = [pulled(q, b) for q in loops]
    # Points that follow a bend. A flat sheet needs none.
    extra = []
    if s["grid"]:
        x0, y0, x1, y1 = bounds(outline)
        n, m = max(2, round((x1 - x0) / s["grid"])), max(2, round((y1 - y0) / s["grid"]))
        gx, gy = np.meshgrid(np.linspace(x0, x1, n + 1), np.linspace(y0, y1, m + 1))
        gx, gy = gx.ravel(), gy.ravel()
        ok = holds(outline, gx, gy)
        for h in holes:
            ok &= ~holds(h, gx, gy)
        rim = np.concatenate([np.asarray(q) for q in loops])
        for i in np.nonzero(ok)[0]:
            if np.min(np.hypot(rim[:, 0] - gx[i], rim[:, 1] - gy[i])) > s["grid"] * 0.42:
                extra.append((gx[i], gy[i]))
    points, edges = [], []
    for q in inner:
        base, n = len(points), len(q)
        points += [(float(x), float(y)) for x, y in q]
        edges += [(base + i, base + (i + 1) % n) for i in range(n)]
    points += extra
    co, _, tri, *_ = delaunay_2d_cdt([V(p) for p in points], edges, [], 0, 1e-6)
    flatco = np.array([(p.x, p.y) for p in co])
    tri = np.array([f for f in tri if len(f) == 3])
    mid = flatco[tri].mean(axis=1)
    ok = holds([tuple(p) for p in inner[0]], mid[:, 0], mid[:, 1])
    for q in inner[1:]:
        ok &= ~holds([tuple(p) for p in q], mid[:, 0], mid[:, 1])
    tri = tri[ok]
    e1, e2 = flatco[tri[:, 1]] - flatco[tri[:, 0]], flatco[tri[:, 2]] - flatco[tri[:, 0]]
    turn = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    tri = tri[np.abs(turn) > 1e-10]
    turn = turn[np.abs(turn) > 1e-10]
    tri[turn < 0] = tri[turn < 0][:, ::-1]

    def put(p, h):
        return standing(s, p, h)[0]

    def ink(p, of=s):
        p = np.asarray(p, dtype=float)
        if not s["printed"]:
            return p * 0.31
        if s["plate"]:
            return s["plate"](p)
        ox, oy, k, w, h = of["spot"]
        return np.stack(((ox + p[:, 0] * k) / w, (oy + p[:, 1] * k) / h), axis=1)

    show = 1.0 if s["printed"] else 0.0
    _add(g, put(flatco, z), s["tone"], show, ink(flatco), tri, True)
    back = s.get("verso")
    _add(g, put(flatco, z - t), (1, 1, 1) if back else s["back"], show * (1 if back else s["strike"]), ink(flatco, back or s), tri[:, ::-1], True)
    for q, p in zip(loops, inner):
        q, p, n = np.asarray(q), np.asarray(p), len(q)
        way = np.roll(q, -1, 0) - q
        way /= np.linalg.norm(way, axis=1, keepdims=True)
        sharp = (way * np.roll(way, 1, 0)).sum(axis=1) < 0.86
        rows = []
        index, ends = [], []
        for i in range(n):
            index.append(len(rows))
            rows.append(i)
            if sharp[i]:
                ends.append((i, len(rows)))
                rows.append(i)
        second = dict(ends)
        # A thick board is rounded on both sides. On thin card nobody sees the back.
        thick = t > 0.1
        rings = [put(p[rows], z), put(q[rows], z - b), put(q[rows], z - t + (b if thick else 0))]
        tones = [s["tone"], s["edge"], s["edge"]]
        k = len(rows)
        faces = []
        for i in range(n):
            a = second.get(i, index[i])
            c = index[(i + 1) % n]
            faces.append((a, a + k, c + k, c))
        uv = ink(p[rows])
        _add(g, np.concatenate((rings[0], rings[1])), np.array([tones[0]] * k + [tones[1]] * k),
             np.array([show] * k + [0.0] * k), np.concatenate((uv, uv)), faces, True)
        _add(g, np.concatenate((rings[1], rings[2])), np.array([tones[1]] * k + [tones[2]] * k), 0.0,
             np.concatenate((uv, uv)), faces, True)
        if thick:
            _add(g, np.concatenate((rings[2], put(p[rows], z - t))), np.array([tones[2]] * k + [s["back"]] * k), 0.0,
                 np.concatenate((uv, uv)), faces, True)


def _tube(g, s):
    path = [V(p) for p in s["path"]]
    n, k = s["n"], len(path)
    verts, faces, uvs = [], [], []
    prev, length = None, 0
    for j, p in enumerate(path):
        axis = (path[min(k - 1, j + 1)] - path[max(0, j - 1)]).normalized()
        u = prev if prev is not None else (V((0, 0, 1)) if abs(axis.z) < 0.9 else V((1, 0, 0)))
        v = axis.cross(u).normalized()
        u = v.cross(axis).normalized()
        prev = u
        if j:
            length += (p - path[j - 1]).length
        r = s["r"] if isinstance(s["r"], (int, float)) else s["r"][j]
        for i in range(n):
            a = tau * i / n + s["twist"] * length
            w = r * (1 + 0.24 * cos(s["strands"] * tau * i / n)) if s["strands"] else r
            verts.append(p + (u * cos(a) + v * sin(a)) * w)
            uvs.append((length * 3.1, i / n))
        if j:
            for i in range(n):
                a, b = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
    if s["caps"]:
        faces += [tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))]
    _add(g, verts, s["tone"], 0.0, uvs, faces, True)


def _solid(g, s):
    tone = s["tone"]
    if s["tones"] is not None:
        tone = np.array([tuple(a * b for a, b in zip(tone, colour(c))) for c in s["tones"]])
    _add(g, s["verts"], tone, 0.0, [(p[0] * 0.31, p[1] * 0.31) for p in s["verts"]], s["faces"], s["smooth"])


# The printing plate

FILTERS = """<defs>
<filter id="ink" x="-5%%" y="-5%%" width="110%%" height="110%%" filterUnits="objectBoundingBox" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="%s" numOctaves="2" seed="4" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="%s" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="wash" x="-5%%" y="-5%%" width="110%%" height="110%%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="%s" numOctaves="3" seed="9" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="%s" xChannelSelector="R" yChannelSelector="G"/></filter></defs>"""


def filters(k):
    return FILTERS % (0.09 * 168 / k, 2.6 * k / 168, 0.028 * 168 / k, 9 * k / 168)


def shoot(name, body, w, h, k):
    """Photograph a drawing. Unchanged drawings come out of the drawer."""
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s<rect width="100%%" height="100%%" fill="#fff"/>%s</svg>' % (
        w, h, w, h, filters(k), body,
    )
    drawer = Path(tempfile.gettempdir()) / "paper-harbour-plates"
    drawer.mkdir(exist_ok=True)
    stem = drawer / (name + "-" + hashlib.sha1(svg.encode()).hexdigest()[:16])
    if not stem.with_suffix(".png").exists():
        for old in drawer.glob(name + "-*"):
            old.unlink()
        stem.with_suffix(".svg").write_text(svg)
        subprocess.run(["node", str(here / "print.mjs"), str(stem.with_suffix(".svg")), str(stem.with_suffix(".png")), str(w), str(h)],
                       cwd=studio.ROOT, check=True)
    img = bpy.data.images.load(str(stem.with_suffix(".png")))
    p = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(p)
    bpy.data.images.remove(img)
    print("Plate", name, w, "x", h, len(svg) // 1024, "kB of drawing")
    return p.reshape(h, w, 4)[:, :, :3]


def pressed(ink, body, place, multiply=True):
    """Ink creeps along the fibres. The filter counts in pixels, so it goes around the scale."""
    return '<g filter="url(#%s)"%s><g transform="%s">%s</g></g>' % (
        ink, ' style="mix-blend-mode:multiply"' if multiply else "", place, body or '<path d="M0 0h.001"/>',
    )


def art(s, place):
    """The two plates of one sheet, the key a hair out of register."""
    return pressed("wash", "".join(s["wash"]), place + " translate(0.013 -0.009)") + pressed("ink", "".join(s["key"]), place, False)


def impose(width=4096):
    """Give every printed sheet its place and photograph the plate."""
    gap = 7
    boxes = []
    for i, s in enumerate(sheets):
        x0, y0, x1, y1 = bounds(s["outline"])
        k = DENSITY * s["dense"]
        boxes.append((int((y1 - y0) * k) + 2 * gap, int((x1 - x0) * k) + 2 * gap, i, x0, y0, k))
    x = y = tall = 0
    where = {}
    for h, w, i, x0, y0, k in sorted(boxes, reverse=True):
        if x + w > width:
            x, y, tall = 0, y + tall, 0
        where[i] = (x, y, w, h, x0, y0, k)
        x += w
        tall = max(tall, h)
    height = -(-(y + tall) // 64) * 64
    parts = []
    for i, (x, y, w, h, x0, y0, k) in where.items():
        s = sheets[i]
        ox, oy = x + gap - x0 * k, y + gap - y0 * k
        s["spot"] = (ox, oy, k, width, height)
        parts.append(
            '<svg x="%d" y="%d" width="%d" height="%d" overflow="hidden">%s</svg>'
            % (x, height - y - h, w, h, art(s, "translate(%.3f %.3f) scale(%.4f %.4f)" % (ox - x, h - (oy - y), k, -k)))
        )
    print("Plate holds", len(sheets), "sheets on", width, "x", height)
    return shoot("cards", "".join(parts), width, height, DENSITY)


def rays(n):
    """Directions of a clear sky, more of them straight up."""
    out = []
    for i in range(n):
        z = ((i + 0.5) / n) ** 0.5
        r, a = (1 - z * z) ** 0.5, i * 2.39996
        out.append((r * cos(a), r * sin(a), z))
    return np.array(out)


def shade(plates, count=22, reach=1.15):
    """Darken the print where little of the sky is seen: at the foot of a wall,
    behind an awning, between two sheets. Worked out for the open book.
    "plates" holds the picture and the size of a unit for each material."""
    from mathutils.bvhtree import BVHTree

    pose = stand()[0]
    alone, everything = {}, [[], []]
    for c in cards:
        obj = bpy.data.objects[c.name + "Surface"]
        v = np.array([(p.co.x, p.co.z, -p.co.y) for p in obj.data.vertices])
        f = [tuple(q.vertices) for q in obj.data.polygons]
        if c.name in pose:
            m = pose[c.name]
            v = v @ m[:3, :3].T + m[:3, 3]
        if c.name in pose or c.name.startswith("Page"):
            base = sum(len(k) for k in everything[0])
            everything[0].append(v)
            everything[1] += [tuple(base + i for i in q) for q in f]
        else:
            alone[c.name] = BVHTree.FromPolygons([tuple(p) for p in v], f)
    together = BVHTree.FromPolygons([tuple(p) for p in np.concatenate(everything[0])], everything[1])
    sky = rays(count)
    for mat, (img, k) in plates.items():
        tall, broad = img.shape[:2]
        dim = np.zeros((tall, broad), dtype=np.float32)
        todo = [(c, s) for c in cards for kind, s in c.parts if kind == "sheet" and s["printed"] and s["mat"] == mat]
        # The sheets of a page share one print. What lies on top has the last word.
        for c, s in sorted(todo, key=lambda e: e[1]["z"] if e[1]["plate"] else 0):
            x0, y0, x1, y1 = bounds(s["outline"])
            step = 0.085 if s["plate"] else min(0.07, max(0.02, min(x1 - x0, y1 - y0) / 5))
            nx, ny = max(2, int((x1 - x0) / step) + 1), max(2, int((y1 - y0) / step) + 1)
            gx, gy = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny))
            flat_ = np.stack((gx.ravel(), gy.ravel()), axis=1)
            inside = holds(s["outline"], flat_[:, 0], flat_[:, 1])
            at, n = standing(s, flat_, s["z"] + 0.007)
            if c.name in pose:
                m = pose[c.name]
                at, n = at @ m[:3, :3].T + m[:3, 3], n @ m[:3, :3].T
            tree = alone.get(c.name, together)
            side = np.where(np.abs(n[:, 1:2]) < 0.9, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])
            u = np.cross(side, n)
            u /= np.maximum(np.linalg.norm(u, axis=1, keepdims=True), 1e-9)
            w = np.cross(n, u)
            seen = np.ones(len(at))
            for i in np.nonzero(inside)[0]:
                # Something is glued on here, so nobody sees this spot.
                if tree.ray_cast(V(at[i]), V(n[i]), 0.05)[3] is not None:
                    inside[i] = False
                    continue
                lost = 0.0
                for r in sky:
                    t = tree.ray_cast(V(at[i]), V(u[i] * r[0] + w[i] * r[1] + n[i] * r[2]), reach)[3]
                    if t is not None:
                        lost += (1 - t / reach) ** 1.5
                seen[i] = 1 - lost / count
            # Points off the sheet take over what their neighbours see.
            seen, known = seen.reshape(ny, nx), inside.reshape(ny, nx)
            for _ in range(12):
                a, b = np.pad(np.where(known, seen, 0), 1), np.pad(known.astype(float), 1)
                total = sum(np.roll(a, d, (0, 1))[1:-1, 1:-1] for d in ((0, 1), (0, -1), (1, 0), (-1, 0)))
                many = sum(np.roll(b, d, (0, 1))[1:-1, 1:-1] for d in ((0, 1), (0, -1), (1, 0), (-1, 0)))
                grow = ~known & (many > 0)
                seen = np.where(grow, total / np.maximum(many, 1), seen)
                known = known | grow
            # Spread over the pixels of its place on the plate.
            if s["plate"]:
                a, b = s["plate"](np.array([(x0, y0), (x1, y1)]))
                px0, px1, py0, py1 = a[0] * broad, b[0] * broad, a[1] * tall, b[1] * tall
            else:
                ox, oy, kk, *_ = s["spot"]
                px0, px1, py0, py1 = ox + x0 * kk, ox + x1 * kk, oy + y0 * kk, oy + y1 * kk
            ia, ib = max(0, int(px0) - 3), min(broad, int(px1) + 4)
            ja, jb = max(0, int(py0) - 3), min(tall, int(py1) + 4)
            if ib <= ia or jb <= ja:
                continue
            X, Y = np.meshgrid(np.arange(ia, ib) + 0.5, np.arange(ja, jb) + 0.5)
            fx = np.clip((X - px0) / max(1e-6, px1 - px0) * (nx - 1), 0, nx - 1.001)
            fy = np.clip((Y - py0) / max(1e-6, py1 - py0) * (ny - 1), 0, ny - 1.001)
            i, j = fx.astype(int), fy.astype(int)
            p, q = fx - i, fy - j
            p, q = p * p * (3 - 2 * p), q * q * (3 - 2 * q)
            g = (seen[j, i] * (1 - p) + seen[j, i + 1] * p) * (1 - q) + (seen[j + 1, i] * (1 - p) + seen[j + 1, i + 1] * p) * q
            dark = np.clip(1 - g, 0, 1)
            if s["plate"]:
                dark = np.where(holds(s["outline"], x0 + (X - px0) / (px1 - px0) * (x1 - x0), y0 + (Y - py0) / (py1 - py0) * (y1 - y0)), dark, dim[ja:jb, ia:ib])
            dim[ja:jb, ia:ib] = dark
        img *= 1 - dim[:, :, None] * np.array([0.66, 0.58, 0.4], dtype=np.float32)
        print("Shaded", mat)


def stand(half=None):
    """How the pieces stand, worked out by the same code as in the game."""
    args = ["node", str(here / "pose.mjs")] + ([] if half is None else [str(h) for h in half])
    text = subprocess.run(args, cwd=studio.ROOT, check=True, capture_output=True, text=True).stdout
    return [
        {name: np.array(e).reshape(4, 4).T for name, e in pose.items()} for pose in json.loads(text)
    ]
