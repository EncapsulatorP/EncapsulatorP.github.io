"""Optional refresh from a directory of public main-branch checkouts.

Supply only verified public repositories in the input directory. Review the diff
before committing. Normal wiki builds have no network or checkout dependency.
"""
from pathlib import Path
import json
import re
import sys
from urllib.parse import urlsplit

PROFILE = ".github"
SITE = "EncapsulatorP.github.io"


def readme_graph(checkouts):
    edges = {}
    for name, path in sorted(checkouts.items()):
        text = re.sub(r"<!--.*?-->|^```.*?^```|^~~~.*?^~~~", "", path.read_text(encoding="utf-8"), flags=re.M | re.S)
        links = re.findall(r'(?<!!)\[[^\]\n]*\]\(<?(https?://[^\s)>]+)|<a\s+[^>]*?href=["\'](https?://[^"\']+)', text, re.I)
        out = set()
        for md, tag in links:
            u = urlsplit(md or tag)
            if u.hostname in {"encapsulatorp.com", "encapsulatorp.github.io", "www.encapsulatorp.com"}:
                if not u.path or u.path.endswith(("/", ".html")):
                    out.add(u.path or "/")
            elif u.hostname == "github.com":
                match = re.match(r"/EncapsulatorP/([^/]+)", u.path, re.I)
                if match and match[1] in checkouts and match[1] != name:
                    out.add(match[1])
        edges[name] = sorted(out)
    return edges


if __name__ == "__main__":
    repos = {folder.name: folder / ("profile/README.md" if folder.name == PROFILE else "README.md")
             for folder in Path(sys.argv[1]).iterdir() if (folder / ".git").exists()}
    if not {SITE, PROFILE} <= repos.keys():
        raise SystemExit("Include the site and organization profile checkouts")
    print(json.dumps(readme_graph(repos), indent=2))
