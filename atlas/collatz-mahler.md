# Collatz in two norms

**Exact binary precision for three shortcut maps**

Zolton / EncapsulatorP · Derivation and verification with ChatGPT · 24 December 2026

At depth three, six bits require degree 24 for both $3n+1$ and $3n-1$, and degree 28 for $5n+1$. The last step alone determines which degree law applies.

## Three shortcut maps

Each step sends even $n$ to $n/2$. For odd $n$ we use one of the three formulas below. Write $q=2^r$ for $r\ge1$. The quantity $D_b$ is the **minimum degree** among all polynomials with integer binomial coordinates that match the iterate on every nonnegative input modulo $2^b$, with $b\ge1$.

| Odd step | Minimum degree | Six bits at depth 3 |
|:---------|:---------------|:------------------:|
| $(3n+1)/2$ | $q\lceil b/2\rceil$ | 24 |
| $(3n-1)/2$ | $q\lceil b/2\rceil$ | 24 |
| $(5n+1)/2$ | $(q/2)(b+1)$ | 28 |

At five bits all three need degree 24 at depth three. For every odd $b$, the minimum degrees agree. For every even $b$, the $5n+1$ map costs $q/2$ extra degrees. The difference comes from the sum of the two branch multipliers in the last step. Reversing the sign of the constant leaves that sum unchanged.

## Dyadic classification

More generally, let $F$ be integer-valued and affine on each class modulo $q$. This means

$$F(i+qt)=u_i+s_i t,\qquad 0\le i<q,\quad t\in\mathbb Z.$$

Assume at least one $s_i$ is odd. Then **the minimum degrees modulo two and four determine them all**.

$$D_{b+2}(F)=D_b(F)+q,\qquad b\ge1.$$

The odd increment matters. For $F(x)=x$ and $q=2$ both increments are even and $D_b=1$ for every positive $b$.

To find the two initial degrees, put $h=q/2$. Let $E$ shift the input by one and define $\Delta=E-I$ and $B=E^h$. Form the weighted sum

$$C(x)=F(x)+2F(x+h)+F(x+q).$$

For $j=1,2$ let $e_j$ be the greatest order at which the forward difference of $C$ is nonzero as a function modulo $2^j$. To find $e_j$, take the largest $k<q$ with $\Delta^k C(0)\not\equiv0\pmod{2^j}$. This needs only $C(0),\ldots,C(q-1)$. Then $0\le e_1\le e_2<q$ and for every $m\ge1$,

$$D_{2m-1}(F)=mq+e_1,\qquad D_{2m}(F)=mq+e_2.$$

### Why two initial degrees suffice

Set $A=\Delta^q$ and write $I$ for the identity. All these operators commute. The two quotients

$$R=\frac{A-(B+I)^2}{4},\qquad V=\frac{A-(B-I)^2}{4}$$

have integer coefficients in $E$. Indeed, $\Delta^h\equiv B+I\equiv B-I\pmod2$, so both factors in each difference of squares are even. Also $R(1)=-1$ and $V(1)=0$, where evaluation at one describes the action on constants.

Since $C=(B+I)^2F$, the affine condition gives $(B-I)^2C=(E^q-I)^2F=0$. Hence $AC=4VC$ and $\Delta^q C\equiv0\pmod4$. Modulo two, $C$ equals the stride increment, which is odd somewhere. This proves that $e_1,e_2$ exist and are below $q$. Newton inversion lets us read them off from the difference table starting at zero.

Factor $A^m-(4R)^m$ and use $(A-4R)F=C$. Since $A^i C=4^i V^i C$, this gives

$$A^mF=4^mR^mF+4^{m-1}Q_m C,$$

$$Q_m=\sum_{i=0}^{m-1}R^{m-1-i}V^i,\qquad Q_m(1)=(-1)^{m-1}.$$

Reduce modulo $4^{m-1}2^j$. The first term disappears. The difference $\Delta^{e_j}C$ is a nonzero constant modulo $2^j$, because its next difference vanishes. The operator $Q_m$ multiplies that constant by a sign. At every integer $x$ we obtain

$$\Delta^{mq+e_j}F(x)\equiv(-4)^{m-1}\Delta^{e_j}C(0)\pmod{2^{2m-2+j}}.$$

The next difference vanishes at this precision. Thus the last surviving order is exactly $mq+e_j$. Newton inversion gives the upper bound. The difference at that order rules out every smaller degree.

### Every pair of indices occurs

Choose any $0\le u\le v<q$. Take $H(x)=\binom{x}{u}$, adding $2\binom{x}{v}$ if $v>u$. Set all the intercepts $u_i$ to zero. For $0\le i<h$ set $s_i=H(i)$, then set $s_i=H(i)-2s_{i-h}$ for $h\le i<q$. These choices give $C(i)=H(i)$ on the first $q$ inputs. Since $H(u)=1$, some stride is odd. Both $C$ and $H$ have zero $q$th difference modulo four, so they agree modulo four everywhere. Their two indices are exactly $u,v$.

For example, when $q=4$ and $(u,v)=(1,3)$, the increments are $0,1,2,3$. The first four minimum degrees are $5,7,9,11$. This example uses both even and odd increments.

### How the last step picks the formula

Write $F=U\circ G$, where $G$ is the prefix of $r-1$ steps. Allow each step to use $(un+a)/2$ on even inputs and $(vn+c)/2$ on odd inputs, with $u,v,c$ odd and $a$ even. The parameters may change at each step. Use $u,v,a,c$ for the final step.

A displacement $2t$ becomes $ut$ or $vt$. Starting from the identity, induction shows that $G(x),G(x+h),G(x+2h)$ are in arithmetic progression with odd spacing. Their parities therefore alternate. Applying $U$ and summing with weights $1,2,1$ gives

$$C=(u+v)BG+a+c.$$

Thus $e_1=0$. If $u+v\equiv0\pmod4$, then $C$ is constant and odd modulo four, so $e_2=0$. If $u+v\equiv2\pmod4$, then $\Delta^hG\equiv(E^h-I)G\equiv1\pmod2$. Consequently $\Delta^h C\equiv2\pmod4$ and its next difference vanishes modulo four, so $e_2=h$.

The three shortcut maps have $u=1$ and $a=0$. Both signs of $3n\pm1$ give $u+v=4$, while $5n+1$ gives $u+v=6$. The signs still matter for the differences. At depth three and six bits, the final nonzero differences for $3n+1$, $3n-1$ and $5n+1$ have remainders **16, 48 and 32** modulo 64, at orders 24, 24 and 28 respectively.

**Scope and priority.** The [draft research paper](./dyadic-classification.html) gives the general classification, an independent derivation from Sun and Wan’s congruences, and the sharp upper bound when all increments are allowed. Mathematical priority remains provisional. These formulas concern fixed-depth approximation only. They give no bound on stopping times and no conclusion about orbit convergence.

## What the degree buys

For the remaining sections we specialize to the **shortcut map** $T(2u)=u$ and $T(2u+1)=3u+2$. An odd step already includes a division by two. The [integer-spine entry](entries/collatz-integer-spine.html) uses the unaccelerated rule instead. Fix a depth $r\ge1$ and put $F_r=T^{\circ r}$, $F_0(x)=x$, $q=2^r$.

A forward difference is $\Delta f(x)=f(x+1)-f(x)$. The Newton polynomial uses the first $N+1$ entries of the difference table, starting at order zero.

$$a_n^{(r)}=\Delta^n F_r(0),\qquad P_N(x)=\sum_{n=0}^N a_n^{(r)}\binom{x}{n}.$$

**Sharp degree law.** To match $F_r$ modulo $2^b$ for every nonnegative integer $x$, the least possible degree among polynomials with integer binomial coefficients is

$$N_{\min}(r,b)=2^r\left\lceil\frac b2\right\rceil.$$

Equivalently, the best uniform precision at degree at most $N$ is $2\lfloor N/q\rfloor$ bits. The Newton truncation attains it. The guarantee is uniform across inputs. Particular inputs can agree to many more bits.

**An exact failure at degree 23.** For $r=3$, $T^3(24)=3$ while $P_{23}(24)=86\,531\,763$. The difference is $16$ times an odd integer. Their last five bits are $00011$ and $10011$. The first 24 inputs agree exactly by interpolation. The next input exposes the limit.

## Why precision jumps by two

### 1. Follow two nearby parity histories

Let $E$ shift an input by one, so $\Delta=E-I$. On a class modulo $q$, the first $r$ parities are fixed. Each odd step multiplies a displacement by $3/2$, and each even step by $1/2$. Consequently, for any integer $t$,

$$F_r(x+qt)=F_r(x)+c_r(x)t,\quad c_r(x)=3^{s_r(x)},$$

where $s_r(x)$ counts odd inputs among the first $r$ steps. The slope increment is odd. This proves $(E^q-I)^2F_r=0$. Lean uses only the oddness and affine dependence.

There is a stronger identity for the **increment** $L_r=F_r-F_{r-1}$. Write $d=q/2$, $B=E^d+I$. If $y=F_{r-1}(x)$, the three arguments of $T-I$ at inputs $x,x+d,x+2d$ are $y,y+c,y+2c$ with $c$ odd. Their parities alternate. Since

$$T(y)-y=\frac{1-(2y+1)(-1)^y}{4},$$

the alternating affine part cancels with weights $1,2,1$. We get

$$B^2 L_r=1,\qquad B^2\Delta^n L_r=0\quad(n\ge1).$$

This also gives a recurrence **in the order of the coefficient**. Set $\ell_n=\Delta^n L_r(0)$ and let $S$ increase $n$ by one. Since $E=I+\Delta$, the input shift becomes $I+S$ on coefficients.

$$\big((I+S)^d+I\big)^2\ell_n=0\quad(n\ge1).$$

At order zero the right-hand side is 1. At depth two the five weights in increasing order are $4,8,8,4,1$. The first five positive orders $(\ell_1,\ldots,\ell_5)=(-1,3,-3,-3,16)$ give $-4+24-24-12+16=0$. The next coefficient is determined by the previous four.

### 2. Divide a full block by four

Because $d$ is a power of two, repeated squaring modulo two gives $\Delta^d\equiv B\pmod2$. Both $\Delta^d-B$ and $\Delta^d+B$ have even integer coefficients. Their product therefore defines an integral operator

$$R=\frac{\Delta^q-B^2}{4}.$$

It commutes with $B$. On the kernel of $B^2$ we have $\Delta^q=4R$. Moreover $R(1)=-1$, so an everywhere odd function $1+2h$ maps to $-1+2Rh$, again everywhere odd. Each full block supplies a factor of four and preserves oddness after division.

### 3. Prove the bound and attain it

Write $v_2(u)$ for the exponent of two dividing a nonzero integer $u$. For every integer origin $x$, integer $m\ge0$ and order $n>mq$,

$$4^m\mid\Delta^nF_r(x),\qquad v_2\big(\Delta^{(m+1)q}F_r(x)\big)=2m.$$

For the increment, start with the positive order $n-mq$ and apply the block operator $m$ times. At the endpoint the starting order is $q$. Modulo two, $\Delta^q$ acts as $E^q-I$. Over that stride $F_r$ changes by an odd integer, whereas $F_{r-1}$ changes by twice an odd integer. Thus $\Delta^q L_r$ is everywhere odd.

Add back $F_{r-1}$. Its block length is $q/2$, so induction gives the same divisibility for the tail and at least one extra factor of four at the endpoint. At depth zero all differences of order at least two vanish. This proves both statements.

### 4. Rule out a better polynomial

Write $m=\lfloor N/q\rfloor$ and $J=(m+1)q$. Pascal's identity gives Newton inversion on nonnegative integers. At each such input the full sum terminates, and every omitted term is divisible by $4^m$.

For any competing polynomial $P$ of degree at most $N$, $\Delta^J P=0$. If all the errors on $0,\ldots,J$ were divisible by $2\cdot4^m$, their $J$th difference at zero would be too. This contradicts the endpoint equality. A witness therefore occurs by $J$. This establishes the degree law, including its rounding for odd bit counts.

**Written extension to the 2-adic integers.** Each parity branch is continuous on its class. The binomial polynomials have 2-adic norm at most one on $\mathbb Z_2$, by density of the nonnegative integers. The tail bound gives uniform convergence there. The same finite-difference argument proves the exact best error, even for polynomials over $\mathbb Q_2$. Indeed, an error smaller than $4^{-m}$ at every point would stay smaller after any finite number of differences by the ultrametric inequality. Here the norm is the supremum of the 2-adic magnitude over $\mathbb Z_2$.

$$\min_{\deg P\le N}\|F_r-P\|_\infty=4^{-\lfloor N/2^r\rfloor}.$$

## Taylor, Mahler and the two norms

At one step, with $\epsilon(x)=(-1)^x$, the first two coefficients are $a_0=0$ and $a_1=2$. For $n\ge2$,

$$\Delta^nT(x)=-\epsilon(x)(2x+n+1)(-2)^{n-2}.$$

Check $n=2$ on the two parity classes. The induction follows by subtracting the values at $x+1$ and $x$, since the sign flips. At zero this yields $0,2,-3,8,-20,48,-112,\ldots$ and

$$|a_n|=(n+1)2^{n-2},\qquad v_2(a_n)=n-2+v_2(n+1).$$

The 2-adic magnitude is $|u|_2=2^{-v_2(u)}$ for $u\ne0$, with $|0|_2=0$. For example $a_7=256$ has ordinary magnitude $256$ and 2-adic magnitude $1/256$. This explains why a convergent Mahler expansion can give a divergent complex Dirichlet series.

**The Taylor connection.** For polynomials, $\Delta=e^D-I$ with $D$ differentiation. Equivalently, $x^m=\sum_j {m\brace j}j!\binom{x}{j}$ by the Stirling numbers of the second kind. For these iterates we also get a concrete entire function whose Taylor derivatives at zero are the Mahler coefficients.

$$B_r(t)=e^{-t}\sum_{k\ge0}F_r(k)\frac{t^k}{k!}=\sum_{n\ge0}a_n^{(r)}\frac{t^n}{n!}.$$

For fixed depth the samples grow at most linearly, so the first series is entire. Multiplying out gives precisely the alternating binomial sum for the forward difference. This constructs a new analytic function from the integer samples. In particular $B_r^{(n)}(0)=a_n^{(r)}$. The derivatives are taken on $B_r$, whose argument is a complex variable.

At one step the ordinary generating function $A_1(z)=\sum_{n\ge0}a_n z^n$ and the exponential generating function $B_1$ are

$$A_1(z)=2z-\frac{z^2(3+4z)}{(1+2z)^2},\quad |z|<1/2,$$

$$B_1(t)=\frac14+t-\frac{(1-2t)e^{-2t}}4.$$

Both follow by summing $a_n=-(n+1)(-2)^{n-2}$ for $n\ge2$ and restoring orders zero and one.

## What the Mellin transform can see

### The raw series fails at every positive depth

For every complex $s$ the terms $a_n^{(r)}/n^s$ fail to approach zero. Here is the argument used in Lean. If they tended to zero, then $a_n^{(r)}/(-2)^n$ would tend to zero by exponential domination. The same would hold at every fixed nonnegative translate, since shifting the origin adds the next difference to the current one.

Apply the product of $(E^{2^{j-1}}+I)^2$ over $j=2,\ldots,r$ to the positive-order differences. This finite sum of even translates annihilates each increment after the first. On the first iterate all these translates have the same sign at even origins. After dividing by $(-2)^n$ their sum at zero is at most $-3/4$ for $n\ge2$. This contradicts the proposed limit.

### Normalized coefficients retain the same two poles

**Written analysis.** In the order recurrence for $L_j$ the roots are $\omega-1$ with $\omega^{2^{j-1}}=-1$, each of multiplicity two. When $2\le j\le r$, none equals $-2$ and each has magnitude at most $2\cos(\pi/2^r)$. The recurrence solutions are linear combinations of $(A+Bn)(\omega-1)^n$. Thus for fixed $r\ge2$, writing $\rho_r=\cos(\pi/2^r)<1$,

$$b_n^{(r)}=\frac{a_n^{(r)}}{(-2)^{n-2}}=-(n+1)+O_r(n\rho_r^n),\quad n\ge2.$$

This gives the leading ordinary growth at every fixed depth. The bound deteriorates with depth. For $r=1$ the correction vanishes identically. The normalized Dirichlet series $G_r(s)=\sum_{n\ge2}b_n^{(r)}n^{-s}$ is absolutely convergent for $\Re s>2$ and continues as

$$G_r(s)=2-\zeta(s-1)-\zeta(s)+H_r(s),$$

where $H_r(s)=\sum_{n\ge2}(b_n^{(r)}+n+1)n^{-s}$ is entire by locally uniform convergence. The only poles of $G_r$ are at 2 and 1, each with residue $-1$. This is a transform of the normalized coefficients. It does not continue a convergent raw series.

Writing $K_r(t)=\sum_{n\ge2} b_n^{(r)}e^{-nt}$ for real $t>0$, absolute integrability for $\Re s>2$ and the substitution $u=nt$ give

$$\Gamma(s)G_r(s)=\int_0^\infty K_r(t)t^{s-1}\,dt.$$

### Direct values remember the depth

Write $F_r(n)=\alpha_j n+\beta_j$ on the class $j$ modulo $q$, using $1\le j\le q$. Here $\alpha_j=c_r(j)/q$ and $\beta_j=F_r(j)-\alpha_j j$. For $\Re s>2$ the direct series $D_r(s)=\sum_{n\ge1}F_r(n)n^{-s}$ splits into Hurwitz zeta functions.

$$D_r(s)=q^{1-s}\sum_{j=1}^q\alpha_j\zeta(s-1,j/q)+q^{-s}\sum_{j=1}^q\beta_j\zeta(s,j/q).$$

Both sums extend meromorphically. The parity words of length $r$ occur exactly once among the $q$ classes. Indeed, the first $r-1$ bits determine a class modulo $q/2$ by induction. Its two lifts have opposite last bits by the odd increment. Thus a uniform class gives independent fair bits. Each new bit multiplies the old slope by $1/2$ or $3/2$, and applies the same multiplier to the intercept before adding $0$ or $1/2$. Starting from slope one and intercept zero, the mean slope stays one and the mean intercept increases by $1/4$ per step. Since the Hurwitz zeta function has a simple pole of residue one at 1,

$$\operatorname{Res}_{s=2}D_r=1,\qquad \operatorname{Res}_{s=1}D_r=r/4.$$

At one step this reduces to the even–odd split

$$D_1(s)=(3/2-2^{1-s})\zeta(s-1)+(1/2-2^{-s-1})\zeta(s).$$

The direct series detects the depth in its pole at 1. The normalized coefficient series keeps the same pole data at every depth. Neither fact gives a stopping-time law or identifies zeta zeros with Collatz orbits.

## Evidence and scope

**Lean verification.** Lean 4.24.0 checked 36 public theorems with warnings treated as errors. The recorded dependencies use only `propext`, `Classical.choice` and `Quot.sound`. The independent statements expand the binomial sum and specify all three maps directly.

**Broader classification.** Theorems `dyadic_classification` and `degree_recurrence` give the minimum degrees at every precision. Theorem `realize_profile` constructs every admissible pair. Theorem `last_step_profile` gives the final-step criterion. The three applications are `three_plus_degree`, `three_minus_degree` and `five_plus_degree`. The source uses depth $r+1$ to express positive depth.

**Original $3n+1$ proof.** Lean also checks the one-step formula and magnitudes, both shift recurrences, the coefficient recurrence, all-depth divisibility and equality, Newton reconstruction, optimal degree on nonnegative integers and failure of the raw complex term test. The calculator evaluates finite examples with exact integer arithmetic.

**Written proofs** cover the extension to $\mathbb Z_2$, Taylor generating functions, the sharper fixed-depth asymptotic and both meromorphic continuations. The fixed-depth asymptotic is not uniform as the depth increases. We make no claim of mathematical priority, orbit convergence or a zero-based inversion formula. An ordinary zero of a holomorphic transform does not supply a pole for contour inversion.

**Reproduction.** Use Lean 4.24.0 and Mathlib commit `f897ebcf72cd16f89ab4577d0c826cd14afaafc7`. Download the source and the independent statements into the same directory. To check both, run the following command in that Mathlib environment.

```sh
cat CollatzMahler.lean collatz-mahler-statements.txt | lake env lean -DwarningAsError=true --stdin
```

- [Standalone Lean source](CollatzMahler.lean)
- [Independent theorem statements](collatz-mahler-statements.txt)
- [Lean verification record with source hashes and axiom lists](collatz-mahler-receipt.json)
- [Sun and Wan, Lucas-type congruences for cyclotomic ψ-coefficients, Theorems 1.1, 1.2 and 1.5](https://arxiv.org/pdf/math/0512012)
- [Memić and Peco, Some properties of Mahler coefficients of the 2-adic shift, Theorems 2.5 and 2.8](https://doi.org/10.4064/ba211118-31-3)
- [Lagarias, The 3x+1 problem, an annotated bibliography, entry 131 on Müller’s one-step expansion](https://arxiv.org/pdf/math/0309224)
- [Bernstein and Lagarias, The 3x + 1 conjugacy map](https://doi.org/10.4153/CJM-1996-060-x)
- [Keith Conrad, Mahler expansions, especially Theorem 4.1](https://kconrad.math.uconn.edu/blurbs/gradnumthy/mahlerexpansions.pdf)
- [NIST DLMF §25.11, Hurwitz zeta function](https://dlmf.nist.gov/25.11)
- [NIST DLMF §25.2, Riemann zeta function](https://dlmf.nist.gov/25.2)
