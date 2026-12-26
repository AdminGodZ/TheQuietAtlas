"""Model and export The Unseen Village."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import animals, badger, ground, houses, hulls, party, ways, weatherhouse
from fauna import skins
from paints import extras

if __name__ == "__main__":
    build(
        here,
        "village",
        [ground, houses, hulls, ways, weatherhouse, badger, animals, party],
        fixed=["Rocks", "Traces", "Canal", "Pier", "Thresholds", "Ford", "WeatherHouse"],
        moving=["Gate"],
        groups={},
        setup=dict(name="The Unseen Village"),
        extras=extras,
        combed=skins,
        unshaded=("CanalWater", "Overflow", "Hulls"),
        # The houses are welded together in the browser, which works them out itself.
        tangents=False,
    )
