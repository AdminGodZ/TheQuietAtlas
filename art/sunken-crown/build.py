"""Model and export The Sunken Crown."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import octopus, salvage, corals, atlantis, shoal

if __name__ == "__main__":
    build(
        here,
        "coral",
        [octopus, salvage, corals, atlantis, shoal],
        fixed=[
            "Bastion",
            "Pillars",
            "Pillar",
            "Dome",
            "Deep",
            "Cavern",
            "Steps",
            "Reef",
            "Heater",
            "Throat",
            "Chimney",
            "Vents",
            "Arch",
            "CrownSea",
        ],
        moving=[
            "Beam",
            "Piston",
            "Body",
            "Frill",
            "Arm",
            "Crown",
            "Lid",
            "Bell",
            "Fin",
            "Iris",
            "Eye",
            "Wing",
            "Joint",
            "Prop",
        ],
        groups={
            "The old king": tuple(
                [
                    "Octopus",
                    "Body",
                    "Skin",
                    "Eye",
                    "Iris",
                    "Arm",
                    "Suction",
                    "Mantle",
                    "Lid",
                    "Coronet",
                    "CrownSea",
                ]
            ),
            "Sunken palace": tuple(
                [
                    "Arch",
                    "Bastion",
                    "Pillar",
                    "Steps",
                    "Grove",
                    "Dome",
                    "Statue",
                    "Shell",
                    "Pearl",
                    "Deep",
                    "Reef",
                    "Vents",
                    "Vent",
                    "Fan",
                    "Spire",
                    "Cavern",
                ]
            ),
            "Salvage fleet": tuple(
                [
                    "Beam",
                    "Balance",
                    "Post",
                    "Bell",
                    "Prop",
                    "Stem",
                    "Cylinder",
                    "Meter",
                    "Rail",
                    "Lens",
                    "Forge",
                    "Fountain",
                ]
            ),
            "Schools": tuple(["Koi", "Manta", "Jellyfish", "Coral", "Wisp", "Fin", "Wing"]),
            "Landscape": ("Studio water", "Pose ·"),
        },
        setup=dict(
            name="The Sunken Crown",
            water="Lake",
            sky="Distant shore",
            ambient=(0.102, 0.263, 0.37),
            target=(-0.22, -0.327, 9.37),
            framing=(0.214, 0.241, 55, 34),
            softboxes=(
                ("Surface", (-12, -10, 24), 11384, 8.156, (0.56, 0.946, 1)),
                ("Blue trench", (12, 6, 15), 6827, 6.69, (0.163, 0.736, 1)),
                ("Coral", (-2, -14, 7), 3495, 6.319, (1, 0.492, 0.413)),
            ),
        ),
        extras=octopus.extras,
        texture_bits=16,
    )
