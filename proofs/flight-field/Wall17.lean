/- Zolton & ChatGPT (Codex) · 2 January 2027 -/
import Std

/-!
# Wall 17 and the fourth colour

The orbit statements use the ordinary 3n−1 clock. The graph statements
use a hub numbered 0 and six rings of six vertices. A separate rational
interval check links the logarithmic cuts of the app to these two graphs.
-/

namespace Wall17

def step (n : Nat) := if n % 2 = 0 then n/2 else 3*n-1
def tick : Nat → Nat
  | 0 => 17
  | k+1 => step (tick k)

theorem period_and_opposite :
    tick 1 = 50 ∧ tick 2 = 25 ∧ tick 9 = 41 ∧ tick 18 = 17 ∧
    ∀ k ∈ List.range 17, tick (k+1) ≠ 17 := by decide +kernel

/-- The same 101 edges occur before and after the shift. Each cell has a
radial edge and a clockwise edge. Each of the first five rings also supplies
a diagonal across each cut. The one changing diagonal is handled separately. -/
def common : List (Nat × Nat) :=
  (List.range 36).flatMap fun i =>
    let p := i+1
    let next := if i%6 = 5 then i-4 else i+2
    let prev := if i < 6 then 0 else i-5
    (prev,p) :: (p,next) ::
      (if i ≥ 30 ∨ i = 28 then []
       else if i%2 = 0 then [(p+6,next)] else [(p,next+6)])

def edges (shifted : Bool) :=
  (if shifted then (30,35) else (29,36)) :: common

def Good (shifted : Bool) (k : Nat) (c : Nat → Nat) :=
  ∀ e ∈ edges shifted, c e.1 < k ∧ c e.2 < k ∧ c e.1 ≠ c e.2

def schedule (shifted : Bool) (v : Nat) : Nat :=
  [0, 1,2,1,2,1,2, 0,1,0,1,0,1, 2,0,2,0,2,0,
      1,2,1,2,1,2, 0,1,0,1,0,1, 2,0,2,0,2,(if shifted then 0 else 3)][v]?.getD 0

set_option maxRecDepth 4096
set_option maxHeartbeats 1000000

theorem one_exchange :
    common.length = 101 ∧ (29,36) ∉ common ∧ (30,35) ∉ common ∧
    edges false = (29,36)::common ∧ edges true = (30,35)::common := by
  decide +kernel

theorem upper :
    Good false 4 (schedule false) ∧ Good true 3 (schedule true) := by
  unfold Good
  decide +kernel

theorem wheel {k : Nat} {c : Nat → Nat} (h : Good false k c) : 4 ≤ k := by
  have h1 := h (29,30) (by decide +kernel)
  have h2 := h (24,30) (by decide +kernel)
  have h3 := h (30,25) (by decide +kernel)
  have h4 := h (30,31) (by decide +kernel)
  have h5 := h (30,36) (by decide +kernel)
  have h6 := h (29,24) (by decide +kernel)
  have h7 := h (24,25) (by decide +kernel)
  have h8 := h (25,31) (by decide +kernel)
  have h9 := h (36,31) (by decide +kernel)
  have h10 := h (29,36) (by decide +kernel)
  dsimp only at h1 h2 h3 h4 h5 h6 h7 h8 h9 h10
  omega

theorem hub {k : Nat} {c : Nat → Nat} (h : Good true k c) : 3 ≤ k := by
  have h1 := h (0,1) (by decide +kernel)
  have h2 := h (1,2) (by decide +kernel)
  have h3 := h (0,2) (by decide +kernel)
  dsimp only at h1 h2 h3
  omega

def Minimum (shifted : Bool) (k : Nat) :=
  (∃ c, Good shifted k c) ∧ ∀ n c, Good shifted n c → k ≤ n

theorem four_to_three : Minimum false 4 ∧ Minimum true 3 :=
  ⟨⟨⟨_,upper.1⟩,fun _ _ => wheel⟩, ⟨⟨_,upper.2⟩,fun _ _ => hub⟩⟩

#print axioms period_and_opposite
#print axioms one_exchange
#print axioms four_to_three

end Wall17
