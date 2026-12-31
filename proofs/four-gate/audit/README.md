# Four-gate audit

The question is whether every denominator missing all four restricted searches has exactly one contribution to the proposed Dirichlet series, and whether every hit has zero contributions. No decimal comparison of zeta values is needed.

## Replay

Use Python 3.10 or newer, standard library only. The scripts share no code with the original zeta project.

```sh
python closure.py --verify
python crosscheck.py
```

The first command checks the saved sparse transition certificate, including every absent edge. Running it without the flag regenerates the certificate. The second rechecks that certificate, compares series coefficients, runs a separate denominator search and writes audit.json. The numerical bounds affect the last two checks only.

## Why a finite check covers arbitrarily long products

For each multiplier m from 1 through 4 put A = 4m−1 and B = mn. A positive solution of 4/n = 1/(mn) + 1/b + 1/c yields the two positive integers d = Ab−B and e = Ac−B with de = B². Conversely, if de = B² and d and e both equal −B modulo A, the inverse formulas b = (d+B)/A and c = (e+B)/A supply a solution. This uses the original denominator even when A and B share a factor.

At n = 1, store B modulo A and the set of all ordered pairs (d,e) modulo A that come from the positive factorizations of m². Appending a prime p to n multiplies B by p. Update each pair by allowing three branches.

| Exponent of the new p in the first factor | First factor | Second factor |
|---|---:|---:|
| 0 | d | p²e |
| 1 | pd | pe |
| 2 | p²d | e |

These branches are exhaustive even when p already divides B. In any factorization of p²B², at least two copies of p occur in total. Remove both from one side when possible, or one from each side. The result is a factorization of B². Reducing this update modulo A therefore loses no hit information. A hit stays a hit by the middle branch, so hit states can be merged into a single absorbing state.

All four updates depend only on p modulo lcm(3,7,11,15) = 1,155. The audit uses every residue as a formal letter, including nonunits. The arithmetic interpretation only needs words of actual primes. All 42 letters allowed from the start have a prime representative checked by trial division.

## The independent prediction

For primes whose residue modulo 105 belongs to {1,4,16,46,64,79}, the residue modulo 11 determines the letter.

| Letter | Residue modulo 11 |
|---|---|
| J | 1 |
| R | 3, 4, 5, 9 |
| T | 2, 6 |

All other letters force a hit. Write H for the union of J and R. The possible surviving words are as follows.

| State | Description | Append J | Append R | Append T |
|---|---|---|---|---|
| J* | Only J, including the empty word | J* | R+ | T1 |
| R+ | Only H, with at least one R | R+ | R+ | hit |
| T1 | One T, all others J | T1 | hit | T2 |
| T2 | Two T, all others J | T2 | hit | hit |

The root and every transition of the raw arithmetic machine match these labels. The certificate has 66 reachable live rows, partitioned as 6, 30, 12 and 18 in the displayed order. Of 76,230 checked transitions, 1,476 remain live and 74,754 force a hit. Induction on the length of the prime factorization now gives the classification for every positive n. This is a finite computational proof with the arithmetic reduction supplied above. Its trust boundary includes Python and the verifier.

## Coefficients and deliberate failures

Let E(X) be the Euler product over primes in X and P(X,s) the corresponding sum of inverse s-th powers. J* and R+ give E(H) together. T1 contributes E(J)P(T,s). T2 contributes E(J) times (P(T,s)² + P(T,2s))/2. The second term inside the parentheses restores the diagonal. The series converge absolutely for Re(s) > 1 by comparison with the unrestricted Riemann series and products of absolutely convergent sums.

The coefficient check separately builds each Euler product and performs integer Dirichlet convolution after doubling both sides. It uses separate congruences modulo 3, 5 and 7 instead of the combined wheel. The two sides agree for every n from 1 to 1,000,000. Exactly 7,010 denominators in that range miss all four after n = 1 is excluded.

| Mutation | First broken coefficient | Correct value | Mutant value |
|---|---:|---:|---:|
| Ignore T | 79 | 1 | 0 |
| Omit the diagonal | 6,241 | 1 | 1/2 |
| Ban two equal T factors | 6,241 | 1 | 0 |
| Allow at most one T factor | 6,241 | 1 | 0 |
| Pair T with arbitrary H factors | 29,941 | 0 | 1 |
| Use a single Euler product over H and T | 29,941 | 0 | 1 |
| Allow arbitrarily many T factors beside J | 493,039 | 0 | 1 |

A separate attempt to decide from the residue of n alone also fails. The numbers 331 and 2,641 both reduce to 331 modulo 1,155. The former misses all four while the latter hits at m = 2 with b = 760 and c = 105,640.

For the independent direct check, order b ≤ c. Then B/A < b ≤ 2B/A. For each such b, test integrality of c = Bb/(Ab−B), and verify the original equation by clearing positive denominators. This checked every m for n = 1 through 8,192 plus 16 larger stress cases. The resulting joint miss indicator agreed in every case. Null entries in audit.json indicate that the entire b interval was exhausted without a witness.

The conclusion concerns exactly these four fixed first denominators. It imposes no restriction on witnesses with other first denominators.
