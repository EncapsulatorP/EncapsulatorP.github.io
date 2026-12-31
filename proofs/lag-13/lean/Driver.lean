import Rare
import Boundary

/-! Odd counts of delay windows drive the schedules. Input bits belong
to ordinary positive Collatz trajectories. The action is on two full
sign histories, a separate space. Order is early bit, then delayed bit. -/
open TwoLeg
namespace TopLag

def letter (x : ℕ) : Move := if bit x = 1 then .a else .b
def pairs : ℕ → ℕ → ℕ → List (Move × Move)
  | 0, _, _ => []
  | n+1, x, y => (letter x, letter y) :: pairs n (step x) (step y)

def driver (τ n x : ℕ) : Y → Y := play (unpack (pairs n x (step^[τ] x)))
def diff (τ n x : ℕ) : ℤ := (odds τ x : ℤ) - (odds τ (step^[n] x) : ℤ)
def frozen (τ n x : ℕ) : Prop := dx n (diff τ n x) = 0 ∨ dy n (diff τ n x) = 0

theorem iter_pos (n : ℕ) {x : ℕ} (h : 0 < x) : 0 < step^[n] x := by
  induction n with
  | zero => exact h
  | succ n ih => rw [Function.iterate_succ_apply']; exact step_pos ih

theorem pairs_length (n x y : ℕ) : (pairs n x y).length = n := by
  induction n generalizing x y with
  | zero => rfl
  | succ n ih => simp only [pairs, List.length_cons, ih]

theorem score_pair (x y : ℕ) :
    pairScore (letter x,letter y) = (bit x : ℤ) - (bit y : ℤ) := by
  have hx : bit x = 0 ∨ bit x = 1 := by unfold bit; omega
  have hy : bit y = 0 ∨ bit y = 1 := by unfold bit; omega
  rcases hx with hx|hx <;> rcases hy with hy|hy <;> simp [letter, hx, hy, pairScore]

theorem pairs_score (n x y : ℕ) :
    score (pairs n x y) = (odds n x : ℤ) - (odds n y : ℤ) := by
  induction n generalizing x y with
  | zero => rfl
  | succ n ih =>
    rw [pairs, score_cons, score_pair, ih, odds, odds]
    omega

theorem odds_concat (n m x : ℕ) :
    odds (n+m) x = odds n x + odds m (step^[n] x) := by
  induction n generalizing x with
  | zero => simp [odds]
  | succ n ih =>
    rw [Nat.succ_add, odds, Function.iterate_succ_apply, ih, ← add_assoc]
    rfl

theorem telescoping (τ n x : ℕ) :
    (odds n x : ℤ) - (odds n (step^[τ] x) : ℤ) = diff τ n x := by
  have h := odds_concat τ n x
  rw [add_comm τ n, odds_concat n τ x] at h
  unfold diff
  omega

theorem driver_formula (τ n x : ℕ) : driver τ n x = word n (diff τ n x) := by
  rw [driver, play_pairs, pairs_length, pairs_score, telescoping]

theorem three_bias (τ x : ℕ) :
    diff τ 3 x = (weight x : ℤ) - (weight (step^[τ] x) : ℤ) := by
  rw [← telescoping]
  simp [odds, weight, add_assoc]

theorem freeze_three_iff (τ x : ℕ) :
    frozen τ 3 x ↔ |diff τ 3 x| = 1 := by
  rw [frozen, threshold]
  omega

theorem odds_limit : ∀ n x : ℕ, 2 * odds n x ≤ n + 1
  | 0, _ => by simp [odds]
  | 1, x => by simp [odds, bit]; omega
  | n+2, x => by
    have hi := odds_limit n (step (step x))
    have hb : bit x + bit (step x) ≤ 1 := by
      rcases split_step x with he | ho
      · rw [he.1, zero_add]; unfold bit; omega
      · omega
    rw [odds, odds]
    omega

theorem horizon {τ n x : ℕ} (h : frozen τ n x) : n ≤ 3 * ((τ+1)/2) := by
  rw [frozen, threshold, diff, abs_eq_max_neg] at h
  have h₀ := odds_limit τ x
  have h₁ := odds_limit τ (step^[n] x)
  omega

theorem rim_horizon {n x : ℕ} (hj : odds 13 x = 5) (h : frozen 13 n x) : n ≤ 15 := by
  rw [frozen, threshold, diff, abs_eq_max_neg] at h
  have h₁ := odds_limit 13 (step^[n] x)
  omega

theorem last_freeze : odds 13 2078079 = 7 ∧ odds 13 (step^[21] 2078079) = 0 ∧
    driver 13 21 2078079 = block (-42) 0 := by
  have h₀ : odds 13 2078079 = 7 := by decide
  have h₁ : odds 13 (step^[21] 2078079) = 0 := by decide
  refine ⟨h₀,h₁,?_⟩
  rw [driver_formula, diff, h₀, h₁]
  rfl

theorem last_rim_freeze : odds 13 46025 = 5 ∧ odds 13 (step^[15] 46025) = 0 ∧
    driver 13 15 46025 = block (-30) 0 := by
  have h₀ : odds 13 46025 = 5 := by decide
  have h₁ : odds 13 (step^[15] 46025) = 0 := by decide
  refine ⟨h₀,h₁,?_⟩
  rw [driver_formula, diff, h₀, h₁]
  rfl

theorem frozen_uncountable {τ n x : ℕ} (hf : frozen τ n x) :
    Uncountable (Fix (driver τ n x)) := by
  rw [driver_formula]
  exact Histories.fixed_pair_uncountable hf

theorem driver_rigid {τ n x : ℕ} (h : ¬ frozen τ n x)
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hne : ∃ z, f z ≠ 0)
    (he : ∀ z, f (driver τ n x z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (Histories.empty, Histories.empty) := by
  rw [driver_formula] at he
  exact off_boundary_rigid (mt (threshold n (diff τ n x)).mpr h) hc hne he

theorem lag13_rigid {n x : ℕ} (hn : 21 < n)
    {f : Y → ℂ} {c : ℂ} (hc : Continuous f) (hne : ∃ z, f z ≠ 0)
    (he : ∀ z, f (driver 13 n x z) = c * f z) :
    c = 1 ∧ ∀ z, f z = f (Histories.empty, Histories.empty) := by
  apply driver_rigid _ hc hne he
  intro hf
  exact (Nat.not_le.mpr hn) (horizon hf)

#print axioms iter_pos
#print axioms pairs_length
#print axioms score_pair
#print axioms pairs_score
#print axioms odds_concat
#print axioms telescoping
#print axioms driver_formula
#print axioms three_bias
#print axioms freeze_three_iff
#print axioms odds_limit
#print axioms horizon
#print axioms rim_horizon
#print axioms last_freeze
#print axioms last_rim_freeze
#print axioms frozen_uncountable
#print axioms driver_rigid
#print axioms lag13_rigid
end TopLag
