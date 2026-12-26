"""Nine tall narrow houses. Each is drawn in its own frame, facing +Z, and
stands on a plinth that reaches down to the rock."""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random
from joinery import (
    BOARD, BRASS, BRICK, CLOTH, COPPER, IRON, LEAF, PAINT, PANE, PLASTER, ROPE, STONE, TILE, WOOD,
    arch, blossom, bracket, door, flowers, gutter, leaf, plate, rect, ridge, stick, tiles, trim, window,
)
from studio import Q, UP, V, X, Y, Z, Model, dims, scale, white
from hide import strip
from snowfall import settle

CREAM, PALE, INK = 0xF6EFDD, 0xE9E1D0, 0x23262E
half = pi / 2


def gable(kind, w, e, r, lift=0.3):
    """The right half of a parapet, from the eave to the middle."""
    a, top = w / 2, e + r + lift
    if kind == "step":
        n = 6
        pts = [(a, e - 0.12)]
        for i in range(n):
            y = e + 0.2 + (top - e - 0.2) * i / (n - 1)
            pts += [(a - (a - 0.2) * i / (n - 1), y)]
            if i < n - 1:
                pts += [(a - (a - 0.2) * (i + 1) / (n - 1), y)]
        return pts
    if kind == "bell":
        pts = [(a, e - 0.05), (a, e + 0.16), (a - 0.07, e + 0.19)]
        neck = a * 0.44
        for i in range(1, 11):
            f = i / 10
            pts.append((a - 0.07 - (a - 0.07 - neck) * sin(f * half), e + 0.19 + (r * 0.74) * (1 - cos(f * half))))
        pts.append((neck, top - 0.42))
        pts.append((neck + 0.05, top - 0.4))
        pts.append((neck + 0.05, top - 0.34))
        for i in range(8):
            t = half * i / 8
            pts.append((neck * cos(t), top - 0.34 + 0.34 * sin(t)))
        return pts
    if kind == "neck":
        neck = a * 0.46
        pts = [(a, e - 0.05), (a, e + 0.1)]
        for i in range(17):
            f = i / 16
            t = -0.35 + f * (pi * 1.32)
            k = 0.27 * (1 - 0.32 * f)
            pts.append((a - 0.27 + k * cos(t), e + 0.32 + k * sin(t)))
        for i in range(1, 9):
            f = i / 8
            pts.append((pts[-1][0] + (neck - pts[-1][0]) * f * 0.6, e + 0.42 + (r * 0.36) * f**1.6))
        pts += [(neck, e + r * 0.62), (neck, top - 0.4), (neck + 0.08, top - 0.38), (neck + 0.08, top - 0.3)]
        pts += [(0.1, top - 0.02)]
        return pts
    if kind == "spout":
        return [(a, e - 0.1), (a, e + 0.18), (a - 0.12, e + 0.18), (0.3, e + r - 0.12), (0.3, top - 0.05), (0.36, top - 0.03), (0.36, top + 0.05)]
    slope = r / a
    return [(a, e), (0.02, e + r - 0.02 * slope)]


def mirrored(pts):
    left = [(-x, y) for x, y in reversed(pts)]
    if abs(pts[-1][0]) < 1e-6:
        left = left[1:]
    return pts + left


coping = [(-0.03, 0.055), (0.02, 0.07), (0.05, 0.062), (0.075, 0.03), (0.075, -0.18), (0.05, -0.212), (0.02, -0.22), (-0.03, -0.205)]


class House:
    def __init__(self, spec, look):
        self.s, self.k = spec, look
        self.w, self.d = spec["size"]
        self.e, self.r = spec["wall"], spec["roof"]
        self.rng = Random(look.get("seed", 3))
        self.h = Model(spec["id"], spec["at"], Q(Y, spec["turn"]))
        self.water = []
        # Along the ridge the frame is turned, so that a gable always faces +Z.
        self.q = Q(Y, half) if spec["axis"] == "x" else Q()
        if spec["axis"] == "x":
            self.w, self.d = self.d, self.w

    def shade(self, x, y):
        # Walls are greyer near the street and under the eaves.
        return 0.8 + 0.2 * min(1, max(0, y) / 1.1)

    def walls(self, front, back, right, left, base=0.6, gable_front="step", gable_back=None, thick=0.2):
        h, w, d, e, r, k = self.h, self.w, self.d, self.e, self.r, self.k
        wall = k.get("wall", PLASTER)
        self.profile = mirrored(gable(gable_front, w, e, r))
        low = [(-w / 2, 0.0), (w / 2, 0.0)]
        plate(h, wall, low + self.profile, [o["line"] for o in front], d / 2 - thick, d / 2, k["colour"], rot=self.q, shade=self.shade)
        rear = mirrored(gable(gable_back or "plain", w, e, r, 0.3 if gable_back else 0))
        plate(h, wall, low + rear, [o["line"] for o in back], d / 2 - thick, d / 2, k["colour"], rot=self.q @ Q(Y, pi), shade=self.shade)
        for side, holes in ((1, right), (-1, left)):
            plate(
                h, wall, rect(0, 0, d - 0.1, e), [o["line"] for o in holes], w / 2 - thick, w / 2 - 0.004, k["colour"],
                rot=self.q @ Q(Y, side * half), shade=self.shade,
            )
        if gable_front != "plain":
            trim(h, STONE, self.profile, [(a, b + d / 2) for a, b in coping], k.get("coping", CREAM), False, rot=self.q)
        if gable_back and gable_back != "plain":
            trim(h, STONE, rear, [(a, b + d / 2) for a, b in coping], k.get("coping", CREAM), False, rot=self.q @ Q(Y, pi))
        self.fill(front, V((0, 0, d / 2)), self.q)
        self.fill(back, V((0, 0, -d / 2)), self.q @ Q(Y, pi))
        self.fill(right, V((w / 2, 0, 0)), self.q @ Q(Y, half))
        self.fill(left, V((-w / 2, 0, 0)), self.q @ Q(Y, -half))
        if base:
            self.plinth(base)

    def plinth(self, base):
        h, w, d = self.h, self.w, self.d
        r = self.rng
        for y0, y1, out in ((-base, 0.13, 0.055), (0.13, 0.27, 0.035)):
            for side, (long, off) in enumerate(((w, d / 2), (d, w / 2), (w, d / 2), (d, w / 2))):
                q = self.q @ Q(Y, side * half)
                x = -long / 2 - out
                while x < long / 2 + out - 0.02:
                    step = min(r.uniform(0.3, 0.52), long / 2 + out - x)
                    if long / 2 + out - x - step < 0.16:
                        step = long / 2 + out - x
                    c = x + step / 2
                    if not any(abs(c - a) < b + step / 2 and side == s for s, a, b in self.k.get("free", ())):
                        h.box(q @ V((c, (y0 + y1) / 2, off + out - 0.09)), (step - 0.008, y1 - y0 - 0.008, 0.18), scale(self.k.get("stone", 0xCFC8BC), r.uniform(0.86, 1.06)), STONE, 0.016, q)
                    x += step

    def fill(self, openings, at, q):
        for o in openings:
            at_ = (q.inverted() @ at)
            p = q @ V((0, 0, at_.z))
            args = dict(o.get("more", {}))
            if o["kind"] == "window":
                window(self.h, o["x"], o["y"], o["w"], o["h"], o["rise"], args.pop("frame", self.k.get("trim", CREAM)), p, q, r=self.rng, **args)
            elif o["kind"] == "door":
                door(self.h, o["x"], o["y"], o["w"], o["h"], args.pop("colour", 0x2C5A63), args.pop("frame", self.k.get("trim", CREAM)), p, q, rise=o["rise"], r=self.rng, **args)

    def roof(self, over=0.15, front=0.19, back=0.12, kind="scallop", pots=((0.3, -0.5),), hips=False):
        h, w, d, e, r, k = self.h, self.w, self.d, self.e, self.r, self.k
        tan = r / (w / 2)
        wide = w / 2 + over
        low, high = V((wide, e - over * tan + 0.02, 0)), V((0, e + r + 0.02, 0))
        up = high - low
        z0, z1 = -d / 2 - back, d / 2 - front
        for side in (1, -1):
            u = V((side * up.x, up.y, 0))
            corner = V((side * low.x, low.y, z1 if side > 0 else z0))
            tiles(h_turned(h, self.q), corner, -Z * side, u, z1 - z0, up.length, k["tiles"], kind, self.rng)
            # Rafter feet and a painted board under the first course.
            h.box(self.q @ V((side * (wide - 0.05), low.y - 0.005, (z0 + z1) / 2)), (0.05, 0.09, z1 - z0 - 0.02), k.get("eave", CREAM), PAINT, 0.006, self.q)
            for i in range(int((z1 - z0) / 0.34)):
                z = z0 + 0.17 + i * 0.34
                h.box(self.q @ V((side * (wide - over * 0.6), low.y - 0.035, z)), (over * 1.1, 0.055, 0.05), k.get("eave", CREAM), PAINT, 0.006, self.q)
            if k.get("gutter", True):
                a = self.q @ V((side * (wide + 0.035), low.y - 0.02, z1 + 0.02))
                b = self.q @ V((side * (wide + 0.035), low.y - 0.05, z0 - 0.02))
                line = gutter(h, a, b)
                self.water.append(("gutter", line))
                self.downpipe(side, wide, low.y - 0.06, z0 + 0.12)
        ridge(h, self.q @ V((0, e + r + 0.05, z0)), self.q @ V((0, e + r + 0.05, z1)), scale(k["tiles"][0], 0.9), self.rng)
        if back and not k.get("rear"):
            line = [(wide, low.y - 0.02), (0, e + r + 0.0), (-wide, low.y - 0.02)]
            trim(h, PAINT, line, [(-0.12, d / 2 + back - 0.03), (-0.12, d / 2 + back + 0.005), (-0.02, d / 2 + back + 0.012), (0.03, d / 2 + back + 0.0), (0.03, d / 2 + back - 0.05)], k.get("eave", CREAM), False, rot=self.q @ Q(Y, pi))
        for x, z in pots:
            self.chimney(x * w, z * d, tan)

    def downpipe(self, side, wide, y, z):
        h, w, q = self.h, self.w, self.q
        x0, x1 = side * (wide + 0.035), side * (w / 2 + 0.05)
        foot = self.k.get("foot", 0.12)
        path = [(x0, y, z), (x0, y - 0.1, z), (x1, y - 0.26, z), (x1, y - 0.36, z), (x1, foot + 0.12, z), (x1 + side * 0.05, foot + 0.03, z), (x1 + side * 0.13, foot, z)]
        h.tube([q @ V(p) for p in path], 0.034, white, COPPER, 8)
        for f in (0.2, 0.55, 0.88):
            h.pipe(q @ V((x1, foot + (y - foot) * f, z)), 0.038, 0.009, 0x9AA39A, COPPER, UP, 12, k=5)
        self.water.append(("pipe", [q @ V(p) for p in path]))

    def chimney(self, x, z, tan):
        h, q, r = self.h, self.q, self.rng
        y = self.e + self.r - abs(x) * tan
        top = self.e + self.r + 0.42
        h.box(q @ V((x, (y + top) / 2 - 0.1, z)), (0.34, top - y + 0.2, 0.46), white, BRICK, 0.012, q)
        h.box(q @ V((x, top + 0.02, z)), (0.42, 0.07, 0.54), PALE, STONE, 0.018, q)
        for dz in (-0.12, 0.12):
            t = r.uniform(0.2, 0.3)
            h.turn(TILE, q @ V((x, top + 0.05, z + dz)), [(0.075, 0), (0.07, 0.03), (0.058, t * 0.6), (0.064, t * 0.9), (0.075, t * 0.94), (0.075, t), (0.05, t), (0.05, t * 0.7)], 0xD98A62, UP, 14)

    def dormer(self, side, z, w=0.62, t=0.72, colour=None, box=None):
        """A small gabled window that breaks through one side of the roof."""
        h, k, q0 = self.h, self.k, self.q
        tan = self.r / (self.w / 2)
        foot = self.e + 0.16
        x = self.w / 2 - (foot - self.e) / tan + 0.02
        q = q0 @ Q(Y, side * half)
        # In the dormer's own frame it faces +Z.
        at = q0 @ V((0, 0, z))
        deep = (t + 0.4) / tan + 0.1
        face = arch(0, foot + 0.09, w - 0.2, t - 0.16, 0.1, 8)
        line = [(-w / 2, foot - 0.1), (w / 2, foot - 0.1), (w / 2, foot + t), (0, foot + t + w * 0.42), (-w / 2, foot + t)]
        plate(h, k.get("wall", PLASTER), line, [face], x - 0.12, x, colour or k["colour"], at, q)
        for s in (-1, 1):
            h.box(at + q @ V((s * (w / 2 - 0.03), foot + t / 2 - 0.05, x - deep / 2)), (0.05, t + 0.1, deep), scale(colour or k["colour"], 0.85), k.get("wall", PLASTER), 0.004, q)
        window(h, 0, foot + 0.09, w - 0.2, t - 0.16, 0.1, k.get("trim", CREAM), at + q @ V((0, 0, x)), q, bars=(2, 2), r=self.rng, plainly=True, deep=0.07)
        up = V((w / 2 + 0.09, -(w / 2 + 0.09) * 0.84, 0))
        for s in (-1, 1):
            a = V((s * (w / 2 + 0.09), foot + t + w * 0.42 - (w / 2 + 0.09) * 0.84 + 0.03, x + 0.08))
            slope = V((-s * up.x, -up.y, 0))
            start = a if s > 0 else a - Z * deep
            tiles(h_turned(h, q, at), start, -Z * s, slope, deep, slope.length, k["tiles"], "scallop", self.rng, row=0.15)
        ridge(h, at + q @ V((0, foot + t + w * 0.42 + 0.05, x - deep)), at + q @ V((0, foot + t + w * 0.42 + 0.05, x + 0.09)), scale(k["tiles"][0], 0.9), self.rng, 0.06)
        trim(h, PAINT, [(w / 2 + 0.09, foot + t - 0.045), (0, foot + t + w * 0.42 + 0.03), (-w / 2 - 0.09, foot + t - 0.045)], [(-0.07, x + 0.05), (-0.07, x + 0.085), (0.0, x + 0.09), (0.02, x + 0.07)], k.get("trim", CREAM), False, at, q)

    def bands(self, heights, colour=None, out=0.035, tall=0.075):
        for y in heights:
            self.h.box(self.q @ V((0, y, self.d / 2 + out / 2)), (self.w + 0.03, tall, out + 0.04), colour or self.k.get("coping", CREAM), STONE, 0.014, self.q)
            self.h.box(self.q @ V((0, y + tall * 0.7, self.d / 2 + out * 0.8)), (self.w + 0.07, tall * 0.35, out + 0.08), colour or self.k.get("coping", CREAM), STONE, 0.008, self.q)

    def quoins(self, top, colour=PALE):
        y, i = 0.29, 0
        while y < top - 0.1:
            for s in (-1, 1):
                a, b = (0.26, 0.15) if i % 2 else (0.15, 0.26)
                self.h.box(self.q @ V((s * (self.w / 2 - a / 2 + 0.012), y + 0.1, self.d / 2 - b / 2 + 0.018)), (a, 0.185, b), scale(colour, self.rng.uniform(0.92, 1.05)), STONE, 0.014, self.q)
            y += 0.2
            i += 1

    def steps(self, x, n=2, wide=0.8, side=0):
        q = self.q @ Q(Y, side * half)
        face = (self.d if side % 2 == 0 else self.w) / 2
        for i in range(n):
            self.h.box(q @ V((x, 0.1 * (n - i) - 0.05, face + 0.12 + 0.17 * i)), (wide + 0.1 * i, 0.1, 0.26), PALE, STONE, 0.02, q)

    def hoist(self, y):
        """The beam and pulley every tall house needs for its furniture."""
        h, q, z = self.h, self.q, self.d / 2
        h.box(q @ V((0, y, z + 0.2)), (0.085, 0.1, 0.56), 0x5B4030, WOOD, 0.012, q)
        h.pipe(q @ V((0, y - 0.13, z + 0.4)), 0.045, 0.014, INK, IRON, q @ Q(Y, half), 14, k=5)
        h.rod(q @ V((0, y - 0.05, z + 0.4)), q @ V((0, y - 0.1, z + 0.4)), 0.009, INK, IRON, n=6)
        h.tube([q @ V((0.0, y - 0.17, z + 0.4)), q @ V((0.004, y - 0.5, z + 0.4))], 0.009, 0xCDB68A, ROPE, 5)
        curl = [q @ V((0.03 * sin(t) , y - 0.55 - 0.035 * cos(t), z + 0.4)) for t in [0.3 * i for i in range(14)]]
        h.tube(curl, 0.009, INK, IRON, 5)

    def lamp(self, index, side="front"):
        """An iron arm from the wall to where the dark lamp hangs."""
        eye = V(dims["lampAt"][index])
        at = V(self.s["at"])
        turn = Q(Y, self.s["turn"])
        p = turn.inverted() @ (eye - at)
        p.y += 0.0
        q = {"front": Q(), "right": Q(Y, half), "left": Q(Y, -half), "back": Q(Y, pi)}[side]
        local = q.inverted() @ p
        w, d = self.s["size"]
        face = {"front": d, "back": d, "right": w, "left": w}[side] / 2
        reach = local.z - face
        bracket(self.h, (local.x, local.y + 0.095 - 0.34 * 0.72, face), reach + 0.07, 0.34, rot=q)

    def finish(self, thick=0.17):
        strip(self.h)
        self.h.finish()
        flow(self)
        settle(self.h, self.s["id"] + "Snow", self.s["at"], Q(Y, self.s["turn"]), thick)


class h_turned:
    """Lets a helper that knows no rotation draw into a turned frame."""

    def __init__(self, h, q, at=(0, 0, 0)):
        self.h, self.q, self.at = h, q, V(at)

    def part(self, m, vs, fs, *a, at=None, rot=None, **k):
        pts = [self.at + self.q @ ((rot @ V(p) if rot else V(p)) + V(at or (0, 0, 0))) for p in vs]
        self.h.part(m, pts, fs, *a, **k)


def hole(kind, x, y, w, t, rise=0.0, **more):
    return dict(kind=kind, x=x, y=y, w=w, h=t, rise=rise, line=arch(x, y, w, t, rise, 8), more=more)


def win(x, y, w=0.5, t=0.84, rise=0.0, **more):
    return hole("window", x, y, w, t, rise, **more)


def flow(house):
    """The rain on this house: a stream in every gutter and pipe."""
    if not house.water:
        return
    h = Model(house.s["id"] + "Stream", house.s["at"], Q(Y, house.s["turn"]))
    for kind, line in house.water:
        if kind == "gutter":
            stream(h, line, 0.105)
        else:
            a, b = line[-2], line[-1]
            way = (b - a).normalized()
            foot = b.y + 0.3 if house.s["id"] == "Gatehouse" else b.y
            fall = [b + V((way.x * 0.02 * i, -0.0011 * i * i - 0.004 * i, way.z * 0.02 * i)) for i in range(13)]
            stream(h, fall, [0.05 + 0.006 * i for i in range(13)], cup=0.5)
    h.finish()


def stream(h, line, wide, cup=0.0, lift=0.0, n=4):
    """A ribbon of water with its length in the second texture coordinate."""
    line = [V(p) for p in line]
    vs, fs, uv, run = [], [], [], 0
    k = n + 1
    for i, p in enumerate(line):
        d = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        s = d.cross(Y)
        s = s.normalized() if s.length > 1e-4 else X
        up = s.cross(d.normalized())
        w = wide if isinstance(wide, (int, float)) else wide[i]
        if i:
            run += (p - line[i - 1]).length
        for j in range(k):
            a = 2 * j / n - 1
            vs.append(p + s * a * w / 2 + up * (lift + cup * w * 0.5 * (1 - a * a)))
            uv.append((j / n, run))
        if i:
            for j in range(n):
                q = (i - 1) * k + j
                fs.append((q, q + 1, q + 1 + k, q + k))
    h.part("Stream", vs, fs, white, uv, smooth=True)


def raspberry(s):
    k = dict(colour=0xC92C5D, coping=CREAM, tiles=[0x5B7088, 0x677D95, 0x4F6279, 0x71879B], trim=0xFBF5E6, seed=4)
    o = House(s, k)
    w, d, e = o.w, o.d, o.e
    teal, bloom = 0x1F6E72, [0xFFFFFF, 0xFFD9E2, 0xF7B733]
    front = [
        hole("door", -0.78, 0.2, 0.62, 1.5, 0.2, colour=0x1F6E72),
        win(0.42, 0.55, 0.92, 0.92, 0.14, bars=(4, 3), box=bloom),
    ]
    for x in (-0.82, 0.0, 0.82):
        front.append(win(x, 1.98, 0.46, 0.92, 0.1, box=bloom if x else None))
        front.append(win(x, 3.36, 0.46, 0.8, 0.1, shut=teal if x == 0 else None))
    front += [win(-0.32, 4.72, 0.4, 0.62, 0.1), win(0.32, 4.72, 0.4, 0.62, 0.1), win(0, 5.74, 0.34, 0.42, 0.17, bars=(2, 2))]
    side = [win(-0.75, 0.75, 0.44, 0.7), win(0.75, 2.1, 0.46, 0.8, shut=teal), win(-0.6, 2.1, 0.46, 0.8, shut=teal), win(0.1, 3.4, 0.42, 0.66)]
    back = [win(0.6, 0.7, 0.5, 0.8), win(-0.6, 2.0, 0.5, 0.84), win(0.6, 2.0, 0.5, 0.84), win(0, 3.4, 0.5, 0.74), win(0, 4.9, 0.4, 0.5)]
    o.walls(front, back, side, [dict(p) for p in side], gable_front="step")
    o.bands([1.74, 3.16, 4.5])
    o.roof(pots=((0.24, -0.28),))
    o.dormer(1, -0.1)
    o.dormer(-1, 0.1)
    o.hoist(6.36)
    o.steps(-0.78, 2, 0.86)
    o.lamp(0)
    # A year in wrought iron, and a finial on the topmost step.
    for i, x in enumerate((-1.12, 1.12)):
        o.h.tube([(x, 3.0, d / 2 + 0.02), (x + 0.03, 3.08, d / 2 + 0.03), (x - 0.03, 3.2, d / 2 + 0.03), (x, 3.3, d / 2 + 0.02)], 0.014, INK, IRON, 5)
    o.h.turn(BRASS, (0, e + o.r + 0.4, d / 2 - 0.07), [(0.05, 0), (0.03, 0.05), (0.022, 0.12), (0.06, 0.17), (0.066, 0.21), (0.03, 0.27), (0.008, 0.38)], white, UP, 14)
    o.finish()


def cobalt(s):
    k = dict(colour=0x2450B4, coping=0xFFFFFF, tiles=[0xE06C35, 0xD65F2C, 0xEB8246, 0xC95427], trim=0xFFFFFF, seed=8, free=((0, 0.78, 0.5), (1, -0.9, 0.55), (1, 0.45, 0.55), (2, -0.78, 0.5)))
    o = House(s, k)
    w, d, e = o.w, o.d, o.e
    bloom = [0xE9365A, 0xFF7C8E, 0xFFFFFF]
    front = [
        dict(kind="none", line=arch(0.78, -0.02, 0.86, 1.72, 0.43, 14)),
        win(-0.82, 0.62, 0.5, 0.86, 0.1, box=bloom),
        hole("door", -0.12, 0.16, 0.56, 1.44, 0.0, colour=0xE8B23A),
    ]
    front[2]["x"] = -0.1
    front[2]["line"] = arch(-0.1, 0.16, 0.56, 1.44, 0.0)
    for y, t in ((2.12, 0.94), (3.6, 0.84)):
        for x in (-0.84, 0.84):
            front.append(win(x, y, 0.44, t, 0.0, shut=0xF7F2E4, swing=0.1) if y > 3 else win(x, y, 0.44, t, 0.0, box=bloom))
    front += [win(0, 3.6, 0.5, 0.84, 0.25), win(0, 5.14, 0.5, 0.74, 0.25, bars=(2, 2))]
    side = [
        dict(kind="none", line=arch(0.72, -0.02, 0.94, 1.6, 0.47, 12)),
        dict(kind="none", line=arch(-0.62, -0.02, 0.94, 1.6, 0.47, 12)),
        win(-0.7, 2.15, 0.46, 0.8), win(0.6, 2.15, 0.46, 0.8), win(0, 3.65, 0.44, 0.7),
    ]
    left = [win(0.5, 0.8, 0.46, 0.74), win(-0.6, 2.15, 0.46, 0.8, shut=0xF7F2E4), win(0.6, 2.15, 0.46, 0.8, shut=0xF7F2E4), win(0, 3.65, 0.44, 0.7)]
    back = [dict(kind="none", line=arch(-0.78, -0.02, 0.86, 1.72, 0.43, 14)), win(0.5, 0.7, 0.5, 0.8), win(-0.6, 2.1, 0.5, 0.84), win(0.6, 2.1, 0.5, 0.84), win(0, 3.6, 0.5, 0.74), win(0, 5.2, 0.4, 0.5)]
    o.walls(front, back, side, left, gable_front="bell")
    h = o.h
    # The arcade under the house, with a groined ceiling and a tiled floor.
    x0 = w / 2 - 1.02
    plate(h, PLASTER, rect(0, 0, d - 0.3, 1.86), [], 0, 0.04, 0xF1E8D4, at=(x0, 0, 0), rot=Q(Y, half))
    for j in range(8):
        a0, a1 = pi * j / 8, pi * (j + 1) / 8
        c = x0 + 0.51
        p = [(c + 0.49 * cos(a), 1.32 + 0.44 * sin(a)) for a in (a0, a1)]
        h.part(PLASTER, [(p[0][0], p[0][1], d / 2 - 0.15), (p[1][0], p[1][1], d / 2 - 0.15), (p[1][0], p[1][1], -d / 2 + 0.15), (p[0][0], p[0][1], -d / 2 + 0.15)], [(0, 1, 2, 3)], 0xF1E8D4, smooth=True)
    for i in range(4):
        for j in range(11):
            h.box((x0 + 0.14 + i * 0.255, -0.05, -d / 2 + 0.15 + j * 0.27), (0.25, 0.1, 0.265), 0xE9E0CE if (i + j) % 2 else 0x35507F, STONE, 0.005)
    for (x, z, turn) in ((0.78, d / 2, 0), (0.78, -d / 2, pi)):
        trim(h, STONE, arch(0 if turn else 0, 0, 0.86, 1.7, 0.43, 14)[1:] + [(-0.43, 0)], [(-0.01, -0.02), (-0.01, 0.03), (0.02, 0.045), (0.1, 0.045), (0.125, 0.03), (0.125, -0.005)], 0xFFFFFF, False, at=(x, 0, z), rot=Q(Y, turn))
    for z in (-0.72, 0.62):
        trim(h, STONE, arch(0, 0, 0.94, 1.58, 0.47, 12)[1:] + [(-0.47, 0)], [(-0.01, -0.02), (-0.01, 0.03), (0.02, 0.045), (0.09, 0.045), (0.11, 0.03), (0.11, -0.005)], 0xFFFFFF, False, at=(w / 2, 0, z), rot=Q(Y, half))
    o.bands([1.9, 3.42, 4.94], 0xFFFFFF)
    oriel(o, 0, 2.02, 0.78, 1.14, 0.32)
    o.roof(kind="pantile", pots=((-0.26, 0.05),))
    o.dormer(-1, -0.3)
    # Shell in the crown, urns on the shoulders.
    for i in range(9):
        a = pi * (i + 0.5) / 9
        h.ball((0.2 * cos(a), e + o.r - 0.06 + 0.2 * sin(a), d / 2 + 0.02), (0.13, 0.034, 0.03), 0xFFFFFF, STONE, Q(Z, a), 8, 5)
    for sgn in (-1, 1):
        h.turn(STONE, (sgn * (w / 2 - 0.1), e + 0.27, d / 2 - 0.07), [(0.07, 0), (0.045, 0.03), (0.035, 0.08), (0.095, 0.15), (0.1, 0.21), (0.06, 0.26), (0.03, 0.29), (0.034, 0.34), (0.006, 0.38)], 0xFFFFFF, UP, 14)
    o.steps(-0.1, 1, 0.7)
    o.lamp(1)
    o.finish()


def hanging(h, at, q, rows, colour, trim_=None, seed=0.0):
    """One piece of washing: a cloth with folds that open towards the hem."""
    n, m = 9, len(rows)
    top, low = rows[0][0], rows[-1][0]
    for side in (1, -1):
        vs, tones, fs = [], [], []
        for i, (y, x0, x1) in enumerate(rows):
            f = (top - y) / (top - low)
            for j in range(n):
                x = x0 + (x1 - x0) * j / (n - 1)
                z = (0.008 + 0.02 * f) * sin(x * 34 + seed) + 0.03 * f * sin(1.3 + seed) + side * 0.004
                vs.append((x, y, z))
                c = trim_ if trim_ and i >= m - 2 else colour
                tones.append(scale(c, 0.86 + 0.16 * cos(x * 34 + seed)))
                if i and j:
                    k = i * n + j
                    face = (k - n - 1, k - 1, k, k - n)
                    fs.append(face if side > 0 else face[::-1])
        h.part(CLOTH, vs, fs, colors=tones, uv=[(x * 5, y * 5) for x, y, z in vs], smooth=True, at=at, rot=q)


def shirt(h, p, q, colour, cuffs, size=1.0, long=0.34):
    k = size
    hanging(h, p, q, [(0, -0.09 * k, 0.09 * k), (-0.03 * k, -0.12 * k, 0.12 * k), (-0.1 * k, -0.12 * k, 0.12 * k), (-0.2 * k, -0.125 * k, 0.125 * k), (-long * k, -0.14 * k * (1 + (long - 0.34)), 0.14 * k * (1 + (long - 0.34)))], colour, cuffs if long > 0.4 else None, 0.4)
    for s in (-1, 1):
        sleeve = [(y * k, (s * x - w) * k, (s * x + w) * k) for y, x, w in ((-0.005, 0.1, 0.035), (-0.09, 0.15, 0.035), (-0.17, 0.17, 0.032), (-0.2, 0.172, 0.034))]
        hanging(h, p + Y * -0.012, q, sleeve, colour, cuffs, 1.0 + s)
    return 0.18 * k


def bloomers(h, p, q, colour, lace, size=1.0):
    k = size
    hanging(h, p, q, [(0, -0.1 * k, 0.1 * k), (-0.04 * k, -0.1 * k, 0.1 * k), (-0.09 * k, -0.105 * k, 0.105 * k)], colour, seed=2.0)
    for s in (-1, 1):
        leg = [(y * k, (s * x - w) * k, (s * x + w) * k) for y, x, w in ((-0.085, 0.055, 0.05), (-0.18, 0.062, 0.048), (-0.27, 0.066, 0.046), (-0.3, 0.066, 0.05))]
        hanging(h, p, q, leg, colour, lace, 2.0 + s)
    return 0.16 * k


def sock(h, p, q, colour, toe, size=1.0):
    foot = [(0, -0.026, 0.026), (-0.04, -0.026, 0.026), (-0.12, -0.024, 0.026), (-0.16, -0.024, 0.036), (-0.19, -0.018, 0.075), (-0.215, -0.004, 0.07)]
    hanging(h, p, q, [tuple(v * size for v in row) for row in foot], colour, toe, p.x * 20)
    return 0


def sheet(h, p, q, colour, hem, wide=0.74, long=0.8):
    hanging(h, p, q, [(-long * i / 7, -wide / 2, wide / 2) for i in range(8)], colour, hem, 0.7)
    return wide * 0.88


def washing(h, a, b, things, sag=0.34):
    """A line from wall to wall. Each thing knows its place along it."""
    a, b = V(a), V(b)
    d = b - a
    q = Q(Y, atan2(-d.z, d.x))

    def on(f):
        return a + d * f - Y * sag * f * (1 - f)

    h.tube([on(i / 28) for i in range(29)], 0.0085, 0xEFE3CC, ROPE, 6)
    for end in (a, b):
        h.pipe(end, 0.028, 0.008, INK, IRON, Q(Y, atan2(-d.z, d.x)) @ Q(Z, half), 12, k=5)
    for f, make, *how in things:
        spread = make(h, on(f), q, *how)
        for s in (-1, 1) if spread else (0,):
            h.box(on(f + s * spread / 2 / d.length) + Y * 0.004, (0.013, 0.05, 0.024), 0xD9A867, WOOD, 0.003, q)


def laundry():
    """Monday's washing hangs on lines whose ends are held by nothing."""
    at = {s["id"]: (V(s["at"]), Q(Y, s["turn"]), s) for s in dims["houses"]}

    def wall(name, x, y, z):
        p, q, _ = at[name]
        return p + q @ V((x, y, z))

    h = Model("Laundry")
    washing(
        h, wall("Cobalt", -1.32, 3.52, 0.72), wall("Raspberry", 1.38, 3.46, 0.62),
        [(0.24, shirt, 0xFFFFFF, 0xE9365A), (0.52, bloomers, 0xE9365A, 0xFFF3DC), (0.71, sock, 0xF2B22C, 0xFFFFFF), (0.8, sock, 0xF2B22C, 0xFFFFFF), (0.9, sock, 0x39A9A2, 0xFFFFFF)],
    )
    washing(
        h, wall("Cobalt", 1.32, 4.28, -0.2), wall("Marigold", -1.27, 4.3, 0.95),
        [
            (0.12, sock, 0xE9365A, 0xFFFFFF, 1.5), (0.17, sock, 0xE9365A, 0xFFFFFF, 1.5),
            (0.31, sheet, 0xFFFFFF, 0x7FA6E0), (0.485, shirt, 0x59B7A5, 0xFFF3DC, 1.35, 0.62), (0.62, bloomers, 0xFFFFFF, 0xF2A6B6, 1.4),
            (0.745, sheet, 0xF6C64A, 0xFFFFFF, 0.42, 0.5), (0.87, shirt, 0xF07B8E, 0xFFFFFF, 1.2),
        ],
        0.5,
    )
    h.finish()


def oriel(o, x, y, w, t, out):
    """A little glazed bay on carved corbels, under a copper hood."""
    h, z = o.h, o.d / 2
    white_ = o.k["trim"]
    h.box((x, y - 0.04, z + out / 2), (w + 0.1, 0.09, out + 0.08), white_, PAINT, 0.014)
    h.box((x, y + 0.13, z + out / 2 - 0.01), (w, 0.26, out), o.k["colour"], BOARD, 0.01)
    h.box((x, y + 0.14, z + out + 0.0), (w - 0.14, 0.17, 0.02), white_, PAINT, 0.012)
    window(h, x, y + 0.3, w - 0.1, t - 0.36, 0.0, white_, (0, 0, z + out), None, bars=(3, 3), plainly=True, deep=0.03, r=o.rng)
    for s in (-1, 1):
        window(h, 0, y + 0.3, out - 0.09, t - 0.36, 0.0, white_, (x + s * w / 2, 0, z + out / 2), Q(Y, s * half), bars=(2, 3), plainly=True, deep=0.03, r=o.rng)
        h.tube([(x + s * w * 0.36, y - 0.08, z + out - 0.03), (x + s * w * 0.36, y - 0.2, z + out * 0.8), (x + s * w * 0.36, y - 0.3, z + out * 0.3), (x + s * w * 0.36, y - 0.42, z + 0.02)], [0.05, 0.055, 0.045, 0.02], white_, PAINT, 8)
    h.box((x, y + t - 0.03, z + out / 2), (w + 0.14, 0.07, out + 0.12), white_, PAINT, 0.014)
    top = y + t
    n = 7
    vs = []
    for i in range(n):
        f = i / (n - 1)
        g = f**0.62
        vs += [(x - (w / 2 + 0.09) * (1 - 0.72 * f), top + 0.3 * g * f**0.4, z + (out + 0.08) * (1 - f)), (x + (w / 2 + 0.09) * (1 - 0.72 * f), top + 0.3 * g * f**0.4, z + (out + 0.08) * (1 - f))]
    fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]
    h.part(COPPER, vs, fs, white, smooth=True)
    for s in (0, 1):
        side = [vs[2 * i + s] for i in range(n)] + [(vs[2 * (n - 1) + s][0], top, z), ]
        h.part(COPPER, side + [(vs[s][0], top, z)], [tuple(range(len(side) + 1))[:: 1 if s else -1]], white)


def marigold(s):
    k = dict(colour=0xF2A21E, coping=0xFFFBEF, tiles=[0x8B3F55, 0x7B3449, 0x9B4B60, 0x6E2D42], trim=0xFFFBEF, seed=15)
    o = House(s, k)
    w, d, e = o.w, o.d, o.e
    leafy, bloom = 0x2F7B4B, [0xFFFFFF, 0xC63B7C, 0x8E4BC4]
    front = [hole("door", 0.0, 0.2, 0.66, 1.56, 0.33, colour=0xB02A3C), win(-0.84, 0.62, 0.42, 0.84, 0.0, box=bloom), win(0.84, 0.62, 0.42, 0.84, 0.0, box=bloom)]
    for y, t in ((2.14, 0.94), (3.62, 0.8)):
        for x in (-0.76, 0.0, 0.76):
            front.append(win(x, y, 0.4, t, 0.0, shut=leafy if x == 0 else None, box=bloom if x == 0 and y < 3 else None))
    front += [win(0, 5.1, 0.46, 0.8, 0.12, shut=leafy), hole("window", 0, 6.2, 0.3, 0.3, 0.149, bars=(2, 2))]
    front[-1]["line"] = arch(0, 6.2, 0.3, 0.3, 0.149, 8)
    side = [win(-0.7, 0.8, 0.44, 0.74), win(0.7, 0.8, 0.44, 0.74), win(0.7, 2.2, 0.44, 0.8, shut=leafy), win(-0.7, 2.2, 0.44, 0.8, shut=leafy), win(0.0, 3.6, 0.42, 0.66)]
    back = [win(-0.5, 0.7, 0.5, 0.8), win(0.5, 2.1, 0.5, 0.84), win(-0.5, 2.1, 0.5, 0.84), win(0, 3.6, 0.5, 0.74), win(0, 5.0, 0.4, 0.5)]
    o.walls(front, back, side, [dict(p) for p in side], gable_front="neck")
    o.bands([1.88, 3.4, 4.8])
    o.roof(pots=((-0.24, -0.25),))
    o.dormer(-1, 0.05)
    o.dormer(1, 0.05)
    o.quoins(4.72, 0xFFFBEF)
    top = e + o.r + 0.3
    h = o.h
    trim(h, STONE, [(0.72, top - 0.34), (0.02, top - 0.02), (-0.72, top - 0.34)][::1], [(-0.03, d / 2 + 0.02), (-0.03, d / 2 + 0.1), (0.03, d / 2 + 0.12), (0.06, d / 2 + 0.06), (0.06, d / 2 - 0.2)], 0xFFFBEF, False)
    h.ball((0, top + 0.1, d / 2 - 0.07), (0.085, 0.085, 0.085), white, BRASS, n=16, k=10)
    vane(h, V((0, top + 0.16, d / 2 - 0.07)))
    o.steps(0, 3, 0.92)
    rose(o, -w / 2 - 0.02, d / 2 + 0.03, 3.3)
    o.lamp(2)
    o.finish()


def vane(h, p, turn=0.7):
    """A ship under sail that shows the wind."""
    q = Q(Y, turn)
    h.rod(p, p + Y * 0.5, 0.01, INK, IRON, n=6)
    for a in (0, half):
        r = Q(Y, a)
        h.rod(p + Y * 0.18 - r @ X * 0.15, p + Y * 0.18 + r @ X * 0.15, 0.006, INK, IRON, n=5)
    hull = [(-0.17, 0), (0.15, 0), (0.2, 0.06), (0.05, 0.045), (-0.14, 0.05), (-0.19, 0.08)]
    plate(h, BRASS, hull, [], -0.006, 0.006, white, p + Y * 0.4, q)
    for x, t, w in ((-0.09, 0.17, 0.08), (0.02, 0.22, 0.1), (0.11, 0.14, 0.07)):
        plate(h, BRASS, [(x - 0.02, 0.06), (x + w * 0.8, 0.07), (x + w, 0.07 + t * 0.5), (x + w * 0.6, 0.06 + t), (x - 0.02, 0.06 + t)], [], -0.005, 0.005, white, p + Y * 0.4, q)


def rose(o, x, z, tall):
    """A climbing rose that keeps to one corner of the front."""
    h, r = o.h, Random(77)
    for b in range(3):
        path = []
        for i in range(16):
            f = i / 15
            path.append(V((x + 0.08 + 0.12 * b + 0.13 * sin(f * 7 + b * 2.1) + f * (0.1 + 0.22 * b), tall * (0.62 + 0.19 * b) * f + 0.05, z + 0.02)))
        h.tube(path, [0.022 * (1 - 0.6 * i / 15) for i in range(16)], 0x6B4B34, WOOD, 5)
        for i in range(74):
            f = r.random() ** 0.7
            p = path[int(f * 15)] + V((r.gauss(0, 0.1), r.gauss(0, 0.08), r.uniform(0.0, 0.06)))
            leaf(h, p, (r.uniform(-1, 1), r.uniform(-0.4, 0.8), r.uniform(0.3, 1)), r.uniform(0.07, 0.13), 0.034, r.choice([0x3B6F36, 0x4F8A3D, 0x2C5B33]))
        for i in range(17):
            f = r.random() ** 0.6
            p = path[int(f * 15)] + V((r.gauss(0, 0.1), r.gauss(0, 0.08), 0.07))
            blossom(h, p, r.uniform(0.035, 0.052), r.choice([0xF25C7F, 0xFF8FA6, 0xE23E66]), (r.uniform(-0.5, 0.5), 0.3, 1), r)


def pistachio(s):
    """The bakery. Its stepped gables are stairs for whoever dares."""
    k = dict(colour=0x9CC76B, coping=CREAM, tiles=[0xF0899A, 0xE67688, 0xF59DAA, 0xDA6579], trim=0xFFFDF2, seed=21, rear=True)
    o = House(s, k)
    w, d, e = o.w, o.d, o.e
    brown, bloom = 0x8A3E2C, [0xFF6F61, 0xFFFFFF, 0xF7B733]
    ends = [win(-0.42, 0.55, 0.44, 0.78, 0.1), win(0.42, 0.55, 0.44, 0.78, 0.1), win(0, 2.1, 0.42, 0.6, 0.12)]
    street = [win(-0.86, 0.5, 0.62, 0.9, 0.12, box=bloom, shut=brown, bars=(3, 3)), hole("door", 0.1, 0.16, 0.62, 1.42, 0.2, colour=brown), win(0.92, 0.6, 0.44, 0.78, 0.1, box=bloom)]
    yard = [win(-0.8, 0.6, 0.5, 0.78, 0.1), win(0.6, 0.6, 0.5, 0.78, 0.1)]
    # The frame is turned: its right side looks at the canal.
    o.walls(ends, [dict(p) for p in ends], yard, street, gable_front="step", gable_back="step")
    o.k["foot"] = 0.1
    o.roof(back=-0.19, pots=((0.0, 0.18),))
    o.dormer(-1, 0.32, box=bloom)
    o.dormer(-1, -0.52)
    o.steps(0.1, 2, 0.84, side=-1)
    h = o.h
    # A pretzel on an iron arm says what is sold here.
    p = V((0.95 * 1.0, 1.86, s["size"][1] / 2))
    h.rod(p, p + V((0, 0, 0.55)), 0.012, INK, IRON, n=6)
    pts = []
    for i in range(49):
        t = tau * i / 48
        pts.append(p + V((0.0 + 0.006 * sin(3 * t), -0.24 + 0.15 * sin(t) + 0.05 * sin(3 * t), 0.36 + 0.17 * sin(2 * t) * (0.8 + 0.2 * cos(t)))))
    h.tube(pts, 0.022, 0xD9A034, BRASS, 7)
    for z in (0.24, 0.48):
        h.rod(p + V((0, 0, z)), p + V((0, -0.08, z)), 0.005, INK, IRON, n=5)
    o.lamp(3, "left")
    o.finish(0.19)


def framing(o, side_, posts, rails, braces, colour=0x5A3A2B):
    """Oak framing let into the plaster of one side."""
    q = o.q @ Q(Y, side_ * half)
    off = (o.d if side_ % 2 == 0 else o.w) / 2
    for a, b, w in [((x, y0), (x, y1), 0.1) for x, y0, y1 in posts] + [((x0, y), (x1, y), 0.1) for x0, x1, y in rails] + [(p0, p1, 0.085) for p0, p1 in braces]:
        h = o.h
        pa, pb = V((*a, 0)), V((*b, 0))
        mid, d = (pa + pb) / 2, pb - pa
        turn = Q(Z, atan2(d.y, d.x))
        h.box(q @ (mid + Z * (off + 0.012)), (d.length, w, 0.05), scale(colour, o.rng.uniform(0.85, 1.12)), WOOD, 0.01, q @ turn)
        for p in (pa, pb):
            h.ball(q @ (p + d.normalized() * (0.05 if p is pa else -0.05) + Z * (off + 0.04)), (0.012, 0.012, 0.008), scale(colour, 0.7), WOOD, q, 6, 4)


def gatehouse(s):
    """White walls over a vaulted way from the pier to the old court."""
    k = dict(colour=0xF5F0E4, coping=0xE6DECD, tiles=[0xC9553D, 0xB84A35, 0xD6674D, 0xA83F2D], trim=0x2F63B8, seed=31, eave=0x5A3A2B, foot=0.0, free=((1, 0, 0.62), (3, 0, 0.62)), stone=0xC7BFB4)
    o = House(s, k)
    w, d, e, r = o.w, o.d, o.e, o.r
    bloom = [0xE9365A, 0xFF7C8E, 0xF7B733]
    gate = lambda: dict(kind="none", line=arch(0, -0.62, 1.06, 2.42, 0.53, 14))
    blue = 0x2F63B8
    ends = [win(-0.62, 0.7, 0.44, 0.74), win(0.62, 0.7, 0.44, 0.74), win(-0.62, 2.45, 0.44, 0.72, shut=blue), win(0.62, 2.45, 0.44, 0.72, shut=blue), win(0, 3.95, 0.46, 0.66, 0.1)]
    face = [gate(), win(-0.66, 2.42, 0.44, 0.76, 0.0, shut=blue, box=bloom), win(0.0, 2.42, 0.44, 0.76, 0.0, box=bloom), win(0.66, 2.42, 0.44, 0.76, 0.0, shut=blue, box=bloom)]
    o.walls(ends, [dict(p) for p in ends], face, [gate()] + [dict(p) for p in face[1:]], base=0, gable_front="plain")
    h = o.h
    W, D = s["size"]
    # Two arcaded piers stand in the water under the house.
    for sgn in (-1, 1):
        x = sgn * (W / 2 - 0.3)
        line = [(-D / 2, -2.3), (D / 2, -2.3), (D / 2, 0.02), (-D / 2, 0.02)]
        plate(h, STONE, line, [arch(z, -2.2, 0.9, 1.85, 0.45, 12) for z in (-0.72, 0.72)], -0.3, 0.3, 0xD8D0C4, (x, 0, 0), Q(Y, half))
        plate(h, PLASTER, rect(0, -0.62, D - 0.2, 2.5), [], 0, 0.03, 0xEDE6D8, (sgn * 0.55, 0, 0), Q(Y, -sgn * half))
    n = 10
    for j in range(n):
        a, b = pi * j / n, pi * (j + 1) / n
        p = [(0.545 * cos(t), 1.27 + 0.54 * sin(t)) for t in (a, b)]
        h.part(PLASTER, [(p[0][0], p[0][1], D / 2 - 0.1), (p[1][0], p[1][1], D / 2 - 0.1), (p[1][0], p[1][1], -D / 2 + 0.1), (p[0][0], p[0][1], -D / 2 + 0.1)], [(0, 1, 2, 3)], 0xEDE6D8, smooth=True)
    for z, turn in ((D / 2, 0), (-D / 2, pi)):
        ring = arch(0, -0.6, 1.06, 2.4, 0.53, 14)
        trim(h, STONE, ring[1:] + ring[:1], [(-0.01, -0.02), (-0.01, 0.03), (0.02, 0.05), (0.14, 0.05), (0.17, 0.03), (0.17, -0.005)], 0xD9CDB8, False, at=(0, 0, z), rot=Q(Y, turn))
        h.box(Q(Y, turn) @ V((0, 1.86, D / 2 + 0.05)), (0.2, 0.3, 0.12), 0xD9CDB8, STONE, 0.03, Q(Y, turn))
    # Steps climb through the gate, from the pier up to the court.
    for i in range(9):
        z = D / 2 + 1.0 - i * 0.52
        y = -0.6 + 1.14 * i / 8
        h.box((0.0, y - 0.09, z - 0.02), (1.04 if abs(z) < D / 2 else 1.5, 0.18, 0.56), scale(0xDED6C9, 0.95 + 0.05 * (i % 2)), STONE, 0.02)
    porch(h, D / 2 + 0.62, -0.6)
    # Half-timber above the gate.
    for side_ in (1, -1):
        posts = [(x, 1.98, 3.55) for x in (-1.12, -0.33, 0.33, 1.12)]
        rails = [(-1.15, 1.15, 1.98), (-1.15, 1.15, 3.5), (-1.12, -0.33, 2.3), (0.33, 1.12, 2.3)]
        braces = [((-1.1, 1.98), (-0.95, 2.3)), ((1.1, 1.98), (0.95, 2.3))]
        framing(o, side_, posts, rails, braces)
    for side_ in (0, 2):
        posts = [(-1.44, 1.98, 3.5), (0, 1.98, 5.2), (1.44, 1.98, 3.5)]
        rails = [(-1.46, 1.46, 1.98), (-1.46, 1.46, 3.6), (-0.7, 0.7, 4.5)] if o.d > 2.9 else [(-1.12, 1.12, 1.98), (-1.12, 1.12, 3.6), (-0.6, 0.6, 4.7)]
        w2 = o.w / 2
        posts = [(-w2 + 0.05, 1.98, 3.6), (0, 1.98, 3.6), (w2 - 0.05, 1.98, 3.6)]
        rails = [(-w2, w2, 1.98), (-w2, w2, 3.62)]
        framing(o, side_, posts, rails, [((-w2 + 0.08, 2.0), (-w2 + 0.5, 3.55)), ((w2 - 0.08, 2.0), (w2 - 0.5, 3.55)), ((-0.9, 3.66), (-0.05, 5.0)), ((0.9, 3.66), (0.05, 5.0))])
    o.roof(pots=((0.2, 0.3),), over=0.22, front=-0.16, back=0.16)
    o.finish()


def porch(h, z, y):
    """Two slim columns and a tiled pent before the gate."""
    for s in (-1, 1):
        h.turn(STONE, (s * 0.72, y - 1.6, z + 0.42), [(0.2, 0), (0.2, 1.5), (0.17, 1.55), (0.13, 1.62), (0.105, 1.7), (0.09, 2.4), (0.085, 3.0), (0.12, 3.06), (0.15, 3.14), (0.16, 3.2), (0.16, 3.26)], 0xE6DECD, UP, 18)
        h.beam((s * 0.72, y + 1.72, z + 0.52), (s * 0.72, y + 1.95, z - 0.62), 0.1, 0.12, 0x5A3A2B, WOOD, 0.01)
    h.beam((-0.92, y + 1.74, z + 0.42), (0.92, y + 1.74, z + 0.42), 0.12, 0.12, 0x5A3A2B, WOOD, 0.012)
    tiles(h, V((-0.98, y + 1.78, z + 0.62)), X, V((0, 0.5, -1.2)), 1.96, 1.3, [0xC9553D, 0xB84A35, 0xD6674D], "scallop", Random(9))


def townhall(s):
    """Lilac front, copper roof and a clock that nobody could read so far."""
    k = dict(colour=0xB9A3DC, coping=0xFFFAF0, tiles=[0x5DA58C, 0x6BB59B, 0x4E927B], trim=0xFFFAF0, seed=42, gutter=False)
    W, D = s["size"]
    o = House(dict(s, axis="z"), k)
    o.w, o.d = W, D
    h, e = o.h, o.e
    bloom = [0xF7B733, 0xFFFFFF, 0xFF6F61]
    front = [hole("door", 0, 0.24, 0.8, 1.7, 0.4, colour=0x3E6E58)]
    for x in (-1.12, 1.12):
        front.append(win(x, 0.7, 0.52, 0.94, 0.26, bars=(2, 3)))
    for x in (-1.12, -0.38, 0.38, 1.12):
        front.append(win(x, 2.32, 0.42, 1.02, 0.0, box=bloom))
        front.append(win(x, 3.86, 0.42, 0.72, 0.0))
    side = [win(x, y, 0.46, t) for x in (-0.65, 0.65) for y, t in ((0.75, 0.8), (2.34, 0.95), (3.86, 0.7))]
    low = rect(0, 0, W, e)
    plate(h, PLASTER, low, [p["line"] for p in front], D / 2 - 0.2, D / 2, k["colour"], shade=o.shade)
    plate(h, PLASTER, low, [p["line"] for p in front[1:]], D / 2 - 0.2, D / 2, k["colour"], rot=Q(Y, pi), shade=o.shade)
    for sgn in (1, -1):
        plate(h, PLASTER, rect(0, 0, D - 0.1, e), [p["line"] for p in side], W / 2 - 0.2, W / 2 - 0.004, k["colour"], rot=Q(Y, sgn * half), shade=o.shade)
        o.fill([dict(p) for p in side], V((sgn * W / 2, 0, 0)), Q(Y, sgn * half))
    o.fill(front, V((0, 0, D / 2)), Q())
    o.fill(front[1:], V((0, 0, -D / 2)), Q(Y, pi))
    o.plinth(0.9)
    # Pilasters with small capitals, and a full cornice.
    for x in (-W / 2 + 0.1, -0.75, 0.75, W / 2 - 0.1):
        h.box((x, e / 2 + 0.1, D / 2 + 0.02), (0.15, e - 0.5, 0.07), 0xFFFAF0, STONE, 0.014)
        h.box((x, e - 0.24, D / 2 + 0.035), (0.22, 0.1, 0.11), 0xFFFAF0, STONE, 0.02)
        h.box((x, 0.36, D / 2 + 0.035), (0.21, 0.13, 0.11), 0xFFFAF0, STONE, 0.02)
    for y, out, t in ((e - 0.12, 0.08, 0.1), (e - 0.02, 0.16, 0.08), (e + 0.05, 0.24, 0.07), (2.02, 0.06, 0.09)):
        h.box((0, y, 0), (W + out * 2, t, D + out * 2), 0xFFFAF0, STONE, 0.018)
    mansard(h, W, D, e, 1.35)
    turret(h, e + 1.28)
    o.steps(0, 3, 1.1)
    # A balcony over the door, for speeches.
    h.box((0, 2.16, D / 2 + 0.26), (1.24, 0.09, 0.56), 0xFFFAF0, STONE, 0.02)
    for x in (-0.46, 0.46):
        h.tube([(x, 2.12, D / 2 + 0.44), (x, 1.98, D / 2 + 0.3), (x, 1.9, D / 2 + 0.06)], [0.06, 0.06, 0.03], 0xFFFAF0, STONE, 8)
    for i in range(12):
        x = -0.58 + 1.16 * i / 11
        h.tube([(x, 2.2, D / 2 + 0.5), (x, 2.34, D / 2 + 0.55), (x, 2.5, D / 2 + 0.49), (x, 2.6, D / 2 + 0.5)], 0.008, INK, IRON, 4)
    h.beam((-0.62, 2.62, D / 2 + 0.5), (0.62, 2.62, D / 2 + 0.5), 0.03, 0.025, INK, IRON, 0.006)
    o.finish()


def mansard(h, W, D, e, tall):
    """A bell-shaped copper roof with standing seams."""
    prof = [(0.2, 0.1), (0.14, 0.16), (0.04, 0.34), (-0.05, 0.62), (-0.16, 0.92), (-0.34, 1.12), (-0.66, 1.26), (-0.95, 1.34)]
    rings = [(W / 2 + a, D / 2 + a, e + b * tall / 1.34) for a, b in prof]
    n = len(rings)
    for side in range(4):
        q = Q(Y, side * half)
        vs, fs = [], []
        for (rx, rz, y) in rings:
            a, b = (rx, rz) if side % 2 == 0 else (rz, rx)
            vs += [q @ V((-a, y, b)), q @ V((a, y, b))]
        fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]
        h.part(COPPER, vs, fs, white, smooth=True)
        long = W if side % 2 == 0 else D
        for i in range(int(long / 0.34) + 1):
            u = (i / int(long / 0.34) - 0.5) * 2
            pts = []
            for (rx, rz, y) in rings:
                a, b = (rx, rz) if side % 2 == 0 else (rz, rx)
                pts.append(q @ V((u * a, y + 0.006, b + 0.006)))
            h.tube(pts, 0.013, 0xE2EEE4, COPPER, 5)
    for sx in (-1, 1):
        for sz in (-1, 1):
            h.tube([V((sx * rx, y + 0.01, sz * rz)) for rx, rz, y in rings], 0.026, 0xE2EEE4, COPPER, 6)
    rx, rz, y = rings[-1]
    h.box((0, y - 0.02, 0), (2 * rx + 0.05, 0.06, 2 * rz + 0.05), white, COPPER, 0.015)


def turret(h, y):
    """Clock stage, open belfry and an onion of copper."""
    h.box((0, y + 0.42, 0), (0.86, 0.9, 0.86), 0xFFFAF0, PLASTER, 0.02)
    for side in range(4):
        q = Q(Y, side * half)
        c = V((0, y + 0.46, 0)) + q @ V((0, 0, 0.44))
        h.turn(PAINT, c, [(0.285, 0.0), (0.285, 0.012), (0.27, 0.0), (0.0, 0.0)], 0x26406F, q, 30)
        h.pipe(c + q @ V((0, 0, 0.012)), 0.285, 0.024, white, BRASS, q, 32, k=6)
        for i in range(12):
            a = tau * i / 12
            h.box(c + q @ V((0.225 * sin(a), 0.225 * cos(a), 0.016)), (0.016, 0.055 if i % 3 == 0 else 0.035, 0.012), white, BRASS, 0.003, q @ Q(Z, -a))
        for a, t, w in ((0.9, 0.13, 0.026), (-0.75, 0.2, 0.018)):
            h.box(c + q @ V((t / 2 * sin(a), t / 2 * cos(a), 0.024)), (w, t, 0.01), white, BRASS, 0.004, q @ Q(Z, -a))
    for a, t in ((0.92, 0.07), (1.0, 0.05), (1.06, 0.045)):
        y1 = y + 0.9 + (0.0 if a < 0.95 else 0.06 if a < 1.03 else 0.1)
        h.box((0, y1, 0), (a, t, a), 0xFFFAF0, STONE, 0.014)
    for i in range(8):
        a = tau * (i + 0.5) / 8
        p = V((0.36 * cos(a), y + 1.04, 0.36 * sin(a)))
        h.turn(STONE, p, [(0.05, 0), (0.05, 0.04), (0.034, 0.07), (0.03, 0.52), (0.05, 0.56), (0.05, 0.6)], 0xFFFAF0, UP, 10)
    # The bell in the open stage.
    h.turn(BRASS, (0, y + 1.22, 0), [(0.21, 0), (0.2, 0.03), (0.155, 0.12), (0.12, 0.25), (0.085, 0.31), (0.0, 0.33)], white, UP, 24)
    h.ball((0, y + 1.21, 0), (0.04, 0.05, 0.04), INK, IRON, n=10)
    h.turn(STONE, (0, y + 1.62, 0), [(0.46, 0), (0.5, 0.03), (0.5, 0.09), (0.42, 0.12)], 0xFFFAF0, UP, 24)
    onion = [(0.45, 0), (0.42, 0.04), (0.33, 0.11), (0.31, 0.18), (0.38, 0.3), (0.43, 0.43), (0.41, 0.56), (0.31, 0.7), (0.18, 0.82), (0.08, 0.94), (0.04, 1.08), (0.03, 1.2)]
    h.turn(COPPER, (0, y + 1.72, 0), onion, white, UP, 32)
    for i in range(12):
        a = tau * i / 12
        h.tube([V(((r + 0.004) * cos(a), y + 1.72 + z, (r + 0.004) * sin(a))) for r, z in onion[:-1]], 0.011, 0xE2EEE4, COPPER, 4)
    h.ball((0, y + 2.98, 0), (0.07, 0.07, 0.07), white, BRASS, n=16, k=10)
    vane(h, V((0, y + 3.03, 0)), 0.3)


def coral(s):
    """A timber-framed front the colour of coral, under a deep eave."""
    k = dict(colour=0xF27C66, coping=CREAM, tiles=[0x4F7F86, 0x5C8F95, 0x437077], trim=0xFFF6E8, seed=51, eave=0x4C3126)
    o = House(s, k)
    w, d, e, r = o.w, o.d, o.e, o.r
    bloom = [0xFFFFFF, 0xFFD23F]
    front = [hole("door", 0.6, 0.18, 0.6, 1.46, 0.0, colour=0x3D7F87), win(-0.45, 0.6, 0.7, 0.86, 0.0, bars=(3, 3), box=bloom)]
    for x in (-0.66, 0.0, 0.66):
        front.append(win(x, 1.98, 0.42, 0.8, 0.0, box=bloom if x == 0 else None))
        front.append(win(x, 3.32, 0.42, 0.72, 0.0))
    front.append(win(0, 4.72, 0.46, 0.62, 0.0, shut=0x3D7F87))
    side = [win(-0.5, 0.7, 0.42, 0.74), win(0.5, 2.0, 0.42, 0.74), win(-0.5, 2.0, 0.42, 0.74), win(0, 3.35, 0.4, 0.62)]
    back = [win(-0.5, 0.7, 0.46, 0.76), win(0.5, 2.0, 0.46, 0.8), win(-0.5, 2.0, 0.46, 0.8), win(0, 3.4, 0.44, 0.66)]
    o.walls(front, back, side, [dict(p) for p in side], gable_front="plain", base=0.9)
    oak = 0x4C3126
    a = w / 2
    framing(o, 0, [(x, 1.78, 4.3) for x in (-a + 0.05, -0.33, 0.33, a - 0.05)], [(-a, a, 1.78), (-a, a, 3.1), (-a, a, 4.34), (-0.62, 0.62, 5.1)], [((-a + 0.08, 1.82), (-0.95, 3.05)), ((a - 0.08, 1.82), (0.95, 3.05)), ((-0.95, 4.4), (-0.3, 5.5)), ((0.95, 4.4), (0.3, 5.5))], oak)
    o.roof(front=-0.26, over=0.2, pots=((0.25, -0.25),))
    line = [(a + 0.2, e - 0.2 * r / a), (0, e + r + 0.02), (-a - 0.2, e - 0.2 * r / a)]
    trim(o.h, WOOD, line, [(-0.15, d / 2 + 0.24), (-0.15, d / 2 + 0.29), (0.02, d / 2 + 0.29), (0.03, d / 2 + 0.24)], oak, False)
    o.steps(0.6, 2, 0.8)
    o.finish()


def mint(s):
    """The narrowest and tallest, in sea green, with a warehouse gable."""
    k = dict(colour=0x35AFA5, coping=0xFFFFFF, tiles=[0x7C4A86, 0x8B5796, 0x6D3E77], trim=0xFFFFFF, seed=63)
    o = House(s, k)
    w, d, e = o.w, o.d, o.e
    pink, bloom = 0xF08CA6, [0xFFFFFF, 0xF25C7F]
    front = [hole("door", -0.55, 0.18, 0.58, 1.5, 0.29, colour=0xE04E6D), win(0.4, 0.6, 0.62, 0.9, 0.1, bars=(3, 3), box=bloom)]
    for y in (2.1, 3.55):
        front += [win(-0.7, y, 0.36, 0.86, 0.1), win(0.7, y, 0.36, 0.86, 0.1), win(0, y, 0.5, 0.92, 0.25, shut=pink, bars=(2, 2))]
    front.append(win(0, 5.15, 0.5, 0.86, 0.25, shut=pink, bars=(2, 2)))
    side = [win(-0.5, 0.75, 0.42, 0.74), win(0.5, 2.15, 0.42, 0.74), win(-0.5, 2.15, 0.42, 0.74), win(0, 3.6, 0.4, 0.62)]
    back = [win(-0.5, 0.7, 0.46, 0.76), win(0.5, 2.1, 0.46, 0.8), win(-0.5, 2.1, 0.46, 0.8), win(0, 3.6, 0.44, 0.66), win(0, 5.2, 0.4, 0.5)]
    o.walls(front, back, side, [dict(p) for p in side], gable_front="spout", base=0.9)
    o.bands([1.86, 3.34, 4.86])
    o.roof(pots=((-0.22, -0.2),), kind="pantile")
    o.hoist(6.55)
    o.steps(-0.55, 2, 0.8)
    o.finish()


def sky(s):
    """The keeper's cottage, boarded like a boat, with a bench by the door."""
    k = dict(colour=0x7FB8E6, wall=BOARD, coping=0xFFFFFF, tiles=[0xE8A33A, 0xD8922D, 0xF1B451], trim=0xFFFFFF, seed=77)
    o = House(s, k)
    w, d, e, r = o.w, o.d, o.e, o.r
    bloom = [0xE9365A, 0xFFFFFF]
    front = [hole("door", 0.42, 0.18, 0.6, 1.46, 0.0, colour=0xE05A3C), win(-0.42, 0.6, 0.58, 0.8, 0.0, bars=(3, 3), box=bloom, shut=0xE05A3C), win(0, 2.62, 0.5, 0.66, 0.0, box=bloom)]
    side = [win(-0.45, 0.65, 0.46, 0.76), win(0.45, 0.65, 0.46, 0.76)]
    o.walls(front, [win(0, 0.7, 0.5, 0.76), win(0, 2.6, 0.44, 0.6)], side, [dict(p) for p in side], gable_front="plain")
    o.roof(front=-0.2, over=0.2, pots=((0.0, -0.3),))
    line = [(w / 2 + 0.2, e - 0.2 * r / (w / 2)), (0, e + r + 0.02), (-w / 2 - 0.2, e - 0.2 * r / (w / 2))]
    trim(o.h, PAINT, line, [(-0.14, d / 2 + 0.18), (-0.14, d / 2 + 0.23), (0.02, d / 2 + 0.23), (0.03, d / 2 + 0.18)], 0xFFFFFF, False)
    o.steps(0.42, 2, 0.8)
    h = o.h
    h.box((-0.45, 0.32, d / 2 + 0.24), (0.86, 0.04, 0.24), 0xE05A3C, PAINT, 0.008)
    for x in (-0.8, -0.1):
        h.box((x, 0.15, d / 2 + 0.24), (0.05, 0.3, 0.2), 0xE05A3C, PAINT, 0.008)
    o.finish()


makers = dict(Raspberry=raspberry, Cobalt=cobalt, Marigold=marigold, Pistachio=pistachio, Gatehouse=gatehouse, Townhall=townhall, Coral=coral, Mint=mint, Sky=sky)


def build():
    laundry()
    for s in dims["houses"]:
        makers[s["id"]](s)
