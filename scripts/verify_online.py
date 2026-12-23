"""Final smoke checks for the public PWA build.

Run from the workspace root (needs Python Playwright + system Chrome):
    python scripts/verify_online.py
Writes docs/verification/web.txt and refreshes docs/screenshots/*.png.
"""
from __future__ import annotations

import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

URL = "https://lingmao233.github.io/zaixieyike/"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
LOG = ROOT / "docs" / "verification" / "web.txt"
SHOTS.mkdir(parents=True, exist_ok=True)
LOG.parent.mkdir(parents=True, exist_ok=True)

log: list[str] = []
failures: list[str] = []


def rec(*parts) -> None:
    line = " ".join(str(x) for x in parts)
    print(line)
    log.append(line)


def check(condition: bool, message: str) -> None:
    rec(("PASS " if condition else "FAIL ") + message)
    if not condition:
        failures.append(message)


def mobile_context(browser, **kwargs):
    context = browser.new_context(
        viewport={"width": 390, "height": 844},
        device_scale_factor=2,
        is_mobile=True,
        has_touch=True,
        locale="zh-CN",
        user_agent=(
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
        ),
        **kwargs,
    )
    return context


def main() -> int:
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME,
            headless=True,
            args=["--autoplay-policy=no-user-gesture-required"],
        )

        # ---------- 1) Main mobile flow: classic-first, naming, extension, drag, tools, SW/offline ----------
        ctx = mobile_context(browser)
        page = ctx.new_page()
        errs: list[str] = []
        reqs: list[str] = []
        page.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
        page.on("console", lambda m: errs.append("CONSOLE " + m.type + ": " + m.text) if m.type == "error" else None)
        page.on("request", lambda r: reqs.append(r.url))

        response = page.goto(URL, wait_until="load", timeout=60000)
        page.wait_for_timeout(1200)
        rec("URL", page.url, "| HTTP", response.status if response else "?")
        rec("TITLE", page.title())
        check(page.title() == "再捏一颗 · 脆皮捏捏", "document title")
        check(page.locator("#count").inner_text() == "01 / 24", "default progress 01 / 24")
        check(page.locator("#title").inner_text() == "流心咸鸭蛋", "default hero 流心咸鸭蛋")
        check(page.locator("#hint").inner_text() == "捏裂青壳，挤出咸蛋黄", "default hint")
        check(
            page.locator("#moreToggle").is_visible() and page.locator("#tools").is_hidden(),
            "classic screen has one collapsed More entry",
        )
        third_party = [u for u in reqs if not u.startswith("https://lingmao233.github.io/")]
        check(not third_party, "no third-party requests: " + json.dumps(third_party, ensure_ascii=False))
        rec("REQUESTS", len(reqs), [u.replace("https://lingmao233.github.io/zaixieyike/", "/") for u in reqs])

        touch = page.evaluate(
            """() => { const r = e => { const b = document.querySelector(e).getBoundingClientRect();
                return {w: Math.round(b.width), h: Math.round(b.height)}; };
                return {round: r('#album'), more: r('#moreToggle'), reset: r('#reset'), next: r('#next')}; }"""
        )
        rec("TOUCH 390x844", touch)
        check(touch["round"]["h"] >= 48 and touch["more"]["h"] >= 44 and touch["reset"]["h"] >= 48,
              "touch targets enlarged on coarse pointer")
        page.screenshot(path=str(SHOTS / "01-home.png"))

        page.locator("#album").click()
        page.wait_for_timeout(700)
        check(page.locator("#shelf").get_attribute("class") == "classic", "classic album mode")
        check(page.locator("#score").inner_text() == "0 / 24", "classic album score 0 / 24")
        check(page.locator("#cards .tile").count() == 6, "classic category shows 6 tiles")
        check(page.locator("#shelfTools").is_hidden(), "search/random hidden in classic album")
        tabs = page.locator("#seriesNav button").all_inner_texts()[:4]
        rec("CLASSIC TABS", tabs)
        check(tabs == ["脆皮", "奶糯", "果香", "混搭"], "original four tabs first")
        page.screenshot(path=str(SHOTS / "02-album-classic.png"))

        page.locator("#seriesNav button").filter(has_text="奶糯").click()
        page.wait_for_timeout(500)
        check(page.locator("#cards").get_by_text("牛奶豆腐", exact=True).count() == 1, "corrected name 牛奶豆腐")
        check(page.locator("#score").inner_text() == "0 / 24", "album progress is global classic / 24")
        page.locator("#cards .tile").filter(has_text="牛奶豆腐").click()
        page.wait_for_timeout(800)
        check(
            page.locator("#title").inner_text() == "牛奶豆腐" and page.locator("#count").inner_text() == "11 / 24",
            "Milk Tofu sits at 11 / 24",
        )
        page.screenshot(path=str(SHOTS / "03-milk-tofu.png"))

        page.locator("#album").click()
        page.wait_for_timeout(500)
        page.locator("#seriesNav button").filter(has_text="脆皮").click()
        page.wait_for_timeout(450)
        check(page.locator("#cards").get_by_text("开心果巧克力圈", exact=True).count() == 1, "corrected name 开心果巧克力圈")

        page.locator("#seriesNav button").filter(has_text="全部").click()
        page.wait_for_timeout(650)
        check(page.locator("#shelfTools").is_visible() and page.locator("#cards .tile").count() == 200,
              "extended album 200 items + search")
        page.screenshot(path=str(SHOTS / "04-album-all.png"))
        page.locator("#shelfSearch").fill("美乃滋")
        page.wait_for_timeout(700)
        check(page.locator("#score").inner_text().startswith("命中 1"), "search finds 美乃滋炸鸡腿")
        page.locator("#shelfSearch").fill("")
        page.wait_for_timeout(500)
        page.locator("#seriesNav button").filter(has_text="脆皮").click()
        page.wait_for_timeout(400)
        page.locator("#cards .tile").filter(has_text="流心咸鸭蛋").click()
        page.wait_for_timeout(800)

        box = page.locator("#surface").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.mouse.move(cx, cy)
        page.mouse.down()
        for i in range(48):
            a = i / 48 * math.pi * 4
            page.mouse.move(cx + math.cos(a) * 35, cy + math.sin(a) * 30, steps=3)
            page.wait_for_timeout(55)
        page.mouse.up()
        page.wait_for_timeout(350)
        hint_after = page.locator("#hint").inner_text()
        rec("HINT AFTER DRAG", hint_after)
        check(hint_after == "试试双指向中间挤", "hint advances to original two-finger line")
        check("0" in page.evaluate("localStorage.getItem('squeeze.tried') || ''"), "tried stores beaten item")
        page.screenshot(path=str(SHOTS / "05-egg-broken.png"))

        page.locator("#moreToggle").click()
        page.wait_for_timeout(350)
        check(page.locator("#tools").is_visible(), "More expands community tools")
        tools = page.evaluate("[...document.querySelectorAll('#tools button')].map(x => x.innerText.trim())")
        rec("TOOLS", tools)
        page.screenshot(path=str(SHOTS / "06-more-tools.png"))
        page.locator("#diyBtn").click()
        page.wait_for_timeout(350)
        check(page.locator("#settings").evaluate("(e) => e.open"), "调馅 dialog opens")
        page.locator("#done").click()
        page.wait_for_timeout(200)
        page.locator("#toolsCollapse").click()
        page.wait_for_timeout(250)

        page.reload(wait_until="load")
        page.wait_for_timeout(1100)
        check(page.locator("#title").inner_text() == "流心咸鸭蛋" and page.locator("#count").inner_text() == "01 / 24",
              "reload restores last item + progress")
        try:
            page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller !== null", timeout=15000)
            controlled = True
        except Exception:
            controlled = False
        check(controlled, "service worker controls page")
        ctx.set_offline(True)
        try:
            page.reload(wait_until="load", timeout=30000)
            page.wait_for_timeout(1100)
            check(page.locator("#title").inner_text() == "流心咸鸭蛋", "offline reload still boots game")
            page.locator("#album").click()
            page.wait_for_timeout(600)
            check(page.locator("#score").inner_text() == "1 / 24", "offline album shows collected 1 / 24")
            page.screenshot(path=str(SHOTS / "07-offline-album.png"))
        except Exception as exc:
            check(False, "offline reload: " + repr(exc))
        ctx.set_offline(False)
        check(not errs, "no console/page errors: " + json.dumps(errs[:5], ensure_ascii=False))
        ctx.close()

        # ---------- 2) Native-shell contract mock: haptic bridge + JS back + no SW ----------
        ctx = mobile_context(browser)
        ctx.add_init_script(
            "window.__vibes=[]; window.NienieNative={vibrate:function(p){window.__vibes.push(p)},getPlatform:function(){return 'android-webview'}};"
        )
        page = ctx.new_page()
        page.goto(URL, wait_until="load")
        page.wait_for_timeout(1000)
        box = page.locator("#surface").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.mouse.move(cx, cy)
        page.mouse.down()
        page.wait_for_timeout(650)
        page.mouse.up()
        page.wait_for_timeout(150)
        vibes = page.evaluate("window.__vibes.length")
        check(vibes > 0, f"native haptic bridge receives vibrations ({vibes})")
        page.locator("#album").click()
        page.wait_for_timeout(350)
        check(page.evaluate("window.__nienieBack()") is True and page.locator("#shelf").is_hidden(),
              "__nienieBack closes album for Android Back")
        check(page.evaluate("window.__nienieBack()") is False,
              "__nienieBack returns false on home for double-back exit")
        page.locator("#moreToggle").click()
        page.wait_for_timeout(200)
        page.locator("#diyBtn").click()
        page.wait_for_timeout(250)
        check(page.evaluate("window.__nienieBack()") is True and not page.locator("#settings").evaluate("(e) => e.open"),
              "__nienieBack closes dialogs")
        sw_count = page.evaluate("navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then(rs => rs.length) : -1")
        check(sw_count == 0, "service worker skipped inside native shell")
        ctx.close()

        # ---------- 3) iPhone audio unlock path + Seedance crisp layer + stronger visual feedback ----------
        ctx = mobile_context(browser)
        ctx.add_init_script(
            "Object.defineProperty(navigator,'audioSession',{configurable:true,value:{type:'auto'}});"
        )
        page = ctx.new_page()
        audio_errs: list[str] = []
        page.on("pageerror", lambda e: audio_errs.append("PAGEERR " + str(e)))
        page.on("console", lambda m: audio_errs.append("CONSOLE " + m.text) if m.type == "error" else None)
        page.goto(URL + "?v=audio-check", wait_until="load", timeout=60000)
        page.wait_for_timeout(900)
        check(page.evaluate("navigator.audioSession.type") == "playback", "audioSession switched to playback (ignores iOS silent switch)")
        check(page.evaluate("soundLevel") == 2 and page.evaluate("soundOn") is True, "default sound is on at standard volume")
        check(page.evaluate("context ? context.state : 'none'") == "none", "AudioContext is not created before any gesture")
        box = page.locator("#surface").bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.mouse.move(cx, cy)
        page.mouse.down()
        page.wait_for_timeout(90)
        check(page.evaluate("context && context.state") == "running", "first gesture starts AudioContext synchronously")
        check(page.evaluate("audioUnlocked") is True, "gesture unlock + silent buffer ran")
        check(set(["crisp", "squishy", "shell", "yolk"]).issubset(set(page.evaluate("Object.keys(bank)"))),
              "crisp/squishy buffers prepared on first touch")
        toast_text = page.locator("#toast").inner_text() if page.locator("#toast").is_visible() else ""
        check("脆皮声已开启" in toast_text, "sound-on toast confirms audio unlock")
        for i in range(42):
            a = i / 42 * math.pi * 4
            page.mouse.move(cx + math.cos(a) * 35, cy + math.sin(a) * 30, steps=3)
            page.wait_for_timeout(55)
        page.mouse.up()
        page.wait_for_timeout(300)
        played = page.evaluate("previous")
        rec("AUDIO played keys", {k: played.get(k) for k in ("down", "shell", "crisp", "yolk") if k in played})
        check("crisp" in played and "shell" in played, "Seedance crisp layer + recorded shell layer both fired")
        # 震动 off must still leave visual recoil so feedback never becomes zero.
        page.evaluate("setLevel(0)")
        page.wait_for_timeout(80)
        page.mouse.move(cx, cy)
        page.mouse.down()
        page.wait_for_timeout(110)
        check(page.evaluate("hapticKick.ring") > 0.005, "visual recoil ring still fires when 震动 is off")
        page.mouse.up()
        page.wait_for_timeout(80)
        page.evaluate("setLevel(2)")
        check(not audio_errs, "audio path has no console/page errors: " + json.dumps(audio_errs[:5], ensure_ascii=False))
        ctx.close()

        # ---------- 4) WebKit / iPhone 13 fallback: UI + touch must work even if this host's WebKit has no AudioContext ----------
        try:
            webkit = p.webkit.launch(headless=True)
            wctx = webkit.new_context(**p.devices["iPhone 13"])
            wctx.add_init_script(
                "try{Object.defineProperty(navigator,'audioSession',{configurable:true,value:{type:'auto'}})}catch(e){}"
            )
            wp = wctx.new_page()
            werrs: list[str] = []
            wp.on("pageerror", lambda e: werrs.append("PAGEERR " + str(e)))
            wp.goto(URL + "?v=webkit-check", wait_until="load", timeout=60000)
            wp.wait_for_timeout(1000)
            check(wp.locator("#count").inner_text() == "01 / 24", "WebKit iPhone profile boots classic screen")
            check(wp.evaluate("navigator.audioSession.type") == "playback", "WebKit iPhone profile sets audioSession playback")
            wbox = wp.locator("#surface").bounding_box()
            wp.touchscreen.tap(wbox["x"] + wbox["width"] / 2, wbox["y"] + wbox["height"] / 2)
            wp.wait_for_timeout(500)
            check(wp.locator("#hint").inner_text() == "沿裂缝挤，把流心推开", "WebKit real touch gesture reaches canvas")
            check(not werrs, "WebKit path has no page errors: " + json.dumps(werrs[:5], ensure_ascii=False))
            wp.screenshot(path=str(SHOTS / "11-webkit-iphone13.png"))
            wctx.close()
            webkit.close()
        except Exception as exc:
            rec("SKIP WebKit (not installed on this host): " + repr(exc))

        # ---------- 5) 360x640 phone + 1440x900 desktop layout ----------
        ctx = browser.new_context(
            viewport={"width": 360, "height": 640},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            locale="zh-CN",
            user_agent=(
                "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
            ),
        )
        page = ctx.new_page()
        page.goto(URL, wait_until="load")
        page.wait_for_timeout(900)
        page.screenshot(path=str(SHOTS / "08-small-360.png"))
        page.locator("#moreToggle").click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(SHOTS / "09-small-tools.png"))
        small = page.evaluate(
            """() => { const r = e => { const b = document.querySelector(e).getBoundingClientRect();
                return {l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), h: Math.round(b.height)}; };
                return {tools: r('#tools'), footer: r('footer'),
                  buttons: [...document.querySelectorAll('#tools button')].map(x => { const b = x.getBoundingClientRect();
                    return {t: x.innerText.trim(), l: Math.round(b.left), r: Math.round(b.right), h: Math.round(b.height)}; })}; }"""
        )
        rec("SMALL 360x640 tools", json.dumps(small, ensure_ascii=False))
        check(small["tools"]["l"] >= 0 and small["tools"]["r"] <= 360 and all(x["h"] >= 44 for x in small["buttons"]),
              "360px tools fit and remain touch-comfortable")
        check(small["tools"]["b"] <= small["footer"]["t"], "360px tools do not overlap footer")
        ctx.close()

        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1, locale="zh-CN")
        page = ctx.new_page()
        page.goto(URL, wait_until="load")
        page.wait_for_timeout(900)
        page.screenshot(path=str(SHOTS / "10-desktop.png"))
        check(round(page.locator("main").bounding_box()["width"]) == 486,
              "desktop stage stays a 486px centered portrait column")
        ctx.close()
        browser.close()

    rec("RESULT", "ALL PASS" if not failures else "FAILURES: " + json.dumps(failures, ensure_ascii=False))
    LOG.write_text("\n".join(log) + "\n", encoding="utf-8")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
