"""Model and export A Thousand Lamps."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
from stuff import extras
import folk, gong, lamps, rock, rooms, thousand, town

if __name__ == "__main__":
    rock.fine = "--draft" not in sys.argv
    build(
        here,
        "monastery",
        [rock, town, rooms, lamps, gong, folk, thousand],
        fixed=["Mountain", "Monastery", "Facade", "Gable", "Hermitages", "Ridge", "Bastions", "GongFrame", "WheelHouse", "Horns", "Hall", "Kitchen"],
        moving=["Clay", "Lotus", "Butter", "Scarf", "Gong", "Counter", "Drum", "Mallet", "Novice", "Abbot", "Jug", "Broom", "Bundle", "Candle", "Yawn", "Rime", "Thousand", "Yak", "Leopard"],
        groups={},
        setup={},
        extras=extras,
        texture_bits=12,
        combed=skins,
    )
