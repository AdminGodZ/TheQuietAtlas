"""Model and export The Last Meridian."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import academy, observatory, wards, avenues, smithy, owl

if __name__ == "__main__":
    build(
        here,
        "meridian",
        [academy, observatory, wards, avenues, smithy, owl],
        combed=skins,
        fixed=[
            "Academy",
            "CrownPillars",
            "Clockwork",
            "Skybridge",
            "Dial",
            "Court",
            "Zenith",
            "Bridges",
            "District",
            "Dock",
            "Terrace",
            "Dome",
            "Isles",
            "Orchard",
            "Garden",
            "Observatory",
            "Lift",
            "Pier",
            "Forge",
            "Archive",
            "Belfry",
            "Crescent",
            "Rim",
            "ClockTower",
        ],
        moving=[
            "Wheel",
            "Orbit",
            "Beacon",
            "Hem",
            "Pendulum",
            "Vane",
            "Wing",
            "Owl",
            "Tuft",
            "Eye",
            "Globe",
            "Planet",
            "Aureole",
            "Shade",
            "Rotor",
            "Jewel",
            "Glass",
        ],
        groups={
            "Astronomical clock": tuple(
                [
                    "Dial",
                    "Rim",
                    "Orbit",
                    "Globe",
                    "Planet",
                    "Zenith",
                    "Frame",
                    "Skybridge",
                    "Wheel",
                    "Crystal",
                    "Halo",
                    "Eclipse",
                ]
            ),
            "Upper city": tuple(
                [
                    "Terrace",
                    "Crown",
                    "Towers",
                    "Court",
                    "ClockTower",
                    "Dome",
                    "Bridge",
                    "District",
                    "Chime",
                    "Cloud",
                    "Archways",
                    "Academy",
                ]
            ),
            "Lower city": tuple(
                [
                    "Isles",
                    "Lantern",
                    "Garden",
                    "Pier",
                    "Forge",
                    "Lift",
                    "Wharf",
                    "Smith",
                    "Bellows",
                    "Telescope",
                    "Shaft",
                    "Workroom",
                    "Stairs",
                ]
            ),
            "Celestial watches": tuple(
                ["Owl", "Wing", "Tuft", "Pupil", "Sleeper", "Mask", "Tail", "Bird", "Halo"]
            ),
            "Instruments": tuple(
                [
                    "Belfry",
                    "Hours",
                    "Beacon",
                    "Dial",
                    "Glass",
                    "Pendulum",
                    "Gear",
                    "Clockwork",
                    "Needle",
                ]
            ),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Last Meridian",
            water="Lake",
            sky="Distant shore",
            ambient=(0.207, 0.183, 0.273),
            target=(0.317, -0.461, 13.717),
            framing=(0.172, 0.307, 72, 35),
            softboxes=(
                ("Twilight", (-19, -13, 29), 12037, 9.873, (1, 0.713, 0.431)),
                ("Ultraviolet", (13, 10, 30), 10547, 9.31, (0.537, 0.519, 1)),
                ("Saffron moon", (1, -17, 13), 5827, 7.776, (1, 0.561, 0.327)),
            ),
        ),
        extras=academy.extras,
        texture_bits=16,
    )
