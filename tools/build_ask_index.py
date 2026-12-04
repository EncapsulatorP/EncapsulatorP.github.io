#!/usr/bin/env python3
"""Build assets/ask/index.json for the "Ask the atlas" panel.

Standard library only; re-runnable:

    python3 tools/build_ask_index.py

Walks the site's HTML, splits each page into sections at headings, strips
markup, and writes short passages (<= ~600 characters of the page's own text)
with the URL and anchor they came from. The browser side (assets/ask/ask.js)
ranks these passages; it never writes text of its own.

Kept out of the index: qa/, *preview* files, redirect stubs, the 404 page,
and anything inside script/style/svg/nav/form controls.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "ask" / "index.json"

ROOT_FILES = ["index.html"]
DIRS = ["atlas", "lemmas", "evidence", "treasure-hunt", "planning", "map",
        "interactive", "recaman", "hopf-onion"]
SKIP_DIRS = {"qa", "node_modules", ".git"}

MAX_EXCERPT = 600
MIN_PASSAGE = 40
MAX_BYTES = 1_500_000

HEADINGS = {"h1", "h2", "h3", "h4"}
SKIP_CONTENT = {"script", "style", "noscript", "svg", "template", "nav",
                "select", "button", "canvas", "head", "math", "footer",
                "textarea", "datalist", "audio", "video", "iframe", "object"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "param", "source", "track", "wbr"}
BLOCK = {"p", "div", "section", "article", "li", "ul", "ol", "tr", "td", "th",
         "table", "blockquote", "pre", "figure", "figcaption", "details",
         "summary", "dd", "dt", "dl", "main", "header", "aside", "br", "hr"}
STATUS_ATTRS = ("data-source-status", "data-status")
STATUS_CLASSES = {"status", "at-status", "pp-register-status", "reader-evidence"}
CHROME_CLASSES = {"tr-sr-only", "tr-skip", "reader-skip", "reader-header", "reader-brand", "reader-tools"}

# Display wording for status attributes; the page's own label text wins when
# a section carries one (for example "Exact · written argument").
STATUS_WORDS = {
    "exact": "Exact", "theorem": "Theorem", "finite": "Finite computation",
    "conditional": "Conditional", "conjectural": "Conjectural",
    "exploratory": "Exploratory", "empirical": "Empirical", "open": "Open",
    "review": "In review", "tooling": "Tooling", "reference": "Reference",
    "reported": "Reported", "refuted": "Counterexample recorded",
    "model": "Model",
}

STOP = set("""a an and are as at be been but by can could did do does for from
had has have how i if in into is it its me my of on or our so than that the
their them then there these they this to was we were what when where which who
whom why will with would you your about here also not no yes any all some more
most other such only very just over under up out off again further once each
few own same too s t don should now am being having doing because until while
both between through during before after above below he she his her him us
get got please tell show give find want know need like there's what's
""".split())


def fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def stem(word: str) -> str:
    # Mirrored in ask.js (function stem). Keep the two in step.
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        return word[:-1]
    return word


TOKEN_RE = re.compile(r"[a-z0-9]+")


def tokenize(text: str) -> list[str]:
    out = []
    for w in TOKEN_RE.findall(fold(text)):
        if w in STOP:
            continue
        if len(w) < 2 and not w.isdigit():
            continue
        if len(w) > 24:
            continue
        out.append(stem(w))
    return out


def kind_of(raw: str) -> str:
    """Coarse category used by the intent boosts in ask.js."""
    s = fold(raw)
    if not s:
        return ""
    if re.search(r"\b(open|unresolved)\b", s) and not re.search(r"\b(exact|proved|theorem)\b", s):
        return "open"
    if re.search(r"\b(exact|theorem|proved|proof|established|identity)\b", s):
        return "exact"
    if re.search(r"\b(conject|research direction|development|in review|review|exploratory)", s):
        return "open"
    if re.search(r"\b(empirical|numerical|finite|computation|reported|model)\b", s):
        return "empirical"
    if re.search(r"\bconditional\b", s):
        return "conditional"
    if re.search(r"\btooling\b", s):
        return "tooling"
    return "other"


class Chunk:
    """A run of text inside a section that shares one status (a card, a list item)."""
    __slots__ = ("status_attr", "status_text", "parts")

    def __init__(self, status_attr=""):
        self.status_attr = status_attr
        self.status_text = ""
        self.parts: list[str] = []

    def has_text(self):
        return any(part.strip(" \n\x1f") for part in self.parts)


class Section:
    __slots__ = ("title", "anchor", "status_attr", "status_text", "chunks", "level")

    def __init__(self, title="", anchor="", status_attr="", level=0):
        self.title = title
        self.anchor = anchor
        self.status_attr = status_attr
        self.status_text = ""
        self.chunks: list[Chunk] = [Chunk(status_attr)]
        self.level = level

    def has_text(self):
        return any(c.has_text() for c in self.chunks)


CHUNK_TAGS = {"article", "li", "tr", "details", "blockquote", "figure"}
CARD_CHILD = {"small", "strong", "code"}
SPACED_INLINE = {"span", "small", "strong", "code", "label", "time", "kbd", "summary"}
GAP = "\x1f"  # soft gap between inline pieces; resolved in tidy()


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        # each entry: [tag, id, status, skip, chunked]
        self.stack: list[list] = []
        self.skip_depth = 0
        self.page_title = ""
        self.in_title = False
        self.is_redirect = False
        self.sections: list[Section] = [Section()]
        self.heading: list[str] | None = None
        self.heading_id = ""
        self.heading_level = 0
        self.titles: dict[int, str] = {}
        self.status_buf: list[str] | None = None
        self.status_depth = 0
        self.pending_status = ""  # label met in a page header, ahead of its heading
        # label met at the top of a card, ahead of the card's heading:
        # (card stack entry, label, chunk open at that moment) or None
        self.card_label = None
        self.card_owner = None    # (card stack entry, section) once the heading took it
        self.home_router = None   # set by build() for the home page only

    # -- helpers
    def _ancestor(self, idx):
        for entry in reversed(self.stack):
            if entry[idx]:
                return entry[idx]
        return ""

    def stack_has(self, tag):
        return any(e[0] == tag for e in self.stack)

    def _emit(self, text):
        self.sections[-1].chunks[-1].parts.append(text)

    def _new_chunk(self):
        sec = self.sections[-1]
        status = self._ancestor(2) or sec.status_attr
        if sec.chunks[-1].has_text() or sec.chunks[-1].status_text:
            sec.chunks.append(Chunk(status))
        else:
            sec.chunks[-1].status_attr = status

    # -- parser callbacks
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and (a.get("http-equiv") or "").lower() == "refresh":
            self.is_redirect = True
        if tag == "title" and not self.stack_has("svg"):
            self.in_title = True
        classes = set((a.get("class") or "").split())
        hidden_decor = a.get("aria-hidden") == "true" and tag != "span"
        skip = (tag in SKIP_CONTENT or bool(classes & CHROME_CLASSES)
                or "data-reader-chrome" in a or hidden_decor)
        status = ""
        for key in STATUS_ATTRS:
            if a.get(key):
                status = a[key]
                break
        el_id = a.get("id") or ""
        if tag in VOID:
            if self.skip_depth:
                return
            if tag == "br" and self.heading is not None:
                self.heading.append(" ")
            elif tag in BLOCK:
                self._emit("\n")
            return
        parent = self.stack[-1] if self.stack else None
        chunked = tag in CHUNK_TAGS or "card" in classes or bool(status)
        room = a.get("data-page") or ""
        if "story" in classes and el_id and self.home_router is not None:
            self.home_router.alias.setdefault(el_id, "buried-chat-stories")
        self.stack.append([tag, el_id, status, skip, chunked, room])
        if skip:
            self.skip_depth += 1
        if self.skip_depth:
            return
        if tag in HEADINGS:
            self.heading = []
            self.heading_id = el_id
            self.heading_level = int(tag[1])
            return
        if self.heading is not None:
            return
        if tag in CARD_CHILD and parent and parent[0] == "a" and not parent[4]:
            parent[4] = True  # a link laid out as a card
            self._new_chunk()
        if chunked:
            self._new_chunk()
        if (classes & STATUS_CLASSES and self.status_buf is None
                and tag in ("span", "b", "em", "strong", "p", "small")):
            self.status_buf = []
            self.status_depth = len(self.stack)
        if tag in BLOCK:
            self._emit("\n")
        elif tag in SPACED_INLINE:
            self._emit(GAP)

    def _close_status(self):
        label = " ".join("".join(self.status_buf).split())
        self.status_buf = None
        if not label or len(label) > 80:
            return
        sec = self.sections[-1]
        card = next((e for e in reversed(self.stack) if e[4]), None)
        if self.stack_has("header") and (sec.level == 0 or sec.has_text()):
            self.pending_status = label  # belongs to the heading that follows
        elif card is not None and not sec.chunks[-1].has_text() and not sec.chunks[-1].status_text:
            # first thing in a card: a heading may follow inside the same card
            self.card_label = (card, label, sec.chunks[-1])
        elif not sec.chunks[-1].status_text:
            sec.chunks[-1].status_text = label

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in VOID:
            return
        idx = None  # pop to the matching open tag, tolerating unclosed <p>/<li>
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                idx = i
                break
        if idx is None:
            return
        while len(self.stack) > idx:
            entry = self.stack.pop()
            t, _id, _st, skip, chunked = entry[:5]
            if skip:
                self.skip_depth -= 1
            if self.card_label is not None and self.card_label[0] is entry:
                # the card closed without a heading: the label stays with its text
                _card, label, chunk = self.card_label
                if not chunk.status_text:
                    chunk.status_text = label
                self.card_label = None
            if self.card_owner is not None and self.card_owner[0] is entry:
                # the card that carried the label closed: text after it in the
                # same section does not inherit the label
                owner = self.card_owner[1]
                for chunk in owner.chunks:
                    if not chunk.status_text:
                        chunk.status_text = owner.status_text
                owner.status_text = ""
                self.card_owner = None
            if self.status_buf is not None and len(self.stack) < self.status_depth:
                self._close_status()
            if chunked and not self.skip_depth and self.heading is None:
                self._new_chunk()
        if self.skip_depth:
            return
        if tag in HEADINGS and self.heading is not None:
            own = " ".join("".join(self.heading).split())
            self.heading = None
            if own:
                level = self.heading_level
                for k in [k for k in self.titles if k >= level]:
                    del self.titles[k]
                parent = self.titles[max(self.titles)] if (self.titles and level >= 3) else ""
                self.titles[level] = own
                title = f"{parent} · {own}" if parent and parent != own else own
                anchor = self.heading_id
                if not anchor or anchor.endswith("-title"):
                    anchor = self._ancestor(1) or anchor
                if self.home_router is not None:
                    anchor = self.home_router.fragment(self.heading_id, self.stack)
                sec = Section(title, anchor, self._ancestor(2), level)
                sec.status_text, self.pending_status = self.pending_status, ""
                if self.card_label is not None and any(e is self.card_label[0] for e in self.stack):
                    sec.status_text = self.card_label[1]
                    self.card_owner = (self.card_label[0], sec)
                    self.card_label = None
                self.sections.append(sec)
        elif self.heading is not None:
            return
        elif tag in BLOCK:
            self._emit("\n")
        elif tag in SPACED_INLINE:
            self._emit(GAP)

    def handle_data(self, data):
        if self.in_title and not self.page_title:
            self.page_title = " ".join(data.split())
            return
        if self.skip_depth:
            return
        if self.heading is not None:
            self.heading.append(data)
            return
        if self.status_buf is not None:
            self.status_buf.append(data)
            return
        self._emit(data)


def tidy(text: str) -> str:
    text = re.sub(GAP + r"+(?=\s*[,.;:!?)\]])", "", text)
    return text.replace(GAP, " ")


class HomeRouter:
    """The home page shows one room (.page[data-page]) at a time. Its inline
    show() looks the fragment up in an alias table: a known fragment opens its
    room and scrolls to the element; an unknown one opens the Atlas room at
    the top. So a link into the home page must use a fragment from that table
    that maps to the room containing the section.
    """

    ALIAS_RE = re.compile(r"var alias=\{(.*?)\};", re.S)
    PAIR_RE = re.compile(r"""(?:'([^']+)'|([A-Za-z_][\w-]*))\s*:\s*'([^']+)'""")
    EXTRA_RE = re.compile(r"""alias\['([^']+)'\]\s*=\s*'([^']+)'""")

    def __init__(self, html: str):
        self.alias: dict[str, str] = {}
        m = self.ALIAS_RE.search(html)
        if m:
            for quoted, bare, room in self.PAIR_RE.findall(m.group(1)):
                self.alias[quoted or bare] = room
        for key, room in self.EXTRA_RE.findall(html):
            self.alias[key] = room
        self.ok = bool(self.alias)

    def fragment(self, heading_id: str, stack: list) -> str:
        room = next((e[5] for e in reversed(stack) if e[5]), "")
        ids = [heading_id] + [e[1] for e in reversed(stack)]
        ids = [i for i in ids if i]
        if not room:
            # outside every room (the map dialog, page chrome): the dialog has
            # its own fragment; anything else links to the page itself
            if any(e[0] == "dialog" for e in stack):
                return "paper-atlas" if "paper-atlas" in self.alias else ""
            return ""
        for i in ids:  # innermost element the router knows, in this room
            if self.alias.get(i) == room:
                return i
        if self.alias.get(room) == room:
            return room
        return next((k for k, v in self.alias.items() if v == room), "")


SENT_RE = re.compile(r"(?<=[.!?:;])\s+")


def passages(text: str) -> list[str]:
    """Split a section's text into passages of at most MAX_EXCERPT characters."""
    blocks = [" ".join(b.split()) for b in text.split("\n")]
    blocks = [b for b in blocks if b]
    units: list[str] = []
    for b in blocks:
        if len(b) <= MAX_EXCERPT:
            units.append(b)
            continue
        for s in SENT_RE.split(b):
            while len(s) > MAX_EXCERPT:
                cut = s.rfind(" ", 0, MAX_EXCERPT)
                cut = cut if cut > 200 else MAX_EXCERPT
                units.append(s[:cut])
                s = s[cut:].lstrip()
            if s:
                units.append(s)
    out: list[str] = []
    cur = ""
    for u in units:
        if cur and len(cur) + 1 + len(u) > MAX_EXCERPT:
            out.append(cur)
            cur = u
        else:
            cur = (cur + " " + u) if cur else u
    if cur:
        out.append(cur)
    return out


def site_files() -> list[Path]:
    files = [ROOT / f for f in ROOT_FILES if (ROOT / f).is_file()]
    for d in DIRS:
        base = ROOT / d
        if not base.is_dir():
            continue  # a listed room that is not on this branch yet
        for p in sorted(base.rglob("*.html")):
            rel = p.relative_to(ROOT)
            if any(part in SKIP_DIRS for part in rel.parts):
                continue
            if "preview" in p.name.lower():
                continue
            files.append(p)
    # focused pages first, so a passage that also appears in a long digest
    # page links to the focused page
    digest = {"atlas/README.html", "atlas/section.html"}
    files.sort(key=lambda p: p.relative_to(ROOT).as_posix() in digest)
    return files


def clean_page_title(title: str) -> str:
    for sep in (" · EncapsulatorP", " — EncapsulatorP", " | EncapsulatorP", " - EncapsulatorP"):
        if title.endswith(sep):
            return title[: -len(sep)]
    return title


def build() -> dict:
    docs = []
    seen = set()
    pages = 0
    sections = 0
    for path in site_files():
        rel = path.relative_to(ROOT).as_posix()
        parser = PageParser()
        html = path.read_text(encoding="utf-8", errors="replace")
        if rel == "index.html":
            router = HomeRouter(html)
            if router.ok:
                parser.home_router = router
            else:
                print("  home router table not found; home links use plain ids", file=sys.stderr)
        try:
            parser.feed(html)
            parser.close()
        except Exception as exc:  # keep going; report at the end
            print(f"  skipped {rel}: {exc}", file=sys.stderr)
            continue
        if parser.is_redirect:
            continue
        url_page = rel[: -len("index.html")] if rel.endswith("/index.html") else rel
        if rel == "index.html":
            url_page = "./"
        page_title = clean_page_title(parser.page_title) or rel
        page_used = False
        for sec in parser.sections:
            title = sec.title or page_title
            url = url_page + ("#" + sec.anchor if sec.anchor else "")
            sec_used = False
            ordinal = 0
            for chunk, passage in ((c, p) for c in sec.chunks for p in passages(tidy("".join(c.parts)))):
                label = chunk.status_text or sec.status_text
                attr = chunk.status_attr or sec.status_attr
                raw_status = label or STATUS_WORDS.get(attr, attr.capitalize())
                kind = kind_of(attr) if attr else ""
                if kind in ("", "other") and label:
                    kind = kind_of(label)
                if len(passage) < MIN_PASSAGE:
                    continue
                key = fold(passage)
                if key in seen:  # the same text on a second page: keep the first
                    continue
                seen.add(key)
                # anchor words help queries such as "exact results" or "roadmap"
                anchor_words = re.sub(r"[-_]", " ", sec.anchor) if sec.anchor else ""
                docs.append({
                    "title": title,
                    "page": page_title,
                    "url": url,
                    "status": raw_status,
                    "kind": kind,
                    "text": passage,
                    "tokens": " ".join(tokenize(passage)),
                    "head": " ".join(tokenize(title + " " + anchor_words)),
                    "n": ordinal,  # position of the passage inside its section
                })
                ordinal += 1
                sec_used = True
            if sec_used:
                sections += 1
                page_used = True
        if page_used:
            pages += 1
    return {
        "version": 1,
        "note": "Generated by tools/build_ask_index.py. Every text field is an excerpt of the page at url.",
        "pages": pages,
        "sections": sections,
        "docs": docs,
    }


def main() -> int:
    index = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(index, ensure_ascii=False, separators=(",", ":"))
    size = len(payload.encode("utf-8"))
    if size > MAX_BYTES:
        print(f"index would be {size} bytes (> {MAX_BYTES}); not written", file=sys.stderr)
        return 1
    OUT.write_text(payload + "\n", encoding="utf-8")
    kinds: dict[str, int] = {}
    for d in index["docs"]:
        kinds[d["kind"] or "unlabelled"] = kinds.get(d["kind"] or "unlabelled", 0) + 1
    print(f"wrote {OUT.relative_to(ROOT)}: {index['pages']} pages, {index['sections']} sections, "
          f"{len(index['docs'])} passages, {size} bytes")
    print("passages by status kind:", ", ".join(f"{k}={v}" for k, v in sorted(kinds.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
