import Mathlib.Data.Nat.ModEq
import Mathlib.Data.Nat.Prime.Basic
import Mathlib.Data.Nat.Factors
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum
import Mathlib.Tactic.FinCases
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith
import Mathlib.Data.Rat.Cast.Defs
import Mathlib.Analysis.PSeriesComplex
import Mathlib.NumberTheory.EulerProduct.Basic

/-!
# The four-gate miss series for 4/n
Lean 4.19.0 · mathlib v4.19.0

The entry point is Four.four_gate_prime_zeta. Four.FourMiss uses the ordinary
rational equations with positive b,c and m = 1,2,3,4. FourSeries.euler is an
infinite product, and FourSeries.sum is an infinite sum over the stated subtype.
The constant term n=1 is included. Four.context_test, Four.exact_kind and
Four.all_five give a complete invariant for multiplicative contexts.
Four.benefit_series counts the exceptional prime pairs. Four.all_towers
classifies the four fixed denominators at every tower height >= 2.
Four.four_tests, Four.exact_seven and Four.all_seven classify all positive
inputs under arbitrary nested products and powers with positive constants.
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

/-! ## Base -/

/-! Support predicates shared by the arithmetic and Dirichlet series proofs. -/
namespace FourSeries

def Support (A : ℕ → Prop) (n : ℕ) : Prop :=
  n ≠ 0 ∧ ∀ p ∈ n.primeFactorsList, A p

def Shape (H J T : ℕ → Prop) (n : ℕ) : Prop :=
  Support H n ∨ (∃ j p, Support J j ∧ T p ∧ n = j * p) ∨
    ∃ j p q, Support J j ∧ T p ∧ T q ∧ n = j * (p * q)

end FourSeries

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
open FourSeries

/-- The three restrictions contributed by m=1,2,4. -/
def B (p : ℕ) : Prop := p % 105 ∈ ([1,4,16,46,64,79] : List ℕ)
def H (p : ℕ) : Prop := Nat.Prime p ∧ B p ∧ sq (p%11) = true
def J (p : ℕ) : Prop := Nat.Prime p ∧ B p ∧ p%11 = 1
def T (p : ℕ) : Prop := Nat.Prime p ∧ B p ∧ stray (p%11) = true

theorem jH (p : ℕ) (hj : J p) : H p :=
  ⟨hj.1,hj.2.1,by rw [hj.2.2]; rfl⟩
theorem th (p : ℕ) (ht : T p) (hh : H p) : False := by
  have t := ht.2.2
  have h := hh.2.2
  simp [sq,stray] at t h
  omega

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

theorem insertSupport {A : ℕ → Prop} {n p : ℕ} (hp : Nat.Prime p) (ha : A p)
    (hs : Support A n) : Support A (p*n) := by
  refine ⟨mul_ne_zero hp.ne_zero hs.1,fun a h => ?_⟩
  rcases (Nat.mem_primeFactorsList_mul hp.ne_zero hs.1).mp h with h1|h2
  · rw [Nat.primeFactorsList_prime hp,List.mem_singleton] at h1
    exact h1.symm ▸ ha
  · exact hs.2 a h2

theorem supportJH {n : ℕ} (h : Support J n) : Support H n :=
  ⟨h.1,fun p hp => jH p (h.2 p hp)⟩

def Meaning (s : Stage) (n : ℕ) : Prop :=
  if s = 0 then Support J n
  else if s = 1 then Support H n
  else if s = 2 then ∃ j p, Support J j ∧ T p ∧ n = j * p
  else if s = 3 then ∃ j p q, Support J j ∧ T p ∧ T q ∧ n = j * (p * q)
  else True

theorem keepJ {s : Stage} {n p : ℕ} (hj : J p) (h : Meaning s n) :
    Meaning s (p*n) := by
  unfold Meaning at *
  split_ifs at * with h0 h1 h2 h3
  · exact insertSupport hj.1 hj h
  · exact insertSupport hj.1 (jH _ hj) h
  · obtain ⟨j,a,hj',ha,rfl⟩ := h
    exact ⟨p*j,a,insertSupport hj.1 hj hj',ha,(Nat.mul_assoc _ _ _).symm⟩
  · obtain ⟨j,a,b,hj',ha,hb,rfl⟩ := h
    exact ⟨p*j,a,b,insertSupport hj.1 hj hj',ha,hb,(Nat.mul_assoc _ _ _).symm⟩

theorem meaningStep {s : Stage} {n p : ℕ} (hp : Nat.Prime p) (hb : B p) (h : Meaning s n) :
    Meaning (advance 11 (p%11) s) (p*n) := by
  by_cases h4 : s = 4
  · subst s; change True; trivial
  by_cases h0 : p%11 = 1
  · have eq : advance 11 (p%11) s = s := by simp [advance,h4,h0]
    rw [eq]
    exact keepJ ⟨hp,hb,h0⟩ h
  by_cases h1 : sq (p%11) = true
  · have hh : H p := ⟨hp,hb,h1⟩
    by_cases e : s = 0
    · subst s
      have eq : advance 11 (p%11) 0 = 1 := by simp [advance,h0,h1]
      rw [eq]
      exact insertSupport hp hh (supportJH h)
    by_cases f : s = 1
    · subst s
      have eq : advance 11 (p%11) 1 = 1 := by simp [advance,h0,h1]
      rw [eq]
      exact insertSupport hp hh (show Support H n from h)
    have eq : advance 11 (p%11) s = 4 := by simp [advance,h4,h0,h1,e,f]
    rw [eq]
    trivial
  by_cases h2 : stray (p%11) = true
  · have ht : T p := ⟨hp,hb,h2⟩
    by_cases e : s = 0
    · subst s
      have eq : advance 11 (p%11) 0 = 2 := by simp [advance,h0,h1,h2]
      rw [eq]
      exact ⟨n,p,h,ht,Nat.mul_comm _ _⟩
    by_cases f : s = 2
    · subst s
      have eq : advance 11 (p%11) 2 = 3 := by simp [advance,h0,h1,h2]
      rw [eq]
      change ∃ j a, Support J j ∧ T a ∧ n = j*a at h
      obtain ⟨j,a,hj,ha,rfl⟩ := h
      exact ⟨j,p,a,hj,ht,ha,Nat.mul_left_comm _ _ _⟩
    have eq : advance 11 (p%11) s = 4 := by simp [advance,h4,h0,h1,h2,e,f]
    rw [eq]
    trivial
  have eq : advance 11 (p%11) s = 4 := by simp [advance,h4,h0,h1,h2]
  rw [eq]
  trivial

theorem interpret {ps : List ℕ} (hp : Primes ps) (hb : ∀ p ∈ ps, B p) :
    Meaning (run 11 ps) ps.prod := by
  induction ps with
  | nil => exact ⟨by decide,by simp [Nat.primeFactorsList_one]⟩
  | cons p ps ih =>
    exact meaningStep (hp p List.mem_cons_self) (hb p List.mem_cons_self)
       (ih (fun a h => hp a (List.mem_cons_of_mem _ h)) (fun a h => hb a (List.mem_cons_of_mem _ h)))

theorem shape_of_miss {n : ℕ} (hn : Miss n) : Shape H J T n := by
  have hp : Primes n.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
  have he := Nat.prod_primeFactorsList hn.1
  obtain ⟨hb, h4⟩ := (missList hp).mp (by rwa [he])
  have h := interpret hp hb
  rw [he] at h
  unfold Meaning at h
  split_ifs at h
  · exact .inl (supportJH h)
  · exact .inl h
  · exact .inr (.inl h)
  · exact .inr (.inr h)
  · have f : ∀ s : Stage, s ≠ 0 → s ≠ 1 → s ≠ 2 → s ≠ 3 → s ≠ 4 → False := by decide
    exact (f _ (by assumption) (by assumption) (by assumption) (by assumption) h4).elim

theorem runH (ps : List ℕ) (h : ∀ p ∈ ps, H p) :
    run 11 ps = 0 ∨ run 11 ps = 1 := by
  induction ps with
  | nil => exact .inl rfl
  | cons p ps ih =>
    have hx := (h p List.mem_cons_self).2.2
    rcases ih (fun t ht => h t (List.mem_cons_of_mem _ ht)) with h0|h0 <;>
      by_cases e : p%11 = 1 <;> simp [run,h0,advance,hx,e]

theorem runJ (ps : List ℕ) (h : ∀ p ∈ ps, J p) : run 11 ps = 0 := by
  induction ps with
  | nil => rfl
  | cons p ps ih =>
    rw [run,ih (fun t ht => h t (List.mem_cons_of_mem _ ht)),(h p List.mem_cons_self).2.2]
    rfl

theorem stepT {p : ℕ} (ht : T p) :
    advance 11 (p%11) 0 = 2 ∧ advance 11 (p%11) 2 = 3 := by
  have h := ht.2.2
  simp [stray] at h
  rcases h with h|h <;> rw [h] <;> decide

theorem miss_of_shape {n : ℕ} (h : Shape H J T n) : Miss n := by
  rcases h with hh | ⟨j,p,hj,hp,rfl⟩ | ⟨j,p,q,hj,hp,hq,rfl⟩
  · have hp : Primes n.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
    have e := runH _ hh.2
    have r := (missList hp).mpr ⟨fun a ha => (hh.2 a ha).2.1, by rcases e with e|e <;> rw [e] <;> decide⟩
    rwa [Nat.prod_primeFactorsList hh.1] at r
  · have hw : Primes (p::j.primeFactorsList) :=
      List.forall_mem_cons.mpr ⟨hp.1,fun _ hx => Nat.prime_of_mem_primeFactorsList hx⟩
    have hr : run 11 (p::j.primeFactorsList) ≠ 4 := by
      rw [run,runJ _ hj.2,(stepT hp).1]; decide
    have hb : ∀ a ∈ p::j.primeFactorsList, B a :=
      List.forall_mem_cons.mpr ⟨hp.2.1,fun a ha => (hj.2 a ha).2.1⟩
    have v := (missList hw).mpr ⟨hb,hr⟩
    rwa [List.prod_cons,Nat.prod_primeFactorsList hj.1, Nat.mul_comm] at v
  · have hw : Primes (p::q::j.primeFactorsList) :=
      List.forall_mem_cons.mpr ⟨hp.1,List.forall_mem_cons.mpr
        ⟨hq.1,fun _ hx => Nat.prime_of_mem_primeFactorsList hx⟩⟩
    have hr : run 11 (p::q::j.primeFactorsList) ≠ 4 := by
      rw [run,run,runJ _ hj.2,(stepT hq).1,(stepT hp).2]; decide
    have hb : ∀ a ∈ p::q::j.primeFactorsList, B a :=
      List.forall_mem_cons.mpr ⟨hp.2.1,List.forall_mem_cons.mpr
        ⟨hq.2.1,fun a ha => (hj.2 a ha).2.1⟩⟩
    have v := (missList hw).mpr ⟨hb,hr⟩
    rwa [List.prod_cons,List.prod_cons,Nat.prod_primeFactorsList hj.1,
      ← Nat.mul_assoc,Nat.mul_comm (p*q)] at v

theorem classification (n : ℕ) : Miss n ↔ Shape H J T n :=
  ⟨shape_of_miss, miss_of_shape⟩
end Four

/-! ## Egyptian -/

namespace Four
open FourSeries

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

theorem four_gate_iff (n : ℕ) : FourMiss n ↔ Shape H J T n :=
  (original n).trans (classification n)
end Four

/-! ## Series -/

/-!
The analytic step. Every sum is over the actual subtype indicated.
Repeated T-primes are permitted, and sorted pairs are counted once.
-/

namespace FourSeries
noncomputable section

variable {H J T : ℕ → Prop}

abbrev Fib (A : ℕ → Prop) := {n : ℕ // A n}

abbrev Duo (T : ℕ → Prop) := {z : Fib T × Fib T // z.1.val ≤ z.2.val}

abbrev Extra (T : ℕ → Prop) := Fib T ⊕ Duo T

/-- A pure H product, or a pure J product times one T prime or a sorted T pair. -/
abbrev Packet (H J T : ℕ → Prop) :=
  Fib (Support H) ⊕ (Fib (Support J) × Extra T)

def extra : Extra T → ℕ
  | .inl p => p.val
  | .inr pair => pair.val.1.val * pair.val.2.val

def read : Packet H J T → ℕ
  | .inl h => h.val
  | .inr z => z.1.val * extra z.2

theorem packet_range (H J T : ℕ → Prop) (n : ℕ) :
    Shape H J T n ↔ ∃ z : Packet H J T, read z = n := by
  constructor
  · rintro (hh | ⟨j,p,hj,hp,rfl⟩ | ⟨j,p,q,hj,hp,hq,rfl⟩)
    · exact ⟨.inl ⟨n,hh⟩, rfl⟩
    · exact ⟨.inr (⟨j,hj⟩,.inl ⟨p,hp⟩),rfl⟩
    · rcases le_total p q with hl|hl
      · exact ⟨.inr (⟨j,hj⟩,.inr ⟨(⟨p,hp⟩,⟨q,hq⟩),hl⟩),rfl⟩
      · refine ⟨.inr (⟨j,hj⟩,.inr ⟨(⟨q,hq⟩,⟨p,hp⟩),hl⟩),?_⟩
        exact congrArg (j * ·) (Nat.mul_comm q p)
  · rintro ⟨h|⟨j,p|pq⟩,rfl⟩
    · exact .inl h.property
    · exact .inr (.inl ⟨_,_,j.property,p.property,rfl⟩)
    · exact .inr (.inr ⟨_,_,_,j.property,pq.val.1.property,pq.val.2.property,rfl⟩)

section
variable (jH : ∀ p, J p → H p) (th : ∀ p, T p → ¬ H p) (tp : ∀ p, T p → Nat.Prime p)

include th tp in
private theorem avoid (h : Fib (Support H)) (p : Fib T) : ¬ p.val ∣ h.val :=
  fun hd => th _ p.property (h.property.2 _
      ((Nat.mem_primeFactorsList h.property.1).mpr ⟨tp _ p.property,hd⟩))

include jH th tp in
private theorem avoidJ (j : Fib (Support J)) (p : Fib T) : ¬ p.val ∣ j.val :=
  avoid th tp ⟨j.val,j.property.1,fun a ha => jH a (j.property.2 a ha)⟩ p

include jH th tp in
private theorem one_eq_one {j k : Fib (Support J)} {p q : Fib T}
    (e : j.val * p.val = k.val * q.val) : j = k ∧ p = q := by
  have hd : p.val ∣ k.val * q.val := e ▸ Nat.dvd_mul_left _ _
  have hp := tp _ p.property
  have hq := tp _ q.property
  have he : p = q := Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp hq).mp
      ((hp.dvd_mul.mp hd).resolve_left (avoidJ jH th tp k p)))
  subst q
  exact ⟨Subtype.ext (Nat.mul_right_cancel hp.pos e),rfl⟩

include jH th tp in
private theorem one_ne_two (j k : Fib (Support J)) (p q r : Fib T) :
    j.val * p.val ≠ k.val * (q.val * r.val) := by
  intro e
  have hd : p.val ∣ k.val * (q.val * r.val) := e ▸ Nat.dvd_mul_left _ _
  have hp := tp _ p.property
  have hpqr := (hp.dvd_mul.mp hd).resolve_left (avoidJ jH th tp k p)
  rcases hp.dvd_mul.mp hpqr with hq|hr
  · have he : p = q := Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp (tp _ q.property)).mp hq)
    subst q
    rw [Nat.mul_comm p.val r.val, ← Nat.mul_assoc] at e
    have h := Nat.mul_right_cancel hp.pos e
    exact avoidJ jH th tp j r (h.symm ▸ Nat.dvd_mul_left _ _)
  · have he : p = r := Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp (tp _ r.property)).mp hr)
    subst r
    rw [← Nat.mul_assoc] at e
    have h := Nat.mul_right_cancel hp.pos e
    exact avoidJ jH th tp j q (h.symm ▸ Nat.dvd_mul_left _ _)

include jH th tp in
private theorem two_eq_two {j k : Fib (Support J)} {p q r t : Fib T}
    (hpq : p.val ≤ q.val) (hrt : r.val ≤ t.val)
    (e : j.val * (p.val * q.val) = k.val * (r.val * t.val)) :
    j = k ∧ p = r ∧ q = t := by
  have hd : p.val ∣ k.val * (r.val * t.val) :=
    e ▸ dvd_mul_of_dvd_right (Nat.dvd_mul_right _ _) _
  have hp := tp _ p.property
  have hprt := (hp.dvd_mul.mp hd).resolve_left (avoidJ jH th tp k p)
  rcases hp.dvd_mul.mp hprt with hr|ht
  · have he : p = r := Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp (tp _ r.property)).mp hr)
    subst r
    rw [Nat.mul_comm p.val q.val, Nat.mul_comm p.val t.val,
        ← Nat.mul_assoc, ← Nat.mul_assoc] at e
    obtain ⟨rfl,rfl⟩ := one_eq_one jH th tp (j:=j) (k:=k) (p:=q) (q:=t)
      (Nat.mul_right_cancel hp.pos e)
    exact ⟨rfl,rfl,rfl⟩
  · have he : p = t := Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp (tp _ t.property)).mp ht)
    subst t
    rw [Nat.mul_comm p.val q.val, ← Nat.mul_assoc, ← Nat.mul_assoc] at e
    obtain ⟨rfl,rfl⟩ := one_eq_one jH th tp (j:=j) (k:=k) (p:=q) (q:=r)
      (Nat.mul_right_cancel hp.pos e)
    have he : p = q := Subtype.ext (le_antisymm hpq hrt)
    exact ⟨rfl,he,he.symm⟩

include th tp in
private theorem no_extra (h : Fib (Support H)) (j : Fib (Support J)) (u : Extra T) :
    h.val ≠ j.val * extra u := by
  intro e
  cases u with
  | inl p =>
      apply avoid th tp h p
      rw [e]
      exact Nat.dvd_mul_left _ _
  | inr z =>
      apply avoid th tp h z.val.1
      rw [e]
      exact dvd_mul_of_dvd_right (Nat.dvd_mul_right _ _) _

include jH th tp in
theorem packet_injective : Function.Injective (read (H:=H) (J:=J) (T:=T)) := by
  rintro (h|⟨j,u⟩) (h'|⟨k,v⟩) e
  · exact congrArg Sum.inl (Subtype.ext e)
  · exact (no_extra th tp h k v e).elim
  · exact (no_extra th tp h' j u e.symm).elim
  · rcases u with p|⟨⟨p,q⟩,hpq⟩ <;> rcases v with r|⟨⟨r,t⟩,hrt⟩
    · obtain ⟨rfl,rfl⟩ := one_eq_one jH th tp (j:=j) (k:=k) (p:=p) (q:=r) e
      rfl
    · exact (one_ne_two jH th tp j k p r t e).elim
    · exact (one_ne_two jH th tp k j r p q e.symm).elim
    · obtain ⟨rfl,rfl,rfl⟩ := two_eq_two jH th tp (j:=j) (k:=k)
        (p:=p) (q:=q) (r:=r) (t:=t) hpq hrt e
      rfl

end

/-- The weight n to the power −s, with the p-series convention. -/
def weight (s : ℂ) (n : ℕ) : ℂ := 1 / (n : ℂ) ^ s

/-- Dirichlet series on a support set, including 1 when the predicate admits it. -/
def sum (A : ℕ → Prop) (s : ℂ) : ℂ := ∑' n : Fib A, weight s n.val

theorem weight_mul (s : ℂ) (m n : ℕ) :
    weight s (m*n) = weight s m * weight s n := by
  simp only [weight, Nat.cast_mul, div_mul_div_comm, one_mul]
  rw [← Complex.ofReal_natCast m, ← Complex.ofReal_natCast n,
    Complex.mul_cpow_ofReal_nonneg (Nat.cast_nonneg m) (Nat.cast_nonneg n)]

theorem weight_sq (s : ℂ) {p : ℕ} (hp : p ≠ 0) :
    weight s p * weight s p = weight (2*s) p := by
  simp only [weight, two_mul, Complex.cpow_add _ _ (Nat.cast_ne_zero.mpr hp),
    div_mul_div_comm, one_mul]

theorem converges (A : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    Summable (fun n : Fib A => weight s n.val) :=
  (Complex.summable_one_div_nat_cpow.mpr hs).subtype {n | A n}

/- The diagonal occurs once more than the ordered-pair count when we
   double the sum over p ≤ q. The extra term is P_T(2s). -/
private theorem diag_sum (tp : ∀ p, T p → Nat.Prime p) (s : ℂ) :
    (∑' z, ({z : Fib T × Fib T | z.1 = z.2} : Set (Fib T × Fib T)).indicator
        (fun z => weight s z.1.val * weight s z.2.val) z) = sum T (2*s) := by
  let diag : Set (Fib T × Fib T) := {z | z.1 = z.2}
  rw [← tsum_subtype]
  let f : Fib T → ↥diag := fun p => ⟨(p,p),rfl⟩
  have bf : Function.Bijective f := by
    constructor
    · intro p q hpq
      exact congrArg (fun z : ↥diag => z.val.1) hpq
    · rintro ⟨⟨p,q⟩,hpq⟩
      change p = q at hpq
      subst q
      exact ⟨p,rfl⟩
  rw [← (Equiv.ofBijective f bf).tsum_eq]
  unfold sum
  apply tsum_congr
  intro p
  exact weight_sq s (tp _ p.property).ne_zero

private theorem sym_pair (s : ℂ) (z : Fib T × Fib T) :
    let M : (Fib T × Fib T) → ℂ := fun z => weight s z.1.val * weight s z.2.val
    let half : Set (Fib T × Fib T) := {z | z.1.val ≤ z.2.val}
    let diag : Set (Fib T × Fib T) := {z | z.1 = z.2}
    half.indicator M z + half.indicator M (z.2, z.1) = M z + diag.indicator M z := by
  rcases z with ⟨p,q⟩
  rcases lt_trichotomy p.val q.val with lt|eq|gt
  · have ne : p ≠ q := fun hq => lt.ne (congrArg Subtype.val hq)
    change p < q at lt
    simp [Set.indicator,lt.le,not_le.mpr lt,ne]
  · have eq' : p = q := Subtype.ext eq
    subst q
    simp [Set.indicator]
  · have ne : p ≠ q := fun hq => gt.ne (congrArg Subtype.val hq.symm)
    change q < p at gt
    simp [Set.indicator,gt.le,not_le.mpr gt,ne,mul_comm]

theorem duo_sum (tp : ∀ p, T p → Nat.Prime p) (s : ℂ) (hs : 1 < s.re) :
    (∑' v : Duo T, weight s (v.val.1.val * v.val.2.val)) =
      ((sum T s)^2 + sum T (2*s))/2 := by
  let M : (Fib T × Fib T) → ℂ := fun z => weight s z.1.val * weight s z.2.val
  let half : Set (Fib T × Fib T) := {z | z.1.val ≤ z.2.val}
  let diag : Set (Fib T × Fib T) := {z | z.1 = z.2}
  let swap := Equiv.prodComm (Fib T) (Fib T)
  have h := converges T hs
  have hm : Summable M := summable_mul_of_summable_norm
    (f:=fun x : Fib T => weight s x.val) (g:=fun x : Fib T => weight s x.val) h.norm h.norm
  have hh := hm.indicator half
  have hd := hm.indicator diag
  have hpair : ∀ z, half.indicator M z + half.indicator M (swap z) =
      M z + diag.indicator M z := fun z => sym_pair s z
  have ht := tsum_congr hpair
  have hs' : Summable (fun z => half.indicator M (swap z)) :=
    (swap.summable_iff (f:=half.indicator M)).mpr hh
  have hdg : (∑' z, diag.indicator M z) = sum T (2*s) := diag_sum tp s
  have hm2 : sum T s * sum T s = ∑' z, M z := tsum_mul_tsum_of_summable_norm
    (f:=fun x : Fib T => weight s x.val) (g:=fun x : Fib T => weight s x.val) h.norm h.norm
  rw [hh.tsum_add hs', swap.tsum_eq, hm.tsum_add hd, hdg, ← hm2] at ht
  rw [eq_div_iff (two_ne_zero' ℂ),mul_two,pow_two]
  have hr : (∑' v : Duo T, weight s (v.val.1.val * v.val.2.val)) =
      ∑' z, half.indicator M z := by
    simp only [weight_mul]
    exact tsum_subtype half M
  rw [hr]
  exact ht

private theorem duo_converges (T : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    Summable (fun z : Duo T => weight s (z.val.1.val * z.val.2.val)) := by
  let M : (Fib T × Fib T) → ℂ := fun z => weight s z.1.val * weight s z.2.val
  let half : Set (Fib T × Fib T) := {z | z.1.val ≤ z.2.val}
  have h := converges T hs
  have hm : Summable M := summable_mul_of_summable_norm

    (f:=fun x : Fib T => weight s x.val) (g:=fun x : Fib T => weight s x.val) h.norm h.norm
  simp only [weight_mul]
  exact hm.subtype half

private theorem extra_converges (T : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    Summable (fun z : Extra T => weight s (extra z)) :=
  Summable.sum _ (converges T hs) (duo_converges T hs)

private theorem extra_sum (tp : ∀ p, T p → Nat.Prime p) (s : ℂ) (hs : 1 < s.re) :
    (∑' z : Extra T, weight s (extra z)) = sum T s + ((sum T s)^2 + sum T (2*s))/2 := by
  rw [Summable.tsum_sum (f:=fun z : Extra T => weight s (extra z))
    (converges T hs) (duo_converges T hs), ← duo_sum tp s hs]
  rfl

private theorem groups_converge (J T : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    Summable (fun z : Fib (Support J) × Extra T => weight s (z.1.val * extra z.2)) := by
  simp only [weight_mul]
  exact summable_mul_of_summable_norm (f:=fun j : Fib (Support J) => weight s j.val)
    (g:=fun z : Extra T => weight s (extra z))
    (converges (Support J) hs).norm (extra_converges T hs).norm

/-- For every complex s with real part greater than one, the Dirichlet
series of a set with the three disjoint factor patterns separates into
two support series and the prime sums at s and 2s. -/
theorem formula (Pred : ℕ → Prop) (h : ∀ n, Pred n ↔ Shape H J T n)
    (jH : ∀ p, J p → H p) (th : ∀ p, T p → ¬ H p)
    (tp : ∀ p, T p → Nat.Prime p) (s : ℂ) (hs : 1 < s.re) :
    sum Pred s = sum (Support H) s + sum (Support J) s *
      (sum T s + ((sum T s)^2 + sum T (2*s))/2) := by
  let f : Packet H J T → Fib Pred := fun z =>
    ⟨read z, (h _).mpr ((packet_range H J T _).mpr ⟨z,rfl⟩)⟩
  have bf : Function.Bijective f := by
    constructor
    · intro x y e
      exact packet_injective jH th tp (congrArg Subtype.val e)
    · intro n
      obtain ⟨z,hz⟩ := (packet_range H J T _).mp ((h _).mp n.property)
      exact ⟨z,Subtype.ext hz⟩
  have reindex : sum Pred s = ∑' z : Packet H J T, weight s (read z) :=
    ((Equiv.ofBijective f bf).tsum_eq (fun n => weight s n.val)).symm
  rw [reindex, Summable.tsum_sum (f:=fun z : Packet H J T => weight s (read z))
    (converges (Support H) hs) (groups_converge J T hs)]
  change sum (Support H) s +
    (∑' z : Fib (Support J) × Extra T, weight s (z.1.val * extra z.2)) = _
  rw [← extra_sum tp s hs]
  have hmul : sum (Support J) s * (∑' z : Extra T, weight s (extra z)) =
      ∑' z : Fib (Support J) × Extra T, weight s z.1.val * weight s (extra z.2) :=
    tsum_mul_tsum_of_summable_norm (f:=fun j : Fib (Support J) => weight s j.val)
      (g:=fun z : Extra T => weight s (extra z))
      (converges (Support J) hs).norm (extra_converges T hs).norm
  simp only [hmul, weight_mul]

end
end FourSeries

/-! ## Euler -/

/-!
For an arbitrary predicate A, attach a completely multiplicative Dirichlet weight
supported exactly on the positive integers whose prime factors satisfy A.
Excluded primes have local factor 1. The product is over the remaining primes.
-/

namespace FourSeries
noncomputable section

private theorem support_mul_iff (A : ℕ → Prop) (m n : ℕ) :
    Support A (m*n) ↔ Support A m ∧ Support A n := by
  constructor
  · rintro ⟨hne, hall⟩
    obtain ⟨hm,hn⟩ := mul_ne_zero_iff.mp hne
    exact ⟨⟨hm,fun p hp => hall p ((Nat.mem_primeFactorsList_mul hm hn).mpr (.inl hp))⟩,
           ⟨hn,fun p hp => hall p ((Nat.mem_primeFactorsList_mul hm hn).mpr (.inr hp))⟩⟩
  · rintro ⟨⟨hm,am⟩,⟨hn,an⟩⟩
    exact ⟨mul_ne_zero hm hn,fun p hp =>
      ((Nat.mem_primeFactorsList_mul hm hn).mp hp).elim (am p) (an p)⟩

private def filtered (A : ℕ → Prop) (s : ℂ) : ℕ →*₀ ℂ where
  toFun := {n | Support A n}.indicator (weight s)
  map_zero' := by simp [Set.indicator, Support]
  map_one' := by simp [Set.indicator, Support, weight]
  map_mul' := by
    intro m n
    by_cases hm : Support A m <;> by_cases hn : Support A n <;>
      simp [Set.indicator, support_mul_iff, hm, hn, weight_mul]

/-- The selected Euler product, indexed by the actual prime subtype. -/
def euler (A : ℕ → Prop) (s : ℂ) : ℂ :=
  ∏' p : {p : Nat.Primes // A p.val}, (1 - weight s p.val.val)⁻¹

/-- Absolute convergence of the ordinary p-series supplies the summability
hypothesis of Mathlib's theorem for completely multiplicative functions. -/
theorem euler_hasProd (A : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    HasProd (fun p : {p : Nat.Primes // A p.val} => (1 - weight s p.val.val)⁻¹)
      (sum (Support A) s) := by
  have hs' : Summable (fun n : ℕ => ‖filtered A s n‖) :=
    ((Complex.summable_one_div_nat_cpow.mpr hs).indicator {n | Support A n}).norm
  have h := EulerProduct.eulerProduct_completely_multiplicative_hasProd (f := filtered A s) hs'
  have hsum : sum (Support A) s = ∑' n, filtered A s n :=
    tsum_subtype {n | Support A n} (weight s)
  let f : Nat.Primes → ℂ := fun p => (1 - weight s p.val)⁻¹
  let allow : Set Nat.Primes := {p | A p.val}
  have local_eq : allow.mulIndicator f = fun p : Nat.Primes => (1 - filtered A s p.val)⁻¹ := by
    funext p
    have hp : p.val.Prime := p.property
    change allow.mulIndicator f p = (1 - {n | Support A n}.indicator (weight s) p.val)⁻¹
    by_cases hA : A p.val <;>
      simp [Set.mulIndicator, Set.indicator, Support, allow, f, hp.ne_zero,
        Nat.primeFactorsList_prime hp, hA]
  change HasProd (f ∘ (Subtype.val : ↥allow → Nat.Primes)) _
  rw [hasProd_subtype_iff_mulIndicator, local_eq, hsum]
  exact h

theorem euler_eq_sum (A : ℕ → Prop) {s : ℂ} (hs : 1 < s.re) :
    euler A s = sum (Support A) s :=
  (euler_hasProd A hs).tprod_eq

end
end FourSeries

/-! ## FourGate -/

namespace Four
open FourSeries

/-- The four-gate identity for the actual rational equations.
In this convention the series includes the empty prime product n=1. -/
theorem four_gate_prime_zeta (s : ℂ) (hs : 1 < s.re) :
    FourSeries.sum FourMiss s =
      euler H s + euler J s *
      (FourSeries.sum T s + ((FourSeries.sum T s)^2 + FourSeries.sum T (2*s))/2) := by
  rw [euler_eq_sum H hs, euler_eq_sum J hs]
  exact formula FourMiss four_gate_iff jH th (fun _ h => h.1) s hs

end Four

/-! ## Pairs -/

/-!
Which pairs of primes that separately miss all four restricted denominators
produce a hit when multiplied? There is no requirement that they be distinct.
All finite decisions in this file are reduced by the Lean kernel.
-/
namespace Four

theorem prime_miss {p : ℕ} (hp : p.Prime) : Miss p ↔ H p ∨ T p := by
  have tab : ∀ x : Fin 11, advance 11 x.val 0 ≠ 4 ↔
      sq x.val = true ∨ stray x.val = true := by decide +kernel
  have hl : Primes [p] := by simp [Primes, hp]
  have h : Miss p ↔ B p ∧ advance 11 (p%11) 0 ≠ 4 := by
    simpa [run] using missList hl
  rw [h, tab ⟨p%11, Nat.mod_lt _ (by decide)⟩]
  simp [H,T,hp,and_or_left]

private theorem prime_data {p : ℕ} (hp : p.Prime) (mp : Miss p) :
    B p ∧ (sq (p%11) = true ∨ stray (p%11) = true) := by
  rcases (prime_miss hp).mp mp with h | h
  · exact ⟨h.2.1, .inl h.2.2⟩
  · exact ⟨h.2.1, .inr h.2.2⟩

/-- A product of two surviving primes has a witness exactly when one factor
is in T and the other is in H outside J. -/
theorem pair_hit {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q) :
    ¬Miss (p*q) ↔ ((H p ∧ ¬J p) ∧ T q) ∨ (T p ∧ H q ∧ ¬J q) := by
  have tab : ∀ x y : Fin 11, (sq x.val = true ∨ stray x.val = true) →
      (sq y.val = true ∨ stray y.val = true) →
      (advance 11 x.val (advance 11 y.val 0) = 4 ↔
        ((sq x.val = true ∧ x.val ≠ 1) ∧ stray y.val = true) ∨
        (stray x.val = true ∧ sq y.val = true ∧ y.val ≠ 1)) := by decide +kernel
  obtain ⟨bp,sp⟩ := prime_data hp mp
  obtain ⟨bq,sq'⟩ := prime_data hq mq
  have hl : Primes [p,q] := by simp [Primes, hp, hq]
  have h : Miss (p*q) ↔ advance 11 (p%11) (advance 11 (q%11) 0) ≠ 4 := by
    simpa [run,bp,bq] using missList hl
  rw [h, not_not]
  simpa [H,J,T,hp,hq,bp,bq] using
    tab ⟨p%11,Nat.mod_lt _ (by decide)⟩ ⟨q%11,Nat.mod_lt _ (by decide)⟩ sp sq'

theorem survivor_mod_six {p : ℕ} (hp : p.Prime) (mp : Miss p) : p % 6 = 1 := by
  have h3 := ((wheel p).mp (prime_data hp mp).1).1
  simp [subgroup] at h3
  have h2 := hp.eq_two_or_odd
  omega

/-- Any gap between two surviving primes is divisible by six. -/
theorem pair_gap {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q) (hle : p ≤ q) : 6 ∣ q-p :=
  (Nat.modEq_iff_dvd' hle).mp
    ((survivor_mod_six hp mp).trans (survivor_mod_six hq mq).symm)

theorem no_twin_or_cousin {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q) : q ≠ p+2 ∧ q ≠ p+4 := by
  have hp6 := survivor_mod_six hp mp
  have hq6 := survivor_mod_six hq mq
  omega

end Four

/-! ## Siblings -/

namespace Four
/-- Two surviving primes are called siblings here if multiplying by either
has identical joint miss behaviour in every positive integer context. -/
def Interchangeable (p q : ℕ) : Prop := ∀ n : ℕ, 0 < n → (Miss (p*n) ↔ Miss (q*n))

theorem probe79 {p : ℕ} (hp : p.Prime) (mp : Miss p) :
    ¬ Miss (p*79) ↔ H p ∧ ¬J p := by
  have h79 : Nat.Prime 79 := by decide +kernel
  have t79 : T 79 := ⟨h79,by unfold B; decide,by decide⟩
  rw [pair_hit hp h79 mp ((prime_miss h79).mpr (.inr t79))]
  have hn : ¬H 79 := fun h => th 79 t79 h
  simp [t79,hn]

theorem probe379 {p : ℕ} (hp : p.Prime) (mp : Miss p) :
    ¬ Miss (p*379) ↔ T p := by
  have h379 : Nat.Prime 379 := by decide +kernel
  have h : H 379 := ⟨h379,by unfold B; decide,by decide⟩
  have nj : ¬J 379 := fun hx => (by decide : 379%11 ≠ 1) hx.2.2
  have nt : ¬T 379 := fun hx => th _ hx h
  rw [pair_hit hp h379 mp ((prime_miss h379).mpr (.inl h))]
  simp [nt,nj,h]

private theorem allowed {p : ℕ} (hp : p.Prime) (mp : Miss p) : B p :=
  ((prime_miss hp).mp mp).elim (fun h => h.2.1) (fun t => t.2.1)

private theorem match_step {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q)
    (er : (H p ∧ ¬J p) ↔ (H q ∧ ¬J q)) (et : T p ↔ T q) (s : Stage) :
    advance 11 (p%11) s = advance 11 (q%11) s := by
  have tab : ∀ a b : Fin 11,
      (sq a.val = true ∨ stray a.val = true) →
      (sq b.val = true ∨ stray b.val = true) →
      ((sq a.val = true ∧ a.val ≠ 1) ↔ (sq b.val = true ∧ b.val ≠ 1)) →
      (stray a.val = true ↔ stray b.val = true) →
      ∀ u : Stage, advance 11 a.val u = advance 11 b.val u := by decide +kernel
  have xp := (prime_miss hp).mp mp
  have xq := (prime_miss hq).mp mq
  have bp := allowed hp mp
  have bq := allowed hq mq
  simp only [H,J,T,hp,hq,bp,bq,true_and] at xp xq er et
  exact tab ⟨p%11,Nat.mod_lt _ (by decide)⟩ ⟨q%11,Nat.mod_lt _ (by decide)⟩ xp xq er et s

private theorem mult_run {p : ℕ} (hp : p.Prime) (mp : Miss p) {n : ℕ} (hn : 0 < n) :
    Miss (p*n) ↔ (∀ a ∈ n.primeFactorsList, B a) ∧
      advance 11 (p%11) (run 11 n.primeFactorsList) ≠ 4 := by
  have h : Primes (p :: n.primeFactorsList) :=
    List.forall_mem_cons.mpr ⟨hp,fun _ hx => Nat.prime_of_mem_primeFactorsList hx⟩
  simpa only [List.prod_cons,Nat.prod_primeFactorsList hn.ne',List.forall_mem_cons,
    allowed hp mp, true_and, run] using missList h

/-- Exactly two fixed prime probes suffice to test all positive contexts. -/
theorem two_probes {p q : ℕ} (hp : p.Prime) (hq : q.Prime) (mp : Miss p) (mq : Miss q) :
    Interchangeable p q ↔
      (Miss (p*79) ↔ Miss (q*79)) ∧ (Miss (p*379) ↔ Miss (q*379)) := by
  constructor
  · intro eq
    exact ⟨eq 79 (by decide),eq 379 (by decide)⟩
  · rintro ⟨h₁,h₂⟩ n hn
    have r := (probe79 hp mp).symm.trans (h₁.not.trans (probe79 hq mq))
    have t := (probe379 hp mp).symm.trans (h₂.not.trans (probe379 hq mq))
    rw [mult_run hp mp hn,mult_run hq mq hn, match_step hp hq mp mq r t]

theorem same_type {p q : ℕ} (hp : p.Prime) (hq : q.Prime) (mp : Miss p) (mq : Miss q) :
    Interchangeable p q ↔
      ((H p ∧ ¬J p) ↔ (H q ∧ ¬J q)) ∧ (T p ↔ T q) := by
  rw [two_probes hp hq mp mq, ← probe79 hp mp, ← probe79 hq mq,
    ← probe379 hp mp, ← probe379 hq mq]
  simp only [not_iff_not]

private theorem modFive {p : ℕ} (hp : p.Prime) (mp : Miss p) :
    p % 5 = 1 ∨ p % 5 = 4 := by
  have h := allowed hp mp
  simp [B] at h
  rw [← Nat.mod_mod_of_dvd p (by decide : 5 ∣ 105)]
  rcases h with h|h|h|h|h|h <;> rw [h] <;> decide

theorem sharp_gap {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q) (hlt : p < q) : p+12 ≤ q := by
  have p6 := survivor_mod_six hp mp
  have q6 := survivor_mod_six hq mq
  have p5 := modFive hp mp
  have q5 := modFive hq mq
  omega

/-- The other three multipliers cannot explain the benefit. -/
theorem benefit_gate {p q : ℕ} (hp : p.Prime) (hq : q.Prime)
    (mp : Miss p) (mq : Miss q) (h : ¬ Miss (p*q)) :
    ∀ m : ℕ, 1 ≤ m → m ≤ 4 → (Egyptian (p*q) m ↔ m = 3) := by
  have hw : Primes [p,q] := by simp [Primes,hp,hq]
  have both : ∀ x ∈ [p,q], B x := by simp [allowed hp mp,allowed hq mq]
  have nx (a : ℕ) (ha : a ≠ 11) (hg : ∀ x ∈ [p,q], subgroup a (x%a) = true) :
      run a [p,q] ≠ 4 := (simpleRun a ha _).mpr hg
  have n1 := (run_iff (by decide) (by decide) (by decide) tab3 start3 exc3 hw).mpr
    (nx 3 (by decide) fun x hx => ((wheel x).mp (both x hx)).1)
  have n2 := (run_iff (by decide) (by decide) (by decide) tab7 start7 exc7 hw).mpr
    (nx 7 (by decide) fun x hx => ((wheel x).mp (both x hx)).2.1)
  have n4 := (run_iff (by decide) (by decide) (by decide) tab15 start15 exc15 hw).mpr
    (nx 15 (by decide) fun x hx => ((wheel x).mp (both x hx)).2.2)
  have prod : [p,q].prod = p*q := by simp
  rw [prod] at n1 n2 n4
  have pos := Nat.mul_pos hp.pos hq.pos
  have hy : Hit 11 (p*q*3) := by
    by_contra h3
    exact h ⟨pos.ne',n1,n2,h3,n4⟩
  intro m hm hu
  rcases (show m=1 ∨ m=2 ∨ m=3 ∨ m=4 by omega) with rfl|rfl|rfl|rfl
  · rw [egyptian_iff pos hm (by decide : 3+1=4*1)]; exact iff_of_false n1 (by decide)
  · rw [egyptian_iff pos hm (by decide : 7+1=4*2)]; simp [n2]
  · rw [egyptian_iff pos hm (by decide : 11+1=4*3)]; simp [hy]
  · rw [egyptian_iff pos hm (by decide : 15+1=4*4)]; simp [n4]

theorem attained : FourMiss 739 ∧ FourMiss 751 ∧ ¬FourMiss (739*751) ∧
    751 = 739+(12:ℕ) ∧ Egyptian (739*751) 3 := by
  have p : Nat.Prime 739 := by decide +kernel
  have q : Nat.Prime 751 := by decide +kernel
  have h : T 739 := ⟨p,by unfold B; decide,by decide⟩
  have g : H 751 := ⟨q,by unfold B; decide,by decide⟩
  have nj : ¬J 751 := fun hj => (by decide : 751%11 ≠ 1) hj.2.2
  have mp := (prime_miss p).mpr (.inr h)
  have mq := (prime_miss q).mpr (.inl g)
  have mx := (pair_hit p q mp mq).mpr (.inr ⟨h,g,nj⟩)
  exact ⟨(original _).mpr mp,(original _).mpr mq,fun w => mx ((original _).mp w),rfl,
    (benefit_gate p q mp mq mx 3 (by decide) (by decide)).mpr rfl⟩
end Four

/-! ## Towers -/

/-! Powers distinguish H and T. A base in H survives every positive
exponent. A base in T survives exactly exponents one and two.
The condition is about the four restricted first denominators. -/
namespace Four
open FourSeries

theorem miss_of_divisor {d n : ℕ} (hd : d ∣ n) (hn : Miss n) : Miss d := by
  obtain ⟨k,rfl⟩ := hd
  obtain ⟨h0,h1,h2,h3,h4⟩ := hn
  obtain ⟨hd0,hk0⟩ := mul_ne_zero_iff.mp h0
  have transfer {a m : ℕ} (h : ¬ Hit a (d*k*m)) : ¬ Hit a (d*m) := by
    intro H
    apply h
    rw [Nat.mul_comm d k, Nat.mul_assoc]
    exact scale H (Nat.pos_of_ne_zero hk0)
  exact ⟨hd0,transfer h1,transfer h2,transfer h3,transfer h4⟩

theorem H_powers {p : ℕ} (hp : H p) (e : ℕ) : Support H (p^e) := by
  induction e with
  | zero => simp [Support]
  | succ e he =>
    rw [pow_succ']
    exact insertSupport hp.1 hp he

theorem T_cube {p : ℕ} (ht : T p) : ¬ Miss (p^3) := by
  have hl : Primes [p,p,p] := by simp [Primes,ht.1]
  have step3 : advance 11 (p%11) 3 = 4 := by
    have hv := ht.2.2
    simp [stray] at hv
    rcases hv with hv|hv <;> rw [hv] <;> decide
  intro hm
  have hv : Miss [p,p,p].prod := by
    simpa [pow_succ',pow_zero] using hm
  apply (missList hl |>.mp hv).2
  rw [run,run,run]
  change advance 11 (p%11) (advance 11 (p%11) (advance 11 (p%11) 0)) = 4
  rw [(stepT ht).1,(stepT ht).2,step3]

/-- Exact classification for every prime base, without a survival hypothesis. -/
theorem prime_power {p e : ℕ} (hp : p.Prime) (he : 0 < e) :
    Miss (p^e) ↔ H p ∨ (T p ∧ e ≤ 2) := by
  constructor
  · intro hm
    have hd : p ∣ p^e := by simpa using Nat.pow_dvd_pow p (show 1 ≤ e from he)
    rcases (prime_miss hp).mp (miss_of_divisor hd hm) with hh|ht
    · exact .inl hh
    · refine .inr ⟨ht, ?_⟩
      by_contra h
      exact T_cube ht (miss_of_divisor (Nat.pow_dvd_pow p (by omega)) hm)
  · rintro (hh|⟨ht,h2⟩)
    · exact miss_of_shape (.inl (H_powers hh e))
    · have hj : Support J 1 := by simp [Support]
      rcases (show e = 1 ∨ e = 2 by omega) with rfl|rfl
      · simpa using (prime_miss hp).mpr (.inr ht)
      · exact miss_of_shape (.inr (.inr ⟨1,p,p,hj,ht,ht,by simp [pow_two]⟩))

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

/-- Mixed two-prime tower, covering the exceptional top prime 2. -/
theorem mixed_power {p q : ℕ} (hp : p.Prime) (hq : q.Prime) :
    Miss (p^q) ↔ H p ∨ (T p ∧ q = 2) := by
  rw [prime_power hp hq.pos]
  have h := hq.two_le
  have eq : q ≤ 2 ↔ q = 2 := by omega
  rw [eq]

/-- Any tower of a prime p of height at least two misses exactly for p in H. -/
theorem prime_tower {p : ℕ} (hp : p.Prime) (h : ℕ) :
    Miss (tower p (h+2)) ↔ H p := by
  change Miss (p ^ tower p (h+1)) ↔ H p
  rw [prime_power hp (tower_pos hp.pos _)]
  constructor
  · rintro (hh|⟨ht,h2⟩)
    · exact hh
    · have h6 := survivor_mod_six hp ((prime_miss hp).mpr (.inr ht))
      have hge := tower_ge hp.pos h
      have hp2 := hp.two_le
      omega
  · exact Or.inl

private theorem support_pow {n : ℕ} (hn : Support H n) (e : ℕ) : Support H (n^e) := by
  induction e with
  | zero => simp [Support]
  | succ i ih =>
    rw [pow_succ]
    refine ⟨mul_ne_zero ih.1 hn.1,fun r hr => ?_⟩
    exact ((Nat.mem_primeFactorsList_mul ih.1 hn.1).mp hr).elim (ih.2 r) (hn.2 r)

/-- For arbitrary bases, cubing eliminates every T factor. -/
theorem all_powers {n e : ℕ} (he : 3 ≤ e) :
    Miss (n^e) ↔ Support H n := by
  constructor
  · intro hm
    have h0 : n ≠ 0 := by
      intro h
      apply hm.1
      rw [h, zero_pow (by omega : e ≠ 0)]
    refine ⟨h0,fun p hp => ?_⟩
    obtain ⟨hp',hd⟩ := (Nat.mem_primeFactorsList h0).mp hp
    have h := (prime_power hp' (e:=e) (by omega)).mp
      (miss_of_divisor (pow_dvd_pow_of_dvd hd e) hm)
    exact h.resolve_right (fun hu => by omega)
  · intro hn
    exact miss_of_shape (.inl (support_pow hn e))

/-- A positive integer survives every tower height from two onward
precisely when all its prime factors are in H. -/
theorem all_towers {n : ℕ} (hn : 0 < n) (h : ℕ) :
    Miss (tower n (h+2)) ↔ Support H n := by
  by_cases h3 : 3 ≤ n
  · exact all_powers (le_trans h3 (tower_ge hn h))
  rcases (show n = 1 ∨ n = 2 by omega) with rfl|rfl
  · have hv : tower 1 (h+2) = 1 := by rw [tower,one_pow]
    rw [hv]
    have hs : Support H 1 := by simp [Support]
    exact iff_of_true (miss_of_shape (.inl hs)) hs
  · rw [prime_tower Nat.prime_two]
    simp [Support,Nat.primeFactorsList_prime Nat.prime_two]

/-- A product of two surviving primes yields a hit at exponent one only for
the two opposite classes recorded in pair_hit. For all prime pairs the
third and later powers of their product require both bases to belong to H. -/
theorem pair_power {p q e : ℕ} (hp : p.Prime) (hq : q.Prime) (he : 3 ≤ e) :
    Miss ((p*q)^e) ↔ H p ∧ H q := by
  rw [mul_pow]
  constructor
  · intro hm
    have hp' := (prime_power hp (e:=e) (by omega)).mp
      (miss_of_divisor (Nat.dvd_mul_right _ _) hm)
    have hq' := (prime_power hq (e:=e) (by omega)).mp
      (miss_of_divisor (Nat.dvd_mul_left _ _) hm)
    exact ⟨hp'.resolve_right (fun ht => by omega),hq'.resolve_right (fun ht => by omega)⟩
  · rintro ⟨hh,hh'⟩
    have u := H_powers hh e
    have v := H_powers hh' e
    apply miss_of_shape
    refine Or.inl ⟨mul_ne_zero u.1 v.1,fun r hr => ?_⟩
    exact ((Nat.mem_primeFactorsList_mul u.1 v.1).mp hr).elim (u.2 r) (v.2 r)

end Four

/-! ## Context -/

namespace Four

/-- A multiplier is a test context. These are answers about all four searches together. -/
def ContextEq (a b : ℕ) : Prop := ∀ k : ℕ, 0 < k → (Miss (k*a) ↔ Miss (k*b))

private theorem append_run (ps xs ys : List ℕ) (h : run 11 xs = run 11 ys) :
    run 11 (ps ++ xs) = run 11 (ps ++ ys) := by
  induction ps with
  | nil => exact h
  | cons p ps ih => simp only [List.cons_append,run,ih]

private theorem append_test {n k : ℕ} (hn : Miss n) (hk : 0 < k) :
    Miss (k*n) ↔ (∀ a ∈ k.primeFactorsList, B a) ∧
      run 11 (k.primeFactorsList ++ n.primeFactorsList) ≠ 4 := by
  have p₁ : Primes n.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
  have p₂ : Primes k.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
  have p₃ : Primes (k.primeFactorsList ++ n.primeFactorsList) :=
    fun a ha => (List.mem_append.mp ha).elim (p₂ a) (p₁ a)
  have x := (missList p₁).mp (by rwa [Nat.prod_primeFactorsList hn.1])
  rw [← show (k.primeFactorsList ++ n.primeFactorsList).prod = k*n by
    rw [List.prod_append,Nat.prod_primeFactorsList hk.ne',Nat.prod_primeFactorsList hn.1],
    missList p₃]
  constructor
  · exact fun h => ⟨fun a ha => h.1 a (List.mem_append.mpr (.inl ha)),h.2⟩
  · exact fun h => ⟨fun a ha => (List.mem_append.mp ha).elim (h.1 a) (x.1 a),h.2⟩

private theorem probe {n p : ℕ} (hn : Miss n) (hp : p.Prime) (hb : B p) :
    Miss (p*n) ↔ advance 11 (p%11) (run 11 n.primeFactorsList) ≠ 4 := by
  simpa [Nat.primeFactorsList_prime hp,hb,run] using append_test hn hp.pos

private theorem recover {a b : ℕ} (ha : Miss a) (hb : Miss b)
    (h₁ : Miss (79*a) ↔ Miss (79*b)) (h₂ : Miss (379*a) ↔ Miss (379*b)) :
    run 11 a.primeFactorsList = run 11 b.primeFactorsList := by
  have sep : ∀ i j : Stage, i ≠ 4 → j ≠ 4 →
      (advance 11 (79%11) i ≠ 4 ↔ advance 11 (79%11) j ≠ 4) →
      (advance 11 (379%11) i ≠ 4 ↔ advance 11 (379%11) j ≠ 4) → i=j := by decide +kernel
  have live {n : ℕ} (h : Miss n) : run 11 n.primeFactorsList ≠ 4 := by
    have hp : Primes n.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
    exact ((missList hp).mp (by rwa [Nat.prod_primeFactorsList h.1])).2
  have p : Nat.Prime 79 := by decide +kernel
  have q : Nat.Prime 379 := by decide +kernel
  have u : B 79 := by unfold B; decide
  have v : B 379 := by unfold B; decide
  rw [probe ha p u,probe hb p u] at h₁
  rw [probe ha q v,probe hb q v] at h₂
  exact sep _ _ (live ha) (live hb) h₁ h₂

/-- For all natural bases, checking the three multipliers 1, 79 and 379
is equivalent to agreement at every positive multiplier. -/
theorem context_test (a b : ℕ) : ContextEq a b ↔
    (Miss a ↔ Miss b) ∧ (Miss (79*a) ↔ Miss (79*b)) ∧ (Miss (379*a) ↔ Miss (379*b)) := by
  constructor
  · intro e
    exact ⟨by simpa using e 1 (by decide),e 79 (by decide),e 379 (by decide)⟩
  · rintro ⟨h,h₁,h₂⟩ k hk
    by_cases ha : Miss a
    · have hb := h.mp ha
      have r := recover ha hb h₁ h₂
      rw [append_test ha hk,append_test hb hk,append_run _ _ _ r]
    · exact iff_of_false (fun h' => ha (miss_of_divisor (Nat.dvd_mul_left _ _) h'))
        (fun h' => ha (h.mpr (miss_of_divisor (Nat.dvd_mul_left _ _) h')))

/-- A five-valued complete invariant. The four live values describe the
occurrences of R and T, and 4 collects all denominators already solved. -/
noncomputable def kind (n : ℕ) : Stage := by
  classical
  exact if Miss n then run 11 n.primeFactorsList else 4

theorem exact_kind (a b : ℕ) : ContextEq a b ↔ kind a = kind b := by
  classical
  have live {n : ℕ} (h : Miss n) : run 11 n.primeFactorsList ≠ 4 := by
    have hp : Primes n.primeFactorsList := fun _ hx => Nat.prime_of_mem_primeFactorsList hx
    exact ((missList hp).mp (by rwa [Nat.prod_primeFactorsList h.1])).2
  constructor
  · intro e
    obtain ⟨h,h₁,h₂⟩ := (context_test a b).mp e
    by_cases ha : Miss a
    · have hb := h.mp ha
      simpa only [kind,if_pos ha,if_pos hb] using recover ha hb h₁ h₂
    · have hb := mt h.mpr ha
      simp [kind,ha,hb]
  · intro h k hk
    by_cases ha : Miss a <;> by_cases hb : Miss b
    · simp only [kind,if_pos ha,if_pos hb] at h
      rw [append_test ha hk,append_test hb hk,append_run _ _ _ h]
    · simp [kind,ha,hb,live ha] at h
    · simp [kind,ha,hb,Ne.symm (live hb)] at h
    · exact iff_of_false (fun h' => ha (miss_of_divisor (Nat.dvd_mul_left _ _) h'))
        (fun h' => hb (miss_of_divisor (Nat.dvd_mul_left _ _) h'))

theorem all_five : Function.Surjective kind := by
  classical
  have k1 : kind 1 = 0 := by
    have hm : Miss 1 := miss_of_shape (.inl (by simp [FourSeries.Support]))
    simp [kind,hm,run]
  have hp : Nat.Prime 79 := by decide +kernel
  have hq : Nat.Prime 379 := by decide +kernel
  have t : T 79 := ⟨hp,by unfold B; decide,by decide⟩
  have r : H 379 := ⟨hq,by unfold B; decide,by decide⟩
  have ht := (prime_miss hp).mpr (.inr t)
  have hr := (prime_miss hq).mpr (.inl r)
  have h2 := (prime_power hp (by decide : 0 < 2)).mpr (.inr ⟨t,le_rfl⟩)
  have h3 := T_cube t
  intro s
  fin_cases s
  · exact ⟨1,k1⟩
  · refine ⟨379,?_⟩
    rw [kind,if_pos hr,Nat.primeFactorsList_prime hq]; rfl
  · refine ⟨79,?_⟩
    rw [kind,if_pos ht,Nat.primeFactorsList_prime hp]; rfl
  · refine ⟨79^2,?_⟩
    rw [kind,if_pos h2,hp.primeFactorsList_pow]; rfl
  · refine ⟨79^3,?_⟩
    rw [kind,if_neg h3]; rfl

end Four

/-! ## Bonus -/

/-! Dirichlet series for the products of two surviving primes that jointly hit.
No ordering or distinctness is assumed. The two factors are automatically
distinct because the successful product requires one prime in R and one in T. -/
namespace Four
open FourSeries
noncomputable section

def R (p : ℕ) : Prop := H p ∧ ¬ J p

def BenefitProduct (n : ℕ) : Prop :=
  ∃ p q : ℕ, p.Prime ∧ q.Prime ∧ Miss p ∧ Miss q ∧ n = p*q ∧ ¬ Miss n

theorem benefit_iff (n : ℕ) :
    BenefitProduct n ↔ ∃ p q, R p ∧ T q ∧ n = p*q := by
  constructor
  · rintro ⟨p,q,hp,hq,mp,mq,rfl,hit⟩
    rcases (pair_hit hp hq mp mq).mp hit with ⟨rp,tq⟩|⟨tp,rq⟩
    · exact ⟨p,q,rp,tq,rfl⟩
    · exact ⟨q,p,rq,tp,Nat.mul_comm p q⟩
  · rintro ⟨p,q,rp,tq,rfl⟩
    have hp := rp.1.1
    have hq := tq.1
    have mp := (prime_miss hp).mpr (.inl rp.1)
    have mq := (prime_miss hq).mpr (.inr tq)
    exact ⟨p,q,hp,hq,mp,mq,rfl,(pair_hit hp hq mp mq).mpr (.inl ⟨rp,tq⟩)⟩

/-- Products are counted once, with no additional diagonal or factor of two. -/
theorem benefit_series (s : ℂ) (hs : 1 < s.re) :
    FourSeries.sum BenefitProduct s = FourSeries.sum R s * FourSeries.sum T s := by
  let f : Fib R × Fib T → Fib BenefitProduct := fun z =>
    ⟨z.1.val*z.2.val, (benefit_iff _).mpr ⟨_,_,z.1.property,z.2.property,rfl⟩⟩
  have bf : Function.Bijective f := by
    constructor
    · rintro ⟨p,q⟩ ⟨r,t⟩ e
      have hm : p.val*q.val = r.val*t.val := congrArg Subtype.val e
      have hp := p.property.1.1
      have hd : p.val ∣ r.val*t.val := hm ▸ Nat.dvd_mul_right _ _
      have hpr : p = r := by
        rcases hp.dvd_mul.mp hd with h|h
        · exact Subtype.ext ((Nat.prime_dvd_prime_iff_eq hp r.property.1.1).mp h)
        · have he := (Nat.prime_dvd_prime_iff_eq hp t.property.1).mp h
          exact (th _ t.property (he ▸ p.property.1)).elim
      subst r
      have hqt : q = t := Subtype.ext (Nat.mul_left_cancel hp.pos hm)
      subst t
      rfl
    · intro n
      obtain ⟨p,q,rp,tq,h⟩ := (benefit_iff n.val).mp n.property
      exact ⟨(⟨p,rp⟩,⟨q,tq⟩),Subtype.ext h.symm⟩
  have reindex : FourSeries.sum BenefitProduct s =
      ∑' z : Fib R × Fib T, weight s (z.1.val*z.2.val) :=
    ((Equiv.ofBijective f bf).tsum_eq (fun n => weight s n.val)).symm
  rw [reindex]
  simp only [weight_mul]
  exact (tsum_mul_tsum_of_summable_norm (f:=fun p : Fib R => weight s p.val)
    (g:=fun q : Fib T => weight s q.val) (converges R hs).norm
    (converges T hs).norm).symm

end
end Four

/-! ## Expressions -/

/-!
Products and exponentials with repeated occurrences of one variable.
Observing the four-gate verdict of every such expression gives seven classes.
-/
namespace Four

private theorem ce_mul {a b c d : ℕ} (hb : 0 < b) (hc : 0 < c)
    (ab : ContextEq a b) (cd : ContextEq c d) : ContextEq (a*c) (b*d) := by
  intro k hk
  rw [← Nat.mul_assoc k b d, ← cd (k*b) (Nat.mul_pos hk hb),
      Nat.mul_comm a c, ← Nat.mul_assoc, ab (k*c) (Nat.mul_pos hk hc)]
  rw [Nat.mul_assoc,Nat.mul_assoc,Nat.mul_comm c b]

private theorem ce_pow {a b : ℕ} (hb : 0 < b) (ab : ContextEq a b) (e : ℕ) :
    ContextEq (a^e) (b^e) := by
  induction e with
  | zero => simp [ContextEq]
  | succ e ih =>
    rw [pow_succ',pow_succ']
    by_cases ha : 0 < a
    · exact ce_mul hb (Nat.pow_pos ha) ab ih
    · have az : a = 0 := by omega
      subst a
      intro k hk
      have nn : ¬ Miss (k*b) := fun h => (by simpa using ((ab k hk).mpr h).1)
      rw [zero_mul, Nat.mul_zero, ← Nat.mul_assoc]
      exact iff_of_false (fun h => h.1 rfl) (fun h => nn (miss_of_divisor (Nat.dvd_mul_right _ _) h))

private theorem p79 : Nat.Prime 79 := by decide +kernel
private theorem p379 : Nat.Prime 379 := by decide +kernel
private theorem t79 : T 79 := ⟨p79,by unfold B; decide,by decide⟩
private theorem r379 : H 379 := ⟨p379,by unfold B; decide,by decide⟩
private theorem missOne : Miss 1 := miss_of_shape (.inl (by simp [FourSeries.Support]))
private theorem hitTwo : ¬ Miss 2 := by
  rw [prime_miss Nat.prime_two]
  exact fun h => (by unfold B; decide : ¬ B 2) (h.elim (fun u => u.2.1) (fun u => u.2.1))

private theorem stableReps (a : ℕ) :
    ∃ r : ℕ, 0 < r ∧ kind a = kind r ∧ kind (r^3) = kind (r^4) := by
  classical
  have dead {x : ℕ} (h : ¬ Miss (x^3)) : kind (x^3) = kind (x^4) := by
    have h4 : ¬ Miss (x^4) := fun m => h (miss_of_divisor (Nat.pow_dvd_pow x (by decide)) m)
    simp [kind,h,h4]
  have range : kind a = 0 ∨ kind a = 1 ∨ kind a = 2 ∨ kind a = 3 ∨ kind a = 4 := by
    exact (by decide : ∀ i : Fin 5, i = 0 ∨ i = 1 ∨ i = 2 ∨ i = 3 ∨ i = 4) (kind a)
  rcases range with h | h | h | h | h
  · exact ⟨1,by decide,h.trans (by simp [kind,missOne,run]),by simp⟩
  · refine ⟨379,by decide,h.trans ?_,?_⟩
    · rw [kind,if_pos ((prime_miss p379).mpr (.inl r379)),Nat.primeFactorsList_prime p379]
      rfl
    · have live (e : ℕ) : Miss (379^e) := miss_of_shape (.inl (H_powers r379 e))
      simp only [kind, if_pos (live _),p379.primeFactorsList_pow]
      rfl
  · refine ⟨79,by decide,h.trans ?_,dead (T_cube t79)⟩
    rw [kind,if_pos ((prime_miss p79).mpr (.inr t79)),Nat.primeFactorsList_prime p79]
    rfl
  · refine ⟨79^2,by decide,h.trans ?_,dead ?_⟩
    · have mm := (prime_power p79 (by decide : 0 < 2)).mpr (.inr ⟨t79,le_rfl⟩)
      rw [kind,if_pos mm,p79.primeFactorsList_pow]
      rfl
    · rw [← pow_mul]
      exact fun m => T_cube t79 (miss_of_divisor (Nat.pow_dvd_pow 79 (by decide)) m)
  · refine ⟨2,by decide,h.trans ?_,dead ?_⟩
    · rw [kind,if_neg hitTwo]
    · exact fun m => hitTwo (miss_of_divisor (dvd_pow_self _ (by decide : 3 ≠ 0)) m)

/-- In every multiplicative context a positive cube and fourth power agree. -/
theorem cube_stable (a : ℕ) : ContextEq (a^3) (a^4) := by
  obtain ⟨r,hr,k,u⟩ := stableReps a
  have h := (exact_kind a r).mpr k
  exact (exact_kind _ _).mpr (((exact_kind _ _).mp (ce_pow hr h 3)).trans
    (u.trans ((exact_kind _ _).mp (ce_pow hr h 4)).symm))

private theorem stable {a : ℕ} (ha : 0 < a) (e : ℕ) (he : 3 ≤ e) :
    kind (a^3) = kind (a^e) := by
  induction e,he using Nat.le_induction with
  | base => rfl
  | succ e h ih =>
    have u : ContextEq (a^3*a) (a^e*a) :=
      ce_mul (Nat.pow_pos ha) ha ((exact_kind _ _).mpr ih) (fun _ _ => Iff.rfl)
    rw [← pow_succ,← pow_succ] at u
    exact ((exact_kind _ _).mp (cube_stable a)).trans ((exact_kind _ _).mp u)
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

private def Agree (a b : ℕ) : Prop := ContextEq a b ∧ min a 3 = min b 3

private theorem small_mul {a b c d : ℕ} (ha : 0 < a) (hb : 0 < b)
    (hc : 0 < c) (hd : 0 < d) (u : min a 3 = min b 3) (v : min c 3 = min d 3) :
    min (a*c) 3 = min (b*d) 3 := by
  have la := Nat.le_mul_of_pos_right a hc
  have lb := Nat.le_mul_of_pos_right b hd
  have lc := Nat.le_mul_of_pos_left c ha
  have ld := Nat.le_mul_of_pos_left d hb
  by_cases x : a = b
  · by_cases y : c = d
    · rw [x,y]
    · omega
  · omega

private theorem small_pow {a b c d : ℕ} (ha : 0 < a) (hb : 0 < b)
    (hc : 0 < c) (hd : 0 < d) (u : min a 3 = min b 3) (v : min c 3 = min d 3) :
    min (a^c) 3 = min (b^d) 3 := by
  by_cases x : a = b
  · subst b
    by_cases y : c = d
    · rw [y]
    by_cases z : a = 1
    · simp [z]
    have h : 3 ≤ a^2 := le_trans (by decide : 3 ≤ 2^2) (Nat.pow_le_pow_left (by omega) 2)
    have h1 := h.trans (Nat.pow_le_pow_right ha (show 2 ≤ c by omega))
    have h2 := h.trans (Nat.pow_le_pow_right ha (show 2 ≤ d by omega))
    omega
  · have h1 : a ≤ a^c := by simpa using Nat.pow_le_pow_right ha (show 1 ≤ c from hc)
    have h2 : b ≤ b^d := by simpa using Nat.pow_le_pow_right hb (show 1 ≤ d from hd)
    omega

private theorem agree_eval {a b : ℕ} (ha : 0 < a) (hb : 0 < b) (u : Agree a b)
    (t : Term) : Agree (t.eval a) (t.eval b) := by
  induction t with
  | var => exact u
  | const v hv => exact ⟨fun _ _ => Iff.rfl,rfl⟩
  | prod l r il ir =>
    exact ⟨ce_mul (l.positive hb) (r.positive ha) il.1 ir.1,
      small_mul (l.positive ha) (l.positive hb) (r.positive ha) (r.positive hb) il.2 ir.2⟩
  | power l r il ir =>
    refine ⟨?_, small_pow (l.positive ha) (l.positive hb) (r.positive ha) (r.positive hb) il.2 ir.2⟩
    simp only [Term.eval]
    have h := ce_pow (l.positive hb) il.1 (r.eval a)
    by_cases eq : r.eval a = r.eval b
    · rwa [← eq]
    have v := ir.2
    exact (exact_kind _ _).mpr (((exact_kind _ _).mp h).trans
      ((stable (l.positive hb) (r.eval a) (by omega)).symm.trans
        (stable (l.positive hb) (r.eval b) (by omega))))

private theorem threshold {e : ℕ} (he : 0 < e) : Miss (79^e) ↔ e ≤ 2 := by
  rw [prime_power p79 he]
  exact ⟨fun h => (h.resolve_left (th _ t79)).2,fun h => .inr ⟨t79,h⟩⟩

private theorem recover_small {a b : ℕ} (ha : 0 < a) (hb : 0 < b)
    (h : Miss a ↔ Miss b) (t : Miss (79^a) ↔ Miss (79^b)) : min a 3 = min b 3 := by
  rw [threshold ha,threshold hb] at t
  have u : a = 1 → b = 2 → False := by
    rintro rfl rfl
    exact hitTwo (h.mp missOne)
  have v : b = 1 → a = 2 → False := by
    rintro rfl rfl
    exact hitTwo (h.mpr missOne)
  by_cases h2 : a ≤ 2
  · have k := t.mp h2
    have aa : a = 1 ∨ a = 2 := by omega
    have bb : b = 1 ∨ b = 2 := by omega
    rcases aa with e|e <;> rcases bb with f|f
    · rw [e,f]
    · exact (u e f).elim
    · exact (v f e).elim
    · rw [e,f]
  · have k := mt t.mpr h2
    omega

/-- The same hit or miss under every nested expression is decidable
from the three multiplication tests and the single tower test 79^x. -/
theorem four_tests {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    ExprEq a b ↔ (FourMiss a ↔ FourMiss b) ∧
      (FourMiss (79*a) ↔ FourMiss (79*b)) ∧ (FourMiss (379*a) ↔ FourMiss (379*b)) ∧
      (FourMiss (79^a) ↔ FourMiss (79^b)) := by
  constructor
  · intro h
    exact ⟨h .var,h (.prod (.const 79 (by decide)) .var),
      h (.prod (.const 379 (by decide)) .var),h (.power (.const 79 (by decide)) .var)⟩
  · simp only [original]
    rintro ⟨m,x,y,z⟩ t
    have g : Agree a b := ⟨(context_test _ _).mpr ⟨m,x,y⟩, recover_small ha hb m z⟩
    rw [original,original]
    exact ((context_test _ _).mp (agree_eval ha hb g t).1).1

/-- Separate 1 and 2 from the five multiplicative classes. -/
noncomputable def seven (n : ℕ) : Fin 7 :=
  if n = 1 then 5 else if n = 2 then 6 else ⟨(kind n).val,by have := (kind n).isLt; omega⟩

private theorem seven_agree {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    seven a = seven b ↔ Agree a b := by
  unfold Agree
  rw [exact_kind]
  have h1 := (kind a).isLt
  have h2 := (kind b).isLt
  change (kind a).val < 5 at h1
  change (kind b).val < 5 at h2
  unfold seven
  split_ifs <;> simp only [Fin.ext_iff] <;> norm_num <;> first | omega | (subst_vars; simp_all)

/-- Seven classes are sufficient, even with nested variable exponents. -/
theorem exact_seven {a b : ℕ} (ha : 0 < a) (hb : 0 < b) :
    ExprEq a b ↔ seven a = seven b := by
  rw [seven_agree ha hb]
  constructor
  · intro e
    have tests := (four_tests ha hb).mp e
    simp only [original] at tests
    obtain ⟨m,x,y,z⟩ := tests
    exact ⟨(context_test _ _).mpr ⟨m,x,y⟩, recover_small ha hb m z⟩
  · intro h t
    rw [original,original]
    exact ((context_test _ _).mp (agree_eval ha hb h t).1).1

/-- Each class has a positive representative, so no two can be merged. -/
theorem all_seven (i : Fin 7) : ∃ n : ℕ, 0 < n ∧ seven n = i := by
  classical
  have large (n : ℕ) (h : 2 < n) :
      seven n = ⟨(kind n).val,by have := (kind n).isLt; omega⟩ := by
    simp [seven,show n ≠ 1 by omega,show n ≠ 2 by omega]
  fin_cases i
  · have p : Nat.Prime 331 := by decide +kernel
    have j : J 331 := ⟨p,by unfold B; decide,by decide⟩
    have m := (prime_miss p).mpr (.inl (jH _ j))
    refine ⟨331,by decide,?_⟩
    rw [large _ (by decide)]
    apply Fin.ext
    simp only [Fin.val_mk]
    rw [kind,if_pos m,Nat.primeFactorsList_prime p]
    rfl
  · refine ⟨379,by decide,?_⟩
    rw [large _ (by decide)]
    apply Fin.ext
    simp only [Fin.val_mk]
    rw [kind,if_pos ((prime_miss p379).mpr (.inl r379)),Nat.primeFactorsList_prime p379]
    rfl
  · refine ⟨79,by decide,?_⟩
    rw [large _ (by decide)]
    apply Fin.ext
    simp only [Fin.val_mk]
    rw [kind,if_pos ((prime_miss p79).mpr (.inr t79)),Nat.primeFactorsList_prime p79]
    rfl
  · refine ⟨79^2,by decide,?_⟩
    have m := (prime_power p79 (by decide : 0 < 2)).mpr (.inr ⟨t79,le_rfl⟩)
    rw [large _ (by decide)]
    apply Fin.ext
    simp only [Fin.val_mk]
    rw [kind,if_pos m,p79.primeFactorsList_pow]
    rfl
  · refine ⟨79^3,by decide,?_⟩
    rw [large _ (by decide)]
    apply Fin.ext
    simp only [Fin.val_mk]
    rw [kind,if_neg (T_cube t79)]
    rfl
  · exact ⟨1,by decide,rfl⟩
  · exact ⟨2,by decide,rfl⟩
end Four

#print axioms Four.hit_iff
#print axioms Four.step
#print axioms Four.invariant
#print axioms Four.classification
#print axioms Four.original
#print axioms Four.four_gate_iff
#print axioms FourSeries.duo_sum
#print axioms FourSeries.euler_hasProd
#print axioms Four.four_gate_prime_zeta
#print axioms Four.pair_hit
#print axioms Four.benefit_gate
#print axioms Four.sharp_gap
#print axioms Four.attained
#print axioms Four.same_type
#print axioms Four.two_probes
#print axioms Four.prime_power
#print axioms Four.mixed_power
#print axioms Four.prime_tower
#print axioms Four.all_powers
#print axioms Four.all_towers
#print axioms Four.context_test
#print axioms Four.exact_kind
#print axioms Four.all_five
#print axioms Four.benefit_series
#print axioms Four.cube_stable
#print axioms Four.four_tests
#print axioms Four.exact_seven
#print axioms Four.all_seven
