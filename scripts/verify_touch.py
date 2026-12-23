"""Local interaction and fault-injection tests using Playwright + system Chrome.

The iPhone viewport and audio-session object are simulated. The browser renders
the real PCM graph. A meter on the master bus checks signal, not a speaker or
a particular phone's hardware latency, silent switch, sensors or haptics.
"""
from argparse import ArgumentParser
import math
import os

from playwright.sync_api import sync_playwright
from preview import preview

MONITOR = r"""
Object.defineProperty(navigator,'audioSession',{configurable:true,value:{type:'auto'}});
window.vibrations=[];
Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{vibrations.push(p);return true}});
window.grant='denied';window.asks=0;
window.DeviceOrientationEvent=class extends Event {
 static requestPermission(){asks++;return Promise.resolve(grant)}
};
window.orient=(beta,gamma)=>window.dispatchEvent(Object.assign(new Event('deviceorientation'),{beta,gamma}));
window.notes=[];window.peak=0;window.buses=0;window.peakAll=0;window.count=0;
const connect=AudioNode.prototype.connect;
AudioNode.prototype.connect=function(to,...rest){
 if(to===this.context.destination){
  const meter=this.context.createAnalyser();
  meter.fftSize=4096;
  connect.call(this,meter);
  buses++;
  const data=new Float32Array(meter.fftSize);
  const timer=setInterval(()=>{
   if(meter.context.state==='closed'){clearInterval(timer);return}
   meter.getFloatTimeDomainData(data);
   let v=0;
   for(const x of data)v=Math.max(v,Math.abs(x));
   window.instant=v;peak=Math.max(peak,v);peakAll=Math.max(peakAll,v);count++;
  },12);
 }
 return connect.call(this,to,...rest);
};
const start=AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start=function(...args){
 const data=this.buffer?.getChannelData(0);
 if(data?.length>1)notes.push([data.length,performance.now(),this.context.state]);
 return start.apply(this,args);
};
window.actions=[];
for(const ev of ['pointerdown','pointerup','pointercancel']){
 window.addEventListener(ev,e=>{if(e.target.id==='surface')actions.push([ev,performance.now()])},true)
}
"""


def expect(condition, description):
    if not condition:
        raise AssertionError(description)
    print("PASS", description, flush=True)


def center(page):
    box = page.locator("#surface").bounding_box()
    return (box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)


def check_tap(page, label, first=True):
    x, y = center(page)
    page.evaluate("window.peak=0;notes.length=0;actions.length=0")
    page.touchscreen.tap(x, y)
    page.wait_for_function("peak > .025 && notes.length > 0", timeout=2500)
    state = page.evaluate("""()=>({
      ctx:playback.context.state,t:playback.context.currentTime,counts:notes.length,
      gap:+(notes[0][1]-actions[0][1]).toFixed(2),pressed:actions.map(a=>a[0]),
      peak:+peak.toFixed(3),active:playback.active,broken,index,buses
    })""")
    expect(state["ctx"] == "running" and state["t"] > 0 and state["active"] <= 6 and
           (not first or state["broken"] and state["counts"] >= 2), label + " " + str(state))
    return state


def audio_and_touch(browser, device, url):
    ctx = browser.new_context(**device, locale="zh-CN", service_workers="block")
    ctx.add_init_script(MONITOR)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    ev = page.evaluate
    wait = page.wait_for_timeout
    tap = lambda selector: page.locator(selector).tap()
    page.wait_for_function("playback.context?.state==='suspended'")
    expect(ev("isIos && !playback.active && !notes.length && !asks && navigator.audioSession.type==='auto'"), "no activation at launch")
    check_tap(page, "cold tap")
    ev("window.saved=playback.context")
    for step in [1, 2, 3]:
        tap("#next")
        wait(240)
        check_tap(page, "next " + str(step))
        expect(ev("playback.context===saved && buses===1"), "normal switch reuses one audio graph")
    tap("#album")
    tap("#cards .tile:first-child")
    wait(220)
    check_tap(page, "album switch")
    tap("#reset")
    wait(250)
    check_tap(page, "reset")
    # A closed context cannot resume. A subsequent trusted event can recreate it.
    ev("async()=>{await playback.context.close()}")
    tap("#next")
    wait(260)
    check_tap(page, "closed context replaced")
    expect(ev("saved!==playback.context && buses===2"), "single replacement after close")
    # Simulate the running-but-frozen clock observed on some mobile WebKit versions.
    ev("""()=>{window.saved=playback.context;
      Object.defineProperty(saved,'currentTime',{value:saved.currentTime,configurable:true});
      playback.unlock();
    }""")
    wait(380)
    tap("#reset")
    wait(240)
    check_tap(page, "frozen context replaced")
    expect(ev("saved!==playback.context && buses===3"), "single replacement after frozen clock")
    # A platform interruption may leave resume() unresolved across page restore.
    ev("""()=>{
      window.saved=playback.context;
      Object.defineProperty(saved,'state',{value:'interrupted',configurable:true});
      saved.resume=()=>new Promise(()=>{});
      window.dispatchEvent(new Event('pagehide'));
      window.dispatchEvent(new Event('pageshow'))
    }""")
    wait(370)
    tap("#next")
    wait(240)
    check_tap(page, "interrupted after foreground")
    expect(ev("saved!==playback.context && buses===4"), "single replacement after interruption")
    # Real suspend/resume with no context replacement while disabled in background.
    ev("""async()=>{
      window.saved=playback.context;
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));await saved.suspend()
    }""")
    expect(ev("playback.active===0&&!fingers.size"), "background stops sound and contact")
    ev("""()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}""")
    tap("#reset")
    wait(260)
    check_tap(page, "resumed after suspended state")
    expect(ev("saved===playback.context"), "healthy graph preserved on return")
    # Genuine touch input, including two simultaneous fingers, cancellation and rapid changes.
    ev("choose(0)")
    wait(260)
    cdp = ctx.new_cdp_session(page)
    cx, cy = center(page)
    def touch(kind, points):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touch" + kind,
            "touchPoints": [{"id": i + 1, "x": x, "y": y, "force": .57} for i, (x, y) in enumerate(points)],
        })
    touch("Start", [(cx - 64, cy), (cx + 64, cy)])
    expect(ev("fingers.size===2"), "two contacts tracked")
    wait(160)
    for i in range(25):
        dx = math.cos(i / 4) * 76
        dy = math.sin(i / 4) * 61
        touch("Move", [(cx - dx, cy + dy), (cx + dx, cy - dy)])
    expect(ev("opened>5 && bodyReady && drops.length>1 && playback.active<=6"), "two-finger drag breaks and mixes")
    touch("Cancel", [])
    wait(140)
    expect(ev("!fingers.size && !mirrored.size && !pending.length"), "touch cancellation clears tracking")
    tap("#moreToggle")
    tap("#dualBtn")
    touch("Start", [(cx - 48, cy)])
    expect(ev("fingers.size===2 && mirrored.size===1"), "single-finger mirror option")
    ev("window.dispatchEvent(new Event('blur'))")
    touch("End", [])
    expect(ev("!fingers.size && !mirrored.size && !playback.active"), "blur cancels mirror and voices")
    tap("#dualBtn")
    tap("#toolsCollapse")
    for i in range(9):
        tap("#next")
        page.touchscreen.tap(cx, cy)
        expect(ev("playback.active<=6 && playback.context===saved"), f"rapid swap {i + 1}")
    wait(420)
    ev("choose(0)")
    wait(240)
    check_tap(page, "after repeated swaps")
    # Keep press-and-hold separate from mute. Use real touch events so
    # synthetic compatibility clicks and pointer cancellation are covered.
    rect = page.locator("#soundToggle").bounding_box()
    button = (rect["x"]+rect["width"]/2, rect["y"]+rect["height"]/2)
    touch("Start", [button])
    touch("Cancel", [])
    wait(520)
    expect(ev("!$('settings').open && soundLevel===2"), "cancelled hold does not open or mute")
    touch("Start", [button])
    page.wait_for_function("$('settings').open", timeout=2000)
    touch("End", [])
    wait(90)
    expect(ev("soundLevel===2 && $('settings').open && volumeButtons.length===4"),
           "long press opens volume controls without muting")
    tap("#toneBtns [data-tone=deep]")
    expect(ev("soundTone==='deep' && read('tone')==='deep' && soundLevel===2 && saved===playback.context"),
           "tone selectable separately from volume with same audio context")
    tap("#soundBtns button:nth-child(4)")
    expect(ev("soundLevel===3 && soundOn && read('volume')==='3' && volumeButtons[3].getAttribute('aria-pressed')==='true'"),
           "loud level selectable and stored")
    tap("#done")
    tap("#soundToggle")
    tap("#soundToggle")
    expect(ev("soundLevel===3 && soundOn && $('soundToggle').innerText.trim()==='响亮'"),
           "loud level restored after mute")
    tap("#next")
    wait(260)
    check_tap(page, "loud level after switch")
    expect(ev("soundLevel===3 && soundTone==='deep' && saved===playback.context"), "no new context for volume change")
    # UI mute and restore including light volume.
    tap("#moreToggle")
    tap("#diyBtn")
    tap("#toneBtns [data-tone=soft]")
    tap("#soundBtns button:nth-child(2)")
    tap("#done")
    tap("#toolsCollapse")
    tap("#soundToggle")
    expect(ev("!soundOn && !playback.active && navigator.audioSession.type==='auto'"), "mute and release audio session")
    wait(240)
    ev("window.peak=0;notes.length=0;vibrations.length=0")
    tap("#next")
    page.touchscreen.tap(cx, cy)
    wait(320)
    expect(ev("!peak&&!notes.length&&vibrations.length>0"), "mute survives switching, tactile feedback independent")
    tap("#soundToggle")
    expect(ev("soundLevel===1 && soundOn && navigator.audioSession.type==='playback'"), "remember light volume on unmute")
    tap("#buzz")
    ev("vibrations.length=0")
    tap("#reset")
    wait(240)
    check_tap(page, "sound while vibration off")
    expect(ev("!vibrations.length"), "no vibration requests after disable")
    tap("#moreToggle")
    tap("#diyBtn")
    expect(ev("!asks"), "opening settings does not request sensors")
    tap("#tiltToggle")
    expect(ev("asks===1 && !tilt.enabled"), "denied permission leaves sensors off")
    ev("window.grant='granted'")
    tap("#tiltToggle")
    ev("orient(24,0)")
    tap("#done")
    tap("#toolsCollapse")
    ev("choose(recipes.findIndex(r=>r.mode==='ramune'));")
    wait(180)
    ev("window.beforeTilt=marble.x;for(let i=0;i<15;i++)orient(24,28)")
    wait(450)
    expect(ev("tilt.enabled&&tilt.x>.7&&marble.x>beforeTilt+8"), "simulated tilt moves marble to the right")
    tap("#album")
    ev("orient(30,-40)")
    expect(ev("!tilt.x && !tilt.y"), "shelf suspends sensors")
    tap("#back")
    ev("orient(45,12)")
    expect(ev("!tilt.x && !tilt.y && asks===2"), "neutral recalibration on return")
    tap("#moreToggle")
    tap("#diyBtn")
    tap("#tiltToggle")
    ev("orient(15,30)")
    expect(ev("!tilt.enabled&&!tilt.x"), "tilt can be disabled")
    tap("#done")
    tap("#toolsCollapse")
    print("Maximum observed pre-device peak", ev("peakAll"), "meter reads", ev("count"))
    expect(ev("peakAll>0 && peakAll<.961"), "master headroom on quick taps and two-finger mixing")
    expect(not errors, "no script errors " + str(errors[:3]))
    ctx.close()


def offline(browser, device, url):
    ctx = browser.new_context(**device)
    page = ctx.new_page()
    # Seed caches before worker activation on an otherwise empty origin.
    page.route("**/sw.js", lambda route: route.continue_())
    page.goto(url + "icon-48.png")
    page.evaluate("""async()=>{
      let c=await caches.open('other-app');await c.put('/unrelated',new Response('safe'));
      let recent=await caches.open('nienie:'+location.origin+'/:v5');
      await recent.put('/index.html',new Response('v5'));
      let old=await caches.open('nienie-classic-v2');
      await old.put('/index.html',new Response('v2'));await old.put('/sibling/index.html',new Response('sibling'))
    }""")
    page.goto(url)
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    expect(page.evaluate("""async()=>{
      const names=await caches.keys();
      const current='nienie:'+location.origin+'/:';
      return names.includes(current+'v6')&&!names.includes(current+'v5')
        &&names.includes('other-app')&&!!(await caches.match('/unrelated'))&&!!(await caches.match('/sibling/index.html'))
        &&!(await (await caches.open('nienie-classic-v2')).match('/index.html'))
    }"""), "worker only migrates its own paths")
    page.evaluate("setSound(3);setSound(0);settings();$('toneBtns').firstChild.click();$('settings').close()")
    ctx.set_offline(True)
    page.goto(url + "index.html?v=offline")
    expect(page.evaluate("!soundOn && soundLevel===0 && soundTone==='deep'"), "mute persists through offline restart")
    page.locator("#soundToggle").tap()
    expect(page.evaluate("soundOn && soundLevel===3"), "loud preference restored after offline restart")
    page.touchscreen.tap(*center(page))
    page.wait_for_function("broken>0 && playback.context?.state==='running'")
    expect(page.evaluate("items.length===200 && !!surfaceKernel"), "offline deep link boots with graphics and audio")
    ctx.set_offline(False)
    ctx.close()


def sound_cycle(browser, device, url):
    """Tap every centre. Let the switch sound and analyser history drain first."""
    ctx = browser.new_context(**device, locale="zh-CN", service_workers="block")
    ctx.add_init_script(MONITOR)
    page = ctx.new_page()
    page.set_default_timeout(4500)
    errors, gaps, peaks, failures = [], [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("playback.context?.state==='suspended'")
    for i in range(200):
        if i == 24:
            page.locator("#album").tap()
            page.locator("#seriesNav button").nth(4).tap()
            page.locator('#cards [data-id="24"]').tap()
        elif i:
            page.locator("#next").tap()
        if i:
            page.wait_for_function("playback.active===0 && instant===0", polling=16)
        page.evaluate("peak=0;notes.length=0;actions.length=0")
        page.touchscreen.tap(*center(page))
        page.wait_for_timeout(116)
        state = page.evaluate("""()=>({
         id:index, title:items[index][0], broken, count:notes.length, peak,
         gap:notes[0]?.[1]-actions[0]?.[1], buses, state:playback.context?.state
        })""")
        gaps.append(state["gap"])
        peaks.append(state["peak"])
        if not (state["id"] == i and state["broken"] and state["count"] >= 2
                and .025 < state["peak"] < .961 and state["buses"] == 1 and state["state"] == "running"):
            print("FAIL", state, flush=True)
            failures.append(state)
        if (i + 1) % 25 == 0:
            print("Measured", i + 1, "/ 200", flush=True)
    expect(not errors and not failures, f"200 live PCM taps, no silence or lost context ({errors[:2]})")
    gaps.sort()
    print("Contact to first source.start in ms, p50/p95/max", *(round(gaps[i], 2) for i in (100, 190, -1)))
    print("Observed peak range per tap", round(min(peaks), 3), round(max(peaks), 3))
    ctx.close()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--all-sounds", action="store_true", help="also measure real output on each of the 200 toys")
    args = parser.parse_args()
    with sync_playwright() as p, preview() as address:
        chrome = p.chromium.launch(channel=os.environ.get("CHROME_CHANNEL", "chrome"))
        print("Chromium", chrome.version)
        audio_and_touch(chrome, p.devices["iPhone 13"], address)
        offline(chrome, p.devices["iPhone 13"], address)
        if args.all_sounds:
            sound_cycle(chrome, p.devices["iPhone 13"], address)
        chrome.close()
