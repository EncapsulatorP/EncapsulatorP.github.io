"""Lean shelf for /treasures/. Editorial priority orders topics, not proof strength.

The site can compare a source with a saved receipt. It does not run Lean here.
The public sources are disjoint. Mixed towers has an explicit private-source
entry. Any new module gets a source-only listing until its scope is reviewed.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import re


_SKIP = {".git", ".lake", ".venv", "node_modules", "vendor", "vendored", "third_party", "third-party", "lean_packages"}
_ZETA = "proofs/zeta-branch-pairing/"
_LAG = "proofs/lag-13/lean/"
_ZETA_CI = "https://github.com/EncapsulatorP/EncapsulatorP.github.io/actions/runs/52098209662"


def _sources(root: Path) -> set[str]:
    paths = set()
    for directory, children, names in os.walk(root):
        children[:] = [name for name in children if name not in _SKIP]
        for name in names:
            if name.endswith(".lean"):
                paths.add((Path(directory) / name).relative_to(root).as_posix())
    return paths


def lean_groups(root: Path) -> list[dict]:
    """Return one record per subject. Files are relative to root, links to /treasures/."""
    root = Path(root)
    remaining = _sources(root)
    groups = []

    def group(priority, key, topic, title, evidence, why, href, files, links, *, conditional=False):
        for path in files:
            if path not in remaining:
                raise ValueError(f"{key}: missing or duplicate Lean source {path}")
            remaining.remove(path)
        groups.append(dict(
            id=key, title=title, topic=topic, evidence=evidence, conditional=conditional,
            why=why, href=href, priority=priority, files=files,
            links=[dict(label=label, href=url) for label, url in links],
        ))

    def check_hash(path, digest):
        if hashlib.sha256((root / path).read_bytes()).hexdigest() != digest:
            raise ValueError(f"{path}: refresh the Lean receipt or revise its evidence label")

    def receipt(source, record):
        data = json.loads((root / record).read_text(encoding="utf-8"))
        check_hash(source, data["sha256"])
        return data

    ma = "atlas/CollatzMahler.lean"
    ma_record = "atlas/collatz-mahler-receipt.json"
    if receipt(ma, ma_record)["status"] != "verified":
        raise ValueError(f"{ma_record}: expected a successful check")
    group(99, "collatz-mahler", "collatz", "What degree polynomial fits a Collatz flight?",
          "Lean 4.24 · saved verification record",
          "At fixed depth, the degrees modulo 2 and 4 determine the minimum Newton degree at every binary precision.",
          "../atlas/dyadic-classification.html", [ma],
          [("Verification record", "../" + ma_record), ("Calculator", "../atlas/collatz-mahler.html")])

    four = "proofs/four-gate/FourGateZeta.lean"
    four_record = "proofs/four-gate/lean-replay.json"
    if receipt(four, four_record)["exit"] != 0:
        raise ValueError(f"{four_record}: expected a successful replay")
    group(57, "four-gate", "primes", "Which numbers miss all four gates?",
          "Lean · four-gate replay verified",
          "Prime factors classify the misses for 4/n when the first denominator is n, 2n, 3n or 4n, leaving the unrestricted question open.",
          "../proofs/four-gate/", [four],
          [("Replay record", "../" + four_record), ("Derivation", "https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/proofs/four-gate/Four-Gate-Audit.pdf")])

    log = (root / _LAG / "verification.txt").read_text(encoding="utf-8")
    modules = re.findall(r"^\s*(\w+\.lean) ([0-9a-f]{64})$", log, re.M)
    passed = re.search(r"^PASS\. \d+ theorem declarations, (\d+) modules", log, re.M)
    if not modules or not passed or int(passed[1]) != len(modules):
        raise ValueError("Lag 13: incomplete module log")
    for name, digest in modules:
        check_hash(_LAG + name, digest)
    group(86, "lag-13", "collatz", "When does one leg stand still?",
          "Lean · 201 declarations · verified replay",
          "Two height readings decode the net shifts for the chosen lag-13 rule, including pairs that leave the score unchanged.",
          "../proofs/lag-13/Lag-13.html", [_LAG + name for name, _ in modules],
          [("Module log", "../" + _LAG + "verification.txt"), ("Model and scope", "../proofs/lag-13/README.md")])

    # The three labs share one reproducible Lean 4.19 dependency audit.
    record = "proofs/treasure-verification.json"
    audit = json.loads((root / record).read_text(encoding="utf-8"))
    lock = json.loads((root / _LAG / "lake-manifest.json").read_text(encoding="utf-8"))
    pin = next(p["rev"] for p in lock["packages"] if p["name"] == "mathlib")
    if audit["lean"] != "4.19.0" or audit["mathlib"] != pin:
        raise ValueError("Refresh the Treasure proofs with the pinned toolchain")

    def verified(priority, key, topic, title, summary, lab, paths, extra):
        count = 0
        for path in paths:
            item = audit["modules"][path]
            check_hash("proofs/" + path, item["sha256"])
            if (not 0 < item["theorem_declarations"] <= item["kernel_theorems"]
                    or not set(item["dependencies"]) <= {"propext", "Quot.sound", "Classical.choice"}):
                raise ValueError(f"Review the dependency audit for {path}")
            count += item["theorem_declarations"]
        group(priority, key, topic, title, f"Lean 4.19 · {count} theorem declarations · zero admissions",
              summary, "../proofs/" + lab, ["proofs/" + path for path in paths],
              [("Verification record", "../" + record), *extra])

    verified(85, "lag-depth", "collatz", "When does doubling change the word?",
             "Seeds 9 and 18 give the same shifts with different words. Among matching heights, the limiting "
             "fraction of changed words is 24/25 at depth three for every lag from three onward, "
             "and at lag three with depth four. Finite blocks can differ.",
             "lag-13/Lag-13.html#doubling", ["lag-13/lean/LagDepthLaw.lean", "lag-13/lean/Lag13Doubling.lean"],
             [("Compare the counts", "../proofs/lag-13/cases.csv"), ("Integer check", "../proofs/lag-13/challenge.py")])
    verified(56, "water-bear-ring", "logistic", "Water-Bear Ring Pirate",
             "A stable period-three orbit can stay visible at every binary resolution. Truncate the parameter "
             "to 28 decimal places and the mask first hides the point at digit 92. The orbit remains stable.",
             "water-bear-ring/Water-Bear-Ring-Pirate.html", ["water-bear-ring/WaterBearRingPirate.lean"],
             [("Logistic strips", "../interactive/logistic-mobius.html#q3"),
              ("Reproduce 36 cases", "../proofs/water-bear-ring/reproduce.py")])
    verified(54, "zetheon-sky", "primes", "Zetheon in the sky",
             "One sample at s = 4 recovers four prime indicators through 751 with absolute error at most "
             "10⁻¹⁴ in the input. All 32 six-step flights have prime witnesses. The general prime steering "
             "theorem assumes PrimeSupply.",
             "zetheon-sky/Zetheon-Sky.html#sky-proof", ["zetheon-sky/ZetheonSky.lean"],
             [("Fly the 32 tapes", "../proofs/zetheon-sky/Zetheon-Sky.html#lab"),
              ("Four gates", "../proofs/four-gate/"), ("Check the sample", "../proofs/zetheon-sky/check_jet.py")])

    # These labs use Std alone and have a separate compiler pin.
    flight_record = "proofs/flight-field/verification.json"
    flight_audit = json.loads((root / flight_record).read_text(encoding="utf-8"))
    if flight_audit["lean"] != "4.24.0" or not {"--trust=0", "-DwarningAsError=true"} <= set(flight_audit["flags"]):
        raise ValueError(f"{flight_record}: expected a strict Lean 4.24.0 replay")
    for priority, key, modules, title, summary in [
        (58, "dagger-and-exits", ["Dagger", "Bridge", "Harmonic", "Sharp", "Adjacency", "Escape", "Stop"],
         "Where the dagger breaks",
         "At index 9 the nearest half-gap jumps to 93. Measured Collatz exit caps imply at least 1,288,747 combined high visits to escape. The wider scan raises this to 3,712,235."),
        (78, "mersenne-shadows", ["Mersenne", "Shadow", "Six"], "Mersenne flights and shadows",
         "A prime and a composite share six steps of expansion. Track their shared tail and test why adding and removing the same columns can change rank by different amounts."),
        (89, "exit-wall", ["ExitLaw", "ExitWitness", "ExitBound"], "Can the three exits be replaced?",
         "Two finite odd flights share a state above 1 exactly when they leave through the same exit. "
         "Every third exit has one possible start and every other exit has infinitely many. The five-flight "
         "decimal match and the escape bound are separate and use measured upper limits."),
        (76, "flight-towers", ["Landscape"], "The two towers of a flight",
         "The exact upper heights recover each odd visit by reciprocal differences. The Lean proof counts "
         "binary branch choices. The real inverse and the census are shown separately."),
        (90, "cross-spectra", ["CrossSpectra"], "Can two Collatz flights have the same Fourier power?",
         "Two five-leg flights have identical duration autocorrelations at every lag, yet their longest legs "
         "last 27 and 28 steps. The pair extends to an infinite family. The base-11 residue scan is a separate "
         "finite computation."),
        (55, "wall-17", ["Wall17"], "When does Wall 17 lose its fourth colour?",
         "Advance the 3n−1 orbit from 17 to 25. In this six-ring model one diagonal changes, "
         "reducing the minimum number of colours from four to three."),
    ]:
        paths, count = [], 0
        for module in modules:
            path = f"flight-field/{module}.lean"
            item = flight_audit["modules"][path]
            check_hash("proofs/" + path, item["sha256"])
            source = (root / "proofs" / path).read_text(encoding="utf-8")
            if (item["status"] != "verified" or not item["axiom_reports"]
                    or len(item["axiom_reports"]) != source.count("#print axioms ")
                    or not 0 < item["theorem_declarations"] == len(re.findall(r"^theorem ", source, re.M))
                    or not set(item["dependencies"]) <= {"propext", "Quot.sound", "Classical.choice"}):
                raise ValueError(f"Review the dependency audit for {path}")
            count += item["theorem_declarations"]
            paths.append("proofs/" + path)
        group(priority, key, "collatz", title,
              f"Lean 4.24 · {count} theorem declarations · verified replay",
              summary, f"../interactive/{key}.html", paths,
              [("Verification record", "../" + flight_record),
               ("Lean replay script", "../proofs/flight-field/verify_lean.py"),
               ("Scope and replay", "../proofs/flight-field/README.md"),
               ("Experiment sources", "https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/tree/main/flight-field")],
              conditional=key == "dagger-and-exits")

    # Copied from the Obstruction-Theory repository. Std alone, with its own receipt.
    finite = "proofs/finite-observation/Obstructions.lean"
    finite_record = "proofs/finite-observation/verification.json"
    finite_audit = json.loads((root / finite_record).read_text(encoding="utf-8"))
    finite_item = finite_audit["modules"]["finite-observation/Obstructions.lean"]
    check_hash(finite, finite_item["sha256"])
    if (finite_audit["lean"] != "4.24.0" or finite_item["status"] != "verified"
            or not set(finite_item["dependencies"]) <= {"propext", "Quot.sound", "Classical.choice"}):
        raise ValueError(f"{finite_record}: expected a strict Lean 4.24.0 replay")
    group(70, "finite-observation", "primes", "What can a finite observation hide?",
          f'Lean 4.24 · {finite_item["theorem_declarations"]} theorem declarations · verified replay',
          "A residue and a window of Mertens levels can hide arbitrarily many different waits for the next "
          "change. The first N parity samples of a flight are fixed by the seed modulo m exactly when 2ᴺ "
          "divides m. The six-arm example concerns one chosen layout.",
          "../proofs/finite-observation/README.md", [finite],
          [("Verification record", "../" + finite_record),
           ("Lean replay script", "../proofs/finite-observation/verify_lean.py")])

    group(74, "zeta-pairing", "zeta", "When do two points swap places?",
          "Lean · algebraic equivalence",
          "The pairing identity works in both directions and applies to the real zeta kernel away from its pole.",
          "../atlas/zeta-branch-pairing.md", [_ZETA + "BranchPairing.lean"],
          [("Proof scope", "../" + _ZETA + "README.md"), ("Explore the branches", "../interactive/zeta-branching.html")])

    group(80, "kernel-bridge", "collatz", "Why does 31 fly to 242?",
          "Lean · core library · verified replay",
          "Measuring from −1 gives an exact formula for the first flight from every number one less than a power of two.",
          "../kernels/#bridge", ["proofs/kernel-bridge/KernelBridge.lean"],
          [("Scope and replay", "../proofs/kernel-bridge/README.md")])

    group(97, "mixed-towers", "towers", "When must a mixed tower converge?",
          "Lean reported · private source",
          "One growing sum decides convergence under the caps. The public checks reproduce numerical examples.",
          "../atlas/proofs/mixed-tower-criterion.html", [],
          [("Numerical checks", "../atlas/mixed-tower-checks.json"), ("Python script", "../atlas/verify_mixed_towers.py")])

    group(82, "two-leg", "collatz", "Why does the score skip a neighbour?",
          "Lean · mixed pairs only · verified replay",
          "With only AB and BA, the score moves in steps of two at fixed length. Allowing AA and BB restores the missing values.",
          "../interactive/riemann-hypersphere-deductions.html#b5b", ["proofs/two-leg-lag13/TwoLegLag13.lean"],
          [("Restricted model", "../proofs/two-leg-lag13/README.md"), ("General model", "../proofs/lag-13/README.md")])

    group(80, "wansun", "parity", "Which cells in the Sun–Wan pattern are odd?",
          "Lean · finite check · verified replay",
          "A bit test matches all 1,360 cells checked in Lean. The general argument is given separately.",
          "../interactive/wansun.html", ["proofs/wansun/WansunCheck.lean"],
          [("Checked ranges", "../proofs/wansun/README.md"), ("Python checks", "../proofs/wansun/Wansun-check.py")])

    prime = "proofs/proof-of-annoyance/KhinchinAudit.lean"
    prime_record = "proofs/proof-of-annoyance/verification.json"
    verification = receipt(prime, prime_record)
    theorems = set(verification["theorems"])
    if len(theorems) != 138 or not {
        "Breakers.half_shift", "Breakers.quarter_circle", "Phase.khinchin_atMostOne",
        "Phase.khinchin_joint", "Phase.folded_orders",
    } <= theorems:
        raise ValueError("Review the named results in the Khinchin record")
    group(78, "prime-phases", "primes", "How many approximations can depend on Khinchin’s constant?",
          "Saved Lean 4.19 replay · 138 named theorems",
          "At most one positive truncation can depend on K under the prime Fourier law and two consequences of Schanuel’s conjecture. Whether K is irrational remains open.",
          "../treasure-hunt/proof-of-annoyance/#limits", [prime],
          [("Assumptions", "../proofs/proof-of-annoyance/README.md"), ("Replay record", "../" + prime_record)],
          conditional=True)

    group(75, "local-cusp", "zeta", "Where do slope and curvature vanish together?",
          "Conditional · Lean reduction",
          "One equation locates the real cusp in the stated box. A separate interval calculation supplies the bounds.",
          "../" + _ZETA + "cusp-certificate.md", [_ZETA + "CuspReduction.lean"],
          [("Interval data", "../" + _ZETA + "cusp-certificate.json"), ("Proof scope", "../" + _ZETA + "README.md")],
          conditional=True)

    group(74, "global-cusp", "zeta", "When does the negative slope disappear?",
          "Conditional · Lean reduction",
          "Lean proves uniqueness of the real threshold. Existence uses analytic bounds checked outside Lean.",
          "../" + _ZETA + "global-cusp-certificate.md", [_ZETA + "GlobalCritical.lean"],
          [("Interval data", "../" + _ZETA + "global-cusp-certificate.json"), ("Pinned CI run", _ZETA_CI)],
          conditional=True)

    if remaining:
        group(0, "unreviewed", "other", "New Lean sources", "Source only · awaiting review",
              "These files still need a scope and evidence review.",
              "../proofs/", sorted(remaining), [])
    return sorted(groups, key=lambda row: (-row["priority"], row["id"]))
