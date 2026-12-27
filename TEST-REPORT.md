# LinguaDesk 0.1.0 test log

1. Public main eb47625c8687e1b8d501d3515eba18b4687dd869 matched the brief. Unmodified Python 3.12.14 baseline, `python -m unittest discover -s tests -v` passed 54/54 (0.009 s). See baseline.txt.

## Stage I

58/58 passed with the baseline command after fixing a missing optional CSV ID in the new adapter. Includes dictionary, limits, terminology and structural checks.

## Stage II

58/58 passed after Web integration. Started with `python -m linguadesk`. Chromium 156 at 1280×900 loaded the workspace and Run demo returned all ten language rows over loopback.

## Stage III · final verification

Debian GNU/Linux 13, CPython 3.12.14, Chromium 156.0.8078.79 headless, Python Playwright 1.62.0. App runtime uses only the standard library. The browser harness ran separately. A copy of the tracked project was used with a clean environment created without pip.

```sh
python -m venv --without-pip ../empty
../empty/bin/python -m unittest discover -s tests -v
../empty/bin/python -m linguadesk --port 18764
# In another terminal, with Playwright available for the browser script only
LINGUADESK_URL=http://127.0.0.1:18764/ python qa/browser.py
PORT=18764 ../empty/bin/python qa/bench.py
```

The default launch on 18763 was also exercised. The optional test runner uses /usr/bin/chromium unless CHROMIUM points at a different executable. For an isolated browser-test environment install `playwright==1.62.0` there and use a local Chromium installation.

### A · CLI and service

64/64 tests passed in 5.356 s, including the 54 unchanged upstream tests. The fixture examples/sample.csv plus examples/glossary.csv returned the same ordered keys, rule IDs, severities and messages over HTTP and through the CLI core. CLI Markdown and HTML on this fixture were compared with upstream using diff, both unchanged. CLI checks include exit codes 0, 1 and 2.

### B · Data, limits and safety

- Automated coverage includes CSV quotes and multiline values, BOM, TSV and JSON arrays, emoji, CJK keys, pointer escapes, missing/extra/duplicate keys, arrays, type mismatches, empty input, glossary, typos, exclusions, protected text, broken tags, ICU, Markdown, missing/extra/repeated tokens and escaped percent signs.
- HTTP tests check traversal rejection, hostile Host, Origin and fetch metadata, wrong media type or missing custom header, cache and frame headers, over-limit Content-Length (4 MiB + 1, HTTP 413), bad encoding, malformed rows, excess depth and a forced worker timeout (test-only shortened deadline, HTTP 408).
- Static review found no outbound app calls, input-file writes, history store or content logging. A second fresh browser context saw no results. This was not a process-wide filesystem or packet trace.

### C · Browser and throughput

Chromium passed at 360×820, 768×820 and 1280×820. Each run blocked non-app requests and recorded zero attempted external requests, page errors or console errors. Checked viewport overflow, Tab/Enter navigation, Escape dismissal, English and Traditional Chinese views, CSV upload/preview, paste, glossary import/edit/export and recheck, ignored ID, demo isolation and restoration, each of ten language filters, severity/type, sort, search, dictionary upload with pasted targets, and duplicate and escaped paths. Every demo language had errors and warnings and a clean /login. Actual downloads were read back for HTML, Markdown, JSON and CSV, including a script-like string and formula-like ID.

Single runs on the clean environment via loopback. Each synthetic UTF-8 CSV row contains an ID, a short English greeting, a Traditional Chinese translation, a matching variable and a row number. No issue rows were generated within limits. Times exclude browser rendering. HTTP includes worker startup, request and response. Results vary with machine, text and options.

| Rows | Request bytes | Worker scan ms | HTTP round trip ms |
|---:|---:|---:|---:|
| 1,000 | 42,731 | 20.73 | 84.12 |
| 10,000 | 456,731 | 230.97 | 336.34 |
| 20,000 | 946,731 | 486.78 | 604.83 |
| 20,001 | 946,780 | rejected, limit | 198.02 |

### D · Corrections and remaining coverage

The first browser harness used dynamic evaluation disallowed by CSP. Replaced that wait with locator assertions and kept CSP enabled. An escaped-percent test initially failed because the fixture also triggered the expected length warning. Used equal lengths to isolate token behavior. Corrected Markdown escaping to preserve normal rule IDs and verified the upstream sample reports again.

Windows 11, macOS, Python 3.10/3.11 and other interpreter versions, Firefox, Safari, physical mobile devices, native screen readers and individual spreadsheet products remain untested. Keyboard and layout checks are partial accessibility evidence. No full accessibility, linguistic or security audit is claimed.
