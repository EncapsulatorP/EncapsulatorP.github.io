"""Rebuild the proof body with Pandoc 3.1.11.1. The interactive header is hand-written.

Run python3 atlas/build_collatz_mahler.py [--check] from the repository root.
This companion is independent of the preserved catalogue and generated readers.
"""
from pathlib import Path
import argparse
import re
import subprocess

HERE = Path(__file__).resolve().parent
START = '<div class="reader-prose cm-prose">\n'
STOP = '</div>\n</article></main>'
# A visual break between two math boxes remains available at narrow widths.
BREAK = "\n\n<!-- cm-break -->\n\n"
SPLITS = {
    r"\Delta^nT": ("=-", "=", "-"),
    "B_r(t)": (r"=\sum", "", r"=\sum"),
    "G_r(s)": ("+H_r", "", "+H_r"),
    "D_r(s)": ("+q^{-s}", "", "+q^{-s}"),
    "D_1(s)": ("+(1/2-", "", "+(1/2-"),
    "b_n": ("=-(n+1)", "", "=-(n+1)"),
}


def adapt(match):
    line = match.group(1)
    for prefix, (token, left, right) in SPLITS.items():
        if line.startswith(prefix):
            line = line.replace(token, left + "\n" + right, 1)
            break
    line = re.sub(r",\\q(?:uad|quad) ", ",\n", line)
    return BREAK.join("$$" + eq + "$$" for eq in line.splitlines())


def render(markdown):
    adapted = re.sub(r"^\$\$(.*)\$\$$", adapt, markdown, flags=re.MULTILINE)
    html = subprocess.check_output(
        ["pandoc", "-f", "markdown+tex_math_dollars", "-t", "html5", "--mathml", "--wrap=none"],
        input=adapted, text=True, encoding="utf-8",
    )
    html = html[html.index("<h2"):]
    html = html.replace('</math></p>\n<!-- cm-break -->\n<p><math display="block"',
                        '</math><math display="block"')
    if "<!-- cm-break -->" in html or "<merror" in html:
        raise ValueError("Check MathML conversion and the Pandoc version")
    html = re.sub(r'<p>(<math display="block".*?</math>)</p>',
                  r'<div class="cm-eq" tabindex="0" role="group" aria-label="Formula">\1</div>', html)
    link = '<li><a href="CollatzMahler.lean">'
    return html.replace(link, '<li><a href="collatz-mahler.md">Complete mathematical note in Markdown</a></li>\n' + link)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    path = HERE / "collatz-mahler.html"
    current = path.read_text(encoding="utf-8")
    if current.count(START) != 1 or current.count(STOP) != 1:
        raise ValueError("The proof region must occur exactly once")
    before, body = current.split(START)
    _, after = body.split(STOP)
    proof = render(path.with_suffix(".md").read_text(encoding="utf-8"))
    updated = before + START + proof + STOP + after
    if args.check:
        if current != updated:
            raise SystemExit("Rebuild collatz-mahler.html from the Markdown proof")
    else:
        path.write_text(updated, encoding="utf-8")


if __name__ == "__main__":
    main()
