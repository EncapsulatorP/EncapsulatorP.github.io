import Std

/-!
# Odd reciprocal sums and concrete exit witnesses
Zolton & ChatGPT (Codex) · 2 January 2027
-/
namespace ExitWitness

def target : Rat := 97839416896 / 1000000000000

def mass : List Nat → Rat
  | [] => 0
  | x :: xs => (x : Rat)⁻¹ + mass xs

def den : List Nat → Nat
  | [] => 1
  | x :: xs => x * den xs

def num : List Nat → Nat
  | [] => 0
  | x :: xs => den xs + x * num xs

theorem den_odd (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1) : den xs % 2 = 1 := by
  induction xs with
  | nil => rfl
  | cons x xs ih =>
    rw [den, Nat.mul_mod, h x (by simp), ih (fun a ha => h a (by simp [ha]))]

theorem scaled (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1) :
    (den xs : Rat) * mass xs = num xs := by
  induction xs with
  | nil => simp [den, mass, num]
  | cons x xs ih =>
    have hx : x % 2 = 1 := h x (by simp)
    have nz : (x : Rat) ≠ 0 := by
      intro hz
      have : x = 0 := (Rat.natCast_inj (b := 0)).mp (by simpa using hz)
      omega
    have step := ih (fun a ha => h a (by simp [ha]))
    rw [den, mass, num, Rat.natCast_add, Rat.natCast_mul, Rat.natCast_mul, Rat.mul_add,
      Rat.mul_assoc (x : Rat) (den xs : Rat) (mass xs), step,
      Rat.mul_comm (x : Rat) (den xs : Rat), Rat.mul_assoc, Rat.mul_inv_cancel _ nz,
      Rat.mul_one]

theorem target_scaled :
    target * ((15625000000 : Nat) : Rat) = ((1528740889 : Nat) : Rat) := by decide +kernel

/-- An even denominator and an odd numerator preclude an exact hit. -/
theorem cross_neq (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1)
    (p q : Nat) (hp : p % 2 = 1) (hq : q % 2 = 0) :
    den xs * p ≠ num xs * q := by
  intro cross
  have parity : den xs * p % 2 = num xs * q % 2 := congrArg (· % 2) cross
  rw [Nat.mul_mod, Nat.mul_mod (num xs) q, hp, hq, den_odd xs h] at parity
  simp at parity

theorem never_exact (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1) : mass xs ≠ target := by
  intro same
  have heq := scaled xs h
  rw [same] at heq
  apply cross_neq xs h 1528740889 15625000000 (by decide) (by decide)
  apply Rat.natCast_inj.mp
  rw [Rat.natCast_mul, Rat.natCast_mul, ← target_scaled, ← Rat.mul_assoc, heq]

/-- At least one unit of separation after clearing denominators.
This bound is conditional on the actual product of odd visits. -/
theorem separation (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1)
    (p q : Nat) (hp : p % 2 = 1) (hq : q % 2 = 0) (pos : 0 < q)
    (d : Rat) (hd : d * (q : Rat) = p) :
    let gap := (1 : Rat) / ((den xs : Rat) * q)
    d + gap ≤ mass xs ∨ mass xs + gap ≤ d := by
  have odd := den_odd xs h
  have dv : 0 < (den xs : Rat) := Rat.natCast_pos.mpr (by omega)
  have pv := Rat.mul_pos dv (Rat.natCast_pos.mpr pos)
  have cm : mass xs * ((den xs : Rat) * q) = ((num xs * q : Nat) : Rat) := by
    rw [← Rat.mul_assoc, Rat.mul_comm (mass xs), scaled xs h, Rat.natCast_mul]
  have cd : d * ((den xs : Rat) * q) = ((den xs * p : Nat) : Rat) := by
    rw [Rat.mul_comm (den xs : Rat), ← Rat.mul_assoc, hd, Rat.mul_comm, Rat.natCast_mul]
  have lift (u v : Nat) (e : u < v) : (u : Rat) + 1 ≤ v := by
    have z := Rat.natCast_le_natCast.mpr (show u + 1 ≤ v from e)
    rw [Rat.natCast_add] at z
    exact z
  rcases Nat.lt_or_gt_of_ne (cross_neq xs h p q hp hq) with lo | hi
  · left
    apply Rat.le_of_mul_le_mul_right (hc := pv)
    rw [Rat.add_mul, Rat.div_mul_cancel (Rat.ne_of_gt pv), cm, cd]
    exact lift _ _ lo
  · right
    apply Rat.le_of_mul_le_mul_right (hc := pv)
    rw [Rat.add_mul, Rat.div_mul_cancel (Rat.ne_of_gt pv), cm, cd]
    exact lift _ _ hi

theorem decimal_separation (xs : List Nat) (h : ∀ x ∈ xs, x % 2 = 1) :
    let gap := (1 : Rat) / ((den xs : Rat) * 15625000000)
    target + gap ≤ mass xs ∨ mass xs + gap ≤ target := by
  exact separation xs h 1528740889 15625000000 (by decide) (by decide) (by decide)
    target target_scaled

/-- A pair (x,k) records one odd state and the number of halvings after 3x+1. -/
abbrev Trace := List (Nat × Nat)

def states (p : Trace) : List Nat := p.map Prod.fst

def Valid (p : Trace) : Prop :=
  p ≠ [] ∧
  (∀ t ∈ p, t.1 > 1 ∧ t.1 % 2 = 1 ∧ t.2 > 0) ∧
  p.map (fun (x,_) => 3*x+1) =
    List.zipWith (fun y k => y * (2^k : Nat)) ((states p).tail ++ [1]) (p.map Prod.snd)

instance (p : Trace) : Decidable (Valid p) := by
  unfold Valid
  infer_instance

def visits (p : List Trace) := (p.map states).flatten

def Hit (p : List Trace) (seeds exits : List Nat) (lower upper : Rat) : Prop :=
  p.map (fun a => (states a).headD 0) = seeds ∧
  p.map (fun a => (states a).getLastD 0) = exits ∧
  (∀ a ∈ p, Valid a) ∧
  (visits p).Nodup ∧
  lower < mass (visits p) - target ∧ mass (visits p) - target < upper

instance (p : List Trace) (seeds exits : List Nat) (l u : Rat) : Decidable (Hit p seeds exits l u) := by
  unfold Hit
  infer_instance

/-- The same bound applies to any family of valid traces, with or without overlap. -/
theorem flight_separation (p : List Trace) (h : ∀ a ∈ p, Valid a) :
    let gap := (1 : Rat) / ((den (visits p) : Rat) * 15625000000)
    target + gap ≤ mass (visits p) ∨ mass (visits p) + gap ≤ target := by
  apply decimal_separation
  intro x hx
  obtain ⟨xs, hxs, hmem⟩ := List.mem_flatten.mp hx
  obtain ⟨t, ht, rfl⟩ := List.mem_map.mp hxs
  obtain ⟨a, ha, rfl⟩ := List.mem_map.mp hmem
  exact ((h t ht).2.1 a ha).2.1

set_option maxHeartbeats 1000000
set_option maxRecDepth 4096

def triple : List Trace := [
  [
    (21,6)],
  [
    (75,1), (113,2), (85,8)],
  [
    (1365,12)]]

theorem triple_hit :
    Hit triple [21, 75, 1365] [21, 85, 1365]
      (-15540171807 / 1000000000000) (-15540171806 / 1000000000000) := by decide +kernel

def quart1365 : List Trace := [
  [
    (21,6)],
  [
    (28097,2), (21073,2), (15805,3), (5927,1), (8891,1), (13337,2),
    (10003,1), (15005,3), (5627,1), (8441,2), (6331,1), (9497,2),
    (7123,1), (10685,3), (4007,1), (6011,1), (9017,2), (6763,1),
    (10145,2), (7609,2), (5707,1), (8561,2), (6421,6), (301,3),
    (113,2), (85,8)],
  [
    (105385,2), (79039,1), (118559,1), (177839,1), (266759,1), (400139,1),
    (600209,2), (450157,3), (168809,2), (126607,1), (189911,1), (284867,1),
    (427301,4), (80119,1), (120179,1), (180269,3), (67601,2), (50701,3),
    (19013,4), (3565,3), (1337,2), (1003,1), (1505,2), (1129,2),
    (847,1), (1271,1), (1907,1), (2861,3), (1073,2), (805,4),
    (151,1), (227,1), (341,10)],
  [
    (1365,12)]]

theorem quart1365_hit :
    Hit quart1365 [21, 28097, 105385, 1365] [21, 85, 341, 1365]
      (-4595 / 1000000000000) (-4594 / 1000000000000) := by decide +kernel

def quart5461 : List Trace := [
  [
    (21,6)],
  [
    (119943,1), (179915,1), (269873,2), (202405,4), (37951,1), (56927,1),
    (85391,1), (128087,1), (192131,1), (288197,4), (54037,6), (2533,4),
    (475,1), (713,2), (535,1), (803,1), (1205,5), (113,2),
    (85,8)],
  [
    (120227,1), (180341,5), (16907,1), (25361,2), (19021,3), (7133,3),
    (2675,1), (4013,3), (1505,2), (1129,2), (847,1), (1271,1),
    (1907,1), (2861,3), (1073,2), (805,4), (151,1), (227,1),
    (341,10)],
  [
    (116501,6), (5461,14)]]

theorem quart5461_hit :
    Hit quart5461 [21, 119943, 120227, 116501] [21, 85, 341, 5461]
      (344 / 1000000000000) (345 / 1000000000000) := by decide +kernel

def both : List Trace := [
  [
    (21,6)],
  [
    (106701,3), (40013,3), (15005,3), (5627,1), (8441,2), (6331,1),
    (9497,2), (7123,1), (10685,3), (4007,1), (6011,1), (9017,2),
    (6763,1), (10145,2), (7609,2), (5707,1), (8561,2), (6421,6),
    (301,3), (113,2), (85,8)],
  [
    (74007,1), (111011,1), (166517,5), (15611,1), (23417,2), (17563,1),
    (26345,2), (19759,1), (29639,1), (44459,1), (66689,2), (50017,2),
    (37513,2), (28135,1), (42203,1), (63305,2), (47479,1), (71219,1),
    (106829,3), (40061,3), (15023,1), (22535,1), (33803,1), (50705,2),
    (38029,3), (14261,5), (1337,2), (1003,1), (1505,2), (1129,2),
    (847,1), (1271,1), (1907,1), (2861,3), (1073,2), (805,4),
    (151,1), (227,1), (341,10)],
  [
    (1365,12)],
  [
    (103555,1), (155333,4), (29125,4), (5461,14)]]

theorem both_hit :
    Hit both [21, 106701, 74007, 1365, 103555] [21, 85, 341, 1365, 5461]
      (675 / 1000000000000) (676 / 1000000000000) := by decide +kernel

def shortBoth : List Trace := [
  [
    (21,6)],
  [
    (24013,3), (9005,3), (3377,2), (2533,4), (475,1), (713,2),
    (535,1), (803,1), (1205,5), (113,2), (85,8)],
  [
    (18061,3), (6773,5), (635,1), (953,2), (715,1), (1073,2),
    (805,4), (151,1), (227,1), (341,10)],
  [
    (1365,12)],
  [
    (29125,4), (5461,14)]]

theorem shortBoth_hit :
    Hit shortBoth [21, 24013, 18061, 1365, 29125] [21, 85, 341, 1365, 5461]
      (-6321 / 1000000000000) (-6320 / 1000000000000) := by decide +kernel

#print axioms never_exact
#print axioms separation
#print axioms decimal_separation
#print axioms flight_separation
#print axioms triple_hit
#print axioms quart1365_hit
#print axioms quart5461_hit
#print axioms both_hit
#print axioms shortBoth_hit

/-!
An extension to arbitrarily many disjoint flights.
Start at q₁₇. Each new exit q has a one-visit flight with 3q+1 = 2^k.
-/

def extra : Nat → Nat → Nat → List Trace
  | 0, _, _ => []
  | r+1, q, k => [(q,k)] :: extra r (4*q+1) (k+2)

theorem visits_extra (r q k : Nat) :
    visits (extra (r+1) q k) = q :: visits (extra r (4*q+1) (k+2)) := by
  rfl

theorem extra_cert (r q k : Nat) (hq : 1 < q) (ho : q % 2 = 1)
    (hk : 0 < k) (he : 3*q + 1 = 2^k) :
    let f := extra r q k
    f.length = r ∧
    (∀ t ∈ f, Valid t) ∧
    (visits f).Nodup ∧
    (∀ x ∈ visits f, q ≤ x) ∧
    f.map (fun a => (states a).headD 0) = visits f ∧
    f.map (fun a => (states a).getLastD 0) = visits f := by
  induction r generalizing q k with
  | zero => simp [extra, visits]
  | succ r ih =>
    have next : 3*(4*q+1) + 1 = 2^(k+2) := by
      rw [Nat.pow_add, ← he]
      omega
    obtain ⟨hl, hv, hd, hu, hs, hx⟩ :=
      ih (4*q+1) (k+2) (by omega) (by omega) (by omega) next
    have one : Valid [(q,k)] := by
      simp [Valid, states, hq, ho, hk, he]
    dsimp only
    refine ⟨?_, ?_, ?_, ?_, ?_, ?_⟩
    · rw [extra, List.length_cons, hl]
    · intro t ht
      rw [extra, List.mem_cons] at ht
      rcases ht with rfl | ht
      · exact one
      · exact hv t ht
    · rw [visits_extra, List.nodup_cons]
      refine ⟨?_, hd⟩
      intro h
      have := hu q h
      omega
    · intro x h
      rw [visits_extra, List.mem_cons] at h
      rcases h with rfl | h
      · exact Nat.le_refl _
      · have := hu x h
        omega
    · rw [visits_extra, extra, List.map_cons, hs]
      rfl
    · rw [visits_extra, extra, List.map_cons, hx]
      rfl

theorem extra_bound (r q k : Nat) (hq : 0 < q) :
    0 ≤ mass (visits (extra r q k)) ∧
    (q : Rat) * mass (visits (extra r q k)) ≤ 4/3 := by
  induction r generalizing q k with
  | zero =>
    change (0 : Rat) ≤ 0 ∧ (q : Rat) * 0 ≤ 4/3
    rw [Rat.mul_zero]
    decide +kernel
  | succ r ih =>
    obtain ⟨hn, hb⟩ := ih (4*q+1) (k+2) (by omega)
    have hq' : 0 < (q : Rat) := Rat.natCast_pos.mpr hq
    have hq'' : 4 * (q : Rat) ≤ ((4*q+1 : Nat) : Rat) := by
      have h := Rat.natCast_le_natCast.mpr (show 4*q ≤ 4*q+1 by omega)
      rw [Rat.natCast_mul] at h
      exact h
    have h := Rat.le_trans (Rat.mul_le_mul_of_nonneg_right hq'' hn) hb
    rw [Rat.mul_assoc] at h
    rw [visits_extra, mass]
    refine ⟨Rat.add_nonneg (Rat.le_of_lt (Rat.inv_pos.mpr hq')) hn, ?_⟩
    rw [Rat.mul_add, Rat.mul_inv_cancel _ (Rat.ne_of_gt hq')]
    grind

theorem visits_append (p r : List Trace) : visits (p ++ r) = visits p ++ visits r := by
  simp only [visits, List.map_append, List.flatten_append]

theorem mass_append (a b : List Nat) : mass (a ++ b) = mass a + mass b := by
  induction a with
  | nil => simp [mass, Rat.zero_add]
  | cons x xs ih => rw [List.cons_append, mass, mass, ih, Rat.add_assoc]

def extra17 (r : Nat) := extra r 5726623061 34

theorem extra17_bound (r : Nat) :
    0 ≤ mass (visits (extra17 r)) ∧
    mass (visits (extra17 r)) ≤ 4 / (3 * 5726623061) ∧
    mass (visits (extra17 r)) < 233 / 1000000000000 := by
  obtain ⟨hn, hb⟩ := extra_bound r 5726623061 34 (by decide)
  change (5726623061 : Rat) * mass (visits (extra17 r)) ≤ 4/3 at hb
  refine ⟨hn, ?_⟩
  grind

theorem both_small : ∀ x ∈ visits both, x < 5726623061 := by decide +kernel

theorem arbitrary_size (r : Nat) :
    (both ++ extra17 r).length = 5+r ∧
    Hit (both ++ extra17 r)
      ([21,106701,74007,1365,103555] ++ visits (extra17 r))
      ([21,85,341,1365,5461] ++ visits (extra17 r))
      0 (1/1000000000) := by
  obtain ⟨hs, hx, hv, hd, hlo, hhi⟩ := both_hit
  have cert :
      (extra17 r).length = r ∧
      (∀ t ∈ extra17 r, Valid t) ∧
      (visits (extra17 r)).Nodup ∧
      (∀ x ∈ visits (extra17 r), 5726623061 ≤ x) ∧
      (extra17 r).map (fun a => (states a).headD 0) = visits (extra17 r) ∧
      (extra17 r).map (fun a => (states a).getLastD 0) = visits (extra17 r) :=
    extra_cert r 5726623061 34 (by decide) (by decide) (by decide) (by decide)
  obtain ⟨len, valid, nd, large, heads, lasts⟩ := cert
  refine ⟨?_, ?_, ?_, ?_, ?_, ?_⟩
  · rw [List.length_append, len]
    rfl
  · rw [List.map_append, hs, heads]
  · rw [List.map_append, hx, lasts]
  · intro t ht
    exact (List.mem_append.mp ht).elim (hv t) (valid t)
  · rw [visits_append, List.nodup_append]
    refine ⟨hd, nd, ?_⟩
    intro a ha b hb
    exact Nat.ne_of_lt (Nat.lt_of_lt_of_le (both_small a ha) (large b hb))
  · rw [visits_append, mass_append]
    obtain ⟨hn, _, hu⟩ := extra17_bound r
    grind

#print axioms extra_cert
#print axioms extra_bound
#print axioms extra17_bound
#print axioms arbitrary_size

end ExitWitness
