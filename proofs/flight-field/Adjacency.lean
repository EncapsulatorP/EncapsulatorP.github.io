import ExitBound
import ExitLaw

/-!
# A stronger obstruction from adjacent odd steps
Zolton & ChatGPT (Codex) · 2 January 2027

Each list in ps records the odd visits in a *single* high prefix, in time
order. A near visit x is in [67108865, 89478485). A near terminal cannot
be an exit. If the flight terminates, such a prefix has a nonempty low
suffix. There are 13 classes in the external low-seed census. At most 11
can contribute if exit 5 and one of 21, 85, 341 are absent. This cap on
the number of near terminals is an explicit hypothesis of escape.
Distinctness within the prefixes is unnecessary for this estimate.

Units are 10^-18. Each near charge is at most A = 14901160972. When
its successor is still high, that successor costs at most B = 9934107266.
Other visits cost at most (A+B)/2. Pair each nonterminal near visit
with its successor. The inequality uses twice the charges, so each
terminal near visit requires at most one extra A-B.
-/
namespace ExitBound.Adjacency

def Chain : List Nat → Prop
  | [] => True
  | [_] => True
  | x::y::ys => ExitLaw.Step x y ∧ Chain (y::ys)

/-- The final odd state in the near band cannot lead directly to 1. -/
theorem near_not_exit {x : Nat} (lower : 67108865 ≤ x) (upper : x < 89478485) :
    ¬ ExitLaw.Step x 1 := by
  rintro ⟨_, _, _, k, hk⟩
  rw [Nat.mul_one] at hk
  by_cases h : k ≤ 27
  · have := Nat.pow_le_pow_right (by decide : 2 > 0) h
    omega
  · have := Nat.pow_le_pow_right (by decide : 2 > 0) (show 28 ≤ k by omega)
    omega

/-- With two or more halvings the next odd state would be below the cut. -/
theorem paired {x y : Nat} (lower : 67108865 ≤ x) (upper : x < 89478485)
    (high : 67108865 ≤ y) (step : ExitLaw.Step x y) : 100663298 ≤ y := by
  obtain ⟨_, _, _, k, hk⟩ := step
  by_cases h : k ≤ 1
  · have := Nat.mul_le_mul_right y (Nat.pow_le_pow_right (by decide : 2 > 0) h)
    omega
  · have := Nat.mul_le_mul_right y (Nat.pow_le_pow_right (by decide : 2 > 0)
      (show 2 ≤ k by omega))
    omega

def terminal (xs : List Nat) : Nat :=
  match xs.getLast? with
  | none => 0
  | some x => if x < 89478485 then 1 else 0

/-- Reserve the discount on the head if it can pay for a preceding near visit. -/
def discount (x : Nat) : Nat := if 100663298 ≤ x then 4967053706 else 0

theorem regular {x : Nat} (far : 89478485 ≤ x) :
    2 * charge x + discount x ≤ 24835268238 := by
  unfold discount
  split
  · rename_i h
    have b : charge x ≤ 9934107266 :=
      Nat.succ_le_succ (Nat.div_le_div_left h (by decide : 0 < 100663298))
    omega
  · have b : charge x ≤ 11175870938 :=
      Nat.succ_le_succ (Nat.div_le_div_left far (by decide : 0 < 89478485))
    omega

theorem one (x : Nat) (xs : List Nat) (chain : Chain (x::xs))
    (high : ∀ y ∈ x::xs, 67108865 ≤ y) :
    2 * cost (x::xs) + discount x ≤
      24835268238 * (x::xs).length + 4967053706 * terminal (x::xs) := by
  induction xs generalizing x with
  | nil =>
    have hx := high x (by simp)
    have b := big_entry x hx
    simp only [terminal, List.getLast?_singleton, List.length_cons, List.length_nil, cost]
    by_cases h : x < 89478485
    · have d : discount x = 0 := if_neg (by omega)
      rw [if_pos h, d]
      omega
    · have := regular (Nat.le_of_not_lt h)
      omega
  | cons y ys ih =>
    obtain ⟨step,tail⟩ := chain
    have hx := high x (by simp)
    have hy := high y (by simp)
    have htail := ih y tail (fun w hw => high w (by simp [hw]))
    have et : terminal (x::y::ys) = terminal (y::ys) := by
      simp only [terminal, List.getLast?_cons_cons]
    rw [cost, List.length_cons, et]
    by_cases h : x < 89478485
    · have b := big_entry x hx
      have dx : discount x = 0 := if_neg (by omega)
      have dy : discount y = 4967053706 := if_pos (paired hx h hy step)
      omega
    · have := regular (Nat.le_of_not_lt h)
      omega

theorem cost_append (xs ys : List Nat) : cost (xs ++ ys) = cost xs + cost ys := by
  induction xs with
  | nil => simp [cost]
  | cons _ _ ih => simp only [List.cons_append, cost, ih, Nat.add_assoc]

theorem aggregate (ps : List (List Nat)) (chains : ∀ p ∈ ps, Chain p)
    (high : ∀ x ∈ ps.flatten, 67108865 ≤ x) :
    2 * cost ps.flatten ≤ 24835268238 * ps.flatten.length +
      4967053706 * (ps.map terminal).sum := by
  induction ps with
  | nil => simp [cost]
  | cons p ps ih =>
    have tail := ih (fun t ht => chains t (by simp [ht]))
      (fun x hx => high x (by simp [hx]))
    have h : 2 * cost p ≤ 24835268238 * p.length + 4967053706 * terminal p := by
      cases p with
      | nil => simp [cost]
      | cons x xs =>
        have := one x xs (chains _ (by simp)) (fun y hy => high y (List.mem_flatten.mpr ⟨x::xs, by simp, hy⟩))
        omega
    rw [List.flatten_cons, cost_append, List.length_append, List.map_cons, List.sum_cons]
    omega

theorem escape (a b c : Nat) (other : List Nat) (ps : List (List Nat))
    (ea : a ≤ 47619047619047620)
    (eb : b ≤ 33947596737810170)
    (ec : c ≤ 24050693247415399)
    (rest : covered other otherCaps)
    (high : ∀ x ∈ ps.flatten, 67108865 ≤ x)
    (chains : ∀ p ∈ ps, Chain p)
    (exceptions : (ps.map terminal).sum ≤ 11)
    (hit : target ≤ a + b + c + other.sum + cost ps.flatten + tolerance)
    (missing : a = 0 ∨ b = 0 ∨ c = 0) :
    1113670 ≤ ps.flatten.length := by
  have h := aggregate ps chains high
  have s := sum_bound other otherCaps rest
  have t : otherCaps.sum = 1443599758804830 := by decide +kernel
  unfold target tolerance at hit
  omega

#print axioms near_not_exit
#print axioms paired
#print axioms escape
end ExitBound.Adjacency
