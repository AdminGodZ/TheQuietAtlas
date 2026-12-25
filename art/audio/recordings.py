"""Build the game's mono recordings. Python 3, numpy, scipy, soundfile, ffmpeg.

Every instrument and every field recording is a file of its own, so an island
downloads only the ones its score calls for. The short effects share one file.
"""

import argparse
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
import soundfile as sf
from scipy import signal

dest = Path(__file__).resolve().parents[2] / "src/assets/audio"
orchestra = "sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
impact = "Boyquotes/kenney-impact-sounds-for-godot/999dd1684873f8b020a3aa5b26e713da21688924/addons/kenney impact sounds/"
rpg = "Boyquotes/kenney-rpg-audio-for-godot/22eb79bb843bbcadcaa6ed119353a33265ffad11/addons/kenney rpg audio/"
blanket = "rafaelmardojai/blanket/15b0f6c42e76f44493f2284e443eda75b3ca0671/data/resources/sounds/"

# The strings and winds label middle C as C3, the piano and harp as C4. Keep several registers of each instrument.
instruments = {
    "piano": ("Keys/Upright Nr1/UR1_{}_pp_RR1", "C1 G1 C2 G2 C3 G3 C4 G4 C5 G5 C6 G6", 3.65),
    "harp": ("Strings/Harp/KSHarp_{}_mf", "D2 A2 E3 G3 D4 F4 A4 C5 E5 G5 D6", 3.25),
    "cello": ("Strings/Cello Section/susvib/susvib_{}_v1_1", "C1 E1 G1 B1 D2 F2 A2 C3 E3", 5.2),
    "violin": ("Strings/Violin Section/susVib/VlnEns_susVib_{}_v1", "G2 B2 D3 F#3 A3 C4 E4 G4 B4", 4.9),
    "bass": ("Strings/Solo Contrabass/SusNV/BKCtbss_SusNV_{}_v1_rr1", "E0 G0 C1 E1 A1", 5.4),
    "pizz": ("Strings/Violin Section/Pizz/VlnEns_Pizz_{}_v1_rr1", "G2 D3 A3 C4 G4", 1.38),
    "pluck": ("Strings/Cello Section/pizzT/pizzT_{}_v1_RR1", "C1 G1 D2 A2 E3", 1.63),
    "flute": ("Woodwinds/Flute/susvib/LDFlute_susvib_{}_v1_1", "C3 E3 A3 C4 E4 A4 C5", 3.78),
    "clarinet": (
        "Woodwinds/Clarinet/susLong/DCClar_susLong_{}_v1_rr1_sum",
        "D2 A#2 D3 F3 A#3 D4 F4",
        4,
    ),
    "oboe": ("Woodwinds/Oboe/Vib/Oboe_Vib_{}_v1_Main", "A#2 D3 F3 A#3 D4 F4", 3.8),
    "horn": ("Brass/F Horn/sus/MOHorn_sus_{}_v1_1", "C1 G1 D2 F2 A2 C3", 4.2),
    "glock": ("Percussion/Glock/glock_medium_{}", "G4 C5 G5 C6", 3),
    "marimba": ("Percussion/Marimba/Marimba_hit_Outrigger_{}_loud_01", "C2 G2 B2 F3 C4 G4", 2.25),
    "bassoon": ("Woodwinds/Bassoon/sus/PSBassoon_{}_v1_1", "F1 A1 C2 G2 C3 D#3", 3.24),
    "solo": ("Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_{}_p", "G3 C4 E4 G4 C5 E5 G5", 3.35),
    "spiccato": (
        "Strings/Viola Section/spic/Violas_spic_{}_v1_rr1",
        "C2 E2 G2 B2 D3 F3 A3 C4 E4",
        0.69,
    ),
    "tremolo": ("Strings/Cello Section/trem/trem_{}_v1_1", "E1 G1 D2 F2 A2 C3 E3", 3.3),
    "mutedHorn": ("Brass/F Horn/mute/MOHorn_mute_{}_v1_1", "A#1 D#2 F2 C3 D#3", 3.16),
    "xylo": ("Percussion/Xylo/Xylo_Medium_{}_ff_01_far", "G3 C4 G4 C5 G5", 0.92),
    "organ": ("Keys/Organ/Quiet/NT5_Man3Quiet_{}_rr1", "122 128 134 140 146 152 158", 4.6),
    "swell": ("Keys/Upright Nr1/UR1_{}_pp_RR1", "G2 C3 G3 C4 G4 C5 G5", 2.3),
}
percussion = {
    "felt": "Percussion/BDrumNewhit_v1_rr1_Sum",
    "hand": "VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_hit_mp_1",
    "brush": "VSCO 1 Percussion/drums/other/ethnic/giant/hand/EthnicLargeHand_brush_1",
    "roll": "VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_softmall_p",
    "gong": "VSCO 1 Percussion/varMetal/Gong/gong_hit_mp",
    "anvil": "Percussion/Anvil_Hit1_v1_Sum",
    "cog": "Percussion/Ratchet1-Crank_v1_rr1_Sum",
    "chain": "Miscellania Raw/Misc 1/chain_grind",
    "stone": "Miscellania Raw/Misc 1/brick_scrape",
    "bubbles": "Miscellania Raw/Misc 1/bubbles",
    "block": "Percussion/LogDrumLo_MedM_v1_rr1_Sum",
    "shaker": "Percussion/Tamb1-Shake_v1_rr1_Sum",
}
props = {
    "open": "book_open",
    "close": "book_close",
    "paper": "book_flip_1",
    "page": "book_flip_3",
    "fabric": "cloth_1",
    "swish": "cloth_4",
    "purse": "handle_coins",
    "hinge": "creak_2",
    "click": "metal_click",
    "bolt": "metal_latch",
    "door": "door_close_1",
    "leather": "drop_leather",
}
surfaces = {
    "board": "impact_plank_medium",
    "oak": "impact_wood_medium",
    "pin": "impact_wood_light",
    "bell": "impact_bell_heavy",
    "glass": "impact_glass_light",
    "ice": "impact_glass_heavy",
    "cup": "impact_plate_light",
    "metal": "impact_metal_medium",
    "iron": "impact_metal_heavy",
    "sand": "footstep_grass",
    "snow": "footstep_snow",
    "step": "footstep_wood",
    "rock": "footstep_concrete",
}
beds = ["birds", "boat", "fireplace", "stream", "summer-night", "wind"]
parts = [
    (name, n, orchestra + pattern.format(n) + ".wav", duration)
    for name, (pattern, notes, duration) in instruments.items()
    for n in notes.split()
]
sounds = [
    (k, "", orchestra + v + ".wav", 4 if k in ("gong", "roll", "bubbles") else 2)
    for k, v in percussion.items()
]
sounds += [(k, "", rpg + v + ".ogg", 2) for k, v in props.items()]
sounds += [
    (k, "", impact + v + "_00" + str(i) + ".ogg", 1.8) for k, v in surfaces.items() for i in range(2)
]
sounds += [("splash", "", "shore.mp3", 0.93, 0.17), ("splash", "", "shore.mp3", 0.79, 2.74)]
sounds += [(k, "", blanket + k + ".ogg", 15) for k in beds]


def download(item):
    path = item[2]
    if path == "shore.mp3":
        return dest.parent / "still-water" / path
    file = cache / Path(path).name
    if not file.exists():
        try:
            data = urlopen("https://raw.githubusercontent.com/" + quote(path), timeout=60).read()
            file.write_bytes(data)
        except Exception as e:
            raise RuntimeError(path) from e
    return file


rate = 32000


def edit(item):
    key, n, _, limit, *start_time = item
    samples, sr = sf.read(download(item), always_2d=True)
    mono = samples.mean(axis=1)
    # Reject DC and subsonic noise. Do this before trimming so the room
    # noise in soft attacks never determines the onset of a note.
    cutoff = 26 if key in ("bass", "felt", "cello", "piano", "gong", "hand") else 55
    y = signal.sosfilt(signal.butter(3, cutoff, fs=sr, btype="highpass", output="sos"), mono)
    if start_time:
        start = round(sr * start_time[0])
        y = y[start:]
    elif key not in beds:
        threshold = max(abs(y)) * (0.022 if n else 0.01)
        start = max(0, np.argmax(abs(y) > threshold) - int(0.006 * sr))
        y = y[start:]
    y = signal.resample_poly(y[: round(limit * sr)], rate, sr)
    if key == "swell":
        # Bring the piano resonance in backwards, without the hammer attack.
        y = y[round(0.07 * rate) :][::-1].copy()
        y[: rate // 3] *= np.linspace(0, 1, rate // 3)
        y[-rate // 8 :] *= np.linspace(1, 0, rate // 8)
    elif key in beds:
        # Fold the first second over the end. Join the last sample to the
        # next point in the original recording, without a dip at the loop.
        t = np.linspace(0, np.pi / 2, rate)
        y[-rate:] = y[-rate:] * np.cos(t) + y[:rate] * np.sin(t)
        y = y[rate:]
    else:
        fade = min(len(y) // 4, int(rate * (0.27 if n else 0.075)))
        attack = 820 if key == "splash" else 32
        y[:attack] *= np.linspace(0, 1, attack)
        y[-fade:] *= np.linspace(1, 0, fade)
    # Match short-term power, leaving more headroom for transient hits.
    size = min(len(y), round(rate * (0.28 if n else 0.08)))
    rms = np.sqrt(signal.fftconvolve(y * y, np.ones(size) / size, mode="valid").max())
    y *= min(0.86 / max(abs(y)), (0.17 if n else 0.21) / rms)
    return y


def write(name, items):
    """Encode some recordings as one file. Return where each of them starts."""
    cursor, regions, samples = 0, [], []
    pad = np.zeros(round(0.09 * rate))
    for item, y in zip(items, map(edit, items)):
        key, n, *_ = item
        samples.extend([pad, y])
        cursor += len(pad)
        pitch = 0
        if key == "organ":
            # The quiet manual is numbered chromatically starting at C2.
            pitch = 36 + int(n) - 122
        elif n:
            pitch = 12 * ((1 if key in ("harp", "piano", "solo", "swell") else 2) + int(n[-1]))
            pitch += [0, 2, 4, 5, 7, 9, 11]["CDEFGAB".index(n[0])] + ("#" in n)
            if key == "xylo":
                pitch += 0.13  # Measured about 13 cents sharp.
        regions.append([pitch, cursor, len(y)])
        cursor += len(y)
    samples.append(pad)
    path = dest / (name + ".mp3")
    path.parent.mkdir(exist_ok=True, parents=True)
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-f",
            "f32le",
            "-ar",
            str(rate),
            "-ac",
            "1",
            "-i",
            "pipe:0",
            "-c:a",
            "libmp3lame",
            "-q:a",
            "2",
            "-y",
            str(path),
        ],
        input=np.concatenate(samples).astype("<f4").tobytes(),
        check=True,
    )
    return regions


def named(items, regions):
    lookup = {}
    for (key, *_), region in zip(items, regions):
        lookup.setdefault(key, []).append(region)
    return lookup


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="Directory for downloaded source recordings")
    cache = parser.parse_args().cache
    cache.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(download, parts + sounds))
    short = [item for item in sounds if item[0] not in beds]
    recordings = {
        "rate": rate,
        "instruments": {
            name: write("instruments/" + name, [item for item in parts if item[0] == name])
            for name in instruments
        },
        "effects": named(short, write("effects", short)),
        "field": {
            item[0]: write("field/" + item[0], [item])[0] for item in sounds if item[0] in beds
        },
    }
    (dest / "samples.json").write_text(json.dumps(recordings, separators=(",", ":")) + "\n")
