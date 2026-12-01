"""Controls for the Recaman Grassmannian tower (EncapsulatorP/recaman @ 056452f).
Adds two nulls the repository script does not have:
  1. slip-matched null for the GF(2) 2-kernel rank (alternation + random phase slips at the measured rate)
  2. repeated and magnitude-stratified label shuffles for the branch chordal distance
Usage: python3 recaman_controls.py /path/to/recaman
"""
import sys, json, importlib.util
import numpy as np
spec = importlib.util.spec_from_file_location("rgt", sys.argv[1] + "/scripts/recaman_grassmannian_tower.py")
rgt = importlib.util.module_from_spec(spec); sys.modules["rgt"] = rgt; spec.loader.exec_module(rgt)

def kernel_profile(seq, D=256, j=7):
    """Cumulative GF(2) rank after each depth 0..j."""
    t = rgt.F2Basis(D); prof = []
    for jj in range(j + 1):
        st = 1 << jj
        for r in range(st):
            sub = seq[r::st]; v = np.zeros(D, bool); k = min(D, len(sub)); v[:k] = sub[:k].astype(bool); t.add(v)
        prof.append(t.rank)
    return prof

def kernel_rank(seq, D=256, j=7):
    return kernel_profile(seq, D, j)[-1]

def chordal(X, Y, k=8):
    Xc, Yc = X - X.mean(0), Y - Y.mean(0)
    Vx = np.linalg.svd(Xc, full_matrices=False)[2][:k].T
    Vy = np.linalg.svd(Yc, full_matrices=False)[2][:k].T
    s = np.clip(np.linalg.svd(Vx.T @ Vy, compute_uv=False), 0, 1)
    return float(np.sqrt(np.sum(1 - s**2)))

out = {}
for N in (20000, 50000):
    a, b = rgt.recaman_generate(N)
    bs = b[1:]
    slips = int(np.sum(bs[1:] == bs[:-1])); rate = slips / (len(bs) - 1)
    real = kernel_rank(bs)
    rng = np.random.default_rng(0)
    sm = []
    for _ in range(200):
        flips = rng.random(len(bs)) < rate          # a slip repeats the previous bit
        seq = np.zeros(len(bs), np.int8); cur = 0
        for i in range(len(bs)):
            if i and not flips[i]: cur ^= 1
            seq[i] = cur
        sm.append(kernel_profile(seq))
    prof = np.array(sm); sm = prof[:, -1]
    rnd = [kernel_rank((rng.random(len(bs)) < bs.mean()).astype(np.int8)) for _ in range(20)]
    # branch
    taken, blocked = [], []
    for n in range(1, N + 1):
        c = int(a[n - 1]) - n
        if b[n] == 0: taken.append(c)
        elif c > 0: blocked.append(c)
    taken, blocked = np.array(taken), np.array(blocked)
    m = min(len(taken), len(blocked))
    reals, nulls, strat = [], [], []
    for s in range(100):
        r = np.random.default_rng(s)
        t = taken[r.choice(len(taken), m, replace=False)]; bl = blocked[r.choice(len(blocked), m, replace=False)]
        reals.append(chordal(rgt._encode(t), rgt._encode(bl)))
        allc = np.concatenate([t, bl]); lab = np.r_[np.zeros(m, int), np.ones(m, int)]
        p = r.permutation(2 * m)
        nulls.append(chordal(rgt._encode(allc[p[:m]]), rgt._encode(allc[p[m:]])))
        # stratified: shuffle labels only among values with the same bit length
        bl_len = np.floor(np.log2(np.maximum(allc, 1))).astype(int); lab2 = lab.copy()
        for L in np.unique(bl_len):
            ix = np.flatnonzero(bl_len == L); lab2[ix] = r.permutation(lab2[ix])
        A, B = allc[lab2 == 0], allc[lab2 == 1]; mm = min(len(A), len(B))
        strat.append(chordal(rgt._encode(A[:mm]), rgt._encode(B[:mm])))
    reals, nulls, strat = map(np.array, (reals, nulls, strat))
    out[N] = dict(slips=slips, rank_profile_real=kernel_profile(bs), rank_profile_slip_matched=dict(min=prof.min(0).tolist(), max=prof.max(0).tolist(), mean=[round(float(x), 1) for x in prof.mean(0)]), slip_rate=round(rate, 5), rank_real=real,
        rank_slip_matched=dict(mean=round(float(sm.mean()), 1), min=int(sm.min()), max=int(sm.max()), frac_le_real=float((sm <= real).mean())),
        rank_random=dict(min=int(min(rnd)), max=int(max(rnd))),
        taken=len(taken), blocked=len(blocked),
        median_taken=float(np.median(taken)), median_blocked=float(np.median(blocked)),
        chordal_real=dict(mean=round(float(reals.mean()), 4), min=round(float(reals.min()), 4), max=round(float(reals.max()), 4)),
        chordal_shuffle=dict(mean=round(float(nulls.mean()), 4), p95=round(float(np.quantile(nulls, .95)), 4), max=round(float(nulls.max()), 4)),
        chordal_bitlength_stratified=dict(mean=round(float(strat.mean()), 4), p95=round(float(np.quantile(strat, .95)), 4), max=round(float(strat.max()), 4)))
print(json.dumps(out, indent=1))
