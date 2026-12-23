"""Compare the same two-finger trajectory on two self-contained builds.

Run on an otherwise idle machine. Work time measures update + redraw, not the
browser's later GPU composition or touchscreen-to-photon delay. The animation
frame intervals depend on the host refresh rate and graphics backend.
"""
from argparse import ArgumentParser
from pathlib import Path
import json
import os
from playwright.sync_api import sync_playwright
from preview import DIST

BENCH = """
async ([id,duration])=>{
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const t0=performance.now();choose(id);
 const selection=performance.now()-t0;
 await frame();await frame();
 const times=[],work=[],surface=[];
 const restore={update,redraw,rebuild};
 let began;
 update=(...args)=>{began=performance.now();return restore.update(...args)};
 redraw=(...args)=>{
  const r=restore.redraw(...args);
  if(began!=null){work.push(performance.now()-began);began=null}
  return r
 };
 rebuild=(...args)=>{
  const before=performance.now(),result=restore.rebuild(...args);
  surface.push(performance.now()-before);return result
 };
 const start=performance.now();
 press(7,156,216);press(8,276,216);
 let prev=start,t;
 do{
  await frame();
  const clock=performance.now();t=clock-start;
  const x=216+Math.sin(t*.0058)*92,y=216+Math.sin(t*.0097)*70;
  move(7,x,y,.58);move(8,432-x,432-y,.48);
  times.push(clock-prev);prev=clock;
 }while(t<duration);
 ({update,redraw,rebuild}=restore);
 lift(7);lift(8);
 const q=arr=>{
  const v=arr.slice().sort((a,b)=>a-b);
  const at=f=>+v[Math.min(v.length-1,Math.floor(f*v.length))].toFixed(2);
  return {p50:at(.5),p95:at(.95),max:at(1)}
 };
 if(!broken||!work.length||!surface.length)throw Error('No interaction at '+id);
 const kernel=typeof surfaceKernel!=='undefined'&&surfaceKernel;
 const backend=!kernel?'JS':kernel.gpu?.canvas===kernel.canvas?'WebGL2':kernel.simd?'WASM SIMD':'WASM';
 return {id,mode,backend,canvas:board.width,selection:+selection.toFixed(1),frames:times.length,
         fps:+(1000*times.length/t).toFixed(1),frame:q(times),work:q(work),rebuild:q(surface)}
}
"""


def main():
    parser = ArgumentParser()
    parser.add_argument("--build", type=Path, default=DIST / "index.html")
    parser.add_argument("--duration", type=int, default=3200, help="ms per item")
    parser.add_argument("--cpu", type=int, default=1, help="Chromium CPU slowdown factor")
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--items", default="0,1,10,25,0")
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.webkit and args.cpu != 1:
        parser.error("CPU throttling needs Chromium")
    with sync_playwright() as p:
        browser = p.webkit.launch() if args.webkit else p.chromium.launch(channel=os.environ.get("CHROME_CHANNEL", "chrome"))
        context = browser.new_context(**p.devices["iPhone 13"], locale="zh-CN", service_workers="block")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        if args.cpu > 1:
            context.new_cdp_session(page).send("Emulation.setCPUThrottlingRate", {"rate": args.cpu})
        page.add_init_script("localStorage.setItem('squeeze.level','0');localStorage.setItem('squeeze.sound','0')")
        page.goto(args.build.resolve().as_uri())
        # Warm the JIT and the canvas before measuring sustained motion.
        page.evaluate(BENCH, [0, 1100])
        result = {"browser": "WebKit" if args.webkit else "Chromium", "version": browser.version,
                  "viewport": page.evaluate("()=>[innerWidth,innerHeight,devicePixelRatio]"),
                  "emulation": "Playwright iPhone 13", "duration": args.duration, "cpu": args.cpu, "samples": []}
        print(result["browser"], browser.version, "CPU slowdown", args.cpu)
        print("id mode backend stage | selection | work p50 p95 | surface p50 p95 | rAF p50 p95 | fps")
        for item in args.items.split(","):
            r = page.evaluate(BENCH, [int(item), args.duration])
            result["samples"].append(r)
            print(r["id"], r["mode"], r["backend"], r["canvas"], "|", r["selection"], "|", r["work"]["p50"], r["work"]["p95"],
                  "|", r["rebuild"]["p50"], r["rebuild"]["p95"],
                  "|", r["frame"]["p50"], r["frame"]["p95"], "|", r["fps"], flush=True)
        assert not errors, errors
        if args.out:
            args.out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        browser.close()


if __name__ == "__main__":
    main()
