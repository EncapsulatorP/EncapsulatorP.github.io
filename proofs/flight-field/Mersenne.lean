import Std

/-!
# The initial run of a binary repunit
Zolton & ChatGPT (Codex) · 2 January 2027

On a branch word with j odd symbols in t shortcut steps, the slope is 3^j/2^t.
The theorem records j and t exactly. No logarithm approximation enters Lean.
-/
namespace Mersenne

def M (e : Nat) := 2^e - 1

def T (n : Nat) : Nat :=
  if n%2=1 then (3*n+1)/2 else n/2

/-- State after k steps and number of odd inputs to those steps. -/
def run (n : Nat) : Nat → Nat × Nat
  | 0 => (n, 0)
  | k + 1 =>
    let (x,j) := run n k
    (T x, j + x%2)

theorem add (n k r : Nat) :
    run n (k+r) = ((run (run n k).1 r).1, (run n k).2 + (run (run n k).1 r).2) := by
  induction r with
  | zero => simp [run]
  | succ r ih =>
    change run n (k+r+1) = _
    rw [run, ih]
    simp only [run, Nat.add_assoc]

theorem full_run (n r : Nat) (hn : 0 < n) :
    run (2^r*n-1) r = (3^r*n-1,r) := by
  induction r generalizing n with
  | zero => simp [run]
  | succ r ih =>
    rw [Nat.add_comm r 1, add]
    have hpos : 0 < 2^r*n := Nat.mul_pos (Nat.pow_pos (by decide)) hn
    have h : run (2^(1+r)*n-1) 1 = (2^r*(3*n)-1,1) := by
      have a : 2^(1+r)*n = 2*(2^r*n) := by rw [Nat.pow_add, Nat.pow_one, Nat.mul_assoc]
      have b : 2^r*(3*n) = 3*(2^r*n) := Nat.mul_left_comm _ _ _
      rw [a,b]
      simp only [run, T, if_pos (show (2*(2^r*n)-1)%2=1 by omega), Prod.mk.injEq]
      omega
    rw [h]
    change ((run (2^r*(3*n)-1) r).1, 1+(run (2^r*(3*n)-1) r).2) = _
    rw [ih (3*n) (by omega), Nat.add_comm 1 r, Nat.pow_succ, Nat.mul_assoc]

theorem count_le (n t : Nat) : (run n t).2 ≤ t := by
  induction t with
  | zero => exact Nat.le_refl _
  | succ t ih =>
    change (run n t).2 + (run n t).1%2 ≤ t+1
    omega

theorem slope_identity (n t : Nat) (h : (run n t).2 = t) :
    2^t * ((run n t).1+1) = 3^t * (n+1) := by
  induction t with
  | zero => simp [run]
  | succ t ih =>
    change (run n t).2 + (run n t).1 % 2 = t+1 at h
    have := count_le n t
    have eq := ih (by omega)
    have odd : (run n t).1 % 2 = 1 := by omega
    have step : 2 * (T (run n t).1 + 1) = 3 * ((run n t).1 + 1) := by
      rw [T, if_pos odd]
      omega
    change 2^(t+1)*(T (run n t).1+1) = _
    rw [Nat.pow_succ, Nat.mul_assoc, step, Nat.mul_left_comm, eq,
        Nat.pow_succ, Nat.mul_comm (3^t) 3, Nat.mul_assoc]

/-- The maximal stretch at *any* lag is exactly one residue class. -/
theorem maximal_iff (n t : Nat) : (run n t).2 = t ↔ 2^t ∣ n+1 := by
  constructor
  · intro h
    have co : Nat.Coprime (2^t) (3^t) := Nat.Coprime.pow_left t
      (Nat.Coprime.pow_right t (by decide))
    exact co.dvd_of_dvd_mul_left ⟨_, (slope_identity n t h).symm⟩
  · rintro ⟨u,hu⟩
    have pos : 0 < u := by
      by_cases h : u = 0
      · rw [h, Nat.mul_zero] at hu; omega
      omega
    have eq := full_run u t pos
    rw [← hu, Nat.add_sub_cancel] at eq
    rw [eq]

theorem six_iff (n : Nat) : (run n 6).2 = 6 ↔ n%64 = 63 := by
  rw [maximal_iff]
  change 64 ∣ n+1 ↔ n%64 = 63
  omega

theorem repunit_run (e r : Nat) (le : r ≤ e) :
    run (M e) r = (3^r*2^(e-r)-1,r) := by
  have h := full_run (2^(e-r)) r (Nat.pow_pos (by decide))
  rw [← Nat.pow_add, Nat.add_sub_of_le le] at h
  exact h

theorem pow3_odd (e : Nat) : 3^e % 2 = 1 := by
  induction e with
  | zero => decide
  | succ e ih => rw [Nat.pow_succ]; omega

theorem first_even (e : Nat) :
    run (M e) e = (3^e-1,e) ∧ (run (M e) e).1 % 2 = 0 := by
  have h := repunit_run e e (Nat.le_refl e)
  rw [Nat.sub_self, Nat.pow_zero, Nat.mul_one] at h
  refine ⟨h,?_⟩
  rw [h]
  change (3^e-1)%2=0
  have := pow3_odd e
  omega

theorem lag_six (e : Nat) (he : 6 ≤ e) :
    (run (M e) 6).2 = 6 := by rw [repunit_run e 6 he]

theorem residues (k : Nat) :
    M (2*k+1) % 6 = 1 ∧ M (2*k+2) % 6 = 3 := by
  induction k with
  | zero => decide
  | succ k ih =>
    unfold M at *
    rw [show 2*(k+1)+1 = (2*k+1)+2 by omega,
        show 2*(k+1)+2 = (2*k+2)+2 by omega, Nat.pow_add 2 (2*k+1), Nat.pow_add 2 (2*k+2)]
    have a := Nat.pow_pos (n:=2*k+1) (by decide : 0 < 2)
    have b := Nat.pow_pos (n:=2*k+2) (by decide : 0 < 2)
    omega

theorem no_even_exponent_parent (k n h : Nat) :
    3*n+1 ≠ 2^h * M (2*k+2) := by
  have hm : M (2*k+2) % 3 = 0 := by have := (residues k).2; omega
  intro eq
  have := congrArg (fun x => x % 3) eq
  change (3*n+1)%3=(2^h*M (2*k+2))%3 at this
  rw [Nat.mul_mod, hm] at this
  omega

/-- Every odd exponent ≥3 has an odd parent under the accelerated rule. -/
theorem odd_parent (k : Nat) :
    ∃ n, n > 1 ∧ n % 2 = 1 ∧ 3*n+1 = 4*M (2*(k+1)+1) := by
  have h := (residues (k+1)).1
  have b := Nat.pow_le_pow_right (by decide : 0 < 2) (show 3 ≤ 2*(k+1)+1 by omega)
  have a : 7 ≤ M (2*(k+1)+1) := by unfold M; omega
  exact ⟨(4*M (2*(k+1)+1)-1)/3,by omega,by omega,by omega⟩

/-- Bounded trial division definition for the small numerical witnesses. -/
def prime (n : Nat) := 2 ≤ n ∧ ∀ d : Nat, 2 ≤ d → d < n → n % d ≠ 0

private theorem trial (n s : Nat) (hn : 2 ≤ n) (h : n < s*s)
    (check : (List.range s).all (fun d => d < 2 || n % d != 0) = true) : prime n := by
  have test : ∀ t, 2 ≤ t → t < s → n % t ≠ 0 := by
    intro t ht hs
    have v := List.all_eq_true.mp check t (List.mem_range.mpr hs)
    simp at v
    omega
  refine ⟨hn,?_⟩
  intro d hd hdn heq
  by_cases H : d < s
  · exact test d hd H heq
  obtain ⟨e,he⟩ := Nat.dvd_of_mod_eq_zero heq
  have he2 : 2 ≤ e := by
    by_cases H0 : e = 0
    · rw [H0, Nat.mul_zero] at he; omega
    by_cases H1 : e = 1
    · rw [H1, Nat.mul_one] at he; omega
    omega
  have hes : e < s := by
    apply Nat.lt_of_not_ge; intro hge
    have u := Nat.mul_le_mul (show s ≤ d by omega) (show s ≤ e by omega)
    omega
  exact test e he2 hes (Nat.mod_eq_zero_of_dvd ⟨d, by rw [he, Nat.mul_comm]⟩)

theorem six_counterexample :
    prime (M 3) ∧ prime (M 5) ∧ prime (M 7) ∧
    run (M 3) 6 = (10,4) ∧ run (M 5) 6 = (121,5) ∧ run (M 7) 6 = (1457,6) ∧
    M 9 = 7*73 ∧ (run (M 9) 6).2 = 6 := by
  exact ⟨trial _ 3 (by decide) (by decide) (by decide +kernel),
    trial _ 6 (by decide) (by decide) (by decide +kernel),
    trial _ 12 (by decide) (by decide) (by decide +kernel), by decide +kernel⟩

set_option maxRecDepth 4096 in
set_option maxHeartbeats 1000000 in
theorem merge :
    M 11 = 23*89 ∧ ¬ prime (M 11) ∧ prime (M 13) ∧
    run (M 11) 55 = (2845,35) ∧ run (M 13) 57 = (2845,35) ∧
    run 2845 14 = (127,6) ∧ run 127 31 = (1,15) := by
  refine ⟨by decide, ?_, trial _ 91 (by decide) (by decide) (by decide +kernel), by decide +kernel⟩
  intro h
  exact h.2 23 (by decide) (by decide) (by decide)

#print axioms maximal_iff
#print axioms six_iff
#print axioms repunit_run
#print axioms first_even
#print axioms lag_six
#print axioms residues
#print axioms no_even_exponent_parent
#print axioms odd_parent
#print axioms six_counterexample
#print axioms merge
end Mersenne
