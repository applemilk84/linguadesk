"""One bounded job, with no persistent session or disk inputs."""

import csv
import json
import sys
from zh_tw_checker.checker import unique_object
from .service import scan, MAX_BYTES, terms, check_shape

ERRORS = {"columns", "empty", "duplicate_key", "object", "limit", "terms"}


def job(raw):
    try:
        text = raw.decode("utf-8-sig")
        check_shape(text, 4)
        data = json.loads(text, object_pairs_hook=unique_object)
        if data.get("action") == "terms":
            result = {"terms": list(terms(data["glossary"]).items())}
        else:
            result = scan(data, data.get("action") == "preview")
        output = json.dumps(result, ensure_ascii=False).encode()
        if len(output) > 6 * MAX_BYTES:
            return b'{"error":"limit"}'
        return output
    except json.JSONDecodeError as err:
        return json.dumps(
            dict(error="invalid", line=err.lineno, column=err.colno)
        ).encode()
    except (
        csv.Error,
        ValueError,
        KeyError,
        AttributeError,
        TypeError,
        OverflowError,
        RecursionError,
    ) as err:
        return json.dumps(
            {"error": str(err) if str(err) in ERRORS else "invalid"}
        ).encode()


if __name__ == "__main__":
    sys.stdout.buffer.write(job(sys.stdin.buffer.read(MAX_BYTES + 1)))
