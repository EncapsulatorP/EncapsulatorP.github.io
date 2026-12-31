import Histories

/-! Every nonzero integer power of the full shift has the same obstruction.
Truncation on the side chosen by the lag gives dense approximations whose
forward iterates converge to the empty history. -/

open Topology Filter
namespace Histories

def lag (p : ℤ) (x : X) : X := fun k => x (k + p)

theorem lag_add (p q : ℤ) (x : X) : lag p (lag q x) = lag (p + q) x := by
  funext k
  simp only [lag, add_assoc]

theorem lag_zero (x : X) : lag 0 x = x := by
  funext k
  simp only [lag, add_zero]

theorem continuous_lag (p : ℤ) : Continuous (lag p) :=
  continuous_pi fun k => continuous_apply (k + p)

/-- Truncate in the direction read by lag p. -/
def cut (p : ℤ) (x : X) (n : ℕ) : X :=
  if 0 ≤ p then stop x n else fun i => if -(n : ℤ) ≤ i then x i else false

theorem cut_limit (p : ℤ) (x : X) : Tendsto (cut p x) atTop (𝓝 x) := by
  by_cases h : 0 ≤ p
  · rw [show cut p x = stop x by funext n; simp only [cut, if_pos h]]
    exact approximation x
  refine tendsto_pi_nhds.mpr fun i => tendsto_const_nhds.congr' ?_
  filter_upwards [eventually_ge_atTop i.natAbs] with n hn
  simp only [cut, if_neg h, if_pos (show -(n : ℤ) ≤ i by omega)]

theorem cut_escape {p : ℤ} (hp : p ≠ 0) (x : X) (n : ℕ) :
    Tendsto (fun k : ℕ => lag (p * (k : ℤ)) (cut p x n)) atTop (𝓝 empty) := by
  refine tendsto_pi_nhds.mpr fun i => tendsto_const_nhds.congr' ?_
  filter_upwards [eventually_ge_atTop (n + i.natAbs + 1)] with k hk
  change false = cut p x n (i + p * (k : ℤ))
  by_cases h : 0 ≤ p
  · have hpk := mul_le_mul_of_nonneg_right (show 1 ≤ p by omega)
      (Int.natCast_nonneg k)
    rw [one_mul] at hpk
    simp only [cut, if_pos h, stop, if_neg (show ¬ i + p * (k : ℤ) ≤ (n : ℤ) by omega)]
  · have hpk := mul_le_mul_of_nonneg_right (show p ≤ -1 by omega)
      (Int.natCast_nonneg k)
    rw [neg_one_mul] at hpk
    simp only [cut, if_neg h, if_neg (show ¬ -(n : ℤ) ≤ i + p * (k : ℤ) by omega)]

theorem lag_invariant_value {p : ℤ} (hp : p ≠ 0) {g : X → ℝ} (hc : Continuous g)
    (hi : ∀ x, g (lag p x) = g x) (x : X) : g x = g empty := by
  have it (u : X) (k : ℕ) : g (lag (p * (k : ℤ)) u) = g u := by
    induction k with
    | zero => simp only [Nat.cast_zero, mul_zero, lag_zero]
    | succ k ih =>
      rw [Nat.cast_succ, mul_add, mul_one, add_comm, ← lag_add, hi, ih]
  have hv (n : ℕ) : g (cut p x n) = g empty := by
    have limit := (hc.tendsto empty).comp (cut_escape hp x n)
    have constant : Tendsto (g ∘ fun k : ℕ => lag (p * (k : ℤ)) (cut p x n))
        atTop (𝓝 (g (cut p x n))) :=
      tendsto_const_nhds.congr' (Eventually.of_forall fun k => (it _ k).symm)
    exact tendsto_nhds_unique constant limit
  have ca : Tendsto (g ∘ cut p x) atTop (𝓝 (g empty)) :=
    tendsto_const_nhds.congr' (Eventually.of_forall fun k => (hv k).symm)
  exact tendsto_nhds_unique ((hc.tendsto x).comp (cut_limit p x)) ca

theorem lag_eigen_constant {p : ℤ} (hp : p ≠ 0) {f : X → ℂ} {c : ℂ}
    (hc : Continuous f) (hu : ‖c‖ = 1) (he : ∀ x, f (lag p x) = c * f x)
    (x : X) : f x = f empty := by
  have hf : f empty = c * f empty := he empty
  let g : X → ℝ := fun y => ‖f y - f empty‖
  have hg : Continuous g := (hc.sub continuous_const).norm
  have inv (u : X) : g (lag p u) = g u := by
    change ‖f (lag p u) - f empty‖ = ‖f u - f empty‖
    rw [he, show c * f u - f empty = c * (f u - f empty) by rw [mul_sub, ← hf],
      norm_mul, hu, one_mul]
  have h := lag_invariant_value hp hg inv x
  simpa [g, sub_eq_zero] using h

theorem lag_eigen_trivial {p : ℤ} (hp : p ≠ 0) {f : X → ℂ} {c : ℂ}
    (hc : Continuous f) (hu : ‖c‖ = 1) (he : ∀ x, f (lag p x) = c * f x)
    (hne : ∃ x, f x ≠ 0) : c = 1 ∧ ∀ x y, f x = f y := by
  have hall (x y) := (lag_eigen_constant hp hc hu he x).trans
    (lag_eigen_constant hp hc hu he y).symm
  obtain ⟨x,hx⟩ := hne
  refine ⟨mul_right_cancel₀ hx ?_, hall⟩
  rw [← he, one_mul, hall (lag p x) x]

#print axioms lag_add
#print axioms lag_zero
#print axioms continuous_lag
#print axioms cut_limit
#print axioms cut_escape
#print axioms lag_invariant_value
#print axioms lag_eigen_constant
#print axioms lag_eigen_trivial
end Histories
