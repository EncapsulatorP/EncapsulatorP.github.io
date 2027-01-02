-- Zolton & ChatGPT (Codex) · 2 January 2027
import Std

/-! Finite observation obstructions. Built for Lean 4.24.0, Std only. -/

/- Parity.lean -/

/-!
# Finite precision on the parity side of a flight

Tick zero counts as the first observation. All five rules halve even inputs.
A window with K arms and V visits uses K * V ticks. Only the parity word of
the parity-channel input is passed to the observable. The second input may
encode arbitrary height data, shifts, and graph parameters.

The sharpness result for an observable has an explicit sensitivity hypothesis.
A particular layout can discard bits. The theorem does not impose a lower
bound on a constant observable.
-/

namespace FlightPrecision

inductive Rule where
  | threePlus | threeMinus | fivePlus | sevenPlus | shortcut
deriving DecidableEq, Repr

def step (r : Rule) (x : Nat) : Nat :=
  if x % 2 = 0 then x / 2
  else match r with
    | .threePlus  => 3 * x + 1
    | .threeMinus => 3 * x - 1
    | .fivePlus   => 5 * x + 1
    | .sevenPlus  => 7 * x + 1
    | .shortcut   => (3 * x + 1) / 2

def word (r : Rule) : Nat → Nat → List Nat
  | 0, _ => []
  | n+1, x => x % 2 :: word r n (step r x)

/-- A single residue class determines the output on all positive inputs. -/
def Determines {α : Type} (M : Nat) (f : Nat → α) : Prop :=
  ∀ x y, 0 < x → 0 < y → x % M = y % M → f x = f y

/-- Adding an even perturbation preserves branch selection. An update loses
at most a single factor of two from that perturbation. -/
theorem step_add_even (r : Rule) (x t : Nat) :
    ∃ c : Nat, step r (x + 2*t) = step r x + t*c := by
  simp only [step, show (x + 2*t) % 2 = x % 2 by omega]
  split
  · exact ⟨1, by omega⟩
  · cases r with
    | threePlus  => exact ⟨6, by dsimp only; omega⟩
    | threeMinus => exact ⟨6, by dsimp only; omega⟩
    | fivePlus   => exact ⟨10, by dsimp only; omega⟩
    | sevenPlus  => exact ⟨14, by dsimp only; omega⟩
    | shortcut   => exact ⟨3, by dsimp only; omega⟩

theorem word_add (r : Rule) (n x t : Nat) :
    word r n (x + 2^n*t) = word r n x := by
  induction n generalizing x t with
  | zero => rfl
  | succ n ih =>
    rw [Nat.pow_succ', Nat.mul_assoc, word, word]
    obtain ⟨c, hc⟩ := step_add_even r x (2^n*t)
    rw [hc, Nat.mul_assoc, ih, show (x + 2*(2^n*t)) % 2 = x % 2 by omega]

theorem word_mod (r : Rule) (n x : Nat) :
    word r n (x % 2^n) = word r n x := by
  simpa only [Nat.mod_add_div] using
    (word_add r n (x % 2^n) (x / 2^n)).symm

theorem word_sufficient (r : Rule) (n M : Nat) (h : 2^n ∣ M) :
    Determines M (word r n) := by
  intro x y _ _ hxy
  have eq := congrArg (fun z => z % 2^n) hxy
  simp only [Nat.mod_mod_of_dvd _ h] at eq
  calc word r n x = word r n (x % 2^n) := (word_mod r n x).symm
       _ = word r n (y % 2^n) := by rw [eq]
       _ = word r n y := word_mod r n y

/-- For any known height data, parameters and shift, every construction
factoring through the parity word inherits the residue upper bound. -/
theorem observable_sufficient {α : Type} (r : Rule) (n M : Nat)
    (observe : List Nat → α) (h : 2^n ∣ M) :
    Determines M (fun x => observe (word r n x)) := by
  intro x y hx hy eq
  exact congrArg observe (word_sufficient r n M h x y hx hy eq)

/-- Put the only possible odd observation at the last tick. -/
theorem word_delayed (r : Rule) (n q : Nat) :
    word r (n+1) (2^n*q) = List.replicate n 0 ++ [q % 2] := by
  induction n with
  | zero => simp [word]
  | succ n ih =>
    have e : (2*(2^n*q)) % 2 = 0 := by omega
    have d : (2*(2^n*q)) / 2 = 2^n*q := by omega
    rw [Nat.pow_succ', Nat.mul_assoc, word, e, step.eq_def, if_pos e, d,
        ih, List.replicate_succ, List.cons_append]

/-- If M lacks one of the necessary powers of two, there is an odd q
with 2^n*q a multiple of M. No factorisation library is needed. -/
theorem missing_bit (n M : Nat) (h : ¬ 2^(n+1) ∣ M) :
    ∃ q : Nat, q % 2 = 1 ∧ M ∣ 2^n*q := by
  induction n generalizing M with
  | zero =>
    change ¬2 ∣ M at h
    exact ⟨M, by omega, by simp⟩
  | succ n ih =>
    by_cases h2 : 2 ∣ M
    · obtain ⟨m, hm⟩ := h2
      have fail : ¬ 2^(n+1) ∣ m := by
        intro hd
        apply h
        rw [hm, Nat.pow_succ']
        exact Nat.mul_dvd_mul_left 2 hd
      obtain ⟨q, odd, dv⟩ := ih m fail
      refine ⟨q, odd, ?_⟩
      rw [hm, Nat.pow_succ', Nat.mul_assoc]
      exact Nat.mul_dvd_mul_left 2 dv
    · exact ⟨M, by omega, Nat.dvd_mul_left M _⟩

/-- A sufficient condition for sharpness, stated entirely in the output
space. This can be checked on two parity words for a fixed choice of Y. -/
def LastSensitive {α : Type} (n : Nat) (observe : List Nat → α) : Prop :=
  observe (List.replicate n 0 ++ [1]) ≠ observe (List.replicate n 0 ++ [0])

theorem observable_sharp {α : Type} (r : Rule) (n M : Nat)
    (observe : List Nat → α) (h : LastSensitive n observe) :
    Determines M (fun x => observe (word r (n+1) x)) ↔ 2^(n+1) ∣ M := by
  refine ⟨?_, observable_sufficient r (n+1) M observe⟩
  intro determined
  apply Decidable.byContradiction
  intro fail
  obtain ⟨q, odd, dv⟩ := missing_bit n M fail
  have qp : 0 < q := by omega
  have dv' : M ∣ 2^n*(q*2) := by
    rw [← Nat.mul_assoc]; exact Nat.dvd_trans dv (Nat.dvd_mul_right _ _)
  have heq : (2^n*q) % M = (2^n*(q*2)) % M :=
    (Nat.mod_eq_zero_of_dvd dv).trans (Nat.mod_eq_zero_of_dvd dv').symm
  have obs := determined _ _ (Nat.mul_pos (Nat.two_pow_pos n) qp)
    (Nat.mul_pos (Nat.two_pow_pos n) (show 0 < q*2 by omega)) heq
  simp only [word_delayed, odd, show q*2 % 2 = 0 by omega] at obs
  exact h obs

/-- The worst-case modulus criterion for the entire word is unconditional. -/
theorem word_sharp (r : Rule) (n M : Nat) :
    Determines M (word r n) ↔ 2^n ∣ M := by
  cases n with
  | zero =>
    exact ⟨fun _ => by simp, word_sufficient r 0 M⟩
  | succ n =>
    apply observable_sharp r n M (fun w => w)
    intro e
    have h : [1] = ([0] : List Nat) := List.append_cancel_left e
    contradiction

theorem grid_word (r : Rule) (K V M : Nat) :
    Determines M (word r (K * V)) ↔ 2^(K * V) ∣ M :=
  word_sharp r (K * V) M

/-- Either coordinate may be assigned the parity role. We keep the rule
attached to its own coordinate when exchanging those roles. -/
def paired {α : Type} (rx ry : Rule) (K V : Nat)
    (readout : List Nat → Nat → α) (swap : Bool) (x y : Nat) : α :=
  if swap then readout (word ry (K * V) y) x
  else readout (word rx (K * V) x) y

theorem swap_roles {α : Type} (rx ry : Rule) (K V M : Nat)
    (readout : List Nat → Nat → α) (a : Nat) (h : 2^(K * V) ∣ M) :
    Determines M (fun x => paired rx ry K V readout false x a) ∧
    Determines M (fun y => paired rx ry K V readout true a y) := by
  exact ⟨observable_sufficient rx (K*V) M (fun w => readout w a) h,
         observable_sufficient ry (K*V) M (fun w => readout w a) h⟩

#print axioms FlightPrecision.grid_word
#print axioms FlightPrecision.observable_sharp
#print axioms FlightPrecision.swap_roles
end FlightPrecision

/- Sensitivity.lean -/

/-!
# Which parity readouts require the full modulus?

For the four ordinary rules, an odd update does not divide by two. Thus
an extra high bit can change the last parity only if every prior tick
was even. Two delayed words give a complete sharpness test for every
readout. The shortcut rule requires a test over all binary prefixes.
-/
namespace FlightPrecision

theorem step_add_odd (r : Rule) (std : r ≠ .shortcut)
    (x u : Nat) (odd : x%2 ≠ 0) :
    ∃ c : Nat, step r (x+2*u) = step r x + 2*u*c := by
  simp only [step, show (x + 2*u) % 2 = x % 2 by omega, if_neg odd]
  cases r with
  | threePlus => exact ⟨3, by dsimp only; omega⟩
  | threeMinus => exact ⟨3, by dsimp only; omega⟩
  | fivePlus => exact ⟨5, by dsimp only; omega⟩
  | sevenPlus => exact ⟨7, by dsimp only; omega⟩
  | shortcut => contradiction

theorem bonus_or_delayed (r : Rule) (std : r ≠ .shortcut) (n x t : Nat) :
    word r (n+1) (x+2^n*t) = word r (n+1) x ∨ 2^n ∣ x := by
  induction n generalizing x with
  | zero => right; simp
  | succ n ih =>
    rw [Nat.pow_succ', Nat.mul_assoc]
    have same : (x + 2*(2^n*t)) % 2 = x % 2 := by omega
    by_cases h : x%2 = 0
    · rcases ih (x/2) with hw | hd
      · left
        have first : step r (x + 2*(2^n*t)) = x/2 + 2^n*t := by
          rw [step.eq_def, if_pos (same.trans h)]
          omega
        have second : step r x = x/2 := by rw [step.eq_def, if_pos h]
        conv => lhs; rw [word]
        conv => rhs; rw [word]
        rw [first, second, same, hw]
      · right
        have dv := Nat.mul_dvd_mul_left 2 hd
        rw [show 2*(x/2) = x by omega] at dv
        exact dv
    · left
      obtain ⟨c, hc⟩ := step_add_odd r std x (2^n*t) h
      conv => lhs; rw [word]
      conv => rhs; rw [word]
      rw [same, hc, ← Nat.mul_assoc 2, ← Nat.pow_succ', Nat.mul_assoc, word_add]

theorem smaller_modulus {α : Type} (r : Rule) (std : r ≠ .shortcut)
    (n : Nat) (observe : List Nat → α) (last : observe (List.replicate n 0 ++ [1]) =
      observe (List.replicate n 0 ++ [0])) :
    Determines (2^n) (fun x => observe (word r (n+1) x)) := by
  have aux (x t : Nat) :
      observe (word r (n+1) (x+2^n*t)) = observe (word r (n+1) x) := by
    rcases bonus_or_delayed r std n x t with hw | ⟨q,hq⟩
    · rw [hw]
    · rw [hq, ← Nat.mul_add, word_delayed, word_delayed]
      rcases Nat.mod_two_eq_zero_or_one (q+t) with a | a <;>
        rcases Nat.mod_two_eq_zero_or_one q with b | b <;>
        rw [a,b] <;> first | exact last | exact last.symm
  intro x y _ _ eq
  have hx := aux (x % 2^n) (x / 2^n)
  have hy := aux (y % 2^n) (y / 2^n)
  rw [Nat.mod_add_div, eq] at hx
  rw [Nat.mod_add_div] at hy
  exact hx.trans hy.symm

theorem sharpness_test {α : Type} (r : Rule) (std : r ≠ .shortcut)
    (n : Nat) (observe : List Nat → α) :
    LastSensitive n observe ↔
      ¬ Determines (2^n) (fun x => observe (word r (n+1) x)) := by
  constructor
  · intro h det
    have d := (observable_sharp r n _ observe h).mp det
    have hle := Nat.le_of_dvd (Nat.two_pow_pos n) d
    rw [Nat.pow_succ'] at hle
    have gt := Nat.two_pow_pos n
    omega
  · intro h eq
    exact h (smaller_modulus r std n observe eq)

/-! ## The shortcut rule

Every tick divides by two, including the odd branch. Adding an odd multiple
of 2^n flips the last bit for *every* prefix. The two positive lifts in
{1,...,2^(n+1)} of a prefix seed in {1,...,2^n} realize both extensions.
-/

theorem shortcut_step (x u : Nat) :
    ∃ c : Nat, c%2 = 1 ∧ step .shortcut (x+2*u) = step .shortcut x + u*c := by
  simp only [step, show (x + 2*u) % 2 = x % 2 by omega]
  split
  · exact ⟨1, rfl, by omega⟩
  · exact ⟨3, rfl, by omega⟩

theorem shortcut_twins (x n t : Nat) (odd : t%2 = 1) :
    ∃ b c : Nat, b < 2 ∧ c < 2 ∧ b ≠ c ∧
      word .shortcut (n+1) x = word .shortcut n x ++ [b] ∧
      word .shortcut (n+1) (x+2^n*t) = word .shortcut n x ++ [c] := by
  induction n generalizing x t with
  | zero =>
    refine ⟨x%2, (x+t)%2, by omega, by omega, by omega, rfl, ?_⟩
    simp [word]
  | succ n ih =>
    rw [Nat.pow_succ', Nat.mul_assoc]
    obtain ⟨c, hc, eq⟩ := shortcut_step x (2^n*t)
    rw [Nat.mul_assoc] at eq
    have odd' : (t*c)%2 = 1 := by rw [Nat.mul_mod, odd, hc]
    obtain ⟨a, b, ha, hb, ne, wa, wb⟩ := ih (step .shortcut x) (t*c) odd'
    refine ⟨a, b, ha, hb, ne, ?_, ?_⟩
    · change x%2 :: word .shortcut (n+1) (step .shortcut x) =
        x%2 :: (word .shortcut n (step .shortcut x) ++ [a])
      rw [wa]
    · change (x+2*(2^n*t))%2 :: word .shortcut (n+1) (step .shortcut (x+2*(2^n*t))) =
        x%2 :: (word .shortcut n (step .shortcut x) ++ [b])
      rw [eq, wb, show (x+2*(2^n*t))%2 = x%2 by omega]

/-- Every binary word has a positive shortcut seed in a full residue interval.
Construct the seed one low bit at a time by extending the prefix. -/
theorem shortcut_realize (w : List Nat) (bits : ∀ b ∈ w, b < 2) :
    ∃ x : Nat, 0 < x ∧ x ≤ 2^w.length ∧ word .shortcut w.length x = w := by
  rw [← List.reverse_reverse w] at bits ⊢
  generalize w.reverse = u at bits ⊢
  induction u with
  | nil => exact ⟨1, by decide, by decide, rfl⟩
  | cons b u ih =>
    rw [List.reverse_cons] at bits ⊢
    have hb := bits b (by simp)
    obtain ⟨x, hx, bound, wx⟩ := ih (fun a h => bits a (List.mem_append_left _ h))
    obtain ⟨d, e, hd, he, ne, wd, we⟩ := shortcut_twins x u.reverse.length 1 rfl
    rw [wx] at wd
    rw [Nat.mul_one, wx] at we
    rw [List.length_append, List.length_singleton, Nat.pow_succ']
    by_cases h : d = b
    · exact ⟨x, hx, by omega, by rw [← h, wd]⟩
    · have h' : e = b := by omega
      exact ⟨x + 2^u.reverse.length, by omega, by omega, by rw [← h', we]⟩

/-- If a sufficient modulus lacks the last factor of two, every pair of
shortcut extensions must be indistinguishable by this readout. -/
theorem shortcut_blind {α : Type} (n M : Nat) (observe : List Nat → α)
    (det : Determines M (fun x => observe (word .shortcut (n+1) x)))
    (fail : ¬ 2^(n+1) ∣ M) (w : List Nat) (len : w.length = n)
    (bits : ∀ b ∈ w, b < 2) : observe (w ++ [1]) = observe (w ++ [0]) := by
  obtain ⟨x, hx, _, wx⟩ := shortcut_realize w bits
  rw [len] at wx
  obtain ⟨q, odd, dv⟩ := missing_bit n M fail
  have eq : x%M = (x+2^n*q)%M := by
    obtain ⟨d,hd⟩ := dv
    rw [hd, Nat.add_mul_mod_self_left]
  have same := det x (x+2^n*q) hx (by omega) eq
  obtain ⟨b, c, hb, hc, ne, wb, wc⟩ := shortcut_twins x n q odd
  simp only [wb, wc, wx] at same
  by_cases h : b = 1
  · rw [h, show c = 0 by omega] at same
    exact same
  · rw [show b = 0 by omega, show c = 1 by omega] at same
    exact same.symm

theorem shortcut_observable_sharp {α : Type} (n M : Nat) (observe : List Nat → α)
    (w : List Nat) (len : w.length = n) (bits : ∀ b ∈ w, b < 2)
    (h : observe (w ++ [1]) ≠ observe (w ++ [0])) :
    Determines M (fun x => observe (word .shortcut (n+1) x)) ↔ 2^(n+1) ∣ M := by
  refine ⟨?_, observable_sufficient .shortcut (n+1) M observe⟩
  intro determined
  apply Decidable.byContradiction
  intro fail
  exact h (shortcut_blind n M observe determined fail w len bits)

theorem word_shape (r : Rule) (n x : Nat) :
    (word r n x).length = n ∧ ∀ b ∈ word r n x, b < 2 := by
  induction n generalizing x with
  | zero => simp [word]
  | succ n ih =>
    obtain ⟨len, bits⟩ := ih (step r x)
    rw [word]
    refine ⟨by rw [List.length_cons, len], ?_⟩
    intro b hb
    rcases List.mem_cons.mp hb with eq | mem
    · omega
    · exact bits b mem

/-- This covers the other direction of the shortcut test. Losing the top
bit is safe exactly when every binary prefix gives equal extensions. -/
theorem shortcut_smaller_iff {α : Type} (n : Nat) (observe : List Nat → α) :
    Determines (2^n) (fun x => observe (word .shortcut (n+1) x)) ↔
      ∀ w : List Nat, w.length = n → (∀ b ∈ w, b < 2) →
        observe (w ++ [1]) = observe (w ++ [0]) := by
  constructor
  · intro det
    apply shortcut_blind n (2^n) observe det
    intro d
    have le := Nat.le_of_dvd (Nat.two_pow_pos n) d
    rw [Nat.pow_succ'] at le
    have gt := Nat.two_pow_pos n
    omega
  · intro noDiff
    have reduce (x : Nat) :
        observe (word .shortcut (n+1) x) = observe (word .shortcut n x ++ [0]) := by
      obtain ⟨len, bits⟩ := word_shape .shortcut n x
      obtain ⟨b, _, hb, _, _, wb, _⟩ := shortcut_twins x n 1 rfl
      rw [wb]
      by_cases h : b = 0
      · rw [h]
      · rw [show b = 1 by omega]
        exact noDiff _ len bits
    intro x y hx hy eq
    dsimp only
    rw [reduce x, reduce y, word_sufficient .shortcut n _ (Nat.dvd_refl _) x y hx hy eq]

/-- At two ticks the readout "both bits odd" ignores the two delayed words.
For shortcut seeds 1 and 3 the words are [1,0] and [1,1]. -/
theorem shortcut_obstruction :
    let bothOdd := fun w : List Nat => decide (w = [1, 1])
    ¬ LastSensitive 1 bothOdd ∧
    ¬ Determines 2 (fun x => bothOdd (word .shortcut 2 x)) := by
  intro bothOdd
  constructor
  · intro h
    exact h rfl
  · intro h
    have eq := h 1 3 (by decide) (by decide) rfl
    change false = true at eq
    contradiction

#print axioms FlightPrecision.sharpness_test
#print axioms FlightPrecision.shortcut_realize
#print axioms FlightPrecision.shortcut_observable_sharp
#print axioms FlightPrecision.shortcut_smaller_iff
#print axioms FlightPrecision.shortcut_obstruction
end FlightPrecision

/- Heights.lean -/

/-!
# Large seeds with unchanged sampled data

Both lists start at tick zero. The modulus m applies separately at each tick
of the unbounded natural-number flight. The update always acts on the full
state. Only the observations are reduced modulo m.

The prediction result is conditional. To apply it to a geometric feature,
one must prove its eventual value and exhibit a different value at a
positive seed. This file makes no assumption about convergence of flights.
-/

namespace FlightPrecision

def residues (r : Rule) : Nat → Nat → Nat → List Nat
  | 0, _, _ => []
  | n+1, m, x => x % m :: residues r n m (step r x)

/-- A perturbation by 2^n*m*k retains a factor of m after every sampled
tick, even if each update divides by two. -/
theorem residues_add (r : Rule) (n m s k : Nat) :
    residues r n m (s + 2^n*m*k) = residues r n m s := by
  induction n generalizing s k with
  | zero => rfl
  | succ n ih =>
    have head : (s + 2^(n+1)*m*k) % m = s % m := by
      rw [Nat.mul_comm (2^(n+1)) m, Nat.mul_assoc, Nat.add_mul_mod_self_left]
    rw [residues, residues, head]
    obtain ⟨c, hc⟩ := step_add_even r s (2^n*m*k)
    rw [Nat.pow_succ', Nat.mul_assoc 2, Nat.mul_assoc 2, hc,
        Nat.mul_assoc (2^n*m), ih]

/-- Every seed has an explicit, strictly larger twin beyond any threshold.
The two equalities retain the full ordered lists, including repeated ticks. -/
theorem large_twin (r : Rule) (n m s B : Nat) (hm : 0 < m) :
    ∃ t : Nat, t = s + 2^n*m*(B+1) ∧ s < t ∧ B ≤ t ∧
      residues r n m t = residues r n m s ∧ word r n t = word r n s := by
  have pos := Nat.mul_pos (Nat.two_pow_pos n) hm
  have bound := Nat.le_mul_of_pos_left (B+1) pos
  refine ⟨s + 2^n*m*(B+1), rfl, by omega, by omega, residues_add r n m s (B+1), ?_⟩
  rw [Nat.mul_assoc, word_add]

/-- A fixed extra observation (such as an earlier graph) cannot distinguish
the twins if it also has the small-seed value throughout a sufficiently late
tail. Its threshold A is independent of the response threshold B. -/
theorem no_tail_predictor_with_extra {α β : Type} (r : Rule) (n m s A B : Nat)
    (hm : 0 < m) (hs : 0 < s) (response : Nat → α) (extra : Nat → β) (limit : α)
    (late : ∀ t : Nat, B ≤ t → response t = limit)
    (different : response s ≠ limit)
    (stable : ∀ t : Nat, A ≤ t → extra t = extra s) :
    ¬ ∃ predict : List Nat → List Nat → β → α, ∀ t : Nat, 0 < t →
      predict (residues r n m t) (word r n t) (extra t) = response t := by
  rintro ⟨predict, correct⟩
  obtain ⟨t, _, gt, ge, res, par⟩ := large_twin r n m s (max A B) hm
  have eq := correct t (by omega)
  rw [res, par, stable t (by omega), correct s hs, late t (by omega)] at eq
  exact different eq

/-- An eventually constant, nonconstant response on positive seeds cannot
be recovered from any fixed finite residue and parity window. -/
theorem no_tail_predictor {α : Type} (r : Rule) (n m s B : Nat)
    (hm : 0 < m) (hs : 0 < s) (response : Nat → α) (limit : α)
    (late : ∀ t : Nat, B ≤ t → response t = limit)
    (different : response s ≠ limit) :
    ¬ ∃ predict : List Nat → List Nat → α, ∀ t : Nat, 0 < t →
      predict (residues r n m t) (word r n t) = response t := by
  rintro ⟨predict, correct⟩
  exact no_tail_predictor_with_extra r n m s 0 B hm hs response (fun _ => ())
    limit late different (fun _ _ => rfl) ⟨fun a b _ => predict a b, correct⟩

#print axioms FlightPrecision.large_twin
#print axioms FlightPrecision.no_tail_predictor_with_extra
#print axioms FlightPrecision.no_tail_predictor
end FlightPrecision

/- Six.lean -/

/-!
A concrete diagonal in the original 6 by 6 geometry. Height flight 4096,
ordinary 3n+1, skip two. Every sampled height is a power of two, so we
evaluate its log base two by its exponent. Only cuts 3, 4 and 5 are needed.
-/
namespace Six
open FlightPrecision

def nextExp : Nat → Nat
 | 0 => 2
 | k+1 => k

theorem pow_step (k : Nat) : step .threePlus (2^k) = 2^(nextExp k) := by
  cases k with
  | zero => rfl
  | succ k =>
    rw [step, Nat.pow_succ', if_pos (by omega)]
    simp [nextExp]

def exponent : Nat → Nat
  | 0 => 12
  | k+1 => nextExp (exponent k)

def heightFlight : Nat → Nat
  | 0 => 4096
  | k+1 => step .threePlus (heightFlight k)

theorem powers (t : Nat) : heightFlight t = 2^(exponent t) := by
  induction t with
  | zero => rfl
  | succ t ih => rw [heightFlight, ih, pow_step, exponent]

theorem exp_bound (t : Nat) : exponent t ≤ 12 := by
  induction t with
  | zero => exact Nat.le_refl _
  | succ t ih =>
    rw [exponent]
    cases h : exponent t <;> simp [nextExp] <;> omega

def D : Nat := 12252240
def height (e : Nat) := (D * e) / (6 + e)

theorem exact_height (t : Nat) :
    height (exponent t) * (6 + exponent t) = D * exponent t := by
  have table : ∀ i ∈ List.range 13, height i * (6+i) = D * i := by decide +kernel
  exact table _ (List.mem_range.mpr (Nat.lt_succ_of_le (exp_bound t)))

/-- The cut after visit r, counted from 1. j is the zero-based arm.
Represent (cut - 0.15) × (600 D) by a numerator and denominator.
Weights are in units of 1/(100 D). All operations here are exact. -/
def cut (bits : List Nat) (h j r : Nat) : Nat × Nat :=
  let v := fun i => height (exponent (h+j+6*i))
  let w := fun i => 55*D + 100*v i + 18*D*bits[j+6*i]?.getD 0
  let span := 59*6*D + 215*((List.range 6).map v).sum
  let denom := w 0 + 2*(w 1 + w 2 + w 3 + w 4 + w 5)
  let a := 2*((List.range (r-1)).map fun i => w (i+1)).sum + w r
  (span*a, denom)

/-- Compare two rational cut locations with the app's strict 10⁻¹⁰ threshold. -/
def ltGap (a b : Nat × Nat) : Bool :=
  decide (a.1*b.2*10^10 + (600*D)*a.2*b.2 < b.1*a.2*10^10)

def contact (a b c d : Nat × Nat) : Bool :=
  ltGap a b && ltGap a d && ltGap c b && ltGap c d

/-- Arms six and one, across the seam. Compare cells four and five. -/
def diagonals (bits : List Nat) (h : Nat) : Bool × Bool :=
  let a := cut bits h 5
  let b := cut bits h 0
  (contact (a 3) (a 4) (b 4) (b 5), contact (b 3) (b 4) (a 4) (a 5))

def swap (bits : List Nat) : Bool :=
  let p := diagonals bits 0
  let q := diagonals bits 2
  (p.1 && q.2) || (p.2 && q.1)

set_option maxRecDepth 8192
set_option maxHeartbeats 4000000

theorem zero_case : swap (List.replicate 35 0 ++ [0]) = true := by decide +kernel
theorem one_case : swap (List.replicate 35 0 ++ [1]) = false := by decide +kernel

/-- A single actual flip bit already forces the full worst-case modulus. -/
theorem six_sharp (r : Rule) (m : Nat) :
    Determines m (fun x => swap (word r 36 x)) ↔ 2^36 ∣ m := by
  apply observable_sharp r 35 m swap
  unfold LastSensitive
  rw [zero_case, one_case]
  decide

#print axioms powers
#print axioms exact_height
#print axioms zero_case
#print axioms one_case
#print axioms six_sharp
end Six

namespace Six
open FlightPrecision

/-- Hold height at 1024 (offset 2 from 4096), moving only the parity window. -/
def moving (h : Nat) (bits : List Nat) : Bool :=
  let p := diagonals (bits.take 36) 2
  let q := diagonals (bits.drop h) 2
  (p.1 && q.2) || (p.2 && q.1)

theorem shifted_windows (b h : Nat) (hh : 0 < h) :
    (List.replicate (35+h) 0 ++ [b]).take 36 = List.replicate 36 0 ∧
    (List.replicate (35+h) 0 ++ [b]).drop h = List.replicate 35 0 ++ [b] := by
  constructor
  · rw [List.take_append_of_le_length (by rw [List.length_replicate]; omega),
        List.take_replicate, Nat.min_eq_left (by omega)]
  · rw [List.drop_append_of_le_length (by rw [List.length_replicate]; omega),
        List.drop_replicate, Nat.add_sub_cancel]

set_option maxRecDepth 8192
set_option maxHeartbeats 4000000
theorem moving_sharp (r : Rule) (m h : Nat) (hh : 0 < h) :
    Determines m (fun x => moving h (word r (36+h) x)) ↔ 2^(36+h) ∣ m := by
  rw [show 36+h = 35+h+1 by omega]
  apply observable_sharp r (35+h) m (moving h)
  unfold LastSensitive moving
  rw [(shifted_windows 1 h hh).1, (shifted_windows 1 h hh).2,
      (shifted_windows 0 h hh).1, (shifted_windows 0 h hh).2]
  decide +kernel

#print axioms moving_sharp
end Six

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

/- Many.lean -/

/-!
How much can a first-exit prediction miss?

This section uses the definitions of the preceding Mertens section.

The observation is the current index modulo m together with w+1 consecutive
Mertens levels. Each constructed family shares its observation. The common
level may vary from one family to another.
-/
namespace MertensGaps

/-- For q+1 indistinguishable states, the first waits run down from q*m+1
to 1, all leading to the same exit index. -/
theorem many_exits (B w m q : Nat) :
    ∃ a : Nat, B+w ≤ a ∧ ∀ i ≤ q,
      (a+i*m)%m = a%m ∧ history w (a+i*m) = history w a ∧
      ExitAt (a+i*m) ((q-i)*m+1) := by
  obtain ⟨n,hB,plateau⟩ := long_plateaus B (w+q*m)
  obtain ⟨t,_,out,before⟩ := always_exits n
  have far : w+q*m < t := by
    by_cases h : t ≤ w+q*m
    · exact False.elim (out (plateau t h))
    · omega
  let a := n+t-(q*m+1)
  have age : n+w ≤ a := by unfold a; omega
  have meet : a+q*m+1 = n+t := by unfold a; omega
  have old : ∀ j, n ≤ j → j < n+t → M j = M n := by
    intro j hj hlt
    have e := before (j-n) (by omega)
    rw [Nat.add_sub_cancel' hj] at e
    exact e
  refine ⟨a,by omega,?_⟩
  intro i hi
  have split : (q-i)*m+i*m = q*m := by
    rw [← Nat.add_mul, Nat.sub_add_cancel hi]
  have here := old (a+i*m) (by omega) (by omega)
  refine ⟨?_,?_,by omega,?_,?_⟩
  · rw [Nat.add_mul_mod_self_right]
  · funext j
    unfold history
    exact (old _ (by omega) (by omega)).trans (old _ (by omega) (by omega)).symm
  · rw [show a+i*m+((q-i)*m+1) = n+t by omega, here]
    exact out
  · intro j hj
    exact (old _ (by omega) (by omega)).trans here.symm

/-- For any positive modulus the displayed waits are pairwise distinct. -/
theorem distinct_waits {q i j m : Nat} (hm : 0 < m) (hij : i < j) (hj : j ≤ q) :
    (q-j)*m+1 < (q-i)*m+1 := by
  exact Nat.succ_lt_succ (Nat.mul_lt_mul_of_pos_right (by omega) hm)

/-- Every prescribed positive first-exit time occurs arbitrarily late. -/
theorem every_wait (B t : Nat) (ht : 0 < t) :
    ∃ n : Nat, B ≤ n ∧ ExitAt n t := by
  obtain ⟨n,hn,states⟩ := many_exits B 0 1 (t-1)
  have first := (states 0 (Nat.zero_le _)).2.2
  refine ⟨n,hn,?_⟩
  simpa [Nat.sub_add_cancel ht] using first

/-- Every natural-valued first-exit predictor using only this observation
has arbitrarily large absolute error after any starting threshold. -/
theorem unbounded_error (B w m R : Nat) (hm : 0 < m)
    (predict : Nat → (Nat → Int) → Nat) :
    ∃ n t : Nat, B+w ≤ n ∧ ExitAt n t ∧
      (predict (n%m) (history w n) + R < t ∨ t + R < predict (n%m) (history w n)) := by
  let q := 2*R+1
  have large : 2*R < q*m := by
    have := Nat.le_mul_of_pos_right q hm
    unfold q at *
    omega
  obtain ⟨a,ha,states⟩ := many_exits B w m q
  have first : ExitAt a (q*m+1) := by simpa using (states 0 (Nat.zero_le _)).2.2
  obtain ⟨res,past,last⟩ := states q (Nat.le_refl q)
  have finalStep : ExitAt (a+q*m) 1 := by simpa using last
  by_cases low : predict (a%m) (history w a) + R < q*m+1
  · exact ⟨a,q*m+1,ha,first,Or.inl low⟩
  · refine ⟨a+q*m,1,by omega,finalStep,Or.inr ?_⟩
    rw [res, past]
    omega

#print axioms many_exits
#print axioms distinct_waits
#print axioms every_wait
#print axioms unbounded_error
end MertensGaps

/- Tiles.lean -/

/-!
# Aligned tiles of the Möbius increments

Cell number j, starting at zero, displays μ(j+1). A length-L tile with index
k occupies cells L*k through L*k+L−1. A recursive Hilbert traversal uses
L = 4^r cells for a sub-square of side 2^r. The statements below concern
those index intervals, independently of any geometric placement.
-/

namespace MertensGaps

/-- The first full tile strictly after n starts no later than n + L. -/
theorem next_boundary (n L : Nat) (hL : 0 < L) :
    n < L*(n/L + 1) ∧ L*(n/L + 1) ≤ n + L := by
  have decomp := Nat.mod_add_div n L
  have bound := Nat.mod_lt n hL
  rw [Nat.mul_add, Nat.mul_one]
  omega

/-- A plateau of length 2L contains a complete aligned tile of L zero steps. -/
theorem aligned_flat_tile (B L : Nat) (hL : 0 < L) :
    ∃ k : Nat, B ≤ L*k ∧ Plateau (L*k) L ∧
      ∀ i : Nat, 1 ≤ i → i ≤ L → mu (L*k+i) = 0 := by
  obtain ⟨n, hn, plateau⟩ := long_plateaus B (L+L)
  let k := n/L + 1
  have bound : n < L*k ∧ L*k ≤ n+L := next_boundary n L hL
  have same (i : Nat) (hi : i ≤ L) : M (L*k+i) = M n := by
    have e := plateau (L*k+i-n) (by omega)
    rw [Nat.add_sub_cancel' (by omega : n ≤ L*k+i)] at e
    exact e
  refine ⟨k, by omega, ?_, ?_⟩
  · intro i hi
    exact (same i hi).trans (same 0 (by omega)).symm
  · intro i hi hle
    cases i with
    | zero => omega
    | succ i =>
      have eq := increment (L*k+i)
      rw [Nat.add_assoc, same (i+1) hle, same i (by omega)] at eq
      omega

/-- All offsets 4,8,...,L are forced zeros in every tile aligned to 4. -/
theorem aligned_four (L k : Nat) (hd : 4 ∣ L) (i : Nat)
    (hi : 1 ≤ i) (h4 : 4 ∣ i) : mu (L*k+i) = 0 := by
  apply (mu_zero_iff (by omega : 0 < L*k+i)).mpr
  exact ⟨2, by decide, Nat.dvd_add (Nat.dvd_trans hd (Nat.dvd_mul_right L k)) h4⟩

theorem aligned_zero_step (L k : Nat) (hL : 0 < L) (hd : 4 ∣ L) :
    ∃ i : Nat, 1 ≤ i ∧ i ≤ L ∧ mu (L*k+i) = 0 :=
  ⟨L, hL, Nat.le_refl _, aligned_four L k hd L hL hd⟩

/-- Arbitrarily late tiles also contain both a zero step and a jump:
choose a late prime and take the tile containing its cell. -/
theorem aligned_mixed_tile (B L : Nat) (hL : 0 < L) (hd : 4 ∣ L) :
    ∃ k : Nat, B ≤ L*k ∧
      (∃ i : Nat, 1 ≤ i ∧ i ≤ L ∧ mu (L*k+i) = 0) ∧
      (∃ j : Nat, 1 ≤ j ∧ j ≤ L ∧ mu (L*k+j) ≠ 0) := by
  obtain ⟨p, hp, prime⟩ := later_prime (B+L)
  cases p with
  | zero => omega
  | succ n =>
    let k := n/L
    have decomp : n%L + L*k = n := Nat.mod_add_div n L
    have rem := Nat.mod_lt n hL
    refine ⟨k, by omega, aligned_zero_step L k hL hd, n%L+1, by omega, by omega, ?_⟩
    rw [show L*k+(n%L+1) = n+1 by omega]
    have jump := jump_at_prime n prime
    have inc := increment n
    omega

/-- In a Hilbert block of level r ≥ 1, every fourth cell is flat.
Entirely flat blocks occur beyond every threshold. All-jump blocks are impossible. -/
theorem hilbert_tiles (B r : Nat) (hr : 1 ≤ r) :
    (∃ k : Nat, B ≤ 4^r*k ∧ Plateau (4^r*k) (4^r) ∧
      ∀ i : Nat, 1 ≤ i → i ≤ 4^r → mu (4^r*k+i) = 0) ∧
    (∀ k j : Nat, j < 4^(r-1) → mu (4^r*k+4*(j+1)) = 0) ∧
    ¬ ∃ k : Nat, ∀ i : Nat, 1 ≤ i → i ≤ 4^r → mu (4^r*k+i) ≠ 0 := by
  have hL : 0 < 4^r := Nat.pow_pos (by decide)
  have hd : 4 ∣ 4^r := by
    cases r with
    | zero => omega
    | succ r => rw [Nat.pow_succ']; exact Nat.dvd_mul_right _ _
  refine ⟨aligned_flat_tile B _ hL, ?_, ?_⟩
  · intro k j _
    exact aligned_four _ _ hd _ (by omega) (Nat.dvd_mul_right _ _)
  · rintro ⟨k, h⟩
    obtain ⟨i, hi, hle, hit⟩ := aligned_zero_step _ k hL hd
    exact h i hi hle hit

#print axioms MertensGaps.aligned_flat_tile
#print axioms MertensGaps.aligned_zero_step
#print axioms MertensGaps.aligned_mixed_tile
#print axioms MertensGaps.hilbert_tiles
end MertensGaps

/- Signed.lean -/
namespace MertensGaps
/-- First exit from the open interval of radius d, centered at M n. -/
def Reaches (d n t : Nat) : Prop :=
  0 < t ∧ d ≤ (M (n+t) - M n).natAbs ∧
  ∀ i ∈ List.range t, (M (n+i) - M n).natAbs < d

/-- Keep the next w jump locations and erase their signs. -/
def unsigned (n w : Nat) := (List.range w).map fun i => (mu (n+i+1)).natAbs

set_option maxHeartbeats 8000000
set_option maxRecDepth 8192
theorem same_support :
    5 % 72 = 77 % 72 ∧ M 5 = -2 ∧ M 77 = -2 ∧
    unsigned 5 16 = unsigned 77 16 ∧ Reaches 2 5 26 ∧ Reaches 2 77 2 := by
  unfold Reaches
  decide +kernel

#print axioms same_support
end MertensGaps

/- Dilation.lean -/

/-!
Compare M with its dyadic dilation by studying D(n) = 4M(n) − M(⌊n/2⌋).
The even jump criterion reduces to squarefreeness at the *half* index.
The construction below shows that arbitrarily long plateaus persist.

This file includes the required Mertens definitions.
-/
namespace MertensGaps

def D (n : Nat) : Int := 4 * M n - M (n/2)

theorem odd_step (k : Nat) :
    D (2*k+1) - D (2*k) = 4 * mu (2*k+1) := by
  unfold D
  rw [show (2*k+1)/2 = k by omega, show 2*k/2 = k by omega]
  have := increment (2*k)
  omega

theorem even_step (k : Nat) :
    D (2*(k+1)) - D (2*k+1) = 4 * mu (2*(k+1)) - mu (k+1) := by
  unfold D
  rw [show 2*(k+1)/2 = k+1 by omega, show (2*k+1)/2 = k by omega,
    show 2*(k+1) = 2*k+1+1 by omega]
  have := increment (2*k+1)
  have := increment k
  omega

theorem odd_jump (k : Nat) : D (2*k+1) ≠ D (2*k) ↔ mu (2*k+1) ≠ 0 := by
  have := odd_step k
  omega

theorem mu_bound (k : Nat) : -1 ≤ mu k ∧ mu k ≤ 1 := by
  unfold mu
  split
  · omega
  · split <;> omega

theorem even_jump (k : Nat) :
    D (2*(k+1)) ≠ D (2*k+1) ↔ mu (2*(k+1)) ≠ 0 ∨ mu (k+1) ≠ 0 := by
  have := even_step k
  have := mu_bound (k+1)
  omega

/-- Every square divisor of k+1 survives doubling. -/
theorem even_jump_iff_half (k : Nat) :
    D (2*(k+1)) ≠ D (2*k+1) ↔ mu (k+1) ≠ 0 := by
  rw [even_jump]
  constructor
  · rintro (step | step)
    · intro h
      obtain ⟨d,hd,dvd⟩ := (mu_zero_iff (by omega : 0 < k+1)).mp h
      exact step ((mu_zero_iff (by omega : 0 < 2*(k+1))).mpr
        ⟨d,hd,Nat.dvd_trans dvd (Nat.dvd_mul_left _ _)⟩)
    · exact step
  · exact Or.inr

theorem eight_flat (k : Nat) : D (8*(k+1)) = D (8*(k+1)-1) := by
  let j := 4*(k+1)-1
  have eq : j+1 = 4*(k+1) := by unfold j; omega
  have z : mu (j+1) = 0 := by
    rw [eq]
    exact (mu_zero_iff (by omega)).mpr ⟨2,by omega,Nat.dvd_mul_right 4 _⟩
  rw [show 8*(k+1)-1 = 2*j+1 by omega, show 8*(k+1) = 2*(j+1) by omega]
  exact Classical.byContradiction (fun h => ((even_jump_iff_half j).mp h) z)

theorem four_opens : M 4 = M 3 ∧ D 4 - D 3 = 1 := by decide

/-- Odd divisors survive halving. Subtract c·(2x) from (2c+1)·x. -/
theorem halve_odd {s x c : Nat} (odd : s = 2*c+1) (h : s ∣ 2*x) : s ∣ x := by
  have left := Nat.dvd_trans h (Nat.dvd_mul_left (2*x) c)
  have equal : c*(2*x)+x = s*x := by rw [odd]; grind
  apply (Nat.dvd_add_iff_right left).mpr
  rw [equal]
  exact Nat.dvd_mul_right _ _

/-- Start with an even period and base. Each new d = A·P + 1 is odd.
Thus the witness d² for a covered even index also covers its half. -/
theorem odd_square_block (B w : Nat) :
    ∃ n P : Nat, B ≤ n ∧ 2 ∣ n ∧ 0 < P ∧ 2 ∣ P ∧
      ∀ i : Nat, 1 ≤ i → i ≤ w →
        ∃ d c : Nat, 2 ≤ d ∧ d*d = 2*c+1 ∧ d*d ∣ n+i ∧ d*d ∣ P := by
  induction w with
  | zero =>
    exact ⟨2*B, 2, by omega, Nat.dvd_mul_right _ _, by omega, Nat.dvd_refl _,
      by intro i hi h; omega⟩
  | succ w ih =>
    obtain ⟨n,P,hn,en,hP,eP,block⟩ := ih
    let A := n + (w+1)
    let d := A*P+1
    let s := P*(A*A*(A*P+2))
    have hA : 0 < A := by unfold A; omega
    have hd : 2 ≤ d := by have := Nat.mul_pos hA hP; unfold d; omega
    have old : P ∣ s := Nat.dvd_mul_right _ _
    have endpt : n+s+(w+1) = A*(d*d) := by
      have e : A+s = A*(d*d) := by unfold s d; grind
      unfold A at *
      omega
    refine ⟨n+s, P*(d*d), by omega, Nat.dvd_add en (Nat.dvd_trans eP old),
      Nat.mul_pos hP (Nat.mul_pos (by omega) (by omega)),
      Nat.dvd_trans eP (Nat.dvd_mul_right _ _), ?_⟩
    intro i hi hw
    by_cases last : i = w+1
    · subst i
      rw [endpt]
      have even : 2 ∣ A*P*(A*P+2) :=
        Nat.dvd_trans (Nat.dvd_trans eP (Nat.dvd_mul_left _ _)) (Nat.dvd_mul_right _ _)
      obtain ⟨c,hc⟩ := even
      refine ⟨d,c,hd,?_,Nat.dvd_mul_left _ _,Nat.dvd_mul_left _ _⟩
      rw [← hc]
      unfold d
      grind
    · obtain ⟨r,c,hr,e,hri,hrp⟩ := block i hi (by omega)
      rw [show n+s+i = n+i+s by omega]
      exact ⟨r,c,hr,e,Nat.dvd_add hri (Nat.dvd_trans hrp old),
        Nat.dvd_trans hrp (Nat.dvd_mul_right _ _)⟩

/-- The two summands stay constant simultaneously throughout the block. -/
theorem dilation_plateaus (B w : Nat) :
    ∃ n : Nat, B ≤ n ∧ ∀ i ≤ w, D (n+i) = D n := by
  obtain ⟨n,_,hn,en,_,_,block⟩ := odd_square_block B w
  obtain ⟨a,rfl⟩ := en
  refine ⟨2*a,hn,?_⟩
  intro i hi
  induction i with
  | zero => rfl
  | succ i ih =>
    obtain ⟨d,c,hd,odd,dvd,_⟩ := block (i+1) (by omega) hi
    have last := ih (by omega)
    by_cases even : i%2 = 0
    · let k := a+i/2
      have now : 2*a+(i+1) = 2*k+1 := by unfold k; omega
      have prev : 2*a+i = 2*k := by unfold k; omega
      rw [now] at dvd ⊢
      rw [prev] at last
      have z := (mu_zero_iff (by omega : 0 < 2*k+1)).mpr ⟨d,hd,dvd⟩
      have := odd_step k
      omega
    · let k := a+i/2
      have now : 2*a+(i+1) = 2*(k+1) := by unfold k; omega
      have prev : 2*a+i = 2*k+1 := by unfold k; omega
      rw [now] at dvd ⊢
      rw [prev] at last
      have z := (mu_zero_iff (by omega : 0 < k+1)).mpr ⟨d,hd,halve_odd odd dvd⟩
      have same : D (2*(k+1)) = D (2*k+1) :=
        Classical.byContradiction (fun h => ((even_jump_iff_half k).mp h) z)
      exact same.trans last

#print axioms odd_jump
#print axioms even_jump
#print axioms even_jump_iff_half
#print axioms eight_flat
#print axioms four_opens
#print axioms dilation_plateaus
end MertensGaps

namespace MertensGaps

def control (n : Nat) : Int := 2 * M n - M (n/2)

/-- The two dilation filters have exactly the same flat steps at every index. -/
theorem indistinguishable_support (n : Nat) :
    D (n+1) = D n ↔ control (n+1) = control n := by
  unfold D control
  by_cases h : (n+1)/2 = n/2
  · rw [h]
    omega
  · rw [show (n+1)/2 = n/2+1 by omega]
    have := increment (n/2)
    have := mu_bound (n/2+1)
    omega

#print axioms indistinguishable_support
end MertensGaps

/- Hyperbola.lean -/

/-!
Finite hyperbola transform. All identities in this file concern finite sums.

For a coefficient sequence f, partialSum f n = ∑_{j=1}^n f(j).
The divisor sum is written with the complementary divisor, as in the
Dirichlet convolution of the constant sequence 1 with f.
-/
namespace FiniteHyperbola

def partialSum (f : Nat → Int) : Nat → Int
  | 0 => 0
  | n+1 => partialSum f n + f (n+1)

def divisorSum (f : Nat → Int) (n : Nat) : Int :=
  partialSum (fun d => if d ∣ n then f (n / d) else 0) n

def transfer (F : Nat → Int) (n : Nat) : Int :=
  partialSum (fun d => F (n / d)) n

def unitCoeff (n : Nat) : Int := if n = 1 then 1 else 0

def stepOne (n : Nat) : Int := if n = 0 then 0 else 1

theorem prefix_add (a b : Nat → Int) (n : Nat) :
    partialSum (fun k => a k + b k) n = partialSum a n + partialSum b n := by
  induction n with
  | zero => rfl
  | succ n ih =>
    simp only [partialSum, ih]
    omega

theorem single_step (f : Nat → Int) (n d : Nat) :
    partialSum f ((n+1)/d) =
      partialSum f (n/d) + (if d ∣ n+1 then f ((n+1)/d) else 0) := by
  by_cases hd : d ∣ n+1
  · rw [if_pos hd, Nat.succ_div_of_dvd hd, partialSum]
  · have e : (n+1)/d = n/d := by rw [Nat.succ_div, if_neg hd, Nat.add_zero]
    rw [if_neg hd, e, Int.add_zero]

theorem transfer_step (f : Nat → Int) (n : Nat) :
    transfer (partialSum f) (n+1) =
      transfer (partialSum f) n + divisorSum f (n+1) := by
  have shift : (fun d => partialSum f ((n+1)/d)) =
      (fun d => partialSum f (n/d) + (if d ∣ n+1 then f ((n+1)/d) else 0)) := by
    funext d
    exact single_step f n d
  unfold transfer divisorSum
  rw [shift, prefix_add (fun d => partialSum f (n/d))
      (fun d => if d ∣ n+1 then f ((n+1)/d) else 0) (n+1)]
  have pad : partialSum (fun d => partialSum f (n/d)) (n+1) =
      partialSum (fun d => partialSum f (n/d)) n := by
    rw [partialSum, Nat.div_eq_of_lt (by omega : n < n+1), partialSum, Int.add_zero]
  rw [pad]

/-- For every sequence f and every finite cutoff. -/
theorem hyperbola (f : Nat → Int) (N : Nat) :
    transfer (partialSum f) N = partialSum (divisorSum f) N := by
  induction N with
  | zero => rfl
  | succ n ih => rw [transfer_step, ih, partialSum]

theorem prefix_unit (n : Nat) : partialSum unitCoeff n = stepOne n := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [partialSum, ih]
    cases n with
    | zero => rfl
    | succ k => simp [unitCoeff, stepOne]

/-- An equivalence at each finite cutoff. The cancellation hypothesis
can be discharged separately for any chosen coefficient sequence. -/
theorem inverse_iff (f : Nat → Int) (N : Nat) :
    (∀ n ≤ N, transfer (partialSum f) n = stepOne n) ↔
    (∀ n ≤ N, divisorSum f n = unitCoeff n) := by
  constructor
  · intro h n hn
    cases n with
    | zero => rfl
    | succ k =>
      have left := h k (by omega)
      have right := h (k+1) hn
      rw [transfer_step, ← prefix_unit, partialSum] at right
      rw [← prefix_unit] at left
      omega
  · intro h n hn
    rw [hyperbola, ← prefix_unit]
    induction n with
    | zero => rfl
    | succ n ih =>
      rw [partialSum, partialSum, h (n+1) hn, ih (by omega)]

theorem transfer_of_cancellation (f : Nat → Int)
    (cancel : ∀ n : Nat, divisorSum f n = unitCoeff n)
    (N : Nat) (hN : 0 < N) : transfer (partialSum f) N = 1 := by
  have h := (inverse_iff f N).mpr (fun n _ => cancel n) N (Nat.le_refl _)
  simpa [stepOne, Nat.ne_of_gt hN] using h

/-- The arithmetic Möbius function by its Dirichlet inverse definition.
This file establishes existence and uniqueness on positive indices.
It does not prove equivalence with the prime-count implementation in
Mertens.lean, which can be checked independently of this file. -/
def mobius : Nat → Int
  | 0 => 0
  | n+1 => unitCoeff (n+1) - partialSum
      (fun d => if 1 < d ∧ d ∣ n+1 then mobius ((n+1)/d) else 0) (n+1)
termination_by n => n
decreasing_by exact Nat.div_lt_self (by omega) (by omega)

theorem split_first (f : Nat → Int) (n : Nat) :
    partialSum f (n+1) =
      f 1 + partialSum (fun d => if 1 < d then f d else 0) (n+1) := by
  induction n with
  | zero => simp [partialSum]
  | succ k ih =>
    rw [partialSum, ih, partialSum.eq_2 _ (k+1), if_pos (by omega : 1 < k+1+1)]
    omega

theorem divisor_split (f : Nat → Int) (n : Nat) :
    divisorSum f (n+1) =
      f (n+1) + partialSum
        (fun d => if 1 < d ∧ d ∣ n+1 then f ((n+1)/d) else 0) (n+1) := by
  unfold divisorSum
  rw [split_first]
  simp
  congr 1
  funext d
  by_cases h : 1 < d <;> simp [h]

theorem mobius_cancel (n : Nat) : divisorSum mobius n = unitCoeff n := by
  cases n with
  | zero => rfl
  | succ k =>
    rw [divisor_split, mobius]
    omega

theorem mobius_unique (f : Nat → Int) (hf : f 0 = 0)
    (cancel : ∀ n : Nat, divisorSum f n = unitCoeff n) : f = mobius := by
  funext n
  induction n using Nat.strongRecOn with
  | ind n ih =>
    cases n with
    | zero => rw [hf, mobius]
    | succ k =>
      have equal : (fun d => if 1 < d ∧ d ∣ k+1 then f ((k+1)/d) else 0) =
          (fun d => if 1 < d ∧ d ∣ k+1 then mobius ((k+1)/d) else 0) := by
        funext d
        by_cases h : 1 < d ∧ d ∣ k+1
        · rw [if_pos h, if_pos h, ih _ (Nat.div_lt_self (by omega) h.1)]
        · rw [if_neg h, if_neg h]
      have h := cancel (k+1)
      rw [divisor_split, equal] at h
      rw [mobius]
      omega

/-- The finite hyperbola relation for the summatory Dirichlet inverse. -/
theorem mertens_transfer (N : Nat) (hN : 0 < N) :
    transfer (partialSum mobius) N = 1 :=
  transfer_of_cancellation mobius mobius_cancel N hN

#print axioms hyperbola
#print axioms inverse_iff
#print axioms transfer_of_cancellation
#print axioms mobius_unique
#print axioms mertens_transfer
end FiniteHyperbola
