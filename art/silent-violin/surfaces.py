"""Paint for the violin: flamed maple, ebony, wound strings and the odd jewel."""

import numpy as np
from paint import cedar, field, maps, mix, rgb, threshold


def maple():
    """Curly maple. The fibres run along the picture and rise and fall in waves.
    Which wave leans which way is kept in the last map, for the game to light."""
    x, y, f, dot = field(1024, 512)
    lean = 0.021 * f(3, 4) + 0.012 * f(7, 9)
    at = x + lean + 0.03 * (y - 0.5) ** 2
    wave = np.zeros_like(x)
    total = 0
    for k, a in ((13, 0.5), (19, 0.62), (27, 0.44), (41, 0.22)):
        wave += a * np.sin(2 * np.pi * (k * at + 0.55 * f(4, 3)))
        total += a
    wave = wave / total * (0.75 + 0.5 * f(5, 3))
    flame = np.clip(0.5 + 1.05 * wave, 0, 1)
    fibre = 0.5 * f(26, 240) + 0.32 * f(60, 250) + 0.2 * dot
    pore = threshold(0.36, 0.72, f(90, 256) * 0.7 + 0.34 * dot)
    tone = 0.9 + 0.075 * fibre - 0.17 * pore + 0.05 * f(4, 6)
    return maps(
        "Flamed maple",
        rgb(0xFFFAF2) * tone[..., None],
        0.05 * fibre - 0.085 * pore + 0.02 * wave,
        0.47 + 0.07 * fibre + 0.12 * pore,
        flame,
    )


def pale():
    """Wood that has never been varnished, with the flecks of a quartered cut."""
    x, y, f, dot = field(512, 512)
    fibre = 0.5 * f(12, 150) + 0.3 * f(30, 220) + 0.2 * dot
    fleck = threshold(0.42, 0.75, 0.75 * f(34, 90) + 0.3 * f(60, 200))
    return maps(
        "Pale wood",
        rgb(0xFFF8EC) * (0.92 + 0.07 * fibre - 0.075 * fleck + 0.04 * f(5))[..., None],
        0.12 * fibre - 0.07 * fleck,
        0.56 + 0.1 * fibre - 0.08 * fleck,
        np.zeros_like(x),
    )


def ebony():
    x, y, f, dot = field(1024, 512)
    slow = 0.6 * f(4, 14) + 0.3 * f(9, 40)
    fibre = 0.5 * f(20, 220) + 0.3 * f(48, 256) + 0.18 * dot
    pore = threshold(0.42, 0.74, f(56, 200) * 0.74 + 0.3 * dot)
    colour = mix(rgb(0x2B2421), rgb(0x5A463A), 0.32 + 0.5 * slow + 0.2 * fibre)
    return maps(
        "Ebony",
        colour * (0.95 + 0.12 * fibre - 0.3 * pore)[..., None],
        0.05 * fibre - 0.1 * pore,
        0.27 + 0.09 * fibre + 0.22 * pore + 0.08 * slow,
        np.zeros_like(x),
    )


def winding():
    """Flat silver ribbon, laid round a core of gut."""
    x, y, f, dot = field(256, 64)
    turn = (x * 8 + 0.12 * (y - 0.5)) % 1
    ridge = np.clip(np.sin(np.pi * turn), 0, 1) ** 0.6
    dull = 0.5 + 0.5 * f(6, 4)
    return maps(
        "Silver winding",
        mix(rgb(0x9A9486), rgb(0xFBF7EC), 0.2 + 0.8 * ridge) * (0.9 + 0.14 * dull)[..., None],
        0.55 * ridge,
        0.3 + 0.16 * dull + 0.2 * (1 - ridge),
        0.86 - 0.1 * dull,
    )


def urushi():
    """The crab's shell, painted like the lid of a lacquer box: black over red,
    five gold lines that run like a swell, plovers resting on them, and a moon of
    mother of pearl. The hand of the big claw lies in the strip above it."""
    import crab

    n = 1024
    u, v, f, dot = field(n, n)
    x, z = (u - 0.5) * crab.SHEET, (v - 0.34) * crab.SHEET
    fine = f(90) * 0.5 + f(170) * 0.35 + dot * 0.2
    far = np.hypot(x, z)
    edge = crab.rim(np.arctan2(x, z).ravel()).reshape(n, n) - far
    px = crab.SHEET / n

    def line(d, w):
        return np.clip(0.5 + (w / 2 - np.abs(d)) / px, 0, 1)

    def blob(cx, cz, a, b, turn=0.0):
        dx, dz = x - cx, z - cz
        s, t = dx * np.cos(turn) + dz * np.sin(turn), dz * np.cos(turn) - dx * np.sin(turn)
        r = np.hypot(s / a, t / b)
        return np.clip(0.5 + (1 - r) * min(a, b) / px, 0, 1)

    black, red, gold, pearl = (rgb(c) for c in (0x170B0D, 0x7E2214, 0xE3AB45, 0xD9EFE6))
    # Red shows through the black where the lid has been touched most.
    rubbed = threshold(0.5, 1.1, threshold(0.05, 0.0, edge) + 0.75 * f(9) * threshold(0.12, 0.0, edge) + 0.18 * fine)
    colour = mix(np.broadcast_to(black, (n, n, 3)), red, rubbed * 0.85)
    leaf = np.zeros((n, n), np.float32)
    # Gold dust, sprinkled densely in two corners and thinning out.
    dust = np.exp(-(((x - 0.33) / 0.2) ** 2) - ((z - 0.2) / 0.12) ** 2) + 0.8 * np.exp(-(((x + 0.26) / 0.2) ** 2) - ((z + 0.17) / 0.1) ** 2)
    leaf = np.maximum(leaf, 0.85 * threshold(1.02, 1.2, dust * 0.75 + 0.62 * dot + 0.35 * f(200)))
    leaf = np.maximum(leaf, line(edge - 0.028, 0.0062) * (edge > 0))
    leaf = np.maximum(leaf, 0.9 * line(edge - 0.039, 0.0022))
    swell = 0.058 * np.sin(7.6 * x + 0.7) + 0.022 * np.sin(15.1 * x + 1.9) + 0.09 * x - 0.015
    inside = threshold(0.045, 0.075, edge)
    for k in range(5):
        spread = 0.0235 * (1 + 0.5 * np.sin(5.2 * x - 0.4) ** 2)
        d = (z - swell - (k - 2) * spread) / np.sqrt(1 + (0.44 * np.cos(7.6 * x + 0.7)) ** 2)
        leaf = np.maximum(leaf, inside * line(d, 0.0046) * (0.82 + 0.3 * fine))
    birds = np.zeros((n, n), np.float32)
    for cx, k, s, way in ((-0.245, 1.0, 1.0, 1), (0.065, -1.0, 0.86, 1), (0.27, 1.5, 0.94, -1)):
        at = 0.058 * np.sin(7.6 * cx + 0.7) + 0.022 * np.sin(15.1 * cx + 1.9) + 0.09 * cx - 0.015
        cz = at + k * 0.0235 * (1 + 0.5 * np.sin(5.2 * cx - 0.4) ** 2) + 0.008 * s
        for ox, oz, a, b, t in ((0, 0, 0.034, 0.021, 0.25), (0.03, 0.013, 0.0145, 0.013, 0), (-0.018, 0.03, 0.034, 0.0105, 2.05),
                                (0.008, 0.032, 0.03, 0.009, 1.45), (-0.04, -0.008, 0.02, 0.006, 0.35), (0.047, 0.013, 0.009, 0.0028, -0.1)):
            birds = np.maximum(birds, blob(cx + way * ox * s, cz + oz * s, a * s, b * s, way * t))
        birds *= 1 - 0.95 * blob(cx + way * 0.033 * s, cz + 0.016 * s, 0.0028, 0.0028)
    leaf = np.maximum(leaf, birds)
    moon = blob(0.235, 0.165, 0.062, 0.062)
    halo = line(np.hypot(x - 0.235, z - 0.165) - 0.0655, 0.005)
    # The strip for the hand. Cinnabar, darker below, with a wave thrown over it.
    hx, hy = (u - 0.5) * crab.SHEET + 0.46, (v - 0.845) * crab.SHEET
    hand = v > 0.684
    cinnabar = mix(np.broadcast_to(rgb(0x6E1710), (n, n, 3)), rgb(0xB93A1E), threshold(-0.15, 0.1, hy + 0.05 * f(8)) * (0.86 + 0.16 * f(20, 20)))
    crest = np.zeros((n, n), np.float32)
    for k in range(4):
        ridge_ = -0.075 + 0.026 * k + 0.03 * np.sin(15 * hx + 0.6 * k) + 0.012 * np.sin(33 * hx + k)
        crest = np.maximum(crest, line(hy - ridge_, 0.005 - 0.0006 * k))
    for cx, cy, r in ((0.12, 0.05, 0.007), (0.155, 0.075, 0.0045), (0.2, 0.062, 0.0085), (0.25, 0.088, 0.005), (0.3, 0.05, 0.0065), (0.335, 0.078, 0.004)):
        crest = np.maximum(crest, np.clip(0.5 + (r - np.hypot(hx - cx, hy - cy)) / px, 0, 1))
    crest *= threshold(0.045, 0.08, hx)
    quiet = hand & (u < 0.05)
    colour = np.where(hand[..., None], cinnabar, colour)
    colour = np.where(quiet[..., None], black * 1.35, colour)
    leaf = np.where(hand, np.where(quiet, 0, crest), np.maximum(leaf, halo))
    moon = np.where(hand, 0, moon)
    colour = mix(colour, gold * (0.88 + 0.16 * fine)[..., None], leaf)
    sheen = 0.5 + 0.5 * np.sin(38 * x + 21 * z + 3 * f(7))
    shell_ = pearl * (0.82 + 0.2 * f(30))[..., None] * (1 + np.stack((0.1 * sheen, 0.04 * (1 - sheen), 0.1 * (1 - sheen)), axis=-1))
    colour = mix(colour, shell_, moon)
    return maps(
        "Urushi",
        colour,
        1.1 * leaf + 0.5 * moon + 0.03 * f(40),
        np.clip(0.2 + 0.05 * f(12) + 0.12 * leaf + 0.03 * fine - 0.04 * moon, 0.05, 1),
        0.92 * leaf + 0.15 * moon,
    )


def extras(surface):
    surface("Spruce", 0xFFFFFF, 0, 0.5)
    surface("Maple", textures=maple(), strength=0.5)
    surface("Ebony", textures=ebony(), strength=0.45)
    surface("Winding", textures=winding(), strength=0.9)
    surface("Urushi", textures=urushi(), strength=0.4)
    surface("Chitin", 0xFFFFFF, 0, 0.27)
    surface("Cornea", 0xFFFFFF, 0, 0.1)
    surface("Glint", 0xFFFFFF, 0, 0.2, lit=0xFFF3E0)
    surface("Pale", textures=pale(), strength=0.4)
    surface("Rosin", 0xFFFFFF, 0, 0.16)
    surface("Velvet", 0xFFFFFF, 0, 0.9)
    surface("Leaf", 0xFFFFFF, 0, 0.72)
    surface("Reed", 0xFFFFFF, 0, 0.72)
    surface("Petal", 0xFFFFFF, 0, 0.7)
    surface("Moss", 0xFFFFFF, 0, 0.95)
    surface("Feather", 0xFFFFFF, 0, 0.8)
    surface("Drift", textures=cedar(), strength=0.9)
    surface("Inset", 0xFFFFFF, 0, 0.42)
    surface("Nacre", 0xFFFFFF, 0.1, 0.16)
    surface("Gilt", 0xFFFFFF, 0.86, 0.26)
    surface("Gut", 0xFFFFFF, 0, 0.62)
    surface("Lamp", 0xFFE3AE, 0, 0.4, lit=0xFFB45A)
    surface("Shell", 0xFFFFFF, 0.02, 0.34)
    surface("Shore", 0xFFFFFF, 0, 0.95)
