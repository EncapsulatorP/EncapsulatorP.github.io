"""Recompile the exact module and check the recorded Lean axiom closure."""

import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "KhinchinAudit.lean"


def main():
    record = json.loads((ROOT / "verification.json").read_text())
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != record["sha256"]:
        raise SystemExit("Source differs from verification.json")
    version = subprocess.check_output(["lean", "--version"], text=True)
    if "version 4.19.0," not in version:
        raise SystemExit("Expected Lean 4.19.0")
    names = record["theorems"]
    if len(set(names)) != 138 or len(names) != 138:
        raise SystemExit("Unexpected theorem list")
    if any(not re.fullmatch(r"[\w.']+", n) for n in names):
        raise SystemExit("Invalid declaration name")
    flags = ["lean", "-DwarningAsError=true", "-DautoImplicit=false"]
    with tempfile.TemporaryDirectory() as temp:
        dest = Path(temp)
        subprocess.run(
            flags + ["-o", str(dest / "KhinchinAudit.olean"), SOURCE.name],
            cwd=ROOT, check=True,
        )
        audit = dest / "Check.lean"
        audit.write_text("import KhinchinAudit\n" + "".join(
            f"#print axioms {n}\n" for n in names
        ))
        env = os.environ.copy()
        env["LEAN_PATH"] = temp + os.pathsep + env.get("LEAN_PATH", "")
        result = subprocess.run(
            flags + ["--json", str(audit)], cwd=ROOT, env=env,
            stdout=subprocess.PIPE, text=True, check=True,
        )
    seen = set()
    for line in result.stdout.splitlines():
        diagnostic = json.loads(line)
        match = re.fullmatch(r"'([^']+)' depends on axioms: \[([^\]]+)\]", diagnostic["data"])
        if not match or diagnostic["severity"] != "information":
            raise SystemExit(f"Unexpected diagnostic: {diagnostic}")
        if set(match[2].split(", ")) != {"propext", "Classical.choice", "Quot.sound"}:
            raise SystemExit(f"Unexpected dependencies: {match[0]}")
        seen.add(match[1])
    if seen != set(names):
        raise SystemExit(f"Declaration mismatch: {seen ^ set(names)}")
    print(f"PASS · {len(seen)} named theorems · only the three standard axioms")


if __name__ == "__main__":
    main()
