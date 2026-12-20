"""Save a packed, editable pose of the island in morning light."""

import studio
from presentation import assemble


def save(path, folder):
    glass = studio.materials["Crystal"].node_tree.nodes.get("Principled BSDF")
    glass.inputs["Transmission Weight"].default_value = 0.938
    glass.inputs["IOR"].default_value = 1.49
    setup = dict(
        name="The Porcelain Spring",
        water="Celadon lake",
        sky="Mountain morning",
        ambient=(0.168, 0.237, 0.271),
        target=(-0.336, -0.29, 4.9),
        framing=(0.252, 0.289, 36, 37.8),
        softboxes=(
            ("First sun", (-13, -9, 18), 7530, 5, (1, 0.762, 0.477)),
            ("Mist", (10, 4, 12), 3430, 8, (0.59, 0.814, 1)),
            ("Lake fill", (4, -13, 7), 1540, 12, (0.619, 1, 0.841)),
        ),
    )
    groups = {
        "China and gilt": ("Kettle", "Spout", "Handle", "Mended"),
        "Tea room": ("Tea", "Shutter", "Drawer", "Cover", "Scroll"),
        "Bathhouse": (
            "Balcony",
            "Bathhouse",
            "Pavilion",
            "Eaves",
            "Bell",
            "Chime",
            "Tower",
            "Porch",
            "Light",
        ),
        "Water gardens": (
            "Stone",
            "Pool",
            "Bath",
            "Bucket",
            "Bamboo",
            "Rocker",
            "Boardwalk",
            "Torii",
            "Bridge",
            "Citrus",
            "Shore",
            "Moss",
        ),
        "Family": ("Capy", "Cub", "Yuzu", "Fruit"),
        "Workshop": (
            "Atelier",
            "Apparatus",
            "Valve",
            "Float",
            "Return",
            "Ball",
            "Gong",
            "Lever",
            "Mill",
            "Pipe",
            "Stop",
        ),
        "Lake": ("Studio water", "Pose ·"),
    }
    assemble(path, folder, setup, groups)
