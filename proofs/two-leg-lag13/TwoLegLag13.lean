/-
  Two legs and the lag-13 spinning top
  ------------------------------------
  Three layers, Lean 4 core only (no Mathlib, no `sorry`, no extra axioms).

  Layer 1  Mixed pairs AB and BA only. The second leg is fixed when 3·D = n.
  Layer 2  With j ≥ 1 there is no solution to 2^e = 3^j. Among e + j ≤ 30
           with j ≥ 1, (8, 5) minimises the larger of 2^e/3^j and 3^j/2^e.
           The integer gap there is 2^8 − 3^5 = 13.
  Layer 3  Along every Standard Collatz orbit, a window with j ≥ 1 odd steps
           and e halvings satisfies 3^j · x < 2^e · x'. For lag 13 with
           five odd steps this is 243·x < 256·x', the ring of the
           spinning top.

  The two-leg moves are reconstructed from the displacement law in the
  supplied note: a pair AB moves the legs by (−4, +2) and a pair BA by
  (+2, −4).
-/

namespace TwoLegLag13

/-! ## Layer 1 · two legs -/

/-- Displacement of the first leg after `a` pairs AB and `b` pairs BA. -/
def dx (a b : Int) : Int := -4 * a + 2 * b

/-- Displacement of the second leg. -/
def dy (a b : Int) : Int := 2 * a - 4 * b

/-- The displacement law: with n = a + b pairs and D = a − b,
    the legs move by (−n − 3D, −n + 3D). -/
theorem displacement_law (a b : Int) :
    dx a b = -(a + b) - 3 * (a - b) ∧ dy a b = -(a + b) + 3 * (a - b) := by
  unfold dx dy; omega

/-- The second leg stays put exactly on the boundary 3·D = n. -/
theorem second_leg_fixed_iff (a b : Int) : dy a b = 0 ↔ 3 * (a - b) = a + b := by
  unfold dy; omega

/-- The first leg stays put exactly on the mirror boundary 3·D = −n. -/
theorem first_leg_fixed_iff (a b : Int) : dx a b = 0 ↔ 3 * (a - b) = -(a + b) := by
  unfold dx; omega

/-- On the boundary the counts are in ratio 2 : 1. -/
theorem boundary_ratio (a b : Int) : dy a b = 0 ↔ a = 2 * b := by
  unfold dy; omega

/-- With at least one pair, the two legs are never both fixed. -/
theorem not_both_fixed (a b : Int) (hn : 0 < a + b) :
    ¬ (dx a b = 0 ∧ dy a b = 0) := by
  unfold dx dy; omega

/-- D = 20 (40 pairs AB, 20 pairs BA): displacement (−120, 0). -/
theorem row_D20 : dx 40 20 = -120 ∧ dy 40 20 = 0 := by decide

/-- Among 60 mixed pairs the nearest scores to 20 on either side are 18 and 22.
    With AA and BB allowed, 19 and 21 are also attainable. -/
theorem rows_D18_D22 :
    (dx 39 21 = -114 ∧ dy 39 21 = -6) ∧ (dx 41 19 = -126 ∧ dy 41 19 = 6) := by decide

/-- D has the parity of the mixed-pair count a + b. Here n = a + b.
    In the full model with z copies of AA or BB, a + b = n − z.
    See TwoLeg.score_length_parity_iff in ../lag-13/lean/ParityAudit.lean. -/
theorem parity_of_D (a b : Int) : (a - b) % 2 = (a + b) % 2 := by omega

/-- The boundary is a whole family: n = 3k, D = k for every k. -/
theorem boundary_family (k : Int) : dy (2 * k) k = 0 ∧ dx (2 * k) k = -6 * k := by
  unfold dx dy; omega

/-! ## Layer 2 · the Collatz counterpart has no exact boundary -/

theorem two_pow_even : ∀ e : Nat, 0 < e → 2 ^ e % 2 = 0
  | 0, h => absurd h (Nat.lt_irrefl 0)
  | e + 1, _ => by rw [Nat.pow_succ]; omega

theorem three_pow_odd : ∀ j : Nat, 3 ^ j % 2 = 1
  | 0 => rfl
  | j + 1 => by
      have ih := three_pow_odd j
      rw [Nat.pow_succ]; omega

/-- No window balances exactly: 2^e = 3^j forces e = j = 0. -/
theorem no_exact_balance (e j : Nat) (h : 2 ^ e = 3 ^ j) : e = 0 ∧ j = 0 := by
  have h3 := three_pow_odd j
  have he : e = 0 := by
    cases e with
    | zero => rfl
    | succ e =>
        have h2 := two_pow_even (e + 1) (Nat.succ_pos e)
        omega
  subst he
  cases j with
  | zero => exact ⟨rfl, rfl⟩
  | succ j =>
      have : 3 ^ (j + 1) = 3 ^ j * 3 := Nat.pow_succ ..
      have hp : 0 < 3 ^ j := Nat.pow_pos (by decide)
      simp at h
      omega

/-- The miss at (8, 5) is thirteen. -/
theorem miss_is_thirteen : 2 ^ 8 - 3 ^ 5 = 13 ∧ 8 + 5 = 13 := by decide

/-- The larger of the ratio and its reciprocal strictly exceeds 256/243. -/
def strictlyFarther (e j : Nat) : Bool :=
  if 3 ^ j ≤ 2 ^ e then 256 * 3 ^ j < 243 * 2 ^ e else 256 * 2 ^ e < 243 * 3 ^ j

/-- Among all windows with e halvings, j ≥ 1 triplings and e + j ≤ 30,
    (8, 5) is the unique nearest miss. Lag 31, (19, 12), is the next record. -/
theorem lag13_is_nearest_miss :
    ∀ e : Fin 31, ∀ j : Fin 31, 1 ≤ j.val → e.val + j.val ≤ 30 →
      (e.val = 8 ∧ j.val = 5) ∨ strictlyFarther e.val j.val = true := by
  decide

/-- The next record: (19, 12) at lag 31 beats (8, 5). -/
theorem lag31_beats_lag13 : 256 * 2 ^ 19 > 243 * 3 ^ 12 ∧ 2 ^ 19 < 3 ^ 12 := by decide

/-! ## Layer 3 · the ring along every orbit -/

/-- The Standard Collatz map. -/
def C (x : Nat) : Nat := if x % 2 = 0 then x / 2 else 3 * x + 1

/-- `iter t x` is the value after `t` steps. -/
def iter : Nat → Nat → Nat
  | 0, x => x
  | t + 1, x => iter t (C x)

/-- Number of odd steps (triplings) among the first `t`. -/
def odds : Nat → Nat → Nat
  | 0, _ => 0
  | t + 1, x => odds t (C x) + (if x % 2 = 0 then 0 else 1)

/-- Number of halvings among the first `t`. -/
def evens : Nat → Nat → Nat
  | 0, _ => 0
  | t + 1, x => evens t (C x) + (if x % 2 = 0 then 1 else 0)

theorem odds_add_evens : ∀ t x, odds t x + evens t x = t
  | 0, _ => rfl
  | t + 1, x => by
      have ih := odds_add_evens t (C x)
      unfold odds evens
      by_cases h : x % 2 = 0 <;> simp [h] <;> omega

/-- The window law: 3^j · x ≤ 2^e · x' for every start and every lag. -/
theorem window_le : ∀ t x, 3 ^ odds t x * x ≤ 2 ^ evens t x * iter t x
  | 0, x => by simp [odds, evens, iter]
  | t + 1, x => by
      by_cases h : x % 2 = 0
      · have hx : x = 2 * (x / 2) := by omega
        have hC : C x = x / 2 := by simp [C, h]
        have ih := window_le t (x / 2)
        have ho : odds (t + 1) x = odds t (x / 2) := by simp [odds, h, hC]
        have he : evens (t + 1) x = evens t (x / 2) + 1 := by simp [evens, h, hC]
        have hi : iter (t + 1) x = iter t (x / 2) := by simp [iter, hC]
        rw [ho, he, hi, Nat.pow_succ]
        calc 3 ^ odds t (x / 2) * x
            = 3 ^ odds t (x / 2) * (2 * (x / 2)) := by rw [← hx]
          _ = 2 * (3 ^ odds t (x / 2) * (x / 2)) := by
                rw [Nat.mul_left_comm]
          _ ≤ 2 * (2 ^ evens t (x / 2) * iter t (x / 2)) := Nat.mul_le_mul_left 2 ih
          _ = 2 ^ evens t (x / 2) * 2 * iter t (x / 2) := by
                rw [← Nat.mul_assoc, Nat.mul_comm 2]
      · have hC : C x = 3 * x + 1 := by simp [C, h]
        have ih := window_le t (3 * x + 1)
        have ho : odds (t + 1) x = odds t (3 * x + 1) + 1 := by simp [odds, h, hC]
        have he : evens (t + 1) x = evens t (3 * x + 1) := by simp [evens, h, hC]
        have hi : iter (t + 1) x = iter t (3 * x + 1) := by simp [iter, hC]
        rw [ho, he, hi, Nat.pow_succ]
        calc 3 ^ odds t (3 * x + 1) * 3 * x
            = 3 ^ odds t (3 * x + 1) * (3 * x) := by rw [Nat.mul_assoc]
          _ ≤ 3 ^ odds t (3 * x + 1) * (3 * x + 1) :=
                Nat.mul_le_mul_left _ (Nat.le_succ _)
          _ ≤ 2 ^ evens t (3 * x + 1) * iter t (3 * x + 1) := ih

/-- With at least one odd step the window law is strict:
    no sample sits on its ring, every one lies below it. -/
theorem window_lt : ∀ t x, 1 ≤ odds t x → 3 ^ odds t x * x < 2 ^ evens t x * iter t x
  | 0, x, h => by simp [odds] at h
  | t + 1, x, hodd => by
      by_cases h : x % 2 = 0
      · have hx : x = 2 * (x / 2) := by omega
        have hC : C x = x / 2 := by simp [C, h]
        have ho : odds (t + 1) x = odds t (x / 2) := by simp [odds, h, hC]
        have he : evens (t + 1) x = evens t (x / 2) + 1 := by simp [evens, h, hC]
        have hi : iter (t + 1) x = iter t (x / 2) := by simp [iter, hC]
        have ih := window_lt t (x / 2) (by rw [ho] at hodd; exact hodd)
        rw [ho, he, hi, Nat.pow_succ]
        calc 3 ^ odds t (x / 2) * x
            = 3 ^ odds t (x / 2) * (2 * (x / 2)) := by rw [← hx]
          _ = 2 * (3 ^ odds t (x / 2) * (x / 2)) := by
                rw [Nat.mul_left_comm]
          _ < 2 * (2 ^ evens t (x / 2) * iter t (x / 2)) :=
                Nat.mul_lt_mul_of_pos_left ih (by decide)
          _ = 2 ^ evens t (x / 2) * 2 * iter t (x / 2) := by
                rw [← Nat.mul_assoc, Nat.mul_comm 2]
      · have hC : C x = 3 * x + 1 := by simp [C, h]
        have ho : odds (t + 1) x = odds t (3 * x + 1) + 1 := by simp [odds, h, hC]
        have he : evens (t + 1) x = evens t (3 * x + 1) := by simp [evens, h, hC]
        have hi : iter (t + 1) x = iter t (3 * x + 1) := by simp [iter, hC]
        have ih := window_le t (3 * x + 1)
        have hp : 0 < 3 ^ odds t (3 * x + 1) := Nat.pow_pos (by decide)
        rw [ho, he, hi, Nat.pow_succ]
        calc 3 ^ odds t (3 * x + 1) * 3 * x
            = 3 ^ odds t (3 * x + 1) * (3 * x) := by rw [Nat.mul_assoc]
          _ < 3 ^ odds t (3 * x + 1) * (3 * x + 1) :=
                Nat.mul_lt_mul_of_pos_left (Nat.lt_succ_self _) hp
          _ ≤ 2 ^ evens t (3 * x + 1) * iter t (3 * x + 1) := ih

/-- The spinning-top ring at lag 13: a window of thirteen Standard steps with
    exactly five odd steps has eight halvings and satisfies 243·x < 256·x'. -/
theorem lag13_ring (x : Nat) (h : odds 13 x = 5) : 243 * x < 256 * iter 13 x := by
  have he : evens 13 x = 8 := by
    have := odds_add_evens 13 x; omega
  have := window_lt 13 x (by omega)
  rw [h, he] at this
  exact this

/-! ### The ring is inhabited: windows on the twin seed 237 and on seed 27 -/

/-- Seed 237 enters a lag-13, five-odd window at 89 and leaves it at 88. -/
theorem seed237_window : iter 4 237 = 89 ∧ odds 13 89 = 5 ∧ iter 13 89 = 88 := by decide

/-- Seed 27 passes through one that ends at 137. -/
theorem seed27_window : iter 8 27 = 142 ∧ odds 13 142 = 5 ∧ iter 13 142 = 137 := by decide

/-- Both sit strictly below the ring, as `lag13_ring` requires. -/
theorem windows_below_ring : 243 * 89 < 256 * 88 ∧ 243 * 142 < 256 * 137 := by decide

/-! ## The contrast, in one statement -/

/-- The second leg can be fixed at every size 3k. With j ≥ 1, the powers
    do not balance exactly. The final conjunct gives the integer gap at lag 13.
    The separate theorem lag13_is_nearest_miss compares ratios. -/
theorem contrast :
    (∀ k : Int, dy (2 * k) k = 0) ∧
    (∀ e j : Nat, 1 ≤ j → 2 ^ e ≠ 3 ^ j) ∧
    (2 ^ 8 - 3 ^ 5 = 13) := by
  refine ⟨fun k => (boundary_family k).1, ?_, by decide⟩
  intro e j hj h
  have := (no_exact_balance e j h).2
  omega

end TwoLegLag13

