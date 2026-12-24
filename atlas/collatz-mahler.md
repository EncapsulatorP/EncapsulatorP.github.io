# Collatz in two norms

**Exact binary precision for every finite iterate**

Zolton / EncapsulatorP · Derivation and verification with ChatGPT · 24 December 2026

At three shortcut Collatz steps, a polynomial of degree 23 can match the last four binary digits of every output. Degree 24 gets six. Even if we refit every coefficient, degree 23 cannot guarantee five bits.

## What the degree buys

We use the **shortcut map** $T(2u)=u$ and $T(2u+1)=3u+2$. An odd step already includes a division by two. The [integer-spine entry](entries/collatz-integer-spine.html) uses the unaccelerated rule instead. Fix a depth $r\ge1$ and put $F_r=T^{\circ r}$, $F_0(x)=x$, $q=2^r$.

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

**Lean 4.24.0** checks the one-step formula and magnitudes, both shift recurrences, the coefficient recurrence, all-depth divisibility and equality, Newton reconstruction, optimal degree on nonnegative integers and failure of the raw complex term test. The 23 public declarations were replayed with warnings as errors and only the standard axioms `propext`, `Classical.choice` and `Quot.sound` allowed.

**Written proofs** cover the extension to $\mathbb Z_2$, Taylor generating functions, the sharper fixed-depth asymptotic and both meromorphic continuations. The fixed-depth asymptotic is not uniform as the depth increases. We make no claim of mathematical priority, orbit convergence or a zero-based inversion formula. An ordinary zero of a holomorphic transform does not supply a pole for contour inversion.

**Reproduction.** Run `lake env lean -DwarningAsError=true CollatzMahler.lean` with Lean 4.24.0 and Mathlib commit `f897ebcf72cd16f89ab4577d0c826cd14afaafc7`. The proof uses the shortcut rule throughout.

- [Standalone Lean source](CollatzMahler.lean)
- [Keith Conrad, Mahler expansions, especially Theorem 4.1](https://kconrad.math.uconn.edu/blurbs/gradnumthy/mahlerexpansions.pdf)
- [NIST DLMF §25.11, Hurwitz zeta function](https://dlmf.nist.gov/25.11)
- [NIST DLMF §25.2, Riemann zeta function](https://dlmf.nist.gov/25.2)
