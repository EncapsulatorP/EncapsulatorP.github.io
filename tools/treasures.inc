<header class="sx-hero"><div class="sx-wrap">
  <svg class="tr-sky" viewBox="0 0 1500 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <pattern id="paper" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 44V0H44" fill="none" stroke="#a9ccfc" stroke-opacity=".1"/></pattern>
      <path id="spark" d="M0 -9 1.6 -1.6 8 0 1.6 1.6 0 9 -1.6 1.6 -8 0 -1.6 -1.6Z"/>
    </defs>
    <rect width="1500" height="450" fill="url(#paper)"/>
    <g id="tr-sea" stroke-width=".75" fill="none"></g>
    <g id="tr-stars" fill="#ffe1a2"></g>
  </svg>
  <div class="tr-stage">
    <div class="tr-intro">
      <div class="tr-name"><h1>Treasures<span>.</span></h1><a href="#collection">Index ↓</a><a href="#interactives">Labs ↓</a></div>
      <div class="tr-label"><svg viewBox="-10 -10 20 20" aria-hidden="true"><use href="#spark"/><use href="#spark" transform="rotate(45) scale(.62)"/></svg>The prime wheel</div>
      <p class="tr-question">Can a perfect square slip through a prime sieve?</p>
    </div>
    <div class="tr-instrument">
      <svg viewBox="-250 -243 500 486" id="tr-wheel" role="img" aria-labelledby="wheel-title wheel-desc">
        <title id="wheel-title">The 210 wheel</title>
        <desc id="wheel-desc">The bright marks show which integers from 1 through 210 survived the filters.</desc>
        <defs>
          <linearGradient id="metal" x2=".55" y2="1"><stop stop-color="#fff1c2"/><stop stop-color="#c28c46" offset=".49"/><stop stop-color="#ffe4a1" offset="1"/></linearGradient>
          <radialGradient id="dial"><stop stop-color="#223a71"/><stop stop-color="#101d43" offset=".85"/><stop stop-color="#213667" offset="1"/></radialGradient>
          <radialGradient id="glint"><stop stop-color="#fff3bd"/><stop stop-color="#f7af4f" stop-opacity=".45" offset=".29"/><stop stop-color="#f7af4f" stop-opacity="0" offset="1"/></radialGradient>
        </defs>
        <g fill="none" stroke="#87a9ef" stroke-width=".7">
          <circle r="222" stroke-dasharray="1 5" opacity=".75"/>
          <circle r="215" stroke="url(#metal)" stroke-width="1.3"/>
          <circle r="211" stroke="url(#metal)"/>
          <circle r="189" stroke="url(#metal)"/>
          <circle r="175"/><circle r="156" stroke-dasharray="1 3"/>
          <circle r="148" stroke="url(#metal)"/><circle r="145" stroke="url(#metal)"/>
          <g id="tr-engraving"></g><g id="tr-marks"></g>
          <circle r="82" fill="url(#dial)" stroke="url(#metal)" stroke-width="1.5"/>
          <circle r="77" stroke="url(#metal)"/><circle r="74" stroke-dasharray="1 5"/>
        </g>
        <g text-anchor="middle" fill="#ffde96"><use href="#spark" transform="translate(0 -50) scale(.82)"/>
          <text id="tr-count" y="16" font-size="64" fill="#fffaf1">48</text>
          <text y="42" font-size="10.5" letter-spacing="2">OF 210 LEFT</text>
        </g>
        <g id="tr-example"></g>
      </svg>
    </div>
    <div class="tr-controls">
      <div class="tr-switches" hidden>
        <span>Remove multiples of</span>
        <div role="group" aria-label="Remove multiples of these numbers">
          <button type="button" data-factor="2" aria-pressed="true">2</button>
          <button type="button" data-factor="3" aria-pressed="true">3</button>
          <button type="button" data-factor="5" aria-pressed="true">5</button>
          <button type="button" data-factor="7" aria-pressed="true">7</button>
        </div>
      </div>
      <p id="tr-answer" role="status" aria-live="polite" aria-atomic="true">48 numbers survive the filters for 2, 3, 5 and 7.</p>
      <div class="tr-actions">
        <button type="button" id="tr-show" hidden aria-pressed="false"><span>Reveal a square</span> <span aria-hidden="true">↗</span></button>
        <a href="../atlas/entries/wheel-210.html">Why it works <span aria-hidden="true">→</span></a>
      </div>
    </div>
  </div>
</div></header>
<!-- INDEX -->
@LABS@
<section aria-labelledby="tr-heading" id="collection">
  <div class="tr-tools">
    <h2 id="tr-heading">Research index</h2>
    <div class="tr-fields" hidden>
      <label class="tr-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" id="tr-query" placeholder="Search the index" aria-label="Search topics, formulas or files" autocomplete="off">
      </label>
      <label class="tr-sort">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 5h14M2 11h10M2 17h6m10-7v11m-4-4 4 4 4-4"/></svg>
        <select id="tr-order" aria-label="Order results"><option value="rank">Priority</option><option value="title">A to Z</option></select>
      </label>
    </div>
  </div>
  <noscript>All topics are in reading order below. Open any entry to see its sources. Search and the live sieve require JavaScript.</noscript>
  <nav class="tr-filters" aria-label="Filter by evidence">@FILTERS@
    <label class="tr-other" hidden>
      <select id="tr-sets" aria-label="Other collections">
        <option value="all">Collections</option>
        <option value="flagships">Flagships</option>
        <option value="twelve">First twelve</option>
        <option value="prime-forms">Prime Forms</option>
        <option value="atlas">Atlas only</option>
      </select>
    </label>
  </nav>
  <nav class="tr-filters tr-kinds" aria-label="Filter by kind of result">@KINDS@</nav>
  <div class="tr-caption">
    <span id="tr-tally" role="status">@COUNT@ topics · @FILES@ public Lean files</span>
    <details id="ranking">
      <summary>How we rank</summary>
      <div>
        <p>Start with results you can reuse and check. The next group connects them to other questions. More specialized examples and reviews come later. Ties within a priority are alphabetical. The numbers stay fixed when you filter.</p>
        <p><b>Kind of result.</b> Each card carries one label from this scale: proof, exact result, novelty cool, just a curiosity, speculative but cool, speculative only, false with counterexample. A kind with no card has no filter.</p>
        <p><b>Rank is a reading recommendation.</b> Open a topic to see the actual claim and its limits. A formalized deduction can still require assumptions. The filters overlap, so a written proof and its exact statement can share a row.</p>
        <p>Lean includes public source, finite checks, conditional reductions and one explicitly private project. The public file count covers this site and the Recamán repository. Sources in sibling repositories reflect the public tree review on 31 December 2026.</p>
      </div>
    </details>
  </div>
  <div id="tr-empty" hidden><strong>No topics match.</strong> <button type="button">Clear search and filters</button></div>
  <div id="tr-list">@ROWS@</div>
  <nav class="tr-groups" aria-label="Original collections">
    <strong>Collections</strong>
    <a id="twelve" href="#twelve" data-filter="twelve"><span id="twelve-title">Twelve exact results</span></a>
    <a id="prime-forms" href="#prime-forms" data-filter="prime-forms"><span id="prime-forms-title">Prime Forms</span></a>
    <a id="flagships" href="#flagships" data-filter="flagships"><span id="flagships-title">Flagships</span></a>
    <a id="atlas" href="#atlas" data-filter="atlas">Exact Atlas entries</a>
    <a href="#prime-phases">Khinchin</a>
  </nav>
  <nav class="tr-related" aria-label="Further reading">
    <a href="../proofs/">Proofs and reviews</a><a href="../proofs/#lean">Verification notes</a><a href="../proofs/#lean-proposals">Proposed Lean work</a>
    <a href="../interactive/prime-forms-deductions.html">Prime Forms derivations</a><a href="../kernels/">Kernel map</a>
    <a href="../atlas/proof-review-board.html">Proof review board</a><a href="../treasure-hunt/">Quests</a>
    <a href="../interactive/proof-chambers.html">Proof chambers</a><a href="#collection">Back to index ↑</a>
  </nav>
  <a class="tr-up" href="#collection" hidden>↑ Index</a>
  <p class="tr-credit">Collection and prime wheel · Zolton &amp; ChatGPT · Site theme by Claude</p>
</section>
