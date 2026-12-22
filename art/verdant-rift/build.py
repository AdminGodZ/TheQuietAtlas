"""Model and export The Verdant Rift."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import keep, vault, hart, corvus, moor


def animals():
    hart.build()
    corvus.build()
    return ("Wraith", *corvus.parts)


if __name__ == "__main__":
    build(
        here,
        "rift",
        [keep, vault, moor],
        fixed=[
            "Crags",
            "Transept",
            "Cloister",
            "Talons",
            "Terrace",
            "Foundation",
            "Pinnacles",
            "Shrine",
            "East",
            "West",
            "Ivy",
            "Thicket",
            "Starwort",
            "Candles",
            "Silent",
        ],
        moving=["Seal", "Shard", "Key", "Halo", "Minor", "Ruin"],
        groups={
            "Cathedral": (
                "Transept",
                "Cloister",
                "Pinnacles",
                "Shrine",
                "East",
                "West",
                "Ruin",
                "Candles",
            ),
            "Courtyard": ("Talons", "Seal", "Shard", "Key", "Terrace", "Foundation"),
            "Spirit": ("Wraith", "Halo", "Minor"),
            "The moor": tuple(["Crags", "Ivy", "Thicket", "Starwort", "Silent", *corvus.parts]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Verdant Rift",
            water="Lake",
            sky="Distant shore",
            ambient=(0.079, 0.219, 0.171),
            target=(0, 0, 10.53),
            framing=(0.185, 0.273, 62.3, 34.1),
            softboxes=(
                ("Emerald", (-6, 2, 19), 9858, 6.15, (0.097, 1, 0.496)),
                ("Lamplight", (-12, -16, 13), 4793, 7.633, (1, 0.721, 0.484)),
                ("Moon", (14, -7, 26), 9787, 8.174, (0.716, 0.773, 1)),
                ("Veil", (1, 15, 9), 3871, 7, (0.172, 0.706, 1)),
            ),
        ),
        extras=keep.extras,
        combed=animals,
        texture_bits=16,
    )
