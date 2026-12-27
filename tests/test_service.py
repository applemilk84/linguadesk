import unittest
from linguadesk.service import scan, flatten, terms, MAX_ROWS


def batch(text, **opts):
    return dict(format="csv", targets={"zh-TW": "source,target\n" + text}, **opts)


def rules(data):
    return {i["rule"] for i in scan(data)["issues"]}


class Core(unittest.TestCase):
    def test_structure(self):
        self.assertTrue(
            {"placeholder_mismatch", "html_balance", "markdown"}
            <= rules(
                batch(
                    "<i><b>{{n}} {x} %s %s %d %(u)s</b></i> **x**,<i><b>{{n}} %s %d %(u)s %f</i></b>"
                )
            )
        )
        self.assertIn("icu_review", rules(batch('"{n, plural, one {A}}",甲')))
        self.assertNotIn(
            "markdown", rules(batch("[X](a),[Y](b)", disabled=["markdown"]))
        )

    def test_keys(self):
        data = dict(
            format="dict",
            source='\ufeff{"a.b/中~":["😀"],"k":1,"t":true,"lost":1}',
            targets={"ja": '{"a.b/中~":[""],"k":1,"k":2,"t":1,"more":"+"}'},
        )
        self.assertEqual(
            rules(data),
            {
                "duplicate_key",
                "missing_key",
                "extra_key",
                "non_string",
                "type_mismatch",
                "missing_translation",
            },
        )
        self.assertIn("/a.b~1中~0/0", [i["key"] for i in scan(data)["issues"]])
        with self.assertRaisesRegex(ValueError, "duplicate_key"):
            scan(
                dict(
                    format="json",
                    targets={"en": '[{"target":"","target":"x","source":"y"}]'},
                )
            )

    def test_options(self):
        csv = "source_term,approved_target\nfile,檔案"
        self.assertTrue(
            {"term_inconsistency", "custom_typo"}
            <= rules(
                batch("file,文件", glossary=csv, typos=csv.replace("file", "文件"))
            )
        )
        self.assertFalse(rules(batch("file,文件", glossary=csv, ignore="1")))
        for s in ("https://example.test", "123", "{name} %d", "Pi", "Brand"):
            self.assertFalse(rules(batch(f"{s},{s}", brands="Brand")))

    def test_invalid(self):
        for text in (
            "",
            "[]",
            "{",
            '{"x":NaN}',
            '{"a":' + "[" * 33 + "0" + "]" * 33 + "}",
        ):
            with self.assertRaises(ValueError):
                flatten(text)
        for text in ("", "x", "a,b\n" * (MAX_ROWS + 1), "a," + "x" * 16385):
            with self.assertRaises(ValueError):
                scan(batch(text))
        with self.assertRaises(ValueError):
            terms("a,b")
