"""Exercise every built-in toy in a real browser with a fixed simulation clock.

This checks the selected sounds and the rendered surface. verify_touch.py checks
live audio output, multi-touch, sensor permissions and interruption recovery.
"""
from argparse import ArgumentParser
from collections import Counter
import os
from statistics import median
from time import perf_counter

from playwright.sync_api import sync_playwright
from preview import preview

INIT = """
window.testTime=1900000000000;
Date.now=()=>testTime;
window.requestAnimationFrame=()=>1;
window.testNotes=[];
"""
PREPARE = """
() => {
 // Use a spy instead of playing hundreds of overlapping samples without
 // gestures. Verify PCM, switch cleanup and real playback in separate tests.
 level=0;playback.unlock=()=>{};
 playback.play=(key,volume)=>{
  const id=foleyTakes[key]?.[0];
  if(!id||!(volume>0))throw Error('Missing or silent foley '+key);
  testNotes.push(key);return soundLength[id]
 };
 return [items.length,!!surfaceKernel];
}
"""
RUN = """
id=>{
 testTime+=6000;testNotes.length=0;
 const before=performance.now();choose(id);
 const ms=performance.now()-before;
 const failures=[];
 if(fingers.size||ghosts.length||broken||opened||drops.length||pending.length)failures.push('stale state');
 if(scene.tiles.length>1024)failures.push('tile limit');
 for(const action of ['touch','open','chip','dent','rub','grit','squeeze','lift','collision']){
  const cue=materialCue(id, action);
  if(!cue.layers.every(([family])=>foleyTakes[family]?.length>=2))failures.push('bad mapping '+action);
 }
 // Some foods have a hole in the centre. Hit the nearest actual piece.
 const distance=p=>(p.x-216)**2+(p.y-216)**2;
 let target=zones.slice().sort((a,b)=>distance(a)-distance(b))[0];
 if(!target){
  let best=Infinity;
  for(let y=64;y<380;y+=6)for(let x=64;x<380;x+=6){
   const d=(x-216)**2+(y-216)**2;
   if(d<best&&scene.data[texel(x,y)+3]>160){best=d;target={x,y}}
  }
 }
 if(!target)throw Error('no target for '+id);
 const {x,y}=target;
 testTime+=120;testNotes.length=0;
 press(1,x,y);
 if(fingers.get(1)?.depth<.2)failures.push('first contact');
 testTime+=14;lift(1);update(testTime,14);
 if(!broken)failures.push('no yield');
 if(testNotes.length<2||!testNotes.includes(soundFor(id).hit))failures.push('missing material impact');
 if(testNotes.includes('camera')!==(soundFor(id).hit==='camera'))failures.push('stray shutter');
 if(!bodyReady)failures.push('no surface');
 const pressNotes=testNotes.join('+');
 testTime+=210;
 press(2,x,y);
 for(const step of [1,2,3,4]){
  testTime+=34;move(2,x+step*11,y+step*5,.66);update(testTime,34)
 }
 redraw(testTime);lift(2);
 if(fingers.size||!Number.isFinite(dxBag+dyBag+angle))failures.push('invalid gesture');
 for(const d of drops)if(!Number.isFinite(d.x+d.y+d.vx+d.vy))failures.push('invalid parcel');
 if(!rgba.data.some(v=>v))failures.push('empty pixels');
 return {id,mode,title:items[id][0],x,y,ms,pressNotes,failures}
}
"""


def run(browser, url, backend, preload):
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True,
                              is_mobile=True, service_workers="block")
    ctx.add_init_script(INIT + {
        "gpu": "",
        "wasm": "window.WebGL2RenderingContext=undefined;",
        "scalar": "window.WebGL2RenderingContext=undefined;WebAssembly.validate=()=>false;",
        "js": "window.WebAssembly=undefined;",
    }[backend])
    if preload:
        # Skip the idle delay, keeping the real worker, generation and transfers.
        ctx.add_init_script("""{
            const delay=window.setTimeout.bind(window);
            window.setTimeout=(f,t,...args)=>delay(f,t===220?0:t,...args);
        }""")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    count, accelerated = page.evaluate(PREPARE)
    assert count == 200 and accelerated == (backend != "js"), (count, accelerated)
    if backend == "gpu":
        page.wait_for_function("surfaceKernel.gpu.status==='ready'", polling=30, timeout=10000)
    if backend == "scalar":
        assert not page.evaluate("surfaceKernel.simd")
    records = []
    start = perf_counter()
    for i in range(count):
        if preload:
            if i in (0, 24):
                page.evaluate("id=>choose(id)", 23 if i == 0 else 199)
            page.wait_for_function("id=>nextArt.id===id||!nextArt.supported", arg=i,
                                   polling=12, timeout=5000)
            assert page.evaluate("nextArt.id") == i, f"Preload failed on item {i}"
        entry = page.evaluate(RUN, i)
        if preload and not page.evaluate("scene.food.el instanceof ImageBitmap"):
            entry["failures"].append("preloaded layers unused")
        if backend == "gpu" and not page.evaluate("surfaceKernel.canvas===surfaceKernel.gpu.canvas"):
            entry["failures"].append("unexpected GPU fallback")
        records.append(entry)
        if entry["failures"]:
            print("FAIL", entry)
        if (i + 1) % 50 == 0:
            print(i + 1, "/", count, round(perf_counter() - start, 1), "seconds", flush=True)
    times = sorted(q["ms"] for q in records)
    print("Engine", backend, "modes", len(set(q["mode"] for q in records)),
          "selection (ms) p50/p95", round(median(times), 1), round(times[int(len(times) * .95)], 1))
    print("Distinct contact/impact pairs", len(Counter(q["pressNotes"] for q in records)))
    print("Errors", errors[:4])
    ctx.close()
    return not errors and not any(q["failures"] for q in records)


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--backend", default="gpu", choices=["gpu", "wasm", "scalar", "js"])
    parser.add_argument("--preload", action="store_true", help="require OffscreenCanvas worker path for every toy")
    options = parser.parse_args()
    with sync_playwright() as p, preview() as address:
        browser = p.webkit.launch() if options.webkit else p.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome"))
        print("Browser", "WebKit" if options.webkit else "Chromium", browser.version)
        ok = run(browser, address, options.backend, options.preload)
        browser.close()
    print("PASS" if ok else "FAILED")
    raise SystemExit(int(not ok))
