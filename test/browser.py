"""Regression checks for the static Astra site. Uses Playwright and a local static server."""
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


URL = os.getenv("ASTRA_URL", "http://127.0.0.1:48627/").split("#")[0]
SUITE = (Path(__file__).parent / "acceptance.js").read_text(encoding="utf-8")
SIZES = [(1440, 810), (1365, 850), (844, 390), (768, 1024),
         (390, 844), (375, 750), (360, 740), (320, 640)]


def verify(browser, width, height):
    reduced = width == 375
    context = browser.new_context(
        viewport=dict(width=width, height=height), has_touch=width < 900,
        reduced_motion="reduce" if reduced else "no-preference",
        accept_downloads=True,
    )
    errors = []
    context.on("weberror", lambda event: errors.append(str(event.error)))
    context.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    context.set_default_timeout(10000)
    page = context.new_page()
    try:
        response = page.goto(URL + "#top", wait_until="networkidle")
        assert response.ok, response.status
        count = page.evaluate(f"({SUITE})(window)")

        # Exercise real clicks, keyboard activation, browser Back and Escape
        # in addition to programmatic activation and all fifteen hit tests.
        page.locator("#ticks button").last.click()
        top = page.locator('#floors g[data-level="15"]')
        bounds = top.locator("polygon").bounding_box()
        page.mouse.click(bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)
        expect(page.locator("#roomTitle")).to_have_text("Level 15")
        page.keyboard.press("Escape")
        expect(page.locator("#interiorDialog")).to_be_hidden()
        top.focus()
        page.keyboard.press("Enter")
        expect(page.locator("#interiorDialog")).to_be_visible()
        page.go_back()
        expect(page.locator("#interiorDialog")).to_be_hidden()

        page.get_by_role("button", name="Build a project brief").click()
        page.get_by_label("Project name").fill("North Yard")
        page.get_by_label("Site notes").fill("Steel frame")
        with page.expect_download() as download:
            page.get_by_role("button", name=re.compile("Download brief")).click()
        file = download.value
        assert file.suggested_filename == "astra-project-brief.txt"
        body = Path(file.path()).read_text(encoding="utf-8")
        assert "North Yard" in body and "Steel frame" in body
        page.keyboard.press("Escape")
        expect(page.locator("#briefDialog")).to_be_hidden()

        # Deep link from a new tab with no same-document history.
        direct = context.new_page()
        direct.goto(URL + "#level-07")
        expect(direct.locator("#roomTitle")).to_have_text("Level 07")
        expect(direct.locator("#interiorDialog")).to_be_visible()
        direct.locator("#interiorDialog [data-close]").click()
        expect(direct.locator("#interiorDialog")).to_be_hidden()
        expect(direct).to_have_url(URL + "#project")
        assert not errors, errors
        print(f"{width}×{height} — {count} page checks plus native interactions passed")
    finally:
        context.close()


with sync_playwright() as playwright:
    options = {"args": ["--disable-dev-shm-usage"]}
    if os.getenv("CHROMIUM"):
        options["executable_path"] = os.environ["CHROMIUM"]
    chromium = playwright.chromium.launch(**options)
    try:
        for size in SIZES:
            verify(chromium, *size)
    finally:
        chromium.close()
