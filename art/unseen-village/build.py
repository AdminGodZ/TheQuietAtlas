"""Model and export The Unseen Village."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import animals, badger, ground, houses, hulls, ways, weatherhouse
from fauna import skins
from paints import extras

if __name__ == "__main__":
    build(
        here,
        "village",
        [ground, houses, hulls, ways, weatherhouse, badger, animals],
        fixed=["Rocks", "Canal", "Pier", "Thresholds", "Ford", "WeatherHouse"],
        moving=["Gate"],
        groups={},
        setup=dict(name="The Unseen Village"),
        extras=extras,
        combed=skins,
        texture_bits=16,
        unshaded=("CanalWater", "Overflow", "Hulls", "Passages"),
    )
