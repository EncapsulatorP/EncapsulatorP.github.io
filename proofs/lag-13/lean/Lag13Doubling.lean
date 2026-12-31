import TopThirteen
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring
import Mathlib.Tactic.IntervalCases

/-!
# Lag 13 · when doubling hides a three-pair word

Lean 4.19.0. Import the original lag-13 package at
912576d9f6ff55f1db956adb2a3532062580fd48.
See Doubling.doubling_iff, Doubling.hidden_word_iff, Doubling.no_word_decoder,
Doubling.exact_census and Doubling.different_words_count.
Every observation uses TopLag.observe at a common positive scale.
-/

/-!
Exclude a 13-step return for the Standard (unaccelerated) Collatz map.
A positive return would also return from every point visited. Below 32
we can check the 31 possibilities directly. Above that cutoff, the odd
step multiplier lies between 3 and 97/32. Clearing all denominators gives
an integer bound that no number of odd steps can satisfy.
-/

namespace Doubling
open TopLag

/-- A finite check on the 31 possible small inputs, reduced by the kernel. -/
theorem small_return_impossible {x : ℕ} (hx : 0 < x) (h : x < 32) :
    step^[13] x ≠ x := by
  interval_cases x <;> decide

/-- Along a hypothetical 13-step return, the growth bounds for n steps
use j odd inputs. The doubling of every step removes the even denominators. -/
theorem return_bounds (n : ℕ) {x : ℕ} (hx : 0 < x) (h : step^[13] x = x) :
    ∃ j : ℕ, 6^j * x ≤ 2^n * step^[n] x ∧
      16^j * (2^n * step^[n] x) ≤ 97^j * x := by
  induction n generalizing x with
  | zero => exact ⟨0, by simp, by simp⟩
  | succ n ih =>
    have h' : step^[13] (step x) = step x := by
      rw [Function.Commute.iterate_self step 13 x, h]
    obtain ⟨j, lo, hi⟩ := ih (step_pos hx) h'
    rw [Function.iterate_succ_apply, pow_succ]
    rcases split_step x with he | ho
    · refine ⟨j, ?_, ?_⟩
      · calc
          6^j * x = 2 * (6^j * step x) := by rw [mul_left_comm 2, he.2]
          _ ≤ 2 * (2^n * step^[n] (step x)) := Nat.mul_le_mul_left 2 lo
          _ = _ := by ring
      · calc
          _ = 2 * (16^j * (2^n * step^[n] (step x))) := by ring
          _ ≤ 2 * (97^j * step x) := Nat.mul_le_mul_left 2 hi
          _ = 97^j * x := by rw [mul_left_comm 2, he.2]
    · have hlarge : 32 ≤ x := Nat.le_of_not_lt (fun hs => small_return_impossible hx hs h)
      have hlow : 6 * x ≤ 2 * step x := by omega
      have hhigh : 32 * step x ≤ 97 * x := by omega
      refine ⟨j+1, ?_, ?_⟩
      · calc
          6^(j+1) * x = 6^j * (6*x) := by rw [pow_succ, mul_assoc]
          _ ≤ 6^j * (2 * step x) := Nat.mul_le_mul_left _ hlow
          _ = 2 * (6^j * step x) := by ring
          _ ≤ 2 * (2^n * step^[n] (step x)) := Nat.mul_le_mul_left 2 lo
          _ = _ := by ring
      · calc
          _ = 32 * (16^j * (2^n * step^[n] (step x))) := by rw [pow_succ]; ring
          _ ≤ 32 * (97^j * step x) := Nat.mul_le_mul_left 32 hi
          _ = 97^j * (32 * step x) := by ring
          _ ≤ 97^j * (97*x) := Nat.mul_le_mul_left _ hhigh
          _ = 97^(j+1) * x := by rw [pow_succ, mul_assoc]

/-- No positive Standard Collatz input returns after 13 steps. -/
theorem no_return_13 {x : ℕ} (hx : 0 < x) : step^[13] x ≠ x := by
  intro h
  obtain ⟨j, lo, hi⟩ := return_bounds 13 hx h
  rw [h] at lo hi
  have hj : j < 6 := by
    by_contra! h6
    have bad := (Nat.pow_le_pow_right (n := 6) (by decide) h6).trans
      (Nat.le_of_mul_le_mul_right lo hx)
    exact (by decide : ¬ (6:ℕ)^6 ≤ 2^13) bad
  rw [← mul_assoc] at hi
  have bad := Nat.le_of_mul_le_mul_right hi hx
  interval_cases j <;> revert bad <;> decide

#print axioms small_return_impossible
#print axioms return_bounds
#print axioms no_return_13
end Doubling

/-!
Exact observation bridge. The height and step are the original lag-13
definitions. The inputs are positive naturals and the scale is shared.
-/
namespace Doubling
open TopLag

/-- Equality in the real observation is precisely an integer cross-product. -/
theorem height_eq_iff {s : ℝ} (hs : 0 < s) {a b c d : ℕ}
    (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hd : 0 < d) :
    height s a b = height s c d ↔ a*d = c*b := by
  have ha' : (0:ℝ) < a := by exact_mod_cast ha
  have hb' : (0:ℝ) < b := by exact_mod_cast hb
  have hc' : (0:ℝ) < c := by exact_mod_cast hc
  have hd' : (0:ℝ) < d := by exact_mod_cast hd
  constructor
  · intro h
    have e := readRatio_height hs ha' hb' hc' hd'
    rw [h] at e
    have f : (c:ℝ) * b / (a*d) = 1 := by
      rw [← e]
      simp [readRatio]
    have g := (div_eq_one_iff_eq (mul_pos ha' hd').ne').mp f
    exact_mod_cast g.symm
  · intro h
    have e : (a:ℝ) / b = (c:ℝ) / d := by
      rw [div_eq_div_iff hb'.ne' hd'.ne']
      exact_mod_cast h
    rw [height, height, ← Real.log_div ha'.ne' hb'.ne',
      ← Real.log_div hc'.ne' hd'.ne', e]

/-- Even inputs all have multiplier 1/2. The odd multiplier is injective,
and its range is disjoint from the even one. -/
theorem multiplier_eq_iff {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    step a * b = a * step b ↔ (a % 2 = 0 ∧ b % 2 = 0) ∨ a = b := by
  constructor
  · intro e
    rcases split_step a with ea | oa <;> rcases split_step b with eb | ob
    · exact Or.inl ⟨ea.1, eb.1⟩
    · exfalso
      rw [ob.2.1] at e
      nlinarith [congrArg (fun k => k * b) ea.2]
    · exfalso
      rw [oa.2.1] at e
      nlinarith [congrArg (fun k => a * k) eb.2]
    · right
      rw [oa.2.1, ob.2.1] at e
      nlinarith
  · rintro (⟨ea, eb⟩ | rfl)
    · have ea' : 2 * step a = a := by unfold step; rw [if_pos ea]; omega
      have eb' : 2 * step b = b := by unfold step; rw [if_pos eb]; omega
      apply Nat.eq_of_mul_eq_mul_left (by decide : 0 < 2)
      rw [← mul_assoc, ea', mul_left_comm 2 a, eb']
    · exact mul_comm _ _

/-- At the first reading the delayed predecessor must halve. -/
theorem first_cross {x y : ℕ} (hx : 0 < x) :
    x * y = 2 * x * step y ↔ y % 2 = 0 := by
  rw [mul_comm 2 x, mul_assoc, mul_right_inj' hx.ne']
  unfold step
  split <;> omega

#print axioms height_eq_iff
#print axioms multiplier_eq_iff
#print axioms first_cross
end Doubling

/-! The criterion for preserving the three ordered pairs is stronger than
preserving the two heights. All steps and letters use the original definitions. -/
namespace Doubling
open TopLag

theorem letter_eq_iff_bit_eq (x y : ℕ) : letter x = letter y ↔ bit x = bit y := by
  have hx : bit x = 0 ∨ bit x = 1 := by unfold bit; omega
  have hy : bit y = 0 ∨ bit y = 1 := by unfold bit; omega
  rcases hx with hx | hx <;> rcases hy with hy | hy <;> simp [letter, hx, hy]

/-- With the new initial even step on the left, the three early bits must
all be zero. Equality also forces four consecutive delayed bits to agree.
Two odd inputs in a row are impossible, so all four are zero. -/
theorem three_pairs_shift_iff (x y : ℕ) :
    pairs 3 x (step y) = pairs 3 (2*x) y ↔
      bit x = 0 ∧ bit (step x) = 0 ∧ bit (step (step x)) = 0 ∧
      bit y = 0 ∧ bit (step y) = 0 ∧ bit (step (step y)) = 0 ∧
      bit (step (step (step y))) = 0 := by
  have hx : step (2*x) = x := by simp [step]
  have h₀ : bit (2*x) = 0 := by simp [bit]
  have hy := split_step y
  simp only [pairs, List.cons.injEq, Prod.mk.injEq, letter_eq_iff_bit_eq,
    hx, h₀, and_true]
  omega

/-- Equality of the actual words, with no projection or comparison of scores. -/
theorem same_word_iff (k x : ℕ) :
    pairs 3 x (step^[k+1] x) = pairs 3 (2*x) (step^[k+1] (2*x)) ↔
      bit x = 0 ∧ bit (step x) = 0 ∧ bit (step^[2] x) = 0 ∧
      bit (step^[k] x) = 0 ∧ bit (step^[k+1] x) = 0 ∧
      bit (step^[k+2] x) = 0 ∧ bit (step^[k+3] x) = 0 := by
  have hx : step (2*x) = x := by simp [step]
  rw [show step^[k+1] (2*x) = step^[k] x from
    (Function.iterate_succ_apply step k (2*x)).trans (congrArg (step^[k]) hx)]
  simp only [Function.iterate_succ_apply' step (k+2), Function.iterate_succ_apply' step (k+1),
    Function.iterate_succ_apply' step k]
  exact three_pairs_shift_iff x (step^[k] x)

theorem three_even_iff (x : ℕ) :
    (bit x = 0 ∧ bit (step x) = 0 ∧ bit (step (step x)) = 0) ↔ 8 ∣ x := by
  unfold bit step
  split_ifs <;> omega

theorem four_even_iff (x : ℕ) :
    (bit x = 0 ∧ bit (step x) = 0 ∧ bit (step (step x)) = 0 ∧
      bit (step (step (step x))) = 0) ↔ 16 ∣ x := by
  rw [three_even_iff (step x)]
  unfold bit step
  split <;> omega

/-- A compact divisibility test for the same ordered word. -/
theorem same_word_iff_dvd (k x : ℕ) :
    pairs 3 x (step^[k+1] x) = pairs 3 (2*x) (step^[k+1] (2*x)) ↔
      8 ∣ x ∧ 16 ∣ step^[k] x := by
  rw [same_word_iff, ← three_even_iff x, ← four_even_iff (step^[k] x)]
  simp only [and_assoc, Function.iterate_succ_apply' step (k+2),
    Function.iterate_succ_apply' step (k+1), Function.iterate_succ_apply' step k]
  rfl

#print axioms letter_eq_iff_bit_eq
#print axioms three_pairs_shift_iff
#print axioms same_word_iff
#print axioms three_even_iff
#print axioms four_even_iff
#print axioms same_word_iff_dvd
end Doubling

/-!
Lag-13 doubling. We use exactly TopLag.observe, the normalized real
height, and TopLag.pairs, the ordered, earlier-first parity word.
Indices count Standard Collatz steps, beginning at zero.
-/
namespace Doubling
open TopLag

noncomputable def readings (s : ℝ) (x : ℕ) : ℝ × ℝ :=
  (observe s 13 x, observe s 13 (step^[3] x))

def threeEven (x : ℕ) : Prop :=
  step^[2] x % 2 = 0 ∧ step^[12] x % 2 = 0 ∧ step^[15] x % 2 = 0

def letters (x : ℕ) := pairs 3 x (step^[13] x)

/-- Doubling shifts the positive orbit by exactly one place. -/
theorem delay (n x : ℕ) : step^[n+1] (2*x) = step^[n] x := by
  rw [Function.iterate_succ_apply, show step (2*x) = x by simp [step]]

/-- The reading at time zero imposes precisely the middle evenness test. -/
theorem first_iff {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    observe s 13 x = observe s 13 (2*x) ↔ step^[12] x % 2 = 0 := by
  have h₂ : 0 < 2*x := by omega
  unfold observe
  rw [height_eq_iff hs hx (iter_pos 13 hx) h₂ (iter_pos 13 h₂), delay 12 x,
    Function.iterate_succ_apply' step 12 x]
  exact first_cross (y := step^[12] x) hx

/-- Starting at any positive a, comparing its height with its successor
at lag 13 can never use the equal-odd-multiplier exception. -/
theorem adjacent_iff {s : ℝ} (hs : 0 < s) {a : ℕ} (ha : 0 < a) :
    observe s 13 (step a) = observe s 13 a ↔
      a % 2 = 0 ∧ step^[13] a % 2 = 0 := by
  unfold observe
  rw [height_eq_iff hs (step_pos ha) (iter_pos 13 (step_pos ha)) ha (iter_pos 13 ha),
    Function.Commute.iterate_self step 13 a, multiplier_eq_iff ha (iter_pos 13 ha),
    or_iff_left (Ne.symm (no_return_13 ha))]

/-- Every positive observation time reduces to two evenness tests. -/
theorem later_iff {s : ℝ} (hs : 0 < s) (n : ℕ) {x : ℕ} (hx : 0 < x) :
    observe s 13 (step^[n+1] x) = observe s 13 (step^[n+1] (2*x)) ↔
    step^[n] x % 2 = 0 ∧ step^[13+n] x % 2 = 0 := by
  rw [delay n x, Function.iterate_succ_apply', Function.iterate_add_apply]
  exact adjacent_iff hs (iter_pos n hx)

/-- Main result. Both exact normalized readings agree precisely for
the three parities in the conjecture. -/
theorem doubling_iff {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    readings s x = readings s (2*x) ↔
      step^[2] x % 2 = 0 ∧ step^[12] x % 2 = 0 ∧ step^[15] x % 2 = 0 := by
  unfold readings
  rw [Prod.mk.injEq, first_iff hs hx, later_iff hs 2 hx]
  exact and_left_comm

theorem necessary {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x)
    (h : readings s x = readings s (2*x)) : threeEven x :=
  (doubling_iff hs hx).mp h

theorem sufficient {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x)
    (h : threeEven x) : readings s x = readings s (2*x) :=
  (doubling_iff hs hx).mpr h

/-- The induced map on two histories is a function of the two readings. -/
theorem same_action {s : ℝ} (hs : 0 < s) {x y : ℕ} (hx : 0 < x) (hy : 0 < y)
    (h : readings s x = readings s y) : driver 13 3 x = driver 13 3 y := by
  unfold readings at h
  rw [Prod.mk.injEq] at h
  rw [← all_depths_lag13 hs 3 hx, ← all_depths_lag13 hs 3 hy, h.1, h.2]

/-- Exact criterion for losing the word while retaining both heights. -/
theorem hidden_word_iff {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    (readings s x = readings s (2*x) ∧ letters x ≠ letters (2*x)) ↔
      threeEven x ∧ ¬ (8 ∣ x ∧ 16 ∣ step^[12] x) := by
  unfold letters
  rw [doubling_iff hs hx, ne_eq, same_word_iff_dvd 12 x]
  rfl

#print axioms delay
#print axioms first_iff
#print axioms adjacent_iff
#print axioms later_iff
#print axioms doubling_iff
#print axioms necessary
#print axioms sufficient
#print axioms same_action
#print axioms hidden_word_iff
end Doubling

/-! Exact witnesses and attempts to weaken the criterion. -/
namespace Doubling
open TopLag

theorem ratios_9_18 :
    step^[13] 9 = 10 ∧ step^[3] 9 = 7 ∧ step^[16] 9 = 8 ∧
    step^[13] 18 = 20 ∧ step^[3] 18 = 14 ∧ step^[16] 18 = 16 := by decide

theorem words_9_18 :
    letters 9 = [(.a,.b), (.b,.a), (.b,.b)] ∧
    letters 18 = [(.b,.b), (.a,.b), (.b,.a)] ∧ letters 9 ≠ letters 18 := by decide

theorem witness_9_18 {s : ℝ} (hs : 0 < s) :
    readings s 9 = readings s 18 ∧ letters 9 ≠ letters 18 ∧
    driver 13 3 9 = TwoLeg.block (-3) (-3) ∧ driver 13 3 18 = TwoLeg.block (-3) (-3) := by
  have he : readings s 9 = readings s 18 :=
    (doubling_iff hs (x := 9) (by decide)).mpr (by decide)
  have ha : driver 13 3 9 = TwoLeg.block (-3) (-3) := by
    rw [driver_formula, show diff 13 3 9 = 0 by decide]
    rfl
  exact ⟨he, words_9_18.2.2, ha, (same_action hs (by decide) (by decide) he).symm.trans ha⟩

/-- No function of the two heights can recover all three ordered pairs,
even if one requires all delayed endpoints to lie above 4. -/
theorem no_word_decoder {s : ℝ} (hs : 0 < s) :
    ¬ ∃ f : ℝ × ℝ → List (TwoLeg.Move × TwoLeg.Move),
      ∀ x : ℕ, 0 < x → 4 < step^[13] x → 4 < step^[16] x → f (readings s x) = letters x := by
  rintro ⟨f, hf⟩
  have h₉ := hf 9 (by decide) (by decide) (by decide)
  have h₁₈ := hf 18 (by decide) (by decide) (by decide)
  rw [(witness_9_18 hs).1] at h₉
  exact words_9_18.2.2 (h₉.symm.trans h₁₈)

/-- Dropping a single parity condition breaks the equivalence. Each row
passes the two retained checks but fails equality at every positive scale. -/
theorem indispensable {s : ℝ} (hs : 0 < s) :
    (step^[12] 3 % 2 = 0 ∧ step^[15] 3 % 2 = 0 ∧ readings s 3 ≠ readings s 6) ∧
    (step^[2] 14 % 2 = 0 ∧ step^[15] 14 % 2 = 0 ∧ readings s 14 ≠ readings s 28) ∧
    (step^[2] 18 % 2 = 0 ∧ step^[12] 18 % 2 = 0 ∧ readings s 18 ≠ readings s 36) := by
  refine ⟨⟨by decide, by decide, ?_⟩, ⟨by decide, by decide, ?_⟩, ⟨by decide, by decide, ?_⟩⟩
  · exact mt (doubling_iff hs (x := 3) (by decide)).mp (by decide)
  · exact mt (doubling_iff hs (x := 14) (by decide)).mp (by decide)
  · exact mt (doubling_iff hs (x := 18) (by decide)).mp (by decide)

/-- The 739/1478 display collision does not hold at real precision. -/
theorem rounded_control {s : ℝ} (hs : 0 < s) :
    readings s 739 ≠ readings s 1478 :=
  mt (doubling_iff hs (x := 739) (by decide)).mp (by decide)

/-- The scale hypothesis matters. Every start has the same pair at zero. -/
theorem zero_scale (x : ℕ) : readings 0 x = (0,0) := by
  simp [readings, observe, height]

#print axioms ratios_9_18
#print axioms words_9_18
#print axioms witness_9_18
#print axioms no_word_decoder
#print axioms indispensable
#print axioms rounded_control
#print axioms zero_scale
end Doubling

/-! A mask requires an even input at each true position. A free parity
choice splits an arithmetic progression into two halves. The even branch
consumes one step and the odd branch consumes its forced even successor. -/
namespace Doubling
open TopLag Finset

def hit : List Bool → ℕ → ℕ
  | [], _ => 1
  | f :: l, x => if f = true ∧ x % 2 ≠ 0 then 0 else hit l (step x)

def tally : ℕ → List Bool → ℕ
  | 0, _ => 1
  | n+1, [] => 2^(n+1)
  | n+1, f :: l => tally n l + if f then 0 else tally n l.tail

def heightMask : List Bool :=
  [false,false,true,false,false,false,false,false,false,false,false,false,true,false,false,true]

def wordMask : List Bool :=
  [true,true,true,false,false,false,false,false,false,false,false,false,true,true,true,true]

theorem paired_sum (g : ℕ → ℕ) (n : ℕ) :
    (∑ i ∈ range (2*n), g i) =
    (∑ i ∈ range n, g (2*i)) + (∑ i ∈ range n, g (2*i+1)) := by
  induction n with
  | zero => simp
  | succ n ih =>
    rw [Nat.mul_succ, sum_range_succ, sum_range_succ, ih, sum_range_succ, sum_range_succ]
    omega

theorem skip_even (l : List Bool) {x : ℕ} (hx : x % 2 = 0) :
    hit l x = hit l.tail (x/2) := by
  cases l <;> simp [hit, step, hx]

theorem progression_count (n : ℕ) (l : List Bool) (a b : ℕ) (hb : b % 2 = 1)
    (hl : l.length ≤ n) :
    (∑ i ∈ range (2^n), hit l (a + b*i)) = tally n l := by
  induction n generalizing l a b with
  | zero =>
    have he : l = [] := by simpa using hl
    simp [he, tally, hit]
  | succ n ih =>
    cases l with
    | nil => simp [hit, tally]
    | cons f l =>
      have hlen : l.length ≤ n := by simpa using hl
      have he (c : ℕ) (hc : c%2 = 0) :
          (∑ i ∈ range (2^n), hit (f::l) (c+b*(2*i))) = tally n l := by
        rw [← ih l (c/2) b hb hlen]
        refine sum_congr rfl (fun i _ => ?_)
        rw [show c+b*(2*i) = c+2*(b*i) by ring, hit, if_neg (by omega), step,
          if_pos (by omega), show (c+2*(b*i))/2 = c/2+b*i by omega]
      have ho (c : ℕ) (hc : c%2 = 1) :
          (∑ i ∈ range (2^n), hit (f::l) (c+b*(2*i))) =
            if f then 0 else tally n l.tail := by
        cases f
        · simp only [Bool.false_eq_true, if_false]
          rw [← ih l.tail ((3*c+1)/2) (3*b) (by omega) (by rw [List.length_tail]; omega)]
          refine sum_congr rfl (fun i _ => ?_)
          rw [show c+b*(2*i) = c+2*(b*i) by ring, hit, if_neg (by simp), step,
            if_neg (by omega), skip_even l (by omega), show 3*b*i = 3*(b*i) by ring]
          congr 1
          omega
        · simp only [if_true]
          apply sum_eq_zero
          intro i _
          rw [show c+b*(2*i) = c+2*(b*i) by ring, hit, if_pos ⟨rfl, by omega⟩]
      rw [pow_succ', paired_sum, tally]
      simp only [show ∀ i, a+b*(2*i+1) = (a+b)+b*(2*i) from fun i => by ring]
      by_cases ha : a%2 = 0
      · rw [he a ha, ho (a+b) (by omega)]
      · rw [ho a (by omega), he (a+b) (by omega), add_comm]

theorem height_count : (∑ i ∈ range 65536, hit heightMask (1+i)) = 17075 := by
  have h := progression_count 16 heightMask 1 1 (by decide) (by decide)
  simp only [one_mul] at h
  exact h.trans (by decide)

theorem word_count : (∑ i ∈ range 65536, hit wordMask (1+i)) = 683 := by
  have h := progression_count 16 wordMask 1 1 (by decide) (by decide)
  simp only [one_mul] at h
  exact h.trans (by decide)

#print axioms paired_sum
#print axioms skip_even
#print axioms progression_count
#print axioms height_count
#print axioms word_count
end Doubling

namespace Doubling
open TopLag Finset
open scoped Classical

theorem hit_bound (l : List Bool) (x : ℕ) : hit l x ≤ 1 := by
  induction l generalizing x with
  | nil => simp [hit]
  | cons f l ih => rw [hit]; split; exact Nat.zero_le _; exact ih _

theorem hit_cons (b : Bool) (l : List Bool) (x : ℕ) :
    hit (b::l) x = 1 ↔ (b = true → x % 2 = 0) ∧ hit l (step x) = 1 := by
  cases b <;> by_cases h : x % 2 = 0 <;> simp [hit,h]

theorem hit_nil (x : ℕ) : hit [] x = 1 := rfl

theorem bit_mask (x : ℕ) : hit heightMask x = 1 ↔ threeEven x := by
  simp only [heightMask, hit_cons, Bool.false_eq_true, false_implies, true_implies,
    hit_nil, true_and, and_true, threeEven, Function.iterate_succ_apply', Function.iterate_zero_apply]

theorem letter_mask (x : ℕ) : hit wordMask x = 1 ↔ letters x = letters (2*x) := by
  unfold letters
  rw [same_word_iff 12 x]
  simp only [wordMask, hit_cons, Bool.false_eq_true, false_implies, true_implies,
    hit_nil, true_and, and_true, bit, Function.iterate_succ_apply', Function.iterate_zero_apply]

theorem mask_values {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x) :
    (if readings s x = readings s (2*x) then 1 else 0) = hit heightMask x ∧
    (if letters x = letters (2*x) then 1 else 0) = hit wordMask x := by
  have hh : hit heightMask x = 1 ↔ readings s x = readings s (2*x) :=
    (bit_mask x).trans (doubling_iff hs hx).symm
  have hw := letter_mask x
  have h₁ := hit_bound heightMask x
  have h₂ := hit_bound wordMask x
  constructor <;> split <;> simp_all <;> omega

theorem word_implies_match {s : ℝ} (hs : 0 < s) {x : ℕ} (hx : 0 < x)
    (h : letters x = letters (2*x)) : readings s x = readings s (2*x) := by
  have p := (same_word_iff 12 x).mp h
  exact (doubling_iff hs hx).mpr ⟨p.2.2.1, p.2.2.2.1, p.2.2.2.2.2.2⟩

/-- The counts apply to any 65,536 successive terms of any positive odd-stride
progression. These indicators compare the original heights and words directly. -/
theorem exact_census {s : ℝ} (hs : 0 < s) (a b : ℕ) (ha : 0 < a) (hb : b % 2 = 1) :
    (∑ i ∈ range 65536, if readings s (a+b*i) = readings s (2*(a+b*i)) then 1 else 0 : ℕ) = 17075 ∧
    (∑ i ∈ range 65536, if letters (a+b*i) = letters (2*(a+b*i)) then 1 else 0 : ℕ) = 683 := by
  constructor
  · refine Eq.trans (sum_congr rfl fun i _ => (mask_values hs (x := a+b*i) (by omega)).1) ?_
    exact (progression_count 16 heightMask a b hb (by decide)).trans (by decide)
  · refine Eq.trans (sum_congr rfl fun i _ => (mask_values hs (x := a+b*i) (by omega)).2) ?_
    exact (progression_count 16 wordMask a b hb (by decide)).trans (by decide)

theorem different_words_count {s : ℝ} (hs : 0 < s) (a b : ℕ) (ha : 0 < a)
    (hb : b % 2 = 1) :
    (∑ i ∈ range 65536, if readings s (a+b*i) = readings s (2*(a+b*i)) ∧
      letters (a+b*i) ≠ letters (2*(a+b*i)) then 1 else 0 : ℕ) = 16392 := by
  let H (i : ℕ) := readings s (a+b*i) = readings s (2*(a+b*i))
  let W (i : ℕ) := letters (a+b*i) = letters (2*(a+b*i))
  have add : (∑ i ∈ range 65536, if H i ∧ ¬ W i then 1 else 0 : ℕ) +
      (∑ i ∈ range 65536, if W i then 1 else 0 : ℕ) =
      (∑ i ∈ range 65536, if H i then 1 else 0 : ℕ) := by
    rw [← sum_add_distrib]
    apply sum_congr rfl
    intro i _
    have inc : W i → H i := word_implies_match hs (x := a+b*i) (by omega)
    by_cases h : W i
    · simp [h, inc h]
    · simp [h]
  obtain ⟨hc, wc⟩ := exact_census hs a b ha hb
  change (∑ i ∈ range 65536, if H i ∧ ¬ W i then 1 else 0 : ℕ) = _
  unfold H W at *
  omega

#print axioms hit_bound
#print axioms hit_cons
#print axioms hit_nil
#print axioms bit_mask
#print axioms letter_mask
#print axioms mask_values
#print axioms word_implies_match
#print axioms exact_census
#print axioms different_words_count
end Doubling
