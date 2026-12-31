"""Section-level reading paths outside the proof library and exact Atlas cards.

Group neighbouring deductions that share a question and a destination. Keep
numerical observations out of the claims. Priorities reflect reading order,
independently of evidence type. Paths are relative to /treasures/.
"""
from pathlib import Path


def supplement(root):
    """Return editorial records and fail at build time on a stale local target."""
    prime = "../interactive/prime-forms-deductions.html"
    sphere = "../interactive/riemann-hypersphere-deductions.html"
    plane = "../atlas/grassmannian.html"
    bear = "../treasure-hunt/water-bear/"
    flight = "../atlas/zeta-collatz-abc.md"
    # The site builder renders .md links through tools.link_markdown.rewrite.
    rows = [
        # Geometry and dynamics. The quest separates the picture from the dynamics.
        (1, "proof", bear + "#proof", "Can a rectangle grow eight legs?",
         "An invertible change of coordinates creates four pairs of legs while the fixed point keeps its multiplier ¾."),
        (2, "proof", bear + "#cycles", "Two cycles with the same multiplier",
         "The Collatz lift and z² − 13/16 share a period-two multiplier of ¾. Their return maps agree in local coordinates only."),
        (1, "proof", "../interactive/logistic-mobius.html#q3", "Why a polygon appears on the Möbius strip",
         "A polynomial fixing zero with nonzero slope and q-fold rotation symmetry has first possible nonlinear term of degree q + 1."),
        (2, "exact", "../interactive/logistic.html", "A swallow writes a Collatz cycle",
         "A repeating fold word specifies a rational shortcut cycle. The starting value can be negative or fractional."),
        (2, "proof", prime + "#f1", "How a detector hides a circle",
         "Solve the Hopf radius equation. A positive-radius cycle looks like a circle, a line segment or a single point depending on what is measured."),
        (3, "exact", prime + "#d3", "Rescale the mirror knot",
         "For e > 0, scaling by √e turns the cubic rξ − eξ³ into the same rule with coefficient one."),
        (2, "proof", prime + "#e7", "Swap two bases at the tower threshold",
         "For a repeating pair of prime bases, reversing their order exchanges the tangency variables and preserves the critical gain."),

        # Arithmetic. These identities do not settle the corresponding conjectures.
        (1, "exact", "../interactive/goldbach-involution.html", "Fold the primes and count the matches",
         "The difference between the two reflection energies counts ordered Goldbach pairs for the selected even total."),
        (2, "exact", "../interactive/twin-torus.html", "Fifteen seats for twin primes",
         "Twin primes above seven have 15 possible starting residues modulo 210. Lifting the wheel to 420 and 840 gives 30 and 60."),
        (2, "exact", "../treasure-hunt/proof-of-annoyance/#harmonics", "Why 511 harmonics can miss a link",
         "For an irrational rotation and its shift by 1/1024, the prime Fourier law gives zero cosine correlation through harmonic 511 and −1 at 512."),
        (3, "proof", prime + "#a3", "A product hidden in the digits",
         "For digits 2 through 9 the uncapped heights add up to the number of prime factors of the digit product, counted with multiplicity."),
        (3, "proof", prime + "#a4", "How long does a decimal repeat?",
         "Remove powers of 2 and 5 from a reduced denominator. The order of 10 modulo the remaining factor gives the period unless the decimal ends."),
        (2, "proof", prime + "#a6", "A seven-step orbit from 1/127",
         "Angle doubling becomes the logistic rule at 4 under the sine-squared projection. Starting at sin²(π/127) gives a cycle of length seven."),
        (3, "proof", prime + "#c3", "When Recamán repeats are forbidden",
         "Two modified landing rules always choose a fresh value. A third permits at most two visits. These are variants of the original sequence."),
        (2, "exact", "../interactive/recaman-ghost-limbs.html", "Where a rejected step would land",
         "The accepted and rejected endpoints of a blocked Recamán subtraction lie at opposite ends of a diameter of length 2n."),

        # Results scattered through the hypersphere deductions and its companion labs.
        (2, "proof", sphere, "A walk with a memory bit",
         "In the coupled Collatz and Recamán walk, position and distance travelled have the same parity. The visit bit settles which way to go."),
        (3, "proof", sphere + "#g", "Which bases admit a repunit landing?",
         "The equation 3n + 1 = (bᵏ − 1)/(b − 1) has a positive integer solution for some k ≥ 2 in every integer base b ≥ 2."),
        (2, "proof", sphere + "#h", "Count odd steps to read the slope",
         "On a fixed Collatz shortcut word with j odd steps in t updates, the affine slope is 3ʲ/2ᵗ. This gives the finite-time exponent."),
        (3, "proof", sphere + "#i", "The spiral and the Burgers vortex",
         "Each halving gives a fixed drop in transformed height. A separate substitution verifies the steady vortex profile. The visual pairing is a choice."),
        (1, "proof", sphere + "#j", "Can the ship return along a seam?",
         "Of eight orientations of the Hilbert route, all eight close on the torus, four on the Klein bottle and none on the Möbius band under these seams."),
        (2, "proof", sphere + "#hopf-suns", "The cheapest stretch for a Morton route",
         "With horizontal and vertical costs A and B, the best area-preserving axis stretch balances the two costs and reduces the total to 2√(AB)."),
        (3, "proof", sphere + "#k", "Thirty-six officers and three unitary checks",
         "Cyclotomic arithmetic verifies the matrix and its two rearrangements. A separate modular argument gives necessary conditions for six sixth powers."),

        # Finite geometry. Link to visible sections, not hidden tabs of the lab.
        (1, "proof", plane + "#two-rules", "Five cells, 24 points and a Golay code",
         "Shift Rule 150 by one cell. The 15 nonzero even-parity patterns form a single orbit, and the induced permutation preserves all 4,096 codewords."),
        (3, "exact", plane + "#foundations", "Six signed areas describe a plane",
         "The six Plücker coordinates of a two-plane in four dimensions satisfy one quadratic relation and scale together under a basis change."),
        (2, "exact", plane + "#recaman", "When the Recamán rank catches up",
         "A wider sample separates all 8,191 binary directions through depth 12. The certificate covers those depths only."),

        # Written arguments with numerical illustrations or narrower Lean companions.
        (1, "proof", "../atlas/zeta-natural-folding.html", "A region where real zeta folds cannot occur",
         "The written bound rules out folds for α ≥ 0.434 in the default real kernel on s > 1. The sharper threshold uses interval bounds."),
        (2, "proof", "../atlas/zeta-branch-pairing.md#a-real-complex-cantor-subsystem-local-existence-argument",
         "Two inverse branches encode a binary shift",
         "Under the stated local hypotheses, sufficiently high branch indices give disjoint contractions on a disk. The resulting Cantor set is local."),
        (2, "exact", "../interactive/zeta-logistic-branch-lab.html", "A logistic orbit in zeta coordinates",
         "An invertible real coordinate transports the logistic two-cycle and preserves its multiplier in the interior. The change of coordinate is chosen."),
        (2, "proof", flight + "#exact-odd-transition-quality-decomposition", "An integer test for abc quality",
         "Splitting 3n + 1 into a power of two and an odd part gives an exact comparison for quality above one at an odd Collatz step."),
        (2, "proof", flight + "#the-never-stopping-flight-3d-lab", "Long Collatz flights from a Beatty word",
         "For any finite block count, a positive representative stays above its start for that many blocks. The infinite word is a 2-adic construction."),
        (3, "proof", flight + "#cubic-family-folds-versus-cusps", "A double root or a triple root?",
         "Eliminating the repeated root gives the exact boundary for an auxiliary cubic. Its cusps need not occur at zeta zeros."),
    ]
    entries = []
    for priority, kind, href, title, summary in rows:
        page, _, anchor = href.partition("#")
        path = Path(root) / "treasures" / page
        if path.is_dir():
            path /= "index.html"
        if not path.is_file():
            raise ValueError(f"Missing treasure source: {href}")
        if anchor and path.suffix == ".html" and f'id="{anchor}"' not in path.read_text(encoding="utf-8"):
            raise ValueError(f"Missing treasure section: {href}")
        entries.append(dict(title=title, href=href, summary=summary, kind=kind, priority=priority))
    return entries
