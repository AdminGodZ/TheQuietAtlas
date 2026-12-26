"""Cottages, slotted trees, the small light on the green, and the tabs that hold it all."""

from math import cos, pi, sin, tau
from random import Random
import numpy as np
from card import Card
from book import at, star
from land import sea
from town import Row, _ball
import studio
from draw import (
    arc, blush, brick, cream, disc, dot, fill, hatch, haze, indigo, inside, line, moss, mustard, night, rect,
    red, rose, rounded, scallops, slate, spline, stock, tinted,
)


def cottage(name, w, tone, roof, seed):
    s = studio.dims["sheds"][name]
    front, back = Card(name + "Front"), Card(name + "Back")
    h, up = s["front"], s["back"]
    row = Row(seed)
    row.house(-w / 2, w, h, "flat", 0, tone, seed)
    row.relief.clear()
    row.door(-0.13, 0.26, 0.52, indigo if roof == red else red)
    row.window(-w / 2 + 0.1, 0.24, 0.18, 0.24, False, moss if roof == red else None, box=red)
    row.window(w / 2 - 0.28, 0.24, 0.18, 0.24, False, moss if roof == red else None, box=red)
    row.put(front, rect(-w / 2, 0, w, h), t=0.035)
    # Hollyhocks in front of the wall.
    r = Random(seed)
    for x in (-w / 2 + 0.02, w / 2 - 0.36, w / 2 + 0.0):
        stalk = [(x, 0), (x + 0.015, 0.2), (x, 0.42)]
        front.tube([(a, b, 0.05) for a, b in stalk], 0.01, moss, n=5)
        for k in range(5):
            front.sheet(disc(x + 0.03 * (-1) ** k, 0.12 + 0.075 * k, 0.042 - 0.004 * k, 9), z=0.066 + 0.002 * k, t=0.01, tone=[red, rose, stock, mustard][(k + seed) % 4], bevel=0.002)
    gable = [(-w / 2, 0), (w / 2, 0), (w / 2, up)] + [(w * 0.3, up), (w * 0.3, up + 0.34), (w * 0.14, up + 0.34), (w * 0.14, up)] + [(-w / 2, up)]
    back.sheet(gable, z=0, t=0.035, wash=[tinted(gable, cream, seed)], key=[line(gable, 0.018, indigo, 1, True), hatch(rect(w * 0.14, up, w * 0.16, 0.34), 0.0, 0.055, 0.01, brick, 0.9, 2)])
    back.sheet(rect(w * 0.11, up + 0.3, w * 0.22, 0.05), z=0.02, t=0.075, tone=stock)
    top = Card(name + "Roof")
    length = h + s["deep"] - up
    q = rect(-w / 2 - 0.07, -0.08, w + 0.14, length + 0.08)
    tiles, lines = scallops(-w / 2 - 0.08, -0.08, w + 0.16, length + 0.08, 0.14, night, 0.011, 0.8, [brick, rose] if roof == red else [night, slate], seed)
    top.sheet(q, z=0.03, t=0.032, wash=[fill(q, roof), inside(q, tiles)], key=[inside(q, lines), line(q, 0.02, indigo, 1, True)])


def crown(k):
    """Half a tree top with a scalloped edge, as seen from the side."""
    n = 11
    out = []
    for i in range(n):
        a = -0.42 * pi + 1.84 * pi * i / n
        b = -0.42 * pi + 1.84 * pi * (i + 1) / n
        c = (a + b) / 2
        out += arc(0.47 * cos(c), 0.98 + 0.47 * sin(c) * 1.06, 0.15, c - 1.25, c + 1.25, 5)
    return out


def tree(i, tone, dark, fruit):
    c = Card("Tree%d" % i)
    r = Random(40 + i)
    slope = [(-0.07, 0), (0.07, 0), (0.05, 0.62), (-0.05, 0.62)]
    q = [(x, y) for x, y in crown(i)]
    outline = [(-0.07, 0), (0.07, 0), (0.05, 0.55)] + [p for p in q if True] + [(-0.05, 0.55)]
    # The two discs are the same sheet, turned into each other.
    for k in range(2):
        wash, key = [fill(outline, tone), fill(slope, "#a8703f")], [line(outline, 0.02, indigo, 1, True)]
        for _ in range(46):
            a, b = r.uniform(0, tau), 0.52 * r.random() ** 0.5
            x, y = b * cos(a), 0.98 + b * sin(a)
            key.append(line(arc(x, y, 0.055, pi * 1.1, pi * 1.9, 5), 0.012, dark, 0.8))
            if r.random() < 0.35:
                wash.append(dot(x, y, 0.1, dark, 0.3))
        for _ in range(9):
            a, b = r.uniform(0, tau), 0.46 * r.random() ** 0.5
            key.append(dot(b * cos(a), 0.98 + b * sin(a), 0.036, fruit))
            key.append(dot(b * cos(a) - 0.012, 0.99 + b * sin(a), 0.01, stock))
        key.append(hatch([(0.1, 0.4), (0.7, 0.4), (0.7, 1.5), (0.28, 1.5)], 1.0, 0.05, 0.009, night, 0.35, i))
        place = None if k == 0 else ((0, 0, 1, 0), (0, 1, 0, 0), (-1, 0, 0, 0), (0, 0, 0, 1))
        c.sheet(outline, z=0.014, t=0.028, wash=[inside(outline, wash)], key=[inside(outline, key[1:]), key[0]], back=tone, place=place)


def flame(card, x=0, y=0, k=1.0):
    """Three sheets, one inside the other. The innermost is the thinnest."""
    shape = [(0, 0), (0.17, 0.05), (0.235, 0.2), (0.17, 0.36), (0.1, 0.45), (0.075, 0.62), (-0.03, 0.47), (-0.07, 0.37), (-0.16, 0.44), (-0.2, 0.27), (-0.215, 0.16), (-0.15, 0.04)]
    for s, z, tone in ((1.0, 0, "#f0643c"), (0.72, 0.045, "#ffb13d"), (0.42, 0.085, "#fff0b8")):
        for f in (1, -1) if s < 1 else (1,):
            q = [(x + a * s * k, y + 0.03 * k + b * s * k) for a, b in spline(shape, 5, True)]
            card.sheet(q, z=f * z * k + (0.006 if f > 0 else 0.0), t=0.012, tone=tone, mat="Fire", bevel=0.002)


def beacon():
    c = Card("Beacon")
    post = [(-0.16, 0), (0.16, 0), (0.1, 0.1), (0.075, 0.52), (0.2, 0.62), (0.24, 0.72), (-0.24, 0.72), (-0.2, 0.62), (-0.075, 0.52), (-0.1, 0.1)]
    c.sheet(post, z=0.02, t=0.04, wash=[fill(post, indigo)], key=[line(post, 0.018, night, 1, True), line([(-0.18, 0.62), (0.18, 0.62)], 0.02, mustard), line([(-0.09, 0.12), (0.09, 0.12)], 0.016, mustard)])
    c.sheet(star(0, 0.35, 0.05, 4, 0.4), z=0.03, t=0.01, mat="Foil", bevel=0.003)
    cage = [(-0.24, 0.7), (0.24, 0.7), (0.24, 0.76), (-0.24, 0.76)]
    c.sheet(cage, z=0.045, t=0.09, mat="Foil", bevel=0.008)
    for x in (-0.2, 0.2):
        c.tube([(x, 0.74, 0), (x * 1.35, 1.0, 0), (x * 1.15, 1.26, 0)], 0.013, mat="Foil", n=7)
        c.solid(*_ball(x * 1.15, 1.27, 0, 0.024), mat="Foil")
    f = Card("Flame")
    flame(f, 0, 0, 0.92)


def tabs():
    """Glued feet, slits and the pull tab, all lying on the pages."""
    left, right = Card("TabsLeft"), Card("TabsRight")
    wide = dict(RockBack=3.4, RockMid=3.0, RockFront=2.2, HullBack=2.6, HullFront=2.6, Quay=3.4, Beacon=0.34, SailA=0.8, SailB=0.8, SailC=0.7, BoatA=0.8, BoatB=0.7, Crane=0.3)
    r = Random(6)
    for name, item in studio.dims["flags"].items():
        if name not in wide:
            continue
        x, z = item["at"]
        c = right if x > 0 else left
        w = wide[name]
        n = max(1, round(w / 1.15))
        for k in range(n):
            a = x - w / 2 + w * (k + 0.5) / n
            t = min(0.36, w / n * 0.36)
            d = 0.17
            y = -z
            foot = [(a - t, y - 0.005), (a - t * 0.82, y - d), (a + t * 0.82, y - d), (a + t, y - 0.005)]
            low = float(sea(np.array([[a]]), np.array([[y - d]]), x > 0)[0, 0]) < 0
            c.sheet(foot, z=-0.055 if low else 0.022, t=0.016, wash=[fill(foot, stock)], key=[line([(a - t, y - 0.02), (a + t, y - 0.02)], 0.01, slate, 0.8, dash=[0.04, 0.03]), line(foot, 0.01, slate, 0.6, True)], place=at(0), bevel=0.004)
    # The little ships run in slits, with a hem of card around each.
    for name, (near, far) in studio.dims["sliders"].items():
        x, z = studio.dims["flags"][name]["at"]
        slit = rounded(rect(x - 0.022, -z - far - 0.08, 0.044, far - near + 0.16), 0.021, 4)
        hem = rounded(rect(x - 0.06, -z - far - 0.12, 0.12, far - near + 0.24), 0.05, 4)
        right.sheet(hem, z=-0.063, t=0.01, wash=[fill(hem, stock)], key=[line(hem, 0.01, slate, 0.7, True)], place=at(0), bevel=0.002)
        right.sheet(slit, z=-0.06, t=0.004, tone="#31496f", place=at(0), bevel=0.001)
    # The tab that works the crane sticks out of the front edge. Its strip runs
    # back under two bridges to the foot of the stand.
    x, z = studio.dims["flags"]["Crane"]["at"]
    e = studio.dims["book"]["deep"] / 2
    pull = Card("Pull")
    strip = [(x - 0.075, -e + 0.2), (x + 0.075, -e + 0.2), (x + 0.075, -z - 0.05), (x - 0.075, -z - 0.05)]
    pull.sheet(strip, z=0.02, t=0.014, wash=[fill(strip, cream)], key=[line(strip, 0.012, slate, 0.9, True), line([(x, -e + 0.3), (x, -z - 0.2)], 0.012, red, 0.9, dash=[0.05, 0.05])], place=at(0), bevel=0.003)
    q = rounded([(x - 0.27, -e + 0.32), (x - 0.27, -e - 0.3), (x + 0.27, -e - 0.3), (x + 0.27, -e + 0.32)], 0.12, 5)
    arrow = [(x - 0.035, -e + 0.05), (x + 0.035, -e + 0.05), (x + 0.035, -e - 0.08), (x + 0.12, -e - 0.08), (x, -e - 0.22), (x - 0.12, -e - 0.08), (x - 0.035, -e - 0.08)]
    pull.sheet(q, z=0.034, t=0.024, wash=[fill(q, mustard)], key=[line(q, 0.016, indigo, 1, True), fill(arrow, indigo)], place=at(0))
    for y in (-e + 0.62, -z - 0.62):
        bridge = rounded(rect(x - 0.3, y - 0.05, 0.6, 0.12), 0.02)
        right.sheet(bridge, z=0.05, t=0.016, wash=[fill(bridge, stock)], key=[line([(x + s * 0.11, y - 0.05), (x + s * 0.11, y + 0.07)], 0.009, slate, 0.8, dash=[0.03, 0.02]) for s in (-1, 1)] + [line(bridge, 0.009, slate, 0.6, True)], place=at(0), bevel=0.004)
    # A tab to take hold of the page, with the way it turns printed on it.
    wide_ = studio.dims["book"]["wide"]
    y = studio.dims["handle"]
    grip = rounded([(wide_ - 0.42, -y - 0.42), (wide_ + 0.5, -y - 0.34), (wide_ + 0.5, -y + 0.34), (wide_ - 0.42, -y + 0.42)], 0.16, 6)
    turn = arc(wide_ + 0.1, -y - 0.12, 0.22, 0.12 * pi, 0.86 * pi, 14)
    end = turn[-1]
    head = [(end[0] - 0.13, end[1] + 0.03), (end[0] + 0.11, end[1] + 0.05), (end[0] - 0.035, end[1] - 0.15)]
    right.sheet(grip, z=0.034, t=0.03, wash=[fill(grip, red)], key=[line(grip, 0.018, brick, 1, True), line(turn, 0.055, stock), fill(head, stock)] + [line([(wide_ - 0.3, -y + 0.3 - 0.075 * k), (wide_ - 0.24, -y + 0.3 - 0.075 * k)], 0.016, stock) for k in range(9)], place=at(0))


def build():
    cottage("CottageA", 1.22, blush, red, 5)
    cottage("CottageB", 1.16, haze, slate, 6)
    tree(0, "#8ccbb0", moss, red)
    tree(1, "#5faa8c", "#2d6a59", mustard)
    tree(2, "#a8d8c3", moss, rose)
    tree(3, "#8ccbb0", moss, mustard)
    beacon()
    tabs()
