"""Model and export The Saffron Sphinx."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import guardian, terrace, oasis, fennec, caravan

if __name__ == "__main__":
    build(
        here,
        "sphinx",
        [guardian, terrace, oasis, fennec, caravan],
        combed=skins,
        fixed=[
            "Terraces",
            "Sphinx",
            "Mantle",
            "Nemes",
            "Crown",
            "Plaza",
            "Wharf",
            "Arch",
            "Vault",
            "Dunes",
            "Houses",
            "Souk",
            "Market",
            "DatePalms",
            "SunDisc",
        ],
        moving=[
            "Bridge",
            "Fennec",
            "Tail",
            "Leg",
            "Fore",
            "Haunch",
            "Sail",
            "Ibis",
            "Wing",
            "Flame",
            "Lid",
            "Pupil",
            "Crypt",
            "Sunbarge",
            "Wheels",
            "Gate",
        ],
        groups={
            "Monument": tuple(
                [
                    "Sphinx",
                    "Mantle",
                    "Nemes",
                    "Mask",
                    "Collar",
                    "Crown",
                    "SunDisc",
                    "Snake",
                    "Whiskers",
                    "Iris",
                    "Lid",
                ]
            ),
            "Acropolis": tuple(
                ["Terrace", "Bridge", "Gate", "Arch", "Plaza", "Obelisk", "Shrine", "Heart", "Pylon"]
            ),
            "Festival": tuple(
                [
                    "Wharf",
                    "Dunes",
                    "DatePalms",
                    "Caravan",
                    "Houses",
                    "Market",
                    "Souk",
                    "Gate",
                    "Crypt",
                    "Lantern",
                    "Incense",
                ]
            ),
            "Oasis": tuple(["Papyrus", "Sunbarge", "Sail", "Sloop", "Ibis", "Wing", "Palm"]),
            "Fennec": tuple(["Fennec", "Snout", "Haunch", "Foreleg", "Leg", "Ear", "Tail", "Foot"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Saffron Sphinx",
            water="Lake",
            sky="Distant shore",
            ambient=(0.316, 0.227, 0.19),
            target=(0.104, -0.416, 6.237),
            framing=(0.486, 0.321, 54, 36),
            softboxes=(
                ("Sunset", (-17, -11, 19), 9274, 7.1, (1, 0.672, 0.39)),
                ("Lapislazuli", (11, 7, 18), 8201, 6.7, (0.53, 0.744, 1)),
                ("Plaza", (5, -16, 8), 3201, 6, (1, 0.762, 0.517)),
            ),
        ),
        extras=guardian.extras,
        texture_bits=16,
    )
