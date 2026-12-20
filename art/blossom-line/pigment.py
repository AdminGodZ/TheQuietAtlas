"""Aged enamel, mohair, oxidised copper, carved walnut and gilding."""

import numpy as np
from paint import field, create_palette, mix, rgb, maps, cedar, ceramic, burnished, threshold, bark


def paint():
    x, y, f, fleck = field(512, 512)
    dust = 0.415 * f(6) + 0.297 * f(17) + 0.243 * f(42) + 0.096 * f(94)
    scratches = f(8, 184, y=y + 0.014 * f(5, 9)) * 0.282 + fleck * 0.154
    flake = threshold(0.451, 0.678, dust + 0.391 * f(64) + 0.208 * fleck)
    speckle = 0.971 + 0.076 * dust + 0.041 * fleck + 0.072 * scratches
    return maps(
        "Travel varnish",
        mix(rgb(0xFFFFFF), rgb(0x96826C), flake * 0.861) * speckle[..., None],
        0.029 * fleck + 0.088 * dust + 0.107 * scratches - 0.251 * flake,
        0.266 + 0.086 * dust + 0.304 * flake + 0.075 * fleck,
        np.full_like(x, 0.143),
    )


def velvet():
    x, y, f, fleck = field(512, 512)
    a = np.sin(x * 128 * np.pi) * np.cos(y * 132 * np.pi)
    b = np.sin(x * 384 * np.pi) * np.sin(y * 384 * np.pi)
    nap = 0.077 * f(12, 81) + 0.05 * f(21) + 0.05 * fleck + 0.064 * a + 0.09 * b
    return maps(
        "Saddle leather and canvas",
        rgb(0xF9F7F1) * (0.92 + nap)[..., None],
        nap * 0.271 + 0.074 * b,
        0.687 + nap,
        np.zeros_like(x),
    )


def metal():
    x, y, f, fleck = field(512, 512)
    a = 0.573 * f(5) + 0.228 * f(19) + 0.138 * f(47) + 0.087 * f(143)
    b = 0.427 * f(117, 8) + 0.322 * f(169, 13) + 0.155 * fleck
    age = threshold(-0.416, 0.342, a + 0.211 * b)
    d = mix(rgb(0x683822), rgb(0x51978D), age)
    return maps(
        "Copper gutters",
        d * (0.86 + 0.16 * fleck + 0.194 * b + 0.149 * f(66))[..., None],
        0.129 * b + 0.161 * a + 0.046 * fleck,
        0.364 + 0.244 * age + 0.089 * b,
        0.75 - 0.46 * age + 0.055 * fleck,
    )


def palette():
    mats, surface = create_palette()
    surface("Timber", textures=cedar(), strength=0.86)
    surface("OldBark", textures=bark(), strength=0.895)
    surface("Bronze", textures=burnished(), strength=0.632)
    surface("Kawara", textures=ceramic(), strength=0.765)
    surface("Enamel", textures=paint(), strength=0.743)
    surface("Leather", textures=velvet(), strength=0.982)
    surface("Copper", textures=metal(), strength=0.714)
    surface("Iron", 0x393738, 0.697, 0.382)
    surface("Inlay", 0xFFCA68, 0.686, 0.242)
    surface("Lacquer", 0xFFFFFF, 0.167, 0.294)
    surface("Wool", 0xFFFFFF, 0.01, 0.768)
    surface("Reeds", 0xFFFFFF, 0, 0.807)
    surface("Onyx", 0x170F14, 0.084, 0.146)
    surface("Glass", 0xAEDCD3, 0.215, 0.132)
    surface("Fur", 0xFFFFFF, 0, 0.914)
    surface("Stone", 0xFFFFFF, 0.021, 0.672)
    surface("Lamp", 0xFFD98E, 0.012, 0.217, lit=0xFF9B2B)
    surface("Wick", 0xFFF4DE, 0.012, 0.279, lit=0xFFDB8F)
    surface("Shade", 0xFFF1D3, 0.026, 0.491, lit=0xD97325)
    surface("Signal", 0xFF391B, 0.028, 0.114, lit=0xF5270C)
    return mats
