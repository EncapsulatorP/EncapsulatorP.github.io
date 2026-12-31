/-
  Kernel bridge · the repunit flight is a slope at a fixed point
  --------------------------------------------------------------
  Lean 4 core only (no Mathlib, no `sorry`, no `native_decide`).

  The Collatz shortcut step on odd integers is x ↦ (3x + 1)/2. Written without
  division: `step x y` means 2·y = 3·x + 1.

  1. −1 is a fixed point of the step.
  2. Around −1 the step is exactly linear: −1 + 2t ↦ −1 + 3t (slope 3/2).
  3. Hence the binary repunit 2^k − 1 = −1 + 2^k flies along
     −1 + 3^j · 2^(k−j) for j = 0..k, which is the closed form
     S^j(2^k − 1) = 3^j · 2^(k−j) − 1 of the Treasures page.
  4. Two norms: the distance to −1 after j steps is 3^j · 2^(k−j). Its exact
     power of two is k − j, one less at each step, while its size grows by 3/2.

  5. The inverse flight has the same form at the fixed point −1/3 of
     n ↦ 4n + 1: the predecessors (m·2^k − 1)/3 satisfy 3n + 1 = m·2^k.

  This places the repunit flight and the inverse flight (2-adic kernel) under
  the same mechanism as the real fixed-point results (slope at a fixed point).
  It says nothing about what an orbit does after it leaves the repunit ladder.
-/

namespace KernelBridge

/-- One shortcut step, without division: 2·y = 3·x + 1. -/
def step (x y : Int) : Prop := 2 * y = 3 * x + 1

/-- −1 is fixed by the shortcut step. -/
theorem fixed_minus_one : step (-1) (-1) := by unfold step; omega

/-- −1 is the only fixed point. -/
theorem fixed_unique (x : Int) : step x x ↔ x = -1 := by unfold step; omega

/-- Exact linearization at −1: −1 + 2t ↦ −1 + 3t, for every integer t. -/
theorem linear_at_minus_one (t : Int) : step (-1 + 2 * t) (-1 + 3 * t) := by
  unfold step; omega

/-- The step is a function: the image is determined. -/
theorem step_unique (x y y' : Int) (h : step x y) (h' : step x y') : y = y' := by
  unfold step at *; omega

/-- The point of the repunit ladder after j steps, from 2^(j+m) − 1. -/
def ladder (j m : Nat) : Int := ((3 ^ j * 2 ^ m : Nat) : Int) - 1

/-- Start of the ladder: the binary repunit 2^k − 1. -/
theorem ladder_zero (k : Nat) : ladder 0 k = ((2 ^ k : Nat) : Int) - 1 := by
  unfold ladder; simp

/-- One step along the ladder: 3^j·2^(m+1) − 1 ↦ 3^(j+1)·2^m − 1. -/
theorem ladder_step (j m : Nat) : step (ladder j (m + 1)) (ladder (j + 1) m) := by
  unfold step ladder
  have h1 : 3 ^ j * 2 ^ (m + 1) = 2 * (3 ^ j * 2 ^ m) := by
    rw [Nat.pow_succ]; rw [Nat.mul_comm (2 ^ m) 2, ← Nat.mul_assoc, Nat.mul_comm (3 ^ j) 2, Nat.mul_assoc]
  have h2 : 3 ^ (j + 1) * 2 ^ m = 3 * (3 ^ j * 2 ^ m) := by
    rw [Nat.pow_succ]; rw [Nat.mul_comm (3 ^ j) 3, Nat.mul_assoc]
  rw [h1, h2]
  omega

/-- A flight of j steps from x to y. -/
inductive Flight : Nat → Int → Int → Prop
  | zero (x : Int) : Flight 0 x x
  | succ {j : Nat} {x y z : Int} : Flight j x y → step y z → Flight (j + 1) x z

/-- The repunit's first flight: for j ≤ k, j shortcut steps take 2^k − 1
    to 3^j · 2^(k−j) − 1. Stated with k = j + m. -/
theorem repunit_flight (j m : Nat) : Flight j (ladder 0 (j + m)) (ladder j m) := by
  induction j generalizing m with
  | zero => simpa using Flight.zero (ladder 0 m)
  | succ j ih =>
    have h := ih (m + 1)
    have e : j + (m + 1) = j + 1 + m := by omega
    rw [e] at h
    exact Flight.succ h (ladder_step j m)

/-- The flight ends, after k steps, at 3^k − 1. -/
theorem repunit_lands (k : Nat) : Flight k (ladder 0 k) (((3 ^ k : Nat) : Int) - 1) := by
  have h := repunit_flight k 0
  simpa [ladder] using h

/-- Powers of three are odd. -/
theorem three_pow_odd (j : Nat) : 3 ^ j % 2 = 1 := by
  induction j with
  | zero => rfl
  | succ j ih => rw [Nat.pow_succ]; omega

/-- Two norms, the 2-adic side: the distance to the fixed point after j steps
    is 3^j · 2^m, divisible by 2^m and not by 2^(m+1). The exact power of two
    drops by one at each step. -/
theorem distance_two_power (j m : Nat) :
    2 ^ m ∣ 3 ^ j * 2 ^ m ∧ ¬ 2 ^ (m + 1) ∣ 3 ^ j * 2 ^ m := by
  refine ⟨Nat.dvd_mul_left _ _, ?_⟩
  intro ⟨q, hq⟩
  have hpos : 0 < 2 ^ m := Nat.two_pow_pos m
  have h : 3 ^ j * 2 ^ m = (2 * q) * 2 ^ m := by
    rw [hq, Nat.pow_succ]; rw [Nat.mul_comm (2 ^ m) 2, Nat.mul_assoc, Nat.mul_comm (2 ^ m) q, ← Nat.mul_assoc]
  have h' : 3 ^ j = 2 * q := Nat.eq_of_mul_eq_mul_right hpos h
  have := three_pow_odd j
  omega

/-- Two norms, the real side: each step multiplies the distance by 3/2,
    written as 2 · (next distance) = 3 · (distance). -/
theorem distance_real_growth (j m : Nat) :
    2 * (3 ^ (j + 1) * 2 ^ m) = 3 * (3 ^ j * 2 ^ (m + 1)) := by
  rw [Nat.pow_succ, Nat.pow_succ]
  rw [Nat.mul_comm (3 ^ j) 3, Nat.mul_assoc, Nat.mul_comm (2 ^ m) 2, ← Nat.mul_assoc (3 ^ j) 2, Nat.mul_comm (3 ^ j) 2,
      Nat.mul_assoc 2, ← Nat.mul_assoc 2 3, ← Nat.mul_assoc 3 2]

/-- Worked case k = 5: 31 → 47 → 71 → 107 → 161 → 242 = 3^5 − 1. -/
theorem repunit_31 :
    step 31 47 ∧ step 47 71 ∧ step 71 107 ∧ step 107 161 ∧ step 161 242 := by
  unfold step; decide

/-! ## The inverse flight: the same mechanism at the fixed point −1/3

  The odd predecessors of an odd m under the accelerated map are the integers
  n with 3·n + 1 = m·2^k. Two more halvings send n to 4n + 1. That map fixes
  −1/3, written here without division: the quantity 3n + 1, three times the
  distance to −1/3, is multiplied by exactly 4.
-/

/-- n is the predecessor of m with k halvings: 3·n + 1 = m·2^k. -/
def pred (m : Int) (k : Nat) (n : Int) : Prop := 3 * n + 1 = m * ((2 ^ k : Nat) : Int)

/-- Exact linearization at −1/3: under n ↦ 4n + 1 the quantity 3n + 1 is
    multiplied by 4, for every integer n. -/
theorem linear_at_minus_third (n : Int) : 3 * (4 * n + 1) + 1 = 4 * (3 * n + 1) := by omega

/-- −1/3 is the only fixed point of n ↦ 4n + 1: x = 4x + 1 ⇔ 3x = −1. -/
theorem fixed_minus_third (x : Int) : 3 * x = 3 * (4 * x + 1) ↔ 3 * x + 1 = 0 := by omega

/-- The growth law: if n is the predecessor with k halvings, then 4n + 1 is
    the predecessor with k + 2 halvings. -/
theorem pred_step (m n : Int) (k : Nat) (h : pred m k n) : pred m (k + 2) (4 * n + 1) := by
  unfold pred at *
  have e : ((2 ^ (k + 2) : Nat) : Int) = 4 * ((2 ^ k : Nat) : Int) := by
    have : 2 ^ (k + 2) = 4 * 2 ^ k := by
      rw [Nat.pow_succ, Nat.pow_succ]; omega
    rw [this]; simp
  rw [e, ← Int.mul_assoc, Int.mul_comm m 4, Int.mul_assoc, ← h]
  omega

/-- The predecessor is unique. -/
theorem pred_unique (m n n' : Int) (k : Nat) (h : pred m k n) (h' : pred m k n') : n = n' := by
  unfold pred at *; omega

/-- Two norms, the 2-adic side: 3·n ≡ −1 modulo 2^k, so the predecessors
    approach −1/3 as k grows. -/
theorem pred_near_minus_third (m n : Int) (k : Nat) (h : pred m k n) :
    ((2 ^ k : Nat) : Int) ∣ 3 * n + 1 := by
  unfold pred at h; rw [h]; exact Int.dvd_mul_left _ _

/-- Worked case, seed 137: predecessors 91, 365, 1461, 5845 at k = 1, 3, 5, 7. -/
theorem pred_137 : pred 137 1 91 ∧ pred 137 3 365 ∧ pred 137 5 1461 ∧ pred 137 7 5845 := by
  unfold pred; decide

/-- The same four numbers through the growth law. -/
theorem pred_137_chain : 4 * 91 + 1 = (365 : Int) ∧ 4 * 365 + 1 = (1461 : Int) ∧ 4 * 1461 + 1 = (5845 : Int) := by
  decide

end KernelBridge

#print axioms KernelBridge.repunit_flight
#print axioms KernelBridge.distance_two_power
#print axioms KernelBridge.linear_at_minus_one
#print axioms KernelBridge.pred_step
