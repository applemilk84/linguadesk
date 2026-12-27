"""Measure the actual HTTP entry point. Start LinguaDesk first."""

import http.client
import json
import os
import time

host = "127.0.0.1:" + os.getenv("PORT", "18763")
for count in [1000, 10000, 20000, 20001]:
    text = "id,source,target\n" + "".join(
        f"row{i},Hello {{name}} {i},你好 {{name}} {i}\n" for i in range(count)
    )
    raw = json.dumps(
        dict(format="csv", targets={"zh-TW": text}), ensure_ascii=False
    ).encode()
    start = time.perf_counter()
    c = http.client.HTTPConnection(host, timeout=20)
    c.request(
        "POST",
        "/scan",
        raw,
        {
            "Content-Type": "application/json",
            "X-LinguaDesk": "1",
            "Origin": "http://" + host,
        },
    )
    r = c.getresponse()
    data = json.load(r)
    elapsed = round(1000 * (time.perf_counter() - start), 2)
    c.close()
    assert r.status == 200
    if count <= 20000:
        assert data["stats"]["zh-TW"]["entries"] == count and not data["issues"]
    else:
        assert data["error"] == "limit"
    print(count, len(raw), data.get("ms", data.get("error")), elapsed)
