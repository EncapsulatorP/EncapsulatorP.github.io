import Mathlib.Analysis.SpecialFunctions.Pow.Asymptotics
import Mathlib.Data.Nat.Choose.Sum
import Mathlib.Tactic.Ring
import Mathlib.Tactic.LinearCombination
import Mathlib.Tactic.NormNum

set_option autoImplicit false

/-! # Sharp Newton precision for every finite iterate of the shortcut Collatz map

For general dyadic classes see `dyadic_classification`, `realize_profile` and
`last_step_profile`. The shortcut comparisons are `three_plus_degree`,
`three_minus_degree` and `five_plus_degree`. Depth r+1 encodes the assumption of positive depth.
No assumption on orbit descent or stopping times enters the proofs. -/

namespace CollatzMahler

def shortcut (x : ℤ) : ℤ :=
  if x % 2 = 0 then x / 2 else (3 * x + 1) / 2

def sign (x : ℤ) : ℤ := if x % 2 = 0 then 1 else -1

def diff (f : ℤ → ℤ) : ℕ → ℤ → ℤ
  | 0, x => f x
  | n + 1, x => diff f n (x + 1) - diff f n x

theorem sign_succ (x : ℤ) : sign (x + 1) = -sign x := by
  unfold sign
  split <;> split <;> omega

theorem diff_two (x : ℤ) :
    diff shortcut 2 x = -sign x * (2 * x + 3) := by
  simp only [diff, shortcut, sign]
  split <;> split <;> split <;> omega

theorem differences (k : ℕ) (x : ℤ) :
    diff shortcut (k + 2) x =
      -sign x * (2 * x + (k : ℤ) + 3) * (-2 : ℤ)^k := by
  induction k generalizing x with
  | zero => simpa using diff_two x
  | succ k ih =>
    change diff shortcut (k + 2) (x + 1) - diff shortcut (k + 2) x = _
    rw [ih, ih, sign_succ, Nat.cast_succ, pow_succ]
    ring

def coefficient (n : ℕ) : ℤ := diff shortcut n 0

theorem coefficient_zero : coefficient 0 = 0 := by decide
theorem coefficient_one : coefficient 1 = 2 := by decide

theorem coefficient_formula (k : ℕ) :
    coefficient (k + 2) = -((k : ℤ) + 3) * (-2 : ℤ)^k := by
  rw [coefficient, differences]
  norm_num [sign]

theorem coefficient_dvd (k : ℕ) : (2 : ℤ)^k ∣ coefficient (k + 2) := by
  rw [coefficient_formula]
  refine ⟨-((k : ℤ) + 3) * (-1 : ℤ)^k, ?_⟩
  rw [show (-2 : ℤ) = 2 * (-1) by decide, mul_pow]
  ring

theorem coefficient_magnitude (k : ℕ) :
    (coefficient (k + 2)).natAbs = (k + 3) * 2^k := by
  rw [coefficient_formula, Int.natAbs_mul, Int.natAbs_pow]
  rw [Int.natAbs_neg]
  change ((↑k : ℤ) + (↑(3 : ℕ) : ℤ)).natAbs * (-2 : ℤ).natAbs ^ k = _
  rw [← Int.natCast_add, Int.natAbs_natCast]
  norm_num

/-! Each added step contributes a layer with a shorter shift recurrence.
All orders refer to forward differences, and all iterates use the shortcut rule. -/

def orbit (r : ℕ) : ℤ → ℤ := shortcut^[r]

def layer (r : ℕ) (x : ℤ) := orbit (r+1) x - orbit r x

private theorem double_step (x t : ℤ) :
    shortcut (x + 2*t) = shortcut x + (if x % 2 = 0 then 1 else 3) * t := by
  unfold shortcut
  split <;> split <;> omega

/-- On each class modulo 2^r the iterate is affine with odd increment. -/
theorem affine_lift (r : ℕ) (x : ℤ) :
    ∃ c : ℤ, c % 2 = 1 ∧ ∀ t : ℤ,
      orbit r (x + 2^r*t) = orbit r x + c*t := by
  induction r generalizing x with
  | zero => exact ⟨1, by decide, fun t => by simp [orbit]⟩
  | succ r ih =>
    obtain ⟨c, hc, h⟩ := ih (shortcut x)
    refine ⟨c * (if x % 2 = 0 then 1 else 3), by split <;> omega, ?_⟩
    intro t
    rw [show (2:ℤ)^(r+1)*t = 2*(2^r*t) by ring]
    simp only [orbit, Function.iterate_succ_apply, double_step] at *
    rw [show (if x % 2 = 0 then (1:ℤ) else 3) * (2^r*t) =
        2^r * ((if x % 2 = 0 then (1:ℤ) else 3)*t) by ring, h, mul_assoc]

private def pair (d : ℤ) (f : ℤ → ℤ) (x : ℤ) := f (x+d) + f x

private theorem shortcut_pair (y c : ℤ) (hc : c % 2 = 1) :
    (shortcut (y + c*2) - (y + c*2)) + 2 * (shortcut (y + c) - (y + c))
      + (shortcut y - y) = 1 := by
  unfold shortcut
  split <;> split <;> split <;> omega

/-- Two inputs a half-period apart have opposite last parities. The weighted average is 1/4. -/
theorem layer_recurrence (r : ℕ) (x : ℤ) :
    layer r (x + 2^r + 2^r) + 2 * layer r (x + 2^r) + layer r x = 1 := by
  obtain ⟨c, hc, h⟩ := affine_lift r x
  have one := h 1
  simp only [mul_one] at one
  have last : ∀ z, orbit (r+1) z = shortcut (orbit r z) :=
    fun z => Function.iterate_succ_apply' shortcut r z
  simp only [layer, last, show x + 2^r + 2^r = x + 2^r*2 by ring, h 2, one]
  exact shortcut_pair _ _ hc

private theorem diff_order (f : ℤ → ℤ) (n m : ℕ) :
    diff f (n+m) = diff (diff f n) m := by
  induction m with
  | zero => rfl
  | succ m ih =>
    funext x
    rw [Nat.add_succ, diff, ih, diff]

private theorem diff_sub (f g : ℤ → ℤ) (n : ℕ) (x : ℤ) :
    diff (fun z => f z - g z) n x = diff f n x - diff g n x := by
  induction n generalizing x with
  | zero => rfl
  | succ n ih => simp only [diff, ih]; ring

private theorem diff_scale (f : ℤ → ℤ) (a : ℤ) (n : ℕ) (x : ℤ) :
    diff (fun z => a * f z) n x = a * diff f n x := by
  induction n generalizing x with
  | zero => rfl
  | succ n ih => simp only [diff, ih]; ring

private theorem diff_pair (d : ℤ) (f : ℤ → ℤ) (n : ℕ) :
    diff (pair d f) n = pair d (diff f n) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    funext x
    simp only [diff, ih, pair, show x+1+d=x+d+1 by ring]
    ring

private theorem diff_const (c : ℤ) (n : ℕ) (x : ℤ) :
    diff (fun _ => c) (n+1) x = 0 := by
  induction n generalizing x with
  | zero => simp [diff]
  | succ n ih => rw [diff, ih, ih, sub_zero]

/-- Over F₂, (E-1)^(2^r) = E^(2^r)+1. -/
private theorem mod_two (r : ℕ) (f : ℤ → ℤ) (x : ℤ) :
    (diff f (2^r) x - pair (2^r) f x) % 2 = 0 := by
  induction r generalizing f x with
  | zero =>
    simp only [pow_zero, diff, pair]
    omega
  | succ r ih =>
    have a := ih (diff f (2^r)) x
    have b := ih f (x + 2^r)
    have c := ih f x
    rw [pow_succ, mul_two, diff_order, pow_succ, mul_two]
    simp only [pair, ← add_assoc] at a b c ⊢
    omega

/-- Factor the difference of the two squared operators. Each factor sends
integer sequences to even sequences, so their product contributes a four. -/
private theorem mod_four (r : ℕ) (f : ℤ → ℤ) (x : ℤ) :
    4 ∣ diff f (2^(r+1)) x - pair (2^r) (pair (2^r) f) x := by
  let g := fun z => (diff f (2^r) z - pair (2^r) f z) / 2
  have hg : (fun z => diff f (2^r) z - pair (2^r) f z) = (fun z => 2 * g z) := by
    funext z
    dsimp [g]
    have := mod_two r f z
    omega
  have e := congrFun (congrArg (fun u => diff u (2^r)) hg) x
  simp only [diff_sub, diff_pair, diff_scale] at e
  have h₀ := congrFun hg x
  have h₁ := congrFun hg (x + 2^r)
  have he := mod_two r g x
  rw [pow_succ, mul_two, diff_order]
  unfold pair at *
  omega

private def Killed (r : ℕ) (f : ℤ → ℤ) := pair (2^r) (pair (2^r) f) = fun _ => 0
private def AllOdd (f : ℤ → ℤ) := ∀ x, f x % 2 = 1

private theorem layer_killed (r n : ℕ) : Killed r (diff (layer r) (n+1)) := by
  have h : pair (2^r) (pair (2^r) (layer r)) = fun _ => 1 := by
    funext x
    unfold pair
    have := layer_recurrence r x
    omega
  unfold Killed
  rw [← diff_pair, ← diff_pair, h]
  exact funext (diff_const _ _)

private theorem next_block (r : ℕ) (f : ℤ → ℤ) (hf : Killed r f) :
    ∃ g : ℤ → ℤ, diff f (2^(r+1)) = (fun x => 4*g x) ∧ Killed r g ∧
      (AllOdd f → AllOdd g) := by
  let g := fun x => diff f (2^(r+1)) x / 4
  unfold Killed at hf
  have he : diff f (2^(r+1)) = (fun x => 4*g x) := by
    funext x
    have h := mod_four r f x
    simp only [hf, sub_zero] at h
    dsimp [g]
    omega
  refine ⟨g, he, ?_, ?_⟩
  · have a := congrArg (fun u => diff u (2^(r+1))) hf
    dsimp only at a
    rw [diff_pair, diff_pair, he] at a
    unfold Killed
    funext x
    have b := congrFun a x
    rw [show (2:ℕ)^(r+1) = 2^r + 2^r by ring, diff_order] at b
    have z : diff (fun _ : ℤ => (0:ℤ)) (2^r) = (fun _ => 0) := by
      obtain ⟨l, hl⟩ := Nat.exists_eq_succ_of_ne_zero (show (2:ℕ)^r ≠ 0 by positivity)
      rw [hl]
      exact funext (diff_const _ _)
    simp only [z] at b
    unfold pair at *
    dsimp only at b
    omega
  · intro odd x
    let h := fun y => (f y - 1) / 2
    have eq : (fun y => f y - 1) = (fun y => 2 * h y) := by
      funext y
      have := odd y
      dsimp [h]
      omega
    have b := congrFun (congrArg (fun u => diff u (2^(r+1))) eq) x
    simp only [diff_sub, diff_scale, he] at b
    have c := mod_four r h x
    have hx := congrFun hf x
    have h₀ := congrFun eq x
    have h₁ := congrFun eq (x + 2^r)
    have h₂ := congrFun eq (x + 2^r + 2^r)
    obtain ⟨l, hl⟩ := Nat.exists_eq_succ_of_ne_zero (show (2:ℕ)^(r+1) ≠ 0 by positivity)
    rw [hl, diff_const] at b
    rw [hl] at c
    unfold pair at *
    omega

private theorem blocks (r m : ℕ) (f : ℤ → ℤ) (hf : Killed r f) :
    ∃ g : ℤ → ℤ, diff f (m * 2^(r+1)) = (fun x => 4^m*g x) ∧
      (AllOdd f → AllOdd g) := by
  induction m generalizing f with
  | zero => exact ⟨f, by simp [diff], id⟩
  | succ m ih =>
    obtain ⟨h, e, hk, ho⟩ := next_block r f hf
    obtain ⟨g, a, b⟩ := ih h hk
    refine ⟨g, ?_, b ∘ ho⟩
    funext x
    rw [Nat.succ_mul, Nat.add_comm, diff_order, e, diff_scale, a, pow_succ]
    ring

private theorem end_odd (r : ℕ) : AllOdd (diff (layer r) (2^(r+1))) := by
  intro x
  have e := mod_two (r+1) (layer r) x
  obtain ⟨a, ha, he⟩ := affine_lift (r+1) x
  obtain ⟨b, hb, h⟩ := affine_lift r x
  have step := he 1
  simp only [mul_one] at step
  unfold pair layer at e
  have step' : orbit r (x + 2^(r+1)) = orbit r x + b*2 := by
    rw [pow_succ, h]
  rw [step, step'] at e
  unfold layer
  omega

private theorem layer_tail (r m n : ℕ) (hn : m * 2^(r+1) < n) (x : ℤ) :
    (4:ℤ)^m ∣ diff (layer r) n x := by
  obtain ⟨l, hl⟩ := Nat.exists_eq_add_of_le hn
  obtain ⟨g, e, _⟩ := blocks r m _ (layer_killed r l)
  rw [show n = l+1 + m*2^(r+1) by omega, diff_order, e]
  exact dvd_mul_right _ _

private theorem layer_sharp (r m : ℕ) (x : ℤ) :
    ¬ 2 * (4:ℤ)^m ∣ diff (layer r) ((m+1) * 2^(r+1)) x := by
  have hk : Killed r (diff (layer r) (2^(r+1))) := by
    obtain ⟨l, hl⟩ := Nat.exists_eq_succ_of_ne_zero (show (2:ℕ)^(r+1) ≠ 0 by positivity)
    rw [hl]
    exact layer_killed r l
  obtain ⟨g, e, ho⟩ := blocks r m _ hk
  have h := ho (end_odd r) x
  rw [Nat.succ_mul, Nat.add_comm, diff_order, e, mul_comm 2, mul_dvd_mul_iff_left (by positivity)]
  omega

/-- Every block of 2^r orders adds two bits of guaranteed divisibility. -/
theorem iterate_tail (r m n : ℕ) (hn : m * 2^r < n) (x : ℤ) :
    (4:ℤ)^m ∣ diff (orbit r) n x := by
  induction r with
  | zero =>
    simp only [pow_zero, mul_one] at hn
    by_cases hm : m = 0
    · simp [hm]
    have h : diff (orbit 0) 1 = fun _ => 1 := by
      funext y
      simp [orbit, diff]
    obtain ⟨l, hl⟩ := Nat.exists_eq_add_of_le (show 2 ≤ n by omega)
    rw [show n = 1 + (l+1) by omega, diff_order, h, diff_const]
    exact dvd_zero _
  | succ r ih =>
    have a := layer_tail r m n hn x
    unfold layer at a
    rw [diff_sub] at a
    rw [pow_succ, ← mul_assoc] at hn
    simpa using Int.dvd_add a (ih (by omega))

/-- The order at the right endpoint has no additional factor of 2. -/
theorem iterate_sharp (r m : ℕ) (x : ℤ) :
    ¬ 2 * (4:ℤ)^m ∣ diff (orbit (r+1)) ((m+1) * 2^(r+1)) x := by
  have b := iterate_tail r (m+1) ((m+1)*2^(r+1)) (by
    rw [pow_succ, ← mul_assoc]
    have : 0 < (m+1) * 2^r := by positivity
    omega) x
  have h : 2 * (4:ℤ)^m ∣ (4:ℤ)^(m+1) := ⟨2, by ring⟩
  intro hd
  apply layer_sharp r m x
  unfold layer
  rw [diff_sub]
  exact Int.dvd_sub hd (dvd_trans h b)

/-- The order-two stride recurrence for the original values. -/
theorem stride_recurrence (r : ℕ) (x : ℤ) :
    orbit r (x+2^r+2^r) - 2*orbit r (x+2^r) + orbit r x = 0 := by
  obtain ⟨_, _, h⟩ := affine_lift r x
  have a := h 1
  simp only [mul_one] at a
  rw [show x+2^r+2^r=x+2^r*2 by ring, h, a]
  ring

/-! Finite Newton inversion and optimal uniform precision on the nonnegative
integers. A degree cap means that all binomial coordinates above it vanish. -/

def newton (c : ℕ → ℤ) (x : ℕ) : ℤ :=
  ∑ k ∈ Finset.range (x+1), (x.choose k : ℤ) * c k

def truncate (f : ℤ → ℤ) (N k : ℕ) : ℤ :=
  if k ≤ N then diff f k 0 else 0

private theorem newton_sub (c b : ℕ → ℤ) (x : ℕ) :
    newton (fun k => c k - b k) x = newton c x - newton b x := by
  simp only [newton, mul_sub, Finset.sum_sub_distrib]

private theorem newton_step (c : ℕ → ℤ) (x : ℕ) :
    newton c (x+1) = newton (fun k => c (k+1)) x + newton c x := by
  unfold newton
  rw [Finset.sum_range_succ']
  simp only [Nat.choose_succ_succ, Nat.cast_add, add_mul, Finset.sum_add_distrib,
    Nat.choose_zero_right, Nat.cast_one, one_mul, add_assoc]
  congr 1
  have h := Finset.sum_range_succ' (fun k => (x.choose k : ℤ) * c k) (x+1)
  rw [Finset.sum_range_succ (fun k => (x.choose k : ℤ) * c k) (x+1)] at h
  simp only [Nat.choose_eq_zero_of_lt (Nat.lt_succ_self _), Nat.cast_zero, zero_mul,
    add_zero, Nat.choose_zero_right, Nat.cast_one, one_mul] at h
  exact h.symm

/-- Exact change of basis at integer arguments, with any integer origin. -/
theorem newton_reconstruct (f : ℤ → ℤ) (x : ℕ) (y : ℤ) :
    newton (fun k => diff f k y) x = f (y + x) := by
  induction x generalizing y with
  | zero => simp [newton, diff]
  | succ x ih =>
    rw [newton_step]
    have h : (fun k => diff f (k+1) y) = (fun k => diff f k (y+1) - diff f k y) := rfl
    rw [h, newton_sub (fun k => diff f k (y+1)) (fun k => diff f k y), ih, ih,
      sub_add_cancel, Nat.cast_succ, show y+1+x = y+(x+1:ℤ) by ring]

private theorem newton_detects (c : ℕ → ℤ) (u : ℤ) (n : ℕ)
    (h : ∀ x ≤ n, u ∣ newton c x) : u ∣ c n := by
  induction n using Nat.strong_induction_on with
  | h n ih =>
    have h₀ : u ∣ ∑ k ∈ Finset.range n, (n.choose k : ℤ) * c k := by
      apply Finset.dvd_sum
      intro k hk
      have lt := Finset.mem_range.mp hk
      exact dvd_mul_of_dvd_right (ih k lt (fun x hx => h x (by omega))) _
    have h₁ := h n le_rfl
    rw [newton, Finset.sum_range_succ, Nat.choose_self, Nat.cast_one, one_mul] at h₁
    simpa using Int.dvd_sub h₁ h₀

private theorem newton_error (f : ℤ → ℤ) (c : ℕ → ℤ) (x : ℕ) :
    f x - newton c x = newton (fun k => diff f k 0 - c k) x := by
  rw [newton_sub (fun k => diff f k 0) c, newton_reconstruct, zero_add]

/-- At every degree N the truncation guarantees 2 * floor(N / 2^r) bits. -/
theorem precision_upper (r N x : ℕ) :
    (4:ℤ)^(N / 2^r) ∣ orbit r x - newton (truncate (orbit r) N) x := by
  rw [newton_error, newton]
  apply Finset.dvd_sum
  intro k _
  apply dvd_mul_of_dvd_right
  unfold truncate
  split
  · simp
  · rw [sub_zero]
    exact iterate_tail r _ k (lt_of_le_of_lt (Nat.div_mul_le_self N _) (by omega)) 0

/-- No refitting of the lower coordinates can buy even one more uniform bit.
A failing input already occurs no later than the next block endpoint. -/
theorem precision_optimal (r N : ℕ) (c : ℕ → ℤ) (hc : ∀ k > N, c k = 0) :
    ∃ x : ℕ, x ≤ (N / 2^(r+1) + 1) * 2^(r+1) ∧
      ¬ 2 * (4:ℤ)^(N / 2^(r+1)) ∣ orbit (r+1) x - newton c x := by
  let m := N / 2^(r+1)
  let n := (m+1)*2^(r+1)
  have hn : N < n := (Nat.div_lt_iff_lt_mul (by positivity)).mp (Nat.lt_succ_self m)
  by_contra! h
  have hd := newton_detects (fun k => diff (orbit (r+1)) k 0 - c k) (2 * 4^m) n
    (fun x hx => by rw [← newton_error]; exact h x hx)
  dsimp only at hd
  rw [hc n hn, sub_zero] at hd
  exact iterate_sharp r m 0 hd

/-- The least degree for a prescribed number b of low bits is 2^depth * ceil(b/2).
The left side allows arbitrary integer binomial coordinates. -/
theorem degree_iff (r N b : ℕ) :
    (∃ c : ℕ → ℤ, (∀ k > N, c k = 0) ∧
      ∀ x : ℕ, (2:ℤ)^b ∣ orbit (r+1) x - newton c x) ↔
      ((b+1)/2) * 2^(r+1) ≤ N := by
  rw [← Nat.le_div_iff_mul_le (by positivity)]
  let m := N / 2^(r+1)
  have he : (4:ℤ)^m = 2^(2*m) := by rw [pow_mul]; norm_num
  constructor
  · rintro ⟨c, hc, h⟩
    obtain ⟨x, _, bad⟩ := precision_optimal r N c hc
    by_contra hb
    apply bad
    change 2 * (4:ℤ)^m ∣ _
    rw [he, ← pow_succ']
    exact dvd_trans (pow_dvd_pow _ (show 2*m+1 ≤ b by omega)) (h x)
  · intro hn
    refine ⟨truncate (orbit (r+1)) N, fun k hk => by simp [truncate, Nat.not_le.mpr hk], ?_⟩
    intro x
    have hu := precision_upper (r+1) N x
    apply dvd_trans _ hu
    change (2:ℤ)^b ∣ 4^m
    rw [he]
    exact pow_dvd_pow _ (by omega)

/-- Evaluate (1+S)^d on a coefficient sequence, where S advances the order. -/
def translate (a : ℕ → ℤ) (d n : ℕ) : ℤ := newton (fun k => a (n+k)) d

private theorem translate_diff (f : ℤ → ℤ) (d n : ℕ) :
    translate (fun k => diff f k 0) d n = diff f n d := by
  unfold translate
  simp only [diff_order, newton_reconstruct, zero_add]

/-- At every n >= 1 the layer's coefficients satisfy ((1+S)^(2^r)+1)^2 a = 0. -/
theorem layer_coefficient_recurrence (r n : ℕ) :
    let a := fun k => diff (layer r) k 0
    translate a (2*2^r) (n+1) + 2 * translate a (2^r) (n+1) + a (n+1) = 0 := by
  dsimp only
  rw [translate_diff, translate_diff, Nat.cast_mul, Nat.cast_pow]
  have h := congrFun (layer_killed r n) 0
  simp only [pair, zero_add] at h
  push_cast
  rw [two_mul]
  omega

open Filter Topology

/-- The naive, unnormalised complex Dirichlet series fails even the term test. -/
theorem raw_terms_escape (s : ℂ) :
    Tendsto (fun n : ℕ => ‖(coefficient n : ℂ) / (n:ℂ)^s‖) atTop atTop := by
  have t := (tendsto_exp_mul_div_rpow_atTop s.re (Real.log 2)
    (Real.log_pos (by norm_num))).comp (tendsto_natCast_atTop_atTop (R := ℝ))
  refine tendsto_atTop_mono' atTop ?_ t
  filter_upwards [eventually_ge_atTop (3 : ℕ)] with n hn
  change Real.exp (Real.log 2 * n) / (n:ℝ)^s.re ≤ ‖(coefficient n : ℂ) / (n:ℂ)^s‖
  rw [norm_div, Complex.norm_natCast_cpow_of_pos (by omega), Complex.norm_intCast,
    ← Int.cast_abs, ← Int.cast_natAbs, mul_comm, Real.exp_nat_mul, Real.exp_log (by norm_num)]
  refine div_le_div_of_nonneg_right ?_ (Real.rpow_nonneg (by positivity) _)
  obtain ⟨k, hk⟩ := Nat.exists_eq_add_of_le (show 2 ≤ n by omega)
  rw [show n = k+2 by omega, coefficient_magnitude, Nat.cast_mul, Nat.cast_pow, pow_add]
  push_cast
  rw [mul_comm]
  have hk1 : 1 ≤ (k:ℝ) := by exact_mod_cast (show 1 ≤ k by omega)
  exact mul_le_mul_of_nonneg_right (by linarith) (by positivity)

theorem raw_not_summable (s : ℂ) :
    ¬ Summable (fun n : ℕ => (coefficient n : ℂ) / (n:ℂ)^s) := by
  intro h
  exact not_tendsto_nhds_of_tendsto_atTop (raw_terms_escape s) 0
    (by simpa using h.tendsto_atTop_zero.norm)

/-! Summing even translates removes the added layers exactly. No spectral
decomposition or asymptotic estimate of the other modes is needed here. -/

private def smooth : ℕ → (ℤ → ℤ) → (ℤ → ℤ)
  | 0, f => f
  | r+1, f => pair (2^(r+1)) (pair (2^(r+1)) (smooth r f))

private theorem smooth_pair (r : ℕ) (d : ℤ) (f : ℤ → ℤ) :
    smooth r (pair d f) = pair d (smooth r f) := by
  induction r with
  | zero => rfl
  | succ r ih =>
    rw [smooth, ih, smooth]
    have h : ∀ g, pair (2^(r+1)) (pair d g) = pair d (pair (2^(r+1)) g) := by
      intro g
      funext x
      simp only [pair, show x + 2^(r+1) + d = x+d+2^(r+1) by ring]
      ring
    rw [h, h]

private theorem isolate_first (r n : ℕ) :
    smooth r (diff (orbit (r+1)) (n+1)) = smooth r (diff shortcut (n+1)) := by
  induction r with
  | zero => rfl
  | succ r ih =>
    have he : pair (2^(r+1)) (pair (2^(r+1)) (diff (orbit (r+1+1)) (n+1))) =
        pair (2^(r+1)) (pair (2^(r+1)) (diff (orbit (r+1)) (n+1))) := by
      funext x
      have h := congrFun (layer_killed (r+1) n) x
      unfold pair layer at h
      simp only [diff_sub] at h
      unfold pair
      omega
    rw [smooth, ← smooth_pair, ← smooth_pair, he, smooth_pair, smooth_pair, ih, smooth]

private theorem first_survives (r n : ℕ) (x : ℤ) (hx : 0 ≤ x) (he : x%2=0) :
    ∃ a : ℤ, 3 ≤ a ∧ smooth r (diff shortcut (n+2)) x = -a * (-2)^n := by
  induction r generalizing x with
  | zero =>
    refine ⟨2*x+n+3, by omega, ?_⟩
    rw [smooth, differences]
    simp [sign, he]
  | succ r ih =>
    let d : ℤ := 2^(r+1)
    have hd : 0 < d := by unfold d; positivity
    have ed : d%2 = 0 := by unfold d; rw [pow_succ]; omega
    obtain ⟨a, ha, ea⟩ := ih x hx he
    obtain ⟨b, hb, eb⟩ := ih (x+d) (by omega) (by omega)
    obtain ⟨c, hc, ec⟩ := ih (x+d+d) (by omega) (by omega)
    refine ⟨c+b+b+a, by omega, ?_⟩
    unfold d at eb ec
    simp only [smooth, pair, ea, eb, ec]
    ring

private def Small (f : ℕ → ℤ → ℤ) :=
  ∀ x : ℤ, 0 ≤ x → Tendsto (fun n => (f n x : ℝ) / (-2)^n) atTop (𝓝 0)

private theorem small_pair (d : ℤ) (hd : 0 ≤ d) (f : ℕ → ℤ → ℤ) (h : Small f) :
    Small (fun n => pair d (f n)) := by
  intro x hx
  simpa only [pair, Int.cast_add, add_div, add_zero] using
    (h (x+d) (by omega)).add (h x hx)

private theorem small_smooth (r : ℕ) (f : ℕ → ℤ → ℤ) (h : Small f) :
    Small (fun n => smooth r (f n)) := by
  induction r with
  | zero => exact h
  | succ r ih =>
    exact small_pair _ (by positivity) _ (small_pair _ (by positivity) _ ih)

private theorem small_translate (f : ℤ → ℤ)
    (h : Tendsto (fun n => (diff f n 0 : ℝ) / (-2)^n) atTop (𝓝 0)) :
    Small (diff f) := by
  intro x hx
  obtain ⟨j, rfl⟩ := Int.eq_ofNat_of_zero_le hx
  induction j with
  | zero => simpa using h
  | succ j ih =>
    have hj := ih (by omega)
    have a := ((hj.comp (tendsto_add_atTop_nat 1)).mul_const (-2)).add hj
    rw [zero_mul, zero_add] at a
    refine a.congr' (Eventually.of_forall fun n => ?_)
    simp only [Function.comp_apply, diff, Int.cast_sub, Int.natCast_succ, pow_succ]
    field_simp
    ring

/-- After division by the signed geometric factor, the sequence cannot vanish
at infinity at any positive depth. -/
theorem iterate_not_small (r : ℕ) :
    ¬ Tendsto (fun n => (diff (orbit (r+1)) n 0 : ℝ) / (-2)^n) atTop (𝓝 0) := by
  intro h
  have t := small_smooth r _ (small_translate _ h) 0 le_rfl
  have bound : (0:ℝ) ≤ -3/4 := by
    refine le_of_tendsto t ?_
    filter_upwards [eventually_ge_atTop (2:ℕ)] with n hn
    obtain ⟨k, hk⟩ := Nat.exists_eq_add_of_le hn
    rw [show n=k+1+1 by omega, isolate_first]
    obtain ⟨a, ha, ea⟩ := first_survives r k 0 le_rfl rfl
    rw [ea, Int.cast_mul, Int.cast_neg, Int.cast_pow, pow_add (-2:ℝ) k 2]
    push_cast
    have heq : -(a:ℝ) * (-2)^k / ((-2)^k * (-2)^2) = -a/4 := by
      field_simp
      ring
    rw [heq]
    have : 3 ≤ (a:ℝ) := by exact_mod_cast ha
    linarith
  norm_num at bound

/-- The convergence obstruction holds for the whole family of positive iterates. -/
theorem iterate_term_test (r : ℕ) (s : ℂ) :
    ¬ Tendsto (fun n : ℕ => (diff (orbit (r+1)) n 0 : ℂ) / (n:ℂ)^s) atTop (𝓝 0) := by
  intro h
  apply iterate_not_small r
  rw [tendsto_zero_iff_norm_tendsto_zero]
  have t := (tendsto_exp_mul_div_rpow_atTop s.re (Real.log 2)
    (Real.log_pos (by norm_num))).comp (tendsto_natCast_atTop_atTop (R := ℝ))
  have a := h.norm.div_atTop t
  refine a.congr' ?_
  filter_upwards [eventually_gt_atTop (0:ℕ)] with n hn
  simp only [Function.comp_apply, norm_div, Complex.norm_intCast,
    Complex.norm_natCast_cpow_of_pos hn, norm_pow, norm_neg, Real.norm_ofNat,
    Real.norm_eq_abs]
  rw [mul_comm (Real.log 2), Real.exp_nat_mul, Real.exp_log (by norm_num)]
  have hp : 0 < (n:ℝ)^s.re := Real.rpow_pos_of_pos (by positivity) _
  field_simp

theorem iterate_raw_not_summable (r : ℕ) (s : ℂ) :
    ¬ Summable (fun n : ℕ => (diff (orbit (r+1)) n 0 : ℂ) / (n:ℂ)^s) :=
  fun h => iterate_term_test r s h.tendsto_atTop_zero


/-! ## Exact degrees for functions affine on dyadic classes

A stride law at exponent r means affinity along each class modulo 2^r.
For the classification below the depth is r+1 and the half-stride is 2^r.
We work with differences at every integer origin, even though a fit is
required only on the nonnegative integers. -/

def Stride (r : ℕ) (f : ℤ → ℤ) : Prop :=
  ∀ x : ℤ, f (x+2^r+2^r) - 2*f (x+2^r) + f x = 0

def blend (r : ℕ) (f : ℤ → ℤ) := pair (2^r) (pair (2^r) f)

def Peak (t : ℤ) (e : ℕ) (f : ℤ → ℤ) : Prop :=
  (¬ t ∣ diff f e 0) ∧ ∀ x : ℤ, t ∣ diff f (e+1) x

def Fits (f : ℤ → ℤ) (b N : ℕ) : Prop :=
  ∃ c : ℕ → ℤ, (∀ k > N, c k = 0) ∧ ∀ x : ℕ, (2:ℤ)^b ∣ f x - newton c x

def LeastDegree (f : ℤ → ℤ) (b D : ℕ) : Prop :=
  ∀ N : ℕ, Fits f b N ↔ D ≤ N

private theorem peak_tail {t : ℤ} {e : ℕ} {f : ℤ → ℤ} (p : Peak t e f)
    (n : ℕ) (hn : e < n) (x : ℤ) : t ∣ diff f n x := by
  induction n generalizing x with
  | zero => omega
  | succ n ih =>
    by_cases h : n = e
    · subst n
      exact p.2 x
    rw [diff]
    exact Int.dvd_sub (ih (by omega) _) (ih (by omega) _)

private theorem flat_mod (f : ℤ → ℤ) (t : ℤ)
    (h : ∀ x, t ∣ f (x+1) - f x) (x : ℤ) : t ∣ f x - f 0 := by
  induction x using Int.induction_on with
  | zero => simp
  | succ n ih =>
    rw [← sub_add_sub_cancel (f ((n:ℤ)+1)) (f n) (f 0)]
    exact dvd_add (h n) ih
  | pred n ih =>
    have a := h (-(n:ℤ)-1)
    rw [sub_add_cancel] at a
    convert Int.dvd_sub ih a using 1
    ring

private theorem scaled (f : ℤ → ℤ) (t : ℤ) (h : ∀ x, t ∣ f x) :
    ∃ g : ℤ → ℤ, f = fun x => t * g x := by
  choose g hg using h
  exact ⟨g, funext hg⟩

private theorem peak_flat {t : ℤ} {e : ℕ} {f : ℤ → ℤ} (p : Peak t e f) :
    ∃ g : ℤ → ℤ, diff f e = fun x => diff f e 0 + t * g x := by
  have a : ∀ x, t ∣ diff f e x - diff f e 0 :=
    flat_mod (diff f e) t (fun x => by simpa only [diff] using p.2 x)
  obtain ⟨g,hg⟩ := scaled (fun x => diff f e x - diff f e 0) t a
  refine ⟨g, ?_⟩
  funext x
  have hx : diff f e x - diff f e 0 = t * g x := congrFun hg x
  omega

private theorem peak_exists (f : ℤ → ℤ) (t : ℤ) (n : ℕ)
    (h0 : ∃ x, ¬ t ∣ f x) (hn : ∀ x, t ∣ diff f n x) :
    ∃ e < n, Peak t e f := by
  induction n with
  | zero =>
    obtain ⟨x,hx⟩ := h0
    exact (hx (hn x)).elim
  | succ n ih =>
    by_cases h : ∀ x, t ∣ diff f n x
    · obtain ⟨e,he,hp⟩ := ih h
      exact ⟨e, by omega, hp⟩
    refine ⟨n, Nat.lt_succ_self _, ?_, hn⟩
    intro hd
    apply h
    intro x
    have a := flat_mod (diff f n) t (fun y => by simpa only [diff] using hn y) x
    simpa only [sub_add_cancel] using dvd_add a hd

private theorem diff_translate (f : ℤ → ℤ) (d : ℤ) (n : ℕ) (x : ℤ) :
    diff (fun z => f (z+d)) n x = diff f n (x+d) := by
  induction n generalizing x with
  | zero => rfl
  | succ n ih => rw [diff, ih, ih, diff, show x+1+d=x+d+1 by ring]

private theorem diff_offset (g : ℤ → ℤ) (a t : ℤ) (n : ℕ) (hn : 0 < n) :
    diff (fun x => a + t * g x) n = fun x => t * diff g n x := by
  obtain ⟨i,rfl⟩ := Nat.exists_eq_succ_of_ne_zero (Nat.ne_of_gt hn)
  have he : (fun x => a + t * g x) = (fun x => a - (-t) * g x) := by
    funext x
    ring
  funext x
  rw [he, diff_sub (fun _ => a) (fun y => -t * g y), diff_const, diff_scale]
  ring

private theorem stride_diff (r : ℕ) (f : ℤ → ℤ) (hf : Stride r f) (n : ℕ) :
    Stride r (diff f n) := by
  induction n with
  | zero => exact hf
  | succ n ih =>
    intro x
    have a := ih (x+1)
    have b := ih x
    rw [show x+1+2^r=x+2^r+1 by ring,
        show x+2^r+1+2^r=x+2^r+2^r+1 by ring] at a
    simp only [diff]
    omega

private theorem stride_unscale (r : ℕ) (f g : ℤ → ℤ) (a t : ℤ) (ht : t ≠ 0)
    (hf : Stride r f) (he : f = fun x => a + t * g x) : Stride r g := by
  intro x
  have h := hf x
  rw [he] at h
  apply mul_left_cancel₀ ht
  calc
    _ = (a+t*g (x+2^r+2^r)) - 2*(a+t*g (x+2^r)) + (a+t*g x) := by ring
    _ = t * 0 := by rw [mul_zero]; exact h

private theorem blend_stride (r : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f) :
    Stride r (blend r f) := by
  intro x
  have h := hf x
  simp only [pow_succ, mul_two, ← add_assoc] at h
  unfold blend pair
  omega

private theorem half_block (r : ℕ) (g : ℤ → ℤ) (hg : Stride r g) (x : ℤ) :
    (4:ℤ) ∣ diff g (2^(r+1)) x := by
  have a := mod_four r g x
  have b := hg x
  unfold pair at a
  omega

private theorem blend_bound (r : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f) (x : ℤ) :
    (4:ℤ) ∣ diff (blend r f) (2^(r+1)) x :=
  half_block r _ (blend_stride r f hf) x

private theorem half_blocks (r m : ℕ) (g : ℤ → ℤ) (hg : Stride r g) (x : ℤ) :
    (4:ℤ)^m ∣ diff g (m * 2^(r+1)) x := by
  induction m generalizing g with
  | zero => simp
  | succ m ih =>
    obtain ⟨h,hh⟩ := scaled _ 4 (half_block r g hg)
    have hs : Stride r h := stride_unscale r _ h 0 4 (by decide)
      (stride_diff r g hg (2^(r+1))) (by simpa only [zero_add] using hh)
    rw [Nat.succ_mul, Nat.add_comm (m * 2^(r+1)) (2^(r+1)), diff_order, hh, diff_scale, pow_succ']
    exact mul_dvd_mul_left _ (ih h hs)

private theorem diff_blend (r n : ℕ) (f : ℤ → ℤ) :
    diff (blend r f) n = blend r (diff f n) := by
  unfold blend
  rw [diff_pair, diff_pair]

/-- At the last order e, the top constant of the blend is multiplied by
(-4)^m after m+1 blocks. This keeps both the sign and the odd unit. -/
theorem signed_block (r m : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f)
    (t : ℤ) (ht : t ≠ 0) (ht4 : t ∣ 4) (e : ℕ) (p : Peak t e (blend r f)) :
    ∃ g : ℤ → ℤ, diff f ((m+1)*2^(r+1)+e) =
      fun x => (4:ℤ)^m * ((-1:ℤ)^m * diff (blend r f) e 0 + t * g x) := by
  let k := diff (blend r f) e 0
  obtain ⟨w,hw⟩ := peak_flat p
  have sw : Stride r w := stride_unscale r _ w k t ht
    (stride_diff r _ (blend_stride r f hf) e) hw
  induction m with
  | zero =>
    have h : ∀ x, t ∣ diff f ((0+1)*2^(r+1)+e) x - k := by
      intro x
      rw [zero_add, one_mul, Nat.add_comm, diff_order]
      have a := dvd_trans ht4 (mod_four r (diff f e) x)
      change t ∣ diff (diff f e) (2^(r+1)) x - blend r (diff f e) x at a
      rw [← diff_blend, hw] at a
      change t ∣ diff (diff f e) (2^(r+1)) x - (k + t*w x) at a
      rw [show diff (diff f e) (2^(r+1)) x - k =
        (diff (diff f e) (2^(r+1)) x - (k + t*w x)) + t*w x by ring]
      exact dvd_add a (dvd_mul_right _ _)
    obtain ⟨g,hg⟩ := scaled (fun x => diff f ((0+1)*2^(r+1)+e) x - k) t h
    refine ⟨g, ?_⟩
    funext x
    have a : diff f ((0+1)*2^(r+1)+e) x - k = t*g x := congrFun hg x
    simp only [pow_zero, one_mul]
    dsimp [k] at a
    norm_num at a ⊢
    omega
  | succ m ih =>
    obtain ⟨g,hg⟩ := ih
    let a := (-1:ℤ)^m * k
    let n := (m+1)*2^(r+1)
    have big : ∀ x, (4:ℤ)^(m+1) ∣ diff w n x := half_blocks r (m+1) w sw
    obtain ⟨u,hu⟩ := scaled _ _ big
    have eq : blend r (diff f (n+e)) = fun x => t * (4^(m+1) * u x) := by
      rw [← diff_blend, Nat.add_comm n e, diff_order, hw,
        diff_offset w k t n (by unfold n; positivity), hu]
    obtain ⟨v,hv⟩ := scaled
      (fun x => diff g (2^(r+1)) x - blend r g x) 4 (mod_four r g)
    refine ⟨fun x => u x + v x, ?_⟩
    funext x
    have hc := congrFun eq x
    change blend r (diff f ((m+1)*2^(r+1)+e)) x = t * (4^(m+1) * u x) at hc
    rw [hg] at hc
    change blend r (fun z => (4:ℤ)^m * (a + t*g z)) x = _ at hc
    have hd : diff g (2^(r+1)) x - blend r g x = 4*v x := congrFun hv x
    rw [show (m+1+1)*2^(r+1)+e = ((m+1)*2^(r+1)+e)+2^(r+1) by ring,
      diff_order, hg, diff_scale, diff_offset g a t (2^(r+1)) (by positivity)]
    dsimp only
    rw [show diff g (2^(r+1)) x = 4*v x + blend r g x by omega]
    rw [show (-1:ℤ)^(m+1) * diff (blend r f) e 0 = -a by
      unfold a k; rw [pow_succ]; ring]
    unfold blend pair at hc ⊢
    rw [pow_succ] at hc ⊢
    linear_combination hc

private theorem lifted_peak (r m : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f)
    (t : ℤ) (ht : t ≠ 0) (ht4 : t ∣ 4) (e : ℕ) (p : Peak t e (blend r f)) :
    Peak (4^m*t) ((m+1)*2^(r+1)+e) f := by
  obtain ⟨g,hg⟩ := signed_block r m f hf t ht ht4 e p
  constructor
  · rw [hg, mul_dvd_mul_iff_left (by positivity)]
    intro h
    have a := Int.dvd_sub h (dvd_mul_right t (g 0))
    rw [add_sub_cancel_right] at a
    have b := dvd_mul_of_dvd_right a ((-1:ℤ)^m)
    rw [← mul_assoc, ← mul_pow, neg_mul_neg, one_mul, one_pow, one_mul] at b
    exact p.1 b
  · intro x
    rw [diff, hg]
    exact ⟨g (x+1)-g x, by ring⟩

theorem peak_witness (f : ℤ → ℤ) (b D N : ℕ) (p : Peak (2^b) D f)
    (hn : N < D) (c : ℕ → ℤ) (hc : ∀ k > N, c k = 0) :
    ∃ x : ℕ, x ≤ D ∧ ¬ (2:ℤ)^b ∣ f x - newton c x := by
  by_contra! h
  have hd := newton_detects (fun k => diff f k 0 - c k) (2^b) D
    (fun x hx => by rw [← newton_error]; exact h x hx)
  dsimp only at hd
  rw [hc D hn, sub_zero] at hd
  exact p.1 hd

private theorem peak_degree (f : ℤ → ℤ) (b D : ℕ) (p : Peak (2^b) D f) :
    LeastDegree f b D := by
  intro N
  constructor
  · rintro ⟨c,hc,h⟩
    by_contra! hn
    obtain ⟨x,_,bad⟩ := peak_witness f b D N p hn c hc
    exact bad (h x)
  · intro hn
    refine ⟨truncate f N, fun k hk => by simp [truncate, Nat.not_le.mpr hk], ?_⟩
    intro x
    rw [newton_error, newton]
    apply Finset.dvd_sum
    intro k _
    apply dvd_mul_of_dvd_right
    unfold truncate
    split
    · simp
    · rw [sub_zero]
      exact peak_tail p k (by omega) 0

def DegreeProfile (r : ℕ) (f : ℤ → ℤ) (u v : ℕ) : Prop :=
  ∀ m : ℕ, LeastDegree f (2*m+1) ((m+1)*2^(r+1)+u) ∧
    LeastDegree f (2*m+2) ((m+1)*2^(r+1)+v)

theorem profile_of_peaks (r : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f)
    (u v : ℕ) (hu : Peak 2 u (blend r f)) (hv : Peak 4 v (blend r f)) :
    DegreeProfile r f u v := by
  intro m
  constructor
  · apply peak_degree
    rw [pow_add, pow_mul, pow_one, show (2:ℤ)^2 = 4 by decide]
    exact lifted_peak r m f hf 2 (by decide) (by decide) u hu
  · apply peak_degree
    rw [pow_add, pow_mul, show (2:ℤ)^2 = 4 by decide]
    exact lifted_peak r m f hf 4 (by decide) (by decide) v hv

/-- Some odd stride suffices. The two offsets are computed from the blend
modulo 2 and 4, with no restriction on the other slopes or intercepts. -/
theorem dyadic_classification (r : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f)
    (ho : ∃ x : ℤ, (f (x+2^(r+1)) - f x) % 2 = 1) :
    ∃ u v : ℕ, u ≤ v ∧ v < 2^(r+1) ∧ Peak 2 u (blend r f) ∧
      Peak 4 v (blend r f) ∧ DegreeProfile r f u v := by
  obtain ⟨x,hx⟩ := ho
  have odd : ¬ (2:ℤ) ∣ blend r f x := by
    rw [pow_succ, mul_two, ← add_assoc] at hx
    unfold blend pair
    omega
  have bound := blend_bound r f hf
  obtain ⟨u,_,hu⟩ := peak_exists (blend r f) 2 (2^(r+1)) ⟨x,odd⟩
    (fun y => dvd_trans (by decide : (2:ℤ) ∣ 4) (bound y))
  obtain ⟨v,hv,pv⟩ := peak_exists (blend r f) 4 (2^(r+1))
    ⟨x,fun h => odd (dvd_trans (by decide : (2:ℤ) ∣ 4) h)⟩ bound
  refine ⟨u,v,?_,hv,hu,pv,profile_of_peaks r f hf u v hu pv⟩
  by_contra! h
  exact hu.1 (dvd_trans (by decide : (2:ℤ) ∣ 4) (peak_tail pv u h 0))

theorem degree_recurrence (r : ℕ) (f : ℤ → ℤ) (hf : Stride (r+1) f)
    (ho : ∃ x : ℤ, (f (x+2^(r+1)) - f x) % 2 = 1)
    (b D : ℕ) (hb : 0 < b) (hd : LeastDegree f b D) :
    LeastDegree f (b+2) (D+2^(r+1)) := by
  obtain ⟨u,v,_,_,_,_,p⟩ := dyadic_classification r f hf ho
  have unique : ∀ d, LeastDegree f b d → D = d := by
    intro d h
    exact le_antisymm ((hd d).mp ((h d).mpr le_rfl)) ((h D).mp ((hd D).mpr le_rfl))
  let m := (b-1)/2
  rcases (show b = 2*m+1 ∨ b = 2*m+2 by unfold m; omega) with h | h
  · rw [unique _ (h.symm ▸ (p m).1), h,
        show 2*m+1+2 = 2*(m+1)+1 by ring,
        show (m+1)*2^(r+1)+u+2^(r+1) = (m+1+1)*2^(r+1)+u by ring]
    exact (p (m+1)).1
  · rw [unique _ (h.symm ▸ (p m).2), h,
        show 2*m+2+2 = 2*(m+1)+2 by ring,
        show (m+1)*2^(r+1)+v+2^(r+1) = (m+1+1)*2^(r+1)+v by ring]
    exact (p (m+1)).2

/-! Realization.  Choose the first q values of f to be zero. The first h
stride increments set the first half of the blend. The second h increments
then correct the contribution of the middle term of the blend. -/

private def witnessSlope (h : ℤ) (H : ℤ → ℤ) (i : ℤ) : ℤ :=
  if i < h then H i else H i - 2 * H (i-h)

private def witnessFn (h : ℤ) (H : ℤ → ℤ) (x : ℤ) : ℤ :=
  (x / (h+h)) * witnessSlope h H (x % (h+h))

private theorem witness_step (h : ℤ) (H : ℤ → ℤ) (hp : 0 < h) (x : ℤ) :
    witnessFn h H (x+(h+h)) =
      witnessFn h H x + witnessSlope h H (x % (h+h)) := by
  unfold witnessFn
  rw [Int.add_ediv_of_dvd_right (dvd_refl (h+h)),
      Int.ediv_self (show h+h ≠ 0 by omega), Int.add_emod_right]
  ring

private theorem witness_init (h : ℤ) (H : ℤ → ℤ) (x : ℤ)
    (hx : 0 ≤ x) (hb : x < h+h) : witnessFn h H x = 0 := by
  unfold witnessFn
  rw [Int.ediv_eq_zero_of_lt hx hb, zero_mul]

private theorem witness_blend (h : ℤ) (H : ℤ → ℤ) (hp : 0 < h)
    (x : ℤ) (hx : 0 ≤ x) (hb : x < h+h) :
    pair h (pair h (witnessFn h H)) x = H x := by
  unfold pair
  rw [add_assoc x h h, witness_step h H hp x, Int.emod_eq_of_lt hx hb,
      witness_init h H x hx hb]
  by_cases hh : x < h
  · rw [witness_init h H (x+h) (by omega) (by omega)]
    simp [witnessSlope, hh]
  · have hl : 0 ≤ x-h := by omega
    have hu : x-h < h+h := by omega
    rw [show x+h = x-h+(h+h) by omega, witness_step h H hp (x-h),
        witness_init h H (x-h) hl hu, Int.emod_eq_of_lt hl hu]
    simp only [witnessSlope, if_neg hh, if_pos (show x-h < h by omega)]
    ring

private theorem witness_coeff (g : ℤ → ℤ) (c : ℕ → ℤ) (n : ℕ)
    (h : ∀ i : ℕ, i ≤ n → g i = newton c i) : diff g n 0 = c n := by
  have ha := newton_detects (fun k => diff g k 0 - c k) 0 n (by
    intro i hi
    simpa only [← newton_error, h i hi, sub_self] using (dvd_zero (0:ℤ)))
  simpa only [zero_dvd_iff, sub_eq_zero] using ha

private theorem witness_down (g : ℤ → ℤ) (t : ℤ) (k q : ℕ)
    (hk : k ≤ q) (hq : ∀ x, t ∣ diff g q x)
    (hz : ∀ n, k ≤ n → n < q → t ∣ diff g n 0) : ∀ x, t ∣ diff g k x := by
  induction q with
  | zero =>
    have he : k = 0 := by omega
    rw [he]
    exact hq
  | succ q ih =>
    by_cases he : k = q+1
    · rw [he]
      exact hq
    have hl : k ≤ q := by omega
    apply ih hl
    · intro x
      have ha := flat_mod (diff g q) t (fun y => by simpa only [diff] using hq y) x
      simpa only [sub_add_cancel] using dvd_add ha (hz q hl (Nat.lt_succ_self _))
    · intro n hn hb
      exact hz n hn (by omega)

/-- Every ordered pair of offsets in the allowed range is attained by
an integer function that is affine on the dyadic classes. -/
theorem realize_pair (r u v : ℕ) (hu : u ≤ v) (hv : v < 2^(r+1)) :
    ∃ f : ℤ → ℤ, Stride (r+1) f ∧ Peak 2 u (blend r f) ∧ Peak 4 v (blend r f) := by
  let c : ℕ → ℤ := fun i => if i = u then 1 else if i = v then 2 else 0
  let H : ℤ → ℤ := fun x => newton c x.toNat
  let h := (2:ℤ)^r
  let f := witnessFn h H
  have hp : 0 < h := by unfold h; positivity
  have hq : (2:ℤ)^(r+1) = h+h := by unfold h; rw [pow_succ, mul_two]
  have hs : Stride (r+1) f := by
    intro x
    unfold f
    rw [hq, witness_step h H hp (x+(h+h)), witness_step h H hp x, Int.add_emod_right]
    ring
  have first : ∀ j < 2^(r+1), diff (blend r f) j 0 = c j := by
    intro j hj
    apply witness_coeff
    intro i hi
    have hl : i < 2^(r+1) := lt_of_le_of_lt hi hj
    have hb : (i:ℤ) < h+h := by rw [← hq]; exact_mod_cast hl
    change pair h (pair h (witnessFn h H)) (i:ℤ) = newton c i
    simpa only [H, Int.toNat_natCast] using witness_blend h H hp i (by omega) hb
  refine ⟨f, hs, ⟨?_, ?_⟩, ⟨?_, ?_⟩⟩
  · rw [first u (lt_of_le_of_lt hu hv)]
    norm_num [c]
  · refine witness_down _ _ _ (2^(r+1)) (by omega) ?_ ?_
    · intro x
      exact dvd_trans (show (2:ℤ) ∣ 4 by decide) (blend_bound r f hs x)
    · intro j low high
      rw [first j high]
      have hju : j ≠ u := by omega
      simp only [c, if_neg hju]
      split <;> decide
  · rw [first v hv]
    simp only [c]
    split <;> decide
  · refine witness_down _ _ _ (2^(r+1)) (by omega) (blend_bound r f hs) ?_
    intro j low high
    rw [first j high]
    have hju : j ≠ u := by omega
    have hjv : j ≠ v := by omega
    simp [c, hju, hjv]


/-- The construction stays inside the class with at least one odd increment. -/
theorem realize_profile (r u v : ℕ) (hu : u ≤ v) (hv : v < 2^(r+1)) :
    ∃ f : ℤ → ℤ, Stride (r+1) f ∧ (∃ x : ℤ, (f (x+2^(r+1))-f x) % 2 = 1) ∧
      DegreeProfile r f u v := by
  obtain ⟨f,hf,a,b⟩ := realize_pair r u v hu hv
  refine ⟨f,hf,?_,profile_of_peaks r f hf u v a b⟩
  by_contra! h
  have even : ∀ x, (2:ℤ) ∣ blend r f x := by
    intro x
    have hx := h x
    rw [pow_succ, mul_two, ← add_assoc] at hx
    unfold blend pair
    omega
  obtain ⟨g,hg⟩ := scaled _ _ even
  apply a.1
  rw [hg, diff_scale]
  exact dvd_mul_right _ _

/-! ## The last binary step

The prefix may be any affine lift with odd increments. BranchRule records
the doubled output, so the identities also cover negative inputs exactly. -/

def OddLift (r : ℕ) (g : ℤ → ℤ) : Prop :=
  ∀ x : ℤ, ∃ d : ℤ, d % 2 = 1 ∧ ∀ t : ℤ, g (x+2^r*t) = g x + d*t

def BranchRule (U : ℤ → ℤ) (u v a c : ℤ) : Prop :=
  u % 2 = 1 ∧ v % 2 = 1 ∧ (a+c) % 2 = 1 ∧
    ∀ x : ℤ, 2 * U x = if x % 2 = 0 then u*x+a else v*x+c

private theorem binary_step (U : ℤ → ℤ) (u v a c : ℤ) (h : BranchRule U u v a c)
    (y t : ℤ) : U (y+2*t) = U y + (if y % 2 = 0 then u else v)*t := by
  have h₀ := h.2.2.2 y
  have h₁ := h.2.2.2 (y+2*t)
  rw [show (y+2*t)%2=y%2 by omega] at h₁
  apply mul_left_cancel₀ (by decide : (2:ℤ) ≠ 0)
  rw [h₁, mul_add 2 (U y), h₀]
  split <;> ring

theorem odd_lift_step (r : ℕ) (g U : ℤ → ℤ) (u v a c : ℤ)
    (hg : OddLift r g) (h : BranchRule U u v a c) :
    OddLift (r+1) (U ∘ g) := by
  intro x
  obtain ⟨d,hd,step⟩ := hg x
  refine ⟨(if g x % 2 = 0 then u else v)*d, ?_, ?_⟩
  · rw [Int.mul_emod, hd]
    split
    · rw [h.1]; decide
    · rw [h.2.1]; decide
  · intro t
    simp only [Function.comp_apply]
    rw [show (2:ℤ)^(r+1)*t=2^r*(2*t) by ring, step,
      show d*(2*t)=2*(d*t) by ring, binary_step U u v a c h, mul_assoc]

private theorem odd_iterate (r : ℕ) (U : ℤ → ℤ) (u v a c : ℤ) (h : BranchRule U u v a c) :
    OddLift r (U^[r]) := by
  induction r with
  | zero =>
    intro x
    exact ⟨1,by decide,fun t => by simp⟩
  | succ r ih =>
    rw [show U^[r+1] = U ∘ U^[r] from funext (fun z => Function.iterate_succ_apply' U r z)]
    exact odd_lift_step r _ U u v a c ih h

private theorem lift_stride (r : ℕ) (g : ℤ → ℤ) (hg : OddLift r g) : Stride r g := by
  intro x
  obtain ⟨d,_,step⟩ := hg x
  have a := step 1
  simp only [mul_one] at a
  rw [show x+2^r+2^r=x+2^r*2 by ring, step 2, a]
  ring

private theorem lift_odd (r : ℕ) (g : ℤ → ℤ) (hg : OddLift r g) (x : ℤ) :
    diff g (2^r) x % 2 = 1 := by
  obtain ⟨d,hd,step⟩ := hg x
  have a := step 1
  simp only [mul_one] at a
  have h := mod_two r g x
  unfold pair at h
  omega

theorem last_blend (r : ℕ) (g U : ℤ → ℤ) (u v a c : ℤ)
    (hg : OddLift r g) (h : BranchRule U u v a c) (x : ℤ) :
    blend r (U ∘ g) x = a+c+(u+v)*g (x+2^r) := by
  obtain ⟨d,hd,step⟩ := hg x
  have s := step 1
  simp only [mul_one] at s
  unfold blend pair
  simp only [Function.comp_apply]
  rw [show x+2^r+2^r=x+2^r*2 by ring, step 2, s]
  apply mul_left_cancel₀ (by decide : (2:ℤ) ≠ 0)
  rw [mul_add 2, mul_add 2, mul_add 2 (U (g x + d)), h.2.2.2, h.2.2.2, h.2.2.2]
  by_cases even : g x % 2 = 0
  · rw [if_pos (show (g x+d*2)%2=0 by omega), if_neg (show (g x+d)%2≠0 by omega),
        if_pos even]
    ring
  · rw [if_neg (show (g x+d*2)%2≠0 by omega), if_pos (show (g x+d)%2=0 by omega),
        if_neg even]
    ring

private theorem initial_peak (t k s : ℤ) (g f : ℤ → ℤ)
    (hk : ¬ t ∣ k) (hs : t ∣ s) (h : ∀ x, f x = k+s*g x) :
    Peak t 0 f := by
  constructor
  · rw [diff, h]
    intro bad
    exact hk (by simpa only [add_sub_cancel_right] using
      Int.dvd_sub bad (dvd_mul_of_dvd_left hs (g 0)))
  · intro x
    rw [diff, diff, diff, h, h, show k+s*g (x+1)-(k+s*g x)=s*(g (x+1)-g x) by ring]
    exact dvd_mul_of_dvd_left hs _

theorem last_step_profile (r : ℕ) (g U : ℤ → ℤ) (u v a c : ℤ)
    (hg : OddLift r g) (h : BranchRule U u v a c) :
    DegreeProfile r (U ∘ g) 0 (if (u+v)%4=0 then 0 else 2^r) := by
  have hf := lift_stride (r+1) _ (odd_lift_step r g U u v a c hg h)
  have he := last_blend r g U u v a c hg h
  have hu := h.1
  have hv := h.2.1
  have ha := h.2.2.1
  apply profile_of_peaks r _ hf
  · exact initial_peak 2 (a+c) (u+v) (fun x => g (x+2^r)) _ (by omega) (by omega) he
  split
  · exact initial_peak 4 (a+c) (u+v) (fun x => g (x+2^r)) _ (by omega) (by omega) he
  next hn =>
    have hb : ∀ n : ℕ, 0 < n → ∀ x : ℤ, diff (blend r (U ∘ g)) n x =
        (u+v) * diff g n (x+2^r) := by
      intro n hn' x
      rw [funext he, diff_offset (fun z => g (z+2^r)) (a+c) (u+v) n hn']
      exact congrArg (fun z : ℤ => (u+v)*z) (diff_translate g (2^r) n x)
    constructor
    · rw [hb _ (by positivity)]
      have ho := lift_odd r g hg (0+2^r)
      have hd : (u+v)%4 = 2 := by omega
      intro bad
      have hh := Int.emod_eq_zero_of_dvd bad
      rw [Int.mul_emod, hd] at hh
      omega
    · intro x
      rw [hb _ (by positivity), diff]
      have h₀ := lift_odd r g hg (x+2^r)
      have h₁ := lift_odd r g hg (x+2^r+1)
      exact mul_dvd_mul (show (2:ℤ) ∣ u+v by omega)
        (show (2:ℤ) ∣ diff g (2^r) (x+2^r+1) - diff g (2^r) (x+2^r) by omega)

def shortcutWith (v c x : ℤ) : ℤ := if x % 2 = 0 then x / 2 else (v*x+c)/2

private theorem iter_profile (r : ℕ) (v c : ℤ)
    (h : BranchRule (shortcutWith v c) 1 v 0 c) :
    DegreeProfile r ((shortcutWith v c)^[r+1]) 0 (if (1+v)%4=0 then 0 else 2^r) := by
  let U := shortcutWith v c
  change DegreeProfile r (U^[r+1]) _ _
  rw [show U^[r+1] = U ∘ U^[r] from funext (fun z => Function.iterate_succ_apply' U r z)]
  exact last_step_profile r _ U 1 v 0 c (odd_iterate r U 1 v 0 c h) h

private theorem plus_minus_degree (r b : ℕ) (f : ℤ → ℤ) (p : DegreeProfile r f 0 0)
    (hb : 0 < b) : LeastDegree f b (((b+1)/2)*2^(r+1)) := by
  let m := (b-1)/2
  rw [show (b+1)/2 = m+1 by unfold m; omega]
  rcases (show b = 2*m+1 ∨ b = 2*m+2 by unfold m; omega) with h | h
  · rw [h]
    simpa only [Nat.add_zero] using (p m).1
  · rw [h]
    simpa only [Nat.add_zero] using (p m).2

theorem three_plus_degree (r b : ℕ) (hb : 0 < b) :
    LeastDegree ((shortcutWith 3 1)^[r+1]) b (((b+1)/2)*2^(r+1)) := by
  refine plus_minus_degree r b _ ?_ hb
  have h : BranchRule (shortcutWith 3 1) 1 3 0 1 := by
    refine ⟨by decide, by decide, by decide, ?_⟩
    intro x
    unfold shortcutWith
    split <;> omega
  simpa only [show ((1:ℤ)+3)%4=0 by decide, if_true] using iter_profile r 3 1 h

theorem three_minus_degree (r b : ℕ) (hb : 0 < b) :
    LeastDegree ((shortcutWith 3 (-1))^[r+1]) b (((b+1)/2)*2^(r+1)) := by
  refine plus_minus_degree r b _ ?_ hb
  have h : BranchRule (shortcutWith 3 (-1)) 1 3 0 (-1) := by
    refine ⟨by decide, by decide, by decide, ?_⟩
    intro x
    unfold shortcutWith
    split <;> omega
  simpa only [show ((1:ℤ)+3)%4=0 by decide, if_true] using iter_profile r 3 (-1) h

theorem five_plus_degree (r b : ℕ) (hb : 0 < b) :
    LeastDegree ((shortcutWith 5 1)^[r+1]) b ((b+1)*2^r) := by
  have h : BranchRule (shortcutWith 5 1) 1 5 0 1 := by
    refine ⟨by decide, by decide, by decide, ?_⟩
    intro x
    unfold shortcutWith
    split <;> omega
  have p : DegreeProfile r ((shortcutWith 5 1)^[r+1]) 0 (2^r) := by
    simpa only [if_neg (show ¬ ((1:ℤ)+5)%4=0 by decide)] using iter_profile r 5 1 h
  let m := (b-1)/2
  rcases (show b = 2*m+1 ∨ b = 2*m+2 by unfold m; omega) with he | he
  · rw [he, show (2*m+1+1)*2^r = (m+1)*2^(r+1)+0 by ring]
    exact (p m).1
  · rw [he, show (2*m+2+1)*2^r = (m+1)*2^(r+1)+2^r by ring]
    exact (p m).2

#print axioms sign_succ
#print axioms diff_two
#print axioms differences
#print axioms coefficient_zero
#print axioms coefficient_one
#print axioms coefficient_formula
#print axioms coefficient_dvd
#print axioms coefficient_magnitude
#print axioms affine_lift
#print axioms layer_recurrence
#print axioms iterate_tail
#print axioms iterate_sharp
#print axioms stride_recurrence
#print axioms newton_reconstruct
#print axioms precision_upper
#print axioms precision_optimal
#print axioms degree_iff
#print axioms layer_coefficient_recurrence
#print axioms raw_terms_escape
#print axioms raw_not_summable
#print axioms iterate_not_small
#print axioms iterate_term_test
#print axioms iterate_raw_not_summable

#print axioms signed_block
#print axioms peak_witness
#print axioms profile_of_peaks
#print axioms dyadic_classification
#print axioms degree_recurrence
#print axioms realize_pair
#print axioms realize_profile
#print axioms odd_lift_step
#print axioms last_blend
#print axioms last_step_profile
#print axioms three_plus_degree
#print axioms three_minus_degree
#print axioms five_plus_degree

end CollatzMahler
