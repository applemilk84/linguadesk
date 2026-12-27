const langs = {
  "zh-TW": "繁體中文",
  en: "English",
  hi: "हिन्दी",
  vi: "Tiếng Việt",
  id: "Bahasa Indonesia",
  fil: "Filipino",
  ko: "한국어",
  "zh-CN": "简体中文",
  ja: "日本語",
  pt: "Português",
};
const labels = {
  work: "Workspace|檢查工作台",
  results: "Results|結果中心",
  guide: "Settings & guide|設定與指南",
  local: "Local only|僅限本機",
  title: "Translation checker|翻譯品質檢查",
  intro:
    "Check translations for missing text, broken variables and language issues.|檢查漏譯、變數缺漏及各語言常見問題。",
  demo: "Run demo|執行示範",
  sample: "Fictional demo · 10 languages|虛構示範 · 十種語言",
  back: "Back to my draft|回到我的原稿",
  file: "Translation file|翻譯檔案",
  dict: "JSON dictionaries|JSON 字典",
  from: "Source language|原文語言",
  to: "Target language|目標語言",
  source: "Source|原文",
  target: "Translation|譯文",
  upload: "Drop your file here|拖曳檔案至此",
  choose: "Choose file|選擇檔案",
  paste: "Paste text|貼上文字",
  or: "or|或",
  preview: "Preview data|預覽資料",
  run: "Run check|開始檢查",
  add: "Add target|新增目標語言",
  remove: "Remove|移除",
  clear: "Clear|清除",
  format: "Format|格式",
  privacy: "Your files stay on this computer.|檔案僅在這台電腦處理。",
  schema: "Required columns|必要欄位",
  optional: "optional|選填",
  rules: "Check settings|檢查設定",
  all: "All|全部",
  glossary: "Glossary|術語表",
  typos: "Custom typos|自訂錯字",
  exceptions: "Ignore list & brands|忽略清單與品牌",
  edit: "Edit|編輯",
  save: "Save|儲存",
  close: "Close|關閉",
  import: "Import CSV|匯入 CSV",
  export: "Export|匯出",
  term: "Source term|原文術語",
  approved: "Approved translation|核定譯文",
  wrong: "Typo|錯字",
  right: "Correction|正確用字",
  new: "Add row|新增一列",
  ignore:
    "Ignore exact IDs or JSON pointers, one per line|忽略完整 ID 或 JSON 指標，每行一筆",
  brands: "Additional brand names, one per line|額外保留的品牌，每行一筆",
  checking: "Checking…|檢查中…",
  loading: "Reading data…|讀取資料中…",
  invalid:
    "Check UTF-8, quoting, JSON syntax and selected format.|請核對 UTF-8、引號、JSON 語法及所選格式。",
  columns:
    "Include source and target with matching columns. Glossaries need source_term and approved_target.|請確認 source、target 與各列欄數一致。術語表須有 source_term、approved_target。",
  terms: "Use unique terms and fill both columns.|請填滿兩欄並避免重複術語。",
  object: "Provide a JSON object for each dictionary.|每份字典須為 JSON 物件。",
  limit:
    "Limit exceeded. Split the input into smaller batches. See guide.|超過上限，請分批檢查，詳見指南。",
  busy: "Another check is running. Retry shortly.|另一項檢查執行中，請稍後再試。",
  timeout:
    "15 second limit reached. Try a smaller batch.|已達 15 秒上限，請縮小批次。",
  empty: "Add data before checking.|請先加入資料。",
  uniq: "Choose a different language for each target.|每份目標字典請選不同語言。",
  language: "Language|語言",
  error: "Errors|錯誤",
  warning: "Warnings|警告",
  issue: "Issue|問題",
  issues: "Issues|問題數",
  entries: "Entries|筆數",
  line: "Line|行號",
  key: "Key|鍵名",
  suggestion: "Suggestion|建議",
  search: "Search keys, text or issues|搜尋鍵名、文字或問題",
  sort: "Sort|排序",
  severity: "Severity|嚴重度",
  type: "Type|類型",
  none: "No matching issues|沒有符合的問題",
  blank:
    "Run a check or try the ten-language demo to see results.|開始檢查或試用十語示範以查看結果。",
  prev: "Previous|上一頁",
  next: "Next|下一頁",
  ui: "Interface language|介面語言",
  formats: "File formats|檔案格式",
  help1:
    "Use UTF-8 CSV, TSV or a JSON array of objects with source, target and optional id. For dictionaries, add one JSON object per language. Paths use JSON Pointer (/ → ~1, ~ → ~0). Duplicate keys are always reported. The first value is used. S = source, T = target.|使用 UTF-8 CSV、TSV 或 JSON 物件陣列，包含 source、target，id 選填。字典模式每語言一份 JSON 物件。路徑使用 JSON Pointer（/ → ~1，~ → ~0）。重複鍵一律回報，採第一個值。S 為原文，T 為譯文。",
  help2:
    "Rules only. LinguaDesk cannot judge meaning, fluency or all typos. Source language is a label. The target selects script and spelling hints. Expand a rule group to customize it. Glossary and typo CSV use source_term,approved_target across all targets. Review complex ICU, markup and grammar manually.|僅做規則檢查，無法判斷語意、流暢度或所有錯字。原文語言為標示，目標語言決定字形及拼字提示。展開規則群組可個別調整。術語與錯字 CSV 均使用 source_term,approved_target，套用全部目標。複雜 ICU、標記及文法須人工核對。",
  help3:
    "No automatic uploads or saved drafts. Reloading resets the session. Demo runs separately. Exports include the filtered text, so keep downloads private. Limits per request: 4 MiB including JSON encoding, 20,000 entries or nodes per dictionary, 32 levels, 16,384 characters per field, 200 terms per list, 15 seconds.|不自動上傳或儲存原稿，重整即重置。示範獨立執行。匯出含篩選後的文字，請妥善保管。每次請求含 JSON 編碼上限 4 MiB，總計 20,000 筆、每份字典 20,000 節點、32 層、每欄 16,384 字元、每表 200 詞、15 秒。",
  secure: "Privacy & limits|隱私與限制",
  basic: "Completeness|完整性",
  structure: "Variables & HTML|變數與 HTML",
  markup: "ICU & Markdown|ICU 與 Markdown",
  writing: "Language & spelling|語言與拼字",
  quality: "Length & terminology|長度與術語",
  custom: "Dictionaries|自訂詞庫",
  enable: "Enable|啟用",
  last: "Last check|上次檢查",
  details: "Details|詳情",
  count: "Selected|已選",
  offline:
    "Cannot reach the local app. Check the terminal.|無法連上本機程式，請檢查終端機。",
};
const rules = {
  missing_translation:
    "Empty translation|空譯文|Fill in the translation.|請補上譯文。",
  untranslated:
    "Untranslated|原譯相同|Translate the text or add a preserved brand.|請翻譯或加入保留品牌。",
  duplicate_id: "Duplicate ID|重複 ID|Assign a unique ID.|請使用唯一 ID。",
  duplicate_key:
    "Duplicate key|重複鍵|Rename or remove the repeated key. First value used.|請移除或更名，暫採第一個值。",
  missing_key:
    "Missing key|缺少鍵|Add this path to the target.|請在譯文新增此路徑。",
  extra_key:
    "Extra key|多餘鍵|Verify this path against the source.|請確認原文是否需要此路徑。",
  non_string: "Non-string|非字串|Verify the value manually.|請人工確認此值。",
  type_mismatch:
    "Type mismatch|型別不同|Match the source value type.|請與原文型別一致。",
  placeholder_mismatch:
    "Variable or tag mismatch|變數或標籤不符|Match each token and its count.|請還原各變數、標籤及次數。",
  html_balance:
    "Unbalanced HTML|HTML 未配對|Close tags in reverse opening order on both sides.|請依反向順序關閉兩側標籤。",
  icu_review:
    "ICU review|人工核對 ICU|Manually verify unfamiliar braces and plural branches.|請人工核對未知括號語法與複數分支。",
  markdown:
    "Markdown mismatch|Markdown 不符|Check links, image markers, bold and code.|請核對連結、圖片、粗體與程式碼。",
  punctuation:
    "Punctuation|標點|Check full-width punctuation and paired brackets.|請核對全形標點和成對括號。",
  simplified_chars:
    "Simplified characters|簡體字|Review the suggested character forms.|請確認建議字形。",
  traditional_chars:
    "Traditional characters|繁體字|Review the proposed simplified forms.|請確認建議簡體字。",
  halfwidth_katakana:
    "Half-width katakana|半形片假名|Use full-width katakana.|請改用全形片假名。",
  spelling_consistency:
    "US / UK spelling|英美拼字混用|Use one spelling convention across the batch.|請統一整批拼字習慣。",
  missing_diacritics:
    "Diacritics|變音符號|Check Portuguese accents.|請確認葡語重音符號。",
  abnormal_characters:
    "Unexpected script|異常字元|Verify unusual letters for this language.|請核對異常字母。",
  n_tilde:
    "Check ñ|核對 ñ|Check loanwords and precomposed ñ.|請核對借詞與預組字元 ñ。",
  tone_marks:
    "Tone marks|聲調|Verify Vietnamese accents and NFC normalization.|請核對越南語聲調與 NFC 正規化。",
  script_ratio:
    "Script ratio|文字比例|Verify Devanagari and untranslated Latin text.|請核對天城文及未譯拉丁字母。",
  length_ratio:
    "Length ratio|長度比例|Check for omissions or repeated text.|請確認是否漏譯或重複。",
  term_inconsistency:
    "Terminology|術語不一致|Use the approved term or align repeated translations.|請使用核定術語或統一相同原文的譯法。",
  custom_typo:
    "Custom typo|自訂錯字|Review your dictionary replacement.|請確認自訂替代詞。",
};
