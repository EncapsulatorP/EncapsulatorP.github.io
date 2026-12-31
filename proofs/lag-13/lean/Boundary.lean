import TwoLeg
import Returns
import Stationary

/-! Exact return counts and spectrum for the schedules of 29 December.
The fixed-point set consists of full histories, including shorter periods. -/
open Histories
namespace TwoLeg

theorem threshold (n : ℕ) (d : ℤ) :
    (dx n d = 0 ∨ dy n d = 0) ↔ 3 * |d| = (n : ℤ) := by
  simp only [dx, dy, abs_eq_max_neg]
  omega

theorem never_both {n : ℕ} (hn : 0 < n) (d : ℤ) :
    ¬ (dx n d = 0 ∧ dy n d = 0) := by
  unfold dx dy
  omega

theorem total_lag (n : ℕ) (d : ℤ) :
    (dx n d).natAbs + (dy n d).natAbs = 2 * max n (3 * d.natAbs) := by
  unfold dx dy
  omega

abbrev Fix (T : Y → Y) := {z : Y // T z = z}

theorem word_iterates (n : ℕ) (d : ℤ) (k : ℕ) :
    (word n d)^[k] = block (dx n d * (k : ℤ)) (dy n d * (k : ℤ)) := by
  funext z
  exact block_powers _ _ _ z

theorem off_boundary {n k : ℕ} {d : ℤ} (hk : 0 < k) (h : 3 * |d| ≠ (n : ℤ)) :
    Nat.card (Fix ((word n d)^[k])) = 2 ^ (2 * max n (3 * d.natAbs) * k) := by
  have hne := mt (threshold n d).mp h
  have hk' : (k : ℤ) ≠ 0 := by omega
  have hp := mul_ne_zero (not_or.mp hne).1 hk'
  have hq := mul_ne_zero (not_or.mp hne).2 hk'
  rw [word_iterates]
  refine (fixed_pair_card hp hq).trans ?_
  rw [Int.natAbs_mul, Int.natAbs_mul, Int.natAbs_natCast, ← add_mul, total_lag]

theorem on_boundary {n : ℕ} {d : ℤ} (h : 3 * |d| = (n : ℤ)) (k : ℕ) :
    Uncountable (Fix ((word n d)^[k])) := by
  rw [word_iterates]
  apply fixed_pair_uncountable
  rcases (threshold n d).mpr h with h | h
  · exact Or.inl (by rw [h, zero_mul])
  · exact Or.inr (by rw [h, zero_mul])

theorem off_boundary_rigid {n : ℕ} {d : ℤ} (h : 3 * |d| ≠ (n : ℤ))
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hne : ∃ z, f z ≠ 0)
    (he : ∀ z, f (word n d z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (empty,empty) := by
  obtain ⟨hp,hq⟩ := not_or.mp (mt (threshold n d).mp h)
  simpa [keep, hp, hq] using (block_eigen_iff hc hne).mp he

theorem odd_rigid (L : List Move) (h : Odd L.length)
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hne : ∃ z, f z ≠ 0)
    (he : ∀ z, f (play L z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (empty,empty) := by
  have hn : -(L.length : ℤ) ≠ 0 := by rw [Nat.odd_iff] at h; omega
  exact square_transfer (fun z => congrFun (odd_square L h) z) hn hn hc hne he

/-- All schedules, of either parity, including the empty schedule. -/
theorem play_spectrum (L : List Move) (c : ℂ) :
    (∃ f : Y → ℂ, Continuous f ∧ (∃ z, f z ≠ 0) ∧ (∀ z, f (play L z) = c * f z)) ↔
      c = 1 := by
  constructor
  · rintro ⟨f,hc,hne,he⟩
    rcases Nat.even_or_odd L.length with h | h
    · obtain ⟨P,_,hp⟩ := even_normal_form L h
      rw [hp] at he
      exact ((block_eigen_iff hc hne).mp he).1
    · exact (odd_rigid L h hc hne he).1
  · rintro rfl
    exact ⟨fun _ => 1, continuous_const, ⟨(empty,empty), one_ne_zero⟩, fun _ => (one_mul _).symm⟩

theorem witness_classification {f : Y → ℂ} {c : ℂ} (hc : Continuous f)
    (hne : ∃ z, f z ≠ 0) :
    (∀ z, f (play (unpack witnessPairs) z) = c * f z) ↔
      c = 1 ∧ ∀ z, f z = f (empty,z.2) := by
  rw [witness_play]
  exact witness_eigen_iff hc hne

theorem witness_counterexample :
    ∃ f : Y → ℂ, Continuous f ∧ (∀ z, f (play (unpack witnessPairs) z) = f z) ∧
      (∃ u v, f u ≠ f v) := by
  refine ⟨fun z => bit (z.2 0), ?_, ?_, (empty,empty), (empty,fun _ => true), ?_⟩
  · exact (continuous_of_discreteTopology (f := bit)).comp
      ((continuous_apply 0).comp continuous_snd)
  · intro z
    rw [witness_play]
    simp [block, lag_zero]
  · simp [empty, bit]

theorem witness_counts :
    Nat.card (Fix (word 60 19)) = 2 ^ 120 ∧
    Uncountable (Fix (play (unpack witnessPairs))) ∧
    Nat.card (Fix (word 60 21)) = 2 ^ 126 := by
  rw [witness_play]
  refine ⟨?_, fixed_pair_uncountable (Or.inr rfl), ?_⟩
  · have hr := off_boundary (n := 60) (d := 19) (k := 1) (by decide) (by decide)
    rw [Function.iterate_one] at hr
    exact hr.trans (congrArg (fun e : ℕ => 2 ^ e) (by decide))
  · have hr := off_boundary (n := 60) (d := 21) (k := 1) (by decide) (by decide)
    rw [Function.iterate_one] at hr
    exact hr.trans (congrArg (fun e : ℕ => 2 ^ e) (by decide))

#print axioms threshold
#print axioms never_both
#print axioms total_lag
#print axioms word_iterates
#print axioms off_boundary
#print axioms on_boundary
#print axioms off_boundary_rigid
#print axioms odd_rigid
#print axioms play_spectrum
#print axioms witness_classification
#print axioms witness_counterexample
#print axioms witness_counts
end TwoLeg
