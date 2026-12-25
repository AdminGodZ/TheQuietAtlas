"""Model and export Mooncap Hollow."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import hamlet, apothecary, glade, lodge, dormice, lodgers, acorn

if __name__ == "__main__":
    build(
        here,
        "mooncap",
        [hamlet, apothecary, glade, lodge, dormice, lodgers, acorn],
        combed=skins,
        fixed=[
            "Stalk",
            "Cap",
            "Hamlet",
            "Stairs",
            "Porch",
            "Pharmacy",
            "Village",
            "Landing",
            "Hollow",
            "Bells",
            "Willow",
            "Arch",
            "Casements",
        ],
        moving=[
            "Drawer",
            "Wing",
            "Ear",
            "Pupil",
            "Shutter",
            "Ferry",
            "Mouse",
            "Face",
            "Brush",
            "Paws",
            "Bonnet",
            "Owl",
            "Luna",
            "Frog",
            "Mole",
            "Hog",
            "Cricket",
            "Sign",
            "Thought",
            "Fret",
            "Zed",
            "Tune",
            "Lamp",
            "Halo",
        ],
        groups={
            "The scarlet cap": tuple(["Stalk", "Cap", "Porch", "Stairs", "Hamlet", "Shutter"]),
            "Apothecary": tuple(["Pharmacy", "Bottle", "Drawer", "Globe", "Book"]),
            "Woodland": tuple(
                ["Island", "Willow", "Brook", "Grove", "Landing", "Bells", "Hollow", "Arch"]
            ),
            "Seven lodgers": tuple(
                ["Mouse", "Owl", "Luna", "Frog", "Mole", "Hog", "Cricket", "Casements", "Lamp"]
            ),
            "Acorn boats": tuple(["Ferry", "Acorn", "Pier"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="Mooncap Hollow",
            water="Lake",
            sky="Distant shore",
            ambient=(0.054, 0.097, 0.174),
            target=(-0.264, -0.384, 4.829),
            framing=(0.318, 0.251, 35, 36.1),
            softboxes=(
                ("Moonlight", (-15, -9, 16), 4487, 6, (0.538, 0.778, 1.0)),
                ("Meadow", (8, 9, 11), 3166, 5, (0.277, 0.868, 1)),
                ("Window glow", (3, -8, 4), 1059, 7, (1.0, 0.537, 0.319)),
            ),
        ),
        extras=hamlet.extras,
    )
