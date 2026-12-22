"""Model and export Cloudbreak Quay."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import airship, hares, heights, hostel, yard

if __name__ == "__main__":
    build(
        here,
        "cloud",
        [airship, hares, heights, hostel, yard],
        combed=skins,
        fixed=["Spurs", "WestJetty", "EastJetty", "Shelter", "Inn", "Viaduct", "Mill", "Windhouse"],
        moving=[
            "Screw",
            "Rudder",
            "Ear",
            "Hopper",
            "Wing",
            "Winch",
            "Whistle",
            "Rotor",
            "Door",
            "Dial",
            "Needle",
            "Shutter",
            "Gong",
        ],
        groups={
            "Silk schooner": tuple(
                [
                    "Balloon",
                    "Fin",
                    "Screw",
                    "Car",
                    "Tiller",
                    "Trunk",
                    "Gondola",
                    "Envelope",
                    "Deck",
                    "Gong",
                    "Gauge",
                    "Signal",
                ]
            ),
            "Mountain air": tuple(
                ["Spurs", "Viaduct", "Arch", "Mill", "Docks", "Landing", "West", "East", "Windhouse"]
            ),
            "Couriers": tuple(["Hare", "Ear", "Flap", "Pack", "Paw"]),
            "Clifftop lodge": tuple(["Inn", "Shelter", "Lodge", "Shutter", "Gate", "Bar", "Hinge"]),
            "Ridge works": tuple(["Wind", "Rotor", "Wheel", "Barge", "Basket", "Return", "Winch"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="Cloudbreak Quay",
            water="Lake",
            sky="Distant shore",
            ambient=(0.289, 0.261, 0.217),
            target=(0.1, -0.881, 6.861),
            framing=(0.283, 0.269, 43, 36),
            softboxes=(
                ("Morning sun", (-14, -10, 19), 6353, 5.739, (1, 0.776, 0.527)),
                ("High rim", (11, 6, 17), 5727, 7, (0.697, 0.86, 1.0)),
                ("Cloud", (-1, -16, 6), 2201, 5.78, (1, 0.867, 0.621)),
            ),
        ),
        extras=airship.extras,
        texture_bits=16,
    )
