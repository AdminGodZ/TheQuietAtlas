"""Surfaces of the village: old brick, limewash, painted boards, glazed clay."""

import numpy as np
from paint import field, image, maps, mix, rgb, threshold


def brick():
    """Six stretchers by sixteen courses in Flemish bond, 1.28 metres square."""
    n = 1024
    x, y, f, dot = field(n, n)
    rng = np.random.default_rng(71)
    row = np.floor(y * 16).astype(int)
    v = y * 16 - row
    unit = np.where(row % 2 == 0, 0.0, 0.5)
    u = (x * 4 + unit * 0.5 + 0.006 * f(9, 20)) % 4
    pair = np.floor(u).astype(int)
    w = u - pair
    head = w > 0.667
    a = np.where(head, (w - 0.667) / 0.333, w / 0.667)
    wide = np.where(head, 0.107, 0.213)
    # Distance to the joint in metres.
    edge = np.minimum(np.minimum(a, 1 - a) * wide, np.minimum(v, 1 - v) * 0.08)
    edge = edge + 0.0016 * f(60, 90) + 0.0011 * dot
    body = threshold(0.0035, 0.0085, edge)
    which = pair * 2 + head + row * 8
    lots = rng.random(16 * 8 + 8)
    tone = lots[which]
    hue = rng.random(16 * 8 + 8)[which]
    colour = mix(rgb(0xC98270), rgb(0xE0A58D), tone)
    colour = mix(colour, rgb(0xA9606A), threshold(0.72, 0.8, hue))
    colour = mix(colour, rgb(0x7E4C55), threshold(0.9, 0.94, hue))
    colour = mix(colour, rgb(0xEBC3A8), threshold(0.13, 0.08, hue))
    grain = 0.5 * f(40, 70) + 0.3 * f(120) + 0.3 * dot
    colour = colour * (0.96 + 0.13 * grain)[..., None]
    lime = threshold(0.2, 0.62, f(5) * 0.6 + f(21) * 0.35 + 0.2 * f(70))
    colour = mix(colour, rgb(0xE9DDD6), 0.3 * lime)
    mortar = rgb(0xDCD0C6) * (0.86 + 0.12 * f(90) + 0.12 * dot)[..., None]
    colour = mix(mortar, colour, body)
    high = body * (0.75 + 0.35 * (tone - 0.5)) + 0.16 * grain * body + 0.05 * dot
    return maps("Old brick", colour, high * 1.5, 0.78 + 0.1 * grain - 0.12 * body, np.zeros_like(x))


def plaster():
    """Limewash over lime plaster. Neutral, so that the house gives the colour."""
    x, y, f, dot = field(512, 512)
    trowel = f(7, 11) * 0.5 + f(17, 29) * 0.3 + f(48, 60) * 0.2
    wash = f(4, 9) * 0.5 + f(23, 6) * 0.3 + f(90, 24) * 0.2
    crack = np.exp(-260 * (f(6, 7, y=y + 0.05 * trowel) + 0.1 * f(41)) ** 2)
    tone = 0.955 + 0.045 * wash + 0.02 * dot - 0.05 * crack * threshold(0.1, 0.4, f(3))
    return maps("Limewash", rgb(0xFFFFFF) * tone[..., None], 0.32 * trowel + 0.06 * dot - 0.1 * crack, 0.8 + 0.06 * wash, np.zeros_like(x))


def boards():
    """Eight lapped boards, painted often."""
    x, y, f, dot = field(512, 512)
    k = np.floor(y * 8)
    v = y * 8 - k
    grain = f(5, 160, y=y + 0.004 * f(9, 12)) * 0.6 + f(12, 255) * 0.3 + 0.1 * dot
    tone = 0.93 + 0.05 * grain + 0.05 * np.random.default_rng(4).random(9)[k.astype(int)]
    lap = threshold(0.0, 0.07, v)
    tone = tone * (0.62 + 0.38 * lap)
    chip = threshold(0.52, 0.66, f(30, 90) * 0.6 + f(8, 14) * 0.5 + 0.1 * dot)
    colour = mix(rgb(0xFFFFFF), rgb(0xC9BCAA), chip) * tone[..., None]
    return maps("Lapped boards", colour, 0.9 * (1 - v) * lap + 0.12 * grain - 0.3 * chip, 0.56 + 0.2 * chip + 0.05 * grain, np.zeros_like(x))


def carved():
    """Close-grained limewood with the marks of the gouge."""
    x, y, f, dot = field(512, 512)
    flow = y + 0.02 * f(4, 6) + 0.006 * f(13, 18)
    ring = np.sin(2 * np.pi * (flow * 21 + 0.8 * f(3, 5)))
    fibre = f(6, 200, y=flow) * 0.5 + f(20, 255, y=flow) * 0.4
    tone = 0.86 + 0.07 * ring + 0.1 * fibre + 0.03 * dot
    cut = f(26, 60) * 0.5 + f(60, 110) * 0.3
    return maps("Carved limewood", rgb(0xFFF4E4) * tone[..., None], 0.18 * ring + 0.25 * fibre + 0.3 * cut, 0.6 + 0.12 * fibre, np.zeros_like(x))


def ashlar():
    """Pale dressed stone, tooled across."""
    x, y, f, dot = field(512, 512)
    tooth = np.sin(2 * np.pi * (x * 46 + 0.5 * f(5) + y * 6)) * (0.4 + 0.6 * threshold(-0.3, 0.4, f(6)))
    cloud = 0.5 * f(5) + 0.3 * f(16) + 0.2 * f(50)
    pit = threshold(0.46, 0.6, 0.6 * f(100) + 0.5 * dot)
    tone = 0.92 + 0.07 * cloud + 0.03 * dot - 0.16 * pit
    return maps("Dressed stone", rgb(0xFFFEFA) * tone[..., None], 0.13 * tooth + 0.2 * cloud + 0.08 * dot - 0.4 * pit, 0.78 + 0.08 * cloud, np.zeros_like(x))


def cloth():
    x, y, f, dot = field(256, 256)
    weft = np.sin(x * np.pi * 128) * np.sin(y * np.pi * 128)
    tone = 0.93 + 0.05 * weft + 0.05 * f(7) + 0.03 * dot
    return maps("Broadcloth", rgb(0xFFFFFF) * tone[..., None], 0.35 * weft + 0.1 * f(30), 0.86 + 0.05 * weft, np.zeros_like(x))


def bare(name):
    """A stand-in, so that the texture coordinates survive the packing."""
    return tuple(image(f"{name} {k}", np.full((8, 8, 3), 1.0 if k != "slope" else (0.5, 0.5, 1.0), dtype=np.float32), k != "pigment") for k in ("pigment", "slope", "finish"))


def extras(surface):
    surface("Plaster", textures=plaster(), strength=0.7)
    surface("Boards", textures=boards(), strength=0.8)
    surface("Brick", textures=brick(), strength=1.0)
    surface("Carved", textures=carved(), strength=0.7)
    surface("Ashlar", textures=ashlar(), strength=0.7)
    surface("Cloth", textures=cloth(), strength=0.6)
    surface("Tile", 0xFFFFFF, 0.0, 0.42)
    surface("Paint", 0xFFFFFF, 0.0, 0.46)
    surface("Brass", 0xE8B457, 0.9, 0.26)
    surface("Wrought", 0xFFFFFF, 0.5, 0.52)
    surface("Verdigris", 0x74B7A0, 0.25, 0.55)
    surface("Leaf", 0xFFFFFF, 0.0, 0.72)
    surface("Petal", 0xFFFFFF, 0.0, 0.66)
    surface("Rope", 0xFFFFFF, 0.0, 0.92)
    surface("Rock", 0xFFFFFF, 0.0, 0.7)
    surface("Snow", 0xFFFFFF, 0.0, 0.8)
    surface("Ice", 0xDDF0FF, 0.0, 0.1)
    surface("Lens", 0xDFF2FF, 0.0, 0.06)
    surface("Hull", 0xFFFFFF, 0.0, 1.0)
    surface("Glow", 0xFFFFFF, 0.0, 0.4, lit=0xFFB65A)
    surface("Hide", 0xFFFFFF, 0.0, 0.5)
    held = bare("Blank")
    surface("Pane", textures=held)
    surface("Stream", textures=held)
    surface("Canal", textures=held)
