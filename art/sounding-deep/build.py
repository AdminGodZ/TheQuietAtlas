"""Model and export The Sounding Deep."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
from fauna import skins
import nautilus, pipes, breaking, survey, puffin, reef, bellows


def extras(surface):
    nautilus.extras(surface)
    reef.extras(surface)


if __name__ == "__main__":
    build(
        here,
        "shell",
        [nautilus, pipes, breaking, survey, puffin, reef, bellows],
        combed=skins,
        fixed=[
            "Nacre",
            "Bands",
            "Rose",
            "Organ",
            "Windpipes",
            "Chancel",
            "Causeway",
            "Rock",
            "Jetty",
            "Cliff",
            "Bellhouse",
            "Reef",
        ],
        moving=[
            "Float",
            "Fan",
            "Moon",
            "Cradle",
            "Lung",
            "Swell",
            "Bell",
            "PipeKey",
            "Puffin",
            "Plumage",
            "Beak",
            "Foot",
            "Arc",
            "Buoy",
            "Iris",
            "Rocker",
            "Scriptorium",
            "Globe",
            "Book",
        ],
        groups={
            "The navigator": tuple(["Nacre", "Bands", "Porthole", "Spire", "Iris", "GlassFan"]),
            "Voice of the sea": tuple(
                ["Organ", "Windpipes", "Chancel", "Rose", "PipeKey", "Swell", "Key", "Bed", "Stage"]
            ),
            "By the tide": tuple(
                ["Rock", "Cliff", "Arch", "Causeway", "Jetty", "Reef", "Scallop", "Fan", "Float", "Moon", "Cradle"]
            ),
            "Bellows room": tuple(["Blower", "Lung"]),
            "Navigator's study": tuple(
                ["Bay", "Salon", "Specimen", "Desk", "Globe", "Book", "Glasscase"]
            ),
            "Puffin rookery": tuple(["Puffin", "Chick"]),
            "Harbour": tuple(["Bell", "Bellhouse", "Buoy", "Breakwater", "Dock"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Sounding Deep",
            water="Lake",
            sky="Distant shore",
            ambient=(0.094, 0.145, 0.257),
            target=(-0.539, -0.284, 5.141),
            framing=(0.339, 0.309, 39, 37),
            softboxes=(
                ("Cloudbreak", (-11, -8, 18), 4458, 4.831, (0.441, 0.718, 1.0)),
                ("Organ lights", (10, -6, 11), 2751, 5.12, (1.0, 0.468, 0.176)),
                ("Far tide", (6, 13, 14), 4827, 6.447, (0.183, 0.71, 0.856)),
            ),
        ),
        extras=extras,
        texture_bits=16,
    )
