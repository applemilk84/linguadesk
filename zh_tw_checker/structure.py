"""Conservative structure hints, shared by CLI and browser."""

import re
from collections import Counter
from html.parser import HTMLParser

VOID = set(
    "area base br col embed hr img input link meta param source track wbr".split()
)
SIMPLE = re.compile(r"\{\{[\w.-]+\}\}|\{[\w.-]+\}")
LINK = re.compile(r"!?\[[^\]\n]*\]\(([^()\n]*)\)")


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.bad = False

    def handle_starttag(self, tag, attrs):
        if tag not in VOID:
            self.stack.append(tag)

    def handle_startendtag(self, tag, attrs):
        pass

    def handle_endtag(self, tag):
        if not self.stack or self.stack.pop() != tag:
            self.bad = True


def broken(text):
    parser = Tags()
    try:
        parser.feed(text)
        parser.close()
    except (AssertionError, ValueError):
        return True
    return parser.bad or bool(parser.stack)


def markdown(text):
    return (
        Counter(LINK.findall(text)),
        text.count("**"),
        text.count("!["),
        text.count("\x60"),
    )


def hints(source, target):
    if any(broken(t) for t in (source, target) if "<" in t):
        yield "html_balance", "error", "請核對原文與譯文的 HTML 開關標籤與巢狀順序"
    if any(re.search("[{}]", SIMPLE.sub("", t)) for t in (source, target)):
        yield "icu_review", "warning", "複雜或未知括號語法，需人工核對 ICU 分支與參數"
    if markdown(source) != markdown(target):
        yield "markdown", "warning", "請核對 Markdown 連結、圖片、粗體或程式碼標記"
