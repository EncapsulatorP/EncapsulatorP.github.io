"""Curated questions, boundaries and companion projects. Paths are site-relative."""

# Each route has a question, a way in, an argument, a limit, and a source.
TRAILS = {
    "collatz": (
        "Collatz & carries", "Why does the sixth bit break the tie?",
        "After three steps, all three rules need degree 24 for five bits. Ask for six bits and one rule needs degree 28.",
        ("atlas/entries/binary-repunit-flight.html", "Follow 31 through its first five odd steps"),
        ("atlas/collatz-mahler.html", "Compare the minimum degrees for 3n ± 1 and 5n + 1"),
        ("atlas/dyadic-classification.html", "See why a fixed depth leaves eventual stopping open"),
        ("atlas/CollatzMahler.lean", "Lean source"),
    ),
    "towers": (
        "Power towers", "Can two different bases give the same height?",
        "Bases near 1.1132 and 24.3391 both give an upper phase near 1.1. Increase the target until the two solutions meet.",
        ("atlas/entries/alternating-tower-convergence.html", "Meet the two alternating phases"),
        ("atlas/entries/tower-envelope.html", "Find the sharp ceiling at about 1.3211"),
        ("atlas/traps/tower-two-bases-at-ceiling.html", "Check what happens right at the maximum"),
        ("atlas/reproduce.py", "Reproduce the numbers"),
    ),
    "primes": (
        "Primes & Zetheon", "Can two misses make a hit?",
        "Try two primes separately, then multiply them. In the four-gate test the first denominator must be n, 2n, 3n or 4n.",
        ("atlas/entries/egyptian-factor-gate.html", "Turn a sum of fractions into a divisor test"),
        ("proofs/four-gate/", "Run the pair calculator and inspect the checked series"),
        ("atlas/entries/prime-sectors.html", "Separate this result from Zetheon’s wider programme"),
        ("proofs/four-gate/FourGateZeta.lean", "Lean source"),
    ),
    "zeta": (
        "Zeta & spectra", "Do the water bear’s legs survive a change of coordinates?",
        "A different chart can erase the legs. A cycle multiplier gives a more reliable comparison under a local analytic change of coordinates.",
        ("interactive/zeta-branching.html", "Move the cut in the branching experiment"),
        ("treasure-hunt/water-bear/#proof", "See the counterexample with a rectangle"),
        ("treasure-hunt/water-bear/#cycles", "Compare the cycles that survive the test"),
        ("treasure-hunt/water-bear/check_cycles.py", "Cycle checks"),
    ),
    "logistic": (
        "Logistic maps", "Does a quarter-turn bring every point back?",
        "At the two-cycle, four turns restore the linear approximation. A nearby point can still drift. The first surviving term is cubic.",
        ("treasure-hunt/quest/", "Try a small displacement in the quest"),
        ("atlas/proofs/logistic-quarter-turn.html", "Follow the derivative through four steps"),
        ("atlas/traps/logistic-global-identity.html", "Try a point outside the cycle"),
        ("atlas/proofs/logistic-quarter-turn.md", "Written argument"),
    ),
    "geometry": (
        "Recamán & geometry", "Is a gap in Recamán’s sequence permanent?",
        "A number can be passed over when a subtraction wins. Even a very long run only tells us what happened up to its last step.",
        ("interactive/recaman-ghost-limbs.html", "Watch the rejected steps"),
        ("atlas/entries/recaman-finite-gaps.html", "Trace the gaps in a finite run"),
        ("atlas/grassmannian.html#recaman", "Compare the pattern with matched controls"),
        ("atlas/grassmannian-recaman-controls.json", "Control data"),
    ),
    "evidence": (
        "Proofs & assumptions", "How long can a dependence stay hidden?",
        "The first 511 harmonics miss a relation that the 512th reveals. The claim about Khinchin’s constant needs additional hypotheses.",
        ("treasures/#prime-phases", "Read the prediction before looking at the scan"),
        ("treasure-hunt/proof-of-annoyance/", "Reproduce the reversal at harmonic 512"),
        ("proofs/#lean-reductions", "Identify which conclusions depend on assumptions"),
        ("proofs/proof-of-annoyance/README.md", "Assumptions and replay"),
    ),
}

# Exact path assignments avoid classifying a page from a word like “proof” in its title.
SUBJECTS = {
    "collatz": """
        atlas/collatz-mahler.html atlas/dyadic-classification.html
        proofs/lag-13/Lag-13.html interactive/riemann-optative.html
        interactive/carry-drift.html interactive/wansun.html interactive/banquet-after-conquest.html
        atlas/proofs/dyadic-remainder.html
    """,
    "towers": """
        atlas/proofs/alternating-towers.html atlas/proofs/mixed-tower-criterion.html
        atlas/traps/tower-two-bases-at-ceiling.html interactive/complex-tetration.html
        interactive/prime-forms-deductions.html
    """,
    "primes": """
        proofs/four-gate/ atlas/proofs/prime-polynomial-counts.html
        interactive/goldbach-involution.html interactive/goldbach-involutions.html
        interactive/goldbach.html interactive/twin-torus.html treasure-hunt/swallow-duels/
    """,
    "zeta": """
        atlas/zeta-natural-folding.html atlas/proofs/schanuel-zeta-family.html
        interactive/zeta-boundary-atlas.html interactive/zeta-branching.html
        interactive/zeta-collatz-abc-lab.html interactive/zeta-collatz-flight-3d.html
        interactive/zeta-complementary-escape.html interactive/zeta-logistic-branch-lab.html
        interactive/zeta-natural-folding.html treasure-hunt/water-bear/
    """,
    "logistic": """
        atlas/logistic-vanishing-terms.html atlas/traps/logistic-global-identity.html
        atlas/proofs/logistic-collapse-vanishing.html atlas/proofs/logistic-quarter-turn.html
        atlas/proofs/fractional-exponential-maps.html interactive/logistic-mobius.html
        interactive/logistic-period-three.html interactive/logistic.html treasure-hunt/quest/
    """,
    "geometry": """
        atlas/grassmannian-15/ atlas/grassmannian.html hopf-onion/ hopf-onion/classic.html
        interactive/rg-lattice-hopf.html interactive/riemann-hypersphere-deductions.html
        interactive/riemann-hypersphere.html interactive/thirty-six-officers.html
        interactive/trade-routes.html atlas/proofs/dimensions-and-fragments.html
    """,
    "evidence": """
        atlas/proofs/palindrome-counting.html atlas/proofs/proof-review.html
        atlas/proof-review-board.html evidence/ proofs/ treasure-hunt/ kernels/ treasures/
        interactive/proof-chambers.html treasure-hunt/proof-of-annoyance/
    """,
    "guides": "atlas/README.html atlas/section.html interactive/ map/ map/reach/ planning/room.html",
}
ENTRIES = {
    "collatz": """abel-orbit-signature binary-repunit-flight collatz-integer-spine determinant-towers
        factorial-valuations forced-collatzscape kesten-regimes padic-drift slot-permutations""",
    "towers": """alternating-tower-convergence brun-comparison critical-tower logarithmic-transport
        omega-stability prime-layer-waves theta-towers totient-mobius-towers tower-envelope
        tower-hadamard representation-study""",
    "primes": """composite-vanishing egyptian-factor-gate fermat-paths goldbach-power-two-spine
        prime-pair-coordinates prime-polarity prime-polynomial prime-sectors twin-mobius wheel-210""",
    "zeta": """beta-catalan-disk cm-grammars euler-resolvent exponential-closure paired-cancellation
        phase-sophomore-dream spectral-comparison xo-sector-algebra zeta-branching zp-even-zeta""",
    "logistic": "logistic-distributions logistic-quarter-turn",
    "geometry": "delay-geometry grassmannian-shear-invariance recaman-finite-gaps",
    "evidence": "rolt-depth validatron",
}

# Public legacy exhibits stay available without changing their noindex directives.
ARCHIVE = """interactive/phase-slip.html interactive/poincare.html interactive/recaman-ghost-limbs.html
    interactive/recaman-obstructions.html interactive/recaman.html interactive/threshold.html
    interactive/torus.html recaman/""".split()

# Prefer a cited entry's actual source. These five projects are topical neighbours only.
COMPANIONS = {
    "Catalan_ruelle_mayer": "beta-catalan-disk",
    "NT_goldbachy_disastrous_cake": "spectral-comparison",
    "collatz_quasi_particle_by_forced_tetration": "forced-collatzscape",
    "goldbach_busy_collatz": "prime-pair-coordinates",
    "prime-tower-diagnostics": "factorial-valuations",
}
