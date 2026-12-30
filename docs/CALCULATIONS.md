# Calculations and Strategy

**English** · [Deutsch](RECHENWEGE.md)

This document explains every calculation in the app: where the formulas come from, how they are inverted, and which strategy the optimisers (change build-up, optimal setting, Splice Bot, different diameters, combination width calculator) use to find their suggestions. Function names refer to `index.html`.

The source code uses the German terms. The table in the [README](../README.md#terms) maps them to English: *Tambour* = reel, *Schwarte* = build-up, *Stange* = set, *Eisen* = spool, *Hülse* = core, *Ausschuss* = waste, *Klebestelle* = splice.

**Symbols**

| Symbol | Meaning |
|---|---|
| `H` | Core Ø (inner, set) |
| `K` | Spool Ø (reel spool) |
| `F` | Correction factor |
| `d` | Roll diameter of a set |
| `n` | Number of sets in a row |
| `D` | Target Ø |
| `s` | Build-up (radial) |
| `Tmax` | Max. reel Ø |

All lengths are given in the same unit.

---

## 1. Basic principle: conservation of area

A wound paper web with thickness *t* and length *ℓ* has the cross-sectional area *t · ℓ*. Wound up, it forms a ring. A ring with outer Ø *a* and inner Ø *i* has the area

```
π/4 · (a² − i²)
```

When the paper is rewound from the reel onto sets, web length and thickness stay the same, so the area does too:

```
π/4 · ((K + 2s)² − K²)  =  Σ π/4 · n · (d² − H²)
```

The factor π/4 appears on both sides and cancels out. That is why the app works everywhere with the **paper area** in "diameter²":

```
A = Σ n · (d² − H²)
```

## 2. Main calculator: sets → build-up (`schwarte`, `update`)

From `(K + 2s)² − K² = A` it follows that:

```
s₀ = (√(A + K²) − K) / 2 · F
```

**Correction factor F:** Paper usually sits on the reel with a slightly different winding hardness than on the finished set. Pure geometry then does not match practice exactly. F is an empirical factor that you calibrate once on your own machine:

```
F = measured build-up / calculated build-up
```

It acts directly on the net build-up.

**Single / cumulative:** Each set row shows two values. *Single* is the build-up of this row alone. *Cumulative* is the build-up of all rows up to this one. The cumulative value tells you at which build-up on the reel that row is finished.

### Waste and splices as rings

Waste and splices are entered as *from–to* ranges, measured from the spool, just as you would measure on the reel. Each range is a ring on the reel:

```
ring = (K + 2·to)² − (K + 2·from)²
```

The rings are paper that must additionally be on the reel. Their areas are added to the net area:

```
d₀    = K + 2·s₀                     (reel Ø for the sets only)
L     = Σ ring                       (every row counts, e.g. 2 reels with 0–3 each = 2 rings)
s     = (√(d₀² + L) − K) / 2         (required build-up)
Ø     = K + 2·s
```

**Why the rings use their real radii:** The rings sit at a fixed place on the reel. Near the spool, one centimetre of build-up is less paper than further out. The ring area therefore gives exactly the amount of paper that is lost there. This amount is added on top of the net reel.

**Utilisation:** The app shows `Ø / Tmax` as a percentage bar. Above 100 % it shows "too large!".

### Inverse: build-up → paper area (`paperFor`)

The optimisers need the reverse direction. Given a build-up *s* including all rings *L*, how much set paper does it contain?

```
dT   = K + 2s
dN²  = dT² − L                          (remove the rings)
s₀   = (√dN² − K) / 2                   (real net build-up)
x    = 2·s₀ / F + K                     (remove the factor)
A    = x² − K²
```

If `dN² ≤ K²`, the build-up consists of waste only, so `A = 0`.

The function `schwForPaper(c, P, L)` is its counterpart. It converts paper area *P* on a reel with loss ring *L* into build-up:

```
dN = K + F · (√(P + K²) − K)
s  = (√(dN² + L) − K) / 2
```

---

## 3. Splice Bot (`abCalc`)

### 3.1 Task

There are up to 12 **partial reels** with remaining build-up, some with waste at the bottom next to the spool. They should be turned into sets on target. Reels can be spliced into **chains**: when one is empty, the next one continues. Every splice costs time and is a quality risk, and every remainder is waste. We look for the grouping of the reels into chains with **as little waste as possible and as few splices as possible**.

### 3.2 Rules

| Rule | Default | Meaning |
|---|---|---|
| Splice limit without waste | 10 cm | Remaining build-up from which the remainder must be spliced on. Below it, it is waste. |
| Splice limit with waste | 12.3 cm | The same for reels with waste at the bottom. |
| Max. oversize | 5 mm | Sets may be this much larger than target, never more than 5 mm. |
| Max. undersize | 5 cm | Sets may be this much smaller, but only if the paper is just short of one more set on target. |
| Max. splices per set | 2 | The maximum number of splices allowed inside one finished set. |
| Winders | 2 | Number of winders across which the PM reels are distributed. |
| Waste at bottom of PM reel | 0 | Loss ring on the new reel from the PM. |

The bot is **self-contained**. From the main calculator it only takes the parameters core, spool, factor, max. reel Ø and unit. Sets, waste and splices from the main screen are not included.

### 3.3 Preparation per reel

For each partial reel with build-up *s* and waste at the bottom *a*, the bot calculates:

```
L  = (K + 2a)² − K²             own loss ring
p  = paperFor(s, L)             usable paper
Lp = paperFor(limit, L)         paper equivalent to the splice limit
```

With `P = D² − H²` (paper of one target set) and `Pmin = (D − undersize)² − H²`, all amounts are comparable in "fractions of a set".

### 3.4 Evaluating a chain (every subset)

For **every** one of the `2^m − 1` subsets of reels (4,095 with 12 reels), the bot evaluates what happens if exactly these reels are spliced together:

1. Paper `X = Σ p`. Number of sets `k = ⌊X / Pmin⌋`.
2. **Diameter:**
   - *Tight* case, i.e. `X ≤ k · P`: the paper is enough for k sets, but not for k on target. The k sets are made evenly smaller, rounded down to the grid and clamped to `[D − undersize, D]`.
   - Otherwise: k sets exactly on target.

   The remainder is then `r = X − k · (d² − H²)`.
3. **Where does the remainder stay?** The remainder sits in the *last* reel of the chain. The bot chooses as the last reel the one on which the remainder is most likely to fall **below the splice limit**: among the reels that can hold the remainder, it takes the one with the largest limit value `Lp`.
4. **Splice or waste?** If the remainder is at least the splice limit, it must be spliced to the next PM reel. That is one more splice, but no waste. Below the limit it is waste.
5. **Oversize instead of a splice:** If a splice would be needed, the bot checks whether the k sets, up to +5 mm larger, use enough paper for the remainder to fall below the splice limit. If so, the splice is dropped.
6. **Oversize instead of waste:** If a remainder is left as waste, the sets are made larger up to the oversize limit (`d = min(D + oversize, √(X/k + H²))`). That way as much paper as possible ends up in the sets instead of the waste. This does not apply to a remainder that goes to the PM anyway.
7. **Checking the order:** Splices sit where a reel ends, i.e. at cumulative paper amounts. If such a point falls inside a set, the splice is *in* that set. The bot looks for an order of the reels in which no set contains more than "max. splices per set". With up to 6 reels it tries all permutations; above that it uses heuristics (descending, ascending, alternating large/small). The remainder reel always comes last. If there is no valid order, the chain is invalid.
7a. **Stubs without a set of their own:** If the paper of a chain of several reels is not enough for a single set (k = 0), the chain is only valid if the stubs *together* reach at least the splice limit (`X ≥ max Lp`). They are then spliced to each other and together to the next PM reel: n splices (n − 1 between them, 1 to the PM), all in the first PM set, so n ≤ "max. splices per set". A stub below the splice limit therefore only becomes waste if it can be spliced neither into a chain with sets nor together with other stubs to the PM.
8. **Key figures of the chain:**

   | Figure | Value |
   |---|---|
   | Waste | Remainder if it is not spliced, otherwise 0 |
   | Splices | (reels in the chain − 1) + 1 if spliced to the PM |
   | Deviation | k · \|d − D\| |
   | Splice remainder | Paper that goes to the PM |

### 3.5 Exact optimisation: dynamic programming over subsets

We look for the best **partition** of all reels into chains. The objective is

```
f[set of reels][splices] = the K best partitions (least total waste first)
```

Ties are broken by the smaller deviation from target, then by the smaller splice remainder.

Recursion: for every set of reels *M* and every subset *S ⊆ M* that contains the lowest element of *M*:

```
f[M][a + b] = min( chain(S) + f[M \ S][b] ),   a = splices of S
```

The condition "S contains the lowest element" makes sure each partition is counted only once. The running time is `O(3^m · S)`. With 12 reels that is about 530,000 subset pairs, which runs in about one second in the browser. With the usual 2–6 stubs there is no noticeable wait. The result is **provably optimal** under the rules of 5.4, not just a heuristic.

### 3.6 Which suggestions are shown

`f[all][0 … 2m]` gives a "splices ↔ waste" curve. Only the **Pareto points** are shown: an option with more splices only appears if it lowers the waste by more than 0.5 % of a set.

**Preselection:** The bot always preselects the option with the **fewest splices**, because a splice is worse than a bit more waste. Options with more splices and less waste are shown next to it and can be selected with a tap.

Waste is shown as the remaining build-up on the reel in question. The app rounds down here so that, for example, 12.29 is not shown as 12.3 and mistaken for the limit. Next to it is the fraction of a target set.

### 3.7 Next-best groupings

The mathematically best plan is not always the smartest one in practice. If, for example, a stub first has to be moved for a few minutes from one winder to the other, a slightly worse grouping is often the better choice. That is why, for the selected number of splices, the bot shows the **next-best groupings** next to the optimum. How many is set by the “Groupings shown” field under “Advanced rules”: `K` = optimum plus alternatives, default 3, at most 10.

For this, the dynamic programming stores not just the best solution per state `(set of reels, splices)`, but the **`K` best** ("k-best DP"). This list is sorted in the same order as for the optimum: waste, then deviation from target, then splice remainder. When combining `chain(S) + f[M \ S][b]`, each of the `K` solutions of the rest is considered. Because the lists are sorted, the loop stops as soon as a combination is worse than the current `K`-th best entry. Each solution remembers which of the `K` solutions of the rest it uses, so each plan can be traced back completely.

Because every partition is produced by exactly one path (lowest element in S, see 5.5), the plans are always **different groupings**. They are also truly the `K` best, not just any good ones. If fewer groupings exist for the selected number of splices, the bot shows fewer.

Each button shows:

- **the chains**, e.g. `T2 · T1+T4 · T3+T5`, so you see at a glance which stubs go together.
- **what the alternative costs**:

  | Label | Meaning |
  |---|---|
  | `+x sets waste` | more waste, as a fraction of a target set (shown from 0.5 % of a set) |
  | `same waste · further from target` | the same waste, but the sets deviate more from target |
  | `equivalent` | no difference in the key figures |

A tap shows the complete plan of the alternative, including the PM change sizes.

### 3.7a Constraints ("What if")

The situation at the machine can be entered as constraints (“Constraints” section in the bot: choose a rule, pick the reel(s) or winder, add). The bot then calculates exactly:

| Constraint | Effect on the calculation |
|---|---|
| A not with B | Every chain containing A and B is invalid. |
| Splice A with B | Every chain containing only one of the two is invalid. |
| A alone | Every chain with A and other reels is invalid. A remainder of A may still go to the PM. |
| A runs first | A comes first in its chain and is never the remainder reel at the end. At most one such reel per chain. |
| A on winder r + do not move | Reels on different winders may not be in the same chain. Reels without a location are free. A stub gets its PM reel on its own winder. |
| Max. n splices | Solutions with more splices are not offered. |

Invalid chains get the value ∞ in the DP. If there is no valid grouping, the bot says so.

### 3.8 Next reel at the PM: change size

Remainders above the splice limit ("stubs") are spliced to a fresh reel from the paper machine. The question is at what build-up the PM reel must be changed so that *stub + new paper* give exactly full sets on target.

For a stub with paper *g* and k sets:

```
new paper    N = k · P − g
change build-up = schwForPaper(N, L_PM)      (L_PM = waste at bottom of PM reel)
```

The app lists the values for k = 1, 2, … up to the max. reel Ø. There is also the row "Splice remainder only": the build-up the stub alone would give on the new reel.

**Several stubs:** The default is **"One PM reel per stub"**. Each stub gets its own PM reel and therefore its own PM splice. The PM reels are distributed across the winders in turn: stub 1 → winder 1, stub 2 → winder 2, stub 3 → winder 1 (next-but-one PM reel), and so on. This way, stubs that do not fit together are never forced into one reel.

As a fallback you can choose **"All on one PM reel"**. The stubs are then spliced one after another to one PM reel, while the "max. splices per set" rule is checked. Whatever no longer fits goes to the next-but-one PM reel.

---

## 4. Change build-up (`scCalc`, `distribute`, `editRow`)

**Task:** A new reel build-up is given, for example because the reel turns out larger or smaller. We want new set diameters that use exactly this paper.

1. Target paper `A = paperFor(T)`.
2. Limits relative to the target D. The fixed values scale with the unit:

   | Limit | Value | Meaning |
   |---|---|---|
   | `lo` | D − 5 cm | Lower limit |
   | `hi` | D + 3 mm | Stage 1: normal oversize |
   | `hiAbs` | D + 5 mm | Stage 2: absolute limit |

   If A lies outside `[Σ n(lo²−H²), Σ n(hiAbs²−H²)]`, the task has no solution. The app then reports the smallest or largest build-up that can be reached.

**"Proportional" mode:** All free rows are scaled by the same factor *f* and clamped to `[lo, hi]`:

```
d'(f) = clamp(d · f, lo, hi)
```

`Σ n · (d'(f)² − H²)` increases monotonically with *f*, so the app finds the right *f* by **bisection** (100 steps). The clamping has this effect: rows that hit a limit stay there, and the others take up the rest.

**"Balance" mode:** All free rows get the same diameter:

```
d_eq = √(A_rest / N_free + H²)
```

**Stage 2:** If even "all at +3 mm" is not enough, all free rows are raised *together* and evenly above +3 mm, up to at most +5 mm. That way no single set sticks out above the normal size while others still have room.

**Fixing values:** If you change a value in the preview, that row is fixed and the remaining free rows compensate. To keep this always solvable, `editRow` first calculates the allowed range for that row:

```
v_min = √((A − A_fixed − Σ_free n(hiAbs² − H²)) / n + H²)
v_max = √((A − A_fixed − Σ_free n(lo² − H²))   / n + H²)
```

Inputs outside this range are clamped and the app shows a note. At least one row always stays free; if necessary, the oldest other fixed row is released.

---

## 5. Optimal setting (`optCalc`)

**Task:** The number of sets stays the same. The *last* set should come as close as possible to the target D, but not above it. The other sets are adjusted evenly and are never smaller than `D − tolerance` (5 cm).

1. Target paper `A = paperFor(T)`. If the displayed build-up was taken over unchanged, the app uses the exact, unrounded value. Otherwise the display rounding would create "phantom paper" that would then be distributed across the sets.
2. The last set needs `lastA = D² − H²`.
3. All earlier sets get **the same change δ**, but at least `D − tolerance`. δ is found by bisection until:

   ```
   Σ n · (max(d + δ, minD)² − H²) = A − lastA
   ```

   The same change instead of the same factor means that all rows keep their spacing to each other, just as you would set it on the machine.
4. **Rounding to the grid** (e.g. 0.1 or 1). Each earlier row can be rounded down or up. With up to 12 rows, the app tries **all 2ᴿ combinations** and keeps the one where the last set is `≤ D` and closest to D:

   ```
   last = √(A − Σ n(dᵢ² − H²) + H²)
   ```

5. If the paper is not enough for all sets with at least `D − tolerance`, the app distributes evenly across all sets (`√(A/N + H²)`) and shows a warning.

---

## 5b. Running metres calculator (`lmCalc`, `fwCalc`, `feCalc`, `tsCalc`, `wvCalc`)

### Running metres ↔ diameter

For the same paper, length is proportional to paper area. From a known value (n₀ sets at Ø d₀ have M₀ running metres in total) follows the factor metres per area unit and set:

```
p = M₀ / (n₀ · (d₀² − H²))
running metres(n, d) = p · n · (d² − H²)
```

`H` comes from the parameters. Rule of thumb: at 125 cm and H = 10.6, 1 cm of Ø is about 1.6 % of the set length.


### Running metres per grade from the grade list (`xRef`, `xMeters`)

In Parameters → Grades any number of grades can be stored, because the running metres change with grade and basis weight: name, basis weight `g₀`, running metres `M`, number of sets `n` and optionally Ø `d₀`. If “Grades” and the grade are chosen in the running metres calculator (“Known”) or in the set timer, it is converted automatically:

```
m₁ = M / n                                  running metres per set
m  = m₁ · g₀ / g                            other basis weight g (same density: length ∝ 1 / g)
m  = m · (d² − H²) / (d₀² − H²)             other Ø d (only if d₀ is given)
```

Example (made-up values): grade A, 60,000 m, 80 g/m², 3 sets, Ø 100 cm, H = 15 cm → 20,000 m per set; at 70 g/m² 22,857 m; at 70 g/m² and Ø 95 cm 20,577 m. The running metres calculator needs the Ø of the grade for this; the set timer also works without Ø (then the metres per set apply to any Ø).

One grade can be set as the **default grade**; it is then set in all calculators that use grades. The calculation always uses the current running metres of the chosen grade, not just its basis weight: two grades with the same g/m² can have different running metres per set. Grade values changed by hand in a calculator are marked “values changed” and no longer follow the grade.

**Tab “Basis weight” in the running metres calculator:** choose a grade (or enter basis weight `g₀`, running metres `M`, sets `n₀` and Ø `d₀` by hand), then wanted: number of sets `n`, Ø `d` and basis weight `g` (empty = `g₀`):

```
running metres = n · (M / n₀) · g₀ / g · (d² − H²) / (d₀² − H²)
```

Example (made-up values): grade A (80 g/m², 60,000 m, 3 sets, Ø 100 cm, H = 15 cm), wanted 4 sets at Ø 95 cm at 70 g/m² → 82,309 m (20,577 m per set). “Save as grade” stores the values under a name in the grade list; an existing name is overwritten.

### Reel change calculator (`wvCalc`, main page)

Reel change at the reel-up, all values as build-up as on the display. After pressing, the PM keeps running during the change sequence and `E = v · t / 60` metres are wound (`v` m/min, `t` s). `p` comes from the grade (as above); build-up ↔ metres: `m(s) = p · paperFor(s)`, `s(m) = schwForPaper(m / p)`.

```
target m_Z = m(target build-up)  |  n · p · (d² − H²)
press at   = s(m_Z − E) − δ
```

**Correction:** with the pressed display build-up `P` and the actually reached build-up `A` of the last change, the expected value is `A' = s(m(P) + E)`; the deviation `δ = A − A'` counts as an offset of the display and is subtracted next time. Without `v`/`t`, `E = m(A) − m(P)` is used instead. δ can also be negative: if the reached build-up is below the pressed one (`A < P`), the display shows too much and you press correspondingly later. This needs PM speed and duration, because otherwise the length run during the sequence only follows from `m(A) − m(P)` and must be positive.

**Basis weight:** `p` contains the factor `g₀ / g`. With a higher basis weight fewer metres fit on the same paper area, so the build-up grows faster per metre. This applies in every step: sets à Ø → running metres (`n · p · (d² − H²)`), running metres → build-up (`s(m)`) and the metres `E` of the change sequence. The thickness is assumed to grow with the basis weight (same bulk); for a clearly different bulk use a separate grade with measured values, small deviations are caught by the correction.

**Grade change:** for the next reel a new grade can be chosen or its values (basis weight, running metres, sets, Ø) entered; empty fields take the value of the current grade. This also covers the case where the basis weight stays the same but a different calender pressure gives more or fewer running metres per set – `p_new` then comes from the running metres of the new grade. The correction `δ` is calculated with the current grade (that is how the last change ran), target `m_Z`, the metres `E` and the press point with `p_new` of the new grade: `press = s_new(m_Z,new − E) − δ`. For comparison it shows where you would have pressed with the current grade. Heavier paper → build-up grows faster per metre → press earlier; lighter → later.

**Run time calculator (tab 2):** the run time of one reel `T` (hours, minutes, optional seconds) and its size (running metres `M_T` or build-up → `m(s)`) give `v = M_T / T`. With it: run time for `n` sets at `d` = `n · p · (d² − H²) / v`, for `L` running metres = `L / v`, for `k` reels = `k · T`. Without a size, `v` from the “change point” tab is used.

### Running metres ↔ reel build-up (`tsCalc`, tab “Running metres ↔ Ø”, bottom)

From the grade (as for the defect) comes `p = M / n₀ · g₀ / g / (d₀² − H²)` metres per unit of paper area. Running metres `T` → build-up `s = schwForPaper(T / p)` (from the spool, with winding factor, without waste/splices), reel Ø `K + 2·s`; the other way round `T = p · paperFor(s)`; from `n` sets at `d`: `T = n · p · (d² − H²)`. “Split into sets” `k`: each set `T / k` metres, Ø `√(T / (k · p) + H²)`. Plus `T / (p · (d₀² − H²))` sets at `d₀`.

### Defect, reel still at the PM: change size (`feCalc`, mode “Reel still at the PM”)

The defect is already wound (at `X` m from the spool), the reel is still running. The change size `T` is free, so the defect can always be placed at a set change: `k − 1` sets at target (`S = p · (D² − H²)`), the k-th ends at the defect, ideally in the middle `Dm`:

```
T_ideal(k) = X + (k − 1) · S + p · (Dm² − H²)
T_from(k)  = X + (k − 1) · S + p · (Dmin² − H²)
T_to(k)    = X + (k − 1) · S + p · (Dmax² − H²)
```

The matching reel build-up `schwForPaper(T / p)` is shown. k = 1, 2, … are shown up to the max. reel Ø; if `T_ideal` is above it, the change is at the max. and the Ø of the defect set is given for that.

What remains after the defect (`X` metres) does not depend on `T`. As above, the app checks whether m sets fit within the tolerance, otherwise whether all at `Dmax` work with a rest in the core (at most “max. rest in the core”). If neither works, it says how much would have to stay in the core (`X − m · p · (Dmax² − H²)`, as build-up) and how much is missing for one more set (`(m + 1) · p · (Dmin² − H²) − X`). A tap takes `T_ideal` as running metres into the mode “Reel already wound”.

**Graphic:** the reel is drawn as a cross-section: spool, the sets as rings from the outside in (radius `K/2 + schwForPaper(rest / p)` at each change), the rest in the core and a red ring at radius `K/2 + schwForPaper(X / p)` – that is where the defect is.

**Sets on the reel:** if a number `N` is given, for each k the number of sets after the defect `m = N − k` is fixed and scored (as above: within tolerance, at max. with rest in the core, or below min.); counts for which the paper after the defect is not enough are dropped. `m = 0` (everything from the defect on stays in the core) is only shown if `X` is less than half a target set, if “max. rest in the core” allows it, or if there is no other option. Sets below min. are marked red. Options where a set would be more than 5 cm below `Dmin` or above `Dmax` are dropped in both modes. In the mode “Reel already wound” only ways of running with exactly `N` sets are shown.

**Target of the defect set:** under “Additional settings” a Ø `Dz` can be entered at which the set with the defect should end; empty = middle `Dm`. The formulas above then use `Dz` instead of `Dm`. If `Dz` is below `Dmin` or above `Dmax`, it is still used, but a warning is shown. `Dmin` and `Dmax` can also be entered there (empty = target − 5 cm and target + 5 mm); the middle, the scoring and all checks then follow them.

### Defect in a wound reel: way of running (`feCalc`, tab “Defect”)

Here the reel is already wound. Known are its running metres `T` (or the build-up, converted via `paperFor`) and the defect at `X` m from the spool. Unwinding from the outside, `R = T − X` metres come before the defect and `X` metres after it. Metres per set come from the grade: `p = (M / n) · (g_grade / g) / (d_grade² − H²)`, a set with Ø `d` has `p · (d² − H²)` metres.

**Before the defect (k sets):** the last of these sets ends exactly at the defect, aiming for the middle `Dm` between `Dmin = D − 5 cm` and `Dmax = D + 5 mm`, so variations in running metres have room. The k − 1 sets before it run at the same size:

```
d_before = √((R − p · (Dm² − H²)) / ((k − 1) · p) + H²)   (rounded to 1 mm, limited to Dmin … Dmax)
defect set = R − (k − 1) · p · (d_before² − H²)  → Ø
```

k is valid if the defect set is between `Dmin` and `Dmax`. The score is the distance from the middle (share of half the tolerance) plus half the deviation of `d_before` from target.

**After the defect (m sets):** the same, but the last set aims for target `D`. If the last one would be above `Dmax`, the sets after the defect run at `Dmax` (as large as allowed) and the rest stays in the core (score 0.5 + 4 · rest / metres of a target set). If the remainder is not enough for a full set, it says “below min.”; this variant scores worse than rest in the core.

**Ways of running:** the best counts before and after the defect are combined and sorted by the sum of the scores. With few sets there are gaps (k sets only cover `k · p · (Dmin² − H²)` to `k · p · (Dmax² − H²)`). If no count fits, the app shows the way of running with all sets the same size that comes closest to the tolerance and says by how much it is above or below.

**Recalculation:** after set i, the metres left on the reel are entered. The actual Ø of that set follows from the difference to the previous remainder. If the defect has not been reached yet, the remaining sets up to the defect are redistributed with `R' = remainder − X`. If that no longer works with the same count, the app suggests another count. After the defect, the remainder is spread over the remaining sets, the last one again as close to target as possible.

**Rest in the core:** in the mode “Reel already wound” there is no limit (`Mmax = ∞`); what stays in the core is shown in red. The winder unwinds from the outside, so the sets before the defect do not change. If the last set after the defect would be above `Dmax`, all sets after it run at `Dmax` and the rest `X − m · p · (Dmax² − H²)` stays in the core. That way as little as possible is left. Ways of running where the defect stays in the core entirely are only offered if `X` is less than half a target set or no usable set is possible after the defect: then `T − X` metres are spread over sets (scored with a penalty of 0.5 + 4 · X / metres of a target set). In the mode “Reel still at the PM” a build-up `r` can optionally be entered as a limit (`Mmax = p · paperFor(r)` metres, empty = any).

**Example** (made-up values): grade 60,000 m for 3 sets at Ø 100 cm, core 15 cm, reel 150,000 m, defect at 40,000 m, target 120 cm. 110,000 m lie before the defect: 3 sets at 116.6 cm, the 4th ends at the defect at Ø ≈ 117.8 cm (middle). 40,000 m remain after it: 1 set at 115.0 cm and a last one of about 82.3 cm.

## 5c. Different diameters – least waste (`dmCalc`)

### Task

From one reel with the available build-up `S`, sets with several target diameters `D₁ … Dₘ` (up to 6) are to be wound. We look for the counts `n₁ … nₘ` that leave the least paper over. The 3 best options are shown.

### Paper and allowed ranges

The available paper comes from `paperFor` as everywhere else. An optional waste at the bottom of the reel `a` is subtracted as a loss ring `L = (K + 2a)² − K²`:

```
A = paperFor({K, F, L}, S)
```

Each target Ø gets the same tolerance as in the Splice Bot: `loᵢ = Dᵢ − undersize`, `hiᵢ = Dᵢ + oversize` (default 5 cm and 5 mm, oversize at most 5 mm). A combination `n` needs

```
minU = Σ nᵢ · (loᵢ² − H²)      maxU = Σ nᵢ · (hiᵢ² − H²)      targetU = Σ nᵢ · (Dᵢ² − H²)
```

It is possible if `minU ≤ A`. The rest is `max(0, A − maxU)`. If the rest is 0, the paper can be used up exactly.

### Choosing the diameters

All sets with the same target Ø get the same Ø. So that the paper is used up exactly, the Ø² are shifted linearly between target and limit, by the same fraction `f` for all types:

```
A ≥ targetU:  dᵢ² = Dᵢ² + f · (hiᵢ² − Dᵢ²),   f = (A − targetU) / (maxU − targetU)
A < targetU:  dᵢ² = Dᵢ² − f · (Dᵢ² − loᵢ²),   f = (targetU − A) / (targetU − minU)
```

This keeps every Ø inside its allowed range. If there is still rest, all are at `hiᵢ`.

### Search and ranking

The app tries all count combinations (depth-first search, cut off as soon as `minU > A`). A fixed count per row is used as given. With "Each Ø at least 1×" every count is at least 1. For the last Ø the search counts down from the largest possible number and stops as soon as rest appears, because fewer sets can then only leave more rest. Options are ranked by

1. the least rest,
2. the smallest largest deviation from target (relative to its tolerance),
3. more sets.

With very many combinations (over 1 million steps) the search is limited and a note is shown. The rest is given as build-up (`schwForPaper` without loss ring) and as a share of the paper. "Use in the calculator" writes the sets (Ø rounded to 0.01) and the bottom waste into the main calculator, which then gives the available build-up again.

## 5d. Combination width calculator (`kbCalc`)

### Purpose

On the winder, the paper web of the reel is cut into several rolls side by side. This layout is called a **combination**, its total width the **combination width**. The combination width has two limits:

- **Maximum combination width** `Wmax`: if the combination is wider, no edge trim is left on the winder and the edges of the web are not cut cleanly.
- **Narrowest combination** `Wmin`: if the combination is narrower, the edge trim strip gets too wide and clogs the chute to the pulper.

On top of that comes the number of knives: every winder can only cut a certain number of rolls side by side. This **max. rolls per combination** `R` always applies; otherwise the calculator would suggest combinations that cannot be run at all.

Everything between the combination and the maximum width is waste. The calculator is mainly meant for a **grade or basis weight change** on the paper machine: reject rolls that have to be re-run should fit into a combination that loses as little paper as possible.

### Inputs

| Field | Meaning |
|---|---|
| Narrowest combination (cm) | `Wmin`, lower limit of the combination width (empty = none) |
| Maximum combination width (cm) | `Wmax`, upper limit, required |
| Max. rolls per combination | `R`, the most rolls the winder can cut with its knives, required |
| Combinations shown | how many combinations are listed (empty = 3, at most 20) |
| Roll width (cm) | width `bᵢ` of a roll, up to 8 rows, “+ Add row” |
| Count | `rᵢ` rolls of this width that must be in the combination (empty = any) |
| Each width at least 1× / Width may be dropped | whether every width entered has to appear at least once |

The **count** is not an upper limit: if more rolls of the same width fit and leave less waste, the calculator adds them. Rows with the same width are merged and their counts added.

### Calculation

A combination is a set of counts `n₁ … nₘ`. Its width and waste are

```
W = Σ nᵢ · bᵢ
waste = Wmax − W
allowed if Wmin ≤ W ≤ Wmax and Σ nᵢ ≤ R
waste in % = (Wmax − W) / Wmax · 100
missing rolls = Σ max(0, rᵢ − nᵢ)
```

The app works in 1/100 cm as integers, so that e.g. 3 × 70.5 cm adds up to exactly 211.5 cm and no rounding errors occur at the limits. It sorts the widths in descending order and tries all counts with a depth-first search. Each width gets at most as many rolls as there is room for up to `Wmax` and as there are knives left up to `R`. For the last width only as many of the largest possible counts are checked as combinations are shown: more rolls there make the combination wider without meeting any count worse, so smaller counts can never be better. After more than 2 million steps the search is limited and a note is shown.

### Ranking of the combinations

1. **Fewest missing rolls**: combinations that contain all given rolls always come first, even if another combination would have less waste.
2. **Least waste**, i.e. the widest combination.
3. **Fewer rolls** for the same width.

If there are fewer combinations with all rolls than are to be shown, combinations with missing rolls fill up the list. They are marked “1 roll missing” or “x rolls missing”. If no combination meets all counts, a note is shown above.

### Display

Each combination shows the combination width, the waste in cm and per cent, a bar with the layout (hatched = waste), the rolls per width, the number of rolls (“5 of max. 5”) and the distance to the narrowest combination. Each width with a count is marked “count 2 ✓”, “count 1 + 2 extra” or “count 2 – 1 missing”.

### Example

Rolls 120 cm (count 2), 85 cm (count 1) and 70.5 cm (any), combination 480 to 510 cm, max. 5 rolls per combination, “Width may be dropped”:

| Rank | Combination | Width | Waste | Count |
|---|---|---|---|---|
| 1 | 2 × 120 + 3 × 85 | 495 cm | 15 cm (2.9 %) | met, 85 cm 2× extra |
| 2 | 2 × 120 + 2 × 85 + 1 × 70.5 | 480.5 cm | 29.5 cm (5.8 %) | met |
| 3 | 3 × 120 + 2 × 70.5 | 501 cm | 9 cm (1.8 %) | 1 roll missing (85 cm) |

Rank 3 has the least waste, but it is missing the 85 cm roll. Only the first two combinations contain all given rolls. The combination 1 × 120 + 2 × 85 + 3 × 70.5 = 501.5 cm would have even less waste, but needs 6 rolls and is therefore left out. With max. 4 rolls only 4 × 120 = 480 cm remains (1 roll missing).

If the counts cannot be fitted at all, e.g. 150 cm (count 2) and 100 cm (count 2) at 380 to 400 cm (500 cm together), the calculator shows the combinations with the fewest missing rolls: 2 × 150 + 1 × 100 = 400 cm with no waste, 1 roll missing.

### If no combination fits

If no combination at all lies between `Wmin` and `Wmax`, the app searches up to `Wmax + largest width` for the closest combinations that contain all given rolls and have at most `R` rolls:

- **Too narrow**: the widest combination below `Wmin`, shown as “x cm below the narrowest combination”,
- **Too wide**: the narrowest combination above `Wmax`, shown as “x cm above the maximum width”.

Example: 200 cm (count 3) at 300 to 320 cm gives “Too wide · 600 cm, 280 cm above the maximum width” and a note that the given rolls are already 600 cm wide together. The only options then are to reduce the count, spread the rolls over several combinations or add other widths. If more rolls are given than `R` (e.g. count 3 with max. 2 rolls), the calculator says so directly.

### Limits

The calculator plans a single combination. It does not spread an order quantity over several combinations. It does not take knife spacing, minimum widths per roll or the core width allowance into account: to include them, enter the roll widths with the allowance. Results are saved in the history (filter “Combination width”).

## 5e. Patterns in tonnes (`kfCalc`, tab 2 of the combination width calculator)

### Purpose
An order in tonnes per roll width (e.g. 100 t of 126 cm, 120 t of 95 cm, 80 t of 84 cm, 31 cm “rest as it comes”) is split over several cutting patterns – as in the paper technologist exam.

### Inputs
Untrimmed working width `W`, edge trim per side `R` (default 2 cm), optional max. rolls per combination, roll widths with the requirement in t. Empty requirement = “rest as it comes” (only fills up).

### Calculation
- Usable width = `W − 2·R`, edge trim of a pattern = `W − used width`.
- Each pattern finishes exactly one ordered width (main width):
  `weight per cm = open tonnes of the main width ÷ (count × width)`.
- Every other width gets `count × width × weight per cm`, the edge trim `edge trim × weight per cm`. These tonnes are subtracted (rounded to kg, as on paper) from the order; more than ordered is not allowed.
- All orders and all patterns into which no further roll fits are searched.

### Ranking (textbook rule)
In each pattern the main width has the most rolls, and among the possible patterns the one with the smallest edge trim is used. Sorted by total edge waste (equal to the kg → more main-width rolls first). The best split by pure calculation without this rule is shown additionally (collapsible) if it has less edge waste.

### Example (exercise no. 26)
605 cm, 2 cm edge trim: 4 × 126 + 95 (trim 6 cm, 0.198413 t/cm) → 6 × 84 + 95 (trim 6 cm, 0.158730 t/cm) → 6 × 95 + 31 (trim 4 cm, 86.072 t ÷ 570 = 0.151004 t/cm). Edge waste 1.190 + 0.952 + 0.604 = **2.747 t**. Without the textbook rule 2.641 t would be possible.

## 5f. Set timer (`stProfile`, `stNow`)

### Purpose
Third tab in the **winder tools**. Wind a set virtually alongside a winder without flying change: progress, current Ø, time left and the clock time it will be done.

### Calculation
- Running metres `L`: entered, or from the reference set of the running metres calculator: `L = M_ref ÷ (n_ref · (D_ref² − H²)) · (D² − H²)`.
- Linear ramps: ramp-up `t_u` (0 → v), ramp-down `t_d` (v → 0). Metres in the ramps `v · (t_u + t_d) / 2`.
- If `L` is shorter than that, the peak speed is `v_p = √(2·L·v / (t_u + t_d))` (same acceleration, triangular profile).
- Wound metres `m(t)` from the trapezoid/triangle profile, Ø now `d = √(H² + (D² − H²) · m / L)`.
- The start is stored as a timestamp, so the timer keeps running with the app closed. “Already wound” moves the start to the matching point of the profile.
- “Already running at Ø `d₀`” (set already at full speed): already wound `m₀ = L · (d₀² − H²) / (D² − H²)`, start at full speed; if `m₀` would still be in the ramp-up, the rest is calculated without ramp-up, if it is already in the ramp-down, the timer continues there.

- Extrapolation “Number of sets” `n` with “Change time per set” `W`: total `n · T + (n − 1) · W` (`T` = run time from standstill). If a set is running it counts as the first: done at `now + time left + (n − 1) · (T + W)`. Example 5 sets of 13:31, 2 min change: 1:15:35.
- Comparison “Other speed” `v₂` (`n` times for `n` sets): the same set (running metres, ramp times) is calculated with `v₂`; the timer shows `T(v₂) − T(v)` of the run time from standstill in minutes – green = faster, red = slower (under 3 s: same time). Example 29,003 m, ramps 115 s each: 2,500 m/min 13:31, 2,300 m/min 14:32 → 1.0 min slower.

### Example
2,500 m/min, ramps 115 s each, 29,003 m: 4,792 m in the ramps, 9:41 min at full speed, 13:31 min in total.

## 5g. Winder tools: knife setting and core width allowance (`mzZugabe`, `updateMesser`, `updateZugabe`)

### Purpose
On the winder the knives are set by hand with a tape measure. Cutting exactly to the roll width makes the finished roll slightly too narrow, so a small allowance in millimetres is added to every roll width. The **Winder tools** button (German: RSM Tools) opens a window with three tabs: **Knives** (knife setting), **Core** (core width) and **Set timer** (chapter 5f).

### Knife setting calculation
- The allowance comes from a table roll width → allowance. Defaults: 35 and 45 cm → 0.5 mm, 63 cm → 0.9 mm, 70 cm → 1 mm, 105 cm → 1.5 mm, 126 cm → 1.8 mm, 140 cm → 2 mm, 160 cm → 2.1 mm, 189 cm → 2.4 mm, 210 cm → 2.5 mm, 222 cm → 2.6 mm, 270 cm → 2.7 mm. Up to 140 cm this is exactly 1 mm per 70 cm of width; above that the curve flattens.
- Between two table points `(b₁, z₁)` and `(b₂, z₂)` the allowance is interpolated linearly: `z = z₁ + (z₂ − z₁) · (b − b₁) / (b₂ − b₁)`.
- Below the smallest or above the largest table value, its allowance applies; the row is marked (*).
- The allowance is rounded to 0.1 mm. Knife setting = roll width + allowance (in cm with two decimals).
- Several rolls: combination incl. allowance = sum of all knife settings. **From 1st knife** shows the position of every knife as the running sum of the knife settings, if everything is measured from one point.
- The table can be adjusted in the window (change, add, delete values) and is stored on the device; “Restore default values” resets it.

### Core width calculation
Allowance = core width × per mille / 1000, e.g. 140 cm × 2.0 ‰ = 2.8 mm → 140.28 cm.

### Example
2 × 126 cm + 95 cm: 126 cm → 1.8 mm → 126.18 cm. 95 cm lies between 70 cm (1 mm) and 105 cm (1.5 mm): 1 + 0.5 · 25 / 35 = 1.36 → 1.4 mm → 95.14 cm. Combination 347.50 cm (5.0 mm allowance). Knives from the first: 0 – 126.18 – 252.36 – 347.50 cm. 180 cm lies between 160 cm (2.1 mm) and 189 cm (2.4 mm): 2.1 + 0.3 · 20 / 29 = 2.31 → 2.3 mm → 180.23 cm.

## 6. Rounding and tolerances

- All results are shown with one decimal place. Internally the app keeps calculating with unrounded values so that rounding errors do not add up.
- Set diameters in the Splice Bot lie on a 1 mm grid (0.1 cm). When paper is consumed, the app rounds down so that it never plans more paper than is available.
- The fixed limits are stored in cm and converted via the unit:

  | Unit | Factor |
  |---|---|
  | `mm` | × 10 |
  | `cm` | × 1 |
  | `m` | × 0.01 |

## 7. Limits of the model

- The model assumes uniform paper thickness and winding density. The correction factor F absorbs deviations globally, not per layer.
- Sets with different cores in one calculation are not supported.
- The Splice Bot handles up to 12 partial reels at once. Beyond that, the exact optimisation would be too slow.

---

## 8. How the app is built: HTML, script and technology

This chapter explains everything that has nothing to do with paper and build-up: how the file is structured, how it stores data, translates, runs offline and how the website, the offline file and the Android app are made from it.

### One single file

The whole app lives in **one file `index.html`** – no framework, no build step, no external libraries. It has three parts in a fixed order:

1. **`<head>`** with meta data (title, description, Open Graph for link previews), the link to `manifest.json` and two small scripts that run *before* drawing: one takes over saved values after a move from an old address (`#import=` in the link), the other sets the design and font size right away so nothing flickers while loading.
2. **`<style>`** with all the CSS. Colours use CSS variables (`--bg`, `--card`, `--text`, `--accent` …). Every design is just a block `html[data-theme="…"] { … }` that overrides these variables, plus a few special rules.
3. **`<body>`** with the HTML: header, the areas of the main page as `<section data-sec="…">` and all calculators as dialogs `<div class="dlg" id="…Dlg">`. At the end there is **a single `<script>`** with all the JavaScript.

Images (icons, design previews, buttons) are in the folder `img/`. Everything else – including the calculators – is text in `index.html`.

### Main page and dialogs

The main page is a list of areas (`section`). Each has a handle at the top right (`.mv`) to move it; the order is stored in `state.secOrder`. If an update adds a new area, it is placed behind its predecessor in the default order, so your own arrangement is kept.

Every calculator is a dialog: a full-screen backdrop `.dlg` with a card `.dlg-card`. It opens by setting the class `on`; a click on the backdrop or “Close” removes it. Calculators with several parts have tabs (`.seg` with `data-tab`) that only show and hide areas (`hidden`). Below every calculator dialog a link “How it is calculated” to the matching page of these docs is added automatically.

### Data: everything on the device

There is **no server storage and no account**. All inputs are in one object `state`, which is written as JSON to the browser's `localStorage` on every change (key `tambourcalc-v1`) and read again at start. The history (calculated results) is stored separately under `reelcalculator-history`.

The pattern is the same everywhere:

- An input field has an entry in a list like `[['feX', 'x'], …]` (field id → key in the state).
- An `input` event writes the value into the state, saves and calls the calculation function (`…Calc`).
- A `…Fill` function writes the saved values back into the fields when opening.

If the format changes, small migrations in the code (e.g. an old single grade becomes the list `state.xlms`) keep saved values across updates.

### Numbers

Inputs are read with `num()`: comma or point, empty fields give `NaN`, so “not filled in” stays different from “0”. Outputs are formatted with `fmt(x, digits)` for the language (German: `1.234,5`, English: `1234.5`). The unit (cm, mm, inch …) comes from the parameters and is applied to tolerances and grids via `unitScale()`.

### German and English

The app is written in German. English works in two ways:

- **Fixed texts** in the HTML are translated through a table `I18N = { "German text": "English text", … }`. When switching, a function walks over all text nodes and attributes (`placeholder`, `title`, `aria-label`, `alt`) and replaces exact matches. An observer (`MutationObserver`) also translates everything added to the DOM later.
- **Calculated texts** in the script are written in both languages directly: `L('german', 'english')` returns one or the other depending on the language setting.

So every new text needs either an entry in `I18N` or an `L(…)`.

### Designs, font and layout

The designs (e.g. Slate, Ocean, Midnight, Daylight, Neon, Glass …) are just sets of CSS variables, chosen via `data-theme` on `<html>`. The font size sets a factor on the base font. Both are saved and already applied in the `<head>`.

### What's new

The list `NEWS` in the script holds date and points in German and English for every version, newest first. If the top version is newer than the last one seen, a dot appears on the “New” button.

### Graphics

The reel graphic for the defect is **SVG** built as text: concentric circles with `stroke-width` as ring thickness, colours from the CSS variables so they fit every design. There is no image library.

### Offline: PWA with service worker

`manifest.json` makes the page installable (name, icons, colours). `sw.js` is a **service worker**:

- On install it puts `index.html`, the manifest and all images into a cache with a version name (`CACHE = 'reelcalculator-vNNN'`).
- For every request it tries the network first (so updates arrive right away) and falls back to the cache without a connection.
- For a new version the name is counted up; on activation it deletes old caches.

That is why the app also works without a connection after the first visit.

### Offline file

For computers that cannot reach the website there is a **single HTML file**: a small script embeds all images from `img/` as Base64 (`data:` URLs) directly into `index.html` and removes the manifest link. The file runs with a double click in the browser, without a server.

### Android app

The APK is a thin shell around the same `index.html`:

- `MainActivity.java` opens a **WebView** with JavaScript and DOM storage (for `localStorage`) and loads `index.html` from the app assets. External links (e.g. the calculations) open the normal browser.
- `android/build.sh` builds without Gradle, directly with the Android tools: `aapt2` (resources and manifest), `javac` + `d8` (Java → dex), `zipalign` and `apksigner` (signature with its own key). Version code and name are passed in when calling it.

### Calculation pages

`build-docs.py` creates the pages under `/rechenwege/` and `/calculations/` from this document (and the German version): Markdown is converted to HTML, the `##` chapters are grouped into pages, plus navigation, language switch, `sitemap.xml` and the chapter links in the “About” area. Imprint and privacy policy come from a separate script.

### Deploy

`deploy-web.sh` runs `build-docs.py` and copies `index.html`, `sw.js`, manifest, images and the generated pages to the web server (nginx with TLS). Then search engines are told about changed pages via IndexNow. For every version:

1. Entry in `NEWS`, count up the cache name in `sw.js`.
2. Build the calculation pages, build the offline file.
3. Deploy the web version, build the APK.
4. Push the changes to the GitHub repository and create a release with the APK.

### Privacy in the code

The app calculates entirely on the device. There are no analytics scripts, no cookies, no fonts or libraries from other servers. Saved values do not leave the device.

