"""Surfaces of the glasshouse: flaking iron paint, old gold, limestone and earth."""

import numpy as np
from paint import field, image, maps, mix, rgb, threshold


def castiron():
    """Many coats of ivory paint. Under the flakes are a wine-red primer and rust."""
    x, y, f, dot = field(1024, 1024)
    broad = 0.5 * f(3) + 0.3 * f(7) + 0.2 * f(17)
    fine = 0.5 * f(41) + 0.3 * f(97) + 0.2 * f(211)
    edge = 0.62 * broad + 0.5 * fine + 0.12 * dot
    primer = threshold(0.4, 0.43, edge)
    rust = threshold(0.47, 0.54, edge + 0.05 * f(151))
    run = threshold(0.12, 0.5, 0.6 * f(61, 5) + 0.42 * broad)
    tone = mix(rgb(0xFFF9EF), rgb(0xF1E3D8), 0.5 + 0.9 * broad)
    tone = mix(tone, rgb(0xC99C84), 0.2 * run)
    tone = mix(tone, rgb(0x9C5748), primer * 0.92)
    tone = mix(tone, mix(rgb(0x6E3326), rgb(0xB9683C), 0.5 + fine), rust)
    grain = 0.985 + 0.03 * dot + 0.05 * fine
    return maps(
        "Glasshouse iron",
        tone * grain[..., None],
        -0.26 * primer - 0.1 * rust * (1 + fine) + 0.05 * broad + 0.02 * dot + 0.03 * f(121),
        0.4 + 0.12 * fine + 0.2 * primer + 0.24 * rust,
        0.05 + 0.15 * rust,
    )


def limestone():
    x, y, f, dot = field(1024, 1024)
    broad = 0.5 * f(4) + 0.3 * f(9) + 0.2 * f(23)
    fine = 0.5 * f(57) + 0.3 * f(131) + 0.2 * dot
    pit = threshold(0.32, 0.46, 0.7 * fine + 0.3 * f(83))
    drip = threshold(0.05, 0.5, 0.55 * f(37, 4) + 0.5 * broad)
    lichen = threshold(0.27, 0.36, 0.55 * f(19) + 0.4 * f(47) + 0.2 * fine)
    tone = mix(rgb(0xF1E2D2), rgb(0xCDB6A8), 0.5 + 1.1 * broad)
    tone = mix(tone, rgb(0x84695F), 0.5 * drip)
    tone = mix(tone, mix(rgb(0xC9B27C), rgb(0xD9D3CB), 0.5 + f(11)), 0.8 * lichen)
    return maps(
        "Glasshouse limestone",
        tone * (0.97 + 0.09 * fine - 0.3 * pit)[..., None],
        0.12 * broad + 0.1 * fine - 0.24 * pit + 0.07 * lichen,
        0.78 + 0.1 * fine - 0.1 * drip,
        np.zeros_like(x),
    )


def earth():
    x, y, f, dot = field(512, 512)
    big = 0.6 * f(5) + 0.4 * f(13)
    crumb = 0.5 * f(37) + 0.3 * f(79) + 0.24 * dot
    moss = threshold(0.02, 0.4, 0.6 * f(9) + 0.4 * f(29) + 0.2 * crumb)
    tone = mix(rgb(0x2C1C24), rgb(0x553A3A), 0.5 + 0.7 * big + 0.4 * crumb)
    tone = mix(tone, mix(rgb(0x6A6456), rgb(0x9C9A84), 0.5 + crumb), 0.7 * moss)
    return maps("Garden earth", tone * (0.9 + 0.3 * crumb)[..., None], 0.4 * crumb + 0.2 * big + 0.12 * moss, 0.9 + 0.05 * dot, np.zeros_like(x))


def extras(surface):
    surface("Castiron", textures=castiron(), strength=0.8)
    surface("Limestone", textures=limestone(), strength=0.9)
    surface("Earth", textures=earth(), strength=1.0)
    surface("Gilding", 0xE9B55E, 0.86, 0.3)
    surface("Rust", 0xFFFFFF, 0.22, 0.82)


def painted():
    """Boards that were painted often and have been rubbed bare at the edges."""
    x, y, f, dot = field(512, 512)
    grain = 0.55 * f(3, 61) + 0.3 * f(7, 131) + 0.15 * dot
    broad = 0.6 * f(4) + 0.4 * f(11)
    bare = threshold(0.2, 0.34, 0.6 * broad + 0.5 * grain + 0.12 * f(67))
    tone = mix(rgb(0xFFFFFF), rgb(0xE3DDD6), 0.5 + 0.9 * broad)
    tone = mix(tone, mix(rgb(0xA98370), rgb(0xD6B294), 0.5 + grain), bare * 0.8)
    return maps(
        "Bench paint",
        tone * (0.95 + 0.14 * grain)[..., None],
        0.2 * grain - 0.12 * bare,
        0.6 + 0.2 * bare + 0.08 * grain,
        np.zeros_like(x),
    )


def terracotta():
    x, y, f, dot = field(512, 512)
    broad = 0.6 * f(3) + 0.4 * f(9)
    salt = threshold(0.1, 0.4, 0.6 * f(6, 13) + 0.4 * f(31))
    tone = mix(rgb(0xD98C6E), rgb(0xB9624C), 0.5 + broad)
    tone = mix(tone, rgb(0xEAD3C6), 0.6 * salt)
    return maps("Old clay", tone * (0.96 + 0.08 * dot)[..., None], 0.1 * f(40) + 0.06 * dot + 0.05 * salt, 0.85 - 0.05 * salt, np.zeros_like(x))
