import Envelope
import RingRead
import Aim
import ParityPartition

/-! Exact normalized heights at both ends of an arbitrary number of
rounds recover the induced action on the two histories. -/
noncomputable section
open TwoLeg
namespace TopLag

def observe (s : ℝ) (τ x : ℕ) : ℝ := height s x (step^[τ] x)

def recover (s : ℝ) (τ n : ℕ) (u v : ℝ) : Y → Y :=
  word n ((readCount τ s u : ℤ) - (readCount τ s v : ℤ))

theorem recover_count {s : ℝ} (hs : 0 < s) {τ : ℕ} (hτ : τ ≤ 18)
    {x : ℕ} (hx : 0 < x) : readCount τ s (observe s τ x) = odds τ x :=
  count_of_height hs hx (iter_pos τ hx) (envelope hτ hx).1 (envelope hτ hx).2

theorem recover_driver {s : ℝ} (hs : 0 < s) {τ : ℕ} (hτ : τ ≤ 18)
    (n : ℕ) {x : ℕ} (hx : 0 < x) :
    recover s τ n (observe s τ x) (observe s τ (step^[n] x)) = driver τ n x := by
  rw [recover, recover_count hs hτ hx, recover_count hs hτ (iter_pos n hx), driver_formula, diff]

theorem top13 {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    (∃ f : Y → ℂ, Continuous f ∧ (∀ z, f (driver 13 3 x z) = f z) ∧
      (∃ u v, f u ≠ f v)) ↔
    |(readCount 13 s (observe s 13 x) : ℤ) -
      (readCount 13 s (observe s 13 (hop x)) : ℤ)| = 1 := by
  rw [nonconstant_iff, freeze_three_iff, recover_count hs (by decide) hx,
      recover_count hs (by decide) (hop_pos hx)]
  rfl

theorem top13_rare {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    (readCount 13 s (observe s 13 x) = 5 ∧ readCount 13 s (observe s 13 (hop x)) = 7) ↔
      x % 1024 = 1016 := by
  rw [recover_count hs (by decide) hx, recover_count hs (by decide) (hop_pos hx), rare_iff]

theorem all_depths_lag13 {s : ℝ} (hs : 0 < s) (n : ℕ) {x : ℕ} (hx : 0 < x) :
    recover s 13 n (observe s 13 x) (observe s 13 (step^[n] x)) = driver 13 n x :=
  recover_driver hs (by decide) n hx

#print axioms recover_count
#print axioms recover_driver
#print axioms top13
#print axioms top13_rare
#print axioms all_depths_lag13
end TopLag
