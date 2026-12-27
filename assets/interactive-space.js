/* One selected exhibit under a topic bar that stays on screen. Local sources only; hidden exhibits pause. */
(function () {
  'use strict';
  const script = document.currentScript;
  const base = new URL('../interactive/', script.src);
  const topics = [
    { id: 'rg-lattice-hopf', number: '1', author: 'Gemini (Neon)', title: 'RG lattice & Hopf detector', glyph: '2ᵏ×2ᵏ · √μ', label: 'Defined coarse-graining · exact normal form', summary: 'Block-average a 32 × 32 digit field layer by layer, then hide or collapse a limit cycle by changing the detector, the floor or the pump.', boundary: 'Layer names are Gemini’s illustrative labels, not a physical renormalization; information lost is a heuristic readout. The Hopf panel is the exact normal form ṙ = μr − r³ with cycle radius √μ.', source: 'c3_2z_living_spec_prime_forms', room: '#cabinet', roomLabel: 'Curious Cabinet · C3.2Z' },
    { id: 'complex-tetration', number: '2', title: 'Complex tetration', glyph: 'c ↑↑ N', label: 'Finite basin · stochastic experiment', summary: 'Explore the Shell–Thron basin image, a white principal power tower and an ensemble with stochastic logarithm-sheet jumps.', boundary: 'The colors record a finite tolerance and escape test. The independently resampled sheets are a chosen stochastic experiment; survival is consistent with convergence; the proof is still open.', source: 'gemini-code-1795274340354', room: '#towers', roomLabel: 'Towers laboratory' },
    { id: 'recaman-obstructions', number: '3', title: 'Recamán · holes & Möbius', glyph: 'aₙ ↔ ∅', label: 'Exact sequence · finite gaps', summary: 'Orbit the original 3D delay view and twisted Möbius mode, with the red unvisited-value markers restored inside the scene.', boundary: 'Red holes mark sampled values not yet visited in a finite prefix, placed by Gemini’s chosen coordinate map. They may hint at a topological obstruction; a theorem is still open.', source: 'gemini-code-1795274358812', room: '#recaman', roomLabel: 'Recamán sequence explorer' },
    { id: 'goldbach-involution', number: '4', title: 'Goldbach involution', glyph: 'E₊ · E₋ · ρ', label: 'Exact finite energies', summary: 'Fold the prime indicator through k ↔ N − k. Watch E+, E− and ρ change, and inspect the contribution of each mirror orbit.', boundary: 'The energies are exact for the displayed even total. The ratio describes that finite prime pattern; Goldbach’s conjecture itself is still open.', source: '9df25cf48edc7ed6', room: '#goldbach', roomLabel: 'Goldbach laboratory' },
    { id: 'poincare', number: '5', title: 'Poincaré map & cobweb', glyph: 'xₙ → F(xₙ)', label: 'Defined return-map toy', summary: 'Step vertically to the map, then horizontally to y = x. The cobweb and orbit chart expose every update of Gemini’s threshold recurrence.', boundary: '“Poincaré” preserves the supplied exhibit’s name. This specified toy is not a return map derived from a physical flow. The original capped replay is labeled separately.', source: '3fd6497132606067', room: '#collatz', roomLabel: 'Collatz laboratory' },
    { id: 'torus', number: '6', title: 'Bitemporal torus', glyph: 'u ↻ v', label: 'Conceptual animation', summary: 'See four colored passes superimposed on the rotating reference mesh. Catch the next reset to inspect its marked endpoints and jump.', boundary: 'The retained paths show successive passes of one prescribed trajectory. The reset counter and arbitrary units are chosen rules, not a physical superposition or monodromy result.', source: '2a608082e24c9bed', room: '#paper-table', roomLabel: 'Shape workbench' },
    { id: 'goldbach', number: '7', title: 'Goldbach mirror', glyph: 'p ↔ q', label: 'Exact rule · finite search', summary: 'Scan equal distances from a center. A prime on each side makes a Goldbach pair.', boundary: 'The displayed range is finite. Finding pairs here is consistent with Goldbach’s conjecture; the full proof is still open.', source: '2424efeacfe55a9b', room: '#goldbach', roomLabel: 'Goldbach laboratory' },
    { id: 'logistic', number: '8', author: 'Neon · Claude', title: 'Logistic swallows', glyph: 'x ↦ r·x(1−x)', label: 'Exact map · computed fluid', summary: 'One flock, four acts: logistic orbits fly a Möbius band, the band unfolds into a donut, the folds spell Collatz cycles, and the wakes become a Navier–Stokes flow that smooths into an ocean.', boundary: 'The map, the x ↔ 1 − x symmetry, the angle-doubling form at r = 4 and the Collatz parity dictionary are exact. The fluid is a 256 × 128 numerical solution of 2D Navier–Stokes; gates, wake strength and grid are chosen. Smoothness for all time is a 2D theorem; the 3D case is open.', source: '33995aba88b532ea', room: '#atlas?entry=logistic-quarter-turn', roomLabel: 'Logistic identity in the Atlas' },
    { id: 'zeta-branching', number: '9', author: 'Zolton · Claude', title: 'Zeta branching', glyph: 'z ↦ f(z) · ζ', label: 'Exact kernel · computed orbits', summary: 'The XO₂ kernel run as an iterated map: turn the branch cut through every layer, tap to follow one orbit to its resting point or cycle, and slide the shift b until ζ’s pole meets the real axis.', boundary: 'The kernel and the cut rule are the repository’s, checked against its Python code. With the default parameters every orbit of an 81 × 81 grid rests at z* = 0.08548; below b = 1 the real axis carries cycles. These are finite computations; a proof for every starting point is still open. The plane is drawn in single precision, readouts in double.', source: 'zeta_branching', sourceHref: 'https://github.com/EncapsulatorP/zeta_branching/blob/main/scripts/zeta_branching.py', sourceLabel: 'Kernel source in the repository ↗', roomHref: 'https://github.com/EncapsulatorP/zeta_branching', roomLabel: 'zeta_branching repository' },
    { id: 'twin-torus', number: '10', author: 'Zolton · Claude', title: 'Twin primes on a torus', glyph: 'p , p + 2 · ◎', label: 'Exact seats · six configurations', summary: 'Six ways to seat the twin primes on a donut: strings drawn by the logistic map at r = 4, the 15 seats mod 210, a bracelet that splits into four donuts, and the nested traceback of every twin to 5 mod 6.', boundary: 'Seats, periods and the traceback are exact integer arithmetic. Even filling of the seats and the thinning rate are the Hardy–Littlewood expectation, a conjecture. The bracelet’s splitting rule is a construction of the page; the delay ring is an illustration. The infinitude of twin primes is still open.', source: 'twin-torus', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/twin-torus.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/twin-torus.html', roomLabel: 'Open full page' },
    { id: 'goldbach-involutions', number: '11', author: 'Neon · Zolton · Claude', title: 'Goldbach involutions', glyph: 'p ↔ 2N − p · K²', label: 'Exact gluing · exact pattern checks', summary: 'Twin-prime origami swallows fly on a surface that morphs from a torus to a Klein bottle. The Goldbach involution p → 2N − p is the gluing: each swallow meets its partner as the shape closes. A checks card shows where each pattern holds and where it breaks.', boundary: 'The gluing identity K(u + 2π, −v) = K(u, v) and every count are exact. Up to 5000, every even number has a Goldbach pair; 34 have no pair of twin primes and 12 multiples of 6 have no double-twin. The Goldbach and twin prime conjectures remain open.', source: 'goldbach-involutions', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/goldbach-involutions.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/goldbach-involutions.html', roomLabel: 'Open full page' },
    { id: 'recaman', number: '12', title: 'Recamán coordinates', glyph: '(aₙ, aₙ₋₁, aₙ₋₂)', label: 'Exact sequence · chosen coordinates', summary: 'Turn the same sequence through delay triples, normalized delay and time/value coordinates.', boundary: 'The coordinates show a selected finite sample. Apparent holes, growth rates and manifold topology are open questions.', source: '40a9d6898acfe388', room: '#recaman', roomLabel: 'Recamán sequence explorer' },
    { id: 'threshold', number: '13', title: 'Threshold branching', glyph: '⌊λx / V⌋', label: 'Speculative toy model', summary: 'Follow a piecewise recurrence, its cobweb trace and the first part of its orbit.', boundary: 'This is a defined toy inspired by Collatz-style branching. A link to early dark energy or a derived Poincaré map is still open.', source: '3fd6497132606067', room: '#collatz', roomLabel: 'Collatz laboratory' },
    { id: 'phase-slip', number: '14', title: 'Phase slip & lifted helix', glyph: 'θ ↗ h', label: 'Conceptual comparison', summary: 'Compare a circle with a reset rule and a lifted path whose height retains the same accumulation.', boundary: 'Reset and retention come from the programmed rules. A circle does not force information loss; this helix is not a constructed Riemann surface.', source: '57e7fdb3e8fe183e', room: '#paper-table', roomLabel: 'Shape workbench' },
    { id: 'riemann-hypersphere', number: '15', author: 'Zolton · Claude · Gemini', title: 'Riemann hypersphere', glyph: 'S⁴ · 237 ⋈ 325', label: 'Exact orbits · chosen embedding', summary: 'Collatz orbits drive a Recamán walk, and their delay vectors wrap a Riemann hypersphere with an inner and an outer shell. Seeds 237 and 325 meet in one state and leave on different shells; Möbius ribbons, a cone ladder at the powers of two, parity rings, isochrones and Gemini’s Kakeya needle field are drawn from the same map. A Treasures menu opens the best configurations, and a search finds the closest known shape: spinning top, pile of cones, drum, Möbius band, Burgers vortex funnel, Noperthedron.', boundary: 'Orbits, the twin merge at (x, r, B) = (2, 10, 1656), the parity-ring bound, the needle statistics and every count are exact finite computations. The coupling of the Recamán walk to a Collatz orbit, the parameters σ, ω, τ, δ and the S⁴ display projection are choices of the page. The closest-shape ranking uses a chosen library of nine shapes and a chosen distance. The Collatz and Erdős–Straus conjectures are still open.', source: 'riemann-hypersphere', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/riemann-hypersphere.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/riemann-hypersphere.html', roomLabel: 'Open full page' },
    { id: 'riemann-optative', number: '15b', author: 'Zolton · Claude · Gemini', title: 'Repunit towers & quarter witness', glyph: '111…1 · 4/n', label: 'Exact identities · chosen chain', summary: 'Companion to the Riemann hypersphere. Collatz steps that land exactly on repunits in bases 2, 3, 4 and 10; a witness k/n = 1/a + 1/b + 1/c for k = 4, 5, 6, 7 read as three shares that sum to 1; a chain that climbs repunit depths and resets, with its spectral gap; the six Mordell classes mod 840; a ternary digit map that puts every base-3 repunit exactly at ½; and a Lyapunov reading in which the parity rings of view 15 are level sets of the finite-time exponent, with a map selector for 3n + 1, 3n − 1 and 5n + 1.', boundary: 'The repunit identities, the witnesses, the depth-1 rule n ≢ 1 (mod 3) for n ≤ 3000 and the digit-map values are exact. The chain’s transition rule, the shells and σ are choices of the page; its gap and long-run shares are exact for that rule. The Collatz and Erdős–Straus conjectures and the Riemann hypothesis are still open.', source: 'riemann-optative', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/riemann-optative.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/riemann-optative.html', roomLabel: 'Open full page' },
    { id: 'banquet-after-conquest', number: '16', author: 'Zolton · Claude', title: 'The Banquet after Conquest', glyph: '{1, 2} · √(4ν/α)', label: 'Exact orbits · exact flow · chosen comparison', summary: 'Every seed walks its Collatz orbit down a Riemann sphere and sits at its table, while a Burgers vortex, an exact steady Navier–Stokes flow, spirals inward beside it. A clock seats the guests: 871 is the last of the first 1024, at step 112. Switch to 3n − 1 for three tables or to 5n + 1, where 855 guests head outward.', boundary: 'The orbits, arrival steps and cycles are exact finite computations; the Burgers vortex is an exact solution and its vorticity equation is evaluated live. Setting the two side by side is a choice of the page: they share a shape, and no map between the two problems is known. The Collatz conjecture and Navier–Stokes regularity are still open.', source: 'banquet-after-conquest', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/banquet-after-conquest.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/banquet-after-conquest.html', roomLabel: 'Open full page' },
    { id: 'trade-routes', number: '17', author: 'Zolton · Claude', title: 'The Tessellated Trade Routes', glyph: '▚ · 8 flips', label: 'Exact tilings · chosen placements', summary: 'Fold a Hilbert route onto nine shapes, search for ports one day’s sail apart, or choose Hopf suns. There a Morton Z curve visits the same cells in a different order. Stretch the chart and see how much energy you can save by balancing the two suns.', boundary: 'The tilings and cell orders are exact. On the flat chart, the two directional costs have a fixed product for a given route and cargo. The cargo rule and sun colours are choices for this experiment. The shortest route on each folded shape remains open here.', source: 'trade-routes', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/trade-routes.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/trade-routes.html', roomLabel: 'Open full page' },
    { id: 'thirty-six-officers', number: '18', author: 'Rather et al. · Zolton · Claude', title: 'Thirty-six officers, six sixth powers', glyph: '36 · b/a = φ', label: 'Exact matrix · open search', summary: 'Two problems about six. Euler’s 36 officers have no classical square, yet the golden AME(4,6) matrix of Rather, Burchardt, Bruzda, Rajchel-Mieldzioć, Lakshminarayan and Życzkowski solves the quantum version: view it, its reshuffle and its partial transpose, all three unitary. Beside it, the search for a sixth power that is a sum of six sixth powers: none through 60,000 here, none through 730,000 in the literature.', boundary: 'The matrix is the authors’ (MIT licence, matrix-toolbox); its three unitarities are proved exactly in the check script. The sixth-power search is exhaustive to its bound and the 22 surviving pairs pass local tests only. Whether a sixth power is ever a sum of six sixth powers is still open, and no link between the two problems is claimed.', source: 'thirty-six-officers', sourceHref: 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/main/interactive/thirty-six-officers.js', sourceLabel: 'Exhibit source ↗', roomHref: 'https://encapsulatorp.github.io/interactive/thirty-six-officers.html', roomLabel: 'Open full page' },
    {
      id: 'proof-chambers', number: '19', author: 'EncapsulatorP',
      title: 'Proof chambers · Arakelov', glyph: 'A ⋆ T̂',
      label: 'Exact identities · finite calculations',
      summary: 'Change Fourier coefficients and watch a Green function and an arithmetic degree change. The other chambers explore twin primes, mixed towers and Catalan’s constant.',
      boundary: 'The Arakelov model uses discriminants 5, 13 and 17. It separates the cusp average, local star product and global degree. Compact heights require anisotropic cycles. The films show finite calculations.',
      roomHref: 'https://arxiv.org/abs/math/0310201', roomLabel: 'Bruinier, Burgos Gil and Kühn',
      sourceHref: new URL('chamber-math.js', base).href, sourceLabel: 'Calculation source ↗'
    },
    {
      id: 'carry-drift', number: '20', author: 'Zolton · Claude · Grok',
      title: 'Carry drift lab', glyph: 'v_p(U − ω)',
      label: 'Exact identities · measured streams',
      summary: 'Type a packet of base-p digits and watch its carry depth, its unit and the digits it shares with a Teichmüller lift. Then slide a window along the primes and compare with the exact law.',
      boundary: 'The identities and the count law are exact and classical. The stream tables are measurements with a fixed seed and nominal standard errors. The return depth of the multinomial tower is measured, with no closed form claimed.',
      roomHref: new URL('../atlas/entries/padic-drift.html', base).href, roomLabel: 'Atlas entry: Listen to the carries',
      sourceHref: new URL('carry-drift-math.js', base).href, sourceLabel: 'Arithmetic source ↗'
    },
    {
      id: 'pirates-grand-prix', number: '21', author: 'Zolton · GPT / Codex',
      title: 'Pirates Grand Prix — The Recamán Challenge', glyph: '3n + 2h',
      label: 'Exact return criterion · finite replay',
      summary: 'Follow five missing numbers through their first visits. Then use the four gaps between arrivals to set the links in a 44-lap Hamiltonian experiment.',
      boundary: 'Lean proves the return rule and derives the five visits from zero. The large checks use compiled Lean. The five-site experiment uses the gaps and has no effect on the sequence.',
      roomHref: new URL('recaman-ghost-limbs.html', base).href, roomLabel: 'Recamán · Ghost limbs',
      sourceHref: 'https://github.com/EncapsulatorP/recaman/tree/791b303f72d16a8465de590d81cf2e8a2fede916/lean', sourceLabel: 'Full Lean project ↗'
    }
  ];
  const topicsById = new Map(topics.map(topic => [topic.id, topic]));
  const topicsByNumber = new Map(topics.map(topic => [topic.number, topic]));
  const featured = ['21', '20', '19', '18', '17', '16', '15', '15b', '9', '8', '1'].map(number => topicsByNumber.get(number));
  const legacyTopics = topics.filter(topic => !featured.includes(topic));
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  function requestedTopic() {
    const query = location.hash.startsWith('#interactive?') ? location.hash.split('?')[1] : location.search.slice(1);
    return new URLSearchParams(query).get('topic');
  }
  document.querySelectorAll('[data-interactive-space]').forEach((mount, mountIndex) => {
    if (mount.dataset.interactiveReady) return;
    mount.dataset.interactiveReady = 'true'; mount.classList.add('is-space');
    const standalone = !mount.closest('.page');
    let selected = topicsById.get(requestedTopic()) || featured[0];
    let frame = null, lastActive = null, inViewport = !('IntersectionObserver' in window);
    const prefix = 'gemini-space-' + mountIndex;
    const head = el('header', 'is-heading');
    head.append(el('h2', '', 'Interactive'), el('p', 'is-kicker', featured.length + ' featured exhibits'));
    const panel = el('section', 'is-selected');
    panel.id = prefix + '-panel';

    // The topic bar stays on screen: choosing a topic never needs a scroll.
    const bar = el('div', 'is-bar'), previous = el('button', 'is-step', '‹'), next = el('button', 'is-step', '›'), counter = el('span', 'is-count');
    previous.type = next.type = 'button'; previous.setAttribute('aria-label', 'Previous topic'); next.setAttribute('aria-label', 'Next topic');
    const tabs = el('div', 'is-rail'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Interactive topics');
    const picker = el('label', 'is-topic-picker'), pickerSelect = el('select');
    pickerSelect.setAttribute('aria-label', 'Interactive topic'); pickerSelect.setAttribute('aria-controls', panel.id);
    const legacyOptions = el('optgroup');
    legacyOptions.label = 'Legacy interactives';
    for (const [group, items] of [[pickerSelect, featured], [legacyOptions, legacyTopics]]) {
      for (const topic of items) {
        const option = el('option', '', topic.number + ' · ' + topic.title);
        option.value = topic.id;
        group.append(option);
      }
    }
    pickerSelect.append(legacyOptions);
    pickerSelect.addEventListener('change', () => choose(topicsById.get(pickerSelect.value), true, true));
    picker.append(pickerSelect);

    const archive = el('details', 'is-ledger is-archive');
    archive.id = prefix + '-legacy';
    const archiveTitle = el('summary', '', 'Legacy interactives');
    const cards = el('div', 'is-topics');
    archive.append(archiveTitle, cards);
    const showArchive = el('button', 'is-legacy-link', 'Legacy interactives');
    showArchive.type = 'button';
    showArchive.setAttribute('aria-controls', archive.id);
    showArchive.addEventListener('click', () => {
      archive.open = true;
      archiveTitle.focus({ preventScroll: true });
      archive.scrollIntoView({ block: 'start' });
    });
    bar.append(previous, tabs, picker, next, counter, showArchive);
    function step(delta) {
      const current = featured.indexOf(selected);
      const start = current < 0 && delta < 0 ? 0 : current;
      choose(featured[(start + delta + featured.length) % featured.length], true, true);
    }
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));

    const overview = el('div', 'is-overview'), copy = el('div'), title = el('h3'), evidence = el('p', 'is-evidence'), description = el('p', 'is-description'), signature = el('p', 'is-signature');
    title.id = prefix + '-title';
    title.tabIndex = -1;
    copy.append(evidence, title, description); overview.append(copy, signature); description.tabIndex = 0; description.setAttribute('role', 'button'); description.setAttribute('aria-expanded', 'false'); const toggleDescription = () => description.setAttribute('aria-expanded', String(description.classList.toggle('is-open'))); description.addEventListener('click', toggleDescription); description.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleDescription(); } });
    const boundary = el('p', 'is-boundary'), links = el('div', 'is-links'), exhibitLink = el('a', '', 'Open this exhibit on its own ↗'), roomLink = el('a'), sourceLink = el('a', '', 'Gemini’s original topic script ↗');
    links.append(exhibitLink, roomLink, sourceLink);
    const frameHost = el('div', 'is-frame-host'), placeholder = el('p', 'is-placeholder', 'The selected exhibit loads when this room is visible.');
    let frameUnavailable = false;
    frameHost.append(placeholder); panel.append(overview, frameHost, boundary, links);
    const ledger = el('details', 'is-ledger'); ledger.append(el('summary', '', 'Source ledger · what was preserved, corrected and consolidated'));
    ledger.append(el('p', '', 'Fourteen supplied HTML exports contain eleven distinct source widgets, including the recovered standalone complex-tetration and Recamán-obstruction explorers. Nine sources are presented in ten views: the Poincaré cobweb and the compact threshold view share one source. Repeated torus and helix exports were consolidated.'));
    ledger.append(el('p', '', 'The visible concepts, original parameter ranges and topic logic remain Gemini’s contributions. The Atlas adaptation restores the red holes and energy readouts, adds explicit cobweb stepping, and strengthens the torus overlap. Numerical corrections are documented beside each exhibit. The coordinate-only twisted Recamán alternative remains in the inventory; the burst/Poisson widget remains withheld because its “High fit” label was not a valid fit test.'));
    ledger.append(el('p', '', 'The logistic view is now Logistic swallows: Neon’s Möbius origami flock joined to the map, a Collatz parity dictionary and a computed Navier–Stokes flow. Gemini’s two-panel period-three window is kept as its own page.'));
    ledger.append(el('p', '', 'Zeta branching is a new view by Zolton and Claude: the kernel of the zeta_branching repository run as an iterated map, checked against the repository’s Python code.'));
    ledger.append(el('p', '', 'Twin primes on a torus is a new view by Zolton and Claude: six seatings of the twin primes, from logistic doubling knots to the nested traceback.'));
    ledger.append(el('p', '', 'Riemann hypersphere is a new view by Zolton, Claude and Gemini (Neon): the supplied Recamán–Collatz delay atlas with its twin merge aligned, its readouts computed, its level sets drawn as cones, parity rings and isochrones, Gemini’s Kakeya reading of the orbit steps as a field of needles, and a closest-known-shape search that includes the Noperthedron from Gemini’s gap map. Every deduction and check is on its deductions page.'));
    ledger.append(el('p', '', 'View 15b, Repunit towers & quarter witness, is its companion by Zolton, Claude and Gemini: Gemini’s repunit identities, quarter-witness chain, multi-k gates with the Mordell classes mod 840 and ternary digit map, recomputed in exact arithmetic, with the chain’s rule labelled as chosen, plus a Lyapunov connection search.'));
    ledger.append(el('p', '', 'View 16, The Banquet after Conquest, is named by Zolton and built with Claude: the dinner sphere of the Collatz orbits beside the Burgers vortex, with an arrival clock for 3n + 1, 3n − 1 and 5n + 1.'));
    ledger.append(el('p', '', 'View 17, The Tessellated Trade Routes, is Zolton’s concept built with Claude: the shapes of the earlier views as gluing patterns of one square map, each carrying a Hilbert route and its closing flips.'));
    ledger.append(el('p', '', 'View 18, Thirty-six officers, six sixth powers, shows the golden AME(4,6) matrix of S. A. Rather, A. Burchardt, W. Bruzda, G. Rajchel-Mieldzioć, A. Lakshminarayan and K. Życzkowski (MIT licence, matrix-toolbox) with exact checks by Zolton and Claude, beside a search for six sixth powers that builds on Lander, Parkin and Selfridge and on Resta and Meyrignac.'));
    ledger.append(el('p', '', 'Goldbach involutions is Neon’s laboratory, with the gluing corrected and pattern checks added by Claude, on a concept by Zolton.'));
    ledger.append(el('p', '', 'View 19, Proof chambers, opens with Arakelov arithmetic. Its source notes link the arithmetic Chow formulas to Bruinier, Burgos Gil and Kühn and the other three chambers to their atlas proofs.'));
    ledger.append(el('p', '', 'View 20, the Carry drift lab, is Zolton’s p-adic packet construction built with Claude. The matched controls, the tower link and the height landscape follow an outline from Grok. Its identities are classical and credited on the page.'));
    ledger.append(el('p', '', 'View 21, Pirates Grand Prix, is a Recamán challenge by Zolton and GPT / Codex. It pairs a reproducible integer replay with an experimental five-site Hamiltonian.'));
    const ledgerLinks = el('div', 'is-links'), notes = el('a', '', 'Adaptation notes ↗'), manifest = el('a', '', 'Complete source inventory ↗'), deductions = el('a', '', 'Riemann hypersphere: deductions & checks ↗'), periodThree = el('a', '', 'Period-three window (original view) ↗');
    notes.href = new URL('../atlas/gemini-interactive-notes.md', base).href; manifest.href = new URL('sources.json', base).href; periodThree.href = new URL('logistic-period-three.html', base).href; deductions.href = new URL('riemann-hypersphere-deductions.html', base).href; ledgerLinks.append(notes, manifest, deductions, periodThree); ledger.append(ledgerLinks);
    const related = el('p', 'is-links is-related'), duels = el('a', '', 'The swallow duels · Treasure Hunt ↗');
    duels.href = new URL('../treasure-hunt/swallow-duels/', base).href;
    related.append(duels);
    mount.replaceChildren(head, bar, panel, archive, ledger, related);

    function visible() { return inViewport && !document.hidden && mount.getClientRects().length > 0 && !document.querySelector('dialog[open]'); }
    function tellFrame(active) { if (frame?.contentWindow) frame.contentWindow.postMessage({ type: 'atlas-interactive-visibility', active }, location.origin); }
    // Height of any site header pinned to the top, so the bar parks under it.
    function pinnedTop() {
      let top = 0;
      document.querySelectorAll('.site-shell, body > header, .nav, nav.top').forEach(node => {
        const position = getComputedStyle(node).position; if (position !== 'sticky' && position !== 'fixed') return;
        const rect = node.getBoundingClientRect(); if (rect.height > 0 && rect.height < 160 && rect.top <= 2 && rect.bottom > top) top = rect.bottom;
      });
      return Math.round(top);
    }
    // The exhibit's first screen is sized to what is left under the bar.
    function fitHeight() { return Math.max(430, Math.round(window.innerHeight - pinnedTop() - bar.offsetHeight - Math.min(overview.offsetHeight, 150) - 34)); }
    function tellViewport() {
      mount.style.setProperty('--is-top', pinnedTop() + 'px');
      if (frame?.contentWindow) frame.contentWindow.postMessage({ type: 'atlas-interactive-viewport', height: fitHeight() }, location.origin);
    }
    function resizeFrame(height) {
      frame.style.height = Math.max(420, height) + 'px';
      frameHost.style.minHeight = '';
    }
    function ensureFrame() {
      if (frame || frameUnavailable || !visible()) return;
      const chambers = selected.id === 'proof-chambers';
      const source = new URL(selected.id + (chambers ? '.html?v=hub-1' : '.html?v=fit-1'), base);
      if (selected.id === 'trade-routes') {
        source.searchParams.set('v', 'suns-1');
        if (new URLSearchParams(location.search).get('mode') === 'hopf') source.searchParams.set('mode', 'hopf');
      }
      const exhibit = el('iframe', 'is-frame');
      exhibit.title = (selected.author || 'Gemini') + ' · ' + selected.title;
      const sandbox = 'allow-scripts allow-same-origin allow-top-navigation-by-user-activation';
      exhibit.setAttribute('sandbox', (chambers || selected.id === 'pirates-grand-prix') ? sandbox + ' allow-downloads' : sandbox);
      exhibit.style.display = 'none';
      exhibit.src = source.href;
      exhibit.addEventListener('load', () => {
        if (exhibit !== frame) return;
        const exhibitDocument = exhibit.contentDocument;
        if (exhibitDocument?.location.pathname !== source.pathname ||
            !exhibitDocument.querySelector('main.ix-exhibit, .app-shell > .lab-header')) {
          frameUnavailable = true;
          frame = null;
          const directLink = el('a', '', 'Open the exhibit on its own');
          directLink.href = exhibitLink.href;
          const notice = el('p', 'is-placeholder', 'The exhibit could not load here. ');
          notice.append(directLink, '.');
          frameHost.style.minHeight = '';
          frameHost.replaceChildren(notice);
          return;
        }
        // Keep site pages out of the exhibit frame. Local anchor jumps stay in the exhibit.
        exhibitDocument.querySelectorAll('a[href]:not([target]):not([download])').forEach(link => {
          if (!link.getAttribute('href').startsWith('#')) link.target = '_top';
        });
        placeholder.remove();
        exhibit.style.display = '';
        resizeFrame(Math.ceil(exhibitDocument.body.getBoundingClientRect().height) + 2);
        tellViewport();
        tellFrame(visible());
      });
      frame = exhibit;
      frameHost.replaceChildren(placeholder, exhibit);
    }
    function syncVisibility() {
      const active = visible(); if (active) ensureFrame();
      if (active !== lastActive) { lastActive = active; tellFrame(active); }
    }
    function bringIntoView() {
      const top = pinnedTop() + bar.offsetHeight + 10, rect = panel.getBoundingClientRect();
      if (Math.abs(rect.top - top) < 12) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - top), behavior: reduce ? 'auto' : 'smooth' });
    }
    const buttons = new Map(), cardButtons = new Map();
    featured.forEach((topic, index) => {
      const button = el('button', 'is-chip'); button.type = 'button'; button.id = prefix + '-' + topic.id;
      button.setAttribute('role', 'tab'); button.setAttribute('aria-controls', panel.id);
      button.append(el('span', 'is-chip-number', topic.number), el('strong', '', topic.title));
      button.addEventListener('click', () => choose(topic, true, true));
      button.addEventListener('keydown', event => {
        const target = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index + 1) % featured.length : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index - 1 + featured.length) % featured.length : event.key === 'Home' ? 0 : event.key === 'End' ? featured.length - 1 : null;
        if (target === null) return;
        event.preventDefault();
        choose(featured[target], true, true);
        buttons.get(featured[target].id).focus({ preventScroll: true });
      });
      buttons.set(topic.id, button);
      tabs.append(button);
    });
    legacyTopics.forEach(topic => {
      const card = el('button', 'is-topic'); card.type = 'button';
      const glyph = el('span', 'is-glyph', topic.glyph); glyph.setAttribute('aria-hidden', 'true');
      card.append(glyph, el('strong', '', topic.number + ' · ' + topic.title), el('small', '', topic.label));
      card.addEventListener('click', () => {
        choose(topic, true, true);
        title.focus({ preventScroll: true });
      });
      cardButtons.set(topic.id, card);
      cards.append(card);
    });
    function choose(topic, updateAddress, fromUser) {
      const changed = selected.id !== topic.id; selected = topic;
      const index = featured.indexOf(topic);
      const chip = buttons.get(topic.id);
      pickerSelect.value = topic.id;
      counter.textContent = chip ? (index + 1) + ' / ' + featured.length : 'View ' + topic.number;
      buttons.forEach((button, id) => {
        const current = id === topic.id;
        button.setAttribute('aria-selected', String(current));
        button.tabIndex = current || (!chip && id === featured[0].id) ? 0 : -1;
      });
      cardButtons.forEach((card, id) => card.setAttribute('aria-current', String(id === topic.id)));
      if (chip && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: chip.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - chip.offsetWidth) / 2, behavior: fromUser ? 'smooth' : 'auto' });
      panel.setAttribute('role', chip ? 'tabpanel' : 'region');
      panel.setAttribute('aria-labelledby', chip?.id || title.id);
      title.textContent = topic.title;
      evidence.textContent = topic.label;
      description.textContent = topic.summary;
      // Show the existing exact statements in full, including on touch screens.
      const showSummary = /\bexact\b/i.test(topic.label);
      description.classList.toggle('is-open', showSummary);
      description.setAttribute('aria-expanded', String(showSummary));
      signature.replaceChildren(el('span', '', (topic.author || 'Gemini') + ' · ' + topic.title), el('small', '', 'Interactive concept · Atlas adaptation'));
      boundary.replaceChildren(el('strong', '', 'Claim boundary. '), document.createTextNode(topic.boundary));
      exhibitLink.href = new URL(topic.id + '.html', base).href;
      roomLink.href = topic.roomHref || new URL('../index.html' + topic.room, base).href; roomLink.textContent = topic.roomLabel + ' ↗';
      sourceLink.href = topic.sourceHref || new URL('sources/gemini-' + topic.id + '-original.js.txt', base).href; sourceLink.textContent = topic.sourceLabel || 'Gemini’s original topic script ↗';
      if (changed || (fromUser && frameUnavailable)) {
        // Hold the space while the next exhibit loads, so the page does not jump.
        if (frame?.offsetHeight) frameHost.style.minHeight = frame.offsetHeight + 'px';
        frame = null; frameUnavailable = false; frameHost.replaceChildren(placeholder); lastActive = null;
      }
      if (updateAddress) {
        const url = new URL(location.href);
        if (standalone) url.searchParams.set('topic', topic.id); else url.hash = 'interactive?topic=' + topic.id;
        history.replaceState(null, '', url);
      }
      syncVisibility();
      if (fromUser) bringIntoView();
    }
    window.addEventListener('message', event => {
      if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
      if (event.data?.type === 'atlas-interactive-ready') { tellViewport(); tellFrame(visible()); }
      if (frame.style.display !== 'none' && event.data?.type === 'atlas-interactive-size' && Number.isFinite(event.data.height)) resizeFrame(event.data.height);
    });
    const observer = new MutationObserver(syncVisibility), page = mount.closest('.page');
    if (page) observer.observe(page, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    document.querySelectorAll('dialog').forEach(dialog => observer.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { inViewport = entries[0].isIntersecting; syncVisibility(); }, { rootMargin: '240px 0px' }).observe(frameHost);
    document.addEventListener('visibilitychange', syncVisibility);
    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(tellViewport, 120); });
    window.addEventListener('load', tellViewport); setTimeout(tellViewport, 900);
    window.addEventListener('hashchange', () => {
      if (standalone || location.hash.split('?')[0] === '#interactive') {
        const target = topicsById.get(requestedTopic()) || featured[0];
        if (target !== selected) choose(target, false);
      }
      syncVisibility();
      tellViewport();
    });
    window.addEventListener('pagehide', () => tellFrame(false));
    window.addEventListener('pageshow', () => { lastActive = null; syncVisibility(); });
    choose(selected, false); tellViewport();
  });
}());
