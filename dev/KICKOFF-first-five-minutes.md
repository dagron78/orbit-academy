# KICKOFF — The First Five Minutes

**Written** 1 Sep 2026, branch `first-five-minutes` off `drag-notes-and-honest-verdicts`
@ `5873d28` (2 commits ahead of `main`, tree clean).
**Argued from** a fresh product walk of the shipped build in a real browser (Playwright,
`127.0.0.1:8731`), as `CLOSEOUT-payoff.md` §intro requires of any third programme: *"its plan
should be argued from a fresh product review, not sketched here."*

**Per the Payoff retrospective's standing rule: flag what is wrong in this spec.** Five of nine
slices corrected their own kickoff's central claim. Assume this one is wrong somewhere too.

---

## 1. The finding, measured

Every recommendation in `REVIEW-competitive-2026.md` has shipped — A1/A2/A3, B1/B2/B3, and all
four C1 missions in P6. **The gap is no longer capability.** It is that the first ninety seconds
of the game do not work, and no suite can see it because every defect is a rendering,
resolution, or sequencing fact rather than a physics fact.

### 1.1 The first lesson's subject is invisible

Gravity Lesson 1 (`n:-4`, The Fall) tells the player, in the brief and in objective 1:

> *"Your only job is to watch two numbers trade: ALT falling, VEL rising."*

Sampled from the running game at the default 1× warp:

| MET | ALT | VEL |
|---|---|---|
| 00:00 | 100 km | 3 m/s |
| 00:04 | 100 km | 42 m/s |
| 00:08 | 100 km | 80 m/s |
| 00:10 | **99 km** | 99 m/s |
| 00:20 | 98 km | 194 m/s |
| 00:30 | 96 km | 289 m/s |

`fmtKm` (`orbit-academy.html:1106`) rounds to whole kilometres, so **ALT is frozen for the first
ten seconds and changes four times in thirty while VEL changes every frame.** The "trade" the
lesson is built on is ~150:1 lopsided in display terms. Objective 1's own completion test is
`ALT ≤ 92 km` — roughly 25 s of watching a number that reads as broken.

The escape hatch exists (`press . or WARP +`) but is a parenthetical inside objective **2**,
while the step card holding the player's attention carries objective 1 only.

### 1.2 On a phone, the lesson's other number is not on screen at all

`STRIP_CORE` (`:4924`) is a module-level constant, `['ALT','AP','PE']`. Measured on a 390 px
viewport, Lesson 1:

```
strip : ALT 100 km | AP 100 km | PE −6,371 km | ▾ ALL
VEL   : absent
```

Objective 2 is *"Watch VEL climb."* On glass it is behind the `▾ ALL` expander. The level's own
`hud()` rows are appended to the strip and never filtered — deliberately, so L17's
RESIDUAL/TUG/SIGHT survive — but the **six standard rows are filtered by a global constant that
no level can influence.** A lesson cannot ask for the row it is teaching.

This is the sharper form of the bug because the level data shows the phone *was* considered:

```js
// "up top", not "top right": on a phone ALT reads from the strip along the top edge
```

The comment gets ALT right and misses that VEL, the other half of the same sentence, is gone.

### 1.3 Onboarding toasts stack on the smallest screen

`HINTS.show` (`:3251`) dedupes by message within 4 s but has no queue. On a first phone visit
`startLevel` fires `hintTwist` (coarse pointer) and `hintExplain` back-to-back, so two dense
multi-line toasts render simultaneously and **cover the mission panel they are meant to
support.** `REVIEW-competitive-2026.md` G8 called this out on 1 Aug; it survived because it is
invisible to a stubbed DOM.

### 1.4 The deeper problem: nothing to do

| Lesson | First objective | Player input | `dv` / `accel` |
|---|---|---|---|
| 1 · The Fall | "**Hands off everything.**" | none | `0` / `0` |
| 2 · The Throw | "**Hands off again**" | none | `0` / `0` |
| 3 · Newton's Cannonball | "Hold THRUST (W / SPACE)" | **first touch** | `220` / `0.004` |
| 4 · One Special Speed | "Give one short THRUST burst" | yes | `160` / `0.004` |

**Two consecutive watch-only lessons open the game, and the player cannot thrust in either even
if they try — the levels ship `dv:0, accel:0`.** The first interactive moment in Orbit Academy is
Lesson 3 of 4, roughly three minutes in.

§1.1–1.3 are defects. §1.4 is a design decision, and it is the one that matters most.

---

## 2. Part A — the three fixes that are right under any design

These hold whether or not §3 happens: a falling body still needs readable altitude, a lesson
still needs its own numbers on glass, and onboarding tips still must not stack. **Do these
first, ship them alone if §3 stalls.**

### A1 · Altitude that moves when the altitude moves

`fmtKm` gains sub-kilometre resolution at low values. **The constraint that makes this safe:**
`fmtKm` is used by every mission's HUD and by `test-access.js`'s prediction assertions, so the
change must not alter any value a current test or level reads.

- Below **10 km**, print two decimals (`9.62 km`); below **200 km**, one decimal (`99.8 km`);
  at or above 200 km, today's behaviour byte-for-byte.
- Verify by deriving, not quoting: assert `fmtKm` is unchanged for every value at or above the
  threshold across a swept range, and that Lesson 1's ALT string changes at least **8 times in
  the first 10 s** of integration (today: **0**).

**Flagged as possibly wrong:** a global threshold may be the wrong shape. If two decimals under
10 km makes any mission's ENTRY PE or MOON DIST read as noise, the fallback is a per-level
`altFine` opt-in and no global change at all. Decide from the swept diff, not from taste.

### A2 · A lesson can name the rows it teaches

`STRIP_CORE` becomes the default, not the law:

```js
const stripRowsFor = L => L.strip || STRIP_CORE;
```

`L.strip` is set to `['ALT','VEL']` on `n:-4` and `n:-3`. `STRIP_CORE` stays exported and stays
the value for every other level, so `test-designer.js:747` (ALT/AP/PE on a designed mission) is
untouched.

`test-mobile.js:187` and `:228` currently assert against the global constant; they become
assertions about the **effective** strip per level, which is the stronger test — it would have
caught this bug and did not.

### A3 · One onboarding tip at a time

`HINTS.show` gains a queue: show one, hold the next until the first clears. `UI.toast` is left
alone — simultaneous toasts are legitimate for mission events, and this is specifically the
one-time onboarding nudges that must not compete with the panel they explain.

Assert: two `HINTS.show` calls in one `startLevel` produce **one** live toast, and the second
still arrives.

---

## 3. Part B — the opening itself (**decision required, not yet built**)

> *"Does watching something fall really engage a user? Should that really be the first
> experience?"* — Charlie, 1 Sep 2026

No, and the data in §1.4 is the argument. But the current sequence is not arbitrary: fall →
throw → cannonball is Newton's own build, and Lesson 2's closing line is the exact hinge into
Lesson 3 — *"what if you were thrown so fast that the ground curved away beneath you before you
could reach it?"* **A fix that discards the build order to buy interactivity trades the game's
best pedagogy for its worst minute.** Both options below keep the order and change who is
holding the controls.

### Option B1 — The Cannon (recommended)

Fold lessons 1–3 into **one interactive lesson** on Newton's own apparatus: a cannon on a
mountain with a muzzle-speed dial. The player fires, and the three beats become the three
outcomes of their own input:

| Shot | Speed | What happens | Which lesson it replaces |
|---|---|---|---|
| 1 | slow | drops, hits ground below | The Fall |
| 2 | faster | arcs downrange; the DROPPED BALL falls alongside | The Throw |
| 3 | ~7.9 km/s | the path closes and never touches ground | The Cannonball |

Every beat is caused, retryable in one keypress, and failable. The dropped-ball control
experiment survives as a permanent companion rather than its own lesson. Basics becomes 2
lessons (The Cannon, One Special Speed) or is padded back to 4 by promoting existing material.

**Cost, stated honestly — this is the part to weigh:**
- **`?basics=N` changes meaning.** A teacher's existing `?basics=2` link would open different
  content. `ROUTE` maps `basics=1..4` to `n:-5+k`. Needs either a frozen alias table or an
  accepted break.
- `SAVE.data.done{}` keys for basics completions need migration — the same old-save migration
  pattern `test-journey.js` already pins.
- Journey Act I rows, `JRNL` unlock triggers, badges `BASICS 1..4`, and the Field Guide's
  cross-links all reference the four-lesson shape.
- Touches `test-tutorial.js`, `test-journey.js`, `test-routing.js`, `test-mobile.js`.

### Option B2 — Hands on the same four lessons (lower blast radius)

Keep four lessons, four deep links, four save keys. Give lessons 1 and 2 a control:

- **Lesson 1 · The Drop** — the player chooses the release height on a slider and presses to
  release; re-drop is one key. Objective becomes *"drop it from 100 km, then from 10 — which
  one hits harder?"* Agency, a question, a comparison.
- **Lesson 2 · The Throw** — the player sets the sideways speed before the throw and races the
  dropped ball. Objective becomes *"find a speed that lands past the horizon."*

Cheaper, entirely additive, no routing or save consequences. **Weaker:** it is still fundamentally
a demonstration the player parameterises, not a question they answer. It fixes "no input" without
fully fixing "nothing at stake."

### Recommendation

**B1.** It is the version that makes the opening minute the game's thesis rather than its
throat-clearing, and Newton's cannonball is already the best first-five-minutes idea in the
subject — it is simply buried at lesson 3 today. B2 is the right fallback if the `?basics=`
break is unacceptable, and the two are not mutually exclusive: B2's slider is B1's speed dial.

**This decision is Charlie's and is not taken by this branch.** Part A ships regardless.

---

## 4. Order of work

1. **A1 + A2 + A3**, one branch, with the suite re-run and the swept `fmtKm` diff recorded.
2. **Browser-verify in Playwright at 1280×800 and 390×844** — every defect in §1 was invisible
   to 22 green suites, so a headless pass is not evidence here. Re-measure the §1.1 table and
   require ALT to move inside the first 2 s.
3. **Charlie's call on B1 vs B2**, then its own kickoff.

Debts `R16 / R18 / R20` remain open; this walk closed a fragment of R18 (the Workshop's VERIFY
returns in 99 ms with `✓ FLYABLE` — the feared "reads as a freeze, needs a pending state" is
unfounded for the default mission) and confirmed no horizontal overflow at 390 px.

---

## 5. What Part A actually shipped (1 Sep 2026, branch `first-five-minutes`)

**Four changes, not three.** §2's spec was wrong in two places, both caught by running it:

1. **A1's threshold was wrong.** One decimal below 200 km leaves a 100 km drop needing **4.5 s**
   to move 100 m, so the opening still read as frozen — the new assertion *"ALT changes inside
   the first two seconds"* failed against the first attempt. Two decimals put the first change
   at ~1.4 s and keep ~4 significant figures across the whole sub-threshold range, so the
   two-tier `ALT_FINE`/`ALT_FINER` idea in §2 collapsed to one threshold. The rejected option is
   recorded in the source comment so it is not re-tried.
   **Swept 543,606 values: 0 diffs at or above 200 km.** Mission 05 still reads `ALT 400 km`.
2. **A3 only half-fixed what §1.3 diagnosed.** The queue stops tips *stacking*, but one toast
   still sat across the mission panel at 390 px — and §1.3's complaint was "covers the panel
   they are meant to support". So `fitHud` gained a fourth measurement, `--panelH`, and the
   narrow `#toasts` rule drops below the panel. Written unconditionally (including 0), because
   a stale offset would push toasts down a screen with no panel on it. Desktop measures 0 and
   is byte-identical — the panel is beside the toast there, not under it.

### Verified in a browser (Playwright, 127.0.0.1:8731), not only in the suite

| | before | after |
|---|---|---|
| ALT, first 10 s at 1× | `100 km` × 6 samples — **1 distinct** | `100.00 → 99.97 → 99.91 → 99.81 → 99.67 → 99.49` — **6 distinct** |
| first visible ALT change | ~10 s | **~1.4 s** |
| phone strip, Gravity 1 | `ALT · AP · PE` — **VEL absent** | `ALT 99.99 km · VEL 11 m/s` |
| onboarding toasts on arrival | **2 at once**, over the panel | 1, then the second at +4.6 s |
| toast vs panel at 390 px | overlapping | panel `43–340`, toast `348–434` — **clear** |
| Mission 05 HUD | `ALT 400 km` | `ALT 400 km` (unchanged) |

**Suite: 22 suites, 21 green.** `test-atmo`'s `L-4` float last-digit difference
(`-2860118495.07504 → -2860118495.0750184`) was reproduced **byte-for-byte at `HEAD~1` in a
clean worktree with these changes absent** — pre-existing on this machine, not a regression.
`test-mobile` §12 is new and every assertion in it fails against the previous build.

### Newly visible, not yet fixed

With the toast moved off the panel, the panel's own header collides with its collapse button at
390 px — `GRAVITY · LESSON 1 OF 4` runs under the `−`. Almost certainly pre-existing and merely
hidden by the toast until now; not investigated, not claimed as new.

### Still owed

Part B (§3) is **not built and not decided.** Nothing in this branch changes the four-lesson
shape, `?basics=N`, or any save key.


---

## 6. Part B shipped as B1 — The Cannon (1 Sep 2026)

Charlie's call: **B1**. Newton's cannon, folding the old Gravity 1-3 into one interactive
lesson. Basics is now **two** lessons: `n:-4` The Cannon, `n:-1` One Special Speed.

### What the fold actually did

| | before | after |
|---|---|---|
| lessons before the first input | **2** (both `dv:0, accel:0`) | **0** — the dial is live on arrival |
| first interactive moment | lesson **3 of 4** | **second zero** |
| Gravity Basics | 4 lessons | 2 |

A shot is **not** a `startLevel()` call. The ball is held at the muzzle by `G.rest` — a
resumable sibling of `G.over`, added to the step loop — with the prediction line already drawn
to where it would land, so turning the dial **re-aims a visible arc before you commit**. FIRE
releases it; every spent arc is kept and drawn faintly beneath the next, which is the diagram
Newton actually published.

Flown headlessly through the game's own `rk4`, the progression is his exactly:

| muzzle | outcome |
|---|---|
| 1.0 km/s | lands 147 km downrange |
| 2.0 | 318 km |
| 4.0 | 684 km |
| 6.0 | 1,393 km |
| 7.75 | 7,476 km — three-quarters of the way round |
| **8.0** | **never lands** (Pe = 100 km) |

The lesson opens at **100×** (`warp0`), because a shot takes 147-969 s of flight and at real
time this lesson would be the exact "watch a number not move" problem Part A existed to fix.

### Compatibility, all kept

- **`?basics=1..4` all still resolve** via a frozen `BASICS_ALIAS`: 1/2/3 → the cannon that
  contains what they named, 4 → One Special Speed. No teacher's link 404s.
- **Saves migrate**: `l-4` is credited from the OLD `l-2` (Newton's Cannonball) — the beat the
  folded lesson is judged on — so a player who only ever watched The Fall is not handed a
  lesson they never flew. `l-3`/`l-2` are dropped. `l-1` never moved.
- **Both journal cards survive**: `MISSION_CARDS` now accepts a list, and the cannon hands over
  Galileo *and* Newton.
- **The Journey**: the cannon moved to **Act II**, with Newton — which is what Act II's own
  chapter text has always promised ("fly the cannonball, find the one special speed, finish
  Flight School"). Act I's closing line, which promised a falling ball it no longer holds, was
  amended.
- **`nextLevel()` replaces `n+1`** at both chain sites. `n+1` silently assumed contiguous n;
  the fold left a hole at -3/-2 and a finished lesson chained straight back into itself.

### Found only by playing it

Four defects no suite saw, all fixed and re-verified in the browser:
1. The pod never displayed — `buildMission` runs **before** `showHud`, so `hudOn` was false.
   Visibility moved to `layoutHud`.
2. The level arrived with a shot **already in flight** (`ALT 77 km, SHOTS 0`). That is what
   produced the arm/fire design above, which is better than the restart-per-shot it replaced.
3. The pod rendered **on top of the mission panel**. Moved to the bottom-left slot `#nodePod`
   already owns for hold-during-flight controls; the two can never coexist (`dv:0`).
4. On glass the pod was still `display:block` — `CANNON.sync` set an **inline** display that
   outranked the stylesheet's flex row. Now sets `''`.

### Suite

**22 suites, 21 green.** Six suites were updated (`journal`, `journey`, `routing`, `terms`,
`tutorial`, `mobile`); `test-tutorial`'s three old lesson blocks became one that fires three
shots and asserts **all three beats survived the fold** — a stronger test than the three it
replaced. `test-mobile`'s Glass Diet whitelist gained one entry, with the rule restated: every
hide must be a keyboard hint, a label, or a duplicate whose data is still on the strip — which
is why the last-shot distance became a real `LAST` readout rather than pod-only text.

**`test-atmo` is red and cannot be green on this machine.** Measured at the pre-cannon commit:
**all 220 floats in all 22 baseline rows differ**, every one in the last digit. The table was
recorded on another machine; this is environmental, total, and predates every change here. The
three rows for `-4/-3/-2` were removed (two levels no longer exist; `-4` is a different level)
and deliberately **not** re-recorded here, because a row recorded on this Mac would bake that
disagreement into the repo. **The cannon owes a baseline row from whichever machine owns the
table.**

### Still owed

The browser walk of the cannon covered arrival, three shots, the dial, completion, and the
chain onward, at 1280×800 and 390×844. Not covered: the spent-arc overlay judged by eye across
many shots, audio, and R16/R18/R20, which remain open.

---

## 7. Merged and published (3 Sep 2026)

Merged to `main` fast-forward. Suite re-run on merged `main`: **22 suite files counted, 21
green**, `test-atmo` red for the environmental reason in §6. Both build outputs regenerated as
part of the gate — `field-guide.html` came back byte-identical, and **`vehicles.html` had been
stale since 23 Jul 2026** (`a14dcf4` added a `Path2D` guard the generated page never received).

### The artifacts had to be re-minted

**All three previously documented artifacts were gone.** `f6567131…` (game), `fd9bff4c…`
(guide) and `8380762c…` (vehicles) each returned *"artifact not found — it may have been
deleted, or it has not been shared with you"*, and none appeared in the account's list of 19
published artifacts. Republishing in place was therefore impossible; on Charlie's instruction
all three were published fresh and every reference updated.

| | new URL |
|---|---|
| game | `dbcb5041-5a44-45aa-a9dc-94b59d2401ae` |
| Field Guide | `0e75c4c1-3fda-47ab-82a8-94d32b270e1d` |
| vehicle reference | `744c9ca2-7e9c-4b23-ba8e-058032c68e47` |

**Anything shared before 3 Sep 2026 points at a dead link.** The README carries a warning to
that effect above the procedure.

Published in the order the procedure requires — guide first, game with `DOCS_URL` pointed at
it, then the guide again with its `.backlink` closed onto the game. Repo files stay relative;
only the publish copies (in a scratch dir) carry absolute cross-links.

**Verified by reading the hosted copies back**, not by assuming the upload: the hosted game
carries `const CANNON=`, `Newton’s Cannon`, `stripRowsFor`, `COARSE:1.0`, `--panelH`,
`flightPod`, the escape-speed definition, `vEsc(r){ return Math.sqrt(2*this.MU/r); }` and
`DOCS_URL` → the hosted guide; the hosted guide's backlink → the hosted game, 27 TOC sections
including `#atmosphere` and `#aerobraking`, and zero relative links left.

**Not done:** `main` is merged locally but **not pushed** — `origin/main` is still behind.
