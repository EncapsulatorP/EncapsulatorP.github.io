import Mathlib

/-! Algebraic branch-pairing, parameter transfer and finite-cycle closure.
The analytic assertions (pole limits, inverse-branch contraction, numerical
root isolation) are deliberately NOT axiomatized or claimed by this file. -/

namespace ZetaBranchPairing

def step (T : ℝ → ℝ) (b s : ℝ) : ℝ := b + T s

def pairing (T : ℝ → ℝ) (s : ℝ) : ℝ := s + T s

theorem two_cycle_iff (T : ℝ → ℝ) (b s t : ℝ) :
    (step T b s = t ∧ step T b t = s) ↔
      (pairing T s = pairing T t ∧ b = s + t - pairing T s) := by
  unfold step pairing
  constructor
  · rintro ⟨h₁, h₂⟩
    constructor <;> linarith
  · rintro ⟨h₁, h₂⟩
    constructor <;> linarith

theorem fixed_iff (T : ℝ → ℝ) (b s : ℝ) :
    step T b s = s ↔ b = s - T s := by
  unfold step
  constructor <;> intro h <;> linarith

theorem fixed_parameter_transfer (b s u v : ℝ) (h : b + u = s) :
    (b + u - v) + v = s := by
  linarith

theorem finite_orbit_sum (T : ℝ → ℝ) (b : ℝ) (s : ℕ → ℝ)
    (h : ∀ k, s (k + 1) = step T b (s k)) (n : ℕ) :
    (Finset.range n).sum (fun k => s k - T (s k)) =
      (n : ℝ) * b + s 0 - s n := by
  induction n with
  | zero => simp
  | succ n ih =>
    rw [Finset.sum_range_succ, ih, h n]
    simp only [Nat.cast_succ, step]
    ring

theorem closed_orbit_sum (T : ℝ → ℝ) (b : ℝ) (s : ℕ → ℝ)
    (h : ∀ k, s (k + 1) = step T b (s k)) (n : ℕ)
    (closed : s n = s 0) :
    (Finset.range n).sum (fun k => s k - T (s k)) = (n : ℝ) * b := by
  rw [finite_orbit_sum T b s h n, closed]
  ring

def reflect (s : ℝ) : ℝ := 2 - s

def mirrorStep (T : ℝ → ℝ) (b s : ℝ) : ℝ := reflect (step T b (reflect s))

theorem reflect_involution (s : ℝ) : reflect (reflect s) = s := by
  unfold reflect
  ring

theorem mirror_step_conjugacy (T : ℝ → ℝ) (b s : ℝ) :
    mirrorStep T b (reflect s) = reflect (step T b s) := by
  unfold mirrorStep
  rw [reflect_involution]

theorem paired_right_unique (T : ℝ → ℝ) (s t₁ t₂ : ℝ)
    (mono : StrictMonoOn (pairing T) (Set.Ioi 1))
    (h₁ : 1 < t₁) (h₂ : 1 < t₂)
    (e₁ : pairing T s = pairing T t₁)
    (e₂ : pairing T s = pairing T t₂) : t₁ = t₂ := by
  have eqv : pairing T t₁ = pairing T t₂ := e₁.symm.trans e₂
  exact mono.injOn h₁ h₂ eqv

-- Mathlib totalizes the zeta function at its pole; the theorem below explicitly
-- excludes s=1 and t=1, as does the mathematical dynamical system.
noncomputable def r (lam s : ℝ) : ℝ :=
  lam / (1 + Real.exp (riemannZeta (s : ℂ)).re)

noncomputable def G (N : ℕ) (lam s : ℝ) : ℝ :=
  (Finset.range N).sum (fun j => (r lam s) ^ (j + 1))

noncomputable def zetaT (N : ℕ) (lam alpha s : ℝ) : ℝ :=
  Real.rpow (G N lam s) alpha

theorem zeta_pairing (N : ℕ) (lam alpha b s t : ℝ)
    (_hs : s ≠ 1) (_ht : t ≠ 1) :
    (step (zetaT N lam alpha) b s = t ∧ step (zetaT N lam alpha) b t = s) ↔
      (pairing (zetaT N lam alpha) s = pairing (zetaT N lam alpha) t ∧
       b = s + t - pairing (zetaT N lam alpha) s) :=
  two_cycle_iff (zetaT N lam alpha) b s t

#print axioms two_cycle_iff
#print axioms closed_orbit_sum
#print axioms mirror_step_conjugacy
#print axioms zeta_pairing

end ZetaBranchPairing
