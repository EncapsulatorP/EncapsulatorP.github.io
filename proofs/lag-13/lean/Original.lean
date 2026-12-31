import FractalSchedules
import TopThirteen

/-! Compare with the unchanged original FractalSchedules.lean of 29 December. -/
open TwoLeg
namespace TopLag

def encode : TwoLeg.Move → Bool
  | .a => true
  | .b => false

def asOriginal (l : List (TwoLeg.Move × TwoLeg.Move)) :=
  l.map fun p => (encode p.1, encode p.2)

theorem score_agrees (l : List (TwoLeg.Move × TwoLeg.Move)) :
    FractalSchedules.imbalance (asOriginal l) = TwoLeg.score l := by
  induction l with
  | nil => rfl
  | cons p l ih =>
    rcases p with ⟨i,j⟩
    change FractalSchedules.bias (encode i, encode j) +
      FractalSchedules.imbalance (asOriginal l) = _
    rw [ih, TwoLeg.score_cons]
    cases i <;> cases j <;> rfl

theorem action_agrees (l : List (TwoLeg.Move × TwoLeg.Move)) :
    FractalSchedules.play (asOriginal l) = TwoLeg.play (TwoLeg.unpack l) := by
  funext z
  rw [FractalSchedules.schedule, score_agrees, play_pairs,
      show (asOriginal l).length = l.length by simp [asOriginal]]
  rfl

theorem original_driver (τ n x : ℕ) :
    FractalSchedules.play (asOriginal (pairs n x (step^[τ] x))) = driver τ n x :=
  action_agrees _

theorem original_one_neutral :
    FractalSchedules.imbalance [(true,true)] = 0 ∧
    ([(true,true)] : List FractalSchedules.Block).length = 1 := by decide

theorem original_19 :
    ∃ l : List FractalSchedules.Block, l.length = 60 ∧ FractalSchedules.imbalance l = 19 ∧
      FractalSchedules.play l = TwoLeg.block (-117) (-3) := by
  let l := List.replicate 19 (true,false) ++ List.replicate 41 (true,true)
  have h : FractalSchedules.imbalance l = 19 := by decide +revert
  have hl : l.length = 60 := by decide +revert
  refine ⟨l,hl,h,?_⟩
  funext z
  rw [FractalSchedules.schedule, h, hl]
  rfl

theorem original_21 :
    ∃ l : List FractalSchedules.Block, l.length = 60 ∧ FractalSchedules.imbalance l = 21 ∧
      FractalSchedules.play l = TwoLeg.block (-123) 3 := by
  let l := List.replicate 21 (true,false) ++ List.replicate 39 (true,true)
  have h : FractalSchedules.imbalance l = 21 := by decide +revert
  have hl : l.length = 60 := by decide +revert
  refine ⟨l,hl,h,?_⟩
  funext z
  rw [FractalSchedules.schedule, h, hl]
  rfl

theorem original_at_lag13 {s : ℝ} (hs : 0 < s) (n : ℕ) {x : ℕ} (hx : 0 < x) :
    recover s 13 n (observe s 13 x) (observe s 13 (step^[n] x)) =
      FractalSchedules.play (asOriginal (pairs n x (step^[13] x))) := by
  rw [original_driver, all_depths_lag13 hs n hx]

#print axioms score_agrees
#print axioms action_agrees
#print axioms original_driver
#print axioms original_one_neutral
#print axioms original_19
#print axioms original_21
#print axioms original_at_lag13
end TopLag
