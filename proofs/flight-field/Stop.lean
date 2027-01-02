import Escape

/-!
# Greedy reciprocal stopping on the original cutoff
Zolton & ChatGPT (Codex) · 2 January 2027
-/
namespace Stop
open ExitBound
def A := 67108865
def C := 10728835899
def M := 100000000000
def R := 93824992236885
/-- Check all current values z+p*j for 0 ≤ j < r. The stride p stays odd.
At even entries take one halving with no charge. At odd entries charge
the smallest odd candidate and follow the first halving of 3x+1. The
unpaid excess c is bounded by M until the budget catches up or the
chain enters the scanned region. Exhausting the fuel rejects a branch. -/
def check : Nat → Nat → Nat → Nat → Nat → Bool
| 0, _, _, _, _ => false
| t+1, z, p, r, c =>
  if r = 0 ∨ z + p*(r-1) < A then true
  else if z < A then
    let i := (A-z+p-1)/p
    check t (z+p*i) p (r-i) c
  else
    let s := z%2
    let a := z+p*(1-s)
    let h := c+charge a
    (if r ≤ 1-s ∨ h ≤ C then true else
      (decide (h ≤ M+C ∧ z+p*(r-1)<R)) &&
      check t ((3*a+1)/2) (3*p) ((r+s)/2) (h-C)) &&
    check t ((z+p*s)/2) p ((r+1-s)/2) c

def L := 13048946
open ExitLaw Escape

/-- The sole empirical premise uses only the original cutoff. The one
increased cap in Escape.weight is conservative here. -/
def scan26 : Prop :=
  ∀ x xs z, Flight x xs z → x < A → z ≠ 5 → cost xs ≤ weight z ∧ z < R

def fee (z : Nat) := if z < R then M else 0
def cap (z : Nat) := weight z + fee z
def due (e : Nat) (xs : List Nat) := cap e + C * early xs

/-- The charge bound holds on this list and every suffix. -/
def Safe (e : Nat) : List Nat → Prop
  | [] => True
  | x::xs => cost (x::xs) ≤ due e (x::xs) ∧ Safe e xs

theorem due_head (x : Nat) (xs : List Nat) (e : Nat) (hx : A ≤ x) :
    due e (x::xs) = C + due e xs := by
  unfold due early
  rw [List.takeWhile_cons_of_pos (by change decide (A ≤ x) = true; simp [hx]),
    List.length_cons, Nat.mul_add]
  omega

theorem parity (z p j : Nat) (hp : p % 2 = 1) :
    (z+p*j)%2 = (z%2+j%2)%2 := by
  rw [Nat.add_mod, Nat.mul_mod, hp, Nat.one_mul, Nat.mod_mod]

theorem half (a b d : Nat) (ha : a % 2 = 0) :
    (a + b*(2*d))/2 = a/2 + b*d := by
  rw [show b*(2*d)=2*(b*d) by rw [←Nat.mul_assoc, Nat.mul_comm b 2, Nat.mul_assoc]]
  omega

theorem hi (z p r j : Nat) (hj : j < r) : z + p*j ≤ z+p*(r-1) :=
  Nat.add_le_add_left (Nat.mul_le_mul_left _ (by omega)) _

theorem unpack (z p j : Nat) (hp : p % 2 = 1) (hj : A ≤ z + p*j) :
    (A-z+p-1)/p ≤ j := by
  have pos : p > 0 := by omega
  have h := Nat.div_lt_iff_lt_mul pos (x:=A-z+p-1) (y:=j+1)
  rw [Nat.succ_mul, Nat.mul_comm j p] at h
  omega

theorem evenSplit (z p j : Nat) (hp : p % 2 = 1) (hz : (z+p*j)%2 = 0) :
    j = z%2+2*(j/2) ∧
    (z+p*j)/2 = (z+p*(z%2))/2 + p*(j/2) := by
  rw [parity _ _ _ hp] at hz
  have h : j = z%2 + 2*(j/2) := by omega
  refine ⟨h, ?_⟩
  have g : (z+p*(z%2))%2 = 0 := by rw [parity _ _ _ hp]; omega
  calc
    (z+p*j)/2 = (z+p*(z%2)+p*(2*(j/2)))/2 := by
      conv => lhs; rw [h, Nat.mul_add, ← Nat.add_assoc]
    _ = _ := half _ _ _ g

theorem oddSplit (z p j : Nat) (hp : p % 2 = 1) (hz : (z+p*j)%2 = 1) :
    j = 1-z%2+2*(j/2) ∧
    (3*(z+p*j)+1)/2 = (3*(z+p*(1-z%2))+1)/2 + 3*p*(j/2) := by
  rw [parity _ _ _ hp] at hz
  have h : j = 1-z%2 + 2*(j/2) := by omega
  refine ⟨h, ?_⟩
  have g : (z+p*(1-z%2))%2 = 1 := by rw [parity _ _ _ hp]; omega
  calc
    (3*(z+p*j)+1)/2 = (3*(z+p*(1-z%2))+1+3*p*(2*(j/2)))/2 := by
      have r : z+p*j=z+p*(1-z%2)+p*(2*(j/2)) := by
        conv => lhs; rw [h, Nat.mul_add, ← Nat.add_assoc]
      rw [r, Nat.mul_add 3, ← Nat.mul_assoc 3 p]
      omega
    _ = _ := half _ _ _ (by omega)

theorem odd_start {x xs e} (f : Flight x xs e) : x%2=1 := by
  cases f with
  | done h => exact h.2.1
  | next h _ => exact h.2.1

theorem nextState {x y : Nat} (step : Step x y) :
    ∃ k : Nat, (3*x+1)/2 = 2^k*y := by
  obtain ⟨_,hx,hy,k,hk⟩ := step
  cases k with
  | zero => rw [Nat.pow_zero,Nat.one_mul] at hk; omega
  | succ k =>
    refine ⟨k, ?_⟩
    rw [hk, Nat.pow_succ, Nat.mul_comm _ 2, Nat.mul_assoc]
    omega

theorem safeCost {e xs} (h : Safe e xs) : cost xs ≤ due e xs := by
  cases xs with
  | nil => simp [cost]
  | cons x xs => exact h.1

theorem okLow (scan : scan26) {x xs z} (f : Flight x xs z)
   (he : z ≠ 5) (hx : x < A) : M + cost xs ≤ due z xs := by
  obtain ⟨u,v⟩ := scan x xs z f hx he
  simp only [due,cap,fee,if_pos v]
  omega

/- Soundness of the executable checker on a genuine flight. The
factor 2^k accounts for any halvings still required before the next
odd visit. The induction on fuel tracks the unpaid excess. -/
set_option maxHeartbeats 1600000 in
theorem checked (scan : scan26) {t z p r c j k x e : Nat} {xs : List Nat}
    (cert : check t z p r c = true)
    (hp : p % 2 = 1) (hj : j < r) (hc : c ≤ M)
    (state : z + p*j = 2^k*x)
    (f : Flight x xs e) (safe : Safe e xs.tail)
    (he : e ≠ 5) (hx : A ≤ x) : c + cost xs ≤ due e xs := by
  induction t generalizing z p r c j k x xs e with
  | zero => simp [check] at cert
  | succ t ih =>
    have hh : A ≤ z + p*j := by
      have : 1 ≤ 2^k := Nat.pow_pos (by decide)
      have := Nat.mul_le_mul_right x this
      omega
    have top := hi z p r j hj
    rw [check,if_neg (by omega)] at cert
    by_cases b : z < A
    · rw [if_pos b] at cert
      let i := (A-z+p-1)/p
      have h : i ≤ j := unpack z p j hp hh
      have hs : z+p*i+p*(j-i) = 2^k*x := by
        rw [Nat.add_assoc, ← Nat.mul_add,Nat.add_sub_of_le h,state]
      exact ih cert hp (show j-i < r-i by omega) hc hs f safe he hx
    · rw [if_neg b] at cert
      obtain ⟨odd,even⟩ := Bool.and_eq_true _ _ |>.mp cert
      cases k with
      | succ k =>
        rw [Nat.pow_succ,Nat.mul_comm _ 2, Nat.mul_assoc] at state
        obtain ⟨v,w⟩ := evenSplit z p j hp (by omega)
        have hs : (z+p*(z%2))/2 + p*(j/2) = 2^k*x := by omega
        exact ih even hp (show j/2 < (r+1-z%2)/2 by omega) hc hs f safe he hx
      | zero =>
        rw [Nat.pow_zero,Nat.one_mul] at state
        obtain ⟨v,w⟩ := oddSplit z p j hp (by rw [state]; exact odd_start f)
        let a := z+p*(1-z%2)
        have ax : a ≤ x := by
          have := Nat.mul_le_mul_left p (show 1-z%2 ≤ j by omega)
          unfold a; omega
        have az : A ≤ a := by unfold a; omega
        have cx : charge x ≤ charge a :=
          Nat.succ_le_succ (Nat.div_le_div_left ax (by unfold A at az; omega))
        by_cases small : c+charge a ≤ C
        · have h := safeCost safe
          cases f with
          | done s => rw [cost,due_head _ _ _ hx]; simp only [List.tail_cons] at h; omega
          | next s g => rw [cost,due_head _ _ _ hx]; simp only [List.tail_cons] at h; omega
        · have big : ¬(r ≤ 1-z%2 ∨ c+charge a ≤ C) := by omega
          rw [if_neg big] at odd
          obtain ⟨bounds,go⟩ := Bool.and_eq_true _ _ |>.mp odd
          have ab : c+charge a ≤ M+C ∧ z+p*(r-1) < R := of_decide_eq_true bounds
          have cp : c+charge a-C ≤ M := by omega
          cases f with
          | done s =>
            have hxr : x < R := by omega
            rw [cost,due_head _ _ _ hx]
            simp only [due,cap,fee,if_pos hxr,cost]
            omega
          | @next x y ys e step tail =>
            rw [cost,due_head _ _ _ hx]
            by_cases low : y < A
            · have := okLow scan tail he low
              omega
            · have hsafe : Safe e ys.tail := by
                change Safe e ys at safe
                cases ys with
                | nil => exact safe
                | cons y ys => exact safe.2
              obtain ⟨u,hu⟩ := nextState step
              have hs : (3*a+1)/2 + 3*p*(j/2) = 2^u*y := by
                rw [←hu,←state,w]
              have hp' : (3*p)%2=1 := by rw [Nat.mul_mod,hp]
              have := ih go hp' (show j/2 < (r+z%2)/2 by omega) cp hs tail hsafe he (by omega)
              change (c+charge a-C)+cost ys ≤ due e ys at this
              omega

/-- A step with charge at most C pays for itself. The remaining high
starts lie in the checker interval [A, A+2L). -/
theorem safe_one (scan : scan26) (certificate : check 110 A 1 (2*L) 0 = true)
    {x xs e} (f : Flight x (x::xs) e) (h : Safe e xs) (he : e ≠ 5) :
    Safe e (x::xs) := by
  refine ⟨?_,h⟩
  by_cases low : x < A
  · have := okLow scan f he low
    omega
  by_cases large : A + 2*L ≤ x
  · have b : charge x ≤ C := by
      have h1 : unit / x ≤ unit / (A+2*L) := Nat.div_le_div_left large (by decide +kernel)
      exact Nat.le_trans (Nat.succ_le_succ h1) (by decide +kernel)
    have := safeCost h
    rw [cost,due_head _ _ _ (by omega)]
    omega
  have s : A + 1*(x-A) = 2^0*x := by omega
  have := checked scan certificate (by decide) (show x-A < 2*L by omega) (by omega)
      s f h he (by omega)
  omega

theorem safe_all (scan : scan26) (certificate : check 110 A 1 (2*L) 0 = true)
    {x xs e} (f : Flight x xs e) (he : e ≠ 5) : Safe e xs := by
  induction f with
  | done s => exact safe_one scan certificate (.done s) trivial he
  | next s g ih => exact safe_one scan certificate (.next s g) (ih he) he

/-- Only the first 24 exit indices can incur a terminal allowance.
Indices 0 and 1 are retained for a conservative bound. -/
theorem fee_keys {x xs e} (f : Flight x xs e) (he : e < R) :
    e ∈ (List.range 24).map ExitLaw.q := by
  obtain ⟨j,_,eq⟩ := (exit_iff e).mp (last_step f)
  have jp := q_pow j
  have jj : j < 24 := by
    apply Classical.byContradiction; intro h
    have := Nat.pow_le_pow_right (by decide : 0 < 4) (show 24 ≤ j by omega)
    unfold R at he
    omega
  exact List.mem_map.mpr ⟨j,List.mem_range.mpr jj,eq.symm⟩

theorem allFees (rs : List Run) (bag : List Nat) (uniq : (exits rs).Nodup)
    (cover : ∀ z ∈ exits rs, z < R → z ∈ bag) :
    ((exits rs).map fee).sum ≤ M * bag.length := by
  induction rs generalizing bag with
  | nil => simp [exits]
  | cons r rs ih =>
    change (r.exit :: exits rs).Nodup at uniq
    change ∀ z ∈ (r.exit :: exits rs), z < R → z ∈ bag at cover
    change fee r.exit + ((exits rs).map fee).sum ≤ _
    obtain ⟨ne,hn⟩ := List.nodup_cons.mp uniq
    by_cases small : r.exit < R
    · have mem := cover r.exit (by simp) small
      have sub := ih (bag.erase r.exit) hn (by
        intro z hm zsmall
        have distinct : z ≠ r.exit := by intro eq; subst z; contradiction
        exact (List.mem_erase_of_ne distinct).mpr (cover z (by simp [hm]) zsmall))
      rw [fee,if_pos small]
      have len : (bag.erase r.exit).length + 1 = bag.length := by
        have pos : bag.length ≠ 0 := by
          intro eq
          simp [List.length_eq_zero_iff.mp eq] at mem
        rw [List.length_erase_of_mem mem]
        omega
      rw [←len,Nat.mul_succ]; omega
    · have sub := ih bag hn (fun z h s => cover z (by simp [h]) s)
      rw [fee,if_neg small]; omega

theorem collective (scan : scan26) (cert : check 110 A 1 (2*L) 0 = true)
    (rs : List Run) (avoid : 5 ∉ exits rs) :
    cost (states rs) ≤ allowance (exits rs) + ((exits rs).map fee).sum + C * count rs := by
  induction rs with
  | nil => simp [states,cost,allowance,exits,count]
  | cons r rs ih =>
    have a : 5 ≠ r.exit ∧ 5 ∉ exits rs := by simpa [exits] using avoid
    have := ih a.2
    have one := safeCost (safe_all scan cert r.valid (Ne.symm a.1))
    unfold due cap at one
    change cost (r.visits ++ states rs) ≤
      weight r.exit + allowance (exits rs) + (fee r.exit + ((exits rs).map fee).sum) +
        C * (early r.visits + count rs)
    rw [Escape.join, Nat.mul_add]; omega

theorem bound (scan : scan26) (cert : check 110 A 1 (2*L) 0 = true)
    (rs : List Run) (uniq : (exits rs).Nodup)
    (hit : near rs) (miss : missing rs) : 1288747 ≤ count rs := by
  obtain ⟨a,b⟩ := constraints hit
  have h1 := omitted uniq miss
  have h2 := collective scan cert rs a
  have h3 := allFees rs ((List.range 24).map ExitLaw.q) uniq (by
    intro z hz small
    obtain ⟨r,_,rfl⟩ := List.mem_map.mp hz
    exact fee_keys r.valid small)
  rw [List.length_map,List.length_range] at h3
  unfold M at h3
  unfold C at h2
  omega

set_option maxRecDepth 100000 in
set_option maxHeartbeats 4000000 in
theorem certificate : check 110 A 1 (2*L) 0 = true := by decide +kernel

/-- The check is kernel-evaluated. No extra numerical census is used. -/
theorem escape (scan : scan26) (rs : List Run) (uniq : (exits rs).Nodup)
    (hit : near rs) (miss : missing rs) : 1288747 ≤ count rs :=
  bound scan certificate rs uniq hit miss

theorem original (scan : scan26) (rs : List Run) (uniq : (exits rs).Nodup)
    (hit : near rs) (miss : missing rs) : 1286448 ≤ count rs :=
  Nat.le_trans (by decide) (escape scan rs uniq hit miss)

#print axioms checked
#print axioms certificate
#print axioms escape
#print axioms original

end Stop

namespace Stop

/-- The original table uses a tighter bound for just one exit. Its largest
observed exit is q14. This premise does not involve any 28-bit seed. -/
def originalWeight (z : Nat) :=
  if z = 22369621 then 260537503988 else Escape.weight z

def originalTable : Prop :=
  ∀ x xs z, ExitLaw.Flight x xs z → x < 67108865 → z ≠ 5 →
    ExitBound.cost xs ≤ originalWeight z ∧ z ≤ 89478485

theorem fromTable (t : originalTable) : scan26 := by
  intro x xs z f hx he
  obtain ⟨u,v⟩ := t x xs z f hx he
  constructor
  · refine Nat.le_trans u ?_
    unfold originalWeight
    split
    · subst z
      decide +kernel
    · exact Nat.le_refl _
  · unfold R
    omega

/-- The 26-bit sweep by itself suffices for both conclusions. -/
theorem both (t : originalTable) (rs : List Escape.Run)
    (uniq : (Escape.exits rs).Nodup) (hit : Escape.near rs) (miss : Escape.missing rs) :
    1286448 ≤ Escape.count rs ∧ 1288747 ≤ Escape.count rs :=
  ⟨original (fromTable t) rs uniq hit miss, escape (fromTable t) rs uniq hit miss⟩

#print axioms both
end Stop
