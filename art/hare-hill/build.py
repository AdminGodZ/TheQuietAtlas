"""Model and export Hare Hill."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import burrow, gate, hares, land, owl, stones


def extras(surface):
    surface("Chalk", 0xFFFFFF, 0, 0.94)
    surface("Den", 0xFFFFFF, 0, 0.94)
    surface("Bark", 0xFFFFFF, 0, 0.93)
    surface("Hay", 0xFFFFFF, 0, 0.9)
    surface("Sarsen", 0xFFFFFF, 0, 0.86)
    surface("Quartz", 0xFFFFFF, 0, 0.52)


if __name__ == "__main__":
    build(
        here,
        "hill",
        [land, stones, gate, burrow, hares, owl],
        combed=hares.groomed,
        fixed=["Cliffs", "Rubble", "Den", "Flints", "Nests", "Roots"],
        moving=["Seat", "Elder", "Hour", "Needle", "Gate", "Trunks", "Arch", "Stack", "Whiskers", "HareEye", "Owl"],
        groups={},
        setup={},
        extras=extras,
    )
