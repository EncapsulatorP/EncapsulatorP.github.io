#!/usr/bin/env python3
"""Point local Markdown links at their rendered view on GitHub.

The site serves .md files as raw text, so a link to one opens unformatted source.
This rewrites every relative href ending in .md, in every published HTML page except the atlas readers, to
https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/<path>, where GitHub
renders it. It is idempotent; run it from the repository root after rebuilding pages:

    python3 tools/link_markdown.py          rewrite
    python3 tools/link_markdown.py --check  fail if a raw Markdown link remains
"""
import pathlib
import posixpath
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BLOB = "https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/"
SKIP = ("qa/", "node_modules/", ".git/")
HREF = re.compile(r'href="([^"#?:]+\.md)(#[^"]*)?"')


def rewrite(rel: str, text: str):
    base = posixpath.dirname(rel)
    count = 0

    def swap(match):
        nonlocal count
        target = posixpath.normpath(posixpath.join(base, match.group(1)))
        if target.startswith("..") or not (ROOT / target).is_file():
            return match.group(0)
        count += 1
        return f'href="{BLOB}{target}{match.group(2) or ""}"'

    return HREF.sub(swap, text), count


def main():
    check = "--check" in sys.argv
    total = 0
    for path in sorted(ROOT.rglob("*.html")):
        rel = path.relative_to(ROOT).as_posix()
        if rel.startswith(SKIP) or "/vendor/" in rel:
            continue
        text = path.read_text(encoding="utf-8")
        if 'id="reader-config"' in text:
            continue  # atlas readers keep a relative link to their own source; atlas/verify_html_semantics.py requires it
        new, count = rewrite(rel, text)
        if count:
            total += count
            if check:
                print(f"{rel}: {count} raw Markdown link(s)")
            else:
                path.write_text(new, encoding="utf-8")
    print(f"{'found' if check else 'rewrote'} {total} Markdown link(s)")
    return 1 if check and total else 0


if __name__ == "__main__":
    sys.exit(main())
