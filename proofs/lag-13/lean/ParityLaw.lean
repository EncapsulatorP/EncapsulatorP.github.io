import Schedule
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum

/-! Conditional prediction under the prescribed two-state recurrence.
The index k counts intervening transitions, so lag 13 gives k = 11.
These are rational equalities, independent of the empirical sampling law. -/
namespace TopLag

def predict : ℕ → ℚ × ℚ
  | 0 => (3/4, 1/2)
  | k+1 =>
    let u := predict k
    ((u.1 + u.2)/2, u.1)

def freezeMass (k : ℕ) : ℚ :=
  5/8 - 3 * (predict k).1 / 8 + (predict k).2 / 8

theorem predict_closed (k : ℕ) :
    predict k = (2/3 + (-1/2 : ℚ)^k / 12, 2/3 - (-1/2 : ℚ)^k / 6) := by
  induction k with
  | zero => norm_num [predict]
  | succ k ih =>
    rw [predict, ih, pow_succ]
    apply Prod.ext <;> simp only <;> ring

theorem freezeMass_closed (k : ℕ) :
    freezeMass k = 11/24 - (5/96) * (-1/2 : ℚ)^k := by
  rw [freezeMass, predict_closed]
  simp only
  ring

theorem freezeMass_contract (k : ℕ) :
    freezeMass (k+1) - 11/24 = -1/2 * (freezeMass k - 11/24) := by
  rw [freezeMass_closed, freezeMass_closed, pow_succ]
  ring

theorem freezeMass_lag13 : freezeMass 11 = 30039/65536 := by
  rw [freezeMass_closed]
  norm_num

#print axioms predict_closed
#print axioms freezeMass_closed
#print axioms freezeMass_contract
#print axioms freezeMass_lag13
end TopLag
