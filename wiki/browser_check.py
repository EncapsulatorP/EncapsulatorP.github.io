"""Offline regression tests for the checked-out HTML. Optional Playwright + Chromium."""
import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "https://wiki.test"


def fixture(route):
    url = urlsplit(route.request.url)
    if url.hostname != "wiki.test":
        return route.abort()
    path = (ROOT / unquote(url.path).lstrip("/")).resolve()
    if not path.is_relative_to(ROOT):
        return route.abort()
    if path.is_dir():
        path /= "index.html"
    if not path.is_file():
        raise FileNotFoundError(path)
    route.fulfill(path=path)


def check(browser):
    tab = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    tab.route("**/*", fixture)
    tab.set_default_timeout(4000)
    errors = []
    tab.on("pageerror", lambda error: errors.append(str(error)))

    def shot(name):
        if os.environ.get("SHOTS"):
            tab.screenshot(path=Path(os.environ["SHOTS"]) / f"{name}.png")

    tab.goto(HOST + "/wiki/")
    tab.locator('.site-shell-tabs [data-destination=wiki][aria-current]').wait_for()
    assert tab.locator(".trail:visible").count() == 1
    shot("wiki")
    for width in (320, 390, 550, 560, 768, 960, 992, 1024, 1440):
        tab.set_viewport_size({"width": width, "height": 920})
        assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert tab.evaluate("""[...document.querySelectorAll('.site-shell-tabs a')].every(
            a => a.scrollWidth <= a.clientWidth + 1)"""), width
        if width == 390:
            shot("mobile")
    for a in tab.locator("#questions a").all():
        a.click()
        assert tab.locator(a.get_attribute("href")).is_visible()
    tab.go_back()
    assert tab.locator('#geometry').is_visible()
    tab.locator("#geometry .further a").last.click()
    assert tab.locator('#shelf-geometry[open]').count()
    tab.locator("#shelf-geometry .neighbors summary").first.click()
    tab.locator("#shelf-geometry .neighbors[open] a").first.wait_for()
    tab.locator("#query").fill("mobius")
    assert tab.locator('.shelf li:visible a[href$="logistic-mobius.html"]').count()
    tab.locator("#query").fill("zetheon")
    tab.locator("[data-filter=result]").click()
    for attempt in range(2):
        if attempt:
            tab.reload()
        results = tab.locator('.shelf li:visible')
        assert results.count() == 2
        for path in ("../proofs/four-gate/", "../proofs/zetheon-sky/Zetheon-Sky.html"):
            assert results.locator(f'a[href="{path}"]').count() == 1, path
    shot("filtered")
    tab.locator("#query").fill("does not exist xxx")
    tab.locator("#empty button").click()
    tab.locator('[data-filter=rare]').click()
    assert tab.locator('.shelf li:visible').count() > 0
    assert tab.locator('.shelf li:visible').evaluate_all("rows => rows.every(r => +r.dataset.in <= 2)")
    tab.locator('.shortcuts a[href="#repositories"]').click()
    tab.locator('#repositories[open]').wait_for()
    assert tab.locator('#repositories li:visible').count() == 19
    tab.goto(HOST + "/wiki/#repositories")
    tab.reload()
    tab.locator('#repositories[open]').wait_for()
    tab.set_viewport_size({"width": 320, "height": 840})
    assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth")
    tab.goto(HOST + "/map/reach/")
    tab.locator('.rc-key a[href$="#archive"]').click()
    tab.locator('#archive[open]').wait_for()
    tab.locator('[data-path="interactive/poincare.html"] .neighbors summary').click()
    tab.locator('[data-path="interactive/poincare.html"] .neighbors a[href$="/threshold.html"]').first.wait_for()
    tab.goto(HOST + "/wiki/#ranking")
    tab.locator('#ranking[open] tbody tr').first.wait_for()
    assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth")
    tab.goto(HOST + "/wiki/#repositories")
    tab.locator('[data-path="recaman"] .neighbors summary').click()
    tab.locator('[data-path="recaman"] .neighbors a[href$="/recaman-finite-gaps.html"]').wait_for()
    assert not errors, errors
    plain = browser.new_page(java_script_enabled=False)
    plain.route("**/*", fixture)
    plain.goto(HOST + "/wiki/")
    assert plain.locator(".trail:visible").count() == 7
    assert plain.locator('#tools').is_hidden()
    plain.locator("#shelf-primes summary").click()
    plain.locator('#shelf-primes a[href="../proofs/four-gate/"]').wait_for(timeout=3000)
    assert plain.locator('#repositories .status').count() == 19
    print("Wiki browser checks passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        check(chromium)
        chromium.close()
