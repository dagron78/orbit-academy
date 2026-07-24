# PLAN STATUS — "A Brief History of Falling"

**As of Slice 4 · 23 Jul 2026 · `main` @ `a72f815` · 11 test suites green.**

Companion to `PLAN-brief-history-of-falling.md`. **The plan is the fixed half** — the
vision, the six-act table, the ground rules. **This is the mutable half**: what is
actually shipped, what each slice decided that the plan could not have anticipated, which
contracts are now load-bearing, and what is owed.

**Convention: every slice updates this file** — append to §1, and edit §3/§4 if you change
a contract or clear a debt. **Every kickoff should name this file in its reading list**,
so a session inheriting zero context gets the amendments as well as the plan.

---

## 1. Where the campaign stands

| Slice | Status | Branch | Suite added | Delivered |
|---|---|---|---|---|
| 1 · The Journey spine | ✅ merged | `journey-spine` | `test-journey.js` | Six-act timeline over existing content, completion derived from SAVE, `#journeyScreen` |
| 2 · Narrative & fact-check | ✅ merged | `narrative-pass` | — | Final-voice chapter prose, `FACTCHECK-narrative-pass.md`, `DRAFT-epilogue.md` |
| 3 · The Wanderer | ✅ merged | `wanderer` | `test-wanderer.js` | Act I opener as a **micro-mode** (`WAND`) — retrograde Mars, standpoint flip |
| 4 · The Comet | ✅ merged | `comet` | `test-comet.js` | Act III opener as a **story level** (`LEVELS` n:16) — Halley's wager |
| 5 · The Invisible Planet | ⏳ ready | — | *(yours — suite 12)* | Kickoff written: `KICKOFF-invisible-planet.md` |
| 6 · The finale | ⏳ planned | — | *(likely suite 13)* | Epilogue screen, completion state, full-campaign playthrough test |

**The Journey today:** 26 beats — **24 playable, 2 `coming` placeholders**
(Act III's Invisible Planet, Act VI's Epilogue). Per act: I:3 II:3 III:2 IV:12 V:1 VI:5.

**Hosted artifacts trail `main`.** Both were last republished from `908ca42` and predate
The Comet. Republishing is Charlie's call; the procedure (swap `DOCS_URL` and the guide's
`.backlink` in the publish copies only) is in the README.

---

## 2. Decisions that amend the plan

### 2.1 Story level vs micro-mode — there is now a criterion

The plan left this to the implementer ("ships as a story level or micro-mode —
implementer's choice, justified"). Two slices have now chosen in **opposite directions**,
and the deciding question turned out to be concrete:

> **Does the beat have a ship on a trajectory, with objectives, telemetry and a Δv story?**
> Yes → a `LEVELS` entry. No → a micro-mode with its own screen and `G.mode`.

- **The Wanderer** has no ship, no thrust, no Δv — but it needs a star strip, a second view
  of the same state, and a camera whose origin swaps. That is the WELL/HOLE lab pattern, so
  it shipped as `WAND` with its own canvas and key handlers.
- **The Comet** is exactly one ship on exactly one trajectory. It shipped as `n:16` and
  added **no new mode, canvas or key handler at all**.

Applying the criterion to **Slice 5**: a survey craft on a perturbed orbit is a ship on a
trajectory, so it is almost certainly a story level (`n:17`). It still needs shared-render
changes for the hidden body — that is orthogonal to this choice.

### 2.2 The warp question — settled and implemented

The plan flagged this as Slice 4's open decision. It is closed: real Halley kept,
`WARP_LADDER` gained a **25,000,000×** top rung, gated by per-level `warpMax`. **This rung
is a campaign-wide asset now** — an 84-year Uranus orbit is ~106 s of wall clock at it, so
Slice 5 does not need to add another.

### 2.3 The sanctioned way to extend the engine

A pattern has emerged across slices and is now the house rule:

> **Extend by adding a per-level field that is `undefined` for every existing level.
> Never change a shared constant in place.**

Fields added this way so far, with the slice that added them:

| Field | Slice | What it overrides |
|---|---|---|
| `tutTitle`, `predFloor` | Basics | Tutorial banner heading; prediction-line ground cutoff |
| `noPred` | M14 | Suppresses `predict()` entirely |
| `ghost` | Basics 2 | Integrates a twin body in the level's own `tick` |
| `lPoints` | M13 | Draws the Lagrange markers |
| `zoomMin` | 4 | Camera zoom floor (was a shared literal at `1.5e-6`) |
| `kepler` | 4 | Forces the equal-areas sketch on, with a restore contract |
| `resultStat` | 4 | One extra row on the success card |
| `predict` | 4 | Predict-first card in the mission panel |

The two things this pattern has **not** been allowed to touch remain `fmtDur` and
`predict()`'s step cap. Both are shared by every readout/mission; design around them.

### 2.4 Model routing held — but it is about specification quality, not file count

The plan routes integration-heavy work to Fable 5 and well-specified additive work to Opus.
Slice 4 was Opus and *did* touch shared code (the ladder, the zoom floor, two new hooks).
It worked because the kickoff was specific about what was authorised and why. The lesson
for Slice 6: route on **how precisely the work can be specified in advance**, not on how
many shared lines it will touch.

---

## 3. Contracts now load-bearing — do not break these

Each is pinned by a test; the test is named so you know what will fail.

1. **Mission `n` 1–14 never move.** 15 is the sandbox, 16 is The Comet, **17 is next**.
   Story beats are `free:true` and appended. — `test-play.js`, `test-comet.js`
2. **The Journey sequences the campaign, not `n`-arithmetic.** Every playable level except
   the sandbox appears in the Journey exactly once. — `test-journey.js`
3. **`predict()`'s cap** (1,600 steps, `dt ≤ 90,000 s` ≈ 4.6 years) is shared and off
   limits. The Comet turns it into pedagogy rather than raising it.
4. **`fmtDur` tops out in days** and is shared. Use `hud()` rows and `resultStat`.
5. **Warp-ladder gating.** `warpLadderMax` walks *down*, so an appended rung is invisible to
   every level whose `warpMax` does not admit it. `test-comet.js` asserts **no level other
   than L16 can reach 25,000,000×, and no other level sets `zoomMin`** — Slice 5 will
   legitimately break both. **Widen those assertions deliberately; do not delete them.**
6. **The Kepler-sketch restore contract.** `kepler:true` forces `KEP.on`; `endLevel` hands
   the player's saved setting back; pressing **K** in-level overrides the restore. Nothing
   but `KEP.toggle()` ever writes `SAVE.data.kepler`. — `test-comet.js` (three ways)
7. **`<meta charset="utf-8">` stays the first line.** Single self-contained file.
8. **Objectives stay pure-state where possible** (only `S` + `elements`), which is why
   scripted pilots work headlessly. — `test-tutorial.js`

---

## 4. Open debts

| # | Debt | Where | Suggested owner |
|---|---|---|---|
| D1 | `KEP`'s **first slice after any `reset()` is ~2% light** — `reset()` empties `cur`, so slice 1 misses one `T/600` sample of sweep. Pre-existing, affects every level, currently *documented by test* rather than fixed. One-line fix in shared `KEP` code. | `KEPLER SKETCH` | Any slice authorised to touch `KEP` |
| D2 | The result screen's **NEXT button follows `n`-order, not Journey order**. Harmless today (it hides itself on story beats), but it is a second sequencer competing with the Journey. | `UI.showResult` | Slice 6 |
| D3 | Two plan-table items — *"Kepler sketch taught"* (Act II) and *"L-points as theory"* (Act III) — live in **chapter prose, not beats**. Decide whether that is the final answer. | `JOURNEY.ACTS` | Slice 6 |
| D4 | **Hosted artifacts trail `main`** by The Comet. | — | Charlie's call |
| D5 | The Comet's **predict card has never been rendered in a real browser** (extension unavailable that session). Canvas geometry is covered headlessly; the card's height in the mission panel is not. | `#cPredict` | Next session with a browser |
| D6 | **Suite-count prose has drifted twice.** `KICKOFF-comet.md` said "11 suites" when there were 10. Count `ls dev/test-*.js`; never trust a prose count. | kickoffs | Every slice |

---

## 5. What the remaining slices inherit

### Slice 5 — The Invisible Planet
Kickoff ready: **`KICKOFF-invisible-planet.md`**. The specific gifts and traps handed over:

- **Already exists, use it:** the 25,000,000× rung; per-level `zoomMin` (outer-solar-system
  framing); `L.predict` + `UI.buildPredict` (Le Verrier's wager); `L.resultStat`;
  `L.rings` for real reference orbits.
- **The drift is free.** `accelAt` already sums the third-body term *including the indirect
  term* for any rail with a `mu`. A hidden planet perturbs correctly with no new physics.
  Nothing about it may be scripted.
- **The residual has a precedent.** `ghost:true` on Basics 2 integrates a twin with the same
  `rk4` inside the level's own `tick` — the honest "observed minus predicted" is that trick.
- **A hidden rails body leaks through four places**, all of which must be gated: the
  rails-orbit circles in `render()`, `drawBody`, `focusList()`, and `dominant()`/`#telTitle`
  (plus `caBodies` and `soiShow`). This is the one shared-render change Slice 5 is
  authorised to make.
- **Neptune/Uranus figures in that kickoff are flagged UNVERIFIED** — check them.

### Slice 6 — The finale
- **`DRAFT-epilogue.md` already holds fact-checked, voice-matched epilogue prose** from the
  Slice 2 narrative pass. Not wired in; cut freely.
- Needs: the Epilogue screen (`JOURNEY.ACTS[5]`, last beat), campaign-completion state and
  celebration, a **full-campaign headless playthrough test** (title → Act VI, every beat),
  README/memory updates, debts D2 and D3, and — **on Charlie's word only** — the artifact
  republish with the documented cross-link swap.

---

## 6. Measured numbers worth not re-deriving

From Slice 4, against the game's own `rk4`/`adaptDt`. Useful to Slice 5 because it works at
the same distances.

| | |
|---|---|
| Halley elements used | rp 0.586 AU, ra 35.08 AU → a 17.833 AU, e 0.9671 |
| Period, measured vs Kepler | 75.311 yr vs 75.310 — **0.0008%** |
| Orbit closure after one revolution | Δa −1e-6 %, Δe −1.7e-10 |
| `adaptDt` from 0.59 AU to 35 AU | 33,797 s → the **60,000 s clamp**; ~39,650 substeps/orbit |
| Wall clock, full orbit at 25,000,000× | **95 s**; worst frame **13 substeps** (worry mark ≈ 3,500) |
| Kepler slices on e = 0.967, clockwise | equal to **0.001%** (slices 2+); `KEP` is winding-agnostic — it takes `Math.abs` of the signed shoelace sum |

**The integrator is not the limiting factor at outer-solar-system scales.** Framing (the
zoom floor) and readout formatting (`fmtDur`) were the real constraints, and both now have
per-level answers.

---

## 7. Revised budget

The plan estimated ~6 sessions and "suites grow to ~11 by the end". Actual: Slices 1–4 took
**one session each**, and there are **11 suites at Slice 4** — so expect **~13 by Slice 6**,
not 11. Slice 5 remains the hardest new mechanic in the campaign (the plan's 1–1.5 session
estimate still looks right); Slice 6 is mostly wiring plus one large playthrough test.
