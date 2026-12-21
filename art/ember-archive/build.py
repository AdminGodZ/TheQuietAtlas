"""Model and export The Ember Archive."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import dragon, kiln, rim, cart, hatchery, blowing, archive

if __name__ == "__main__":
    build(
        here,
        "ember",
        [dragon, kiln, rim, cart, hatchery, blowing, archive],
        fixed=[
            "Revetment",
            "Mountain",
            "Bonfire",
            "Cauldron",
            "Beamhouse",
            "Coping",
            "Embergate",
            "Path",
            "Ramparts",
            "Mine",
            "Tracks",
            "Hearth",
            "Flue",
            "Pinnacle",
            "Vault",
        ],
        moving=[
            "Head",
            "Eye",
            "Belt",
            "Hand",
            "Horn",
            "Maw",
            "Jaw",
            "Lantern",
            "Flame",
            "Lamp",
            "Glass",
            "Gimbal",
            "Filter",
            "Drawer",
            "Tool",
            "Planet",
            "Wheel",
            "Turntable",
            "Tong",
            "Ball",
            "Cart",
            "Axle",
            "Pup",
            "Fang",
            "Blink",
            "Wing",
        ],
        groups={
            "The guardian": tuple(
                ["Dragon", "Spine", "Scale", "Mane", "Head", "Horn", "Eye", "Jaw", "Maw", "Tassel"]
            ),
            "The foundry": tuple(
                [
                    "Kiln",
                    "Tower",
                    "Beamhouse",
                    "Capstan",
                    "Pinnacle",
                    "Helix",
                    "Eaves",
                    "Flue",
                    "Bellows",
                    "Clinker",
                    "Roof",
                    "Crown",
                    "Furnace",
                ]
            ),
            "Sea of cinders": tuple(
                [
                    "Revetment",
                    "Mountain",
                    "Cliff",
                    "Crater",
                    "Lava",
                    "Magma",
                    "Bonfire",
                    "Reactor",
                    "Cauldron",
                    "Melt",
                    "Channel",
                    "Grotto",
                    "Cave",
                ]
            ),
            "Light vault": tuple(
                [
                    "Vault",
                    "Lens",
                    "Lamp",
                    "Gimbal",
                    "Plate",
                    "Mask",
                    "Slide",
                    "Gallery",
                    "Optic",
                    "Lantern",
                    "Shutter",
                ]
            ),
            "The glass shop": tuple(
                [
                    "Studio",
                    "Shelf",
                    "Workshop",
                    "Window",
                    "Door",
                    "Rod",
                    "Vase",
                    "Cup",
                    "KilnWindow",
                    "Pliers",
                    "Wing",
                    "Table",
                    "Case",
                    "Glass",
                    "Belljar",
                ]
            ),
            "The cliff railway": tuple(
                [
                    "Cart",
                    "Axle",
                    "Ledge",
                    "Track",
                    "Rail",
                    "Wagon",
                    "Wheel",
                    "Winch",
                    "Deck",
                    "Path",
                    "Jetty",
                ]
            ),
            "Brood": tuple(["Pup", "Gecko", "Foot", "Tail", "Frill", "Ruff"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Ember Archive",
            water="Lake",
            sky="Distant shore",
            ambient=(0.117, 0.097, 0.177),
            target=(-0.211, -0.579, 6.037),
            framing=(0.367, 0.314, 42, 36.7),
            softboxes=(
                ("Blue hour", (-12, -9, 17), 4941, 5.431, (0.452, 0.561, 1)),
                ("Gold rim", (9, 8, 18), 5371, 5.11, (1.0, 0.36, 0.123)),
                ("Forge light", (-3.7, -8.4, 4.8), 2184, 4.313, (1.0, 0.271, 0.061)),
                ("Moonlit stone", (12, -12, 9), 3066, 6.226, (0.312, 0.552, 0.911)),
            ),
        ),
        extras=dragon.extras,
        texture_bits=16,
    )
