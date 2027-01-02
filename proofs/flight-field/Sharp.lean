import Harmonic

/-!
# Sharpness for the relaxed distinct-odd envelope
Zolton & ChatGPT (Codex) · 2 January 2027

This list meets the necessary mass bound. No claim is made that the list
can be realized as the prefixes of disjoint Collatz flights.
-/
namespace ExitBound.Distinct

/-- Descending list of the n smallest odd integers above the cutoff. -/
def first : Nat → List Nat
  | 0 => []
  | n+1 => (67108865 + 2*n) :: first n

theorem valid (n : Nat) : (first n).length = n ∧ (first n).Nodup ∧
    ∀ x ∈ first n, 67108865 ≤ x ∧ x < 67108865 + 2*n ∧ x % 2 = 1 := by
  induction n with
  | zero => simp [first]
  | succ n ih =>
    obtain ⟨len, nd, bound⟩ := ih
    rw [first, List.length_cons, len, List.nodup_cons]
    refine ⟨rfl, ⟨fun h => (Nat.lt_irrefl _) (bound _ h).2.1, nd⟩, ?_⟩
    intro x hx
    rcases List.mem_cons.mp hx with (e | h)
    · omega
    · have := bound _ h
      omega

/-- Add the negative fifth-order term to obtain the matching lower bound. -/
def lowPoly (n : Int) : Int :=
  m * poly n - 80*n^2*(n-1)^2*(2*n^2-2*n-1)

theorem lowIdentity (i : Int) :
    (lowPoly (i+1) - lowPoly i)*(m+2*i) = den*m - 1920*i^6 := by
  unfold lowPoly poly den
  grind

def low (n : Nat) : Int := (unit:Int) * lowPoly n

private theorem algebraLow (u c y x q e d : Int) (h : (y - x)*d = c - e) :
    (c*q + u*x)*d - u*y*d = c*(q*d) - c*u + u*e := by grind

theorem lowInc (i : Nat) :
    low (i+1) ≤ (den*m) * (charge (67108865+2*i) : Int) + low i := by
  let d := 67108865 + 2*i
  have h1 : (unit : Int) ≤ (charge d : Int) * d := by
    rw [← Int.natCast_mul, Int.ofNat_le]
    exact Nat.le_of_lt (rounds_up _ (by unfold d; omega))
  have h2 := Int.mul_le_mul_of_nonneg_left h1 (by decide +kernel : 0 ≤ den*m)
  have h3 : (d : Int) = m + 2*(i : Int) := by unfold d m; omega
  have h4 : 0 < (d : Int) := by unfold d; omega
  have h5 := Int.pow_nonneg (m:=6) (Int.natCast_nonneg i)
  have h6 := Int.mul_le_mul_of_nonneg_left (Int.mul_nonneg (by decide : (0:Int) ≤ 1920) h5)
    (Int.natCast_nonneg unit)
  change low (i+1) ≤ (den*m) * (charge d : Int) + low i
  unfold low
  apply Int.le_of_mul_le_mul_right _ h4
  rw [h3] at h2 ⊢
  simp only [Int.natCast_add, Int.natCast_one]
  have hg := algebraLow (unit:Int) _ _ _ (charge d) _ _ (lowIdentity i)
  omega

theorem lowCost (n : Nat) :
    low n ≤ (den*m) * (cost (first n) : Int) := by
  induction n with
  | zero => decide +kernel
  | succ n ih =>
    have h := lowInc n
    rw [first, cost, Int.natCast_add, Int.mul_add]
    omega

theorem sharp : ∃ xs : List Nat, xs.length = 941014 ∧ xs.Nodup ∧
    (∀ x ∈ xs, 67108865 ≤ x ∧ x % 2 = 1) ∧ 13829172780337380 ≤ cost xs := by
  obtain ⟨len, nd, bound⟩ := valid 941014
  refine ⟨first 941014, len, nd, fun x hx => ⟨(bound x hx).1, (bound x hx).2.2⟩, ?_⟩
  have t : (den*m) * 13829172780337380 ≤ low 941014 := by decide +kernel
  have h := Int.le_trans t (lowCost 941014)
  apply Int.ofNat_le.mp
  exact Int.le_of_mul_le_mul_left h (by decide +kernel)

#print axioms sharp
end ExitBound.Distinct
