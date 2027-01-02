import Std

/-!
# The half-gap of three on the power-of-two spine
Zolton & ChatGPT (Codex) · 2 January 2027

The gap is a half-gap. The sum is twice the centre.
The result excludes composite endpoints with small proper factors.
-/
namespace Dagger

/-- Elementary primality, using all possible proper divisors. -/
def Prime (n : Nat) : Prop :=
  2 ≤ n ∧ ∀ d : Nat, 2 ≤ d → d < n → n % d ≠ 0

def Pair (m d : Nat) : Prop := Prime (m - d) ∧ Prime (m + d)

def q (j : Nat) : Nat := (4^j - 1) / 3

/-- The final odd step goes to one. No integer can reach x by a 3n+1
step followed by any number of halvings. -/
def IsolatedExit (x : Nat) : Prop :=
  1 < x ∧ x % 2 = 1 ∧ (∃ k : Nat, 3*x+1 = 2^k) ∧
    ∀ n k : Nat, 3*n+1 ≠ 2^k*x

theorem residue5 (r : Nat) :
    2^(2*r+1) % 5 = 2 ∨ 2^(2*r+1) % 5 = 3 := by
  induction r with
  | zero => decide
  | succ r ih =>
    rw [show 2*(r+1)+1 = 2*r+1+2 by omega, Nat.pow_add]
    change (2^(2*r+1)*4) % 5 = 2 ∨ (2^(2*r+1)*4) % 5 = 3
    omega

theorem residue7 (r : Nat) : 4^(3*r+1) % 7 = 4 := by
  induction r with
  | zero => decide
  | succ r ih =>
    rw [show 3*(r+1)+1 = 3*r+1+3 by omega, Nat.pow_add]
    change (4^(3*r+1)*64) % 7 = 4
    omega

theorem residue13 (r : Nat) :
    4^(3*r+2) % 13 = 3 ∨ 4^(3*r+2) % 13 = 10 := by
  induction r with
  | zero => decide
  | succ r ih =>
    rw [show 3*(r+1)+2 = 3*r+2+3 by omega, Nat.pow_add]
    change (4^(3*r+2)*64) % 13 = 3 ∨ (4^(3*r+2)*64) % 13 = 10
    omega

theorem exponent4 (j : Nat) (hj : 3 ≤ j) (hp : Pair (4^j) 3) :
    j % 3 = 0 := by
  have hsize : 64 ≤ 4^j := Nat.pow_le_pow_right (by decide : 0 < 4) hj
  have h7 := hp.2.2 7 (by decide) (by omega)
  have h13 := hp.1.2 13 (by decide) (by omega)
  have h13' := hp.2.2 13 (by decide) (by omega)
  let r := j / 3
  have h : j % 3 = 0 ∨ j = 3*r+1 ∨ j = 3*r+2 := by unfold r; omega
  rcases h with a | b | c
  · exact a
  · have hm := residue7 r
    rw [← b] at hm
    omega
  · have hm := residue13 r
    rw [← c] at hm
    omega

/-- At every centre 2^k with k ≥ 5, prime endpoints at half-gap 3
require 6 to divide k. The pair 13,19 at k = 4 explains the lower bound. -/
theorem exponent2 (k : Nat) (hk : 5 ≤ k) (hp : Pair (2^k) 3) :
    k % 6 = 0 := by
  have hsize : 32 ≤ 2^k := Nat.pow_le_pow_right (by decide : 0 < 2) hk
  let j := k / 2
  have h : k = 2*j ∨ k = 2*j+1 := by unfold j; omega
  rcases h with a | b
  · rw [a, Nat.pow_mul] at hp
    have he := exponent4 j (by omega) hp
    omega
  · have hm := residue5 j
    rw [← b] at hm
    have h5 := hp.1.2 5 (by decide) (by omega)
    have h5' := hp.2.2 5 (by decide) (by omega)
    omega

theorem qlaws (j : Nat) :
    3 * q j + 1 = 4^j ∧ q j % 3 = j % 3 := by
  induction j with
  | zero => decide
  | succ j ih =>
    unfold q at *
    rw [Nat.pow_succ]
    omega

theorem exitIsolated (j : Nat) (hj : 3 ≤ j) (h : j % 3 = 0) :
    IsolatedExit (q j) := by
  have hsize : 64 ≤ 4^j := Nat.pow_le_pow_right (by decide : 0 < 4) hj
  obtain ⟨ha,hb⟩ := qlaws j
  have heven : 4^j % 2 = 0 := by
    obtain ⟨i,hi⟩ : ∃ i, j = i+1 := ⟨j-1, by omega⟩
    rw [hi, Nat.pow_succ]
    omega
  refine ⟨by omega, by omega, ⟨2*j, ?_⟩, ?_⟩
  · rw [Nat.pow_mul, ha]
  · intro n k hnk
    have he := congrArg (fun t : Nat => t % 3) hnk
    change (3*n+1) % 3 = (2^k*q j) % 3 at he
    rw [Nat.mul_mod, hb, h] at he
    omega

theorem bridge (j : Nat) (hj : 3 ≤ j) (hp : Pair (4^j) 3) :
    IsolatedExit (q j) := exitIsolated j hj (exponent4 j hj hp)

/-- The converse already fails at index 9. -/
theorem obstruction9 :
    q 9 = 87381 ∧ IsolatedExit (q 9) ∧
    4^9 - 3 = 11 * (23831 : Nat) ∧ ¬ Pair (4^9) 3 := by
  refine ⟨by decide, exitIsolated 9 (by decide) (by decide), by decide, ?_⟩
  intro hp
  exact hp.1.2 11 (by decide) (by decide) (by decide)

/-- Every proper factorization has a factor below any strict square-root bound. -/
private def passes (n s : Nat) : Bool :=
  (List.range s).all (fun d => decide (d < 2 ∨ n % d ≠ 0))

private theorem primeOfTrial {n s : Nat} (h : 2 ≤ n) (bound : n < s*s)
    (ht : passes n s = true) : Prime n := by
  have small (d : Nat) (h2 : 2 ≤ d) (hd : d < s) : n % d ≠ 0 := by
    have hx : d < 2 ∨ n % d ≠ 0 :=
      of_decide_eq_true (List.all_eq_true.mp ht d (List.mem_range.mpr hd))
    omega
  refine ⟨h, ?_⟩
  intro d h2 hd hbad
  obtain ⟨e, he⟩ := Nat.dvd_of_mod_eq_zero hbad
  have he2 : 2 ≤ e := by
    by_cases hl : 2 ≤ e
    · exact hl
    have : e = 0 ∨ e = 1 := by omega
    rcases this with a | a <;> simp [a] at he <;> omega
  by_cases hc : d < s
  · exact small d h2 hc hbad
  have hes : e < s := by
    by_cases hl : e < s
    · exact hl
    have hns : s ≤ e := by omega
    have hh := Nat.mul_le_mul (show s ≤ d by omega) hns
    omega
  exact small e he2 hes (Nat.mod_eq_zero_of_dvd ⟨d, by rw [he, Nat.mul_comm]⟩)

private def blocked (m d : Nat) : Bool :=
  [2,3,5,7,11,13,17,19,23,29,271].any (fun t =>
    decide (2 ≤ t ∧ t < m-d ∧ ((m-d)%t = 0 ∨ (m+d)%t = 0)))

private theorem excludes (m d : Nat) (hb : blocked m d = true) : ¬Pair m d := by
  obtain ⟨t, _, ht⟩ := List.any_eq_true.mp hb
  obtain ⟨h2,hlt,hmod⟩ := of_decide_eq_true ht
  intro hp
  rcases hmod with a | b
  · exact hp.1.2 t h2 hlt a
  · exact hp.2.2 t h2 (by omega) b

/- At index nine the first surviving half-gap, among all natural gaps, is 93. -/
set_option maxRecDepth 4096 in
set_option maxHeartbeats 1000000 in
theorem nearest9 : Pair (4^9) 93 ∧ ∀ d, d < 93 → ¬ Pair (4^9) d := by
  constructor
  · constructor <;> exact primeOfTrial (s := 513) (by decide) (by decide) (by decide +kernel)
  · have h : (List.range 93).all (blocked (4^9)) = true := by decide +kernel
    intro d hd
    exact excludes _ _ (List.all_eq_true.mp h d (List.mem_range.mpr hd))

/-- The two earlier admissible indices 3 and 6 both give prime endpoints. -/
theorem earlier (j : Nat) (lo : 3 ≤ j) (hi : j < 9) (h : j % 3 = 0) :
    Pair (4^j) 3 := by
  have cases : j = 3 ∨ j = 6 := by omega
  rcases cases with rfl | rfl
  · constructor <;> exact primeOfTrial (s := 9) (by decide) (by decide) (by decide +kernel)
  · constructor <;>
    exact primeOfTrial (s := 65) (by decide) (by decide) (by decide +kernel)

/-- The first three centres on the 2^k spine starting at eight. -/
theorem smallSpine : Pair 8 3 ∧ Pair 16 3 ∧ Pair 32 9 ∧
    ∀ d, d < 9 → ¬ Pair 32 d := by
  refine ⟨⟨?_,?_⟩, ⟨?_,?_⟩, ⟨?_,?_⟩, ?_⟩
  · exact primeOfTrial (s := 4) (by decide) (by decide) (by decide +kernel)
  · exact primeOfTrial (s := 4) (by decide) (by decide) (by decide +kernel)
  · exact primeOfTrial (s := 7) (by decide) (by decide) (by decide +kernel)
  · exact primeOfTrial (s := 7) (by decide) (by decide) (by decide +kernel)
  · exact primeOfTrial (s := 7) (by decide) (by decide) (by decide +kernel)
  · exact primeOfTrial (s := 7) (by decide) (by decide) (by decide +kernel)
  · have h : (List.range 9).all (blocked 32) = true := by decide +kernel
    intro d hd
    exact excludes _ _ (List.all_eq_true.mp h d (List.mem_range.mpr hd))

private theorem parity3 (k : Nat) : 2^k % 3 = 1 ∨ 2^k % 3 = 2 := by
  induction k with
  | zero => decide
  | succ k ih => rw [Nat.pow_succ]; omega

/-- Every power-of-two centre from eight onward excludes the twin line.
One endpoint has the proper divisor 3. The two-step offsets are even. -/
theorem narrowSpine (k : Nat) (hk : 3 ≤ k) :
    ((2^k-1) % 3 = 0 ∨ (2^k+1) % 3 = 0) ∧
    (2^k-2) % 2 = 0 ∧ (2^k+2) % 2 = 0 ∧
    ∀ d, d < 3 → ¬ Pair (2^k) d := by
  have hs : 8 ≤ 2^k := Nat.pow_le_pow_right (by decide : 0 < 2) hk
  have hr := parity3 k
  have he : 2^k % 2 = 0 := by
    obtain ⟨i,hi⟩ : ∃ i, k = i+1 := ⟨k-1, by omega⟩
    rw [hi, Nat.pow_succ]
    omega
  refine ⟨by omega, by omega, by omega, ?_⟩
  intro d hd hp
  have ha := hp.1.2 2 (by decide) (by omega)
  have hb := hp.1.2 3 (by decide) (by omega)
  have hc := hp.2.2 3 (by decide) (by omega)
  have : d = 0 ∨ d = 1 ∨ d = 2 := by omega
  omega

/-- On the Collatz exit centres, it is the lower twin candidate which fails. -/
theorem narrowExit (j : Nat) (hj : 2 ≤ j) :
    (4^j-1) % 3 = 0 ∧ (4^j-2) % 2 = 0 ∧ (4^j+2) % 2 = 0 ∧
    ∀ d, d < 3 → ¬ Pair (4^j) d := by
  have hs := narrowSpine (2*j) (by omega)
  rw [Nat.pow_mul] at hs
  have hq := (qlaws j).1
  exact ⟨by omega, hs.2⟩

#print axioms narrowSpine
#print axioms narrowExit
#print axioms smallSpine
#print axioms nearest9
#print axioms earlier

#print axioms exponent2
#print axioms bridge
#print axioms obstruction9
end Dagger
