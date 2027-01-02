import ExitLaw

/-!
# Adding and removing dyadic grades
Zolton & ChatGPT (Codex) · 2 January 2027

The comparison with the Recamán columns is conditional on the supplied
rank increments. Rank data and group classification are external.
-/
namespace Shadow

/-- Sum of the first j values selected from every other grade. -/
def takeParity (rankGain : Nat → Nat) (r : Nat) : Nat → Nat
  | 0 => 0
  | j+1 => takeParity rankGain r j + rankGain (2*j+r)

/-- Evaluate the signed dimension sum through depth 2*j - 1. -/
def signed (g : Nat → Nat) (j : Nat) : Int :=
  (takeParity g 0 j : Int) - takeParity g 1 j

theorem free (g : Nat → Nat) (j : Nat) (h : ∀ i, i < 2*j → g i = 2^i) :
    takeParity g 0 j = ExitLaw.q j ∧ takeParity g 1 j = 2 * ExitLaw.q j := by
  induction j with
  | zero => simp [takeParity, ExitLaw.q]
  | succ j ih =>
    obtain ⟨he,ho⟩ := ih (fun i hi => h i (by omega))
    rw [takeParity, takeParity, he, ho, h (2*j+0) (by omega), h (2*j+1) (by omega)]
    rw [Nat.add_zero, Nat.pow_succ, Nat.pow_mul, ExitLaw.recurrence]
    have hh : 3 * ExitLaw.q j + 1 = (2^2)^j := ExitLaw.q_pow j
    omega

theorem full_shadow (g : Nat → Nat) (j : Nat) (h : ∀ i, i < 2*j → g i = 2^i) :
    signed g j = -(ExitLaw.q j : Int) ∧
    takeParity g 0 j + takeParity g 1 j = 2^(2*j) - 1 ∧
    2^(2*j) - 1 = 3 * ExitLaw.q j := by
  obtain ⟨he,ho⟩ := free g j h
  have hh : 3 * ExitLaw.q j + 1 = (2^2)^j := ExitLaw.q_pow j
  unfold signed
  rw [he,ho,Nat.pow_mul]
  omega

/-- Every total for j ≥ 2 has the proper divisor 3. -/
theorem composite (j : Nat) (hj : 2 ≤ j) :
    3 < 2^(2*j) - 1 ∧ (2^(2*j) - 1) % 3 = 0 := by
  have hh : 3 * ExitLaw.q j + 1 = (2^2)^j := ExitLaw.q_pow j
  have h : 16 ≤ (2^2)^j := Nat.pow_le_pow_right (by decide : 0 < (2:Nat)^2) hj
  rw [Nat.pow_mul]
  omega

/-- The six-step divisibility clock for the free dimensions. -/
theorem six (k : Nat) : (2^k - 1) % 63 = 0 ↔ k % 6 = 0 := by
  induction k using Nat.strongRecOn with
  | ind n ih =>
    by_cases h : n < 6
    · have : n = 0 ∨ n = 1 ∨ n = 2 ∨ n = 3 ∨ n = 4 ∨ n = 5 := by omega
      rcases this with rfl | rfl | rfl | rfl | rfl | rfl <;> decide
    · have hi := ih (n-6) (by omega)
      have hp : 0 < 2^(n-6) := Nat.pow_pos (by decide)
      have hv : 2^n = 2^(n-6) * 64 := by
        conv => lhs; rw [show n = n-6 + 6 by omega, Nat.pow_add]
      omega

/-- A property of dimensions under the full-rank hypothesis, with
singleton defined by the actual accelerated Collatz flight predicate. -/
theorem isolation (g : Nat → Nat) (j : Nat) (hj : 2 ≤ j)
    (h : ∀ i, i < 2*j → g i = 2^i) :
    ((takeParity g 0 j + takeParity g 1 j) % 63 = 0 ↔
       ∀ a l, ExitLaw.Flight a l (ExitLaw.q j) → a = ExitLaw.q j ∧ l = [ExitLaw.q j]) ∧
    (takeParity g 0 j % 21 = 0 ↔ j % 3 = 0) := by
  obtain ⟨-,ht,hq⟩ := full_shadow g j h
  obtain ⟨he,-⟩ := free g j h
  rw [ht, six, ExitLaw.singleton_iff hj, he]
  have := six (2*j)
  omega

/-- For nested subspaces, the same dimension is lost in codimension. -/
theorem nested (n a b : Nat) (ab : a ≤ b) (bn : b ≤ n) :
    b - a = (n - a) - (n - b) := by omega

/-- e,o,w are the ranks of the even, odd and combined columns. The
    hypotheses bound the combined rank and hold for subspace sums. -/
theorem deletion (e o w : Nat) (ho : o ≤ w) (hw : w ≤ e + o) :
    e - (w-o) = e+o-w ∧ (e = w-o ↔ w=e+o) := by omega

/-- The depth-seven example uses independently measured ranks. -/
theorem width256 : 85 - (221-157 : Nat) = 21 ∧ (85 : Nat) ≠ 221-157 := by decide


/- In two rows the Recamán columns at levels 0 and 1 are (1,1),
(1,1), (1,0). Adding the first column to the empty list expands the
span. Deleting it after introducing level 1 leaves the span unchanged. -/
def up : Nat → Nat → List Nat → List Bool
  | 0, _, _ => []
  | n+1, x, seen =>
    let step := seen.length
    let down := x - step
    let inc := down == 0 || seen.contains down
    let y := if inc then x+step else down
    inc :: up n y (y::seen)

abbrev V := Bool × Bool
def add (x y : V) : V := (x.1 ^^ y.1, x.2 ^^ y.2)
def scale (a : Bool) (x : V) : V := (a && x.1,a && x.2)

def column (i r : Nat) : V :=
  let b := up 4 0 [0]
  (b[r]?.getD false,b[2^i+r]?.getD false)

theorem small_alias :
    up 4 0 [0] = [true,true,true,false] ∧
    column 0 0 ≠ (false,false) ∧ column 0 0 = column 1 0 ∧
    ∀ u v : Bool, ∃ x y : Bool,
      add (scale x (column 1 0)) (scale y (column 1 1)) = (u,v) := by
  decide +kernel

/- Formal integer coefficient sequences. Indexing by d+1 ensures a positive
shift. Filling copies of a part and cancelling its Euler factor are inverse.
There is no assertion of modularity of an arbitrary series here. -/
abbrev Series := Nat → Int

def fill (a : Series) (d : Nat) (n : Nat) : Int :=
  if d < n then a n + fill a d (n - (d+1)) else a n
termination_by n
decreasing_by omega

def cancel (a : Series) (d n : Nat) : Int :=
  if d < n then a n - a (n - (d+1)) else a n

theorem cancel_fill (a : Series) (d : Nat) : cancel (fill a d) d = a := by
  funext n
  unfold cancel
  rw [fill]
  split <;> omega

theorem fill_cancel (a : Series) (d : Nat) : fill (cancel a d) d = a := by
  funext n
  induction n using Nat.strongRecOn with
  | ind n ih =>
    rw [fill, cancel]
    split
    · rw [ih (n - (d+1)) (by omega)]
      omega
    · rfl

def stack (a : Series) : List Nat → Series
  | [] => a
  | d::ds => fill (stack a ds) d

def unstack (a : Series) : List Nat → Series
  | [] => a
  | d::ds => unstack (cancel a d) ds

theorem invert (a : Series) (ds : List Nat) : unstack (stack a ds) ds = a := by
  induction ds with
  | nil => rfl
  | cons d ds ih => rw [stack, unstack, cancel_fill, ih]

theorem restore (a : Series) (ds : List Nat) : stack (unstack a ds) ds = a := by
  induction ds generalizing a with
  | nil => rfl
  | cons d ds ih => rw [unstack, stack, ih, fill_cancel]


/-- Through degree two the cycle lengths 1,3,5,15 supply factors
(1-q) and (1-q²). Grade 2 already rules out taking the negative
of each positive coefficient as a recipe for multiplicative inversion. -/
def one : Series := fun n => if n = 0 then 1 else 0

theorem eta_two :
    stack one [0,1] 2 = 2 ∧ unstack one [0,1] 2 = -1 ∧
    stack one [0,1] 2 ≠ -unstack one [0,1] 2 := by
  simp [stack, unstack, fill, cancel, one]

#print axioms six
#print axioms isolation
#print axioms eta_two
#print axioms small_alias
#print axioms full_shadow
#print axioms composite
#print axioms nested
#print axioms deletion
#print axioms width256
#print axioms invert
#print axioms restore
end Shadow
