"""Optional maintainer check. Run with a separate Playwright environment."""

import csv
import io
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = os.getenv("LINGUADESK_URL", "http://127.0.0.1:18763/")
DEMO = json.loads(Path("linguadesk/static/demo.json").read_text("utf-8"))
CSV = '\ufeffid,source,target\n=2+2,"<script>alert(1)</script> {x}",測試\nterm,file,文件\nnormal,"Hello, friend",你好朋友\n'


def test(browser, width):
    context = browser.new_context(
        viewport=dict(width=width, height=820), service_workers="block"
    )
    page = context.new_page()
    page.set_default_timeout(4500)
    external = []
    errors = []

    def guard(route):
        if route.request.url.startswith(URL):
            route.continue_()
        else:
            external.append(route.request.url)
            route.abort()

    context.route("**/*", guard)
    page.on("pageerror", lambda err: errors.append(err))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    def click(key):
        page.locator(f'[data-do="{key}"]:visible').first.click()

    def upload(key, name, content):
        with page.expect_file_chooser() as fc:
            click(key)
        fc.value.set_files(
            dict(name=name, mimeType="text/plain", buffer=content.encode())
        )

    def download(key):
        with page.expect_download() as dl:
            click(key)
        return dl.value.path().read_text("utf-8-sig")

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width

    def wait():
        page.wait_for_selector("#total")
        fits()

    page.goto(URL)
    fits()
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.dataset.do") == "work"
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    assert page.locator("h1").inner_text() == "Results"
    click("work")
    upload("load:file", "sample.csv", CSV)
    click("preview")
    page.wait_for_selector("dialog[open]")
    assert "Hello, friend" in page.locator("dialog").inner_text()
    assert not page.locator("dialog script").count()
    page.keyboard.press("Escape")
    click("glossary")
    upload("import", "terms.csv", "source_term,approved_target\nfile,文件")
    page.locator("#terms input").nth(1).wait_for()
    expect(page.locator("#terms input").first).to_have_value("file")
    page.locator("#terms input").nth(1).fill("檔案")
    assert "檔案" in download("csv")
    click("save")
    click("run")
    wait()
    assert "Terminology" in page.locator("#list").inner_text()
    for ext in ("html", "md", "json", "csv"):
        page.select_option("#ext", ext)
        content = download("export")
        assert (
            "placeholder_mismatch" in content or "placeholder&#95;mismatch" in content
        )
        if ext in ["html", "md"]:
            assert "<script>" not in content
        if ext == "csv":
            assert list(csv.DictReader(io.StringIO(content)))[0]["key"] == "'=2+2"
        if ext == "json":
            assert json.loads(content)[0]["key"] == "=2+2"
    page.fill("#search", "term")
    assert "placeholder" not in page.locator("#list").inner_text().lower()
    click("work")
    click("glossary")
    page.locator("#terms input").nth(1).fill("文件")
    click("save")
    click("run")
    wait()
    assert "Terminology" not in page.locator("#list").inner_text()
    click("work")
    click("exceptions")
    page.fill("#ignore", "=2+2")
    click("save")
    click("run")
    wait()
    assert not page.locator(".finding").count()
    click("demo")
    page.wait_for_selector(".banner")
    wait()
    for code in DEMO["targets"]:
        page.select_option("#language", code)
        page.select_option("#ext", "json")
        rows = json.loads(download("export"))
        assert {r["language"] for r in rows} == {code}
        assert not any(r["key"] == "/login" for r in rows), code
    page.select_option("#severity", "error")
    page.select_option("#type", "missing_key")
    page.select_option("#sort", "key")
    assert page.locator(".finding").count() == 1
    click("locale")
    assert page.locator("h1").inner_text() == "結果中心"
    fits()
    click("back")
    assert "alert(1)" in page.input_value("textarea")
    assert page.locator("h1").inner_text() == "翻譯品質檢查"
    fits()
    click("guide")
    fits()
    click("work")
    click("clear")
    click("paste")
    page.fill("textarea", "source,target\nA,B")
    click("run")
    wait()
    assert not page.locator(".finding").count()
    click("work")
    click("dict")
    upload("load:source", "en.json", '{"a/b":"Hi","x":["Hi"]}')
    expect(page.locator("textarea").first).to_have_value('{"a/b":"Hi","x":["Hi"]}')
    page.fill('[data-input="0"]', '{"a/b":"嗨","a/b":"嗨"}')
    click("add")
    page.fill('[data-input="1"]', '{"x":["Hi"]}')
    click("run")
    wait()
    assert "重複鍵" in page.locator("#list").inner_text()
    assert "/a~1b" in page.locator("#list").inner_text()
    clean = browser.new_page()
    clean.goto(URL)
    clean.click('[data-do="results"]')
    assert not clean.locator(".finding").count()
    clean.close()
    assert not errors and not external, (errors, external)
    context.close()
    print(width, "PASS, no external requests or console errors", flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium")
    )
    for width in (360, 768, 1280):
        test(browser, width)
    browser.close()
