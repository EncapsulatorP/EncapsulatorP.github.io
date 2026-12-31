import Mathlib.Data.Nat.ModEq
import Mathlib.Data.Nat.Prime.Basic
import Mathlib.Data.Nat.Factors
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum
import Mathlib.Tactic.FinCases
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith
import Mathlib.Data.Rat.Cast.Defs
import Mathlib.Data.Fintype.Sum
import Mathlib.Data.Fintype.Card
import Mathlib.NumberTheory.LSeries.Injectivity
import Mathlib.RingTheory.RootsOfUnity.Complex
import Mathlib.NumberTheory.LSeries.Deriv
import Mathlib.Tactic.Positivity
import Mathlib.Data.Nat.Choose.Sum
import Mathlib.Data.ZMod.Basic
import Mathlib.Tactic.NormNum.Prime

/-!
# Zetheon in the sky
Zolton + ChatGPT · EncapsulatorP · 31 December 2026

This file includes the preceding wheel, gates and rotor in Part0.
New proofs start at Part1. The cutoff is 751 for the linear comparison.
* Jet.limit and Jet.exact_prefix recover every prefix and its limit by nonlinear
  processing of a single real evaluation per cutoff. Jet.four, Jet.real_four,
  Jet.collision and Jet.cutoff751 prove the four-slot example and its limitations.
* KernelBound.pooled, Thin.order20 and Thin.error give the single-point
  degree-20 linear reconstruction and the leakage plus tail bound.
* Adaptive.tape_correct and no_fixed concern one transformed observation per step.
* NewtonBand.steer, newton_band, second_zero and no_decoder treat finite flights.
* NewtonBand.prime_steer uses the explicit PrimeSupply hypothesis. All 32
  age-seven examples in Sky.thirty_two are unconditional.
-/
section Part0
/-!
# Zetheon flies with one sensor
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

The following historical section includes the earlier rotor proofs. This source
includes the full earlier development. Run in a Mathlib v4.19.0 project.

    lake env lean --trust=0 -DwarningAsError=true ZetheonSky.lean

* Rotor.channel and faithful turn the exact integer readout into one
  complex multiplicative channel of the earlier model.
* Rotor.adjacent and recovered show the exact two-position selector for
  the age-seven prime series. Rotor.all_ages proves that offsets 0 and 4
  recover the entire five-gate first-hit age of any prime.
* Rotor.smart_ok, adaptive_three and two_adaptive_fail distinguish
  adaptive from consecutive queries, starting with the unshifted input.
* Rotor.straight_ok, consecutive_six and five_fail verify the sharp six
  consecutive reads needed for the two hidden residues with this sensor.

The earlier large-order formula is described in Zetheon-Flight.pdf.
The new, smaller jet is proved in Part3.
-/

/-!
# Zetheon and the return of six
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

This is the complete file for Lean and Mathlib 4.19.0. The previous
five-gate development comes first. Search for the following two namespaces.

* Zetheon proves recovery of the prime series for first hit at power seven.
  A fixed coefficient on each lane modulo 210 cannot do it. Two additional
  multiplicative complex values with period 43890 are sufficient and one
  is insufficient even if decoded by an arbitrary function of the lane and
  that value. The optimality statement is restricted to this model.
* ReturnSix proves the prime 70849 first hits at 11 with twelve gates.
  Its square first hits at 6. Minimality of the number of gates and the base
  at twelve gates is checked separately in return_six.py.

The Zetheon series uses five gates. The twelve-gate experiment is separate.
-/

/-!
# The missing sixth power and the return of 79
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

Run in a Lean 4.19.0 project with Mathlib v4.19.0

    lake env lean --trust=0 -DwarningAsError=true ZetheonSky.lean

This file includes the original arithmetic and 75-class proof below. Search
for 'namespace Seventh' to reach the new arguments. Every statement in this section refers
to the combined miss bit for the first five restricted denominators.

* Seventh.possible_ages, dichotomy and never_hit give the full list
  1, 2, 3, 4, 5, 7 or never, allowing arbitrary positive composite bases.
  The exponents 5 and 6 have identical verdicts for every base (no_six).
* Seventh.factor_rule uses the prime factors WITH multiplicity. All of them
  must satisfy safe, and deleting 1 from their residues modulo 19 must leave
  exactly [2] or [10]. This is necessary and sufficient for first hit at 7.
* Seventh.least_base and first751 certify 751 as the global minimum.
* Seventh.two_classes, different, test79 and no_smaller_test prove the
  complete classification within age seven and its least positive separating
  multiplier. The test is one combined miss bit evaluated at 79 times the input.
* Seventh.seventh_witness and gate3_witness check explicit rational sums.
  The first uses the residue 15 of 751^7, whose inverse modulo 19 is 14.
* Seventh.matching_residues_fail and different_residues_work disprove
  sufficiency and necessity of the two exact residues (3,10) modulo (11,19).

One way to read the result is that checking ordinary powers, even all of
them, cannot distinguish the two classes. Multiplication by 79 can. All
multipliers from 2 to 78 already have a successful decomposition themselves,
and that decomposition scales to all their multiples.
-/

/-!
# Four and five restricted first denominators for 4/n
Lean 4.19.0 and mathlib v4.19.0

Four.FourMiss and Five.Miss start from rational Egyptian-fraction equations.
A verdict is the simultaneous miss bit. The terms are finite expressions over
positive constants, products and binary powers with any number of occurrences
of x. No restrictions on the depth or on the positive input are imposed.

The first section reuses the original four gate arithmetic reduction, tower
definition, and term language. The class proofs are new. In particular this file
neither imports nor calls the previous seven-class equivalence proof.

Key results
* Lift.lift_iff states the general theorem on adjoining powers.
* Five.independent_seven and seven_realized give the four-gate index.
* Five.exact69, all69, exact75, all75 give the two five-gate indices.
* Five.four, minimum4, fourteen, minimum14 establish sharp bounds for fixed tests.
* Five.brokenTransfer, merge379 and additionBreaks give counterexamples.
* Five.shifts4 and shifts5 show that positive shifts distinguish every input.
* Five.prime_age and all_towers determine the power behaviour.

For each finite table Lean checks the closed decision using kernel reduction.
The table generators and all empirical enumeration are outside this proof.
-/

/-! ## Reach -/

namespace Four

/-- Ordered positive two-denominator representation of q / N. -/
def Hit (q N : ℕ) : Prop :=
  ∃ b c : ℕ, 0 < b ∧ 0 < c ∧ q*b*c = N*(b+c)

/-- d / N reaches r, written as a congruence to avoid division. -/
def Reach (q N r : ℕ) : Prop :=
  ∃ d : ℕ, d ∣ N*N ∧ d ≡ N*r [MOD q]

end Four

/-! ## Divisor -/

namespace Four

/-- Clearing the two uncancelled first-degree terms in the divisor identity. -/
private theorem rearrange {q N b c d e : ℕ} (hq : 0 < q)
    (hb : d + N = q*b) (hc : e + N = q*c) :
    q*b*c = N*(b+c) ↔ d*e = N*N := by
  have h : q * (q*b*c) + N*N = d*e + q * (N*(b+c)) := by
    calc
      _ = q*b * (q*c) + N*N := by ring
      _ = d*e + N*((d+N)+(e+N)) := by rw [← hb, ← hc]; ring
      _ = _ := by rw [hb, hc]; ring
  constructor
  · intro hsol
    rw [hsol] at h
    omega
  · intro hmul
    rw [hmul] at h
    exact Nat.eq_of_mul_eq_mul_left hq (by omega)

private theorem neg_iff {q N d : ℕ} (hq : 1 < q) :
    d ≡ N*(q-1) [MOD q] ↔ q ∣ d+N := by
  have hn : N*(q-1)+N ≡ 0 [MOD q] := by
    rw [← Nat.mul_succ, show (q-1).succ = q by omega]
    exact (Nat.dvd_mul_left q N).modEq_zero_nat
  constructor
  · intro h
    exact Nat.modEq_zero_iff_dvd.mp ((h.add_right N).trans hn)
  · intro h
    exact Nat.ModEq.add_right_cancel' N (h.modEq_zero_nat.trans hn.symm)

/-- A divisor congruent to -N suffices, since its partner is congruent to
-N as well when N is invertible modulo q. -/
theorem hit_iff {q N : ℕ} (hq : 1 < q) (hN : 0 < N) (hc : Nat.Coprime N q) :
    Hit q N ↔ Reach q N (q-1) := by
  constructor
  · rintro ⟨b,c,hb,hc',h⟩
    have hbq : N ≤ q*b := by
      apply Nat.le_of_lt
      apply Nat.lt_of_mul_lt_mul_right (a := c)
      rw [h, Nat.mul_add]
      exact Nat.lt_add_of_pos_left (Nat.mul_pos hN hb)
    have hcq : N ≤ q*c := by
      apply Nat.le_of_lt
      apply Nat.lt_of_mul_lt_mul_right (a := b)
      rw [show q*c*b = q*b*c by ring, h, Nat.mul_add]
      exact Nat.lt_add_of_pos_right (Nat.mul_pos hN hc')
    have hd := Nat.sub_add_cancel hbq
    have he := Nat.sub_add_cancel hcq
    refine ⟨q*b-N, ⟨q*c-N, ((rearrange (by omega) hd he).mp h).symm⟩, ?_⟩
    exact (neg_iff hq).mpr ⟨b, hd⟩
  · rintro ⟨d,⟨e,hde⟩,hd⟩
    have hdiv := (neg_iff hq).mp hd
    have hpartner : q ∣ e+N := by
      apply hc.symm.dvd_of_dvd_mul_left
      rw [show N*(e+N) = (d+N)*e by rw [Nat.mul_add, hde]; ring]
      exact dvd_mul_of_dvd_left hdiv _
    obtain ⟨b,hb⟩ := hdiv
    obtain ⟨c,hc'⟩ := hpartner
    refine ⟨b,c,?_,?_,(rearrange (by omega) hb hc').mpr hde.symm⟩
    · by_contra h
      rw [show b = 0 by omega, Nat.mul_zero] at hb
      omega
    · by_contra h
      rw [show c = 0 by omega, Nat.mul_zero] at hc'
      omega

theorem scale {q N : ℕ} (h : Hit q N) {p : ℕ} (hp : 0 < p) :
    Hit q (p*N) := by
  obtain ⟨b,c,hb,hc,hbc⟩ := h
  refine ⟨p*b,p*c,Nat.mul_pos hp hb,Nat.mul_pos hp hc,?_⟩
  calc
    _ = p*p*(q*b*c) := by ring
    _ = _ := by rw [hbc]; ring

private theorem strip_prime {p d X : ℕ} (hp : p.Prime) (hd : d ∣ p*X) :
    d ∣ X ∨ ∃ e, d = p*e ∧ e ∣ X := by
  by_cases h : p ∣ d
  · obtain ⟨e,rfl⟩ := h
    exact Or.inr ⟨e,rfl,Nat.dvd_of_mul_dvd_mul_left hp.pos hd⟩
  · exact Or.inl ((hp.coprime_iff_not_dvd.mpr h).symm.dvd_of_dvd_mul_left hd)

/-- A prime occurrence gives exactly three choices for a divisor of the square.
This argument also applies when p already divides N. -/
theorem step {q N p i : ℕ} (hp : p.Prime) (hi : p*i ≡ 1 [MOD q]) (r : ℕ) :
    Reach q (p*N) r ↔ Reach q N r ∨ Reach q N (r*p) ∨ Reach q N (r*i) := by
  have hcan := (Nat.coprime_of_mul_modEq_one i hi).symm.gcd_eq_one
  have sq : p*N*(p*N) = p*(p*(N*N)) := by ring
  have lift : p*(N*(r*i)) ≡ N*r [MOD q] := by
    rw [show p*(N*(r*i)) = p*i*(N*r) by ring]
    exact (hi.mul_right (N*r)).trans (by rw [Nat.one_mul])
  constructor
  · rintro ⟨d,hd,hr⟩
    rw [sq] at hd
    rcases strip_prime hp hd with hd' | ⟨e,rfl,he⟩
    · rcases strip_prime hp hd' with hd'' | ⟨e,rfl,he⟩
      · exact Or.inr (Or.inl ⟨d,hd'',by rw [← show p*N*r = N*(r*p) by ring]; exact hr⟩)
      · rw [Nat.mul_assoc] at hr
        exact Or.inl ⟨e,he,hr.cancel_left_of_coprime hcan⟩
    · rw [Nat.mul_assoc] at hr
      have hr' := hr.cancel_left_of_coprime hcan
      rcases strip_prime hp he with he' | ⟨f,rfl,hf⟩
      · exact Or.inl ⟨e,he',hr'⟩
      · exact Or.inr (Or.inr ⟨f,hf,(hr'.trans lift.symm).cancel_left_of_coprime hcan⟩)
  · rintro (⟨d,hd,hr⟩ | ⟨d,hd,hr⟩ | ⟨d,hd,hr⟩)
    · refine ⟨p*d,?_,?_⟩
      · rw [sq]
        exact Nat.mul_dvd_mul_left p (dvd_mul_of_dvd_right hd p)
      · rw [Nat.mul_assoc]
        exact hr.mul_left p
    · refine ⟨d,?_,?_⟩
      · rw [sq]
        exact dvd_mul_of_dvd_right (dvd_mul_of_dvd_right hd p) p
      · rw [show p*N*r = N*(r*p) by ring]
        exact hr
    · refine ⟨p*(p*d),?_,?_⟩
      · rw [sq]
        exact Nat.mul_dvd_mul_left p (Nat.mul_dvd_mul_left p hd)
      · rw [Nat.mul_assoc p N r]
        exact ((hr.mul_left p).trans lift).mul_left p

end Four

/-! ## Tables -/

/-!
A local verifier for the four fixed moduli.  Each mask encodes all possible
normalized divisor residues.  State 4 is absorbing because a solution scales.
-/
namespace Four

abbrev Stage := Fin 5
-- 0: only J, 1: at least one H outside J, 2: one T, 3: two T, 4: hit.
def subgroup (q a : ℕ) : Bool :=
  if q == 3 then a == 1
  else if q == 7 then a == 1 || a == 2 || a == 4
  else a == 1 || a == 2 || a == 4 || a == 8

def sq (a : ℕ) : Bool := a == 1 || a == 3 || a == 4 || a == 5 || a == 9
def stray (a : ℕ) : Bool := a == 2 || a == 6

def advance (q a : ℕ) (s : Stage) : Stage :=
  if s == 4 then 4 else
  if q != 11 then (if subgroup q a then 0 else 4)
  else if a == 1 then s
  else if sq a then (if s == 0 || s == 1 then 1 else 4)
  else if stray a then (if s == 0 then 2 else if s == 2 then 3 else 4)
  else 4

def run (q : ℕ) : List ℕ → Stage
  | [] => 0
  | p :: ps => advance q (p%q) (run q ps)

def mask (q : ℕ) (s : Stage) (x : ℕ) : Bool :=
  if q != 11 then subgroup q x
  else if s == 0 then x == 1 || x == 3 || x == 4
  else if s == 1 then sq x
  else if s == 2 then x == 1 || x == 2 || x == 3 || x == 4 || x == 6 || x == 7 || x == 8
  else x != 0 && x != 10

def inv (q a : ℕ) : ℕ :=
  (a ^ (if q == 3 then 1 else if q == 7 then 5 else if q == 11 then 9 else 7)) % q

def expanded (q a : ℕ) (s : Stage) (x : ℕ) : Bool :=
  mask q s x || mask q s (x * a % q) || mask q s (x * inv q a % q)

/-- A finite table is tested against all units and all query residues.
The test for a hit needs only the single residue -1. -/
abbrev Table (q : ℕ) :=
  ∀ s : Stage, s ≠ 4 →
    mask q s (q-1) = false ∧
    ∀ a : Fin q, Nat.Coprime a.val q →
      (a.val * inv q a.val)%q = 1 ∧
      (if advance q a.val s = 4 then expanded q a.val s (q-1) = true
       else ∀ x : Fin q, expanded q a.val s x.val = mask q (advance q a.val s) x.val)

set_option maxRecDepth 8192
set_option maxHeartbeats 5000000
theorem tab3 : Table 3 := by unfold Table; decide +kernel
theorem tab7 : Table 7 := by unfold Table; decide +kernel
theorem tab11 : Table 11 := by unfold Table; decide +kernel
theorem tab15 : Table 15 := by unfold Table; decide +kernel

abbrev Start (q m : ℕ) :=
 ∀ r : Fin q, (¬∀ d : Fin (m*m+1), d.val ∣ m*m → d.val%q ≠ (m*r.val)%q) ↔
    mask q 0 r.val = true

theorem start3 : Start 3 1 := by unfold Start; norm_num only [Nat.reduceMul, Nat.reduceAdd]; decide +kernel
theorem start7 : Start 7 2 := by unfold Start; norm_num only [Nat.reduceMul, Nat.reduceAdd]; decide +kernel
theorem start11 : Start 11 3 := by unfold Start; norm_num only [Nat.reduceMul, Nat.reduceAdd]; decide +kernel
theorem start15 : Start 15 4 := by unfold Start; norm_num only [Nat.reduceMul, Nat.reduceAdd]; decide +kernel
end Four

/-! ## Automaton -/

namespace Four

def Exact (q N : ℕ) (s : Stage) : Prop :=
  ∀ r : ℕ, Reach q N r ↔ mask q s (r%q) = true

def Invariant (q N : ℕ) (s : Stage) : Prop :=
  if s = 4 then Hit q N
  else N.Coprime q ∧ Exact q N s

theorem reach_mod (q N r : ℕ) : Reach q N r ↔ Reach q N (r%q) := by
  unfold Reach Nat.ModEq
  simp only [Nat.mul_mod_mod]

theorem exactStart {q m : ℕ} (hq : 1 < q) (hm : 0 < m) (hs : Start q m) :
    Exact q m 0 := by
  intro r
  rw [reach_mod, ← hs ⟨r%q, Nat.mod_lt _ (by omega)⟩]
  constructor
  · rintro ⟨d,hd,he⟩ h
    exact h ⟨d, Nat.lt_succ_of_le (Nat.le_of_dvd (Nat.mul_pos hm hm) hd)⟩ hd he
  · intro h
    by_contra he
    exact h fun d hd hd' => he ⟨d.val,hd,hd'⟩

theorem invStep {q N p : ℕ} {s : Stage} (hq : 1 < q) (hN : 0 < N)
    (hp : Nat.Prime p) (hpc : p.Coprime q) (tab : Table q)
    (ih : Invariant q N s) : Invariant q (p*N) (advance q (p%q) s) := by
  by_cases h4 : s = 4
  · subst s
    change Hit q (p*N)
    exact scale (q := q) (N := N) (by simpa [Invariant] using ih) hp.pos
  unfold Invariant at ih
  rw [if_neg h4] at ih
  have ha : (p%q).Coprime q := by
    rw [Nat.coprime_iff_gcd_eq_one, ← Nat.gcd_rec]
    exact hpc.symm.gcd_eq_one
  obtain ⟨hi, ht⟩ := (tab s h4).2 ⟨p%q,Nat.mod_lt _ (by omega)⟩ ha
  let i := inv q (p%q)
  have hi' : p*i ≡ 1 [MOD q] := by
    change p*i%q = 1%q
    rw [Nat.mod_eq_of_lt hq, ← Nat.mod_mul_mod]
    exact hi
  have hx (r : ℕ) : Reach q (p*N) r ↔ expanded q (p%q) s (r%q) = true := by
    rw [step hp hi', ih.2, ih.2, ih.2]
    unfold expanded
    simp only [Bool.or_eq_true, Nat.mod_mul_mod, Nat.mul_mod_mod, or_assoc, i]
  change (if advance q (p%q) s = 4 then expanded q (p%q) s (q-1) = true
    else ∀ x : Fin q, expanded q (p%q) s x.val = mask q (advance q (p%q) s) x.val) at ht
  have hc := Nat.coprime_mul_iff_left.mpr (And.intro hpc ih.1)
  unfold Invariant
  split <;> rename_i he
  · rw [if_pos he] at ht
    rw [hit_iff hq (Nat.mul_pos hp.pos hN) hc, hx, Nat.mod_eq_of_lt (show q - 1 < q by omega)]
    exact ht
  · rw [if_neg he] at ht
    refine ⟨hc,fun r => ?_⟩
    rw [hx, ht ⟨r%q, Nat.mod_lt _ (by omega)⟩]

abbrev Exceptional (q m : ℕ) :=
  ∀ p : ℕ, Nat.Prime p → ¬p.Coprime q →
    Hit q (p*m) ∧ ∀ s : Stage, advance q (p%q) s = 4

theorem exc3 : Exceptional 3 1 := by
  intro p hp h
  have hd := (not_not.mp (mt hp.coprime_iff_not_dvd.mpr h))
  have eq : p = 3 := ((Nat.dvd_prime (by decide : Nat.Prime 3)).mp hd).resolve_left hp.ne_one
  subst p
  exact ⟨⟨2,2,by decide,by decide,by decide⟩,by decide⟩
theorem exc7 : Exceptional 7 2 := by
  intro p hp h
  have hd := (not_not.mp (mt hp.coprime_iff_not_dvd.mpr h))
  have eq : p = 7 := ((Nat.dvd_prime (by decide : Nat.Prime 7)).mp hd).resolve_left hp.ne_one
  subst p
  exact ⟨⟨4,4,by decide,by decide,by decide⟩,by decide⟩
theorem exc11 : Exceptional 11 3 := by
  intro p hp h
  have hd := (not_not.mp (mt hp.coprime_iff_not_dvd.mpr h))
  have eq : p = 11 := ((Nat.dvd_prime (by decide : Nat.Prime 11)).mp hd).resolve_left hp.ne_one
  subst p
  exact ⟨⟨6,6,by decide,by decide,by decide⟩,by decide⟩
theorem exc15 : Exceptional 15 4 := by
  intro p hp h
  have hd : p ∣ 3 * 5 := not_not.mp (mt hp.coprime_iff_not_dvd.mpr h)
  rcases hp.dvd_mul.mp hd with h3|h5
  · have eq := ((Nat.dvd_prime (by decide : Nat.Prime 3)).mp h3).resolve_left hp.ne_one
    subst p
    exact ⟨⟨1,4,by decide,by decide,by decide⟩,by decide⟩
  · have eq := ((Nat.dvd_prime (by decide : Nat.Prime 5)).mp h5).resolve_left hp.ne_one
    subst p
    exact ⟨⟨2,4,by decide,by decide,by decide⟩,by decide⟩

def Primes (ps : List ℕ) : Prop := ∀ p ∈ ps, Nat.Prime p
theorem prod_pos {ps : List ℕ} (hp : Primes ps) : 0 < ps.prod := by
  induction ps with
  | nil => exact Nat.zero_lt_one
  | cons p ps ih =>
    exact Nat.mul_pos (hp p List.mem_cons_self).pos (ih (fun a ha => hp a (List.mem_cons_of_mem _ ha)))

theorem invariant {q m : ℕ} (hq : 1 < q) (hm : 0 < m) (hc : m.Coprime q)
    (tab : Table q) (st : Start q m) (ex : Exceptional q m)
    {ps : List ℕ} (hp : Primes ps) : Invariant q (ps.prod*m) (run q ps) := by
  induction ps with
  | nil =>
    simp only [List.prod_nil, Nat.one_mul, run]
    exact ⟨hc,exactStart hq hm st⟩
  | cons p ps ih =>
    have h := hp p List.mem_cons_self
    have hs : Primes ps := fun a ha => hp a (List.mem_cons_of_mem _ ha)
    rw [List.prod_cons, Nat.mul_assoc, run]
    by_cases hpc : p.Coprime q
    · exact invStep hq (Nat.mul_pos (prod_pos hs) hm) h hpc tab (ih hs)
    · obtain ⟨hit,eq⟩ := ex p h hpc
      rw [eq, Nat.mul_left_comm]
      exact scale hit (prod_pos hs)

theorem run_iff {q m : ℕ} (hq : 1 < q) (hm : 0 < m) (hc : m.Coprime q)
    (tab : Table q) (st : Start q m) (ex : Exceptional q m)
    {ps : List ℕ} (hp : Primes ps) : (¬Hit q (ps.prod*m)) ↔ run q ps ≠ 4 := by
  have h := invariant hq hm hc tab st ex hp
  unfold Invariant at h
  split at h <;> rename_i he
  · simp [he,h]
  · rw [hit_iff hq (Nat.mul_pos (prod_pos hp) hm) h.1, h.2,
        Nat.mod_eq_of_lt (show q - 1 < q by omega), (tab _ he).1]
    simp [he]

end Four

/-! ## Classify -/

namespace Four

/-- The three restrictions contributed by m=1,2,4. -/
def B (p : ℕ) : Prop := p % 105 ∈ ([1,4,16,46,64,79] : List ℕ)
theorem wheel (p : ℕ) : B p ↔ subgroup 3 (p%3) = true ∧
    subgroup 7 (p%7) = true ∧ subgroup 15 (p%15) = true := by
  have check : ∀ x : Fin 105, (x.val ∈ ([1,4,16,46,64,79] : List ℕ)) ↔
      subgroup 3 (x.val%3) = true ∧ subgroup 7 (x.val%7) = true ∧
        subgroup 15 (x.val%15) = true := by decide +kernel
  have h := check ⟨p%105,Nat.mod_lt _ (by decide)⟩
  simpa only [B,Nat.mod_mod_of_dvd p (by decide : 3 ∣ 105),
    Nat.mod_mod_of_dvd p (by decide : 7 ∣ 105),Nat.mod_mod_of_dvd p (by decide : 15 ∣ 105)] using h

theorem simpleRun (q : ℕ) (hq : q ≠ 11) (ps : List ℕ) :
    run q ps ≠ 4 ↔ ∀ p ∈ ps, subgroup q (p%q) = true := by
  induction ps with
  | nil => simp [run]
  | cons p ps ih =>
    simp only [run, List.forall_mem_cons, ← ih]
    by_cases h : run q ps = 4
    · simp [advance,h]
    · cases hh : subgroup q (p%q) <;> simp [advance,h,hq,hh]

def Miss (n : ℕ) := n ≠ 0 ∧ ¬Hit 3 (n*1) ∧ ¬Hit 7 (n*2) ∧ ¬Hit 11 (n*3) ∧ ¬Hit 15 (n*4)

theorem missList {ps : List ℕ} (hp : Primes ps) :
    Miss ps.prod ↔ (∀ p ∈ ps, B p) ∧ run 11 ps ≠ 4 := by
  unfold Miss
  rw [run_iff (by decide) (by decide) (by decide) tab3 start3 exc3 hp,
      run_iff (by decide) (by decide) (by decide) tab7 start7 exc7 hp,
      run_iff (by decide) (by decide) (by decide) tab11 start11 exc11 hp,
      run_iff (by decide) (by decide) (by decide) tab15 start15 exc15 hp,
      simpleRun 3 (by decide), simpleRun 7 (by decide),simpleRun 15 (by decide)]
  constructor
  · rintro ⟨_,x,y,z,w⟩
    exact ⟨fun p h => (wheel p).mpr ⟨x p h,y p h,w p h⟩,z⟩
  · rintro ⟨h,h11⟩
    have hh := fun p hx => (wheel p).mp (h p hx)
    exact ⟨(prod_pos hp).ne',fun p hx => (hh p hx).1,fun p hx => (hh p hx).2.1,
      h11,fun p hx => (hh p hx).2.2⟩

end Four

/-! ## Egyptian -/

namespace Four

def Egyptian (n m : ℕ) : Prop :=
  ∃ b c : ℕ, 0 < b ∧ 0 < c ∧
    (4 : ℚ) / n = 1 / ((n : ℚ)*m) + 1 / (b : ℚ) + 1 / (c : ℚ)

def FourMiss (n : ℕ) : Prop :=
  0 < n ∧ ∀ m : ℕ, 1 ≤ m → m ≤ 4 → ¬ Egyptian n m

theorem egyptian_iff {n m q : ℕ} (hn : 0 < n) (hm : 0 < m)
    (he : q+1 = 4*m) : Egyptian n m ↔ Hit q (n*m) := by
  have hn' : (n:ℚ) ≠ 0 := by exact_mod_cast hn.ne'
  have hm' : (m:ℚ) ≠ 0 := by exact_mod_cast hm.ne'
  have he' : (q:ℚ)+1 = 4*m := by exact_mod_cast he
  unfold Egyptian Hit
  refine exists_congr fun b => exists_congr fun c => ?_
  refine and_congr_right fun hb => and_congr_right fun hc => ?_
  have hb' : (b:ℚ) ≠ 0 := by exact_mod_cast hb.ne'
  have hc' : (c:ℚ) ≠ 0 := by exact_mod_cast hc.ne'
  have aux : (4:ℚ)/n = 1/((n:ℚ)*m) + 1/(b:ℚ) + 1/(c:ℚ) ↔
      (q:ℚ)*b*c = (n:ℚ)*m*(b+c) := by
    field_simp
    have cancel (x y : ℚ) : x*n = y*n ↔ x = y :=
      ⟨fun h => mul_right_cancel₀ hn' h,fun h => congrArg (· * (n:ℚ)) h⟩
    rw [show (4:ℚ)*(n*m*b*c) = (4*m*b*c)*n by ring,cancel]
    constructor <;> intro h <;> linarith [congrArg (fun t : ℚ => t*b*c) he']
  rw [aux]
  norm_cast

theorem original (n : ℕ) : FourMiss n ↔ Miss n := by
  constructor
  · rintro ⟨hn,h⟩
    exact ⟨hn.ne',
      mt (egyptian_iff hn (by decide) (by decide)).mpr (h 1 (by decide) (by decide)),
      mt (egyptian_iff hn (by decide) (by decide)).mpr (h 2 (by decide) (by decide)),
      mt (egyptian_iff hn (by decide) (by decide)).mpr (h 3 (by decide) (by decide)),
      mt (egyptian_iff hn (by decide) (by decide)).mpr (h 4 (by decide) (by decide))⟩
  · rintro ⟨hn,h1,h2,h3,h4⟩
    have h := Nat.pos_of_ne_zero hn
    refine ⟨h,fun m hm hl => ?_⟩
    rcases (show m=1 ∨ m=2 ∨ m=3 ∨ m=4 by omega) with rfl|rfl|rfl|rfl
    · exact mt (egyptian_iff h hm (by decide : 3+1=4*1)).mp h1
    · exact mt (egyptian_iff h hm (by decide : 7+1=4*2)).mp h2
    · exact mt (egyptian_iff h hm (by decide : 11+1=4*3)).mp h3
    · exact mt (egyptian_iff h hm (by decide : 15+1=4*4)).mp h4

/-- A tower of height zero has value 1. Height two is p^p. -/
def tower (p : ℕ) : ℕ → ℕ
  | 0 => 1
  | h+1 => p ^ tower p h

theorem tower_pos {p : ℕ} (hp : 0 < p) (h : ℕ) : 0 < tower p h := by
  cases h with
  | zero => exact Nat.one_pos
  | succ h => exact Nat.pow_pos hp

theorem tower_ge {p : ℕ} (hp : 0 < p) (h : ℕ) : p ≤ tower p (h+1) := by
  simpa [tower] using Nat.pow_le_pow_right hp (show 1 ≤ tower p h from tower_pos hp h)

/-- Products and powers of positive constants and a variable. The variable
may occur any number of times, in particular on both sides of a power. -/
inductive Term where
  | var
  | const (v : ℕ) (pos : 0 < v)
  | prod (left right : Term)
  | power (base exponent : Term)

def Term.eval (x : ℕ) : Term → ℕ
  | .var => x
  | .const v _ => v
  | .prod u v => u.eval x * v.eval x
  | .power u v => u.eval x ^ v.eval x

theorem Term.positive (t : Term) {x : ℕ} (hx : 0 < x) : 0 < t.eval x := by
  induction t with
  | var => exact hx
  | const v hv => exact hv
  | prod _ _ l r => exact Nat.mul_pos l r
  | power _ _ l _ => exact Nat.pow_pos l

def ExprEq (a b : ℕ) : Prop := ∀ t : Term, FourMiss (t.eval a) ↔ FourMiss (t.eval b)

end Four

/-! ## Lift -/

/-!
A general threshold lemma for arbitrary observations on positive integers.
For the two applications the thresholds are 3 and 7. No arithmetic table
or special property of Egyptian fractions enters the induction.
-/
namespace Lift
open Four (Term)

def Context (M : ℕ → Prop) (a b : ℕ) : Prop :=
  ∀ k : ℕ, 0 < k → (M (k*a) ↔ M (k*b))

def Same (M : ℕ → Prop) (a b : ℕ) : Prop :=
  ∀ t : Term, M (t.eval a) ↔ M (t.eval b)

def Stable (M : ℕ → Prop) (r : ℕ) : Prop :=
  ∀ a : ℕ, 0 < a → Context M (a^r) (a^(r+1))

def Last (M : ℕ → Prop) (r : ℕ) : Prop :=
  ∃ w u : ℕ, 0 < w ∧ 0 < u ∧ ¬ (M (w*u^(r-1)) ↔ M (w*u^r))

variable {M : ℕ → Prop} {r a b c d : ℕ}

theorem Context.symm (h : Context M a b) : Context M b a := fun k hk => (h k hk).symm
theorem Context.trans (h : Context M a b) (h' : Context M b c) : Context M a c :=
  fun k hk => (h k hk).trans (h' k hk)

theorem Context.prod (h : Context M a b) (g : Context M c d)
    (hb : 0 < b) (hc : 0 < c) : Context M (a*c) (b*d) := by
  intro k hk
  rw [← Nat.mul_assoc k b d, ← g (k*b) (Nat.mul_pos hk hb),
      Nat.mul_comm a c, ← Nat.mul_assoc, h (k*c) (Nat.mul_pos hk hc)]
  rw [Nat.mul_assoc,Nat.mul_assoc,Nat.mul_comm c b]

theorem Context.pow (h : Context M a b) (ha : 0 < a) (hb : 0 < b) (e : ℕ) :
    Context M (a^e) (b^e) := by
  induction e with
  | zero => simp [Context]
  | succ e ih =>
    rw [pow_succ,pow_succ]
    exact ih.prod h (Nat.pow_pos hb) ha

theorem plateau (u : Stable M r) (ha : 0 < a) (e : ℕ) (he : r ≤ e) :
    Context M (a^r) (a^e) := by
  induction e,he using Nat.le_induction with
  | base => exact fun _ _ => Iff.rfl
  | succ i _ ih =>
    rw [pow_succ]
    have h := u a ha
    rw [pow_succ] at h
    exact h.trans (ih.prod (fun _ _ => Iff.rfl) (Nat.pow_pos ha) ha)

private theorem trunc_prod (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hd : 0 < d)
    (x : min a r = min b r) (y : min c r = min d r) : min (a*c) r = min (b*d) r := by
  have la := Nat.le_mul_of_pos_right a hc
  have lb := Nat.le_mul_of_pos_right b hd
  have lc := Nat.le_mul_of_pos_left c ha
  have ld := Nat.le_mul_of_pos_left d hb
  by_cases p : a = b
  · by_cases q : c = d
    · rw [p,q]
    · omega
  · omega

private theorem trunc_pow (ha : 0 < a) (hb : 0 < b) (hc : 0 < c) (hd : 0 < d)
    (x : min a r = min b r) (y : min c r = min d r) : min (a^c) r = min (b^d) r := by
  by_cases p : a = b
  · subst b
    by_cases q : c = d
    · rw [q]
    by_cases z : a = 1
    · simp [z]
    have h1 := Nat.lt_pow_self (a:=a) (n:=c) (by omega)
    have h2 := Nat.lt_pow_self (a:=a) (n:=d) (by omega)
    omega
  · have h1 : a ≤ a^c := by simpa using Nat.pow_le_pow_right ha (show 1 ≤ c from hc)
    have h2 : b ≤ b^d := by simpa using Nat.pow_le_pow_right hb (show 1 ≤ d from hd)
    omega

theorem transport (u : Stable M r) (ha : 0 < a) (hb : 0 < b) (h : Context M a b)
    (e : min a r = min b r) (t : Term) :
    Context M (t.eval a) (t.eval b) ∧ min (t.eval a) r = min (t.eval b) r := by
  induction t with
  | var => exact ⟨h,e⟩
  | const v hv => exact ⟨fun _ _ => Iff.rfl,rfl⟩
  | prod l z il iz =>
    exact ⟨il.1.prod iz.1 (l.positive hb) (z.positive ha),
      trunc_prod (l.positive ha) (l.positive hb) (z.positive ha) (z.positive hb) il.2 iz.2⟩
  | power l z il iz =>
    refine ⟨?_,trunc_pow (l.positive ha) (l.positive hb) (z.positive ha) (z.positive hb) il.2 iz.2⟩
    simp only [Term.eval]
    have g := il.1.pow (l.positive ha) (l.positive hb) (z.eval a)
    by_cases eq : z.eval a = z.eval b
    · rwa [← eq]
    have v := iz.2
    exact g.trans ((plateau u (l.positive hb) (z.eval a) (by omega)).symm.trans
      (plateau u (l.positive hb) (z.eval b) (by omega)))

theorem lift_iff (u : Stable M r) (v : Last M r) (ha : 0 < a) (hb : 0 < b) :
    Same M a b ↔ Context M a b ∧ min a r = min b r := by
  constructor
  · intro h
    refine ⟨fun k hk => h (.prod (.const k hk) .var),?_⟩
    obtain ⟨w,z,hw,hz,f⟩ := v
    have test (t : ℕ) : M (w*z^(a+t)) ↔ M (w*z^(b+t)) := by
      rw [pow_add,pow_add]
      exact h (.prod (.const w hw) (.prod (.power (.const z hz) .var)
        (.const (z^t) (Nat.pow_pos hz))))
    by_cases lt : min a r < min b r
    · have g := test (r-1-a)
      rw [show a+(r-1-a) = r-1 by omega] at g
      exact (f (g.trans ((plateau u hz _ (by omega) w hw).symm))).elim
    by_cases gt : min b r < min a r
    · have g := test (r-1-b)
      rw [show b+(r-1-b) = r-1 by omega] at g
      exact (f (g.symm.trans ((plateau u hz _ (by omega) w hw).symm))).elim
    omega
  · rintro ⟨h,e⟩ t
    simpa using (transport u ha hb h e t).1 1 (by decide)

def splitCode {d : ℕ} (r : ℕ) (C : ℕ → Fin d) (x : ℕ) : Fin (d + (r-1)) :=
  if h : 0 < x ∧ x < r then ⟨d+(x-1),by omega⟩ else ⟨(C x).val,by have := (C x).isLt; omega⟩

theorem split_iff {k : ℕ} (C : ℕ → Fin k) (ha : 0 < a) (hb : 0 < b) :
    splitCode r C a = splitCode r C b ↔ C a = C b ∧ min a r = min b r := by
  have h1 := (C a).isLt
  have h2 := (C b).isLt
  unfold splitCode
  split_ifs <;> simp only [Fin.ext_iff]
  · constructor
    · intro e
      have eq : a = b := by omega
      subst b
      exact ⟨rfl,rfl⟩
    · intro e
      omega
  all_goals omega

theorem realize {k : ℕ} {C : ℕ → Fin k} (hr : 1 ≤ r)
    (large : ∀ i, ∃ n, r ≤ n ∧ C n = i) (j : Fin (k+(r-1))) :
    ∃ x, 0 < x ∧ splitCode r C x = j := by
  by_cases p : j.val < k
  · obtain ⟨n,hn,h⟩ := large ⟨j.val,p⟩
    refine ⟨n,by omega,?_⟩
    rw [splitCode,dif_neg (by omega)]
    apply Fin.ext
    exact congrArg (fun i : Fin k => i.val) h
  · have hj := j.isLt
    refine ⟨j.val-k+1,by omega,?_⟩
    rw [splitCode,dif_pos (by omega)]
    apply Fin.ext
    simp only [Fin.val_mk]
    omega
end Lift

/-! ## Old -/

/-!
Recompute the four-gate quotient from the gate residue criterion. The new
proof does not call the old Context, Expressions or Tower theorems.
-/
namespace Five
open Four (Stage)
def op4 (s t : Stage) : Stage :=
  if s == 0 then t else if t == 0 then s else if s == 1 && t == 1 then 1
  else if s == 2 && t == 2 then 3 else 4

theorem assoc4 : ∀ a b c : Stage, op4 (op4 a b) c = op4 a (op4 b c) := by decide +kernel
theorem comm4 : ∀ a b : Stage, op4 a b = op4 b a := by decide +kernel
theorem dead4 : ∀ a : Stage, op4 a 4 = 4 := by decide +kernel
theorem zero4 (a : Stage) : op4 0 a = a := rfl
def letter (p : ℕ) : Stage :=
  if p%105 ∈ ([1,4,16,46,64,79] : List ℕ) then Four.advance 11 (p%11) 0 else 4
def read4 : List ℕ → Stage
  | [] => 0
  | p::ps => op4 (letter p) (read4 ps)

theorem read4_spec (ps : List ℕ) : read4 ps ≠ 4 ↔
    (∀ p ∈ ps, Four.B p) ∧ Four.run 11 ps ≠ 4 := by
  have act : ∀ i : Fin 11, ∀ s : Stage,
      op4 (Four.advance 11 i.val 0) s = Four.advance 11 i.val s := by decide +kernel
  have aux (xs : List ℕ) :
      ((∀ p ∈ xs, Four.B p) ∧ read4 xs = Four.run 11 xs) ∨
      (¬(∀ p ∈ xs, Four.B p) ∧ read4 xs = 4) := by
    induction xs with
    | nil => exact .inl ⟨by simp,rfl⟩
    | cons p l ih =>
      simp only [List.forall_mem_cons,read4,Four.run]
      rcases ih with ⟨h,e⟩|⟨h,e⟩
      · by_cases g : Four.B p
        · refine .inl ⟨⟨g,h⟩,?_⟩
          unfold Four.B at g
          rw [letter,if_pos g,e]
          exact act ⟨p%11,Nat.mod_lt _ (by decide)⟩ _
        · refine .inr ⟨fun q => g q.1,?_⟩
          unfold Four.B at g
          rw [letter,if_neg g,comm4,dead4]
      · exact .inr ⟨fun q => h q.2, by rw [e,dead4]⟩
  rcases aux ps with ⟨h,e⟩|⟨h,e⟩
  · rw [e, and_iff_right h]
  · exact iff_of_false (fun u => u e) (fun u => h u.1)

theorem read4_perm {xs ys : List ℕ} (h : xs.Perm ys) : read4 xs = read4 ys := by
  induction h with
  | nil => rfl
  | cons _ _ ih => exact congrArg (op4 _) ih
  | swap x y l =>
    simp only [read4,← assoc4]
    rw [comm4 (letter y) (letter x)]
  | trans _ _ ih jh => exact ih.trans jh

theorem read4_append (xs ys : List ℕ) : read4 (xs++ys) = op4 (read4 xs) (read4 ys) := by
  induction xs with
  | nil => rfl
  | cons _ _ ih => simp only [List.cons_append,read4,ih,assoc4]

def b4 (n : ℕ) : Stage := read4 n.primeFactorsList

theorem mult4 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) : b4 (a*b) = op4 (b4 a) (b4 b) :=
  (read4_perm (Nat.perm_primeFactorsList_mul ha.ne' hb.ne')).trans (read4_append _ _)

theorem miss4 {a : ℕ} (ha : 0 < a) : Four.FourMiss a ↔ b4 a ≠ 4 := by
  have hp : Four.Primes a.primeFactorsList := fun _ h => Nat.prime_of_mem_primeFactorsList h
  have h := (Four.missList hp).trans (read4_spec _).symm
  rw [Nat.prod_primeFactorsList ha.ne'] at h
  exact (Four.original _).trans h

theorem prime4 {p : ℕ} (hp : Nat.Prime p) : b4 p = letter p := by
  rw [b4,Nat.primeFactorsList_prime hp,read4,read4,comm4,zero4]

theorem stable4 {a : ℕ} (ha : 0 < a) : b4 (a^3) = b4 (a^4) := by
  have h : ∀ i : Stage, op4 (op4 i i) i = op4 (op4 (op4 i i) i) i := by decide +kernel
  rw [show 4 = 3+1 from rfl,pow_succ a 3,mult4 (Nat.pow_pos ha) ha,
    pow_succ a 2,mult4 (Nat.pow_pos ha) ha,pow_two,mult4 ha ha]
  exact h _

theorem stable4later {a : ℕ} (ha : 0 < a) (e : ℕ) (he : 3 ≤ e) : b4 (a^e) = b4 (a^(e+1)) := by
  induction e,he using Nat.le_induction with
  | base => exact stable4 ha
  | succ i _ ih =>
    rw [pow_succ a (i+1),mult4 (Nat.pow_pos ha) ha,← ih,← mult4 (Nat.pow_pos ha) ha,← pow_succ]
    exact ih

theorem probes4 : ∀ s t : Stage,
    (s ≠ 4 ↔ t ≠ 4) → (op4 2 s ≠ 4 ↔ op4 2 t ≠ 4) →
    (op4 1 s ≠ 4 ↔ op4 1 t ≠ 4) → s = t := by decide +kernel

theorem mulTests4 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    Lift.Context Four.FourMiss a b ↔ b4 a = b4 b := by
  constructor
  · intro e
    have h (k : ℕ) (hk : 0 < k) := e k hk
    have p := h 79 (by decide)
    have q := h 379 (by decide)
    have z : Four.FourMiss a ↔ Four.FourMiss b := by simpa using e 1 (by decide)
    rw [miss4 ha,miss4 hb] at z
    rw [miss4 (Nat.mul_pos (by decide) ha),miss4 (Nat.mul_pos (by decide) hb),
      mult4 (by decide) ha,mult4 (by decide) hb,prime4 (by decide +kernel : Nat.Prime 79)] at p
    rw [miss4 (Nat.mul_pos (by decide) ha),miss4 (Nat.mul_pos (by decide) hb),
      mult4 (by decide) ha,mult4 (by decide) hb,prime4 (by decide +kernel : Nat.Prime 379)] at q
    exact probes4 _ _ z p q
  · intro e k hk
    rw [miss4 (Nat.mul_pos hk ha),miss4 (Nat.mul_pos hk hb),mult4 hk ha,mult4 hk hb,e]

theorem last4 : Lift.Last Four.FourMiss 3 := by
  refine ⟨1,79,by decide,by decide,?_⟩
  rw [one_mul,one_mul,miss4 (by decide),miss4 (by decide)]
  simp only [b4,(by decide +kernel : Nat.Prime 79).primeFactorsList_pow]
  decide +kernel

def sevenAgain : ℕ → Fin 7 := Lift.splitCode 3 b4

theorem independent_seven {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    Four.ExprEq a b ↔ sevenAgain a = sevenAgain b := by
  have s : Lift.Stable Four.FourMiss 3 := fun _ h =>
    (mulTests4 (Nat.pow_pos h) (Nat.pow_pos h)).mpr (stable4 h)
  exact (Lift.lift_iff s last4 ha hb).trans
    (((mulTests4 ha hb).and Iff.rfl).trans (Lift.split_iff b4 ha hb).symm)

theorem seven_realized (j : Fin 7) : ∃ a, 0 < a ∧ sevenAgain a = j := by
  apply Lift.realize (by decide : 1 ≤ 3) (C:=b4) _ j
  intro i
  fin_cases i
  · exact ⟨331,by decide,(prime4 (by decide +kernel : Nat.Prime 331)).trans (by decide)⟩
  · exact ⟨379,by decide,(prime4 (by decide +kernel : Nat.Prime 379)).trans (by decide)⟩
  · exact ⟨79,by decide,(prime4 (by decide +kernel : Nat.Prime 79)).trans (by decide)⟩
  · exact ⟨79*79,by decide,(mult4 (by decide : 0 < 79) (by decide : 0 < 79)).trans
      (by rw [prime4 (by decide +kernel : Nat.Prime 79)]; decide)⟩
  · exact ⟨3,by decide,(prime4 (by decide +kernel : Nat.Prime 3)).trans (by decide)⟩
end Five

/-! ## Gate19 -/

/-!
Gate five alone concerns the binary fraction 19/(5n). Its live states
are 17 masks of normalized residues of divisors of (5n)^2. State 17
means a hit has already occurred. The two packed constants are speculative
data until verified by the exhaustive kernel proofs below.
-/
namespace Five

abbrev S := Fin 18

/-- Row-major lookup. Five bits per entry, 19 prime residues per state.
The mask bits are indexed by 19 times the state plus the residue. -/
def nextTable : ℕ :=
  0x46318c6318c6318c5298c6118c6318c5314c5318c6314be318c6314c6318c6318c531746298c62e8c6298c6318ba2d8c6318c6318ae318c5298ad918c6318c6314c6318c6314ae318c6318a62c8a6315ae2c546318c6318c6318c6318c6298c6298c62b8aa2b8a58c8a911894b18ba2589625294ae89e318c6314c22c8c2317bd2c346252c63189625894a52c6258c4a58c6312acb1294a58ac91894b18c5e5515e52909150e31746316a629726318c5a9146315c629645116456a525018c4e48c446284e62906310411
def maskTable : ℕ :=
  0x33ffe3eafcbfef97ddd13dfe3fbfc4d5f9ffff11576415640d4f98579108f2200e43c4e80a9b00032

def step19 (a : ℕ) (s : S) : S :=
  if s == 17 then 17
  else ⟨((nextTable >>> (95*s.val + 5*a)) % 32) % 18, Nat.mod_lt _ (by decide)⟩

def run19 : List ℕ → S
  | [] => 0
  | p :: ps => step19 (p%19) (run19 ps)

theorem step19_dead (a : ℕ) : step19 a 17 = 17 := rfl

def bit19 (s : S) (x : ℕ) : Bool :=
  (maskTable >>> (19*s.val + x)) % 2 == 1

def inv19 (a : ℕ) := a^17 % 19

def expanded19 (a : ℕ) (s : S) (x : ℕ) : Bool :=
  bit19 s x || bit19 s (x*a % 19) || bit19 s (x*inv19 a % 19)

set_option maxRecDepth 8192 in
set_option maxHeartbeats 8000000 in
theorem table19 :
    ∀ s : S, s ≠ 17 →
      bit19 s 18 = false ∧
      ∀ a : Fin 19, Nat.Coprime a.val 19 →
        (a.val * inv19 a.val)%19 = 1 ∧
        (if step19 a.val s = 17 then expanded19 a.val s 18 = true
         else ∀ x : Fin 19, expanded19 a.val s x.val = bit19 (step19 a.val s) x.val) := by
  decide +kernel

set_option maxRecDepth 8192 in
theorem start19 :
    ∀ r : Fin 19, (¬∀ d : Fin 26, d.val ∣ 5*5 → d.val%19 ≠ (5*r.val)%19) ↔
      bit19 0 r.val = true := by
  decide +kernel

/-- The exact normalized divisor mask, including the empty factorization. -/
private def Exact19 (N : ℕ) (s : S) : Prop :=
  ∀ r : ℕ, Four.Reach 19 N r ↔ bit19 s (r % 19) = true

private def Inv19 (N : ℕ) (s : S) : Prop :=
  if s = 17 then Four.Hit 19 N else N.Coprime 19 ∧ Exact19 N s

private theorem initial19 : Exact19 5 0 := by
  intro r
  rw [Four.reach_mod, ← start19 ⟨r%19,Nat.mod_lt _ (by decide)⟩]
  constructor
  · rintro ⟨d,hd,he⟩ h
    exact h ⟨d, Nat.lt_succ_of_le (Nat.le_of_dvd (by decide : 0 < 5*5) hd)⟩ hd he
  · intro h
    by_contra he
    exact h fun d hd hd' => he ⟨d.val,hd,hd'⟩

private theorem extend19 {N p : ℕ} {s : S} (hN : 0 < N)
    (hp : Nat.Prime p) (hpc : p.Coprime 19)
    (ih : Inv19 N s) : Inv19 (p*N) (step19 (p%19) s) := by
  by_cases hd : s = 17
  · subst s
    exact Four.scale (q := 19) (N := N) (by simpa [Inv19] using ih) hp.pos
  unfold Inv19 at ih
  rw [if_neg hd] at ih
  have ha : (p%19).Coprime 19 := by
    rw [Nat.coprime_iff_gcd_eq_one, ← Nat.gcd_rec]
    exact hpc.symm.gcd_eq_one
  obtain ⟨hi, ht⟩ := (table19 s hd).2 ⟨p%19,Nat.mod_lt _ (by decide)⟩ ha
  let i := inv19 (p%19)
  have hi' : p*i ≡ 1 [MOD 19] := by
    change p*i%19 = 1%19
    rw [Nat.mod_eq_of_lt (by decide : 1 < 19), ← Nat.mod_mul_mod]
    exact hi
  have hx (r : ℕ) : Four.Reach 19 (p*N) r ↔ expanded19 (p%19) s (r%19) = true := by
    rw [Four.step hp hi', ih.2, ih.2, ih.2]
    unfold expanded19
    simp only [Bool.or_eq_true, Nat.mod_mul_mod, Nat.mul_mod_mod, or_assoc, i]
  change (if step19 (p%19) s = 17 then expanded19 (p%19) s 18 = true
    else ∀ x : Fin 19, expanded19 (p%19) s x.val = bit19 (step19 (p%19) s) x.val) at ht
  have hc := Nat.coprime_mul_iff_left.mpr (And.intro hpc ih.1)
  unfold Inv19
  split <;> rename_i he
  · rw [if_pos he] at ht
    rw [Four.hit_iff (by decide) (Nat.mul_pos hp.pos hN) hc, hx]
    exact ht
  · rw [if_neg he] at ht
    refine ⟨hc,fun r => ?_⟩
    rw [hx, ht ⟨r%19, Nat.mod_lt _ (by decide)⟩]

private theorem invariant19 {ps : List ℕ} (hp : Four.Primes ps) :
    Inv19 (ps.prod*5) (run19 ps) := by
  induction ps with
  | nil =>
    simp only [List.prod_nil, Nat.one_mul, run19]
    exact ⟨by decide,initial19⟩
  | cons p ps ih =>
    have h := hp p List.mem_cons_self
    have hs : Four.Primes ps := fun a ha => hp a (List.mem_cons_of_mem _ ha)
    rw [List.prod_cons, Nat.mul_assoc, run19]
    by_cases hpc : p.Coprime 19
    · exact extend19 (Nat.mul_pos (Four.prod_pos hs) (by decide)) h hpc (ih hs)
    · have eq : p = 19 := ((Nat.dvd_prime (by decide : Nat.Prime 19)).mp
        (not_not.mp (mt h.coprime_iff_not_dvd.mpr hpc))).resolve_left h.ne_one
      subst p
      have dd : ∀ s : S, step19 (19%19) s = 17 := by decide +kernel
      have hit : Four.Hit 19 (19*5) := ⟨10,10,by decide,by decide,by decide⟩
      rw [dd, Nat.mul_left_comm]
      exact Four.scale hit (Four.prod_pos hs)

/-- Gate five misses exactly when state 17 has not been reached. -/
theorem gate19 {ps : List ℕ} (hp : Four.Primes ps) :
    (¬ Four.Hit 19 (ps.prod*5)) ↔ run19 ps ≠ 17 := by
  have h := invariant19 hp
  unfold Inv19 at h
  split at h <;> rename_i he
  · simp [he,h]
  · rw [Four.hit_iff (by decide) (Nat.mul_pos (Four.prod_pos hp) (by decide)) h.1, h.2,
        Nat.mod_eq_of_lt (by decide : 19 - 1 < 19), (table19 _ he).1]
    simp [he]

end Five

/-! ## Mon19 -/

/-!
Multiplication in the eighteen-state quotient for the fifth gate.
The packed table is checked against insertion of every prime residue.
-/
namespace Five

/-- A row-major array of 18 by 18 entries, each five bits wide. -/
def productTable19 : ℕ :=
  0x8c6318c6318c6318c6318c6318c6318c6318c6314c6308c6318c6318c6298c6314be318c6318c6318c6318a62e8c6314c6318c5318c62e8b6318c6318c6298c6314c56c8c6318c6318c6318c6314ae318c6318a62b8a6315c58a8c6318c6318c6318c6318a6318c6298ae2c8ae29645488c6314c6318c4b1294ae89e314c6318a62b8c2317a5868c6318c6318c4b1294b1896318c6318c6292c4a52c5648a6318a62b8b0af2949150e318a5d18c631726318b5228c5318ad2c8aa2c8ad49406307b9ac5a928398a418820

def op19 (s t : S) : S :=
  ⟨((productTable19 >>> (90*s.val + 5*t.val)) % 32) % 18, Nat.mod_lt _ (by decide)⟩

def b19 (n : ℕ) : S := run19 n.primeFactorsList

theorem zero19 (s : S) : op19 0 s = s := by
  exact (by decide +kernel : ∀ t : S, op19 0 t = t) s

theorem dead19 (s : S) : op19 s 17 = 17 := by
  exact (by decide +kernel : ∀ t : S, op19 t 17 = 17) s

theorem comm19 : ∀ s t : S, op19 s t = op19 t s := by decide +kernel

theorem insert19 : ∀ a : Fin 19, ∀ s : S, step19 a.val s = op19 (step19 a.val 0) s := by
  decide +kernel

set_option maxRecDepth 8192 in
set_option maxHeartbeats 8000000 in
theorem assoc19 : ∀ r s t : S, op19 (op19 r s) t = op19 r (op19 s t) := by
  decide +kernel

/-- Different states have different continuations, using only live tests. -/
theorem sep19 (s t : S)
    (h : ∀ u : S, u ≠ 17 → (op19 u s ≠ 17 ↔ op19 u t ≠ 17)) : s = t := by
  have tab : ∀ i j : S, (∀ u : S, u ≠ 17 → (op19 u i ≠ 17 ↔ op19 u j ≠ 17)) → i = j := by
    decide +kernel
  exact tab s t h

private theorem run19_cons (a : ℕ) (l : List ℕ) :
    run19 (a :: l) = op19 (step19 (a%19) 0) (run19 l) :=
  insert19 ⟨a%19,Nat.mod_lt _ (by decide)⟩ (run19 l)

theorem run19_perm {l k : List ℕ} (h : l.Perm k) : run19 l = run19 k := by
  induction h with
  | nil => rfl
  | cons _ _ ih => rw [run19_cons, run19_cons, ih]
  | swap a b _ =>
    simp only [run19_cons, ← assoc19]
    rw [comm19 (step19 (b%19) 0) (step19 (a%19) 0)]
  | trans _ _ h₁ h₂ => exact h₁.trans h₂

theorem run19_append (l k : List ℕ) : run19 (l ++ k) = op19 (run19 l) (run19 k) := by
  induction l with
  | nil => exact (zero19 _).symm
  | cons a l ih => rw [List.cons_append, run19_cons, run19_cons, ih, assoc19]

theorem mult19 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    b19 (a*b) = op19 (b19 a) (b19 b) :=
  (run19_perm (Nat.perm_primeFactorsList_mul ha.ne' hb.ne')).trans (run19_append _ _)

def pow19 (s : S) : ℕ → S
  | 0 => 0
  | n+1 => op19 s (pow19 s n)

theorem pow19_eq {a : ℕ} (ha : 0 < a) (e : ℕ) : b19 (a^e) = pow19 (b19 a) e := by
  induction e with
  | zero => simp only [pow_zero,b19,Nat.primeFactorsList_one,run19,pow19]
  | succ e ih => rw [pow_succ', mult19 ha (Nat.pow_pos ha), ih, pow19]

theorem stable19 {a : ℕ} (ha : 0 < a) : b19 (a^7) = b19 (a^8) := by
  have tab : ∀ s : S, pow19 s 7 = pow19 s 8 := by decide +kernel
  rw [pow19_eq ha, pow19_eq ha, tab]

end Five

/-! ## Joint -/

namespace Five
open Four (Stage)

/-- Only the five specified initial denominators are tested. -/
def Miss (n : ℕ) : Prop :=
  0 < n ∧ ∀ m : ℕ, 1 ≤ m → m ≤ 5 → ¬ Four.Egyptian n m

theorem prime19 {p : ℕ} (hp : Nat.Prime p) : b19 p = step19 (p%19) 0 := by
  rw [b19,Nat.primeFactorsList_prime hp]; rfl

theorem gateSpec {n : ℕ} (hn : 0 < n) : ¬ Four.Egyptian n 5 ↔ b19 n ≠ 17 := by
  have h := gate19 (ps:=n.primeFactorsList) (fun _ hp => Nat.prime_of_mem_primeFactorsList hp)
  rw [Nat.prod_primeFactorsList hn.ne'] at h
  rw [Four.egyptian_iff hn (by decide) (by decide : 19+1=4*5)]
  exact h

theorem spec {n : ℕ} (hn : 0 < n) : Miss n ↔ b4 n ≠ 4 ∧ b19 n ≠ 17 := by
  rw [← miss4 hn,← gateSpec hn]
  constructor
  · intro h
    exact ⟨⟨hn,fun m u v => h.2 m u (by omega)⟩,h.2 5 (by decide) (by decide)⟩
  · rintro ⟨g,h⟩
    refine ⟨hn,fun m u v => ?_⟩
    by_cases z : m = 5
    · exact z.symm ▸ h
    · exact g.2 m u (by omega)

theorem prod_spec {k a : ℕ} (hk : 0 < k) (ha : 0 < a) :
    Miss (k*a) ↔ op4 (b4 k) (b4 a) ≠ 4 ∧ op19 (b19 k) (b19 a) ≠ 17 := by
  rw [spec (Nat.mul_pos hk ha),mult4 hk ha,mult19 hk ha]

theorem down (a b : ℕ) (ha : 0 < a) (_hb : 0 < b) (d : a ∣ b) (h : Miss b) : Miss a := by
  obtain ⟨k,rfl⟩ := d
  have hk : 0 < k := Nat.pos_of_ne_zero (mul_ne_zero_iff.mp h.1.ne').2
  rw [Nat.mul_comm, prod_spec hk ha] at h
  rw [spec ha]
  exact ⟨fun e => h.1 (by rw [e,dead4]),fun e => h.2 (by rw [e,dead19])⟩

def pack (s : Stage) (t : S) : Fin 69 :=
  if h : s.val < 4 ∧ t.val < 17 then ⟨17*s.val+t.val,by omega⟩ else 68

def code (a : ℕ) : Fin 69 := pack (b4 a) (b19 a)

theorem packEq {s u : Stage} {t v : S} :
    pack s t = pack u v ↔
      ((s = 4 ∨ t = 17) ∧ (u = 4 ∨ v = 17)) ∨ (s = u ∧ t = v) := by
  exact (by decide +kernel : ∀ i j : Stage, ∀ k l : S,
    pack i k = pack j l ↔
      ((i = 4 ∨ k = 17) ∧ (j = 4 ∨ l = 17)) ∨ (i = j ∧ k = l)) s u t v

theorem code_ctx {a b : ℕ} (ha : 0 < a) (hb : 0 < b) (e : code a = code b) :
    Lift.Context Miss a b := by
  intro k hk
  rw [prod_spec hk ha,prod_spec hk hb]
  have dead (s : Stage) (t : S) (h : s = 4 ∨ t = 17) :
      ¬(op4 (b4 k) s ≠ 4 ∧ op19 (b19 k) t ≠ 17) := by
    rcases h with rfl|rfl
    · exact fun h => h.1 (dead4 _)
    · exact fun h => h.2 (dead19 _)
  rcases packEq.mp e with ⟨p,q⟩|⟨p,q⟩
  · exact iff_of_false (dead _ _ p) (dead _ _ q)
  · rw [p,q]

/-- Two prime tests isolate the old coordinate. Six isolate the residue mask
modulo 19. The remaining test checks whether the base already hits. -/
def probes : List ℕ := [1,2851,4789,22639,991,4621,14389,331,4159]

theorem positive_probes : ∀ k ∈ probes, 0 < k := by
  simp [probes]

private theorem smallPrime (p : ℕ) (h : 2 ≤ p) (b : p < 151*151)
    (f : ∀ d : Fin 151, 2 ≤ d.val → ¬ d.val ∣ p) : Nat.Prime p :=
  Nat.prime_def_le_sqrt.mpr ⟨h,fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

theorem label2851 : b4 2851 = 2 ∧ b19 2851 = 0 := by
  have h : Nat.Prime 2851 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label4789 : b4 4789 = 1 ∧ b19 4789 = 0 := by
  have h : Nat.Prime 4789 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label22639 : b4 22639 = 0 ∧ b19 22639 = 1 := by
  have h : Nat.Prime 22639 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label991 : b4 991 = 0 ∧ b19 991 = 2 := by
  have h : Nat.Prime 991 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label4621 : b4 4621 = 0 ∧ b19 4621 = 3 := by
  have h : Nat.Prime 4621 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label14389 : b4 14389 = 0 ∧ b19 14389 = 4 := by
  have h : Nat.Prime 14389 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label4951 : b4 4951 = 0 ∧ b19 4951 = 5 := by
  have h : Nat.Prime 4951 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label331 : b4 331 = 0 ∧ b19 331 = 6 := by
  have h : Nat.Prime 331 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label4159 : b4 4159 = 0 ∧ b19 4159 = 7 := by
  have h : Nat.Prime 4159 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label8779 : b4 8779 = 0 ∧ b19 8779 = 0 := by
  have h : Nat.Prime 8779 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label751 : b4 751 = 1 ∧ b19 751 = 1 := by
  have h : Nat.Prime 751 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label79 : b4 79 = 2 ∧ b19 79 = 2 := by
  have h : Nat.Prime 79 := by decide +kernel
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label211 : b4 211 = 2 ∧ b19 211 = 1 := by
  have h : Nat.Prime 211 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label541 : b4 541 = 2 ∧ b19 541 = 7 := by
  have h : Nat.Prime 541 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label379 : b4 379 = 1 ∧ b19 379 = 17 := by
  have h : Nat.Prime 379 := smallPrime _ (by decide) (by decide) (by decide +kernel)
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label3 : b4 3 = 4 ∧ b19 3 = 2 := by
  have h : Nat.Prime 3 := by decide +kernel
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label7 : b4 7 = 4 ∧ b19 7 = 5 := by
  have h : Nat.Prime 7 := by decide +kernel
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label2 : b4 2 = 4 ∧ b19 2 = 1 := by
  have h : Nat.Prime 2 := by decide +kernel
  rw [prime4 h,prime19 h]
  decide +kernel

theorem label5 : b4 5 = 4 ∧ b19 5 = 3 := by
  have h : Nat.Prime 5 := by decide +kernel
  rw [prime4 h,prime19 h]
  decide +kernel
end Five

/-! ## Classification -/

namespace Five
open Four (Stage)

private theorem sep6 : ∀ i j : S, i ≠ 17 → j ≠ 17 →
    (op19 1 i ≠ 17 ↔ op19 1 j ≠ 17) →
    (op19 2 i ≠ 17 ↔ op19 2 j ≠ 17) →
    (op19 3 i ≠ 17 ↔ op19 3 j ≠ 17) →
    (op19 4 i ≠ 17 ↔ op19 4 j ≠ 17) →
    (op19 6 i ≠ 17 ↔ op19 6 j ≠ 17) →
    (op19 7 i ≠ 17 ↔ op19 7 j ≠ 17) → i = j := by decide +kernel

theorem nine {a b : ℕ} (ha : 0 < a) (hb : 0 < b)
    (obs : ∀ k ∈ probes, Miss (k*a) ↔ Miss (k*b)) : code a = code b := by
  have first : Miss a ↔ Miss b := by simpa using obs 1 (by decide)
  rw [spec ha,spec hb] at first
  by_cases h : b4 a ≠ 4 ∧ b19 a ≠ 17
  · have g := first.mp h
    have old (i : Stage) (k : ℕ) (mem : k ∈ probes) (lab : b4 k = i ∧ b19 k = 0) :
        op4 i (b4 a) ≠ 4 ↔ op4 i (b4 b) ≠ 4 := by
      have hk := positive_probes k mem
      have p := obs k mem
      rw [prod_spec hk ha,prod_spec hk hb,lab.1,lab.2,zero19,zero19,
          and_iff_left h.2,and_iff_left g.2] at p
      exact p
    have new (i : S) (k : ℕ) (mem : k ∈ probes) (lab : b4 k = 0 ∧ b19 k = i) :
        op19 i (b19 a) ≠ 17 ↔ op19 i (b19 b) ≠ 17 := by
      have hk := positive_probes k mem
      have p := obs k mem
      rw [prod_spec hk ha,prod_spec hk hb,lab.1,lab.2,zero4,zero4,
          and_iff_right h.1,and_iff_right g.1] at p
      exact p
    apply packEq.mpr
    exact .inr ⟨probes4 _ _ (iff_of_true h.1 g.1) (old _ 2851 (by decide) label2851)
      (old _ 4789 (by decide) label4789), sep6 _ _ h.2 g.2
      (new _ 22639 (by decide) label22639) (new _ 991 (by decide) label991)
      (new _ 4621 (by decide) label4621) (new _ 14389 (by decide) label14389)
      (new _ 331 (by decide) label331) (new _ 4159 (by decide) label4159)⟩
  · have g := mt first.mpr h
    have either (s : Stage) (t : S) (e : ¬ (s ≠ 4 ∧ t ≠ 17)) : s = 4 ∨ t = 17 := by
      by_cases v : s = 4
      · exact .inl v
      · exact .inr (not_not.mp (fun u => e ⟨v,u⟩))
    exact packEq.mpr (.inl ⟨either _ _ h,either _ _ g⟩)

theorem exact69 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    Lift.Context Miss a b ↔ code a = code b :=
  ⟨fun e => nine ha hb (fun k hk => e k (positive_probes k hk)),code_ctx ha hb⟩

theorem stable : Lift.Stable Miss 7 := by
  intro a ha
  apply code_ctx (Nat.pow_pos ha) (Nat.pow_pos ha)
  unfold code
  rw [stable4later ha 7 (by decide),stable19 ha]

def pow4 (s : Stage) : ℕ → Stage
  | 0 => 0
  | e+1 => op4 s (pow4 s e)

theorem pow4_eq {a : ℕ} (ha : 0 < a) (e : ℕ) : b4 (a^e) = pow4 (b4 a) e := by
  induction e with
  | zero => simp only [pow_zero,b4,Nat.primeFactorsList_one,read4,pow4]
  | succ e ih => rw [pow_succ',mult4 ha (Nat.pow_pos ha),ih,pow4]

theorem age751 (e : ℕ) : Miss (751^e) ↔ e < 7 := by
  by_cases h : 7 ≤ e
  · have z := Lift.plateau stable (by decide : 0 < 751) e h 1 (by decide)
    rw [one_mul,one_mul] at z
    rw [← z,spec (Nat.pow_pos (by decide : 0 < 751)),pow4_eq (by decide),pow19_eq (by decide),
      label751.1,label751.2]
    exact iff_of_false (by decide +kernel) (by omega)
  · rw [spec (Nat.pow_pos (by decide : 0 < 751)),pow4_eq (by decide),pow19_eq (by decide),
        label751.1,label751.2]
    have t : ∀ i : Fin 7, pow4 1 i.val ≠ 4 ∧ pow19 1 i.val ≠ 17 := by decide +kernel
    exact iff_of_true (t ⟨e,by omega⟩) (by omega)

theorem last : Lift.Last Miss 7 := by
  refine ⟨1,751,by decide,by decide,?_⟩
  rw [one_mul,one_mul,age751,age751]
  decide

def code75 : ℕ → Fin 75 := Lift.splitCode 7 code

theorem exact75 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    Lift.Same Miss a b ↔ code75 a = code75 b :=
  (Lift.lift_iff stable last ha hb).trans
    (((exact69 ha hb).and Iff.rfl).trans (Lift.split_iff code ha hb).symm)

/-- Representatives need only one or two primes in each coordinate. -/
def Witness (s : Stage) (t : S) : Prop := ∃ n, 7 ≤ n ∧ b4 n = s ∧ b19 n = t

theorem join {s u : Stage} {t v : S} (h : Witness s t) (g : Witness u v) :
    Witness (op4 s u) (op19 t v) := by
  obtain ⟨a,ha,x,y⟩ := h
  obtain ⟨b,hb,z,w⟩ := g
  have a0 : 0 < a := by omega
  have b0 : 0 < b := by omega
  refine ⟨a*b,ha.trans (Nat.le_mul_of_pos_right _ b0),?_⟩
  rw [mult4 a0 b0,mult19 a0 b0,x,y,z,w]
  exact ⟨rfl,rfl⟩

theorem witness4 (s : Fin 4) : Witness ⟨s.val,by omega⟩ 0 := by
  fin_cases s
  · exact ⟨8779,by decide,label8779⟩
  · exact ⟨4789,by decide,label4789⟩
  · exact ⟨2851,by decide,label2851⟩
  · have t : Witness 2 0 := ⟨2851,by decide,label2851⟩
    exact join t t

theorem witness19 (t : Fin 17) : Witness 0 ⟨t.val,by omega⟩ := by
  have a : Witness 0 0 := ⟨8779,by decide,label8779⟩
  have b : Witness 0 1 := ⟨22639,by decide,label22639⟩
  have c : Witness 0 2 := ⟨991,by decide,label991⟩
  have d : Witness 0 3 := ⟨4621,by decide,label4621⟩
  have e : Witness 0 4 := ⟨14389,by decide,label14389⟩
  have f : Witness 0 5 := ⟨4951,by decide,label4951⟩
  have g : Witness 0 6 := ⟨331,by decide,label331⟩
  have h : Witness 0 7 := ⟨4159,by decide,label4159⟩
  fin_cases t
  · exact a
  · exact b
  · exact c
  · exact d
  · exact e
  · exact f
  · exact g
  · exact h
  · exact join b b
  · exact join b c
  · exact join b d
  · exact join b e
  · exact join b g
  · exact join c c
  · exact join c h
  · exact join d g
  · exact join g g

theorem all69 (i : Fin 69) : ∃ n, 7 ≤ n ∧ code n = i := by
  by_cases hi : i.val < 68
  · let s : Fin 4 := ⟨i.val/17,by omega⟩
    let t : Fin 17 := ⟨i.val%17,by omega⟩
    have h := join (witness4 s) (witness19 t)
    rw [comm4,zero4,zero19] at h
    obtain ⟨n,hn,p,q⟩ := h
    refine ⟨n,hn,?_⟩
    rw [code,p,q,pack,dif_pos (show s.val < 4 ∧ t.val < 17 from ⟨s.isLt,t.isLt⟩)]
    exact Fin.ext (Nat.div_add_mod i.val 17)
  · have h : i = 68 := Fin.ext (show i.val = 68 by omega)
    refine ⟨7,by decide,?_⟩
    rw [h,code,label7.1,label7.2]
    decide

theorem all75 (j : Fin 75) : ∃ n, 0 < n ∧ code75 n = j :=
  Lift.realize (by decide : 1 ≤ 7) all69 j

end Five

/-! ## Lower -/

/-!
A lower bound on nonadaptive tests. An expression with an exposed variable
always outputs a multiple of the input. All remaining expressions grow
in the divisibility order even for ordinary ordered inputs, and stop
changing multiplicative class above the stability threshold. Therefore
no test can separate edges of both chains.
-/
namespace Lower
open Four (Term)

variable {M : ℕ → Prop} {r : ℕ}

private theorem tmono (t : Term) {x y : ℕ} (hx : 0 < x) (h : x ≤ y) :
    t.eval x ≤ t.eval y := by
  induction t with
  | var => exact h
  | const _ _ => exact le_rfl
  | prod _ _ l z => exact Nat.mul_le_mul l z
  | power l z il iz =>
    exact (Nat.pow_le_pow_left il _).trans (Nat.pow_le_pow_right (l.positive (hx.trans_le h)) iz)

private theorem tdvd (t : Term) {x y : ℕ} (hx : 0 < x) (hy : 0 < y) (h : x ∣ y) :
    t.eval x ∣ t.eval y := by
  induction t with
  | var => exact h
  | const _ _ => exact dvd_refl _
  | prod _ _ l z => exact Nat.mul_dvd_mul l z
  | power _ z il _ =>
    exact dvd_trans (pow_dvd_pow_of_dvd il _) (Nat.pow_dvd_pow _ (tmono z hx (Nat.le_of_dvd hy h)))

/-- Truncation of a term is independent of the input once the threshold is
reached. Use the truncation component of transport with the trivial predicate. -/
private theorem tmin (t : Term) {x y : ℕ} (hx : 0 < x) (hy : 0 < y)
    (h : r ≤ x) (g : r ≤ y) : min (t.eval x) r = min (t.eval y) r :=
  (Lift.transport (M := fun _ => True) (r := r) (fun _ _ _ _ => Iff.rfl)
    hx hy (fun _ _ => Iff.rfl) (by omega) t).2

private def Exposed (t : Term) : Prop := ∀ x, 0 < x → x ∣ t.eval x
private def Hidden (M : ℕ → Prop) (r : ℕ) (t : Term) : Prop :=
  (∀ x y, 0 < x → x ≤ y → t.eval x ∣ t.eval y) ∧
  (∀ x y, r ≤ x → r ≤ y → Lift.Context M (t.eval x) (t.eval y))

private theorem dichotomy (u : Lift.Stable M r) (hr : 2 ≤ r) (t : Term) :
    Exposed t ∨ Hidden M r t := by
  induction t with
  | var => exact .inl (fun _ _ => dvd_refl _)
  | const _ _ =>
    exact .inr ⟨fun _ _ _ _ => dvd_refl _, fun _ _ _ _ _ _ => Iff.rfl⟩
  | prod l z il iz =>
    rcases il with a|a
    · exact .inl (fun x h => dvd_mul_of_dvd_left (a x h) _)
    rcases iz with b|b
    · exact .inl (fun x h => dvd_mul_of_dvd_right (b x h) _)
    refine .inr ⟨fun x y h g => Nat.mul_dvd_mul (a.1 x y h g) (b.1 x y h g), ?_⟩
    intro x y hx hy
    exact (a.2 x y hx hy).prod (b.2 x y hx hy) (l.positive (by omega)) (z.positive (by omega))
  | power l z il _ =>
    rcases il with a|a
    · exact .inl (fun x h => dvd_trans (a x h) (dvd_pow_self _ (z.positive h).ne'))
    refine .inr ⟨fun x y h g => dvd_trans (pow_dvd_pow_of_dvd (a.1 x y h g) _)
      (Nat.pow_dvd_pow _ (tmono z h g)), ?_⟩
    intro x y hx hy
    have xp : 0 < x := by omega
    have yp : 0 < y := by omega
    have c := (a.2 x y hx hy).pow (l.positive xp) (l.positive yp) (z.eval x)
    simp only [Term.eval]
    by_cases eq : z.eval x = z.eval y
    · rwa [← eq]
    have v := tmin z xp yp hx hy
    exact c.trans ((Lift.plateau u (l.positive yp) (z.eval x) (by omega)).symm.trans
      (Lift.plateau u (l.positive yp) (z.eval y) (by omega)))

/-- For a downward-closed predicate the truth value can flip at most once
along a chain on which the evaluated outputs increase in divisibility. -/
private theorem unique_flip {k : ℕ} {P : ℕ → Prop}
    (anti : ∀ i j, i ≤ j → j ≤ k → P j → P i)
    (i j : Fin k) (hi : ¬ (P i.val ↔ P (i.val+1)))
    (hj : ¬ (P j.val ↔ P (j.val+1))) : i = j := by
  have flip (a : Fin k) (h : ¬ (P a.val ↔ P (a.val+1))) : P a.val ∧ ¬ P (a.val+1) := by
    have v := anti a.val (a.val+1) (by omega) (by omega)
    constructor
    · by_contra hn
      exact h ⟨fun p => (hn p).elim,v⟩
    · intro h'
      exact h ⟨fun _ => h',v⟩
  apply Fin.ext
  rcases lt_trichotomy i.val j.val with lt|eq|gt
  · exact ((flip i hi).2 (anti _ _ lt (by omega) (flip j hj).1)).elim
  · exact eq
  · exact ((flip j hj).2 (anti _ _ gt (by omega) (flip i hi).1)).elim

/-- Every fixed separating family uses at least one distinct test per edge
of the large divisibility chain and of the ordinary chain from 2 through r. -/
theorem bound {m l n : ℕ} (u : Lift.Stable M r)
    (down : ∀ a b : ℕ, 0 < a → 0 < b → a ∣ b → M b → M a)
    (small : ∀ x, 2 ≤ x → x ≤ r → ¬ M x) (hr : 2 ≤ r) (hs : 2+l = r)
    (big : ℕ → ℕ) (bigge : ∀ i, i ≤ m → r ≤ big i)
    (bigdvd : ∀ i, i < m → big i ∣ big (i+1))
    (bigsep : ∀ i, i < m → ¬ Lift.Same M (big i) (big (i+1)))
    (smsep : ∀ i, i < l → ¬ Lift.Same M (2+i) (2+(i+1)))
    (tests : Fin n → Four.Term)
    (separates : ∀ x y, 0 < x → 0 < y →
      (∀ j, M ((tests j).eval x) ↔ M ((tests j).eval y)) → Lift.Same M x y) :
    m+l ≤ n := by
  classical
  have pos (i : ℕ) (hi : i ≤ m) : 0 < big i :=
    lt_of_lt_of_le (by omega : 0 < r) (bigge i hi)
  have chain (i j : ℕ) (h : i ≤ j) (hj : j ≤ m) : big i ∣ big j := by
    induction j,h using Nat.le_induction with
    | base => exact dvd_refl _
    | succ k _ ih => exact dvd_trans (ih (by omega)) (bigdvd k (by omega))
  have witness (x y : ℕ) (hx : 0 < x) (hy : 0 < y) (diff : ¬ Lift.Same M x y) :
      ∃ j, ¬ (M ((tests j).eval x) ↔ M ((tests j).eval y)) := by
    by_contra h
    exact diff (separates x y hx hy (fun j => not_not.mp (fun g => h ⟨j,g⟩)))
  have wx (i : Fin m) := witness (big i.val) (big (i.val+1))
    (pos _ (by omega)) (pos _ (by omega)) (bigsep i.val i.isLt)
  have wy (i : Fin l) := witness (2+i.val) (2+(i.val+1))
    (by omega) (by omega) (smsep i.val i.isLt)
  let f : Fin m → Fin n := fun i => (wx i).choose
  let g : Fin l → Fin n := fun i => (wy i).choose
  have fx (i : Fin m) :
      ¬ (M ((tests (f i)).eval (big i.val)) ↔ M ((tests (f i)).eval (big (i.val+1)))) :=
    (wx i).choose_spec
  have gy (i : Fin l) :
      ¬ (M ((tests (g i)).eval (2+i.val)) ↔ M ((tests (g i)).eval (2+(i.val+1)))) :=
    (wy i).choose_spec
  have hid (i : Fin l) : Hidden M r (tests (g i)) := by
    rcases dichotomy u hr (tests (g i)) with h|h
    · have blocked (j : ℕ) (hj : j ≤ l) : ¬ M ((tests (g i)).eval (2+j)) :=
        fun ok => small (2+j) (by omega) (by omega)
          (down _ _ (by omega) ((tests (g i)).positive (by omega)) (h _ (by omega)) ok)
      exact (gy i (iff_of_false (blocked i.val (by omega)) (blocked (i.val+1) (by omega)))).elim
    · exact h
  have fi : Function.Injective f := by
    intro i j eq
    have hj := fx j
    rw [← eq] at hj
    refine unique_flip (P := fun a => M ((tests (f i)).eval (big a))) ?_ i j (fx i) hj
    intro a b h k
    have ha := pos a (h.trans k)
    have hb := pos b k
    exact down _ _ ((tests (f i)).positive ha) ((tests (f i)).positive hb)
      (tdvd _ ha hb (chain a b h k))
  have gi : Function.Injective g := by
    intro i j eq
    have hj := gy j
    rw [← eq] at hj
    refine unique_flip (P := fun a => M ((tests (g i)).eval (2+a))) ?_ i j (gy i) hj
    intro a b h _
    exact down _ _ ((tests (g i)).positive (by omega)) ((tests (g i)).positive (by omega))
      ((hid i).1 _ _ (by omega) (by omega))
  have apart (i : Fin m) (j : Fin l) : f i ≠ g j := by
    intro eq
    have h := fx i
    rw [eq] at h
    apply h
    simpa using (hid j).2 (big i.val) (big (i.val+1)) (bigge _ (by omega))
      (bigge _ (by omega)) 1 (by decide)
  have inj : Function.Injective (Sum.elim f g) := by
    intro a b h
    cases a with
    | inl i =>
      cases b with
      | inl j => exact congrArg Sum.inl (fi h)
      | inr j => exact (apart i j h).elim
    | inr i =>
      cases b with
      | inl j => exact (apart j i h.symm).elim
      | inr j => exact congrArg Sum.inr (gi h)
  simpa only [Fintype.card_sum,Fintype.card_fin] using Fintype.card_le_of_injective _ inj

end Lower

/-! ## Suites -/

namespace Five
open Four (Stage Term)

def Separates {n : ℕ} (M : ℕ → Prop) (tests : Fin n → Term) : Prop :=
  ∀ a b, 0 < a → 0 < b →
    (∀ i, M ((tests i).eval a) ↔ M ((tests i).eval b)) → Lift.Same M a b

def suite (i : Fin 14) : Term :=
  if h : i.val < 9 then
    let j : Fin probes.length := ⟨i.val,h⟩
    .prod (.const (probes.get j) (positive_probes _ (List.get_mem _ j))) .var
  else
    .prod (.const (751^(i.val-9)) (Nat.pow_pos (by decide : 0 < 751)))
      (.power (.const 751 (by decide)) .var)

theorem unit_miss : Miss 1 := by
  rw [spec (by decide)]
  simp only [b4,b19,Nat.primeFactorsList_one,run19,read4]
  decide

theorem small_five (x : ℕ) (a : 2 ≤ x) (b : x ≤ 7) : ¬Miss x := by
  rw [spec (by omega)]
  have even (y : ℕ) (h : 0 < y) : b4 (2*y) = 4 := by
    rw [mult4 (by decide) h,label2.1,comm4,dead4]
  have g : b4 x = 4 := by
    rcases (show x=2 ∨ x=3 ∨ x=2*2 ∨ x=5 ∨ x=2*3 ∨ x=7 by omega) with
      rfl|rfl|rfl|rfl|rfl|rfl
    · exact label2.1
    · exact label3.1
    · exact even 2 (by decide)
    · exact label5.1
    · exact even 3 (by decide)
    · exact label7.1
  exact fun t => t.1 g

theorem fourteen : Separates Miss suite := by
  intro a b ha hb obs
  have raw (k : ℕ) (hk : k ∈ probes) : Miss (k*a) ↔ Miss (k*b) := by
    obtain ⟨j,rfl⟩ := List.mem_iff_get.mp hk
    have hj : j.val < 9 := j.isLt
    have u := obs ⟨j.val,by omega⟩
    rw [suite,dif_pos hj] at u
    exact u
  have first : Miss a ↔ Miss b := by simpa using raw 1 (by decide)
  have t (i : Fin 5) : i.val+a < 7 ↔ i.val+b < 7 := by
    have g := obs ⟨i.val+9,by omega⟩
    rw [suite,dif_neg (by simp)] at g
    change Miss (751^(i.val+9-9)*751^a) ↔ Miss (751^(i.val+9-9)*751^b) at g
    rwa [Nat.add_sub_cancel,← pow_add,← pow_add,age751,age751] at g
  apply (Lift.lift_iff stable last ha hb).mpr
  refine ⟨code_ctx ha hb (nine ha hb raw),?_⟩
  have e0 := t ⟨0,by decide⟩
  have e1 := t ⟨1,by decide⟩
  have e2 := t ⟨2,by decide⟩
  have e3 := t ⟨3,by decide⟩
  have e4 := t ⟨4,by decide⟩
  simp only [Fin.val_mk] at e0 e1 e2 e3 e4
  by_cases p : a = 1
  · subst a
    have g := first.mp unit_miss
    by_cases q : b = 1
    · rw [q]
    · exact (small_five b (by omega) (by omega) g).elim
  by_cases q : b = 1
  · subst b
    exact (small_five a (by omega) (by omega) (first.mpr unit_miss)).elim
  omega

/-- A ten-point divisibility chain. Its first two steps use an old T prime
neutral at 19. The remaining seven use a pure J prime of order 18 mod 19. -/
def chain (i : ℕ) : ℕ := 8779 * 2851^(min i 2) * 22639^(i-2)
theorem chain_ge (i : ℕ) : 7 ≤ chain i := by
  unfold chain
  exact le_trans (by decide : 7 ≤ 8779)
    (le_trans (Nat.le_mul_of_pos_right _ (Nat.pow_pos (by decide)))
      (Nat.le_mul_of_pos_right _ (Nat.pow_pos (by decide))))

theorem chain_dvd (i : ℕ) : chain i ∣ chain (i+1) :=
  Nat.mul_dvd_mul (Nat.mul_dvd_mul (dvd_refl _)
    (Nat.pow_dvd_pow _ (by omega))) (Nat.pow_dvd_pow _ (by omega))

def chainProfile (i : ℕ) : Fin 69 :=
  pack (op4 (pow4 2 (min i 2)) (pow4 0 (i-2))) (op19 (pow19 0 (min i 2)) (pow19 1 (i-2)))

theorem chain_code (i : ℕ) : code (chain i) = chainProfile i := by
  have x : 0 < 8779 := by decide
  have y : 0 < 2851 := by decide
  have z : 0 < 22639 := by decide
  unfold code chain chainProfile
  rw [mult4 (Nat.mul_pos x (Nat.pow_pos y)) (Nat.pow_pos z),mult4 x (Nat.pow_pos y),
      mult19 (Nat.mul_pos x (Nat.pow_pos y)) (Nat.pow_pos z),mult19 x (Nat.pow_pos y),
      pow4_eq y,pow4_eq z,pow19_eq y,pow19_eq z,label8779.1,label8779.2,
      label2851.1,label2851.2,label22639.1,label22639.2,zero4,zero19]

theorem chain_diff (i : ℕ) (hi : i < 9) : ¬ Lift.Same Miss (chain i) (chain (i+1)) := by
  have t : ∀ j : Fin 9, chainProfile j.val ≠ chainProfile (j.val+1) := by decide +kernel
  have h (j : ℕ) : 0 < chain j := lt_of_lt_of_le (by decide : 0 < 7) (chain_ge _)
  intro e
  have g := (exact69 (h i) (h (i+1))).mp ((Lift.lift_iff stable last (h i) (h (i+1))).mp e).1
  rw [chain_code,chain_code] at g
  exact t ⟨i,hi⟩ g

theorem minimum14 {n : ℕ} (tests : Fin n → Term) (sep : Separates Miss tests) : 14 ≤ n := by
  have sm (i : ℕ) (h : i < 5) : ¬ Lift.Same Miss (2+i) (2+(i+1)) := by
    intro e
    have g := ((Lift.lift_iff stable last (by omega : 0 < 2+i) (by omega)).mp e).2
    omega
  exact Lower.bound (m:=9) (l:=5) stable down small_five (by decide) rfl chain
    (fun i _ => chain_ge i) (fun i _ => chain_dvd i) chain_diff sm tests sep
end Five

/-! ## FourTests -/

namespace Five
open Four (Term FourMiss)

theorem oldStable : Lift.Stable FourMiss 3 :=
  fun _ h => (mulTests4 (Nat.pow_pos h) (Nat.pow_pos h)).mpr (stable4 h)

theorem oldDown (a b : ℕ) (ha : 0 < a) (hb : 0 < b) (d : a ∣ b) (h : FourMiss b) :
    FourMiss a := by
  obtain ⟨k,rfl⟩ := d
  have hk : 0 < k := Nat.pos_of_ne_zero (mul_ne_zero_iff.mp hb.ne').2
  rw [miss4 hb,Nat.mul_comm,mult4 hk ha] at h
  rw [miss4 ha]
  exact fun e => h (by rw [e,dead4])

theorem age79 (e : ℕ) : FourMiss (79^e) ↔ e < 3 := by
  by_cases h : 3 ≤ e
  · have z := Lift.plateau oldStable (by decide : 0 < 79) e h 1 (by decide)
    rw [one_mul,one_mul] at z
    rw [← z,miss4 (Nat.pow_pos (by decide : 0 < 79)),pow4_eq (by decide),label79.1]
    exact iff_of_false (by decide) (by omega)
  · rw [miss4 (Nat.pow_pos (by decide : 0 < 79)),pow4_eq (by decide),label79.1]
    have t : ∀ i : Fin 3, pow4 2 i.val ≠ 4 := by decide
    exact iff_of_true (t ⟨e,by omega⟩) (by omega)

theorem oldSmall (x : ℕ) (a : 2 ≤ x) (b : x ≤ 3) : ¬ FourMiss x := by
  rw [miss4 (by omega)]
  rcases (show x = 2 ∨ x = 3 by omega) with rfl|rfl
  · exact not_not.mpr label2.1
  · exact not_not.mpr label3.1

def oldSuite (i : Fin 4) : Term :=
  if i.val = 0 then .var
  else if i.val = 1 then .prod (.const 79 (by decide)) .var
  else if i.val = 2 then .prod (.const 379 (by decide)) .var
  else .power (.const 79 (by decide)) .var

theorem four : Separates FourMiss oldSuite := by
  intro a b ha hb e
  have m : FourMiss a ↔ FourMiss b := e 0
  have p : FourMiss (79*a) ↔ FourMiss (79*b) := e 1
  have q : FourMiss (379*a) ↔ FourMiss (379*b) := e 2
  have z : FourMiss (79^a) ↔ FourMiss (79^b) := e 3
  rw [age79,age79] at z
  apply (Lift.lift_iff oldStable last4 ha hb).mpr
  constructor
  · apply (mulTests4 ha hb).mpr
    rw [miss4 ha,miss4 hb] at m
    rw [miss4 (Nat.mul_pos (by decide) ha),miss4 (Nat.mul_pos (by decide) hb),
      mult4 (by decide) ha,mult4 (by decide) hb,label79.1] at p
    rw [miss4 (Nat.mul_pos (by decide) ha),miss4 (Nat.mul_pos (by decide) hb),
      mult4 (by decide) ha,mult4 (by decide) hb,label379.1] at q
    exact probes4 _ _ m p q
  · have unit : FourMiss 1 := by simpa using (age79 0).mpr (by decide)
    by_cases p : a = 1
    · subst a
      by_cases q : b = 1
      · rw [q]
      exact (oldSmall b (by omega) (by omega) (m.mp unit)).elim
    by_cases q : b = 1
    · subst b
      exact (oldSmall a (by omega) (by omega) (m.mpr unit)).elim
    omega

theorem minimum4 {n : ℕ} (tests : Fin n → Term) (sep : Separates FourMiss tests) : 4 ≤ n := by
  let z := fun i : ℕ => 331 * 79^i
  have ge (i : ℕ) : 3 ≤ z i :=
    le_trans (by decide : 3 ≤ 331) (Nat.le_mul_of_pos_right _ (Nat.pow_pos (by decide)))
  have dv (i : ℕ) : z i ∣ z (i+1) := Nat.mul_dvd_mul (dvd_refl _) (Nat.pow_dvd_pow _ (by omega))
  have sm (i : ℕ) (h : i < 1) : ¬ Lift.Same FourMiss (2+i) (2+(i+1)) := by
    intro e
    have g := ((Lift.lift_iff oldStable last4 (by omega : 0 < 2+i) (by omega)).mp e).2
    omega
  have value (i : ℕ) : b4 (z i) = pow4 2 i := by
    unfold z
    rw [mult4 (by decide) (Nat.pow_pos (by decide)),label331.1,zero4,pow4_eq (by decide),label79.1]
  have ds (i : ℕ) (hi : i < 3) : ¬ Lift.Same FourMiss (z i) (z (i+1)) := by
    have t : ∀ j : Fin 3, pow4 2 j.val ≠ pow4 2 (j.val+1) := by decide
    have p (j : ℕ) : 0 < z j := lt_of_lt_of_le (by decide : 0 < 3) (ge j)
    intro e
    have g := (mulTests4 (p _) (p _)).mp ((Lift.lift_iff oldStable last4 (p i) (p (i+1))).mp e).1
    rw [value,value] at g
    exact t ⟨i,hi⟩ g
  exact Lower.bound (m:=3) (l:=1) oldStable oldDown oldSmall (by decide) rfl z
    (fun i _ => ge i) (fun i _ => dv i) ds sm tests sep

end Five

/-! ## Ages -/

namespace Five
/-- The primitive fifth-gate exceptions among prime inputs. -/
theorem primeGate {p : ℕ} (hp : Nat.Prime p) :
    Four.Egyptian p 5 ↔ p%19 ∈ ([0,14,15,18] : List ℕ) := by
  have tab : ∀ a : Fin 19, step19 a.val 0 = 17 ↔ a.val ∈ ([0,14,15,18] : List ℕ) := by
    decide +kernel
  have h := gateSpec hp.pos
  rw [prime19 hp] at h
  exact (not_iff_not.mp h).trans (tab ⟨p%19,Nat.mod_lt _ (by decide)⟩)

def allowed19 (a e : ℕ) : Prop :=
  a ∈ ([1,4,5,6,7,9,11,16,17] : List ℕ) ∨
  (a ∈ ([2,10] : List ℕ) ∧ e < 7) ∨
  (a ∈ ([3,13] : List ℕ) ∧ e < 5) ∨
  (a ∈ ([8,12] : List ℕ) ∧ e < 3)

def allowed4 (s : Four.Stage) (e : ℕ) : Prop :=
  s = 0 ∨ s = 1 ∨ (s = 2 ∧ e < 3)

theorem cap_power {a : ℕ} (ha : 0 < a) (e : ℕ) :
    Miss (a^e) ↔ Miss (a^(min e 7)) := by
  by_cases h : e ≤ 7
  · rw [min_eq_left h]
  · rw [min_eq_right (by omega)]
    simpa using (Lift.plateau stable ha e (by omega) 1 (by decide)).symm

/-- Every positive exponent. The fifth gate alone can first hit at 1,3,5,7
or never. Earlier gates impose their own restrictions simultaneously. -/
theorem prime_age {p e : ℕ} (hp : Nat.Prime p) (he : 0 < e) :
    Miss (p^e) ↔ allowed4 (letter p) e ∧ allowed19 (p%19) e := by
  have t : ∀ s : Four.Stage, s ≠ 3 → ∀ k : Fin 8, 0 < k.val →
      (pow4 s k.val ≠ 4 ↔ allowed4 s k.val) := by unfold allowed4; decide +kernel
  have g : ∀ a : Fin 19, ∀ k : Fin 8, 0 < k.val →
      (pow19 (step19 a.val 0) k.val ≠ 17 ↔ allowed19 a.val k.val) := by
    unfold allowed19
    decide +kernel
  have u : allowed4 (letter p) (min e 7) ↔ allowed4 (letter p) e := by
    unfold allowed4
    rw [show min e 7 < 3 ↔ e < 3 by omega]
  have v : allowed19 (p%19) (min e 7) ↔ allowed19 (p%19) e := by
    unfold allowed19
    rw [show min e 7 < 7 ↔ e < 7 by omega,show min e 7 < 5 ↔ e < 5 by omega,
      show min e 7 < 3 ↔ e < 3 by omega]
  rw [cap_power hp.pos e, spec (Nat.pow_pos hp.pos),pow4_eq hp.pos,pow19_eq hp.pos,
      prime4 hp,prime19 hp]
  let k : Fin 8 := ⟨min e 7,by omega⟩
  have hk : 0 < k.val := by show 0 < min e 7; omega
  have not3 : letter p ≠ 3 := by
    unfold letter
    split
    · exact (by decide +kernel : ∀ i : Fin 11, Four.advance 11 i.val 0 ≠ 3) ⟨p%11,Nat.mod_lt _ (by decide)⟩
    · decide
  exact ((t _ not3 k hk).trans u).and ((g ⟨p%19,Nat.mod_lt _ (by decide)⟩ k hk).trans v)

/-- Every finite tower from height two onward agrees with the seventh power,
including bases below the threshold. Height one is the base itself. -/
theorem all_towers {n : ℕ} (hn : 0 < n) (h : ℕ) :
    Miss (Four.tower n (h+2)) ↔ Miss (n^7) := by
  change Miss (n ^ Four.tower n (h+1)) ↔ Miss (n^7)
  by_cases large : 7 ≤ n
  · have z := cap_power hn (Four.tower n (h+1))
    rwa [min_eq_right (large.trans (Four.tower_ge hn h))] at z
  by_cases u : n = 1
  · simp [u]
  have hit := small_five n (by omega) (by omega)
  have never (e : ℕ) (he : 0 < e) : ¬ Miss (n^e) :=
    fun m => hit (down _ _ hn (Nat.pow_pos hn) (dvd_pow_self n he.ne') m)
  exact iff_of_false (never _ (Four.tower_pos hn _)) (never _ (by decide))

end Five

/-! ## Break -/

/-!
Explicit attempts to extend the seven classes beyond their hypotheses.
One pair is interchangeable for every four-gate product and power expression.
The fifth gate defeats both that equivalence and the original four tests.
Addition also defeats the equivalence even without changing the gates.
-/
namespace Five

theorem sameFour : Four.ExprEq 79 211 := by
  rw [independent_seven (by decide) (by decide),sevenAgain,
    Lift.split_iff b4 (by decide) (by decide),label79.1,label211.1]
  decide

theorem loss379 : Four.FourMiss 379 ∧ ¬ Miss 379 ∧ Four.Egyptian 379 5 := by
  have witness : Four.Egyptian 379 5 :=
    (Four.egyptian_iff (by decide) (by decide) (by decide : 19+1=4*5)).mpr
      ⟨100,37900,by decide,by decide,by decide⟩
  refine ⟨?_,fun h => h.2 _ (by decide) (by decide) witness,witness⟩
  rw [miss4 (by decide),label379.1]
  decide

private theorem power79_fails {x : ℕ} (hx : 7 ≤ x) : ¬ Miss (79^x) := by
  have p := Lift.plateau stable (by decide : 0 < 79) x hx 1 (by decide)
  rw [one_mul,one_mul] at p
  rw [← p,spec (Nat.pow_pos (by decide : 0 < 79)),pow4_eq (by decide),label79.1]
  exact fun h => h.1 (by decide +kernel)

/-- The answers are miss, miss, hit, hit on each of the two inputs. -/
theorem oldProbesAgree :
    (Miss 79 ↔ Miss 211) ∧ (Miss (79*79) ↔ Miss (79*211)) ∧
    (Miss (379*79) ↔ Miss (379*211)) ∧ (Miss (79^79) ↔ Miss (79^211)) := by
  have fail (x : ℕ) (hx : 0 < x) : ¬ Miss (379*x) := fun h =>
    loss379.2.1 (down 379 (379*x) (by decide) (Nat.mul_pos (by decide) hx)
      (Nat.dvd_mul_right _ _) h)
  refine ⟨?_,?_,iff_of_false (fail 79 (by decide)) (fail 211 (by decide)),
    iff_of_false (power79_fails (by decide)) (power79_fails (by decide))⟩
  · rw [spec (by decide),spec (by decide),label79.1,label79.2,label211.1,label211.2]
    exact iff_of_true (by decide) (by decide)
  · rw [prod_spec (by decide) (by decide),prod_spec (by decide) (by decide),
      label79.1,label79.2,label211.1,label211.2]
    exact iff_of_true (by decide +kernel) (by decide +kernel)

theorem explicitWitness :
    (4 : ℚ) / (541*211) =
      1 / ((541*211)*5) + 1 / 30040 + 1 / 3429096040 := by
  norm_num

theorem split541 :
    Miss (541*79) ∧ ¬ Miss (541*211) ∧ Four.FourMiss (541*211) ∧
    Four.Egyptian (541*211) 5 := by
  have witness : Four.Egyptian (541*211) 5 :=
    (Four.egyptian_iff (by decide) (by decide) (by decide : 19+1=4*5)).mpr
      ⟨30040,3429096040,by decide,by decide,by decide⟩
  refine ⟨?_,fun h => h.2 _ (by decide) (by decide) witness,?_,witness⟩
  · rw [prod_spec (by decide) (by decide),label541.1,label541.2,label79.1,label79.2]
    decide +kernel
  · rw [miss4 (by decide),mult4 (by decide) (by decide),label541.1,label211.1]
    decide

theorem brokenTransfer : Four.ExprEq 79 211 ∧ ¬ Lift.Same Miss 79 211 := by
  refine ⟨sameFour,fun h => split541.2.1 ?_⟩
  exact (h (.prod (.const 541 (by decide)) .var)).mp split541.1

theorem additionBreaks :
    Four.ExprEq 79 211 ∧ Four.FourMiss (79+252) ∧ ¬ Four.FourMiss (211+252) := by
  refine ⟨sameFour,?_,?_⟩
  · change Four.FourMiss 331
    rw [miss4 (by decide),label331.1]
    decide
  · have witness : Four.Egyptian 463 4 :=
      (Four.egyptian_iff (by decide) (by decide) (by decide : 15+1=4*4)).mpr
        ⟨124,28706,by decide,by decide,by decide⟩
    exact fun h => h.2 4 (by decide) (by decide) witness

end Five

/-! ## Merge -/

namespace Five

/-- A converse failure. The fifth gate also merges formerly inequivalent inputs. -/
theorem merge379 : ¬ Four.ExprEq 379 7 ∧ Lift.Same Miss 379 7 := by
  constructor
  · intro h
    have g : Four.FourMiss 7 := (h .var).mp loss379.1
    rw [miss4 (by decide),label7.1] at g
    exact g rfl
  · rw [exact75 (by decide) (by decide),code75,Lift.split_iff code (by decide) (by decide),
       code,code,label7.1,label7.2,label379.1,label379.2]
    decide +kernel

theorem age_changed (e : ℕ) : Four.FourMiss (751^e) ∧ (Miss (751^e) ↔ e < 7) := by
  refine ⟨?_,age751 _⟩
  rw [miss4 (Nat.pow_pos (by decide)), pow4_eq (by decide),label751.1]
  cases e with
  | zero => decide
  | succ i =>
    have g (j : ℕ) : pow4 1 (j+1) = 1 := by
      induction j with
      | zero => rfl
      | succ j ih => rw [pow4,ih]; rfl
    rw [g]; decide

/-- The old third test becomes constant under the new observation. -/
theorem third_dead (x : ℕ) (hx : 0 < x) : ¬ Miss (379*x) :=
  fun h => loss379.2.1 (down 379 (379*x) (by decide) (Nat.mul_pos (by decide) hx)
    (Nat.dvd_mul_right _ _) h)

end Five

/-! ## Shift -/

/-!
Even shifts alone force the identity partition. Any finite index result here
depends essentially on the language of products and powers.
-/
namespace Shift

def Same (M : ℕ → Prop) (a b : ℕ) : Prop :=
  ∀ k : ℕ, 0 < k → (M (a+k) ↔ M (b+k))

variable {M : ℕ → Prop}

private theorem forbidPeriod
    (unbounded : ∀ x, ∃ n : ℕ, x < n ∧ M n)
    (down : ∀ a b : ℕ, 0 < a → 0 < b → a ∣ b → M b → M a)
    (ban : ∀ t : ℕ, ¬ M (3*t+2))
    {a b : ℕ} (lt : a < b) (h : Same M a b) : False := by
  obtain ⟨t,g⟩ : ∃ t : ℕ, b = a+(t+1) := ⟨b-a-1,by omega⟩
  obtain ⟨n,hn,u⟩ := unbounded a
  have progress (k : ℕ) : M (n+(t+1)*k) := by
    induction k with
    | zero => simpa using u
    | succ k ih =>
      have e := h (n-a+(t+1)*k) (by omega)
      rw [show a+(n-a+(t+1)*k) = n+(t+1)*k by omega,
        show b+(n-a+(t+1)*k) = n+(t+1)*(k+1) by rw [Nat.mul_succ]; omega] at e
      exact e.mp ih
  have y := progress ((9*t+3)*n)
  rw [show n+(t+1)*((9*t+3)*n) = (3*t+2)*((3*t+2)*n) by ring] at y
  have r : 0 < 3*t+2 := by omega
  exact ban t (down _ _ r (Nat.mul_pos r (Nat.mul_pos r (by omega))) (Nat.dvd_mul_right _ _) y)

theorem rigid
    (unbounded : ∀ x, ∃ n : ℕ, x < n ∧ M n)
    (down : ∀ a b : ℕ, 0 < a → 0 < b → a ∣ b → M b → M a)
    (ban : ∀ t : ℕ, ¬ M (3*t+2)) (a b : ℕ) :
    Same M a b ↔ a = b := by
  constructor
  · intro h
    rcases lt_trichotomy a b with lt|eq|gt
    · exact (forbidPeriod unbounded down ban lt h).elim
    · exact eq
    · exact (forbidPeriod unbounded down ban gt (fun k hk => (h k hk).symm)).elim
  · rintro rfl k _
    exact Iff.rfl
end Shift

namespace Five
theorem banned (t : ℕ) : Four.Egyptian (3*t+2) 1 := by
  apply (Four.egyptian_iff (by omega) (by decide) (by decide : 3+1=4*1)).mpr
  refine ⟨t+1,(3*t+2)*(t+1),by omega,Nat.mul_pos (by omega) (by omega),?_⟩
  ring

theorem forever (e : ℕ) : Four.FourMiss (8779^e) ∧ Miss (8779^e) := by
  have h : 0 < 8779 := by decide
  have u : pow4 0 e = 0 := by
    induction e with
    | zero => rfl
    | succ i ih => rw [pow4,zero4,ih]
  have v : pow19 0 e = 0 := by
    clear u
    induction e with
    | zero => rfl
    | succ i ih => rw [pow19,zero19,ih]
  rw [miss4 (Nat.pow_pos h),spec (Nat.pow_pos h),pow4_eq h,pow19_eq h,label8779.1,label8779.2,u,v]
  decide

theorem shifts4 (a b : ℕ) : Shift.Same Four.FourMiss a b ↔ a = b :=
  Shift.rigid (fun x => ⟨8779^x,Nat.lt_pow_self (by decide), (forever x).1⟩) oldDown
    (fun t h => h.2 1 (by decide) (by decide) (banned t)) a b

theorem shifts5 (a b : ℕ) : Shift.Same Miss a b ↔ a = b :=
  Shift.rigid (fun x => ⟨8779^x,Nat.lt_pow_self (by decide), (forever x).2⟩) down
    (fun t h => h.2 1 (by decide) (by decide) (banned t)) a b
end Five

#print axioms Four.hit_iff
#print axioms Four.invariant
#print axioms Four.missList
#print axioms Four.original
#print axioms Lift.transport
#print axioms Lift.plateau
#print axioms Lift.lift_iff
#print axioms Lift.split_iff
#print axioms Lift.realize
#print axioms Lower.bound
#print axioms Shift.rigid
#print axioms Five.miss4
#print axioms Five.mult4
#print axioms Five.mulTests4
#print axioms Five.independent_seven
#print axioms Five.seven_realized
#print axioms Five.table19
#print axioms Five.gate19
#print axioms Five.mult19
#print axioms Five.stable19
#print axioms Five.sep19
#print axioms Five.spec
#print axioms Five.nine
#print axioms Five.exact69
#print axioms Five.all69
#print axioms Five.stable
#print axioms Five.age751
#print axioms Five.exact75
#print axioms Five.all75
#print axioms Five.fourteen
#print axioms Five.minimum14
#print axioms Five.four
#print axioms Five.minimum4
#print axioms Five.primeGate
#print axioms Five.prime_age
#print axioms Five.all_towers
#print axioms Five.sameFour
#print axioms Five.loss379
#print axioms Five.oldProbesAgree
#print axioms Five.explicitWitness
#print axioms Five.split541
#print axioms Five.brokenTransfer
#print axioms Five.additionBreaks
#print axioms Five.merge379
#print axioms Five.age_changed
#print axioms Five.third_dead
#print axioms Five.banned
#print axioms Five.forever
#print axioms Five.shifts4
#print axioms Five.shifts5

/-!
# Why 79 comes back
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

First n k says the first successful power under the combined five gates is k.
At exponent zero, 1 misses all five, so the convention is unambiguous.
The key conclusions of this section are factor_rule, prime_rule, least_base,
two_classes, multiplier79, least_multiplier and possible_ages.
-/
namespace Seventh
open Five
set_option maxRecDepth 8192
set_option maxHeartbeats 5000000

def First (n k : ℕ) : Prop := ∀ e : ℕ, Miss (n^e) ↔ e < k

private theorem profile {n : ℕ} (h : 0 < n) (e : ℕ) :
    Miss (n^e) ↔ pow4 (b4 n) e ≠ 4 ∧ pow19 (b19 n) e ≠ 17 := by
  rw [spec (Nat.pow_pos h), pow4_eq h, pow19_eq h]

private theorem finite_check {n k : ℕ} (h : 0 < n) (hk : k ≤ 7) :
    First n k ↔ ∀ j : Fin 8,
      (pow4 (b4 n) j.val ≠ 4 ∧ pow19 (b19 n) j.val ≠ 17 ↔ j.val < k) := by
  constructor
  · intro a j
    exact (profile h j.val).symm.trans (a j.val)
  · intro a e
    rw [cap_power h e,profile h]
    exact (a ⟨min e 7,by omega⟩).trans (show min e 7 < k ↔ e < k by omega)

/-- No product of primes, with any multiplicities, can first hit at six. -/
theorem no_six {n : ℕ} (h : 0 < n) : Miss (n^5) ↔ Miss (n^6) := by
  rw [profile h,profile h]
  exact (by decide +kernel : ∀ s : Four.Stage, ∀ t : S,
    (pow4 s 5 ≠ 4 ∧ pow19 t 5 ≠ 17) ↔ (pow4 s 6 ≠ 4 ∧ pow19 t 6 ≠ 17)) _ _

theorem coordinates {n : ℕ} (h : 0 < n) :
    First n 7 ↔ (b4 n = 0 ∨ b4 n = 1) ∧ b19 n = 1 := by
  constructor
  · intro a
    have v := (a 6).mpr (by decide)
    have u := mt (a 7).mp (by decide)
    rw [profile h] at v u
    exact (by decide +kernel : ∀ s : Four.Stage, ∀ t : S,
      (pow4 s 6 ≠ 4 ∧ pow19 t 6 ≠ 17) →
      ¬ (pow4 s 7 ≠ 4 ∧ pow19 t 7 ≠ 17) → (s = 0 ∨ s = 1) ∧ t = 1) _ _ v u
  · rintro ⟨ha,hb⟩
    rw [finite_check h (by decide),hb]
    rcases ha with ha|ha <;> rw [ha] <;> decide +kernel

/-- Residues compatible with missing the first four gates forever. -/
def safe (p : ℕ) : Prop :=
  p % 105 ∈ ([1,4,16,46,64,79] : List ℕ) ∧ p % 11 ∈ ([1,3,4,5,9] : List ℕ)

private theorem letter_ok (p : ℕ) : (letter p = 0 ∨ letter p = 1) ↔ safe p := by
  unfold letter safe
  split
  · rename_i h
    rw [and_iff_right h]
    exact (by decide +kernel : ∀ i : Fin 11,
      (Four.advance 11 i.val 0 = 0 ∨ Four.advance 11 i.val 0 = 1) ↔
      i.val ∈ ([1,3,4,5,9] : List ℕ)) ⟨p%11,Nat.mod_lt _ (by decide)⟩
  · rename_i h
    exact iff_of_false (by decide) (fun a => h a.1)

private theorem read_ok (xs : List ℕ) :
    (read4 xs = 0 ∨ read4 xs = 1) ↔ ∀ p ∈ xs, safe p := by
  have product : ∀ s t : Four.Stage, (op4 s t = 0 ∨ op4 s t = 1) ↔
      (s = 0 ∨ s = 1) ∧ (t = 0 ∨ t = 1) := by decide +kernel
  induction xs with
  | nil => simp [read4]
  | cons p xs ih =>
    rw [read4,product,letter_ok,List.forall_mem_cons]
    exact Iff.rfl.and ih

/-- Delete residue 1 from the list of prime residues modulo 19.
Repeated factors are retained, so one occurrence really means one. -/
def residues : List ℕ → List ℕ
  | [] => []
  | p :: xs => if p % 19 = 1 then residues xs else p % 19 :: residues xs

private theorem residues_ok (xs : List ℕ) :
    (run19 xs = 0 ↔ residues xs = []) ∧
    (run19 xs = 1 ↔ residues xs = [2] ∨ residues xs = [10]) := by
  have z : ∀ a : Fin 19, ∀ s : S, step19 a.val s = 0 ↔ a.val = 1 ∧ s = 0 := by
    decide +kernel
  have u : ∀ a : Fin 19, ∀ s : S, step19 a.val s = 1 ↔
      (a.val = 1 ∧ s = 1) ∨ ((a.val = 2 ∨ a.val = 10) ∧ s = 0) := by decide +kernel
  induction xs with
  | nil => decide
  | cons p xs ih =>
    let a : Fin 19 := ⟨p%19,Nat.mod_lt _ (by decide)⟩
    have h0 : step19 (p%19) (run19 xs) = 0 ↔ p%19 = 1 ∧ run19 xs = 0 := z a _
    have h1 : step19 (p%19) (run19 xs) = 1 ↔ (p%19 = 1 ∧ run19 xs = 1)
        ∨ ((p%19 = 2 ∨ p%19 = 10) ∧ run19 xs = 0) := u a _
    simp only [run19,h0,h1,ih.1,ih.2,residues]
    by_cases h : p%19 = 1
    · simp [h]
    · simp [h,or_and_right]

theorem factor_rule {n : ℕ} (h : 0 < n) :
    First n 7 ↔ (∀ p ∈ n.primeFactorsList, safe p) ∧
      (residues n.primeFactorsList = [2] ∨ residues n.primeFactorsList = [10]) := by
  rw [coordinates h,b4,b19,read_ok,(residues_ok _).2]

theorem prime_rule {p : ℕ} (hp : Nat.Prime p) :
    First p 7 ↔ safe p ∧ (p % 19 = 2 ∨ p % 19 = 10) := by
  rw [coordinates hp.pos,prime4 hp,prime19 hp,letter_ok]
  exact Iff.rfl.and ((by decide +kernel : ∀ a : Fin 19,
    step19 a.val 0 = 1 ↔ a.val = 2 ∨ a.val = 10) ⟨p%19,Nat.mod_lt _ (by decide)⟩)

private theorem shortPrime (p : ℕ) (h : 2 ≤ p) (b : p < 151*151)
    (f : ∀ d : Fin 151, 2 ≤ d.val → ¬ d.val ∣ p) : Nat.Prime p :=
  Nat.prime_def_le_sqrt.mpr ⟨h,fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

theorem first751 : First 751 7 := Five.age751

theorem least_base {n : ℕ} (hn : 0 < n) (a : First n 7) : 751 ≤ n := by
  obtain ⟨g,r⟩ := (factor_rule hn).mp a
  have find (xs : List ℕ) (h : residues xs = [2] ∨ residues xs = [10]) :
      ∃ p ∈ xs, p % 19 = 2 ∨ p % 19 = 10 := by
    induction xs with
    | nil => simp [residues] at h
    | cons p xs ih =>
      rw [residues] at h
      split at h
      · obtain ⟨q,u,v⟩ := ih h
        exact ⟨q,List.mem_cons_of_mem _ u,v⟩
      · simp only [List.cons.injEq] at h
        exact ⟨p,List.mem_cons_self, h.imp And.left And.left⟩
  obtain ⟨p,hp,v⟩ := find _ r
  have ps := g p hp
  have pr := Nat.prime_of_mem_primeFactorsList hp
  refine Nat.le_trans ?_ (Nat.le_of_dvd hn (Nat.dvd_of_mem_primeFactorsList hp))
  by_contra u
  have z : ∀ i : Fin 751, i.val % 105 ∈ ([1,4,16,46,64,79] : List ℕ) →
      i.val % 11 ∈ ([1,3,4,5,9] : List ℕ) → (i.val % 19 = 2 ∨ i.val % 19 = 10) →
      i.val = 466 ∨ i.val = 694 := by decide +kernel
  rcases z ⟨p,by omega⟩ ps.1 ps.2 v with ha|ha
  · change p = 466 at ha
    rw [ha] at pr
    exact (by decide : ¬ Nat.Prime 466) pr
  · change p = 694 at ha
    rw [ha] at pr
    exact (by decide : ¬ Nat.Prime 694) pr

theorem first22639 : First 22639 7 := by
  rw [coordinates (by decide), label22639.1, label22639.2]
  decide

/-- Every positive base of age 7 lies in one of two full expression classes. -/
theorem two_classes {n : ℕ} (h : 0 < n) :
    First n 7 ↔ Lift.Same Miss n 751 ∨ Lift.Same Miss n 22639 := by
  rw [exact75 h (by decide),exact75 h (by decide),code75,
      Lift.split_iff code h (by decide),Lift.split_iff code h (by decide),
      code,code,code,label751.1,label751.2,label22639.1,label22639.2,
      packEq,packEq]
  constructor
  · intro a
    have le := least_base h a
    obtain ⟨u,v⟩ := (coordinates h).mp a
    rcases u with u|u
    · exact .inr ⟨.inr ⟨u,v⟩,by omega⟩
    · exact .inl ⟨.inr ⟨u,v⟩,by omega⟩
  · intro a
    apply (coordinates h).mpr
    rcases a with ⟨⟨_,bad⟩|⟨x,y⟩,_⟩|⟨⟨_,bad⟩|⟨x,y⟩,_⟩
    · exact ((by decide : ¬ ((1 : Four.Stage) = 4 ∨ (1 : S) = 17)) bad).elim
    · exact ⟨.inr x,y⟩
    · exact ((by decide : ¬ ((0 : Four.Stage) = 4 ∨ (1 : S) = 17)) bad).elim
    · exact ⟨.inl x,y⟩

theorem multiplier79 : ¬ Miss (79*751) ∧ Miss (79*22639) := by
  rw [prod_spec (by decide) (by decide),prod_spec (by decide) (by decide),
      label79.1,label79.2,label751.1,label751.2,label22639.1,label22639.2]
  decide +kernel

theorem different : ¬ Lift.Same Miss 751 22639 := by
  intro a
  exact multiplier79.1 ((a (.prod (.const 79 (by decide)) .var)).mpr multiplier79.2)

/-- Even among composites, every integer from 2 to 78 hits already. -/
private theorem small_hit {m : ℕ} (hm : 2 ≤ m) (u : m < 79) : ¬ Miss m := by
  have hp : Nat.Prime m.minFac := Nat.minFac_prime (by omega)
  have le := Nat.minFac_le (by omega : 0 < m)
  have v : ∀ p : Fin 79, Nat.Prime p.val → letter p.val = 4 := by decide +kernel
  have g : b4 m.minFac = 4 := (prime4 hp).trans (v ⟨m.minFac,by omega⟩ hp)
  intro a
  exact ((spec hp.pos).mp (down _ _ hp.pos (by omega) (Nat.minFac_dvd m) a)).1 g

/-- The least distinguishing positive multiplier for these representatives. -/
theorem least_multiplier {m : ℕ} (hm : 0 < m)
    (d : ¬ (Miss (m*751) ↔ Miss (m*22639))) : 79 ≤ m := by
  by_contra u
  apply d
  by_cases eq : m = 1
  · rw [eq,one_mul,one_mul]
    simpa only [pow_one] using (first751 1).trans (first22639 1).symm
  · have hit := small_hit (by omega : 2 ≤ m) (by omega)
    exact iff_of_false
      (fun a => hit (down _ _ hm a.1 (Nat.dvd_mul_right _ _) a))
      (fun a => hit (down _ _ hm a.1 (Nat.dvd_mul_right _ _) a))

theorem gate3_witness :
    (4 : ℚ)/59329 = 1/177987 + 1/16748 + 1/477636 ∧ Four.Egyptian (79*751) 3 := by
  constructor
  · norm_num
  · exact ⟨16748,477636,by decide,by decide,by norm_num⟩

/-- The inverse residue 14 corresponds to the actual residue 15.
The two complementary divisors for the gate equation are 1 and (5n)^2. -/
theorem seventh_witness :
    let n : ℕ := 751^7
    let b : ℕ := (5*n+1)/19
    n % 19 = 15 ∧ 2^7 % 19 = 14 ∧ 19*b = 5*n+1 ∧ 0 < b ∧
    (4 : ℚ)/n = 1/(5*(n:ℚ)) + 1/(b:ℚ) + 1/((5*n*b : ℕ):ℚ) := by
  decide +kernel

theorem matching_residues_fail :
    Nat.Prime 2423 ∧ 2423%11 = 751%11 ∧ 2423%19 = 751%19 ∧
    Four.Egyptian 2423 1 ∧ First 2423 1 := by
  have hp : Nat.Prime 2423 := shortPrime _ (by decide) (by decide) (by decide +kernel)
  refine ⟨hp,by decide,by decide,⟨808,2423*808,by decide,by decide,by norm_num⟩,?_⟩
  rw [finite_check hp.pos (by decide),prime4 hp,prime19 hp]
  decide +kernel

theorem different_residues_work :
    Nat.Prime 4999 ∧ 4999%11 = 5 ∧ 4999%19 = 2 ∧ First 4999 7 := by
  have hp : Nat.Prime 4999 := shortPrime _ (by decide) (by decide) (by decide +kernel)
  refine ⟨hp,by decide,by decide,(prime_rule hp).mpr ?_⟩
  unfold safe
  decide

theorem composite_quotient :
    Nat.Prime 3259 ∧ 3259%11 = 3 ∧ 2*3259 = 19*7^3 + 1 ∧ First 3259 7 := by
  have hp : Nat.Prime 3259 := shortPrime _ (by decide) (by decide) (by decide +kernel)
  refine ⟨hp,by decide,by decide,(prime_rule hp).mpr ?_⟩
  unfold safe
  decide


/-- At exponent k a hit occurs and all strictly earlier exponents miss.
An existing hit persists by divisibility. -/
theorem first_iff {n k : ℕ} (h : 0 < n) :
    First n k ↔ ¬ Miss (n^k) ∧ ∀ e < k, Miss (n^e) := by
  constructor
  · intro f
    exact ⟨mt (f k).mp (Nat.lt_irrefl _), fun e v => (f e).mpr v⟩
  · rintro ⟨hit,before⟩ e
    refine ⟨fun m => ?_,before e⟩
    by_contra u
    exact hit (down _ _ (Nat.pow_pos h) m.1 (pow_dvd_pow _ (by omega)) m)

/-- The exact set of attainable finite first-hit exponents. -/
theorem possible_ages (k : ℕ) :
    (∃ n : ℕ, 0 < n ∧ First n k) ↔ k ∈ ([1,2,3,4,5,7] : List ℕ) := by
  constructor
  · rintro ⟨n,hn,f⟩
    have pos : 0 < k := (f 0).mp (by simpa only [pow_zero] using (first751 0).mpr (by decide))
    have cap := ((f k).symm.trans (cap_power hn k)).trans (f (min k 7))
    have skip := ((f 5).symm.trans (no_six hn)).trans (f 6)
    simp only [List.mem_cons,List.not_mem_nil]
    omega
  · simp only [List.mem_cons,List.not_mem_nil,or_false]
    rintro (rfl|rfl|rfl|rfl|rfl|rfl)
    · exact ⟨2423,by decide,matching_residues_fail.2.2.2.2⟩
    · exact ⟨751^4,by decide,fun e => by rw [← pow_mul,first751]; omega⟩
    · exact ⟨751^3,by decide,fun e => by rw [← pow_mul,first751]; omega⟩
    · exact ⟨751^2,by decide,fun e => by rw [← pow_mul,first751]; omega⟩
    · refine ⟨991,by decide,?_⟩
      rw [finite_check (by decide) (by decide),label991.1,label991.2]
      decide +kernel
    · exact ⟨751,by decide,first751⟩

theorem never_hit (e : ℕ) : Miss (8779^e) := (Five.forever e).2


/-- Every positive base either never hits or has one of the six finite ages. -/
theorem dichotomy {n : ℕ} (hn : 0 < n) :
    (∀ e : ℕ, Miss (n^e)) ∨
    ∃ k ∈ ([1,2,3,4,5,7] : List ℕ), First n k := by
  classical
  by_cases h : ∃ k : ℕ, ¬ Miss (n^k)
  · have f : First n (Nat.find h) := (first_iff hn).mpr
      ⟨Nat.find_spec h,fun i hi => not_not.mp (Nat.find_min h hi)⟩
    exact .inr ⟨_,(possible_ages _).mp ⟨n,hn,f⟩,f⟩
  · exact .inl (fun e => not_not.mp (fun d => h ⟨e,d⟩))

/-- Within the entire age-seven family one multiplier identifies the full
expression class, for primes and composites alike. -/
theorem test79 {a b : ℕ} (ha : 0 < a) (hb : 0 < b) (fa : First a 7) (fb : First b 7) :
    Lift.Same Miss a b ↔ (Miss (79*a) ↔ Miss (79*b)) := by
  have apply79 {x y : ℕ} (h : Lift.Same Miss x y) :
      Miss (79*x) ↔ Miss (79*y) := h (.prod (.const 79 (by decide)) .var)
  refine ⟨apply79,fun e => ?_⟩
  rcases (two_classes ha).mp fa with x|x <;> rcases (two_classes hb).mp fb with y|y
  · exact fun t => (x t).trans (y t).symm
  · exact (multiplier79.1 ((apply79 x).mp (e.mpr ((apply79 y).mpr multiplier79.2)))).elim
  · exact (multiplier79.1 ((apply79 y).mp (e.mp ((apply79 x).mpr multiplier79.2)))).elim
  · exact fun t => (x t).trans (y t).symm

theorem no_smaller_test {a b m : ℕ} (ha : 0 < a) (hb : 0 < b)
    (fa : First a 7) (fb : First b 7) (hm : 0 < m) (u : m < 79) :
    Miss (m*a) ↔ Miss (m*b) := by
  by_cases eq : m = 1
  · rw [eq,one_mul,one_mul]
    simpa only [pow_one] using (fa 1).trans (fb 1).symm
  · have hit := small_hit (by omega : 2 ≤ m) u
    exact iff_of_false
      (fun q => hit (down _ _ hm (Nat.mul_pos hm ha) (Nat.dvd_mul_right _ _) q))
      (fun q => hit (down _ _ hm (Nat.mul_pos hm hb) (Nat.dvd_mul_right _ _) q))

theorem primes_and_identity :
    Nat.Prime 751 ∧ Nat.Prime 22639 ∧ Nat.Prime 79 ∧ 2*751 = 79*19+1 := by
  exact ⟨shortPrime _ (by decide) (by decide) (by decide +kernel),
    shortPrime _ (by decide) (by decide) (by decide +kernel),by decide,by decide⟩

end Seventh

#print axioms Seventh.no_six
#print axioms Seventh.coordinates
#print axioms Seventh.factor_rule
#print axioms Seventh.prime_rule
#print axioms Seventh.first751
#print axioms Seventh.least_base
#print axioms Seventh.first22639
#print axioms Seventh.two_classes
#print axioms Seventh.multiplier79
#print axioms Seventh.different
#print axioms Seventh.least_multiplier
#print axioms Seventh.gate3_witness
#print axioms Seventh.seventh_witness
#print axioms Seventh.matching_residues_fail
#print axioms Seventh.different_residues_work
#print axioms Seventh.composite_quotient
#print axioms Seventh.first_iff
#print axioms Seventh.possible_ages
#print axioms Seventh.never_hit
#print axioms Seventh.dichotomy
#print axioms Seventh.test79
#print axioms Seventh.no_smaller_test
#print axioms Seventh.primes_and_identity


/-!
# Zetheon and the seventh power
Zolton and ChatGPT · EncapsulatorP

The wheel records a prime's residue modulo 210. The target is the indicator of
a first hit at exponent seven with five restricted first denominators.
We allow arbitrary lookup of the wheel lane and the values of multiplicative
complex functions periodic modulo 43890. Two such functions suffice, one
cannot suffice. The final section lifts the obstruction from coefficients to
absolutely convergent Dirichlet series. No assertion about a single evaluation
of a series, arbitrary transforms of whole functions, or arbitrary codings.
-/
namespace Zetheon
open Seventh
set_option maxRecDepth 8192
set_option maxHeartbeats 5000000
set_option maxSynthPendingDepth 24
set_option synthInstance.maxSize 4096

def active (r : ℕ) : Prop := r ∈ ([1,79,109,121,151,169] : List ℕ)
def square11 (a : ℕ) : Prop := a ∈ ([1,3,4,5,9] : List ℕ)
def chosen (p : ℕ) : Prop :=
  active (p%210) ∧ square11 (p%11) ∧ (p%19 = 2 ∨ p%19 = 10)

theorem lane_test {p : ℕ} (hp : p.Prime) : First p 7 ↔ chosen p := by
  have a : (p % 105 ∈ ([1,4,16,46,64,79] : List ℕ)) ↔ active (p % 210) := by
    have podd := hp.eq_two_or_odd
    rcases podd with he|he
    · subst p
      unfold active
      decide
    have z : ∀ x : Fin 210, x.val % 2 = 1 →
        (x.val%105 ∈ ([1,4,16,46,64,79] : List ℕ) ↔
        x.val ∈ ([1,79,109,121,151,169] : List ℕ)) := by decide +kernel
    rw [← Nat.mod_mod_of_dvd p (by decide : 105 ∣ 210)]
    rw [← Nat.mod_mod_of_dvd p (by decide : 2 ∣ 210)] at he
    exact z ⟨p%210,Nat.mod_lt _ (by decide)⟩ he
  rw [prime_rule hp,safe,a,and_assoc]
  rfl

/-- A lane alone cannot decide. In particular no fixed complex weight
on that lane returns the two distinct desired coefficients. -/
theorem same_lane :
    751%210 = 331%210 ∧ Nat.Prime 751 ∧ Nat.Prime 331 ∧ First 751 7 ∧ ¬ First 331 7 := by
  have h : Nat.Prime 331 := by decide +kernel
  refine ⟨by decide,primes_and_identity.1,h,first751,?_⟩
  rw [prime_rule h]
  exact fun a => (by decide : ¬(331%19 = 2 ∨ 331%19 = 10)) a.2

/-- Count all reduced lifts of a fixed lane as pairs of residues.
These are counts of cells, not counts in a finite sample of primes. -/
def ages (i j : ℕ) : ℕ :=
  if i ∉ ([1,2,3,4,5,6,9] : List ℕ) ∨ j ∈ ([14,15,18] : List ℕ) then 1
  else if i ∈ ([2,6] : List ℕ) ∨ j ∈ ([8,12] : List ℕ) then 3
  else if j ∈ ([3,13] : List ℕ) then 5
  else if j ∈ ([2,10] : List ℕ) then 7
  else 0

def tally (k : ℕ) : ℕ :=
  ((List.range 10).flatMap fun i => ((List.range 18).filter fun j =>
    ages (i+1) (j+1) == k)).length

theorem lift_counts :
    tally 1 = 75 ∧ tally 3 = 40 ∧ tally 5 = 10 ∧ tally 7 = 10 ∧ tally 0 = 45 := by
  decide +kernel

theorem active_ages {p e : ℕ} (hp : p.Prime) (h : active (p%210))
    (hi : p%11 ≠ 0) (hj : p%19 ≠ 0) (he : 0 < e) :
    Five.Miss (p^e) ↔ ages (p%11) (p%19) = 0 ∨ e < ages (p%11) (p%19) := by
  have a : p%105 ∈ ([1,4,16,46,64,79] : List ℕ) := by
    have z : ∀ x : Fin 210, x.val ∈ ([1,79,109,121,151,169] : List ℕ) →
        x.val%105 ∈ ([1,4,16,46,64,79] : List ℕ) := by decide +kernel
    rw [← Nat.mod_mod_of_dvd p (by decide : 105 ∣ 210)]
    exact z ⟨_,Nat.mod_lt _ (by decide)⟩ h
  rw [Five.cap_power hp.pos e,Five.prime_age hp (by omega),Five.letter,if_pos a]
  have t : ∀ i : Fin 11, ∀ j : Fin 19, ∀ u : Fin 8, i.val ≠ 0 → j.val ≠ 0 → 0 < u.val →
      (Five.allowed4 (Four.advance 11 i.val 0) u.val ∧ Five.allowed19 j.val u.val ↔
        ages i.val j.val = 0 ∨ u.val < ages i.val j.val) := by
    unfold Five.allowed4 Five.allowed19
    decide +kernel
  have u : ∀ i : Fin 11, ∀ j : Fin 19, ages i.val j.val ≤ 7 := by decide +kernel
  have b : ages (p%11) (p%19) ≤ 7 :=
    u ⟨_,Nat.mod_lt _ (by decide)⟩ ⟨_,Nat.mod_lt _ (by decide)⟩
  refine (t ⟨p%11,Nat.mod_lt _ (by decide)⟩ ⟨p%19,Nat.mod_lt _ (by decide)⟩
    ⟨min e 7,by omega⟩ hi hj (by change 0 < min e 7; omega)).trans ?_
  change (ages (p%11) (p%19) = 0 ∨ min e 7 < ages (p%11) (p%19)) ↔ _
  omega

/-- Allow a larger class than Dirichlet characters. The lower bound still holds. -/
def Channel (f : ℕ → ℂ) : Prop :=
  (∀ a b, f (a*b) = f a * f b) ∧ (∀ a b, a%43890 = b%43890 → f a = f b)

private theorem checkPrime (p : ℕ) (h : 2 ≤ p) (b : p < 401*401)
    (f : ∀ d : Fin 401, 2 ≤ d.val → ¬ d.val ∣ p) : Nat.Prime p :=
  Nat.prime_def_le_sqrt.mpr ⟨h,fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

/-- Sign changes on the two hidden residues force a collision. -/
theorem four_primes {f : ℕ → ℂ} (hf : Channel f) :
    f 8731 = f 751 ∨ f 160141 = f 751 ∨ f 36451 = f 751 := by
  have sq (b : ℕ) (e : (b*b)%43890 = (751*751)%43890) :
      f b = f 751 ∨ f b = -f 751 := by
    apply sq_eq_sq_iff_eq_or_eq_neg.mp
    rw [pow_two,pow_two,← hf.1,← hf.1]
    exact hf.2 _ _ e
  rcases sq 8731 (by decide) with a|a
  · exact .inl a
  rcases sq 160141 (by decide) with b|b
  · exact .inr (.inl b)
  by_cases zero : f 751 = 0
  · exact .inl (by rw [a,zero,neg_zero])
  have product := hf.2 (8731*160141) (751*36451) (by decide)
  rw [hf.1,hf.1,a,b,neg_mul_neg] at product
  exact .inr (.inr (mul_left_cancel₀ zero product.symm))

theorem one_fails (f : ℕ → ℂ) (hf : Channel f) (decode : ℕ → ℂ → Prop) :
    ¬ ∀ p : ℕ, Nat.Prime p → (First p 7 ↔ decode (p%210) (f p)) := by
  intro good
  have exclude (p : ℕ) (hp : p.Prime) (he : p%210 = 751%210) (no : ¬ chosen p)
      (eq : f p = f 751) : False := by
    apply no
    rw [← lane_test hp,good p hp,he,eq]
    exact (good 751 primes_and_identity.1).mp first751
  rcases four_primes hf with a|a|a
  · exact exclude 8731 (checkPrime _ (by decide) (by decide) (by decide +kernel))
      (by decide) (by unfold chosen active square11; decide) a
  · exact exclude 160141 (checkPrime _ (by decide) (by decide) (by decide +kernel))
      (by decide) (by unfold chosen active square11; decide) a
  · exact exclude 36451 (checkPrime _ (by decide) (by decide) (by decide +kernel))
      (by decide) (by unfold chosen active square11; decide) a

noncomputable section

/-- Generic construction from exponents that add modulo k on the units. -/
def phase (q : ℕ) (tag : ℕ → ℕ) (z : ℂ) (n : ℕ) : ℂ :=
  if n%q = 0 then 0 else z ^ tag (n%q)

private theorem build {q k : ℕ} (hq : 0 < q) (div : q ∣ 43890)
    (tag : ℕ → ℕ) (z : ℂ) (hz : z^k = 1)
    (tab : ∀ i j : Fin q, i.val ≠ 0 → j.val ≠ 0 →
      (i.val*j.val)%q ≠ 0 ∧
      tag ((i.val*j.val)%q) = (tag i.val + tag j.val)%k) :
    Channel (phase q tag z) := by
  constructor
  · intro a b
    unfold phase
    rw [Nat.mul_mod]
    by_cases ha : a%q = 0
    · simp [ha]
    by_cases hb : b%q = 0
    · simp [hb]
    have test : (a%q*(b%q))%q ≠ 0 ∧
        tag ((a%q*(b%q))%q) = (tag (a%q) + tag (b%q))%k :=
      tab ⟨_,Nat.mod_lt a hq⟩ ⟨_,Nat.mod_lt b hq⟩ ha hb
    rw [if_neg test.1,if_neg ha,if_neg hb,test.2,← pow_add,← pow_eq_pow_mod _ hz]
  · intro a b h
    have g : a%q = b%q := by
      rw [← Nat.mod_mod_of_dvd a div,← Nat.mod_mod_of_dvd b div,h]
    unfold phase
    rw [g]

def signIndex (a : ℕ) : ℕ := if a ∈ ([1,3,4,5,9] : List ℕ) then 0 else 1

/-- Exponent index for the fixed 18-element group, with zero handled by phase. -/
def tag19 (a : ℕ) : ℕ :=
  ([0,0,1,13,2,16,14,6,3,8,17,12,15,5,7,11,4,10,9] : List ℕ)[a]?.getD 0

def omega18 : ℂ := Complex.exp (2 * Real.pi * Complex.I / (18 : ℕ))
theorem root18 : IsPrimitiveRoot omega18 18 := Complex.isPrimitiveRoot_exp 18 (by decide)
def chi11 := phase 11 signIndex (-1)
def chi19 := phase 19 tag19 omega18

theorem channel11 : Channel chi11 :=
  build (k:=2) (by decide) (by decide) _ _ (by norm_num) (by decide +kernel)

theorem channel19 : Channel chi19 :=
  build (by decide) (by decide) _ _ root18.pow_eq_one (by decide +kernel)

theorem test11 (p : ℕ) : chi11 p = 1 ↔ square11 (p%11) := by
  unfold chi11 phase signIndex square11
  by_cases h : p%11 = 0
  · simp [h]
  rw [if_neg h]
  split <;> simp_all
  norm_num

theorem test19 (p : ℕ) :
    (chi19 p = omega18^1 ∨ chi19 p = omega18^17) ↔ p%19 = 2 ∨ p%19 = 10 := by
  unfold chi19 phase
  by_cases h : p%19 = 0
  · rw [if_pos h,h]
    have hn := root18.ne_zero (by decide)
    simp [Ne.symm hn,Ne.symm (pow_ne_zero 17 hn)]
  rw [if_neg h]
  have t : ∀ i : Fin 19, tag19 i.val < 18 ∧
      ((tag19 i.val = 1 ∨ tag19 i.val = 17) ↔ i.val = 2 ∨ i.val = 10) := by decide +kernel
  obtain ⟨le,iff⟩ := t ⟨p%19,Nat.mod_lt _ (by decide)⟩
  have same (i : ℕ) (hi : i < 18) : omega18 ^ tag19 (p%19) = omega18^i ↔
      tag19 (p%19) = i :=
    ⟨root18.pow_inj le hi,fun e => by rw [e]⟩
  rw [same 1 (by decide),same 17 (by decide)]
  exact iff

def decode (r : ℕ) (x y : ℂ) : Prop :=
  active r ∧ x = 1 ∧ (y = omega18^1 ∨ y = omega18^17)

theorem two_work {p : ℕ} (hp : Nat.Prime p) :
    First p 7 ↔ decode (p%210) (chi11 p) (chi19 p) := by
  rw [lane_test hp,chosen,decode,test11,test19]

/- Prime series as Dirichlet series, with arbitrary prescribed weights. -/
open scoped Classical
def restricted (f : ℕ → ℂ) (n : ℕ) : ℂ := if Nat.Prime n then f n else 0
def target : ℕ → ℂ := restricted fun n => if First n 7 then 1 else 0
def repaired : ℕ → ℂ :=
  restricted fun n => if decode (n%210) (chi11 n) (chi19 n) then 1 else 0
def old (w : Fin 210 → ℂ) : ℕ → ℂ :=
  restricted fun n => w ⟨n%210,Nat.mod_lt _ (by decide)⟩

theorem restored : target = repaired := by
  funext n
  simp only [target,repaired,restricted]
  by_cases h : n.Prime
  · rw [two_work h]
  · simp [h]

theorem analytical_recovery (s : ℂ) (h : 1 < s.re) :
    LSeriesSummable target s ∧ LSeriesSummable repaired s ∧
    LSeries target s = LSeries repaired s := by
  rw [← restored]
  have a : LSeriesSummable target s := by
    apply LSeriesSummable_of_bounded_of_one_lt_re (m := 1) _ h
    intro n _
    simp only [target,restricted]
    split_ifs <;> simp
  exact ⟨a,a,rfl⟩

theorem old_bound (w : Fin 210 → ℂ) :
    ∃ C : ℝ, ∀ n : ℕ, n ≠ 0 → ‖old w n‖ ≤ C := by
  obtain ⟨C,hC⟩ := (Set.finite_range (fun i => ‖w i‖)).bddAbove
  refine ⟨max C 0,fun n _ => ?_⟩
  unfold old restricted
  split
  · exact le_trans (hC ⟨⟨n%210,Nat.mod_lt _ (by decide)⟩,rfl⟩) (le_max_left _ _)
  · simp

/-- For any fixed complex lane weights the prime series disagree somewhere
even if only real arguments strictly greater than one are observed. -/
theorem old_fails_analytically (w : Fin 210 → ℂ) :
    ¬ ∀ x : ℝ, 1 < x → LSeries target x = LSeries (old w) x := by
  intro eq
  have small : LSeries.abscissaOfAbsConv target < ⊤ :=
    (analytical_recovery (2:ℂ) (by norm_num)).1.abscissaOfAbsConv_le.trans_lt
      (EReal.coe_lt_top _)
  have hw : LSeries.abscissaOfAbsConv (old w) < ⊤ :=
    (LSeries.abscissaOfAbsConv_le_of_le_const (old_bound w)).trans_lt (by exact_mod_cast EReal.coe_lt_top (1:ℝ))
  have agree (n : ℕ) (hn : n ≠ 0) : target n = old w n :=
    LSeries.eq_of_LSeries_eventually_eq small hw
      ((Filter.eventually_gt_atTop (1:ℝ)).mono eq) hn
  have u := agree 751 (by decide)
  have v := agree 331 (by decide)
  obtain ⟨r,pa,pb,a,b⟩ := same_lane
  simp only [target,old,restricted] at u v
  rw [if_pos pa,if_pos pa,if_pos a] at u
  rw [if_pos pb,if_pos pb,if_neg b] at v
  exact one_ne_zero (u.trans v.symm)

end
end Zetheon

namespace Zetheon
open Seventh Five
set_option maxRecDepth 8192
set_option maxHeartbeats 5000000

/-- Every other lane hits immediately. The wheel's exceptional primes
are covered too. -/
theorem outside {p : ℕ} (hp : p.Prime) (h : ¬active (p%210)) : First p 1 := by
  by_cases two : p = 2
  · subst p
    apply (first_iff hp.pos).mpr
    constructor
    · rw [pow_one,spec hp.pos,label2.1]
      simp
    · intro e he
      have a : e = 0 := by omega
      simpa only [a,pow_zero] using (first751 0).mpr (by decide)
  have o := hp.eq_two_or_odd.resolve_left two
  have b : p%105 ∉ ([1,4,16,46,64,79] : List ℕ) := by
    have t : ∀ j : Fin 210, j.val%2 = 1 →
        j.val%105 ∈ ([1,4,16,46,64,79] : List ℕ) →
        j.val ∈ ([1,79,109,121,151,169] : List ℕ) := by decide +kernel
    rw [← Nat.mod_mod_of_dvd p (by decide : 2 ∣ 210)] at o
    rw [← Nat.mod_mod_of_dvd p (by decide : 105 ∣ 210)]
    exact fun d => h (t ⟨_,Nat.mod_lt _ (by decide)⟩ o d)
  apply (first_iff hp.pos).mpr
  constructor
  · rw [pow_one,spec hp.pos,prime4 hp,letter,if_neg b]
    simp
  · intro e he
    have a : e = 0 := by omega
    simpa only [a,pow_zero] using (first751 0).mpr (by decide)

/-- Of the two age-seven classes, the one still missing after multiplication
by 79 is exactly the identity residue modulo 11 on primes. -/
theorem branch79 {p : ℕ} (hp : p.Prime) (h : First p 7) :
    Miss (79*p) ↔ p%11 = 1 := by
  have a := ((prime_rule hp).mp h).1.1
  have b := ((coordinates hp.pos).mp h).2
  rw [prod_spec (by decide) hp.pos,label79.1,label79.2,b,prime4 hp,letter,if_pos a]
  exact (by decide +kernel : ∀ i : Fin 11, i.val ∈ ([1,3,4,5,9] : List ℕ) →
    ((op4 2 (Four.advance 11 i.val 0) ≠ 4 ∧ op19 2 1 ≠ 17) ↔ i.val = 1))
    ⟨p%11,Nat.mod_lt _ (by decide)⟩ ((prime_rule hp).mp h).1.2

end Zetheon

#print axioms Zetheon.lane_test
#print axioms Zetheon.same_lane
#print axioms Zetheon.lift_counts
#print axioms Zetheon.active_ages
#print axioms Zetheon.four_primes
#print axioms Zetheon.one_fails
#print axioms Zetheon.root18
#print axioms Zetheon.channel11
#print axioms Zetheon.channel19
#print axioms Zetheon.test11
#print axioms Zetheon.test19
#print axioms Zetheon.two_work
#print axioms Zetheon.restored
#print axioms Zetheon.analytical_recovery
#print axioms Zetheon.old_bound
#print axioms Zetheon.old_fails_analytically
#print axioms Zetheon.outside
#print axioms Zetheon.branch79


/-!
# The sixth power returns at twelve gates
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

For the twelve allowed first denominators, the prime p = 70849 first
succeeds at p^11. Its square n = p² therefore first succeeds at n^6.
The proof uses the original rational equation. Nothing here asserts minimality of the gate count.
-/
namespace ReturnSix
open Four

set_option maxRecDepth 8192
set_option maxHeartbeats 5000000

def p : ℕ := 70849
def base : ℕ := p^2

theorem prime : Nat.Prime p := by
  have b : p < 267 * 267 := by decide
  have f : ∀ d : Fin 267, 2 ≤ d.val → ¬ d.val ∣ p := by decide +kernel
  exact Nat.prime_def_le_sqrt.mpr ⟨by decide, fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

/-- Split off the copies of p. No coprimality assumption on the cofactor. -/
private theorem split_factor {d a k : ℕ} (h : d ∣ p^k * a) :
    ∃ u j : ℕ, u ∣ a ∧ j ≤ k ∧ d = p^j * u := by
  induction k generalizing d with
  | zero =>
    simp only [pow_zero,one_mul] at h
    exact ⟨d,0,h,le_rfl,by simp⟩
  | succ k ih =>
    rw [pow_succ',Nat.mul_assoc] at h
    by_cases hd : p ∣ d
    · obtain ⟨t,rfl⟩ := hd
      obtain ⟨u,j,hu,hj,ht⟩ := ih (Nat.dvd_of_mul_dvd_mul_left prime.pos h)
      exact ⟨u,j+1,hu,by omega,by rw [ht,pow_succ',Nat.mul_assoc]⟩
    · obtain ⟨u,j,hu,hj,ht⟩ := ih ((prime.coprime_iff_not_dvd.mpr hd).symm.dvd_of_dvd_mul_left h)
      exact ⟨u,j,hu,by omega,ht⟩

private theorem coprime_test :
    ∀ m : Fin 13, 0 < m.val → Nat.Coprime (p^10 * m.val) (4*m.val-1) := by
  decide +kernel

private theorem divisor_test :
    ∀ m : Fin 13, 0 < m.val → ∀ u : Fin (m.val*m.val+1), u.val ∣ m.val*m.val →
    ∀ j : Fin 21, ¬ p^j.val * u.val ≡ p^10 * m.val * (4*m.val-1-1) [MOD 4*m.val-1] := by
  decide +kernel

theorem fifth_misses (m : ℕ) (hm : 1 ≤ m) (hl : m ≤ 12) :
    ¬ Egyptian (base^5) m := by
  have b : base^5 = p^10 := by rw [base,← pow_mul]
  have hN : 0 < p^10*m := Nat.mul_pos (Nat.pow_pos prime.pos) hm
  have hq : 1 < 4*m-1 := by omega
  have hc : Nat.Coprime (p^10*m) (4*m-1) := coprime_test ⟨m,by omega⟩ hm
  rw [b,egyptian_iff (Nat.pow_pos prime.pos) hm (by omega : (4*m-1)+1 = 4*m),hit_iff hq hN hc]
  rintro ⟨d,hd,hr⟩
  rw [show p^10 * m * (p^10 * m) = p^20 * (m*m) by ring] at hd
  obtain ⟨u,j,hu,hj,rfl⟩ := split_factor hd
  exact divisor_test ⟨m,by omega⟩ hm ⟨u,Nat.lt_succ_of_le (Nat.le_of_dvd (Nat.mul_pos hm hm) hu)⟩
    hu ⟨j,by omega⟩ hr

def b : ℕ := (12*p^12 + 9*p^23)/47
def c : ℕ := (12*p^12 + 16*p)/47

theorem witness :
    0 < b ∧ 0 < c ∧
      (4 : ℚ) / (base^6 : ℕ) =
      1 / (((base^6 : ℕ):ℚ)*12) + 1 / (b:ℚ) + 1 / (c:ℚ) := by
  decide +kernel

theorem sixth_hits : Egyptian (base^6) 12 := ⟨b,c,witness⟩

private theorem scale_power {x : ℕ} (pos : 0 < x) {i j : ℕ} (hij : i ≤ j) {m : ℕ} (hm : 1 ≤ m)
    (h : Egyptian (x^i) m) : Egyptian (x^j) m := by
  have eq : 4*m-1+1 = 4*m := by omega
  rw [egyptian_iff (Nat.pow_pos pos) hm eq] at h ⊢
  rw [show j = (j-i)+i by omega,pow_add,Nat.mul_assoc]
  exact scale h (Nat.pow_pos pos)

theorem twelve_gate_age (e : ℕ) :
    (∃ m : ℕ, 1 ≤ m ∧ m ≤ 12 ∧ Egyptian (base^e) m) ↔ 6 ≤ e := by
  constructor
  · rintro ⟨m,hm,hl,h⟩
    by_contra t
    exact fifth_misses m hm hl (scale_power (by decide : 0 < base) (by omega) hm h)
  · intro h
    exact ⟨12,by decide,le_rfl,scale_power (by decide : 0 < base) h (by decide) sixth_hits⟩

def b11 : ℕ := (12*p^11 + 9*p^22)/47
def c11 : ℕ := (12*p^11 + 16)/47

theorem prime_witness :
    0 < b11 ∧ 0 < c11 ∧
      (4 : ℚ) / (p^11 : ℕ) =
      1 / (((p^11 : ℕ):ℚ)*12) + 1 / (b11:ℚ) + 1 / (c11:ℚ) := by
  decide +kernel

theorem eleventh_hits : Egyptian (p^11) 12 := ⟨b11,c11,prime_witness⟩

theorem prime_age (e : ℕ) :
    (∃ m : ℕ, 1 ≤ m ∧ m ≤ 12 ∧ Egyptian (p^e) m) ↔ 11 ≤ e := by
  constructor
  · rintro ⟨m,hm,hl,h⟩
    by_contra t
    apply fifth_misses m hm hl
    rw [base,← pow_mul]
    exact scale_power prime.pos (by omega) hm h
  · intro h
    exact ⟨12,by decide,le_rfl,scale_power prime.pos h (by decide) eleventh_hits⟩

end ReturnSix

#print axioms ReturnSix.prime
#print axioms ReturnSix.fifth_misses
#print axioms ReturnSix.witness
#print axioms ReturnSix.sixth_hits
#print axioms ReturnSix.twelve_gate_age
#print axioms ReturnSix.prime_witness
#print axioms ReturnSix.eleventh_hits
#print axioms ReturnSix.prime_age

/-!
# One instrument on successive positions of the Zetheon wheel
Zolton and ChatGPT · EncapsulatorP

The instrument returns a residue H in 0..18. It is exactly one complex
multiplicative channel with 0 plus 18 distinct phases (channel, faithful).
Each reading is taken before summation. The same-lane position after j
steps is p+210*j. No primality assumption on the shifted input is used.
-/
namespace Rotor
open Zetheon Seventh
set_option maxRecDepth 8192
set_option maxHeartbeats 8000000
set_option synthInstance.maxSize 4096

/-- The sign, with -1 represented by 18 modulo 19. -/
def sign (i : ℕ) : ℕ :=
  if i = 0 then 0 else if i ∈ ([1,3,4,5,9] : List ℕ) then 1 else 18

def H (n : ℕ) : ℕ := (sign (n%11) * (n%19)) % 19
def tap (p j : ℕ) : ℕ := H (p + 210*j)
def localTap (i b j : ℕ) : ℕ := sign ((i+j)%11) * ((b+j)%19) % 19

theorem coordinate (n j : ℕ) : tap n j = localTap (n%11) (n%19) j := by
  have a : (n+210*j)%11 = (n%11+j)%11 := by omega
  have b : (n+210*j)%19 = (n%19+j)%19 := by omega
  rw [tap,H,a,b,localTap]

theorem same_lane_position (n j : ℕ) : (n+210*j)%210 = n%210 := by omega

theorem multiplicative (m n : ℕ) : H (m*n) = H m * H n % 19 := by
  have f : ∀ a b : Fin 11,
      sign (a.val*b.val%11) = sign a.val * sign b.val % 19 := by decide +kernel
  have g : sign (m%11*(n%11)%11) = sign (m%11)*sign (n%11)%19 :=
    f ⟨_,Nat.mod_lt m (by decide)⟩ ⟨_,Nat.mod_lt n (by decide)⟩
  unfold H
  rw [Nat.mul_mod m n 11,g,Nat.mul_mod m n 19, ← Nat.mul_mod, ← Nat.mul_mod]
  congr 1
  ring

noncomputable def sensor (n : ℕ) : ℂ := chi19 (H n)

private theorem period19 (n : ℕ) : chi19 (n%19) = chi19 n := by
  simp only [chi19,phase,Nat.mod_mod]

theorem channel : Channel sensor := by
  constructor
  · intro m n
    unfold sensor
    rw [multiplicative,period19,channel19.1]
  · intro m n h
    have u : m%11 = n%11 := by omega
    have v : m%19 = n%19 := by omega
    unfold sensor H
    rw [u,v]

private theorem faithful19 {a b : ℕ} (ha : a < 19) (hb : b < 19)
    (h : chi19 a = chi19 b) : a = b := by
  have t : ∀ x : Fin 19, tag19 x.val < 18 := by decide +kernel
  have u : ∀ x y : Fin 19, x.val ≠ 0 → y.val ≠ 0 →
      tag19 x.val = tag19 y.val → x.val = y.val := by decide +kernel
  unfold chi19 phase at h
  rw [Nat.mod_eq_of_lt ha,Nat.mod_eq_of_lt hb] at h
  have nz := root18.ne_zero (by decide)
  split_ifs at h with z w w
  · exact z.trans w.symm
  · exact (pow_ne_zero _ nz h.symm).elim
  · exact (pow_ne_zero _ nz h).elim
  · exact u ⟨a,ha⟩ ⟨b,hb⟩ z w (root18.pow_inj (t ⟨a,ha⟩) (t ⟨b,hb⟩) h)

theorem faithful (m n : ℕ) : sensor m = sensor n ↔ H m = H n :=
  ⟨faithful19 (Nat.mod_lt _ (by decide)) (Nat.mod_lt _ (by decide)),
   fun h => congrArg chi19 h⟩

/-- Exactly the age-seven test, using two adjacent positions. -/
def accept (x y : ℕ) : Prop := (x = 2 ∨ x = 10) ∧ y^2%19 = (x+1)^2%19
def select (n : ℕ) : Prop := active (n%210) ∧ accept (tap n 0) (tap n 1)

theorem adjacent {p : ℕ} (hp : Nat.Prime p) : First p 7 ↔ select p := by
  rw [lane_test hp,chosen,select,coordinate,coordinate]
  have f : ∀ i : Fin 11, ∀ b : Fin 19,
      (i.val ∈ ([1,3,4,5,9] : List ℕ) ∧ (b.val = 2 ∨ b.val = 10)) ↔
      accept (localTap i.val b.val 0) (localTap i.val b.val 1) := by
    unfold accept
    decide +kernel
  exact Iff.rfl.and (f ⟨_,Nat.mod_lt _ (by decide)⟩ ⟨_,Nat.mod_lt _ (by decide)⟩)

open scoped Classical
noncomputable def coefficients := restricted fun n => if select n then 1 else 0

theorem recovered (s : ℂ) (hs : 1 < s.re) :
    LSeriesSummable coefficients s ∧ LSeries coefficients s = LSeries target s := by
  have a : coefficients = target := by
    funext n
    simp only [coefficients,restricted,target]
    by_cases h : n.Prime
    · rw [adjacent h]
    · simp [h]
  rw [a]
  exact ⟨(analytical_recovery s hs).1,rfl⟩

/-- Output zero denotes perpetual misses. Lane activity is checked separately. -/
def decodeAge (x y : ℕ) : ℕ :=
  if x = 0 ∨ y = 0 then 1
  else if y^2%19 = (x+4)^2%19 then ages 1 x
  else if y = (x+15)%19 then ages 2 (19-x)
  else 1

def prediction (p : ℕ) : ℕ :=
  if p%210 ∈ ([1,79,109,121,151,169] : List ℕ)
  then decodeAge (tap p 0) (tap p 4) else 1

private theorem units {p : ℕ} (hp : Nat.Prime p) (ha : active (p%210)) :
    p%11 ≠ 0 ∧ p%19 ≠ 0 := by
  constructor
  · intro h
    have e := (Nat.prime_dvd_prime_iff_eq (by decide : Nat.Prime 11) hp).mp
      (Nat.dvd_of_mod_eq_zero h)
    subst p
    unfold active at ha
    exact (by decide : 11%210 ∉ ([1,79,109,121,151,169] : List ℕ)) ha
  · intro h
    have e := (Nat.prime_dvd_prime_iff_eq (by decide : Nat.Prime 19) hp).mp
      (Nat.dvd_of_mod_eq_zero h)
    subst p
    unfold active at ha
    exact (by decide : 19%210 ∉ ([1,79,109,121,151,169] : List ℕ)) ha

theorem all_ages {p e : ℕ} (hp : Nat.Prime p) (he : 0 < e) :
    Five.Miss (p^e) ↔ prediction p = 0 ∨ e < prediction p := by
  by_cases ha : active (p%210)
  · have b := units hp ha
    rw [active_ages hp ha b.1 b.2 he]
    have g : ∀ i : Fin 11, ∀ j : Fin 19, i.val ≠ 0 → j.val ≠ 0 →
        decodeAge (localTap i.val j.val 0) (localTap i.val j.val 4) = ages i.val j.val := by
      decide +kernel
    have u : prediction p = ages (p%11) (p%19) := by
      unfold active at ha
      rw [prediction,if_pos ha,coordinate,coordinate]
      exact g ⟨_,Nat.mod_lt _ (by decide)⟩ ⟨_,Nat.mod_lt _ (by decide)⟩ b.1 b.2
    rw [u]
  · have h := outside hp ha e
    unfold active at ha
    rw [prediction,if_neg ha,h]
    omega


/-- The branch that still misses after multiplication by 79. The input
is known to be of age seven. -/
theorem branch_three {p : ℕ} (hp : p.Prime) (h : First p 7) :
    Five.Miss (79*p) ↔
      (tap p 0 + tap p 1 + 1)%19 = 0 ∧ tap p 2 = (tap p 0+2)%19 := by
  rw [branch79 hp h,coordinate,coordinate,coordinate]
  have v : ∀ i : Fin 11, ∀ b : Fin 19, i.val ∈ ([1,3,4,5,9] : List ℕ) →
      (b.val = 2 ∨ b.val = 10) →
      (i.val = 1 ↔ (localTap i.val b.val 0 + localTap i.val b.val 1 + 1)%19 = 0 ∧
        localTap i.val b.val 2 = (localTap i.val b.val 0+2)%19) := by decide +kernel
  obtain ⟨⟨_,u⟩,w⟩ := (prime_rule hp).mp h
  exact v ⟨_,Nat.mod_lt _ (by decide)⟩ ⟨_,Nat.mod_lt _ (by decide)⟩ u w

/-- For a proposed first coordinate i and observed first value x, the
second coordinate has to equal sign(i)*x mod 19. Try the ten possibilities. -/
def recover (x : ℕ) (steps values : List ℕ) : ℕ × ℕ :=
  let i := (([1,2,3,4,5,6,7,8,9,10] : List ℕ).find? fun i =>
    steps.map (localTap i (sign i * x % 19)) == values).getD 0
  (i,sign i * x % 19)

def stride (x : ℕ) := if x ∈ ([1,2,17,18] : List ℕ) then 3 else 1
def smart (x : ℕ) : List ℕ := [stride x,2*stride x]
def straight (_ : ℕ) : List ℕ := [1,2,3,4,5]
def fixedRoute (_ : ℕ) : List ℕ := [3,4,19]
def fly (route : ℕ → List ℕ) (p : ℕ) :=
  let x := tap p 0
  recover x (route x) ((route x).map (tap p))

def Good (r : ℕ → List ℕ) :=
  ∀ i : Fin 11, ∀ b : Fin 19, i.val ≠ 0 → b.val ≠ 0 →
    let x := localTap i.val b.val 0
    recover x (r x) ((r x).map (localTap i.val b.val)) = (i.val,b.val)

theorem smart_ok : Good smart := by unfold Good; decide +kernel
theorem straight_ok : Good straight := by unfold Good; decide +kernel
theorem fixed_ok : Good fixedRoute := by unfold Good; decide +kernel

theorem fly_correct {r : ℕ → List ℕ} (ok : Good r) {p : ℕ}
    (a : p%11 ≠ 0) (b : p%19 ≠ 0) :
    fly r p = (p%11,p%19) := by
  have g : tap p = localTap (p%11) (p%19) := funext (coordinate p)
  unfold fly
  rw [g]
  exact ok ⟨_,Nat.mod_lt _ (by decide)⟩ ⟨_,Nat.mod_lt _ (by decide)⟩ a b

theorem adaptive_three {p : ℕ} (hp : p.Prime) (ha : active (p%210)) :
    fly smart p = (p%11,p%19) :=
  fly_correct smart_ok (units hp ha).1 (units hp ha).2

theorem consecutive_six {p : ℕ} (hp : p.Prime) (ha : active (p%210)) :
    fly straight p = (p%11,p%19) :=
  fly_correct straight_ok (units hp ha).1 (units hp ha).2

/-- Elementary bounded primality certificate for the explicit witnesses. -/
private theorem cert (p : ℕ) (h : 2 ≤ p) (b : p < 240*240)
    (f : ∀ d : Fin 240, 2 ≤ d.val → ¬ d.val ∣ p) : Nat.Prime p :=
  Nat.prime_def_le_sqrt.mpr ⟨h,fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

def logReads (p k : ℕ) : List ℕ := (List.range k).map (tap p)
theorem five_fail :
    Nat.Prime 26161 ∧ Nat.Prime 54091 ∧ 26161%210 = 121 ∧ 54091%210 = 121 ∧
    logReads 26161 5 = [17,18,0,18,17] ∧ logReads 54091 5 = logReads 26161 5 ∧
    26161%11 ≠ 54091%11 ∧ tap 26161 5 = 16 ∧ tap 54091 5 = 3 := by
  exact ⟨cert _ (by decide) (by decide) (by decide +kernel),
    cert _ (by decide) (by decide) (by decide +kernel),by decide +kernel⟩

theorem adjacent_pair :
    Nat.Prime 751 ∧ Nat.Prime 36451 ∧ 751%210 = 36451%210 ∧
    logReads 751 2 = [10,11] ∧ logReads 36451 2 = [10,10] ∧
    First 751 7 ∧ First 36451 1 := by
  have hp : Nat.Prime 36451 := cert _ (by decide) (by decide) (by decide +kernel)
  refine ⟨primes_and_identity.1,hp,by decide,by decide,by decide,first751,?_⟩
  rw [first_iff hp.pos]
  constructor
  · rw [all_ages hp (by decide)]
    decide +kernel
  · intro e he
    simpa only [show e = 0 by omega,pow_zero] using (first751 0).mpr (by decide)

/-- Four genuine primes suffice to defeat every choice of the second stop
from the first value and the lane. All have first reading 2, lane 121 and
residue 2 mod 19. At any offset, one of only three signs can be observed. -/
theorem two_adaptive_fail (move : ℕ → ℕ → ℕ) (read11 : ℕ → ℕ → ℕ → ℕ) :
    ¬ ∀ p : ℕ, Nat.Prime p → active (p%210) →
      read11 (p%210) (tap p 0) (tap p (move (p%210) (tap p 0))) = p%11 := by
  intro all
  have obs (p i : ℕ) (hp : p.Prime) (hl : p%210 = 121)
      (a : p%11 = i) (b : p%19 = 2) (v : tap p 0 = 2) :
      read11 121 2 (sign ((i+move 121 2)%11) * ((2+move 121 2)%19) % 19) = i := by
    have g := all p hp (by rw [hl]; unfold active; decide)
    rw [hl,v,coordinate,a,b,localTap] at g
    exact g
  have g₁ := obs 34981 1 (cert _ (by decide) (by decide) (by decide +kernel))
    (by decide) (by decide) (by decide) (by decide)
  have g₃ := obs 3061 3 (cert _ (by decide) (by decide) (by decide +kernel))
    (by decide) (by decide) (by decide) (by decide)
  have g₅ := obs 15031 5 (cert _ (by decide) (by decide) (by decide +kernel))
    (by decide) (by decide) (by decide) (by decide)
  have g₉ := obs 38971 9 (cert _ (by decide) (by decide) (by decide +kernel))
    (by decide) (by decide) (by decide) (by decide)
  let s (u i : ℕ) := sign ((i+u)%11)
  have pair (j : ℕ) : s j 1 = s j 3 ∨ s j 1 = s j 5 ∨ s j 1 = s j 9 ∨
      s j 3 = s j 5 ∨ s j 3 = s j 9 ∨ s j 5 = s j 9 := by
    have q : ∀ u : Fin 11, s u.val 1 = s u.val 3 ∨ s u.val 1 = s u.val 5 ∨
        s u.val 1 = s u.val 9 ∨ s u.val 3 = s u.val 5 ∨
        s u.val 3 = s u.val 9 ∨ s u.val 5 = s u.val 9 := by
      unfold s
      decide +kernel
    have u (i : ℕ) : s j i = s (j%11) i := by
      unfold s
      rw [Nat.add_mod_mod]
    rw [u 1,u 3,u 5,u 9]
    exact q ⟨_,Nat.mod_lt _ (by decide)⟩
  have f := pair (move 121 2)
  unfold s at f
  rcases f with u|u|u|u|u|u
  · rw [u,g₃] at g₁; contradiction
  · rw [u,g₅] at g₁; contradiction
  · rw [u,g₉] at g₁; contradiction
  · rw [u,g₅] at g₃; contradiction
  · rw [u,g₉] at g₃; contradiction
  · rw [u,g₉] at g₅; contradiction

/-- Three consecutive readings do not classify all prime ages. -/
theorem three_shared :
    Nat.Prime 22171 ∧ Nat.Prime 6211 ∧ 22171%210 = 6211%210 ∧
    logReads 22171 3 = logReads 6211 3 ∧ First 22171 3 ∧ First 6211 1 := by
  have h : Nat.Prime 22171 := cert _ (by decide) (by decide) (by decide +kernel)
  have g : Nat.Prime 6211 := cert _ (by decide) (by decide) (by decide +kernel)
  refine ⟨h,g,by decide,by decide,?_,?_⟩
  · intro e
    cases e with
    | zero => simpa only [pow_zero] using (first751 0).trans (show 0 < 7 ↔ 0 < 3 by decide)
    | succ e =>
      rw [all_ages h (by omega),show prediction 22171 = 3 by decide]
      simp
  · intro e
    cases e with
    | zero => simpa only [pow_zero] using (first751 0).trans (show 0 < 7 ↔ 0 < 1 by decide)
    | succ e =>
      rw [all_ages g (by omega),show prediction 6211 = 1 by decide]
      simp

end Rotor

#print axioms Rotor.coordinate
#print axioms Rotor.same_lane_position
#print axioms Rotor.multiplicative
#print axioms Rotor.channel
#print axioms Rotor.faithful
#print axioms Rotor.adjacent
#print axioms Rotor.recovered
#print axioms Rotor.all_ages
#print axioms Rotor.branch_three
#print axioms Rotor.smart_ok
#print axioms Rotor.straight_ok
#print axioms Rotor.fixed_ok
#print axioms Rotor.fly_correct
#print axioms Rotor.adaptive_three
#print axioms Rotor.consecutive_six
#print axioms Rotor.five_fail
#print axioms Rotor.adjacent_pair
#print axioms Rotor.two_adaptive_fail
#print axioms Rotor.three_shared
end Part0

section Part1
/-!
# Zetheon's zero-derivative decoder
Zolton + ChatGPT · 31 December 2026
The exponent is written t+1. Slots and readings are indexed from zero.
-/
noncomputable section
open scoped Classical
open Filter Topology Finset
namespace Jet
set_option maxHeartbeats 1200000
set_option maxRecDepth 5000

def x (r d i : ℕ) : ℝ := (r:ℝ) + d * (i:ℝ)
def w (r d t i : ℕ) : ℝ := 1 / x r d i ^ (t+1)
def cap (r d t i : ℕ) : ℝ := 1 / ((t:ℝ)*d * x r d i ^ t)
def tail (v : ℕ → ℝ) (i : ℕ) := ∑' k, v (k+i)
def onBits (v : ℕ → ℝ) (a : ℕ → Prop) (i : ℕ) := if a i then v i else 0
def sample (v : ℕ → ℝ) (a : ℕ → Prop) := ∑' i, onBits v a i

variable {r d t : ℕ} {v : ℕ → ℝ}
theorem xp (hr : 0 < r) (d i : ℕ) : 0 < x r d i := by unfold x; positivity
theorem wp (hr : 0 < r) (d t i : ℕ) : 0 < w r d t i := by
  have := xp hr d i
  unfold w
  positivity

theorem step {y h : ℝ} (hy : 0 < y) (hh : 0 < h) (ht : 0 < t) :
    1 / (y+h)^(t+1) + 1 / ((t:ℝ)*h*(y+h)^t) ≤ 1 / ((t:ℝ)*h*y^t) := by
  have hp : 0 < (t:ℝ) := by exact_mod_cast ht
  have hz : 0 < y+h := by positivity
  have a : 1 + (t:ℝ)* (h/(y+h)) ≤ ((y+h)/y)^t := by
    rw [show (y+h)/y = 1 + h/y by field_simp]
    apply le_trans _ (one_add_mul_le_pow (by linarith [show 0 < h/y by positivity] : (-2:ℝ) ≤ h/y) t)
    exact add_le_add_left (mul_le_mul_of_nonneg_left
      (div_le_div_of_nonneg_left hh.le hy (show y ≤ y+h by linarith)) hp.le) _
  calc
    _ = (1 + (t:ℝ)*(h/(y+h))) / ((t:ℝ)*h*(y+h)^t) := by rw [pow_succ]; field_simp; ring
    _ ≤ ((y+h)/y)^t / ((t:ℝ)*h*(y+h)^t) := div_le_div_of_nonneg_right a (by positivity)
    _ = _ := by rw [div_pow]; field_simp; ring

theorem cap_step (hr : 0 < r) (hd : 0 < d) (ht : 0 < t) (i : ℕ) :
    w r d t (i+1) + cap r d t (i+1) ≤ cap r d t i := by
  have eq : x r d (i+1) = x r d i + d := by unfold x; push_cast; ring
  unfold w cap
  rw [eq]
  exact step (xp hr d i) (by exact_mod_cast hd) ht

theorem tail_bound (hr : 0 < r) (hd : 0 < d) (ht : 0 < t) (i : ℕ) :
    tail (w r d t) (i+1) ≤ cap r d t i := by
  apply Real.tsum_le_of_sum_range_le (fun n => (wp hr _ _ _).le)
  intro n
  have a : ∀ m : ℕ, (∑ j ∈ range m, w r d t (j+(i+1))) + cap r d t (m+i) ≤ cap r d t i := by
    intro m
    induction m with
    | zero => simp
    | succ m ih =>
      rw [sum_range_succ, show m+(i+1) = m+i+1 by omega, show m+1+i = m+i+1 by omega, add_assoc]
      exact (add_le_add_left (cap_step hr hd ht (m+i)) _).trans ih
  apply le_trans _ (a n)
  apply le_add_of_nonneg_right
  have := xp hr d (n+i)
  unfold cap
  positivity

theorem ws (r : ℕ) (hd : 0 < d) (ht : 0 < t) : Summable (w r d t) := by
  have h : Function.Injective (fun i : ℕ => r+d*i) := by
    intro i j e
    exact Nat.eq_of_mul_eq_mul_left hd (Nat.add_left_cancel e)
  have g := (Real.summable_one_div_nat_pow.mpr (show 1 < t+1 by omega)).comp_injective h
  simpa only [Function.comp_def, Nat.cast_add,Nat.cast_mul,w,x] using g

theorem split (hv : Summable v) (i : ℕ) : tail v i = v i + tail v (i+1) := by
  have g := ((summable_nat_add_iff i).mpr hv).tsum_eq_zero_add
  simpa only [tail,zero_add, show ∀ k : ℕ, k+1+i=k+(i+1) from fun k => by omega] using g

theorem bs (hv : Summable v) (h : ∀ n, 0 ≤ v n) (a : ℕ → Prop) :
    Summable (onBits v a) :=
  hv.of_nonneg_of_le (fun i => by unfold onBits; split <;> simp [h])
    (fun i => by unfold onBits; split <;> simp [h])

theorem bt (hv : Summable v) (h : ∀ n, 0 ≤ v n) (a : ℕ → Prop) (i : ℕ) :
    0 ≤ tail (onBits v a) i ∧ tail (onBits v a) i ≤ tail v i := by
  exact ⟨tsum_nonneg (fun j => by unfold onBits; split <;> simp [h]),
    ((summable_nat_add_iff i).mpr (bs hv h a)).tsum_le_tsum
      (fun j => by unfold onBits; split <;> simp [h]) ((summable_nat_add_iff i).mpr hv)⟩

/-- Only y, the weights and the threshold are supplied. -/
def residual (v : ℕ → ℝ) (θ y : ℝ) : ℕ → ℝ
  | 0 => y
  | k+1 => let z := residual v θ y k
           if θ*v k ≤ z then z - v k else z

def read (v : ℕ → ℝ) (θ y : ℝ) (k : ℕ) : Prop := θ*v k ≤ residual v θ y k

theorem decode (hv : Summable v) (h : ∀ n, 0 ≤ v n) (a : ℕ → Prop)
    {θ ε y : ℝ} {K : ℕ} (hy : |y - sample v a| ≤ ε)
    (gap : ∀ i ≤ K, tail v (i+1) + ε < θ*v i ∧ θ*v i ≤ v i - ε) :
    ∀ i ≤ K, read v θ y i ↔ a i := by
  have main : ∀ i ≤ K, residual v θ y i = tail (onBits v a) i + (y - sample v a) ∧
      (read v θ y i ↔ a i) := by
    intro i
    induction i with
    | zero =>
      intro hi
      have z : residual v θ y 0 = tail (onBits v a) 0 + (y - sample v a) := by
        simp [residual,tail,sample]
      refine ⟨z,?_⟩
      unfold read
      rw [z, split (bs hv h a) 0]
      have u := bt hv h a (0+1)
      have g := gap 0 hi
      have e := abs_le.mp hy
      by_cases ha : a 0 <;> simp only [onBits,ha,if_true,if_false] at * <;>
        first | exact iff_of_true (by linarith) ha | exact iff_of_false (by linarith) ha
    | succ i ih =>
      intro hi
      obtain ⟨eq, good⟩ := ih (by omega)
      have z : residual v θ y (i+1) = tail (onBits v a) (i+1) + (y - sample v a) := by
        unfold read at good
        rw [residual]
        rw [if_congr good rfl rfl, eq,split (bs hv h a) i]
        by_cases ha : a i <;> simp only [onBits,ha,if_true,if_false] <;> ring
      refine ⟨z,?_⟩
      unfold read
      rw [z, split (bs hv h a) (i+1)]
      have u := bt hv h a (i+1+1)
      have g := gap (i+1) hi
      have e := abs_le.mp hy
      by_cases ha : a (i+1) <;> simp only [onBits,ha,if_true,if_false] at * <;>
        first | exact iff_of_true (by linarith) ha | exact iff_of_false (by linarith) ha
  exact fun i hi => (main i hi).2

theorem general (hr : 0 < r) (hd : 0 < d) (ht : 0 < t)
    {K : ℕ} (hk : r + d*K < t*d) (a : ℕ → Prop) :
    ∀ i ≤ K, read (w r d t) 1 (sample (w r d t) a) i ↔ a i := by
  apply decode (ws r hd ht) (fun n => (wp hr _ _ n).le) a (ε:=0) (by simp)
  intro i hi
  simp only [add_zero,one_mul,sub_zero,le_refl,and_true]
  apply lt_of_le_of_lt (tail_bound hr hd ht i)
  have h : x r d i < (t:ℝ)*d := by
    unfold x
    exact_mod_cast (lt_of_le_of_lt (Nat.add_le_add_left (Nat.mul_le_mul_left d hi) r) hk)
  unfold cap w
  rw [pow_succ']
  have hx := xp hr d i
  exact one_div_lt_one_div_of_lt (by positivity) (mul_lt_mul_of_pos_right h (by positivity))

/-- One real sample with absolute error at most 10^(-14) suffices.
The four coefficients are arbitrary binary digits, even at composite inputs. -/
theorem four (a : ℕ → Prop) {y : ℝ} (hy : |y - sample (w 121 210 3) a| ≤ 1 / 10^14) :
    ∀ i ≤ 3, read (w 121 210 3) (97/100) y i ↔ a i := by
  have hv : Summable (w 121 210 3) := ws 121 (by decide) (by decide)
  apply decode hv (fun n => (wp (by decide) _ _ n).le) a hy
  intro i hi
  rw [split hv (i+1)]
  refine ⟨lt_of_le_of_lt (add_le_add_right
    (add_le_add_left (tail_bound (by decide : 0<121) (by decide : 0<210) (by decide : 0<3) (i+1)) _) _) ?_,?_⟩
  all_goals
    have e : i = 0 ∨ i = 1 ∨ i = 2 ∨ i = 3 := by omega
    rcases e with rfl|rfl|rfl|rfl <;> norm_num [w,cap,x]

/-- The converse. Whenever each remaining weight fits inside its following tail,
every value between zero and the sum is represented by a binary subsequence.
The greedy recursion starts at the desired value z. -/
theorem fill (hv : Summable v) (h : ∀ i, 0 ≤ v i) (hc : ∀ i, v i ≤ tail v (i+1))
    {z : ℝ} (hz : 0 ≤ z) (hu : z ≤ tail v 0) :
    ∃ a : ℕ → Prop, sample v a = z := by
  let a := read v 1 z
  have e (i : ℕ) : residual v 1 z (i+1) = residual v 1 z i - onBits v a i := by
    unfold a onBits read
    rw [residual]
    split <;> simp
  have b (i : ℕ) : 0 ≤ residual v 1 z i ∧ residual v 1 z i ≤ tail v i := by
    induction i with
    | zero => exact ⟨hz,hu⟩
    | succ i ih =>
      rw [residual, show (1:ℝ)*v i = v i by simp]
      have j := hc i
      rw [split hv i] at ih
      split <;> constructor <;> linarith
  have y (i : ℕ) : residual v 1 z i = z - ∑ k ∈ range i, onBits v a k := by
    induction i with
    | zero => simp [residual]
    | succ i ih => rw [e, ih, sum_range_succ]; ring
  have zero : Tendsto (residual v 1 z) atTop (𝓝 0) :=
    tendsto_of_tendsto_of_tendsto_of_le_of_le tendsto_const_nhds (tendsto_sum_nat_add v)
      (fun i => (b i).1) (fun i => (b i).2)
  have aux := ((bs hv h a).hasSum.tendsto_sum_nat.const_sub z)
  have zz := tendsto_nhds_unique (aux.congr' (Filter.Eventually.of_forall (fun i => (y i).symm))) zero
  exact ⟨a,(sub_eq_zero.mp zz).symm⟩

private theorem ratio (t : ℕ) (ht : t ≤ 2) (k j : ℕ) :
    ((751:ℝ) / (751+210*(j+1:ℕ)))^3 ≤
      w 121 210 t (j+(k+3+1)) / w 121 210 t (k+3) := by
  have u := xp (by decide : 0<121) 210 (k+3)
  have v' := xp (by decide : 0<121) 210 (j+(k+3+1))
  unfold w
  rw [one_div,one_div,inv_div_inv,← div_pow]
  have a : (751:ℝ) / (751+210*(j+1:ℕ)) ≤ x 121 210 (k+3) / x 121 210 (j+(k+3+1)) := by
    rw [div_le_div_iff₀ (by positivity) v']
    unfold x
    push_cast
    nlinarith [show (0:ℝ) ≤ j*k by positivity]
  refine le_trans (pow_le_pow_of_le_one (by positivity) ?_ (show t+1 ≤ 3 by omega))
    (pow_le_pow_left₀ (by positivity) a _)
  apply (div_le_iff₀ (by positivity)).mpr
  linarith [show (0:ℝ) ≤ 210*(j+1:ℕ) by positivity]

theorem overlap (ht : 0 < t) (hl : t ≤ 2) (k : ℕ) :
    w 121 210 t (k+3) ≤ tail (w 121 210 t) (k+3+1) := by
  let a := w 121 210 t
  let b := fun j : ℕ => a (j+(k+3+1))
  have h : Summable b := (summable_nat_add_iff _).mpr (ws 121 (by decide) ht)
  apply le_trans _ (h.sum_le_tsum (range 4) (fun i _ => (wp (by decide) _ _ _).le))
  have h0 : 0 < a (k+3) := wp (by decide) _ _ _
  have g (j : ℕ) : ((751:ℝ) / (751+210*(j+1:ℕ)))^3 * a (k+3) ≤ b j :=
    (le_div_iff₀ h0).mp (ratio t hl k j)
  have l := Finset.sum_le_sum (s:=range 4) (fun i _ => g i)
  apply le_trans _ l
  rw [← Finset.sum_mul]
  exact le_mul_of_one_le_left h0.le (by norm_num [sum_range_succ])

/-- At exponents 2 and 3, other binary streams can imitate a single
coefficient at position 751, even when all earlier coefficients agree. -/
theorem collision (ht : 0 < t) (hl : t ≤ 2) :
    ∃ a b : ℕ → Prop, (∀ i < 3, a i ↔ b i) ∧ a 3 ∧ ¬ b 3 ∧
      sample (w 121 210 t) a = sample (w 121 210 t) b := by
  let u := w 121 210 t
  let v := fun i : ℕ => u (i+4)
  have hv : Summable v := (summable_nat_add_iff _).mpr (ws 121 (by decide) ht)
  have hc (i : ℕ) : v i ≤ tail v (i+1) := by
    have q := overlap ht hl (i+1)
    unfold tail v u
    simp only [tail,show i+1+3=i+4 by omega] at q
    simpa only [add_assoc] using q
  obtain ⟨c,he⟩ := fill hv (fun i => (wp (by decide) _ _ _).le) hc
    (z:=u 3) (wp (by decide) _ _ _).le (by simpa [tail,u,v] using overlap ht hl 0)
  let a := fun i : ℕ => i = 3
  let b := fun i : ℕ => 4 ≤ i ∧ c (i-4)
  refine ⟨a,b,fun i hi => by simp [a,b,show i ≠ 3 by omega,show ¬4 ≤ i by omega],rfl,
    fun h => (by omega : ¬4 ≤ 3) h.1,?_⟩
  have hu : Summable u := ws 121 (by decide) ht
  change sample u a = sample u b
  have ha : sample u a = u 3 := by
    have e : onBits u a = fun i => if i = 3 then u 3 else 0 := by
      funext i
      by_cases hi : i = 3 <;> simp [hi,onBits,a]
    rw [sample,e,tsum_ite_eq]
  rw [ha,sample,← (bs hu (fun n => (wp (by decide) _ _ n).le) b).sum_add_tsum_nat_add 4]
  have emp : ∑ i ∈ range 4, onBits u b i = 0 := by
    apply sum_eq_zero
    intro i hi
    simp [onBits,b,Nat.not_le_of_gt (mem_range.mp hi)]
  rw [emp,zero_add,← he]
  apply tsum_congr
  intro i
  simp [onBits,v,b]

def primeBits (r : ℕ) (i : ℕ) := Nat.Prime (r+210*i)
def lane (r : ℕ) : ℕ → ℂ := Zetheon.old (fun j => if j.val = r then 1 else 0)
theorem lane_sample {r : ℕ} (hr : 0 < r) (hl : r < 210) (t : ℕ) :
    LSeries (lane r) ((↑(t+1:ℕ)):ℂ) =
      (sample (w r 210 t) (primeBits r) : ℂ) := by
  let f := LSeries.term (lane r) ((↑(t+1:ℕ)):ℂ)
  have inj : Function.Injective (fun i : ℕ => r+210*i) := by intro a b e; dsimp at e; omega
  have supp : Function.support f ⊆ Set.range (fun i : ℕ => r+210*i) := by
    intro n hn
    by_cases he : n % 210 = r
    · exact ⟨n/210,by dsimp; omega⟩
    exfalso
    apply hn
    simp [f,LSeries.term_def,lane,Zetheon.old,Zetheon.restricted,he]
  change (∑' n, f n) = _
  rw [← inj.tsum_eq supp,sample,Complex.ofReal_tsum]
  apply tsum_congr
  intro i
  have ne : r+210*i ≠ 0 := by omega
  have m : (r+210*i)%210 = r := by omega
  unfold f
  rw [LSeries.term_of_ne_zero ne,Complex.cpow_natCast]
  by_cases hp : Nat.Prime (r+210*i) <;>
    simp [onBits,primeBits,w,x,lane,Zetheon.old,Zetheon.restricted,hp,m]

theorem real_four {y : ℝ} (hy : |y - (LSeries (lane 121) 4).re| ≤ 1/10^14) :
    ∀ i ≤ 3, read (w 121 210 3) (97/100) y i ↔ Nat.Prime (121+210*i) := by
  have e := lane_sample (r:=121) (by decide) (by decide) 3
  norm_num only [Nat.reduceAdd, Nat.cast_ofNat] at e
  rw [e,Complex.ofReal_re] at hy
  exact four (primeBits 121) hy

/-- The binary stream for the original aggregate F. Entry i stands for i+1. -/
def activeBits (i : ℕ) := Nat.Prime (i+1) ∧ Zetheon.active ((i+1)%210)
def agg : ℕ → ℂ := Zetheon.old (fun j => if Zetheon.active j.val then 1 else 0)

theorem agg_sample (t : ℕ) :
    LSeries agg ((↑(t+1:ℕ)):ℂ) = (sample (w 1 1 t) activeBits : ℂ) := by
  let f := LSeries.term agg ((↑(t+1:ℕ)):ℂ)
  have inj : Function.Injective (fun i : ℕ => i+1) := by intro a b e; dsimp at e; omega
  have supp : Function.support f ⊆ Set.range (fun i : ℕ => i+1) := by
    intro n hn
    cases n with
    | zero => exact (hn (by simp [f])).elim
    | succ n => exact ⟨n,rfl⟩
  change (∑' n, f n) = _
  rw [← inj.tsum_eq supp,sample,Complex.ofReal_tsum]
  apply tsum_congr
  intro i
  unfold f
  rw [LSeries.term_of_ne_zero (by omega),Complex.cpow_natCast]
  by_cases hp : Nat.Prime (i+1) <;> by_cases ha : Zetheon.active ((i+1)%210) <;>
    simp [onBits,activeBits,w,x,agg,Zetheon.old,Zetheon.restricted,hp,ha,add_comm (1:ℂ)]

/-- Recover any finite prefix, directly from a single real value of F at N+2. -/
def bit (N i : ℕ) := read (w 1 1 (N+1)) 1
    (LSeries agg (↑(N+1+1:ℕ))).re i

theorem bit_iff {i N : ℕ} (hi : i < N) : bit N i ↔ activeBits i := by
  rw [bit,agg_sample,Complex.ofReal_re]
  exact general (by decide) (by decide) (by omega)
    (K:=i) (by simp; omega) activeBits i le_rfl

def mask (n : ℕ) := Zetheon.square11 (n%11) ∧ (n%19 = 2 ∨ n%19 = 10)
def reconstruct (N : ℕ) (s : ℂ) :=
  ∑ i ∈ range N, if bit N i ∧ mask (i+1) then 1 / ((↑(i+1:ℕ):ℂ)^s) else 0

theorem exact_prefix (N : ℕ) (s : ℂ) :
    reconstruct N s = ∑ n ∈ range (N+1), LSeries.term Zetheon.target s n := by
  rw [sum_range_succ',LSeries.term_zero,add_zero]
  apply Finset.sum_congr rfl
  intro i hi
  rw [LSeries.term_of_ne_zero (Nat.succ_ne_zero i)]
  by_cases hp : Nat.Prime (i+1)
  · rw [bit_iff (mem_range.mp hi)]
    simp only [activeBits,mask,Zetheon.target,Zetheon.restricted,hp,if_true,
      Zetheon.lane_test hp,Zetheon.chosen,true_and,and_assoc]
    split <;> simp_all
  · rw [bit_iff (mem_range.mp hi)]
    simp [activeBits,Zetheon.target,Zetheon.restricted,hp]

theorem limit (s : ℂ) (hs : 1 < s.re) :
    Tendsto (fun N => reconstruct N s) atTop (𝓝 (LSeries Zetheon.target s)) := by
  have a : Summable (LSeries.term Zetheon.target s) := (Zetheon.analytical_recovery s hs).1
  have h := a.hasSum.tendsto_sum_nat.comp
    (show Tendsto (fun n : ℕ => n+1) atTop atTop from tendsto_atTop_mono
      (f:=id) (fun n => Nat.le_succ _) tendsto_id)
  exact h.congr' (Eventually.of_forall fun n => (exact_prefix n s).symm)

theorem cutoff751 (s : ℂ) {y : ℝ} (hy : |y - (LSeries (lane 121) 4).re| ≤ 1/10^14) :
    (if read (w 121 210 3) (97/100) y 3 then (1:ℂ) / (751:ℂ)^s else 0) =
    ∑ n ∈ range 752, LSeries.term Zetheon.target s n := by
  have hp : Nat.Prime 751 := Seventh.primes_and_identity.1
  have r := (real_four hy 3 le_rfl).mpr hp
  rw [if_pos r,Finset.sum_eq_single_of_mem 751 (by simp)]
  · rw [LSeries.term_of_ne_zero (by decide)]
    simp [Zetheon.target,Zetheon.restricted,hp,Seventh.first751]
  intro b hb h
  have g := mem_range.mp hb
  by_cases p : b.Prime
  · have q : ¬ Seventh.First b 7 := fun a => by have := Seventh.least_base p.pos a; omega
    simp [LSeries.term_def,Zetheon.target,Zetheon.restricted,q]
  · simp [LSeries.term_def,Zetheon.target,Zetheon.restricted,p]

end Jet
end
#print axioms Jet.xp
#print axioms Jet.wp
#print axioms Jet.step
#print axioms Jet.cap_step
#print axioms Jet.tail_bound
#print axioms Jet.ws
#print axioms Jet.split
#print axioms Jet.bs
#print axioms Jet.bt
#print axioms Jet.decode
#print axioms Jet.general
#print axioms Jet.four
#print axioms Jet.fill
#print axioms Jet.overlap
#print axioms Jet.collision
#print axioms Jet.lane_sample
#print axioms Jet.real_four
#print axioms Jet.agg_sample
#print axioms Jet.bit_iff
#print axioms Jet.exact_prefix
#print axioms Jet.limit
#print axioms Jet.cutoff751
end Part1

section Part2
/-!
# Pointwise estimate for the pooled degree-twenty differential filter

Zolton + ChatGPT · EncapsulatorP · 31 December 2026

The finite list includes every input from 8 through 750 lying in the six
active lanes, including composite inputs. A factor kills each earlier
candidate. The product is one at 751. At every p ≥ 781 the factor
(751/p)^580 beats growth of this polynomial in log p.
-/

namespace KernelBound
open Real
noncomputable section
set_option maxRecDepth 8192
set_option maxHeartbeats 2000000

def M : List ℕ :=
  [79,109,121,151,169,211,289,319,331,361,379,421,499,529,541,571,589,631,709,739]

def F (m p : ℕ) : ℝ := (Real.log p - Real.log m)/(Real.log 751 - Real.log m)

def budget (m : ℕ) : ℝ := 751 / (751 - (m:ℝ))

theorem members : ∀ m ∈ M, 0 < m ∧ m < 751 := by decide +kernel

theorem total : (M.map budget).sum ≤ 125 := by
  norm_num [M,budget]

theorem small : ((751:ℝ)/781)^455 ≤ 9 / 751^3 := by
  norm_num

theorem factor {m p : ℕ} (hm : 0 < m) (hl : m < 751) (hp : 781 ≤ p) :
    0 ≤ F m p ∧ F m p ≤ Real.exp (budget m * (Real.log p - Real.log 751)) := by
  have hm' : 0 < (m:ℝ) := by exact_mod_cast hm
  have hl' : (m:ℝ) < 751 := by exact_mod_cast hl
  have hp' : (751:ℝ) ≤ p := by exact_mod_cast (show 751 ≤ p by omega)
  have den : 0 < Real.log 751 - Real.log (m:ℝ) :=
    sub_pos.mpr (Real.log_lt_log hm' hl')
  have z : 0 ≤ Real.log p - Real.log 751 :=
    sub_nonneg.mpr (Real.log_le_log (by norm_num) hp')
  have low : (751 - (m:ℝ))/751 ≤ Real.log 751 - Real.log m := by
    have b := Real.log_le_sub_one_of_pos (show 0 < (m:ℝ)/751 by positivity)
    rw [Real.log_div hm'.ne' (by norm_num)] at b
    linarith
  constructor
  · exact div_nonneg (by linarith) den.le
  · calc
      F m p = (Real.log p - Real.log 751) / (Real.log 751 - Real.log m) + 1 := by
        unfold F
        rw [← div_self den.ne', ← add_div]
        ring
      _ ≤ (Real.log p - Real.log 751) / ((751 - (m:ℝ))/751) + 1 :=
        add_le_add_right (div_le_div_of_nonneg_left z (div_pos (sub_pos.mpr hl') (by norm_num)) low) _
      _ = budget m * (Real.log p - Real.log 751) + 1 := by
        unfold budget
        rw [div_div_eq_mul_div]
        ring
      _ ≤ _ := Real.add_one_le_exp _

theorem poly {p : ℕ} (hp : 781 ≤ p) (L : List ℕ)
    (h : ∀ m ∈ L, 0 < m ∧ m < 751) :
    0 ≤ (L.map (fun m => F m p)).prod ∧
    (L.map (fun m => F m p)).prod ≤
      Real.exp ((L.map budget).sum * (Real.log p - Real.log 751)) := by
  induction L with
  | nil => simp
  | cons a t ih =>
    obtain ⟨ha,hb⟩ := h a List.mem_cons_self
    obtain ⟨h₁,h₂⟩ := factor ha hb hp
    obtain ⟨h₃,h₄⟩ := ih (fun m hm => h m (List.mem_cons_of_mem _ hm))
    simp only [List.map_cons,List.prod_cons,List.sum_cons,add_mul,Real.exp_add]
    exact ⟨mul_nonneg h₁ h₃, mul_le_mul h₂ h₄ h₃ (Real.exp_pos _).le⟩

theorem pooled {p : ℕ} (hp : 781 ≤ p) :
    0 ≤ ((751:ℝ)/p)^580 * (M.map (fun m => F m p)).prod ∧
    ((751:ℝ)/p)^580 * (M.map (fun m => F m p)).prod ≤ 9 / 751^3 := by
  have hp' : (781:ℝ) ≤ p := by exact_mod_cast hp
  have hp0 : 0 < (p:ℝ) := by linarith
  have z : 0 ≤ Real.log p - Real.log 751 :=
    sub_nonneg.mpr (Real.log_le_log (by norm_num) (by linarith))
  obtain ⟨ha,hb⟩ := poly hp M members
  have ec : Real.exp ((M.map budget).sum * (Real.log p - Real.log 751)) ≤
      ((p:ℝ)/751)^125 := by
    calc
      _ ≤ Real.exp ((↑(125:ℕ):ℝ) * (Real.log p - Real.log 751)) := by
        apply Real.exp_le_exp.mpr
        apply mul_le_mul_of_nonneg_right _ z
        norm_num
        exact total
      _ = _ := by
        rw [← Real.log_div hp0.ne' (by norm_num),Real.exp_nat_mul,Real.exp_log (by positivity)]
  refine ⟨mul_nonneg (by positivity) ha, ?_⟩
  calc
    _ ≤ ((751:ℝ)/p)^580 * ((p:ℝ)/751)^125 :=
      mul_le_mul_of_nonneg_left (hb.trans ec) (by positivity)
    _ = ((751:ℝ)/p)^455 := by
      rw [show (580:ℕ) = 455 + 125 by decide,pow_add,mul_assoc,← mul_pow]
      rw [div_mul_div_cancel₀ hp0.ne',div_self (by norm_num : (751:ℝ) ≠ 0),one_pow,mul_one]
    _ ≤ ((751:ℝ)/781)^455 :=
      pow_le_pow_left₀ (by positivity) (div_le_div_of_nonneg_left (by norm_num) (by norm_num) hp') _
    _ ≤ _ := small

end
end KernelBound

#print axioms KernelBound.members
#print axioms KernelBound.total
#print axioms KernelBound.small
#print axioms KernelBound.factor
#print axioms KernelBound.poly
#print axioms KernelBound.pooled
end Part2

section Part3
/-!
# One-point linear filter on the original six-lane sum
Zolton + ChatGPT · 31 December 2026
-/
noncomputable section
namespace Thin
open KernelBound Jet LSeries
set_option maxHeartbeats 1400000
set_option maxRecDepth 6000

def L (m : ℕ) : ℂ := (Real.log m : ℂ)
def applyJet (data : ℕ → ℂ) : List ℕ → ℕ → ℂ
  | [],k => (-1:ℂ)^k * data k
  | m::ms,k => (L 751 - L m)⁻¹ * (applyJet data ms (k+1) - L m * applyJet data ms k)

theorem order (u v : ℕ → ℂ) (a : List ℕ) (k : ℕ)
    (e : ∀ j ≤ k+a.length, u j = v j) : applyJet u a k = applyJet v a k := by
  induction a generalizing k with
  | nil => rw [applyJet,applyJet,e k (by simp)]
  | cons m a ih =>
    simp only [List.length_cons] at e
    rw [applyJet,applyJet,ih (k+1) (fun j hj => e j (by omega)),ih k (fun j hj => e j (by omega))]

def f : List ℕ → ℕ → (ℕ → ℂ)
  | [],k => logMul^[k] agg
  | m::ms,k => (L 751 - L m)⁻¹ • (f ms (k+1) - L m • f ms k)

theorem ab : abscissaOfAbsConv agg ≤ 1 :=
  abscissaOfAbsConv_le_of_le_const (Zetheon.old_bound _)

theorem der (s : ℂ) (hs : 1 < s.re) (a : List ℕ) (k : ℕ) :
    LSeriesSummable (f a k) s ∧
    applyJet (fun j => iteratedDeriv j (LSeries agg) s) a k = LSeries (f a k) s := by
  have z : abscissaOfAbsConv agg < s.re :=
    ab.trans_lt (by exact_mod_cast hs)
  induction a generalizing k with
  | nil =>
    rw [f,applyJet,LSeries_iteratedDeriv k z,← mul_assoc,← mul_pow]
    simp only [neg_mul_neg,one_mul,one_pow,and_true]
    apply LSeriesSummable_of_abscissaOfAbsConv_lt_re
    rwa [absicssaOfAbsConv_logPowMul]
  | cons m a ih =>
    obtain ⟨b,e⟩ := ih k
    obtain ⟨c,g⟩ := ih (k+1)
    rw [f,applyJet]
    refine ⟨(c.sub (b.smul _)).smul _,?_⟩
    rw [g,e,LSeries_smul,LSeries_sub c (b.smul _),LSeries_smul]

def prod (a : List ℕ) (p : ℕ) : ℝ := (a.map (fun m => F m p)).prod

theorem eval (a : List ℕ) (k p : ℕ) :
    f a k p = (prod a p:ℂ) * (L p)^k * agg p := by
  induction a generalizing k with
  | nil =>
    simp only [prod,List.map_nil,List.prod_nil,Complex.ofReal_one,one_mul,f]
    induction k with
    | zero => simp
    | succ k ih =>
      rw [Function.iterate_succ_apply',logMul,ih,pow_succ']
      have l : L p = Complex.log p := by
        rw [L,Complex.ofReal_log (by positivity),Complex.ofReal_natCast]
      rw [l,mul_assoc]
  | cons m a ih =>
    rw [f,Pi.smul_apply,smul_eq_mul,Pi.sub_apply,Pi.smul_apply,smul_eq_mul,ih,ih]
    have e : (prod (m::a) p : ℂ) =
        (L p - L m)/(L 751 - L m)*(prod a p:ℂ) := by
      simp [prod,F,L]
    rw [e,pow_succ,div_eq_mul_inv]
    ring

theorem vanished (p : ℕ) (a : List ℕ) (h : p ∈ a) : prod a p = 0 := by
  induction a with
  | nil => simp at h
  | cons m a ih =>
    rw [show prod (m::a) p = F m p * prod a p by simp [prod]]
    rcases List.mem_cons.mp h with e|e
    · simp [e,F]
    · simp [ih e]

theorem atTarget (a : List ℕ) (h : ∀ m ∈ a, 0 < m ∧ m < 751) : prod a 751 = 1 := by
  induction a with
  | nil => simp [prod]
  | cons m a ih =>
    rw [show prod (m::a) 751 = F m 751 * prod a 751 by simp [prod],
        ih (fun i e => h i (List.mem_cons_of_mem m e)),mul_one]
    obtain ⟨p,q⟩ := h m (by simp)
    have l : Real.log (m:ℝ) < Real.log 751 :=
      Real.log_lt_log (by exact_mod_cast p) (by exact_mod_cast q)
    simp only [F,Nat.cast_ofNat,div_self (sub_ne_zero.mpr l.ne')]

theorem support (p : ℕ) (h : p < 781) (e : p ≠ 751) : agg p = 0 ∨ p ∈ M := by
  have ck : ∀ n : Fin 781, n.val ≠ 751 → n.val ≠ 1 →
    n.val%210 ∈ ([1,79,109,121,151,169] : List ℕ) → n.val ∈ M := by decide +kernel
  by_cases a : p.Prime
  · by_cases b : Zetheon.active (p%210)
    · exact Or.inr (ck ⟨p,h⟩ e a.ne_one b)
    · left; simp [agg,Zetheon.old,Zetheon.restricted,b]
  · left; simp [agg,Zetheon.old,Zetheon.restricted,a]

def shift (s : ℂ) := s + (↑(580:ℕ):ℂ)
def factor (p : ℕ) := ((751:ℝ)/p)^580 * prod M p
def contribution (s : ℂ) (p : ℕ) := (751:ℂ)^(580:ℕ) * term (f M 0) (shift s) p
theorem factorization (s : ℂ) (p : ℕ) :
    contribution s p = (factor p:ℂ) * term agg s p := by
  by_cases h : p = 0
  · simp [h,contribution]
  unfold contribution factor shift
  rw [term_of_ne_zero h,term_of_ne_zero h,eval,pow_zero,mul_one,
      Complex.cpow_add _ _ (by exact_mod_cast h),Complex.cpow_natCast]
  push_cast
  rw [div_pow,div_eq_mul_inv,div_eq_mul_inv,div_eq_mul_inv,mul_inv]
  ring

theorem hits (s : ℂ) : contribution s 751 = 1 / (751:ℂ)^s := by
  rw [factorization,factor,atTarget M KernelBound.members,term_of_ne_zero (by decide)]
  have h : agg 751 = 1 := by
    simp [agg,Zetheon.old,Zetheon.restricted,Seventh.primes_and_identity.1,
      show Zetheon.active (751%210) by unfold Zetheon.active;decide]
  rw [h]
  norm_num

def spike (s : ℂ) (p : ℕ) := if p = 751 then 1 / (751:ℂ)^s else 0
def result (s : ℂ) := (751:ℂ)^(580:ℕ) *
  applyJet (fun j => iteratedDeriv j (LSeries agg) (shift s)) M 0

theorem order20 (s : ℂ) (data : ℕ → ℂ)
    (hd : ∀ j ≤ 20, data j = iteratedDeriv j (LSeries agg) (shift s)) :
    (751:ℂ)^(580:ℕ) * applyJet data M 0 = result s := by
  rw [result,order data _ M 0 hd]

theorem point (s : ℂ) (p : ℕ) :
    ‖contribution s p - spike s p‖ ≤ (9 / (751:ℝ)^3) * ‖term agg s p‖ := by
  by_cases e : p = 751
  · rw [e,hits,spike,if_pos rfl,sub_self,norm_zero]
    positivity
  rw [spike,if_neg e,sub_zero,factorization]
  by_cases h : p < 781
  · rcases support p h e with z|z
    · simp [term_def,z]
    · rw [factor,vanished p M z,mul_zero,Complex.ofReal_zero,zero_mul,norm_zero]
      positivity
  have c : 0 ≤ factor p ∧ factor p ≤ 9 / 751^3 := KernelBound.pooled (by omega)
  rw [norm_mul,Complex.norm_of_nonneg c.1]
  exact mul_le_mul_of_nonneg_right c.2 (norm_nonneg _)

theorem leakage (s : ℂ) (hs : 1 < s.re) :
    ‖result s - 1 / (751:ℂ)^s‖ ≤ (9 / (751:ℝ)^3) * ∑' p, ‖term agg s p‖ := by
  have g : 1 < (shift s).re := by simp only [shift,Complex.add_re,Complex.natCast_re]; linarith
  obtain ⟨h,b⟩ := der (shift s) g M 0
  have ca : Summable (contribution s) :=
    (show Summable (term (f M 0) (shift s)) from h).mul_left _
  have cb : Summable (spike s) :=
    summable_of_ne_finset_zero (s:={751}) (fun p hp => by simp [spike,show p ≠ 751 by simpa using hp])
  have h1 : Summable (term agg s) :=
    LSeriesSummable_of_abscissaOfAbsConv_lt_re (ab.trans_lt (by exact_mod_cast hs))
  have h2 : Summable (fun p => ‖contribution s p - spike s p‖) := (ca.sub cb).norm
  have c : (∑' p, contribution s p) = result s := by
    unfold contribution result
    rw [tsum_mul_left,b]
    rfl
  have d : (∑' p, spike s p) = 1 / (751:ℂ)^s := by simp [spike]
  rw [← c,← d,← ca.tsum_sub cb,← tsum_mul_left]
  exact (norm_tsum_le_tsum_norm h2).trans
    (h2.tsum_le_tsum (point s) (h1.norm.mul_left _))

theorem error (s : ℂ) (hs : 1 < s.re) :
    ‖result s - LSeries Zetheon.target s‖ ≤
      (9 / (751:ℝ)^3) * ∑' p, ‖term agg s p‖ +
      ∑' i, ‖term Zetheon.target s (i+752)‖ := by
  have h : Summable (term Zetheon.target s) := (Zetheon.analytical_recovery s hs).1
  have a := h.sum_add_tsum_nat_add 752
  have h0 := Jet.cutoff751 s (y:=(LSeries (lane 121) 4).re)
    (by rw [sub_self,abs_zero];norm_num)
  have h1 := (Jet.real_four (y:=(LSeries (lane 121) 4).re)
    (by rw [sub_self,abs_zero];norm_num) 3 le_rfl).mpr Seventh.primes_and_identity.1
  rw [if_pos h1] at h0
  rw [← h0] at a
  rw [LSeries,← a,← sub_sub]
  exact (norm_sub_le _ _).trans (add_le_add (leakage s hs)
    (norm_tsum_le_tsum_norm ((summable_nat_add_iff 752).mpr h).norm))

end Thin
end
#print axioms Thin.order
#print axioms Thin.ab
#print axioms Thin.der
#print axioms Thin.eval
#print axioms Thin.vanished
#print axioms Thin.atTarget
#print axioms Thin.support
#print axioms Thin.factorization
#print axioms Thin.hits
#print axioms Thin.order20
#print axioms Thin.point
#print axioms Thin.leakage
#print axioms Thin.error
end Part3

section Part4
/-!
# An adaptive parity reader for the shortcut Collatz map

Zolton + ChatGPT · EncapsulatorP · 31 December 2026

The state is the current orbit value modulo 209. At a chosen offset j the
external device returns H(T(n + 210*j)). It keeps the true orbit running
at n, then T(n), regardless of j. The reader sees only its residue state
and one response per step. The transformed query is a stronger operation
than an ordinary H(n + 210*j) query. No convergence assumption is used.
-/

namespace Adaptive

def T (n : ℕ) : ℕ := if n % 2 = 0 then n/2 else (3*n+1)/2

def sign (i : ℕ) : ℕ :=
  if i = 0 then 0 else if i ∈ ([1,3,4,5,9] : List ℕ) then 1 else 18

def H (n : ℕ) : ℕ := (sign (n%11) * (n%19)) % 19

def evenNext (x : ℕ) := (105*x)%209
def oddNext (x : ℕ) := (105*(3*x+1))%209
def evenRead (x : ℕ) := H (evenNext x)
def oddRead (x : ℕ) := H (oddNext x)

def shift (x : ℕ) := if evenRead x = oddRead x then 1 else 0
def probe (n j : ℕ) := H (T (n+210*j))
def bit (x y : ℕ) := if y = evenRead (x + shift x) then 0 else 1
def update (x b : ℕ) := if b = 0 then evenNext x else oddNext x

theorem H_mod (n : ℕ) : H (n%209) = H n := by
  have a : n%209%11 = n%11 := by omega
  have b : n%209%19 = n%19 := by omega
  unfold H
  rw [a, b]

theorem T_mod (n : ℕ) : T n % 209 = update (n%209) (n%2) := by
  unfold T update evenNext oddNext
  split <;> omega

theorem response (n j : ℕ) :
    probe n j = if n%2 = 0 then evenRead (n%209+j) else oddRead (n%209+j) := by
  unfold probe
  rw [← H_mod, T_mod]
  unfold update evenRead oddRead evenNext oddNext
  have par : (n+210*j)%2 = n%2 := by omega
  rw [par]
  split
  · congr 1
    omega
  · congr 1
    omega

set_option maxRecDepth 4096
set_option maxHeartbeats 2000000

/-- The only states where the unshifted read cannot identify the branch. -/
theorem detours (x : ℕ) (h : x < 209) :
    shift x = 1 ↔ x ∈ ([14,28,44,52,95,104,109,123,147,185,199] : List ℕ) := by
  have c : ∀ z : Fin 209, shift z.val = 1 ↔
      z.val ∈ ([14,28,44,52,95,104,109,123,147,185,199] : List ℕ) := by decide +kernel
  exact c ⟨x,h⟩

theorem separates (x : ℕ) (h : x < 209) :
    shift x ≤ 1 ∧ evenRead (x+shift x) ≠ oddRead (x+shift x) := by
  have c : ∀ z : Fin 209, shift z.val ≤ 1 ∧
      evenRead (z.val+shift z.val) ≠ oddRead (z.val+shift z.val) := by decide +kernel
  exact c ⟨x,h⟩

theorem read_correct (n : ℕ) :
    bit (n%209) (probe n (shift (n%209))) = n%2 := by
  have sep := (separates (n%209) (Nat.mod_lt n (by decide))).2
  unfold bit
  rw [response]
  by_cases h : n%2 = 0
  · simp [h]
  · have h₁ : n%2 = 1 := by omega
    simp [h,h₁,Ne.symm sep]

/-- The oracle answers queries on the actual orbit at time t. -/
def orbit (n : ℕ) : ℕ → ℕ
  | 0 => n
  | t+1 => T (orbit n t)

def oracle (n t j : ℕ) := probe (orbit n t) j

/-- The controller sees only an initial residue and the oracle's answers. -/
def state (ask : ℕ → ℕ → ℕ) (x₀ : ℕ) : ℕ → ℕ
  | 0 => x₀
  | t+1 =>
    let x := state ask x₀ t
    update x (bit x (ask t (shift x)))

def output (ask : ℕ → ℕ → ℕ) (x₀ t : ℕ) : ℕ :=
  let x := state ask x₀ t
  bit x (ask t (shift x))

theorem state_correct (n t : ℕ) :
    state (oracle n) (n%209) t = orbit n t % 209 := by
  induction t with
  | zero => rfl
  | succ t ih =>
    simp only [state,ih,orbit,oracle,read_correct,T_mod]

theorem tape_correct (n t : ℕ) :
    output (oracle n) (n%209) t = orbit n t % 2 := by
  simp only [output,state_correct,oracle,read_correct]

/-- No fixed preselected offset suffices for every current state, even
with a decoder allowed to know the full residue of that state modulo 209. -/
theorem no_fixed (j : ℕ) (decoder : ℕ → ℕ → ℕ) :
    ¬ ∀ n : ℕ, decoder (n%209) (probe n j) = n%2 := by
  intro good
  let a := 104+208*j
  have h₀ : a%2 = 0 := by unfold a; omega
  have h₁ : (a+209)%2 = 1 := by omega
  have eq : (a+209)%209 = a%209 := by omega
  have r : probe (a+209) j = probe a j := by
    unfold probe
    rw [← H_mod (T (a+209+210*j)), ← H_mod (T (a+210*j))]
    congr 1
    unfold T a
    split <;> split <;> omega
  have p := good a
  have q := good (a+209)
  rw [h₀] at p
  rw [h₁,eq,r,p] at q
  contradiction

end Adaptive

#print axioms Adaptive.H_mod
#print axioms Adaptive.T_mod
#print axioms Adaptive.response
#print axioms Adaptive.detours
#print axioms Adaptive.separates
#print axioms Adaptive.read_correct
#print axioms Adaptive.state_correct
#print axioms Adaptive.tape_correct
#print axioms Adaptive.no_fixed
end Part4

section Part5
/-!
# Newton bands on a Zetheon fibre
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

One step is n/2 for an even n and (3n+1)/2 for an odd n. The recorded bit
is the parity **before** the step. All claims concern finite trajectories.
The wheel observes a lane modulo 210 and the same H on any translated
position. The arithmetic progression with spacing 43890 fixes all these
observations. It includes composite seeds.
-/

namespace NewtonBand

def T (n : ℕ) := if n % 2 = 0 then n / 2 else (3*n+1) / 2

def tape : ℕ → ℕ → List ℕ
  | _, 0 => []
  | n, k+1 => n % 2 :: tape (T n) k

def oddCount (n k : ℕ) := (tape n k).sum

private theorem add_step (n t : ℕ) :
    T (n + 2*t) = T n + 3^(n%2) * t := by
  have h : (n + 2*t)%2 = n%2 := by omega
  unfold T
  rw [h]
  by_cases e : n%2 = 0
  · rw [e,if_pos rfl,if_pos rfl,pow_zero,one_mul]
    omega
  · rw [if_neg e,if_neg e,show n%2=1 by omega,pow_one]
    omega

/-- Exact affine transfer along any dyadic progression. -/
theorem lift (n k m : ℕ) :
    tape (n + 2^k*m) k = tape n k ∧
    T^[k] (n + 2^k*m) = T^[k] n + 3^(oddCount n k)*m := by
  induction k generalizing n m with
  | zero => simp [oddCount, tape]
  | succ k ih =>
    have a : n + 2^(k+1)*m = n + 2*(2^k*m) := by ring
    have b : (n + 2*(2^k*m))%2 = n%2 := by omega
    have c : T (n + 2*(2^k*m)) = T n + 2^k*(3^(n%2)*m) := by
      rw [add_step]
      ring
    obtain ⟨u,v⟩ := ih (T n) (3^(n%2)*m)
    constructor
    · rw [a,tape,tape,b,c,u]
    · rw [a,Function.iterate_succ_apply,Function.iterate_succ_apply,c,v]
      unfold oddCount
      rw [tape, List.sum_cons, pow_add]
      ring

private theorem double_step (n : ℕ) :
    2*T n = if n%2 = 0 then n else 3*n+1 := by
  unfold T
  split <;> omega

/-- The finite parity code is exact in both directions. -/
theorem tape_iff (n m k : ℕ) : tape n k = tape m k ↔ n ≡ m [MOD 2^k] := by
  induction k generalizing n m with
  | zero => simp [tape,Nat.ModEq,Nat.mod_one]
  | succ k ih =>
    rw [tape,tape,List.cons.injEq,ih,pow_succ']
    have cop : Nat.Coprime (2 * 2^k) 3 := by
      rw [← pow_succ']
      exact Nat.Coprime.pow_left _ (by decide)
    have scale : T n ≡ T m [MOD 2^k] ↔ 2*T n ≡ 2*T m [MOD 2*2^k] :=
      ⟨Nat.ModEq.mul_left' 2,Nat.ModEq.mul_left_cancel' (by decide)⟩
    rw [scale,double_step,double_step]
    constructor
    · rintro ⟨h,g⟩
      rw [h] at g
      split at g
      · exact g
      · exact Nat.ModEq.cancel_left_of_coprime cop (Nat.ModEq.add_right_cancel' 1 g)
    · intro g
      have h : n%2 = m%2 := Nat.ModEq.of_mul_right (2^k) g
      refine ⟨h,?_⟩
      rw [h]
      split
      · exact g
      · exact (g.mul_left 3).add_right 1

def seed (p j : ℕ) := p + 43890*j

/-- k+1 decisions split a single sensor fibre into precisely 2^k classes. -/
theorem bands_iff (p i j k : ℕ) :
    tape (seed p i) (k+1) = tape (seed p j) (k+1) ↔ i ≡ j [MOD 2^k] := by
  rw [tape_iff,seed,seed,pow_succ']
  have cop : Nat.Coprime (2^k) 21945 := Nat.Coprime.pow_left _ (by decide)
  have a (u : ℕ) : 43890*u = 2*(21945*u) := by ring
  rw [a i,a j]
  exact ⟨fun h => Nat.ModEq.cancel_left_of_coprime cop
    (Nat.ModEq.mul_left_cancel' (by decide) (Nat.ModEq.add_left_cancel' p h)),
    fun h => ((h.mul_left 21945).mul_left' 2).add_left p⟩

/-- Within any band, the endpoint is an affine function of the block number. -/
theorem band_lift (p i k t : ℕ) :
    tape (seed p (i + 2^k*t)) (k+1) = tape (seed p i) (k+1) ∧
    T^[k+1] (seed p (i + 2^k*t)) =
      T^[k+1] (seed p i) + 21945*3^(oddCount (seed p i) (k+1))*t := by
  have e : seed p (i + 2^k*t) = seed p i + 2^(k+1)*(21945*t) := by
    unfold seed
    ring
  rw [e]
  obtain ⟨h,g⟩ := lift (seed p i) (k+1) (21945*t)
  exact ⟨h,g.trans (by ring)⟩


private theorem append_bit (n k : ℕ) :
    tape n (k+1) = tape n k ++ [T^[k] n % 2] := by
  induction k generalizing n with
  | zero => rfl
  | succ k ih =>
    rw [tape,ih, Function.iterate_succ_apply, tape, List.cons_append]

/-- Moving to the other half of the next block leaves all earlier bits
unchanged and flips precisely the next bit. -/
theorem flip (p i k : ℕ) :
    tape (seed p (i+2^k)) (k+1) = tape (seed p i) (k+1) ∧
    (T^[k+1] (seed p (i+2^k)))%2 = 1 - (T^[k+1] (seed p i))%2 := by
  obtain ⟨a,b⟩ := band_lift p i k 1
  rw [mul_one] at a b
  refine ⟨a,?_⟩
  rw [b,mul_one]
  have odd (s : ℕ) : 21945*3^s % 2 = 1 := by
    have m := Nat.ModEq.mul (show 21945 ≡ 1 [MOD 2] by decide)
      (Nat.ModEq.pow s (show 3 ≡ 1 [MOD 2] by decide))
    rw [one_pow,one_mul] at m
    exact m
  have f (x y : ℕ) (h : y % 2 = 1) : (x+y)%2 = 1 - x%2 := by omega
  exact f _ _ (odd _)

/-- The prescribed suffix can be chosen one bit at a time. The construction
selects a seed in the same fibre, with no guarantee that this seed is prime. -/
theorem steer (p : ℕ) (u : List ℕ) (bits : ∀ b ∈ u, b < 2) :
    ∃! i : ℕ, i < 2^u.length ∧ tape (seed p i) (u.length+1) = p%2 :: u := by
  have reach : ∃ i : ℕ, i < 2^u.length ∧ tape (seed p i) (u.length+1) = p%2 :: u := by
    induction u using List.reverseRecOn with
    | nil => exact ⟨0,by decide,by simp [tape,seed]⟩
    | append_singleton u b ih =>
      have small : b < 2 := bits b (by simp)
      obtain ⟨i,lt,e⟩ := ih (fun d hd => bits d (by simp [hd]))
      rw [List.length_append, List.length_singleton,pow_succ]
      by_cases h : T^[u.length+1] (seed p i) % 2 = b
      · refine ⟨i, by omega,?_⟩
        rw [append_bit,e,h,List.cons_append]
      · refine ⟨i + 2^u.length, by omega,?_⟩
        obtain ⟨a,c⟩ := flip p i u.length
        have v : 1 - (T^[u.length+1] (seed p i))%2 = b := by omega
        rw [append_bit,a,e,c,v,List.cons_append]
  obtain ⟨i,h⟩ := reach
  refine ⟨i,h,fun j hj => ?_⟩
  have g := (bands_iff p j i u.length).mp (hj.2.trans h.2.symm)
  exact g.eq_of_lt_of_lt hj.1 h.1

/-- Signed forward differences on equally spaced indices. -/
def diff (f : ℕ → ℤ) (j : ℕ) := f (j+1) - f j

def endpoint (p k : ℕ) (j : ℕ) : ℤ := T^[k+1] (seed p j)

def band (p i k : ℕ) (t : ℕ) := endpoint p k (i+2^k*t)

theorem slope (p i k t : ℕ) :
    diff (band p i k) t = 21945*3^(oddCount (seed p i) (k+1)) := by
  unfold diff band endpoint
  rw [(band_lift p i k (t+1)).2,(band_lift p i k t).2]
  simp only [Nat.cast_add,Nat.cast_mul,Nat.cast_pow,Nat.cast_one,Nat.cast_ofNat]
  ring

theorem second_zero (p i k t : ℕ) : diff (diff (band p i k)) t = 0 := by
  rw [diff,slope,slope,sub_self]

/-- Newton forward interpolation from consecutive samples. -/
def newton (f : ℕ → ℤ) (n : ℕ) : ℤ :=
  ∑ j ∈ Finset.range (n+1), (n.choose j : ℤ) * (diff^[j] f) 0

theorem newton_exact (f : ℕ → ℤ) (n : ℕ) : newton f n = f n := by
  induction n generalizing f with
  | zero => simp [newton]
  | succ n ih =>
    have pascal : newton f (n+1) = newton f n + newton (diff f) n := by
      unfold newton
      rw [Finset.sum_range_succ' _ (n+1)]
      simp only [Nat.choose_succ_succ',Nat.cast_add,add_mul,Finset.sum_add_distrib,
        Function.iterate_succ_apply,Nat.choose_zero_right,Nat.cast_one,
        Function.iterate_zero_apply,one_mul]
      have shift :
          (∑ j ∈ Finset.range (n+1), (n.choose (j+1) : ℤ) * (diff^[j] (diff f)) 0) + f 0 =
            ∑ j ∈ Finset.range (n+1), (n.choose j : ℤ) * (diff^[j] f) 0 := by
        rw [Finset.sum_range_succ _ n, Finset.sum_range_succ' _ n]
        simp only [Nat.choose_succ_self,Nat.cast_zero,zero_mul,add_zero,
          Function.iterate_succ_apply,Nat.choose_zero_right,Nat.cast_one,
          Function.iterate_zero_apply,one_mul]
      rw [← shift]
      ring
    rw [pascal,ih,ih,diff]
    ring

/-- One finite table suffices for all seeds on the sensor fibre at that horizon.
Both Newton expansions use only indices up to r, strictly below 2^k. -/
theorem newton_band (p k j : ℕ) :
    let r := j % 2^k
    let t := j / 2^k
    let b := fun i => (21945:ℤ)*3^(oddCount (seed p i) (k+1))
    endpoint p k j = newton (endpoint p k) r + newton b r * t := by
  dsimp only
  rw [newton_exact,newton_exact]
  have h := (band_lift p (j % 2^k) k (j / 2^k)).2
  rw [Nat.mod_add_div] at h
  unfold endpoint
  rw [h]
  simp only [Nat.cast_add,Nat.cast_mul,Nat.cast_pow,Nat.cast_ofNat]

/-- These agree with Rotor.sign, Rotor.H and Rotor.tap in ZetheonRotor. -/
def sign (i : ℕ) : ℕ :=
  if i = 0 then 0 else if i ∈ ([1,3,4,5,9] : List ℕ) then 1 else 18

def H (n : ℕ) : ℕ := (sign (n%11) * (n%19)) % 19

def tap (p j : ℕ) : ℕ := H (p + 210*j)

def view (p : ℕ) := (p%210, tap p)

theorem same_view (p j : ℕ) : view (seed p j) = view p := by
  unfold view seed
  refine Prod.ext (by dsimp only; omega) (funext fun i => ?_)
  change H (p + 43890*j + 210*i) = H (p+210*i)
  unfold H
  rw [show (p+43890*j+210*i)%11 = (p+210*i)%11 by omega,
    show (p+43890*j+210*i)%19 = (p+210*i)%19 by omega]

private theorem cert (p : ℕ) (h : 2 ≤ p) (b : p < 212*212)
    (f : ∀ d : Fin 212, 2 ≤ d.val → ¬ d.val ∣ p) : Nat.Prime p :=
  Nat.prime_def_le_sqrt.mpr ⟨h,fun i hi hl =>
    f ⟨i,lt_of_le_of_lt hl (Nat.sqrt_lt.mpr b)⟩ hi⟩

set_option maxRecDepth 4096 in
set_option maxHeartbeats 2000000 in
theorem indistinguishable :
    Nat.Prime 751 ∧ Nat.Prime 44641 ∧ view 751 = view 44641 ∧
    tape 751 2 = [1,1] ∧ tape 44641 2 = [1,0] := by
  exact ⟨cert _ (by decide) (by decide) (by decide +kernel),
    cert _ (by decide) (by decide) (by decide +kernel),
    (same_view 751 1).symm,by decide,by decide⟩

/-- Even unrestricted access to the entire function of offsets cannot predict
the second bit from these data alone on all primes. -/
theorem no_decoder (D : (ℕ × (ℕ → ℕ)) → List ℕ) :
    ¬ ∀ p : ℕ, p.Prime → 7 < p → D (view p) = tape p 2 := by
  intro good
  obtain ⟨a,b,e,c,d⟩ := indistinguishable
  have u := good 751 a (by decide)
  have v := good 44641 b (by decide)
  have clash : ([1,1] : List ℕ) = [1,0] :=
    c.symm.trans (u.symm.trans ((congrArg D e).trans (v.trans d)))
  exact (by decide : ([1,1] : List ℕ) ≠ [1,0]) clash

end NewtonBand

#print axioms NewtonBand.lift
#print axioms NewtonBand.tape_iff
#print axioms NewtonBand.bands_iff
#print axioms NewtonBand.band_lift
#print axioms NewtonBand.flip
#print axioms NewtonBand.steer
#print axioms NewtonBand.slope
#print axioms NewtonBand.second_zero
#print axioms NewtonBand.newton_exact
#print axioms NewtonBand.newton_band
#print axioms NewtonBand.same_view
#print axioms NewtonBand.indistinguishable
#print axioms NewtonBand.no_decoder
end Part5

section Part6
/-!
# Reduction of prime steering to Dirichlet's theorem
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

The existence of arbitrarily large primes in each reduced residue class
is a hypothesis in this file. Its type agrees with Mathlib 4.19.0's
`@Nat.forall_exists_prime_gt_and_eq_mod` from
`Mathlib.NumberTheory.LSeries.PrimesInAP`. The elementary construction of
the residue class and the implication are both checked here.
-/

namespace NewtonBand

def PrimeSupply : Prop :=
  ∀ {q : ℕ} [NeZero q] {a : ZMod q}, IsUnit a → ∀ n : ℕ,
    ∃ p > n, p.Prime ∧ (p : ZMod q) = a

theorem reduced (p : ℕ) (hp : p.Prime) (h : p > 19) : p.Coprime 43890 := by
  have small (m : ℕ) (hm : 0 < m) (lt : m ≤ 19) : p.Coprime m := by
    rw [hp.coprime_iff_not_dvd]
    exact fun d => (not_le.mpr (lt_of_le_of_lt lt h)) (Nat.le_of_dvd hm d)
  exact (small 2 (by decide) (by decide)).mul_right
    ((small 3 (by decide) (by decide)).mul_right
    ((small 5 (by decide) (by decide)).mul_right
    ((small 7 (by decide) (by decide)).mul_right
    ((small 11 (by decide) (by decide)).mul_right
    (small 19 (by decide) (by decide))))))

theorem reduced_band (p i k : ℕ) (h : p.Coprime 43890) :
    (seed p i).Coprime (43890 * 2^k) := by
  have a : (seed p i).Coprime 43890 := by
    unfold seed
    rw [Nat.mul_comm,Nat.coprime_add_mul_right_left]
    exact h
  have b := a.of_dvd_right (show 2 ∣ 43890 by decide)
  exact a.mul_right (b.pow_right k)

/-- The progression in this conclusion reuses a fixed
residue i. The required modulus is 43890 times 2 to the suffix length. -/
theorem prime_band (supply : PrimeSupply) (p i k N : ℕ) (h : p.Coprime 43890) :
    ∃ t : ℕ, N < seed p (i+2^k*t) ∧ (seed p (i+2^k*t)).Prime := by
  have v := (ZMod.isUnit_iff_coprime _ _).mpr (reduced_band p i k h)
  obtain ⟨x,l,hx,g⟩ := supply v (max N (seed p i))
  have a := lt_of_le_of_lt (le_max_left N (seed p i)) l
  have b := lt_of_le_of_lt (le_max_right N (seed p i)) l
  have e := (ZMod.natCast_eq_natCast_iff _ _ _).mp g.symm
  obtain ⟨t,et⟩ := (Nat.modEq_iff_dvd' b.le).mp e
  have c : x = seed p (i+2^k*t) := by
    calc
      x = seed p i + 43890*2^k*t := by rw [← et,Nat.add_sub_of_le b.le]
      _ = _ := by unfold seed; ring
  rw [c] at a hx
  exact ⟨t,a,hx⟩

/-- Given Dirichlet's theorem, there are arbitrarily large primes with
any chosen finite suffix and exactly the original lane and tap function. -/
theorem prime_steer (supply : PrimeSupply) (p : ℕ) (hp : p.Prime) (h : p > 19)
    (u : List ℕ) (bits : ∀ b ∈ u, b < 2) (N : ℕ) :
    ∃ q > N, q.Prime ∧ view q = view p ∧ tape q (u.length+1) = p%2 :: u := by
  obtain ⟨i,⟨_,fly⟩,_⟩ := steer p u bits
  obtain ⟨t,lt,prime⟩ := prime_band supply p i u.length N (reduced p hp h)
  exact ⟨_,lt,prime,same_view p _,(band_lift p i u.length t).1.trans fly⟩

end NewtonBand

#print axioms NewtonBand.reduced
#print axioms NewtonBand.reduced_band
#print axioms NewtonBand.prime_band
#print axioms NewtonBand.prime_steer
end Part6

section Part7
/-!
# All 32 prime tapes of length six starting in 751's fibre
Zolton and ChatGPT · EncapsulatorP · 31 December 2026

The fixed numerical witnesses here need no analytic theorem on primes.
-/

namespace NewtonBand

set_option maxRecDepth 8192
set_option maxHeartbeats 8000000

/-- The number of whole blocks to add for each i below 32. -/
def hops (i : ℕ) : ℕ :=
  (([0,0,2,0,4,1,0,3,3,7,1,0,4,0,5,0,
     0,8,4,1,0,1,1,5,7,1,4,3,2,0,0,1] : List ℕ)[i]?).getD 0

def specimen (i : ℕ) := seed 751 (i+32*hops i)

theorem specimens (i : Fin 32) :
    Nat.Prime (specimen i.val) ∧ specimen i.val < 12000000 := by
  have h : ∀ z : Fin 32, specimen z.val < 12000000 := by decide +kernel
  refine ⟨?_,h i⟩
  fin_cases i
  · change Nat.Prime 751
    norm_num
  · change Nat.Prime 44641
    norm_num
  · change Nat.Prime 2897491
    norm_num
  · change Nat.Prime 132421
    norm_num
  · change Nat.Prime 5794231
    norm_num
  · change Nat.Prime 1624681
    norm_num
  · change Nat.Prime 264091
    norm_num
  · change Nat.Prime 4521421
    norm_num
  · change Nat.Prime 4565311
    norm_num
  · change Nat.Prime 10227121
    norm_num
  · change Nat.Prime 1844131
    norm_num
  · change Nat.Prime 483541
    norm_num
  · change Nat.Prime 6145351
    norm_num
  · change Nat.Prime 571321
    norm_num
  · change Nat.Prime 7637611
    norm_num
  · change Nat.Prime 659101
    norm_num
  · change Nat.Prime 702991
    norm_num
  · change Nat.Prime 11982721
    norm_num
  · change Nat.Prime 6408691
    norm_num
  · change Nat.Prime 2239141
    norm_num
  · change Nat.Prime 878551
    norm_num
  · change Nat.Prime 2326921
    norm_num
  · change Nat.Prime 2370811
    norm_num
  · change Nat.Prime 8032621
    norm_num
  · change Nat.Prime 10885471
    norm_num
  · change Nat.Prime 2502481
    norm_num
  · change Nat.Prime 6759811
    norm_num
  · change Nat.Prime 5399221
    norm_num
  · change Nat.Prime 4038631
    norm_num
  · change Nat.Prime 1273561
    norm_num
  · change Nat.Prime 1317451
    norm_num
  · change Nat.Prime 2765821
    norm_num

/-- Every specified five-bit suffix following the initial odd bit occurs
on a prime below twelve million with the complete 751 sensor record. -/
theorem prime_tapes (u : List ℕ) (len : u.length = 5) (bits : ∀ b ∈ u, b < 2) :
    ∃ q < 12000000, q.Prime ∧ view q = view 751 ∧ tape q 6 = 1 :: u := by
  obtain ⟨i,⟨hi,e⟩,_⟩ := steer 751 u bits
  rw [len] at hi e
  obtain ⟨h,b⟩ := specimens ⟨i, hi⟩
  exact ⟨specimen i,b,h,same_view _ _,(band_lift 751 i 5 (hops i)).1.trans e⟩

end NewtonBand

#print axioms NewtonBand.specimens
#print axioms NewtonBand.prime_tapes
end Part7

section Part8
namespace Sky

theorem sensor_agrees (p j : ℕ) :
    Rotor.tap p j = NewtonBand.tap p j ∧ Rotor.H p = Adaptive.H p := ⟨rfl,rfl⟩

theorem view_age {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (h : NewtonBand.view p = NewtonBand.view q) :
    Seventh.First p 7 ↔ Seventh.First q 7 := by
  have a : p%210 = q%210 := congrArg Prod.fst h
  have b : Rotor.tap p = Rotor.tap q := congrArg Prod.snd h
  rw [Rotor.adjacent hp,Rotor.adjacent hq,Rotor.select,Rotor.select,a,b]

/-- The prime examples keep both Zetheon's entire sensor record and its age. -/
theorem thirty_two (u : List ℕ) (hu : u.length = 5) (hb : ∀ i ∈ u, i < 2) :
    ∃ p < 12000000, p.Prime ∧ Seventh.First p 7 ∧
      p%210 = 121 ∧ Rotor.tap p = Rotor.tap 751 ∧ NewtonBand.tape p 6 = 1::u := by
  obtain ⟨p,lt,hp,e,t⟩ := NewtonBand.prime_tapes u hu hb
  exact ⟨p,lt,hp,(view_age hp Seventh.primes_and_identity.1 e).mpr Seventh.first751,
    congrArg Prod.fst e,congrArg Prod.snd e,t⟩

theorem same_orbit (p k : ℕ) : Adaptive.orbit p k = NewtonBand.T^[k] p := by
  induction k with
  | zero => rfl
  | succ k ih => rw [Adaptive.orbit,ih,Function.iterate_succ_apply']; rfl

theorem adaptive_flight (p k : ℕ) :
    Adaptive.output (Adaptive.oracle p) (p%209) k = NewtonBand.T^[k] p % 2 := by
  rw [Adaptive.tape_correct,same_orbit]

end Sky

#print axioms Sky.sensor_agrees
#print axioms Sky.view_age
#print axioms Sky.thirty_two
#print axioms Sky.same_orbit
#print axioms Sky.adaptive_flight

namespace Sky

/-- 133=1 modulo 11 and 0 modulo 19. 77 has the opposite residues. -/
def boot (p : ℕ) : ℕ :=
  let z := Rotor.fly Rotor.smart p
  (133*z.1 + 77*z.2)%209

theorem start {p : ℕ} (h : p.Prime) (hp : 19 < p) : boot p = p%209 := by
  have q : p%11 ≠ 0 := fun e => by
    have u := (Nat.prime_dvd_prime_iff_eq (by decide : Nat.Prime 11) h).mp (Nat.dvd_of_mod_eq_zero e)
    omega
  have r : p%19 ≠ 0 := fun e => by
    have u := (Nat.prime_dvd_prime_iff_eq (by decide : Nat.Prime 19) h).mp (Nat.dvd_of_mod_eq_zero e)
    omega
  simp only [boot,Rotor.fly_correct Rotor.smart_ok q r]
  omega

theorem sensor_flight {p : ℕ} (h : p.Prime) (hp : 19 < p) (k : ℕ) :
    Adaptive.output (Adaptive.oracle p) (boot p) k = NewtonBand.T^[k] p % 2 := by
  rw [start h hp, adaptive_flight]

end Sky
#print axioms Sky.start
#print axioms Sky.sensor_flight
end Part8

section Part9
noncomputable section
open scoped Classical
namespace Jet
open Finset
set_option maxHeartbeats 8000000
set_option maxRecDepth 8192

def nominal : ℝ := 991812 / 10^16

theorem sample_accuracy : |nominal - (LSeries (lane 121) 4).re| ≤ 15 / 10^17 := by
  have e := lane_sample (r:=121) (by decide) (by decide) 3
  norm_num only [Nat.reduceAdd, Nat.cast_ofNat] at e
  rw [e,Complex.ofReal_re]
  let v := w 121 210 3
  let a := primeBits 121
  have hu : Summable v := ws 121 (by decide) (by decide)
  have hv (n : ℕ) : 0 ≤ v n := (wp (by decide) _ _ _).le
  have bounds := bt hu hv a 100
  have up : tail (onBits v a) 100 ≤ cap 121 210 3 99 :=
    bounds.2.trans (tail_bound (by decide) (by decide) (by decide) 99)
  let s := ∑ i ∈ range 100, onBits v a i
  have hs : nominal - 15/10^17 ≤ s ∧ s + cap 121 210 3 99 ≤ nominal + 15/10^17 := by
    norm_num [s,nominal,v,a,sum_range_succ,onBits,primeBits,w,cap,x]
  have eq : s + tail (onBits v a) 100 = sample (w 121 210 3) (primeBits 121) :=
    (bs hu hv a).sum_add_tsum_nat_add 100
  exact abs_le.mpr (by constructor <;> linarith only [eq,hs.1,hs.2,up,bounds.1])
end Jet
end
#print axioms Jet.sample_accuracy

namespace Jet

theorem nominal_bits :
    ¬read (w 121 210 3) (97/100) nominal 0 ∧
    read (w 121 210 3) (97/100) nominal 1 ∧
    read (w 121 210 3) (97/100) nominal 2 ∧
    read (w 121 210 3) (97/100) nominal 3 := by
  have a := real_four (y:=nominal) (sample_accuracy.trans (by norm_num))
  rw [a 0 (by decide),a 1 (by decide),a 2 (by decide),a 3 (by decide)]
  norm_num
end Jet
#print axioms Jet.nominal_bits
end Part9
