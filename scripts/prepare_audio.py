"""Prepare the 22.05 kHz mono sound bank.

1. The 72 inherited recordings in audio-original/ are peak-normalised to -2.2 dBFS
   so they are actually audible on phone speakers (their original peaks were only 0.16-0.23).
2. Two Seedance Sound Workshop recordings (task #42 shell crack, #43 creamy squish) are
   converted to 22.05 kHz mono, trimmed/faded, normalised, and each gets a pitch/time
   variation so the game's existing A/B alternation works without ever missing a buffer.

Run from the workspace root:
    python scripts/prepare_audio.py
Requires imageio-ffmpeg (bundled FFmpeg) or ffmpeg on PATH; Python Pillow not needed here.
"""
from __future__ import annotations

import math
import shutil
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "zaixieyike" / "audio"
ORIGINAL = ROOT / "zaixieyike" / "audio-original"
SOURCE = ROOT / "zaixieyike" / "sounds-source"


def read_mono(path: Path) -> tuple[list[int], int]:
    with wave.open(str(path), "rb") as w:
        assert w.getsampwidth() == 2, path
        rate = w.getframerate()
        channels = w.getnchannels()
        raw = w.readframes(w.getnframes())
    values = list(struct.unpack("<%dh" % (len(raw) // 2), raw))
    if channels > 1:
        values = [round(sum(values[i:i + channels]) / channels) for i in range(0, len(values), channels)]
    return values, rate


def write_mono(path: Path, samples: list[int], rate: int = 22050) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(struct.pack("<%dh" % len(samples), *samples))


def peak_normalise(samples: list[int], target: float) -> list[int]:
    peak = max(1, max(abs(v) for v in samples))
    gain = (target * 32767.0) / peak
    out = []
    for v in samples:
        x = int(round(v * gain))
        # Soft-knee safeguard against any inter-sample overshoot; normally a plain scale.
        if x > 32767:
            x = 32767
        elif x < -32768:
            x = -32768
        out.append(x)
    return out


def ffmpeg_exe() -> str:
    candidates = [shutil.which("ffmpeg")]
    try:
        import imageio_ffmpeg
        candidates.append(imageio_ffmpeg.get_ffmpeg_exe())
    except Exception:
        pass
    for c in candidates:
        if c and Path(c).exists():
            return c
    raise RuntimeError("ffmpeg not found (install imageio-ffmpeg or put ffmpeg on PATH)")


def convert(cmd: list[str], out: Path) -> None:
    subprocess.run(cmd, check=True)


def main() -> None:
    ff = ffmpeg_exe()
    temp = Path(tempfile.mkdtemp(prefix="nienie-audio-"))
    assert ORIGINAL.exists(), "audio-original backup is missing"

    # 1) Normalise the inherited bank. Keep duration and sample rate identical; only gain changes.
    normalised = 0
    for src in sorted(ORIGINAL.glob("*.wav")):
        values, rate = read_mono(src)
        out = peak_normalise(values, 0.78)        # -2.2 dBFS peak; +~12 dB over the originals
        write_mono(AUDIO / src.name, out, rate)
        normalised += 1
    print(f"normalised {normalised} inherited recordings to peak 0.78")

    # 2) Seedance task #42: crisp wax-shell crackle. Convert to 22.05k mono, trim the quiet tail, fade.
    tasks = [
        # name, source, filter chain, max seconds, target peak
        ("crisp", SOURCE / "seedance-task42-crack.wav",
         "afade=t=in:st=0:d=0.005,afade=t=out:st=1.76:d=0.14", 1.92, 0.97),
        ("crisp1", SOURCE / "seedance-task42-crack.wav",
         "asetrate=22050*1.085,aresample=22050,afade=t=in:st=0:d=0.005,afade=t=out:st=1.57:d=0.12", 1.72, 0.95),
        ("squishy", SOURCE / "seedance-task43-squish.wav",
         "afade=t=in:st=0:d=0.006,afade=t=out:st=1.69:d=0.12", 1.82, 0.94),
        ("squishy1", SOURCE / "seedance-task43-squish.wav",
         "asetrate=22050*0.955,aresample=22050,afade=t=in:st=0:d=0.006,afade=t=out:st=1.72:d=0.12", 1.84, 0.92),
    ]
    for name, src, chain, max_sec, target in tasks:
        raw = temp / (name + ".wav")
        convert([ff, "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
                 "-ac", "1", "-ar", "22050", "-sample_fmt", "s16", "-af", chain,
                 "-t", str(max_sec), "-f", "wav", str(raw)], raw)
        values, rate = read_mono(raw)
        write_mono(AUDIO / (name + ".wav"), peak_normalise(values, target), rate)
        seconds = len(values) / rate
        peak = max(abs(v) for v in values) / 32768
        rms = math.sqrt(sum((v / 32768) ** 2 for v in values) / len(values))
        print(f"built {name}.wav  {seconds:.2f}s  peak={peak:.2f}  rms={rms:.3f}")

    shutil.rmtree(temp, ignore_errors=True)
    print("done")


if __name__ == "__main__":
    main()
