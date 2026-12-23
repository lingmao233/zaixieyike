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


def frames(ms, rate=RATE):
    return round(rate * ms / 1000)


def envelope(y, attack, release, rate=RATE):
    for tail, ms in ((y, attack), (y[::-1], release)):
        n = min(frames(ms, rate), len(y) // 2)
        tail[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    return y


def cut(name, at, duration, speed=100, low=135, high=9400, rate=RATE):
    """A layer starts just before the measured transient. Avoid linear fades over it."""
    start = round(at * 44.1)
    x = master(name)[start:start + round(duration * 44.1)]
    y = resample_poly(x, rate * 100, 44100 * speed)
    filt = butter(2, (low, high), btype="bandpass", fs=rate, output="sos")
    y = envelope(sosfilt(filt, y), .65, min(32, duration * .27), rate)
    return y / max(1e-5, abs(y).max())


def set_attack(x, target, peak, rate):
    # Match the strongest 50 ms of the initial fracture. Shape the peaks
    # offline at 4x to leave headroom without adding playback lookahead.
    x = resample_poly(x, 4, 1)
    start = x[:frames(91, rate * 4)]
    n = frames(50, rate * 4)

    def intensity(gain):
        c = np.r_[0., np.cumsum(np.tanh(start*gain)**2)]
        return (c[n:] - c[:-n]).max()/n

    lo, hi = 0., 16.
    for _ in range(16):
        mid = (lo + hi)*.5
        if intensity(mid) < 10**(target/10):
            lo = mid
        else:
            hi = mid
    y = resample_poly(peak*np.tanh(x*hi), 1, 4)
    # The anti-aliasing filter can overshoot a short edge. Check the final
    # reconstructed signal as well as the stored int16 range in save().
    true_peak = abs(resample_poly(y, 4, 1)).max()
    return y * min(1., .96 / true_peak)


def write(key, take, *layers, peak=.83, drive=1.25):
    # Each layer is (start time in ms, relative level, samples).
    x = np.zeros(max(frames(t) + len(y) for t, _, y in layers))
    for t, gain, y in layers:
        x[frames(t):frames(t) + len(y)] += gain * y
    brittle = key in ('chip', 'crumb', 'crush', 'knock')
    if brittle:
        x = sosfilt(butter(2, 205, btype='highpass', fs=RATE, output='sos'), x)
    else:
        # Keep the filling rounder and quieter than a fresh break.
        body = sosfilt(butter(2, (250, 610), btype="bandpass", fs=RATE, output="sos"), x)
        notch = sosfilt(butter(2, (1030, 1760), btype="bandstop", fs=RATE, output="sos"), x)
        air = sosfilt(butter(1, 6600, btype="highpass", fs=RATE, output="sos"), x)
        mixed = .47 * x + .53 * notch + 1.12 * body + .52 * air
        if key == 'bag':
            mixed += .41 * sosfilt(butter(2, (1870, 2960), btype="bandpass", fs=RATE, output="sos"), x)
        x = mixed
    x = np.tanh(drive * x / abs(x).max())
    decay = {"chip": .50, "crumb": .52, "crush": .56, "knead": .49,
             "cream": .47, "juice": .44, "lift": .58}.get(key, .28)
    x *= 1 - decay * np.clip((np.linspace(0, 1, len(x)) - .19) / .81, 0, 1)
    save(key, take, envelope(x * (peak / abs(x).max()), .35, 12 if brittle else 15), RATE)


def save(key, take, x, rate):
    if not np.isfinite(x).all() or abs(x).max() >= 1:
        raise ValueError(f"invalid PCM level in {key}{take}")
    target = ROOT / "foley" / f"{key}{take}.wav"
    with wave.open(str(target), "wb") as out:
        out.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        out.writeframes(np.rint(x * 32767).astype("<i2").tobytes())


def break_shell(i, key, hit, fold, core, flakes, tail, speed, pause):
    # Only the eight dominant fractures need the source rate. Keep the high
    # tick that comes before failure and the much quieter, irregular run of
    # flakes after it. None of this runs while handling the user's touch.
    thin = key == 'snap'
    grain = (5986, 6072, 6363, 6521)[i]
    core_level = (.17, .28, .21, .15)[i] * (.65 if thin else 1)
    begin = (12 if thin else 22) + (i % 3)*2
    high = 15700
    rate = 44100
    layers = [
        # One 5–10 ms stress tick, then the thumb drives through the shell.
        (0, .34, 'dry', (109, 246, 646, 109)[i], 18, speed, 4800, 7500),
        (begin, .76, 'dry', flakes, 32, speed-4, 2360, high),
        (begin+2, .39, 'mix', fold, 44, speed, 1520, high),
        (begin+1, core_level, 'mix', core, 38, 89, 245, 495),
        (begin+3, .19, 'wax', 3157, 20, 104-i*3, 680, 1660),
        (begin+13+i, .61, 'dry', hit, 43, speed+4, 1950, 6150),
        (begin+15, .49, 'mix', (175, 1935, 120, 1519)[i], 40, 103, 2180, 3800),
        (begin+19, .58, 'wax', grain, 41, speed-6, 4500, 7450),
        (begin+30, .17, 'dry', 1371, 42, speed-5, 1900, 8300),
        (begin+43, .055, 'mix', tail, 75, 95, 460, 8900),
        (begin+72, .14, 'wax', 6271, 37, 91, 710, high),
        # Most of the shell is already at rest. Small flakes break separately.
        (pause, .15, 'mix', tail, 79, speed-7, 460, 9400),
        (pause+8+i*2, .20, 'dry', (355, 727, 1372, 874)[i], 42, speed, 480, 11750),
        (pause+25+i*2, .27, 'dry', (392, 1590, 473, 192)[i], 50, speed-4, 1440, 9200),
        (pause+54+i*3, .26, 'wax', (2520, 5986, 6072, 6363)[i], 37, speed, 360, 9600),
        (pause+78+i*3, .46, 'dry', (247, 473, 392, 191)[i], 36, speed+3, 1600, high),
        (pause+113+i*4, .31, 'dry', (646, 726, 109, 1590)[i], 38, speed+1, 720, 12500),
        (pause+122+i*4, .09, 'wax', (6272, 6520, 2020, 5986)[i], 50, 107, 260, 9800),
    ]
    x = np.zeros(frames(pause+210, rate))
    for t, weight, *args in layers:
        y = cut(*args, rate=rate)
        start = frames(t, rate)
        x[start:start+len(y)] += weight*y
    # Very short, damped reflections from the film and yielding core.
    # Keep the gap quiet instead of carrying the signal into the next gesture.
    dry = x.copy()
    for time, level in ((.75, .19), (2.9, -.12), (6.2, .09), (11.3, .06), (21.6, -.035)):
        offset = frames(time, rate)
        x[offset:] += level * dry[:-offset]
    x = x[:np.flatnonzero(x)[-1] + 2]
    x = set_attack(x / abs(x).max(), -10.45 if thin else -10.15, .85, rate)
    save(key, i, x, rate)


def main():
    (ROOT / "foley").mkdir(exist_ok=True)
    for i, (tap, soft) in enumerate([(126, 354), (231, 315), (343, 139), (177, 76)]):
        # Finger pressure on film, without knocking the toy on a hard surface.
        write("knock", i, (0, .76, cut("mix", tap-3, 51, 105, 1070, 8800)),
              (0, .28, cut("wax", (5987, 6072, 6363, 6521)[i], 61, 100, 460, 7600)),
              peak=.62, drive=1.3)
        write("press", i, (0, .7, cut("wet", soft, 92, 122, 190, 2200)),
              (4, .24, cut("mix", (123, 1850, 2707, 219)[i], 72, 87, 400, 5200)), peak=.56)

    for i, (hit, fold, core, flakes, tail, speed, pause) in enumerate([
        (191, 780, 907, 474, 123, 97, 171), (391, 643, 781, 247, 176, 101, 148),
        (473, 491, 426, 392, 1936, 93, 176), (355, 852, 907, 191, 229, 99, 154)
    ]):
        break_shell(i, 'shell', hit, fold, core, flakes, tail, speed, pause)
        break_shell(i, 'snap', flakes, tail, core, hit, fold, speed+8, round(pause*.67))

    # Individual chips are short and leave space between contacts.
    for i, (chip, grit) in enumerate([(192, 296), (392, 530), (474, 123), (573, 416),
                                       (874, 1481), (1372, 229), (1591, 643), (355, 1848)]):
        write("chip", i, (0, .88, cut("dry", chip, 45, 96 + i * 3, 380, 9900)),
              (9+i*3, .35, cut("mix", grit, 65, 99, 480, 9200)), peak=.84, drive=1.36)
        if i < 4:
            write("crumb", i, (0, .91, cut("mix", grit, 98, 93, 240, 8350)),
                  (5, .82, cut("dry", chip, 55, 95, 300, 9590)),
                  (111+i*5, .57, cut("dry", (873, 726, 355, 473)[i], 92, 87, 320, 9460)),
                  peak=.87, drive=1.65)
    # Broken wax being pressed into the filling, progressively softer. The
    # reference recording is not sampled. All layers come from FILES above.
    for i, (roll, clay, grit) in enumerate([(642, 272, 5988), (853, 312, 6360),
                                            (1171, 402, 6072), (1539, 1073, 6274),
                                            (1937, 76, 4977), (473, 136, 6670)]):
        write("crush", i, (0, .46, cut("mix", roll, 64, 99, 420, 9600)),
              (0, .15, cut("wet", clay, 94, 95, 230, 2100)),
              (4, .81, cut("dry", (647, 192, 355, 473, 874, 1372)[i], 52, 97, 400, 9650)),
              (33+i*9, .63, cut("wax", grit, 105, 102, 630, 9800)),
              (78+i*6, .34, cut("mix", (121, 176, 234, 416, 1481, 1937)[i], 72, 98, 620, 8600)),
              drive=1.55)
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
