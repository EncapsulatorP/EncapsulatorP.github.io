import Mathlib
import BranchPairing

/-! Local cusp reduction for B(s,a)=s-exp(a*u(s)), u=log G.
The external directed-interval certificate is not silently imported as an
axiom: its analytic bounds are explicit hypotheses of the enclosure theorem.
-/
namespace ZetaBranchPairing.Cusp

noncomputable def B (u : ℝ → ℝ) (a s : ℝ) : ℝ :=
  s - Real.exp (a * u s)

noncomputable def slope (u q a : ℝ) : ℝ :=
  1 - a * q * Real.exp (a * u)

noncomputable def curvature (u q qp a : ℝ) : ℝ :=
  -a * Real.exp (a * u) * (qp + a * q^2)

noncomputable def exponent (q qp : ℝ) : ℝ :=
  -qp / q^2

noncomputable def residual (u q qp : ℝ) : ℝ :=
  exponent q qp * q * Real.exp (exponent q qp * u) - 1

theorem hasDerivAt_B (u : ℝ → ℝ) (s a q : ℝ)
    (hu : HasDerivAt u q s) :
    HasDerivAt (B u a) (slope (u s) q a) s := by
  simpa [B, slope, mul_assoc, mul_left_comm, mul_comm] using
    (hasDerivAt_id s).sub ((hu.const_mul a).exp)

theorem hasDerivAt_slope (u q : ℝ → ℝ) (s a qp : ℝ)
    (hu : HasDerivAt u (q s) s) (hq : HasDerivAt q qp s) :
    HasDerivAt (fun t => slope (u t) (q t) a)
      (curvature (u s) (q s) qp a) s := by
  have h := (hasDerivAt_const s (1 : ℝ)).sub
    ((hq.const_mul a).mul (hu.const_mul a).exp)
  convert h using 1 <;> simp only [slope, curvature] <;> ring

/-- Two vanishing derivatives of B are equivalent to one scalar residual and
the explicit exponent, as long as a>0 and q≠0. -/
theorem cusp_iff (u q qp a : ℝ) (ha : 0 < a) (hq : q ≠ 0) :
    (slope u q a = 0 ∧ curvature u q qp a = 0) ↔
      (a = exponent q qp ∧ residual u q qp = 0) := by
  constructor
  · rintro ⟨hs, hc⟩
    have hn : -a * Real.exp (a * u) ≠ 0 :=
      mul_ne_zero (neg_ne_zero.mpr (ne_of_gt ha))
        (ne_of_gt (Real.exp_pos _))
    have hz : qp + a * q^2 = 0 := by
      unfold curvature at hc
      exact (mul_eq_zero.mp hc).resolve_left hn
    have he : a = exponent q qp := by
      unfold exponent
      apply (eq_div_iff (pow_ne_zero 2 hq)).2
      linarith
    refine ⟨he, ?_⟩
    unfold residual
    rw [← he]
    unfold slope at hs
    linarith
  · rintro ⟨he, hres⟩
    have hz : qp + a * q^2 = 0 := by
      rw [he]
      unfold exponent
      field_simp [hq] <;> ring
    constructor
    · unfold residual at hres
      unfold slope
      rw [he]
      linarith
    · unfold curvature
      rw [hz]
      ring

/-- Strict monotonicity and a bracket certify the unique zero in a box. -/
theorem unique_zero_in_box (H : ℝ → ℝ) (l r : ℝ) (hlr : l ≤ r)
    (hc : ContinuousOn H (Set.Icc l r))
    (hm : StrictAntiOn H (Set.Icc l r))
    (hl : 0 < H l) (hr : H r < 0) :
    ∃! s, s ∈ Set.Icc l r ∧ H s = 0 := by
  have hz : (0 : ℝ) ∈ H '' Set.Icc l r :=
    intermediate_value_Icc' hlr hc ⟨le_of_lt hr, le_of_lt hl⟩
  rcases hz with ⟨s, hs, hzero⟩
  refine ⟨s, ⟨hs, hzero⟩, ?_⟩
  intro t ht
  exact hm.injOn ht.1 hs (ht.2.trans hzero.symm)

noncomputable def uReal (s : ℝ) : ℝ := Real.log (ZetaBranchPairing.G 3 1 s)
noncomputable def qReal (s : ℝ) : ℝ := deriv uReal s
noncomputable def qpReal (s : ℝ) : ℝ := deriv qReal s
noncomputable def alphaReal (s : ℝ) : ℝ := exponent (qReal s) (qpReal s)
noncomputable def HReal (s : ℝ) : ℝ := residual (uReal s) (qReal s) (qpReal s)

noncomputable def sLower : ℝ := 12090350357311478234982324 / 10^25
noncomputable def sUpper : ℝ := 12090350357311478234982326 / 10^25
noncomputable def aLower : ℝ := 42064860945642361063288 / 10^23
noncomputable def aUpper : ℝ := 42064860945642361063302 / 10^23

/-- Obligations discharged by analytic interval methods outside Lean today.
These are local hypotheses, not declared axioms or kernel attestations. -/
structure BoxCertificate : Prop where
  continuous : ContinuousOn HReal (Set.Icc sLower sUpper)
  decreasing : StrictAntiOn HReal (Set.Icc sLower sUpper)
  lowerSign : 0 < HReal sLower
  upperSign : HReal sUpper < 0
  qPositive : ∀ s ∈ Set.Icc sLower sUpper, 0 < qReal s
  alphaPositive : ∀ s ∈ Set.Icc sLower sUpper, 0 < alphaReal s
  alphaBounds : ∀ s ∈ Set.Icc sLower sUpper, alphaReal s ∈ Set.Icc aLower aUpper

theorem local_cusp_residual_unique (cert : BoxCertificate) :
    ∃! s, s ∈ Set.Icc sLower sUpper ∧ HReal s = 0 := by
  apply unique_zero_in_box HReal sLower sUpper
    (by norm_num [sLower, sUpper]) cert.continuous cert.decreasing
    cert.lowerSign cert.upperSign

theorem local_cusp_enclosure (cert : BoxCertificate) :
    ∃ s ∈ Set.Icc sLower sUpper, ∃ a ∈ Set.Icc aLower aUpper,
      0 < a ∧ slope (uReal s) (qReal s) a = 0 ∧
        curvature (uReal s) (qReal s) (qpReal s) a = 0 := by
  obtain ⟨s, hs, _⟩ := local_cusp_residual_unique cert
  refine ⟨s, hs.1, alphaReal s, cert.alphaBounds s hs.1,
    cert.alphaPositive s hs.1, ?_⟩
  exact (cusp_iff (uReal s) (qReal s) (qpReal s) (alphaReal s)
    (cert.alphaPositive s hs.1) (ne_of_gt (cert.qPositive s hs.1))).2
      ⟨rfl, hs.2⟩

#print axioms cusp_iff
#print axioms local_cusp_enclosure
end ZetaBranchPairing.Cusp
