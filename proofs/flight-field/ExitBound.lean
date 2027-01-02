import Std

/-!
# How a finite exit census constrains longer flights
Zolton & ChatGPT (Codex) · 2 January 2027

All charges are integer upper bounds in units of 10^(-18).
The table is an explicit input. The scan producing it is external.
-/

namespace ExitBound

def unit : Nat := 1000000000000000000
def target : Nat := 97839416896000000
def tolerance : Nat := 1000000000000000
def charge (x : Nat) := unit / x + 1

theorem rounds_up (x : Nat) (h : 0 < x) : unit < charge x * x := by
  have := Nat.mod_lt unit h
  have he := Nat.mod_add_div unit x
  rw [charge, Nat.add_mul, Nat.one_mul, Nat.mul_comm (unit / x)]
  omega

theorem big_entry (x : Nat) (h : 67108865 ≤ x) : charge x ≤ 14901160972 := by
  have a := Nat.div_le_div_left h (by decide : 0 < 67108865) (a := unit)
  unfold charge
  exact Nat.succ_le_succ a

def cost : List Nat → Nat
  | [] => 0
  | x :: xs => charge x + cost xs

theorem prefix_bound (xs : List Nat) (h : ∀ x ∈ xs, 67108865 ≤ x) :
    cost xs ≤ xs.length * 14901160972 := by
  induction xs with
  | nil => simp [cost]
  | cons x xs ih =>
    have hx := big_entry x (h x (by simp))
    have tail := ih (fun y hy => h y (by simp [hy]))
    rw [cost, List.length_cons, Nat.succ_mul]
    omega

/-- The per-exit upper bounds from the 2^26 row. Exit 5 exceeds the
    allowed total on its own. Exit 89478485 can exceed the seed limit. -/
def otherCaps : List Nat :=
  [732600732600733, 320460416763024, 351970467991089, 11444135452788,
   24805710442130, 1788140153281, 178813944985, 260537503988, 90803952812]

/-- At most one low suffix in each exit class. Pad unused slots with zero. -/
def covered : List Nat → List Nat → Prop
  | [], [] => True
  | x::xs, y::ys => x ≤ y ∧ covered xs ys
  | _, _ => False

theorem sum_bound (xs caps : List Nat) (h : covered xs caps) : xs.sum ≤ caps.sum := by
  induction xs generalizing caps with
  | nil => simp
  | cons x xs ih =>
    cases caps with
    | nil => contradiction
    | cons y ys =>
      exact Nat.add_le_add h.1 (ih ys h.2)

/-- a, b and c are the suffix charges assigned to exits 21, 85 and 341.
    The list pre contains the visits before first entry below 2^26.
    A flight with no such entry contributes only to pre. -/
theorem escape (a b c : Nat) (other pre : List Nat)
    (ea : a ≤ 47619047619047620)
    (eb : b ≤ 33947596737810170)
    (ec : c ≤ 24050693247415399)
    (rest : covered other otherCaps)
    (high : ∀ x ∈ pre, 67108865 ≤ x)
    (hit : target ≤ a + b + c + other.sum + cost pre + tolerance)
    (missing : a = 0 ∨ b = 0 ∨ c = 0) :
    928061 ≤ pre.length := by
  have h := prefix_bound pre high
  have s := sum_bound other otherCaps rest
  have t : otherCaps.sum = 1443599758804830 := by decide +kernel
  unfold target tolerance at hit
  omega

theorem forced (a b c : Nat) (other pre : List Nat)
    (ea : a ≤ 47619047619047620)
    (eb : b ≤ 33947596737810170)
    (ec : c ≤ 24050693247415399)
    (rest : covered other otherCaps)
    (high : ∀ x ∈ pre, 67108865 ≤ x)
    (hit : target ≤ a + b + c + other.sum + cost pre + tolerance)
    (short : pre.length ≤ 928060) :
    0 < a ∧ 0 < b ∧ 0 < c := by
  have := escape a b c other pre ea eb ec rest high hit
  omega

#print axioms rounds_up
#print axioms big_entry
#print axioms prefix_bound
#print axioms sum_bound
#print axioms escape
#print axioms forced
end ExitBound
