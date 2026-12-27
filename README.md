# LinguaDesk · 多語翻譯品質檢查工作台

LinguaDesk checks localization files on your computer. Compare nested dictionaries across ten languages, find missing text and broken formatting, and share a filtered issue list. Deterministic checks provide review hints. They cannot translate, verify meaning or guarantee grammatical accuracy.

## 本機啟動 / Quick start

需要 Python 3.10 以上及現代瀏覽器。將整個 `linguadesk-local-web` 資料夾放在自己的電腦，開啟終端機，切換到包含本 README 的目錄。無須安裝套件。

From this directory, run one command with Python 3.10+.

```sh
python -m linguadesk
```

Use `python3 -m linguadesk` on macOS/Linux if Python is called python3. On Windows 11 use `py -3 -m linguadesk` if using the Python launcher. Open **http://127.0.0.1:18763/** in the same computer's browser. Keep the terminal open. For a busy port use `python -m linguadesk --port 18764` and open the printed URL. Ctrl+C stops the server. Linux/Chromium was tested. See [test report](TEST-REPORT.md) for platform limits.

請在同一台電腦的瀏覽器開啟終端機顯示的網址，點右上「繁中」切換介面。按「執行示範」即可查看虛構十語問題矩陣。示範中的「回到我的原稿」可還原先前輸入。重整前請下載需要的報告，重整會清空工作台。手機寬度可排版，服務僅接受本機連線。

## Review a file

1. Choose **Translation file** and select a UTF-8 file, drop it or paste structured text. Choose CSV, TSV or JSON when pasting. See the CLI examples below. Use string source and target values. An empty translation can be an empty string. CSV columns must match the header. Quoted newlines work. The reported line is the final physical line of the record. JSON arrays show a one-based item index.
2. Alternatively choose **JSON dictionaries**. Supply one source object and 1–10 target objects with distinct language selections. Source language labels the scan. Each target determines the rules. Preview shows up to three entries per target. For example, try the following two files.

```json
{"home.title":"Welcome, {name}","menu":["Help"],"a/b":{"~":"Save"}}
```

```json
{"home.title":"歡迎","menu":["說明"],"a/b":{"~":"儲存"}}
```

JSON Pointer paths are relative to each original document. Dots remain literal, slashes become `~1`, tildes become `~0`, and array indexes start at zero. Here `/home.title` needs `{name}`, `/menu/0` is the first item and `/a~1b/~0` is the Save label. Containers are compared by type. Matching containers do not add a row. Missing or extra subtrees can generate findings for both parents and children. Repeated object names always produce an error at the key (S source, T target), using the first occurrence for comparison. Resolve duplicates and rescan to inspect discarded branches. JSON row mode rejects duplicate keys. Numbers, booleans and null are flagged for review in dictionaries.

3. Expand each check group to select individual rules. A group switch is on when at least one child is enabled. Ignore exact IDs or pointers, one per line. Add brand names to suppress identical-text hints. Preserved whole strings include Pi, Pi Network, LinguaDesk, HTTP(S) URLs, numbers and variable-only text. Glossaries and custom typo CSVs use `source_term,approved_target` for a source term and its translation, or a target typo and suggested correction. Save after editing. Lists apply to every selected language. Run separate scans for different glossaries.
4. Select **Run check**. Search, filter or sort the last scan. The matrix covers the entire scan. Exports contain all matching findings across pages as UTF-8 HTML, Markdown, JSON or CSV. Filter by language before exporting a single-language report. Results remain a snapshot until the next check. The ms field measures parsing and checks inside the worker. No proposed fix is applied automatically.

## Architecture and scope

The MIT [original checker](https://github.com/applemilk84/translation-quality-checker/tree/eb47625c8687e1b8d501d3515eba18b4687dd869) supplies the CLI, fixtures, tests and shared Python rules. Its original license is included. LinguaDesk adds the local server, limits, dictionary comparison, optional rules, original icons and [fictional demo](linguadesk/static/demo.json). The CLI section below describes the inherited interface.

- `linguadesk/__main__.py` serves an allowlist of bundled assets. Browser state and downloads live in vanilla JavaScript. UI strings are in `static/labels.js`. System fonts are used.
- Each valid POST runs a fixed, short-lived Python module over pipes. `service.py` adapts memory inputs, constructs JSON paths and calls `zh_tw_checker.check_entries` once per language. The CLI uses the same function. CLI reports keep Traditional Chinese messages. Web exports add localized suggestions and full fields.
- Structure checks compare placeholder counts and simple HTML tags, then use an HTML stack for pairing. Optional HTML end tags may generate warnings or errors. Markdown checks cover simple link destinations, image prefixes, bold markers and backtick counts. Complex braces trigger `icu_review`. Nested ICU branches, dialects of printf, escaped delimiters, rendered markup and semantics require manual review. No model or remote service participates.
- See [privacy and resource limits](PRIVACY.md). Run `python -m unittest discover -s tests -v` for local regression tests. In CI use the inherited CLI on trusted file paths. Code 0 allows warnings, 1 indicates error findings, 2 indicates an argument or handled file/input error.

## Original CLI reference


A zero-dependency Python tool that checks translation quality for ten
target languages: Traditional Chinese (zh-TW, the default), English,
Hindi, Vietnamese, Indonesian, Filipino, Korean, Simplified Chinese
(zh-CN), Japanese and Portuguese. It reads source/target pairs from
CSV, TSV or JSON files and reports common problems: missing
translations, broken placeholders, script mix-ups (Simplified vs
Traditional characters, half-width katakana), half-width punctuation,
inconsistent terminology, and more.

- Pure Python 3.10+ standard library — no dependencies to install.
- Markdown or HTML reports with per-type and per-severity statistics.
- Exit code `1` when any error-severity issue is found, `0` otherwise,
  so it drops straight into CI pipelines.

## Usage

```bash
python -m zh_tw_checker input.csv
python -m zh_tw_checker input.csv --format html --output report.html
python -m zh_tw_checker input.json --glossary glossary.csv --output report.md
python -m zh_tw_checker input.csv --lang ja --output report-ja.md
```

| Option | Description |
| --- | --- |
| `input` | Input file: `.csv`, `.tsv` or `.json` |
| `--format md\|html` | Report format (default `md`) |
| `--output PATH` | Write the report to a file instead of stdout |
| `--glossary PATH` | Optional glossary CSV for terminology checks |
| `--lang LANG` | Target language: `zh-TW` (default), `en`, `hi`, `vi`, `id`, `fil`, `ko`, `zh-CN`, `ja`, `pt` |

### Input format

CSV/TSV files need a header row with `source` and `target` columns and
may include an optional `id` column:

```csv
id,source,target
welcome,"Welcome, {name}!","歡迎，{name}！"
bye,Goodbye,再見
```

JSON input is an array of objects with the same fields:

```json
[
  {"id": "welcome", "source": "Welcome, {name}!", "target": "歡迎，{name}！"},
  {"source": "Goodbye", "target": "再見"}
]
```

Entries without an `id` are numbered from 1 in file order.

### Glossary format

A CSV with `source_term` and `approved_target` columns:

```csv
source_term,approved_target
file,檔案
settings,設定
user,使用者
```

## Checks

Every issue reports the entry `id`, issue `type`, `severity`
(`error` or `warning`), a Traditional Chinese message, and excerpts of
the source and target.

| Type | Severity | What it catches |
| --- | --- | --- |
| `missing_translation` | error | Target is blank |
| `untranslated` | warning | Target is identical to source (pure numbers/punctuation exempt) |
| `placeholder_mismatch` | error | `{name}`, `{{name}}`, `%s`, `%d`, `%(name)s` or HTML tags differ between source and target (multiset comparison) |
| `punctuation` | warning | Half-width `, . ? ! : ;` next to a Chinese character, or unbalanced `「」『』（）` brackets |
| `simplified_chars` | error | Simplified-only characters in the target, with Traditional suggestions (built-in table of 370+ unambiguous characters) |
| `term_inconsistency` | warning | Source contains a glossary term but the target misses the approved translation; also flags identical sources translated in different ways |
| `length_ratio` | warning | Target length outside the per-language range (zh-TW/zh-CN/ja/ko: 15%–200%; en/hi/vi/id/fil/pt: 30%–300%) |
| `duplicate_id` | warning | The same entry id appears more than once |

### Language-specific checks

Selected with `--lang`. Generic checks above apply to every language;
the rules below are added per target language and are deliberately
conservative to avoid false positives. Report messages stay in
Traditional Chinese.

| Language | Type | Severity | What it catches |
| --- | --- | --- | --- |
| `zh-TW` | `simplified_chars`, `punctuation` | error / warning | Simplified-only characters (372-character table); half-width punctuation next to Chinese characters, unbalanced `「」『』（）` |
| `zh-CN` | `traditional_chars` | error | Traditional-only characters in Simplified text (372-character reverse table) |
| `ja` | `halfwidth_katakana` | error | Half-width katakana (ｱｲｳ…) mixed into Japanese text |
| `ja` | `simplified_chars` | error | Simplified-only characters, excluding common Japanese shinjitai (国, 学, 会, …) |
| `ja` / `ko` | `punctuation` | warning | Half-width `, . ? ! : ;` next to Japanese / Hangul characters |
| `ko` | `simplified_chars` | warning | Simplified-only characters mixed into Korean text |
| `en` | `spelling_consistency` | warning | US and UK spellings mixed in one batch (color/colour, organize/organise, …) |
| `pt` | `missing_diacritics` | warning | Common words missing diacritics (nao→não, voce→você, tambem→também, …) |
| `id` | `abnormal_characters` | warning | Characters outside Indonesian orthography (ã, õ, ç, ñ) |
| `fil` | `n_tilde` | warning | `ñ` written as combining character, or missing in common loanwords (senor→señor, pinata→piñata, …) |
| `fil` | `abnormal_characters` | warning | Non-Latin letters (e.g. CJK, Cyrillic) in Filipino text |
| `vi` | `tone_marks` | warning | Combining tone marks instead of precomposed characters; long toneless sentences with several Vietnamese function words |
| `hi` | `script_ratio` | warning | No Devanagari at all, or Latin letters outnumbering Devanagari |

## Example

The `examples/` folder contains a sample file with one deliberate
mistake of each kind, plus a small glossary:

```bash
python -m zh_tw_checker examples/sample.csv --glossary examples/glossary.csv
echo $?   # 1, because error-severity issues were found
```

Output (abridged):

```markdown
# 繁體中文翻譯品質檢查報告

- 檢查筆數：8
- 問題總數：7（error 3、warning 4）

## 依類型統計

| 類型 | 數量 |
| --- | ---: |
| missing_translation | 1 |
| untranslated | 1 |
| placeholder_mismatch | 1 |
| punctuation | 1 |
| simplified_chars | 1 |
| term_inconsistency | 1 |
| length_ratio | 1 |

## 問題清單

| id | 類型 | 嚴重程度 | 說明 | 原文節錄 | 譯文節錄 |
| --- | --- | --- | --- | --- | --- |
| missing1 | missing_translation | error | 譯文空白，尚未翻譯 | Please sign in to continue |  |
| simplified1 | simplified_chars | error | 譯文含簡體專用字：爱→愛、国→國 | I love my country | 我爱我的国家 |
| ... | ... | ... | ... | ... | ... |
```

## Running the tests

```bash
python -m unittest discover -s tests -v
```

## License

MIT — see [LICENSE](LICENSE).
