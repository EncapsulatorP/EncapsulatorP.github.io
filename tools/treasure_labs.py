"""Explicit activity destinations. Link to the actual experiment, including outside the hub."""
from html import escape
from math import cos, sin, tau

# Name, URL from Treasures (a bare slug means interactive/<slug>.html), search terms, related rows.
GROUPS = {
    "Collatz and branching": [
        ("Where the dagger breaks", "dagger-and-exits", "Goldbach half-gap 93 Collatz escape", "dagger-and-exits"),
        ("Mersenne flights and shadows", "mersenne-shadows", "Collatz Lyapunov Grassmannian Moonshine", "mersenne-shadows"),
        ("Can the three exits be replaced?", "exit-wall", "Collatz recursion 21 85 341 1365 5461 disjoint Brun", "exit-wall"),
        ("The two towers of a flight", "flight-towers", "inverse sign flipping powers odd Collatz flight", "flight-towers"),
        ("Cross-spectra · Flight & Field", "cross-spectra", "Collatz Fourier durations Mertens Möbius partitions base 11", "cross-spectra"),
        ("Wall 17 · The hidden eight", "wall-17", "3n−1 7n+1 phase shift interval diagonal colouring coloring graph", "wall-17"),
        ("Doubling · 9 and 18", "../proofs/lag-13/Lag-13.html#doubling", "lag depth 24/25 LagDepthLaw Lag13Doubling", "lag-depth"),
        ("Spinning top · Lag 13", "../proofs/lag-13/Lag-13.html", "1016 rim freeze two legs 2 leg lag13 top13", "lag-13 two-leg"),
        ("Collatz in two norms", "../atlas/collatz-mahler.html", "dyadic degree sixth bit", "collatz-mahler"),
        ("Shared flight in 3D", "zeta-collatz-flight-3d", "Klein bottle Collatz flights", "atlas-zeta-collatz-abc-md-the-never-stopping-flight-3d-lab"),
        ("Zeta folds and abc quality", "zeta-collatz-abc-lab", "Collatz", "atlas-zeta-collatz-abc-md-exact-odd-transition-quality-decomposition"),
        ("Riemann hypersphere", "riemann-hypersphere", "orbit spinning top", "interactive-riemann-hypersphere-deductions-html delay-geometry"),
        ("Repunit towers", "riemann-optative", "quarter witness ternary", "kernel-bridge interactive-riemann-hypersphere-deductions-html-g"),
        ("Carry drift", "carry-drift", "digits p-adic primes", "factorial-valuations"),
        ("Zeta branching", "zeta-branching", "inverse sheets pairing", "zeta-pairing atlas-zeta-branch-pairing-md-a-real-complex-cantor-subsystem-local-existence-argument"),
        ("Bifurcation boundary atlas", "zeta-boundary-atlas", "cusp", "local-cusp"),
        ("3D branch continuation", "zeta-complementary-escape", "zeta time sweep", ""),
        ("Natural folding", "zeta-natural-folding", "critical exponent zeta", "global-cusp atlas-zeta-natural-folding-html"),
        ("Zeta and logistic branches", "zeta-logistic-branch-lab", "bifurcations cusp", "interactive-zeta-logistic-branch-lab-html"),
    ],
    "Geometry and dynamics": [
        ("Water-Bear Ring Pirate", "../proofs/water-bear-ring/Water-Bear-Ring-Pirate.html", "WaterBearRingPirate stable logistic digit 92", "water-bear-ring"),
        ("Wansun", "wansun", "Sun Wan sunwan parity triangle solar fold", "wansun"),
        ("Logistic strips", "logistic-mobius.html#q3", "polygon map Möbius band", "interactive-logistic-mobius-html-q3"),
        ("Logistic swallows", "logistic", "Navier Stokes water fluid folds", "interactive-logistic-html"),
        ("Period-three window", "logistic-period-three", "logistic", ""),
        ("Tessellated trade routes", "trade-routes", "Hilbert Morton Hopf suns tessellation", "interactive-riemann-hypersphere-deductions-html-j interactive-riemann-hypersphere-deductions-html-hopf-suns"),
        ("Thirty-six officers", "thirty-six-officers", "sixth powers 36", "interactive-riemann-hypersphere-deductions-html-k"),
        ("Lattice and Hopf detector", "rg-lattice-hopf", "coarse graining", "form-b2 interactive-prime-forms-deductions-html-f1"),
        ("Hopf onion", "../hopf-onion/", "brain", ""),
        ("Hopf onion · classic", "../hopf-onion/classic.html", "bakery", ""),
        ("The Banquet after Conquest", "banquet-after-conquest", "dinner sphere Collatz 511", ""),
        ("Five cells and 24 points", "../atlas/grassmannian-15/", "Golay Rule 150 Recamán rank", "atlas-grassmannian-html-two-rules atlas-grassmannian-html-recaman"),
        ("Inverse flight planes", "../atlas/grassmannian.html#flight-lab", "Grassmannian", "inverse-flights grassmannian-shear-invariance"),
        ("Finite field automata", "../atlas/grassmannian.html#ff-lab", "five cells rules", "finite-fields"),
        ("Newton basins", "../atlas/grassmannian.html#newton-lab", "Grassmannian", ""),
        ("Complex tetration", "complex-tetration", "power towers", ""),
    ],
    "Primes, proofs and quests": [
        ("Zetheon in the sky", "../proofs/zetheon-sky/Zetheon-Sky.html#sampler", "ZetheonSky lane 121 cutoff 751 helicopter", "zetheon-sky"),
        ("Goldbach mirror", "goldbach", "prime pairs", "prime-polynomial prime-pair-coordinates goldbach-power-two-spine"),
        ("Goldbach involution", "goldbach-involution", "reflection energy", "interactive-goldbach-involution-html"),
        ("Goldbach involutions", "goldbach-involutions", "prime symmetry", ""),
        ("Twin primes on a torus", "twin-torus", "210 wheel", "interactive-twin-torus-html"),
        ("Zetheon · four gates", "../proofs/four-gate/", "4/n prime kinship", "four-gate"),
        ("Prime phases near Khinchin", "../treasure-hunt/proof-of-annoyance/", "proof of annoyance polarity", "prime-phases treasure-hunt-proof-of-annoyance-harmonics"),
        ("Proof chambers", "proof-chambers", "Catalan alternating towers twins", "beta-catalan-disk alternating-tower-convergence tower-envelope twin-mobius"),
        ("Proof board", "../treasure-hunt/", "logistic quarter-turn", "logistic-quarter-turn logistic-collapse-vanishing"),
        ("Pirate Water Bear", "../treasure-hunt/water-bear/", "tardigrade waterbear", "treasure-hunt-water-bear-proof treasure-hunt-water-bear-cycles"),
        ("Flying cubic", "../treasure-hunt/quest/", "quest", ""),
        ("Swallow duels", "../treasure-hunt/swallow-duels/", "quest", ""),
    ],
    "Earlier exhibits": [
        ("Recamán gaps", "../recaman/", "archive", "recaman-jumps"),
        ("Recamán coordinates", "recaman", "archive", ""),
        ("Recamán obstructions", "recaman-obstructions", "archive", ""),
        ("Recamán ghost limbs", "recaman-ghost-limbs", "archive rejected steps", "interactive-recaman-ghost-limbs-html"),
        ("Phase slip", "phase-slip", "archive lifted helix", ""),
        ("Poincaré return map", "poincare", "archive cobweb", ""),
        ("Threshold branching", "threshold", "archive", ""),
        ("Bitemporal torus", "torus", "archive", ""),
    ],
}


def destination(target):
    if target.startswith("../"):
        return target
    return "../interactive/" + (target if ".html" in target else target + ".html")


def engraving(n):
    """Three small line drawings for the direct links."""
    if n == 0:
        curves = "".join(f'<ellipse rx="23" ry="8" transform="rotate({i * 15})"/>' for i in range(12))
    elif n == 1:
        curves = "".join(f'<ellipse rx="23" ry="{3+i}" transform="rotate({i * 8})"/>' for i in range(12))
    else:
        points = [(22*sin(i*tau/11), 22*cos(i*tau/11)) for i in range(11)]
        curves = '<polygon points="' + " ".join("%.2f,%.2f" % points[(4*i)%11] for i in range(11)) + '"/>'
    return f'<svg viewBox="-25 -25 50 50" fill="none" stroke="currentColor" stroke-width=".85" aria-hidden="true">{curves}</svg>'


def labs(root, entries):
    groups, urls, links = [], set(), {}
    for heading, rows in GROUPS.items():
        items = []
        for name, target, keywords, subjects in rows:
            href = destination(target)
            if href in urls or not (root / "treasures" / href.split("#")[0]).exists():
                raise ValueError("Duplicate or missing lab " + href)
            urls.add(href)
            for key in subjects.split():
                if key in links:
                    raise ValueError("Multiple primary labs for " + key)
                links[key] = (href, name)
            items.append(f'<li data-alias="{escape(keywords)}"><a href="{escape(href)}">{escape(name)}</a></li>')
        groups.append(f'<section><h3>{heading}</h3><ul>{"".join(items)}</ul></section>')
    unplaced = links.keys() - {e.key for e in entries}
    if unplaced:
        raise ValueError(f"Unknown topic keys {unplaced}")
    featured = []
    for i, (key, label) in enumerate([("lag-13", "Compare the seeds"), ("wansun", "Fold the triangle"),
                                      ("interactive-logistic-mobius-html-q3", "Change the polygon")]):
        url, name = links[key]
        featured.append(f'<a href="{url}">{engraving(i)}<span><strong>{name}</strong>{label}</span></a>')
    shelf = f"""
<section class="tr-labs" id="labs" aria-label="Interactive experiments">
  <div class="tr-featured">{"".join(featured)}</div>
  <details id="interactives">
    <summary>Browse all {len(urls)} interactives</summary>
    <div class="tr-catalog">
      <label hidden>Find an experiment <input type="search" id="lab-query" autocomplete="off" placeholder="Try Wansun or Klein bottle"></label>
      <span id="lab-count" role="status"></span>
      <div class="lab-groups">{"".join(groups)}</div>
    </div>
  </details>
</section>"""
    return shelf, links
