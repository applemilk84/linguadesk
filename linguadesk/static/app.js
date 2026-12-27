const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)];
const main = $("main"),
  dialog = $("dialog");
let zh = 0,
  page = "work",
  draft,
  state,
  busy = false,
  timer;
const t = (key, n = 0) => (labels[key] || rules[key]).split("|")[zh + n];
const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const icons = {
  work: "M3 4h18v16H3z M3 10h18M10 10v10",
  results: "M4 3v18h17M9 16v-5m5 5V5m5 11V9",
  guide: "M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  demo: "M6 4v16l13-8z",
  file: "M5 2h9l5 5v15H5zM14 2v6h5M9 13h6m-6 4h4",
  dict: "M9 3H6v7l-3 2 3 2v7h3m6-18h3v7l3 2-3 2v7h-3",
  arrow: "M3 12h18m-6-6 6 6-6 6",
  choose: "M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5",
  paste: "M8 5H4v17h16V5h-4M8 3h8v5H8zM8 13h8m-8 4h6",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2",
  run: "M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5m5-4 3 3 5-6",
  rules: "M3 7h5m4 0h9M8 4v6m-5 7h12m0-3v6m4-3h2",
  basic: "M3 6l2 2 4-5m2 4h10M3 16l2 2 4-5m2 4h10",
  structure: "M8 5l-6 7 6 7m8-14 6 7-6 7M14 3l-4 18",
  markup: "M3 5h18v14H3zM6 15V9l3 4 3-4v6m5-6v6m-2-2 2 2 2-2",
  writing: "M2 18 8 4l6 14m-9-5h6m3 2 3 3 5-7",
  quality: "M3 5h18M3 10h13M3 15h18M3 20h8",
  down: "M6 9l6 6 6-6",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  preview: "M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
};
const icon = (k) =>
  icons[k]
    ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
      icons[k] +
      '"/></svg>'
    : "";
const btn = (id, label = id, cls = "", ic = id) =>
  '<button class="' +
  cls +
  '" data-do="' +
  id +
  '">' +
  icon(ic) +
  t(label) +
  "</button>";
function select(id, obj, val, label) {
  return (
    '<select id="' +
    id +
    '" aria-label="' +
    t(label) +
    '">' +
    Object.entries(obj)
      .map(
        ([k, v]) =>
          '<option value="' +
          esc(k) +
          '" ' +
          (val === k ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
const groups = {
  basic:
    "missing_translation untranslated duplicate_id missing_key extra_key non_string type_mismatch",
  structure: "placeholder_mismatch html_balance",
  writing:
    "punctuation simplified_chars traditional_chars halfwidth_katakana spelling_consistency missing_diacritics abnormal_characters n_tilde tone_marks script_ratio",
  quality: "length_ratio term_inconsistency custom_typo",
  markup: "icu_review markdown",
};
function fresh() {
  return {
    mode: "file",
    from: "en",
    to: "zh-TW",
    fmt: "csv",
    file: "",
    source: "",
    targets: [{ lang: "zh-TW", text: "" }],
    names: {},
    disabled: new Set(),
    glossary: [],
    typos: [],
    brands: "",
    ignore: "",
  };
}
state = fresh();
function notice(message) {
  $("#status").hidden = true;
  clearTimeout(timer);
  let box = dialog.open ? $("#err") : $("#status");
  box.textContent = message;
  box.hidden = !message;
  if (message && busy)
    timer = setTimeout(() => (box.hidden = true), busy ? 17000 : 6500);
}
function render() {
  document.documentElement.lang = zh ? "zh-Hant" : "en";
  $("header").innerHTML =
    '<div class="bar"><strong><img src="/logo.svg" alt="">LinguaDesk</strong><nav>' +
    ["work", "results", "guide"]
      .map((k) => btn(k, k, k === page ? "active" : ""))
      .join("") +
    '</nav><aside><span class="local">' +
    t("local") +
    '</span><button data-do="locale">' +
    icon("globe") +
    (zh ? "English" : "繁中") +
    "</button></aside></div>";
  $("nav .active").setAttribute("aria-current", "page");
  main.innerHTML =
    (draft
      ? '<div class="banner">' + t("sample") + btn("back") + "</div>"
      : "") +
    '<section class="heading"><div><h1>' +
    t(page === "work" ? "title" : page) +
    "</h1>" +
    (page === "work" ? "<p>" + t("intro") + "</p>" : "") +
    "</div>" +
    btn("demo", "demo", "outline") +
    "</section>" +
    (page === "work" ? workspace() : page === "guide" ? guide() : results());
  if (page === "results" && state.result) filter();
}
function editor(key, label, placeholder) {
  let s = state,
    value =
      key === "file"
        ? s.file
        : key === "source"
          ? s.source
          : s.targets[key].text;
  return (
    '<section class="editor" data-drop="' +
    key +
    '"><div class="row"><b>' +
    label +
    "</b>" +
    btn("load:" + key, "choose", "link", "choose") +
    '</div><textarea spellcheck="false" aria-label="' +
    esc(label.replace(/<.*?>/g, "")) +
    '" data-input="' +
    key +
    '" placeholder="' +
    esc(placeholder) +
    '">' +
    esc(value) +
    "</textarea></section>"
  );
}
function workspace() {
  let s = state,
    dict = s.mode === "dict";
  let box =
    '<div class="tabs">' +
    ["file", "dict"]
      .map((k) => btn(k, k, k === s.mode ? "selected" : ""))
      .join("") +
    '</div><div class="pad">';
  box +=
    '<div class="languages"><label>' +
    t("from") +
    select("from", langs, s.from, "from") +
    "</label>" +
    icon("arrow") +
    "<label>" +
    t("to") +
    select("to", langs, dict ? s.targets[0].lang : s.to, "to") +
    "</label></div>";
  if (dict) {
    box += editor(
      "source",
      t("source") + " · " + langs[s.from],
      '{"home":"Home"}',
    );
    s.targets.forEach((o, i) => {
      if (i)
        box +=
          '<div class="row">' +
          select("lang" + i, langs, o.lang, "to") +
          btn("remove:" + i, "remove", "link", "close") +
          "</div>";
      box += editor(i, t("target") + " · " + langs[o.lang], '{"home":"首頁"}');
    });
    if (s.targets.length < 10) box += btn("add", "add", "link", "plus");
  } else if (!s.editing) {
    box +=
      '<div class="drop" data-drop="file"><img src="/files.svg" alt=""><h2>' +
      t("upload") +
      '</h2><p>CSV, TSV, JSON &nbsp;·&nbsp; 4 MiB</p><div class="actions">' +
      btn("load:file", "choose", "primary", "choose") +
      t("or") +
      btn("paste", "paste", "link") +
      "</div></div>";
  } else {
    box +=
      '<div class="row">' +
      select("fmt", { csv: "CSV", tsv: "TSV", json: "JSON" }, s.fmt, "format") +
      btn("clear", "clear", "link", "close") +
      "</div>" +
      editor(
        "file",
        esc(s.names.file || t("paste")),
        "id,source,target\nhello,Hello,你好",
      );
  }
  box +=
    '<div class="foot">' +
    (dict
      ? "<small>JSON Pointer · 1–10</small>"
      : "<small>" +
        t("schema") +
        " <code>source</code> <code>target</code> &nbsp; <code>id</code> (" +
        t("optional") +
        ")</small>") +
    btn("preview", "preview", "link") +
    "</div></div>";
  return (
    '<div class="grid"><div><article>' +
    box +
    '</article><p class="privacy">' +
    icon("lock") +
    t("privacy") +
    '</p></div><article class="settings"><h2>' +
    icon("rules") +
    t("rules") +
    "</h2>" +
    Object.entries(groups)
      .map(([g, list]) => {
        let keys = list.split(" "),
          chosen = keys.filter((k) => !s.disabled.has(k)).length;
        return (
          '<div class="group"><details><summary><i class="' +
          g +
          '">' +
          icon(g) +
          "</i>" +
          t(g) +
          icon("down") +
          "</summary>" +
          keys
            .map(
              (k) =>
                '<label><input type="checkbox" data-rule="' +
                k +
                '" ' +
                (!s.disabled.has(k) ? "checked" : "") +
                ">" +
                t(k) +
                "</label>",
            )
            .join("") +
          '</details><input type="checkbox" role="switch" aria-label="' +
          t(g) +
          '" data-group="' +
          g +
          '" ' +
          (chosen ? "checked" : "") +
          "></div>"
        );
      })
      .join("") +
    '<div class="extras">' +
    ["glossary", "typos", "exceptions"]
      .map(
        (k) =>
          '<button data-do="' +
          k +
          '">' +
          t(k) +
          (s[k]?.length ? " (" + s[k].length + ")" : "") +
          icon("plus") +
          "</button>",
      )
      .join("") +
    "</div>" +
    btn("run", "run", "primary wide") +
    "</article></div>"
  );
}
function guide() {
  return (
    '<article class="pad"><label>' +
    t("ui") +
    select("ui", { en: "English", zh: "繁體中文" }, zh ? "zh" : "en", "ui") +
    "</label>" +
    ["formats", "rules", "secure"]
      .map((k, i) => "<h3>" + t(k) + "</h3><p>" + t("help" + (i + 1)) + "</p>")
      .join("") +
    "<h3>" +
    t("rules") +
    "</h3>" +
    Object.keys(rules)
      .map((k) => "<p><b>" + t(k) + "</b> · " + t(k, 2) + "</p>")
      .join("") +
    "</article>"
  );
}
function table(headers, rows) {
  return (
    '<div class="scroll" tabindex="0"><table><thead><tr>' +
    headers.map((h) => "<th>" + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function modal(title, html) {
  dialog.innerHTML =
    '<div class="row"><h2 id="dt">' +
    t(title) +
    "</h2>" +
    btn("close", "close", "link") +
    '</div><p role="alert" id="err" hidden></p>' +
    html;
  dialog.showModal();
}
const csv = (rows) =>
  rows
    .map((row) =>
      row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
const protect = (v) =>
  /^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(v) ? "'" + v : v;
const termCSV = (rows, safe = false) =>
  rows.length
    ? csv([
        ["source_term", "approved_target"],
        ...rows.map((row) => (safe ? row.map(protect) : row)),
      ])
    : "";
let editing;
function termsRow([a, b]) {
  return (
    '<div class="term"><input aria-label="' +
    t(editing === "typos" ? "wrong" : "term") +
    '" value="' +
    esc(a) +
    '"><input aria-label="' +
    t(editing === "typos" ? "right" : "approved") +
    '" value="' +
    esc(b) +
    '">' +
    btn("del", "remove", "link", "close") +
    "</div>"
  );
}
function termsDialog(key, rows) {
  editing = key;
  modal(
    key,
    '<div class="actions">' +
      btn("import") +
      btn("csv", "export") +
      '</div><div class="term"><b>' +
      t(key === "typos" ? "wrong" : "term") +
      "</b><b>" +
      t(key === "typos" ? "right" : "approved") +
      '</b></div><div id="terms">' +
      (rows.length ? rows : [["", ""]]).map(termsRow).join("") +
      '</div><div class="row">' +
      btn("new", "new", "link", "plus") +
      btn("save", "save", "primary") +
      "</div>",
  );
}
function currentTerms() {
  return $$("#terms .term")
    .map((r) => [...r.querySelectorAll("input")].map((x) => x.value.trim()))
    .filter((r) => r.some(Boolean));
}
function payload() {
  let s = state,
    d = s.mode === "dict",
    targets = d
      ? Object.fromEntries(s.targets.map((o) => [o.lang, o.text]))
      : { [s.to]: s.file };
  if (d && Object.keys(targets).length !== s.targets.length)
    throw Error(t("uniq"));
  if (Object.values(targets).some((x) => !x.trim()) || (d && !s.source.trim()))
    throw Error(t("empty"));
  return {
    format: d ? "dict" : s.fmt,
    source: d ? s.source : "",
    targets,
    disabled: [...s.disabled],
    ignore: s.ignore,
    brands: s.brands,
    glossary: termCSV(s.glossary),
    typos: termCSV(s.typos),
  };
}
async function request(data) {
  let body = JSON.stringify(data);
  if (new Blob([body]).size > 4194304) throw Error(t("limit"));
  let response = await fetch("/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-LinguaDesk": "1" },
    body,
  });
  let r = await response.json();
  if (r.error || !response.ok)
    throw Error(
      t(r.error || "invalid") +
        (r.line ? " · " + t("line") + " " + r.line + ", " + r.column : ""),
    );
  return r;
}
function download(ext, data, name = "LinguaDesk") {
  let a = document.createElement("a");
  a.download = name + "." + ext;
  a.href = URL.createObjectURL(
    new Blob([ext === "csv" ? "\ufeff" : "", data], {
      type:
        {
          csv: "text/csv",
          json: "application/json",
          md: "text/markdown",
          html: "text/html",
        }[ext] + ";charset=utf-8",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

let visible = [],
  offset = 0;
function results() {
  let r = state.result;
  if (!r) return '<article class="pad">' + t("blank") + "</article>";
  let types = {},
    counts = {};
  for (let i of r.issues) counts[i.rule] = (counts[i.rule] || 0) + 1;
  for (let k in counts) types[k] = t(k) + " (" + counts[k] + ")";
  return (
    '<article class="pad"><div class="row"><b>' +
    t("last") +
    " · " +
    langs[r.from] +
    " · " +
    r.ms +
    " ms</b>" +
    btn("work", "work", "link") +
    "</div>" +
    table(
      ["language", "entries", "error", "warning", "issues"].map((k) => t(k)),
      Object.entries(r.stats).map(([l, s]) => [
        langs[l],
        s.entries,
        s.error,
        s.warning,
        s.error + s.warning,
      ]),
    ) +
    '</article><article class="pad report"><div class="filters"><input id="search" type="search" placeholder="' +
    t("search") +
    '" aria-label="' +
    t("search") +
    '">' +
    select(
      "language",
      {
        "": t("language"),
        ...Object.fromEntries(Object.keys(r.stats).map((l) => [l, langs[l]])),
      },
      "",
      "language",
    ) +
    select(
      "severity",
      { "": t("severity"), error: t("error"), warning: t("warning") },
      "",
      "severity",
    ) +
    select("type", { "": t("type"), ...types }, "", "type") +
    select(
      "sort",
      Object.fromEntries(
        ["severity", "key", "language", "rule"].map((k) => [
          k,
          t("sort") + " · " + t(k === "rule" ? "type" : k),
        ]),
      ),
      "severity",
      "sort",
    ) +
    '</div><div class="row"><b id="total" aria-live="polite"></b><div class="actions">' +
    select(
      "ext",
      { html: "HTML", md: "Markdown", json: "JSON", csv: "CSV" },
      "html",
      "format",
    ) +
    btn("export", "export", "primary") +
    '</div></div><div id="list"></div></article>'
  );
}
function detail(i) {
  let d = i.detail;
  if (zh || ["custom_typo", "duplicate_key", "type_mismatch"].includes(i.rule))
    return d;
  if (i.rule === "placeholder_mismatch")
    return d
      .split("：")
      .slice(1)
      .join("：")
      .replaceAll("譯文缺少", "Missing")
      .replaceAll("譯文多出", "Extra");
  if (i.rule === "term_inconsistency")
    return [...d.matchAll(/「(.*?)」/g)].map((m) => m[1]).join(" → ");
  if (i.rule === "length_ratio") return d.match(/\d+%/g)?.join(" / ");
  return d.split("：")[1]?.split("，")[0] || "";
}
function record(i) {
  return {
    language: i.language,
    severity: i.severity,
    rule: i.rule,
    key: i.key,
    line: i.line,
    source: i.source,
    target: i.target,
    message: t(i.rule),
    suggestion: [t(i.rule, 2), detail(i)].filter(Boolean).join(" "),
  };
}
function filter() {
  offset = 0;
  let q = $("#search").value.toLowerCase(),
    sort = $("#sort").value;
  const filters = ["language", "severity", "type"].map((k) => [
    k === "type" ? "rule" : k,
    $("#" + k).value,
  ]);
  visible = state.result.issues
    .filter(
      (i) =>
        filters.every(([k, v]) => !v || v === i[k]) &&
        (!q || Object.values(record(i)).join(" ").toLowerCase().includes(q)),
    )
    .sort((a, b) => a[sort].localeCompare(b[sort]));
  show();
}
function show() {
  $("#total").textContent = t("issues") + " · " + visible.length;
  $("#list").innerHTML = visible.length
    ? visible
        .slice(offset, offset + 40)
        .map(record)
        .map(
          (i) =>
            '<section class="finding"><div><span class="' +
            i.severity +
            '">' +
            t(i.severity) +
            "</span> " +
            langs[i.language] +
            " · <b>" +
            esc(i.key) +
            "</b> " +
            (i.line ? " · " + t("line") + " " + i.line : "") +
            '</div><div class="pair"><div><small>' +
            t("source") +
            "</small><pre>" +
            esc(i.source) +
            "</pre></div><div><small>" +
            t("target") +
            "</small><pre>" +
            esc(i.target) +
            "</pre></div></div><b>" +
            i.message +
            "</b> · " +
            esc(i.suggestion) +
            "</section>",
        )
        .join("") +
      '<div class="row">' +
      (offset ? btn("prev") : "") +
      (visible.length > offset + 40 ? btn("next") : "") +
      "</div>"
    : t("none");
}
function report() {
  let ext = $("#ext").value,
    items = visible.map(record),
    headers = [
      "language",
      "severity",
      "rule",
      "key",
      "line",
      "source",
      "target",
      "message",
      "suggestion",
    ],
    rows = items.map((i) => Object.values(i));
  if (ext === "json") return download(ext, JSON.stringify(items, null, 2));
  if (ext === "csv")
    return download(ext, csv([headers, ...rows].map((r) => r.map(protect))));
  if (ext === "html")
    return download(
      ext,
      '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;"><title>LinguaDesk</title><h1>LinguaDesk</h1>' +
        table(headers, rows),
    );
  let md = (v) =>
    Array.from(String(v), (c) =>
      /[\p{L}\p{N} ]/u.test(c) ? c : "&#" + c.codePointAt(0) + ";",
    ).join("");
  download(
    ext,
    [
      "# LinguaDesk",
      "",
      headers.join(" | "),
      headers.map(() => "---").join(" | "),
      ...rows.map((r) => r.map(md).join(" | ")),
    ].join("\n"),
  );
}
async function task(fn, message = "loading") {
  if (busy) return;
  busy = true;
  notice(t(message));
  main.inert = true;
  $("header").inert = true;
  try {
    await fn();
    notice("");
  } catch (e) {
    notice(e instanceof TypeError ? t("offline") : e.message);
  } finally {
    busy = false;
    main.inert = false;
    $("header").inert = false;
    if (page === "results" && !dialog.open) main.focus();
  }
}
function assign(k, v) {
  if (k === "file" || k === "source") state[k] = v;
  else state.targets[k].text = v;
}
function load(k, file) {
  if (!file) return;
  task(async () => {
    if (file.size > 4194304) throw Error(t("limit"));
    let v;
    try {
      v = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
    } catch {
      throw Error(t("invalid"));
    }
    if (k === "import") {
      let r = await request({ action: "terms", glossary: v });
      return termsDialog(editing, r.terms);
    }
    if (k === "file") {
      let fmt = file.name.split(".").pop().toLowerCase();
      if (!["csv", "tsv", "json"].includes(fmt)) throw Error(t("invalid"));
      state.fmt = fmt;
      state.editing = true;
      state.names.file = file.name;
    }
    assign(k, v);
    render();
  });
}
function choose(k) {
  let picker = document.createElement("input");
  picker.type = "file";
  picker.accept =
    k === "file" ? ".csv,.tsv,.json" : k === "import" ? ".csv" : ".json";
  picker.onchange = () => load(k, picker.files[0]);
  picker.click();
}
async function check(demo) {
  let s = state;
  if (demo) {
    let data = await (await fetch("/demo.json")).json();
    s = fresh();
    s.mode = "dict";
    s.source = JSON.stringify(data.source, null, 2);
    s.targets = Object.entries(data.targets).map(([lang, v]) => ({
      lang,
      text: JSON.stringify(v, null, 2),
    }));
  }
  let old = state;
  state = s;
  try {
    s.result = await request(payload());
  } catch (e) {
    state = old;
    throw e;
  }
  s.result.from = s.from;
  if (demo && !draft) draft = old;
  page = "results";
  render();
  window.scrollTo(0, 0);
}
document.onclick = (e) => {
  let b = e.target.closest("[data-do]");
  if (!b || busy) return;
  let [k, arg] = b.dataset.do.split(":"),
    s = state;
  if (["work", "results", "guide"].includes(k)) page = k;
  else if (k === "locale") zh = 1 - zh;
  else if (k === "back") {
    state = draft;
    draft = null;
    page = "work";
  } else if (k === "file" || k === "dict") s.mode = k;
  else if (k === "paste") {
    s.editing = true;
    render();
    return $("textarea").focus();
  } else if (k === "clear") {
    s.editing = false;
    s.file = "";
    s.names = {};
  } else if (k === "load") return choose(arg);
  else if (k === "add")
    s.targets.push({
      lang: Object.keys(langs).find(
        (l) => !s.targets.some((o) => o.lang === l),
      ),
      text: "",
    });
  else if (k === "remove") s.targets.splice(+arg, 1);
  else if (k === "run" || k === "demo")
    return task(() => check(k === "demo"), "checking");
  else if (k === "preview")
    return task(async () => {
      let r = await request({ ...payload(), action: "preview" });
      modal(
        "preview",
        table(
          ["language", "key", "source", "target"].map((x) => t(x)),
          r.sample,
        ) +
          (r.issues.some((i) => i.rule === "duplicate_key")
            ? t("duplicate_key", 2)
            : ""),
      );
    });
  else if (k === "close") return dialog.close();
  else if (["glossary", "typos"].includes(k)) return termsDialog(k, s[k]);
  else if (k === "exceptions") {
    editing = k;
    return modal(
      k,
      ["ignore", "brands"]
        .map(
          (k) =>
            "<label>" +
            t(k) +
            '<textarea id="' +
            k +
            '">' +
            esc(s[k]) +
            "</textarea></label>",
        )
        .join("") + btn("save", "save", "primary"),
    );
  } else if (k === "new") {
    $("#terms").insertAdjacentHTML("beforeend", termsRow(["", ""]));
    return $("#terms .term:last-child input").focus();
  } else if (k === "del") return b.parentElement.remove();
  else if (k === "import") return choose("import");
  else if (k === "csv")
    return download(
      "csv",
      termCSV(currentTerms(), true) || "source_term,approved_target",
      editing,
    );
  else if (k === "save") {
    if (editing === "exceptions") {
      for (let x of ["ignore", "brands"]) s[x] = $("#" + x).value;
      dialog.close();
    } else
      return task(async () => {
        s[editing] = (
          await request({ action: "terms", glossary: termCSV(currentTerms()) })
        ).terms;
        dialog.close();
        render();
      });
  } else if (k === "export") return report();
  else if (k === "next" || k === "prev") {
    offset += k === "next" ? 40 : -40;
    show();
    return $(".filters").scrollIntoView();
  }
  render();
  if (["work", "results", "guide", "back"].includes(k)) main.focus();
};
document.oninput = (e) => {
  let el = e.target;
  if (el.dataset.input !== undefined) assign(el.dataset.input, el.value);
  if (el.id === "search") filter();
};
document.onchange = (e) => {
  let el = e.target,
    k = el.id,
    s = state,
    v = el.value;
  if (k === "ui") zh = Number(v === "zh");
  else if (["language", "severity", "type", "sort"].includes(k))
    return filter();
  else if (k === "to" && s.mode === "dict") s.targets[0].lang = v;
  else if (["from", "to", "fmt"].includes(k)) s[k] = v;
  else if (k.startsWith("lang")) s.targets[+k.slice(4)].lang = v;
  else if (el.dataset.rule || el.dataset.group) {
    let group = el.closest(".group");
    for (let r of el.dataset.rule
      ? [el.dataset.rule]
      : groups[el.dataset.group].split(" "))
      s.disabled[el.checked ? "delete" : "add"](r);
    if (el.dataset.group)
      group
        .querySelectorAll("details input")
        .forEach((x) => (x.checked = el.checked));
    group.querySelector("[role=switch]").checked = !!group.querySelector(
      "details input:checked",
    );
    return;
  } else return;
  render();
  $("#" + k)?.focus();
};
document.ondragover = (e) => {
  e.preventDefault();
  e.target.closest("[data-drop]")?.classList.add("over");
};
document.ondragleave = (e) =>
  e.target.closest("[data-drop]")?.classList.remove("over");
document.ondrop = (e) => {
  e.preventDefault();
  let box = e.target.closest("[data-drop]");
  if (box && !dialog.open) {
    box.classList.remove("over");
    load(box.dataset.drop, e.dataTransfer.files[0]);
  }
};
render();
