import Mathlib.Analysis.SpecialFunctions.Trigonometric.Basic
import Mathlib.Data.Real.Cardinality
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum
import Mathlib.NumberTheory.LSeries.RiemannZeta
import Mathlib.Tactic.Positivity
import Mathlib.NumberTheory.ZetaValues
import Mathlib.Data.Nat.Totient
import Mathlib.NumberTheory.ArithmeticFunction
import Mathlib.Tactic.FieldSimp
import Mathlib.LinearAlgebra.Finsupp.LinearCombination
import Mathlib.Analysis.SpecialFunctions.Trigonometric.Inverse
import Mathlib.Topology.ContinuousMap.Weierstrass

/-!
# Prime polarity, the Shanks–Wrench approximants and Khinchin's constant

Lean 4.19.0 and Mathlib v4.19.0. Each mathematical input is explicit.

* Phase.PrimeLaw is the classical pointwise law for prime cosine averages.
* AlgebraBridge.NoPiLogRelation and AlgebraBridge.ExponentialLift are
  the two transcendence hypotheses. The accompanying note deduces them
  from the complex Schanuel statement externally.
* Truncation.K is defined by its Shanks–Wrench series.
* Phase.foldAngle is arccos(cos t) / π, equal to 2 dist(t/(2π), ℤ).
* Polarity.pi_tendsto_zero takes two empirical CDF convergence hypotheses.

Main statements are Phase.khinchin_atMostOne, Phase.khinchin_joint,
Phase.folded_orders, Phase.khinchin_orders, Phase.anti_orders,
Phase.blind_orders, Phase.harmonic_depth and Phase.shadow_breaks.
-/

/- 01  Breakers -/
section
/-!
# Exact phase identities and rational-affine orbits

This module separates the finite, algebraic and topological assertions from any
equidistribution theorem. The cosine coordinate is used before taking averages.
For an irrational index a, a rational-affine orbit through a is the set of
irrational targets sharing a rational-affine relation with a.
-/
namespace Breakers

noncomputable section

/-- A single cosine mode, with n an integer observation. -/
def wave (n : ℕ) (a : ℝ) : ℝ := Real.cos (2 * Real.pi * (n : ℝ) * a)

theorem wave_zero (n : ℕ) : wave n 0 = 1 := by simp [wave]

/-- Doubling is deterministic even when a single correlation vanishes. -/
theorem wave_double (n : ℕ) (a : ℝ) :
    wave n (2 * a) = 2 * (wave n a)^2 - 1 := by
  unfold wave
  rw [← Real.cos_two_mul]
  congr 1
  ring

/-- A half-turn reverses every odd observation. -/
theorem half_shift {n : ℕ} (hn : Odd n) (a : ℝ) :
    wave n (a + 1/2) = -wave n a := by
  rcases hn with ⟨k, rfl⟩
  unfold wave
  have eq : 2 * Real.pi * (↑(2*k+1 : ℕ) : ℝ) * (a + 1/2) =
      2 * Real.pi * (↑(2*k+1 : ℕ) : ℝ) * a + (k : ℝ) * (2 * Real.pi) + Real.pi := by
    push_cast
    ring
  rw [eq, Real.cos_add_pi, Real.cos_add_nat_mul_two_pi]

theorem half_turn {n : ℕ} (hn : Odd n) : wave n (1/2) = -1 := by
  simpa [wave_zero] using half_shift hn 0

theorem quarter_turn {n : ℕ} (hn : Odd n) : wave n (1/4) = 0 := by
  have h := wave_double n (1/4)
  rw [show (2:ℝ)*(1/4) = 1/2 by norm_num, half_turn hn] at h
  have sq : (wave n (1/4))^2 = 0 := by linarith
  exact sq_eq_zero_iff.mp sq

/-- At a quarter-turn the first harmonic vanishes but the second is extremal. -/
theorem quarter_blind_spot {p : ℕ} (hp : Nat.Prime p) (h2 : p ≠ 2) :
    wave p (1/4) = 0 ∧ wave p (2*(1/4)) = -1 := by
  have h := hp.odd_of_ne_two h2
  exact ⟨quarter_turn h, by rw [wave_double, quarter_turn h]; norm_num⟩

/-- Both coordinates obey an exact circle equation despite that blind spot. -/
theorem quarter_circle {n : ℕ} (hn : Odd n) (a : ℝ) :
    (wave n a)^2 + (wave n (a + 1/4))^2 = 1 := by
  have h := wave_double n (a+1/4)
  rw [show (2:ℝ)*(a+1/4) = 2*a+1/2 by ring, half_shift hn, wave_double] at h
  linarith

/-- Reversal remains exact after averaging any finite set of odd observations. -/
theorem odd_mean_half_shift (s : Finset ℕ) (hs : ∀ n ∈ s, Odd n) (a : ℝ) :
    (∑ n ∈ s, wave n (a+1/2)) / (s.card : ℝ) =
      -((∑ n ∈ s, wave n a) / (s.card : ℝ)) := by
  have h : (∑ n ∈ s, wave n (a+1/2)) = ∑ n ∈ s, -wave n a :=
    Finset.sum_congr rfl (fun n hn => half_shift (hs n hn) a)
  rw [h, Finset.sum_neg_distrib, neg_div]

/-- Rational-affine orbit. Restricting the multiplier to be nonzero matters. -/
def orbit (a : ℝ) : Set ℝ :=
  {x | ∃ r s : ℚ, s ≠ 0 ∧ x = (r : ℝ) + (s : ℝ)*a}

theorem orbit_self (a : ℝ) : a ∈ orbit a :=
  ⟨0,1,one_ne_zero,by simp⟩

theorem orbit_countable (a : ℝ) : (orbit a).Countable := by
  apply Set.Countable.mono _ (Set.countable_range
    (fun z : ℚ × ℚ => (z.1 : ℝ) + (z.2 : ℝ)*a))
  rintro x ⟨r,s,_,rfl⟩
  exact ⟨(r,s),rfl⟩

theorem orbit_dense (a : ℝ) : Dense (orbit a) := by
  apply dense_iff_exists_between.mpr
  intro l u h
  obtain ⟨q,hq,hq'⟩ := exists_rat_btwn (sub_lt_sub_right h a)
  exact ⟨(q : ℝ) + a, ⟨q,1,one_ne_zero,by simp⟩, by linarith, by linarith⟩

/-- The explicit predicate says exactly that x has no rational representation. -/
theorem orbit_irrational {a x : ℝ} (ha : ∀ q : ℚ, a ≠ (q : ℝ))
    (hx : x ∈ orbit a) : ∀ t : ℚ, x ≠ (t : ℝ) := by
  obtain ⟨r,s,hs,he⟩ := hx
  intro t ht
  apply ha ((t-r)/s)
  rw [Rat.cast_div, Rat.cast_sub, eq_div_iff (Rat.cast_ne_zero.mpr hs)]
  rw [← ht, he]
  ring

/-- Orbits with a point in common are related by an invertible affine map. -/
theorem orbit_overlap {a b x : ℝ} (ha : x ∈ orbit a) (hb : x ∈ orbit b) :
    a ∈ orbit b := by
  obtain ⟨r,s,hs,he⟩ := ha
  obtain ⟨u,v,hv,hf⟩ := hb
  refine ⟨(u-r)/s,v/s,div_ne_zero hv hs,?_⟩
  push_cast
  rw [div_mul_eq_mul_div, ← add_div, eq_div_iff (Rat.cast_ne_zero.mpr hs), mul_comm a]
  linarith

/-- Rational-affine separation of the coefficients allows at most one orbit hit. -/
theorem orbit_unique {ι : Type*} (A : ι → ℝ)
    (h : ∀ i j, i ≠ j → A i ∉ orbit (A j)) (x : ℝ) :
    Set.Subsingleton {i | x ∈ orbit (A i)} := by
  intro i hi j hj
  by_contra hij
  exact h i j hij (orbit_overlap hi hj)

/-- Every nonempty open interval contains an irrational target outside all
orbits from any countable collection, even without separation. -/
theorem avoiding_dense {ι : Type*} [Countable ι] (A : ι → ℝ) :
    Dense {x : ℝ | (∀ q : ℚ, x ≠ (q : ℝ)) ∧ ∀ i, x ∉ orbit (A i)} := by
  let bad : Set ℝ := Set.range (fun q : ℚ => (q : ℝ)) ∪ ⋃ i, orbit (A i)
  have hc : bad.Countable :=
    (Set.countable_range _).union (Set.countable_iUnion (fun i => orbit_countable (A i)))
  apply dense_iff_exists_between.mpr
  intro l u h
  have hn : ¬Set.Ioo l u ⊆ bad := by
    intro hs
    have hle := Cardinal.mk_le_aleph0_iff.mpr (hc.mono hs).to_subtype
    rw [Cardinal.mk_Ioo_real h] at hle
    exact (not_le.mpr Cardinal.aleph0_lt_continuum) hle
  obtain ⟨x,hx,hb⟩ := Set.not_subset.mp hn
  refine ⟨x,⟨?_,?_⟩,hx⟩
  · exact fun q hq => hb (Or.inl ⟨q,hq.symm⟩)
  · exact fun i hi => hb (Or.inr (Set.mem_iUnion.mpr ⟨i,hi⟩))

end
end Breakers
end

/- 02  Truncation -/
section
/-!
# Khinchin's Shanks–Wrench approximations

The index `m` in `A m` counts the number of retained terms. The index
`j` in `term j` starts at zero, so the zeta argument is `2 * (j + 1)`.
`K` uses the even-zeta series as its definition. Its identification with
the almost-sure geometric mean of continued-fraction digits is external.
See Bailey–Borwein–Crandall, equation (1).
-/

open Filter Finset
namespace Truncation

/-- The odd alternating harmonic sum H'_(2j+1). -/
noncomputable def h (j : ℕ) : ℝ :=
  ∑ k ∈ range (2 * j + 1), (-1 : ℝ)^k / (k + 1 : ℝ)

theorem h_bound (j : ℕ) : 1 / ((2:ℝ)*j+1) ≤ h j ∧ h j ≤ 1 := by
  induction j with
  | zero => norm_num [h]
  | succ j ih =>
    have he : h (j+1) =
        h j - 1 / ((2:ℝ)*j+2) + 1 / ((2:ℝ)*j+3) := by
      unfold h
      rw [show 2*(j+1)+1 = (2*j+1)+1+1 by omega, sum_range_succ, sum_range_succ]
      rw [pow_succ, pow_add, pow_mul]
      norm_num
      ring
    rw [he, Nat.cast_succ]
    have h₁ := one_div_le_one_div_of_le (by positivity : (0:ℝ) < 2*j+1)
      (by linarith : (2:ℝ)*j+1 ≤ 2*j+2)
    have h₂ := one_div_le_one_div_of_le (by positivity : (0:ℝ) < 2*j+2)
      (by linarith : (2:ℝ)*j+2 ≤ 2*j+3)
    rw [show (2:ℝ)*(j+1)+1 = 2*j+3 by ring]
    constructor <;> linarith [ih.1, ih.2]

theorem h_pos (j : ℕ) : 0 < h j := lt_of_lt_of_le (by positivity) (h_bound j).1

/-- The real tail of the even zeta series after removing 1. -/
noncomputable def tail (j : ℕ) : ℝ :=
  ∑' n : ℕ, 1 / (n + 2 : ℝ) ^ (2 * (j+1))

theorem tail_summable (j : ℕ) :
    Summable (fun n : ℕ => 1 / (n + 2 : ℝ) ^ (2 * (j+1))) := by
  simpa only [Nat.cast_add, Nat.cast_ofNat] using
    (summable_nat_add_iff 2).mpr
      (Real.summable_one_div_nat_pow.mpr (by omega : 1 < 2*(j+1)))

theorem tail_pos (j : ℕ) : 0 < tail j :=
  (tail_summable j).tsum_pos (fun n => by positivity) 0 (by norm_num)

theorem tail_eq_zeta (j : ℕ) :
    tail j = (riemannZeta ((2*(j+1) : ℕ) : ℂ)).re - 1 := by
  let k := 2 * (j + 1)
  have hk : 1 < k := by unfold k; omega
  have hZ : riemannZeta (k:ℂ) = ((∑' n : ℕ, 1 / (n:ℝ)^k : ℝ) : ℂ) := by
    rw [zeta_nat_eq_tsum_of_gt_one hk, Complex.ofReal_tsum]
    simp
  rw [hZ, Complex.ofReal_re]
  have hz := Real.summable_one_div_nat_pow.mpr hk
  rw [hz.tsum_eq_zero_add, ((summable_nat_add_iff 1).mpr hz).tsum_eq_zero_add]
  simp only [Nat.cast_zero, Nat.cast_one, Nat.cast_add, zero_add, one_pow,
    zero_pow (by omega : k ≠ 0), div_zero, div_one, add_sub_cancel_left]
  simp [tail, k, add_assoc, one_add_one_eq_two]

theorem tail_le (j : ℕ) : tail j ≤ (1/4:ℝ)^j * tail 0 := by
  unfold tail
  rw [← tsum_mul_left]
  refine (tail_summable j).tsum_le_tsum (fun n => ?_)
    ((tail_summable 0).mul_left _)
  change 1 / (n+2:ℝ)^(2*(j+1)) ≤ (1/4:ℝ)^j * (1 / (n+2:ℝ)^2)
  have hb : (4:ℝ) ≤ (n+2:ℝ)^2 := by nlinarith [show (0:ℝ) ≤ n by positivity]
  rw [Nat.mul_add, Nat.mul_one, pow_add, pow_mul, div_pow, one_pow,
      div_mul_div_comm, one_mul]
  exact one_div_le_one_div_of_le (by positivity)
    (mul_le_mul_of_nonneg_right (pow_le_pow_left₀ (by norm_num) hb _) (by positivity))

/-- Summand in the series for log K. -/
noncomputable def term (j : ℕ) : ℝ :=
  (h j / (j + 1 : ℝ)) * tail j / Real.log 2

theorem term_pos (j : ℕ) : 0 < term j := by
  unfold term
  exact div_pos (mul_pos (div_pos (h_pos j) (by positivity)) (tail_pos j))
    (Real.log_pos (by norm_num))

theorem term_le (j : ℕ) : term j ≤ (1/4:ℝ)^j * (tail 0 / Real.log 2) := by
  have ha : h j / (j + 1 : ℝ) ≤ 1 := by
    rw [div_le_iff₀ (by positivity)]
    linarith [(h_bound j).2, show (0:ℝ) ≤ j by positivity]
  unfold term
  rw [← mul_div_assoc]
  exact div_le_div_of_nonneg_right
    ((mul_le_of_le_one_left (tail_pos j).le ha).trans (tail_le j))
    (Real.log_pos (by norm_num : (1:ℝ) < 2)).le

theorem summable_term : Summable term :=
  Summable.of_nonneg_of_le (fun j => (term_pos j).le) term_le
    ((summable_geometric_of_lt_one (by norm_num : (0:ℝ) ≤ 1/4) (by norm_num)).mul_right _)

noncomputable def A (m : ℕ) : ℝ := Real.exp (∑ j ∈ range m, term j)
noncomputable def K : ℝ := Real.exp (∑' j, term j)

theorem A_strictMono : StrictMono A := by
  apply strictMono_nat_of_lt_succ
  intro m
  unfold A
  rw [Real.exp_lt_exp, sum_range_succ]
  exact lt_add_of_pos_right _ (term_pos m)

theorem tendsto_A : Tendsto A atTop (nhds K) :=
  (Real.continuous_exp.tendsto _).comp summable_term.hasSum.tendsto_sum_nat

theorem gap_pos (m : ℕ) : 0 < K - A m := by
  rw [sub_pos]
  refine (A_strictMono (Nat.lt_succ_self m)).trans_le ?_
  unfold A K
  exact Real.exp_le_exp.mpr
    (summable_term.sum_le_tsum _ (fun j _ => (term_pos j).le))

theorem gap_tendsto : Tendsto (fun m => K - A m) atTop (nhds 0) := by
  simpa using (tendsto_const_nhds (x := K)).sub tendsto_A

end Truncation
end

/- 03  AlgebraBridge -/
section
/-!
# Finite nonresonance of the positive Shanks–Wrench family

The arithmetic input is a polynomial description of even zeta values.
The two transcendence inputs are stated explicitly, as hypotheses.
No distributional conclusion is assumed here.
-/

open Truncation Polynomial Finset
open scoped Polynomial
namespace AlgebraBridge

/-- A consequence of algebraic independence of π and log 2. -/
def NoPiLogRelation : Prop :=
  ∀ (p : ℚ[X]) (q : ℚ),
    aeval (Real.pi ^ 2) p = (q : ℝ) * Real.log 2 ^ 2 → p = 0

/-- An exponential lifting rule for rational polynomials in π² divided by log 2.
    By complex Schanuel, apply the bound on each finite input list
    consisting of iπ, log 2 and the indicated values of f. Their exponentials
    are -1, 2 and exp(f j). The input field is contained in the field generated
    by i, π, log 2 and the exp(f j), so π, log 2 and the latter exponentials must
    be algebraically independent. Only a weaker linear conclusion is used. -/
def ExponentialLift : Prop :=
  ∀ f : ℕ → ℝ,
    (∀ n, ∃ p : ℚ[X], f n * Real.log 2 = aeval (Real.pi ^ 2) p) →
    (∀ (c : ℕ →₀ ℚ) (r : ℚ), Finsupp.linearCombination ℚ f c =
      (r : ℝ) * Real.log 2 → c = 0) →
    ∀ (c : ℕ →₀ ℚ) (r : ℚ), Finsupp.linearCombination ℚ
      (fun n => Real.exp (f n)) c = (r : ℝ) → c = 0

/-- The real form of Euler's evaluation at 2(j+1). -/
def EulerValues (a : ℕ → ℚ) : Prop :=
  ∀ j, tail j = (a j : ℝ) * (Real.pi^2)^(j+1) - 1

def weight (j : ℕ) : ℚ :=
  (∑ k ∈ range (2*j+1), (-1 : ℚ)^k / (k+1 : ℚ)) / (j+1 : ℚ)

theorem cast_weight (j : ℕ) :
    (weight j : ℝ) = h j / (j+1 : ℝ) := by
  unfold weight h
  push_cast
  rfl

theorem weight_ne_zero (j : ℕ) : weight j ≠ 0 := by
  apply (Rat.cast_ne_zero (α := ℝ)).mp
  rw [cast_weight]
  exact ne_of_gt (div_pos (h_pos j) (by positivity))

theorem euler_nonzero {a : ℕ → ℚ} (he : EulerValues a) (j : ℕ) : a j ≠ 0 := by
  intro hz
  have h₁ := tail_pos j
  rw [he j, hz] at h₁
  norm_num at h₁

noncomputable def poly (a : ℕ → ℚ) (n : ℕ) : ℚ[X] :=
  ∑ j ∈ range (n+1), C (weight j) * (C (a j) * X^(j+1) - 1)

noncomputable def exponent (n : ℕ) : ℝ := ∑ j ∈ range (n+1), term j

theorem poly_eval {a : ℕ → ℚ} (he : EulerValues a) (n : ℕ) :
    exponent n * Real.log 2 = aeval (Real.pi ^ 2) (poly a n) := by
  unfold poly exponent
  rw [sum_mul, map_sum]
  refine sum_congr rfl fun j _ => ?_
  unfold term
  rw [div_mul_cancel₀ _ (ne_of_gt (Real.log_pos (by norm_num : (1:ℝ)<2))), he j]
  simp [cast_weight]

theorem coeff_above (a : ℕ → ℚ) {n j : ℕ} (hn : n < j) :
    (poly a n).coeff (j+1) = 0 := by
  rw [poly, finset_sum_coeff]
  refine sum_eq_zero fun k hk => ?_
  have hk' : j ≠ k := by rw [mem_range] at hk; omega
  simp [coeff_C_mul, coeff_X_pow, coeff_one, hk']

theorem coeff_diag (a : ℕ → ℚ) (n : ℕ) :
    (poly a n).coeff (n+1) = weight n * a n := by
  rw [poly, finset_sum_coeff, sum_eq_single_of_mem n (mem_range.mpr (Nat.lt_succ_self n))]
  · simp [coeff_C_mul, coeff_X_pow, coeff_one]
  · intro k _ hk
    have hk' : n ≠ k := by omega
    simp [coeff_C_mul, coeff_X_pow, coeff_one, hk']

theorem poly_independent {a : ℕ → ℚ} (he : EulerValues a) :
    LinearIndependent ℚ (poly a) := by
  rw [linearIndependent_iff]
  intro c hc
  by_contra hne
  have hs := Finsupp.support_nonempty_iff.mpr hne
  let j := c.support.max' hs
  have hj : j ∈ c.support := c.support.max'_mem hs
  have hz := congrArg (fun p : ℚ[X] => p.coeff (j+1)) hc
  dsimp only at hz
  rw [Finsupp.linearCombination_apply, Finsupp.sum, finset_sum_coeff,
    sum_eq_single_of_mem j hj] at hz
  · rw [coeff_smul, coeff_diag, smul_eq_mul, coeff_zero] at hz
    exact mul_ne_zero (Finsupp.mem_support_iff.mp hj)
      (mul_ne_zero (weight_ne_zero j) (euler_nonzero he j)) hz
  · intro k hk hkj
    have hlt : k < j := lt_of_le_of_ne (c.support.le_max' k hk) hkj
    rw [coeff_smul, coeff_above a hlt, smul_zero]

theorem exponent_independent {a : ℕ → ℚ} (he : EulerValues a)
    (hp : NoPiLogRelation) (c : ℕ →₀ ℚ) (r : ℚ)
    (hc : Finsupp.linearCombination ℚ exponent c = (r : ℝ) * Real.log 2) :
    c = 0 := by
  apply linearIndependent_iff.mp (poly_independent he)
  apply hp _ r
  rw [pow_two (Real.log 2), ← mul_assoc, ← hc, Finsupp.linearCombination_apply,
    Finsupp.linearCombination_apply, Finsupp.sum, Finsupp.sum, map_sum, sum_mul]
  refine sum_congr rfl fun n _ => ?_
  rw [map_smul, ← poly_eval he, smul_mul_assoc]

theorem nonresonance_of_euler {a : ℕ → ℚ} (he : EulerValues a)
    (hp : NoPiLogRelation) (hl : ExponentialLift) :
    ∀ (c : ℕ →₀ ℚ) (r : ℚ),
      Finsupp.linearCombination ℚ (fun n => A (n+1)) c = (r : ℝ) → c = 0 :=
  hl exponent (fun n => ⟨poly a n, poly_eval he n⟩) (exponent_independent he hp)

def euler (j : ℕ) : ℚ :=
  (-1 : ℚ) ^ ((j+1)+1) * (2 : ℚ) ^ (2*(j+1) - 1) * _root_.bernoulli (2*(j+1)) /
    (Nat.factorial (2*(j+1)) : ℚ)

theorem euler_values : EulerValues euler := by
  intro j
  have hk : 1 < 2*(j+1) := by omega
  have hz := Real.summable_one_div_nat_pow.mpr hk
  have hs := (hasSum_zeta_nat (Nat.succ_ne_zero j)).tsum_eq
  rw [hz.tsum_eq_zero_add, ((summable_nat_add_iff 1).mpr hz).tsum_eq_zero_add] at hs
  simp only [Nat.cast_zero, Nat.cast_one, Nat.cast_add, zero_add, one_pow,
    zero_pow (by omega : 2*(j+1) ≠ 0), div_zero, div_one, add_assoc,
    one_add_one_eq_two] at hs
  unfold tail euler
  push_cast
  rw [← pow_mul]
  simp only [Nat.succ_eq_add_one] at hs
  linear_combination hs

theorem nonresonance (hp : NoPiLogRelation) (hl : ExponentialLift) :
    ∀ (c : ℕ →₀ ℚ) (r : ℚ),
      Finsupp.linearCombination ℚ (fun n => A (n+1)) c = (r : ℝ) → c = 0 :=
  nonresonance_of_euler euler_values hp hl

end AlgebraBridge
end

/- 04  PrimeLaw -/
section
/-! Actual prime cosine averages. The pointwise prime exponential-sum law is
an explicit theorem input. We prove the punctured limits including the rational
case, without any independence or transcendence hypothesis. -/
open Filter Topology
noncomputable section
namespace Phase

def primes (X : ℕ) := (Finset.range (X + 1)).filter Nat.Prime
def C (X : ℕ) (x : ℝ) : ℝ :=
  (∑ p ∈ primes X, Breakers.wave p x) / ((primes X).card : ℝ)

def Irr (x : ℝ) : Prop := ∀ r : ℚ, x ≠ (r : ℝ)

/-- The real part of the prime Fourier law (Cuny–Eisner–Farkas, (10),
specialized to P(n)=n, with the Ramanujan sum evaluated). -/
structure PrimeLaw (g : ℝ → ℝ) : Prop where
  mean : ∀ x, Tendsto (fun X => C X x) atTop (𝓝 (g x))
  irr : ∀ x, Irr x → g x = 0
  rat : ∀ r : ℚ, g (r : ℝ) =
    (ArithmeticFunction.moebius r.den : ℝ) / (r.den.totient : ℝ)

theorem totient_square (n : ℕ) :
    n ≤ n.totient ^ 2 ∨ (2 ∣ n ∧ n ≤ 2 * n.totient ^ 2) := by
  induction n using Nat.recOnPosPrimePosCoprime with
  | h0 => simp
  | h1 => simp
  | hp p k hp hk =>
    cases k with
    | zero => omega
    | succ k =>
      rw [Nat.totient_prime_pow_succ hp, pow_succ p k, mul_pow]
      have hk' : 1 ≤ p^k := Nat.one_le_iff_ne_zero.mpr (pow_ne_zero k hp.ne_zero)
      have hs : p^k ≤ (p^k)^2 := by nlinarith
      by_cases h : p = 2
      · subst p
        right
        refine ⟨dvd_mul_left _ _, ?_⟩
        norm_num
        nlinarith
      · have h3 := hp.two_le
        have h' : p ≤ (p-1)^2 := by
          have h4 : 2 ≤ p-1 := by omega
          have h5 : p = p-1+1 := by omega
          nlinarith
        exact Or.inl (Nat.mul_le_mul hs h')
  | h a b _ _ cp ha hb =>
    rw [Nat.totient_mul cp, mul_pow]
    rcases ha with ha|⟨ha,ha'⟩ <;> rcases hb with hb|⟨hb,hb'⟩
    · exact Or.inl (Nat.mul_le_mul ha hb)
    · right
      refine ⟨dvd_mul_of_dvd_right hb _, ?_⟩
      exact (Nat.mul_le_mul ha hb').trans (by apply le_of_eq; ring)
    · right
      refine ⟨dvd_mul_of_dvd_left ha _, ?_⟩
      exact (Nat.mul_le_mul ha' hb).trans (by apply le_of_eq; ring)
    · exact (Nat.not_coprime_of_dvd_of_dvd (by decide : 1 < 2) ha hb cp).elim

theorem den_bound (n : ℕ) : n ≤ 2 * n.totient ^ 2 := by
  rcases totient_square n with h|h
  · omega
  · exact h.2

theorem continuous_C (X : ℕ) : Continuous (C X) := by
  unfold C Breakers.wave
  fun_prop

theorem C_zero {X : ℕ} (hX : 2 ≤ X) : C X 0 = 1 := by
  have hp : 0 < (primes X).card := by
    apply Finset.card_pos.mpr
    exact ⟨2, by simp [primes, Nat.prime_two]; omega⟩
  have hn : ((primes X).card : ℝ) ≠ 0 := by positivity
  simp [C, Breakers.wave_zero,hn]

theorem zero_profile {g : ℝ → ℝ} (L : PrimeLaw g) : g 0 = 1 := by
  refine tendsto_nhds_unique (L.mean 0) (tendsto_const_nhds.congr' ?_)
  filter_upwards [eventually_ge_atTop 2] with X h using (C_zero h).symm

theorem half_profile {g : ℝ → ℝ} (L : PrimeLaw g) : g (1/2) = -1 := by
  have h := L.rat (1/2)
  have hd : (1/2 : ℚ).den = 2 := by
    simp
  rw [hd, ArithmeticFunction.moebius_apply_prime Nat.prime_two,
    Nat.totient_prime Nat.prime_two] at h
  norm_num at h
  exact h

theorem quarter_profile {g : ℝ → ℝ} (L : PrimeLaw g) : g (1/4) = 0 := by
  have h := L.rat (1/4)
  have hd : (1/4 : ℚ).den = 2^2 := by
    simp
  rw [hd, ArithmeticFunction.moebius_apply_prime_pow Nat.prime_two
    (by decide : (2 : ℕ) ≠ 0)] at h
  norm_num at h
  exact h
end Phase
end
end

/- 05  Limits -/
section
open Filter Topology
noncomputable section
namespace Phase

/-- A converging sequence that eventually misses its limit must eventually
avoid every bounded-denominator rational in any bounded interval. -/
theorem denominators_escape {x : ℝ} {u : ℕ → ℝ}
    (hu : Tendsto u atTop (𝓝 x)) (hne : ∀ᶠ n in atTop, u n ≠ x) (B : ℕ) :
    ∀ᶠ n in atTop, ∀ r : ℚ, u n = (r : ℝ) → B < r.den := by
  obtain ⟨M,hM⟩ := exists_nat_gt ((|x| + 1) * (B : ℝ))
  have avoid : ∀ᶠ n in atTop, ∀ b ∈ Finset.range (B+1),
      ∀ a ∈ Finset.Icc (-(M:ℤ)) (M:ℤ), u n ≠ (a:ℝ) / b := by
    refine (Filter.eventually_all_finset _).mpr fun b _ =>
      (Filter.eventually_all_finset _).mpr fun a _ => ?_
    by_cases he : x = (a:ℝ) / b
    · rwa [← he]
    · exact hu.eventually_ne he
  filter_upwards [avoid, Metric.tendsto_nhds.mp hu 1 one_pos] with n ha hc
  intro r er
  by_contra! hd
  rw [Real.dist_eq] at hc
  have hb : |u n| < |x| + 1 := by linarith [abs_sub_abs_le_abs_sub (u n) x]
  have denpos : (r.den : ℝ) ≠ 0 := by exact_mod_cast r.den_pos.ne'
  rw [Rat.cast_def] at er
  have heq := (eq_div_iff denpos).mp er
  have hnum : |(r.num : ℝ)| ≤ M := by
    rw [← heq, abs_mul, abs_of_nonneg (Nat.cast_nonneg r.den : 0 ≤ (r.den:ℝ))]
    exact (mul_le_mul hb.le (Nat.cast_le.mpr hd) (by positivity) (by positivity)).trans hM.le
  have he : |r.num| ≤ (M : ℤ) := by exact_mod_cast hnum
  exact ha r.den (Finset.mem_range.mpr (by omega)) r.num
    (Finset.mem_Icc.mpr (abs_le.mp he)) er

theorem punctured {g : ℝ → ℝ} (L : PrimeLaw g) {x : ℝ} {u : ℕ → ℝ}
    (hu : Tendsto u atTop (𝓝 x)) (hne : ∀ᶠ n in atTop, u n ≠ x) :
    Tendsto (fun n => g (u n)) atTop (𝓝 0) := by
  apply Metric.tendsto_nhds.mpr
  intro ε hε
  obtain ⟨b,hb⟩ := exists_nat_gt (1/ε)
  filter_upwards [denominators_escape hu hne (2*b^2)] with n hn
  rw [Real.dist_eq, sub_zero]
  by_cases h : Irr (u n)
  · simpa [L.irr _ h] using hε
  unfold Irr at h
  push_neg at h
  obtain ⟨r,hr⟩ := h
  have hφ : b < r.den.totient := by
    by_contra! le
    exact (not_le.mpr (hn r hr)) ((den_bound _).trans
      (Nat.mul_le_mul_left _ (Nat.pow_le_pow_left le _)))
  have hp : 0 < (r.den.totient : ℝ) := by exact_mod_cast Nat.totient_pos.mpr r.den_pos
  rw [hr, L.rat, abs_div, abs_of_pos hp]
  have hm : |(ArithmeticFunction.moebius r.den : ℝ)| ≤ 1 := by
    exact_mod_cast (ArithmeticFunction.abs_moebius_le_one (n := r.den))
  exact (div_le_div_of_nonneg_right hm hp.le).trans_lt
    ((one_div_lt hp hε).mpr (hb.trans (by exact_mod_cast hφ)))

/-- The inner functions and both outer limits are included, without use of
a totalized limit operator when the inner limit might not exist. -/
def Iterated (u : ℕ → ℝ) (a b : ℝ) : Prop :=
  (∃ v : ℕ → ℝ, (∀ m, Tendsto (fun X => C X (u m)) atTop (𝓝 (v m))) ∧
    Tendsto v atTop (𝓝 a)) ∧
  (∃ w : ℕ → ℝ, (∀ X, Tendsto (fun m => C X (u m)) atTop (𝓝 (w X))) ∧
    Tendsto w atTop (𝓝 b))

theorem orders {g : ℝ → ℝ} (L : PrimeLaw g) {x : ℝ} {u : ℕ → ℝ}
    (hu : Tendsto u atTop (𝓝 x)) (hne : ∀ᶠ n in atTop, u n ≠ x) :
    Iterated u 0 (g x) :=
  ⟨⟨fun m => g (u m), fun _ => L.mean _, punctured L hu hne⟩,
   ⟨fun X => C X x, fun X => ((continuous_C X).tendsto x).comp hu, L.mean x⟩⟩

theorem khinchin_orders {g : ℝ → ℝ} (L : PrimeLaw g) :
    Iterated (fun n => Truncation.K - Truncation.A n) 0 1 := by
  simpa [zero_profile L] using orders L Truncation.gap_tendsto
    (Eventually.of_forall fun n => (Truncation.gap_pos n).ne')

theorem shifted_orders {g : ℝ → ℝ} (L : PrimeLaw g) (x : ℝ) :
    Iterated (fun n => x + (Truncation.K - Truncation.A n)) 0 (g x) := by
  apply orders L
  · simpa using (tendsto_const_nhds (x := x)).add Truncation.gap_tendsto
  · exact Eventually.of_forall fun n => (lt_add_of_pos_right x (Truncation.gap_pos n)).ne'

theorem anti_orders {g : ℝ → ℝ} (L : PrimeLaw g) :
    Iterated (fun n => 1/2 + (Truncation.K - Truncation.A n)) 0 (-1) := by
  simpa only [half_profile L] using shifted_orders L (1/2)

theorem blind_orders {g : ℝ → ℝ} (L : PrimeLaw g) :
    Iterated (fun n => 1/4 + (Truncation.K - Truncation.A n)) 0 0 := by
  simpa only [quarter_profile L] using shifted_orders L (1/4)

theorem irrational_orders {g : ℝ → ℝ} (L : PrimeLaw g) (x : ℝ) (hx : Irr x) :
    Iterated (fun n => x + (Truncation.K - Truncation.A n)) 0 0 := by
  simpa [L.irr x hx] using shifted_orders L x

theorem rational_orders {g : ℝ → ℝ} (L : PrimeLaw g) (r : ℚ) :
    Iterated (fun n => (r:ℝ) + (Truncation.K - Truncation.A n)) 0
      ((ArithmeticFunction.moebius r.den : ℝ) / (r.den.totient : ℝ)) := by
  simpa only [L.rat] using shifted_orders L (r:ℝ)

theorem nonzero_iff_squarefree {g : ℝ → ℝ} (L : PrimeLaw g) (r : ℚ) :
    g (r:ℝ) ≠ 0 ↔ Squarefree r.den := by
  have hp : (r.den.totient : ℝ) ≠ 0 := by exact_mod_cast (Nat.totient_pos.mpr r.den_pos).ne'
  rw [L.rat, ne_eq, div_eq_zero_iff, or_iff_left hp, Int.cast_eq_zero]
  rw [← abs_eq_zero, ArithmeticFunction.abs_moebius]
  split <;> simp_all
end Phase
end
end

/- 06  Independence -/
section
/-! Product moments of folded phases and the one-deletion theorem. The
  functions cos(2πk·) are the cosine test family on folded coordinates:
  cos(π k Dₐ(p)) = cos(2π k p a). -/
open Filter Topology Breakers
noncomputable section
namespace Phase

/-- A prime average of the product of two actual cosine modes. -/
def productMean (X : ℕ) (u v : ℝ) : ℝ :=
  (∑ p ∈ primes X, wave p u * wave p v) / ((primes X).card : ℝ)

/-- The second phase has uniform marginal. This test expresses that
all mixed cosine moments with nonconstant second mode vanish. -/
def FoldedLaw (x y : ℝ) : Prop :=
  ∀ a b : ℤ, b ≠ 0 →
    Tendsto (fun X => productMean X (a*x) (b*y)) atTop (𝓝 0)

theorem productIdentity (X : ℕ) (u v : ℝ) :
    productMean X u v = (C X (u+v) + C X (u-v)) / 2 := by
  have h (p : ℕ) : wave p (u+v) + wave p (u-v) = 2 * (wave p u * wave p v) := by
    unfold wave
    rw [mul_add, mul_sub, Real.cos_add, Real.cos_sub]
    ring
  unfold C productMean
  rw [← add_div, ← Finset.sum_add_distrib, Finset.sum_congr rfl (fun p _ => h p),
    ← Finset.mul_sum]
  ring

theorem productLimit {g : ℝ → ℝ} (L : PrimeLaw g) (u v : ℝ) :
    Tendsto (fun X => productMean X u v) atTop (𝓝 ((g (u+v) + g (u-v)) / 2)) := by
  simp_rw [productIdentity]
  exact ((L.mean _).add (L.mean _)).div_const _

theorem int_profile {g : ℝ → ℝ} (L : PrimeLaw g) (r : ℤ) : g (r : ℝ) = 1 := by
  have h (p : ℕ) : wave p r = wave p 0 := by
    rw [wave_zero]
    unfold wave
    rw [show 2 * Real.pi * (p:ℝ) * r = ((p * r : ℤ):ℝ) * (2*Real.pi) by push_cast; ring,
        Real.cos_int_mul_two_pi]
  apply tendsto_nhds_unique (L.mean _)
  apply tendsto_const_nhds.congr'
  filter_upwards [eventually_ge_atTop 2] with X hX
  rw [← C_zero hX]
  simp_rw [C,h]

theorem irr_mul {y : ℝ} (hy : Irr y) {b : ℤ} (hb : b ≠ 0) : Irr ((b:ℝ)*y) := by
  intro r he
  apply hy (r/b)
  push_cast
  rw [eq_div_iff (by exact_mod_cast hb : (b:ℝ) ≠ 0),mul_comm,he]

theorem nonmixed {x y : ℝ} (hy : Irr y) (hf : x ∉ orbit y)
    (a b : ℤ) (hb : b ≠ 0) : Irr ((a:ℝ)*x + b*y) := by
  by_cases ha : a = 0
  · simpa [ha] using irr_mul hy hb
  intro q h
  apply hf
  refine ⟨q/a,-(b:ℚ)/a,div_ne_zero (by exact_mod_cast neg_ne_zero.mpr hb)
    (by exact_mod_cast ha),?_⟩
  push_cast
  rw [div_mul_eq_mul_div, ← add_div, eq_div_iff (by exact_mod_cast ha : (a:ℝ) ≠ 0)]
  linarith

theorem product_of_nonorbit {g : ℝ → ℝ} (L : PrimeLaw g)
    {x y : ℝ} (hy : Irr y) (hf : x ∉ orbit y) : FoldedLaw x y := by
  intro a b hb
  have hm : Irr ((a:ℝ)*x - (b:ℝ)*y) := by
    simpa [sub_eq_add_neg] using nonmixed hy hf a (-b) (neg_ne_zero.mpr hb)
  simpa only [L.irr _ (nonmixed hy hf a b hb), L.irr _ hm, add_zero, zero_div]
    using productLimit L ((a:ℝ)*x) ((b:ℝ)*y)

/-- Integer frequencies detecting every rational-affine relation. -/
theorem integer_witness {x y : ℝ} (hx : x ∈ orbit y) :
    ∃ a b k : ℤ, b ≠ 0 ∧ (a:ℝ)*x + b*y = k := by
  obtain ⟨r,s,hs,h⟩ := hx
  refine ⟨(r.den:ℤ)*s.den, -s.num*r.den, r.num*s.den,
    mul_ne_zero (neg_ne_zero.mpr (Rat.num_ne_zero.mpr hs)) (by exact_mod_cast r.den_pos.ne'),?_⟩
  rw [h, Rat.cast_def r, Rat.cast_def s]
  push_cast
  have h1 : (r.den:ℝ) ≠ 0 := by exact_mod_cast r.den_pos.ne'
  have h2 : (s.den:ℝ) ≠ 0 := by exact_mod_cast s.den_pos.ne'
  field_simp
  ring

/-- In an exceptional pair some mixed product has limiting mean 1/2. -/
theorem resonant_witness {g : ℝ → ℝ} (L : PrimeLaw g)
    {x y : ℝ} (hy : Irr y) (hx : x ∈ orbit y) :
    ∃ a b : ℤ, b ≠ 0 ∧
      Tendsto (fun X => productMean X (a*x) (b*y)) atTop (𝓝 (1/2)) := by
  obtain ⟨a,b,k,hb,he⟩ := integer_witness hx
  have hn : Irr ((a:ℝ)*x - b*y) := by
    intro r hr
    have hm := irr_mul hy (mul_ne_zero (by decide : (2:ℤ) ≠ 0) hb)
    apply hm (k-r)
    push_cast
    linarith
  refine ⟨a,b,hb,?_⟩
  simpa only [he, int_profile L, L.irr _ hn, add_zero]
    using productLimit L ((a:ℝ)*x) ((b:ℝ)*y)

theorem folded_iff {g : ℝ → ℝ} (L : PrimeLaw g)
    {x y : ℝ} (hy : Irr y) : FoldedLaw x y ↔ x ∉ orbit y := by
  refine ⟨fun h hx => ?_, product_of_nonorbit L hy⟩
  obtain ⟨a,b,hb,hlim⟩ := resonant_witness L hy hx
  have hbad := tendsto_nhds_unique (h a b hb) hlim
  norm_num at hbad

theorem atMostOne {g : ℝ → ℝ} (L : PrimeLaw g) {ι : Type*} (A : ι → ℝ)
    (hi : ∀ i, Irr (A i)) (hs : ∀ i j, i ≠ j → A i ∉ orbit (A j)) (x : ℝ) :
    Set.Subsingleton {i | ¬ FoldedLaw x (A i)} := by
  intro i fi j fj
  by_contra h
  have h1 : x ∈ orbit (A i) := by
    by_contra e
    exact fi ((folded_iff L (hi i)).mpr e)
  have h2 : x ∈ orbit (A j) := by
    by_contra e
    exact fj ((folded_iff L (hi j)).mpr e)
  exact hs i j h (orbit_overlap h1 h2)

/-- Rational independence modulo the constants, for an arbitrary index set. -/
def Free {ι : Type*} (A : ι → ℝ) : Prop :=
  ∀ (c : ι →₀ ℚ) (r : ℚ), Finsupp.linearCombination ℚ A c = (r:ℝ) → c = 0

theorem free_irr {ι : Type*} {A : ι → ℝ} (h : Free A) (i : ι) : Irr (A i) := by
  intro q he
  have e := h (Finsupp.single i 1) q (by simpa using he)
  have hu := DFunLike.congr_fun e i
  simp at hu

theorem free_separated {ι : Type*} {A : ι → ℝ} (h : Free A) (i j : ι) (hne : i ≠ j) :
    A i ∉ orbit (A j) := by
  classical
  rintro ⟨r,s,_,eq⟩
  have hc := h (Finsupp.single i 1 - Finsupp.single j s) r (by
    rw [map_sub, Finsupp.linearCombination_single, Finsupp.linearCombination_single,
      one_smul, Rat.smul_def,eq]; ring)
  have hu := DFunLike.congr_fun hc i
  simp [hne.symm] at hu

/-- One global deletion handles all finite rational combinations of the
remaining coordinates. The discarded index is allowed to be unnecessary. -/
theorem oneDeletion {ι : Type*} [Nonempty ι] {A : ι → ℝ} (h : Free A) (x : ℝ) :
    ∃ i : ι, ∀ (v : ι →₀ ℚ), v i = 0 → v ≠ 0 →
      ∀ a : ℚ, Irr ((a:ℝ)*x + Finsupp.linearCombination ℚ A v) := by
  classical
  let F := Finsupp.linearCombination ℚ A
  by_cases hit : ∃ (w : ι →₀ ℚ) (r : ℚ), w ≠ 0 ∧ x = (r:ℝ) + F w
  · obtain ⟨w,r,hw,hex⟩ := hit
    obtain ⟨i,hi⟩ := Finsupp.support_nonempty_iff.mpr hw
    have hwi := Finsupp.mem_support_iff.mp hi
    refine ⟨i,fun v hv hn a q he => ?_⟩
    change (a:ℝ)*x + F v = (q:ℝ) at he
    have hz : a • w + v = 0 := by
      apply h _ (q-a*r)
      change F _ = _
      rw [map_add,map_smul,Rat.smul_def]
      push_cast
      rw [hex] at he
      linarith
    have hi' := DFunLike.congr_fun hz i
    have ha : a = 0 := by simpa [hv,hwi] using hi'
    exact hn (by simpa [ha] using hz)
  · obtain ⟨i⟩ := ‹Nonempty ι›
    refine ⟨i,fun v _ hn a q he => ?_⟩
    change (a:ℝ)*x + F v = (q:ℝ) at he
    by_cases ha : a = 0
    · exact hn (h v q (by simpa [ha,F] using he))
    apply hit
    refine ⟨(-a⁻¹) • v, q/a, smul_ne_zero (neg_ne_zero.mpr (inv_ne_zero ha)) hn,?_⟩
    rw [map_smul, Rat.smul_def]
    push_cast
    rw [← he]
    have hnz : (a:ℝ) ≠ 0 := Rat.cast_ne_zero.mpr ha
    field_simp

theorem joint_cosine_law {ι : Type*} [Nonempty ι] {A : ι → ℝ}
    {g : ℝ → ℝ} (L : PrimeLaw g) (h : Free A) (x : ℝ) :
    ∃ i : ι, ∀ (v : ι →₀ ℚ), v i = 0 → v ≠ 0 → ∀ a : ℚ,
      Tendsto (fun X => C X ((a:ℝ)*x + Finsupp.linearCombination ℚ A v)) atTop (𝓝 0) := by
  obtain ⟨i,hi⟩ := oneDeletion h x
  refine ⟨i,fun v hv hn a => ?_⟩
  have hr := hi v hv hn a
  rw [← L.irr _ hr]
  exact L.mean _

end Phase
end
end

/- 07  Khinchin -/
section
open Filter Topology Breakers
noncomputable section
namespace Phase

/-- The family starts at one. A 0 = 1 is deliberately not a phase axis. -/
def axis (n : ℕ) : ℝ := Truncation.A (n+1)

theorem axis_free (p : AlgebraBridge.NoPiLogRelation) (e : AlgebraBridge.ExponentialLift) :
    Free axis := AlgebraBridge.nonresonance p e

theorem khinchin_atMostOne {g : ℝ → ℝ} (L : PrimeLaw g)
    (p : AlgebraBridge.NoPiLogRelation) (e : AlgebraBridge.ExponentialLift) :
    Set.Subsingleton {i | ¬ FoldedLaw Truncation.K (axis i)} :=
  atMostOne L axis (free_irr (axis_free p e)) (free_separated (axis_free p e)) _

theorem khinchin_joint {g : ℝ → ℝ} (L : PrimeLaw g)
    (p : AlgebraBridge.NoPiLogRelation) (e : AlgebraBridge.ExponentialLift) :
    ∃ i : ℕ, ∀ (v : ℕ →₀ ℚ), v i = 0 → v ≠ 0 → ∀ a : ℚ,
      Tendsto (fun X => C X ((a:ℝ)*Truncation.K + Finsupp.linearCombination ℚ axis v))
        atTop (𝓝 0) := joint_cosine_law L (axis_free p e) _

theorem rational_no_exception {g : ℝ → ℝ} (L : PrimeLaw g) (r : ℚ)
    {y : ℝ} (hy : Irr y) : FoldedLaw (r:ℝ) y :=
  (folded_iff L hy).mpr (fun h => orbit_irrational hy h r rfl)

/-- Every chosen coordinate really can be the lone exception, even
among irrational targets in an arbitrarily small open interval. -/
theorem sharp_dense {g : ℝ → ℝ} (L : PrimeLaw g)
    {ι : Type*} {A : ι → ℝ} (h : Free A) (i : ι) :
    Dense {x : ℝ | Irr x ∧ ∀ j, (¬FoldedLaw x (A j) ↔ j = i)} := by
  refine (orbit_dense (A i)).mono ?_
  intro x hx
  refine ⟨orbit_irrational (free_irr h i) hx, fun j => ⟨fun bad => ?_,fun he => ?_⟩⟩
  · by_contra hji
    apply bad
    exact (folded_iff L (free_irr h j)).mpr
      (fun h' => free_separated h j i hji (orbit_overlap h' hx))
  · subst j
    exact fun good => (folded_iff L (free_irr h i)).mp good hx

theorem no_exception_dense {g : ℝ → ℝ} (L : PrimeLaw g)
    {ι : Type*} [Countable ι] {A : ι → ℝ} (h : Free A) :
    Dense {x : ℝ | Irr x ∧ ∀ i, FoldedLaw x (A i)} := by
  refine (avoiding_dense A).mono ?_
  intro x hx
  exact ⟨hx.1,fun i => (folded_iff L (free_irr h i)).mpr (hx.2 i)⟩

/-- Even with no transcendence hypothesis, each fixed mixed mode
decays in the iterated prime-first limit for arbitrary targets. -/
theorem mixed_decay {g : ℝ → ℝ} (L : PrimeLaw g)
    {x : ℝ} {B : ℕ → ℝ} (h : Tendsto B atTop (𝓝 x))
    (hn : ∀ᶠ n in atTop, B n ≠ x) (a b : ℝ) (hb : b ≠ 0) :
    Tendsto (fun m => g (a*x+b*B m)) atTop (𝓝 0) := by
  apply punctured L (x := a*x+b*x)
  · exact tendsto_const_nhds.add (tendsto_const_nhds.mul h)
  · filter_upwards [hn] with m hm
    exact fun eq => hm (mul_left_cancel₀ hb (add_left_cancel eq))

theorem khinchin_mixed {g : ℝ → ℝ} (L : PrimeLaw g) (a b : ℤ) (hb : b ≠ 0) :
    ∃ v : ℕ → ℝ, (∀ m, Tendsto (fun X => productMean X (a*Truncation.K)
      (b*Truncation.A m)) atTop (𝓝 (v m))) ∧ Tendsto v atTop (𝓝 0) := by
  have hn : ∀ᶠ m in atTop, Truncation.A m ≠ Truncation.K :=
    Eventually.of_forall fun m => (sub_pos.mp (Truncation.gap_pos m)).ne
  have hb' : (b:ℝ) ≠ 0 := by exact_mod_cast hb
  refine ⟨_,fun m => productLimit L _ _,?_⟩
  have h1 := mixed_decay L Truncation.tendsto_A hn a b hb'
  have h2 := mixed_decay L Truncation.tendsto_A hn a (-b:ℝ) (neg_ne_zero.mpr hb')
  simpa [sub_eq_add_neg] using ((h1.add h2).div_const 2)

/-- Convergence to the center alone is insufficient if the sequence
returns to the center infinitely often. -/
def alternating (n : ℕ) : ℝ :=
  if Even n then 0 else Truncation.K - Truncation.A n

theorem alternating_tends : Tendsto alternating atTop (𝓝 0) := by
  apply Metric.tendsto_nhds.mpr
  intro ε hε
  filter_upwards [Metric.tendsto_nhds.mp Truncation.gap_tendsto ε hε] with n h
  unfold alternating
  split
  · simpa using hε
  · exact h

theorem alternating_breaker {g : ℝ → ℝ} (L : PrimeLaw g) :
    ¬ ∃ r : ℝ, Tendsto (fun n => g (alternating n)) atTop (𝓝 r) := by
  rintro ⟨r,hr⟩
  have he : Tendsto (fun n : ℕ => 2*n) atTop atTop :=
    tendsto_atTop_mono (fun n => by change n ≤ 2*n; omega) tendsto_id
  have ho : Tendsto (fun n : ℕ => 2*n+1) atTop atTop :=
    tendsto_atTop_mono (fun n => by change n ≤ 2*n+1; omega) tendsto_id
  have h1 : Tendsto (fun n : ℕ => g (alternating (2*n))) atTop (𝓝 1) := by
    simp [alternating, zero_profile L, tendsto_const_nhds]
  have h0 : Tendsto (fun n : ℕ => g (alternating (2*n+1))) atTop (𝓝 0) := by
    apply punctured L (alternating_tends.comp ho)
    apply Eventually.of_forall
    intro n
    have hne : ¬ Even (2*n+1) := by simp
    simpa [Function.comp,alternating,hne] using (Truncation.gap_pos (2*n+1)).ne'
  exact zero_ne_one ((tendsto_nhds_unique h0 (hr.comp ho)).trans
    (tendsto_nhds_unique (hr.comp he) h1))
end Phase
end
end

/- 08  Counter -/
section
open Filter Topology Breakers
namespace Phase
noncomputable section

/-- Irrationality and convergence alone permit a failure at *every* index. -/
def shadow (x : ℝ) (n : ℕ) := x - 1 / ((n:ℝ)+1)
theorem shadow_breaks {g : ℝ → ℝ} (L : PrimeLaw g) {x : ℝ} (hx : Irr x) :
    Tendsto (shadow x) atTop (𝓝 x) ∧ StrictMono (shadow x) ∧
    ∀ n, shadow x n < x ∧ Irr (shadow x n) ∧ ¬ FoldedLaw x (shadow x n) := by
  refine ⟨?_,?_,fun n => ?_⟩
  · unfold shadow
    simpa using (tendsto_const_nhds (x := x)).sub
      tendsto_one_div_add_atTop_nhds_zero_nat
  · intro m n hmn
    exact sub_lt_sub_left (one_div_lt_one_div_of_lt (by positivity)
      (by exact_mod_cast Nat.succ_lt_succ hmn : (m:ℝ)+1 < n+1)) x
  · have hr : shadow x n ∈ orbit x := by
      refine ⟨-(1 / ((n:ℚ)+1)),1,one_ne_zero,?_⟩
      unfold shadow
      push_cast
      ring
    have hi := orbit_irrational hx hr
    refine ⟨sub_lt_self x (by positivity),hi,?_⟩
    exact fun H => (folded_iff L hi).mp H (orbit_overlap hr (orbit_self _))
end
end Phase
end

/- 09  Harmonic -/
section
open Filter Topology
namespace Phase
noncomputable section

/-- A non-constant rational-affine expression in an irrational is irrational. -/
theorem affine_irr {y : ℝ} (hy : Irr y) (r s : ℚ) (hs : s ≠ 0) :
    Irr ((r:ℝ) + (s:ℝ)*y) :=
  Breakers.orbit_irrational hy ⟨r,s,hs,rfl⟩

/-- For a rational-affine pair, all off-resonance products disappear. -/
theorem off_mode {g : ℝ → ℝ} (L : PrimeLaw g) {x y : ℝ}
    (hy : Irr y) (r s : ℚ) (h : x = (r : ℝ) + (s : ℝ) * y)
    (a b : ℤ) (hp : (a:ℚ)*s + b ≠ 0) (hm : (a:ℚ)*s - b ≠ 0) :
    Tendsto (fun X => productMean X (a*x) (b*y)) atTop (𝓝 0) := by
  have h₁ : Irr ((a:ℝ)*x + b*y) := by
    convert affine_irr hy (a*r) _ hp using 1
    rw [h]
    push_cast
    ring
  have h₂ : Irr ((a:ℝ)*x - b*y) := by
    convert affine_irr hy (a*r) _ hm using 1
    rw [h]
    push_cast
    ring
  simpa only [L.irr _ h₁,L.irr _ h₂,add_zero,zero_div] using
    productLimit L (a*x) (b*y)

/-- Along the resonant line the reduced denominator of the rational
intercept determines exactly which frequencies reveal dependence. -/
theorem on_mode {g : ℝ → ℝ} (L : PrimeLaw g) {x y : ℝ}
    (hy : Irr y) (r : ℚ) (a b : ℤ) (hb : b ≠ 0)
    (h : (a:ℝ)*x + b*y = r) :
    Tendsto (fun X => productMean X (a*x) (b*y)) atTop (𝓝 (g r/2)) ∧
    (g (r:ℝ)/2 ≠ 0 ↔ Squarefree r.den) := by
  have hn : Irr ((a:ℝ)*x - b*y) := by
    intro q hq
    apply irr_mul hy (mul_ne_zero (by decide : (2:ℤ) ≠ 0) hb) (r-q)
    push_cast
    linarith
  constructor
  · simpa only [h,L.irr _ hn,add_zero] using productLimit L (a*x) (b*y)
  · simp [div_eq_zero_iff,nonzero_iff_squarefree L]

theorem harmonic_depth {g : ℝ → ℝ} (L : PrimeLaw g) {x y : ℝ}
    (hy : Irr y) (r : ℚ) (a b : ℤ) (hb : b ≠ 0)
    (h : (a:ℝ)*x + b*y = r) (k : ℤ) (hk : k ≠ 0) :
    Tendsto (fun X => productMean X (((k*a:ℤ):ℝ)*x) (((k*b:ℤ):ℝ)*y))
      atTop (𝓝 (g (((k*r:ℚ):ℝ))/2)) ∧
    (g (((k*r:ℚ):ℝ))/2 ≠ 0 ↔ Squarefree (k*r:ℚ).den) := by
  apply on_mode L hy (k*r) (k*a) (k*b) (mul_ne_zero hk hb)
  push_cast
  rw [← h]
  ring
end
end Phase
end

/- 10  Adjacent -/
section
/-!
# Adjacent Shanks–Wrench approximations

The product-to-sum identity splits each test into a sum frequency and a
difference frequency. Strict increase and convergence ensure both approach
their limiting frequencies without ever hitting them. With the prime
Fourier law, averaging over primes first therefore gives zero. Approximation
first instead gives a square, whose mean is (1 + g (2*K))/2.
-/

open Filter Topology Truncation
noncomputable section
namespace Phase

theorem adjacent_prime_first {g : ℝ → ℝ} (L : PrimeLaw g) :
    ∃ v : ℕ → ℝ,
      (∀ m, Tendsto (fun X => productMean X (A m) (A (m+1))) atTop (𝓝 (v m))) ∧
      Tendsto v atTop (𝓝 0) := by
  have hn : Tendsto (fun m => A (m+1)) atTop (𝓝 K) :=
    tendsto_A.comp (tendsto_add_atTop_nat 1)
  have hs : Tendsto (fun m => g (A m + A (m+1))) atTop (𝓝 0) :=
    punctured L (tendsto_A.add hn) (Eventually.of_forall fun m =>
      (add_lt_add (sub_pos.mp (gap_pos m)) (sub_pos.mp (gap_pos (m+1)))).ne)
  have hd : Tendsto (fun m => g (A m - A (m+1))) atTop (𝓝 0) := by
    apply punctured L (tendsto_A.sub hn)
    apply Eventually.of_forall
    intro m
    rw [sub_self]
    exact (sub_neg.mpr (A_strictMono (Nat.lt_succ_self m))).ne
  refine ⟨_, fun m => productLimit L _ _, ?_⟩
  simpa only [zero_add, zero_div] using ((hs.add hd).div_const 2)

theorem adjacent_approximation_first {g : ℝ → ℝ} (L : PrimeLaw g) :
    ∃ w : ℕ → ℝ,
      (∀ X, Tendsto (fun m => productMean X (A m) (A (m+1))) atTop (𝓝 (w X))) ∧
      Tendsto w atTop (𝓝 ((1 + g (2*K))/2)) := by
  refine ⟨fun X => productMean X K K, ?_, ?_⟩
  · intro X
    have hn : Tendsto (fun m => A (m+1)) atTop (𝓝 K) :=
      tendsto_A.comp (tendsto_add_atTop_nat 1)
    simp_rw [productIdentity]
    exact (((continuous_C X).tendsto _ |>.comp (tendsto_A.add hn)).add
      ((continuous_C X).tendsto _ |>.comp (tendsto_A.sub hn))).div_const 2
  · rw [two_mul, add_comm (1:ℝ)]
    simpa only [sub_self, zero_profile L] using productLimit L K K

end Phase
end
end

/- 11  Polarity -/
section
/-!
# Rank polarity from empirical distribution functions

Scores may have ties. Both nonempty finite sample types can change at every
step. No independence or randomness of observations is assumed.
-/

open Filter Finset
namespace Polarity
noncomputable section

variable {ι κ : Type} [Fintype ι] [Fintype κ]

def mean (f : ι → ℝ) : ℝ := (∑ i, f i) / Fintype.card ι

theorem mean_const [Nonempty ι] (x : ℝ) : mean (fun _ : ι => x) = x := by
  have hc : (0:ℝ) < Fintype.card ι := by exact_mod_cast Fintype.card_pos
  simp only [mean, sum_const, card_univ, nsmul_eq_mul]
  rw [mul_comm, mul_div_cancel_right₀ _ hc.ne']

theorem mean_le_mean {f g : ι → ℝ} (h : ∀ i, f i ≤ g i) : mean f ≤ mean g :=
  div_le_div_of_nonneg_right (sum_le_sum (fun i _ => h i)) (by positivity)

theorem mean_add (f g : ι → ℝ) :
    mean (fun i => f i + g i) = mean f + mean g := by
  simp only [mean, sum_add_distrib, div_add_div_same]

theorem mean_sub (f g : ι → ℝ) :
    mean (fun i => f i - g i) = mean f - mean g := by
  simp only [mean, sum_sub_distrib, div_sub_div_same]

theorem mean_mul (d : ℝ) (f : ι → ℝ) :
    mean (fun i => d * f i) = d * mean f := by
  simp only [mean, ← mul_sum, mul_div_assoc]

theorem mean_swap (f : ι → κ → ℝ) :
    mean (fun i => mean (fun j => f i j)) =
      mean (fun j => mean (fun i => f i j)) := by
  simp only [mean, div_eq_mul_inv, ← sum_mul]
  rw [sum_comm]
  ring

theorem mean_abs_bound [Nonempty ι] {f : ι → ℝ} {d : ℝ}
    (h : ∀ i, |f i| ≤ d) : |mean f| ≤ d := by
  apply abs_le.mpr
  constructor
  · rw [← mean_const (ι := ι) (-d)]
    exact mean_le_mean fun i => (abs_le.mp (h i)).1
  · rw [← mean_const (ι := ι) d]
    exact mean_le_mean fun i => (abs_le.mp (h i)).2

/-- Ordinary (right-continuous) empirical CDF. -/
def cdf (f : ι → ℝ) (x : ℝ) := mean fun i => if f i ≤ x then (1:ℝ) else 0

/-- Left limit of the empirical CDF. -/
def strictCDF (f : ι → ℝ) (x : ℝ) := mean fun i => if f i < x then (1:ℝ) else 0

def win (x y : ℝ) : ℝ := if y < x then 1 else if x < y then 0 else 1 / 2

def auc (p : ι → ℝ) (g : κ → ℝ) := mean fun i => mean fun j => win (p i) (g j)

def piScore (p : ι → ℝ) (g : κ → ℝ) := 2 * auc p g - 1

theorem win_swap (x y : ℝ) : win x y + win y x = 1 := by
  rcases lt_trichotomy x y with h | h | h
  · simp [win, h, not_lt.mpr h.le]
  · subst y
    norm_num [win]
  · simp [win, h, not_lt.mpr h.le]

theorem win_sum (x y : ℝ) : 2 * win x y =
    (if y < x then 1 else 0) + (if y ≤ x then 1 else 0) := by
  rcases lt_trichotomy x y with h | h | h
  · simp [win, h, not_lt.mpr h.le, not_le.mpr h]
  · subst y
    norm_num [win]
  · norm_num [win, h, h.le]

theorem auc_self [Nonempty ι] (p : ι → ℝ) : auc p p = 1 / 2 := by
  have hz : auc p p + auc p p = 1 := by
    unfold auc
    conv_lhs => rhs; rw [mean_swap (fun i j => win (p i) (p j))]
    rw [← mean_add]
    simp only [← mean_add, win_swap, mean_const]
  linarith

theorem two_auc (p : ι → ℝ) (g : κ → ℝ) : 2 * auc p g =
    mean (fun i => strictCDF g (p i) + cdf g (p i)) := by
  unfold auc strictCDF cdf
  simp only [← mean_mul, win_sum, mean_add]

/-- A finite, distribution-free inequality controlling signed polarity in both
    directions. Only CDF differences at the positive sample scores are needed. -/
theorem abs_piScore_le [Nonempty ι] (p : ι → ℝ) (g : κ → ℝ) {d : ℝ}
    (hs : ∀ i, |strictCDF g (p i) - strictCDF p (p i)| ≤ d)
    (hw : ∀ i, |cdf g (p i) - cdf p (p i)| ≤ d) :
    |piScore p g| ≤ 2*d := by
  have ho : (1:ℝ) = 2 * auc p p := by rw [auc_self]; norm_num
  unfold piScore
  rw [ho, two_auc, two_auc, ← mean_sub]
  apply mean_abs_bound
  intro i
  have es := abs_le.mp (hs i)
  have ew := abs_le.mp (hw i)
  apply abs_le.mpr
  constructor <;> linarith

theorem strict_le_cdf (f : ι → ℝ) (x : ℝ) : strictCDF f x ≤ cdf f x := by
  apply mean_le_mean
  intro i
  by_cases hi : f i < x
  · simp [hi, hi.le]
  · simp only [hi, ↓reduceIte]; split <;> norm_num

theorem cdf_le_strict (f : ι → ℝ) {x y : ℝ} (h : x < y) :
    cdf f x ≤ strictCDF f y := by
  apply mean_le_mean
  intro i
  by_cases hi : f i ≤ x
  · simp [hi, lt_of_le_of_lt hi h]
  · simp only [hi, ↓reduceIte]; split <;> norm_num

theorem cdf_mono (f : ι → ℝ) : Monotone (cdf f) := by
  intro x y h
  rcases h.eq_or_lt with e | l
  · rw [e]
  · exact (cdf_le_strict f l).trans (strict_le_cdf f y)

theorem strict_nonneg [Nonempty ι] (f : ι → ℝ) (x : ℝ) : 0 ≤ strictCDF f x := by
  rw [← mean_const (ι := ι) 0]
  apply mean_le_mean
  intro i
  split <;> norm_num

theorem cdf_le_one [Nonempty ι] (f : ι → ℝ) (x : ℝ) : cdf f x ≤ 1 := by
  rw [← mean_const (ι := ι) 1]
  apply mean_le_mean
  intro i
  split <;> norm_num

/-- The uniform distribution function on [0,1], extended to the real line. -/
def U (x : ℝ) : ℝ := max 0 (min 1 x)

/-- Checking the ordinary CDF just at the endpoints of a finite mesh controls
    both versions everywhere, even if some observations lie outside [0,1]. -/
theorem grid_bound [Nonempty ι] (f : ι → ℝ) {N : ℕ} (hN : 0 < N) {d : ℝ}
    (hd : 0 < d) (hmesh : 1/(N:ℝ) < d)
    (hg : ∀ k : Fin (N+1), |cdf f (k.val / (N:ℝ)) - k.val / (N:ℝ)| < d) (x : ℝ) :
    U x - 2*d ≤ strictCDF f x ∧ cdf f x ≤ U x + 2*d := by
  have hn : 0 < (N:ℝ) := by exact_mod_cast hN
  rcases le_or_gt x 0 with hx | hx
  · have h₀ := hg ⟨0, by omega⟩
    simp only [Nat.cast_zero, zero_div, sub_zero] at h₀
    have hu : U x = 0 := max_eq_left ((min_le_right _ _).trans hx)
    rw [hu]
    constructor
    · linarith [strict_nonneg f x]
    · linarith [cdf_mono f hx, (abs_lt.mp h₀).2]
  rcases le_or_gt x 1 with hx' | hx'
  · have hu : U x = x := by rw [U, min_eq_right hx', max_eq_right hx.le]
    rw [hu]
    let k := ⌈x*(N:ℝ)⌉₊
    have hl : x*(N:ℝ) ≤ (k:ℝ) := Nat.le_ceil _
    have hr : (k:ℝ) < x*(N:ℝ)+1 := Nat.ceil_lt_add_one (by positivity)
    have hk : k ≤ N := Nat.ceil_le.mpr (mul_le_of_le_one_left hn.le hx')
    have hk' : 0 < k := by
      have : (0:ℝ) < k := lt_of_lt_of_le (by positivity) hl
      exact_mod_cast this
    have hg₁ := abs_lt.mp (hg ⟨k, by omega⟩)
    have hg₂ := abs_lt.mp (hg ⟨k-1, by omega⟩)
    change -d < cdf f ((k:ℝ)/N) - (k:ℝ)/N ∧ _ at hg₁
    change -d < cdf f (((k-1:ℕ):ℝ)/N) - ((k-1:ℕ):ℝ)/N ∧ _ at hg₂
    simp only [Nat.cast_sub (show 1 ≤ k by omega), Nat.cast_one] at hg₂
    have hxl : x ≤ (k:ℝ)/N := (le_div_iff₀ hn).mpr hl
    have hxr : ((k:ℝ)-1)/N < x := (div_lt_iff₀ hn).mpr (by linarith)
    rw [sub_div] at hg₂ hxr
    constructor
    · have hgl := cdf_le_strict f hxr
      linarith [hg₂.1]
    · have hgr := cdf_mono f hxl
      have hh : cdf f ((k:ℝ)/N) - (k:ℝ)/N < d := hg₁.2
      linarith
  · have h₁ := hg ⟨N, by omega⟩
    simp only [div_self hn.ne'] at h₁
    have hu : U x = 1 := by rw [U, min_eq_left hx'.le, max_eq_right zero_le_one]
    rw [hu]
    constructor
    · linarith [cdf_le_strict f hx', (abs_lt.mp h₁).1]
    · linarith [cdf_le_one f x]

variable {I J : ℕ → Type} [∀ n, Fintype (I n)] [∀ n, Fintype (J n)]
  [∀ n, Nonempty (I n)] [∀ n, Nonempty (J n)]

/-- Pointwise convergence on [0,1] is enough for uniform error control. -/
theorem eventually_cdf_bounds (f : ∀ n, I n → ℝ)
    (hf : ∀ x ∈ Set.Icc (0:ℝ) 1, Tendsto (fun n => cdf (f n) x) atTop (nhds x))
    {d : ℝ} (hd : 0 < d) :
    ∀ᶠ n in atTop, ∀ x, U x - 2*d ≤ strictCDF (f n) x ∧ cdf (f n) x ≤ U x + 2*d := by
  obtain ⟨m, hm⟩ := exists_nat_one_div_lt hd
  let N := m+1
  have hn : 0 < (N:ℝ) := by unfold N; positivity
  have hs : ∀ᶠ n in atTop, ∀ k : Fin (N+1),
      |cdf (f n) (k.val / (N:ℝ)) - k.val / (N:ℝ)| < d := by
    apply eventually_all.mpr
    intro k
    have hx : k.val / (N:ℝ) ∈ Set.Icc (0:ℝ) 1 := by
      refine ⟨by positivity, (div_le_iff₀ hn).mpr ?_⟩
      rw [one_mul]
      exact_mod_cast Nat.le_of_lt_succ k.isLt
    simpa only [Real.dist_eq] using Metric.tendsto_nhds.mp (hf _ hx) d hd
  filter_upwards [hs] with n h
  exact grid_bound (f n) (by unfold N; omega) hd (by simpa [N] using hm) h

/-- Null polarity for two score samples converging in distribution to Uniform[0,1]. -/
theorem pi_tendsto_zero (p : ∀ n, I n → ℝ) (g : ∀ n, J n → ℝ)
    (hp : ∀ x ∈ Set.Icc (0:ℝ) 1, Tendsto (fun n => cdf (p n) x) atTop (nhds x))
    (hg : ∀ x ∈ Set.Icc (0:ℝ) 1, Tendsto (fun n => cdf (g n) x) atTop (nhds x)) :
    Tendsto (fun n => piScore (p n) (g n)) atTop (nhds 0) := by
  apply Metric.tendsto_nhds.mpr
  intro ε hε
  have hd : 0 < ε/10 := by positivity
  filter_upwards [eventually_cdf_bounds p hp hd, eventually_cdf_bounds g hg hd] with n h₁ h₂
  rw [Real.dist_eq, sub_zero]
  refine lt_of_le_of_lt (abs_piScore_le (p n) (g n) (d := 4*(ε/10)) ?_ ?_) (by linarith)
  all_goals
    intro i
    have bp := h₁ (p n i)
    have bg := h₂ (p n i)
    have sp := strict_le_cdf (p n) (p n i)
    have sg := strict_le_cdf (g n) (p n i)
    apply abs_le.mpr
    constructor <;> linarith

end
end Polarity
end

/- 12  Grid -/
section
/-!
# Uniform midpoint grids

The mean squared gap on a Cartesian midpoint grid tends to 1/6. The cosine
modes integrate exactly once the grid spacing resolves the fixed mode, via
a telescoping sine sum. This is a deterministic calibration.
-/

open Filter Topology Finset
namespace Grid
noncomputable section

def mid (N i : ℕ) : ℝ := ((i:ℝ)+1/2)/(N+1:ℝ)

theorem mid_bounds (N i : ℕ) (h : i ∈ Finset.range (N+1)) :
    0 ≤ mid N i ∧ mid N i ≤ 1 := by
  unfold mid
  refine ⟨by positivity, (div_le_iff₀ (by positivity)).mpr ?_⟩
  have hn : (i:ℝ) ≤ N := by exact_mod_cast Nat.le_of_lt_succ (mem_range.mp h)
  linarith

theorem sum_first (k : ℕ) :
    ∑ i ∈ range k, (i:ℝ) = k * ((k:ℝ)-1) / 2 := by
  induction k with
  | zero => simp
  | succ k ih =>
    rw [sum_range_succ, ih, Nat.cast_succ]
    ring

theorem sum_second (k : ℕ) :
    ∑ i ∈ range k, (i:ℝ)^2 = k * ((k:ℝ)-1) * (2*(k:ℝ)-1) / 6 := by
  induction k with
  | zero => simp
  | succ k ih =>
    rw [sum_range_succ, ih, Nat.cast_succ]
    ring

theorem differences (k : ℕ) :
    (∑ i ∈ range k, ∑ j ∈ range k, ((i:ℝ) - j)^2) =
      (k:ℝ)^2 * ((k:ℝ)^2-1) / 6 := by
  have h (i j : ℕ) : ((i:ℝ) - j)^2 = (i:ℝ)^2 + (j:ℝ)^2 - 2*(i:ℝ)*j := by ring
  simp only [h, sum_sub_distrib, sum_add_distrib, sum_const, card_range,
    nsmul_eq_mul, ← mul_sum, ← sum_mul, sum_first, sum_second]
  ring

theorem grid_exact (N : ℕ) :
    (∑ i ∈ range (N+1), ∑ j ∈ range (N+1), (mid N i - mid N j)^2) /
      ((N+1:ℝ)^2) = (1 - (1/(N+1:ℝ))^2) / 6 := by
  have h (i j : ℕ) : (mid N i - mid N j)^2 =
      ((i:ℝ) - j)^2 * ((N+1:ℝ)^2)⁻¹ := by
    unfold mid
    rw [← sub_div, add_sub_add_right_eq_sub, div_pow, div_eq_mul_inv]
  simp only [h, ← sum_mul, differences, Nat.cast_add, Nat.cast_one]
  have hN : (N+1:ℝ) ≠ 0 := by positivity
  field_simp
  ring

theorem grid_limit :
    Tendsto (fun N : ℕ =>
      (∑ i ∈ Finset.range (N+1), ∑ j ∈ Finset.range (N+1), (mid N i - mid N j)^2) /
        ((N+1:ℝ)^2)) atTop (𝓝 (1/6)) := by
  simp_rw [grid_exact]
  simpa only [ne_eq, OfNat.ofNat_ne_zero, not_false_eq_true, zero_pow, sub_zero] using
    ((tendsto_const_nhds (x := (1:ℝ))).sub
      (tendsto_one_div_add_atTop_nhds_zero_nat.pow 2)).div_const 6

theorem cos_zero_of_lt (a : ℤ) (ha : a ≠ 0) (N : ℕ)
    (hN : |(a:ℝ)| < 2 * (N+1:ℝ)) :
    (∑ i ∈ Finset.range (N+1), Real.cos (Real.pi * a * mid N i)) = 0 := by
  let d := Real.pi * a / (N+1:ℝ)
  have hn : (N+1:ℝ) ≠ 0 := by positivity
  have hd : d/2 ≠ 0 := by
    unfold d
    exact div_ne_zero (div_ne_zero (mul_ne_zero Real.pi_pos.ne' (by exact_mod_cast ha)) hn)
      (by norm_num)
  have hm : |d/2| < Real.pi := by
    unfold d
    rw [abs_div, abs_div, abs_mul, abs_of_pos Real.pi_pos,
      abs_of_pos (by positivity : 0 < (N+1:ℝ)), abs_of_pos (by norm_num : (0:ℝ)<2)]
    rw [div_lt_iff₀ (by norm_num), div_lt_iff₀ (by positivity), mul_assoc]
    exact mul_lt_mul_of_pos_left hN Real.pi_pos
  have hs : Real.sin (d/2) ≠ 0 := by
    rcases lt_or_gt_of_ne hd with h | h
    · have h' := Real.sin_pos_of_pos_of_lt_pi (neg_pos.mpr h)
        (by linarith [(abs_lt.mp hm).1])
      rw [Real.sin_neg] at h'
      linarith
    · exact (Real.sin_pos_of_pos_of_lt_pi h (abs_lt.mp hm).2).ne'
  let F (i : ℕ) := Real.sin ((i:ℝ)*d)
  have he (i : ℕ) : 2 * Real.sin (d/2) * Real.cos (Real.pi * a * mid N i) =
      F (i+1) - F i := by
    unfold F
    rw [Real.sin_sub_sin, Nat.cast_succ, show ((i:ℝ)+1)*d - i*d = d by ring,
      show (((i:ℝ)+1)*d+i*d)/2 = Real.pi * a * mid N i by unfold d mid; ring]
  apply mul_left_cancel₀ (mul_ne_zero (by norm_num : (2:ℝ) ≠ 0) hs)
  rw [mul_zero, mul_sum]
  simp_rw [he]
  rw [sum_range_sub]
  unfold F d
  rw [Nat.cast_add, Nat.cast_one, mul_div_cancel₀ _ hn, mul_comm Real.pi, Real.sin_int_mul_pi]
  simp

theorem cos_zero (a : ℤ) (ha : a ≠ 0) :
    ∀ᶠ N : ℕ in atTop,
      (∑ i ∈ Finset.range (N+1), Real.cos (Real.pi * a * mid N i)) = 0 := by
  obtain ⟨M,hM⟩ := exists_nat_gt |(a:ℝ)|
  filter_upwards [eventually_ge_atTop M] with N h
  apply cos_zero_of_lt a ha N
  have h' : (M:ℝ) ≤ N := by exact_mod_cast h
  linarith [Nat.cast_nonneg (α := ℝ) N]

end
end Grid
end

/- 13  Approx -/
section
/-- The inverse cosine fold can be uniformly approximated by a polynomial,
including both endpoints of the cosine range. -/
theorem approxFold {ε : ℝ} (hε : 0 < ε) :
    ∃ P : Polynomial ℝ, ∀ x : ℝ, -1 ≤ x → x ≤ 1 →
      |P.eval x - Real.arccos x / Real.pi| < ε := by
  obtain ⟨P, hP⟩ := exists_polynomial_near_of_continuousOn (-1) 1
    (fun x => Real.arccos x / Real.pi)
    (Real.continuous_arccos.div_const Real.pi).continuousOn ε hε
  exact ⟨P, fun x hx hy => hP x ⟨hx, hy⟩⟩
end

/- 14  Transfer -/
section
/-! Transfer from cosine product moments to squared distances of folded phases. -/

open Filter Topology

namespace Transfer
noncomputable section

abbrev Test := ℝ → ℝ → ℝ

def mode (a b : ℤ) : Test := fun u v => Real.cos (a*u) * Real.cos (b*v)

/-- Multiplying by any cosine mode still gives limiting difference zero. -/
def Good (L : ℕ → Test →ₗ[ℝ] ℝ) (f : Test) : Prop :=
  ∀ a b : ℤ, Tendsto (fun n => L n (f * mode a b)) atTop (𝓝 0)

variable {L : ℕ → Test →ₗ[ℝ] ℝ} {f g : Test}

theorem Good.add (hf : Good L f) (hg : Good L g) : Good L (f+g) := by
  intro a b
  simpa only [add_mul, map_add, add_zero] using (hf a b).add (hg a b)

theorem Good.sub (hf : Good L f) (hg : Good L g) : Good L (f-g) := by
  intro a b
  simpa only [sub_mul, map_sub, sub_zero] using (hf a b).sub (hg a b)

theorem Good.smul (hf : Good L f) (r : ℝ) : Good L (r • f) := by
  intro a b
  simpa only [smul_mul_assoc, map_smul, smul_eq_mul, mul_zero] using (hf a b).const_mul r

/-- The cosine addition identities act on modes by averaging two shifts. -/
theorem Good.shift (hf : Good L f) (w : Test)
    (hw : ∀ a b : ℤ, ∃ i j k l : ℤ,
      w * mode a b = (2⁻¹ : ℝ) • (mode i j + mode k l)) : Good L (f*w) := by
  intro a b
  obtain ⟨i,j,k,l,h⟩ := hw a b
  simp only [mul_assoc, h, mul_smul_comm, mul_add, map_smul, map_add, smul_eq_mul]
  simpa only [add_zero, mul_zero, mul_add] using ((hf i j).add (hf k l)).const_mul (2⁻¹ : ℝ)

theorem Good.cos_left (hf : Good L f) : Good L (f * (fun u _ => Real.cos u)) := by
  apply hf.shift
  intro a b
  refine ⟨a+1,b,a-1,b,?_⟩
  funext u v
  simp only [mode, Pi.mul_apply, Pi.smul_apply, Pi.add_apply, smul_eq_mul, Int.cast_add,
    Int.cast_sub, Int.cast_one, add_mul, sub_mul, one_mul, Real.cos_add, Real.cos_sub]
  ring

theorem Good.cos_right (hf : Good L f) : Good L (f * (fun _ v => Real.cos v)) := by
  apply hf.shift
  intro a b
  refine ⟨a,b+1,a,b-1,?_⟩
  funext u v
  simp only [mode, Pi.mul_apply, Pi.smul_apply, Pi.add_apply, smul_eq_mul, Int.cast_add,
    Int.cast_sub, Int.cast_one, add_mul, sub_mul, one_mul, Real.cos_add, Real.cos_sub]
  ring

theorem Good.poly (hf : Good L f) (w : Test)
    (hw : ∀ g : Test, Good L g → Good L (g*w)) (P : Polynomial ℝ) :
    Good L (f * (fun u v => P.eval (w u v))) := by
  induction P using Polynomial.induction_on with
  | C c =>
    convert hf.smul c using 1
    funext u v
    simp only [Pi.mul_apply, Polynomial.eval_C, Pi.smul_apply, smul_eq_mul, mul_comm]
  | add P Q hP hQ =>
    convert hP.add hQ using 1
    funext u v
    simp only [Pi.mul_apply, Pi.add_apply, Polynomial.eval_add, mul_add]
  | monomial n c ih =>
    convert hw _ ih using 1
    funext u v
    simp only [Pi.mul_apply, pow_succ, ← mul_assoc, Polynomial.eval_mul, Polynomial.eval_X]

theorem Good.poly_diff (hf : Good L f) (P : Polynomial ℝ) :
    Good L (f * (fun u v => P.eval (Real.cos u) - P.eval (Real.cos v))) := by
  have h₁ := hf.poly (fun u _ => Real.cos u) (fun _ h => h.cos_left) P
  have h₂ := hf.poly (fun _ v => Real.cos v) (fun _ h => h.cos_right) P
  convert h₁.sub h₂ using 1
  funext u v
  simp only [Pi.mul_apply, Pi.sub_apply, mul_sub]

theorem polynomial_transfer (hm : ∀ a b : ℤ, Tendsto (fun n => L n
    (fun u v => Real.cos (a*u) * Real.cos (b*v))) atTop (𝓝 0)) (P : Polynomial ℝ) :
    Tendsto (fun n => L n (fun u v => (P.eval (Real.cos u) - P.eval (Real.cos v))^2))
      atTop (𝓝 0) := by
  have h : Good L 1 := by intro a b; rw [one_mul]; exact hm a b
  have hz : mode 0 0 = 1 := by funext u v; simp [mode]
  have he := ((h.poly_diff P).poly_diff P) 0 0
  simp only [hz, mul_one, one_mul] at he
  simpa only [sq] using he

theorem fold_range (x : ℝ) :
    0 ≤ Real.arccos x / Real.pi ∧ Real.arccos x / Real.pi ≤ 1 :=
  ⟨div_nonneg (Real.arccos_nonneg x) Real.pi_pos.le,
   (div_le_one Real.pi_pos).mpr (Real.arccos_le_pi x)⟩

/-- For a fold valued in [0,1], a uniform error of at most δ ≤ 1
changes its squared pairwise distances by at most 8δ. -/
theorem square_error {x y p q δ : ℝ} (hx : 0 ≤ x ∧ x ≤ 1) (hy : 0 ≤ y ∧ y ≤ 1)
    (hp : |p-x| ≤ δ) (hq : |q-y| ≤ δ) (hδ : δ ≤ 1) :
    |(x-y)^2 - (p-q)^2| ≤ 8*δ := by
  obtain ⟨hp₁,hp₂⟩ := abs_le.mp hp
  obtain ⟨hq₁,hq₂⟩ := abs_le.mp hq
  have ha : |(x-y)+(p-q)| ≤ 4 := by
    rw [abs_le]
    constructor <;> linarith [hx.1,hx.2,hy.1,hy.2]
  have hb : |(x-y)-(p-q)| ≤ 2*δ := by
    rw [abs_le]
    constructor <;> linarith
  rw [sq_sub_sq, abs_mul]
  exact (mul_le_mul ha hb (abs_nonneg _) (by norm_num)).trans (by apply le_of_eq; ring)

/-- Cosine product moments determine the limiting squared distance of the
folded phases, provided the linear functionals have a common norm bound. -/
theorem uniform_transfer (L : ℕ → (ℝ → ℝ → ℝ) →ₗ[ℝ] ℝ)
    (hL : ∀ (f : ℝ → ℝ → ℝ) (c : ℝ), 0 ≤ c → (∀ u v, |f u v| ≤ c) →
      ∀ n, |L n f| ≤ 2*c)
    (hm : ∀ a b : ℤ, Tendsto (fun n => L n
      (fun u v => Real.cos (a*u) * Real.cos (b*v))) atTop (𝓝 0)) :
    Tendsto (fun n => L n (fun u v =>
      (Real.arccos (Real.cos u) / Real.pi - Real.arccos (Real.cos v) / Real.pi)^2))
      atTop (𝓝 0) := by
  apply Metric.tendsto_nhds.mpr
  intro ε hε
  let δ := min 1 (ε/32)
  have hd : 0 < δ := lt_min one_pos (div_pos hε (by norm_num))
  have hδ : δ ≤ 1 := min_le_left _ _
  have hε' : δ ≤ ε/32 := min_le_right _ _
  obtain ⟨P,hP⟩ := approxFold hd
  let F : Test := fun u v =>
    (Real.arccos (Real.cos u) / Real.pi - Real.arccos (Real.cos v) / Real.pi)^2
  let G : Test := fun u v => (P.eval (Real.cos u) - P.eval (Real.cos v))^2
  have bound : ∀ n, |L n (F-G)| ≤ 2*(8*δ) := by
    apply hL _ _ (mul_nonneg (by norm_num) hd.le)
    intro u v
    exact square_error (fold_range _) (fold_range _)
      (hP _ (Real.neg_one_le_cos u) (Real.cos_le_one u)).le
      (hP _ (Real.neg_one_le_cos v) (Real.cos_le_one v)).le hδ
  have hG : Tendsto (fun n => L n G) atTop (𝓝 0) := polynomial_transfer hm P
  filter_upwards [Metric.tendsto_nhds.mp hG (ε/2) (half_pos hε)] with n hn
  change dist (L n F) 0 < ε
  rw [Real.dist_eq] at hn ⊢
  have hb := bound n
  rw [map_sub] at hb
  exact (abs_sub_le (L n F) (L n G) 0).trans_lt (by linarith)

end
end Transfer
end

/- 15  Comparison -/
section
/-!
## Compare angular samples with a midpoint grid

This step uses only finite averaging, elementary trigonometry and the
prime cosine law. The grid has both an exact second moment and exact
cancellation for every fixed nonconstant mode once it is sufficiently large.
-/
open Filter Topology Finset Breakers
namespace Phase
noncomputable section

abbrev TestFn := ℝ → ℝ → ℝ

def avg {ι : Type} (s : Finset ι) (u v : ι → ℝ) : TestFn →ₗ[ℝ] ℝ where
  toFun f := (∑ i ∈ s, f (u i) (v i)) / (s.card:ℝ)
  map_add' f g := by simp [sum_add_distrib,add_div]
  map_smul' c f := by simp [← Finset.mul_sum,mul_div_assoc]

theorem avg_bound {ι : Type} (s : Finset ι) (u v : ι → ℝ)
    (f : TestFn) (c : ℝ) (hc : 0 ≤ c) (h : ∀ a b, |f a b| ≤ c) :
    |avg s u v f| ≤ c := by
  by_cases hs : s.card = 0
  · simpa [avg,hs] using hc
  have hp : (0:ℝ) < s.card := by exact_mod_cast Nat.pos_of_ne_zero hs
  change |(∑ i ∈ s, f (u i) (v i)) / (s.card:ℝ)| ≤ c
  rw [abs_div, abs_of_pos hp, div_le_iff₀ hp]
  apply (Finset.abs_sum_le_sum_abs _ _).trans
  simpa [mul_comm] using Finset.sum_le_sum (s := s)
    (fun i _ => h (u i) (v i))

def angle (x : ℝ) (p : ℕ) := 2 * Real.pi * p * x
def sample (x y : ℝ) (X : ℕ) : TestFn →ₗ[ℝ] ℝ :=
  avg (primes X) (angle x) (angle y)
def grid (N : ℕ) : TestFn →ₗ[ℝ] ℝ :=
  avg (range (N+1) ×ˢ range (N+1))
    (fun ij => Real.pi * Grid.mid N ij.1) (fun ij => Real.pi * Grid.mid N ij.2)
def diff (x y : ℝ) (N : ℕ) := sample x y N - grid N

theorem diff_bound (x y : ℝ) (f : TestFn) (c : ℝ) (hc : 0 ≤ c)
    (h : ∀ a b, |f a b| ≤ c) (n : ℕ) : |diff x y n f| ≤ 2*c := by
  rw [diff, LinearMap.sub_apply, two_mul]
  exact (abs_sub _ _).trans (add_le_add (avg_bound _ _ _ _ _ hc h)
    (avg_bound _ _ _ _ _ hc h))

def mode (a b : ℤ) : TestFn := fun u v => Real.cos (a*u) * Real.cos (b*v)

theorem sample_mode (x y : ℝ) (a b : ℤ) (X : ℕ) :
    sample x y X (mode a b) = productMean X (a*x) (b*y) := by
  change (∑ p ∈ primes X, mode a b (angle x p) (angle y p)) /
    ((primes X).card:ℝ) = _
  unfold productMean
  apply congrArg (· / ((primes X).card:ℝ))
  apply Finset.sum_congr rfl
  intro p _
  unfold mode angle wave
  congr 2 <;> ring

theorem grid_formula (N : ℕ) (f : TestFn) : grid N f =
    (∑ i ∈ range (N+1), ∑ j ∈ range (N+1),
      f (Real.pi * Grid.mid N i) (Real.pi * Grid.mid N j)) / ((N+1:ℝ)^2) := by
  simp [grid,avg,Finset.sum_product,Finset.card_product,pow_two]

theorem grid_mode (a b : ℤ) (N : ℕ) :
    grid N (mode a b) = ((∑ i ∈ range (N+1), Real.cos (Real.pi * a * Grid.mid N i)) *
      (∑ j ∈ range (N+1), Real.cos (Real.pi * b * Grid.mid N j))) / ((N+1:ℝ)^2) := by
  rw [grid_formula, Finset.sum_mul]
  congr 1
  apply Finset.sum_congr rfl
  intro i _
  rw [Finset.mul_sum]
  apply Finset.sum_congr rfl
  intro j _
  unfold mode
  congr 2 <;> ring

theorem diff_mode {g : ℝ → ℝ} (L : PrimeLaw g) {x y : ℝ}
    (hx : Irr x) (hy : Irr y) (hs : x ∉ orbit y) (a b : ℤ) :
    Tendsto (fun n => diff x y n (mode a b)) atTop (𝓝 0) := by
  simp only [diff,LinearMap.sub_apply,sample_mode]
  by_cases hb : b = 0
  · subst b
    by_cases ha : a = 0
    · subst a
      apply tendsto_const_nhds.congr'
      filter_upwards [eventually_ge_atTop 2] with X hX
      have h : productMean X 0 0 = C X 0 := by simp [productMean,C,wave_zero]
      have hu : (X:ℝ)+1 ≠ 0 := by positivity
      simp [h,C_zero hX,grid_mode,← pow_two,hu]
    have hrev : y ∉ orbit x := fun e => hs (orbit_overlap e (orbit_self _))
    apply ((folded_iff L hx).mpr hrev 0 a ha).congr'
    filter_upwards [Grid.cos_zero a ha] with N h
    rw [grid_mode,h,zero_mul,zero_div,sub_zero]
    simp only [productMean,mul_comm]
  apply ((folded_iff L hy).mpr hs a b hb).congr'
  filter_upwards [Grid.cos_zero b hb] with N h
  rw [grid_mode,h,mul_zero,zero_div,sub_zero]

def foldAngle (u : ℝ) := Real.arccos (Real.cos u) / Real.pi
def cost : TestFn := fun u v => (foldAngle u - foldAngle v)^2
def M (X : ℕ) (x y : ℝ) := sample x y X cost

theorem grid_cost : Tendsto (fun N => grid N cost) atTop (𝓝 (1/6)) := by
  apply Grid.grid_limit.congr'
  apply Eventually.of_forall
  intro N
  have h : ∀ i ∈ range (N+1), foldAngle (Real.pi * Grid.mid N i) = Grid.mid N i := by
    intro i hi
    obtain ⟨h₁,h₂⟩ := Grid.mid_bounds N i hi
    rw [foldAngle, Real.arccos_cos (mul_nonneg Real.pi_pos.le h₁)
      (mul_le_of_le_one_right Real.pi_pos.le h₂),mul_div_cancel_left₀ _ Real.pi_pos.ne']
  dsimp only
  rw [grid_formula]
  congr 1
  exact Finset.sum_congr rfl (fun i hi => Finset.sum_congr rfl
    (fun j hj => by rw [cost,h i hi,h j hj]))

theorem fixedX (X : ℕ) {x : ℝ} {u v : ℕ → ℝ} (hu : Tendsto u atTop (𝓝 x))
    (hv : Tendsto v atTop (𝓝 x)) :
    Tendsto (fun n => M X (u n) (v n)) atTop (𝓝 0) := by
  have hc (p : ℕ) : Continuous (fun a => foldAngle (angle a p)) := by
    unfold foldAngle angle
    exact (Real.continuous_arccos.comp (by fun_prop)).div_const _
  have ht : ∀ p ∈ primes X, Tendsto
      (fun n => cost (angle (u n) p) (angle (v n) p)) atTop (𝓝 0) := by
    intro p _
    simpa [cost,Function.comp_def] using
      ((((hc p).tendsto x).comp hu).sub (((hc p).tendsto x).comp hv)).pow 2
  simpa [M,sample,avg] using (tendsto_finset_sum (primes X) ht).div_const
    ((primes X).card:ℝ)

end
end Phase
end

/- 16  FoldSquare -/
section
open Filter Topology Truncation Breakers
namespace Phase
noncomputable section

/-- Mean squared distance of independent folded prime phases. -/
theorem mean_square {g : ℝ → ℝ} (L : PrimeLaw g) {x y : ℝ}
    (hx : Irr x) (hy : Irr y) (hs : x ∉ orbit y) :
    Tendsto (fun X => M X x y) atTop (𝓝 (1/6)) := by
  have h : Tendsto (fun n => diff x y n cost) atTop (𝓝 0) :=
    Transfer.uniform_transfer (diff x y) (diff_bound x y) (diff_mode L hx hy hs)
  simpa only [diff,LinearMap.sub_apply,sub_add_cancel,zero_add,M] using h.add grid_cost

/-- Both genuine orders of limit for the folded squared difference.
The positive truncation axes are indexed from A 1. -/
theorem folded_orders {g : ℝ → ℝ} (L : PrimeLaw g)
    (p : AlgebraBridge.NoPiLogRelation) (e : AlgebraBridge.ExponentialLift) :
    (∃ v : ℕ → ℝ, (∀ m, Tendsto (fun X => M X (axis m) (axis (m+1))) atTop (𝓝 (v m))) ∧
      Tendsto v atTop (𝓝 (1/6))) ∧
    (∃ w : ℕ → ℝ, (∀ X, Tendsto (fun m => M X (axis m) (axis (m+1))) atTop (𝓝 (w X))) ∧
      Tendsto w atTop (𝓝 0)) := by
  have hf := axis_free p e
  have h : Tendsto axis atTop (𝓝 K) := tendsto_A.comp (tendsto_add_atTop_nat 1)
  exact ⟨⟨fun _ => 1/6, fun m => mean_square L (free_irr hf _) (free_irr hf _)
    (free_separated hf _ _ (Nat.ne_of_lt (Nat.lt_succ_self m))), tendsto_const_nhds⟩,
    ⟨fun _ => 0, fun X => fixedX X h (h.comp (tendsto_add_atTop_nat 1)),tendsto_const_nhds⟩⟩
end
end Phase
end
