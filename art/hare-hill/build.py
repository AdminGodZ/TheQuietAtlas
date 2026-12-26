"""Model and export Hare Hill."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import burrow, hares, land, moon, owl, stones


def extras(surface):
    surface("Chalk", 0xFFFFFF, 0, 0.94)
    surface("Den", 0xFFFFFF, 0, 0.94)
    surface("Sarsen", 0xFFFFFF, 0, 0.86)
    surface("Quartz", 0xFFFFFF, 0, 0.52)
    surface("Moon", 0xFFFFFF, 0, 1)


if __name__ == "__main__":
    build(
        here,
        "hill",
        [land, moon, stones, burrow, hares, owl],
        combed=hares.groomed,
        fixed=["Cliffs", "Rubble", "Den", "Nests", "Roots"],
        moving=["Seat", "Elder", "Hour", "Needle", "Gate", "Arch", "Stack", "Whiskers", "HareEye", "Owl"],
        unshaded=("Moon",),
        groups={},
        setup={},
        extras=extras,
    )
