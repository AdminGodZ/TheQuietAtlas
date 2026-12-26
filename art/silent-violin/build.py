"""Build the violin, its strings and everything that has washed up on it.

  npm run art:violin -- [--draft] [--source studio.blend]
"""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
import chapter
import body, crab, grove, lost, neck, nest, quay, whelk
from surfaces import extras

FIXED = {"Belly", "Edge", "Ribs", "Fittings", "Mended", "Landing", "Neck", "Fingerboard", "Pegbox", "Scroll", "Strings",
         "Tailgut", "Verge", "Beach", "PineNorth", "PineSouth"}

if __name__ == "__main__":
    chapter.build(
        here,
        "violin",
        (body, neck, quay, whelk, nest, lost, crab, grove),
        fixed=FIXED,
        moving=("Peg", "Tuner", "Crab"),
        groups=(),
        setup={},
        extras=extras,
        unshaded={"Belly", "Verge", "PineNorth", "PineSouth", "CrabEye", "Strings", "Tailgut", "Velvet", "Boat"},
        texture_bits=16,
    )
