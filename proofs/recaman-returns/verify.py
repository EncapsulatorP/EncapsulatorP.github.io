#!/usr/bin/env python3
"""Check the Lean file, the lab and optionally recompute the orbit and models."""
import argparse
import csv
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
LAB = ROOT.parents[1] / 'interactive' / 'pirates-grand-prix.html'


def lean(work):
    name = 'RecamanReturns.lean'
    source = Path(shutil.copy(ROOT / name, work)).read_text(encoding='utf-8')
    shutil.copy(ROOT / 'lean-toolchain', work)
    opts = dict(cwd=work, env=dict(os.environ, LEAN_PATH=str(work)),
                capture_output=True, text=True, encoding='utf-8')
    version = subprocess.run(['lean', '--version'], check=True, **opts).stdout.strip()
    print(version, flush=True)
    if 'version 4.19.0,' not in version:
        raise RuntimeError('Use Lean 4.19.0')
    if re.search(r'\b(?:sorry|admit|axiom|native_decide)\b', source):
        raise ValueError('Unexpected token in proof')
    process = subprocess.run(['lean', name], **opts)
    print(process.stdout.strip(), flush=True)
    if process.returncode or process.stderr or 'warning:' in process.stdout:
        raise RuntimeError(process.stderr or 'Check the Lean output')
    reports = re.findall(r"'Recaman\.(\w+)' depends on axioms: \[([^\]]*)\]", process.stdout)
    names = {name for name, _ in reports}
    assert len(names) == len(reports) == source.count('#print axioms') == 27
    assert {'canonical_return', 'cascade', 'general_return_iff', 'isolated_return_iff',
            'canon_isRecaman', 'any_target', 'five_from_one_prefix'} <= names
    for name, axioms in reports:
        assert set(axioms.split(', ')) <= {'propext', 'Quot.sound', 'Classical.choice'}, name
    print('PASS 27 axiom reports. Snapshot is an explicit premise.', flush=True)


def run(*args, **options):
    subprocess.run(args, check=True, **options)


def table(path):
    with path.open(newline='', encoding='utf-8') as stream:
        return list(csv.reader(stream))


def audit(folder):
    run(sys.executable, ROOT / 'check_lab.py', LAB, folder)
    assert table(folder / 'checks.csv') == table(folder / 'checkpoints.csv')
    assert table(folder / 'small.csv') == table(folder / 'hits.csv')
    print('PASS interval replay comparison.', flush=True)


def replay(work):
    files = {'trace': ['checks', 'small', 'prefix', 'barriers', 'runs'],
             'replay': ['hits', 'checkpoints', 'cluster']}
    for name, outputs in files.items():
        print('Recomputing to 10^15 with', name, flush=True)
        run(os.environ.get('CXX', 'c++'), '-std=c++17', '-O3', ROOT / (name + '.cpp'),
            '-o', work / name, cwd=work)
        stdout = work / ('hits.csv' if name == 'replay' else 'stdout.txt')
        stderr = work / ('checkpoints.csv' if name == 'replay' else 'progress.txt')
        with stdout.open('w') as out, stderr.open('w') as err:
            run(work / name, cwd=work, stdout=out, stderr=err)
        for output in outputs:
            file = output + '.csv'
            assert table(work / file) == table(ROOT / 'results' / file), file
    audit(work)


def models(work):
    for filename in ('check_dark.py', 'coupled.py'):
        shutil.copy(ROOT / 'models' / filename, work)
        run(sys.executable, work / filename, cwd=work)
    for filename in ('laps.csv', 'controls.csv', 'spectrum.csv'):
        expected = table(ROOT / 'models' / filename)
        actual = table(work / filename)
        assert expected[0] == actual[0]
        for i, (row, ref) in enumerate(zip(actual[1:], expected[1:], strict=True), 1):
            for a, b in zip(row, ref, strict=True):
                if a != b:
                    assert math.isclose(float(a), float(b), abs_tol=1e-10, rel_tol=1e-9), (filename, i, a, b)
    print('PASS lap, control and spectrum tables.')


def main():
    if not __debug__:
        raise RuntimeError('Keep Python assertions enabled')
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--full', action='store_true', help='replay to 10^15 and check the matrices')
    mode.add_argument('--lean-only', action='store_true')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        lean(work)
        if args.lean_only:
            return
        audit(ROOT / 'results')
        run(sys.executable, ROOT / 'models' / 'attractor.py', cwd=work)
        if args.full:
            replay(work)
            models(work)


if __name__ == '__main__':
    main()
