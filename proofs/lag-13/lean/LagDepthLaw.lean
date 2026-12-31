import Lag13Doubling

/-!
# How often doubling hides a different word

Lean 4.19.0 with mathlib v4.19.0. Import the verified lag-13 project.
Throughout, t is the positive lag, d the positive number of pairs, and
s the shared positive scale. The orbit uses standard Collatz with no stopping.

Main results in LagLaw
* obs_iff, letters_dvd, doubled_driver — pointwise tests and common action.
* exact_block, block_24_25 — exact counts including odd returns.
* extra_bound — no extra match starts at or beyond half a block.
* universal_limit, rate_separated, rate_overlap, limit_24_25 — conditional
  density on every odd-stride progression, for arbitrary prefix lengths.
* depth_three_residual, first_block_cycle_test, first_blocks_iff_cycles,
  strict_excess_iff — finite tests equivalent to cycle exclusion.

No general cycle-exclusion or convergence hypothesis is used.
-/

/-!
Exact observation and word criteria for every positive lag and depth.
Use the original unaccelerated step, normalized heights, and ordered pairs.
-/

namespace LagLaw
open TopLag Doubling

def E (i x : ℕ) : Prop := step^[i] x % 2 = 0

def Run (d x : ℕ) : Prop := ∀ i : ℕ, i < d → E i x

noncomputable def obs (s : ℝ) (t d x : ℕ) :=
  (observe s t x, observe s t (step^[d] x))

def lettersAt (t d x : ℕ) := pairs d x (step^[t] x)

/-- The first observation requires a halving at time lag minus one. -/
theorem obs_start {s : ℝ} (hs : 0 < s) (k x : ℕ) (hx : 0 < x) :
    observe s (k+1) x = observe s (k+1) (2*x) ↔ E k x := by
  have hx' : 0 < 2*x := by omega
  unfold observe
  rw [height_eq_iff hs hx (iter_pos _ hx) hx' (iter_pos _ hx'), delay k x,
    Function.iterate_succ_apply' step k x]
  exact first_cross (y := step^[k] x) hx

/-- Equal adjacent readings mean two even inputs or a genuine return. -/
theorem obs_adjacent {s : ℝ} (hs : 0 < s) (t y : ℕ) (hy : 0 < y) :
    observe s t (step y) = observe s t y ↔
      (y % 2 = 0 ∧ E t y) ∨ step^[t] y = y := by
  unfold observe E
  rw [height_eq_iff hs (step_pos hy) (iter_pos t (step_pos hy)) hy (iter_pos t hy),
    Function.Commute.iterate_self step t y, multiplier_eq_iff hy (iter_pos t hy)]
  exact or_congr Iff.rfl eq_comm

/-- All positive lags k+1 and depths r+1, including short cycles. -/
theorem obs_iff {s : ℝ} (hs : 0 < s) (k r x : ℕ) (hx : 0 < x) :
    obs s (k+1) (r+1) x = obs s (k+1) (r+1) (2*x) ↔
      E k x ∧ ((E r x ∧ E (k+1+r) x) ∨ step^[k+1] (step^[r] x) = step^[r] x) := by
  unfold obs
  rw [Prod.mk.injEq, obs_start hs k x hx, delay r x,
    Function.iterate_succ_apply' step r x, obs_adjacent hs _ _ (iter_pos r hx)]
  unfold E
  rw [Function.iterate_add_apply step (k+1) r]

theorem run_succ (d x : ℕ) : Run (d+1) x ↔ bit x = 0 ∧ Run d (step x) := by
  constructor
  · intro h
    refine ⟨h 0 (by omega), fun i hi => ?_⟩
    have hi' := h (i+1) (by omega)
    rwa [E, Function.iterate_succ_apply] at hi'
  · rintro ⟨h, hr⟩ (_|i) hi
    · exact h
    · rw [E, Function.iterate_succ_apply]
      exact hr i (by omega)

theorem run_zero (x : ℕ) : Run 0 x := by
  intro i hi
  omega

theorem consecutive_letter (x : ℕ) :
    letter (step x) = letter x ↔ bit x = 0 ∧ bit (step x) = 0 := by
  rw [letter_eq_iff_bit_eq]
  have h := split_step x
  omega

/-- Both streams must be constant across a one-step shift. Since consecutive
odd inputs are impossible, the constant letter must be even on each stream. -/
theorem adjacent_word (r u v : ℕ) :
    pairs (r+1) (step u) (step v) = pairs (r+1) u v ↔ Run (r+2) u ∧ Run (r+2) v := by
  induction r generalizing u v with
  | zero =>
    simp only [pairs, List.cons.injEq, Prod.mk.injEq, consecutive_letter, and_true,
      run_succ, run_zero]
  | succ r ih =>
    conv_lhs => lhs; rw [pairs]
    conv_lhs => rhs; rw [pairs]
    rw [List.cons.injEq, Prod.mk.injEq,
      consecutive_letter, consecutive_letter, ih, run_succ _ u, run_succ _ v]
    constructor
    · rintro ⟨⟨⟨hu, _⟩, ⟨hv, _⟩⟩, hu', hv'⟩
      exact ⟨⟨hu, hu'⟩, hv, hv'⟩
    · rintro ⟨⟨hu, hu'⟩, hv, hv'⟩
      exact ⟨⟨⟨hu, hu' 0 (by omega)⟩, hv, hv' 0 (by omega)⟩, hu', hv'⟩

/-- Exact word equality, even when the two inspected runs overlap. -/
theorem letters_iff (k r x : ℕ) :
    lettersAt (k+1) (r+1) x = lettersAt (k+1) (r+1) (2*x) ↔
      Run (r+1) x ∧ Run (r+2) (step^[k] x) := by
  unfold lettersAt
  rw [delay k x, Function.iterate_succ_apply' step k x]
  have h := adjacent_word r (2*x) (step^[k] x)
  rw [run_succ _ (2*x), show bit (2*x) = 0 by simp [bit],
    show step (2*x) = x by simp [step], eq_self_iff_true, true_and] at h
  exact h

theorem run_dvd (d x : ℕ) : Run d x ↔ 2^d ∣ x := by
  induction d generalizing x with
  | zero => simp [run_zero]
  | succ d ih =>
    rw [run_succ, ih, pow_succ']
    constructor
    · rintro ⟨he, y, hy⟩
      refine ⟨y, ?_⟩
      rw [mul_assoc, ← hy]
      have h := split_step x
      omega
    · rintro ⟨y, rfl⟩
      rw [mul_assoc]
      exact ⟨by simp [bit], y, by simp [step]⟩

theorem letters_dvd (k r x : ℕ) :
    lettersAt (k+1) (r+1) x = lettersAt (k+1) (r+1) (2*x) ↔
      2^(r+1) ∣ x ∧ 2^(r+2) ∣ step^[k] x := by
  rw [letters_iff, run_dvd, run_dvd]

/-- Word equality always gives the three even endpoints, including when
a return is possible. -/
theorem word_endpoints (k r x : ℕ)
    (h : lettersAt (k+1) (r+1) x = lettersAt (k+1) (r+1) (2*x)) :
    E k x ∧ E r x ∧ E (k+1+r) x := by
  obtain ⟨he, hd⟩ := (letters_iff k r x).mp h
  refine ⟨hd 0 (by omega), he r (by omega), ?_⟩
  rw [show k+1+r = r+1+k by omega, E, Function.iterate_add_apply]
  exact hd (r+1) (by omega)

theorem word_to_obs {s : ℝ} (hs : 0 < s) (k r x : ℕ) (hx : 0 < x)
    (h : lettersAt (k+1) (r+1) x = lettersAt (k+1) (r+1) (2*x)) :
    obs s (k+1) (r+1) x = obs s (k+1) (r+1) (2*x) := by
  obtain ⟨hk, he⟩ := word_endpoints k r x h
  exact (obs_iff hs k r x hx).mpr ⟨hk, Or.inl he⟩

theorem slide_odds (t y : ℕ) (h : bit y = bit (step^[t] y)) :
    odds t (step y) = odds t y := by
  have g := odds_concat t 1 y
  simp only [odds, add_zero] at g
  omega

/-- In the doubling comparison, the two clean readings determine the same
action for both starts at every lag, even if the second observation matches
because of a return. This does not assume a decoder for unrelated starts. -/
theorem doubled_driver {s : ℝ} (hs : 0 < s) (k r x : ℕ) (hx : 0 < x)
    (h : obs s (k+1) (r+1) x = obs s (k+1) (r+1) (2*x)) :
    driver (k+1) (r+1) x = driver (k+1) (r+1) (2*x) := by
  obtain ⟨hk, hr⟩ := (obs_iff hs k r x hx).mp h
  have first : bit (2*x) = bit (step^[k+1] (2*x)) := by
    rw [delay, show bit (2*x) = 0 by simp [bit]]
    exact Eq.symm hk
  have last : bit (step^[r] x) = bit (step^[k+1] (step^[r] x)) := by
    rcases hr with ⟨he, he'⟩ | ret
    · rw [← Function.iterate_add_apply]
      exact Eq.trans he (Eq.symm he')
    · rw [ret]
  have ho := slide_odds (k+1) (2*x) first
  rw [show step (2*x) = x by simp [step]] at ho
  rw [driver_formula, driver_formula, diff, diff, ho, delay,
    Function.iterate_succ_apply' step r x, slide_odds _ _ last]

#print axioms obs_start
#print axioms obs_adjacent
#print axioms obs_iff
#print axioms run_succ
#print axioms run_zero
#print axioms consecutive_letter
#print axioms adjacent_word
#print axioms letters_iff
#print axioms run_dvd
#print axioms letters_dvd
#print axioms word_endpoints
#print axioms word_to_obs
#print axioms slide_odds
#print axioms doubled_driver
end LagLaw

/-!
A concrete obstruction to a pure parity count on every block.
The standard 1 → 4 → 2 → 1 cycle supplies a family for all lags
divisible by three. On the diagonal the exception is redundant.
-/
namespace LagLaw
open TopLag

theorem terminal_loop (m : ℕ) : step^[3*m] 1 = 1 := by
  induction m with
  | zero => rfl
  | succ m ih =>
    rw [Nat.mul_succ, add_comm, Function.iterate_add_apply, ih]
    rfl

theorem terminal_even (n : ℕ) : E n 1 ↔ n % 3 ≠ 0 := by
  have h : step^[n] 1 = step^[n%3] 1 := by
    conv_lhs => rw [← Nat.mod_add_div n 3, Function.iterate_add_apply, terminal_loop]
  rw [E, h]
  have hm : n % 3 < 3 := Nat.mod_lt _ (by decide)
  interval_cases h' : n % 3 <;> decide

theorem power_hits_one (r : ℕ) : step^[r] (2^r) = 1 := by
  induction r with
  | zero => rfl
  | succ r ih => rw [pow_succ', Doubling.delay, ih]

/-- At lag divisible by three the second height agrees on powers of two
by an odd return through 1. The first height determines exactly when
this gives an additional match. -/
theorem power_match_iff (s : ℝ) (hs : 0 < s) (k r : ℕ) (ht : (k+1)%3 = 0) :
    obs s (k+1) (r+1) (2^r) = obs s (k+1) (r+1) (2*2^r) ↔
      k < r ∨ (r+1)%3 ≠ 0 := by
  have hret : step^[k+1] 1 = 1 := by
    have ht' : k+1 = 3*((k+1)/3) := by omega
    rw [ht', terminal_loop]
  rw [obs_iff hs k r _ (by positivity), power_hits_one, hret, eq_self_iff_true,
    or_true, and_true]
  by_cases h : k < r
  · have he := (run_dvd r (2^r)).mpr dvd_rfl
    exact iff_of_true (he k h) (Or.inl h)
  · have he : E k (2^r) ↔ E (k-r) 1 := by
      unfold E
      conv_lhs => rw [show k = k-r+r by omega, Function.iterate_add_apply, power_hits_one]
    rw [he, terminal_even]
    omega

/-- These matches change the word and fail the evenness test at depth
minus one, giving infinitely many counterexamples as lag varies. -/
theorem odd_return_family (s : ℝ) (hs : 0 < s) (k r : ℕ)
    (ht : (k+1)%3 = 0) (hd : k < r ∨ (r+1)%3 ≠ 0) :
    obs s (k+1) (r+1) (2^r) = obs s (k+1) (r+1) (2*2^r) ∧
      lettersAt (k+1) (r+1) (2^r) ≠ lettersAt (k+1) (r+1) (2*2^r) ∧
      step^[r] (2^r) % 2 = 1 := by
  refine ⟨(power_match_iff s hs k r ht).mpr hd, ?_, by rw [power_hits_one]⟩
  intro hw
  have he := (word_endpoints k r _ hw).2.1
  rw [E, power_hits_one] at he
  exact (by decide : ¬ 1%2 = 0) he

theorem lag_three_depth_two (s : ℝ) (hs : 0 < s) :
    obs s 3 2 2 = obs s 3 2 4 ∧
      lettersAt 3 2 2 ≠ lettersAt 3 2 4 ∧ step^[1] 2 % 2 = 1 :=
  odd_return_family s hs 2 1 (by decide) (by decide)

/-- When lag equals depth, the first height already forces evenness at
the possible return point. No extra odd-return match is possible. -/
theorem diagonal (s : ℝ) (hs : 0 < s) (k x : ℕ) (hx : 0 < x) :
    obs s (k+1) (k+1) x = obs s (k+1) (k+1) (2*x) ↔
      E k x ∧ E (k+1+k) x := by
  rw [obs_iff hs k k x hx]
  constructor
  · rintro ⟨he, ⟨_, hf⟩ | hr⟩
    · exact ⟨he, hf⟩
    · refine ⟨he, ?_⟩
      rw [E, Function.iterate_add_apply, hr]
      exact he
  · rintro ⟨he, hf⟩
    exact ⟨he, Or.inl ⟨he, hf⟩⟩

#print axioms terminal_loop
#print axioms terminal_even
#print axioms power_hits_one
#print axioms power_match_iff
#print axioms odd_return_family
#print axioms lag_three_depth_two
#print axioms diagonal
end LagLaw

/-! Products over gaps between required even positions. The function J is
the Jacobsthal sequence shifted by one, so a gap of length zero has weight 1.
All counts use the finite progression recursion from Lag13Doubling. -/
namespace LagLaw
open Doubling

def J : ℕ → ℕ
  | 0 => 1
  | 1 => 1
  | n+2 => J (n+1) + 2 * J n

theorem J_pos (n : ℕ) : 0 < J n := by
  induction n using Nat.twoStepInduction with
  | zero => decide
  | one => decide
  | more n h h' => rw [J]; omega

theorem J_closed (n : ℕ) : 3 * (J n : ℤ) = 2^(n+1) + (-1)^n := by
  induction n using Nat.twoStepInduction with
  | zero => decide
  | one => decide
  | more n h h' =>
    rw [J, Nat.cast_add, Nat.cast_mul, Nat.cast_ofNat]
    calc
      _ = 3 * (J (n+1) : ℤ) + 2 * (3 * (J n : ℤ)) := by ring
      _ = _ := by rw [h', h]; ring

/-- A spare binary digit duplicates the count for every shorter mask. -/
theorem tally_double (n : ℕ) (l : List Bool) (hl : l.length ≤ n) :
    tally (n+1) l = 2 * tally n l := by
  induction n generalizing l with
  | zero =>
    have he : l = [] := by simpa using hl
    rw [he]
    decide
  | succ n ih =>
    cases l with
    | nil => simp only [tally, pow_succ']
    | cons b l =>
      have h : l.length ≤ n := by simpa using hl
      have ht : l.tail.length ≤ n := by rw [List.length_tail]; omega
      cases b <;> simp only [tally, Bool.false_eq_true, if_false, if_true, Nat.add_zero,
        ih l h, ih l.tail ht]
      ring

/-- Forcing consecutive even inputs leaves the full suffix count. -/
theorem run_count (n : ℕ) (l : List Bool) :
    tally (n+l.length) (List.replicate n true ++ l) = tally l.length l := by
  induction n with
  | zero => simp
  | succ n ih =>
    rw [List.replicate_succ, List.cons_append, Nat.succ_add, tally]
    simpa using ih

/-- An arbitrary stretch of n free positions followed by a required even
position multiplies the suffix count by J (n+1). -/
theorem «prefix» (n : ℕ) (l : List Bool) :
    tally (n+1+l.length) (List.replicate n false ++ true :: l) = J (n+1) * tally l.length l := by
  induction n using Nat.twoStepInduction with
  | zero =>
    rw [Nat.succ_add, Nat.zero_add, List.replicate_zero, List.nil_append, tally]
    simp [J]
  | one =>
    rw [show 1+1+l.length = l.length+1+1 by omega]
    change tally (l.length+1+1) (false::true::l) = 3 * tally l.length l
    rw [tally, tally, List.tail_cons, tally_double l.length l le_rfl]
    simp only [Bool.false_eq_true, if_false, if_true]
    omega
  | more n h h' =>
    rw [Nat.succ_add, List.replicate_succ, List.cons_append, tally]
    have len : (List.replicate n false ++ true :: l).length ≤ n+1+l.length := by
      simp; omega
    rw [h', List.replicate_succ, List.cons_append, List.tail_cons, Nat.succ_add (n+1) l.length,
      tally_double _ _ len, h, show J (n+2+1) = J (n+1+1) + 2 * J (n+1) from by rw [J]]
    simp only [Bool.false_eq_true, if_false]
    ring

#print axioms J_pos
#print axioms J_closed
#print axioms tally_double
#print axioms run_count
#print axioms «prefix»
end LagLaw

/-! Classification of a 24/25 word-change fraction in the regular counts.
HC counts the parity test. Additional height matches from odd returns must be
handled separately. WC counts preservation of all ordered pairs. -/
namespace LagLaw

def HC (t d : ℕ) := J (min t d) ^ 2 * J (max t d - min t d)
def WC (t d : ℕ) := J (t - d)

theorem HC_pos (t d : ℕ) : 0 < HC t d :=
  Nat.mul_pos (pow_pos (J_pos _) _) (J_pos _)

theorem WC_pos (t d : ℕ) : 0 < WC t d := J_pos _

theorem J_mono : Monotone J := by
  apply monotone_nat_of_le_succ
  intro n
  cases n with
  | zero => decide
  | succ n =>
    change J (n+1) ≤ J (n+2)
    rw [show J (n+2) = J (n+1) + 2 * J n by rw [J]]
    omega

theorem square_25 (n : ℕ) : J n ^ 2 = 25 ↔ n = 3 := by
  constructor
  · intro h
    have hn : n < 4 := by
      by_contra! h4
      have hle := Nat.pow_le_pow_left (J_mono h4) 2
      exact (by decide : ¬ J 4 ^ 2 ≤ 25) (hle.trans_eq h)
    interval_cases n <;> revert h <;> decide
  · rintro rfl
    decide

/-- In the overlapping case, positive gap g adds just one exceptional solution. -/
theorem overlap_25 (t g : ℕ) (ht : 0 < t) (hg : 0 < g) :
    J t ^ 2 * J g = 25 ↔ t = 3 ∧ g = 1 := by
  constructor
  · intro h
    have ht4 : t < 4 := by
      by_contra! h4
      have hle := Nat.mul_le_mul (Nat.pow_le_pow_left (J_mono h4) 2) (J_pos g)
      exact (by decide : ¬ J 4 ^ 2 * 1 ≤ 25) (hle.trans_eq h)
    have hg6 : g < 6 := by
      by_contra! h6
      have hle := Nat.mul_le_mul (Nat.pow_le_pow_left (J_pos t) 2) (J_mono h6)
      exact (by decide : ¬ 1 ^ 2 * J 6 ≤ 25) (hle.trans_eq h)
    interval_cases t <;> interval_cases g <;> revert h <;> decide
  · rintro ⟨rfl, rfl⟩
    decide

theorem exactly25 (t d : ℕ) (ht : 0 < t) (hd : 0 < d) :
    HC t d = 25 * WC t d ↔ (d = 3 ∧ 3 ≤ t) ∨ (t = 3 ∧ d = 4) := by
  unfold HC WC
  by_cases h : d ≤ t
  · rw [min_eq_right h, max_eq_left h, mul_left_inj' (J_pos (t-d)).ne', square_25]
    omega
  · have htd : t ≤ d := by omega
    rw [min_eq_left htd, max_eq_right htd, Nat.sub_eq_zero_of_le htd,
      show J 0 = 1 by decide, mul_one, overlap_25 t (d-t) ht (by omega)]
    omega

#print axioms HC_pos
#print axioms WC_pos
#print axioms J_mono
#print axioms square_25
#print axioms overlap_25
#print axioms exactly25
end LagLaw

/-! A finite block cannot reach the target by coincidence. At small depths
the first reading alone bounds the number of matches. From depth and lag
three onward, the parity contribution already reaches at least 25 per
preserved word, so any exceptional match forces a strict excess. -/
namespace LagLaw
open TopLag

theorem small_no_return (t x : ℕ) (ht : 0<t) (ht' : t ≤ 2) (hx : 0<x) :
    TopLag.step^[t] x ≠ x := by
  interval_cases t
  · change step x ≠ x
    unfold step
    split <;> omega
  · change step (step x) ≠ x
    unfold step
    split_ifs <;> omega

theorem J_one_step (n : ℕ) : J (n+1) ≤ 3 * J n := by
  cases n with
  | zero => decide
  | succ n =>
    have h : J n ≤ J (n+1) := J_mono (by omega)
    rw [show J (n+1+1) = J (n+1) + 2 * J n by rw [J]]
    omega

theorem J_two_steps (n : ℕ) : J (n+2) ≤ 5 * J n := by
  have h := J_one_step n
  rw [J]
  omega

theorem first_cap (t d : ℕ) (hdt : d ≤ t) (hd : 0 < d) (hd' : d ≤ 2) :
    J t * 2^d < 25 * WC t d := by
  unfold WC
  have hp := J_pos (t-d)
  interval_cases d
  · have h := J_one_step (t-1)
    rw [Nat.sub_add_cancel hdt] at h
    norm_num
    omega
  · have h := J_two_steps (t-2)
    rw [Nat.sub_add_cancel hdt] at h
    norm_num
    omega

theorem parity_floor (t d : ℕ) (ht : 3 ≤ t) (hd : 3 ≤ d) :
    25 * WC t d ≤ HC t d := by
  have h₁ : 25 ≤ J (min t d) ^ 2 :=
    Nat.pow_le_pow_left (J_mono (le_min ht hd)) 2
  have h₂ : J (t - d) ≤ J (max t d - min t d) := J_mono (by omega)
  exact Nat.mul_le_mul h₁ h₂

theorem finite_25 (t d R : ℕ) (ht : 0<t) (hd : 0<d) (small : t ≤ 2 → R=0)
    (ub : HC t d + R ≤ J t * 2^d) :
    HC t d + R = 25 * WC t d ↔ ((d = 3 ∧ 3 ≤ t) ∨ (t = 3 ∧ d = 4)) ∧ R = 0 := by
  rw [← exactly25 t d ht hd]
  by_cases low : t ≤ 2
  · simp [small low]
  by_cases shallow : d ≤ 2
  · have h := first_cap t d (by omega) hd shallow
    omega
  have h := parity_floor t d (by omega) (by omega)
  omega

#print axioms small_no_return
#print axioms J_one_step
#print axioms J_two_steps
#print axioms first_cap
#print axioms parity_floor
#print axioms finite_25
end LagLaw

/-! Counting the required parities. A gap of zero reuses the previous
constraint, which handles equal lag and depth without double counting. -/
namespace LagLaw
open TopLag Doubling Finset

def gap : ℕ → List Bool → List Bool
  | 0, l => l
  | n+1, l => List.replicate n false ++ true :: l

def stretch (n : ℕ) (l : List Bool) := List.replicate n true ++ l

def mass (l : List Bool) := tally l.length l

theorem length_gap (n : ℕ) (l : List Bool) : (gap n l).length = n + l.length := by
  cases n <;> simp [gap]
  omega

theorem length_stretch (n : ℕ) (l : List Bool) : (stretch n l).length = n + l.length := by
  simp [stretch]

theorem gap_mass (n : ℕ) (l : List Bool) : mass (gap n l) = J n * mass l := by
  unfold mass
  rw [length_gap]
  cases n with
  | zero => simp [J, gap]
  | succ n => exact LagLaw.prefix n l

theorem stretch_mass (n : ℕ) (l : List Bool) : mass (stretch n l) = mass l := by
  unfold mass
  rw [length_stretch]
  exact run_count n l

theorem mass_nil : mass [] = 1 := rfl

theorem gap_spec (n : ℕ) (l : List Bool) (x : ℕ) :
    hit (gap (n+1) l) x = 1 ↔ E n x ∧ hit l (step^[n+1] x) = 1 := by
  induction n generalizing x with
  | zero => simp [gap, hit_cons, E]
  | succ n ih =>
    rw [show gap (n+1+1) l = false :: gap (n+1) l by
          simp only [gap, List.replicate_succ, List.cons_append], hit_cons]
    simp only [Bool.false_eq_true, false_implies, true_and, ih, E,
      Function.iterate_succ_apply step (n+1) x, Function.iterate_succ_apply step n x]

theorem stretch_spec (n : ℕ) (l : List Bool) (x : ℕ) :
    hit (stretch n l) x = 1 ↔ Run n x ∧ hit l (step^[n] x) = 1 := by
  induction n generalizing x with
  | zero => simp [stretch, run_zero]
  | succ n ih =>
    rw [show stretch (n+1) l = true :: stretch n l by
          simp only [stretch, List.replicate_succ, List.cons_append],
        hit_cons, ih, run_succ, Function.iterate_succ_apply]
    simp only [bit, true_implies, and_assoc]

theorem E_offset (i j x : ℕ) : E i (step^[j] x) ↔ E (i+j) x := by
  rw [E, E, Function.iterate_add_apply]

def threeGaps (m g : ℕ) := gap (m+1) (gap g (gap (m+1) []))

theorem three_spec (m g x : ℕ) :
    hit (threeGaps m g) x = 1 ↔ E m x ∧ E (m+g) x ∧ E (m+1+(m+g)) x := by
  unfold threeGaps
  cases g with
  | zero =>
    rw [gap_spec, gap, gap_spec, E_offset, hit_nil,
      show m+(m+1) = m+1+(m+0) by omega]
    simp
  | succ g =>
    rw [gap_spec, gap_spec, gap_spec, E_offset, E_offset, E_offset, hit_nil,
      show g+(m+1) = m+(g+1) by omega,
      show m+(g+1)+(m+1) = m+1+(m+(g+1)) by omega]
    simp

def baseMask (k r : ℕ) := threeGaps (min k r) (max k r - min k r)
def wordFlags (k r : ℕ) := stretch (r+1) (gap (k-r) (stretch (min k r + 1) []))
def Base (k r x : ℕ) := E k x ∧ E r x ∧ E (k+1+r) x

theorem base_spec (k r x : ℕ) : hit (baseMask k r) x = 1 ↔ Base k r x := by
  rw [baseMask, three_spec, Base, show min k r + (max k r - min k r) = max k r by omega,
    show min k r + 1 + max k r = k+1+r by omega]
  rcases le_total k r with h|h
  · rw [min_eq_left h, max_eq_right h]
  · rw [min_eq_right h, max_eq_left h, and_left_comm]

theorem merge_runs (k r x : ℕ) (h : k ≤ r) :
    (Run (r+1) x ∧ Run (k+1) (step^[r+1] x)) ↔
    (Run (r+1) x ∧ Run (r+2) (step^[k] x)) := by
  constructor
  · rintro ⟨a,b⟩
    refine ⟨a, fun i hi => ?_⟩
    rw [E_offset]
    by_cases he : i+k < r+1
    · exact a _ he
    · have p := b (i+k-(r+1)) (by omega)
      rwa [E_offset, Nat.sub_add_cancel (by omega)] at p
  · rintro ⟨a,b⟩
    refine ⟨a, fun i hi => ?_⟩
    have p := b (i+(r+1)-k) (by omega)
    rw [E_offset, Nat.sub_add_cancel (by omega)] at p
    rwa [E_offset]

theorem word_spec (k r x : ℕ) :
    hit (wordFlags k r) x = 1 ↔ lettersAt (k+1) (r+1) x = lettersAt (k+1) (r+1) (2*x) := by
  rw [letters_iff, wordFlags, stretch_spec]
  rcases le_or_gt k r with h|h
  · rw [min_eq_left h, Nat.sub_eq_zero_of_le h, gap, stretch_spec, hit_nil, eq_self_iff_true, and_true]
    exact merge_runs k r x h
  · rw [min_eq_right h.le, show k-r = (k-r-1)+1 by omega, gap_spec, stretch_spec,
      E_offset, hit_nil, eq_self_iff_true, and_true, show k-r-1+(r+1) = k by omega,
      ← Function.iterate_add_apply, show k-r-1+1+(r+1) = k+1 by omega,
      Function.iterate_succ_apply' step k, run_succ (r+1)]
    rfl

theorem shape_lengths (k r : ℕ) :
    (baseMask k r).length = k+1+(r+1) ∧ (wordFlags k r).length = k+1+(r+1) := by
  simp only [baseMask, threeGaps, wordFlags, length_stretch, length_gap, List.length_nil]
  omega

theorem shape_mass (k r : ℕ) :
    mass (baseMask k r) = J (min (k+1) (r+1)) ^ 2 *
      J (max (k+1) (r+1) - min (k+1) (r+1)) ∧
    mass (wordFlags k r) = J ((k+1)-(r+1)) := by
  simp only [baseMask, threeGaps, wordFlags, stretch_mass, gap_mass, mass_nil,
    show min (k+1) (r+1) = min k r + 1 by omega,
    show max (k+1) (r+1) = max k r + 1 by omega, Nat.add_sub_add_right]
  constructor <;> ring

#print axioms length_gap
#print axioms length_stretch
#print axioms gap_mass
#print axioms stretch_mass
#print axioms mass_nil
#print axioms gap_spec
#print axioms stretch_spec
#print axioms E_offset
#print axioms three_spec
#print axioms base_spec
#print axioms merge_runs
#print axioms word_spec
#print axioms shape_lengths
#print axioms shape_mass
end LagLaw

/-! Exact finite counts, with a disjoint correction for genuine odd returns.
The counted objects are the original real observations and lists of moves. -/
namespace LagLaw
open TopLag Doubling Finset
open scoped Classical

def Matches (s : ℝ) (t d x : ℕ) : Prop := obs s t d x = obs s t d (2*x)
def Kept (t d x : ℕ) : Prop := lettersAt t d x = lettersAt t d (2*x)
def Lost (s : ℝ) (t d x : ℕ) : Prop := Matches s t d x ∧ ¬ Kept t d x

def Extra (t d x : ℕ) : Prop :=
  E (t-1) x ∧ ¬ E (d-1) x ∧ step^[t] (step^[d-1] x) = step^[d-1] x

noncomputable def mark (p : Prop) : ℕ := if p then 1 else 0

noncomputable def sample (n a b : ℕ) (p : ℕ → Prop) : ℕ :=
  ∑ i ∈ range n, mark (p (a + b*i))

noncomputable def block (t d a b : ℕ) := sample (2^(t+d)) a b
noncomputable def excess (t d a b : ℕ) := block t d a b (Extra t d)

theorem extra_succ (k r x : ℕ) :
    Extra (k+1) (r+1) x ↔ E k x ∧ ¬ E r x ∧ step^[k+1] (step^[r] x) = step^[r] x := by
  simp [Extra]

theorem separate {s : ℝ} (hs : 0 < s) (k r x : ℕ) (hx : 0 < x) :
    Matches s (k+1) (r+1) x ↔ Base k r x ∨ Extra (k+1) (r+1) x := by
  rw [Matches, obs_iff hs k r x hx, Base, extra_succ]
  constructor
  · rintro ⟨hk, h | h⟩
    · exact Or.inl ⟨hk,h⟩
    · by_cases hr : E r x
      · refine Or.inl ⟨hk,hr,?_⟩
        rw [E, Function.iterate_add_apply, h]
        exact hr
      · exact Or.inr ⟨hk,hr,h⟩
  · rintro (⟨hk,h⟩|⟨hk,_,h⟩)
    · exact ⟨hk,Or.inl h⟩
    · exact ⟨hk,Or.inr h⟩

theorem mark_split {s : ℝ} (hs : 0 < s) (k r x : ℕ) (hx : 0 < x) :
    mark (Matches s (k+1) (r+1) x) =
      mark (Base k r x) + mark (Extra (k+1) (r+1) x) := by
  by_cases h : Base k r x
  · have hn : ¬ Extra (k+1) (r+1) x := fun he => ((extra_succ k r x).mp he).2.1 h.2.1
    simp [mark, separate hs k r x hx,h,hn]
  · simp [mark, separate hs k r x hx,h]

theorem sample_mask (n a b : ℕ) (hb : b%2 = 1) (p : ℕ → Prop) (l : List Bool)
    (hl : l.length = n) (eq : ∀ x, hit l x = 1 ↔ p x) :
    sample (2^n) a b p = mass l := by
  subst n
  unfold sample mass
  rw [← progression_count _ l a b hb le_rfl]
  apply sum_congr rfl
  intro i _
  have h := hit_bound l (a+b*i)
  rw [mark, ← eq]
  split <;> omega

theorem base_count (k r a b : ℕ) (hb : b%2 = 1) :
    block (k+1) (r+1) a b (Base k r) = HC (k+1) (r+1) :=
  (sample_mask _ _ _ hb _ _ (shape_lengths k r).1 (base_spec k r)).trans (shape_mass k r).1

theorem kept_count (t d a b : ℕ) (ht : 0 < t) (hd : 0 < d) (hb : b%2 = 1) :
    block t d a b (Kept t d) = WC t d := by
  obtain _|k := t
  · omega
  obtain _|r := d
  · omega
  exact (sample_mask _ _ _ hb (Kept (k+1) (r+1)) _ (shape_lengths k r).2
    (word_spec k r)).trans (shape_mass k r).2

theorem matches_count {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    block t d a b (Matches s t d) = HC t d + excess t d a b := by
  obtain _|k := t
  · omega
  obtain _|r := d
  · omega
  rw [← base_count k r a b hb]
  unfold excess block sample
  rw [← sum_add_distrib]
  exact sum_congr rfl fun i _ => mark_split hs k r _ (by omega)

theorem conservation {s : ℝ} (hs : 0 < s) (t d n a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) :
    sample n a b (Lost s t d) + sample n a b (Kept t d) = sample n a b (Matches s t d) := by
  obtain _|k := t
  · omega
  obtain _|r := d
  · omega
  unfold sample
  rw [← sum_add_distrib]
  apply sum_congr rfl
  intro i _
  by_cases h : Kept (k+1) (r+1) (a+b*i)
  · have hm : Matches s (k+1) (r+1) (a+b*i) := word_to_obs hs k r _ (by omega) h
    simp [mark, Lost, h, hm]
  · simp [mark, Lost, h]

/-- Arbitrary complete blocks, with no assumption about cycles. -/
theorem exact_block {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    block t d a b (Matches s t d) = HC t d + excess t d a b ∧
    block t d a b (Kept t d) = WC t d ∧
    block t d a b (Lost s t d) + WC t d = HC t d + excess t d a b := by
  have hm := matches_count hs t d a b ht hd ha hb
  have hw := kept_count t d a b ht hd hb
  refine ⟨hm, hw, ?_⟩
  rw [← hw, ← hm]
  exact conservation hs t d _ a b ht hd ha

theorem no_excess (t d a b : ℕ) (h : ∀ i : ℕ, i < 2^(t+d) → ¬ Extra t d (a+b*i)) :
    excess t d a b = 0 := by
  unfold excess block sample
  apply sum_eq_zero
  intro i hi
  exact if_neg (h i (mem_range.mp hi))

#print axioms extra_succ
#print axioms separate
#print axioms mark_split
#print axioms sample_mask
#print axioms base_count
#print axioms kept_count
#print axioms matches_count
#print axioms conservation
#print axioms exact_block
#print axioms no_excess
end LagLaw

/-! A first-block bound on all additional matches. Grouping the forced even
step with each odd step improves the uniform coefficient estimate. -/
namespace LagLaw
open TopLag Finset

/-- A single step can reduce its input by a factor of at most two. -/
theorem iterate_lower (r x : ℕ) : x ≤ 2^r * step^[r] x := by
  induction r generalizing x with
  | zero => simp
  | succ r ih =>
    rw [Function.iterate_succ_apply, pow_succ', mul_assoc]
    have hs := split_step x
    exact le_trans (show x ≤ 2 * step x by omega) (Nat.mul_le_mul_left 2 (ih (step x)))

theorem paired_affine (t x : ℕ) :
    ∃ a b d : ℕ, d * step^[t] x = a * x + b ∧ 2*a ≤ 3*2^t ∧
      b < 2^t ∧ (b = 0 → a = 1 ∧ d = 2^t) := by
  induction t using Nat.twoStepInduction generalizing x with
  | zero => exact ⟨1,0,1,by simp⟩
  | one =>
    rcases split_step x with he|ho
    · exact ⟨1,0,2, by simpa using he.2, by decide, by decide, by decide⟩
    · exact ⟨3,1,1, by simpa using ho.2.1, by decide, by decide, by decide⟩
  | more t ih ih' =>
    rw [Function.iterate_succ_apply]
    rcases split_step x with he|ho
    · obtain ⟨a,b,d,h,ha,hb,hz⟩ := ih' (step x)
      rw [pow_succ]
      refine ⟨a,2*b,2*d,?_,by omega,by omega,?_⟩
      · rw [mul_assoc,h,mul_add,mul_left_comm 2 a,he.2]
      · intro e
        exact ⟨(hz (by omega)).1, by rw [(hz (by omega)).2, mul_comm]⟩
    · rw [Function.iterate_succ_apply]
      obtain ⟨a,b,d,h,ha,hb,hz⟩ := ih (step (step x))
      have hp : 2*step (step x) = 3*x+1 := by
        unfold bit at ho
        rw [ho.2.1,step,if_pos (by omega)]
        omega
      rw [pow_succ,pow_succ]
      refine ⟨3*a,2*b+a,2*d,?_,by omega,by omega,?_⟩
      · rw [mul_assoc,h,mul_add,mul_left_comm 2 a,hp]
        ring
      · intro e
        have := (hz (by omega)).1
        omega

theorem sharp_return (t x : ℕ) (ht : 0 < t) (hx : 0 < x) (h : step^[t] x = x) :
    x < 2^t := by
  obtain ⟨a,b,d,eq,_,hb,hz⟩ := paired_affine t x
  rw [h] at eq
  by_cases e : b = 0
  · obtain ⟨ha,hd⟩ := hz e
    rw [ha, hd, e, add_zero] at eq
    have hp : 1 < (2:ℕ)^t := one_lt_pow₀ (by decide) ht.ne'
    exact ((Nat.mul_lt_mul_of_pos_right hp hx).ne eq.symm).elim
  · have had : a < d := by
      by_contra! he
      have hle := Nat.mul_le_mul_right x he
      omega
    have hle := Nat.mul_le_mul_right x had
    rw [Nat.succ_mul] at hle
    omega

theorem extra_bound (t d x : ℕ) (ht : 0<t) (hd : 0<d) (hx : 0<x) (h : Extra t d x) :
    x < 2^(t+d-1) := by
  have hu := sharp_return t _ ht (iter_pos _ hx) h.2.2
  rw [show t+d-1 = (d-1)+t by omega, pow_add]
  exact (iterate_lower _ x).trans_lt (Nat.mul_lt_mul_of_pos_left hu (by positivity))

theorem second_half_zero (t d a b : ℕ) (ht : 0<t) (hd : 0<d) (ha : 2^(t+d-1) ≤ a) :
    excess t d a b = 0 := by
  apply no_excess
  intro i _ h
  have hp : 0 < 2^(t+d-1) := by positivity
  have := extra_bound t d _ ht hd (by omega) h
  omega

theorem first_zero_iff (t d : ℕ) (ht : 0<t) (hd : 0<d) :
    excess t d 1 1 = 0 ↔ ∀ x : ℕ, 0 < x → ¬ Extra t d x := by
  constructor
  · intro he x hx h
    have hb := extra_bound t d x ht hd hx h
    have hlt := Nat.pow_le_pow_right (n := 2) (by decide) (show t+d-1 ≤ t+d by omega)
    unfold excess block sample at he
    have hg := (Finset.sum_eq_zero_iff_of_nonneg (fun _ _ => Nat.zero_le _)).mp he
    have hn := hg (x-1) (mem_range.mpr (by omega))
    rw [one_mul, show 1+(x-1) = x by omega, mark, if_pos h] at hn
    omega
  · intro he
    exact no_excess t d 1 1 (fun i _ => he _ (by omega))

#print axioms iterate_lower
#print axioms paired_affine
#print axioms sharp_return
#print axioms extra_bound
#print axioms second_half_zero
#print axioms first_zero_iff
end LagLaw

namespace LagLaw
open TopLag Doubling

theorem diagonal_zero (t a b : ℕ) : excess t t a b = 0 := by
  exact no_excess t t a b fun _ _ h => h.2.1 h.1

theorem thirteen_zero (d a b : ℕ) (ha : 0 < a) : excess 13 d a b = 0 := by
  apply no_excess
  intro i _ h
  exact no_return_13 (iter_pos (d-1) (show 0 < a+b*i by omega)) h.2.2

theorem late_block {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 2^(t+d-1) < a) (hb : b%2 = 1) :
    block t d a b (Matches s t d) = HC t d ∧
    block t d a b (Lost s t d) = HC t d - WC t d := by
  have h := exact_block hs t d a b ht hd (lt_of_le_of_lt (Nat.zero_le _) ha) hb
  rw [second_half_zero t d a b ht hd ha.le] at h
  omega

theorem WC_le_HC (t d : ℕ) (ht : 0 < t) (hd : 0 < d) : WC t d ≤ HC t d := by
  let a := 2^(t+d-1) + 1
  have ha : 2^(t+d-1) < a := by unfold a; omega
  have h := exact_block (s := 1) (by norm_num) t d a 1 ht hd (lt_of_le_of_lt (Nat.zero_le _) ha) (by decide)
  rw [second_half_zero t d a 1 ht hd ha.le] at h
  omega

#print axioms diagonal_zero
#print axioms thirteen_zero
#print axioms late_block
#print axioms WC_le_HC
end LagLaw

/-!
At depth three, an extra match is a certificate of a nontrivial cycle.
Conversely, every nontrivial cycle produces one at its return lag.
This establishes an equivalence only, without assuming cycle exclusion.
-/
namespace LagLaw
open TopLag

/-- Two odd states separated by three steps undergo a strict decrease
unless the first one is 1 and the second is also 1. -/
theorem odd_three_drop (u y : ℕ) (hu : u % 2 = 1) (hy : y % 2 = 1)
    (he : step^[3] u = y) (h : 1 < y) : y < u := by
  change step (step (step u)) = y at he
  unfold step at he
  split_ifs at he <;> omega

/-- Doubling twice realizes any chosen state as the input at time two. -/
theorem extra_from_odd (t y : ℕ) (ht : 3 ≤ t) (hy : y % 2 = 1)
    (hr : step^[t] y = y) (he : step^[t-3] y % 2 = 0) : Extra t 3 (4*y) := by
  have h : step^[2] (4*y) = y := by
    rw [show 4*y = 2*(2*y) by omega, Doubling.delay 1, Doubling.delay 0]
    rfl
  change step^[t-1] (4*y) % 2 = 0 ∧ ¬ step^[2] (4*y) % 2 = 0 ∧
      step^[t] (step^[2] (4*y)) = step^[2] (4*y)
  rw [show t-1 = t-3+2 by omega, Function.iterate_add_apply, h]
  exact ⟨he, by omega, hr⟩

/-- With no extra match, every periodic odd state larger than one would have
a strictly larger odd predecessor three steps earlier. The paired affine return
bound makes such an ascent impossible. -/
theorem no_extra_iff (t : ℕ) (ht : 3 ≤ t) :
    (∀ x : ℕ, 0 < x → ¬ Extra t 3 x) ↔
    (∀ y : ℕ, 0 < y → y % 2 = 1 → step^[t] y = y → y = 1) := by
  constructor
  · intro h
    have aux (n y : ℕ) (hn : 2^t < y+n) (hy : 0 < y)
        (hodd : y % 2 = 1) (hr : step^[t] y = y) : y = 1 := by
      induction n generalizing y with
      | zero =>
        have := sharp_return t y (by omega) hy hr
        omega
      | succ n ih =>
        by_contra hne
        have hprev : step^[t-3] y % 2 = 1 := by
          by_contra hnodd
          exact h _ (show 0 < 4*y by omega) (extra_from_odd t y ht hodd hr (by omega))
        have hthree : step^[3] (step^[t-3] y) = y := by
          rw [← Function.iterate_add_apply, show 3+(t-3) = t by omega, hr]
        have hmore := odd_three_drop _ y hprev hodd hthree (by omega)
        have hret : step^[t] (step^[t-3] y) = step^[t-3] y := by
          rw [← Function.iterate_add_apply, add_comm, Function.iterate_add_apply, hr]
        have := ih _ (by omega) (by omega) hprev hret
        omega
    exact fun y hy ho hr => aux (2^t) y (by omega) hy ho hr
  · intro h x hx he
    change step^[t-1] x % 2 = 0 ∧ ¬ step^[2] x % 2 = 0 ∧
      step^[t] (step^[2] x) = step^[2] x at he
    obtain ⟨hk, ho, hr⟩ := he
    have h1 := h _ (iter_pos 2 hx) (by omega) hr
    rw [show t-1 = t-3+2 by omega, Function.iterate_add_apply, h1] at hk
    rw [h1] at hr
    have h3 : step^[t-3] 1 = 1 := by
      calc
        step^[t-3] 1 = step^[t-3] (step^[3] 1) := by rfl
        _ = 1 := by rw [← Function.iterate_add_apply, Nat.sub_add_cancel ht, hr]
    rw [h3] at hk
    omega

/-- The three terminal states stay in the same cycle. -/
theorem terminal_forward (n y : ℕ) (h : y = 1 ∨ y = 2 ∨ y = 4) :
    step^[n] y = 1 ∨ step^[n] y = 2 ∨ step^[n] y = 4 := by
  induction n with
  | zero => exact h
  | succ n ih =>
    rw [Function.iterate_succ_apply']
    rcases ih with h'|h'|h' <;> rw [h'] <;> decide

theorem no_extra_iff_terminal (t : ℕ) (ht : 3 ≤ t) :
    (∀ x : ℕ, 0 < x → ¬ Extra t 3 x) ↔
    (∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) := by
  rw [no_extra_iff t ht]
  constructor
  · intro h y
    induction y using Nat.strong_induction_on with
    | h y ih =>
      intro hy hr
      by_cases he : y % 2 = 0
      · have hsmall : step y < y := by rw [step, if_pos he]; omega
        have hs : step^[t] (step y) = step y := by
          rw [Function.Commute.iterate_self step t, hr]
        have hterm := terminal_forward (t-1) _ (ih _ hsmall (step_pos hy) hs)
        rwa [← Function.iterate_succ_apply, show (t-1).succ = t by omega, hr] at hterm
      · exact Or.inl (h y hy (by omega) hr)
  · intro h y hy ho hr
    have := h y hy hr
    omega

theorem global_cycle_iff :
    (∀ t : ℕ, 3 ≤ t → ∀ x : ℕ, 0 < x → ¬ Extra t 3 x) ↔
    (∀ t : ℕ, 0 < t → ∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) := by
  constructor
  · intro h t ht y hy hr
    by_cases h3 : 3 ≤ t
    · exact (no_extra_iff_terminal t h3).mp (h t h3) y hy hr
    · exact (small_no_return t y ht (by omega) hy hr).elim
  · intro h t ht
    exact (no_extra_iff_terminal t ht).mpr (h t (by omega))

#print axioms odd_three_drop
#print axioms extra_from_odd
#print axioms no_extra_iff
#print axioms terminal_forward
#print axioms no_extra_iff_terminal
#print axioms global_cycle_iff
end LagLaw

/-!
Block counts on a tail imply a conditional density for all prefixes.
The initial segment may be arbitrary, and no divisibility of a prefix
length by the block length is required.
-/
namespace LagLaw
open Filter Finset
open scoped Topology

/-- After subtracting the predicted linear term, the residual repeats
on the tail. A fixed bound covers the initial segment as well. -/
theorem block_residual (f : ℕ → ℕ) (N H B : ℕ) (hN : 0 < N)
    (hf : ∀ a : ℕ, B < a → (∑ i ∈ range N, f (a+i)) = H)
    (n : ℕ) :
    |((∑ i ∈ range n, f i : ℕ) : ℝ) - n * ((H : ℝ) / N)| ≤
      ((∑ i ∈ range (B+N), f i : ℕ) : ℝ) + ((B+N : ℕ) : ℝ) * ((H : ℝ) / N) := by
  induction n using Nat.strong_induction_on with
  | h n ih =>
    by_cases h : n ≤ B + N
    · have a : ((∑ i ∈ range n, f i : ℕ) : ℝ) ≤
          ((∑ i ∈ range (B+N), f i : ℕ) : ℝ) := by
        exact_mod_cast (sum_le_sum_of_subset_of_nonneg (range_mono h)
          (fun i _ _ => Nat.zero_le (f i)))
      have b : (n : ℝ) ≤ ((B+N : ℕ) : ℝ) := by exact_mod_cast h
      refine (abs_sub _ _).trans ?_
      rw [abs_of_nonneg (by positivity), abs_of_nonneg (by positivity)]
      exact add_le_add a (mul_le_mul_of_nonneg_right b (by positivity))
    · obtain ⟨m, hnm⟩ : ∃ m, n = m + N := ⟨n - N, by omega⟩
      subst n
      rw [sum_range_add, hf m (by omega), Nat.cast_add, Nat.cast_add]
      have hh : (N : ℝ) * ((H : ℝ) / N) = H :=
        mul_div_cancel₀ _ (by positivity)
      rw [add_mul, hh, add_sub_add_right_eq_sub]
      exact ih m (by omega)

/-- Prefix average of any nonnegative integer observable with a fixed
count in every sufficiently late block. -/
theorem block_limit (f : ℕ → ℕ) (N H B : ℕ) (hN : 0 < N)
    (hf : ∀ a : ℕ, B < a → (∑ i ∈ range N, f (a+i)) = H) :
    Tendsto (fun n : ℕ => ((∑ i ∈ range n, f i : ℕ) : ℝ) / n)
      atTop (𝓝 ((H : ℝ) / N)) := by
  let C : ℝ := ((∑ i ∈ range (B+N), f i : ℕ) : ℝ) + ((B+N : ℕ) : ℝ) * ((H : ℝ) / N)
  have hC : Tendsto (fun n : ℕ => C / n) atTop (𝓝 0) :=
    tendsto_const_nhds.div_atTop tendsto_natCast_atTop_atTop
  rw [tendsto_iff_norm_sub_tendsto_zero]
  refine squeeze_zero' (Eventually.of_forall fun _ => norm_nonneg _) ?_ hC
  filter_upwards [eventually_gt_atTop (0 : ℕ)] with n hn
  have hn' : (0:ℝ) < n := by exact_mod_cast hn
  have hv := div_le_div_of_nonneg_right (block_residual f N H B hN hf n) hn'.le
  have e (u v : ℝ) : u / n - v = (u - n * v) / n := by
    rw [sub_div, mul_div_cancel_left₀ _ hn'.ne']
  rw [Real.norm_eq_abs, e, abs_div, abs_of_pos hn']
  exact hv

/-- The ratio of two prefix counts tends to the ratio of their eventual
block counts when the denominator contributes a positive number per block. -/
theorem ratio_limit (f g : ℕ → ℕ) (N H W B : ℕ) (hN : 0 < N) (hH : 0 < H)
    (hf : ∀ a : ℕ, B < a → (∑ i ∈ range N, f (a+i)) = H)
    (hg : ∀ a : ℕ, B < a → (∑ i ∈ range N, g (a+i)) = W) :
    Tendsto (fun n : ℕ => ((∑ i ∈ range n, g i : ℕ) : ℝ) /
      ((∑ i ∈ range n, f i : ℕ) : ℝ)) atTop (𝓝 ((W : ℝ) / H)) := by
  have h := (block_limit g N W B hN hg).div (block_limit f N H B hN hf) (by positivity)
  have hn : (N : ℝ) ≠ 0 := by positivity
  rw [div_div_div_cancel_right₀ hn] at h
  refine h.congr' ?_
  filter_upwards [eventually_gt_atTop (0 : ℕ)] with n hp
  exact div_div_div_cancel_right₀ (show (n : ℝ) ≠ 0 by positivity) _ _

#print axioms block_residual
#print axioms block_limit
#print axioms ratio_limit
end LagLaw

/-! The conditional fraction of changed words among the matches.
The limit is for arbitrary prefixes of positive odd-stride progressions. -/
namespace LagLaw
open TopLag Doubling Finset Filter
open scoped Classical Topology

theorem first_cap_count (t d a b : ℕ) (ht : 0 < t) (hb : b%2 = 1) :
    block t d a b (E (t-1)) = J t * 2^d := by
  obtain _|k := t
  · omega
  let l := gap (k+1) []
  have hlen : l.length = k+1 := by simp [l,length_gap]
  have he : ∀ x, hit l x = 1 ↔ E (k+1-1) x := by
    intro x
    simp [l,gap_spec,hit_nil]
  have hm : mass l = J (k+1) := by simp [l,gap_mass,mass_nil]
  have h : tally (k+1+d) l = J (k+1) * 2^d := by
    induction d with
    | zero => simpa [mass, hlen] using hm
    | succ d ih =>
      rw [← add_assoc, tally_double _ l (by omega), ih, pow_succ]
      ring
  unfold block sample
  rw [← h, ← progression_count _ l a b hb (by omega)]
  apply sum_congr rfl
  intro i _
  have hu := hit_bound l (a+b*i)
  rw [mark, ← he]
  split <;> omega

theorem full_cap {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    HC t d + excess t d a b ≤ J t * 2^d := by
  rw [← first_cap_count t d a b ht hb, ← matches_count hs t d a b ht hd ha hb]
  obtain _|k := t
  · omega
  obtain _|r := d
  · omega
  unfold block sample
  apply sum_le_sum
  intro i _
  by_cases hm : Matches s (k+1) (r+1) (a+b*i)
  · have h := ((obs_iff hs k r (a+b*i) (by omega)).mp hm).1
    simp [mark,hm,h]
  · simp [mark,hm]

theorem short_zero (t d a b : ℕ) (ht : 0 < t) (ht' : t ≤ 2) (ha : 0 < a) :
    excess t d a b = 0 := by
  apply no_excess
  intro i _ h
  exact small_no_return t _ ht ht' (iter_pos _ (show 0 < a+b*i by omega)) h.2.2

/-- Complete classification in a finite block. Cross multiplication compares
exact integer counts, and the denominator is strictly positive. -/
theorem block_24_25 {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    25 * block t d a b (Lost s t d) = 24 * block t d a b (Matches s t d) ↔
      ((d = 3 ∧ 3 ≤ t) ∨ (t = 3 ∧ d = 4)) ∧ excess t d a b = 0 := by
  rw [← finite_25 t d _ ht hd (fun h => short_zero t d a b ht h ha)
    (full_cap hs t d a b ht hd ha hb)]
  obtain ⟨hm,_,hl⟩ := exact_block hs t d a b ht hd ha hb
  omega

theorem matches_pos {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    0 < block t d a b (Matches s t d) := by
  rw [matches_count hs t d a b ht hd ha hb]
  exact Nat.add_pos_left (HC_pos _ _) _

noncomputable def rate (t d : ℕ) : ℝ := 1 - (WC t d : ℝ) / HC t d

theorem rate_separated (t d : ℕ) (h : d ≤ t) :
    rate t d = 1 - 1 / (J d : ℝ)^2 := by
  have hn : (J (t-d) : ℝ) ≠ 0 := by exact_mod_cast (J_pos _).ne'
  rw [rate, HC, WC, min_eq_right h, max_eq_left h, Nat.cast_mul, Nat.cast_pow,
    mul_comm ((J d : ℝ)^2), ← div_div, div_self hn]

theorem rate_overlap (t d : ℕ) (h : t ≤ d) :
    rate t d = 1 - 1 / ((J t : ℝ)^2 * J (d-t)) := by
  rw [rate, HC, WC, min_eq_left h, max_eq_right h, Nat.sub_eq_zero_of_le h,
    show J 0 = 1 by decide, Nat.cast_one, Nat.cast_mul, Nat.cast_pow]

theorem rate_24_25 (t d : ℕ) (ht : 0 < t) (hd : 0 < d) :
    rate t d = 24/25 ↔ (d = 3 ∧ 3 ≤ t) ∨ (t = 3 ∧ d = 4) := by
  have hn : (HC t d : ℝ) ≠ 0 := by exact_mod_cast (HC_pos _ _).ne'
  rw [← exactly25 t d ht hd, rate]
  have eq : (HC t d : ℝ) = 25 * WC t d ↔ HC t d = 25 * WC t d := by norm_cast
  rw [← eq, sub_eq_iff_eq_add, ← sub_eq_iff_eq_add', eq_div_iff hn]
  constructor <;> intro h <;> linarith

/-- The starting point a may lie below the bound. The full progression is sampled at
every prefix length n, including incomplete final blocks. -/
theorem universal_limit {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    Tendsto (fun n : ℕ => (sample n a b (Lost s t d) : ℝ) /
      sample n a b (Matches s t d)) atTop (𝓝 (rate t d)) := by
  have ev (j : ℕ) (hj : 2^(t+d-1) < j) : 2^(t+d-1) < a+b*j := by
    have h : j ≤ b*j := by simpa using Nat.mul_le_mul_right j (show 1 ≤ b by omega)
    omega
  have hn : (HC t d : ℝ) ≠ 0 := by exact_mod_cast (HC_pos _ _).ne'
  have hr : rate t d = ((HC t d - WC t d : ℕ) : ℝ) / HC t d := by
    rw [rate, Nat.cast_sub (WC_le_HC t d ht hd), sub_div, div_self hn]
  rw [hr]
  refine ratio_limit (fun i => mark (Matches s t d (a+b*i)))
    (fun i => mark (Lost s t d (a+b*i))) (2^(t+d)) (HC t d) (HC t d - WC t d)
    (2^(t+d-1)) (by positivity) (HC_pos _ _) ?_ ?_
  · intro j hj
    simp only [mul_add, ← add_assoc]
    exact (late_block hs t d _ b ht hd (ev j hj) hb).1
  · intro j hj
    simp only [mul_add, ← add_assoc]
    exact (late_block hs t d _ b ht hd (ev j hj) hb).2

theorem limit_24_25 {s : ℝ} (hs : 0 < s) (t d a b : ℕ)
    (ht : 0 < t) (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    Tendsto (fun n : ℕ => (sample n a b (Lost s t d) : ℝ) /
      sample n a b (Matches s t d)) atTop (𝓝 (24/25 : ℝ)) ↔
      (d = 3 ∧ 3 ≤ t) ∨ (t = 3 ∧ d = 4) := by
  rw [← rate_24_25 t d ht hd]
  have h := universal_limit hs t d a b ht hd ha hb
  exact ⟨fun e => tendsto_nhds_unique h e, fun e => e ▸ h⟩

#print axioms first_cap_count
#print axioms full_cap
#print axioms short_zero
#print axioms block_24_25
#print axioms matches_pos
#print axioms rate_separated
#print axioms rate_overlap
#print axioms rate_24_25
#print axioms universal_limit
#print axioms limit_24_25
end LagLaw

/-! At depth three, demanding the exact count in *every* full block,
including those near 1, is equivalent to excluding other positive cycles.
The limiting law and lag-13 theorem do not need that assumption. -/
namespace LagLaw
open TopLag Finset

theorem zero_at_first (t d a b : ℕ) (he : excess t d a b = 0) : ¬ Extra t d a := by
  intro hx
  let f : ℕ → ℕ := fun i => mark (Extra t d (a+b*i))
  have h : f 0 ≤ ∑ i ∈ range (2^(t+d)), f i :=
    single_le_sum (f := f) (fun _ _ => Nat.zero_le _) (mem_range.mpr (by positivity))
  change mark (Extra t d (a+b*0)) ≤ excess t d a b at h
  simp [mark, hx, he] at h

theorem all_blocks_iff {s : ℝ} (hs : 0 < s) (t : ℕ) (ht : 3 ≤ t) :
    (∀ a : ℕ, 0 < a →
      25 * block t 3 a 1 (Lost s t 3) = 24 * block t 3 a 1 (Matches s t 3)) ↔
    (∀ x : ℕ, 0 < x → ¬ Extra t 3 x) := by
  have h (a : ℕ) (ha : 0 < a) :=
    block_24_25 hs t 3 a 1 (by omega) (by decide) ha (by decide)
  constructor
  · intro g a ha
    exact zero_at_first t 3 a 1 ((h a ha).mp (g a ha)).2
  · intro g a ha
    exact (h a ha).mpr ⟨Or.inl ⟨rfl,ht⟩, no_excess _ _ _ _ fun i _ => g _ (by omega)⟩

theorem fixed_cycle_test {s : ℝ} (hs : 0 < s) (t : ℕ) (ht : 3 ≤ t) :
    (∀ a : ℕ, 0 < a →
      25 * block t 3 a 1 (Lost s t 3) = 24 * block t 3 a 1 (Matches s t 3)) ↔
    (∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) :=
  (all_blocks_iff hs t ht).trans (no_extra_iff_terminal t ht)

theorem all_blocks_iff_cycles {s : ℝ} (hs : 0 < s) :
    (∀ t : ℕ, 3 ≤ t → ∀ a : ℕ, 0 < a →
      25 * block t 3 a 1 (Lost s t 3) = 24 * block t 3 a 1 (Matches s t 3)) ↔
    (∀ t : ℕ, 0 < t → ∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) := by
  rw [← global_cycle_iff]
  exact ⟨fun h t ht => (all_blocks_iff hs t ht).mp (h t ht),
         fun h t ht => (all_blocks_iff hs t ht).mpr (h t ht)⟩

/-- Specialization independent of the cycle question at every depth. -/
theorem lag13_block {s : ℝ} (hs : 0 < s) (d a b : ℕ)
    (hd : 0 < d) (ha : 0 < a) (hb : b%2 = 1) :
    block 13 d a b (Matches s 13 d) = HC 13 d ∧
    block 13 d a b (Kept 13 d) = WC 13 d ∧
    block 13 d a b (Lost s 13 d) = HC 13 d - WC 13 d := by
  have h := exact_block hs 13 d a b (by decide) hd ha hb
  rw [thirteen_zero d a b ha] at h
  omega

theorem lag13_depth_two {s : ℝ} (hs : 0 < s) (a b : ℕ) (ha : 0 < a) (hb : b%2 = 1) :
    block 13 2 a b (Matches s 13 2) = 12285 ∧
    block 13 2 a b (Lost s 13 2) = 10920 := by
  obtain ⟨h,_,l⟩ := lag13_block hs 2 a b (by decide) ha hb
  exact ⟨h.trans (by decide), l.trans (by decide)⟩

/-- Kernel evaluation of the finite return correction on consecutive starts. -/
def probe (t d a : ℕ) : ℕ → ℕ
  | 0 => 0
  | n+1 => probe t d a n + if step^[t-1] (a+n) % 2 = 0 ∧
      step^[d-1] (a+n) % 2 ≠ 0 ∧ step^[t] (step^[d-1] (a+n)) = step^[d-1] (a+n)
      then 1 else 0

theorem probe_eq (t d a n : ℕ) : sample n a 1 (Extra t d) = probe t d a n := by
  induction n with
  | zero => simp [sample,probe]
  | succ n ih =>
    unfold sample at *
    rw [sum_range_succ, ih, probe, one_mul]
    unfold mark Extra E
    congr

set_option maxRecDepth 4096 in
theorem first_blocks {s : ℝ} (hs : 0 < s) :
    (block 3 2 1 1 (Matches s 3 2) = 10 ∧ block 3 2 1 1 (Lost s 3 2) = 9) ∧
    (block 3 2 33 1 (Matches s 3 2) = 9 ∧ block 3 2 33 1 (Lost s 3 2) = 8) ∧
    (block 3 4 1 1 (Matches s 3 4) = 27 ∧ block 3 4 1 1 (Lost s 3 4) = 26) ∧
    (block 3 4 129 1 (Matches s 3 4) = 25 ∧ block 3 4 129 1 (Lost s 3 4) = 24) := by
  have check (d a h l : ℕ) (hd : 0 < d) (ha : 0 < a)
      (hh : HC 3 d + probe 3 d a (2^(3+d)) = h) (hl : l + WC 3 d = h) :
      block 3 d a 1 (Matches s 3 d) = h ∧ block 3 d a 1 (Lost s 3 d) = l := by
    have e : excess 3 d a 1 = probe 3 d a (2^(3+d)) := probe_eq 3 d a _
    have u := exact_block hs 3 d a 1 (by decide) hd ha (by decide)
    rw [e] at u
    omega
  refine ⟨check 2 1 10 9 ?_ ?_ ?_ ?_, check 2 33 9 8 ?_ ?_ ?_ ?_,
      check 4 1 27 26 ?_ ?_ ?_ ?_, check 4 129 25 24 ?_ ?_ ?_ ?_⟩ <;> decide

#print axioms zero_at_first
#print axioms all_blocks_iff
#print axioms fixed_cycle_test
#print axioms all_blocks_iff_cycles
#print axioms lag13_block
#print axioms lag13_depth_two
#print axioms probe_eq
#print axioms first_blocks
end LagLaw

/-! It suffices to test the first full block at each lag. -/
namespace LagLaw
open TopLag

theorem first_block_cycle_test {s : ℝ} (hs : 0 < s) (t : ℕ) (ht : 3 ≤ t) :
    25 * block t 3 1 1 (Lost s t 3) = 24 * block t 3 1 1 (Matches s t 3) ↔
    (∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) := by
  rw [block_24_25 hs t 3 1 1 (by omega) (by decide) (by decide) (by decide),
    first_zero_iff t 3 (by omega) (by decide), no_extra_iff_terminal t ht]
  exact and_iff_right (Or.inl ⟨rfl, ht⟩)

/-- A count identity at depth three. The integer residual is exactly
the number of exceptional starts in this block. -/
theorem depth_three_residual {s : ℝ} (hs : 0 < s) (t a b : ℕ)
    (ht : 3 ≤ t) (ha : 0 < a) (hb : b%2 = 1) :
    25 * block t 3 a b (Lost s t 3) =
      24 * block t 3 a b (Matches s t 3) + excess t 3 a b := by
  have hm := exact_block hs t 3 a b (by omega) (by decide) ha hb
  have hw := (exactly25 t 3 (by omega) (by decide)).mpr (Or.inl ⟨rfl,ht⟩)
  omega

/-- This proves the equivalence and leaves cycle exclusion open. -/
theorem first_blocks_iff_cycles {s : ℝ} (hs : 0 < s) :
    (∀ t : ℕ, 3 ≤ t →
      25 * block t 3 1 1 (Lost s t 3) = 24 * block t 3 1 1 (Matches s t 3)) ↔
    (∀ t : ℕ, 0 < t → ∀ y : ℕ, 0 < y → step^[t] y = y → y = 1 ∨ y = 2 ∨ y = 4) := by
  rw [← all_blocks_iff_cycles hs]
  exact ⟨fun h t ht => (fixed_cycle_test hs t ht).mpr ((first_block_cycle_test hs t ht).mp (h t ht)),
    fun h t ht => h t ht 1 (by decide)⟩

/-- At depth three a strict excess above 24/25 is a cycle witness. -/
theorem strict_excess_iff {s : ℝ} (hs : 0 < s) (t : ℕ) (ht : 3 ≤ t) :
    24 * block t 3 1 1 (Matches s t 3) < 25 * block t 3 1 1 (Lost s t 3) ↔
    ∃ y : ℕ, 0 < y ∧ step^[t] y = y ∧ y ≠ 1 ∧ y ≠ 2 ∧ y ≠ 4 := by
  have h := not_congr (first_block_cycle_test hs t ht)
  push_neg at h
  rw [← h]
  have hm := exact_block hs t 3 1 1 (by omega) (by decide) (by decide) (by decide)
  have hw := (exactly25 t 3 (by omega) (by decide)).mpr (Or.inl ⟨rfl,ht⟩)
  omega

#print axioms first_block_cycle_test
#print axioms depth_three_residual
#print axioms first_blocks_iff_cycles
#print axioms strict_excess_iff
end LagLaw
