#!/usr/bin/env python3
r"""Guard the written notes against two GitHub-rendering regressions.

1. GitHub's Markdown pass consumes a backslash before ASCII punctuation, so
   TeX spacing such as \, \; \! inside $...$ reaches MathJax as stray , ; !
   Use \thinspace, \quad, or no spacing instead.
2. Proof references must point at a canonical destination, not at a
   JavaScript redirect stub (which GitHub shows as source, not as the proof).

Usage: python3 atlas/verify_notes_markup.py [files...]
Default: atlas/stress-test-notes.md. Exits nonzero on any finding.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
STUBS = ("paper-atlas-preview.html", "reading-room-preview.html")
MATH = re.compile(r"\$\$.*?\$\$|\$[^$\n]+\$", re.S)
ESCAPED = re.compile(r"\\[,;!:#&%]")
ANCHOR = re.compile(r"https://encapsulatorp\.github\.io/#([A-Za-z0-9_-]+)")


def check(path: pathlib.Path, index_html: str) -> list[str]:
    text = path.read_text(encoding="utf-8")
    problems = []
    for block in MATH.finditer(text):
        for hit in ESCAPED.finditer(block.group()):
            line = text.count("\n", 0, block.start() + hit.start()) + 1
            problems.append(f"{path.name}:{line}: {hit.group()} inside math is eaten by GitHub Markdown")
    for stub in STUBS:
        for hit in re.finditer(re.escape(stub), text):
            line = text.count("\n", 0, hit.start()) + 1
            problems.append(f"{path.name}:{line}: link goes through redirect stub {stub}")
    for hit in ANCHOR.finditer(text):
        if f'id="{hit.group(1)}"' not in index_html:
            line = text.count("\n", 0, hit.start()) + 1
            problems.append(f"{path.name}:{line}: index.html has no id=\"{hit.group(1)}\"")
    return problems


def main() -> int:
    files = [pathlib.Path(a) for a in sys.argv[1:]] or [ROOT / "atlas/stress-test-notes.md"]
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    problems = [p for f in files for p in check(f, index_html)]
    print("\n".join(problems) if problems else f"ok: {len(files)} file(s), no eaten TeX escapes, no stub links, all anchors present")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
