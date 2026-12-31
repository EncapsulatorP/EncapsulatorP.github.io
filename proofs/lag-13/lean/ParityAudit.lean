import Boundary

/-! The signed score has the parity of the mixed pairs. The full schedule
allows AA and BB, so a parity restriction on its length requires a hypothesis. -/
namespace TwoLeg

def mixedCount (P : List (Move × Move)) : ℕ :=
  P.count (.a,.b) + P.count (.b,.a)

def equalCount (P : List (Move × Move)) : ℕ :=
  P.count (.a,.a) + P.count (.b,.b)

theorem pair_partition (P : List (Move × Move)) :
    mixedCount P + equalCount P = P.length := by
  induction P with
  | nil => rfl
  | cons p P ih =>
    obtain ⟨i,j⟩ := p
    unfold mixedCount equalCount at ih
    cases i <;> cases j <;> simp [mixedCount, equalCount, List.count_cons] <;> omega

theorem score_parity (P : List (Move × Move)) :
    score P % 2 = (mixedCount P : ℤ) % 2 ∧
    (mixedCount P : ℤ) % 2 = ((P.length : ℤ) - equalCount P) % 2 := by
  have h := pair_partition P
  constructor
  · unfold mixedCount score
    omega
  · omega

theorem score_length_parity_iff (P : List (Move × Move)) :
    score P % 2 = (P.length : ℤ) % 2 ↔ Even (equalCount P) := by
  have h := (score_parity P).1.trans (score_parity P).2
  rw [Nat.even_iff]
  omega

theorem score_bound (P : List (Move × Move)) :
    (score P).natAbs ≤ mixedCount P := by
  unfold score mixedCount
  omega

/-- A witness family with u copies of AB, v of BA and w of AA. -/
def auditPairs (u v w : ℕ) : List (Move × Move) :=
  List.replicate u (.a,.b) ++ List.replicate v (.b,.a) ++ List.replicate w (.a,.a)

theorem audit_counts (u v w : ℕ) :
    (auditPairs u v w).length = u + v + w ∧
    equalCount (auditPairs u v w) = w ∧
    score (auditPairs u v w) = (u : ℤ) - v := by
  simp [auditPairs, equalCount, score, List.count_append, List.count_replicate, add_assoc]

/-- Exact attainability when the number w of equal pairs is prescribed. -/
theorem score_reachable_with_equal (n w : ℕ) (d : ℤ) :
    (∃ P : List (Move × Move), P.length = n ∧ equalCount P = w ∧ score P = d) ↔
      d.natAbs + w ≤ n ∧ d % 2 = ((n : ℤ) - w) % 2 := by
  constructor
  · rintro ⟨P, rfl, rfl, rfl⟩
    have hb := score_bound P
    have ht := pair_partition P
    exact ⟨by omega, (score_parity P).1.trans (score_parity P).2⟩
  · rintro ⟨hb,hp⟩
    let u := (((n : ℤ) - w + d) / 2).toNat
    let v := (((n : ℤ) - w - d) / 2).toNat
    obtain ⟨h₁,h₂,h₃⟩ := audit_counts u v w
    refine ⟨auditPairs u v w, h₁.trans ?_, h₂, h₃.trans ?_⟩ <;>
      unfold u v <;> omega

/-- In the full alphabet each integer from -n through n is attainable. -/
theorem score_reachable (n : ℕ) (d : ℤ) :
    (∃ P : List (Move × Move), P.length = n ∧ score P = d) ↔ d.natAbs ≤ n := by
  constructor
  · rintro ⟨P,rfl,rfl⟩
    have hb := score_bound P
    have ht := pair_partition P
    omega
  · intro h
    obtain ⟨P,h₁,_,h₂⟩ := (score_reachable_with_equal n (n - d.natAbs) d).mpr
      ⟨by omega, by omega⟩
    exact ⟨P,h₁,h₂⟩

theorem score_reachable_mixed (n : ℕ) (d : ℤ) :
    (∃ P : List (Move × Move), P.length = n ∧ equalCount P = 0 ∧ score P = d) ↔
      d.natAbs ≤ n ∧ d % 2 = (n : ℤ) % 2 := by
  simpa only [Nat.add_zero, Nat.cast_zero, sub_zero] using score_reachable_with_equal n 0 d

/-- For fixed counts, certify the score, both lags, and all fixed pairs at once. -/
theorem audit_off_boundary {u v w : ℕ} {d p q : ℤ} {e : ℕ}
    (hn : u + v + w = 60) (hd : (u : ℤ) - v = d)
    (hp : dx 60 d = p) (hq : dy 60 d = q)
    (hb : 3 * |d| ≠ (60 : ℤ)) (he : 2 * max 60 (3 * d.natAbs) = e) :
    (auditPairs u v w).length = 60 ∧ equalCount (auditPairs u v w) = w ∧
    score (auditPairs u v w) = d ∧
    play (unpack (auditPairs u v w)) = block p q ∧
    Nat.card (Fix (play (unpack (auditPairs u v w)))) = 2 ^ e := by
  obtain ⟨h₁,h₂,h₃⟩ := audit_counts u v w
  have hl := h₁.trans hn
  have hs := h₃.trans hd
  refine ⟨hl,h₂,hs,?_⟩
  rw [play_pairs, hl, hs]
  constructor
  · rw [word, hp, hq]
  · have h := off_boundary (n := 60) (d := d) (k := 1) (by decide) hb
    rw [Function.iterate_one, mul_one, he] at h
    exact h

theorem audit_19 :
    (auditPairs 19 0 41).length = 60 ∧ equalCount (auditPairs 19 0 41) = 41 ∧
    score (auditPairs 19 0 41) = 19 ∧
    play (unpack (auditPairs 19 0 41)) = block (-117) (-3) ∧
    Nat.card (Fix (play (unpack (auditPairs 19 0 41)))) = 2 ^ 120 := by
  apply audit_off_boundary <;> decide

theorem audit_21 :
    (auditPairs 21 0 39).length = 60 ∧ equalCount (auditPairs 21 0 39) = 39 ∧
    score (auditPairs 21 0 39) = 21 ∧
    play (unpack (auditPairs 21 0 39)) = block (-123) 3 ∧
    Nat.card (Fix (play (unpack (auditPairs 21 0 39)))) = 2 ^ 126 := by
  apply audit_off_boundary <;> decide

theorem audit_18 :
    (auditPairs 39 21 0).length = 60 ∧ equalCount (auditPairs 39 21 0) = 0 ∧
    score (auditPairs 39 21 0) = 18 ∧
    play (unpack (auditPairs 39 21 0)) = block (-114) (-6) ∧
    Nat.card (Fix (play (unpack (auditPairs 39 21 0)))) = 2 ^ 120 := by
  apply audit_off_boundary <;> decide

theorem audit_22 :
    (auditPairs 41 19 0).length = 60 ∧ equalCount (auditPairs 41 19 0) = 0 ∧
    score (auditPairs 41 19 0) = 22 ∧
    play (unpack (auditPairs 41 19 0)) = block (-126) 6 ∧
    Nat.card (Fix (play (unpack (auditPairs 41 19 0)))) = 2 ^ 132 := by
  apply audit_off_boundary <;> decide

theorem audit_20_mixed :
    (auditPairs 40 20 0).length = 60 ∧ equalCount (auditPairs 40 20 0) = 0 ∧
    score (auditPairs 40 20 0) = 20 ∧
    play (unpack (auditPairs 40 20 0)) = block (-120) 0 ∧
    Uncountable (Fix (play (unpack (auditPairs 40 20 0)))) := by
  obtain ⟨h₁,h₂,h₃⟩ := audit_counts 40 20 0
  have hl : (auditPairs 40 20 0).length = 60 := h₁
  have hs : score (auditPairs 40 20 0) = 20 := h₃
  refine ⟨hl,h₂,hs,?_⟩
  rw [play_pairs, hl, hs]
  have h := on_boundary (n := 60) (d := 20) (by decide) 1
  rw [Function.iterate_one] at h
  exact ⟨rfl,h⟩

#print axioms pair_partition
#print axioms score_parity
#print axioms score_length_parity_iff
#print axioms score_bound
#print axioms audit_counts
#print axioms score_reachable_with_equal
#print axioms score_reachable
#print axioms score_reachable_mixed
#print axioms audit_off_boundary
#print axioms audit_19
#print axioms audit_21
#print axioms audit_18
#print axioms audit_22
#print axioms audit_20_mixed
end TwoLeg
