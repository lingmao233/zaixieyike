"""Build the interactive mono sound bank from the four local Seed Audio WAVs.

Run once after editing the cuts: python scripts/make_foley.py (numpy, scipy).
No network, model access, randomisation or ffmpeg required. Times are in ms.
"""
from functools import lru_cache
from pathlib import Path
import wave

import numpy as np
from scipy.signal import butter, resample_poly, sosfilt

ROOT = Path(__file__).resolve().parents[1] / "zaixieyike"
RATE = 22050
FILES = {
    "wax": "seed-audio-01-wax.wav",
    "mix": "seed-audio-02-knead.wav",
    "dry": "seedance-task42-crack.wav",
    "wet": "seedance-task43-squish.wav",
}


@lru_cache(None)
def master(name):
    with wave.open(str(ROOT / "sounds-source" / FILES[name]), "rb") as src:
        assert src.getsampwidth() == 2 and src.getframerate() == 44100
        data = np.frombuffer(src.readframes(src.getnframes()), dtype="<i2")
        return data.reshape(-1, src.getnchannels()).mean(1) / 32768


def frames(ms):
    return round(RATE * ms / 1000)


def envelope(y, attack, release):
    for tail, ms in ((y, attack), (y[::-1], release)):
        n = min(frames(ms), len(y) // 2)
        tail[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    return y


def cut(name, at, duration, speed=100, low=135, high=9400):
    """A layer starts just before the measured transient. Avoid linear fades over it."""
    start = round(at * 44.1)
    x = master(name)[start:start + round(duration * 44.1)]
    y = resample_poly(x, 50, speed)
    filt = butter(2, (low, high), btype="bandpass", fs=RATE, output="sos")
    y = envelope(sosfilt(filt, y), .65, min(32, duration * .27))
    return y / max(1e-5, abs(y).max())


def write(key, take, *layers, peak=.83, drive=1.25):
    # Each layer is (start time, amplitude, signal). The drive controls crest
    # factor. Do this offline to avoid a compressor lookahead on the attack.
    x = np.zeros(max(frames(t) + len(y) for t, _, y in layers))
    for t, gain, y in layers:
        x[frames(t):frames(t) + len(y)] += gain * y
    # Bring out the wax body's short low-mid resonance and leave space
    # between the body and the brittle top. Keep the natural crest of each
    # snap. Hard saturation here sounds like a stream of identical impacts.
    body = sosfilt(butter(2, (250, 610), btype="bandpass", fs=RATE, output="sos"), x)
    notch = sosfilt(butter(2, (1030, 1760), btype="bandstop", fs=RATE, output="sos"), x)
    air = sosfilt(butter(1, 6600, btype="highpass", fs=RATE, output="sos"), x)
    # Highlight the individual flakes at phone-speaker frequencies. Leave
    # kneading darker so a bare filling doesn't sound like a new shell.
    edge = sosfilt(butter(2, (1870, 2960), btype="bandpass", fs=RATE, output="sos"), x)
    brittle = key in ("shell", "snap", "chip", "crumb", "crush", "bag")
    x = .47 * x + .53 * notch + 1.12 * body + .52 * air
    if brittle:
        x += .41 * edge
    x = np.tanh(drive * x / abs(x).max())
    # Pull the tail back under the next gesture, leaving a distinct snap at
    # the front. Especially important for overlapping two-finger gestures.
    decay = {"shell": .61, "snap": .64, "chip": .64, "crumb": .64,
             "crush": .51, "knead": .49, "cream": .47, "juice": .44, "lift": .58}.get(key, .28)
    x *= 1 - decay * np.clip((np.linspace(0, 1, len(x)) - .19) / .81, 0, 1)
    x = envelope(x * (peak / abs(x).max()), .35, 15)
    target = ROOT / "foley" / f"{key}{take}.wav"
    with wave.open(str(target), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(np.rint(x * 32767).astype("<i2").tobytes())


def main():
    (ROOT / "foley").mkdir(exist_ok=True)
    # Very short contact, different when touching an intact shell and soft clay.
    for i, (tap, soft, speed) in enumerate([(207, 354, 65), (426, 315, 61), (1019, 139, 78), (1187, 76, 69)]):
        write("knock", i, (0, .54, cut("wax", tap, 52, speed, 200, 4600)),
              (0, .44, cut("wet", soft, 71, 124, 225, 1600)), peak=.69, drive=1.25)
        write("press", i, (0, .7, cut("wet", soft, 92, 122, 190, 2200)),
              (4, .24, cut("mix", (123, 1850, 2707, 219)[i], 72, 87, 400, 5200)), peak=.56)

    # The first fracture has a short, weighty front and a cascade of smaller
    # splits. A denser stretch follows the first snap by only a few ms.
    for i, (at, roll, flakes, clay, speed) in enumerate([
        (2209, 781, 392, 312, 96), (3157, 907, 474, 73, 89),
        (2207, 1097, 192, 262, 114), (3157, 696, 573, 142, 103)
    ]):
        write("shell", i,
              (0, .8, cut("wax", at, 135, speed, 180, 8700)),
              (2, .89, cut("mix", roll, 349, 94, 155, 9650)),
              (14, .51, cut("dry", flakes, 265, 102, 460, 9800)),
              (8, .62, cut("wet", clay, 209, 91, 230, 2400)),
              peak=.91, drive=1.03)
        write("snap", i,
              (0, .95, cut("dry", flakes, 151, speed, 330, 8800)),
              (7, .51, cut("wax", at, 104, 114, 175, 5500)),
              (4, .6, cut("mix", roll, 245, 104, 185, 9600)), peak=.91, drive=1.13)

    # Each new cell breaks only once. Short isolated events work on fast drags.
    for i, (chip, grit) in enumerate([(192, 296), (392, 530), (474, 123), (573, 416),
                                       (874, 1481), (1372, 229), (1591, 643), (355, 1848)]):
        write("chip", i, (0, .75, cut("dry", chip, 102, 96 + i * 4, 380, 9900)),
              (2, .74, cut("mix", grit, 138, 99, 170, 9100)), peak=.82, drive=1.12)
        if i < 4:
            write("crumb", i, (0, .92, cut("mix", grit, 204, 86, 210, 6800)),
                  (21, .48, cut("dry", chip, 157, 93, 300, 9250)), peak=.84, drive=1.21)
    # Broken wax being pressed into the filling, progressively softer. The
    # reference recording is not sampled. All layers come from FILES above.
    for i, (roll, clay, grit) in enumerate([(642, 272, 5988), (853, 312, 6360),
                                            (1171, 402, 6072), (1539, 1073, 6274),
                                            (1937, 76, 4977), (473, 136, 6670)]):
        write("crush", i, (0, .83, cut("mix", roll, 325, 98, 185, 9600)),
              (8, .54, cut("wet", clay, 192, 95, 195, 4300)),
              (22, .37, cut("wax", grit, 324, 99, 400, 9900)), drive=1.31)
        write("knead", i, (0, .78, cut("wet", clay, 268, 93, 235, 3800)),
              (4, .30, cut("mix", roll, 261, 97, 210, 7200)),
              (15, .11, cut("wax", grit, 216, 86, 620, 7650)), peak=.74)
    for i, (soft, roll, bubble) in enumerate([(272, 1481, 1156), (313, 1848, 1665),
                                              (73, 1229, 1342), (138, 1426, 1154)]):
        write("cream", i, (0, .86, cut("wet", soft, 218, 116, 210, 4700)),
              (7, .28, cut("mix", roll, 200, 79, 170, 4900)),
              (32, .22, cut("wax", 4865, 173, 85, 400, 5800)), peak=.8, drive=1.75)
        write("pop", i, (0, .78, cut("wet", bubble, 85, 112 + i * 6, 220, 4700)),
              (2, .58, cut("mix", roll, 98, 105, 230, 7000)), peak=.8)
        write("juice", i, (0, .75, cut("mix", roll, 177, 102, 150, 6200)),
              (2, .64, cut("wet", soft, 187, 132, 200, 4800)),
              (29, .34, cut("wet", bubble, 91, 139, 220, 4300)), peak=.82)
        write("lift", i, (0, .69, cut("wax", (4912, 4051, 4866, 5673)[i], 104, 99, 260, 3800)),
              (1, .33, cut("mix", (2707, 2367, 2189, 1797)[i], 96, 103, 280, 6300)), peak=.61)
    for i, t in enumerate((124, 1711)):
        write("bag", i, (0, .63, cut("mix", t, 263, 107, 680, 8650)),
              (26, .4, cut("wax", 6072 + i * 335, 219, 119, 720, 8950)), peak=.77)
    clips = list((ROOT / "foley").glob("*.wav"))
    print(f"{len(clips)} clips, {sum(f.stat().st_size for f in clips):,} bytes")


if __name__ == "__main__":
    main()
