"""Measure different checkouts with the same parser and archive list. No builds or writes."""
from collections import Counter
from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "assets"))
import build_reach as reach


def audit(root):
    if not (root / reach.HOME).is_file():
        raise ValueError(f"No Home page in {root}")
    with patch.object(reach, "ROOT", root):
        out, rank, depth = reach.analyse(archive=True)
    content = out.keys() - reach.DIRECTORIES
    incoming = {p: set() for p in out}
    for source, edges in out.items():
        for dest in edges:
            incoming[dest].add(source)
    back, _ = reach.paths(incoming, rank)
    print(f"{root.name}: {len(depth)}/{len(out)} reachable, {sum(map(len, out.values()))} directed links")
    print("Links from Home:", dict(sorted(Counter(depth.values()).items())))
    print("Unreachable:", sorted(out.keys() - depth.keys()))
    print("Fewer than two links in:", sorted(p for p in out if len(incoming[p]) < 2))
    print("Content that cannot return Home:", sorted(content - back.keys()))
    print("Content dead ends:", sorted(p for p in content if not out[p]))


if __name__ == "__main__":
    for directory in sys.argv[1:] or [reach.ROOT]:
        audit(Path(directory).resolve())
