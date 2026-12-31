import HopfRead
import Rare
import Mathlib.Tactic.Linarith

/-! Select a lag by the ideal altitude of the source ring of a rise by two
into the highest possible odd count. For lag 2k+3 that source has k odd inputs and k+3 even
inputs. This is the upper envelope, before the additive 1 corrections. -/
noncomputable section
namespace TopLag

def sourceRatio (k : ℕ) : ℝ := 8 * ((2 : ℝ) / 3) ^ k

def sourceHeight (s : ℝ) (k : ℕ) : ℝ :=
  Real.tanh (s * Real.log (sourceRatio k) / Real.log 2)

theorem source_ratio_eq (k : ℕ) :
    sourceRatio k = (2 : ℝ) ^ (k + 3) / 3 ^ k := by
  rw [sourceRatio, div_pow, pow_add, ← mul_div_assoc]
  ring

theorem source_height_eq (s : ℝ) (k : ℕ) :
    sourceHeight s k = height s (2 ^ (k + 3)) (3 ^ k) := by
  rw [sourceHeight, source_ratio_eq, height, Real.log_div (by positivity) (by positivity)]

theorem source_decreases : Antitone sourceRatio := by
  intro i j h
  exact mul_le_mul_of_nonneg_left
    (pow_le_pow_of_le_one (by norm_num) (by norm_num) h) (by norm_num)

theorem source_five : sourceRatio 5 = 256 / 243 := by norm_num [sourceRatio]

theorem nearest_log {k : ℕ} (hk : k ≠ 5) :
    |Real.log (sourceRatio 5)| < |Real.log (sourceRatio k)| := by
  have h5 : 1 < sourceRatio 5 := by norm_num [source_five]
  rw [abs_of_pos (Real.log_pos h5)]
  apply lt_abs.mpr
  rcases lt_or_gt_of_ne hk with h | h
  · exact Or.inl (Real.log_lt_log (zero_lt_one.trans h5)
      (lt_of_lt_of_le (show sourceRatio 5 < sourceRatio 4 by norm_num [sourceRatio])
        (source_decreases (show k ≤ 4 by omega))))
  · right
    rw [← neg_lt_neg_iff, neg_neg, ← Real.log_inv]
    exact Real.log_lt_log (by unfold sourceRatio; positivity)
      (lt_of_le_of_lt (source_decreases (show 6 ≤ k by omega))
        (show sourceRatio 6 < (sourceRatio 5)⁻¹ by norm_num [sourceRatio]))

theorem tanh_strict : StrictMono Real.tanh := by
  have t (x : ℝ) :
      Real.tanh x = (Real.exp x ^ 2 - 1) / (Real.exp x ^ 2 + 1) := by
    simpa only [Real.exp_zero, one_pow, sub_zero] using (tanh_difference x 0).symm
  intro x y h
  have he := Real.exp_lt_exp.mpr h
  have hs : Real.exp x ^ 2 < Real.exp y ^ 2 := by
    nlinarith [mul_pos (sub_pos.mpr he) (add_pos (Real.exp_pos y) (Real.exp_pos x))]
  rw [t, t, div_lt_div_iff₀ (by positivity) (by positivity)]
  nlinarith

theorem tanh_abs (x : ℝ) : |Real.tanh x| = Real.tanh |x| := by
  rcases le_total 0 x with hx | hx
  · have h := tanh_strict.monotone hx
    rw [Real.tanh_zero] at h
    rw [abs_of_nonneg hx, abs_of_nonneg h]
  · have h := tanh_strict.monotone hx
    rw [Real.tanh_zero] at h
    rw [abs_of_nonpos hx, abs_of_nonpos h, Real.tanh_neg]

/-- For every positive scale, the unique extreme-jump source ring closest
to the equator occurs at k = 5, i.e. lag 13. -/
theorem nearest_source {s : ℝ} (hs : 0 < s) {k : ℕ} (hk : k ≠ 5) :
    |sourceHeight s 5| < |sourceHeight s k| := by
  have h₂ : 0 < Real.log 2 := Real.log_pos (by norm_num)
  rw [sourceHeight, sourceHeight, tanh_abs, tanh_abs, abs_div, abs_div,
    abs_mul, abs_mul, abs_of_pos hs, abs_of_pos h₂]
  exact tanh_strict (div_lt_div_of_pos_right (mul_lt_mul_of_pos_left (nearest_log hk) hs) h₂)

/-- At lag 2k+3 compare the number of odd inputs with the number three
steps later. The increase is two and the destination count is maximal. -/
def topRise (k x : ℕ) : Prop := odds (2*k+3) x = k ∧ odds (2*k+3) (hop x) = k+2

theorem odd_window_bound (k x : ℕ) : odds (2*k+3) x ≤ k+2 := by
  have h := even_window_bound (k+1) (step x)
  change bit x + odds (2*(k+1)) (step x) ≤ k+2
  unfold bit
  omega

/-- Simultaneous optimization over positive starts and all odd lags at
least three. This is about the parity-based envelope of a ring, not the
actual height of an individual orbit point or the fit of the whole cloud. -/
theorem optimum_iff {s : ℝ} (hs : 0 < s) (k x : ℕ) :
    (0 < x ∧ topRise k x ∧ ∀ i y : ℕ, 0 < y → topRise i y →
      |sourceHeight s k| ≤ |sourceHeight s i|) ↔
    2*k+3 = 13 ∧ x % 1024 = 1016 := by
  have hw : topRise 5 1016 := (rare_iff 1016).mpr (by decide)
  constructor
  · rintro ⟨_, hx, hmin⟩
    have he : k = 5 := by
      by_contra hn
      exact not_le.mpr (nearest_source hs hn) (hmin 5 1016 (by decide) hw)
    subst k
    exact ⟨rfl, (rare_iff x).mp hx⟩
  · rintro ⟨hl,hm⟩
    have he : k = 5 := by omega
    subst k
    refine ⟨by omega, (rare_iff x).mpr hm, ?_⟩
    intro i _ _ _
    by_cases hi : i = 5
    · exact hi ▸ le_rfl
    · exact (nearest_source hs hi).le

#print axioms source_ratio_eq
#print axioms source_height_eq
#print axioms source_decreases
#print axioms source_five
#print axioms nearest_log
#print axioms tanh_strict
#print axioms tanh_abs
#print axioms nearest_source
#print axioms odd_window_bound
#print axioms optimum_iff
end TopLag
