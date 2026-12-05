#!/usr/bin/env python3
"""Build the static repository mirror, llms.txt and llms-full.txt.

For every public repository of the organisation that is present as a local
clone under --src, this script reads README.md and, when present, results.md
and plan.md (root of the repository, any letter case), and writes

    repos/<repo>/index.html   one static, JavaScript-free page per repository
    repos/index.html          list of all mirrored repositories
    llms.txt                  llmstxt.org index of the key pages
    llms-full.txt             README / results / plan text of every mirrored repo

and appends the new pages to sitemap.xml (append only; existing lines are
never changed).

Standard library only. Re-runnable: a second run with unchanged clones writes
byte-identical files.

Usage
-----
    mkdir -p /tmp/ro && cd /tmp/ro
    git clone -q --depth 1 https://github.com/EncapsulatorP/<repo>   # one per repo
    python3 tools/build_repo_mirror.py --src /tmp/ro
    python3 tools/build_repo_mirror.py --check        # validate generated pages

Only repositories named in PUBLIC_REPOS are mirrored. The clones must be made
anonymously (no credentials); a repository that cannot be cloned that way is
private and must not be placed in --src. With --verify-public the script also
runs an anonymous `git ls-remote` per repository and skips any that fails.

The clones are treated as data: the named text files are read from the tree
of the clone's HEAD commit (never from the work tree, so local edits and
untracked files are not mirrored), symbolic links are ignored, and nothing
from a clone is executed.
"""
import argparse
import datetime
import html
import os
import re
import subprocess
import sys
from html.parser import HTMLParser

ORG = "EncapsulatorP"
SITE = "https://encapsulatorp.github.io"

# Public repositories of the organisation (the site repository itself is not
# mirrored). A repository is mirrored only if it is listed here.
PUBLIC_REPOS = [
    ".github",
    "rolt-phi-kappa3_expand",
    "c3._2z",
    "goldbach_busy_collatz",
    "Some_playful_boundary_paths_and_brun_twin_prime_sign_flipping_towers",
    "collatz_rupert_delay_embedding",
    "zp-program",
    "Periodic-Table-of-Primes-210",
    "prime-tower-diagnostics",
    "recaman",
    "collatz_kesten-goldie",
    "Catalan_ruelle_mayer",
    "Erdos-Straus-Schinzel",
    "zeta_branching",
    "prime-polarity",
    "collatz_lift",
    "collatz_quasi_particle_by_forced_tetration",
    "collatz_backoff",
    "Gaussian_Unitary_Ensemble",
]

# GitHub Pages (Jekyll) does not publish directories whose name starts with a
# dot, so such a repository gets a different directory name on the site.
SLUG_OVERRIDES = {".github": "dot-github"}

# (key, label, wanted lower-case file name)
WANTED = [
    ("readme", "README.md", "readme.md"),
    ("results", "results.md", "results.md"),
    ("plan", "plan.md", "plan.md"),
]

# Key pages of the site listed in llms.txt: (label, path on disk, URL path).
SITE_PAGES = [
    ("Home", "index.html", "/"),
    ("Research atlas", "atlas/README.html", "/atlas/README.html"),
    ("Lemmas", "lemmas/LEMMAS.md", "/lemmas/LEMMAS.md"),
    ("Evidence index", "evidence/index.html", "/evidence/"),
    ("Treasure hunt", "treasure-hunt/index.html", "/treasure-hunt/"),
    ("Planning", "planning/room.html", "/planning/room.html"),
]

MAX_BYTES = 2 * 1024 * 1024


def esc(text):
    return html.escape(text, quote=False)


def esc_attr(text):
    return html.escape(text, quote=True)


def slug_for(repo):
    return SLUG_OVERRIDES.get(repo, repo)


# --------------------------------------------------------------------------
# Reading the clones
# --------------------------------------------------------------------------

def git_head(repo_dir):
    """Commit sha of the clone, read with --git-dir so that no file of the
    work tree takes part."""
    out = subprocess.run(
        ["git", "--git-dir", os.path.join(repo_dir, ".git"), "rev-parse", "HEAD"],
        capture_output=True, text=True, check=True,
    )
    sha = out.stdout.strip()
    if not re.fullmatch(r"[0-9a-f]{40}", sha):
        raise ValueError("unexpected sha for %s" % repo_dir)
    return sha


def git_origin(repo_dir):
    out = subprocess.run(
        ["git", "--git-dir", os.path.join(repo_dir, ".git"), "config", "--get",
         "remote.origin.url"],
        capture_output=True, text=True,
    )
    return out.stdout.strip()


def origin_matches(url, repo):
    want = ("github.com/%s/%s" % (ORG, repo)).lower()
    got = url.lower()
    if got.endswith(".git"):
        got = got[:-4]
    return got.rstrip("/").endswith(want)


def anonymous_reachable(repo):
    """True when the repository answers an anonymous git ls-remote."""
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_ASKPASS="true")
    try:
        out = subprocess.run(
            ["git", "-c", "credential.helper=", "ls-remote", "--heads",
             "https://github.com/%s/%s" % (ORG, repo)],
            capture_output=True, text=True, env=env, cwd="/", timeout=120,
        )
    except (subprocess.TimeoutExpired, OSError):
        return False
    return out.returncode == 0


def tree_entries(repo_dir, sha, directory=""):
    """Regular files of one directory of the commit's tree: {name: (blob, size)}.
    Symbolic links, submodules and sub-directories are left out."""
    spec = sha + ":" + directory
    out = subprocess.run(
        ["git", "--git-dir", os.path.join(repo_dir, ".git"), "ls-tree", "-l", "-z", spec],
        capture_output=True,
    )
    if out.returncode != 0:
        return {}
    entries = {}
    for record in out.stdout.decode("utf-8", errors="replace").split("\x00"):
        if "\t" not in record:
            continue
        meta, name = record.split("\t", 1)
        fields = meta.split()
        if len(fields) != 4 or fields[1] != "blob" or fields[0] not in ("100644", "100755"):
            continue
        if not re.fullmatch(r"[0-9a-f]{40,64}", fields[2]) or not fields[3].isdigit():
            continue
        entries[name] = (fields[2], int(fields[3]))
    return entries


def read_blob(repo_dir, blob, size):
    """Text of a blob of the commit; the work tree of the clone is not read."""
    if size > MAX_BYTES:
        return None
    out = subprocess.run(
        ["git", "--git-dir", os.path.join(repo_dir, ".git"), "cat-file", "blob", blob],
        capture_output=True,
    )
    if out.returncode != 0:
        return None
    text = out.stdout.decode("utf-8", errors="replace")
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "")
    text = text.replace("\x01", "")
    if text.startswith("\ufeff"):
        text = text[1:]
    return text


def find_files(repo, repo_dir, sha):
    """Return [(key, label, relative path, text)] for the files that exist in
    the tree of commit `sha`. Files are read from the commit, not from the
    work tree, so local edits and untracked files of a clone are not mirrored."""
    root = tree_entries(repo_dir, sha)
    by_lower = {}
    for name in sorted(root):
        by_lower.setdefault(name.lower(), name)
    found = []
    for key, label, wanted in WANTED:
        rel, entry = None, None
        if key == "readme" and repo == ".github":
            # The organisation profile README lives in profile/README.md.
            profile = tree_entries(repo_dir, sha, "profile")
            if "README.md" in profile:
                rel, entry = "profile/README.md", profile["README.md"]
        if rel is None and wanted in by_lower:
            rel = by_lower[wanted]
            entry = root[rel]
        if rel is None:
            continue
        text = read_blob(repo_dir, entry[0], entry[1])
        if text is None:
            continue
        found.append((key, label, rel, text))
    return found


# --------------------------------------------------------------------------
# Markdown -> simple HTML
# --------------------------------------------------------------------------

INLINE_TAGS = {"a", "b", "i", "em", "strong", "code", "sub", "sup", "kbd",
               "span", "u", "s", "del", "small", "mark"}
BLOCK_TAGS = {"p": "div", "div": "div", "center": "div", "details": "div",
              "summary": "div", "ul": "ul", "ol": "ol", "li": "li",
              "blockquote": "blockquote", "pre": "pre", "table": "table",
              "thead": "thead", "tbody": "tbody", "tr": "tr", "td": "td",
              "th": "th", "h1": "h", "h2": "h", "h3": "h", "h4": "h",
              "h5": "h", "h6": "h"}
ATTR_RE = re.compile(r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))""")
TOKEN_RE = re.compile("\x00(\\d+)\x01")
RAW_TAG_RE = re.compile(r"<(/?)([A-Za-z][A-Za-z0-9]*)((?:\s[^<>]*)?)\s*(/?)>")

RE_FENCE = re.compile(r"^( {0,3})(`{3,}|~{3,})(.*)$")
RE_ATX = re.compile(r"^ {0,3}(#{1,6})(?:\s+(.*?))?\s*$")
RE_HR = re.compile(r"^ {0,3}([-*_])(?: *\1){2,} *$")
RE_LIST = re.compile(r"^(\s*)([-*+]|\d{1,9}[.)])(\s+)(.*)$")
RE_QUOTE = re.compile(r"^ {0,3}> ?(.*)$")
RE_TABLE_DELIM = re.compile(r"^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$")
RE_HTML_START = re.compile(r"^ {0,3}<(?:[A-Za-z][A-Za-z0-9]*[\s/>]|/[A-Za-z]|!--)")
RE_REFDEF = re.compile(r"^ {0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+(?:\"[^\"]*\"|'[^']*'|\([^)]*\)))?\s*$")


class Converter:
    """A small Markdown converter. It covers what the mirrored files use:
    headings, paragraphs, fenced and indented code, lists, tables, block
    quotes, rules, links, images (shown as their alternative text), emphasis
    and a short allow-list of inline HTML. Mathematics written with $...$,
    $$...$$, \\(...\\) or \\[...\\] is kept as written."""

    def __init__(self, link_base, id_prefix, heading_shift=2):
        self.link_base = link_base      # .../blob/<sha>/<dir>/
        self.id_prefix = id_prefix
        self.shift = heading_shift
        self.used_ids = {}
        self.refs = {}

    # ---- URLs --------------------------------------------------------
    def resolve(self, url):
        url = url.strip()
        if not url:
            return None
        if url.startswith("#"):
            return "#" + self.id_prefix + "-" + url[1:].lower()
        low = url.lower()
        if low.startswith(("http://", "https://", "mailto:")):
            return url
        if low.startswith("//"):
            return "https:" + url
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", url):
            return None                 # other schemes are not linked
        base = self.link_base
        if url.startswith("/"):
            # relative to the repository root
            root = re.match(r"^(https://github\.com/[^/]+/[^/]+/blob/[^/]+/)", base)
            return (root.group(1) if root else base) + url.lstrip("/")
        parts = base.split("/")
        fixed, tail = parts[:7], [p for p in parts[7:] if p]
        path, _, frag = url.partition("#")
        for piece in path.split("/"):
            if piece in ("", "."):
                continue
            if piece == "..":
                if tail:
                    tail.pop()
                continue
            tail.append(piece)
        out = "/".join(fixed + tail)
        return out + ("#" + frag if frag else "")

    # ---- inline ------------------------------------------------------
    def inline(self, text, block_html=False):
        store = []

        def keep(item):
            store.append(item)
            return "\x00%d\x01" % (len(store) - 1)

        def keep_code(m):
            body = m.group(2)
            if len(body) > 1 and body.startswith(" ") and body.endswith(" ") and body.strip():
                body = body[1:-1]
            return keep(("html", "<code>%s</code>" % esc(body)))

        def keep_math(m):
            return keep(("html", '<span class="math">%s</span>' % esc(m.group(0))))

        text = re.sub(r"(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)", keep_code, text, flags=re.S)
        text = re.sub(r"\$\$.+?\$\$", keep_math, text, flags=re.S)
        text = re.sub(r"(?<![\\$\w])\$(?![\s$])([^$\n]*?[^\s$\\])\$(?![\w$])", keep_math, text)
        text = re.sub(r"\\\(.+?\\\)", keep_math, text, flags=re.S)
        text = re.sub(r"\\\[.+?\\\]", keep_math, text, flags=re.S)
        text = re.sub(r"\\([\\`*_{}\[\]()#+\-.!|<>~$])",
                      lambda m: keep(("html", esc(m.group(1)))), text)
        text = re.sub(r"<!--.*?-->", lambda m: keep(("html", "")), text, flags=re.S)
        text = re.sub(r"<((?:https?://|mailto:)[^\s<>]+)>",
                      lambda m: keep(("open", m.group(1))) + keep(("html", esc(m.group(1)))) + keep(("close",)),
                      text)
        text = RAW_TAG_RE.sub(lambda m: keep(("raw", m.group(1), m.group(2).lower(), m.group(3), m.group(0))), text)
        text = esc(text)

        link_tail = r"\(\s*<?([^)\s>]+)>?(?:\s+(?:&quot;|\"|')[^)]*)?\s*\)"

        def keep_img(m):
            return keep(("img", html.unescape(m.group(1)), html.unescape(m.group(2))))

        def keep_link(m):
            return keep(("open", html.unescape(m.group(2)))) + m.group(1) + keep(("close",))

        def keep_ref(m):
            ref = (m.group(2) or m.group(1)).strip().lower()
            ref = html.unescape(ref)
            if ref not in self.refs:
                return m.group(0)
            return keep(("open", self.refs[ref])) + m.group(1) + keep(("close",))

        text = re.sub(r"!\[([^\]]*)\]" + link_tail, keep_img, text)
        text = re.sub(r"\[((?:[^\[\]]|\[[^\[\]]*\])*)\]" + link_tail, keep_link, text)
        if self.refs:
            text = re.sub(r"\[([^\[\]]+)\]\[([^\[\]]*)\]", keep_ref, text)

        def keep_bare(m):
            url = html.unescape(m.group(0))
            trail = ""
            while url and url[-1] in ".,;:!?)'\"":
                if url[-1] == ")" and url.count("(") >= url.count(")"):
                    break
                trail = url[-1] + trail
                url = url[:-1]
            return keep(("open", url)) + keep(("html", esc(url))) + keep(("close",)) + esc(trail)

        text = re.sub(r"(?<![\w/\"'=\x01])https?://[^\s<\x00]+", keep_bare, text)

        text = re.sub(r"\*\*(?!\s)(.+?)(?<!\s)\*\*", r"<strong>\1</strong>", text, flags=re.S)
        text = re.sub(r"(?<!\w)__(?!\s)(.+?)(?<!\s)__(?!\w)", r"<strong>\1</strong>", text, flags=re.S)
        text = re.sub(r"(?<![\*\w])\*(?![\s*])(.+?)(?<![\s*])\*(?!\*)", r"<em>\1</em>", text, flags=re.S)
        text = re.sub(r"(?<![\w_])_(?![\s_])(.+?)(?<![\s_])_(?![\w_])", r"<em>\1</em>", text, flags=re.S)
        text = re.sub(r"~~(?!\s)(.+?)(?<!\s)~~", r"<del>\1</del>", text, flags=re.S)

        # Restore the kept pieces; raw tags and links share one stack so the
        # output stays balanced.
        stack = []
        out = []
        pos = 0

        def close_to(tag):
            while stack:
                top = stack.pop()
                out.append("</%s>" % top[1])
                if top[0] == tag:
                    return

        def open_link(href):
            if any(s[0] == "a" for s in stack):
                close_to("a")
            target = self.resolve(href)
            if target:
                out.append('<a href="%s">' % esc_attr(target))
            else:
                out.append("<a>")
            stack.append(("a", "a"))

        def image(alt, src):
            label = "[image: %s]" % alt.strip() if alt.strip() else "[image]"
            target = self.resolve(src) if src else None
            if target and not any(s[0] == "a" for s in stack):
                out.append('<a class="img" href="%s">%s</a>' % (esc_attr(target), esc(label)))
            else:
                out.append('<span class="img">%s</span>' % esc(label))

        def emit(item):
            kind = item[0]
            if kind == "html":
                if TOKEN_RE.search(item[1]):
                    expand(item[1])
                else:
                    out.append(item[1])
            elif kind == "open":
                open_link(item[1])
            elif kind == "close":
                if any(s[0] == "a" for s in stack):
                    close_to("a")
            elif kind == "img":
                image(item[1], item[2])
            elif kind == "raw":
                closing, tag, attr_text, raw = item[1], item[2], item[3], item[4]
                attrs = {}
                for am in ATTR_RE.finditer(attr_text or ""):
                    value = am.group(2) if am.group(2) is not None else (
                        am.group(3) if am.group(3) is not None else am.group(4))
                    attrs[am.group(1).lower()] = html.unescape(value)
                if tag == "br":
                    out.append("<br>")
                elif tag == "hr" and block_html:
                    out.append("<hr>")
                elif tag == "img":
                    if not closing:
                        image(attrs.get("alt", ""), attrs.get("src", ""))
                elif tag == "a":
                    if closing:
                        if any(s[0] == "a" for s in stack):
                            close_to("a")
                    else:
                        open_link(attrs.get("href", ""))
                elif tag in INLINE_TAGS or (block_html and tag in BLOCK_TAGS):
                    name = tag
                    if tag in BLOCK_TAGS:
                        name = BLOCK_TAGS[tag]
                        if name == "h":
                            name = "h%d" % min(6, int(tag[1]) + self.shift)
                    if closing:
                        if any(s[0] == tag for s in stack):
                            close_to(tag)
                    else:
                        out.append("<%s>" % name)
                        stack.append((tag, name))
                elif tag in BLOCK_TAGS and (closing or tag in ("p", "div", "center")):
                    pass                # layout wrapper around a paragraph, or the
                                        # end of a block opened in an earlier one
                else:
                    out.append(esc(raw))

        def expand(piece):
            last = 0
            for m in TOKEN_RE.finditer(piece):
                out.append(piece[last:m.start()])
                emit(store[int(m.group(1))])
                last = m.end()
            out.append(piece[last:])

        expand(text)
        while stack:
            out.append("</%s>" % stack.pop()[1])
        return "".join(out)

    # ---- helpers -----------------------------------------------------
    def heading_id(self, text):
        plain = re.sub(r"<[^>]+>", "", text)
        plain = html.unescape(plain).strip().lower()
        slug = re.sub(r"[^\w\- ]", "", plain).replace(" ", "-")
        if not slug:
            slug = "section"
        count = self.used_ids.get(slug, 0)
        self.used_ids[slug] = count + 1
        if count:
            slug = "%s-%d" % (slug, count)
        return "%s-%s" % (self.id_prefix, slug)

    def heading(self, level, text):
        body = self.inline(text)
        level = min(6, level + self.shift)
        return '<h%d id="%s">%s</h%d>' % (level, esc_attr(self.heading_id(body)), body, level)

    @staticmethod
    def split_row(line):
        line = line.strip()
        if line.startswith("|"):
            line = line[1:]
        cells, cur, i, tick = [], [], 0, False
        while i < len(line):
            ch = line[i]
            if ch == "\\" and i + 1 < len(line) and line[i + 1] == "|":
                cur.append("|")
                i += 2
                continue
            if ch == "`":
                tick = not tick
            if ch == "|" and not tick:
                cells.append("".join(cur).strip())
                cur = []
            else:
                cur.append(ch)
            i += 1
        last = "".join(cur).strip()
        if last or not cells:
            cells.append(last)
        return cells

    def is_block_start(self, lines, i):
        line = lines[i]
        if RE_FENCE.match(line) or RE_ATX.match(line) or RE_HR.match(line):
            return True
        if RE_QUOTE.match(line) or RE_LIST.match(line):
            return True
        if line.strip().startswith("$$"):
            return True
        if "|" in line and i + 1 < len(lines) and "|" in lines[i + 1] \
                and RE_TABLE_DELIM.match(lines[i + 1]):
            return True
        return False

    # ---- blocks ------------------------------------------------------
    def convert(self, text):
        lines = text.expandtabs(4).split("\n")
        kept = []
        fence = None
        for line in lines:
            fm = RE_FENCE.match(line)
            if fence is None and fm:
                fence = fm.group(2)
            elif fence is not None and fm and fm.group(2)[0] == fence[0] \
                    and len(fm.group(2)) >= len(fence) and not fm.group(3).strip():
                fence = None
            elif fence is None:
                rm = RE_REFDEF.match(line)
                if rm:
                    self.refs.setdefault(rm.group(1).strip().lower(), rm.group(2))
                    continue
            kept.append(line)
        return self.blocks(kept)

    def blocks(self, lines, in_list=False):
        out = []
        i, n = 0, len(lines)
        prev_blank = True
        while i < n:
            line = lines[i]
            if not line.strip():
                i += 1
                prev_blank = True
                continue

            fm = RE_FENCE.match(line)
            if fm:
                indent, marker, info = len(fm.group(1)), fm.group(2), fm.group(3).strip()
                body = []
                i += 1
                while i < n:
                    cm = RE_FENCE.match(lines[i])
                    if cm and cm.group(2)[0] == marker[0] and len(cm.group(2)) >= len(marker) \
                            and not cm.group(3).strip():
                        i += 1
                        break
                    row = lines[i]
                    strip = min(indent, len(row) - len(row.lstrip(" ")))
                    body.append(row[strip:])
                    i += 1
                lang = re.sub(r"[^A-Za-z0-9_+.-]", "", info.split()[0]) if info else ""
                cls = ' class="language-%s"' % lang if lang else ""
                out.append("<pre><code%s>%s</code></pre>" % (cls, esc("\n".join(body))))
                prev_blank = False
                continue

            stripped = line.strip()
            if stripped.startswith("$$"):
                body = [line]
                if not (len(stripped) > 4 and stripped.endswith("$$")) and "$$" not in stripped[2:]:
                    i += 1
                    while i < n:
                        body.append(lines[i])
                        if "$$" in lines[i]:
                            break
                        i += 1
                    i += 1
                    out.append('<div class="math">%s</div>' % esc("\n".join(body).strip("\n")))
                    prev_blank = False
                    continue
                if stripped.endswith("$$") and stripped.count("$$") == 2:
                    out.append('<div class="math">%s</div>' % esc(stripped))
                    i += 1
                    prev_blank = False
                    continue
                # otherwise: a paragraph that happens to start with $$...$$

            am = RE_ATX.match(line)
            if am:
                out.append(self.heading(len(am.group(1)), re.sub(r"\s+#+\s*$", "", am.group(2) or "")))
                i += 1
                prev_blank = False
                continue

            if RE_HR.match(line):
                out.append("<hr>")
                i += 1
                prev_blank = False
                continue

            if "|" in line and i + 1 < n and "|" in lines[i + 1] and RE_TABLE_DELIM.match(lines[i + 1]):
                head = self.split_row(line)
                aligns = []
                for cell in self.split_row(lines[i + 1]):
                    left, right = cell.startswith(":"), cell.endswith(":")
                    aligns.append("center" if left and right else "right" if right else "")
                i += 2
                rows = []
                while i < n and lines[i].strip() and "|" in lines[i]:
                    rows.append(self.split_row(lines[i]))
                    i += 1

                def cell_html(tag, value, col):
                    cls = ' class="%s"' % aligns[col] if col < len(aligns) and aligns[col] else ""
                    return "<%s%s>%s</%s>" % (tag, cls, self.inline(value), tag)

                parts = ['<div class="table"><table>', "<thead><tr>"]
                parts += [cell_html("th", c, k) for k, c in enumerate(head)]
                parts.append("</tr></thead>")
                parts.append("<tbody>")
                for row in rows:
                    row = (row + [""] * len(head))[:max(len(head), 1)]
                    parts.append("<tr>" + "".join(cell_html("td", c, k) for k, c in enumerate(row)) + "</tr>")
                parts.append("</tbody></table></div>")
                out.append("\n".join(parts))
                prev_blank = False
                continue

            if RE_QUOTE.match(line):
                body = []
                while i < n and lines[i].strip():
                    qm = RE_QUOTE.match(lines[i])
                    if qm:
                        body.append(qm.group(1))
                    elif self.is_block_start(lines, i):
                        break
                    else:
                        body.append(lines[i])
                    i += 1
                out.append("<blockquote>\n%s\n</blockquote>" % self.blocks(body))
                prev_blank = False
                continue

            lm = RE_LIST.match(line)
            if lm and (len(lm.group(1)) < 4 or in_list or not prev_blank):
                html_list, i = self.list_block(lines, i)
                out.append(html_list)
                prev_blank = False
                continue

            if RE_HTML_START.match(line):
                body = []
                while i < n and lines[i].strip():
                    body.append(lines[i].strip())
                    i += 1
                rendered = self.inline("\n".join(body), block_html=True)
                if re.sub(r"<[^>]+>", "", rendered).strip():
                    out.append('<div class="html">%s</div>' % rendered)
                prev_blank = False
                continue

            if prev_blank and line.startswith("    ") and not in_list:
                body = []
                while i < n and (lines[i].startswith("    ") or not lines[i].strip()):
                    body.append(lines[i][4:])
                    i += 1
                while body and not body[-1].strip():
                    body.pop()
                out.append("<pre><code>%s</code></pre>" % esc("\n".join(body)))
                prev_blank = True
                continue

            # paragraph (with setext headings)
            body = [line.strip()]
            i += 1
            done = False
            while i < n and lines[i].strip():
                if re.match(r"^ {0,3}=+\s*$", lines[i]):
                    out.append(self.heading(1, " ".join(body)))
                    i += 1
                    done = True
                    break
                if re.match(r"^ {0,3}-{2,}\s*$", lines[i]):
                    out.append(self.heading(2, " ".join(body)))
                    i += 1
                    done = True
                    break
                if self.is_block_start(lines, i):
                    break
                body.append(lines[i].strip())
                i += 1
            if not done:
                out.append("<p>%s</p>" % self.inline("\n".join(body)))
            prev_blank = False
        return "\n".join(out)

    def list_block(self, lines, i):
        n = len(lines)
        first = RE_LIST.match(lines[i])
        base = len(first.group(1))
        ordered = first.group(2)[0].isdigit()
        items = []
        loose = False
        while i < n:
            m = RE_LIST.match(lines[i])
            if not m or len(m.group(1)) > base + 1 and items:
                break
            if not m or len(m.group(1)) < base or m.group(2)[0].isdigit() != ordered:
                break
            content_col = len(m.group(1)) + len(m.group(2)) + min(len(m.group(3)), 4)
            body = [m.group(4)]
            i += 1
            while i < n:
                row = lines[i]
                if not row.strip():
                    # blank: keep only if the item continues afterwards
                    j = i
                    while j < n and not lines[j].strip():
                        j += 1
                    if j < n and (len(lines[j]) - len(lines[j].lstrip(" "))) > base + 1:
                        body.extend([""] * (j - i))
                        i = j
                        continue
                    if j < n:
                        nm = RE_LIST.match(lines[j])
                        if nm and len(nm.group(1)) <= base + 1 and len(nm.group(1)) >= base \
                                and nm.group(2)[0].isdigit() == ordered:
                            loose = True
                    break
                indent = len(row) - len(row.lstrip(" "))
                rm = RE_LIST.match(row)
                if rm and indent <= base + 1:
                    break
                if indent <= base and (RE_ATX.match(row) or RE_FENCE.match(row) or RE_HR.match(row)
                                       or RE_QUOTE.match(row) or row.strip().startswith("$$")):
                    break
                body.append(row[min(indent, content_col):])
                i += 1
            items.append(body)
            # skip blank lines between items
            j = i
            while j < n and not lines[j].strip():
                j += 1
            if j < n:
                nm = RE_LIST.match(lines[j])
                if nm and base <= len(nm.group(1)) <= base + 1 and nm.group(2)[0].isdigit() == ordered:
                    i = j
                    continue
            break
        tag = "ol" if ordered else "ul"
        parts = ["<%s>" % tag]
        for body in items:
            inner = self.blocks(body, in_list=True)
            if not loose:
                inner = re.sub(r"^<p>(.*?)</p>", r"\1", inner, count=1, flags=re.S)
            parts.append("<li>%s</li>" % inner)
        parts.append("</%s>" % tag)
        return "\n".join(parts), i


# --------------------------------------------------------------------------
# Title and one-line description, taken from the README itself
# --------------------------------------------------------------------------

def plain_inline(text):
    """Reduce a line of Markdown to plain text without changing its words."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", "", text)
    text = re.sub(r"\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"</?[A-Za-z][^<>]*>", "", text)
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"(?<!\w)\*(?!\s)(.+?)(?<!\s)\*", r"\1", text)
    text = re.sub(r"(?<![\w_])_(?![\s_])(.+?)(?<![\s_])_(?![\w_])", r"\1", text)
    text = re.sub(r"(?<![`\w])`([^`]+)`", r"\1", text)
    return re.sub(r"\s+", " ", text).strip()


def title_and_description(readme, fallback):
    """First heading of the README and its first line of prose."""
    title, desc = None, None
    lines = readme.split("\n")
    fence = False
    i = 0
    while i < len(lines):
        line = lines[i]
        s = line.strip()
        if RE_FENCE.match(line):
            fence = not fence
            i += 1
            continue
        if fence or not s:
            i += 1
            continue
        am = RE_ATX.match(line)
        if am:
            if title is None:
                title = plain_inline(re.sub(r"\s+#+\s*$", "", am.group(2) or ""))
            i += 1
            continue
        if RE_HR.match(line) or RE_REFDEF.match(line) or s.startswith("$$"):
            i += 1
            continue
        qm = RE_QUOTE.match(line)
        para = []
        while i < len(lines) and lines[i].strip() and not RE_ATX.match(lines[i]) \
                and not RE_FENCE.match(lines[i]):
            row = lines[i]
            if qm:
                q2 = RE_QUOTE.match(row)
                row = q2.group(1) if q2 else row
            para.append(row.strip())
            i += 1
        text = plain_inline(" ".join(para))
        if text and re.search(r"\w", text):
            desc = text
            break
    if desc and len(desc) > 240:
        cut = desc[:240]
        cut = cut[:cut.rfind(" ")] if " " in cut else cut
        desc = cut.rstrip(" ,;:") + " …"
    return (title or fallback), (desc or "")


# --------------------------------------------------------------------------
# Pages
# --------------------------------------------------------------------------

PAGE_HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
{extra_meta}<link rel="canonical" href="{canonical}">
<link rel="stylesheet" href="{css}">
</head>
<body>
<header class="top">
<nav aria-label="Site"><a href="/">EncapsulatorP</a> · <a href="/repos/">Repository mirror</a> · <a href="/llms.txt">llms.txt</a></nav>
</header>
<main>
"""

PAGE_FOOT = """</main>
<footer class="foot">
<p>Static copy generated by <code>tools/build_repo_mirror.py</code> from the public repositories of <a href="https://github.com/{org}">github.com/{org}</a>. The text of each file is the repository's own.</p>
</footer>
</body>
</html>
"""


def existing_date(path, sha_token):
    """Keep the fetch date of an existing page when its source is unchanged."""
    try:
        with open(path, encoding="utf-8") as handle:
            head = handle.read(4000)
    except OSError:
        return None
    sm = re.search(r'<meta name="mirror-source" content="([^"]*)">', head)
    dm = re.search(r'<meta name="mirror-fetched" content="(\d{4}-\d{2}-\d{2})">', head)
    if sm and dm and sm.group(1) == sha_token:
        return dm.group(1)
    return None


def repo_page(repo, sha, date, files, title, desc):
    slug = slug_for(repo)
    gh = "https://github.com/%s/%s" % (ORG, repo)
    present = {key for key, _, _, _ in files}
    meta = ('<meta name="mirror-source" content="%s@%s">\n'
            '<meta name="mirror-fetched" content="%s">\n' % (esc_attr(repo), sha, date))
    page_desc = desc or title
    out = [PAGE_HEAD.format(
        title=esc("%s · repository mirror · EncapsulatorP" % repo),
        description=esc_attr(page_desc), extra_meta=meta,
        canonical="%s/repos/%s/" % (SITE, slug), css="../mirror.css")]
    out.append("<h1>%s</h1>" % esc(repo))
    out.append('<dl class="meta">')
    out.append('<dt>Source repository</dt><dd><a href="%s">%s</a></dd>' % (esc_attr(gh), esc(gh)))
    out.append('<dt>Source commit</dt><dd><a href="%s/commit/%s"><code>%s</code></a></dd>' % (esc_attr(gh), sha, sha))
    out.append("<dt>Fetched</dt><dd>%s</dd>" % date)
    links = []
    for key, label, rel, _ in files:
        links.append('<a href="#%s">%s</a>' % (key, esc(rel)))
    out.append("<dt>Files on this page</dt><dd>%s</dd>" % (", ".join(links) if links else "none"))
    absent = [label for key, label, _ in WANTED if key not in present]
    if absent:
        out.append("<dt>Not present at this commit</dt><dd>%s</dd>" % esc(", ".join(absent)))
    out.append("</dl>")
    for key, label, rel, text in files:
        directory = rel.rsplit("/", 1)[0] + "/" if "/" in rel else ""
        base = "%s/blob/%s/%s" % (gh, sha, directory)
        conv = Converter(base, key)
        out.append('<section class="file" id="%s">' % key)
        out.append('<h2 class="file-name"><a href="%s/blob/%s/%s">%s</a></h2>' % (esc_attr(gh), sha, esc_attr(rel), esc(rel)))
        out.append('<div class="md">')
        out.append(conv.convert(text))
        out.append("</div>")
        out.append("</section>")
    out.append(PAGE_FOOT.format(org=ORG))
    return "\n".join(out)


def index_page(entries):
    out = [PAGE_HEAD.format(
        title=esc("Repository mirror · EncapsulatorP"),
        description=esc_attr("Static copies of the README, results.md and plan.md files of the public EncapsulatorP repositories."),
        extra_meta="", canonical="%s/repos/" % SITE, css="mirror.css")]
    out.append("<h1>Repository mirror</h1>")
    out.append('<p class="lead">Static copies of the <code>README.md</code>, <code>results.md</code> and <code>plan.md</code> files of the %d public repositories of <a href="https://github.com/%s">github.com/%s</a>. Each page links to its source repository and names the source commit and fetch date. Titles and descriptions below are the first heading and first line of each README.</p>' % (len(entries), ORG, ORG))
    out.append('<ul class="repos">')
    for e in entries:
        files = ", ".join(rel for _, _, rel, _ in e["files"])
        out.append("<li>")
        out.append('<h2><a href="%s/">%s</a></h2>' % (esc_attr(e["slug"]), esc(e["repo"])))
        if e["title"] and e["title"] != e["repo"]:
            out.append('<p class="title">%s</p>' % esc(e["title"]))
        if e["desc"]:
            out.append('<p class="desc">%s</p>' % esc(e["desc"]))
        out.append('<p class="src">Files: %s · commit <code>%s</code> · fetched %s · <a href="https://github.com/%s/%s">GitHub</a></p>' % (esc(files), e["sha"][:12], e["date"], ORG, esc_attr(e["repo"])))
        out.append("</li>")
    out.append("</ul>")
    out.append('<p>Plain-text versions: <a href="/llms.txt">llms.txt</a> (index) and <a href="/llms-full.txt">llms-full.txt</a> (README, results and plan text of every repository).</p>')
    out.append(PAGE_FOOT.format(org=ORG))
    return "\n".join(out)


# --------------------------------------------------------------------------
# llms.txt / llms-full.txt / sitemap
# --------------------------------------------------------------------------

def site_page_description(site, rel):
    path = os.path.join(site, rel)
    try:
        with open(path, encoding="utf-8") as handle:
            text = handle.read()
    except OSError:
        return None
    if rel.endswith(".md"):
        return title_and_description(text, "")[1]
    m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', text)
    if m:
        return html.unescape(m.group(1)).strip()
    m = re.search(r"<title>([^<]*)</title>", text)
    return html.unescape(m.group(1)).strip() if m else None


def one_line(text):
    return re.sub(r"\s+", " ", text).strip()


def build_llms(site, entries):
    org = next((e for e in entries if e["repo"] == ".github"), None)
    lines = ["# EncapsulatorP", ""]
    home = site_page_description(site, "index.html")
    summary = []
    try:
        with open(os.path.join(site, "index.html"), encoding="utf-8") as handle:
            tm = re.search(r"<title>([^<]*)</title>", handle.read(20000))
        if tm:
            summary.append(html.unescape(tm.group(1)).strip() + ".")
    except OSError:
        pass
    if org and org["desc"]:
        summary.append(org["desc"].rstrip(".") + ".")
    summary.append("GitHub organisation: https://github.com/%s . Site: %s/ ." % (ORG, SITE))
    lines.append("> " + " ".join(summary))
    lines.append("")
    lines.append("The pages under /repos/ are static, JavaScript-free copies of the README.md, results.md and plan.md files of the organisation's public repositories. Each page names its source repository, source commit and fetch date. Descriptions in this file are quoted from the pages and READMEs themselves (page description or title; README first heading and first line).")
    lines.append("")
    lines.append("## Site")
    lines.append("")
    for label, rel, url in SITE_PAGES:
        d = site_page_description(site, rel)
        if d is None:
            continue
        lines.append("- [%s](%s%s): %s" % (label, SITE, url, one_line(d)))
    lines.append("- [Repository mirror](%s/repos/): Static copies of the README, results.md and plan.md files of the %d public repositories." % (SITE, len(entries)))
    lines.append("")
    lines.append("## Repositories")
    lines.append("")
    for e in entries:
        bits = []
        if e["title"] and e["title"] != e["repo"]:
            bits.append(e["title"].rstrip(".") + ".")
        if e["desc"]:
            bits.append(e["desc"])
        bits.append("(Files: %s.)" % ", ".join(rel for _, _, rel, _ in e["files"]))
        lines.append("- [%s](%s/repos/%s/): %s" % (e["repo"], SITE, e["slug"], one_line(" ".join(bits))))
    lines.append("")
    lines.append("## Optional")
    lines.append("")
    lines.append("- [llms-full.txt](%s/llms-full.txt): README, results and plan text of every mirrored repository in one plain-text file." % SITE)
    lines.append("- [sitemap.xml](%s/sitemap.xml): All indexed pages of the site." % SITE)
    lines.append("")
    return "\n".join(lines)


def build_llms_full(entries):
    out = ["# EncapsulatorP — README, results and plan text of the public repositories", "",
           "Source: https://github.com/%s . Each section below is the unmodified text of one file at the named commit. HTML version: %s/repos/ ." % (ORG, SITE),
           ""]
    for e in entries:
        for key, label, rel, text in e["files"]:
            out.append("=" * 78)
            out.append("Repository: %s/%s" % (ORG, e["repo"]))
            out.append("File: %s" % rel)
            out.append("Commit: %s" % e["sha"])
            out.append("Fetched: %s" % e["date"])
            out.append("Source: https://github.com/%s/%s/blob/%s/%s" % (ORG, e["repo"], e["sha"], rel))
            out.append("Mirror: %s/repos/%s/#%s" % (SITE, e["slug"], key))
            out.append("=" * 78)
            out.append("")
            out.append(text.strip("\n"))
            out.append("")
    return "\n".join(out) + "\n"


def append_sitemap(site, entries):
    """Insert missing <url> lines before </urlset>; never touch other lines."""
    path = os.path.join(site, "sitemap.xml")
    with open(path, encoding="utf-8", newline="") as handle:
        text = handle.read()
    wanted = [("%s/repos/" % SITE, max(e["date"] for e in entries))]
    wanted += [("%s/repos/%s/" % (SITE, e["slug"]), e["date"]) for e in entries]
    new = []
    for loc, date in wanted:
        if "<loc>%s</loc>" % loc in text:
            continue
        new.append("  <url><loc>%s</loc><lastmod>%s</lastmod><priority>0.5</priority></url>\n" % (loc, date))
    if not new:
        return 0
    end = text.rfind("</urlset>")
    if end < 0:
        raise ValueError("sitemap.xml has no </urlset>")
    text = text[:end] + "".join(new) + text[end:]
    with open(path, "w", encoding="utf-8", newline="") as handle:
        handle.write(text)
    return len(new)


def write_if_changed(path, content):
    try:
        with open(path, encoding="utf-8", newline="") as handle:
            if handle.read() == content:
                return False
    except OSError:
        pass
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="") as handle:
        handle.write(content)
    return True


# --------------------------------------------------------------------------
# --check: validate the generated pages
# --------------------------------------------------------------------------

VOID = {"meta", "link", "br", "hr", "img", "input", "col", "wbr"}


class Checker(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []
        self.seen = set()
        self.ids = set()
        self.text_len = 0

    def handle_starttag(self, tag, attrs):
        self.seen.add(tag)
        for name, value in attrs:
            if name == "id":
                if value in self.ids:
                    self.errors.append("duplicate id %r" % value)
                self.ids.add(value)
            if name.startswith("on"):
                self.errors.append("event attribute %s" % name)
        if tag in ("script", "iframe", "object", "embed", "style", "form"):
            self.errors.append("unexpected <%s> at line %d" % (tag, self.getpos()[0]))
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack or self.stack[-1][0] != tag:
            top = self.stack[-1] if self.stack else None
            self.errors.append("</%s> at line %d does not match open %r" % (tag, self.getpos()[0], top))
            for k in range(len(self.stack) - 1, -1, -1):
                if self.stack[k][0] == tag:
                    del self.stack[k:]
                    break
            return
        self.stack.pop()

    def handle_data(self, data):
        self.text_len += len(data.strip())


def check(site):
    root = os.path.join(site, "repos")
    pages = []
    for base, _dirs, names in os.walk(root):
        for name in names:
            if name.endswith(".html"):
                pages.append(os.path.join(base, name))
    bad = 0
    for path in sorted(pages):
        with open(path, encoding="utf-8") as handle:
            text = handle.read()
        parser = Checker()
        parser.feed(text)
        parser.close()
        errors = list(parser.errors)
        if parser.stack:
            errors.append("unclosed: %r" % parser.stack[:5])
        if not text.startswith("<!DOCTYPE html>"):
            errors.append("no doctype")
        for needed in ("html", "head", "title", "body", "main", "h1"):
            if needed not in parser.seen:
                errors.append("missing <%s>" % needed)
        if "\x00" in text or "\x01" in text:
            errors.append("placeholder left in output")
        if parser.text_len < 200:
            errors.append("page has almost no text")
        rel = os.path.relpath(path, site)
        if errors:
            bad += 1
            print("FAIL %s" % rel)
            for err in errors[:12]:
                print("     %s" % err)
        else:
            print("ok   %s (%d chars of text)" % (rel, parser.text_len))
    print("%d page(s) checked, %d with problems" % (len(pages), bad))
    return 1 if bad or not pages else 0


# --------------------------------------------------------------------------

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--src", help="directory holding one anonymous clone per repository")
    ap.add_argument("--site", default=os.path.dirname(here), help="site root (default: parent of tools/)")
    ap.add_argument("--date", help="fetch date YYYY-MM-DD for new or changed pages (default: today, UTC)")
    ap.add_argument("--verify-public", action="store_true",
                    help="also require an anonymous `git ls-remote` to succeed for each repository")
    ap.add_argument("--check", action="store_true", help="validate the generated pages and exit")
    args = ap.parse_args()
    site = os.path.abspath(args.site)

    if args.check:
        return check(site)
    if not args.src:
        ap.error("--src is required")
    today = args.date or datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", today):
        ap.error("--date must be YYYY-MM-DD")

    entries, notes = [], []
    for repo in PUBLIC_REPOS:
        repo_dir = os.path.join(os.path.abspath(args.src), repo)
        if not os.path.isdir(os.path.join(repo_dir, ".git")):
            notes.append("%s: no clone in --src, not mirrored" % repo)
            continue
        origin = git_origin(repo_dir)
        if not origin_matches(origin, repo):
            notes.append("%s: clone origin is %r, not mirrored" % (repo, origin))
            continue
        if args.verify_public and not anonymous_reachable(repo):
            notes.append("%s: anonymous ls-remote did not succeed, not mirrored" % repo)
            continue
        sha = git_head(repo_dir)
        files = find_files(repo, repo_dir, sha)
        if not any(key == "readme" for key, _, _, _ in files):
            notes.append("%s: no README.md found, not mirrored" % repo)
            continue
        readme = next(text for key, _, _, text in files if key == "readme")
        title, desc = title_and_description(readme, repo)
        slug = slug_for(repo)
        page_path = os.path.join(site, "repos", slug, "index.html")
        date = existing_date(page_path, "%s@%s" % (repo, sha)) or today
        entries.append({"repo": repo, "slug": slug, "sha": sha, "date": date,
                        "files": files, "title": title, "desc": desc, "path": page_path})

    if not entries:
        print("nothing to mirror", file=sys.stderr)
        return 1

    changed = 0
    for e in entries:
        page = repo_page(e["repo"], e["sha"], e["date"], e["files"], e["title"], e["desc"])
        changed += write_if_changed(e["path"], page)
    changed += write_if_changed(os.path.join(site, "repos", "index.html"), index_page(entries))
    changed += write_if_changed(os.path.join(site, "llms.txt"), build_llms(site, entries))
    changed += write_if_changed(os.path.join(site, "llms-full.txt"), build_llms_full(entries))
    added = append_sitemap(site, entries)

    for e in entries:
        present = {key for key, _, _, _ in e["files"]}
        missing = [label for key, label, _ in WANTED if key not in present]
        print("%-70s %s  %s%s" % (e["repo"], e["sha"][:12],
                                 ", ".join(rel for _, _, rel, _ in e["files"]),
                                 ("  (absent: %s)" % ", ".join(missing)) if missing else ""))
    for note in notes:
        print("NOTE " + note)
    print("%d repositories mirrored; %d file(s) written or changed; %d sitemap line(s) appended"
          % (len(entries), changed, added))
    return 0


if __name__ == "__main__":
    sys.exit(main())
