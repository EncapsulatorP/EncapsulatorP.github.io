import ExitBound

/-!
# Distinct odd states in an escaping collection
Zolton & ChatGPT (Codex) · 2 January 2027

The table in ExitBound is an external hypothesis. Sorting and distinctness
let us charge the i-th high state at the i-th available odd denominator.
A finite geometric expansion gives a telescoping upper bound on that sum.
No evaluation of a million-term sum is needed by the Lean kernel.
-/
namespace ExitBound.Distinct

def m : Int := 67108865
def den : Int := 30*m^5

/-- 30 times the sum from i = 0 to n-1 of
    m^4 - 2i m^3 + (2i)^2 m^2 - (2i)^3 m + (2i)^4. -/
def poly (n : Int) : Int :=
  30*m^4*n - 30*m^3*n*(n-1) + 20*m^2*n*(n-1)*(2*n-1)
  - 60*m*n^2*(n-1)^2 + 16*n*(n-1)*(2*n-1)*(3*n^2-3*n-1)

/-- The scaled envelope includes one rounding unit for each term. -/
def top (n : Nat) : Int := (unit : Int)*poly n + den*n

theorem identity (i : Int) :
    (poly (i+1) - poly i)*(m+2*i) = den + 960*i^5 := by
  unfold poly den
  grind

private theorem algebra (u c y x n q e d : Int) (h : (y - x)*d = c + e) :
    (u*y + c*(n+1))*d - (c*(q+1) + (u*x + c*n))*d =
    c*u - c*(q*d) + u*e := by grind

theorem inc (i : Nat) :
    den * (charge (67108865+2*i) : Int) + top i ≤ top (i+1) := by
  let d := 67108865 + 2*i
  let q := unit / d
  have h1 : (q : Int) * d ≤ (unit : Int) := by
    rw [← Int.natCast_mul, Int.ofNat_le]
    exact Nat.div_mul_le_self _ _
  have h2 := Int.mul_le_mul_of_nonneg_left h1 (by decide +kernel : 0 ≤ den)
  have h3 : (d : Int) = m + 2*(i : Int) := by unfold d m; omega
  have h4 : 0 < (d : Int) := by unfold d; omega
  have h5 := Int.pow_nonneg (m:=5) (Int.natCast_nonneg i)
  have h6 := Int.mul_le_mul_of_nonneg_left (Int.mul_nonneg (by decide : (0:Int) ≤ 960) h5)
    (Int.natCast_nonneg unit)
  have he := identity i
  change den * (↑(q + 1) : Int) + top i ≤ top (i+1)
  unfold top
  apply Int.le_of_mul_le_mul_right _ h4
  rw [h3] at h2 ⊢
  simp only [Int.natCast_add, Int.natCast_one]
  have hg : ((unit : Int)*poly (↑i+1) + den*(↑i+1))*(m+2*↑i) -
      (den*((q : Int)+1) + ((unit:Int)*poly i + den*↑i))*(m+2*↑i) =
      den*↑unit - den*((q:Int)*(m+2*↑i)) + (unit:Int)*(960*(i:Int)^5) :=
    algebra _ _ _ _ _ _ _ _ he
  omega

theorem mono (i n : Nat) (h : i ≤ n) : top i ≤ top n := by
  induction h with
  | refl => exact Int.le_refl _
  | @step j _ ih =>
    refine Int.le_trans ih ?_
    refine Int.le_trans ?_ (inc _)
    have := Int.mul_nonneg (by decide +kernel : 0 ≤ den) (Int.natCast_nonneg (charge (67108865 + 2*j)))
    omega

theorem perm_cost {xs ys : List Nat} (h : xs.Perm ys) : cost xs = cost ys := by
  induction h with
  | nil => rfl
  | cons _ _ ih => simp only [cost, ih]
  | swap x y zs => simp only [cost]; omega
  | trans _ _ h₁ h₂ => exact h₁.trans h₂

theorem sorted_bound (xs : List Nat) (i : Nat)
    (sort : xs.Pairwise (· ≤ ·))
    (unique : xs.Nodup)
    (odd : ∀ x ∈ xs, x % 2 = 1)
    (high : ∀ x ∈ xs, 67108865 + 2*i ≤ x) :
    den * (cost xs : Int) + top i ≤ top (i+xs.length) := by
  induction xs generalizing i with
  | nil => simp [cost]
  | cons x xs ih =>
    obtain ⟨hx,tail⟩ := List.pairwise_cons.mp sort
    obtain ⟨fresh,unique'⟩ := List.nodup_cons.mp unique
    have ox := odd x (by simp)
    have bx := high x (by simp)
    have b : ∀ y ∈ xs, 67108865 + 2*(i+1) ≤ y := by
      intro y hy
      have := hx y hy
      have := odd y (by simp [hy])
      have hne : x ≠ y := fun e => fresh (e.symm ▸ hy)
      omega
    have h := ih (i+1) tail unique' (fun y hy => odd y (by simp [hy])) b
    have c : charge x ≤ charge (67108865 + 2*i) :=
      Nat.succ_le_succ (Nat.div_le_div_left bx (by omega))
    have d := Int.mul_le_mul_of_nonneg_left (Int.ofNat_le.mpr c) (by decide +kernel : 0 ≤ den)
    have e := inc i
    rw [List.length_cons, show i + (xs.length + 1) = i + 1 + xs.length by omega,
        cost, Int.natCast_add, Int.mul_add]
    omega

theorem distinct_bound (xs : List Nat) (unique : xs.Nodup)
    (odd : ∀ x ∈ xs, x % 2 = 1) (high : ∀ x ∈ xs, 67108865 ≤ x) :
    den * (cost xs : Int) ≤ top xs.length := by
  let cmp := fun (a b : Nat) => decide (a ≤ b)
  have p := xs.mergeSort_perm cmp
  have s := List.sorted_mergeSort (le := cmp) (by simp [cmp]; omega) (by simp [cmp]; omega) xs
  have h := sorted_bound (xs.mergeSort cmp) 0 (s.imp (by simp [cmp]))
    (p.nodup_iff.mpr unique) (fun y hy => odd y (p.mem_iff.mp hy))
    (fun y hy => high y (p.mem_iff.mp hy))
  rw [perm_cost p, p.length_eq, Nat.zero_add, show top 0 = 0 by decide +kernel, Int.add_zero] at h
  exact h

theorem short_bound (xs : List Nat) (unique : xs.Nodup)
    (odd : ∀ x ∈ xs, x % 2 = 1) (high : ∀ x ∈ xs, 67108865 ≤ x)
    (short : xs.length ≤ 941013) : cost xs < 13829172780337380 := by
  have h := Int.le_trans (distinct_bound xs unique odd high) (mono _ _ short)
  have t : top 941013 < den * 13829172780337380 := by decide +kernel
  apply Nat.lt_of_not_ge
  intro h'
  have h'' := Int.mul_le_mul_of_nonneg_left (Int.ofNat_le.mpr h') (by decide +kernel : 0 ≤ den)
  omega

/-- The count is combined over all prefix visits up to (excluding) each
flight's first odd state below 2^26. It is unique odd states that matter. -/
theorem escape (a b c : Nat) (other pre : List Nat)
    (ea : a ≤ 47619047619047620)
    (eb : b ≤ 33947596737810170)
    (ec : c ≤ 24050693247415399)
    (rest : covered other otherCaps)
    (high : ∀ x ∈ pre, 67108865 ≤ x)
    (odd : ∀ x ∈ pre, x % 2 = 1)
    (unique : pre.Nodup)
    (hit : target ≤ a + b + c + other.sum + cost pre + tolerance)
    (missing : a = 0 ∨ b = 0 ∨ c = 0) :
    941014 ≤ pre.length := by
  have s := sum_bound other otherCaps rest
  have t : otherCaps.sum = 1443599758804830 := by decide +kernel
  unfold target tolerance at hit
  by_cases hh : pre.length ≤ 941013
  · have := short_bound pre unique odd high hh
    omega
  · omega

#print axioms escape
end ExitBound.Distinct
