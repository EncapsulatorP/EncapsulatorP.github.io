"""Checks behind atlas/grassmannian.html (EncapsulatorP). Run: python3 grassmannian_checks.py"""
import itertools, math, json
import numpy as np
out = {}
H = lambda x: x - x.mean()
def plane_angles(A, B):
    qa, qb = np.linalg.qr(A)[0], np.linalg.qr(B)[0]
    return np.degrees(np.arccos(np.clip(np.linalg.svd(qa.T @ qb, compute_uv=False), 0, 1)))
# 1. inverse flights: shear invariance and seed dependence
k = np.array([1., 3, 5, 7]); u = H(k); eps = 0.035999177 / 137
def flight(m, ks):
    n = np.array([(m * 2**int(q) - 1) // 3 for q in ks], float); return np.log(n)
v = H(flight(137, k))
out["shear_angle_deg"] = float(plane_angles(np.c_[u, v], np.c_[u, v + eps * u]).max())
out["cond_with_eps"] = float(np.linalg.cond(np.c_[u, H(flight(137, k) + eps * k)]))
out["cond_without_eps"] = float(np.linalg.cond(np.c_[u, v]))
limit = np.c_[u, H(2.0**-k)]
out["angle_to_seedless_plane_deg"] = {str(m): float(plane_angles(np.c_[u, H(flight(m, k))], limit).max()) for m in (5, 11, 137, 1001, 10**6 + 1)}
r = np.log1p(-2.0**-k / 137); out["r_k"] = r.tolist()
out["parity_law"] = all((((m * 2**q - 1) % 3 == 0) == ((q % 2 == 1) if m % 3 == 2 else (q % 2 == 0) if m % 3 == 1 else False)) for m in range(1, 400, 2) for q in range(1, 30))
# 2. finite fields
def circ(n, taps):
    M = np.zeros((n, n), int)
    for i in range(n):
        for t in taps: M[i, (i + t) % n] ^= 1
    return M
M = circ(5, (-1, 0, 1)); I5 = np.eye(5, dtype=int)
out["rule150_M3_is_I"] = bool(((M @ M @ M) % 2 == I5).all())
P = (M @ M + M + I5) % 2
out["rule150_projector_is_parity"] = all((((P @ np.array(x)) % 2) == (sum(x) % 2)).all() for x in itertools.product((0, 1), repeat=5))
per = {}
for x in itertools.product((0, 1), repeat=5):
    y, t = np.array(x), 0
    while True:
        y = (M @ y) % 2; t += 1
        if (y == np.array(x)).all(): break
    per[t] = per.get(t, 0) + 1
out["rule150_periods"] = per
# all M-invariant subspaces of F2^5 for Rule 150 (enumerated through their element sets)
def span(vs):
    S = {(0,) * 5}
    for g in vs: S |= {tuple((np.array(x) + np.array(g)) % 2) for x in S}
    return frozenset(S)
vecs = [x for x in itertools.product((0, 1), repeat=5) if any(x)]
frontier = {span([])}; subs = set(frontier)
while frontier:
    nxt = set()
    for S in frontier:
        for g in vecs:
            if g not in S:
                T = frozenset(S | {tuple((np.array(x) + np.array(g)) % 2) for x in S})
                if T not in subs: subs.add(T); nxt.add(T)
    frontier = nxt
inv = [S for S in subs if all(tuple((M @ np.array(x)) % 2) in S for x in S)]
dims = sorted(int(math.log2(len(S))) for S in inv)
out["rule150_subspaces_total"] = len(subs)
out["rule150_invariant_subspace_dims"] = dims
M4 = circ(4, (-1, 1)) % 2
out["rule90_M2_zero"] = bool(((M4 @ M4) % 2 == 0).all())
out["rule90_image"] = sorted({tuple((M4 @ np.array(x)) % 2) for x in itertools.product((0, 1), repeat=4)})
# 3. Newton: adaptive triangulation of the z^3-1 basins, boundary-cell count per depth
roots = np.exp(2j * np.pi * np.arange(3) / 3)
def label(z, it=60):
    z = np.asarray(z, complex).copy()
    for _ in range(it):
        with np.errstate(all="ignore"): z = np.where(z == 0, z, (2 * z + 1 / (z * z)) / 3)
    d = np.abs(z[:, None] - roots[None, :]); lab = d.argmin(1); lab[d.min(1) > 1e-6] = 3
    return lab
tris = []
for y in np.arange(-2, 2, .5):
    for x in np.arange(-2, 2, .5):
        a, b, c, d = x + 1j * y, x + .5 + 1j * y, x + .5 + 1j * (y + .5), x + 1j * (y + .5)
        tris += [(a, b, c), (a, c, d)]
T = np.array(tris); counts = []
for depth in range(0, 10):
    lab = label(T.reshape(-1)).reshape(-1, 3)
    mixed = (lab[:, 0] != lab[:, 1]) | (lab[:, 1] != lab[:, 2]) | (lab == 3).any(1)
    counts.append(int(mixed.sum()))
    Tm = T[mixed]; a, b, c = Tm[:, 0], Tm[:, 1], Tm[:, 2]; x, y, z = (a + b) / 2, (b + c) / 2, (c + a) / 2
    T = np.concatenate([np.c_[a, x, z], np.c_[x, b, y], np.c_[z, y, c], np.c_[x, y, z]])
out["newton_mixed_counts"] = counts
lv = np.arange(len(counts)); sl = np.polyfit(lv[4:], np.log2(counts[4:]), 1)[0]
out["newton_boundary_dimension_fit_depth4to9"] = round(float(sl), 3)
out["newton_local_slopes"] = [round(math.log2(counts[i + 1] / counts[i]), 3) for i in range(len(counts) - 1)]
print(json.dumps(out, indent=1, default=str))
