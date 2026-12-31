import Mathlib.Topology.Algebra.Ring.Real
import Mathlib.Topology.Order.IntermediateValue
import Mathlib.Analysis.SpecificLimits.Basic
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.NormNum
import Mathlib.Tactic.Ring
import Mathlib.Data.Real.Archimedean

/-!
# Water-Bear Ring Pirate · When a stable orbit disappears
Lean 4.19.0 with mathlib v4.19.0. The single source file is self-contained
apart from the standard imports above.

The model is the real logistic map with the Wansun binary mask at
Start r = 2.8, no reflection and no reversal. Grid cells are half open.
The stopping index counts resolution, not elapsed logistic time.

Start at the bottom with WaterBear.water_bear_ring_pirate and
WaterBear.separating_parameter. WaterBear.stable_cycle and
WaterBear.geometric prove attraction throughout the whole interval.
WaterBear.original_left, WaterBear.original_right and
WaterBear.first_miss_92 verify the finite examples exactly.
-/


/-! ## Base -/

namespace WaterBear

def f (r x : ℝ) := r * x * (1 - x)
def F (r x : ℝ) := f r (f r (f r x))

def Params (r : ℝ) := 383 / 100 ≤ r ∧ r ≤ 1533 / 400
def Box (x : ℝ) := 49 / 100 ≤ x ∧ x ≤ 51 / 100

theorem half_mem : Box (1 / 2) := by norm_num [Box]

end WaterBear

/-! ## Mask -/

/-!
# Exact dyadic observation of a Wansun cell

The normalized row and cross-strip coordinate both lie in [0,1).
Using floors fixes the right-hand cell at a dyadic boundary.
-/

namespace WaterBear

noncomputable def cell (k : ℕ) (x : ℝ) : ℕ := ⌊(2 : ℝ)^k * x⌋₊

/-- Every one-bit in the column must also be present in the row. -/
def Hit (k : ℕ) (a x : ℝ) : Prop := (cell k a &&& cell k x) = cell k x

theorem cell_of_bounds {k : ℕ} {x : ℝ} {n : ℕ}
    (hl : (n : ℝ) ≤ (2 : ℝ)^k * x) (hu : (2 : ℝ)^k * x < (n : ℝ) + 1) :
    cell k x = n :=
  Nat.floor_eq_on_Ico n _ ⟨hl, hu⟩

/-- Ignoring the low bits gives the address at the coarser scale. -/
theorem cell_prefix (k d : ℕ) (x : ℝ) :
    cell (k + d) x / 2 ^ d = cell k x := by
  unfold cell
  rw [← Nat.floor_div_natCast, Nat.cast_pow, Nat.cast_ofNat, pow_add]
  have hp : (2 : ℝ)^d ≠ 0 := pow_ne_zero _ (by norm_num)
  rw [mul_right_comm, mul_div_cancel_right₀ _ hp]

/-- A forbidden prefix can never be repaired by increasing the depth. -/
theorem hit_mono {a x : ℝ} {k j : ℕ} (_ha : 0 ≤ a) (_hx : 0 ≤ x)
    (h : k ≤ j) (hj : Hit j a x) : Hit k a x := by
  obtain ⟨d, rfl⟩ := Nat.exists_eq_add_of_le h
  unfold Hit at *
  have hp := congrArg (fun n : ℕ => n / 2 ^ d) hj
  simp only [Nat.and_div_two_pow, cell_prefix] at hp
  exact hp

theorem cell_half (m : ℕ) : cell (m+1) (1/2) = 2^m := by
  unfold cell
  have e : (2 : ℝ)^(m+1) * (1/2) = ↑((2 : ℕ)^m) := by
    rw [Nat.cast_pow, Nat.cast_ofNat, pow_succ]
    ring
  rw [e, Nat.floor_natCast]

/-- The centre belongs to the upper half. The high bit is always set
in any Wansun row, so the centre is visible at every positive depth. -/
theorem hit_half {a : ℝ} (ha : 1/2 ≤ a) (hb : a < 1) {k : ℕ} (hk : 1 ≤ k) :
    Hit k a (1/2) := by
  cases k with
  | zero => omega
  | succ m =>
    have h1 : cell 1 a = 1 := by
      apply cell_of_bounds <;> norm_num <;> linarith
    have hp : cell (m + 1) a / 2 ^ m = 1 := by
      rw [Nat.add_comm m 1, cell_prefix, h1]
    have ht : (cell (m+1) a).testBit m = true := by
      rw [Nat.testBit_to_div_mod, hp]
      decide
    unfold Hit
    rw [cell_half]
    apply Nat.eq_of_testBit_eq
    intro i
    by_cases hi : m = i
    · subst i
      simp [Nat.testBit_and, ht]
    · simp [Nat.testBit_and, Nat.testBit_two_pow_of_ne hi]

/-- A finite admissible prefix extends through every depth when the
two real coordinates have identical binary tails after that prefix.
The scaled difference condition handles dyadic endpoints using floors. -/
theorem hit_same_tail {a x : ℝ} {p m : ℕ} (hx : 0 ≤ x) (hp : Hit p a x)
    (hm : (2 : ℝ)^p * a = (2 : ℝ)^p * x + (m : ℝ)) (k : ℕ) : Hit k a x := by
  rcases le_total k p with h | h
  · have ha : 0 ≤ a := by
      by_contra! hneg
      have hneg' := mul_neg_of_pos_of_neg (show 0 < (2 : ℝ)^p by positivity) hneg
      rw [hm] at hneg'
      exact (not_lt.mpr (by positivity)) hneg'
    exact hit_mono ha hx h hp
  obtain ⟨d, rfl⟩ := Nat.exists_eq_add_of_le h
  have e : cell (p+d) a = cell (p+d) x + m * 2^d := by
    have escale : (2 : ℝ)^(p+d) * a = (2 : ℝ)^(p+d) * x + ↑(m * 2^d : ℕ) := by
      rw [Nat.cast_mul, Nat.cast_pow, Nat.cast_ofNat, pow_add,
          mul_right_comm ((2 : ℝ)^p) _ a, hm]
      ring
    unfold cell
    rw [escale, Nat.floor_add_natCast (by positivity)]
  have low : cell (p+d) a % 2^d = cell (p+d) x % 2^d := by
    rw [e, Nat.add_mul_mod_self_right]
  unfold Hit at *
  calc
    _ = _ := (Nat.div_add_mod (cell (p+d) a &&& cell (p+d) x) (2^d)).symm
    _ = _ := by
      rw [Nat.and_div_two_pow, Nat.and_mod_two_pow, cell_prefix, cell_prefix, hp,
        low, Nat.and_self, ← cell_prefix p d x]
      exact Nat.div_add_mod _ _

/-- Prefix 1110111 admits 1000000. A shared tail gives a non-boundary
example surviving arbitrary refinement. -/
theorem hit_tail {a x : ℝ} (ha : 119/128 ≤ a) (hb : a < 120/128)
    (hx : x = a - 55/128) {k : ℕ} (_hk : 1 ≤ k) : Hit k a x := by
  have hpa : cell 7 a = 119 := by
    apply cell_of_bounds <;> norm_num <;> linarith
  have hpx : cell 7 x = 64 := by
    apply cell_of_bounds <;> norm_num <;> linarith
  have hp : Hit 7 a x := by
    unfold Hit
    rw [hpa, hpx]
    decide
  exact hit_same_tail (m := 55) (by linarith) hp (by norm_num; linarith) k

end WaterBear

/-! ## Trapping -/

/-!
# Uniform attraction of a three-cycle

Every parameter in the full closed interval [3.83, 3.8325] has an attracting
period-three orbit.  An invariant interval contains the critical seed.  The
secant identity proves a uniform contraction for the third iterate throughout
the interval, without rounding or derivative estimates.
-/

namespace WaterBear

private theorem param_bounds {r : ℝ} (hr : Params r) : 0 ≤ r ∧ r ≤ 384 / 100 := by
  obtain ⟨a, b⟩ := hr
  constructor <;> linarith

theorem first_box {r x : ℝ} (hr : Params r) (hx : Box x) :
    9571 / 10000 ≤ f r x ∧ f r x ≤ 1533 / 1600 := by
  have hp := (param_bounds hr).1
  obtain ⟨ha, hb⟩ := hx
  rw [f, mul_assoc]
  have h₁ : 2499 / 10000 ≤ x * (1 - x) := by
    linarith [mul_nonneg (sub_nonneg.mpr ha) (sub_nonneg.mpr hb)]
  have h₂ : x * (1 - x) ≤ 1 / 4 := by linarith [sq_nonneg (x - 1 / 2)]
  constructor
  · have := mul_le_mul hr.1 h₁ (by norm_num) hp
    linarith
  · have := mul_le_mul hr.2 h₂ (by linarith) (by norm_num)
    linarith

theorem second_box {r x : ℝ} (hr : Params r) (hx : Box x) :
    153 / 1000 ≤ f r (f r x) ∧ f r (f r x) ≤ 158 / 1000 := by
  have hp := (param_bounds hr).1
  obtain ⟨ha, hb⟩ := first_box hr hx
  generalize f r x = y at *
  rw [f, mul_assoc]
  have h₁ : (1533 / 1600 : ℝ) * (1 - 1533 / 1600) ≤ y * (1 - y) := by
    have hh : 0 ≤ y + 1533 / 1600 - 1 := by linarith
    linarith [mul_nonneg (sub_nonneg.mpr hb) hh]
  have h₂ : y * (1 - y) ≤ 9571 / 10000 * (1 - 9571 / 10000) := by
    have hh : 0 ≤ y + 9571 / 10000 - 1 := by linarith
    linarith [mul_nonneg (sub_nonneg.mpr ha) hh]
  constructor
  · have := mul_le_mul hr.1 h₁ (by norm_num) hp
    linarith
  · have := mul_le_mul hr.2 h₂ (by linarith) (by norm_num)
    linarith

theorem trap_strict {r x : ℝ} (hr : Params r) (hx : Box x) :
    49 / 100 < F r x ∧ F r x < 51 / 100 := by
  have hp := (param_bounds hr).1
  obtain ⟨ha, hb⟩ := second_box hr hx
  unfold F
  generalize f r (f r x) = y at *
  rw [f, mul_assoc]
  have h₁ : (153 / 1000 : ℝ) * (1 - 153 / 1000) ≤ y * (1 - y) := by
    have hh : 0 ≤ 1 - 153 / 1000 - y := by linarith
    linarith [mul_nonneg (sub_nonneg.mpr ha) hh]
  have h₂ : y * (1 - y) ≤ 158 / 1000 * (1 - 158 / 1000) := by
    have hh : 0 ≤ 1 - 158 / 1000 - y := by linarith
    linarith [mul_nonneg (sub_nonneg.mpr hb) hh]
  constructor
  · have := mul_le_mul hr.1 h₁ (by norm_num) hp
    linarith
  · have := mul_le_mul hr.2 h₂ (by linarith) (by norm_num)
    linarith

theorem trap {r x : ℝ} (hr : Params r) (hx : Box x) : Box (F r x) :=
  ⟨(trap_strict hr hx).1.le, (trap_strict hr hx).2.le⟩

theorem f_continuous (r : ℝ) : Continuous (f r) :=
  (continuous_const.mul continuous_id).mul (continuous_const.sub continuous_id)

theorem F_continuous (r : ℝ) : Continuous (F r) :=
  (f_continuous r).comp ((f_continuous r).comp (f_continuous r))

theorem cycle_exists {r : ℝ} (hr : Params r) : ∃ x : ℝ, Box x ∧ F r x = x := by
  let g := fun x => F r x - x
  have hc : Continuous g := (F_continuous r).sub continuous_id
  have h : (49 / 100 : ℝ) ≤ 51 / 100 := by norm_num
  have h₁ : g (51 / 100) ≤ 0 := sub_nonpos.mpr (trap hr ⟨h, le_rfl⟩).2
  have h₂ : 0 ≤ g (49 / 100) := sub_nonneg.mpr (trap hr ⟨le_rfl, h⟩).1
  obtain ⟨x, hx, hfx⟩ := intermediate_value_Icc' h hc.continuousOn
    (show (0 : ℝ) ∈ Set.Icc (g (51 / 100)) (g (49 / 100)) from ⟨h₁, h₂⟩)
  exact ⟨x, hx, sub_eq_zero.mp hfx⟩


private theorem secant {r x y c : ℝ} (hr : Params r)
    (h : |1 - x - y| ≤ c) :
    |f r x - f r y| ≤ (384 / 100 * c) * |x - y| := by
  have he : f r x - f r y = r * (1 - x - y) * (x - y) := by unfold f; ring
  rw [he, abs_mul, abs_mul, abs_of_nonneg (param_bounds hr).1]
  exact mul_le_mul_of_nonneg_right
    (mul_le_mul (param_bounds hr).2 h (abs_nonneg _) (by norm_num)) (abs_nonneg _)

theorem contraction {r x y : ℝ} (hr : Params r) (hx : Box x) (hy : Box y) :
    |F r x - F r y| ≤ 3 / 4 * |x - y| := by
  have a : |1 - x - y| ≤ 2 / 100 := by
    apply abs_le.mpr
    constructor <;> linarith only [hx.1, hx.2, hy.1, hy.2]
  have b : |1 - f r x - f r y| ≤ 92 / 100 := by
    obtain ⟨a₁, a₂⟩ := first_box hr hx
    obtain ⟨b₁, b₂⟩ := first_box hr hy
    apply abs_le.mpr
    constructor <;> linarith only [a₁, a₂, b₁, b₂]
  have c : |1 - f r (f r x) - f r (f r y)| ≤ 70 / 100 := by
    obtain ⟨a₁, a₂⟩ := second_box hr hx
    obtain ⟨b₁, b₂⟩ := second_box hr hy
    apply abs_le.mpr
    constructor <;> linarith only [a₁, a₂, b₁, b₂]
  have ab := (secant hr b).trans (mul_le_mul_of_nonneg_left (secant hr a) (by norm_num))
  have abc := (secant hr c).trans (mul_le_mul_of_nonneg_left ab (by norm_num))
  refine abc.trans ?_
  rw [← mul_assoc, ← mul_assoc]
  exact mul_le_mul_of_nonneg_right (by norm_num) (abs_nonneg _)

theorem cycle_unique {r x y : ℝ} (hr : Params r) (hx : Box x) (hy : Box y)
    (px : F r x = x) (py : F r y = y) : x = y := by
  have h := contraction hr hx hy
  rw [px, py] at h
  exact sub_eq_zero.mp (abs_eq_zero.mp (by linarith [abs_nonneg (x-y)]))

/-- The first two iterates miss the seed, and the third returns exactly. -/
theorem period_three {r x : ℝ} (hr : Params r) (hx : Box x) (px : F r x = x) :
    f r x ≠ x ∧ f r (f r x) ≠ x ∧ f r (f r (f r x)) = x := by
  refine ⟨?_, ?_, px⟩
  · linarith only [(first_box hr hx).1, hx.2]
  · linarith only [(second_box hr hx).2, hx.1]


theorem iterate_box {r y : ℝ} (hr : Params r) (hy : Box y) (n : ℕ) :
    Box ((F r)^[n] y) := by
  induction n with
  | zero => exact hy
  | succ n ih =>
    rw [Function.iterate_succ_apply']
    exact trap hr ih

/-- Explicit error bound for any seed in the interval. -/
theorem geometric {r x y : ℝ} (hr : Params r) (hx : Box x) (hy : Box y)
    (px : F r x = x) (n : ℕ) :
    |(f r)^[3 * n] y - x| ≤ (3 / 4 : ℝ) ^ n * |y - x| := by
  rw [Function.iterate_mul]
  change |(F r)^[n] y - x| ≤ _
  induction n with
  | zero => simp
  | succ n ih =>
    rw [Function.iterate_succ_apply', pow_succ', mul_assoc]
    have h := contraction hr (iterate_box hr hy n) hx
    rw [px] at h
    exact h.trans (mul_le_mul_of_nonneg_left ih (by norm_num))

/-- The entire box, in particular 1/2, is in the basin of this cycle. -/
theorem attraction {r x y : ℝ} (hr : Params r) (hx : Box x) (hy : Box y)
    (px : F r x = x) :
    Filter.Tendsto (fun n : ℕ => (f r)^[3 * n] y) Filter.atTop (nhds x) := by
  apply tendsto_iff_dist_tendsto_zero.mpr
  simp only [Real.dist_eq]
  refine squeeze_zero (fun _ => abs_nonneg _) (geometric hr hx hy px) ?_
  have h := tendsto_pow_atTop_nhds_zero_of_lt_one
    (show (0 : ℝ) ≤ 3 / 4 by norm_num) (by norm_num)
  simpa using h.mul_const |y - x|

/-- Simultaneous period and neighborhood attraction for all three phases. -/
theorem stable_cycle {r : ℝ} (hr : Params r) :
    ∃ x : ℝ, Box x ∧ F r x = x ∧ f r x ≠ x ∧ f r (f r x) ≠ x ∧
      49 / 100 < x ∧ x < 51 / 100 ∧
      ∀ y : ℝ, Box y → ∀ j : ℕ,
        Filter.Tendsto (fun n : ℕ => (f r)^[3 * n + j] y)
          Filter.atTop (nhds ((f r)^[j] x)) := by
  obtain ⟨x, hx, px⟩ := cycle_exists hr
  have hi := trap_strict hr hx
  rw [px] at hi
  obtain ⟨p₁, p₂, _⟩ := period_three hr hx px
  refine ⟨x, hx, px, p₁, p₂, hi.1, hi.2, ?_⟩
  intro y hy j
  have ht := ((f_continuous r).iterate j).tendsto x
  have hc := ht.comp (attraction hr hx hy px)
  simpa only [Function.comp_def, add_comm (3 * _) j, Function.iterate_add_apply] using hc

end WaterBear

/-! ## Branch -/

namespace WaterBear

/-! ## Parameter sensitivity -/

private theorem weight_bounds {x : ℝ} (h : 0 ≤ x ∧ x ≤ 1) :
    0 ≤ x * (1-x) ∧ x * (1-x) ≤ 1 / 4 :=
  ⟨mul_nonneg h.1 (sub_nonneg.mpr h.2), by linarith [sq_nonneg (x - 1 / 2)]⟩

private theorem step_sec {s r x y a : ℝ} (e : x - y = (r - s) * a) :
    f r x - f s y = (r-s) * (x*(1-x) + s*(1-x-y)*a) := by
  calc f r x - f s y = (r-s) * (x*(1-x)) + s*(1-x-y)*(x-y) := by unfold f;ring
       _ = _ := by rw [e];ring

theorem params_sec {s r x : ℝ} (hs : Params s) (hr : Params r) (hx : Box x)
    (le : s ≤ r) :
    -3 * (r-s) ≤ F r x - F s x ∧ F r x - F s x ≤ -(r-s) := by
  have p := weight_bounds (x := x) (by constructor <;> linarith only [hx.1, hx.2])
  have hx' : 24 / 100 ≤ x * (1 - x) := by
    linarith [mul_nonneg (sub_nonneg.mpr hx.1) (sub_nonneg.mpr hx.2)]
  have fr : f r x - f s x = (r-s) * (x*(1-x)) := by unfold f;ring
  have hr₁ := first_box hr hx
  have hs₁ := first_box hs hx
  have hr₂ := second_box hr hx
  have hs₂ := second_box hs hx
  let a := f r x
  let b := f s x
  let c := f r a
  let d := f s b
  let e := a*(1-a) + s*(1-a-b)*(x*(1-x))
  have q : 0 ≤ a * (1-a) ∧ a * (1-a) ≤ 5 / 100 := by
    have ha : 95 / 100 ≤ a := by unfold a; linarith only [hr₁.1]
    have hb : a ≤ 1 := by unfold a; linarith only [hr₁.2]
    have h := mul_le_mul_of_nonneg_right hb (sub_nonneg.mpr hb)
    exact ⟨mul_nonneg (by linarith) (sub_nonneg.mpr hb), by linarith⟩
  have t : 0 ≤ c*(1-c) ∧ c*(1-c) ≤ 1 / 4 :=
    weight_bounds (by unfold c a; constructor <;> linarith only [hr₂.1, hr₂.2])
  have h₁ : 33 / 10 ≤ s * (a + b - 1) ∧ s * (a + b - 1) ≤ 4 := by
    have z : 9 / 10 ≤ a + b - 1 := by unfold a b;linarith only [hr₁.1, hs₁.1]
    have w : a + b - 1 ≤ 1 := by unfold a b;linarith only [hr₁.2, hs₁.2]
    constructor
    · exact le_trans (by norm_num : (33:ℝ)/10 ≤ 383/100 * (9/10))
        (mul_le_mul hs.1 z (by norm_num) (by linarith only [hs.1]))
    · exact le_trans (mul_le_mul hs.2 w (by linarith only [z]) (by norm_num)) (by norm_num)
  have h₂ : 25 / 10 ≤ s * (1-c-d) ∧ s * (1-c-d) ≤ 3 := by
    have z : 67 / 100 ≤ 1-c-d := by unfold c d a b;linarith only [hr₂.2, hs₂.2]
    have w : 1-c-d ≤ 7/10 := by unfold c d a b;linarith only [hr₂.1, hs₂.1]
    constructor
    · exact le_trans (by norm_num : (25:ℝ)/10 ≤ 383/100 * (67/100))
        (mul_le_mul hs.1 z (by norm_num) (by linarith only [hs.1]))
    · exact le_trans (mul_le_mul hs.2 w (by linarith only [z]) (by norm_num)) (by norm_num)
  have h₃ : 7 / 10 ≤ -e ∧ -e ≤ 1 := by
    have em : -e = s*(a+b-1)*(x*(1-x)) - a*(1-a) := by unfold e;ring
    rw [em]
    constructor
    · linarith only [q.2, mul_le_mul h₁.1 hx' (by norm_num) (by linarith only [h₁.1])]
    · linarith only [q.1, mul_le_mul h₁.2 p.2 p.1 (by norm_num)]
  have h₄ : -3 ≤ c*(1-c) + s*(1-c-d)*e ∧ c*(1-c) + s*(1-c-d)*e ≤ -1 := by
    have en : 0 ≤ -e := le_trans (by norm_num) h₃.1
    have sn : 0 ≤ s * (1-c-d) := le_trans (by norm_num) h₂.1
    have hi := mul_le_mul h₂.2 h₃.2 en (by norm_num)
    have lo := mul_le_mul h₂.1 h₃.1 (by norm_num) sn
    rw [mul_neg] at hi lo
    constructor
    · linarith only [t.1, hi]
    · exact le_trans (add_le_add t.2 (le_neg.mpr lo)) (by norm_num)
  have eq : F r x - F s x = (r-s) * (c*(1-c) + s*(1-c-d)*e) :=
    step_sec (step_sec fr)
  rw [eq]
  constructor
  · rw [mul_comm (-3)]
    exact mul_le_mul_of_nonneg_left h₄.1 (sub_nonneg.mpr le)
  · simpa using mul_le_mul_of_nonneg_left h₄.2 (sub_nonneg.mpr le)

/-- The attracting point in the central box moves strictly left, at a controlled rate. -/
theorem branch_bounds {s r x y : ℝ} (hs : Params s) (hr : Params r)
    (hx : Box x) (hy : Box y) (px : F s x = x) (py : F r y = y) (h : s ≤ r) :
    (r-s)/2 ≤ x-y ∧ x-y ≤ 12*(r-s) := by
  have h₁ := abs_le.mp (contraction hr hx hy)
  have h₂ := params_sec hs hr hx h
  rw [px] at h₂
  rw [py] at h₁
  rcases le_total y x with h₃ | h₃
  · rw [abs_of_nonneg (sub_nonneg.mpr h₃)] at h₁
    constructor <;> linarith only [h, h₁.1, h₁.2, h₂.1, h₂.2]
  · rw [abs_of_nonpos (sub_nonpos.mpr h₃)] at h₁
    constructor <;> linarith only [h, h₁.1, h₁.2, h₂.1, h₂.2]

end WaterBear

/-! ## Dyadic -/

/-!
# Eventual loss on terminating binary rows
A dyadic row has a zero tail. A point that passes every prefix of such
a row must also terminate at or before the very same bit.
-/

namespace WaterBear

noncomputable def row (r : ℝ) : ℝ := (5 * r - 8) / 12

theorem row_formula (r : ℝ) :
    row r = 1/2 + (r - 28/10) / (2 * (4 - 28/10)) := by
  unfold row
  ring

def Dyadic (x : ℝ) : Prop := ∃ i j : ℕ, x * (2:ℝ)^i = (j:ℝ)
def Visible (r x : ℝ) (k : ℕ) : Prop := Hit k (row r) x
def Forever (r x : ℝ) : Prop := ∀ k : ℕ, 1 ≤ k → Visible r x k

theorem row_bounds {r : ℝ} (hr : Params r) :
    1/2 ≤ row r ∧ row r < 1 := by
  unfold row
  constructor <;> linarith [hr.1, hr.2]

theorem hit_subprefix {r x : ℝ} {k j : ℕ} (hr : Params r) (hx : 0 ≤ x)
    (h : k ≤ j) (hj : Visible r x j) : Visible r x k :=
  hit_mono (by linarith [(row_bounds hr).1]) hx h hj

theorem tail_zeros {i d j : ℕ} {a x : ℝ} (ha : a * (2:ℝ)^i = (j:ℝ))
    (hh : Hit (i + d) a x) : cell (i+d) x = 2^d * cell i x := by
  have hu : cell (i+d) a = 2^d * j := by
    unfold cell
    rw [show (2:ℝ)^(i+d) * a = ↑((2:ℕ)^d*j) from by
      rw [pow_add, Nat.cast_mul, Nat.cast_pow, Nat.cast_ofNat, ← ha]
      ring, Nat.floor_natCast]
  have hm : cell (i+d) x % 2^d = 0 := by
    rw [← Nat.and_two_pow_sub_one_eq_mod]
    unfold Hit at hh
    conv => lhs; lhs; rw [← hh, hu, Nat.and_comm]
    rw [Nat.and_assoc, Nat.and_two_pow_sub_one_eq_mod, Nat.mul_mod_right,
      Nat.and_zero]
  have hd := Nat.mod_add_div (cell (i+d) x) (2^d)
  rw [hm, zero_add, cell_prefix] at hd
  exact hd.symm

theorem dyadic_of_forever {r x : ℝ} (ha : Dyadic (row r))
    (hx : 0 ≤ x) (h : Forever r x) : Dyadic x := by
  obtain ⟨i,j,hj⟩ := ha
  refine ⟨i,cell i x, ?_⟩
  rw [mul_comm]
  have hl : (cell i x : ℝ) ≤ 2^i * x := Nat.floor_le (by positivity)
  by_contra hn
  have hp : (0:ℝ) < 2^i * x - (cell i x : ℝ) :=
    sub_pos.mpr (lt_of_le_of_ne hl (Ne.symm hn))
  obtain ⟨n,hn'⟩ := pow_unbounded_of_one_lt
    (1/(2^i * x - (cell i x : ℝ))) (show (1:ℝ) < 2 by norm_num)
  have hbig := (div_lt_iff₀ hp).mp hn'
  have hu : (2:ℝ)^(i+(n+1)) * x < (cell (i+(n+1)) x : ℝ) + 1 :=
    Nat.lt_floor_add_one _
  rw [tail_zeros hj (h _ (by omega)), Nat.cast_mul, Nat.cast_pow, Nat.cast_ofNat,
      pow_add, pow_succ] at hu
  linarith only [hu,hbig]

/-- Every open parameter interval with positive rows contains a dyadic row. -/
theorem dyadic_between {a b : ℝ} (ha : 0 ≤ row a) (hab : a < b) :
    ∃ s : ℝ, a < s ∧ s < b ∧ Dyadic (row s) := by
  have h : 0 < row b - row a := by unfold row; linarith
  obtain ⟨i, hi⟩ := pow_unbounded_of_one_lt (1/(row b - row a))
    (show (1:ℝ) < 2 by norm_num)
  have hp : (0:ℝ) < 2^i := by positivity
  let j := cell i (row a) + 1
  have h₁ : (2:ℝ)^i * row a < j := by
    dsimp [j]
    rw [Nat.cast_add, Nat.cast_one]
    exact Nat.lt_floor_add_one _
  have h₂ : (j:ℝ) < 2^i * row b := by
    have hc : (cell i (row a) : ℝ) ≤ 2^i * row a := Nat.floor_le (mul_nonneg hp.le ha)
    dsimp [j]
    rw [Nat.cast_add, Nat.cast_one]
    linarith only [hc, (div_lt_iff₀ h).mp hi]
  let s := (12 * ((j:ℝ) / 2^i) + 8) / 5
  have he : row s = (j:ℝ) / 2^i := by unfold row s; ring
  have has : row a < row s := by rw [he, lt_div_iff₀ hp, mul_comm]; exact h₁
  have hsb : row s < row b := by rw [he, div_lt_iff₀ hp, mul_comm]; exact h₂
  unfold row at has hsb
  exact ⟨s, by linarith, by linarith, i, j, by rw [he, div_mul_cancel₀ _ hp.ne']⟩

end WaterBear

/-! ## Interior -/

/-!
# Ruling out dyadic coincidences

In the period-three window, the row and the near-critical point cannot both be dyadic.
An odd numerator over an even denominator gains a further power of two under the
logistic map whenever the parameter also has odd numerator over even denominator.
All denominators are kept explicit. No formalization of the 2-adics is required.
-/
namespace WaterBear

private def Rep (x : ℝ) (q : ℤ) : Prop :=
  Even q ∧ q ≠ 0 ∧ ∃ p : ℤ, Odd p ∧ x * (q : ℝ) = (p : ℝ)

/-- Reduce a nonintegral dyadic to an odd numerator by choosing a least exponent. -/
private theorem reduce {x : ℝ} {b : ℤ}
    (lo : (b : ℝ) < x) (hi : x < (b : ℝ) + 1)
    (dy : ∃ i : ℕ, ∃ j : ℤ, x * (2:ℝ)^i = (j:ℝ)) : ∃ q, Rep x q := by
  classical
  obtain ⟨j,hj⟩ := Nat.find_spec dy
  cases h : Nat.find dy with
  | zero =>
    rw [h, pow_zero, mul_one] at hj
    have low : b < j := by exact_mod_cast (show (b:ℝ) < (j:ℝ) by linarith)
    have high : j < b + 1 := by exact_mod_cast (show (j:ℝ) < (b:ℝ) + 1 by linarith)
    omega
  | succ k =>
    have hk : k < Nat.find dy := by omega
    rw [h, pow_succ] at hj
    refine ⟨(2 : ℤ)^(k+1), ?_, pow_ne_zero _ (by norm_num), j, ?_, ?_⟩
    · rw [pow_succ]
      exact Even.mul_left (show Even (2:ℤ) from ⟨1, by norm_num⟩) _
    · apply Int.not_even_iff_odd.mp
      rintro ⟨t,ht⟩
      rw [ht, Int.cast_add] at hj
      exact Nat.find_min dy hk ⟨t, by linarith⟩
    · rw [Int.cast_pow, Int.cast_ofNat, pow_succ]
      exact hj

private theorem stepRep {r x : ℝ} {s q : ℤ} (hr : Rep r s) (hx : Rep x q) :
    Rep (f r x) (s*q*q) := by
  obtain ⟨hs,hs0,p,hp,hrp⟩ := hr
  obtain ⟨hq,hq0,m,hm,hxm⟩ := hx
  refine ⟨hq.mul_left _, mul_ne_zero (mul_ne_zero hs0 hq0) hq0,
    p*m*(q-m), (hp.mul hm).mul (hq.sub_odd hm), ?_⟩
  push_cast
  rw [← hrp, ← hxm]
  unfold f
  ring

/-- In particular, a periodic return cannot have acquired an extra even factor. -/
private theorem noReturn {r x : ℝ} {s q : ℤ} (hr : Rep r s) (hx : Rep x q)
    (hp : F r x = x) : False := by
  have h := stepRep hr (stepRep hr (stepRep hr hx))
  let y := s*q*q
  let z := s*y*y
  have hh : Rep x (s*z*z) := by rw [← hp]; exact h
  obtain ⟨_,_,m,hm,hxm⟩ := hx
  obtain ⟨_,_,n,hn,hxn⟩ := hh
  have he : s*z*z = q * (s * (s*y*s*q) * z) := by unfold z y; ring
  rw [he, Int.cast_mul, ← mul_assoc, hxm] at hxn
  have eq : m * (s * (s*y*s*q) * z) = n := by exact_mod_cast hxn
  apply Int.not_even_iff_odd.mpr hn
  rw [← eq]
  exact ((hr.1.mul_right _).mul_right _).mul_left _

/-- The normalized row coordinate and the near-critical phase cannot both be dyadic. -/
theorem no_dyadic_pair {r x : ℝ} (hr : Params r) (hx : Box x) (hp : F r x = x)
    {i j m n : ℕ} (ha : ((5*r-8)/12) * (2:ℝ)^i = (j:ℝ))
    (hb : x * (2:ℝ)^m = (n:ℝ)) : False := by
  unfold Params at hr
  unfold Box at hx
  obtain ⟨q,hq⟩ := reduce (x := x) (b := 0) (by norm_num; linarith) (by norm_num; linarith)
    ⟨m, (n:ℤ), by simpa using hb⟩
  obtain ⟨s,hs⟩ := reduce (x := 5*r) (b := 19) (by norm_num; linarith)
      (by norm_num; linarith)
      ⟨i, 12*(j:ℤ)+8*2^i, by push_cast; linarith⟩
  obtain ⟨hse,hs0,p,hpodd,hps⟩ := hs
  have rr : Rep r (5*s) := by
    refine ⟨hse.mul_left _, mul_ne_zero (by norm_num) hs0, p, hpodd, ?_⟩
    push_cast
    linarith
  exact noReturn rr hq hp

/-- A phase made visible by matching the row tail avoids every grid boundary. -/
theorem not_dyadic {r x : ℝ} (hr : Params r) (hx : Box x) (hp : F r x = x)
    (hxrow : x = (5*r-8)/12 - 55/128) : ∀ m n : ℕ, x * (2:ℝ)^m ≠ (n:ℝ) := by
  intro m n he
  apply no_dyadic_pair hr hx hp (i := m+7) (j := n*128+55*2^m) _ he
  push_cast
  rw [pow_add]
  rw [hxrow] at he
  linarith

end WaterBear

/-! ## TailOrder -/

/-!
# Suffix order for permanent hits

An active address has every one-bit of the column in the row.
This relation survives deletion of common prefix positions. If the hit
persists at every finite depth, the fractional tails are ordered as reals.
-/

namespace WaterBear

theorem suffix_le {a x : ℝ} {k d : ℕ} (h : Hit (k+d) a x) :
    cell (k+d) x % 2^d ≤ cell (k+d) a % 2^d := by
  unfold Hit at h
  have e := congrArg (fun n : ℕ => n % 2^d) h
  simp only [Nat.and_mod_two_pow] at e
  exact e ▸ (Nat.and_le_left (n := cell (k+d) a % 2^d) (m := cell (k+d) x % 2^d))

/-- The low d bits encode the truncation of the fractional tail after k bits. -/
theorem suffix_bounds (k d : ℕ) {x : ℝ} (hx : 0 ≤ x) :
    ↑(cell (k+d) x % 2^d) ≤ (2 : ℝ)^d * (2^k * x - (cell k x : ℝ)) ∧
    (2 : ℝ)^d * (2^k * x - (cell k x : ℝ)) < ↑(cell (k+d) x % 2^d) + 1 := by
  have hd := Nat.div_add_mod (cell (k+d) x) (2^d)
  rw [cell_prefix] at hd
  have e := congrArg (Nat.cast : ℕ → ℝ) hd
  rw [Nat.cast_add, Nat.cast_mul, Nat.cast_pow, Nat.cast_ofNat] at e
  have hl : ↑(cell (k+d) x) ≤ (2 : ℝ)^(k+d) * x := Nat.floor_le (by positivity)
  have hu : (2 : ℝ)^(k+d) * x < ↑(cell (k+d) x) + 1 := Nat.lt_floor_add_one _
  rw [pow_add] at hl hu
  constructor <;> linarith

/-- Necessary order of the two tails, at every cut position. -/
theorem tail_le {a x : ℝ} (ha : 0 ≤ a) (hx : 0 ≤ x)
    (h : ∀ j : ℕ, 1 ≤ j → Hit j a x) (k : ℕ) :
    (2 : ℝ)^k * x - (cell k x : ℝ) ≤ (2 : ℝ)^k * a - (cell k a : ℝ) := by
  by_contra! hgt
  let gap := (2 : ℝ)^k * x - (cell k x : ℝ) - ((2 : ℝ)^k * a - (cell k a : ℝ))
  have pos : 0 < gap := sub_pos.mpr hgt
  obtain ⟨n, hn⟩ := pow_unbounded_of_one_lt (1/gap) (show (1 : ℝ) < 2 by norm_num)
  have hn' : 1 < (2 : ℝ)^(n+1) * gap := by
    apply (div_lt_iff₀ pos).mp
    rw [pow_succ]
    linarith [show 0 < (2 : ℝ)^n by positivity]
  have hs : (↑(cell (k+(n+1)) x % 2^(n+1)) : ℝ) ≤ ↑(cell (k+(n+1)) a % 2^(n+1)) :=
    Nat.cast_le.mpr (suffix_le (k := k) (d := n+1) (h (k+(n+1)) (by omega)))
  unfold gap at hn'
  linarith only [hn', hs, (suffix_bounds k (n+1) hx).2, (suffix_bounds k (n+1) ha).1]

end WaterBear

/-! ## Leaders -/

/-!
# Strict decision leaders

For row u and transverse address z, the weight numerators are
A = 2^k - 1 - u, B = u - z, C = z. The mask guarantees z ≤ u.
-/

namespace WaterBear

private theorem high_row {r : ℝ} (hr : Params r) (m : ℕ) :
    cell (m+1) (row r) = 2^m + cell (m+1) (row r) % 2^m := by
  have h : cell 1 (row r) = 1 := by
    apply cell_of_bounds <;> norm_num <;> linarith [(row_bounds hr).1, (row_bounds hr).2]
  have hd := Nat.div_add_mod (cell (m+1) (row r)) (2^m)
  have hp : cell (m+1) (row r) / 2^m = 1 := by
    rw [Nat.add_comm m 1, cell_prefix, h]
  rw [hp, mul_one] at hd
  exact hd.symm

/-- On the upper half, C holds at least half the total plus one half unit. -/
theorem leader_C {r x : ℝ} {k : ℕ} (hr : Params r) (hl : 1/2 ≤ x) (_hu : x < 1)
    (hk : 1 ≤ k) (h : Visible r x k) :
    cell k x > 2^k - 1 - cell k (row r) ∧ cell k x > cell k (row r) - cell k x := by
  cases k with
  | zero => omega
  | succ m =>
    have hx : 2^m ≤ cell (m+1) x := by
      rw [← cell_half]
      exact Nat.floor_mono (mul_le_mul_of_nonneg_left hl (by positivity))
    have hrw := high_row hr m
    have hrem := Nat.mod_lt (cell (m+1) (row r)) (Nat.two_pow_pos m)
    have hz : cell (m+1) x ≤ cell (m+1) (row r) := by
      exact h ▸ (Nat.and_le_left (n := cell (m+1) (row r)) (m := cell (m+1) x))
    rw [pow_succ]
    omega

/-- On the lower half, all one-bits of z fit inside the low part of u.
Consequently B retains the leading bit after subtraction. -/
theorem leader_B {r x : ℝ} {k : ℕ} (hr : Params r) (hl : 0 ≤ x) (hu : x < 1/2)
    (hk : 1 ≤ k) (h : Visible r x k) :
    cell k (row r) - cell k x > 2^k - 1 - cell k (row r) ∧
    cell k (row r) - cell k x > cell k x := by
  cases k with
  | zero => omega
  | succ m =>
    have hx : cell (m+1) x < 2^m := by
      apply (Nat.floor_lt (by positivity : 0 ≤ (2:ℝ)^(m+1) * x)).mpr
      rw [Nat.cast_pow, Nat.cast_ofNat, pow_succ]
      linarith [mul_lt_mul_of_pos_left hu (show 0 < (2:ℝ)^m by positivity)]
    have hrw := high_row hr m
    unfold Visible Hit at h
    have e := congrArg (fun n : ℕ => n % 2^m) h
    simp only [Nat.and_mod_two_pow, Nat.mod_eq_of_lt hx] at e
    have hz : cell (m+1) x ≤ cell (m+1) (row r) % 2^m :=
      e ▸ (Nat.and_le_left (n := cell (m+1) (row r) % 2^m) (m := cell (m+1) x))
    rw [pow_succ]
    omega

end WaterBear

/-! ## Crossings -/

/-!
# Two exact witnesses, one on a boundary and one off every dyadic boundary
Parameters are bracketed by rational numbers. Existence follows by the
intermediate value theorem. No rounding enters either sign check.
-/
namespace WaterBear

theorem solve_between {g : ℝ → ℝ} (hc : Continuous g)
    {lo hi : ℝ} (hl : lo < hi) (h₁ : F lo (g lo) > g lo)
    (h₂ : F hi (g hi) < g hi) :
    ∃ r : ℝ, lo < r ∧ r < hi ∧ F r (g r) = g r := by
  let d : ℝ → ℝ := fun r => F r (g r) - g r
  have hf : ∀ b : ℝ → ℝ, Continuous b → Continuous (fun r => f r (b r)) :=
    fun _ hb => (continuous_id'.mul hb).mul (continuous_const.sub hb)
  have hd : Continuous d := (hf _ (hf _ (hf _ hc))).sub hc
  obtain ⟨r, hr, he⟩ := intermediate_value_Ioo' hl.le hd.continuousOn
    (show (0 : ℝ) ∈ Set.Ioo (d hi) (d lo) from
      ⟨sub_neg.mpr h₂, sub_pos.mpr h₁⟩)
  exact ⟨r,hr.1,hr.2,sub_eq_zero.mp he⟩

def CenterBracket (r : ℝ) : Prop :=
  383187405528331556841036277549 / 10^29 < r ∧ r < 383187405528331556841036277550 / 10^29

def InteriorBracket (r : ℝ) : Prop :=
  38317708721772963990817014193 / 10^28 < r ∧ r < 38317708721772963990817014194 / 10^28

theorem center_exists :
    ∃ R : ℝ, CenterBracket R ∧ Params R ∧ F R (1/2) = 1/2 ∧ Forever R (1/2) := by
  obtain ⟨R,hl,hu,he⟩ := solve_between (g := fun _ => 1/2) continuous_const
    (lo := 383187405528331556841036277549 / 10^29) (hi := 383187405528331556841036277550 / 10^29)
    (by norm_num) (by norm_num [F,f]) (by norm_num [F,f])
  have hr : Params R := by constructor <;> linarith
  exact ⟨R,⟨hl,hu⟩,hr,he,fun _ hk =>
    hit_half (row_bounds hr).1 (row_bounds hr).2 hk⟩

/-- All-depth visibility implies a nonterminating row in this window. -/
theorem row_not_dyadic {r x : ℝ} (hr : Params r) (hx : Box x)
    (hp : F r x = x) (h : Forever r x) : ¬ Dyadic (row r) := by
  intro ha
  obtain ⟨m,n,hn⟩ := dyadic_of_forever ha (by linarith [hx.1]) h
  obtain ⟨i,j,hj⟩ := ha
  exact no_dyadic_pair hr hx hp hj hn

/-- A fixed exact three-cycle with a visible phase above 1/2.
Neither coordinate lies on any dyadic grid line. -/
theorem interior_exists :
    ∃ r x : ℝ, InteriorBracket r ∧ Params r ∧ Box x ∧ F r x = x ∧
      x = row r - 55/128 ∧ 1/2 < x ∧ Forever r x ∧
      ¬ Dyadic (row r) ∧ ¬ Dyadic x := by
  let g := fun r => row r - 55/128
  have hc : Continuous g :=
    (((continuous_const.mul continuous_id').sub continuous_const).div_const _).sub
      continuous_const
  obtain ⟨r,hl,hu,he⟩ := solve_between hc
    (lo := 38317708721772963990817014193 / 10^28) (hi := 38317708721772963990817014194 / 10^28)
    (by norm_num) (by norm_num [g,row,F,f]) (by norm_num [g,row,F,f])
  have hr : Params r := by constructor <;> linarith
  have hx : Box (g r) := by unfold g row; constructor <;> linarith
  have h : Forever r (g r) := by
    intro k hk
    apply hit_tail _ _ (show g r = row r - 55/128 from rfl) hk <;> unfold row <;> linarith
  refine ⟨r,g r,⟨hl,hu⟩,hr,hx,he,rfl,?_,h,row_not_dyadic hr hx he h,?_⟩
  · unfold g row; linarith
  · rintro ⟨m,n,hn⟩
    exact not_dyadic hr hx he rfl m n hn

/-- No open subinterval of the trapping window has persistent visibility
for this phase at every parameter. -/
theorem dense_failure {a b : ℝ} (ha : Params a) (hb : Params b) (hab : a < b) :
    ∃ s y : ℝ, a < s ∧ s < b ∧ Params s ∧ Box y ∧ F s y = y ∧ ¬ Forever s y := by
  obtain ⟨s,hs,hs',hdy⟩ := dyadic_between (by linarith [(row_bounds ha).1]) hab
  have hr : Params s := ⟨le_trans ha.1 hs.le, le_trans hs'.le hb.2⟩
  obtain ⟨y,hy,he⟩ := cycle_exists hr
  exact ⟨s,y,hs,hs',hr,hy,he,fun h => row_not_dyadic hr hy he h hdy⟩

end WaterBear

/-! ## OriginalPair -/

/-!
# Exact first missing digits, counted from depth 1
Each result applies to the attracting cycle, independently of the
number of iterations used to draw it.
-/
namespace WaterBear

def FirstMiss (r x : ℝ) (n : ℕ) : Prop :=
  1 ≤ n ∧ (∀ k : ℕ, 1 ≤ k → k < n → Visible r x k) ∧
  (∀ k : ℕ, n ≤ k → ¬ Visible r x k)

theorem first_miss {r x : ℝ} {n : ℕ} (hr : Params r) (hx : 0 ≤ x)
    (hv : Visible r x n) (hm : ¬ Visible r x (n+1)) : FirstMiss r x (n+1) :=
  ⟨by omega, fun _ _ h => hit_subprefix hr hx (by omega) hv,
    fun _ h hh => hm (hit_subprefix hr hx h hh)⟩

theorem miss_from_address {r x : ℝ} {n u z : ℕ} (hr : Params r) (hx : 0 ≤ x)
    (hu : cell (n+1) (row r) = u) (hz : cell (n+1) x = z)
    (hv : ((u / 2) &&& (z / 2)) = z / 2) (hm : (u &&& z) ≠ z) :
    FirstMiss r x (n+1) := by
  apply first_miss hr hx
  · unfold Visible Hit
    rw [← cell_prefix n 1 (row r), ← cell_prefix n 1 x, hu, hz, pow_one]
    exact hv
  · unfold Visible Hit
    rw [hu,hz]
    exact hm

/-- The high phase is gone by depth four throughout the interval. -/
theorem high_phase {r x : ℝ} (hr : Params r) (hx : Box x) :
    FirstMiss r (f r x) 4 := by
  obtain ⟨hl,hu⟩ := first_box hr hx
  apply miss_from_address (n := 3) (u := 14) (z := 15) hr (by linarith)
  · apply cell_of_bounds <;> norm_num [row] <;> linarith [hr.1,hr.2]
  · apply cell_of_bounds <;> norm_num <;> linarith
  · decide
  · decide

theorem locate {r x a b : ℝ} (hr : Params r) (hx : Box x)
    (px : F r x = x) (ha : Box a) (hb : Box b)
    (l : a < F r a) (u : F r b < b) : a < x ∧ x < b := by
  constructor
  · by_contra! h
    have ht := abs_le.mp (contraction hr ha hx)
    rw [px, abs_of_nonneg (sub_nonneg.mpr h)] at ht
    linarith only [h,l,ht.2]
  · by_contra! h
    have ht := abs_le.mp (contraction hr hx hb)
    rw [px, abs_of_nonneg (sub_nonneg.mpr h)] at ht
    linarith only [h,u,ht.2]

private theorem enclose {r x a b : ℝ} (hr : 0 ≤ r)
    (ha : 0 ≤ a) (hb : b ≤ 1) (hx : a ≤ x ∧ x ≤ b) :
    r*a*(1-b) ≤ f r x ∧ f r x ≤ r*b*(1-a) := by
  unfold f
  obtain ⟨hl,hu⟩ := hx
  constructor
  · exact mul_le_mul (mul_le_mul_of_nonneg_left hl hr) (by linarith)
      (by linarith) (mul_nonneg hr (ha.trans hl))
  · exact mul_le_mul (mul_le_mul_of_nonneg_left hu hr) (by linarith)
      (by linarith) (mul_nonneg hr (ha.trans (hl.trans hu)))

theorem left_param : Params (383/100) := by norm_num [Params]
theorem right_param : Params (1533/400) := by norm_num [Params]

theorem original_left {x : ℝ} (hx : Box x) (hp : F (383/100) x = x) :
    FirstMiss (383/100) x 11 ∧ FirstMiss (383/100) (f (383/100) x) 4 ∧
    FirstMiss (383/100) (f (383/100) (f (383/100) x)) 7 := by
  have h := locate (a := 50466648/100000000) (b := 50466649/100000000)
    left_param hx hp (by norm_num [Box]) (by norm_num [Box])
    (by norm_num [F,f]) (by norm_num [F,f])
  have h₁ := enclose (r := 383/100) (by norm_num) (by norm_num) (by norm_num)
    (show 50466648/100000000 ≤ x ∧ x ≤ 50466649/100000000 from ⟨h.1.le,h.2.le⟩)
  have h₂ := enclose (r := 383/100) (by norm_num) (by norm_num) (by norm_num) h₁
  refine ⟨?_, high_phase left_param hx, ?_⟩
  · apply miss_from_address (n := 10) (u := 1902) (z := 1033) left_param
      (by linarith [hx.1])
    · apply cell_of_bounds <;> norm_num [row]
    · apply cell_of_bounds <;> norm_num <;> linarith only [h.1,h.2]
    · decide
    · decide
  · apply miss_from_address (n := 6) (u := 118) (z := 19) left_param
      (by linarith only [(second_box left_param hx).1])
    · apply cell_of_bounds <;> norm_num [row]
    · apply cell_of_bounds <;> norm_num <;> linarith only [h₂.1,h₂.2]
    · decide
    · decide

theorem original_right {x : ℝ} (hx : Box x) (hp : F (1533/400) x = x) :
    FirstMiss (1533/400) x 4 ∧ FirstMiss (1533/400) (f (1533/400) x) 4 ∧
    FirstMiss (1533/400) (f (1533/400) (f (1533/400) x)) 8 := by
  have h := locate (a := 49874756/100000000) (b := 49874757/100000000)
    right_param hx hp (by norm_num [Box]) (by norm_num [Box])
    (by norm_num [F,f]) (by norm_num [F,f])
  have h₁ := enclose (r := 1533/400) (by norm_num) (by norm_num) (by norm_num)
    (show 49874756/100000000 ≤ x ∧ x ≤ 49874757/100000000 from ⟨h.1.le,h.2.le⟩)
  have h₂ := enclose (r := 1533/400) (by norm_num) (by norm_num) (by norm_num) h₁
  refine ⟨?_, high_phase right_param hx, ?_⟩
  · apply miss_from_address (n := 3) (u := 14) (z := 7) right_param
      (by linarith [hx.1])
    · apply cell_of_bounds <;> norm_num [row]
    · apply cell_of_bounds <;> norm_num <;> linarith only [h.1,h.2]
    · decide
    · decide
  · apply miss_from_address (n := 7) (u := 238) (z := 39) right_param
      (by linarith only [(second_box right_param hx).1])
    · apply cell_of_bounds <;> norm_num [row]
    · apply cell_of_bounds <;> norm_num <;> linarith only [h₂.1,h₂.2]
    · decide
    · decide

end WaterBear

/-! ## Family -/

/-!
# Accumulation at the superstable parameter

The survivors include infinitely many points with *neither* coordinate dyadic.
Take a sufficiently fine dyadic truncation of the superstable row. Between
that truncation and the original row, the near-critical phase intersects a
line whose binary tail is exactly the same as the row's.
-/
namespace WaterBear

private theorem row_lt_iff {a b : ℝ} : row a < row b ↔ a < b := by
  unfold row
  constructor <;> intro h <;> linarith

/-- A row truncation falls strictly between any lower bound and the
    superstable row. The truncation is taken at positive depth. -/
private theorem truncate_row {t R : ℝ} (ht : t < R) (hR : Params R)
    (hp : F R (1/2) = 1/2) :
    ∃ (n j : ℕ) (s : ℝ), t < s ∧ s < R ∧
      (2:ℝ)^(n+1)*row s = (j:ℝ) ∧ (2:ℝ)^(n+1)*row R < (j:ℝ)+1 := by
  have hpos := sub_pos.mpr (row_lt_iff.mpr ht)
  obtain ⟨n, hn⟩ := pow_unbounded_of_one_lt (1 / (row R - row t)) (show (1:ℝ) < 2 by norm_num)
  have hgap : 1 < (2:ℝ)^(n+1)*(row R-row t) := by
    rw [pow_succ]
    linarith only [(div_lt_iff₀ hpos).mp hn]
  let j := cell (n+1) (row R)
  have hup : (2:ℝ)^(n+1)*row R < (j:ℝ)+1 := Nat.lt_floor_add_one _
  have hlo : (j:ℝ) < (2:ℝ)^(n+1)*row R := by
    have ha : 0 ≤ row R := by linarith [(row_bounds hR).1]
    refine lt_of_le_of_ne (Nat.floor_le (mul_nonneg (by positivity) ha)) ?_
    intro he
    apply no_dyadic_pair hR half_mem hp (i := n+1) (j := j) (m := 1) (n := 1)
    · rw [mul_comm]; exact he.symm
    · norm_num
  let s := (12 * ((j:ℝ) / 2^(n+1)) + 8) / 5
  have hs : (2 : ℝ)^(n+1)*row s = (j:ℝ) := by
    rw [show row s = (j:ℝ) / 2^(n+1) by unfold row s; ring]
    exact mul_div_cancel₀ _ (by positivity)
  have hf : 0 < (2:ℝ)^(n+1) := by positivity
  refine ⟨n, j, s, row_lt_iff.mp ?_, row_lt_iff.mp ?_, hs, hup⟩
  · exact lt_of_mul_lt_mul_left (by linarith only [hs, hup, hgap]) hf.le
  · exact lt_of_mul_lt_mul_left (by linarith only [hs, hlo]) hf.le

/-- The new phase lies on an affine line from the truncation's left endpoint.
    Its tail matches the row, giving a visible point at all depths. -/
private theorem matched_tail {r x : ℝ} {n j : ℕ}
    (hr : Params r) (hx : Box x) (hp : F r x = x)
    (hj : (j:ℝ) ≤ 2^(n+1)*row r) (hk : (2:ℝ)^(n+1)*row r < (j:ℝ)+1)
    (he : (2:ℝ)^(n+1)*x = 2^n + 2^(n+1)*row r - (j:ℝ)) :
    Forever r x ∧ ¬ Dyadic (row r) ∧ ¬ Dyadic x := by
  have hcell : cell (n+1) x = 2^n := by
    apply cell_of_bounds <;> rw [Nat.cast_pow, Nat.cast_ofNat] <;> linarith only [hj, hk, he]
  have hhit : Hit (n+1) (row r) x := by
    unfold Hit
    rw [hcell, ← cell_half]
    exact hit_half (row_bounds hr).1 (row_bounds hr).2 (by omega)
  have hjn : (2:ℕ)^n ≤ j := by
    have hc := mul_le_mul_of_nonneg_left (row_bounds hr).1
      (show 0 ≤ (2:ℝ)^(n+1) by positivity)
    have hd : (↑((2:ℕ)^n) : ℝ) < (j:ℝ)+1 := by
      rw [Nat.cast_pow, Nat.cast_ofNat]
      rw [pow_succ] at hc hk
      linarith only [hc,hk]
    have hnat : (2:ℕ)^n < j+1 := by exact_mod_cast hd
    omega
  let d := j - 2^n
  have hdelta : (2:ℝ)^(n+1)*row r = (2:ℝ)^(n+1)*x + (d:ℝ) := by
    rw [show (d:ℝ) = (j:ℝ) - 2^n by unfold d; rw [Nat.cast_sub hjn, Nat.cast_pow, Nat.cast_ofNat]]
    linarith only [he]
  have hxp : 0 ≤ x := by linarith [hx.1]
  have hv : Forever r x := fun k _ => hit_same_tail hxp hhit hdelta k
  have hnrow : ¬ Dyadic (row r) := by
    intro ha
    obtain ⟨m,l,hl⟩ := dyadic_of_forever ha hxp hv
    obtain ⟨i,b,hb⟩ := ha
    exact no_dyadic_pair hr hx hp hb hl
  refine ⟨hv, hnrow, ?_⟩
  rintro ⟨m,l,hl⟩
  apply hnrow
  refine ⟨n+1+m, 2^(n+1)*l + d*2^m, ?_⟩
  push_cast
  rw [pow_add, ← mul_assoc, mul_comm (row r), hdelta, ← hl]
  ring

private theorem line_crossing {R s : ℝ} (hs : Params s) (hR : Params R) (hsR : s < R)
    (hsign : 1/2 < F s (1/2)) (hp : F R (1/2) = 1/2) :
    ∃ r : ℝ, s < r ∧ r < R ∧ F r (1/2 + row r - row s) = 1/2 + row r - row s := by
  let x := fun r => 1/2 + row r - row s
  let g := fun r => F r (x r) - x r
  have hc : Continuous x := by
    unfold x row
    exact (continuous_const.add (((continuous_const.mul continuous_id).sub
      continuous_const).div_const _)).sub continuous_const
  have hmap : ∀ z : ℝ → ℝ, Continuous z → Continuous (fun r => f r (z r)) :=
    fun _ hz => (continuous_id.mul hz).mul (continuous_const.sub hz)
  have hg : Continuous g := (hmap _ (hmap _ (hmap _ hc))).sub hc
  have hspos : 0 < g s := by
    have he : x s = 1/2 := by unfold x; ring
    unfold g
    rw [he]
    linarith
  have hx : 1/2 < x R := by unfold x; linarith only [row_lt_iff.mpr hsR]
  have hbox : Box (x R) := by
    unfold x row
    constructor <;> linarith only [hs.1, hR.2, hsR]
  have hRneg : g R < 0 := by
    have hl := (abs_le.mp (contraction hR hbox half_mem)).2
    rw [hp, abs_of_pos (sub_pos.mpr hx)] at hl
    have hf : F R (x R) - 1/2 < x R - 1/2 :=
      hl.trans_lt (mul_lt_of_lt_one_left (sub_pos.mpr hx) (by norm_num))
    exact sub_neg.mpr ((sub_lt_sub_iff_right _).mp hf)
  obtain ⟨r,hr,he⟩ := intermediate_value_Icc' hsR.le hg.continuousOn
    (show (0:ℝ) ∈ Set.Icc (g R) (g s) from ⟨hRneg.le, hspos.le⟩)
  refine ⟨r, lt_of_le_of_ne hr.1 ?_, lt_of_le_of_ne hr.2 ?_, sub_eq_zero.mp he⟩
  · intro h; rw [h, he] at hspos; exact lt_irrefl _ hspos
  · intro h; rw [h] at he; exact hRneg.ne he

/-- Arbitrarily close on the lower side of the superstable parameter,
    the near-critical member of an attracting period-three cycle survives
    *all* depths with both coordinates strictly inside their grid cells. -/
theorem forever_family {R : ℝ} (hR : Params R) (hlo : 383/100 < R)
    (hp : F R (1/2) = 1/2)
    {t : ℝ} (ht : t < R) :
    ∃ r x : ℝ, t < r ∧ r < R ∧ Params r ∧ Box x ∧ F r x = x ∧ 1/2 < x ∧
      Forever r x ∧ ¬ Dyadic (row r) ∧ ¬ Dyadic x := by
  obtain ⟨n,j,s,hlo',hsR,hsj,hRj⟩ := truncate_row (max_lt ht hlo) hR hp
  have hts := (max_lt_iff.mp hlo').1
  have hs : Params s := ⟨(max_lt_iff.mp hlo').2.le, hsR.le.trans hR.2⟩
  have hsign : 1/2 < F s (1/2) := by
    linarith only [hp, hsR, (params_sec hs hR half_mem hsR.le).2]
  obtain ⟨r,hsr,hrR,he⟩ := line_crossing hs hR hsR hsign hp
  let x := 1/2 + row r - row s
  have hsrow := row_lt_iff.mpr hsr
  have hr : Params r := ⟨hs.1.trans hsr.le, hrR.le.trans hR.2⟩
  have hx : Box x := by
    unfold x row
    constructor <;> linarith only [hs.1, hr.2, hsr]
  refine ⟨r, x, hts.trans hsr, hrR, hr, hx, he, by unfold x; linarith only [hsrow], ?_⟩
  have hpos : 0 < (2:ℝ)^(n+1) := by positivity
  apply matched_tail (n := n) (j := j) hr hx he
  · rw [← hsj]
    exact mul_le_mul_of_nonneg_left hsrow.le hpos.le
  · exact (mul_lt_mul_of_pos_left (row_lt_iff.mpr hrR) hpos).trans hRj
  · rw [← hsj, pow_succ]
    ring

end WaterBear

/-! ## Delayed -/

/-!
# Water-Bear Ring Pirate
The stopping index here counts digits of the observation, not iterates of f.
All depths refer to a single nested binary grid with Start r = 2.8.
-/

namespace WaterBear

theorem first_of_not_forever {s y : ℝ} (hs : Params s) (hy : 0 ≤ y)
    (h : ¬ Forever s y) : ∃ n : ℕ, FirstMiss s y n := by
  classical
  unfold Forever at h
  push_neg at h
  obtain ⟨hn, hm⟩ := Nat.find_spec h
  refine ⟨Nat.find h, hn, ?_, fun k hk hv => hm (hit_subprefix hs hy hk hv)⟩
  intro k hk hkn
  by_contra hf
  exact Nat.find_min h hkn ⟨hk,hf⟩

/-- To the right of the superstable parameter, the central phase has
address 0111 against row 1110. Every deeper observation misses it. -/
theorem right_of_center {R s y : ℝ} (hR : Params R) (hp : F R (1/2) = 1/2)
    (hs : Params s) (hy : Box y) (py : F s y = y) (hlt : R < s) :
    FirstMiss s y 4 := by
  have hl := (branch_bounds hR hs half_mem hy hp py hlt.le).1
  apply miss_from_address (n := 3) (u := 14) (z := 7) hs (by linarith [hy.1])
  · apply cell_of_bounds <;> norm_num [row] <;> linarith only [hs.1,hs.2]
  · apply cell_of_bounds <;> norm_num <;> linarith only [hlt,hl,hy.1]
  · decide
  · decide

/-- At a matched-tail witness, reducing the parameter moves the column
up and the row down. If it still passes at depth k ≥ 7, this necessary
resolution bound holds. -/
theorem resolution_bound {r x s y : ℝ} (br : InteriorBracket r)
    (hr : Params r) (hx : Box x) (px : F r x = x) (matchX : x = row r - 55/128)
    (hs : Params s) (hy : Box y) (py : F s y = y)
    (hlo : 38317/10000 < s) (hsr : s < r)
    {k : ℕ} (hk : 7 ≤ k) (vis : Visible s y k) :
    11 * (2:ℝ)^k * (r-s) < 12 := by
  obtain ⟨d,rfl⟩ := Nat.exists_eq_add_of_le hk
  have ht := branch_bounds hs hr hy hx py px hsr.le
  have hv : cell 7 (row s) = 119 := by
    apply cell_of_bounds <;> norm_num [row] <;> linarith only [hlo,hsr,br.2]
  have hz : cell 7 y = 64 := by
    unfold row at matchX
    apply cell_of_bounds <;> norm_num <;>
      linarith only [hlo,hsr,ht.1,ht.2,br.1,br.2,matchX]
  have hp : 0 ≤ row s := by linarith [(row_bounds hs).1]
  have hy0 : 0 ≤ y := by linarith [hy.1]
  have hv' := (suffix_bounds 7 d hp).1
  have hz' := (suffix_bounds 7 d hy0).2
  have ho : (↑(cell (7+d) y % 2^d) : ℝ) ≤ ↑(cell (7+d) (row s) % 2^d) :=
    Nat.cast_le.mpr (suffix_le (k := 7) (d := d) vis)
  rw [hv] at hv'
  rw [hz] at hz'
  have hb : (11:ℝ)/12 * (r-s) ≤ (y-64/128) - (row s - 119/128) := by
    unfold row at *
    linarith only [ht.1,matchX]
  have hm := mul_le_mul_of_nonneg_left hb (show (0:ℝ) ≤ 2^d by positivity)
  rw [pow_add]
  norm_num at hv' hz'
  linarith only [hm,hv',hz',ho]

theorem eventual_left_loss {r x s y : ℝ} (br : InteriorBracket r)
    (hr : Params r) (hx : Box x) (px : F r x = x) (matchX : x = row r - 55/128)
    (hs : Params s) (hy : Box y) (py : F s y = y)
    (hlo : 38317/10000 < s) (hsr : s < r) :
    ∃ n : ℕ, FirstMiss s y n := by
  apply first_of_not_forever hs (by linarith [hy.1])
  intro h
  have pos : 0 < 11 * (r-s) := by linarith
  obtain ⟨m,hm⟩ := pow_unbounded_of_one_lt (12/(11*(r-s))) (show (1:ℝ)<2 by norm_num)
  have hm' := (div_lt_iff₀ pos).mp hm
  have he := resolution_bound br hr hx px matchX hs hy py hlo hsr
    (k := 7+m) (by omega) (h _ (by omega))
  rw [pow_add] at he
  linarith only [he,hm']

theorem digit_margin {a : ℝ} (ha : 0 ≤ a) (hne : ¬ Dyadic a) (k : ℕ) :
    ∃ ε : ℝ, 0 < ε ∧ ∀ b : ℝ, a-ε < b → b < a+ε → cell k b = cell k a := by
  let T : ℝ := (2:ℝ)^k
  have ht : 0 < T := by unfold T; positivity
  have hl : (cell k a : ℝ) < T*a := by
    refine lt_of_le_of_ne (Nat.floor_le (mul_nonneg ht.le ha)) ?_
    intro h
    exact hne ⟨k,cell k a,by rw [mul_comm]; exact h.symm⟩
  have hu : T*a < (cell k a : ℝ) + 1 := Nat.lt_floor_add_one _
  let δ := min (T*a - (cell k a : ℝ)) ((cell k a : ℝ) + 1 - T*a)
  have hd : 0 < δ := lt_min (sub_pos.mpr hl) (sub_pos.mpr hu)
  refine ⟨δ / T, div_pos hd ht, ?_⟩
  intro b h₁ h₂
  have l : (a-b)*T < δ := (lt_div_iff₀ ht).mp (by linarith only [h₁])
  have u : (b-a)*T < δ := (lt_div_iff₀ ht).mp (by linarith only [h₂])
  apply cell_of_bounds
  · change _ ≤ T * b
    linarith only [lt_of_lt_of_le l (min_le_left _ _)]
  · change T * b < _
    linarith only [lt_of_lt_of_le u (min_le_right _ _)]

/-- For every requested prefix length, a whole one-sided parameter interval
matches it, then fails at some finite resolution. All these orbits attract. -/
theorem arbitrarily_late {r x : ℝ} (br : InteriorBracket r)
    (hr : Params r) (hx : Box x) (px : F r x = x) (matchX : x = row r - 55/128)
    (hv : Forever r x) (ha : ¬ Dyadic (row r)) (hb : ¬ Dyadic x) (K : ℕ) :
    ∃ δ : ℝ, 0 < δ ∧ ∀ s : ℝ, r-δ < s → s < r →
      Params s ∧ ∃ y : ℝ, Box y ∧ F s y = y ∧ 1/2 < y ∧
      cell K (row s) = cell K (row r) ∧ cell K y = cell K x ∧
      ∃ n : ℕ, K < n ∧ FirstMiss s y n := by
  obtain ⟨c,hc,ca⟩ := digit_margin (by linarith [(row_bounds hr).1]) ha K
  obtain ⟨d,hd,cb⟩ := digit_margin (by linarith [hx.1]) hb K
  let δ := min (r-38317/10000) (min c (d/12))
  have hδ : 0 < δ :=
    lt_min (by linarith [br.1]) (lt_min hc (by linarith))
  refine ⟨δ,hδ,?_⟩
  intro s hlo hsr
  have hs₁ : 38317/10000 < s := by
    linarith only [hlo,show δ ≤ r-38317/10000 from min_le_left _ _]
  have hs : Params s := ⟨by linarith,by linarith [hr.2]⟩
  obtain ⟨y,hy,py⟩ := cycle_exists hs
  have hyb := branch_bounds hs hr hy hx py px hsr.le
  have sm : δ ≤ min c (d/12) := min_le_right _ _
  have ey : cell K y = cell K x :=
    cb y (by linarith only [hsr,hyb.1,hd])
      (by linarith only [hyb.2,hlo,sm.trans (min_le_right _ _)])
  have ea : cell K (row s) = cell K (row r) := by
    apply ca <;> unfold row <;> linarith only [hsr,hlo,hc,sm.trans (min_le_left _ _)]
  obtain ⟨n,hn⟩ := eventual_left_loss br hr hx px matchX hs hy py hs₁ hsr
  refine ⟨hs,y,hy,py,?_,ea,ey,n,?_,hn⟩
  · unfold row at matchX
    linarith only [matchX,hsr,br.1,hyb.1]
  · by_contra! h
    apply hn.2.2 K h
    unfold Visible Hit
    rw [ea,ey]
    exact hv K (hn.1.trans h)

end WaterBear

/-! ## Pirate -/

/-!
# Full orbit and delayed disappearance
The observation follows the three phases in time order. The first
miss of the last visible phase makes the whole cycle invisible.
-/

namespace WaterBear

/-- Phase three is already absent by depth eight on the entire window. -/
theorem low_phase {r x : ℝ} (hr : Params r) (hx : Box x) (px : F r x = x) :
    ∀ k : ℕ, 8 ≤ k → ¬ Visible r (f r (f r x)) k := by
  obtain ⟨w, hw, pw⟩ := cycle_exists left_param
  have hw' := (locate (a := 50466648/100000000) (b := 50466649/100000000)
    left_param hw pw (by norm_num [Box]) (by norm_num [Box])
    (by norm_num [F,f]) (by norm_num [F,f])).2
  have hx' : x < 5047/10000 := by
    linarith only [hw', (branch_bounds left_param hr hw hx pw px hr.1).1, hr.1]
  let z := f r (f r x)
  have hz : 153/1000 ≤ z ∧ z ≤ 158/1000 := second_box hr hx
  have hz' : z < 5/32 := by
    by_contra! hn
    have hv : (5:ℝ)/32 * (1-5/32) ≤ z * (1-z) := by
      linarith only [mul_nonneg (sub_nonneg.mpr hn)
        (show 0 ≤ 1-z-5/32 by linarith [hz.2])]
    have e : r * (z * (1-z)) = x := by rw [← mul_assoc]; exact px
    linarith only [hx',e,mul_le_mul hr.1 hv (by norm_num) (by linarith [hr.1])]
  have cz : cell 8 z = 39 := by
    apply cell_of_bounds <;> norm_num <;> linarith only [hz.1,hz']
  have ca : cell 8 (row r) = 237 ∨ cell 8 (row r) = 238 := by
    rcases lt_or_ge (2^8 * row r) 238 with h | h
    · left; apply cell_of_bounds <;> norm_num [row] at h ⊢ <;> linarith [hr.1]
    · right; apply cell_of_bounds <;> norm_num [row] at h ⊢ <;> linarith [hr.2]
  intro k hk hv
  have h : Hit 8 (row r) z := hit_subprefix hr (by linarith only [hz.1] : 0 ≤ z) hk hv
  unfold Hit at h
  rcases ca with cu | cu
  · rw [cu,cz] at h
    exact (by decide : ¬ ((237:ℕ) &&& 39 = 39)) h
  · rw [cu,cz] at h
    exact (by decide : ¬ ((238:ℕ) &&& 39 = 39)) h

def Hidden (r x : ℝ) (k : ℕ) : Prop :=
  ¬ Visible r x k ∧ ¬ Visible r (f r x) k ∧ ¬ Visible r (f r (f r x)) k

theorem only_central_remains {r x : ℝ} (hr : Params r) (hx : Box x)
    (px : F r x = x) {k : ℕ} (hk : 8 ≤ k) :
    Hidden r x k ↔ ¬ Visible r x k :=
  ⟨fun h => h.1, fun h => ⟨h,(high_phase hr hx).2.2 k (by omega),
    low_phase hr hx px k hk⟩⟩

theorem original_broken {x y : ℝ} (hx : Box x) (hy : Box y)
    (px : F (383/100) x = x) (py : F (1533/400) y = y)
    {k : ℕ} (hk : 11 ≤ k) :
    Hidden (383/100) x k ∧ Hidden (1533/400) y k :=
  ⟨(only_central_remains left_param hx px (by omega)).2 ((original_left hx px).1.2.2 k hk),
    (only_central_remains right_param hy py (by omega)).2
      ((original_right hy py).1.2.2 k (by omega))⟩

/-- Exact sample. Truncating the matched root to 28 decimal places
gives 91 successful digits and a forbidden pair at digit 92. -/
noncomputable def cut28 : ℝ := 38317708721772963990817014193 / 10^28

theorem first_miss_92 {x : ℝ} (hx : Box x) (px : F cut28 x = x) :
    FirstMiss cut28 x 92 := by
  have hr : Params cut28 := by norm_num [Params,cut28]
  have h := locate (a := 50021703007387349961737559141150 / 10^32)
    (b := 50021703007387349961737559141151 / 10^32) hr hx px
    (by norm_num [Box]) (by norm_num [Box])
    (by norm_num [F,f,cut28]) (by norm_num [F,f,cut28])
  apply miss_from_address (n := 91) (u := 4604664201965216173679293492)
    (z := 2476954759443468826196423733) hr (by linarith [hx.1])
  · apply cell_of_bounds <;> norm_num [row,cut28]
  · apply cell_of_bounds <;> norm_num <;> linarith only [h.1,h.2]
  · decide
  · decide

/-- There is a non-boundary witness with C leading at every depth.
For every finite test horizon there is an entire interval just below
the witness with identical prefixes and arbitrarily delayed but finite
loss of the last visible phase. The contraction applies throughout. -/
theorem water_bear_ring_pirate :
    ∃ r x : ℝ, InteriorBracket r ∧ Params r ∧ Box x ∧ F r x = x ∧
      1/2 < x ∧ ¬ Dyadic (row r) ∧ ¬ Dyadic x ∧ Forever r x ∧
      (∀ k : ℕ, 1 ≤ k → cell k x > 2^k-1-cell k (row r) ∧
        cell k x > cell k (row r)-cell k x) ∧
      ∀ K : ℕ, ∃ δ : ℝ, 0 < δ ∧ ∀ s : ℝ, r-δ < s → s < r →
        Params s ∧ ∃ y : ℝ, Box y ∧ F s y = y ∧ 1/2 < y ∧
          cell K (row s) = cell K (row r) ∧ cell K y = cell K x ∧
          ∃ n : ℕ, K < n ∧ FirstMiss s y n ∧ (∀ j : ℕ, n ≤ j → Hidden s y j) := by
  obtain ⟨r,x,br,hr,hx,px,hm,hpos,hv,ha,hb⟩ := interior_exists
  refine ⟨r,x,br,hr,hx,px,hpos,ha,hb,hv,
    fun k hk => leader_C hr hpos.le (by linarith [hx.2]) hk (hv k hk), ?_⟩
  intro K
  obtain ⟨δ,hd,h⟩ := arbitrarily_late br hr hx px hm hv ha hb (max 8 K)
  refine ⟨δ,hd,?_⟩
  intro s h₁ h₂
  obtain ⟨hs,y,hy,py,hy',ea,ey,n,hn,miss⟩ := h s h₁ h₂
  have same {u v : ℝ} (he : cell (max 8 K) u = cell (max 8 K) v) :
      cell K u = cell K v := by
    obtain ⟨d,hkd⟩ := Nat.exists_eq_add_of_le (le_max_right 8 K)
    rw [hkd] at he
    rw [← cell_prefix K d, ← cell_prefix K d v, he]
  exact ⟨hs,y,hy,py,hy',same ea,same ey,n,by omega,miss,
    fun j hj => (only_central_remains hs hy py (by omega)).2 (miss.2.2 j hj)⟩

/-- The exact root at the critical point separates an infinite family
of non-boundary survivors from an interval with no visible phase at k ≥ 8. -/
theorem separating_parameter :
    ∃ R : ℝ, CenterBracket R ∧ Params R ∧ F R (1/2) = 1/2 ∧ Forever R (1/2) ∧
      (∀ t : ℝ, t < R → ∃ r x : ℝ, t < r ∧ r < R ∧ Params r ∧ Box x ∧
        F r x = x ∧ 1/2 < x ∧ Forever r x ∧ ¬ Dyadic (row r) ∧ ¬ Dyadic x) ∧
      ∀ s y : ℝ, R < s → Params s → Box y → F s y = y →
        ∀ k : ℕ, 8 ≤ k → Hidden s y k := by
  obtain ⟨R,br,hR,hp,hv⟩ := center_exists
  refine ⟨R,br,hR,hp,hv,fun _ ht => forever_family hR
    (by linarith [br.1]) hp ht,?_⟩
  intro s y hlt hs hy py k hk
  exact (only_central_remains hs hy py hk).2
    ((right_of_center hR hp hs hy py hlt).2.2 k (by omega))

end WaterBear

/-! ## Alignment -/

/-!
# A fixed orbit and a displaced observer
For this test the logistic parameter and all orbit points are frozen.
Changing the observation row moves no point of the logistic orbit.
-/

namespace WaterBear

def ShiftedLoss (a x : ℝ) (n : ℕ) : Prop :=
  1 ≤ n ∧ (∀ k : ℕ, 1 ≤ k → k < n → Hit k a x) ∧
    (∀ k : ℕ, n ≤ k → ¬ Hit k a x)

/-- With equal tails, any small left shift of just the row forces a
forbidden digit. This says nothing about an unrelated retiling. -/
theorem shifted_loss_bound {a x b : ℝ} (ha' : a < 120/128)
    (hx : x = a - 55/128) (hb : 119/128 ≤ b) (hba : b < a)
    {k : ℕ} (hk : 7 ≤ k) (h : Hit k b x) : (2:ℝ)^k * (a-b) < 1 := by
  obtain ⟨d,rfl⟩ := Nat.exists_eq_add_of_le hk
  have hcb : cell 7 b = 119 := by
    apply cell_of_bounds <;> norm_num <;> linarith
  have hcx : cell 7 x = 64 := by
    apply cell_of_bounds <;> norm_num <;> linarith
  have lo := (suffix_bounds 7 d (by linarith : 0 ≤ b)).1
  have hi := (suffix_bounds 7 d (by linarith : 0 ≤ x)).2
  have cmp : (↑(cell (7+d) x % 2^d) : ℝ) ≤ ↑(cell (7+d) b % 2^d) :=
    Nat.cast_le.mpr (suffix_le (k := 7) (d := d) h)
  rw [hcb] at lo
  rw [hcx] at hi
  have mid := lt_of_lt_of_le hi (add_le_add_right cmp 1)
  have limit := lt_of_lt_of_le mid (add_le_add_right lo 1)
  rw [hx] at limit
  rw [pow_add]
  norm_num at limit
  linarith only [limit]

/-- At the interior witness, the orbit stays exactly the same. For each K
there is a nonempty range of displacements that preserve every address
through K but ultimately remove the central phase. -/
theorem frozen_orbit {r x : ℝ} (br : InteriorBracket r)
    (hm : x = row r - 55/128) (hv : Forever r x) (ha : ¬ Dyadic (row r)) (K : ℕ) :
    ∃ δ : ℝ, 0 < δ ∧ ∀ e : ℝ, 0 < e → e < δ →
      cell K (row r - e) = cell K (row r) ∧
      ∃ n : ℕ, K < n ∧ ShiftedLoss (row r - e) x n ∧
        ∀ j : ℕ, 7 ≤ j → 1 ≤ (2:ℝ)^j * e → ¬ Hit j (row r - e) x := by
  have hlo : 119/128 < row r := by unfold row; linarith [br.1]
  have hhi : row r < 120/128 := by unfold row; linarith [br.2]
  have hx : 0 ≤ x := by linarith
  obtain ⟨c,hc,cs⟩ := digit_margin (by linarith) ha K
  refine ⟨min c (row r - 119/128), lt_min hc (by linarith), ?_⟩
  intro e he he'
  obtain ⟨hec,her⟩ := lt_min_iff.mp he'
  have hb : 119/128 ≤ row r - e := by linarith
  have eq : cell K (row r-e) = cell K (row r) := cs _ (by linarith) (by linarith)
  have force : ∀ j : ℕ, 7 ≤ j → 1 ≤ (2:ℝ)^j * e → ¬ Hit j (row r-e) x := by
    intro j hj hh hhit
    have ht := shifted_loss_bound hhi hm hb (by linarith) hj hhit
    rw [sub_sub_cancel] at ht
    exact (not_lt.mpr hh) ht
  classical
  have fail : ∃ j : ℕ, 1 ≤ j ∧ ¬ Hit j (row r-e) x := by
    obtain ⟨m,h⟩ := pow_unbounded_of_one_lt (1/e) (show (1:ℝ) < 2 by norm_num)
    refine ⟨7+m,by omega,force _ (by omega) ?_⟩
    rw [pow_add]
    linarith only [(div_lt_iff₀ he).mp h]
  obtain ⟨h₁,h₂⟩ := Nat.find_spec fail
  have hb0 : 0 ≤ row r - e := by linarith
  refine ⟨eq,Nat.find fail,?_,⟨h₁,?_,?_⟩,force⟩
  · by_contra! h
    apply h₂
    apply hit_mono hb0 hx h
    unfold Hit
    rw [eq]
    exact hv _ (h₁.trans h)
  · intro j hj hj'
    by_contra h
    exact Nat.find_min fail hj' ⟨hj,h⟩
  · exact fun _ h hhit => h₂ (hit_mono hb0 hx h hhit)

end WaterBear

#print axioms WaterBear.stable_cycle
#print axioms WaterBear.geometric
#print axioms WaterBear.cycle_unique
#print axioms WaterBear.branch_bounds
#print axioms WaterBear.row_formula
#print axioms WaterBear.hit_mono
#print axioms WaterBear.hit_same_tail
#print axioms WaterBear.leader_B
#print axioms WaterBear.leader_C
#print axioms WaterBear.no_dyadic_pair
#print axioms WaterBear.original_left
#print axioms WaterBear.original_right
#print axioms WaterBear.original_broken
#print axioms WaterBear.high_phase
#print axioms WaterBear.low_phase
#print axioms WaterBear.center_exists
#print axioms WaterBear.interior_exists
#print axioms WaterBear.forever_family
#print axioms WaterBear.dense_failure
#print axioms WaterBear.resolution_bound
#print axioms WaterBear.arbitrarily_late
#print axioms WaterBear.first_miss_92
#print axioms WaterBear.water_bear_ring_pirate
#print axioms WaterBear.separating_parameter
#print axioms WaterBear.shifted_loss_bound
#print axioms WaterBear.frozen_orbit
