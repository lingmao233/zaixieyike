"""Render every first-break take through the Web Audio mix with fixed settings.

Needs Playwright, Chrome, NumPy and SciPy. Run after node zaixieyike/build_web.mjs.
These are electrical signal levels before the speaker, not measurements of SPL.
"""
import base64
import os
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright
from scipy.signal import butter, resample_poly, sosfilt

from preview import preview

PLAYER = Path(__file__).resolve().parents[1] / "zaixieyike" / "web" / "playback.js"
RENDER = r"""
async ({rate,soundLevel,family,pitch})=>{
 const interval=.55;
 const offline=new OfflineAudioContext(1,Math.round(interval*rate*4),rate);
 // Suppress device listeners and route the unmodified mix to an offline sink.
 const mini=true,soundOn=true,window={AudioContext:function(){return offline}};
 const create=offline.createBufferSource.bind(offline);
 let at=0;
 offline.createBufferSource=()=>{
  const source=create(),start=source.start.bind(source);
  source.start=()=>start(at);
  return source
 };
 /* player */
 playback.unlock();
 if(playback.context!==offline)throw Error('unexpected output');
 const random=Math.random;
 try{
  for(let i=0;i<4;i++){
   at=(i+.045)*interval;
   // Select consecutive takes despite repeat avoidance. Keep pitch jitter neutral.
   const choices=[i===0?.01:(i-.5)/3,.5];
   Math.random=()=>choices.shift();
   if(!playback.play(family,1,{priority:3,pitch}))throw Error('missing voice')
  }
 }finally{Math.random=random}
 const audio=await offline.startRendering();
 const bytes=new Uint8Array(audio.getChannelData(0).buffer);
 let s='';
 for(let i=0;i<bytes.length;i+=24000)s+=String.fromCharCode(...bytes.subarray(i,i+24000));
 return btoa(s)
}
"""


def levels(y, rate):
    def rms50(x):
        width = round(.05 * rate)
        energy = np.r_[0., np.cumsum(x*x)]
        return np.sqrt(np.max(energy[width:] - energy[:-width]) / width)

    band = butter(4, (1800, 8000), fs=rate, btype='bandpass', output='sos')
    values = [rms50(y), rms50(sosfilt(band, y)), np.max(np.abs(resample_poly(y, 4, 1)))]
    assert min(values) > 0
    return 20 * np.log10(values)


def verify(page):
    render = RENDER.replace("/* player */", PLAYER.read_text(encoding="utf-8"))
    total = 0
    peaks = []
    for rate in (44100, 48000):
        for family in ("shell", "snap"):
            for pitch in (.84, .965, 1., 1.06, 1.21):
                prev = None
                for level in (1, 2, 3):
                    args = dict(rate=rate, family=family, pitch=pitch, soundLevel=level)
                    raw = base64.b64decode(page.evaluate(render, args))
                    clips = np.frombuffer(raw, dtype='<f4').reshape(4, -1).astype(float)
                    v = np.array([levels(y, rate) for y in clips])
                    assert np.all(np.isfinite(v)) and np.all(v[:, 2] < 0), (args, v)
                    if prev is not None:
                        assert np.all(v[:, :2] > prev[:, :2]), (args, prev, v)
                    prev = v
                    if rate == 48000 and pitch == .965:
                        print(f"{family:5} level {level}   RMS50 {v[:,0].mean():.2f} dBFS"
                              f"   1.8-8 kHz RMS50 {v[:,1].mean():.2f} dBFS")
                    peaks.extend(v[:, 2])
                    total += len(v)
    print(f"PASS {total} renders, highest 4x interpolated peak {max(peaks):.2f} dBTP")


if __name__ == "__main__":
    with sync_playwright() as p, preview() as url:
        browser = p.chromium.launch(channel=os.environ.get("CHROME_CHANNEL", "chrome"))
        page = browser.new_page(service_workers="block")
        page.goto(url)
        verify(page)
        browser.close()
