import Schedule

/-! Continuous complex scalar eigenfunctions on pairs of full sign histories.
There is no external spectral identification or measure in the hypotheses. -/
open Histories Topology Filter
namespace TwoLeg

/-- Only the histories with lag zero survive this projection. -/
def keep (p q : ℤ) (z : Y) : Y :=
  (if p = 0 then z.1 else empty, if q = 0 then z.2 else empty)

theorem keep_invariant (p q : ℤ) (z : Y) :
    keep p q (block p q z) = keep p q z := by
  by_cases hp : p = 0 <;> by_cases hq : q = 0 <;> simp [keep, block, hp, hq, lag_zero]

theorem onto_block (p q : ℤ) : Function.Surjective (block p q) := by
  intro z
  exact ⟨block (-p) (-q) z, by simp [block, lag_add, lag_zero]⟩

/-- Compactness and surjectivity force any eigenvalue to be unimodular. -/
theorem eigen_norm {T : Y → Y} (ht : Function.Surjective T)
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (he : ∀ z, f (T z) = c * f z)
    (hne : ∃ z, f z ≠ 0) : ‖c‖ = 1 := by
  obtain ⟨x,hx⟩ := hne
  obtain ⟨u,_,hu⟩ := isCompact_univ.exists_isMaxOn Set.univ_nonempty hc.norm.continuousOn
  have bound (z : Y) : ‖f z‖ ≤ ‖f u‖ := hu (Set.mem_univ z)
  have hpos := lt_of_lt_of_le (norm_pos_iff.mpr hx) (bound x)
  have hb := bound (T u)
  rw [he, norm_mul] at hb
  obtain ⟨v,hv⟩ := ht u
  have ha : ‖f u‖ ≤ ‖c‖ * ‖f u‖ := by
    calc
      ‖f u‖ = ‖c‖ * ‖f v‖ := by rw [← hv, he, norm_mul]
      _ ≤ _ := mul_le_mul_of_nonneg_left (bound v) (norm_nonneg c)
  exact mul_right_cancel₀ hpos.ne' ((le_antisymm hb ha).trans (one_mul _).symm)

theorem block_powers (p q : ℤ) (k : ℕ) (z : Y) :
    (block p q)^[k] z = block (p * (k : ℤ)) (q * (k : ℤ)) z := by
  induction k with
  | zero => simp [block, lag_zero]
  | succ k ih =>
    rw [Function.iterate_succ_apply', ih]
    simp only [block, lag_add, Nat.cast_succ, mul_add, mul_one, add_comm]

theorem moving_invariant {p q : ℤ} (hp : p ≠ 0) (hq : q ≠ 0)
    {g : Y → ℝ} (hc : Continuous g) (hi : ∀ z, g (block p q z) = g z) (z : Y) :
    g z = g (empty, empty) := by
  have it (u : Y) (k : ℕ) : g (block (p * (k : ℤ)) (q * (k : ℤ)) u) = g u := by
    rw [← block_powers]
    induction k with
    | zero => rfl
    | succ k ih => rw [Function.iterate_succ_apply', hi, ih]
  let y (n : ℕ) : Y := (cut p z.1 n, cut q z.2 n)
  have hv (n : ℕ) : g (y n) = g (empty,empty) := by
    have lim := (cut_escape hp z.1 n).prodMk_nhds (cut_escape hq z.2 n)
    have con : Tendsto (g ∘ fun k : ℕ => block (p * (k : ℤ)) (q * (k : ℤ)) (y n))
        atTop (𝓝 (g (y n))) :=
      tendsto_const_nhds.congr' (Eventually.of_forall fun k => (it _ k).symm)
    exact tendsto_nhds_unique con ((hc.tendsto _).comp lim)
  have hlim : Tendsto y atTop (𝓝 z) := (cut_limit p z.1).prodMk_nhds (cut_limit q z.2)
  have ca : Tendsto (g ∘ y) atTop (𝓝 (g (empty,empty))) :=
    tendsto_const_nhds.congr' (Eventually.of_forall fun k => (hv k).symm)
  exact tendsto_nhds_unique ((hc.tendsto z).comp hlim) ca

theorem moving_constant {p q : ℤ} (hp : p ≠ 0) (hq : q ≠ 0)
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hu : ‖c‖ = 1)
    (he : ∀ z, f (block p q z) = c * f z) (z : Y) : f z = f (empty, empty) := by
  let o : Y := (empty, empty)
  have hf : f o = c * f o := he o
  let g : Y → ℝ := fun y => ‖f y - f o‖
  have hg : Continuous g := (hc.sub continuous_const).norm
  have inv (u : Y) : g (block p q u) = g u := by
    change ‖f (block p q u) - f o‖ = ‖f u - f o‖
    rw [he, show c * f u - f o = c * (f u - f o) by rw [mul_sub, ← hf],
      norm_mul, hu, one_mul]
  simpa [g, o, sub_eq_zero] using moving_invariant hp hq hg inv z

theorem factors_through_keep {p q : ℤ} {f : Y → ℂ} {c : ℂ}
    (hc : Continuous f) (hu : ‖c‖ = 1) (he : ∀ z, f (block p q z) = c * f z)
    (z : Y) : f z = f (keep p q z) := by
  obtain ⟨x,y⟩ := z
  by_cases hp : p = 0
  · subst p
    by_cases hq : q = 0
    · simp [keep, hq]
    simpa [keep, hq] using lag_eigen_constant hq (f := fun v => f (x,v))
      (hc.comp (continuous_const.prodMk continuous_id)) hu
      (fun v => by simpa only [block,lag_zero] using he (x,v)) y
  by_cases hq : q = 0
  · subst q
    simpa [keep, hp] using lag_eigen_constant hp (f := fun v => f (v,y))
      (hc.comp (continuous_id.prodMk continuous_const)) hu
      (fun v => by simpa only [block,lag_zero] using he (v,y)) x
  simpa [keep, hp, hq] using moving_constant hp hq hc hu he (x,y)

/-- Exact characterization, also when one or both coordinates are stationary. -/
theorem block_eigen_iff {p q : ℤ} {f : Y → ℂ} {c : ℂ}
    (hc : Continuous f) (hne : ∃ z, f z ≠ 0) :
    (∀ z, f (block p q z) = c * f z) ↔ c = 1 ∧ ∀ z, f z = f (keep p q z) := by
  constructor
  · intro he
    have hf := factors_through_keep hc (eigen_norm (onto_block p q) hc he hne) he
    obtain ⟨x,hx⟩ := hne
    refine ⟨mul_right_cancel₀ hx ?_, hf⟩
    rw [← he, one_mul, hf (block p q x), keep_invariant, ← hf x]
  · rintro ⟨rfl,hf⟩ z
    rw [one_mul, hf (block p q z), keep_invariant, ← hf z]

/-- Product from the note. Each reversal interchanges the two factors. -/
def band (z w : Y) : Y := (z.1, w.2)

theorem reversal (a b : ℤ) (z w : Y) :
    mirror a b (band z w) = band (mirror a b w) (mirror a b z) := rfl

theorem mirror_twice (a b : ℤ) (z : Y) :
    mirror a b (mirror a b z) = block (a+b) (a+b) z := by
  simp only [mirror, block, lag_add, add_comm]

theorem square_transfer {T : Y → Y} {p q : ℤ} (hs : ∀ z, T (T z) = block p q z)
    (hp : p ≠ 0) (hq : q ≠ 0) {f : Y → ℂ} {c : ℂ}
    (hc : Continuous f) (hne : ∃ z, f z ≠ 0) (he : ∀ z, f (T z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (empty,empty) := by
  have he2 (z) : f (block p q z) = (c*c) * f z := by
    rw [← hs, he, he, mul_assoc]
  have hk := ((block_eigen_iff hc hne).mp he2).2
  have hconst (z) : f z = f (empty,empty) := by simpa [keep, hp, hq] using hk z
  obtain ⟨x,hx⟩ := hne
  refine ⟨mul_right_cancel₀ hx ?_, hconst⟩
  rw [← he, one_mul, hconst (T x), hconst x]

theorem mirror_rigid {a b : ℤ} (hab : a+b ≠ 0) {f : Y → ℂ} {c : ℂ}
    (hc : Continuous f) (hne : ∃ z, f z ≠ 0)
    (he : ∀ z, f (mirror a b z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (empty,empty) :=
  square_transfer (mirror_twice a b) hab hab hc hne he

def bit (b : Bool) : ℂ := if b then 1 else 0
def alternating (a : ℤ) (z : Y) : ℂ := bit (z.1 0) - bit (z.2 a)

theorem alternating_continuous (a : ℤ) : Continuous (alternating a) := by
  have hb : Continuous bit := continuous_of_discreteTopology
  exact (hb.comp ((continuous_apply 0).comp continuous_fst)).sub
    (hb.comp ((continuous_apply a).comp continuous_snd))

theorem alternating_mode {a b : ℤ} (hab : a+b = 0) (z : Y) :
    alternating a (mirror a b z) = (-1) * alternating a z := by
  simp [alternating, mirror, lag, hab]

/-- Existence of a continuous eigenfunction with eigenvalue c for any reversal. -/
theorem mirror_spectrum (a b : ℤ) (c : ℂ) :
    (∃ f : Y → ℂ, Continuous f ∧ (∃ z, f z ≠ 0) ∧ (∀ z, f (mirror a b z) = c * f z)) ↔
      c = 1 ∨ (a+b = 0 ∧ c = -1) := by
  constructor
  · rintro ⟨f,hc,hne,he⟩
    by_cases hab : a+b = 0
    · obtain ⟨x,hx⟩ := hne
      have hs : c ^ 2 = 1 := by
        apply mul_right_cancel₀ hx
        rw [sq, mul_assoc, ← he, ← he, mirror_twice, hab, one_mul]
        simp [block, lag_zero]
      exact (sq_eq_one_iff.mp hs).imp_right (fun h => ⟨hab,h⟩)
    · exact Or.inl (mirror_rigid hab hc hne he).1
  · rintro (rfl | ⟨hab,rfl⟩)
    · exact ⟨fun _ => 1, continuous_const, ⟨(empty,empty), one_ne_zero⟩, fun _ => (one_mul _).symm⟩
    · exact ⟨alternating a, alternating_continuous a,
        ⟨(fun _ => true, empty), by simp [alternating, bit, empty]⟩, alternating_mode hab⟩

theorem witness_eigen_iff {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hne : ∃ z, f z ≠ 0) :
    (∀ z, f (word 60 20 z) = c * f z) ↔ c = 1 ∧ ∀ z, f z = f (empty,z.2) := by
  change (∀ z, f (block (-120) 0 z) = c * f z) ↔ _
  rw [block_eigen_iff hc hne]
  simp [keep]

#print axioms keep_invariant
#print axioms onto_block
#print axioms eigen_norm
#print axioms block_powers
#print axioms moving_invariant
#print axioms moving_constant
#print axioms factors_through_keep
#print axioms block_eigen_iff
#print axioms reversal
#print axioms mirror_twice
#print axioms square_transfer
#print axioms mirror_rigid
#print axioms alternating_continuous
#print axioms alternating_mode
#print axioms mirror_spectrum
#print axioms witness_eigen_iff
end TwoLeg
