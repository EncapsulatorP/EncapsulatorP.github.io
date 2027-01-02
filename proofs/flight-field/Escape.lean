import ExitLaw
import ExitWitness
import ExitBound

/-!
# Moving the cut on a family of actual terminating odd flights
Zolton & ChatGPT (Codex) · 2 January 2027

The only census premise is a single-flight bound below 2^28. The proof
counts the visits before the *original* 2^26 cut. Every visit is measured
in the actual rational reciprocal mass from ExitWitness. No assumption
of termination outside the input flights or uniform randomness is used.
-/
namespace Escape
open ExitLaw ExitBound
open ExitWitness (mass)

structure Run where
  seed : Nat
  visits : List Nat
  exit : Nat
  valid : Flight seed visits exit

def states (rs : List Run) := (rs.map Run.visits).flatten
def exits (rs : List Run) := rs.map Run.exit
def early (xs : List Nat) := (xs.takeWhile (fun x => decide (67108865 ≤ x))).length
def count (rs : List Run) := (rs.map (fun r => early r.visits)).sum
def near (rs : List Run) : Prop :=
  ExitWitness.target - 1/1000 ≤ mass (states rs) ∧ mass (states rs) ≤ ExitWitness.target + 1/1000
def missing (rs : List Run) : Prop :=
  21 ∉ exits rs ∨ 85 ∉ exits rs ∨ 341 ∉ exits rs

def keys : List Nat := [21,85,341,1365,5461,21845,87381,349525,1398101,5592405,22369621,89478485]
def weight (z : Nat) : Nat :=
  if z = 21 then 47619047619047620 else
  if z = 85 then 33947596737810170 else
  if z = 341 then 24050693247415399 else
  if z = 1365 then 732600732600733 else
  if z = 5461 then 320460416763024 else
  if z = 21845 then 351970467991089 else
  if z = 87381 then 11444135452788 else
  if z = 349525 then 24805710442130 else
  if z = 1398101 then 1788140153281 else
  if z = 5592405 then 178813944985 else
  if z = 22369621 then 281084608260 else
  if z = 89478485 then 90803952812 else 0

/-- The measured premise. No bound on any high prefix is assumed. -/
def Census : Prop :=
  ∀ (x : Nat) (xs : List Nat) (z : Nat), Flight x xs z →
    x < 268435457 → z ≠ 5 → cost xs ≤ weight z

theorem positive {x xs z} (f : Flight x xs z) : ∀ n ∈ xs, 0 < n := by
  intro n hn
  obtain ⟨_,g⟩ := at_member f hn
  have := start_gt_one g
  omega

theorem high (x : Nat) (hx : 268435457 ≤ x) : charge x ≤ 3725290285 :=
  Nat.succ_le_succ (Nat.div_le_div_left hx (by decide : 0 < 268435457))

/-- As soon as the seed becomes small, its entire remaining cost is covered.
Until then each visited state contributes to the old prefix. -/
theorem shift (scan : Census) {x xs z} (f : Flight x xs z) (hz : z ≠ 5) :
    cost xs ≤ weight z + 3725290285 * early xs := by
  induction f with
  | @done x h =>
    by_cases b : x < 268435457
    · have := scan x [x] x (.done h) b hz
      omega
    · have := high x (by omega)
      have a : 67108865 ≤ x := by omega
      simp [early, cost, a]
      omega
  | @next x y xs z h f ih =>
    by_cases b : x < 268435457
    · have := scan x _ z (.next h f) b hz
      omega
    · have := high x (by omega)
      have a : early (x::xs) = early xs + 1 := by
        unfold early
        rw [List.takeWhile_cons_of_pos (by simp; omega), List.length_cons]
      have := ih hz
      rw [cost, a, Nat.mul_add]
      omega

def allowance (l : List Nat) := (l.map weight).sum
theorem pay (n : Nat) (l : List Nat) (h : n ∈ l) :
    allowance l = weight n + allowance (l.erase n) := by
  induction l with
  | nil => simp at h
  | cons x xs ih =>
    by_cases e : x = n
    · subst x; simp [allowance]
    · have := ih ((List.mem_cons.mp h).resolve_left (Ne.symm e))
      rw [List.erase_cons_tail (by simp [e])]
      simp only [allowance, List.map_cons, List.sum_cons] at *
      omega

theorem subset (l bag : List Nat) (uniq : l.Nodup)
    (cover : ∀ n ∈ l, weight n ≠ 0 → n ∈ bag) : allowance l ≤ allowance bag := by
  induction l generalizing bag with
  | nil => simp [allowance]
  | cons x xs ih =>
    obtain ⟨hn,hxs⟩ := List.nodup_cons.mp uniq
    by_cases e : weight x = 0
    · simpa [allowance,e] using ih bag hxs (fun n h => cover n (by simp [h]))
    · have h := pay x bag (cover x (by simp) e)
      have b := ih (bag.erase x) hxs (by
        intro n hm he
        have ne : n ≠ x := by intro heq; subst n; contradiction
        exact (List.mem_erase_of_ne ne).mpr (cover n (by simp [hm]) he))
      change weight x + allowance xs ≤ allowance bag
      omega

theorem supported {z : Nat} (h : weight z ≠ 0) : z ∈ keys := by
  by_cases a : z ∈ keys
  · exact a
  simp [keys] at a
  obtain ⟨h1,h2,h3,h4,h5,h6,h7,h8,h9,h10,h11,h12⟩ := a
  simp [weight,h1,h2,h3,h4,h5,h6,h7,h8,h9,h10,h11,h12] at h

theorem omitted {rs : List Run} (uniq : (exits rs).Nodup) (m : missing rs) :
    allowance (exits rs) ≤ 83010264662766892 := by
  have aux (q : Nat) (hn : q ∉ exits rs) :
      allowance (exits rs) ≤ allowance (keys.erase q) := by
    apply subset _ _ uniq
    intro n h e
    have ne : n ≠ q := by intro heq; subst n; contradiction
    exact (List.mem_erase_of_ne ne).mpr (supported e)
  rcases m with a|b|c
  · exact Nat.le_trans (aux 21 a) (by decide +kernel)
  · exact Nat.le_trans (aux 85 b) (by decide +kernel)
  · exact Nat.le_trans (aux 341 c) (by decide +kernel)

theorem join (xs ys : List Nat) : cost (xs ++ ys) = cost xs + cost ys := by
  induction xs <;> simp_all [cost, Nat.add_assoc]

theorem budget (scan : Census) (rs : List Run) (avoid : 5 ∉ exits rs) :
    cost (states rs) ≤ allowance (exits rs) + 3725290285 * count rs := by
  induction rs with
  | nil => simp [states,cost,allowance,exits,count]
  | cons r rs ih =>
    have a : 5 ≠ r.exit ∧ 5 ∉ exits rs := by simpa [exits] using avoid
    have := ih a.2
    have one := shift scan r.valid (Ne.symm a.1)
    change cost (r.visits ++ states rs) ≤
      weight r.exit + allowance (exits rs) + 3725290285 * (early r.visits + count rs)
    rw [join, Nat.mul_add]
    omega

theorem valid (rs : List Run) : ∀ n ∈ states rs, 0 < n := by
  intro n hn
  obtain ⟨xs,hx,hm⟩ := List.mem_flatten.mp hn
  obtain ⟨r,_,rfl⟩ := List.mem_map.mp hx
  exact positive r.valid n hm

theorem massCost (xs : List Nat) (h : ∀ n ∈ xs, 0 < n) :
    (unit : Rat) * mass xs ≤ (cost xs : Rat) ∧ 0 ≤ mass xs ∧
    (∀ y ∈ xs, (y : Rat)⁻¹ ≤ mass xs) := by
  induction xs with
  | nil => simp [cost,mass]; decide
  | cons x xs ih =>
    obtain ⟨ha,hb,hc⟩ := ih (fun n hn => h n (by simp [hn]))
    have hx := h x (by simp)
    have xp := Rat.natCast_pos.mpr hx
    have pos := Rat.inv_pos.mpr xp
    have one : (unit : Rat) * (x : Rat)⁻¹ ≤ (charge x : Rat) := by
      apply Rat.le_of_mul_le_mul_right _ xp
      rw [Rat.mul_assoc, Rat.inv_mul_cancel _ (Rat.ne_of_gt xp), Rat.mul_one, ← Rat.natCast_mul]
      exact Rat.natCast_le_natCast.mpr (Nat.le_of_lt (rounds_up x hx))
    rw [mass, cost, Rat.mul_add, Rat.natCast_add]
    refine ⟨Rat.le_trans (Rat.add_le_add_right.mpr one) (Rat.add_le_add_left.mpr ha), ?_, ?_⟩
    · grind
    · intro y hy
      rcases List.mem_cons.mp hy with rfl|ht
      · grind
      · have := hc y ht
        grind

theorem constraints {rs : List Run} (hit : near rs) :
    5 ∉ exits rs ∧ 96839416896000000 ≤ cost (states rs) := by
  obtain ⟨hc,_,hv⟩ := massCost _ (valid rs)
  constructor
  · intro he
    obtain ⟨r,hr,hz⟩ := List.mem_map.mp he
    have hm : r.exit ∈ states rs :=
      List.mem_flatten.mpr ⟨r.visits, List.mem_map.mpr ⟨r,hr,rfl⟩, last_mem r.valid⟩
    have := Rat.le_trans (hv r.exit hm) hit.2
    rw [hz] at this
    exact (by decide +kernel : ¬ ((5:Nat):Rat)⁻¹ ≤ ExitWitness.target + 1/1000) this
  · have ht := Rat.le_trans (Rat.mul_le_mul_of_nonneg_left hit.1 (Rat.natCast_nonneg (a:=unit))) hc
    have e : (unit : Rat) * (ExitWitness.target - 1/1000) = ((96839416896000000:Nat):Rat) :=
      by decide +kernel
    rw [e] at ht
    exact Rat.natCast_le_natCast.mp ht

theorem escape (scan : Census) (rs : List Run) (uniq : (exits rs).Nodup)
    (hit : near rs) (miss : missing rs) : 3712235 ≤ count rs := by
  obtain ⟨a,b⟩ := constraints hit
  have := omitted uniq miss
  have := budget scan rs a
  omega

theorem original (scan : Census) (rs : List Run) (uniq : (exits rs).Nodup)
    (hit : near rs) (miss : missing rs) : 1286448 ≤ count rs :=
  Nat.le_trans (by decide) (escape scan rs uniq hit miss)

#print axioms shift
#print axioms constraints
#print axioms escape
#print axioms original
end Escape
