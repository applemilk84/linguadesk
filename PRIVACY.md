# Privacy and operating limits

LinguaDesk is a single-computer review tool. Only run a trusted copy in a trusted directory. Open the exact numeric loopback URL printed by Python. Keep it off shared networks and avoid reverse proxies or tunnels. There is no user authentication. Other local software can make requests and consume resources. Host and browser checks protect against ordinary cross-site requests and DNS rebinding, not a compromised device.

## Data flow

- Choosing a file reads bytes into browser memory. Editing stays in that tab. Preview, Run check and glossary import/save send text to the local Python listener. The bundled demo has independent state. No document is fetched by URL. There is no analytics, synchronization or model service.
- The server accepts only the exact loopback Host including port. POST requires the same Origin, JSON and a custom header. No CORS grants are issued. Assets are allowlisted, response caching is disabled, and CSP restricts scripts and connections to self and forbids framing. Request content is never interpolated into commands, log lines or filenames.
- A worker exits after each job. No user text is deliberately persisted by the application. There are no server-side result IDs, shared histories, cookies or browser storage. Reload the page to reset, then close the tab and stop Python. Operating system swap, clipboard, browser extensions, spellcheck, crash recovery and downloads remain under your control. Use a trusted browser profile with cloud features disabled for confidential work.
- Reports include actual source and target text. Download only when needed. HTML is escaped and Markdown encodes special characters. CSV is quoted, uses a UTF-8 BOM and prefixes formula-like cells with an apostrophe. Spreadsheet importers vary. Import as text and use JSON for exact values. Protect exported files and CLI output yourself.

## Web limits

The 4 MiB ceiling applies to the complete UTF-8 JSON request including escaping and settings. Individual files of that size may need splitting. Each request permits up to 20,000 combined comparison rows before ignores, 20,000 nodes per dictionary, 32 nested path segments, 1,024 characters per pointer, 16,384 characters per field and 200 terms per list with 128 characters per term or replacement. Empty batches are rejected. Parsing also caps structural tokens and total pointer length. At most 40,000 findings, 8 Mi characters of issue fields and 24 MiB of response data are allowed. Split large or highly repetitive inputs.

The server handles up to 12 connections with a 5-second socket inactivity timeout. One scan runs at a time with a 15-second worker timeout. These bounds reduce resource exhaustion risk without guaranteeing a fixed memory footprint. The original command-line interface operates separately on files you name and does not use the Web request limits.
