"""Model and export the Modelmaker's Isle."""

import subprocess
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from skins import extras
import birds
import far
import inside
import land
import maker
import places
import quay
import sailors
import shop
import table
import things
import yard

if __name__ == "__main__":
    build(
        here, "isle", [land, shop, table, inside, yard, places, quay, things, birds, sailors, maker, far],
        # Everything that never moves shades its neighbours in one go.
        fixed=["Island"], moving=[], groups={}, setup={}, extras=extras, texture_bits=16,
        unshaded=("Glass", "Clouds"),
    )
    model = here.parents[1] / "src/assets" / here.name / "isle.glb"
    subprocess.run(["node", str(here / "lean.mjs"), str(model)], cwd=here.parents[1], check=True)
