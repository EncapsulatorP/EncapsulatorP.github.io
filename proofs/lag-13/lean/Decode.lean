import Growth
import HopfRead

/-! Classify a three-round score from two normalized Hopf heights. -/
noncomputable section
namespace TopLag

def bias (x y : ℕ) : ℤ := (weight x : ℤ) - (weight y : ℤ)
def ratio (x y : ℕ) : ℝ := ((hop x : ℝ)*y)/((x : ℝ)*hop y)

def decode (q : ℝ) : ℤ :=
  if 18 < q then 2 else if 3 < q then 1 else
    if q < 1/18 then -2 else if q < 1/3 then -1 else 0

theorem growth_mul {x y : ℕ} (hx : 0 < x) :
    (6 : ℝ) ^ weight x * (x*y : ℕ) ≤ 8 * (hop x : ℝ) * y ∧
    8 * (hop x : ℝ) * y ≤ (8 : ℝ) ^ weight x * (x*y : ℕ) := by
  obtain ⟨ha,hb⟩ := growth hx
  have hl := Nat.mul_le_mul_right y ha
  have hu := Nat.mul_le_mul_right y hb
  rw [mul_assoc (6 ^ weight x)] at hl
  rw [mul_assoc (8 ^ weight x)] at hu
  constructor
  · exact_mod_cast hl
  · exact_mod_cast hu

/-- Any quotient within a multiplicative factor 4/3 is sufficient. -/
theorem robust_aux {i j : ℕ} (hi : i ≤ 2) (hj : j ≤ 2)
    {a b v z : ℝ} (hv : 0 < v) (hb : 0 < b)
    (hlx : 6^i*v ≤ a) (hux : a ≤ 8^i*v)
    (hly : 6^j*v ≤ b) (huy : b ≤ 8^j*v)
    (hlo : 3*a ≤ 4*(z*b)) (hhi : 3*(z*b) ≤ 4*a) :
    decode z = (i : ℤ) - (j : ℤ) := by
  have bounds :
      (i = j → 1/3 < z ∧ z < 3) ∧
      (i = j+1 → 3 < z ∧ z < 18) ∧
      (j = i+1 → 1/18 < z ∧ z < 1/3) ∧
      (i = j+2 → 18 < z) ∧ (j = i+2 → z < 1/18) := by
    have lt (c : ℝ) : c < z ↔ c*b < z*b := (mul_lt_mul_iff_of_pos_right hb).symm
    have gt (c : ℝ) : z < c ↔ z*b < c*b := (mul_lt_mul_iff_of_pos_right hb).symm
    rw [lt, gt, lt, gt, lt, gt, lt, gt]
    interval_cases i <;> interval_cases j <;>
      norm_num at hlx hux hly huy ⊢ <;> (try constructor) <;> linarith only [hlx,hux,hly,huy,hlo,hhi,hv]
  obtain ⟨h₀,h₁,h₂,h₃,h₄⟩ := bounds
  unfold decode
  rcases (by omega : i = j ∨ i = j+1 ∨ j = i+1 ∨ i = j+2 ∨ j = i+2)
    with h|h|h|h|h
  · specialize h₀ h
    rw [if_neg (by linarith : ¬18 < z), if_neg (by linarith : ¬3 < z),
      if_neg (by linarith : ¬z < 1/18), if_neg (by linarith : ¬z < 1/3)]
    omega
  · specialize h₁ h
    rw [if_neg (by linarith : ¬18 < z), if_pos h₁.1]
    omega
  · specialize h₂ h
    rw [if_neg (by linarith : ¬18 < z), if_neg (by linarith : ¬3 < z),
      if_neg (by linarith : ¬z < 1/18), if_pos h₂.2]
    omega
  · rw [if_pos (h₃ h)]
    omega
  · specialize h₄ h
    rw [if_neg (by linarith : ¬18 < z), if_neg (by linarith : ¬3 < z), if_pos h₄]
    omega

theorem decode_robust {x y : ℕ} (hx : 0 < x) (hy : 0 < y)
    {z : ℝ} (hl : 3 * ratio x y ≤ 4 * z) (hu : 3 * z ≤ 4 * ratio x y) :
    decode z = bias x y := by
  have hh := hop_pos hy
  have hb : 0 < (x : ℝ) * hop y := by positivity
  have hi := growth_mul (y := y) hx
  have hj := growth_mul (y := x) hy
  rw [Nat.mul_comm y x] at hj
  unfold ratio at hl hu
  rw [← mul_div_assoc, div_le_iff₀ hb] at hl
  rw [← mul_div_assoc, le_div_iff₀ hb] at hu
  apply robust_aux (weight_le x) (weight_le y) (by positivity : 0 < ((x*y : ℕ) : ℝ))
    (by positivity : 0 < 8 * (hop y : ℝ) * x) hi.1 hi.2 hj.1 hj.2
  · linarith
  · linarith

theorem decode_ratio {x y : ℕ} (hx : 0 < x) (hy : 0 < y) :
    decode (ratio x y) = bias x y := by
  have hh := hop_pos hy
  have hg := hop_pos hx
  have h : 0 < ratio x y := by unfold ratio; positivity
  exact decode_robust hx hy (by linarith) (by linarith)

theorem decode_heights {s : ℝ} (hs : 0 < s) {x y : ℕ} (hx : 0 < x) (hy : 0 < y) :
    decode (readRatio s (height s x y) (height s (hop x) (hop y))) = bias x y := by
  have hh := hop_pos hy
  have hg := hop_pos hx
  rw [readRatio_height hs (by positivity) (by positivity) (by positivity) (by positivity)]
  exact decode_ratio hx hy

#print axioms growth_mul
#print axioms robust_aux
#print axioms decode_robust
#print axioms decode_ratio
#print axioms decode_heights
end TopLag
