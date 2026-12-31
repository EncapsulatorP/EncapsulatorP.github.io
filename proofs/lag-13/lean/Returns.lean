import ShiftPowers

/-! Signed returns of the full two-sided binary shift.
Fixed histories include all shorter periods dividing the lag.
A return count is a count of points, not an eigenspace dimension. -/
namespace Histories

/-- Read the representative in [0, |p|), including for negative lags and indices. -/
def returnIndex {p : ℤ} (hp : p ≠ 0) (k : ℤ) : Fin p.natAbs :=
  ⟨(k % p).toNat, by
    have h := Int.emod_lt k hp
    have hn := Int.emod_nonneg k hp
    omega⟩

theorem returnIndex_add {p : ℤ} (hp : p ≠ 0) (k : ℤ) :
    returnIndex hp (k + p) = returnIndex hp k := by
  apply Fin.ext
  simp only [returnIndex, Int.add_emod_self]

theorem returnIndex_fin {p : ℤ} (hp : p ≠ 0) (i : Fin p.natAbs) :
    returnIndex hp i.val = i := by
  apply Fin.ext
  change (↑i.val % p).toNat = i.val
  have eqn : (↑i.val : ℤ) % (p.natAbs : ℤ) = (i.val : ℤ) :=
    Int.emod_eq_of_lt (by omega) (by omega)
  rcases lt_or_gt_of_ne hp with h | h
  · rw [show (p.natAbs : ℤ) = -p by omega, Int.emod_neg] at eqn
    rw [eqn, Int.toNat_natCast]
  · rw [show (p.natAbs : ℤ) = p by omega] at eqn
    rw [eqn, Int.toNat_natCast]

theorem fixed_read {p : ℤ} (hp : p ≠ 0) {x : X} (hx : lag p x = x) (k : ℤ) :
    x (returnIndex hp k).val = x k := by
  have per : Function.Periodic x p := fun i => congrFun hx i
  have h := per.int_mul (k / p) (k % p)
  rw [Int.cast_id, Int.emod_add_ediv'] at h
  change x (↑(k % p).toNat) = x k
  rw [Int.toNat_of_nonneg (Int.emod_nonneg k hp)]
  exact h.symm

/-- Restrict a fixed history to one block. The inverse repeats the block in both directions. -/
def fixedLagEquiv {p : ℤ} (hp : p ≠ 0) :
    {x : X // lag p x = x} ≃ (Fin p.natAbs → Bool) where
  toFun x i := x.val i.val
  invFun w := ⟨fun k => w (returnIndex hp k), by
    funext k
    exact congrArg w (returnIndex_add hp k)⟩
  left_inv x := Subtype.ext (funext (fixed_read hp x.property))
  right_inv w := funext fun i => congrArg w (returnIndex_fin hp i)

theorem fixed_lag_card {p : ℤ} (hp : p ≠ 0) :
    Nat.card {x : X // lag p x = x} = 2 ^ p.natAbs := by
  rw [Nat.card_congr (fixedLagEquiv hp), Nat.card_eq_fintype_card,
      Fintype.card_fun, Fintype.card_bool, Fintype.card_fin]

/-- Splitting the two coordinates does not require either lag to be nonzero. -/
def fixedPairEquiv (p q : ℤ) :
    {u : X × X // (lag p u.1, lag q u.2) = u} ≃
      {x : X // lag p x = x} × {y : X // lag q y = y} :=
  (Equiv.subtypeEquivRight (fun _ => Prod.ext_iff)).trans
    (Equiv.subtypeProdEquivProd (p := fun x : X => lag p x = x)
      (q := fun y : X => lag q y = y))

theorem fixed_pair_card {p q : ℤ} (hp : p ≠ 0) (hq : q ≠ 0) :
    Nat.card {u : X × X // (lag p u.1, lag q u.2) = u} = 2 ^ (p.natAbs + q.natAbs) := by
  rw [Nat.card_congr (fixedPairEquiv p q), Nat.card_prod,
      fixed_lag_card hp, fixed_lag_card hq, pow_add]

#print axioms returnIndex
#print axioms returnIndex_add
#print axioms returnIndex_fin
#print axioms fixed_read
#print axioms fixedLagEquiv
#print axioms fixed_lag_card
#print axioms fixedPairEquiv
#print axioms fixed_pair_card
end Histories
