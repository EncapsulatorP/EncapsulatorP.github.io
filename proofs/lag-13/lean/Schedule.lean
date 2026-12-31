import ShiftPowers

/-! Chronological schedules on two sign histories. The first item acts first. -/
open Histories
namespace TwoLeg

abbrev Y := Histories.X × Histories.X
def block (p q : ℤ) (z : Y) : Y := (lag p z.1, lag q z.2)
def mirror (a b : ℤ) (z : Y) : Y := (lag a z.2, lag b z.1)
def dx (n : ℕ) (d : ℤ) : ℤ := -(n : ℤ) - 3*d
def dy (n : ℕ) (d : ℤ) : ℤ := -(n : ℤ) + 3*d
def word (n : ℕ) (d : ℤ) := block (dx n d) (dy n d)
def A := mirror 1 (-2)
def B := mirror (-2) 1

inductive Move where
  | a
  | b
  deriving DecidableEq

def step : Move → Y → Y
  | .a => A
  | .b => B

def play : List Move → Y → Y
  | [] => id
  | i :: rest => play rest ∘ step i

/-- The pairs are disjoint. AB in a pair means B acts on the result of A. -/
def unpack : List (Move × Move) → List Move
  | [] => []
  | (i,j) :: rest => i :: j :: unpack rest

def score (L : List (Move × Move)) : ℤ :=
  (L.count (.a,.b) : ℤ) - (L.count (.b,.a) : ℤ)

def pairScore : Move × Move → ℤ
  | (.a,.b) => 1
  | (.b,.a) => -1
  | _ => 0

def witnessPairs : List (Move × Move) :=
  List.replicate 20 (.a,.b) ++ List.replicate 40 (.a,.a)

theorem score_cons (i j : Move) (L : List (Move × Move)) :
    score ((i,j) :: L) = pairScore (i,j) + score L := by
  cases i <;> cases j <;> simp [score, pairScore, List.count_cons] <;> omega

theorem unpack_length (L : List (Move × Move)) :
    (unpack L).length = 2 * L.length := by
  induction L with
  | nil => rfl
  | cons p L ih =>
    obtain ⟨i,j⟩ := p
    simp only [unpack, List.length_cons, ih]
    omega

theorem pack_even : ∀ (L : List Move), Even L.length → ∃ P, unpack P = L
  | [], _ => ⟨[], rfl⟩
  | [_], h => by
    rw [Nat.even_iff] at h
    simp at h
  | i :: j :: L, h => by
    rw [Nat.even_iff, List.length_cons, List.length_cons] at h
    obtain ⟨P,hP⟩ := pack_even L (Nat.even_iff.mpr (by omega))
    exact ⟨(i,j) :: P, by rw [unpack, hP]⟩

theorem play_pair (i j : Move) (z : Y) :
    step j (step i z) = word 1 (pairScore (i,j)) z := by
  cases i <;> cases j <;> simp only [step, A, B, mirror, lag_add, pairScore, word, block] <;> rfl

theorem word_comp (n m : ℕ) (d e : ℤ) (z : Y) :
    word n d (word m e z) = word (n + m) (d + e) z := by
  have hx : dx n d + dx m e = dx (n + m) (d + e) := by unfold dx; omega
  have hy : dy n d + dy m e = dy (n + m) (d + e) := by unfold dy; omega
  simp only [word, block, lag_add, hx, hy]

/-- The normal form for an arbitrary chronological list of disjoint pairs. -/
theorem play_pairs (L : List (Move × Move)) :
    play (unpack L) = word L.length (score L) := by
  induction L with
  | nil =>
    funext z
    simp [play, unpack, word, block, dx, dy, lag_zero, score]
  | cons p L ih =>
    obtain ⟨i,j⟩ := p
    funext z
    change play (unpack L) (step j (step i z)) = _
    rw [ih, play_pair, word_comp, List.length_cons, score_cons, add_comm (score L)]

theorem even_normal_form (L : List Move) (h : Even L.length) :
    ∃ P : List (Move × Move), unpack P = L ∧ play L = word (L.length / 2) (score P) := by
  obtain ⟨P,rfl⟩ := pack_even L h
  refine ⟨P,rfl,?_⟩
  rw [play_pairs, unpack_length, show 2 * P.length / 2 = P.length by omega]

/-- No nonempty sequence of fewer than three pairs can leave a leg stationary. -/
theorem short_pair_lags (L : List (Move × Move)) (h : 0 < L.length) (hs : L.length < 3) :
    dx L.length (score L) ≠ 0 ∧ dy L.length (score L) ≠ 0 := by
  unfold dx dy
  omega

theorem six_step_freeze :
    play [.a,.b,.a,.a,.a,.a] = block (-6) 0 := by
  exact play_pairs [(.a,.b),(.a,.a),(.a,.a)]

theorem witness_length : (unpack witnessPairs).length = 120 := by
  rw [unpack_length]
  simp [witnessPairs]

theorem witness_play : play (unpack witnessPairs) = block (-120) 0 := by
  rw [play_pairs]
  have hlen : witnessPairs.length = 60 := by simp [witnessPairs]
  have hs : score witnessPairs = 20 := by
    simp [score, witnessPairs, List.count_append, List.count_replicate]
  rw [hlen, hs]
  rfl

theorem odd_normal_form (L : List Move) (h : Odd L.length) :
    ∃ a b : ℤ, play L = mirror a b ∧ a + b = -(L.length : ℤ) := by
  cases L with
  | nil => simp at h
  | cons i L =>
    rw [Nat.odd_iff, List.length_cons] at h
    obtain ⟨P,rfl⟩ := pack_even L (Nat.even_iff.mpr (by omega))
    have hs : ∃ a b : ℤ, step i = mirror a b ∧ a + b = -1 := by
      cases i
      · exact ⟨1,-2,rfl,by decide⟩
      · exact ⟨-2,1,rfl,by decide⟩
    obtain ⟨a,b,hs,hab⟩ := hs
    refine ⟨dx P.length (score P) + a, dy P.length (score P) + b, ?_, ?_⟩
    · funext z
      change play (unpack P) (step i z) = _
      rw [play_pairs, hs]
      simp only [word, block, mirror, lag_add]
    · rw [List.length_cons, unpack_length]
      unfold dx dy
      omega

/-- Repeating an odd schedule twice shifts both histories back by its length. -/
theorem odd_square (L : List Move) (h : Odd L.length) :
    play L ∘ play L = block (-(L.length : ℤ)) (-(L.length : ℤ)) := by
  obtain ⟨a,b,hL,hab⟩ := odd_normal_form L h
  funext z
  simp only [Function.comp_apply, hL, mirror, block, lag_add, add_comm b a, hab]

#print axioms score_cons
#print axioms unpack_length
#print axioms pack_even
#print axioms play_pair
#print axioms word_comp
#print axioms play_pairs
#print axioms even_normal_form
#print axioms short_pair_lags
#print axioms six_step_freeze
#print axioms witness_length
#print axioms witness_play
#print axioms odd_normal_form
#print axioms odd_square
end TwoLeg
