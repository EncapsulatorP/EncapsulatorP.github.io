# Two rules, one eta product

EncapsulatorP · Grassmannian research prototype · 24 December 2026

Open Grassmannian-15.html in a browser. All five views and all numerical data work offline. The Proofs view contains the derivations, the exact generator matrix, scope and primary references. Print mode displays every section.

## Findings

- A spatial shift after periodic five-cell Rule 150, restricted to even-parity words, acts transitively on the 15 nonzero states. Adding the two orbit sets gives 24 points. An explicit equivariant gluing produces a binary extended Golay code. Shifted five-cell Rule 90 is a different Mathieu class with the same cycle shape. Four-cell Rule 90 still squares to zero.
- The 137 flight hits three binary planes under the valuation statistic defined here. The density for m = 6t + 5 is 277006591/5126940000 by local counting. The construction reduces primitive integer bivectors, without assigning a reduction to a real logarithm.
- The eta product is the known level-15 weight-two newform. The symmetric-algebra trace and the first Fourier–Jacobi coefficient are different series. Wang and Williams supply the theorem identifying the corresponding meromorphic Borcherds product and the additional Jacobi inputs.
- The original 256-row Recamán defect disappears. All 8191 dyadic directions through depth 12 are independent. The last dependence at depths 11 and 12 is a pair of subsequences agreeing on 25489 rows. No claim is made beyond depth 12.

## Reproduction

All Python computations use only the standard library. Tests here used Python 3.12.16. Run in the extracted directory, without disabling Python assertions. The full rank calculation uses about 134 million decisions and may need over 1 GB of available memory. The independent deep check has a smaller footprint. Node.js 22 or newer runs the optional controlled DOM and independent JavaScript checks.

```sh
python3 golay.py
python3 modular.py
python3 flights.py
python3 recaman.py --full
python3 controls.py
python3 verify.py --full
python3 assemble.py
node check_viewer.cjs
```

The JSON outputs and assembled HTML are included. The small rank smoke test is available as python3 recaman.py and writes a separate ranks-small.json. The controls have a fixed pseudorandom seed of 137 and use 500 trials per null. They are conditional on exactly 525 slips in the 32768-step prefix. The rotation model preserves cyclic clustering within each transition block without enforcing a fixed temporal alignment.

## Index conventions

- Five binary cells are indexed 0 through 4. The first four cells, least significant bit first, specify each state mask. The fifth is their parity. Octad coordinates are 16–23. In golay.json the eight-label split indices are local 0–7, so add 16 to obtain the displayed labels. The plane indices in pencil and plane_orbits are zero-based.
- The six primal Plücker bits are ordered 01, 02, 03, 12, 13, 23. The indicator polynomial represents the dual coefficients. The same ordering convention is used for its monomials.
- The eta array starts at q to the first power. The symmetric_trace array starts at grade zero. The first_fourier_jacobi array starts at q to the first power, with signed integer keys for powers of y.
- For the rank table, a pair (i,r) represents t mapped to b(1 + 2^i t + r). The first Recamán step is numbered 1. For each depth the final_relation list records a binary sum which vanishes just before first_full_width and fails in the final row.
- The 100000-seed comparison is deterministic enumeration. The browser independently factors all four integers when a seed changes. The Python enumeration uses only the three possible shared primes and proves that a singleton contribution is always present.

No result in this package is presented as a claim of priority, a full Siegel modular computation, or a moonshine theorem for Recamán or Collatz. The live site was not changed.
