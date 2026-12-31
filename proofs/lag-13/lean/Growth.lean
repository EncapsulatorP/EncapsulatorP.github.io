import Schedule

/-! Three ordinary Collatz steps. The low and high envelopes are proved on
all positive integers, independently of any orbit sample. -/
namespace TopLag

def step (x : ℕ) : ℕ := if x % 2 = 0 then x/2 else 3*x+1
def bit (x : ℕ) : ℕ := x % 2
def weight (x : ℕ) : ℕ := bit x + bit (step x) + bit (step (step x))
def hop (x : ℕ) : ℕ := step (step (step x))

theorem step_pos {x : ℕ} (hx : 0 < x) : 0 < step x := by
  unfold step
  split <;> omega

theorem hop_pos {x : ℕ} (hx : 0 < x) : 0 < hop x :=
  step_pos (step_pos (step_pos hx))

theorem split_step (x : ℕ) :
    (bit x = 0 ∧ 2 * step x = x) ∨
    (bit x = 1 ∧ step x = 3 * x + 1 ∧ 1 ≤ x ∧ bit (step x) = 0) := by
  unfold bit step
  split <;> omega

/-- The five possible parity words are EEE, OEE, EOE, EEO and OEO. -/
theorem hop_laws (x : ℕ) :
    (weight x = 0 ∧ 8 * hop x = x) ∨
    (weight x = 1 ∧
      ((8 * hop x = 6 * x + 2 ∧ 1 ≤ x) ∨
       (8 * hop x = 6 * x + 4 ∧ 2 ≤ x) ∨
       (8 * hop x = 6 * x + 8 ∧ 4 ≤ x))) ∨
    (weight x = 2 ∧ 8 * hop x = 36 * x + 20 ∧ 3 ≤ x) := by
  unfold weight hop
  rcases split_step x with he|ho
  · rcases split_step (step x) with he'|ho'
    · rcases split_step (step (step x)) with he''|ho''
      · exact Or.inl ⟨by omega, by omega⟩
      · exact Or.inr (Or.inl ⟨by omega, Or.inr (Or.inr ⟨by omega, by omega⟩)⟩)
    · have h := split_step (step (step x))
      exact Or.inr (Or.inl ⟨by omega, Or.inr (Or.inl ⟨by omega, by omega⟩)⟩)
  · have h := split_step (step x)
    rcases split_step (step (step x)) with he''|ho''
    · exact Or.inr (Or.inl ⟨by omega, Or.inl ⟨by omega, by omega⟩⟩)
    · refine Or.inr (Or.inr ⟨by omega, by omega, ?_⟩)
      by_contra hl
      have hbad := ho''.1
      rcases (by omega : x = 1 ∨ x = 2) with rfl | rfl <;> revert hbad <;> decide

theorem weight_le (x : ℕ) : weight x ≤ 2 := by
  have h := hop_laws x
  omega

theorem growth_zero {x : ℕ} (h : weight x = 0) : 8 * hop x = x := by
  have ht := hop_laws x
  omega

theorem growth_one {x : ℕ} (h : weight x = 1) :
    6 * x < 8 * hop x ∧ 8 * hop x ≤ 8 * x := by
  have ht := hop_laws x
  omega

theorem growth_two {x : ℕ} (h : weight x = 2) :
    36 * x < 8 * hop x ∧ 24 * hop x ≤ 128 * x := by
  have ht := hop_laws x
  omega

theorem growth {x : ℕ} (_hx : 0 < x) :
    6 ^ weight x * x ≤ 8 * hop x ∧ 8 * hop x ≤ 8 ^ weight x * x := by
  have hw := weight_le x
  rcases (by omega : weight x = 0 ∨ weight x = 1 ∨ weight x = 2) with h|h|h
  · rw [h, growth_zero h, pow_zero, pow_zero, one_mul]
    exact ⟨le_rfl, le_rfl⟩
  · rw [h, pow_one, pow_one]
    exact ⟨(growth_one h).1.le, (growth_one h).2⟩
  · rw [h]
    change 36 * x ≤ 8 * hop x ∧ 8 * hop x ≤ 64 * x
    have ht := growth_two h
    omega

#print axioms step_pos
#print axioms hop_pos
#print axioms split_step
#print axioms hop_laws
#print axioms weight_le
#print axioms growth_zero
#print axioms growth_one
#print axioms growth_two
#print axioms growth
end TopLag
