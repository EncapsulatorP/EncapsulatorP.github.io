import Mathlib.NumberTheory.LSeries.Dirichlet
import Mathlib.Tactic.Ring
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Positivity
import Mathlib.Tactic.NormNum

/-! Recover the growth quotient from two normalized Hopf heights.
a,b denote values at t,t+τ and c,d at t+3,t+τ+3. The two heights
have been divided by their respective shell radii. -/
noncomputable section
namespace TopLag

def height (s x y : ℝ) : ℝ :=
  Real.tanh (s * (Real.log x - Real.log y) / Real.log 2)

def inverse (h : ℝ) : ℝ := Real.log ((1 + h) / (1 - h)) / 2

def readRatio (s h₀ h₃ : ℝ) : ℝ :=
  Real.exp ((inverse h₃ - inverse h₀) * Real.log 2 / s)

theorem inverse_tanh (x : ℝ) : inverse (Real.tanh x) = x := by
  have h := (Real.cosh_pos x).ne'
  unfold inverse
  rw [Real.tanh_eq_sinh_div_cosh, ← div_self h, ← add_div, ← sub_div,
    Real.cosh_add_sinh, Real.cosh_sub_sinh, div_div_div_cancel_right₀ h,
    ← Real.exp_sub, Real.log_exp]
  ring

theorem logRatio_height {s a b c d : ℝ} (hs : 0 < s) (ha : 0 < a) (hb : 0 < b)
    (hc : 0 < c) (hd : 0 < d) :
    (inverse (height s c d) - inverse (height s a b)) * Real.log 2 / s =
      Real.log (c*b/(a*d)) := by
  have h₂ : Real.log 2 ≠ 0 := (Real.log_pos (by norm_num : (1 : ℝ) < 2)).ne'
  rw [height, height, inverse_tanh, inverse_tanh,
    Real.log_div (mul_ne_zero hc.ne' hb.ne') (mul_ne_zero ha.ne' hd.ne'),
    Real.log_mul hc.ne' hb.ne', Real.log_mul ha.ne' hd.ne']
  field_simp [hs.ne', h₂]
  ring

theorem readRatio_height {s a b c d : ℝ} (hs : 0 < s) (ha : 0 < a) (hb : 0 < b)
    (hc : 0 < c) (hd : 0 < d) :
    readRatio s (height s a b) (height s c d) = c*b/(a*d) := by
  rw [readRatio, logRatio_height hs ha hb hc hd, Real.exp_log (by positivity)]

/-- Cylinder magnitude for one endpoint. μ is the shared centering in base 2. -/
def mag (s μ x : ℝ) : ℝ := Real.exp (s * (Real.log x / Real.log 2 - μ))

/-- Vertical coordinate before the screen camera, including visit-memory shell R. -/
def shellY (s μ R x y : ℝ) : ℝ :=
  R * ((mag s μ x ^ 2 - mag s μ y ^ 2) / (mag s μ x ^ 2 + mag s μ y ^ 2))

theorem tanh_difference (u v : ℝ) :
    (Real.exp u ^ 2 - Real.exp v ^ 2) / (Real.exp u ^ 2 + Real.exp v ^ 2) =
      Real.tanh (u - v) := by
  have hu : Real.exp u ^ 2 = Real.exp (u + v) * Real.exp (u - v) := by
    rw [sq, ← Real.exp_add, ← Real.exp_add]
    congr 1
    ring
  have hv : Real.exp v ^ 2 = Real.exp (u + v) * Real.exp (-(u - v)) := by
    rw [sq, ← Real.exp_add, ← Real.exp_add]
    congr 1
    ring
  rw [hu, hv, ← mul_sub, ← mul_add, mul_div_mul_left _ _ (Real.exp_pos _).ne',
    Real.tanh_eq_sinh_div_cosh, Real.sinh_eq, Real.cosh_eq,
    div_div_div_cancel_right₀ (by norm_num : (2 : ℝ) ≠ 0)]

theorem shell_height (s μ x y : ℝ) {R : ℝ} (hr : 0 < R) :
    shellY s μ R x y / R = height s x y := by
  rw [shellY, mul_div_cancel_left₀ _ hr.ne', mag, mag, tanh_difference, height]
  congr 1
  ring

theorem readRatio_shell {s R₀ R₃ a b c d : ℝ} (μ : ℝ) (hs : 0 < s)
    (h₀ : 0 < R₀) (h₃ : 0 < R₃)
    (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hd : 0 < d) :
    readRatio s (shellY s μ R₀ a b / R₀) (shellY s μ R₃ c d / R₃) = c*b/(a*d) := by
  rw [shell_height _ _ _ _ h₀, shell_height _ _ _ _ h₃, readRatio_height hs ha hb hc hd]

#print axioms inverse_tanh
#print axioms logRatio_height
#print axioms readRatio_height
#print axioms tanh_difference
#print axioms shell_height
#print axioms readRatio_shell

end TopLag
