import Dagger
import ExitLaw

/-!
# A statement using the original flight and exit predicates
Zolton & ChatGPT (Codex) · 2 January 2027
-/
namespace Dagger

def OnlySelf (j : Nat) : Prop :=
  ∀ a xs, ExitLaw.Flight a xs (ExitLaw.q j) → a = ExitLaw.q j ∧ xs = [ExitLaw.q j]

theorem gate (j : Nat) (hj : 3 ≤ j) (hp : Pair (4^j) 3) : OnlySelf j :=
  (ExitLaw.singleton_iff (j := j) (by omega)).mpr (exponent4 j hj hp)

theorem first_failure :
    (∀ j, 3 ≤ j → j < 9 → OnlySelf j → Pair (4^j) 3) ∧
    ExitLaw.q 9 = 87381 ∧ OnlySelf 9 ∧ ¬ Pair (4^9) 3 ∧
    Pair (4^9) 93 ∧ ∀ d, d < 93 → ¬ Pair (4^9) d := by
  refine ⟨?_, by decide +kernel, (ExitLaw.singleton_iff (by decide)).mpr (by decide),
    obstruction9.2.2.2, nearest9⟩
  intro j hj h9 h
  exact earlier j hj h9 ((ExitLaw.singleton_iff (j := j) (by omega)).mp h)

#print axioms gate
#print axioms first_failure
end Dagger
