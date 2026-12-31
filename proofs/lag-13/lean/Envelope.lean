import Rare
import Growth
import Mathlib.Tactic.Ring

/-! Uniform integer separation of the levels indexed by odd-input counts.
A block of up to three ordinary steps increases the normalized ratio by
at most 4/3. Six blocks still give a ratio strictly below six. -/
namespace TopLag

theorem odds_sum (m n x : ℕ) :
    odds (m+n) x = odds m x + odds n (step^[m] x) := by
  induction m generalizing x with
  | zero => simp [odds]
  | succ m ih =>
    rw [Nat.succ_add, odds, odds, ih, Function.iterate_succ_apply, add_assoc]

theorem iter_positive (m : ℕ) {x : ℕ} (hx : 0 < x) : 0 < step^[m] x := by
  induction m with
  | zero => exact hx
  | succ m ih => rw [Function.iterate_succ_apply']; exact step_pos ih

theorem envelope_small {m x : ℕ} (hm : m ≤ 3) :
    6 ^ odds m x * x ≤ 2 ^ m * (step^[m] x) ∧
    3 * (2 ^ m * (step^[m] x)) ≤ 4 * (6 ^ odds m x * x) := by
  rcases (by omega : m = 0 ∨ m = 1 ∨ m = 2 ∨ m = 3) with rfl | rfl | rfl | rfl
  · simp [odds]
    omega
  · change 6 ^ (bit x + 0) * x ≤ 2 * step x ∧ 3 * (2 * step x) ≤ 4 * (6 ^ (bit x + 0) * x)
    rcases split_step x with he|ho
    · rw [he.1, he.2]
      simp
      omega
    · rw [ho.1, ho.2.1]
      change 6*x ≤ 2*(3*x+1) ∧ 3*(2*(3*x+1)) ≤ 4*(6*x)
      omega
  · change 6 ^ (bit x + (bit (step x) + 0)) * x ≤ 4 * step (step x) ∧
      3 * (4 * step (step x)) ≤ 4 * (6 ^ (bit x + (bit (step x) + 0)) * x)
    rcases split_step x with he|ho
    · rcases split_step (step x) with he'|ho'
      · rw [he.1, he'.1]
        change 1*x ≤ 4 * step (step x) ∧ 3*(4*step (step x)) ≤ 4*(1*x)
        omega
      · rw [he.1, ho'.1]
        change 6*x ≤ 4 * step (step x) ∧ 3*(4*step (step x)) ≤ 4*(6*x)
        omega
    · rw [ho.1, ho.2.2.2]
      change 6*x ≤ 4 * step (step x) ∧ 3*(4*step (step x)) ≤ 4*(6*x)
      have hh := split_step (step x)
      omega
  · have he : odds 3 x = weight x := by rw [show 3 = 0+3 by decide, odds_head, odds, add_zero]
    rw [he]
    change 6 ^ weight x * x ≤ 8 * hop x ∧ 3 * (8 * hop x) ≤ 4 * (6 ^ weight x * x)
    have hw := weight_le x
    rcases (by omega : weight x = 0 ∨ weight x = 1 ∨ weight x = 2) with h|h|h
    · rw [h, growth_zero h]
      simp
      omega
    · rw [h, pow_one]
      have hh := growth_one h
      omega
    · rw [h, show (6:ℕ)^2 = 36 by decide]
      have hh := growth_two h
      omega

theorem envelope_blocks (k : ℕ) {n x : ℕ} (hn : n ≤ 3*k) :
    6 ^ odds n x * x ≤ 2 ^ n * (step^[n] x) ∧
    3 ^ k * (2 ^ n * (step^[n] x)) ≤ 4 ^ k * (6 ^ odds n x * x) := by
  induction k generalizing n x with
  | zero =>
    rw [show n = 0 by omega]
    simp [odds]
  | succ k ih =>
    let m := min n 3
    let l := n-m
    have hm : m ≤ 3 := min_le_right _ _
    have hl : l ≤ 3*k := by unfold l m; omega
    have hsum : n = m + l := by unfold l m; omega
    obtain ⟨ha,hb⟩ := envelope_small (x := x) hm
    obtain ⟨hc,hd⟩ := ih (x := step^[m] x) hl
    have hind : step^[m+l] x = step^[l] (step^[m] x) := by
      rw [add_comm m l, Function.iterate_add_apply]
    rw [hsum, odds_sum, pow_add, pow_add, hind]
    constructor
    · calc
        _ = 6 ^ odds l (step^[m] x) * (6 ^ odds m x * x) := by ring
        _ ≤ 6 ^ odds l (step^[m] x) * (2 ^ m * step^[m] x) := Nat.mul_le_mul_left _ ha
        _ = 2 ^ m * (6 ^ odds l (step^[m] x) * step^[m] x) := by ring
        _ ≤ 2 ^ m * (2 ^ l * step^[l] (step^[m] x)) := Nat.mul_le_mul_left _ hc
        _ = _ := by ring
    · calc
        _ = (3 * 2^m) * (3^k * (2^l * step^[l] (step^[m] x))) := by
          rw [pow_succ]
          ring
        _ ≤ (3 * 2^m) * (4^k * (6 ^ odds l (step^[m] x) * step^[m] x)) :=
          Nat.mul_le_mul_left _ hd
        _ = (4^k * 6 ^ odds l (step^[m] x)) * (3 * (2^m * step^[m] x)) := by ring
        _ ≤ (4^k * 6 ^ odds l (step^[m] x)) * (4 * (6 ^ odds m x * x)) :=
          Nat.mul_le_mul_left _ hb
        _ = _ := by rw [pow_succ]; ring

theorem envelope {n x : ℕ} (hn : n ≤ 18) (hx : 0 < x) :
    6^(odds n x)*x ≤ 2^n * (step^[n] x) ∧
    2^n * (step^[n] x) < 6^(odds n x+1)*x := by
  obtain ⟨hl,hu⟩ := envelope_blocks 6 (x := x) hn
  refine ⟨hl, ?_⟩
  have hpos : 0 < 6 ^ odds n x * x := Nat.mul_pos (pow_pos (by decide) _) hx
  rw [pow_succ, mul_comm (6 ^ odds n x) 6, mul_assoc]
  change 729 * (2^n * step^[n] x) ≤ 4096 * (6 ^ odds n x * x) at hu
  omega

theorem failure_at_nineteen :
    6 ^ (odds 19 1 + 1) * 1 < 2 ^ 19 * step^[19] 1 := by
  decide

#print axioms odds_sum
#print axioms iter_positive
#print axioms envelope_small
#print axioms envelope_blocks
#print axioms envelope
#print axioms failure_at_nineteen
end TopLag
