/-
  Wansun · finite kernel checks (Lean 4 core, no Mathlib, no `sorry`,
  no `native_decide`).

  M_q(n,z) = 2^(3 − ⌊n/h⌋) · Σ_{k ≡ z (mod q), k ≤ n} (−1)^k C(n,k) (k−z)/q,
  q = 2^r, h = q/2 (weight-one Sun–Wan sum, arXiv:math/0512012).

  Checked here, from the defining sum, for every cell of the blocks listed:
    M_q(mq+u, z) is an integer, and it is odd ⇔ u ≥ h and (z AND u) = z.
  These are finite checks. The statement for all r and m is not proved here.
-/
namespace Wansun

/-- Next row of Pascal's triangle. -/
def nextRow : List Nat → List Nat
  | [] => [1]
  | a :: t => a :: (List.zipWith (· + ·) (a :: t) (t ++ [0]))

def pascal : Nat → List Nat
  | 0 => [1]
  | n + 1 => nextRow (pascal n)

/-- The signed weight-one sum L_q(n,z), accumulated over k = 0..n. -/
def sumL (q z : Nat) : List Nat → Nat → Int → Int
  | [], _, acc => acc
  | c :: t, k, acc =>
      let term : Int := if k % q = z then (c : Int) * (((k - z) / q : Nat) : Int) else 0
      sumL q z t (k + 1) (if k % 2 = 0 then acc + term else acc - term)

/-- One cell: integrality of M and agreement of its parity with the mask. -/
def cellOK (r m u z : Nat) : Bool :=
  let q := 2 ^ r
  let h := q / 2
  let n := m * q + u
  let L := sumL q z (pascal n) 0 0
  let d : Int := ((2 ^ (n / h - 3) : Nat) : Int)
  let M := L / d
  (L % d == 0) && ((M % 2 != 0) == (decide (h ≤ u) && ((z &&& u) == z)))

/-- A whole q × q block at block index m. -/
def blockOK (r m : Nat) : Bool :=
  (List.range (2 ^ r)).all fun u => (List.range (2 ^ r)).all fun z => cellOK r m u z

/-- Number of cells the mask marks odd in one block. -/
def maskCount (r : Nat) : Nat :=
  ((List.range (2 ^ r)).map fun u =>
    ((List.range (2 ^ r)).filter fun z => decide (2 ^ r / 2 ≤ u) && ((z &&& u) == z)).length).foldl (· + ·) 0

set_option maxRecDepth 100000 in
theorem blocks_r1 : (blockOK 1 2 && blockOK 1 3 && blockOK 1 4 && blockOK 1 5) = true := by decide
set_option maxRecDepth 100000 in
theorem blocks_r2 : (blockOK 2 2 && blockOK 2 3 && blockOK 2 4 && blockOK 2 5) = true := by decide
set_option maxRecDepth 100000 in
theorem blocks_r3 : (blockOK 3 2 && blockOK 3 3 && blockOK 3 4 && blockOK 3 5) = true := by decide

set_option maxRecDepth 100000 in
theorem blocks_r4 : (blockOK 4 2 && blockOK 4 3 && blockOK 4 4 && blockOK 4 5) = true := by decide
/-- The row n = mq is entirely even (the supplied congruence at u = 0), q = 8, m = 2..5. -/
theorem zero_row_even_q8 :
    ((List.range 8).all fun z =>
      (List.range 4).all fun i => (sumL 8 z (pascal ((i + 2) * 8)) 0 0 / ((2 ^ ((i + 2) * 8 / 4 - 3) : Nat) : Int)) % 2 == 0) = true := by
  decide

/-- The mask marks 2 · 3^(r−1) cells per block, r = 1..6. -/
theorem mask_count :
    maskCount 1 = 2 ∧ maskCount 2 = 6 ∧ maskCount 3 = 18 ∧ maskCount 4 = 54 ∧
    maskCount 5 = 162 ∧ maskCount 6 = 486 := by decide

end Wansun
