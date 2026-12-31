import Mathlib.NumberTheory.LSeries.Dirichlet

/-! A test of the reversible model before zeta is evaluated.
X is the full two-sided sign space with the product topology. No measure,
flow, coding theorem or identification with arithmetic zeros is assumed. -/
open Topology Filter
namespace Histories

abbrev X := ℤ → Bool
def empty : X := fun _ => false
def shift (x : X) : X := fun k => x (k+1)
def drag (x : X) (n : ℕ) : X := fun k => x (k+n)
def stop (x : X) (n : ℕ) : X := fun k => if k ≤ n then x k else false

theorem approximation (x : X) : Tendsto (stop x) atTop (𝓝 x) := by
  refine tendsto_pi_nhds.mpr fun i => tendsto_const_nhds.congr' ?_
  filter_upwards [eventually_ge_atTop i.toNat] with n hn
  exact (if_pos (by omega : i ≤ (n : ℤ))).symm

theorem tail (x : X) (n : ℕ) : Tendsto (drag (stop x n)) atTop (𝓝 empty) := by
  refine tendsto_pi_nhds.mpr fun i => tendsto_const_nhds.congr' ?_
  filter_upwards [eventually_ge_atTop (n + i.natAbs + 1)] with k hk
  change false = stop x n (i + k)
  simp only [stop, if_neg (show ¬i + (k : ℤ) ≤ (n : ℤ) by omega)]

theorem invariant_value {f : X → ℝ} (hc : Continuous f)
    (hi : ∀ x, f (shift x) = f x) (x : X) : f x = f empty := by
  have it (u : X) (k : ℕ) : f (drag u k) = f u := by
    induction k with
    | zero =>
      have h : drag u 0 = u := by funext i; simp [drag]
      rw [h]
    | succ k ih =>
      have he : drag u (k+1) = shift (drag u k) := by
        funext i
        unfold drag shift
        congr 1
        omega
      rw [he,hi,ih]
  have hv (n : ℕ) : f (stop x n) = f empty := by
    have limit := (hc.tendsto empty).comp (tail x n)
    have constant : Tendsto (f ∘ drag (stop x n)) atTop (𝓝 (f (stop x n))) :=
      tendsto_const_nhds.congr' (Eventually.of_forall fun k => (it _ k).symm)
    exact tendsto_nhds_unique constant limit
  have ca : Tendsto (f ∘ stop x) atTop (𝓝 (f empty)) :=
    tendsto_const_nhds.congr' (Eventually.of_forall fun k => (hv k).symm)
  exact tendsto_nhds_unique ((hc.tendsto x).comp (approximation x)) ca

/-- Every continuous scalar eigenfunction with a unimodular eigenvalue is constant. -/
theorem unit_eigen_constant {f : X → ℂ} {c : ℂ} (hc : Continuous f) (hu : ‖c‖ = 1)
    (he : ∀ x, f (shift x) = c * f x) (x : X) : f x = f empty := by
  have hf : f empty = c * f empty := he empty
  let g : X → ℝ := fun y => ‖f y - f empty‖
  have hg : Continuous g := (hc.sub continuous_const).norm
  have inv (u : X) : g (shift u) = g u := by
    change ‖f (shift u) - f empty‖ = ‖f u - f empty‖
    rw [he, show c * f u - f empty = c * (f u - f empty) by rw [mul_sub,← hf],
      norm_mul,hu,one_mul]
  have h := invariant_value hg inv x
  simpa [g,sub_eq_zero] using h

theorem unit_eigen_trivial {f : X → ℂ} {c : ℂ} (hc : Continuous f) (hu : ‖c‖ = 1)
    (he : ∀ x, f (shift x) = c * f x) (hne : ∃ x, f x ≠ 0) :
    c = 1 ∧ ∀ x y, f x = f y := by
  have hall (x y) := (unit_eigen_constant hc hu he x).trans
    (unit_eigen_constant hc hu he y).symm
  obtain ⟨x,hx⟩ := hne
  refine ⟨mul_right_cancel₀ hx ?_,hall⟩
  rw [← he,one_mul,hall (shift x) x]

#print axioms approximation
#print axioms tail
#print axioms invariant_value
#print axioms unit_eigen_constant
#print axioms unit_eigen_trivial

end Histories
