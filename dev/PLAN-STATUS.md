# PLAN STATUS — "A Brief History of Falling"

**As of Slice 5 · 24 Jul 2026 · branch `invisible-planet` (off `main` @ `906bff4`) · 12 test suites green.**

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
| 5 · The Invisible Planet | ✅ merged | `invisible-planet` | `test-invisible-planet.js` | Act III closer as a **story level** (`LEVELS` n:17) — Le Verrier's Neptune; hidden perturber, honest residual |
| 6 · The finale | ⏳ planned | — | *(likely suite 13)* | Epilogue screen, completion state, full-campaign playthrough test |

**The Journey today:** 26 beats — **25 playable, 1 `coming` placeholder**
(Act VI's Epilogue). Per act: I:3 II:3 III:2 IV:12 V:1 VI:5. Act III is now complete
(The Comet → The Invisible Planet).

**Hosted artifacts are current with `main`.** Both were republished 24 Jul 2026 from `main`
@ `b94ae48` (through The Invisible Planet), with the documented cross-link swap. They will
trail again once the Slice 6 epilogue ships. The procedure (swap `DOCS_URL` and the guide's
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
trajectory, so it shipped as a story level (`n:17`) — the criterion held. The shared-render
change for the hidden body was orthogonal to this choice, as predicted. **Three for three;
the criterion is the settled house rule.**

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
| `survey` | 5 | Hidden-perturber survey level: RESIDUAL/TUG/SIGHT HUD, twin residual, telescope sight + EXPOSE, the `#surveyPod` affordance |

The two things this pattern has **not** been allowed to touch remain `fmtDur` and
`predict()`'s step cap. Both are shared by every readout/mission; design around them.

**The one sanctioned exception is a hidden-body flag.** Slice 5 needed `b.hidden` on a
rails body, read at four *shared* render/HUD sites (rails orbit circles + `drawBody` in
`render()`, `focusList()`, `dominant()`), because the mechanic cannot exist without the
planet being off-screen. It is `undefined` for every existing rail, so the `if(b.hidden)
continue` guards are no-ops everywhere else, and it is **never** read by the physics
(`accelAt`/`adaptDt`), so a hidden body still perturbs correctly. This was authorised in
the Slice 5 kickoff and is now contract 3.9. It remains the *only* shared-code change any
slice has made that is not a per-level data field — and it is a one-word flag, not logic.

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
   every level whose `warpMax` does not admit it. **Amended by Slice 5:** the `25,000,000×`
   rung and per-level `zoomMin` are now shared by the **two outer-solar-system story levels**
   (L16 The Comet, L17 The Invisible Planet). `test-comet.js`'s two exclusivity assertions
   were widened from "L16 only" to "story levels only" — still pinning that **no mission**
   reaches either. Do not narrow them back; do not delete them.
6. **The Kepler-sketch restore contract.** `kepler:true` forces `KEP.on`; `endLevel` hands
   the player's saved setting back; pressing **K** in-level overrides the restore. Nothing
   but `KEP.toggle()` ever writes `SAVE.data.kepler`. — `test-comet.js` (three ways)
7. **`<meta charset="utf-8">` stays the first line.** Single self-contained file.
8. **Objectives stay pure-state where possible** (only `S` + `elements`), which is why
   scripted pilots work headlessly. — `test-tutorial.js`, `test-play.js` (L17's pilot drives
   the twin + `expose` through real level methods, not a copy)
9. **The hidden-body flag `b.hidden`** is honoured at exactly four render/HUD sites (rails
   orbit circles + `drawBody` in `render()`, `focusList()`, `dominant()`) and **nowhere in the
   physics**. It is `undefined` for every rail but L17's Neptune. A hidden body draws nowhere,
   is unlabelled, is out of the focus cycle, never re-points telemetry — yet perturbs
   correctly. `setup()` re-hides on restart; `expose()` clears it on a find. —
   `test-invisible-planet.js` (asserts all four sites, and the reveal)

---

## 4. Open debts

| # | Debt | Where | Suggested owner |
|---|---|---|---|
| D1 | `KEP`'s **first slice after any `reset()` is ~2% light** — `reset()` empties `cur`, so slice 1 misses one `T/600` sample of sweep. Pre-existing, affects every level, currently *documented by test* rather than fixed. One-line fix in shared `KEP` code. | `KEPLER SKETCH` | Any slice authorised to touch `KEP` |
| D2 | The result screen's **NEXT button follows `n`-order, not Journey order**. Harmless today (it hides itself on story beats), but it is a second sequencer competing with the Journey. | `UI.showResult` | Slice 6 |
| D3 | Two plan-table items — *"Kepler sketch taught"* (Act II) and *"L-points as theory"* (Act III) — live in **chapter prose, not beats**. Decide whether that is the final answer. | `JOURNEY.ACTS` | Slice 6 |
| D4 | ~~Hosted artifacts trail `main`~~ — **cleared 24 Jul 2026**: both republished from `main` @ `b94ae48` (through The Invisible Planet). Re-opens when the Slice 6 epilogue ships. | — | Charlie's call |
| D5 | **Predict card / survey affordances never rendered in a real browser** (extension unavailable in the Slice 4 *and* Slice 5 sessions). Covered headlessly: The Comet's `#cPredict`, and L17's `#surveyPod`, the telescope-beam render, the ABEAM pulse and the reveal are all behaviour-tested in stubbed DOM but never *seen*. | `#cPredict`, `#surveyPod`, L17 `render()` | Next session with a browser |
| D6 | **Suite-count prose has drifted twice.** `KICKOFF-comet.md` said "11 suites" when there were 10. Count `ls dev/test-*.js`; never trust a prose count. **Now 12 suites** (`ls dev/test-*.js` = 12). | kickoffs | Every slice |

---

## 5. What the remaining slices inherit

### Slice 5 — The Invisible Planet — DELIVERED (branch `invisible-planet`)
Shipped as `LEVELS` n:17, `free:true`, `survey:true`. What the kickoff got right, and the
few things it got wrong:

- **All four gifts used as promised.** The `25,000,000×` rung and `zoomMin` reused (not
  re-added); the drift is `accelAt`'s third-body term, unscripted; the residual is the
  `ghost:true` twin trick (a Sun-only twin in `S.flags.twin`, integrated in the level's own
  `tick`); the `L.rings` draw the survey orbit + Earth for scale.
- **The four leak points were all real, and all gated by `b.hidden`.** Confirmed: rails
  orbit circles + `drawBody` in `render()`, `focusList()`, `dominant()`. Two the kickoff
  named as extra worries — `caBodies`/CA markers and `soiShow` — **cannot leak here**: this
  level sets neither and is `noPred:true`, so `predict()` returns null and never runs the CA
  loop. Avoided by config, not needing the flag. One refinement: `dominant()` skips a body
  with no `soi` *anyway*, so to make the `hidden` gate the *actual* thing preventing the leak
  (and to test it honestly), Neptune carries its real Hill-ish `soi` and the suite parks the
  ship inside it and asserts `dominant()` still returns null.
- **Neptune/Uranus figures verified — all correct.** GM 6.836529e6 km³/s², a 30.07 AU (mean;
  JPL's osculating semimajor is ~30.11), mean radius 24,622 km, period 164.9 yr (real 164.8);
  Uranus a 19.191 AU, period 84.1 yr (real 84.0); synodic 172 yr (real 171.4). Uranus's GM
  (5.7940e6) was **not** needed — the survey craft is a massless probe *on* Uranus's orbit,
  not the planet. The Arago "point of his pen" line varies by translation, so the journal
  card quotes **Galle's** attested "…really exists" (Sep 1846) and puts Arago's phrase in the
  note as his characterisation; Adams's shared credit is stated.
- **The localization is honest, not a glowing arrow.** The tug (perturbing accel, split into
  along-track + radial) reverses at conjunction; the player reads the reversal and sights
  radially out. Away from conjunction the tug does **not** point at the planet (40° off at
  the survey's start, verified), so following it blindly fails — there is deliberately no
  direction arrow to follow, only the reversal to reason from.
- **Correction to the kickoff:** it said an 84-year orbit is "~106 s at 25,000,000×" — the
  full orbit would be, but the mechanic only needs the ~21-year run to conjunction, ≈ 27 s
  of wall clock (plus auto-ease near the reversal). And the residual over a 30-year survey
  peaks at ~750,000 km, passing 1,000,000 km only near year 35 — the suite asserts ">½ million
  km", not the round million.

### Slice 6 — The finale — kickoff written: `KICKOFF-finale.md`
- **Act III is now complete** (The Comet → The Invisible Planet); the Epilogue is the last
  `coming` placeholder in the whole Journey (`JOURNEY.ACTS[5].beats`, last beat).
- **`DRAFT-epilogue.md` already holds fact-checked, voice-matched epilogue prose** from the
  Slice 2 narrative pass. Not wired in; cut freely.
- Needs: the Epilogue screen, campaign-completion state and celebration, a **full-campaign
  headless playthrough test** (title → Act VI, every beat — note L17 needs a scripted survey
  sighting, see its `test-play.js` pilot for the pattern), README/memory updates, debts D2
  and D3, and — **on Charlie's word only** — the artifact republish with the documented
  cross-link swap. It is mostly wiring plus one large playthrough test.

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

The plan estimated ~6 sessions and "suites grow to ~11 by the end". Actual: Slices 1–5 took
**one session each**, and there are **12 suites at Slice 5** — so expect **13 by Slice 6**.
Slice 5 was the hardest new mechanic in the campaign and came in at one session as the 1–1.5
estimate hoped; Slice 6 is mostly wiring plus one large playthrough test.
