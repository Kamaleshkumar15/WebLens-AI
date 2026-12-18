from playwright.sync_api import sync_playwright
import os

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.getenv("CHROME"),
        args=["--no-sandbox", "--enable-unsafe-swiftshader"],
    )
    for w, h in [(1440, 940), (390, 844)]:
        page = b.new_page(viewport=dict(width=w, height=h))
        page.set_default_timeout(4500)
        page.on("pageerror", lambda e: print(e))
        page.goto("http://127.0.0.1:8011")
        page.wait_for_timeout(2700)
        page.screenshot(path=f"preview{w}.png", full_page=True)
        assert page.evaluate("document.body.scrollWidth<=innerWidth")

        def click(s):
            page.get_by_text(s, exact=True).last.click()

        click("View sample")
        click("Table")
        click("JSON")
        click("Answer")
        click("[1]")
        page.keyboard.press("Escape")
        click("Save")
        click("Save to collection")
        page.wait_for_timeout(300)
        if w < 600:
            page.get_by_label("Menu", exact=True).click()
        click("Collections")
        page.locator(".line").first.wait_for()
        print(w, "passed")
