# Four gates, prime pairs and towers

Start with **Four-Gate-Audit.pdf** for the three-page derivation. Open **Prime-Kinship.html** in a browser to run an offline calculator. **FourGateZeta.lean** contains the full formal proof in one file. The only Lean imports are mathlib modules.

This is a standalone follow-up to Zeta Trio and the [EncapsulatorP search code](https://github.com/EncapsulatorP/Erdos-Straus-Schinzel/blob/824dc83201b2bf82a621952eaef517fc3a655a69/remainder_compression_ml.py). No external checkout of the original project is needed.

## Claim

A positive integer n is a miss when there is no solution in positive integers b and c to

$$
4/n = 1/(mn) + 1/b + 1/c
$$

for any of m = 1, 2, 3, 4. Only the first denominator is prescribed. The last two can coincide. A hit is the existence of at least one solution. Other first denominators are outside the claim. All series include the constant term when 1 belongs to the set, so the miss series starts at 1. The unrestricted Erdős–Straus problem is left open.

Keep primes with residues 1, 4, 16, 46, 64 or 79 modulo 105. Among these, residue 1 modulo 11 gives J, residues 3, 4, 5 and 9 give R, and residues 2 and 6 give T. Every remaining prime is D. Write H for the union of J and R. A miss has only H factors, or one or two T factors with multiplicity together with only J factors. For a prime set A let E be its Euler product and P its prime zeta sum. For every complex s with real part above one,

$$
S(s)=E_H(s)+E_J(s)\left[P_T(s)+\frac{P_T(s)^2+P_T(2s)}2\right].
$$

The series of successful products of two individually missing primes equals the product of the R and T prime zeta sums. See [the arithmetic audit](audit/README.md) for the transition rules, scope and counterexamples.

## What the Lean file proves

| Entry point in namespace Four | Conclusion |
|---|---|
| original, four_gate_iff | Rational equations with positive last denominators, arithmetic reduction, and factor classification |
| four_gate_prime_zeta | Full infinite Dirichlet series and Euler products on the stated half-plane |
| pair_hit, benefit_gate, benefit_series | Precisely one R and one T give a joint hit, at m = 3 alone, with the corresponding series |
| sharp_gap, attained | Two distinct prime misses are at least 12 apart, with equality at 739 and 751 |
| same_type, two_probes | Surviving primes are interchangeable under all positive multipliers exactly when the tests with 79 and 379 agree |
| prime_power, mixed_power, all_powers, all_towers | The power and tower rules, including arbitrary positive tower bases |
| context_test, exact_kind, all_five | Equality under every positive multiplier is characterized by five classes |
| cube_stable, four_tests, exact_seven, all_seven | Equality under every nested expression formed with positive constants, multiplication and exponentiation is characterized by seven realized classes |

The new freedom to use a number as an exponent splits 1 from the other pure J products, and 2 from the other hits. The four tests are x, 79x, 379x and 79^x. The proof permits the same variable any number of times. It covers finite expressions, without a depth bound. Neither addition nor zero is an allowed input to the expression theorem. The verdict is always the combined four-gate miss predicate. The equivalence does not assert equality of witness counts or of individual gate patterns.

## Reproduce

With elan, Git and Python 3.10 or newer, run from this directory. The first setup fetches Lean 4.19.0, mathlib v4.19.0 and dependencies. The Lake configuration pins the mathlib commit. A preconfigured environment with the matching mathlib build on LEAN_PATH can run the final command as python3 check.py directly. That is the route used for the included proof log.

~~~sh
lake update
lake exe cache get
lake env python3 check.py
~~~

The script runs Lean on the source with --trust=0 and -DwarningAsError=true. It checks all 28 requested dependency reports for unexpected axioms. The saved stdout and machine-readable record are lean-replay.log and lean-replay.json. The source contains no proof admissions, native decision procedure, custom axioms or foreign code. The only reported axioms are propext, Classical.choice and Quot.sound. Neither the numerical data nor the JavaScript is an input to Lean.

The arithmetic and census checks use only the Python standard library. Run without Python optimization so that assertions remain enabled. The second through fourth commands regenerate their respective reports.

~~~sh
python3 audit/closure.py --verify
python3 audit/crosscheck.py
python3 audit/towercheck.py
python3 classify.py
~~~

| Evidence | What was checked |
|---|---|
| audit/closure.json | 66 reachable live residue states and 76,230 transitions, including nonunits |
| audit/audit.json | One million coefficients, seven deliberately altered formulas and 32,832 direct equation checks |
| audit/towercheck.json | An independent multiplication table on 69 arithmetic states, power orbits, both 7 by 7 tables and 21 distinct profile comparisons |
| primes.csv, classification.json | All 78,498 primes through one million, with 235,494 direct product probes and no mismatches |

The CSV flags use 1 for a miss. A prime power age is the first positive exponent with a hit. Tower age is the first hit height, with height 1 equal to the base. The pair count cutoff applies to both primes separately. The computation counts unordered pairs of different primes using the class sizes. It does not enumerate all possible pairs. For the 315 friendly pairs at gap 12, all four gates were also tested directly.

Optional browser checks need Python Playwright and Chromium. Supply a compatible local executable via CHROMIUM or use Playwright's installation. The HTML itself requires neither Python nor a server. The optional PDF rebuild needs Tectonic.

~~~sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 browser_check.py
tectonic Four-Gate-Audit.tex
~~~

The pair controls accept primes from 2 to 1,000,000. Open Powers & towers and try (x*331)^(x^79). The calculator parses products, powers and parentheses with a fixed grammar. It uses the seven classes to avoid evaluating huge numbers. Powers group to the right. Constants are positive integers up to 1,000,000. The UI has a 160-character input limit.

## Literature and scope of novelty

The targeted review looked for fixed-multiplier Egyptian fraction searches, binary exceptional sets, the combined modulus 1155, restricted semiprime zeta sums and finite congruences for products and exponentiation. The exact four-way intersection, the probes 79 and 379 and the resulting five and seven classes were not located together. A literature search cannot establish priority. An appropriate research claim is an explicit calculation and formal verification for this specific predicate. The following work supplies relevant precedents.

- Huang and Vaughan, [On the exceptional set for binary Egyptian fractions](https://arxiv.org/abs/1111.2574), especially sections 2 and 3. The binary reduction, residue groups and exceptional prime factors have substantial prior art.
- Mathar, [Series of reciprocal powers of k-almost primes](https://arxiv.org/abs/0803.0900), remark 4 and equation 15. The repeated-prime correction is the ordinary unordered semiprime identity applied to a restricted prime set.
- Bloom and Elsholtz, [Egyptian Fractions](https://arxiv.org/abs/2210.04496), section 2.2. Dahan, [Sieve dimension and search depth for the Erdős–Straus conjecture](https://arxiv.org/abs/2608.24035), studies different bounded searches for a restricted class of primes.
- Courcelle and Engelfriet, [Graph Structure and Monadic Second-Order Logic](https://www.labri.fr/perso/courcell/Book/TheBook.pdf#page=245), definition 3.65 and proposition 3.66. The general equivalence under all expression contexts is a syntactic congruence.
- [Recognizing Numbers](https://arxiv.org/abs/2502.07314), section 4, covers multiplicative recognition. [Finite models for positive combinatorial and exponential algebra](https://arxiv.org/abs/2411.05101), proposition 3.3, gives a finite algebra involving binary exponentiation for a different purpose.

Only the names twins and cousins denote the usual gap conventions here. The sibling and friendship labels are specific to the four-gate test. In the classical [abundancy sense](https://mathworld.wolfram.com/FriendlyPair.html), distinct primes have different abundancies.
