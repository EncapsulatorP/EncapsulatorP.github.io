import Aim

/-! Include the additive +1 in the standard map. This selects the actual
source point closest to the equator within the same family of rises. -/
noncomputable section
namespace TopLag

theorem oe_endpoint (k x m : ℕ) (h : x + 1 = 2 ^ (k+2) * m) :
    step^[2*k] x + 1 = 4 * 3^k * m := by
  induction k generalizing x m with
  | zero => exact h
  | succ k ih =>
    rw [pow_succ', mul_assoc] at h
    have h₀ := split_step x
    have ho : bit x = 1 := by unfold bit; omega
    have h₁ := split_step (step x)
    have h₂ : step (step x) + 1 = 2 ^ (k+2) * (3*m) := by
      rw [mul_left_comm]
      omega
    have hir := ih (step (step x)) (3*m) h₂
    rw [Nat.mul_succ, Function.iterate_add_apply]
    change step^[2*k] (step (step x)) + 1 = _
    rw [hir, pow_succ]
    ring

theorem top_endpoint {k x : ℕ} (hr : topRise k x) :
    ∃ m : ℕ, 0 < m ∧ x+8 = 2^(k+5)*m ∧ step^[2*k+3] x + 1 = 4*3^k*m := by
  obtain ⟨m,hm⟩ := (rare_family k x).mp hr
  refine ⟨m, ?_, hm, ?_⟩
  · by_contra! hn
    rw [show m = 0 by omega, mul_zero] at hm
    omega
  have he : 2 ^ (k+5) = 8 * 2 ^ (k+2) := by
    rw [show k+5 = k+2+3 by omega, pow_add, mul_comm, show (2:ℕ)^3 = 8 by decide]
  rw [he, mul_assoc] at hm
  have h₀ := (three_even x).mpr (by omega)
  have h₁ := growth_zero h₀
  rw [Function.iterate_add_apply]
  exact oe_endpoint k (hop x) m (by omega)

theorem later_gap (k : ℕ) (h : 6 ≤ k) :
    1016 * 2^(k+5) < 971 * (4 * 3^k) := by
  induction k, h using Nat.le_induction with
  | base => decide
  | succ k _ ih =>
    rw [show k+1+5 = (k+5)+1 by omega, pow_succ 2 (k+5), pow_succ 3 k]
    omega

theorem actual_gap {k x : ℕ} (hr : topRise k x) (hne : ¬ (k = 5 ∧ x = 1016)) :
    1016 * step^[2*k+3] x < 971 * x ∨ 1016 * x < 971 * step^[2*k+3] x := by
  obtain ⟨m,hm,hx,hy⟩ := top_endpoint hr
  by_cases hl : 6 ≤ k
  · right
    have h := Nat.mul_lt_mul_of_pos_right (later_gap k hl) hm
    rw [mul_assoc, mul_assoc 971, ← hx, ← hy] at h
    omega
  left
  generalize step^[2*k+3] x = y at hy ⊢
  rcases (by omega : k=0 ∨ k=1 ∨ k=2 ∨ k=3 ∨ k=4 ∨ k=5) with
    rfl | rfl | rfl | rfl | rfl | rfl <;> norm_num at hx hy <;> omega

theorem actual_min {s : ℝ} (hs : 0 < s) {k x : ℕ} (hp : 0 < x) (hr : topRise k x)
    (hne : ¬ (k = 5 ∧ x = 1016)) :
    |height s 1016 971| < |height s x (step^[2*k+3] x)| := by
  let y := step^[2*k+3] x
  have hx : (0 : ℝ) < x := by exact_mod_cast hp
  have hy : (0 : ℝ) < y := by
    have hpos (n : ℕ) : 0 < step^[n] x := by
      induction n with
      | zero => exact hp
      | succ n ih => rw [Function.iterate_succ_apply']; exact step_pos ih
    exact_mod_cast hpos (2*k+3)
  have h₀ : (1 : ℝ) < 1016 / 971 := by norm_num
  have hlog : |Real.log (1016 / 971)| < |Real.log ((x : ℝ) / y)| := by
    rw [abs_of_pos (Real.log_pos h₀)]
    apply lt_abs.mpr
    rcases actual_gap hr hne with h | h
    · left
      apply Real.log_lt_log (zero_lt_one.trans h₀)
      rw [div_lt_div_iff₀ (by norm_num) hy, mul_comm (x : ℝ)]
      exact_mod_cast h
    · right
      rw [← Real.log_inv, inv_div]
      apply Real.log_lt_log (zero_lt_one.trans h₀)
      rw [div_lt_div_iff₀ (by norm_num) hx, mul_comm (y : ℝ)]
      exact_mod_cast h
  have h₂ : 0 < Real.log 2 := Real.log_pos (by norm_num)
  rw [height, height, tanh_abs, tanh_abs, abs_div, abs_div,
    abs_mul, abs_mul, abs_of_pos hs, abs_of_pos h₂,
    ← Real.log_div (by norm_num : (1016:ℝ) ≠ 0) (by norm_num : (971:ℝ) ≠ 0),
    ← Real.log_div hx.ne' hy.ne']
  exact tanh_strict (div_lt_div_of_pos_right (mul_lt_mul_of_pos_left hlog hs) h₂)

theorem actual_witness :
    topRise 5 1016 ∧ step^[13] 1016 = 971 := by
  exact ⟨(rare_iff 1016).mpr (by decide), by decide⟩

#print axioms oe_endpoint
#print axioms top_endpoint
#print axioms later_gap
#print axioms actual_gap
#print axioms actual_min
#print axioms actual_witness
end TopLag
