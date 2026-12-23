#!/usr/bin/env python3
"""Render atlas/proofs/mixed-tower-criterion.json with the shared reader layout.

Run: python3 atlas/build_mixed_towers.py
The note is kept outside proof-library.json, whose Pirate Chest collection is fixed.
Numbers in the note come from atlas/mixed-tower-checks.json (atlas/verify_mixed_towers.py).
"""
from pathlib import Path

from html_renderer import render_document

BASE = Path(__file__).resolve().parent

if __name__ == "__main__":
    source = BASE / "proofs/mixed-tower-criterion.json"
    print(render_document(source, source.with_suffix(".html"), status="review",
                          document_id="mixed-tower-criterion", kind="proof"))
