import ShiftPowers

/-! A zero lag leaves one entire binary history free, even among fixed pairs. -/
namespace Histories

/-- Diagonalize against the nonnegative coordinates of any proposed enumeration. -/
theorem histories_uncountable : Uncountable X := by
  apply uncountable_iff_forall_not_surjective.mpr
  intro f hf
  let d : X := fun i => !(f i.toNat i)
  obtain ⟨n,hn⟩ := hf d
  have h : f n (n : ℤ) = !(f n (n : ℤ)) := by
    simpa only [d, Int.toNat_natCast] using congrFun hn (n : ℤ)
  cases e : f n (n : ℤ) <;> simp [e] at h

/-- Keep the stationary coordinate and freeze the other at the empty history.
When both lags vanish, choose the first coordinate. -/
def fixedPairEmbedding {p q : ℤ} (h : p = 0 ∨ q = 0) :
    X ↪ {u : X × X // (lag p u.1, lag q u.2) = u} :=
  if hp : p = 0 then
    ⟨fun x => ⟨(x, empty), Prod.ext (hp ▸ lag_zero x) rfl⟩,
      fun _ _ e => congrArg (fun u => u.val.1) e⟩
  else
    let hq := h.resolve_left hp
    ⟨fun x => ⟨(empty, x), Prod.ext rfl (hq ▸ lag_zero x)⟩,
      fun _ _ e => congrArg (fun u => u.val.2) e⟩

theorem fixed_pair_embedding_injective {p q : ℤ} (h : p = 0 ∨ q = 0) :
    Function.Injective (fixedPairEmbedding h) := (fixedPairEmbedding h).injective

theorem fixed_pair_uncountable {p q : ℤ} (h : p = 0 ∨ q = 0) :
    Uncountable {u : X × X // (lag p u.1, lag q u.2) = u} := by
  letI : Uncountable X := histories_uncountable
  exact (fixed_pair_embedding_injective h).uncountable

#print axioms histories_uncountable
#print axioms fixed_pair_embedding_injective
#print axioms fixed_pair_uncountable

end Histories
