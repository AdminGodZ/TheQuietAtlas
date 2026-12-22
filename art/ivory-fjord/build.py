"""Model and export The Ivory Fjord."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import glacier, bones, wreck, outfit, beasts

if __name__ == "__main__":
    build(
        here,
        "fjord",
        [glacier, bones, wreck, outfit, beasts],
        combed=skins,
        fixed=[
            "Camp",
            "Ice",
            "Berg",
            "Pinnacle",
            "Skull",
            "Ribs",
            "Spur",
            "Whale",
            "Spine",
            "Stern",
            "Gunwales",
            "Keel",
            "Cabins",
            "Mast",
            "Rigging",
            "Crow",
            "Hall",
            "Hut",
            "Hearth",
            "Ski",
            "Rails",
            "Instruments",
        ],
        moving=[
            "Pennant",
            "Buoy",
            "Wisp",
            "Mirror",
            "Lamp",
            "Seal",
            "Muff",
            "Flipper",
            "Reel",
            "Lever",
            "Bell",
            "Weather",
            "Vane",
            "Balcony",
        ],
        groups={
            "North star": tuple(
                [
                    "Stern",
                    "Wreck",
                    "Keel",
                    "Gunwales",
                    "Bow",
                    "Mast",
                    "Cabins",
                    "Rigging",
                    "Crow",
                    "Bowsprit",
                    "Hull",
                    "Canvas",
                ]
            ),
            "Fossil": tuple(["Spur", "Spine", "Skull", "Whale", "Ivory", "Ribs", "Bones"]),
            "Ice shelf": tuple(["Ice", "Pack", "Glacier", "Berg", "Pinnacle", "Floe", "Floes"]),
            "Weather station": tuple(
                [
                    "Camp",
                    "Cliff",
                    "Piers",
                    "Hut",
                    "Hall",
                    "Hearth",
                    "Ski",
                    "Rails",
                    "Signal",
                    "Instruments",
                    "Buoy",
                    "Sensor",
                    "Lamp",
                    "Dock",
                    "Bell",
                    "Reel",
                ]
            ),
            "Seal colony": tuple(["Seal", "Muff", "Flipper", "Cub"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Ivory Fjord",
            water="Lake",
            sky="Distant shore",
            ambient=(0.152, 0.241, 0.347),
            target=(0, 0.3, 5.13),
            framing=(0.16, 0.418, 60, 35),
            softboxes=(
                ("Winter moon", (-17, -15, 24), 11218, 9.6, (0.562, 0.793, 1)),
                ("Aurora", (9, 10, 17), 9316, 6.32, (0.316, 1, 0.914)),
                ("Cabin light", (2, -12, 9), 3931, 5.761, (1, 0.531, 0.269)),
            ),
        ),
        extras=glacier.extras,
        texture_bits=16,
    )
