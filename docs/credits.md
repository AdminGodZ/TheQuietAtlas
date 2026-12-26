# Music and recording credits

Enable sound with the speaker control. The observatory, the open atlas and all 27 islands have separate scores. Each location has its own ensemble, rhythm, order of sections and closing phrase. The outgoing score and its reverb fade together before the next ensemble starts. Web Audio plays the parts from locally served MP3 files, one for each instrument. The recordings load only after sound is enabled, and each place loads only the ones it uses. Still Water also loads its own shore loop. The score softens during pitched clues, and turning pages keeps the atlas theme playing. Hidden tabs suspend audio.

## Recordings

- The instruments and percussion come from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE), recorded by Sam Gossner and Simon Dalzell, with sample editing by Elan Hickler (CC0).
- The interaction recordings are from Kenney’s [RPG Audio](https://kenney.nl/assets/rpg-audio) and [Impact Sounds](https://kenney.nl/assets/impact-sounds) (CC0).
- The [Blanket field recordings](https://github.com/rafaelmardojai/blanket/blob/15b0f6c42e76f44493f2284e443eda75b3ca0671/SOUNDS_LICENSING.md) include birds by kvgarlic, boat by Falcet, stream by gluckose and wind by Félix Blume (CC0), plus fireplace by ezwa and summer night by Lisa Redfern (public domain). Short splashes also use the Still Water recording credited below.
- Still Water uses a trimmed, filtered loop of [Water lapping at shore on McClintock Bay](https://freesound.org/people/SoundsLikeYukon/sounds/758708/) by SoundsLikeYukon, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## Rebuilding the recordings

The audio files and their sample offsets are checked in. To rebuild them, use Python with numpy, scipy and soundfile, plus FFmpeg with libmp3lame. Run `python3 art/audio/recordings.py /path/to/sample-cache`. The first run downloads the selected recordings at pinned revisions. The regular game build does not need these tools.
