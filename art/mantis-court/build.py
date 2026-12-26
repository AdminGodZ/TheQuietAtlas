"""Model and export The Mantis Court."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import bird, flora, iron, mantis, masonry, paints, stems, things

LOOSE = (
    "Hooks", "VineGold", "VineCrimson", "VineGreen", "Bell", "GoldLeaf", "Thorn", "Velvet", "VelvetBud", "Tendril", "Bud",
    "GreenLeaf", "KnotTuft", "KnotStar", "KnotEnd", "Basket",
)
FIXED = ["FirstIron", "SecondIron", "DomeIron", "RuinIron", "Plinth", "Piers", "Stair", "Gallery", "Terrace", "Workbench", "Hoop"]


def extras(surface):
    paints.extras(surface)
    stems.extras(surface)
    mantis.extras(surface)
    flora.extras(surface)
    things.extras(surface)
    bird.extras(surface)


if __name__ == "__main__":
    build(
        here,
        "mantis",
        [iron, masonry, stems, mantis, flora, things, bird],
        fixed=FIXED,
        moving=[],
        groups={},
        setup={},
        extras=extras,
        unshaded=LOOSE + mantis.NAMES + flora.NAMES + things.NAMES + bird.NAMES,
        tangents=False,
    )
