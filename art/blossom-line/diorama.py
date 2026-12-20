"""Packed, editable sunset view of The Blossom Line."""

from presentation import assemble
import studio


def save(path, folder):
    crystal = studio.materials["Glass"].node_tree.nodes.get("Principled BSDF")
    crystal.inputs["Transmission Weight"].default_value = 0.924
    crystal.inputs["IOR"].default_value = 1.493
    setup = dict(
        hull=studio.dims["ferry"],
        name="The Blossom Line",
        water="Water below the viaduct",
        sky="Cherry blossom evening",
        ambient=(0.164, 0.152, 0.203),
        target=(0.424, -0.531, 4.041),
        framing=(0.337, 0.314, 30, 36.4),
        softboxes=(
            ("Afternoon sun", (-10, -7, 12), 5649, 5.3, (1, 0.564, 0.341)),
            ("Rose sky", (10, 13, 9), 3467, 6, (1, 0.617, 0.581)),
            ("Blue lake", (6, -9, 6), 1336, 9, (0.451, 0.614, 1.0)),
        ),
    )
    groups = {
        "The streetcar": (
            "Chassis",
            "Vestibule",
            "Cabin",
            "CarWall",
            "Gear",
            "Bow",
            "Panda",
            "Slider",
            "Crown",
            "Pose · Interior",
            "Pose · Car",
            "Strap",
            "Console",
            "Lever",
        ),
        "Station": (
            "Office",
            "Station",
            "Brass",
            "Rafter",
            "BlossomClock",
            "Shed",
            "Bell",
            "Chime",
            "Signal",
        ),
        "Carriers": ("Lift", "Carrier", "Case", "Rider", "Hoist", "Rail", "Hook", "Wheel", "Hand"),
        "Canal": ("Ferry", "Wheelhouse", "Waterwheel", "Race", "Canal", "Landing", "Track"),
        "Orchard": ("Pose ·", "Studio water"),
    }
    assemble(path, folder, setup, groups)
