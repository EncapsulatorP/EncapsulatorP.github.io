import Mersenne
import Shadow
import Bridge

/-!
# A common index, two different tests
Zolton & ChatGPT (Codex) · 2 January 2027

The six odd branches depend on the *last six binary digits*.
Isolation depends on the *length* of the repunit modulo six.
-/
namespace Six
open Mersenne

theorem length_gate (j : Nat) (hj : 2 ≤ j) :
    (M (2*j) % 63 = 0 ↔ Dagger.OnlySelf j) := by
  unfold M Dagger.OnlySelf
  rw [Shadow.six, ExitLaw.singleton_iff hj]
  omega

theorem joint (j : Nat) (hj : 3 ≤ j) (hp : Dagger.Pair (4^j) 3) :
    M (2*j) % 63 = 0 ∧ (run (M (2*j)) 6).2 = 6 ∧
    3 * ExitLaw.q j = M (2*j) ∧ ¬ prime (M (2*j)) := by
  refine ⟨(length_gate j (by omega)).mpr (Dagger.gate j hj hp),
    lag_six _ (by omega), ?_, ?_⟩
  · have a := ExitLaw.q_pow j
    unfold M
    rw [Nat.pow_mul]
    change 3 * ExitLaw.q j = 4^j-1
    omega
  · have h := Shadow.composite j (by omega)
    intro p
    exact p.2 3 (by decide) h.1 h.2

theorem separate :
    (run (M 8) 6).2 = 6 ∧ M 8 % 63 ≠ 0 ∧ ¬ Dagger.OnlySelf 4 ∧
    M 18 % 63 = 0 ∧ Dagger.OnlySelf 9 ∧ ¬ Dagger.Pair (4^9) 3 := by
  refine ⟨lag_six 8 (by decide), by decide, ?_, by decide,
    Dagger.first_failure.2.2.1, Dagger.obstruction9.2.2.2⟩
  intro h
  exact (by decide : M 8 % 63 ≠ 0) ((length_gate 4 (by decide)).mpr h)

theorem ninth :
    ExitLaw.q 9 = 87381 ∧ M 18 = 262143 ∧
    (run (M 18) 18).2 = 18 ∧ 9 ∣ M 18 ∧
    4^9 - 3 = 11 * (23831 : Nat) ∧ Dagger.Pair (4^9) 93 := by
  exact ⟨by decide, by decide, by decide, by decide,
    Dagger.obstruction9.2.2.1, Dagger.nearest9.1⟩

#print axioms length_gate
#print axioms joint
#print axioms separate
#print axioms ninth
end Six
