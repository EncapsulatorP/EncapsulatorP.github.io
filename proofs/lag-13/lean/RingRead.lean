import Crossing

/-! Recover whole window counts using the multiplicative envelope.
The integer comparison in 'count_of_height' is a separate hypothesis. -/
noncomputable section
namespace TopLag

def readCount (n : ℕ) (s h : ℝ) : ℕ :=
  ⌊(((n : ℝ) - inverse h / s) * Real.log 2) / Real.log 6⌋₊

theorem count_of_height {s : ℝ} (hs : 0 < s) {x y n j : ℕ}
    (hx : 0 < x) (hy : 0 < y)
    (hl : 6^j*x ≤ 2^n*y) (hu : 2^n*y < 6^(j+1)*x) :
    readCount n s (height s x y) = j := by
  have h₂ : Real.log 2 ≠ 0 := (Real.log_pos (by norm_num : (1 : ℝ) < 2)).ne'
  have h₆ : 0 < Real.log 6 := Real.log_pos (by norm_num : (1 : ℝ) < 6)
  have hx' : (0 : ℝ) < x := by exact_mod_cast hx
  have hy' : (0 : ℝ) < y := by exact_mod_cast hy
  have ha := Real.log_le_log (x := (6 : ℝ)^j*x) (y := (2 : ℝ)^n*y)
    (by positivity) (by exact_mod_cast hl)
  have hb := Real.log_lt_log (x := (2 : ℝ)^n*y) (y := (6 : ℝ)^(j+1)*x)
    (by positivity) (by exact_mod_cast hu)
  rw [Real.log_mul (by positivity) hx'.ne', Real.log_mul (by positivity) hy'.ne',
      Real.log_pow, Real.log_pow] at ha
  rw [Real.log_mul (by positivity) hy'.ne', Real.log_mul (by positivity) hx'.ne',
      Real.log_pow, Real.log_pow, Nat.cast_succ] at hb
  have e : ((n : ℝ) - inverse (height s x y) / s) * Real.log 2 =
      (n : ℝ)*Real.log 2 + Real.log y - Real.log x := by
    rw [height, inverse_tanh]
    field_simp [hs.ne', h₂]
    ring
  rw [readCount, e]
  have hl' : (j : ℝ) ≤ ((n : ℝ)*Real.log 2 + Real.log y - Real.log x) / Real.log 6 :=
    (le_div_iff₀ h₆).mpr (by linarith)
  apply (Nat.floor_eq_iff ((Nat.cast_nonneg j).trans hl')).mpr
  exact ⟨hl', (div_lt_iff₀ h₆).mpr (by linarith)⟩

theorem count_fails_19 :
    odds 19 1 = 7 ∧ 6 ^ (odds 19 1 + 1) * 1 ≤ 2^19 * step^[19] 1 := by decide

theorem lag23_collision (s : ℝ) :
    odds 23 3 = 8 ∧ odds 23 39 = 9 ∧
      height s 3 (step^[23] 3) = height s 39 (step^[23] 39) := by
  refine ⟨by decide,by decide,?_⟩
  rw [show step^[23] 3 = 4 by decide, show step^[23] 39 = 52 by decide]
  norm_num [height]
  rw [← Real.log_div (by norm_num : (3 : ℝ) ≠ 0) (by norm_num : (4 : ℝ) ≠ 0),
      ← Real.log_div (by norm_num : (39 : ℝ) ≠ 0) (by norm_num : (52 : ℝ) ≠ 0)]
  norm_num

#print axioms count_of_height
#print axioms count_fails_19
#print axioms lag23_collision
end TopLag
