"""Stateless adapters. Input is text, never a server-side filename."""

import csv
import io
import json
import math
import re
import time
from collections import Counter
from zh_tw_checker import Entry, SUPPORTED_LANGUAGES, check_entries
from zh_tw_checker.checker import unique_object

MAX_BYTES = 4 * 1024**2
MAX_ROWS = 20000
MAX_FIELD = 16384


def require(ok, code="invalid"):
    if not ok:
        raise ValueError(code)


def atom(value):
    require(isinstance(value, str))
    require(len(value) <= MAX_FIELD, "limit")
    require("\0" not in value)
    value.encode("utf8")
    return value


def table(text, columns, delimiter=","):
    reader = csv.reader(
        io.StringIO(text.lstrip("\ufeff"), newline=""), delimiter=delimiter, strict=True
    )
    header = [atom(k.strip()) for k in next(reader, [])]
    require(len(set(header)) == len(header) and set(columns) <= set(header), "columns")
    for cells in reader:
        if cells:
            require(len(cells) == len(header), "columns")
            yield reader.line_num, dict(zip(header, map(atom, cells)))


def terms(text):
    mapping = {}
    if text.strip():
        for _, row in table(text, ("source_term", "approved_target")):
            a, b = (row[k].strip() for k in ("source_term", "approved_target"))
            require(a and b and a not in mapping, "terms")
            require(max(len(a), len(b)) <= 128 and len(mapping) < 200, "limit")
            mapping[a] = b
    return mapping


class Object(dict):
    def __init__(self, pairs):
        super().__init__()
        self.duplicates = set()
        for key, value in pairs:
            if key in self:
                self.duplicates.add(key)
            else:
                self[key] = value


def check_shape(text, levels):
    """Bound structural work before building Python objects, including ignored fields."""
    depth = tokens = 0
    quoted = False
    for match in re.finditer(r'\\.|["{}\[\],:]', text):
        token = match[0]
        if token == '"':
            quoted = not quoted
        elif not quoted:
            tokens += 1
            depth += (token in ("[", "{")) - (token in ("]", "}"))
            require(depth <= levels and tokens <= 250000, "limit")


def parse(text, hook):
    check_shape(text, 33 if hook is Object else 32)

    def invalid(_):
        raise ValueError("invalid")

    return json.loads(
        text.lstrip("\ufeff"), object_pairs_hook=hook, parse_constant=invalid
    )


def pairs(text, fmt):
    if fmt == "json":
        data = parse(text, unique_object)
        require(isinstance(data, list), "columns")
        rows = enumerate(data, 1)
    else:
        require(fmt in ("csv", "tsv"))
        rows = table(text, ("source", "target"), "\t" if fmt == "tsv" else ",")
    for index, (line, row) in enumerate(rows, 1):
        require(isinstance(row, dict) and {"source", "target"} <= row.keys(), "columns")
        key = row.get("id")
        require(isinstance(key, (str, int, type(None))))
        src, dst = (
            atom(row[k] if row[k] is not None else "") for k in ("source", "target")
        )
        if fmt != "json" and not (src.strip() or dst.strip()):
            continue
        if fmt != "json":
            key = (key or "").strip()
        yield line, Entry(atom(str(index if key in ("", None) else key)), src, dst)


def flatten(text):
    root = parse(text, Object)
    require(isinstance(root, Object), "object")
    nodes, duplicates = {}, set()
    path_size = 0

    def walk(item, path, depth):
        nonlocal path_size
        path_size += len(path)
        require(
            depth <= 32
            and len(path) <= 1024
            and len(nodes) < MAX_ROWS
            and path_size <= MAX_BYTES,
            "limit",
        )
        if path:
            nodes[path] = item
        if isinstance(item, (Object, list)):
            for k, value in (
                item.items() if isinstance(item, Object) else enumerate(item)
            ):
                child = path + "/" + atom(str(k)).replace("~", "~0").replace("/", "~1")
                if isinstance(item, Object) and k in item.duplicates:
                    duplicates.add(child)
                walk(value, child, depth + 1)
        elif isinstance(item, str):
            atom(item)
        elif isinstance(item, float):
            require(math.isfinite(item))

    walk(root, "", 0)
    return nodes, duplicates


def display(value):
    if isinstance(value, (list, dict)):
        return "[…]" if isinstance(value, list) else "{…}"
    return value if isinstance(value, str) else json.dumps(value)


def compare(source, target):
    src, sd = source
    dst, td = target
    for path in dict.fromkeys((*src, *dst)):
        a, b = src.get(path), dst.get(path)
        entry = Entry(
            path, display(a) if path in src else "", display(b) if path in dst else ""
        )
        flags = []
        if path in sd or path in td:
            flags.append(
                (
                    "duplicate_key",
                    "error",
                    ("S" if path in sd else "") + ("T" if path in td else ""),
                )
            )
        if path not in src:
            flags.append(("extra_key", "warning", ""))
        elif path not in dst:
            flags.append(("missing_key", "error", ""))
        elif type(a) is not type(b) and not ({type(a), type(b)} <= {int, float}):
            flags.append(
                ("type_mismatch", "error", f"{type(a).__name__} → {type(b).__name__}")
            )
        elif isinstance(a, (list, dict)):
            if not flags:
                continue
        elif not isinstance(a, str):
            flags.append(("non_string", "warning", ""))
        if path in dst and (
            b is None
            or (not isinstance(a, str) and isinstance(b, str) and not b.strip())
        ):
            flags.append(("missing_translation", "error", ""))
        yield "", entry, flags, isinstance(a, str) and isinstance(b, str)


def scan(data, preview=False):
    start = time.perf_counter()
    fmt = data["format"]
    targets = data["targets"]
    require(
        isinstance(targets, dict) and 1 <= len(targets) <= (10 if fmt == "dict" else 1)
    )
    require(set(targets) <= set(SUPPORTED_LANGUAGES))
    require(
        len(data.get("ignore", "")) <= 262144 and len(data.get("brands", "")) <= 65536,
        "limit",
    )
    ignore = set(data.get("ignore", "").splitlines())
    brands = {"Pi", "Pi Network", "LinguaDesk", *data.get("brands", "").splitlines()}
    disabled = set(data.get("disabled", []))
    glossary = terms(data.get("glossary", ""))
    typos = terms(data.get("typos", ""))
    source = flatten(data["source"]) if fmt == "dict" else None
    issues, sample, stats = [], [], {}
    total = size = 0
    for lang, text in targets.items():
        entries, lines, counts = [], {}, Counter()

        def add(e, rule, severity, detail):
            nonlocal size
            if rule in disabled and rule != "duplicate_key":
                return
            size += len(e.id) + len(e.source) + len(e.target) + len(detail)
            require(size <= MAX_BYTES * 2 and len(issues) < 40000, "limit")
            counts[severity] += 1
            issues.append(
                dict(
                    language=lang,
                    key=e.id,
                    line=lines.get(id(e), ""),
                    source=e.source,
                    target=e.target,
                    rule=rule,
                    severity=severity,
                    detail=detail,
                )
            )

        rows = (
            compare(source, flatten(text))
            if source
            else ((n, e, [], True) for n, e in pairs(text, fmt))
        )
        count = 0
        for line, e, flags, check in rows:
            total += 1
            require(total <= MAX_ROWS, "limit")
            if e.id in ignore and not any(r == "duplicate_key" for r, *_ in flags):
                continue
            count += 1
            if count <= 3:
                sample.append([lang, e.id, e.source, e.target])
            for flag in flags:
                add(e, *flag)
            if check and not preview:
                entries.append(e)
                lines[id(e)] = line
        if not preview:
            result = check_entries(
                entries,
                glossary,
                lang,
                brands=brands,
                typos=typos,
                disabled=disabled,
                max_issues=40000,
            )
            for issue in result.issues:
                add(issue.entry, issue.type, issue.severity, issue.message)
        stats[lang] = dict(
            entries=count, error=counts["error"], warning=counts["warning"]
        )
    require(total, "empty")
    return dict(
        stats=stats,
        issues=issues,
        sample=sample,
        ms=round((time.perf_counter() - start) * 1000, 2),
    )
