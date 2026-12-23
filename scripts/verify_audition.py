"""Touch-test the material shelf on mobile-sized browser engines."""
import os
from playwright.sync_api import sync_playwright
from preview import preview
from verify_touch import MONITOR, check_tap, expect

OBSERVE = """()=>{
 window.heardEvents=[];
 const play=playback.play;
 playback.play=(key,volume,opts)=>{
  const duration=play(key,volume,opts);
  if(opts?.channel==='preview')heardEvents.push([opts.cue.id,duration]);
  return duration
 };
 window.previous=JSON.stringify([index,read('last'),...tried]);
}"""


def audition(browser, profile, url, audio):
    ctx = browser.new_context(**profile, locale="zh-CN")
    if audio:
        ctx.add_init_script(MONITOR)
    page = ctx.new_page()
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url + "?v=5&listen=1", timeout=45000)
    tap = lambda sel: page.locator(sel).tap()
    ev = page.evaluate
    ev(OBSERVE)
    expect(ev("listening&&heard===-1&&!playback.active&&document.querySelectorAll('.tile-sound').length===200"),
           "all 200 sound captions, no autoplay")
    tap('#cards [data-id="0"]')
    if audio:
        page.wait_for_function("peak>.025 && playback.context.state==='running'")
    page.wait_for_function("heardEvents.length===2")
    expect(ev("""heardEvents[0][0]==='0-open' && heardEvents[1][0]==='0-rub'
        && heardEvents.every(e=>e[1]>0)"""), "two-stage preview")
    # Tap a short sequence before the second gesture, deterministically.
    ev("""()=>{
      heardEvents.length=0;
      for(let i of [1,4,7,38,67,162,181,195]){
        document.querySelector('#cards [data-id="'+i+'"]').closest('button').click()
      }
    }""")
    page.wait_for_function("heardEvents.length>=9")
    expect(ev("""heard===195 && heardEvents.length===9 && heardEvents[8][0]==='195-rub'
               && heardEvents.slice(0,8).every(e=>e[0].endsWith('-open'))
               && JSON.stringify([index,read('last'),...tried])===previous"""),
           "fast previews cancel old tails without changing progress")
    page.locator("#shelfSearch").fill("拉丝")
    expect(ev("heard===-1&&!auditionTimer&&document.querySelectorAll('.tile').length>1"),
           "search by texture")
    page.locator("#shelfSearch").fill("蓝莓")
    tap("#cards [data-id='28']")
    tap("#playHeard")
    expect(ev("!listening&&index===28&&!auditionTimer&&!$('play').hidden"),
           "play the selected sound's toy")
    if audio:
        page.wait_for_function("playback.active===0 && instant===0")
        check_tap(page, "after preview")
    tap("#soundToggle")
    tap("#album")
    tap("#audition")
    ev(OBSERVE)
    tap("#cards .tile:first-child")
    expect(ev("!soundOn && heard>=0 && !heardEvents.length && !playback.active"),
           "silent preview until explicit unmute")
    tap("#playHeard")
    page.wait_for_function("heardEvents.length>=1")
    tap("#audition")
    expect(ev("!listening && !auditionTimer && !playback.active && soundOn"),
           "unmute and cancel")
    tap("#back")
    page.goto(url + "?v=5&listen=1&toy=170", timeout=45000)
    expect(ev("""listening && index===28 && !playback.active && document.querySelectorAll('.tile').length===1
              && document.querySelector('.tile-name').textContent==='蜂蜜黄油薯片'"""), "deep link and last toy")
    page.locator("#shelfSearch").fill("")
    tap("#randomBtn")
    expect(ev("heard>=0 && listening && index===28"), "random preview stays on shelf")
    ev("window.dispatchEvent(new Event('blur'))")
    expect(ev("!auditionTimer&&!playback.active"), "no stale tail on blur")
    for w, h in [(320,568),(360,690),(375,812),(390,844),(414,896),(844,390),(768,1024)]:
        page.set_viewport_size({"width": w, "height": h})
        assert ev("""()=>{
          const box=id=>$(id).getBoundingClientRect(), h=box('shelfTitle');
          return box('audition').right+2<h.left&&h.right+2<box('playHeard').left
           && [...document.querySelectorAll('.tile-sound')].every(el=>el.scrollWidth<=el.clientWidth+1)
        }"""), (w, h)
    expect(not errors, "no clipped captions or overlapping buttons, no errors " + str(errors[:1]))
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as p, preview(os.environ.get("GAME_URL")) as url:
        for name in ("chrome", "webkit"):
            print(name)
            b = p.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome")) if name == "chrome" else p.webkit.launch()
            audition(b, p.devices["iPhone 13"], url, name == "chrome")
            b.close()
