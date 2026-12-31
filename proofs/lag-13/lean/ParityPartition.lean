import ParityLaw

/-! A finite two-state model. False means even, true means odd.
The formulas apply when the first parity is fair and future parities follow
the stated transition. No sampling law for a plot is assumed. -/
namespace TopLag

def parityKernel : Bool → Bool → ℚ
  | false, _ => 1/2
  | true, false => 1
  | true, true => 0

def count3 (a b c : Bool) : ℕ := a.toNat + b.toNat + c.toNat

def odd3 (a b c : Bool) : Bool := xor a (xor b c)

/-- On admissible triples, a unit weight difference is equivalent to
opposite parity of the two weights. -/
theorem unit_iff_odd3 (a b c d e f : Bool) (h : count3 a b c ≤ 2) (h' : count3 d e f ≤ 2) :
    (count3 a b c + 1 = count3 d e f ∨ count3 d e f + 1 = count3 a b c) ↔
      odd3 a b c ≠ odd3 d e f := by
  cases a <;> cases b <;> cases c <;> cases d <;> cases e <;> cases f <;>
    simp_all [odd3, count3]

def tripleOdd (a : Bool) : ℚ :=
  ∑ b : Bool, ∑ c : Bool,
    parityKernel a b * parityKernel b c * (if odd3 a b c then 1 else 0)

def conditionalOdd : ℕ → Bool → ℚ
  | 0, a => tripleOdd a
  | k+1, a => ∑ b : Bool, parityKernel a b * conditionalOdd k b

theorem conditionalOdd_eq (k : ℕ) :
    (conditionalOdd k false, conditionalOdd k true) = predict k := by
  induction k with
  | zero => norm_num [conditionalOdd, tripleOdd, parityKernel, odd3, predict, Fintype.sum_bool]
  | succ k ih =>
    rw [predict, ← ih]
    simp only [conditionalOdd, Fintype.sum_bool, parityKernel]
    apply Prod.ext <;> simp only <;> ring

def partitionMass (k : ℕ) : ℚ :=
  ∑ a : Bool, ∑ b : Bool, ∑ c : Bool,
    1/2 * parityKernel a b * parityKernel b c *
      (if odd3 a b c then 1 - conditionalOdd k c else conditionalOdd k c)

theorem partitionMass_eq (k : ℕ) : partitionMass k = freezeMass k := by
  rw [freezeMass, ← conditionalOdd_eq]
  simp [partitionMass, Fintype.sum_bool, parityKernel, odd3]
  ring

theorem partitionMass_lag13 : partitionMass 11 = 30039/65536 :=
  (partitionMass_eq 11).trans freezeMass_lag13

#print axioms unit_iff_odd3
#print axioms conditionalOdd_eq
#print axioms partitionMass_eq
#print axioms partitionMass_lag13
end TopLag
