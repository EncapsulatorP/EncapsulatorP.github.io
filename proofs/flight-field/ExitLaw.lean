import Std

/-!
# The last odd state of an ordinary Collatz flight
Zolton & ChatGPT (Codex) · 2 January 2027

A flight records odd states greater than one. Its last step reaches one.
There is no termination assumption for arbitrary starts.
-/

namespace ExitLaw

def q : Nat → Nat
  | 0 => 0
  | j + 1 => 4 * q j + 1

theorem recurrence (j : Nat) : q (j + 1) = 4 * q j + 1 := rfl

theorem q_pow (j : Nat) : 3 * q j + 1 = 4 ^ j := by
  induction j with
  | zero => rfl
  | succ j ih =>
    rw [recurrence, Nat.pow_succ, ← ih]
    omega

theorem formula (j : Nat) : q j = (4 ^ j - 1) / 3 := by
  rw [← q_pow]
  omega

theorem q_mod (j : Nat) : q j % 3 = j % 3 := by
  induction j with
  | zero => rfl
  | succ j ih => rw [recurrence]; omega

theorem exponent (x k : Nat) :
    3*x + 1 = 2^k ↔ ∃ j, k = 2*j ∧ x = q j := by
  constructor
  · intro h
    let j := k / 2
    have a : 2 ^ (2*j) = 3 * q j + 1 := by
      rw [Nat.pow_mul, q_pow]
    have hk : k = 2*j ∨ k = 2*j+1 := by unfold j; omega
    rcases hk with he | ho
    · exact ⟨j, he, by rw [he, a] at h; omega⟩
    · rw [ho, Nat.pow_succ, a] at h
      omega
  · rintro ⟨j, rfl, rfl⟩
    rw [Nat.pow_mul, q_pow]

/-- Removing every factor of two is equivalent to requiring an odd output. -/
def Step (x y : Nat) : Prop :=
  1 < x ∧ x % 2 = 1 ∧ y % 2 = 1 ∧ ∃ k : Nat, 3*x + 1 = 2^k * y

theorem exit_iff (x : Nat) : Step x 1 ↔ ∃ j, 2 ≤ j ∧ x = q j := by
  constructor
  · rintro ⟨hx, _, _, k, hk⟩
    rw [Nat.mul_one] at hk
    obtain ⟨j, _, h⟩ := (exponent x k).mp hk
    refine ⟨j, ?_, h⟩
    cases j with
    | zero => simp [q] at h; omega
    | succ j =>
      cases j with
      | zero => simp [q] at h; omega
      | succ j => omega
  · rintro ⟨j, hj, rfl⟩
    have h : 1 < q j ∧ q j % 2 = 1 := by
      obtain ⟨n, rfl⟩ : ∃ n, j = n + 2 := ⟨j-2, by omega⟩
      rw [recurrence, recurrence]
      omega
    exact ⟨h.1, h.2, rfl, 2*j, by rw [Nat.mul_one]; exact (exponent _ _).mpr ⟨j, rfl, rfl⟩⟩

private theorem compare_exp {a b k l : Nat} (h : 2^k * a = 2^l * b)
    (hle : k ≤ l) (ha : a % 2 = 1) : a = b := by
  obtain ⟨d, rfl⟩ := Nat.exists_eq_add_of_le hle
  rw [Nat.pow_add, Nat.mul_assoc] at h
  have eq := Nat.eq_of_mul_eq_mul_left (Nat.pow_pos (by decide : 0 < 2)) h
  cases d with
  | zero => simpa using eq
  | succ d =>
    rw [Nat.pow_succ, Nat.mul_comm (2^d), Nat.mul_assoc] at eq
    omega

theorem deterministic {x a b : Nat} (ha : Step x a) (hb : Step x b) : a = b := by
  obtain ⟨_, _, oa, k, hk⟩ := ha
  obtain ⟨_, _, ob, l, hl⟩ := hb
  rcases Nat.le_total k l with h | h
  · exact compare_exp (hk.symm.trans hl) h oa
  · exact (compare_exp (hl.symm.trans hk) h ob).symm

theorem no_multiple {x y : Nat} (h : Step x y) : y % 3 ≠ 0 := by
  obtain ⟨_, _, _, k, hk⟩ := h
  intro hy
  have he := congrArg (fun n : Nat => n % 3) hk
  change (3*x + 1) % 3 = (2^k * y) % 3 at he
  rw [Nat.mul_mod, hy] at he
  omega

theorem raise_predecessor {x y : Nat} (h : Step x y) : Step (4*x+1) y := by
  obtain ⟨hx, _, ho, k, he⟩ := h
  refine ⟨by omega, by omega, ho, 2+k, ?_⟩
  rw [Nat.pow_add, Nat.mul_assoc, ← he]
  change _ = 4 * (3*x+1)
  omega

/-- The first possible predecessor. Used on odd y > 1 not divisible by 3. -/
def first (y : Nat) : Nat := if y % 3 = 1 then (4*y - 1)/3 else (2*y - 1)/3

def offset (y : Nat) : Nat := if y % 3 = 1 then 2 else 1

def parentAt (y : Nat) : Nat → Nat
  | 0 => first y
  | n+1 => 4 * parentAt y n + 1

theorem parent_eq {y : Nat} (hy : y % 3 ≠ 0) (n : Nat) :
    3 * parentAt y n + 1 = 2 ^ (2*n + offset y) * y := by
  induction n with
  | zero =>
    simp only [parentAt, first, offset, Nat.mul_zero, Nat.zero_add]
    split
    · change _ = 4*y
      omega
    · change _ = 2*y
      omega
  | succ n ih =>
    rw [parentAt, show 2*(n+1)+offset y = 2+(2*n+offset y) by omega,
        Nat.pow_add, Nat.mul_assoc, ← ih]
    change _ = 4 * (3 * parentAt y n + 1)
    omega

theorem parent_step {y : Nat} (h : 1 < y) (ho : y % 2 = 1)
    (hy : y % 3 ≠ 0) (n : Nat) : Step (parentAt y n) y := by
  induction n with
  | zero =>
    refine ⟨?_, ?_, ho, _, parent_eq hy 0⟩
    · simp only [parentAt, first]; split <;> omega
    · simp only [parentAt, first]; split <;> omega
  | succ _ ih => exact raise_predecessor ih

theorem exponent_offset {x y k : Nat} (hx : x % 2 = 1) (ho : y % 2 = 1)
    (eq : 3*x + 1 = 2^k * y) : ∃ n, k = 2*n + offset y := by
  have hn : k ≠ 0 := by
    rintro rfl
    simp at eq
    omega
  let j := k / 2
  have hp : 2 ^ (2*j) = 3 * q j + 1 := by rw [Nat.pow_mul, q_pow]
  have he : (3*x + 1) % 3 = (2^k * y) % 3 := congrArg (fun a : Nat => a % 3) eq
  rw [Nat.mul_mod (2^k)] at he
  rcases show k = 2*j ∨ k = 2*j + 1 by unfold j; omega with ev | od
  · rw [ev, hp, show (3 * q j + 1) % 3 = 1 by omega, Nat.one_mul] at he
    exact ⟨j-1, by unfold offset; split <;> omega⟩
  · rw [od, Nat.pow_succ, hp, show ((3 * q j + 1)*2) % 3 = 2 by omega] at he
    exact ⟨j, by unfold offset; split <;> omega⟩

theorem all_predecessors {x y : Nat} (h : 1 < y) (ho : y % 2 = 1) :
    Step x y ↔ y % 3 ≠ 0 ∧ ∃ n, x = parentAt y n := by
  constructor
  · intro s
    have hy := no_multiple s
    obtain ⟨_, hx, _, k, eq⟩ := s
    obtain ⟨n, e⟩ := exponent_offset hx ho eq
    rw [e, ← parent_eq hy n] at eq
    exact ⟨hy, n, by omega⟩
  · rintro ⟨hy, n, rfl⟩
    exact parent_step h ho hy n

theorem parent_strict {y m n : Nat} (hlt : m < n) :
    parentAt y m < parentAt y n := by
  induction n with
  | zero => omega
  | succ n ih =>
    rw [parentAt]
    by_cases h : m = n
    · rw [h]; omega
    · have := ih (by omega)
      omega

theorem parent_bound (y n : Nat) : n ≤ parentAt y n := by
  induction n with
  | zero => omega
  | succ n ih => rw [parentAt]; omega

theorem predecessors5461 : [parentAt 5461 0, parentAt 5461 1, parentAt 5461 2] =
    [7281, 29125, 116501] := by decide


/-- A finite ordinary odd flight, excluding the endpoint one.
The indices are the starting state, recorded list and final recorded state. -/
inductive Flight : Nat → List Nat → Nat → Prop where
  | done {x} : Step x 1 → Flight x [x] x
  | next {x y xs z} : Step x y → Flight y xs z → Flight x (x :: xs) z

variable {x y z w : Nat} {xs ys : List Nat}

theorem start_gt_one (f : Flight x xs z) : 1 < x := by
  cases f with
  | done h => exact h.1
  | next h _ => exact h.1

theorem last_step (f : Flight x xs z) : Step z 1 := by
  induction f with
  | done h => exact h
  | next _ _ ih => exact ih

theorem last_mem (f : Flight x xs z) : z ∈ xs := by
  induction f with
  | done _ => simp
  | next _ _ ih => exact List.mem_cons_of_mem _ ih

theorem at_member (f : Flight x xs z) (h : y ∈ xs) : ∃ l, Flight y l z := by
  induction f with
  | done s =>
    rw [List.mem_singleton] at h
    subst y
    exact ⟨_, Flight.done s⟩
  | next s f ih =>
    rcases List.mem_cons.mp h with he | ht
    · subst y
      exact ⟨_, Flight.next s f⟩
    · exact ih ht

theorem unique_flight (f : Flight x xs z) (g : Flight x ys w) :
    xs = ys ∧ z = w := by
  induction f generalizing ys w with
  | done s =>
    cases g with
    | done _ => exact ⟨rfl,rfl⟩
    | next t tail =>
      have := deterministic s t
      have := start_gt_one tail
      omega
  | next s f ih =>
    cases g with
    | done t =>
      have := deterministic s t
      have := start_gt_one f
      omega
    | next t tail =>
      have he := deterministic s t
      cases he
      obtain ⟨hl, hz⟩ := ih tail
      exact ⟨by rw [hl], hz⟩

theorem intersect_iff (f : Flight x xs z) (g : Flight y ys w) :
    (∃ n, n ∈ xs ∧ n ∈ ys) ↔ z = w := by
  constructor
  · rintro ⟨n, hx, hy⟩
    obtain ⟨_, fx⟩ := at_member f hx
    obtain ⟨_, gy⟩ := at_member g hy
    exact (unique_flight fx gy).2
  · rintro rfl
    exact ⟨_, last_mem f, last_mem g⟩

theorem isolated (f : Flight x xs z) (h : z % 3 = 0) :
    x = z ∧ xs = [z] := by
  induction f with
  | done _ => exact ⟨rfl,rfl⟩
  | next step _ ih =>
    obtain ⟨e,_⟩ := ih h
    exact False.elim (no_multiple step (by rw [e]; exact h))

theorem singleton_iff {j : Nat} (hj : 2 ≤ j) :
    (∀ a l, Flight a l (q j) → a = q j ∧ l = [q j]) ↔ j % 3 = 0 := by
  have s := (exit_iff (q j)).mpr ⟨j,hj,rfl⟩
  constructor
  · intro h
    apply Classical.byContradiction
    intro hn
    have ha := parent_step s.1 s.2.1 (by rw [q_mod]; exact hn) 0
    have hlen := (h _ _ (Flight.next ha (Flight.done s))).2
    simp at hlen
  · intro h a l f
    exact isolated f (by rw [q_mod]; exact h)

theorem infinite_class {j : Nat} (hj : 2 ≤ j) (hn : j % 3 ≠ 0) (B : Nat) :
    ∃ a, B ≤ a ∧ Flight a [a, q j] (q j) := by
  have s := (exit_iff (q j)).mpr ⟨j,hj,rfl⟩
  have f := parent_step s.1 s.2.1 (by rw [q_mod]; exact hn) B
  exact ⟨_, parent_bound _ B, Flight.next f (Flight.done s)⟩

theorem examples : [q 2,q 3,q 4,q 5,q 6,q 7,q 8,q 9] =
    [5,21,85,341,1365,5461,21845,87381] := by decide

theorem exit1365 (f : Flight x xs 1365) : x = 1365 ∧ xs = [1365] :=
  isolated f (by decide)

theorem exit5461 (B : Nat) : ∃ a, B ≤ a ∧ Flight a [a,5461] 5461 :=
  infinite_class (j := 7) (by decide) (by decide) B

#print axioms ExitLaw.exponent
#print axioms ExitLaw.recurrence
#print axioms ExitLaw.formula
#print axioms ExitLaw.q_mod
#print axioms ExitLaw.exit_iff
#print axioms ExitLaw.all_predecessors
#print axioms ExitLaw.parent_strict
#print axioms ExitLaw.predecessors5461
#print axioms ExitLaw.unique_flight
#print axioms ExitLaw.intersect_iff
#print axioms ExitLaw.singleton_iff
#print axioms ExitLaw.infinite_class
#print axioms ExitLaw.examples
#print axioms ExitLaw.exit1365
#print axioms ExitLaw.exit5461

end ExitLaw
