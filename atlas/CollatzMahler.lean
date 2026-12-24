import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum

set_option autoImplicit false

/-! Exact finite differences of the shortcut Collatz map.
No claim of a stopping-time law or a complex functional equation is made. -/

namespace CollatzMahler

def shortcut (x : ℤ) : ℤ :=
  if x % 2 = 0 then x / 2 else (3 * x + 1) / 2

def sign (x : ℤ) : ℤ := if x % 2 = 0 then 1 else -1

def diff (f : ℤ → ℤ) : ℕ → ℤ → ℤ
  | 0, x => f x
  | n + 1, x => diff f n (x + 1) - diff f n x

theorem sign_succ (x : ℤ) : sign (x + 1) = -sign x := by
  unfold sign
  split <;> split <;> omega

theorem diff_two (x : ℤ) :
    diff shortcut 2 x = -sign x * (2 * x + 3) := by
  simp only [diff, shortcut, sign]
  split <;> split <;> split <;> omega

theorem differences (k : ℕ) (x : ℤ) :
    diff shortcut (k + 2) x =
      -sign x * (2 * x + (k : ℤ) + 3) * (-2 : ℤ)^k := by
  induction k generalizing x with
  | zero => simpa using diff_two x
  | succ k ih =>
    change diff shortcut (k + 2) (x + 1) - diff shortcut (k + 2) x = _
    rw [ih, ih, sign_succ, Nat.cast_succ, pow_succ]
    ring

def coefficient (n : ℕ) : ℤ := diff shortcut n 0

theorem coefficient_zero : coefficient 0 = 0 := by decide
theorem coefficient_one : coefficient 1 = 2 := by decide

theorem coefficient_formula (k : ℕ) :
    coefficient (k + 2) = -((k : ℤ) + 3) * (-2 : ℤ)^k := by
  rw [coefficient, differences]
  norm_num [sign]

theorem coefficient_dvd (k : ℕ) : (2 : ℤ)^k ∣ coefficient (k + 2) := by
  rw [coefficient_formula]
  refine ⟨-((k : ℤ) + 3) * (-1 : ℤ)^k, ?_⟩
  rw [show (-2 : ℤ) = 2 * (-1) by decide, mul_pow]
  ring

theorem coefficient_magnitude (k : ℕ) :
    (coefficient (k + 2)).natAbs = (k + 3) * 2^k := by
  rw [coefficient_formula, Int.natAbs_mul, Int.natAbs_pow]
  rw [Int.natAbs_neg]
  change ((↑k : ℤ) + (↑(3 : ℕ) : ℤ)).natAbs * (-2 : ℤ).natAbs ^ k = _
  rw [← Int.natCast_add, Int.natAbs_natCast]
  norm_num

#print axioms coefficient_formula
#print axioms coefficient_dvd
#print axioms coefficient_magnitude

end CollatzMahler
