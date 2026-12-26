"""Model and export The Whistling Cliffs."""

import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(here), str(here.parent / "common")]
from chapter import build
import birds, flowers, goats, grotto, ground, herder, planting, shore, stones, textures

if __name__ == "__main__":
    ground.draft = "--draft" in sys.argv
    stone = [f"Stone{i}" for i in range(6)]
    build(
        here,
        "cliffs",
        [textures, ground, grotto, stones, herder, birds, flowers, planting, shore, goats],
        fixed=["Flotsam", "Hut", "Ropes", "Yard", "Ladder", "Snag", "Shingle", "Roses", "Tideline"],
        moving=["Goat", "Boat", "Bird", "Gull", "Salt", "Token", "Dragon", "Turtle"],
        # These carry their own shade, or are too thin to have any.
        unshaded=[
            "Cliff", "Dripstone", "Knives", "Beach", "Sea", "Stack0", "Stack1", *stone, "Herbs", "RoseLeaves", "Gardens", "Thatch",
            "GrainTile", "RipplesTile", "Painting", "Bats", "Anemones", "Blossom", *(f"Dragon{i}Crown" for i in range(3)), *(f"Bloom{i}" for i in range(6)),
            *(f"Tuft{i}" for i in range(3)), *(f"Pennant{i}" for i in range(3)), *(f"Washing{i}" for i in range(4)), "Sail",
        ],
        groups={
            "The cliff": ("Cliff", "Dripstone", "Knives", "Beach", "Sea", "Stack", "Shingle"),
            "Whistle stones": ("Stone", "Bloom", "Gardens"),
            "The herd": ("Goat",),
            "Plants": ("Dragon", "Tree", "Herbs", "Rose", "Blossom"),
            "The goatherd": ("Hut", "Thatch", "Ropes", "Yard", "Ladder", "Boat", "Salt", "Token", "Tuft", "Pennant", "Washing"),
            "Birds": ("Bird", "Gull", "Snag", "Perch"),
            "Shallows": ("Turtle", "Tideline"),
            "The sea cave": ("Painting", "Bats", "Anemones", "Flotsam"),
        },
        setup=dict(
            name="The Whistling Cliffs",
            water="Sea",
            sky="Noon",
            ambient=(0.42, 0.55, 0.66),
            target=(-1.4, 6.2, 1),
            framing=(0.32, 0.14, 42, 36),
            softboxes=(("Noon sun", (-13, -8, 15), 9000, 3.2, (1, 0.93, 0.82)), ("Sea light", (9, -9, 1), 1600, 7, (0.4, 0.9, 1))),
        ),
        extras=lambda surface: (textures.extras(surface), grotto.extras(surface)),
        combed=goats.skins,
    )
