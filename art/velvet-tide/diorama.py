"""An editable, packed still of the complete theatre at dusk."""

from presentation import assemble


def save(path, folder):
    setup = dict(
        name="The Velvet Tide",
        water="Lagoon",
        sky="After the shower",
        ambient=(0.094, 0.065, 0.121),
        target=(0, -1.026, 4.37),
        framing=(-0.329, 0.293, 35, 38.686),
        softboxes=(
            ("Setting sun", (-14, -6, 13), 4860, 6, (1, 0.521, 0.292)),
            ("Last light", (12, 5, 9), 2948, 7, (1, 0.596, 0.44)),
            ("Cool fill", (7, -12, 7), 1336, 9, (0.412, 0.628, 1.0)),
        ),
    )
    groups = {
        "House and crown": ("Crown", "Marquee", "SunMask", "Playhouse", "Cupola", "Apron"),
        "Promenade": ("Kiosk", "Landing", "Press", "Stalls", "Otter", "Kit", "OperaTicket"),
        "Performance": (
            "Scenery",
            "Swallow",
            "Pose · Left drape",
            "Pose · Right drape",
            "Pose · Scalloped",
        ),
        "Fly gallery": (
            "PromptBox",
            "Tile",
            "Spin",
            "Drawing",
            "Crank",
            "Counter",
            "Gallery",
            "Shutter",
        ),
        "Music room": ("Salon", "SideCabin", "Piano", "Ribbon"),
        "Barge and rigging": (
            "Paddle",
            "Bell",
            "Clapper",
            "Rigging",
            "Barge",
            "Drive",
            "Pose · Silk",
            "Pose · Festival",
        ),
        "Lagoon": ("Drift", "Studio water", "Pose ·"),
    }
    assemble(path, folder, setup, groups)
