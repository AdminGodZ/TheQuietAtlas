"""Names for what things are made of. The browser finishes all of them."""

from paint import create_palette

SURFACES = [
    # name, colour, metal, roughness
    ("Planter", 0xFFFFFF, 0, 0.5),
    ("Bed", 0xFFFFFF, 0, 0.95),
    ("Snow", 0xFFFFFF, 0, 0.8),
    ("Bark", 0xFFFFFF, 0, 0.9),
    ("Leaf", 0xFFFFFF, 0, 0.7),
    ("Rock", 0xFFFFFF, 0, 0.8),
    ("Granite", 0xFFFFFF, 0, 0.85),
    ("Alabaster", 0xFFFFFF, 0, 0.4),
    ("Brass", 0xFFFFFF, 0.8, 0.3),
    ("Nacre", 0xFFFFFF, 0.1, 0.2),
    ("Crystal", 0xFFFFFF, 0, 0.1),
    ("Geode", 0xFFFFFF, 0, 0.5),
    ("Water", 0xFFFFFF, 0, 0.08),
    ("Skin", 0xFFFFFF, 0, 0.75),
    ("Scale", 0xFFFFFF, 0.15, 0.42),
    ("Cloth", 0xFFFFFF, 0, 0.9),
    ("Claw", 0xFFFFFF, 0, 0.4),
    ("Eye", 0xFFFFFF, 0, 0.1),
    ("Wood", 0xFFFFFF, 0, 0.6),
    ("Paper", 0xFFFFFF, 0, 0.8),
]


def palette():
    mats, surface = create_palette()
    for name, colour, metal, rough in SURFACES:
        surface(name, colour, metal, rough)
    return mats
