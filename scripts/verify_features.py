"""Regression checks for the tools, disabled APIs and resource interruptions."""
from argparse import ArgumentParser
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from preview import preview, DIST
from verify_touch import center, expect


def features(browser, device, url, shots):
    ctx = browser.new_context(**device, locale="zh-CN", service_workers="block")
    if shots:
        shots.mkdir(parents=True, exist_ok=True)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)
    page.goto(url)
    ev = page.evaluate

    def tap(selector):
        page.locator(selector).tap()

    def shot(name):
        if shots:
            page.screenshot(path=shots / (name + ".png"), scale="css")

    def check(predicate, message):
        expect(ev(predicate), message)

    page.wait_for_timeout(1100)
    shot("home")
    preloaded = ev("nextArt.id===1")
    tap("#next")
    if preloaded:
        check("scene.food.el instanceof ImageBitmap", "switch consumes cached bitmap")
    else:
        check("index===1", "synchronous switch available without prefetch")
    page.touchscreen.tap(*center(page))
    page.wait_for_function("broken>0")
    check("""()=>{
      const rect=board.getBoundingClientRect();
      press(9,201,187);
      for(let i=0;i<9;i++)fitStage(lastAction,33.4);
      const capped=stageScale;
      for(let i=0;i<6;i++)fitStage(lastAction,54);
      const slow=stageScale;
      const at=coords({clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2});
      lift(9);redraw(lastAction+420);
      return capped===2 && slow===1 && Math.abs(at[0]-216)<.01 && Math.abs(at[1]-216)<.01
             && board.width===864 && ctx.getTransform().a===2
    }""", "slow motion lowers only the stage resolution, then restores full detail")
    ev("window.pristine=scene;window.countTiles=scene.tiles.length")
    tap("#reset")
    check("scene===pristine && !broken && !ghosts.length && !drops.length && !bodyReady"
          " && scene.tiles.length===countTiles && scene.tiles.every(t=>!t.state&&!t.loose)"
          " && zones.every(z=>!z.burst)", "reset reuses only clean artwork")
    tap("#moreToggle")
    tap("#bagBtn")
    check("bagOpen", "tear film")
    page.wait_for_timeout(520)
    check("!tornFilm", "release torn film")
    tap("#bagBtn")
    check("isBagged()", "restore pouch")
    tap("#topBtn")
    check("toppingOpen && !dualMode", "toppings have independent input")
    shot("toppings")
    rects = ev("""()=>['toppingBar','tools'].map(k=>{const r=$(k).getBoundingClientRect();return [r.top,r.bottom]})""")
    expect(rects[0][1] < rects[1][0], "topping and tools panels do not overlap")
    for i in range(6):
        page.locator("#toppingChoices button").nth(i).tap()
        tap("#shakeOnce")
        check("toppingItems.length>0", "sprinkle topping " + str(i + 1))
        tap("#clearTop")
        check("!toppingItems.length", "clear topping " + str(i + 1))
    tap("#finishTop")
    check("!activeTopping && !toppingOpen", "return to normal touch")
    tap("#diyBtn")
    shot("settings")
    tap("#fills button:nth-child(3)")
    tap("#viscosity button:last-child")
    tap("#threads button:nth-child(2)")
    tap("#bubbles button:last-child")
    tap("#swirlBtn")
    check("diyState.fillHex && diyState.viscosity===2 && diyState.bubbles===2"
          " && diyState.thread!=='none' && drops.length>0", "viscosity, thread, bubbles and colour swirl")
    tap("#innerReset")
    tap("#done")
    tap("#makeBtn")
    page.locator("#diyName").fill("薄荷星星")
    tap("#studioShapes button:nth-child(2)")
    tap("#studioShellStyles button:last-child")
    tap("#studioDarkToggle")
    tap("#studioBagToggle")
    for field, name in [("studioShellFile", "shellImg"), ("studioInnerFile", "innerImg")]:
        page.locator("#" + field).set_input_files(str(DIST / "icon-192.png"))
        page.wait_for_function(f"!!studioState.{name}")
    shot("studio")
    tap("#studioSave")
    check("index===200 && items.length===201 && recipe.hit==='wax' && customMedia.has(200)"
          " && scene.diyApplied && isDarkItem(200)", "save a dark DIY toy with both image layers")
    tap("#toolsCollapse")
    page.touchscreen.tap(*center(page))
    page.wait_for_function("broken>0 && bodyReady")
    page.wait_for_timeout(300)
    shot("custom")
    tap("#next")
    check("index===24 && !scene.diyApplied && !broken", "DIY layers do not leak")
    tap("#album")
    page.locator("#seriesNav button").last.tap()
    tap("#cards .tile")
    check("index===200 && scene.diyApplied", "album restores same-session artwork")
    page.reload()
    check("index===200 && items.length===201 && items[index][0]==='薄荷星星' && recipe.hit==='wax'",
          "saved custom recipe survives restart")
    tap("#album")
    page.locator("#seriesNav button").nth(4).tap()
    tap("#randomBtn")
    check("index!==200 && playing()", "random selection")
    expect(not errors, "no tool errors " + str(errors[:3]))
    ctx.close()


def layout(browser, device, url):
    ctx = browser.new_context(**device, locale="zh-CN", service_workers="block")
    page = ctx.new_page()
    page.goto(url)
    page.evaluate("soundOn=false;level=0;choose(97)")
    sizes = [(320, 480), (320, 568), (360, 640), (375, 667), (390, 664), (390, 844),
             (414, 736), (430, 932), (480, 320), (568, 320), (667, 310), (740, 266),
             (844, 390), (912, 440), (768, 1024), (1024, 768), (1440, 900)]
    for width, height in sizes:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(85)
        failures = page.evaluate("""()=>{
 const failures=[];
 function rect(selector){return document.querySelector(selector).getBoundingClientRect()}
 function separate(a,b){
   const p=rect(a),q=rect(b);
   const w=Math.round(Math.min(p.right,q.right)-Math.max(p.left,q.left)),h=Math.round(Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top));
   if(Math.min(w,h)>0)failures.push(a+' overlaps '+b+' by '+Math.min(w,h)+'px')
 }
 function reachable(s){
  for(const button of document.querySelectorAll(s)){
   const p=button.getBoundingClientRect();
   const hit=document.elementFromPoint(p.x+p.width/2,p.y+p.height/2);
   if(p.width<=0||p.height<=0||!button.contains(hit)||p.bottom>innerHeight+.5||p.top<-.5||p.x<-.5||p.right>innerWidth+.5)
    failures.push(button.id+' covered ('+Math.round(p.x)+','+Math.round(p.y)+')')
  }
 }
 separate('header','#board');separate('#board','#guide');separate('#guide','#quickTools');separate('#quickTools','footer');
 reachable('#soundToggle,#moreToggle,#next,#reset,#buzz,#album,#surface');
 setToolsOpen(true);
 separate('#guide','#tools');separate('#tools','footer');
 $('topBtn').click();
 separate('#board','#toppingBar');separate('#toppingBar','header');separate('#toppingBar','#tools');
 reachable('#tools button,#toppingBar button');
 setToolsOpen(false);
 settings();reachable('#done');$('settings').close();
 openStudio();reachable('#studioClose,#studioSave');closeStudio();
 return failures
}""")
        assert not failures, (width, height, failures)
    ctx.close()
    print(f"PASS controls and dialogs reachable at {len(sizes)} sizes")


def media_fallback(browser, device, url):
    for mode in ["missing", "frozen"]:
        ctx = browser.new_context(**device, service_workers="block")
        ctx.add_init_script("""
          window.plays=[];window.htmlMedia=[];
          Object.defineProperty(HTMLMediaElement.prototype,'volume',{get(){return 1},configurable:true});
          const original=HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play=function(){
             if(!htmlMedia.includes(this)){
               htmlMedia.push(this);
               this.addEventListener('playing',()=>plays.push([this.duration,this.volume,this.src.startsWith('blob:')]))
             }
             return original.call(this);
          };
        """ + ("""
          window.AudioContext=window.webkitAudioContext=undefined;
        """ if mode == "missing" else """
          window.AudioContext=class extends AudioContext {get currentTime(){return 0}}
        """))
        page = ctx.new_page()
        page.set_default_timeout(4500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        x, y = center(page)
        page.touchscreen.tap(x, y)
        if mode == "frozen":
            for _ in range(2):
                page.wait_for_timeout(390)
                page.locator("#next").tap()
                page.touchscreen.tap(x, y)
        page.wait_for_function("plays.length>0")
        page.wait_for_timeout(480)
        expect(page.evaluate("plays.some(([s,v,blob])=>blob && s>.04 && v>0) && htmlMedia.length<=3"),
               "real HTML audio playback with " + mode + " Web Audio")
        if mode == "missing":
            # Exercise exactly the same take at each setting, even with a
            # read-only media volume. Check the real WAV bytes sent to audio.
            readings = page.evaluate("""async()=>{
              const levels=[];
              const random=Math.random;
              try {
                for (const level of [1,2,3]) {
                  setSound(level);
                  playback.stop(0);
                  // Consume the last-take history, then take 0 every time.
                  Math.random=()=>.9999;
                  playback.play('shell',1);
                  playback.stop(0);
                  Math.random=()=>0;
                  playback.play('shell',1);
                  const src=htmlMedia.find(a=>!a.paused).src;
                  const data=await (await fetch(src)).arrayBuffer();
                  const header=new DataView(data), pcm=new Int16Array(data,44);
                  let sum=0;
                  for(const x of pcm)sum+=x*x;
                  levels.push([header.getUint32(24,true),pcm.length,Math.sqrt(sum/pcm.length)]);
                  playback.stop(0)
                }
              } finally {Math.random=random}
              return levels
            }""")
            expect(all(r[0] == 44100 and r[1] == readings[0][1] for r in readings)
                   and 0 < readings[0][2] < readings[1][2] < readings[2][2],
                   "fallback PCM preserves fracture sample rate and three gain levels")
            # Check actual material WAVs (including two layers at different rates)
            # without relying on support for playbackRate or element volume.
            results = page.evaluate("""async()=>{
              const rows=[];
              for (const i of [0,1,2,6,8,10,18,21,27,39,40,54,65,124,164,169,173,199]){
                toySound('open',1,{priority:3},i);
                const src=htmlMedia.find(a=>!a.paused).src;
                const data=await (await fetch(src)).arrayBuffer();
                const header=new DataView(data);
                const pcm=new Int16Array(data,44);
                let peak=0;
                for(const sample of pcm)peak=Math.max(peak,Math.abs(sample));
                rows.push([header.getUint32(24,true),pcm.length,peak,pcm.slice(0,192).join(',')]);
                playback.stop(0)
              }
              return rows
            }""")
            expect(len(set(r[3] for r in results)) == 18 and results[0][0] == 44100
                   and all(r[0] in (22050,44100) and r[1] > 1000 and 5000 < r[2] < 32767 for r in results),
                   "18 distinct audible material attacks in local HTML audio")
            samples = page.evaluate("""async()=>{
              const result=[];
              settings();
              for(const tone of ['soft','deep','crisp','soft']){
                $('toneBtns').querySelector('[data-tone='+tone+']').click();
                const a=htmlMedia.find(m=>!m.paused);
                const data=await (await fetch(a.src)).arrayBuffer();
                const pcm=new Int16Array(data,44);
                const peak=pcm.reduce((n,x)=>Math.max(n,Math.abs(x)),0);
                result.push([peak,pcm.slice(0,600).join(',')]);
              }
              $('settings').close();playback.stop(0);
              return result
            }""")
            expect(len(set(s[1] for s in samples)) == 3 and samples[0] == samples[3]
                   and all(5000 < s[0] < 32767 for s in samples),
                   "fallback WAV matches the selected tone even if the player ignores pitch")
        page.evaluate("plays.length=0")
        page.locator("#next").tap()
        page.touchscreen.tap(x, y)
        page.wait_for_function("plays.length>0")
        page.locator("#soundToggle").tap()
        page.wait_for_timeout(170)
        expect(page.evaluate("htmlMedia.every(m=>m.paused)") and not errors, "fallback mute after switch")
        ctx.close()


def renderer_loss(browser, device, url):
    ctx = browser.new_context(**device, service_workers="block")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("surfaceKernel?.gpu.status==='ready'", timeout=6000)
    page.touchscreen.tap(*center(page))
    page.wait_for_function("bodyReady && surfaceKernel.canvas===surfaceKernel.gpu.canvas")
    page.evaluate("""()=>surfaceKernel.gpu.canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()""")
    page.wait_for_function("surfaceKernel.gpu.status==='lost'&&surfaceKernel.canvas===body.el&&bodyReady")
    page.locator("#next").tap()
    page.touchscreen.tap(*center(page))
    page.wait_for_function("bodyReady&&broken>0")
    expect(page.evaluate("surfaceKernel.canvas===body.el && rgba.data.some(v=>v)") and not errors,
           "loss of WebGL context during play keeps CPU rendering and switching")
    ctx.close()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--webkit", action="store_true")
    parser.add_argument("--shots", type=Path)
    args = parser.parse_args()
    with sync_playwright() as p, preview() as address:
        b = p.webkit.launch() if args.webkit else p.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome"))
        profile = p.devices["iPhone 13"]
        features(b, profile, address, args.shots)
        layout(b, profile, address)
        if not args.webkit:
            media_fallback(b, profile, address)
            renderer_loss(b, profile, address)
        b.close()
