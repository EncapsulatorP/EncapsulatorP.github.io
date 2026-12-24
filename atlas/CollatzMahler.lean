import Mathlib.Analysis.SpecialFunctions.Pow.Asymptotics
import Mathlib.Data.Nat.Choose.Sum
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum

set_option autoImplicit false

/-! # Sharp Newton precision for every finite iterate of the shortcut Collatz map

The main results are `iterate_tail`, `iterate_sharp`, `degree_iff` and
`iterate_term_test`. Depth r+1 encodes the assumption of positive depth.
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

end CollatzMahler
