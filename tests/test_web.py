import http.client
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
import unittest
from unittest.mock import patch

from linguadesk.__main__ import Server, Handler
from linguadesk.service import MAX_BYTES
from zh_tw_checker import (
    SUPPORTED_LANGUAGES,
    check_entries,
    load_entries,
    load_glossary,
)

ROOT = Path(__file__).resolve().parents[1]


class Local(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = Server(("127.0.0.1", 0), Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.port = cls.server.server_port
        cls.host = f"127.0.0.1:{cls.port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.thread.join()
        cls.server.server_close()

    def request(self, body=None, path="/scan", **headers):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=20)
        options = {
            "Host": self.host,
            "Origin": "http://" + self.host,
            "X-LinguaDesk": "1",
            "Content-Type": "application/json",
        }
        options.update(headers)
        if isinstance(body, dict):
            body = json.dumps(body).encode()
        c.request("GET" if body is None else "POST", path, body, options)
        r = c.getresponse()
        data = r.read()
        c.close()
        self.assertEqual(r.getheader("Cache-Control"), "no-store")
        self.assertIn("frame-ancestors 'none'", r.getheader("Content-Security-Policy"))
        return r.status, data

    def post(self, data):
        status, body = self.request(data)
        self.assertEqual(status, 200)
        return json.loads(body)

    def test_cli_vs_http(self):
        sample = ROOT / "examples/sample.csv"
        terms = ROOT / "examples/glossary.csv"
        out = self.post(
            dict(
                format="csv",
                targets={"zh-TW": sample.read_text("utf8")},
                glossary=terms.read_text("utf8"),
            )
        )
        expected = check_entries(load_entries(sample), load_glossary(terms)).issues
        self.assertEqual(
            [(i["key"], i["rule"], i["severity"], i["detail"]) for i in out["issues"]],
            [(i.id, i.type, i.severity, i.message) for i in expected],
        )
        for fmt in ("md", "html"):
            run = subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "zh_tw_checker",
                    str(sample),
                    "--glossary",
                    str(terms),
                    "--format",
                    fmt,
                ],
                cwd=ROOT,
                capture_output=True,
                encoding="utf8",
                env=dict(os.environ, PYTHONUTF8="1"),
            )
            self.assertEqual(run.returncode, 1)
            for i in expected:
                self.assertIn(i.id, run.stdout)
                self.assertIn(i.type, run.stdout)
        self.assertEqual(
            subprocess.run(
                [sys.executable, "-m", "zh_tw_checker", "absent.csv"],
                cwd=ROOT,
                capture_output=True,
            ).returncode,
            2,
        )

    def test_boundary(self):
        self.assertEqual(self.request(path="/")[0], 200)
        self.assertEqual(self.request(path="/../README.md")[0], 404)
        for bad in (
            {"Host": "other.test"},
            {"Origin": "null"},
            {"Origin": "https://remote.test"},
            {"X-LinguaDesk": ""},
            {"Sec-Fetch-Site": "cross-site"},
            {"Content-Type": "text/plain"},
        ):
            self.assertEqual(self.request(b"{}", **bad)[0], 403)
        self.assertEqual(
            self.request(b"", **{"Content-Length": str(MAX_BYTES + 1)})[0], 413
        )
        with patch("linguadesk.__main__.TIMEOUT", 0.0001):
            self.assertEqual(self.request(b"{}")[0], 408)

    def test_invalid(self):
        for bad in (
            b"\xff",
            b"",
            b"[]",
            b'{"a":1,"a":2}',
            dict(format="csv", targets={"en": 'source,target\n"oops,a'}),
            dict(format="json", targets={"en": "[" * 34 + "]" * 34}),
        ):
            self.assertIn("error", self.post(bad))

    def test_demo_all_languages(self):
        fixture = json.loads((ROOT / "linguadesk/static/demo.json").read_text("utf8"))
        result = self.post(
            dict(
                format="dict",
                source=json.dumps(fixture["source"]),
                targets={k: json.dumps(v) for k, v in fixture["targets"].items()},
            )
        )
        self.assertEqual(set(result["stats"]), set(SUPPORTED_LANGUAGES))
        for lang, stats in result["stats"].items():
            self.assertGreater(stats["error"], 0)
            self.assertGreater(stats["warning"], 0)
        self.assertFalse(any(i["key"] == "/login" for i in result["issues"]))

    def test_bom_and_repeat(self):
        for fmt, content in (
            ("tsv", '\ufeffid\tsource\ttarget\na\t"x\ny"\t"測試"\na\t{n}\t甲'),
            (
                "json",
                '\ufeff[{"id":"a","source":"😀","target":"甲"},{"id":"a","source":"{n}","target":"乙"}]',
            ),
        ):
            out = self.post(dict(format=fmt, targets={"zh-TW": content}))
            self.assertEqual(
                {i["rule"] for i in out["issues"]},
                {"duplicate_id", "placeholder_mismatch"},
            )
        second = self.post(dict(format="csv", targets={"en": "source,target\nA,B"}))
        self.assertEqual(second["issues"], [])

    def test_tokens(self):
        for tok in ("{name}", "{{name}}", "%s", "%d", "%(name)s", "<br>"):
            for left, right in [(tok, ""), ("", tok), (tok * 2, tok), (tok, tok * 2)]:
                data = dict(
                    format="csv", targets={"en": f"source,target\nA{left},B{right}"}
                )
                self.assertIn(
                    "placeholder_mismatch",
                    [i["rule"] for i in self.post(data)["issues"]],
                )
        self.assertFalse(
            self.post(dict(format="csv", targets={"en": "source,target\nA %%s,Bravo"}))[
                "issues"
            ]
        )
