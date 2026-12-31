import Growth

/-! Count odd inputs of the ordinary Collatz map. The start value counts as
the first input. Lag 13 consumes exactly thirteen inputs, not fourteen. -/
namespace TopLag

def odds : ℕ → ℕ → ℕ
  | 0, _ => 0
  | n+1, x => bit x + odds n (step x)

theorem odds_head (n x : ℕ) : odds (n+3) x = weight x + odds n (hop x) := by
  rw [odds, odds, odds]
  unfold weight hop
  omega

theorem odds_tail_le (n x : ℕ) : odds (n+3) x ≤ odds n x + 2 := by
  induction n generalizing x with
  | zero =>
    rw [odds_head, odds, odds]
    have h := weight_le x
    omega
  | succ n ih =>
    change bit x + odds (n+3) (step x) ≤ bit x + odds n (step x) + 2
    have h := ih (step x)
    omega

theorem even_window_bound (k x : ℕ) : odds (2*k) x ≤ k := by
  induction k generalizing x with
  | zero => exact le_rfl
  | succ k ih =>
    change bit x + (bit (step x) + odds (2*k) (step (step x))) ≤ k+1
    have h := ih (step (step x))
    have h₀ := split_step x
    have h₁ := split_step (step x)
    omega

/-- The maximum in an odd-length window requires alternating OEO⋯EO.
The modular test counts all such starts and does not require a search. -/
theorem odd_window_max (k x : ℕ) :
    odds (2*k + 1) x = k + 1 ↔ 2 ^ (k + 1) ∣ x + 1 := by
  induction k generalizing x with
  | zero =>
    change x % 2 + 0 = 0 + 1 ↔ 2 ∣ x + 1
    omega
  | succ k ih =>
    rcases split_step x with he | ho
    · have h := even_window_bound (k+1) (step x)
      have hnot : ¬ 2 ^ (k + 1 + 1) ∣ x + 1 := by
        intro hdiv
        have hd : 2 ∣ x + 1 := dvd_trans (Nat.pow_dvd_pow 2 (show 1 ≤ k + 1 + 1 by omega)) hdiv
        change x % 2 = 0 ∧ _ at he
        omega
      rw [odds]
      omega
    · have hhop : 2 * (step (step x) + 1) = 3 * (x + 1) := by
        have h := split_step (step x)
        omega
      have hc : Nat.Coprime (2 ^ (k+1+1)) 3 :=
        (show Nat.Coprime 2 3 by decide).pow_left _
      change bit x + (bit (step x) + odds (2*k + 1) (step (step x))) = k+1+1 ↔ _
      rw [ho.1, ho.2.2.2, zero_add, add_comm, Nat.add_right_cancel_iff, ih,
          ← Nat.mul_dvd_mul_iff_left (show 0 < 2 by decide),
          ← pow_succ', hhop, hc.dvd_mul_left]

theorem lag13_max (x : ℕ) : odds 13 x = 7 ↔ x % 128 = 127 := by
  rw [show 13 = 2*6 + 1 by decide, show 7 = 6+1 by decide, odd_window_max]
  change 128 ∣ x + 1 ↔ _
  omega

theorem three_even (x : ℕ) : weight x = 0 ↔ x % 8 = 0 := by
  constructor
  · intro hx
    have h := growth_zero hx
    omega
  · intro hx
    have h : x % 2 = 0 := by omega
    have h₁ : x / 2 % 2 = 0 := by omega
    unfold weight bit
    simp only [step, h, h₁, if_true]
    omega

/-- An extreme increase by two at the top of any odd-length window
has precisely one congruence class of starting values. -/
theorem rare_family (k x : ℕ) :
    (odds (2*k+3) x = k ∧ odds (2*k+3) (hop x) = k+2) ↔
    2 ^ (k+5) ∣ x + 8 := by
  have hhead := odds_head (2*k) x
  have ht := odds_tail_le (2*k) (hop x)
  have hb := even_window_bound k (hop x)
  have hm : odds (2*k+3) (hop x) = k+2 ↔ 2 ^ (k+2) ∣ hop x + 1 :=
    odd_window_max (k+1) (hop x)
  have hpow : 2 ^ (k+5) = 8 * 2 ^ (k+2) := by
    rw [show k+5 = k+2+3 by omega, pow_add, mul_comm, show (2:ℕ)^3 = 8 by decide]
  rw [hpow]
  constructor
  · rintro ⟨h₁,h₂⟩
    have hh := growth_zero (show weight x = 0 by omega)
    rw [show x + 8 = 8 * (hop x + 1) by omega, Nat.mul_dvd_mul_iff_left (by decide)]
    exact hm.mp h₂
  · intro h
    have hd : 8 ∣ x + 8 := dvd_trans (dvd_mul_right 8 _) h
    have he := (three_even x).mpr (by omega)
    have hh := growth_zero he
    rw [show x + 8 = 8 * (hop x + 1) by omega, Nat.mul_dvd_mul_iff_left (by decide)] at h
    have hf := hm.mpr h
    exact ⟨by omega, hf⟩

/-- All starts whose 13-step window moves from five odd inputs to seven
when its starting time is advanced by three. -/
theorem rare_iff (x : ℕ) :
    (odds 13 x = 5 ∧ odds 13 (hop x) = 7) ↔ x % 1024 = 1016 := by
  have h : (odds 13 x = 5 ∧ odds 13 (hop x) = 7) ↔ 1024 ∣ x + 8 := rare_family 5 x
  rw [h]
  omega

#print axioms odds_head
#print axioms odds_tail_le
#print axioms even_window_bound
#print axioms odd_window_max
#print axioms lag13_max
#print axioms three_even
#print axioms rare_family
#print axioms rare_iff

end TopLag
