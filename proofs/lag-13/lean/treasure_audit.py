"""Audit the three Treasures in the same isolated Lean 4.19 build as TopThirteen."""
from pathlib import Path
import hashlib
import json
import re
import subprocess

PROOFS = Path(__file__).resolve().parents[2]
FILES = ("lag-13/lean/Lag13Doubling.lean", "lag-13/lean/LagDepthLaw.lean",
         "water-bear-ring/WaterBearRingPirate.lean", "zetheon-sky/ZetheonSky.lean")
LEAN = ["lean", "-j2", "--trust=0", "-DwarningAsError=true"]
# Walk the imported kernel declarations, including private and generated proofs.
# Reuse the visited set within a module to avoid repeating shared dependencies.
SWEEP = """
import Lean
open Lean in
run_cmd do
  let env ← getEnv
  for mod in #[MODULES] do
    let some i := env.header.moduleNames.idxOf? mod
      | throwError "Missing module {mod}"
    let mut count := 0
    let mut state : CollectAxioms.State := {}
    for info in env.header.moduleData[i]!.constants do
      if let .axiomInfo _ := info then
        -- The compiler emits unsafe executable specializations. No proof may
        -- depend on them, as checked by the exhaustive dependency walk below.
        unless info.isUnsafe do
          throwError "Unexpected project axiom {info.name}"
      if let .thmInfo _ := info then
        count := count + 1
        state := ((CollectAxioms.collect info.name).run env |>.run state).2
    for ax in state.axioms do
      unless #[`propext, `Classical.choice, `Quot.sound].contains ax do
        throwError "Unexpected dependency {ax} in {mod}"
    IO.println s!"{mod} {count} {state.axioms}"
"""


def sweep(build, env, version, refresh=False):
    names = [Path(path).stem for path in FILES]
    source = "".join(f"import {name}\n" for name in names)
    source += SWEEP.replace("MODULES", ", ".join("`" + name for name in names))
    (build / "AxiomSweep.lean").write_text(source, encoding="utf-8")
    proc = subprocess.run([*LEAN, "AxiomSweep.lean"], cwd=build, env=env, text=True,
                          stdout=subprocess.PIPE)
    if proc.returncode:
        raise RuntimeError(proc.stdout)
    result = proc.stdout
    records = {}
    for rel, name in zip(FILES, names):
        data = (build / (name + ".lean")).read_bytes()
        if data != (PROOFS / rel).read_bytes():
            raise ValueError(f"Source changed during build: {rel}")
        m = re.search(rf"^{name} (\d+) #\[([^\]]*)\]$", result, re.M)
        named = len(re.findall(rb"^(?:private )?theorem ", data, re.M))
        if not m or not named or int(m[1]) < named:
            raise ValueError(f"Missing theorem check for {rel}")
        records[rel] = dict(sha256=hashlib.sha256(data).hexdigest(),
                            theorem_declarations=named, kernel_theorems=int(m[1]),
                            dependencies=sorted(m[2].split(", ")))
    pin = json.loads((PROOFS / "lag-13/lean/lake-manifest.json").read_text())
    report = dict(lean=version.split(",")[0].split("version ")[1],
                  mathlib=next(p["rev"] for p in pin["packages"] if p["name"] == "mathlib"),
                  flags=LEAN[2:], modules=records)
    receipt = PROOFS / "treasure-verification.json"
    if refresh:
        receipt.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    elif json.loads(receipt.read_text(encoding="utf-8")) != report:
        raise ValueError("Treasure verification record changed. Review before refreshing.")
    print(result.strip())
    print("PASS. All four modules checked, including private theorems. Zero admissions.")


def verify(build, env, version, refresh=False):
    for rel in FILES:
        source = PROOFS / rel
        data = source.read_bytes()
        if re.search(rb"\b(sorry|sorryAx|admit|axiom|native_decide|unsafe|extern|implemented_by)\b", data):
            raise ValueError(f"Unexpected proof token in {rel}")
        (build / source.name).write_bytes(data)
        print("Checking", rel, flush=True)
        subprocess.run([*LEAN, "-o", source.stem + ".olean", source.name],
                       check=True, cwd=build, env=env)
    sweep(build, env, version, refresh)
