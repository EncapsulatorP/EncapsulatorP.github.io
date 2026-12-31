import Std

/-!
Time is indexed by the integers. After applying A then B we write AB, in
chronological order. A block never straddles the chosen origin of a word.
An observation of length L compares only the future positions 0,...,L−1.
-/
namespace FractalSchedules
abbrev Line := Int → Bool
abbrev State := Line × Line
abbrev Block := Bool × Bool

def shift (d : Int) (x : Line) : Line := fun i => x (i+d)
def product (p q : State) : State := (p.1,q.2)
def swap (p : State) : State := (p.2,p.1)
def R (a b : Int) (p : State) : State := (shift a p.2, shift b p.1)
def A := R 1 (-2)
def B := R (-2) 1

theorem shift_add (d e : Int) (x : Line) :
    shift d (shift e x) = shift (d+e) x := by
  funext i
  exact congrArg x (Int.add_assoc i d e)

theorem shift_zero (x : Line) : shift 0 x = x := by
  funext i
  exact congrArg x (Int.add_zero i)

def mark (j : Int) : Line := fun i => decide (i = j)

/-- Faithfulness of the shift as a map, not freeness at every point. -/
theorem global_shift (d : Int) : (∀ x, shift d x = x) ↔ d = 0 := by
  refine ⟨fun h => ?_, fun hd => hd ▸ shift_zero⟩
  have e := congrFun (h (mark 0)) 0
  simpa [shift,mark] using e

theorem reversed (a b : Int) (p q : State) :
    R a b (product p q) = product (R a b q) (R a b p) := rfl

theorem undone (a b : Int) (p : State) :
    R (-b) (-a) (R a b p) = p ∧ R a b (R (-b) (-a) p) = p := by
  simp [R,shift_add,shift_zero,Int.add_left_neg,Int.add_right_neg]

theorem mirror (p : State) : swap (A (swap p)) = B p := rfl

theorem square (a b : Int) (p : State) :
    R a b (R a b p) = (shift (a+b) p.1,shift (a+b) p.2) := by
  simp only [R,shift_add,Int.add_comm b a]

theorem involution_iff (a b : Int) :
    (∀ p, R a b (R a b p) = p) ↔ a+b = 0 := by
  constructor
  · intro h
    apply (global_shift _).mp
    intro x
    have eq := h (x,x)
    rw [square] at eq
    exact congrArg Prod.fst eq
  · intro eq p
    rw [square, eq, shift_zero, shift_zero]

def dx (n : Nat) (d : Int) := -(n:Int) - 3*d
def dy (n : Nat) (d : Int) := -(n:Int) + 3*d
def translate (a b : Int) (p : State) : State := (shift a p.1,shift b p.2)
def move (t : Bool) := if t then A else B
def play : List Block → State → State
  | [], p => p
  | b :: bs, p => play bs (move b.2 (move b.1 p))
def bias (b : Block) : Int :=
  match b with
  | (true,false) => 1
  | (false,true) => -1
  | _ => 0
def imbalance : List Block → Int
  | [] => 0
  | b :: bs => bias b + imbalance bs

theorem translate_equal (a b c d : Int) (p : State) (ha : a = c) (hb : b = d) :
    (shift a p.1,shift b p.2) = (shift c p.1,shift d p.2) := by rw [ha,hb]

/-- The same exponents as in the integer model now act as shifts of entire histories. -/
theorem schedule (bs : List Block) (p : State) :
    play bs p = translate (dx bs.length (imbalance bs)) (dy bs.length (imbalance bs)) p := by
  induction bs generalizing p with
  | nil => simp [play,translate,imbalance,dx,dy,shift_zero]
  | cons b bs ih =>
    rcases b with ⟨u,v⟩
    rw [play, ih, imbalance]
    cases u <;> cases v <;>
      simp only [translate, move, bias, A,B,R,shift_add,dx,dy,if_true,if_false,
        Bool.false_eq_true,List.length_cons,Int.natCast_succ] <;>
      apply translate_equal <;> omega

theorem even_preserves (bs : List Block) (p q : State) :
    play bs (product p q) = product (play bs p) (play bs q) := by
  rw [schedule,schedule,schedule]
  rfl

theorem global_x (bs : List Block) :
    (∀ p, (play bs p).1 = p.1) ↔ dx bs.length (imbalance bs) = 0 := by
  simp only [schedule,translate]
  exact ⟨fun h => (global_shift _).mp (fun x => h (x,x)),
    fun h p => (global_shift _).mpr h p.1⟩

theorem global_y (bs : List Block) :
    (∀ p, (play bs p).2 = p.2) ↔ dy bs.length (imbalance bs) = 0 := by
  simp only [schedule,translate]
  exact ⟨fun h => (global_shift _).mp (fun y => h (y,y)),
    fun h p => (global_shift _).mpr h p.2⟩

theorem freeze_iff (bs : List Block) :
    ((∀ p, (play bs p).1 = p.1) ∨ (∀ p, (play bs p).2 = p.2)) ↔
    bs.length = 3 * (imbalance bs).natAbs := by
  rw [global_x, global_y]
  unfold dx dy
  constructor
  · intro h; omega
  · intro h
    by_cases le : imbalance bs ≤ 0
    · left; omega
    · right; omega

theorem freeze_requires_three (bs : List Block)
    (h : (∀ p, (play bs p).1 = p.1) ∨ (∀ p, (play bs p).2 = p.2)) :
    3 ∣ bs.length := ⟨_, (freeze_iff bs).mp h⟩

theorem no_global_return (bs : List Block) (nonempty : 0 < bs.length) :
    ¬ ∀ p, play bs p = p := by
  intro h
  have x := (global_x bs).mp fun p => congrArg Prod.fst (h p)
  have y := (global_y bs).mp fun p => congrArg Prod.snd (h p)
  unfold dx at x
  unfold dy at y
  omega

def prefixMatch (x : Line) (d : Int) (L : Nat) :=
  ∀ i : Nat, i < L → x (i:Int) = x ((i:Int)+d)

/-- A single sign suffices to fake a return to any prescribed finite depth.
Use a marker at L for a backward shift and L+d for a forward shift. -/
theorem rare_witness (d : Int) (hd : d ≠ 0) (L : Nat) :
    ∃ x : Line, prefixMatch x d L ∧ x (L:Int) ≠ x ((L:Int)+d) := by
  by_cases neg : d < 0
  · refine ⟨mark L, ?_, ?_⟩
    · intro i hi
      have h1 : (i:Int) ≠ L := by omega
      have h2 : (i:Int)+d ≠ L := by omega
      simp [mark,h1,h2]
    · have ne : (L:Int)+d ≠ (L:Int) := by omega
      simp [mark,ne]
  · refine ⟨mark ((L:Int)+d), ?_, ?_⟩
    · intro i hi
      have h1 : (i:Int) ≠ (L:Int)+d := by omega
      have h2 : (i:Int)+d ≠ (L:Int)+d := by omega
      simp [mark,h1,h2,show i ≠ L by omega]
    · have ne : (L:Int) ≠ (L:Int)+d := by omega
      simp [mark,ne,hd]

theorem periodic_exception (bs : List Block) (u v : Bool) :
    play bs (fun _ => u,fun _ => v) = (fun _ => u,fun _ => v) := by
  rw [schedule]; rfl

/- A separate parametric family. Set the offsets to 1 and 1−2m.
Its earliest positive length for a globally stationary coordinate is m.
The statements here operate on all inputs rather than periodic exceptions. -/
def offset (m : Nat) : Int := 1 - 2*(m:Int)
def tuned (m : Nat) (t : Bool) := if t then R 1 (offset m) else R (offset m) 1
def mix (m : Nat) : List Block → State → State
  | [], p => p
  | b :: bs, p => mix m bs (tuned m b.2 (tuned m b.1 p))
def travel (m n : Nat) (d : Int) : Int := 2*((n:Int)-(m:Int)*((n:Int)+d))

theorem tuned_schedule (m : Nat) (bs : List Block) (p : State) :
    mix m bs p =
      translate (travel m bs.length (imbalance bs)) (travel m bs.length (-imbalance bs)) p := by
  induction bs generalizing p with
  | nil => simp [mix,translate,imbalance,travel,shift_zero]
  | cons b bs ih =>
    rcases b with ⟨u,v⟩
    rw [mix, ih, imbalance]
    cases u <;> cases v <;>
      simp only [translate,tuned,bias,R,shift_add,travel,offset,if_true,if_false,
        Bool.false_eq_true,List.length_cons,Int.natCast_succ,Int.neg_add,Int.mul_add,
        Int.mul_one,Int.mul_zero,Int.mul_neg,Int.neg_zero] <;>
      apply translate_equal <;> omega

def fixedSide (m : Nat) (bs : List Block) :=
    (∀ p, (mix m bs p).1 = p.1) ∨ (∀ p, (mix m bs p).2 = p.2)

theorem tuned_iff (m : Nat) (bs : List Block) :
    fixedSide m bs ↔
    travel m bs.length (imbalance bs) = 0 ∨ travel m bs.length (-imbalance bs) = 0 := by
  simp only [fixedSide,tuned_schedule,translate]
  constructor
  · rintro (h|h)
    · exact Or.inl ((global_shift _).mp fun x => h (x,x))
    · exact Or.inr ((global_shift _).mp fun y => h (y,y))
  · rintro (h|h)
    · exact Or.inl (fun p => (global_shift _).mpr h p.1)
    · exact Or.inr (fun p => (global_shift _).mpr h p.2)

theorem travel_dvd {m n : Nat} {d : Int} (h : travel m n d = 0) : m ∣ n := by
  unfold travel at h
  have w : (m:Int) ∣ (n:Int) := ⟨(n:Int)+d, by omega⟩
  exact Int.ofNat_dvd.mp w

theorem earliest (m : Nat) (bs : List Block) (h : fixedSide m bs)
    (pos : 0 < bs.length) : m ≤ bs.length := by
  apply Nat.le_of_dvd pos
  exact ((tuned_iff m bs).mp h).elim travel_dvd travel_dvd

theorem diagonal_iff (m : Nat) (hm : 0 < m) (d : Int) :
    travel m m d = 0 ↔ (m:Int) + d = 1 := by
  unfold travel
  constructor
  · intro h
    have h0 : (m:Int) ≠ 0 := by omega
    apply Int.eq_of_mul_eq_mul_left h0
    rw [Int.mul_one]
    omega
  · intro h
    rw [h,Int.mul_one]
    omega

theorem at_first (m : Nat) (hm : 0 < m) (bs : List Block) (e : bs.length = m) :
    fixedSide m bs ↔ imbalance bs = (m:Int)-1 ∨ imbalance bs = 1-(m:Int) := by
  rw [tuned_iff, e, diagonal_iff m hm, diagonal_iff m hm]
  constructor <;> rintro (h | h)
  · right; omega
  · left; omega
  · right; omega
  · left; omega

def witness (m : Nat) : List Block :=
  (true,true) :: List.replicate (m-1) (true,false)

theorem explicit_first (m : Nat) (hm : 0 < m) :
    (witness m).length = m ∧ fixedSide m (witness m) := by
  have rep (r : Nat) : imbalance (List.replicate r (true,false)) = (r:Int) := by
    induction r with
    | zero => rfl
    | succ n ih =>
      rw [List.replicate_succ,imbalance,ih]
      simp only [bias]
      omega
  have len : (witness m).length = m := by
    simp only [witness,List.length_cons,List.length_replicate]
    omega
  refine ⟨len, (at_first m hm _ len).mpr (Or.inl ?_)⟩
  rw [witness,imbalance,rep]
  simp only [bias]
  omega

end FractalSchedules

#print axioms FractalSchedules.shift_add
#print axioms FractalSchedules.shift_zero
#print axioms FractalSchedules.global_shift
#print axioms FractalSchedules.reversed
#print axioms FractalSchedules.undone
#print axioms FractalSchedules.mirror
#print axioms FractalSchedules.square
#print axioms FractalSchedules.involution_iff
#print axioms FractalSchedules.translate_equal
#print axioms FractalSchedules.schedule
#print axioms FractalSchedules.even_preserves
#print axioms FractalSchedules.global_x
#print axioms FractalSchedules.global_y
#print axioms FractalSchedules.freeze_iff
#print axioms FractalSchedules.freeze_requires_three
#print axioms FractalSchedules.no_global_return
#print axioms FractalSchedules.rare_witness
#print axioms FractalSchedules.periodic_exception
#print axioms FractalSchedules.tuned_schedule
#print axioms FractalSchedules.tuned_iff
#print axioms FractalSchedules.travel_dvd
#print axioms FractalSchedules.earliest
#print axioms FractalSchedules.diagonal_iff
#print axioms FractalSchedules.at_first
#print axioms FractalSchedules.explicit_first
