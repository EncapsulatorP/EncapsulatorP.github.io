import Std

/-!
# Recover a finite odd flight from its ordered reciprocal sums
Zolton & ChatGPT (Codex) · 2 January 2027

All heights are rational. Offset 0 gives the suffix masses, offset 1 gives
the proposed upper targets. The final entry is always the offset. The
tower existence problem is separate from this encoding.
-/
namespace Landscape

def mass : List Nat → Rat
  | [] => 0
  | x :: xs => (x : Rat)⁻¹ + mass xs

theorem same_mass {xs ys : List Nat} (h : xs.Perm ys) : mass xs = mass ys := by
  induction h with
  | nil => rfl
  | cons _ _ ih => rw [mass, mass, ih]
  | swap _ _ _ => exact Rat.add_left_comm _ _ _
  | trans _ _ ih₁ ih₂ => exact ih₁.trans ih₂

theorem rotation (a b : List Nat) : mass (a ++ b) = mass (b ++ a) :=
  same_mass List.perm_append_comm

def heights (b : Rat) : List Nat → List Rat
  | [] => [b]
  | x :: xs => (mass (x :: xs) + b) :: heights b xs

def state (p q : Rat) : Nat := ((p - q)⁻¹).num.toNat

def decode (s : List Rat) := List.zipWith state s s.tail

theorem height_drop (x : Nat) (r b : Rat) :
    (((x : Rat)⁻¹ + r) + b) - (r + b) = (x : Rat)⁻¹ := by
  rw [Rat.add_assoc, Rat.sub_eq_add_neg, Rat.add_assoc,
      Rat.add_neg_cancel, Rat.add_zero]

theorem strict_drop {x : Nat} (hx : 0 < x) (xs : List Nat) (b : Rat) :
    mass xs + b < mass (x :: xs) + b := by
  rw [Rat.lt_iff_sub_pos, mass, height_drop, Rat.inv_pos, Rat.natCast_pos]
  exact hx

theorem one_step (x : Nat) (r b : Rat) :
    state (((x : Rat)⁻¹ + r) + b) (r + b) = x := by
  unfold state
  rw [height_drop, Rat.inv_inv]
  rfl

theorem round_trip (b : Rat) (xs : List Nat) : decode (heights b xs) = xs := by
  induction xs with
  | nil => rfl
  | cons x xs ih =>
    cases xs with
    | nil =>
      change [state (((x : Rat)⁻¹ + 0) + b) b] = [x]
      exact congrArg (fun n => [n]) (by simpa only [Rat.zero_add] using one_step x 0 b)
    | cons y ys =>
      change state (((x : Rat)⁻¹ + mass (y :: ys)) + b) (mass (y :: ys) + b) ::
        decode (heights b (y :: ys)) = x :: y :: ys
      rw [one_step, ih]

theorem unique {b c : Rat} {xs ys : List Nat}
    (h : heights b xs = heights c ys) : xs = ys := by
  rw [← round_trip b xs, h, round_trip]

def wall : List Nat := [17,25,37,55,41,61,91]
def rotated : List Nat := [25,37,55,41,61,91,17]

-- The halving counts give the exact odd-to-odd transitions, including the return.
theorem wall_cycle :
    wall.map (fun x => 3*x - 1) =
      List.zipWith (fun y k => y * (2^k : Nat)) rotated ([1,1,1,2,1,1,4] : List Nat) ∧
    wall.all (fun x => x % 2 == 1) = true := by decide

theorem wall_mass : mass wall = (7708366599 / 39367553225 : Rat) := by
  decide +kernel

theorem wall_collision (b : Rat) :
    mass wall = mass rotated ∧ heights b wall ≠ heights b rotated := by
  constructor
  · apply same_mass
    exact (List.perm_append_singleton 17 [25,37,55,41,61,91]).symm
  · intro h
    exact (by decide : wall ≠ rotated) (unique h)

-- One bit per independent branch choice. This models only two-valued sites.
def words : Nat → List (List Bool)
  | 0 => [[]]
  | n+1 => (words n).map (false :: ·) ++ (words n).map (true :: ·)

theorem words_iff (w : List Bool) (n : Nat) : w ∈ words n ↔ w.length = n := by
  induction n generalizing w with
  | zero => simp [words]
  | succ n ih =>
    cases w with
    | nil => simp [words]
    | cons b w => cases b <;> simp [words, ih]

theorem words_distinct (n : Nat) : (words n).Nodup := by
  induction n with
  | zero => simp [words]
  | succ n ih =>
    rw [words, List.nodup_append]
    refine ⟨?_, ?_, ?_⟩
    · simpa [List.Nodup, List.pairwise_map] using ih
    · simpa [List.Nodup, List.pairwise_map] using ih
    · intro a ha b hb
      obtain ⟨_, _, rfl⟩ := List.mem_map.mp ha
      obtain ⟨_, _, rfl⟩ := List.mem_map.mp hb
      simp

theorem word_count (n : Nat) : (words n).length = 2^n := by
  induction n with
  | zero => rfl
  | succ n ih => simp [words, ih, Nat.pow_succ, Nat.mul_two]

#print axioms same_mass
#print axioms rotation
#print axioms height_drop
#print axioms strict_drop
#print axioms round_trip
#print axioms unique
#print axioms wall_cycle
#print axioms wall_mass
#print axioms wall_collision
#print axioms words_iff
#print axioms words_distinct
#print axioms word_count

end Landscape
