"""Recompute the 16 selected views, four charts and three resolutions.
Run with Python 3, NumPy, SciPy and Node. Use --write to rebuild sightings.js.
No network. The Collatz sampling uses scalar libm to match the source survey.
"""
import argparse
import json
import math
from pathlib import Path
import subprocess

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks

HERE = Path(__file__).resolve().parent
WIDTHS = (320, 640, 1280)
CHARTS = ((1, 0), (.8, 0), (.8, .2), (.8, -.2))
VIEWS = ['z50-70-6', 'c390'] + [
    f'z{alpha}-{b}-{depth}'
    for alpha, shifts in [(40, (66, 67)), (45, (68, 69)), (50, (69, 70, 71)),
                          (55, (74,)), (60, (73, 74, 75))]
    for b in shifts
    for depth in ((6, 9, 12) if alpha == 50 and b in (69, 70) else (6,))
    if (alpha, b, depth) != (50, 70, 6)
]


def collatz(w):
    n, pi = 390, math.pi
    centre, width = n - 1 / (pi ** 2 * (n + .5)), 2.4 / n
    def pixel(x, y):
        for _ in range(70):
            if abs(y) > 4 or abs(x) > 1e8:
                return 0
            u = math.cos(pi * x) * math.cosh(pi * y)
            v = -math.sin(pi * x) * math.sinh(pi * y)
            x, y = (x + .25 - (.5 * x + .25) * u + .5 * y * v,
                    y - (.5 * x + .25) * v - .5 * y * u)
        return 1
    return np.array([[pixel(centre + width * (i + .5 - w * .5) / w,
                            width / 8 - width * (j + .5 - w * .125) / w)
                      for i in range(w)] for j in range(w // 4)], dtype=np.uint8)[::-1]


def sample(view, w):
    if view == 'c390':
        return collatz(w)
    alpha, b, d = map(int, view[1:].split('-'))
    data = subprocess.check_output(['node', str(HERE / 'sample.cjs'),
                                    str(alpha / 100), str(b / 100), str(d), str(w)])
    return np.frombuffer(data, dtype=np.uint8).reshape(w // 4, w)


def inspect(mask, broad):
    """Return the measured peak columns and the verdict. A failed body gate has no peaks."""
    w = mask.shape[1]
    raw = mask.sum(axis=0).astype(float)
    sigma, prominence = (.018, .12) if broad else (.008, .05)
    h = gaussian_filter1d(raw, sigma * w)
    if h.max() == 0:
        return [], False
    h /= h.max()
    left = right = w // 2
    if h[left] < .38:
        return [], False
    while left and h[left] > .14:
        left -= 1
    while right < w - 1 and h[right] > .14:
        right += 1
    span = right - left
    if left == 0 or right == w - 1 or span < .25 * w or not 1.3 <= span / (2 * raw.max()) <= 3.7:
        return [], False
    peaks = left + find_peaks(h[left:right+1], prominence=prominence, distance=.08 * span)[0]
    return peaks.tolist(), bool(len(peaks) == 4 and h[peaks].min() > .54)


def grid(w):
    return ((np.arange(w) + .5) * 2 / w - 1)[None, :] + 1j * ((np.arange(w//4) + .5) * 2 / w)[:, None]


def transport(a, scale, t):
    """Pixel-centre pullback by the inverse of h(u) = scale*u/(1+t*u)."""
    w = a.shape[1]
    z = grid(w)
    carried = scale * z[a > 0] / (1 + t * z[a > 0])
    if np.max(abs(carried.real)) > 1 or np.max(carried.imag) > .5:
        raise ValueError('a foreground centre was clipped')
    u = z / (scale - t * z)
    inside = (abs(u.real) < 1) & (abs(u.imag) < .5)
    col = np.floor((u.real + 1) * w / 2).astype(int)
    row = np.floor(u.imag * w / 2).astype(int)
    return np.append(a, 0)[np.where(inside, row * w + col, -1)]


def rectangle(w, t):
    """Sample the exact control in [-4,4] × [-2,2]. X is strictly increasing."""
    z = grid(w) * 4
    lo, hi = -np.pi, np.pi
    for _ in range(55):
        x = (lo + hi) / 2
        left = x - t * np.cosh(4) * np.sin(4*x) / 128 < z.real
        lo, hi = np.where(left, x, lo), np.where(left, hi, x)
    return (abs(z.real) < np.pi) & (z.imag < 1 - t * np.sinh(4) * np.cos(4*x) / 128)


def entry(view, sampler=sample):
    results = [[] for _ in CHARTS]
    for w in WIDTHS:
        mask = sampler(view, w)
        if w == 640:
            # Alternating zero/one runs, starting with a zero run.
            edges = np.flatnonzero(np.diff(np.r_[0, mask.ravel(), 0]))
            runs = np.diff(np.r_[0, edges, mask.size]).tolist()
        for row, (s, t) in zip(results, CHARTS):
            moved = transport(mask, s, t)
            peaks, hit = inspect(moved, view == 'c390')
            row.append([peaks if w == 640 else len(peaks), int(hit)])
    return dict(key=view, runs=runs, tests=results)


def output(rows):
    sets = [{r['key'] for r in rows if all(v[1] for v in r['tests'][j])} for j in range(4)]
    counts = [len(s) for s in sets]
    print('Calm / shrink / port / starboard', counts, 'both winds', sets[2] & sets[3])
    if counts != [16, 9, 7, 4] or sets[2] & sets[3]:
        raise ValueError('weather outcomes changed')
    for w in WIDTHS:
        for broad in (True, False):
            if inspect(rectangle(w, 0), broad)[1] or not inspect(rectangle(w, 1), broad)[1]:
                raise ValueError('conformal rectangle check failed')
    return ('// Generated by check_weather.py --write. Each run list represents the upper half.\n'
            'const sightings = [\n' +
            ''.join('  ' + json.dumps(r, separators=(',', ':')) + ',\n' for r in rows) + '];\n')


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    with ProcessPoolExecutor(max_workers=4) as pool:
        generated = output(list(pool.map(entry, VIEWS)))
    path = HERE / 'sightings.js'
    if args.write:
        path.write_text(generated, encoding='utf8')
    elif path.read_text(encoding='utf8') != generated:
        raise ValueError('snapshot differs, check floating point libraries or kernel changes')
    print('All four charts, 16 views and the rectangle control passed.')
