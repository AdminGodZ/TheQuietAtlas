"""Model and export The Rain Bell."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import orchid, grove, rainforest, sanctuary, treefrog

if __name__ == "__main__":
    build(
        here,
        "rain",
        [orchid, grove, rainforest, sanctuary, treefrog],
        combed=skins,
        fixed=[
            "RainBell",
            "Jungle",
            "Shrines",
            "Bellhouse",
            "Colonnade",
            "Stems",
            "Hollow",
            "Basalt",
            "Pool",
            "Bowl",
            "Garlands",
            "Nectar",
        ],
        moving=["Frog", "Frond", "Carillon", "Egg", "Eye", "Mouth", "Feather", "Wing"],
        groups={
            "Crown": tuple(["RainBell", "Nectar", "Sepal", "Stem"]),
            "Lake temple": tuple(["Shrines", "Colonnade", "Bellhouse", "Carillon", "Hollow"]),
            "Rain catcher": tuple(["Frond", "Stems", "Bowl", "Pool", "Vein"]),
            "Jungle": tuple(["Basalt", "Jungle", "Garlands"]),
            "Garden creatures": tuple(["Frog", "Eye", "Mouth", "Plumage", "Wing"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Rain Bell",
            water="Lake",
            sky="Distant shore",
            ambient=(0.187, 0.237, 0.223),
            target=(-0.247, -0.297, 9.51),
            framing=(0.169, 0.277, 47, 36),
            softboxes=(
                ("After rain", (-15, -11, 23), 7074, 7.2, (1, 0.767, 0.539)),
                ("Jungle light", (9, 9, 21), 8229, 6.64, (0.51, 0.901, 1)),
                ("Lily pond", (4, -13, 8), 3435, 6.777, (1, 0.691, 0.421)),
            ),
        ),
        extras=orchid.extras,
        texture_bits=16,
        # Thin petals transmit daylight through the ridges.
        unshaded=("RainBell",),
    )
