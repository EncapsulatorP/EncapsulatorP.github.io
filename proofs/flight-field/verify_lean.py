"""Replay the public Flight & Field receipts. Zolton & ChatGPT (Codex) · 2 January 2027."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

HERE = Path(__file__).resolve().parent
LEAN = os.environ.get("LEAN_BIN", "lean")
FLAGS = ["--trust=0", "-DwarningAsError=true"]


def command(*args):
    proc = subprocess.run([LEAN, *args], stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          text=True, cwd=HERE)
    if proc.returncode:
        raise RuntimeError(proc.stdout)
    return proc.stdout


def audit(source):
    body = source.read_text(encoding="utf-8")
    if re.search(r"\b(sorry|admit|axiom|native_decide|unsafe)\b", body):
        raise ValueError("Unexpected proof escape in " + source.name)
    output = command(*FLAGS, source.name)
    reports = re.findall(r"^'([^']+)' (?:depends on axioms: \[(.*?)\]|does not depend on any axioms)$",
                         output, re.MULTILINE)
    if not reports or len(reports) != body.count("#print axioms "):
        raise ValueError("Incomplete axiom reports\n" + output)
    deps = {x for _, xs in reports for x in xs.split(", ") if x}
    if deps - {"propext", "Quot.sound", "Classical.choice"}:
        raise ValueError("Unexpected dependency " + repr(deps))
    return dict(sha256=hashlib.sha256(source.read_bytes()).hexdigest(), status="verified",
                theorem_declarations=len(re.findall(r"^theorem ",body,re.M)),
                dependencies=sorted(deps), axiom_reports=[n for n,_ in reports])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true",help="Replace the receipt after all replays pass")
    args = parser.parse_args()
    if "version 4.24.0," not in command("--version"):
        raise RuntimeError("Use the pinned Lean 4.24.0 toolchain")
    result = {"lean":"4.24.0","flags":FLAGS,"modules":{}}
    for name in ["CrossSpectra.lean", "Wall17.lean", "Landscape.lean",
                 "ExitLaw.lean", "ExitWitness.lean", "ExitBound.lean"]:
        module = audit(HERE / name)
        result["modules"]["flight-field/" + name] = module
        print(name, module["theorem_declarations"],"declarations,", len(module["axiom_reports"]), "axiom reports",flush=True)
    output = HERE / "verification.json"
    if args.write:
        output.write_text(json.dumps(result,indent=2)+"\n", encoding="utf-8")
    if json.loads(output.read_text(encoding="utf-8")) != result:
        raise RuntimeError("Replay differs from saved receipt")
    print("Verified all modules and hashes.")


if __name__ == "__main__":
    main()
