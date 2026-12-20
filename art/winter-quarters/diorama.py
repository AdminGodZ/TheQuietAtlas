"""Lighting and organization of the editable winter island."""

from presentation import assemble


def save(path, folder):
    setup = dict(
        name="The northern sound",
        water="Winter lake",
        sky="December sky",
        ambient=(0.021, 0.059, 0.114),
        target=(0.164, 0.02, 4.128),
        framing=(0.367, 0.344, 30, 33.8),
        softboxes=(
            ("Moon", (-8, -4, 16), 3550, 6, (0.52, 0.764, 1.0)),
            ("Rim", (5, 11, 9), 3140, 5, (0.319, 0.71, 1.0)),
            ("Blue fill", (8, -9, 6), 846, 5, (0.62, 0.78, 1.0)),
        ),
    )
    groups = {
        "The surveyor": ("Visor", "Vault"),
        "The hand": ("Hand", "Pose · Wrist", "Pose · Pushrod"),
        "Shelter": ("Owl", "Eyrie", "Brazier", "Archive"),
        "Expedition": ("Recorder", "Trestle", "CopperPot", "Sledge", "Outfit"),
        "Island and fittings": ("Pose ·", "Studio water"),
    }
    assemble(path, folder, setup, groups)
