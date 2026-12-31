import Decode
import Driver

/-! A three-round parity reading from the lagged Hopf trajectory. -/
open TwoLeg Histories
noncomputable section
namespace TopLag

def fromHeights (s h₀ h₃ : ℝ) : Y → Y := word 3 (decode (readRatio s h₀ h₃))

theorem read_bias {s : ℝ} (hs : 0 < s) (τ : ℕ) {x : ℕ} (hx : 0 < x) :
    decode (readRatio s (height s x (step^[τ] x))
      (height s (hop x) (hop (step^[τ] x)))) = diff τ 3 x := by
  rw [decode_heights hs hx (iter_pos τ hx), three_bias]
  rfl

/-- The two independent shell radii and common logarithmic center cancel. -/
theorem from_shells {s R₀ R₃ : ℝ} (μ : ℝ) (hs : 0 < s) (hr : 0 < R₀) (hr' : 0 < R₃)
    (τ : ℕ) {x : ℕ} (hx : 0 < x) :
    fromHeights s (shellY s μ R₀ x (step^[τ] x) / R₀)
      (shellY s μ R₃ (hop x) (hop (step^[τ] x)) / R₃) = driver τ 3 x := by
  rw [fromHeights, shell_height _ _ _ _ hr, shell_height _ _ _ _ hr',
    read_bias hs τ hx, driver_formula]

theorem read_freeze {s : ℝ} (hs : 0 < s) (τ : ℕ) {x : ℕ} (hx : 0 < x) :
    frozen τ 3 x ↔
      |decode (readRatio s (height s x (step^[τ] x))
        (height s (hop x) (hop (step^[τ] x))))| = 1 := by
  rw [read_bias hs τ hx, freeze_three_iff]

theorem right_freezes {τ x : ℕ} (h : diff τ 3 x = 1) :
    driver τ 3 x = block (-6) 0 := by
  rw [driver_formula, h]
  rfl

theorem left_freezes {τ x : ℕ} (h : diff τ 3 x = -1) :
    driver τ 3 x = block 0 (-6) := by
  rw [driver_formula, h]
  rfl

/-- A frozen block has nonconstant continuous invariants. -/
theorem nonconstant_iff (τ x : ℕ) :
    (∃ f : Y → ℂ, Continuous f ∧ (∀ z, f (driver τ 3 x z) = f z) ∧
      (∃ u v, f u ≠ f v)) ↔ frozen τ 3 x := by
  constructor
  · rintro ⟨f,hc,he,u,v,hne⟩
    by_contra h
    have hn : ∃ z, f z ≠ 0 := by
      by_contra! ha
      exact hne ((ha u).trans (ha v).symm)
    have hf := (driver_rigid h hc hn (c := 1) (fun z => by rw [he, one_mul])).2
    exact hne ((hf u).trans (hf v).symm)
  · intro hf
    rw [freeze_three_iff, abs_eq_max_neg] at hf
    rcases (by omega : diff τ 3 x = 1 ∨ diff τ 3 x = -1) with h | h
    · rw [right_freezes h]
      refine ⟨fun z => TwoLeg.bit (z.2 0), ?_, ?_, (empty,empty), (empty,fun _ => true), ?_⟩
      · exact (continuous_of_discreteTopology (f := TwoLeg.bit)).comp
          ((continuous_apply 0).comp continuous_snd)
      · intro z; simp [block, lag_zero]
      · simp [empty, TwoLeg.bit]
    · rw [left_freezes h]
      refine ⟨fun z => TwoLeg.bit (z.1 0), ?_, ?_, (empty,empty), (fun _ => true,empty), ?_⟩
      · exact (continuous_of_discreteTopology (f := TwoLeg.bit)).comp
          ((continuous_apply 0).comp continuous_fst)
      · intro z; simp [block, lag_zero]
      · simp [empty, TwoLeg.bit]

theorem continuous_invariants_from_height {s : ℝ} (hs : 0 < s) (τ : ℕ) {x : ℕ} (hx : 0 < x) :
    (∃ f : Y → ℂ, Continuous f ∧ (∀ z, f (driver τ 3 x z) = f z) ∧
      (∃ u v, f u ≠ f v)) ↔
    |decode (readRatio s (height s x (step^[τ] x))
      (height s (hop x) (hop (step^[τ] x))))| = 1 :=
  (nonconstant_iff τ x).trans (read_freeze hs τ hx)

/-- Five sample starts on one and the same initial parity class. -/
theorem five_outcomes :
    (odds 13 115 = 5 ∧ diff 13 3 115 = 2) ∧
    (odds 13 19 = 5 ∧ diff 13 3 19 = 1) ∧
    (odds 13 9 = 5 ∧ diff 13 3 9 = 0) ∧
    (odds 13 73 = 5 ∧ diff 13 3 73 = -1) ∧
    (odds 13 1016 = 5 ∧ diff 13 3 1016 = -2) := by decide

theorem off_rim_freeze : odds 13 87 = 4 ∧ odds 13 (hop 87) = 3 ∧ frozen 13 3 87 := by
  rw [freeze_three_iff]
  decide

theorem rare_action {x : ℕ} (hx : x % 1024 = 1016) :
    driver 13 3 x = block 3 (-9) := by
  obtain ⟨h₀,h₃⟩ := (rare_iff x).mpr hx
  rw [driver_formula, diff, h₀, show step^[3] x = hop x by rfl, h₃]
  rfl

#print axioms read_bias
#print axioms from_shells
#print axioms read_freeze
#print axioms right_freezes
#print axioms left_freezes
#print axioms nonconstant_iff
#print axioms continuous_invariants_from_height
#print axioms five_outcomes
#print axioms off_rim_freeze
#print axioms rare_action
end TopLag
