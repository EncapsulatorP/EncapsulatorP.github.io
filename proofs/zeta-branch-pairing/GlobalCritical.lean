import CuspReduction

/-! Global threshold reduction for the real zeta-induced map.
No numerical hypothesis is imported as an axiom. GlobalCertificate explicitly
records the analytic/interval obligations that remain to be constructed in Lean.
The independent executable certificate appears in global_cusp_interval.py.
-/
namespace ZetaBranchPairing.Cusp

noncomputable def multiplier (s a : ℝ) : ℝ :=
  a * qReal s * Real.exp (a * uReal s)

noncomputable def centerLo : ℝ := 118 / 100
noncomputable def centerHi : ℝ := 124 / 100
noncomputable def center : Set ℝ := Set.Icc centerLo centerHi

/-- A negative derivative of the fixed-point shift B exists. -/
def HasNegativeSlope (a : ℝ) : Prop :=
  ∃ s : ℝ, 1 < s ∧ 1 < multiplier s a

/-- Exact threshold, not decimal equality. -/
def IsCriticalExponent (a : ℝ) : Prop :=
  0 < a ∧ ∀ t : ℝ, 0 < t → (HasNegativeSlope t ↔ t < a)

/-- The global analytic obligations. The two central monotonicity obligations
follow from strict log-multiplier concavity and its zero derivative at the
local cusp. The exterior follows from the interval cover + analytic tails.
The small-exponent witness uses s=1+a/2. -/
structure GlobalCertificate : Prop where
  localBox : BoxCertificate
  exterior : ∀ s : ℝ, 1 < s → s ∉ center → ∀ a : ℝ,
    aLower ≤ a → multiplier s a < 1
  centerAnti : ∀ s ∈ center, StrictAntiOn (multiplier s) (Set.Ici aLower)
  localAnti : ∀ s ∈ Set.Icc sLower sUpper,
    StrictAntiOn (multiplier s) (Set.Ici (1 / 4 : ℝ))
  centralLeft : ∀ s ∈ Set.Icc sLower sUpper, HReal s = 0 →
    StrictMonoOn (fun t => multiplier t (alphaReal s)) (Set.Icc centerLo s)
  centralRight : ∀ s ∈ Set.Icc sLower sUpper, HReal s = 0 →
    StrictAntiOn (fun t => multiplier t (alphaReal s)) (Set.Icc s centerHi)
  smallAlpha : ∀ a : ℝ, 0 < a → a ≤ 1 / 4 →
    1 < multiplier (1 + a / 2) a

/-- At a root of the cusp residual, the multiplier is exactly 1. -/
theorem multiplier_eq_one (s : ℝ) (h : HReal s = 0) :
    multiplier s (alphaReal s) = 1 := by
  have h' : multiplier s (alphaReal s) - 1 = 0 := by
    simpa [HReal, residual, alphaReal, multiplier] using h
  linarith

private theorem local_mem_center {s : ℝ} (hs : s ∈ Set.Icc sLower sUpper) :
    s ∈ center := by
  change centerLo ≤ s ∧ s ≤ centerHi
  exact ⟨(show centerLo ≤ sLower by norm_num [centerLo, sLower]).trans hs.1,
    hs.2.trans (show sUpper ≤ centerHi by norm_num [centerHi, sUpper])⟩

private theorem local_gt_one {s : ℝ} (hs : s ∈ Set.Icc sLower sUpper) : 1 < s :=
  lt_of_lt_of_le (by norm_num [sLower]) hs.1

/-- One cusp is the unique global unit-multiplier point at its exponent.
Every higher positive exponent has strictly positive B_s throughout s>1;
every smaller positive exponent has a negative slope somewhere.
All analytic premises remain explicit: this is a reduction, not a claim
that GlobalCertificate has already been constructed in the proof kernel. -/
theorem global_critical_characterization (cert : GlobalCertificate) :
    ∃ s ∈ Set.Icc sLower sUpper, ∃ a ∈ Set.Icc aLower aUpper,
      a = alphaReal s ∧ HReal s = 0 ∧ IsCriticalExponent a ∧
      (∀ t : ℝ, 1 < t →
        multiplier t a ≤ 1 ∧ (multiplier t a = 1 ↔ t = s)) ∧
      (∀ b : ℝ, a < b → ∀ t : ℝ, 1 < t → multiplier t b < 1) := by
  obtain ⟨s, hs, _⟩ := local_cusp_residual_unique cert.localBox
  let a := alphaReal s
  have ha : a ∈ Set.Icc aLower aUpper := cert.localBox.alphaBounds s hs.1
  have hapos : 0 < a := cert.localBox.alphaPositive s hs.1
  have hcenter := local_mem_center hs.1
  have hspos := local_gt_one hs.1
  have hmu : multiplier s a = 1 := multiplier_eq_one s hs.2
  have hother : ∀ t : ℝ, 1 < t → t ≠ s → multiplier t a < 1 := by
    intro t ht hne
    by_cases hc : t ∈ center
    · have hc' : centerLo ≤ t ∧ t ≤ centerHi := hc
      have hsc : centerLo ≤ s ∧ s ≤ centerHi := hcenter
      rcases lt_or_gt_of_ne hne with hlt | hgt
      · have h := cert.centralLeft s hs.1 hs.2
          (show t ∈ Set.Icc centerLo s from ⟨hc'.1, le_of_lt hlt⟩)
          (show s ∈ Set.Icc centerLo s from ⟨hsc.1, le_rfl⟩) hlt
        change multiplier t a < multiplier s a at h
        rw [hmu] at h
        exact h
      · have h := cert.centralRight s hs.1 hs.2
          (show s ∈ Set.Icc s centerHi from ⟨le_rfl, hsc.2⟩)
          (show t ∈ Set.Icc s centerHi from ⟨le_of_lt hgt, hc'.2⟩) hgt
        change multiplier t a < multiplier s a at h
        rw [hmu] at h
        exact h
    · exact cert.exterior t ht hc a ha.1
  have hmax : ∀ t : ℝ, 1 < t → multiplier t a ≤ 1 := by
    intro t ht
    by_cases h : t = s
    · simpa [h, hmu] using (le_refl (1 : ℝ))
    · exact le_of_lt (hother t ht h)
  have habove : ∀ b : ℝ, a < b → ∀ t : ℝ, 1 < t → multiplier t b < 1 := by
    intro b hb t ht
    by_cases hc : t ∈ center
    · exact lt_of_lt_of_le
        (cert.centerAnti t hc (show a ∈ Set.Ici aLower from ha.1)
          (show b ∈ Set.Ici aLower from ha.1.trans (le_of_lt hb)) hb)
        (hmax t ht)
    · exact cert.exterior t ht hc b (ha.1.trans (le_of_lt hb))
  have hbelow : ∀ b : ℝ, 0 < b → b < a → HasNegativeSlope b := by
    intro b hbp hba
    by_cases hsmall : b ≤ 1 / 4
    · exact ⟨1 + b / 2, by linarith, cert.smallAlpha b hbp hsmall⟩
    · have hquarter : (1 / 4 : ℝ) ≤ b := le_of_lt (lt_of_not_ge hsmall)
      have h := cert.localAnti s hs.1
        (show b ∈ Set.Ici (1 / 4 : ℝ) from hquarter)
        (show a ∈ Set.Ici (1 / 4 : ℝ) from hquarter.trans (le_of_lt hba)) hba
      change multiplier s a < multiplier s b at h
      rw [hmu] at h
      exact ⟨s, hspos, h⟩
  have hcrit : IsCriticalExponent a := by
    refine ⟨hapos, ?_⟩
    intro b hbp
    constructor
    · rintro ⟨t, ht, hm⟩
      by_contra! h
      rcases lt_or_eq_of_le h with hag | heq
      · exact (not_lt_of_ge (le_of_lt (habove b hag t ht))) hm
      · have hle := hmax t ht
        rw [heq] at hle
        exact (not_lt_of_ge hle) hm
    · exact hbelow b hbp
  refine ⟨s, hs.1, a, ha, rfl, hs.2, hcrit, ?_, habove⟩
  intro t ht
  refine ⟨hmax t ht, ?_⟩
  constructor
  · intro he
    by_contra hn
    exact (ne_of_lt (hother t ht hn)) he
  · intro he
    rw [he, hmu]

/-- Uniqueness of the exact threshold follows directly from its defining
property. This part does not depend on the numerical certificate. -/
theorem critical_exponent_unique {a b : ℝ}
    (ha : IsCriticalExponent a) (hb : IsCriticalExponent b) : a = b := by
  apply le_antisymm
  · by_contra! h
    exact (lt_irrefl b) ((hb.2 b hb.1).1 ((ha.2 b hb.1).2 h))
  · by_contra! h
    exact (lt_irrefl a) ((ha.2 a ha.1).1 ((hb.2 a ha.1).2 h))

theorem exact_critical_exponent (cert : GlobalCertificate) :
    ∃! a : ℝ, a ∈ Set.Icc aLower aUpper ∧ IsCriticalExponent a := by
  obtain ⟨s, _, a, ha, _, _, hc, _, _⟩ := global_critical_characterization cert
  exact ⟨a, ⟨ha, hc⟩, fun b hb => critical_exponent_unique hb.2 hc⟩

#print axioms critical_exponent_unique
#print axioms global_critical_characterization
#print axioms exact_critical_exponent
end ZetaBranchPairing.Cusp
