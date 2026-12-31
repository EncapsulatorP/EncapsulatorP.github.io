"""Optional local browser regression. Run with CHROMIUM=/path/to/chromium python3 tools/treasures_browser.py."""
from itertools import product
import os
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "wiki"))
from browser_check import HOST, fixture


def check(browser):
    errors = []
    page = browser.new_page(reduced_motion="reduce")
    page.set_default_timeout(4000)
    page.route("**/*", fixture)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(HOST + "/treasures/")
    page.locator('.site-shell-tabs a[data-destination="treasures"][aria-current]').wait_for()
    for width in (320, 375, 390, 768, 960, 1024, 1440):
        page.set_viewport_size({"width": width, "height": 910})
        for opened in (True, False):
            page.eval_on_selector_all("#tr-list details", "(rows,v)=>rows.forEach(row=>row.open=v)", opened)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            if opened:
                assert page.locator("#prime-phases dd").evaluate_all(
                    "cells => cells.length === 3 && cells.every(c => c.offsetWidth >= 215)"), width

    factors = [2, 3, 5, 7]
    for mask in product((False, True), repeat=len(factors)):
        active = [p for p, bit in zip(factors, mask) if bit]
        for p in factors:
            button = page.locator(f'[data-factor="{p}"]')
            if (button.get_attribute("aria-pressed") == "true") != (p in active):
                button.click()
        expected = [n for n in range(1, 211) if all(n % p for p in active)]
        assert int(page.locator("#tr-count").text_content()) == len(expected)
        assert page.eval_on_selector_all(".tr-mark", """ticks =>
            ticks.flatMap((t,i)=>t.classList.contains('left') ? [i+1] : [])""") == expected
    page.locator("#tr-show").press("Space")
    assert "121" in page.inner_text("#tr-answer")

    results = page.locator("#tr-list > .tr-result:not([hidden])")
    for group in ("lean", "proof", "exact", "conditional", "all"):
        page.locator("#" + group).click()
        assert results.count() == int(page.inner_text("#" + group + " span"))
    for phrase in ("spinning top", "sixth bit", "rim", "Goldbach pairs", "Sun-Wan", "polygon map",
                   "folded_orders", "Pirates against the crown", "540,852,167"):
        page.fill("#tr-query", phrase)
        assert results.count(), phrase
    for name in page.locator(".tr-sources a").all_text_contents():
        page.fill("#tr-query", name)
        assert results.count(), name
    page.fill("#tr-query", "no-topic-matches-this-123456789")
    assert results.count() == 0
    page.locator("#tr-empty button").click()
    page.select_option("#tr-order", "title")
    page.select_option("#tr-order", "rank")
    assert results.first.get_attribute("data-rank") == "1"
    page.goto(HOST + "/treasures/#prime-phases")
    page.locator("#prime-phases[open]").wait_for()
    for width in (375, 1200):
        page.set_viewport_size({"width": width, "height": 850})
        toggle = page.locator("#prime-phases .tr-plot summary")
        toggle.press("Enter")
        plot = page.locator("#prime-phases .tr-plot img")
        plot.scroll_into_view_if_needed()
        page.wait_for_function("document.querySelector('#prime-phases img').naturalWidth > 0")
        assert plot.is_visible()
        toggle.press("Space")
        assert not plot.is_visible()
    page.goto(HOST + "/treasures/#lean")
    page.locator('#lean[aria-current]').wait_for()
    assert results.count() == int(page.inner_text("#lean span"))
    assert not errors, errors

    plain = browser.new_page(java_script_enabled=False)
    plain.route("**/*", fixture)
    plain.goto(HOST + "/treasures/")
    assert plain.locator(".tr-sources a").count() == page.locator(".tr-sources a").count()
    plain.locator("#result-lag-13 summary").click()
    plain.locator('a[href$="/TopThirteen.lean"]').wait_for()
    plain.locator("#prime-phases > summary").click()
    plain.locator("#prime-phases .tr-plot summary").click()
    plain.locator("#prime-phases figure a[href='prime-phases.svg']").first.wait_for()
    print("Treasures browser checks passed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        check(chromium)
        chromium.close()
