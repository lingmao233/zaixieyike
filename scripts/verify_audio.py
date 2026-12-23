"""Check the shipping PCM clips. This measures leading samples, not device latency."""
from collections import defaultdict
from math import log10, sqrt
from pathlib import Path
from statistics import median
import struct
import wave

ROOT = Path(__file__).resolve().parents[1] / "zaixieyike"


def measure(path):
    with wave.open(str(path), "rb") as f:
        rate = f.getframerate()
        assert (f.getnchannels(), f.getsampwidth()) == (1, 2), path
        expected = 44100 if path.stem.rstrip("0123456789") in ("shell", "snap") else 22050
        assert rate == expected, path
        raw = f.readframes(f.getnframes())
    samples = [abs(x) for x, in struct.iter_unpack("<h", raw)]
    peak = max(samples)
    assert 0 < peak < 32767, path
    onset = next(i for i, x in enumerate(samples) if x >= peak * .15) * 1000 / rate
    rms = sqrt(sum(x * x for x in samples) / len(samples)) / 32768
    return onset, len(samples) * 1000 / rate, peak / 32768, 20 * log10(rms)


if __name__ == "__main__":
    bank = sorted((ROOT / "foley").glob("*.wav"))
    groups = defaultdict(list)
    starts = []
    seen = set()
    print("Mono PCM16, 44100 Hz fractures / 22050 Hz other clips. Onset = first sample reaching 15% of that clip's peak.")
    for clip in bank:
        data = clip.read_bytes()
        assert data not in seen, clip
        seen.add(data)
        info = measure(clip)
        onset, duration, peak, db = info
        assert onset < 15 and 25 < duration < 550 and peak > .25 and db > -40, clip
        groups[clip.stem.rstrip("0123456789")].append(info)
        starts.append(onset)
    rows = [row.split("\t") for row in (ROOT / "sound-design.tsv").read_text("utf-8").splitlines()
            if row and not row.startswith("#")]
    assert len(rows) == len(set(r[0] for r in rows)) == 200
    assert len(bank) == 215 and len(groups) == 67
    assert {key for r in rows for key in r[1:5]} <= groups.keys()
    for col in (1, 3):
        assert len({tuple(r[col:col+2]) for r in rows}) == len(rows)
    print("Family    Takes | duration ms | onset ms | peak dBFS | RMS dBFS")
    for key, variants in sorted(groups.items()):
        assert len(variants) >= 2
        ranges = []
        for i in (1, 0, 2, 3):
            values = [20 * log10(v[i]) if i == 2 else v[i] for v in variants]
            ranges.append(f"{min(values):.1f}..{max(values):.1f}")
        print(f"{key:10s}{len(variants):4d}  |", " | ".join(ranges))
    print(f"PASS {len(bank)} distinct clips. {sum(p.stat().st_size for p in bank)} bytes including WAV headers.")
    print(f"New median onset {median(starts):.2f} ms, max {max(starts):.2f} ms.")
    for name in ("crisp", "crisp1"):
        print(f"Previous {name}.wav onset {measure(ROOT / 'audio' / (name + '.wav'))[0]:.2f} ms.")
