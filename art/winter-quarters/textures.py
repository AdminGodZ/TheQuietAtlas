"""Seamless pigments, relief, metal and roughness maps."""

import numpy as np
from paint import rgb, mix, threshold, field, maps, create_palette, cedar, burnished


def glacier():
    x, y, f, t = field(1024, 1024)
    broad = 0.54 * f(5, 7) + 0.27 * f(11, 15) + 0.19 * f(23) + 0.064 * f(73)
    cuts = f(6, 73, y=y + 0.063 * broad)
    grit = 0.23 * f(81) + 0.134 * f(156) + 0.083 * f(309) + 0.109 * t
    crack = threshold(0.27, 0.581, 0.46 * cuts + 0.32 * grit + 0.27 * f(224, 4))
    rain = threshold(0.13, 0.814, 0.56 * f(69, 4) + 0.42 * f(19, 5) + 0.177 * grit)
    patch = broad + 0.177 * cuts + 0.244 * f(29) + 0.52 * grit + 0.143 * rain
    bare = threshold(0.241, 0.379, patch)
    rim = threshold(0.139, 0.337, patch)
    dark = threshold(0.353, 0.673, patch)
    sunk = threshold(0.354, 0.625, 0.782 * f(126) + grit + 0.284 * t)
    base = mix(rgb(0x1B383F), rgb(0x6A9287), 0.481 + 0.714 * broad + 0.45 * grit)
    patina = mix(rgb(0x4A3025), rgb(0xBD7141), 0.52 + 0.249 * f(31) + 0.746 * grit)
    base = mix(base, rgb(0x99AC88), rim * 0.58)
    base = mix(base, patina, bare)
    base = mix(base, rgb(0x233132), dark)
    pigment = (
        base
        * (0.961 + 0.139 * cuts + 0.127 * t - 0.168 * rain - 0.476 * sunk - 0.392 * crack)[..., None]
    )
    depth = 0.069 * t - 0.27 * sunk - 0.29 * crack + 0.057 * cuts - 0.314 * bare + 0.174 * grit
    rough = 0.361 + 0.213 * rim + 0.15 * rain + 0.188 * grit + 0.128 * sunk
    metallic = 0.434 + 0.297 * bare - 0.189 * rain - 0.202 * sunk + 0.216 * grit
    return maps("Glacier enamel", pigment, depth, rough, metallic)


def drift():
    x, y, f, t = field(512, 512)
    q = 0.53 * f(5) + 0.307 * f(9) + 0.167 * f(32) + 0.077 * f(89)
    frost = 0.137 * f(143) + 0.13 * t + 0.079 * f(224)
    snow = mix(rgb(0xB8CFE0), rgb(0xFFFAFA), 0.667 + 0.427 * q + 0.783 * frost)
    return maps(
        "Wind packed ice", snow, 0.344 * q + 0.882 * frost, 0.741 + frost * 0.622, np.zeros_like(x)
    )


def palette():
    colors, surface = create_palette()
    surface("Hull", textures=glacier(), strength=0.841)
    surface("Powder", textures=drift(), strength=0.57)
    surface("Timber", textures=cedar(), strength=0.833)
    surface("Bronze", textures=burnished(), strength=0.813)
    surface("Iron", 0x383F4B, 0.745, 0.368)
    surface("Inlay", 0xEEB568, 0.61, 0.237)
    surface("Crystal", 0x9DD5ED, 0.16, 0.178)
    surface("Lacquer", 0xFFFFFF, 0.116, 0.49)
    surface("Reeds", 0xFFFFFF, 0.012, 0.832)
    surface("Wool", 0xFFFFFF, 0, 0.812)
    surface("Opal", 0xF7C178, 0.02, 0.251, lit=0xFF8E2A)
    surface("Coal", 0x0B0D16, 0.16, 0.152)
    surface("Glimmer", 0xBACEE5, 0.021, 0.162, lit=0xFAE8C9)
    surface("Iris", 0xFFFFFF, 0.06, 0.34)
    surface("Feathers", 0xFFFFFF, 0, 0.83)
    return colors
