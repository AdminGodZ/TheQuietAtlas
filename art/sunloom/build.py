"""Model and export The Sunloom."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import machine, borgo, parlor, loom, cats, market

if __name__ == "__main__":
    build(
        here,
        "sunloom",
        [machine, borgo, parlor, loom, cats, market],
        combed=skins,
        fixed=[
            "Cabinet",
            "Frame",
            "Filigree",
            "Hearth",
            "Tower",
            "Alameda",
            "Tiles",
            "Lamps",
            "Stairs",
            "Arcade",
            "Heddles",
            "FrameMill",
            "Roof",
            "Bench",
        ],
        moving=[
            "Weft",
            "Flywheel",
            "Lever",
            "Shutter",
            "Drawer",
            "Cat",
            "Paw",
            "Bell",
            "Bird",
            "Needle",
            "Ribbon",
            "Loom",
            "Bobbin",
            "Spool",
            "Eye",
        ],
        groups={
            "Tailor's machine": tuple(
                ["Frame", "Filigree", "Cabinet", "Flywheel", "Needle", "Bobbin", "Thread"]
            ),
            "By the water": tuple(
                ["Cliff", "Landing", "Pier", "Gardens", "Stairs", "Arcade", "Basin"]
            ),
            "Tailor's room": tuple(
                ["Parlor", "Desk", "Drawer", "Cupboard", "Scissor", "Window", "Mannequin", "Shade"]
            ),
            "Village": tuple(
                [
                    "Casa",
                    "Roof",
                    "Tile",
                    "Lamps",
                    "Tower",
                    "Cypress",
                    "Arcade",
                    "Column",
                    "Bell",
                    "Market",
                ]
            ),
            "Jacquard works": tuple(["Mill", "Shutter", "Heddles", "Weft", "Loom", "Lever"]),
            "Cats": tuple(["Cat", "Kit", "Paw", "Spool", "Ear"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            decorate=machine.studio_silk,
            name="The Sunloom",
            water="Lake",
            sky="Distant shore",
            ambient=(0.187, 0.231, 0.28),
            target=(0.318, -0.372, 4.929),
            framing=(0.378, 0.333, 36, 36.9),
            softboxes=(
                ("By the sea", (-12, -9, 17), 6912, 5.237, (1, 0.821, 0.562)),
                ("Warm rim", (9, 9, 13), 4834, 6, (1, 0.752, 0.51)),
                ("Seawater", (4, -14, 5), 1774, 7, (0.55, 0.817, 1.0)),
            ),
        ),
        extras=machine.extras,
        texture_bits=16,
    )
