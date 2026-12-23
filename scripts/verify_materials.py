"""Render the authored material cues through the shipping Web Audio graph.

Requires the built HTML, Playwright, Chrome, NumPy and SciPy. No microphone or
network audio. --save writes the first take of each action for private review.
"""
from argparse import ArgumentParser
import base64
from collections import defaultdict
from hashlib import sha256
import os
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright
from scipy.io import wavfile
from scipy.signal import butter, resample_poly, sosfilt

from preview import preview
from verify_mix import PLAYER

RATE = 48000
SPAN = 34560
RENDER = r"""
async ({jobs,rate,span,soundLevel})=>{
 const offline=new OfflineAudioContext(1,jobs.length*span,rate);
 const mini=true,soundOn=true,window={AudioContext:function(){return offline}};
 const create=offline.createBufferSource.bind(offline);
 let at=0;
 offline.createBufferSource=()=>{
  const s=create(),start=s.start.bind(s);
  s.start=()=>start(at);
  return s;
 };
 /* player */
 playback.unlock();
 const random=Math.random;
 try {
  for (const [slot,[id,action,take]] of jobs.entries()){
   at=slot*span/rate;
   const cue=materialCue(id,action), key=cue.layers[0][0];
   // Each batch uses distinct routes. Neutralise pitch jitter and force a take.
   const sequence=[(take+.5)/foleyTakes[key].length,.5];
   Math.random=()=>sequence.shift();
   const duration=playback.play(key,action==='open'?1:.73,{cue,priority:3});
   if(!duration || duration>=1000*span/rate)throw Error('bad duration '+duration+' for '+cue.id);
  }
 } finally {Math.random=random}
 const rendered=await offline.startRendering();
 const bytes=new Uint8Array(rendered.getChannelData(0).buffer);
 let s='';
 for(let i=0;i<bytes.length;i+=24000)s+=String.fromCharCode(...bytes.subarray(i,i+24000));
 return btoa(s)
}
"""


def db(x):
    return 20 * np.log10(np.maximum(x, 1.e-8))


def render(page, level=2, save=None, tone="soft"):
    page.evaluate("t=>{soundTone=t}", tone)
    band = butter(4, (2800, 8700), btype="bandpass", fs=RATE, output="sos")
    high = []
    counts = page.evaluate("""()=>['open','rub'].map(action=>items.map((_,i)=>
      foleyTakes[materialCue(i,action).layers[0][0]].length))""")
    assert all(len(c) == 200 and min(c) >= 2 for c in counts)
    if save:
        save.mkdir(exist_ok=True, parents=True)
    script = RENDER.replace("/* player */", PLAYER.read_text(encoding="utf-8"))
    for action, sizes in zip(("open", "rub"), counts):
        levels, highs, onsets, peaks, found = [], [], [], [], set()
        stats = defaultdict(list)
        for take in range(max(sizes)):
            jobs = [[i, action, take] for i, n in enumerate(sizes) if n > take]
            # At most six simultaneous voices, the same cap as a real gesture.
            for start in range(0, len(jobs), 6):
                batch = jobs[start:start+6]
                encoded = page.evaluate(script, dict(jobs=batch, rate=RATE, span=SPAN, soundLevel=level))
                raw = np.frombuffer(base64.b64decode(encoded), dtype="<f4").reshape(len(batch), SPAN)
                for (i, _, variant), x in zip(batch, raw):
                    assert np.isfinite(x).all() and not x[-500:].any(), (i, variant, "tail")
                    peak = np.max(np.abs(resample_poly(x, 4, 1)))
                    assert .035 < peak < 1, (i, variant, peak)
                    peaks.append(db(peak))
                    onset = 1000 * np.flatnonzero(np.abs(x) > .15 * peak)[0] / RATE
                    if onset >= 18:
                        print("slow attack", i, action, variant, round(onset, 2))
                    onsets.append(onset)
                    pcm = np.rint(x * 32767).astype("<i2")
                    digest = sha256(pcm.tobytes()).digest()
                    assert digest not in found, (i, variant, "duplicate waveform")
                    found.add(digest)
                    e = np.r_[0., np.cumsum(x.astype(float)**2)]
                    n = RATE//20
                    val = db(np.sqrt(np.max(e[n:] - e[:-n])/n))
                    stats[i].append(val)
                    levels.append(val)
                    filtered = sosfilt(band, x)
                    e = np.r_[0., np.cumsum(filtered**2)]
                    highs.append(db(np.sqrt(np.max(e[n:] - e[:-n])/n)))
                    if save and variant == 0:
                        wavfile.write(save / f"{action}-{i:03d}.wav", RATE, pcm)
        quiet = min(stats, key=lambda k: min(stats[k]))
        spread = max(max(v)-min(v) for v in stats.values())
        high.append(np.median(highs))
        print(f"{tone} {action} level {level}: {len(found)} unique renders across {len(stats)} toys, "
              f"peak {max(peaks):.2f} dBTP, RMS50 {min(levels):.1f}..{max(levels):.1f} dBFS, "
              f"median {np.median(levels):.1f}, 2.8-8.7 kHz median {high[-1]:.1f}, quietest #{quiet}, "
              f"max take spread {spread:.2f} dB, onset p50/p95/max "
              f"{np.median(onsets):.2f}/{np.percentile(onsets,95):.2f}/{max(onsets):.2f} ms")
        assert len(stats) == 200 and max(onsets) < 18
        assert min(levels) > (-33 if level == 1 else -25)
    return high


if __name__ == "__main__":
    args = ArgumentParser()
    args.add_argument("--level", type=int, choices=(1, 2, 3), default=2)
    args.add_argument("--save", type=Path)
    args.add_argument("--tone", choices=("deep", "soft", "crisp", "all"), default="soft")
    opts = args.parse_args()
    with sync_playwright() as p, preview() as url:
        browser = p.chromium.launch(channel=os.environ.get("CHROME_CHANNEL", "chrome"))
        page = browser.new_page(service_workers="block")
        page.goto(url)
        if opts.tone == "all":
            tones = ["deep", "soft", "crisp"]
            bands = [render(page, opts.level, opts.save / t if opts.save else None, t) for t in tones]
            assert np.all(np.diff(bands, axis=0) > 0), bands
            print("PASS high-band medians increase from deep to soft to crisp for both actions")
        else:
            render(page, opts.level, opts.save, opts.tone)
        browser.close()
