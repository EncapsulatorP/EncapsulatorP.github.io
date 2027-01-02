import Std

/-!
# Cross-spectra of completed flights and signed residue sums

Zolton & ChatGPT (Codex) · 2 January 2027
EncapsulatorP · Flight & Field · Lean 4.24.0 · Std only
-/

/-! Cross-spectra and exact finite observations. Lean 4.24.0, Std only. -/

/- Duration.lean -/
/-!
# Exact recovery from a duration correlation and a remaining-time correlation

The duration signal repeats with period L when it appears at a shifted index.
The reference R is the suffix sum, so R(L) is zero and R(0) is total time.
All quantities below are integers. No complex arithmetic is needed.
-/
namespace TimeWave

def sum0 (f : Nat → Int) : Nat → Int
  | 0 => 0
  | n+1 => sum0 f n + f n

/-- This agrees with the circular cross-correlation when n=L. -/
def part (D R : Nat → Int) (n k : Nat) : Int :=
  sum0 (fun i => D (i+k) * R i) n

theorem telescoping (D R : Nat → Int) (n k : Nat)
    (ht : ∀ i < n, R i = D i + R (i+1)) :
    part D D n (k+1) + part D R n k - part D R n (k+1) =
      D k * R 0 - D (n+k) * R n := by
  induction n with
  | zero => simp [part, sum0]
  | succ n ih =>
    have ih' := ih (fun i hi => ht i (by omega))
    have e := ht n (by omega)
    unfold part at *
    rw [sum0, sum0, sum0]
    rw [show n+1+k = n+(k+1) by omega]
    have eq : D (n+(k+1)) * R n =
        D (n+(k+1)) * D n + D (n+(k+1)) * R (n+1) := by
      rw [e, Int.mul_add]
    omega

/-- Circular extension of an input signal. -/
def circ (L : Nat) (d : Nat → Int) (i : Nat) := d (i%L)

def auto (L : Nat) (d : Nat → Int) := part (circ L d) (circ L d) L

def cross (L : Nat) (d R : Nat → Int) := part (circ L d) R L

def Countdown (L : Nat) (d R : Nat → Int) : Prop :=
  R L = 0 ∧ ∀ i < L, R i = d i + R (i+1)

/-- Multiply by total flight time instead of dividing in the integers. -/
theorem recover (L k : Nat) (d R : Nat → Int) (hr : Countdown L d R) (hk : k<L) :
    auto L d (k+1) + cross L d R k - cross L d R (k+1) = d k * R 0 := by
  obtain ⟨last,tick⟩ := hr
  have h : ∀ i < L, R i = circ L d i + R (i+1) := by
    intro i hi
    simpa only [circ, Nat.mod_eq_of_lt hi] using tick i hi
  rw [auto, cross, telescoping (circ L d) R L k h, last, Int.mul_zero, Int.sub_zero]
  simp [circ, Nat.mod_eq_of_lt hk]

/-- Knowing the total time, the two correlations uniquely fix every duration. -/
theorem unique (L : Nat) (d e R S : Nat → Int)
    (hr : Countdown L d R) (hs : Countdown L e S)
    (pos : 0 < R 0) (clock : R 0 = S 0)
    (ha : auto L d = auto L e) (hc : cross L d R = cross L e S) :
    ∀ k < L, d k = e k := by
  intro k hk
  have h := recover L k d R hr hk
  rw [ha, hc, recover L k e S hs hk, ← clock] at h
  exact (Int.eq_of_mul_eq_mul_right (by omega : R 0 ≠ 0) h).symm

#print axioms recover
#print axioms unique
end TimeWave

/- Twins.lean -/

/-!
# Two completed ordinary Collatz flights with identical autocorrelation

Each recorded duration counts one odd update and all following halvings.
The concrete paths below are checked all the way to the first visit to 1.
The parametrized correlation identities concern lists of durations. A
separate realizability argument is needed for other values of t.

Equality of integer autocorrelations gives equality of continuous Fourier
power by expanding the square. This file requires no complex arithmetic.
-/

namespace FlightTwins

def step (n : Nat) := if n % 2 = 0 then n/2 else 3*n+1

def atTick (n : Nat) : Nat → Nat
  | 0 => n
  | t+1 => step (atTick n t)

/-- The two endpoints are odd and every intervening state is even. -/
def Gap (x d y : Nat) : Prop :=
  1 < x ∧ x%2 = 1 ∧ 0 < d ∧ atTick x d = y ∧ y%2 = 1 ∧
  ∀ i ∈ List.range (d-1), atTick x (i+1) % 2 = 0

/-- The list is a complete flight ending at its first visit to 1. -/
def Complete (x : Nat) : List Nat → Prop
  | [] => x = 1
  | d :: ds => Gap x d (atTick x d) ∧ Complete (atTick x d) ds

def FirstAt (n t : Nat) : Prop :=
  atTick n t = 1 ∧ ∀ i ∈ List.range t, atTick n i ≠ 1

def A (t : Nat) := [3, 5, 16+t, 15+2*t, 27+3*t]
def B (t : Nat) := [9+t, 17+2*t, 28+3*t, 3, 9]

def seedA := 9489065740113841
def seedB := 9424199219616853

set_option maxRecDepth 4096
set_option maxHeartbeats 2000000

theorem completed : Complete seedA (A 0) ∧ Complete seedB (B 0) := by
  simp only [A,B,Complete,Gap]
  repeat' first | apply And.intro | decide +kernel

theorem first_hits : FirstAt seedA 66 ∧ FirstAt seedB 66 := by
  unfold FirstAt
  decide +kernel

def corr (d : List Nat) (lag : Nat) : Nat :=
  (List.zipWith (· * ·) d (d.drop lag)).sum

theorem measured :
    ((List.range 5).map (corr (A 0)) = [1244,740,555,180,81]) ∧
    ((List.range 5).map (corr (B 0)) = [1244,740,555,180,81]) := by
  decide +kernel

theorem same_total (t : Nat) :
    (A t).sum = 66+6*t ∧ (B t).sum = 66+6*t := by
  simp only [A,B,List.sum_cons,List.sum_nil]
  omega

theorem all_lags (t lag : Nat) : corr (A t) lag = corr (B t) lag := by
  by_cases h : 5 ≤ lag
  · unfold corr
    rw [List.drop_eq_nil_of_le (show (A t).length ≤ lag from h),
        List.drop_eq_nil_of_le (show (B t).length ≤ lag from h)]
    simp
  · have hl : lag = 0 ∨ lag = 1 ∨ lag = 2 ∨ lag = 3 ∨ lag = 4 := by omega
    rcases hl with rfl|rfl|rfl|rfl|rfl <;>
      simp [corr,A,B,List.drop_succ_cons] <;> grind

theorem peaks (t : Nat) :
    (A t).max? = some (27+3*t) ∧ (B t).max? = some (28+3*t) := by
  simp only [List.max?_eq_some_iff, A, B, List.mem_cons, List.not_mem_nil]
  grind

/-- Even arbitrary permutations are ruled out, including shifts and reversal. -/
theorem not_permutation (t : Nat) : ¬ (A t).Perm (B t) := by
  intro p
  have b := (List.max?_eq_some_iff.mp (peaks t).2).1
  have a := (List.max?_eq_some_iff.mp (peaks t).1).2 _ (p.mem_iff.mpr b)
  omega

/-- The zero-lag third-order correlation. -/
def third (d : List Nat) := (d.map fun n => n*n*n).sum

theorem third_gap (t : Nat) :
    third (B t) = third (A t) + 30*t*t + 354*t + 1044 := by
  simp [third,A,B]
  grind

theorem third_separates (t : Nat) : third (A t) < third (B t) := by
  rw [third_gap]
  omega

#print axioms completed
#print axioms first_hits
#print axioms measured
#print axioms same_total
#print axioms all_lags
#print axioms peaks
#print axioms not_permutation
#print axioms third_gap
#print axioms third_separates
end FlightTwins

/- Lifting.lean -/

/-!
# Lifting completed odd Collatz duration lists

Use the ordinary update n ↦ 3n+1 on odd n and n ↦ n/2 on even n.
Each duration includes the odd update and at least one halving. Each
predecessor before the terminal 1 is odd and strictly greater than 1.
The integer equation 3x+1 = 2^(d−1)y fixes exactly d−1 halvings since
the successor y is also odd.

Any valid list of length at most five remains valid after adding arbitrary
nonnegative multiples of 162 to the individual durations. The key is
2^162 = 1 modulo 3^5. A backward step consumes one power of three.
-/
namespace GapLifts

inductive Valid : Nat → List Nat → Prop
  | one : Valid 1 []
  | cons {x y d : Nat} {ds : List Nat} :
      1 < x → x % 2 = 1 → 2 ≤ d → 3*x+1 = 2^(d-1)*y →
      Valid y ds → Valid x (d::ds)

theorem valid_odd {x : Nat} {ds : List Nat} (v : Valid x ds) : x % 2 = 1 := by
  cases v with
  | one => rfl
  | cons _ odd _ _ _ => exact odd

def Extend : List Nat → List Nat → Prop
  | [], [] => True
  | d::ds, e::es => (∃ k : Nat, e = d+162*k) ∧ Extend ds es
  | _, _ => False

theorem period : 2^162 % 3^5 = 1 := by decide +kernel

theorem pow_period (k : Nat) : 2^(162*k) % 3^5 = 1 := by
  rw [Nat.pow_mul, Nat.pow_mod,period, Nat.one_pow]

private theorem smaller {p q x y : Nat} (dvd : p ∣ q) (h : x%q = y%q) :
    x%p = y%p := by
  simpa only [Nat.mod_mod_of_dvd _ dvd] using congrArg (fun t => t%p) h

theorem scale_mod (d k h : Nat) (hd : 2 ≤ d) (hh : h+1 ≤ 5) :
    2^(d+162*k-1) % 3^(h+1) = 2^(d-1) % 3^(h+1) := by
  have per : 2^(162*k) % 3^(h+1) = 1 % 3^(h+1) :=
    smaller (Nat.pow_dvd_pow 3 hh) (show 2^(162*k) % 3^5 = 1 % 3^5 by rw [pow_period])
  rw [show d+162*k-1 = d-1+162*k by omega, Nat.pow_add, Nat.mul_mod, per,
      ← Nat.mul_mod, Nat.mul_one]

theorem predecessor {x y z d h : Nat} (k : Nat) (hh : h+1 ≤ 5)
    (hx : 1 < x) (hd : 2 ≤ d) (eq : 3*x+1 = 2^(d-1)*y)
    (larger : y ≤ z) (modulo : z % 3^(h+1) = y % 3^(h+1)) :
    ∃ u : Nat, x ≤ u ∧ 1 < u ∧ u % 2 = 1 ∧
      3*u + 1 = 2^(d+162*k-1)*z ∧ u % 3^h = x % 3^h := by
  let T := 2^(d+162*k-1)*z
  have high : T % 3^(h+1) = (3*x+1) % 3^(h+1) := by
    unfold T
    rw [eq, Nat.mul_mod, scale_mod d k h hd hh, modulo, ← Nat.mul_mod]
  have low : T % 3 = (3*x+1) % 3 :=
    smaller (Nat.pow_dvd_pow 3 (show 1 ≤ h+1 by omega)) high
  have large : 3*x+1 ≤ T := by
    rw [eq]
    exact Nat.mul_le_mul (Nat.pow_le_pow_right (by decide) (by omega)) larger
  let u := T / 3
  have eq' : 3*u+1 = T := by unfold u; omega
  have even : T%2 = 0 := by
    unfold T
    rw [show d+162*k-1 = (d+162*k-2)+1 by omega, Nat.pow_succ', Nat.mul_assoc]
    omega
  refine ⟨u,by omega,by omega,by omega,eq',?_⟩
  have e : (3*u) % 3^(h+1) = (3*x) % 3^(h+1) := by
    rw [← eq'] at high
    obtain ⟨i,j,g⟩ := Nat.mod_eq_mod_iff.mp high
    exact Nat.mod_eq_mod_iff.mpr ⟨i,j,by omega⟩
  rw [Nat.pow_succ', Nat.mul_mod_mul_left, Nat.mul_mod_mul_left] at e
  exact Nat.mul_left_cancel (by decide : 0 < 3) e

/-- The proof is uniform in the list, the initial seed and the added multiples. -/
theorem lift_short {x : Nat} {ds es : List Nat} (v : Valid x ds)
    (short : ds.length ≤ 5) (ext : Extend ds es) :
    ∃ u : Nat, x ≤ u ∧ u % 3^(5-ds.length) = x % 3^(5-ds.length) ∧ Valid u es := by
  induction v generalizing es with
  | one =>
    cases es with
    | nil => exact ⟨1, Nat.le_refl _, rfl, Valid.one⟩
    | cons => exact False.elim ext
  | @cons x y d ds hx odd hd eq tail ih =>
    cases es with
    | nil => exact False.elim ext
    | cons e es =>
      rw [List.length_cons] at short ⊢
      rw [Extend] at ext
      obtain ⟨⟨k,rfl⟩,rest⟩ := ext
      obtain ⟨z,larger,modulo,vz⟩ := ih (by omega) rest
      rw [show 5-ds.length = 5-(ds.length+1)+1 by omega] at modulo
      obtain ⟨u,le,gt,parity,link,precision⟩ := predecessor k (by omega) hx hd eq larger modulo
      exact ⟨u,le,precision,Valid.cons gt parity (by omega) link vz⟩

def A (t : Nat) := [3,5,16+t,15+2*t,27+3*t]
def B (t : Nat) := [9+t,17+2*t,28+3*t,3,9]

def seedA := 9489065740113841
def seedB := 9424199219616853

theorem base_A : Valid seedA (A 0) := by
  refine Valid.cons (y:=7116799305085381) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=1334399869703509) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=122167956821) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=22369621) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=1) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  exact Valid.one

theorem base_B : Valid seedB (B 0) := by
  refine Valid.cons (y:=110439834604885) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=5055534421) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=113) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=85) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  refine Valid.cons (y:=1) (by decide +kernel) (by decide +kernel) (by decide +kernel) (by decide +kernel) ?_
  exact Valid.one

theorem extension_A (k : Nat) : Extend (A 0) (A (162*k)) := by
  simp only [A,Extend]
  exact ⟨⟨0,by omega⟩,⟨0,by omega⟩,⟨k,by omega⟩,⟨2*k,by omega⟩,⟨3*k,by omega⟩,trivial⟩

theorem extension_B (k : Nat) : Extend (B 0) (B (162*k)) := by
  simp only [B,Extend]
  exact ⟨⟨k,by omega⟩,⟨2*k,by omega⟩,⟨3*k,by omega⟩,⟨0,by omega⟩,⟨0,by omega⟩,trivial⟩

theorem realized (k : Nat) :
    ∃ x y : Nat, seedA ≤ x ∧ seedB ≤ y ∧ Valid x (A (162*k)) ∧ Valid y (B (162*k)) := by
  obtain ⟨x,hx,_,va⟩ := lift_short base_A (by decide) (extension_A k)
  obtain ⟨y,hy,_,vb⟩ := lift_short base_B (by decide) (extension_B k)
  exact ⟨x,y,hx,hy,va,vb⟩

#print axioms period
#print axioms predecessor
#print axioms lift_short
#print axioms base_A
#print axioms base_B
#print axioms realized
end GapLifts

/- OddGap.lean -/
namespace FlightTwins

/-- From one odd update onwards, exactly k halvings are forced. -/
theorem inside {x y k : Nat} (hx : x%2 = 1) (e : 3*x+1 = 2^k*y)
    (i : Nat) (hi : i ≤ k) : atTick x (i+1) = 2^(k-i)*y := by
  induction i with
  | zero =>
    change step x = _
    rw [step, if_neg (by omega), e, Nat.sub_zero]
  | succ i ih =>
    rw [atTick, ih (by omega), show k-i = k-(i+1)+1 by omega, Nat.pow_succ',
        Nat.mul_assoc,step,if_pos (by omega)]
    omega

theorem gap_from_equation {x y k : Nat} (hx : x%2 = 1) (gx : 1 < x)
    (hy : y%2 = 1) (e : 3*x+1 = 2^k*y) : Gap x (k+1) y := by
  refine ⟨gx,hx,by omega,?_,hy,?_⟩
  · rw [inside hx e k (Nat.le_refl _),Nat.sub_self,Nat.pow_zero,Nat.one_mul]
  · intro i hi
    have lt := List.mem_range.mp hi
    rw [inside hx e i (by omega),show k-i = k-(i+1)+1 by omega,Nat.pow_succ',
        Nat.mul_assoc]
    omega

theorem complete_from_gap {x y d : Nat} {ds : List Nat} (g : Gap x d y)
    (tail : Complete y ds) : Complete x (d :: ds) := by
  rw [Complete,g.2.2.2.1]
  exact ⟨g, tail⟩

#print axioms gap_from_equation
#print axioms complete_from_gap
end FlightTwins

/- TwinBridge.lean -/

/-!
# Infinitely many genuine twin flights

Convert the arithmetic backward construction into the ordinary Collatz
step predicate. For each k the two starting states are distinct, reach 1
for the first time at 66+972k, have identical autocorrelations at every
lag, and have different third moments. Distinct parameters also give
distinct seeds since the first hitting times are strictly increasing.
-/
namespace FlightTwins

theorem from_valid {x : Nat} {ds : List Nat} (v : GapLifts.Valid x ds) :
    Complete x ds := by
  induction v with
  | one => rfl
  | @cons x y d ds gt odd hd eq tail ih =>
    have g := gap_from_equation odd gt (GapLifts.valid_odd tail) eq
    rw [show d-1+1 = d by omega] at g
    exact complete_from_gap g ih

theorem tick_add (x d i : Nat) : atTick x (d+i) = atTick (atTick x d) i := by
  induction i with
  | zero => rfl
  | succ i ih => rw [← Nat.add_assoc, atTick, ih, atTick]

theorem complete_first {x : Nat} {ds : List Nat} (h : Complete x ds) :
    FirstAt x ds.sum := by
  induction ds generalizing x with
  | nil =>
    rw [Complete] at h
    subst x
    exact ⟨rfl,by simp⟩
  | cons d ds ih =>
    rw [Complete] at h
    obtain ⟨g,tail⟩ := h
    obtain ⟨last,early⟩ := ih tail
    rw [List.sum_cons]
    constructor
    · rw [tick_add,last]
    · intro i hi
      have lt := List.mem_range.mp hi
      by_cases before : i < d
      · cases i with
        | zero =>
          change x ≠ 1
          have := g.1
          omega
        | succ j =>
          have even := g.2.2.2.2.2 j (List.mem_range.mpr (by omega))
          omega
      · rw [show i = d+(i-d) by omega,tick_add]
        exact early _ (List.mem_range.mpr (by omega))

theorem first_unique {x i j : Nat} (p : FirstAt x i) (q : FirstAt x j) : i = j := by
  by_cases a : i < j
  · exact False.elim (q.2 i (List.mem_range.mpr a) p.1)
  by_cases b : j < i
  · exact False.elim (p.2 j (List.mem_range.mpr b) q.1)
  omega

theorem disjoint {x t : Nat} (p : Complete x (A t)) (q : Complete x (B t)) :
    False := by
  rw [A,Complete] at p
  rw [B,Complete] at q
  have odd := p.1.2.2.2.2.1
  have even := q.1.2.2.2.2.2 2 (List.mem_range.mpr (by omega))
  change atTick x 3 % 2 = 0 at even
  omega

theorem infinite_twins (k : Nat) :
    ∃ x y : Nat, x ≠ y ∧ x%2 = 1 ∧ y%2 = 1 ∧
    Complete x (A (162*k)) ∧ Complete y (B (162*k)) ∧
    FirstAt x (66+972*k) ∧ FirstAt y (66+972*k) ∧
    (∀ lag, corr (A (162*k)) lag = corr (B (162*k)) lag) ∧
    ¬ (A (162*k)).Perm (B (162*k)) ∧
    third (A (162*k)) < third (B (162*k)) := by
  obtain ⟨x,y,_,_,va,vb⟩ := GapLifts.realized k
  have pa : Complete x (A (162*k)) := from_valid va
  have pb : Complete y (B (162*k)) := from_valid vb
  have neq : x ≠ y := by
    intro eq
    subst y
    exact disjoint pa pb
  have ha := complete_first pa
  have hb := complete_first pb
  rw [(same_total _).1,show 66+6*(162*k) = 66+972*k by omega] at ha
  rw [(same_total _).2,show 66+6*(162*k) = 66+972*k by omega] at hb
  exact ⟨x,y,neq,GapLifts.valid_odd va,GapLifts.valid_odd vb,pa,pb,ha,hb,
         all_lags _,not_permutation _,third_separates _⟩

/-- Any seed from a different parameter has a different first hitting time. -/
theorem distinct_parameters {x y k l : Nat} (a : FirstAt x (66+972*k))
    (b : FirstAt y (66+972*l)) (ne : k ≠ l) : x ≠ y := by
  intro eq
  subst y
  have := first_unique a b
  omega

#print axioms from_valid
#print axioms complete_first
#print axioms infinite_twins
#print axioms distinct_parameters
end FlightTwins

/- Composition.lean -/

/-!
# What survives composing odd-update pulses?

A word stores each prescribed halving count h as h-1. The last event is
a threshold. At modulus q = 2^M, a word is physically admissible when the
sum of prescribed counts is less than M. Then the terminal threshold is M
minus that sum. For a unit slope a, let c be its inverse modulo q, and let
r be the first-pulse location with a*r+b = 0 modulo q. A pulse obtained by
prepending h halvings to a tail at y has location x with a*x+b = 2^h*y.
This is exactly the recurrence encoded by location below.

The theorems are modular equalities, including for formal words longer
than this bit budget. No assertion about the eventual orbit is required.
-/
namespace PulseWords

def Same (q x y : Nat) := x % q = y % q

namespace Same

variable {m q x y z u v : Nat}

theorem refl (q x : Nat) : Same q x x := Eq.refl _
theorem symm (h : Same q x y) : Same q y x := Eq.symm h
theorem trans (h : Same q x y) (k : Same q y z) : Same q x z := Eq.trans h k

theorem narrow (h : Same q x y) (d : m ∣ q) : Same m x y := by
  unfold Same at *
  simpa only [Nat.mod_mod_of_dvd _ d] using congrArg (fun t => t % m) h

theorem mul (h : Same q x y) (k : Same q u v) : Same q (x*u) (y*v) := by
  unfold Same at *
  rw [Nat.mul_mod, h, k, ← Nat.mul_mod]

theorem add (h : Same q x y) (k : Same q u v) : Same q (x+u) (y+v) := by
  unfold Same at *
  rw [Nat.add_mod, h, k, ← Nat.add_mod]

theorem cancel (h : Same q (x+u) (y+v)) (k : Same q u v) : Same q x y := by
  obtain ⟨i,j,e⟩ := Nat.mod_eq_mod_iff.mp h
  obtain ⟨a,b,f⟩ := Nat.mod_eq_mod_iff.mp k
  apply Nat.mod_eq_mod_iff.mpr
  exact ⟨i+b,j+a,by rw [Nat.add_mul,Nat.add_mul]; omega⟩

theorem scale_iff (n : Nat) (hn : 0 < n) :
    Same (n*q) (n*x) (n*y) ↔ Same q x y := by
  unfold Same
  rw [Nat.mul_mod_mul_left, Nat.mul_mod_mul_left]
  exact ⟨Nat.mul_left_cancel hn, congrArg (fun t => n*t)⟩

theorem odd_cancel (n t : Nat)
    (h : Same (2^n) ((1+2*t)*x) ((1+2*t)*y)) : Same (2^n) x y := by
  induction n with
  | zero => simp [Same, Nat.mod_one]
  | succ n ih =>
    have low := ih (h.narrow (Nat.pow_dvd_pow 2 (Nat.le_succ n)))
    have high := (scale_iff 2 (by decide)).2 ((refl _ t).mul low)
    rw [Nat.pow_succ', Nat.add_mul, Nat.add_mul 1, Nat.one_mul, Nat.one_mul,
        Nat.mul_assoc, Nat.mul_assoc 2] at h
    rw [Nat.pow_succ']
    exact h.cancel high

theorem unit_cancel (inv : Same q (u*z) 1) (h : Same q (z*x) (z*y)) :
    Same q x y := by
  have id' (a : Nat) : Same q (u*(z*a)) a := by
    simpa only [Nat.mul_assoc, Nat.one_mul] using inv.mul (refl _ a)
  exact (id' x).symm.trans (((refl _ u).mul h).trans (id' y))

end Same

/-- r = −b/a is the common scale. It is separated from every tail. -/
def F (c : Nat) : List Nat → Nat
  | [] => 1
  | k :: w => 1 + 2^(k+1) * (c * F c w)

def location (r c : Nat) (w : List Nat) := r * F c w

variable {q m c d a b r s : Nat}

theorem F_odd (c : Nat) (w : List Nat) : ∃ t : Nat, F c w = 1+2*t := by
  cases w with
  | nil => exact ⟨0,rfl⟩
  | cons k w =>
    refine ⟨2^k*(c*F c w), ?_⟩
    rw [F, Nat.pow_succ', Nat.mul_assoc]

/-- Verify the pulse recurrence under an arbitrary choice of preceding skips. -/
theorem prepend (hc : Same q (a*c) 1) (hr : Same q (a*r+b) 0)
    (k : Nat) (w : List Nat) :
    Same q (a*location r c (k::w)+b) (2^(k+1)*location r c w) := by
  have id' := hr.add (hc.mul (Same.refl q (2^(k+1)*location r c w)))
  rw [Nat.one_mul,Nat.zero_add] at id'
  unfold location at *
  rw [F, show a*(r*(1+2^(k+1)*(c*F c w)))+b =
          a*r+b+(a*c)*(2^(k+1)*(r*F c w)) by grind]
  exact id'

/-- A single common residue in c suffices for all finite words. -/
theorem F_lift (h : Same m c d) (w : List Nat) : Same (2*m) (F c w) (F d w) := by
  induction w with
  | nil => exact Same.refl _ _
  | cons k w ih =>
    have inner := h.mul (ih.narrow (Nat.dvd_mul_left m 2))
    have outer := (Same.scale_iff 2 (by decide)).2 ((Same.refl m (2^k)).mul inner)
    rw [F,F,Nat.pow_succ',Nat.mul_assoc 2,Nat.mul_assoc 2]
    exact (Same.refl _ 1).add outer

theorem all_relative_iff :
    (∀ w, Same (2*m) (F c w) (F d w)) ↔ Same m c d := by
  refine ⟨fun h => ?_, fun h => F_lift h⟩
  have first : Same (2*m) (2*c + 1) (2*d + 1) := by
    simpa only [F,Nat.pow_one,Nat.mul_one,Nat.add_comm 1] using h [0]
  exact (Same.scale_iff 2 (by decide)).1 (first.cancel (Same.refl _ _))

/-- The empty word and one halving completely determine the entire
anchored family when the starting locations are units. -/
theorem all_locations_iff {ir : Nat} (inv : Same (2*m) (ir*r) 1) :
    (∀ w, Same (2*m) (location r c w) (location s d w)) ↔
    Same (2*m) r s ∧ Same m c d := by
  constructor
  · intro h
    have rs : Same (2*m) r s := by simpa [location,F] using h []
    refine ⟨rs, all_relative_iff.mp (fun w => ?_)⟩
    exact Same.unit_cancel inv ((h w).trans (rs.symm.mul (Same.refl _ _)))
  · rintro ⟨rs,cd⟩ w
    exact rs.mul (F_lift cd w)

/-- Equality of ratios without division. Cross-multiply each pair. -/
def Rel (q r c s d : Nat) (u v : List Nat) : Prop :=
  Same q (location r c u * location s d v)
         (location s d u * location r c v)

/-- With no absolute reference, every pairwise comparison loses the common
multiplicative scale. This includes any change in the intercept b at fixed a. -/
theorem all_ratios_iff {ir is' : Nat}
    (hr : Same (2*m) (ir*r) 1) (hs : Same (2*m) (is'*s) 1) :
    (∀ u v, Rel (2*m) r c s d u v) ↔ Same m c d := by
  constructor
  · intro h
    apply all_relative_iff.mp
    intro w
    have hw := h w []
    simp only [Rel,location,F,Nat.mul_one] at hw
    rw [show r*F c w*s = r*(s*F c w) by ac_rfl,
        show s*F d w*r = r*(s*F d w) by ac_rfl] at hw
    exact Same.unit_cancel hs (Same.unit_cancel hr hw)
  · intro cd u v
    unfold Rel location
    rw [show r*F c u*(s*F d v) = (r*s)*(F c u*F d v) by ac_rfl,
        show s*F d u*(r*F c v) = (r*s)*(F d u*F c v) by ac_rfl]
    exact (Same.refl _ _).mul ((F_lift cd u).mul (F_lift cd.symm v))

end PulseWords

namespace PulseWords

variable {q m c d a b r s : Nat}

/-- Congruence modulo 2^n of the expression c*F is exactly congruence of c.
The crucial extra bit of precision for F comes from the next halving. -/
theorem inner_iff (n : Nat) (w : List Nat) :
    Same (2^n) (c*F c w) (d*F d w) ↔ Same (2^n) c d := by
  refine ⟨?_,fun h => h.mul ((F_lift h w).narrow (Nat.dvd_mul_left _ _))⟩
  induction n with
  | zero => intro; simp [Same, Nat.mod_one]
  | succ n ih =>
    intro H
    have low := ih (H.narrow (Nat.pow_dvd_pow 2 (Nat.le_succ n)))
    have extra : Same (2^(n+1)) (F c w) (F d w) := by
      rw [Nat.pow_succ']
      exact F_lift low w
    have z := H.trans ((Same.refl _ d).mul extra.symm)
    obtain ⟨u,hu⟩ := F_odd c w
    rw [Nat.mul_comm c, Nat.mul_comm d, hu] at z
    exact Same.odd_cancel (n+1) u z

/-- First skip h=k+1. If the modulus is 2^(h+n), the normalized pulse
determines the inverse slope modulo exactly 2^n, regardless of its tail. -/
theorem exact_skip (n k : Nat) (w : List Nat) :
    Same (2^(k+1+n)) (F c (k::w)) (F d (k::w)) ↔ Same (2^n) c d := by
  rw [F,F,Nat.pow_add,Nat.add_comm 1,Nat.add_comm 1]
  have scale := Same.scale_iff (x:=c*F c w) (y:=d*F d w) (q:=2^n)
    (2^(k+1)) (Nat.two_pow_pos _)
  exact ⟨fun h => (inner_iff n w).mp (scale.mp (h.cancel (Same.refl _ 1))),
         fun h => (scale.mpr ((inner_iff n w).mpr h)).add (Same.refl _ 1)⟩

/-- A longer first skip contributes extra matching bits. -/
theorem at_least (n k l : Nat) (hkl : k ≤ l) (w : List Nat)
    (h : Same (2^n) c d) :
    Same (2^(k+1+n)) (F c (l::w)) (F d (l::w)) :=
  ((exact_skip n l w).2 h).narrow (Nat.pow_dvd_pow 2 (by omega))

/-- For two different first skips, their ratio has the precision of
the shorter one. The rest of both words is arbitrary. -/
theorem unequal_skips (n k l : Nat) (hkl : k < l) (u v : List Nat) :
    Same (2^(k+1+n)) (F c (k::u)*F d (l::v)) (F d (k::u)*F c (l::v)) ↔
    Same (2^n) c d := by
  refine ⟨?_,fun cd => ((exact_skip n k u).2 cd).mul
    (at_least n k l (by omega) v cd.symm)⟩
  induction n with
  | zero => intro; simp [Same, Nat.mod_one]
  | succ n ih =>
    intro H
    have low := ih (H.narrow (Nat.pow_dvd_pow 2 (by omega)))
    have extra : Same (2^(k+1+(n+1))) (F c (l::v)) (F d (l::v)) := by
      rw [show k+1+(n+1) = k+1+1+n by omega]
      exact at_least n (k+1) l hkl v low
    have same := H.trans ((Same.refl _ (F d (k::u))).mul extra)
    obtain ⟨t,ht⟩ := F_odd d (l::v)
    rw [Nat.mul_comm (F c (k::u)), Nat.mul_comm (F d (k::u)),ht] at same
    exact (exact_skip (n+1) k u).mp (Same.odd_cancel _ t same)

#print axioms prepend
#print axioms F_lift
#print axioms all_relative_iff
#print axioms all_locations_iff
#print axioms all_ratios_iff
#print axioms exact_skip
#print axioms unequal_skips
end PulseWords

namespace PulseWords
/-!
Equal first skips can behave differently. Compare two successive normalized
pulses with one and two initial single halvings respectively. The quotient
has numerator a(a+2)+4 and denominator a(a+2). It therefore depends on the
slope only through (a+1)^2 at a coarser resolution.
-/

def den (a : Nat) := a*(a+2)
def num (a : Nat) := den a + 4

variable {a b c d m q : Nat}

theorem single_coords (hc : Same q (a*c) 1) :
    Same q (a*a*F c [0]) (den a) ∧ Same q (a*a*F c [0,0]) (num a) := by
  have lin := (Same.refl _ (a*a)).add ((Same.refl _ (2*a)).mul hc)
  have quad := lin.add ((Same.refl _ 4).mul (hc.mul hc))
  rw [show a*a + 2*a*(a*c) = a*a*F c [0] by simp only [F]; grind,
      show a*a + 2*a*1 = den a by unfold den; grind] at lin
  rw [show a*a + 2*a*(a*c) + 4*(a*c*(a*c)) = a*a*F c [0,0] by simp only [F]; grind,
      show a*a + 2*a*1 + 4*(1*1) = num a by unfold num den; grind] at quad
  exact ⟨lin,quad⟩

theorem scaled_cross_iff {p i x y x' y' : Nat}
    (unit : Same q (i*p) 1) (hx : Same q (p*x) x') (hy : Same q (p*y) y') :
    Same q x y ↔ Same q x' y' :=
  ⟨fun h => hx.symm.trans (((Same.refl _ p).mul h).trans hy),
    fun h => Same.unit_cancel unit (hx.trans (h.trans hy.symm))⟩

theorem square_loss (ha : Same (4*m) (a*c) 1) (hb : Same (4*m) (b*d) 1) :
    Same (4*m) (F c [0,0]*F d [0]) (F d [0,0]*F c [0]) ↔
    Same m ((a+1)^2) ((b+1)^2) := by
  have ia := single_coords ha
  have ib := single_coords hb
  have left := ia.2.mul ib.1
  have right := ib.2.mul ia.1
  have inv := (ha.mul ha).mul (hb.mul hb)
  rw [show a*a*F c [0,0]*(b*b*F d [0]) = a*a*(b*b)*(F c [0,0]*F d [0]) by ac_rfl] at left
  rw [show b*b*F d [0,0]*(a*a*F c [0]) = a*a*(b*b)*(F d [0,0]*F c [0]) by ac_rfl] at right
  rw [show a*c*(a*c)*(b*d*(b*d)) = c*c*(d*d)*(a*a*(b*b)) by ac_rfl] at inv
  rw [scaled_cross_iff inv left right]
  rw [show num a*den b = 4*den b + den a*den b by unfold num; grind,
      show num b*den a = 4*den a + den a*den b by unfold num; grind,
      show (a+1)^2 = den a + 1 by unfold den; grind,
      show (b+1)^2 = den b + 1 by unfold den; grind]
  have scale := Same.scale_iff (x:=den b) (y:=den a) (q:=m) 4 (by decide)
  exact ⟨fun h => (scale.mp (h.cancel (Same.refl _ _))).symm.add (Same.refl _ _),
    fun h => (scale.mpr (h.cancel (Same.refl _ _)).symm).add (Same.refl _ _)⟩

theorem blind16 (k : Nat) : Same 16 (num (2*k+1)) (13 * den (2*k+1)) := by
  unfold Same num den
  apply Nat.mod_eq_mod_iff.mpr
  exact ⟨2+6*k+3*k*k,0,by grind⟩

#print axioms single_coords
#print axioms square_loss
#print axioms blind16
end PulseWords

/- Anchor.lean -/

/-!
# A constructive integer decoder for an odd-total reference

Let the data be a finite list of odd positive indices with signed integer
weights. They can be the odd indices <= X with Möbius weights, or the odd
residues with their signed class sums. At resolution q = 2^m, a multiplier u
moves each contribution from x to u*x mod q. Its resulting histogram H_u
has first moment congruent to u times the original first moment. When the
total weight is odd, the original first moment is odd and invertible mod q.

The proof works with all multipliers, even nonunits. It is about the
histograms themselves. The conversion of Fourier products into those
histograms is a separate application of finite character orthogonality.
-/
namespace OddAnchor

/-- Histogram, allowing repeated input indices and negative weights. -/
def hist (q u : Nat) (f : Nat → Int) : List Nat → Nat → Int
  | [], _ => 0
  | x :: xs, i => (if (u*x)%q = i then f x else 0) + hist q u f xs i

def total (f : Nat → Int) (xs : List Nat) : Int := (xs.map f).sum

def raw (f : Nat → Int) (xs : List Nat) : Int :=
  (xs.map (fun x : Nat => (x : Int)*f x)).sum

/-- First moment over integer bins 0,...,q−1. -/
def moment : Nat → (Nat → Int) → Int
  | 0, _ => 0
  | q+1, H => moment q H + (q : Int)*H q

theorem moment_zero (q : Nat) : moment q (fun _ => 0) = 0 := by
  induction q with
  | zero => rfl
  | succ q ih => simp [moment,ih]

theorem moment_add (q : Nat) (H G : Nat → Int) :
    moment q (fun i => H i + G i) = moment q H + moment q G := by
  induction q with
  | zero => rfl
  | succ q ih =>
    rw [moment, moment, moment, ih, Int.mul_add]
    omega

theorem moment_atom (q x : Nat) (w : Int) :
    moment q (fun i => if x = i then w else 0) =
      if x < q then (x : Int)*w else 0 := by
  induction q with
  | zero => simp [moment]
  | succ q ih =>
    rw [moment, ih]
    by_cases h : x = q
    · subst x; simp
    · rw [if_neg h, Int.mul_zero, Int.add_zero]
      by_cases l : x < q
      · rw [if_pos l, if_pos (by omega)]
      · rw [if_neg l, if_neg (by omega)]

/-- Summing before or after moving the indices gives the same
first moment modulo q. -/
theorem moment_shift (q u : Nat) (hq : 0 < q) (f : Nat → Int) (xs : List Nat) :
    moment q (hist q u f xs) % (q : Int) = ((u : Int)*raw f xs) % (q : Int) := by
  induction xs with
  | nil =>
    have h : hist q u f [] = fun _ => 0 := by rfl
    rw [h, moment_zero]
    simp [raw]
  | cons x xs ih =>
    change moment q (fun i => (if (u*x)%q = i then f x else 0) +
      hist q u f xs i) % (q : Int) = _
    rw [moment_add q (fun i => if (u*x)%q = i then f x else 0),
      moment_atom, if_pos (Nat.mod_lt _ hq)]
    have e : raw f (x::xs) = (x : Int)*f x + raw f xs := rfl
    rw [e, Int.mul_add, ← Int.mul_assoc, Int.natCast_emod, Int.natCast_mul]
    rw [Int.add_emod, ih, Int.mul_emod, Int.emod_emod,
      ← Int.mul_emod, ← Int.add_emod]

theorem raw_parity (f : Nat → Int) (xs : List Nat)
    (hodd : ∀ x ∈ xs, x % 2 = 1) :
    raw f xs % 2 = total f xs % 2 := by
  induction xs with
  | nil => rfl
  | cons x xs ih =>
    have e : (x : Int)%2 = 1 := by have := hodd x (by simp); omega
    have t := ih (fun y hy => hodd y (List.mem_cons_of_mem x hy))
    change ((x : Int)*f x + raw f xs)%2 = (f x + total f xs)%2
    rw [Int.add_emod, t, Int.mul_emod, e, Int.one_mul, Int.emod_emod,
      ← Int.add_emod]

/-- Starting with inverse 1 modulo 2, each update squares the error. -/
def inverse (a : Int) : Nat → Int
  | 0 => 1
  | k+1 => let v := inverse a k; v*(2 - a*v)

theorem inverse_error (a : Int) (odd : a%2 = 1) (k : Nat) :
    (2 : Int)^(k+1) ∣ 1 - inverse a k*a := by
  induction k with
  | zero =>
    simp only [inverse, Int.one_mul, show (2 : Int)^1 = 2 by rfl]
    exact Int.dvd_of_emod_eq_zero (by omega)
  | succ k ih =>
    obtain ⟨b,hb⟩ := ih
    refine ⟨(2 : Int)^k * b*b, ?_⟩
    have e : 1 - inverse a (k+1)*a =
        (1 - inverse a k*a)*(1 - inverse a k*a) := by
      rw [inverse]
      grind
    rw [e,hb,Int.pow_succ 2 (k+1),Int.pow_succ 2 k]
    ac_rfl

theorem inverse_spec (a : Int) (odd : a%2 = 1) (k : Nat) :
    (inverse a k * a) % (↑((2 : Nat)^(k+1)) : Int) =
      1 % (↑((2 : Nat)^(k+1)) : Int) := by
  symm
  apply Int.emod_eq_emod_iff_emod_sub_eq_zero.mpr
  rw [Int.natCast_pow]
  exact Int.emod_eq_zero_of_dvd (inverse_error a odd k)

/-- The inverse is needed only modulo the resolution. -/
def decode (k : Nat) (f : Nat → Int) (xs : List Nat) (H : Nat → Int) : Int :=
  let q := (2 : Nat)^(k+1)
  (inverse (raw f xs) k * moment q H) % (q : Int)

theorem recover (k u : Nat) (f : Nat → Int) (xs : List Nat)
    (hodd : ∀ x ∈ xs, x%2 = 1) (hmass : total f xs % 2 = 1) :
    decode k f xs (hist (2^(k+1)) u f xs) = (↑(u % 2^(k+1)) : Int) := by
  let q := (2 : Nat)^(k+1)
  have oi := inverse_spec (raw f xs) ((raw_parity f xs hodd).trans hmass) k
  have hp := moment_shift q u (Nat.pow_pos (by decide)) f xs
  change (inverse (raw f xs) k * moment q (hist q u f xs)) % (q : Int) =
    (↑(u % q) : Int)
  rw [Int.mul_emod, hp, ← Int.mul_emod, Int.mul_comm (u : Int),
      ← Int.mul_assoc, Int.mul_emod, oi, ← Int.mul_emod, Int.one_mul,
      Int.natCast_emod]

theorem same_shift_iff (k u v : Nat) (f : Nat → Int) (xs : List Nat)
    (hodd : ∀ x ∈ xs, x%2 = 1) (hmass : total f xs % 2 = 1) :
    hist (2^(k+1)) u f xs = hist (2^(k+1)) v f xs ↔
      u % 2^(k+1) = v % 2^(k+1) := by
  constructor
  · intro h
    have obs := congrArg (decode k f xs) h
    rw [recover k u f xs hodd hmass, recover k v f xs hodd hmass] at obs
    exact Int.ofNat_inj.mp obs
  · intro h
    clear hodd hmass
    induction xs with
    | nil => rfl
    | cons x xs ih =>
      funext i
      rw [hist, hist, ih, Nat.mul_mod u, h, ← Nat.mul_mod]

#print axioms moment_shift
#print axioms raw_parity
#print axioms inverse_spec
#print axioms recover
#print axioms same_shift_iff
end OddAnchor

namespace OddAnchor

/-- The finite census supplies this vector externally. The following
checks concern the displayed integers, independently of their origin. -/
def bins16 : List Nat := [1,3,5,7,9,11,13,15]

def sample16 : Nat → Int
  | 1 => -39
  | 3 => 55
  | 5 => -33
  | 7 => -65
  | 9 => 54
  | 11 => 0
  | 13 => 7
  | 15 => 20
  | _ => 0

theorem example16 :
    total sample16 bins16 = -1 ∧ raw sample16 bins16 = 383 ∧
    moment 16 (hist 16 5 sample16 bins16) = 1067 ∧
    decode 3 sample16 bins16 (hist 16 5 sample16 bins16) = 5 := by
  decide +kernel

theorem recover16 (u : Nat) :
    decode 3 sample16 bins16 (hist 16 u sample16 bins16) = (↑(u%16) : Int) := by
  apply recover 3 u sample16 bins16 <;> decide +kernel

#print axioms example16
#print axioms recover16
end OddAnchor

/- Mertens.lean -/

/-!
Mertens plateaus and the information needed for a first-exit predictor.

This file defines the arithmetic Möbius function by its elementary finite
test. It uses no table of values and assumes no analytic estimate.
All index intervals refer to positive increments, with M(0) = 0.
-/
namespace MertensGaps

/-- A nontrivial square divisor in the bounded range. -/
def squareHit (n : Nat) : Bool :=
  ((List.range (n+1)).any fun d => decide (2 ≤ d ∧ d*d ∣ n))

/-- Primality by trial division. -/
def isPrime (n : Nat) : Bool :=
  decide (2 ≤ n) && (List.range n).all (fun d => decide (2 ≤ d → ¬ d ∣ n))

/-- Count each prime factor once. -/
def distinctPrimes (n : Nat) : Nat :=
  ((List.range (n+1)).filter fun p => isPrime p && decide (p ∣ n)).length

/-- Möbius at positive n. The extension to zero is 0. -/
def mu (n : Nat) : Int :=
  if n = 0 ∨ squareHit n then 0 else
    if distinctPrimes n % 2 = 0 then 1 else -1

/-- Mertens summatory function. -/
def M : Nat → Int
  | 0 => 0
  | k+1 => M k + mu (k+1)

theorem squareHit_iff {n : Nat} (hn : 0 < n) :
    squareHit n = true ↔ ∃ d : Nat, 2 ≤ d ∧ d*d ∣ n := by
  simp only [squareHit, List.any_eq_true, List.mem_range, decide_eq_true_eq]
  constructor
  · rintro ⟨d, _, h, e⟩
    exact ⟨d, h, e⟩
  · rintro ⟨d, h, e⟩
    have le : d ≤ d*d := Nat.le_mul_of_pos_right d (by omega)
    have := Nat.le_of_dvd hn e
    exact ⟨d, by omega, h, e⟩

theorem mu_zero_iff {n : Nat} (hn : 0 < n) :
    mu n = 0 ↔ ∃ d : Nat, 2 ≤ d ∧ d*d ∣ n := by
  rw [← squareHit_iff hn]
  unfold mu
  by_cases e : squareHit n = true
  · simp [e]
  · simp [e, Nat.ne_of_gt hn]
    split <;> omega

theorem increment (n : Nat) : M (n+1) - M n = mu (n+1) := by
  rw [M]
  omega

theorem jump_iff (n : Nat) :
    M (n+1) ≠ M n ↔ ¬ ∃ d : Nat, 2 ≤ d ∧ d*d ∣ n+1 := by
  rw [← mu_zero_iff (n:=n+1) (by omega)]
  have := increment n
  omega

def Plateau (n w : Nat) : Prop := ∀ i ≤ w, M (n+i) = M n

def ExitAt (n t : Nat) : Prop :=
  0 < t ∧ M (n+t) ≠ M n ∧ ∀ i < t, M (n+i) = M n

/-- Appending one square-covered integer preserves all existing witnesses.
The period P is divisible by every square witness used so far. -/
theorem square_block (B w : Nat) :
    ∃ n P : Nat, B ≤ n ∧ 0 < P ∧
      ∀ i : Nat, 1 ≤ i → i ≤ w → ∃ d : Nat, 2 ≤ d ∧ d*d ∣ n+i ∧ d*d ∣ P := by
  induction w with
  | zero => exact ⟨B, 1, by omega, by omega, by intro i hi h; omega⟩
  | succ w ih =>
    obtain ⟨n,P,hn,hP,block⟩ := ih
    let A := n + (w+1)
    let d := A*P+1
    let s := P*(A*A*(A*P+2))
    have hA : 0 < A := by unfold A; omega
    have hd : 2 ≤ d := by have := Nat.mul_pos hA hP; unfold d; omega
    have old : P ∣ s := Nat.dvd_mul_right _ _
    have endpt : n+s+(w+1) = A*(d*d) := by
      change n+s+(w+1) = _
      have e : A+s = A*(d*d) := by unfold s d; grind
      unfold A at *
      omega
    refine ⟨n+s, P*(d*d), by omega, Nat.mul_pos hP (Nat.mul_pos (by omega) (by omega)), ?_⟩
    intro i hi hw
    by_cases last : i = w+1
    · subst i
      rw [endpt]
      exact ⟨d, hd, Nat.dvd_mul_left _ _, Nat.dvd_mul_left _ _⟩
    · obtain ⟨c,hc,hci,hcp⟩ := block i hi (by omega)
      have e : n+s+i = n+i+s := by omega
      rw [e]
      exact ⟨c,hc,Nat.dvd_add hci (Nat.dvd_trans hcp old),
        Nat.dvd_trans hcp (Nat.dvd_mul_right _ _)⟩

theorem long_plateaus (B w : Nat) : ∃ n : Nat, B ≤ n ∧ Plateau n w := by
  obtain ⟨n,_,hn,_,block⟩ := square_block B w
  refine ⟨n,hn,?_⟩
  intro i hi
  induction i with
  | zero => rfl
  | succ i ih =>
    obtain ⟨d,hd,div,_⟩ := block (i+1) (by omega) hi
    have same := ih (by omega)
    have z := (mu_zero_iff (n:=n+(i+1)) (by omega)).2 ⟨d,hd,div⟩
    have := increment (n+i)
    rw [← Nat.add_assoc] at z ⊢
    omega

theorem prime_test (n : Nat) :
    isPrime n = true ↔ 2 ≤ n ∧ ∀ d : Nat, d < n → 2 ≤ d → ¬ d ∣ n := by
  simp only [isPrime, Bool.and_eq_true, decide_eq_true_eq, List.all_eq_true, List.mem_range]

theorem prime_divisor (n : Nat) (hn : 2 ≤ n) :
    ∃ p : Nat, isPrime p = true ∧ p ∣ n := by
  induction n using Nat.strongRecOn with
  | ind n ih =>
    by_cases h : ∃ d : Nat, d < n ∧ 2 ≤ d ∧ d ∣ n
    · obtain ⟨d,hd,hd2,hdiv⟩ := h
      obtain ⟨p,hp,hpd⟩ := ih d hd hd2
      exact ⟨p,hp,Nat.dvd_trans hpd hdiv⟩
    · have hp : isPrime n = true := by
        apply (prime_test n).mpr
        exact ⟨hn, fun d hd h2 dvd => h ⟨d,hd,h2,dvd⟩⟩
      exact ⟨n,hp,Nat.dvd_refl _⟩

def fact : Nat → Nat
 | 0 => 1
 | n+1 => fact n * (n+1)

theorem fact_pos (n : Nat) : 0 < fact n := by
  induction n with
  | zero => decide
  | succ n ih => exact Nat.mul_pos ih (by omega)

theorem dvd_fact {p : Nat} (hp : 0 < p) (n : Nat) (hle : p ≤ n) : p ∣ fact n := by
  induction n with
  | zero => omega
  | succ n ih =>
    rw [fact]
    by_cases h : p = n+1
    · rw [h]; exact Nat.dvd_mul_left _ _
    · exact Nat.dvd_trans (ih (by omega)) (Nat.dvd_mul_right _ _)

theorem later_prime (n : Nat) : ∃ p : Nat, n < p ∧ isPrime p = true := by
  have hf := fact_pos n
  obtain ⟨p,hp,hdiv⟩ := prime_divisor (fact n+1) (by omega)
  have hp2 := ((prime_test p).mp hp).1
  refine ⟨p,?_,hp⟩
  by_cases h : p ≤ n
  · have one := (Nat.dvd_add_iff_right (dvd_fact (by omega : 0 < p) n h)).mpr hdiv
    have := Nat.eq_one_of_dvd_one one
    omega
  · omega

theorem jump_at_prime (k : Nat) (hp : isPrime (k+1) = true) : M (k+1) ≠ M k := by
  apply (jump_iff k).mpr
  rintro ⟨d,hd,hdiv⟩
  have hlt : d < d*d := by
    have := Nat.mul_lt_mul_of_pos_right (show 1 < d by omega) (show 0 < d by omega)
    rw [Nat.one_mul] at this
    exact this
  have := Nat.le_of_dvd (show 0 < k+1 by omega) hdiv
  exact ((prime_test _).mp hp).2 d (by omega) hd
    (Nat.dvd_trans (Nat.dvd_mul_right _ _) hdiv)

theorem exit_before {n t : Nat} (h : M (n+t) ≠ M n) :
    ∃ k : Nat, k ≤ t ∧ ExitAt n k := by
  induction t using Nat.strongRecOn with
  | ind t ih =>
    by_cases e : ∃ i < t, M (n+i) ≠ M n
    · obtain ⟨i,hi,he⟩ := e
      obtain ⟨k,hk,hout⟩ := ih i hi he
      exact ⟨k,by omega,hout⟩
    · have tpos : 0 < t := by
        by_cases ht : t = 0
        · subst t; simp at h
        · omega
      refine ⟨t,by omega,tpos,h,?_⟩
      intro i hi
      by_cases h' : M (n+i) = M n
      · exact h'
      · exact False.elim (e ⟨i,hi,h'⟩)

/-- Every plateau has a finite first exit. -/
theorem always_exits (n : Nat) : ∃ t, ExitAt n t := by
  obtain ⟨p,hn,hp⟩ := later_prime n
  cases p with
  | zero => omega
  | succ k =>
    have step := jump_at_prime k hp
    have hex : ∃ t : Nat, M (n+t) ≠ M n := by
      by_cases h : M k = M n
      · refine ⟨k+1-n,?_⟩
        rw [Nat.add_sub_cancel' (by omega : n ≤ k+1), ← h]
        exact step
      · refine ⟨k-n,?_⟩
        rw [Nat.add_sub_cancel' (by omega : n ≤ k)]
        exact h
    obtain ⟨t,e⟩ := hex
    obtain ⟨j,_,hj⟩ := exit_before e
    exact ⟨j,hj⟩

/-- Last w+1 observed levels. The oldest entry is repeated outside the window. -/
def history (w n : Nat) : Nat → Int := fun i => M (n - min i w)

/-- For any given resolution and any starting threshold, two states are
indistinguishable by this observation but have different times to first exit.
In particular, one state changes on the very next step and the other does not. -/
theorem exit_obstruction (B w m : Nat) (hm : 0 < m) :
    ∃ a b : Nat, B+w ≤ a ∧ b = a+m ∧ a%m = b%m ∧
      history w a = history w b ∧ ExitAt a (m+1) ∧ ExitAt b 1 := by
  obtain ⟨n,hB,plateau⟩ := long_plateaus B (w+m)
  obtain ⟨t, hpos, out, before⟩ := always_exits n
  have far : w+m < t := by
    by_cases h : t ≤ w+m
    · exact False.elim (out (plateau t h))
    · omega
  let a := n+t-(m+1)
  have age : n+w ≤ a := by unfold a; omega
  have meet : a+m+1 = n+t := by unfold a; omega
  have old : ∀ j, n ≤ j → j < n+t → M j = M n := by
    intro j hj hlt
    have e := before (j-n) (by omega)
    rw [Nat.add_sub_cancel' hj] at e
    exact e
  have ha := old a (by omega) (by omega)
  have hb := old (a+m) (by omega) (by omega)
  refine ⟨a,a+m,by omega,rfl,?_,?_,?_,?_⟩
  · rw [Nat.add_mod_right]
  · funext i
    unfold history
    exact (old _ (by omega) (by omega)).trans (old _ (by omega) (by omega)).symm
  · refine ⟨by omega,?_,?_⟩
    · rw [← Nat.add_assoc, meet, ha]
      exact out
    · intro i hi
      exact (old _ (by omega) (by omega)).trans ha.symm
  · refine ⟨by omega,?_,?_⟩
    · rw [meet, hb]
      exact out
    · intro i hi
      have : i = 0 := by omega
      subst i
      rfl

/-- No classifier of next-step change from the index residue and this level
history is eventually correct everywhere. Arbitrary predictors are allowed. -/
theorem no_eventual_jump_predictor (B w m : Nat) (hm : 0 < m) :
    ¬ ∃ predicts : Nat → (Nat → Int) → Prop, ∀ n : Nat, B+w ≤ n →
      (predicts (n%m) (history w n) ↔ M (n+1) ≠ M n) := by
  rintro ⟨predicts,correct⟩
  obtain ⟨a,b,ha,hb,res,past,left,right⟩ := exit_obstruction B w m hm
  have jump := (correct b (by omega)).mpr right.2.1
  rw [← res, ← past] at jump
  exact ((correct a ha).mp jump) (left.2.2 1 (by omega))

/-- The gap length alone gives no direction: two first exits of length one
have opposite signs. The same current level occurs in both examples. -/
theorem opposite_signs :
    M 5 = M 12 ∧ M 6 - M 5 = 1 ∧ M 13 - M 12 = -1 := by
  decide

#print axioms long_plateaus
#print axioms always_exits
#print axioms exit_obstruction
#print axioms no_eventual_jump_predictor
#print axioms opposite_signs

end MertensGaps

/- Cutoff.lean -/

namespace Cutoff
open MertensGaps OddAnchor

def odds (x : Nat) := (List.range (x+1)).filter (fun j => j%2 == 1)

def readout (x u : Nat) := (List.range 8).map (hist 8 u mu (odds x))

set_option maxRecDepth 8192
set_option maxHeartbeats 4000000

/-- At q=8 the first pulse of 3n+1 is 5. That of 3n−1 is 3.
Compare both signed histograms at the three actual odd cutoffs. -/
theorem disappears_and_returns :
    (3*5+1)%8 = 0 ∧ (3*3-1)%8 = 0 ∧
    readout 15 5 ≠ readout 15 3 ∧
    readout 17 5 = readout 17 3 ∧
    readout 19 5 ≠ readout 19 3 := by
  decide +kernel

def filt (c : Int) (n : Nat) := c*M n - M (n/2)
def inc (c : Int) (n : Nat) := filt c n - filt c (n-1)

/-- Odd-only observations of the two dilations agree after normalisation.
All Dirichlet characters at a dyadic modulus omit even indices. -/
theorem odd_scale (c : Int) (k : Nat) :
    inc c (2*k+1) = c * mu (2*k+1) := by
  unfold inc filt
  rw [show 2*k+1-1=2*k by omega, show (2*k+1)/2=2*k/2 by omega,
      ← increment (2*k)]
  grind

theorem normalized_identical (k : Nat) :
    inc 4 (2*k+1) = 2 * inc 2 (2*k+1) := by
  rw [odd_scale,odd_scale]
  omega

theorem even_distinction :
    inc 4 4 = 1 ∧ inc 2 4 = 1 ∧ inc 4 4 ≠ 2 * inc 2 4 := by
  decide +kernel

#print axioms disappears_and_returns
#print axioms odd_scale
#print axioms normalized_identical
#print axioms even_distinction
end Cutoff

/- Nine.lean -/

/-!
# A single-square control for the mod-8 disappearance

The modified coefficient sequence differs at one index only. This is a
causal control for a finite observation, not another Möbius function.
-/
namespace Nine
open MertensGaps OddAnchor Cutoff

def control (n : Nat) : Int := if n = 9 then -1 else mu n
def bins (f : Nat → Int) (X u : Nat) := (List.range 8).map (hist 8 u f (odds X))
def H (f : Nat → Int) (X : Nat) := hist 8 1 f (odds X)

theorem reindex (f : Nat → Int) (xs : List Nat) (u i : Nat)
    (hu : u = 3 ∨ u = 5) (hi : i < 8) :
    hist 8 u f xs i = hist 8 1 f xs ((u*i)%8) := by
  induction xs with
  | nil => rfl
  | cons x xs ih =>
    have he : (u*x)%8=i ↔ (1*x)%8=(u*i)%8 := by
      rcases hu with rfl | rfl <;> omega
    simp only [hist, ih, he]

theorem even_bin (f : Nat → Int) (X i : Nat) (hi : i%2 = 0) :
    H f X i = 0 := by
  have zero (xs : List Nat) (odd : ∀ x ∈ xs, x%2=1) : hist 8 1 f xs i = 0 := by
    induction xs with
    | nil => rfl
    | cons x xs ih =>
      have hx := odd x (by simp)
      rw [hist, if_neg (by omega), ih (fun y hy => odd y (List.mem_cons_of_mem x hy))]
      rfl
  exact zero (odds X) (by simp [odds])

theorem bins_formula (f : Nat → Int) (X u : Nat) (hu : u = 3 ∨ u = 5) :
    bins f X u =
      [0,H f X ((u*1)%8),0,H f X ((u*3)%8),0,H f X ((u*5)%8),0,H f X ((u*7)%8)] := by
  have odd (i : Nat) (hi : i<8) : hist 8 u f (odds X) i = H f X ((u*i)%8) :=
    reindex f _ _ _ hu hi
  have even (i : Nat) (hi : i<8) (e : i%2=0) : hist 8 u f (odds X) i = 0 := by
    rw [odd _ hi, even_bin]
    rcases hu with rfl | rfl <;> omega
  unfold bins
  rw [show List.range 8 = [0,1,2,3,4,5,6,7] by decide]
  simp only [List.map_cons,List.map_nil]
  rw [even 0 (by decide) (by decide), even 2 (by decide) (by decide),
      even 4 (by decide) (by decide), even 6 (by decide) (by decide),
      odd 1 (by decide), odd 3 (by decide), odd 5 (by decide), odd 7 (by decide)]

theorem symmetry (f : Nat → Int) (X : Nat) :
    bins f X 5 = bins f X 3 ↔ H f X 1 = H f X 7 ∧ H f X 3 = H f X 5 := by
  rw [bins_formula f X 5 (by decide), bins_formula f X 3 (by decide)]
  change [0,H f X 5,0,H f X 7,0,H f X 1,0,H f X 3] =
         [0,H f X 3,0,H f X 1,0,H f X 7,0,H f X 5] ↔ _
  simp only [List.cons.injEq]
  grind

set_option maxRecDepth 8192
set_option maxHeartbeats 4000000

theorem actual_square :
    3*3 ∣ 9 ∧ mu 9 = 0 ∧ control 9 = -1 ∧ (∀ n, n ≠ 9 → control n = mu n) := by
  exact ⟨by decide,by decide,by decide,fun n hn => if_neg hn⟩

/-- Over all positive cutoffs through 20, including the even cutoffs. -/
theorem window :
    ∀ X ∈ List.range 21, 0 < X →
      (readout X 5 = readout X 3 ↔ X=17 ∨ X=18) ∧
      (bins control X 5 = bins control X 3 ↔ X=15 ∨ X=16) := by
  decide +kernel

#print axioms symmetry
#print axioms actual_square
#print axioms window
end Nine

/- Partitions.lean -/

/-!
# Ordinary partitions and two finite 11-adic comparisons

A partition with maximum allowed part k either omits k or removes one
copy of k, leaving that same maximum available. Both recursive branches
strictly decrease n + k. The empty partition contributes one when n = 0.
The four-coordinate example at the end concerns supplied integers only.
-/
namespace PartitionChecks

/-- The first argument is structural fuel. With n+k initial units, the
positive/positive branch always has at least one unit remaining. -/
def countAux : Nat → Nat → Nat → Nat
  | _, 0, _ => 1
  | _, _+1, 0 => 0
  | 0, _+1, _+1 => 0
  | fuel+1, n+1, k+1 => countAux fuel (n+1) k +
      if k+1 ≤ n+1 then countAux fuel (n+1-(k+1)) (k+1) else 0

/-- Number of unordered partitions of n with parts in {1,...,k}. -/
def bounded (n k : Nat) := countAux (n+k) n k
def p (n : Nat) : Nat := bounded n n

set_option maxRecDepth 8192
set_option maxHeartbeats 2000000

theorem counts :
    p 9 = 30 ∧ p 15 = 176 ∧ p 17 = 297 ∧ p 19 = 490 := by
  decide +kernel

theorem split_at_cube :
    p 15 % (11^2) = 55 ∧ p 17 % (11^2) = 55 ∧
    p 15 % (11^2) = p 17 % (11^2) ∧
    p 15 % (11^3) ≠ p 17 % (11^3) ∧
    p 17 - p 15 = 11^2 := by
  rw [counts.2.1, counts.2.2.1]
  decide +kernel

def supplied : List Nat := [20,36,3,42]

def residues (q : Nat) (xs : List Nat) := xs.map (fun x => x%q)

theorem reversed_input :
    supplied.reverse = [42,3,36,20] ∧
    residues 11 supplied = [9,3,3,9] ∧
    residues 11 supplied.reverse = [9,3,3,9] ∧
    residues (11^2) supplied ≠ residues (11^2) supplied.reverse := by
  decide +kernel

#print axioms counts
#print axioms split_at_cube
#print axioms reversed_input
end PartitionChecks

namespace PartitionChecks

/-- Supplying extra fuel cannot change a completed count. -/
theorem enough (fuel extra n k : Nat) (h : n+k ≤ fuel) :
    countAux (fuel+extra) n k = countAux fuel n k := by
  induction fuel generalizing n k with
  | zero =>
    have hn : n = 0 := by omega
    simp [hn,countAux]
  | succ fuel ih =>
    rw [Nat.succ_add]
    cases n with
    | zero => simp [countAux]
    | succ n =>
      cases k with
      | zero => simp [countAux]
      | succ k =>
        rw [countAux, countAux, ih (n+1) k (by omega)]
        by_cases ht : k+1 ≤ n+1
        · rw [if_pos ht,if_pos ht,ih _ _ (by omega)]
        · rw [if_neg ht,if_neg ht]

theorem recurrence (n k : Nat) :
    bounded (n+1) (k+1) = bounded (n+1) k +
      if k+1 ≤ n+1 then bounded (n+1-(k+1)) (k+1) else 0 := by
  unfold bounded
  rw [Nat.add_succ, countAux]
  by_cases h : k+1 ≤ n+1
  · rw [if_pos h, if_pos h]
    let a := n+1-(k+1)
    have e : n+1+k = a+(k+1)+k := by unfold a; omega
    exact congrArg (fun z => countAux (n+1+k) (n+1) k + z)
      (show countAux (n+1+k) a (k+1) = countAux (a+(k+1)) a (k+1) by
        rw [e, enough _ _ _ _ (Nat.le_refl _)])
  · rw [if_neg h,if_neg h]

#print axioms recurrence
end PartitionChecks

/- OddChannels.lean -/

/-!
# Separating two signed channels at odd resolution

The two channels keep the sum and difference of the discrepancies
between opposite entries. At an odd modulus these two measurements
recover the vanishing of each discrepancy.
-/
namespace OddChannels

def plus (a b c d : Int) : Int := (a-d)+(b-c)
def minus (a b c d : Int) : Int := (a-d)-(b-c)

/-- If Q=2k+1 divides twice x then it divides x. -/
theorem remove_two (Q x : Int) (odd : Q%2=1) (h : Q ∣ 2*x) : Q ∣ x := by
  obtain ⟨r,hr⟩ := h
  let k := Q/2
  have e : Q = 2*k+1 := by unfold k; omega
  refine ⟨x-k*r, ?_⟩
  calc
    x = Q*x-k*(2*x) := by grind
    _ = Q*(x-k*r) := by rw [hr]; grind

theorem independent (Q a b c d : Int) (_positive : Q > 0) (odd : Q%2=1) :
    (plus a b c d % Q = 0 ∧ minus a b c d % Q = 0) ↔
    (a%Q=d%Q ∧ b%Q=c%Q) := by
  unfold plus minus
  rw [Int.emod_eq_emod_iff_emod_sub_eq_zero (m:=a) (k:=d),
      Int.emod_eq_emod_iff_emod_sub_eq_zero (m:=b) (k:=c)]
  constructor
  · rintro ⟨s,t⟩
    have h := Int.dvd_of_emod_eq_zero s
    have j := Int.dvd_of_emod_eq_zero t
    constructor
    · apply Int.emod_eq_zero_of_dvd
      apply remove_two Q _ odd
      rw [show 2*(a-d) = ((a-d)+(b-c)) + ((a-d)-(b-c)) by omega]
      exact Int.dvd_add h j
    · apply Int.emod_eq_zero_of_dvd
      apply remove_two Q _ odd
      rw [show 2*(b-c) = ((a-d)+(b-c)) - ((a-d)-(b-c)) by omega]
      exact Int.dvd_sub h j
  · rintro ⟨s,t⟩
    have h := Int.dvd_of_emod_eq_zero s
    have j := Int.dvd_of_emod_eq_zero t
    exact ⟨Int.emod_eq_zero_of_dvd (Int.dvd_add h j),
           Int.emod_eq_zero_of_dvd (Int.dvd_sub h j)⟩

/-- These checks use the supplied integers only. -/
theorem supplied :
    (plus 12466 13593 6938 5811 % 14641,
      minus 12466 13593 6938 5811 % 14641) = (13310,0) ∧
    (plus 12466 13593 6938 5811 % 1331,
      minus 12466 13593 6938 5811 % 1331) = (0,0) ∧
    703503 = 9*78167 := by
  decide +kernel

#print axioms remove_two
#print axioms independent
#print axioms supplied
end OddChannels
