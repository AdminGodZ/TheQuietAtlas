"""Model and export The Diamond Phoenix."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import jeweller, regent, pinion, aerie, garland, opal, cloud, fledgling

if __name__ == "__main__":
    build(
        here,
        "phoenix",
        [regent, pinion, aerie, garland, opal, cloud],
        fixed=[
            "Pinnacle",
            "Trellis",
            "Garland",
            "Hoop",
            "Hoopstand",
            "Saplings",
            "Landing",
            "Shrine",
            "Pavilion",
            "Needle",
            "Steps",
            "Fault",
            "Glasswood",
            "Belfry",
            "Bloom",
        ],
        moving=[
            "Neck",
            "Mask",
            "Breast",
            "Talon",
            "Tail",
            "Pinion",
            "Clock",
            "Chime",
            "Recall",
            "Egg",
        ],
        groups={
            "Firebird": ("Neck", "Mask", "Breast", "Talon", "Tail", "Pinion"),
            "The eyrie": (
                "Trellis",
                "Garland",
                "Hoop",
                "Egg",
                "Saplings",
                "Landing",
                *fledgling.parts,
                "Recall",
            ),
            "Opal sanctuary": (
                "Pinnacle",
                "Shrine",
                "Pavilion",
                "Needle",
                "Steps",
                "Fault",
                "Glasswood",
                "Bloom",
                "Belfry",
                "Clock",
                "Chime",
            ),
            "The veil": ("Falling water",),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Diamond Phoenix",
            decorate=jeweller.studio_lights,
            water="Lake",
            sky="Distant shore",
            ambient=(0.071, 0.109, 0.239),
            target=(0, 0.941, 25.137),
            framing=(-0.076, 0.137, 117.113, 34.14),
            softboxes=(
                ("Silk", (-13, -19, 44), 21716, 9.333, (0.737, 0.916, 1)),
                ("Fire of dawn", (19, 12, 43), 22438, 8.177, (1, 0.402, 0.188)),
                ("Amethyst", (-16, 13, 37), 14951, 6.881, (0.447, 0.282, 1)),
                ("Rime", (14, -19, 6), 6196, 6.816, (0.194, 0.724, 1)),
            ),
        ),
        extras=jeweller.extras,
        combed=fledgling.build,
        texture_bits=16,
    )
