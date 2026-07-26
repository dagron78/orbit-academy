# PLAN STATUS — "A Brief History of Falling"

**As of Slice 6 · 24 Jul 2026 · branch `finale` (off `main` @ `b284f47`) · 13 test suites green.
THE CAMPAIGN IS COMPLETE — all six slices delivered.**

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
| 6 · The finale | ✅ merged | `finale` | `test-finale.js` | Epilogue screen ("The Open Questions"), campaign-completion state, full-campaign playthrough test; debts D2/D3 cleared |

**The Journey today:** 28 beats — **all 28 playable, 0 `coming` placeholders**. The last
beat is the Epilogue (`{kind:'epilogue'}`); visiting it sets `epilogueSeen` and the campaign
reads complete. Per act: I:3 II:3 III:2 IV:12 V:3 VI:5. (**Amended by the §7 second pass:**
Act V is now three `holeMax` segments over the Horizon lab's 7 lessons, so the shipped 26
became 28.) **Every act is finished.**

**Hosted artifacts are current with `main`.** Republished 24 Jul 2026 from merged `main`
@ `7168f63` — the **complete campaign including both §7 passes (the review fixes and the
journey polish)** — with the documented cross-link swap (repo files stay relative). Nothing
trails; the campaign is fully shipped.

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
10. **The Journey is the sole sequencer, and the Epilogue is its terminus.** The last beat is
   `{kind:'epilogue'}`; `SAVE.data.epilogueSeen` closes the campaign (`nextUp()` → `null`).
   The result-screen NEXT defers to `JOURNEY.nextUp()` for Journey-launched runs (no more
   competing `n`-order sequencer). — `test-finale.js` (full playthrough + D2)

---

## 4. Open debts

| # | Debt | Where | Suggested owner |
|---|---|---|---|
| D1 | ~~`KEP`'s first slice after any `reset()` is ~2% light~~ — **fixed 26 Jul 2026.** `tick()` now seeds an empty `cur` with the current position and restarts its clocks there, so a slice's geometric and time origins coincide after a reset exactly as they already did at a slice boundary. Measured on the test's e≈0.59 ellipse: slice 1 went **−1.881% → −0.015%** vs the others (~142×), and the residual no longer scales with the substep. `test-kepler.js`'s tolerance is now **0.1%, not 2%**, plus a named D1 regression guard. All 13 suites green. | `KEPLER SKETCH` | ✅ done |
| D2 | ~~The result NEXT follows `n`-order, not Journey order~~ — **cleared, Slice 6.** A run launched from the Journey (`G.journeyRun`) routes its result NEXT to `JOURNEY.nextUp()`; grid runs keep `n+1`. This also fixed a real gap: a Journey run's result screen previously had no path back to the Journey. — `test-finale.js` | `UI.showResult` | ✅ done |
| D3 | ~~"Kepler sketch taught" (Act II) / "L-points as theory" (Act III) live in prose, not beats~~ — **resolved, Slice 6: prose is the final answer.** Both are taught by existing *playable* content the prose points at — the Kepler sketch is a live **K**-toggle introduced in Act II's flight training (and its own journal unlock), and the Lagrange points are flown as M13's actual mechanic, named in Act III's chapter as the theory that predicted them. Neither needs its own beat. | `JOURNEY.ACTS` | ✅ done |
| D4 | ~~Hosted artifacts trail `main`~~ — **cleared 24 Jul 2026:** both republished from merged `main` @ `8ba934b` (the complete campaign, finale included). Current with `main`; nothing trails. | — | ✅ done |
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

### Slice 6 — The finale — DELIVERED (branch `finale`)
The campaign is complete. What shipped:

- **The Epilogue** — the last `coming` placeholder became `{kind:'epilogue'}`, launching
  `#epilogueScreen` ("The Open Questions": dark matter, Hawking radiation, gravitational
  waves; the Le Verrier/Uranus echo, now earned by Slice 5). Prose adapted from
  `DRAFT-epilogue.md`, kept in `JOURNEY.EPILOGUE_HTML` (JS, so the suite reads it). Visiting
  it sets `epilogueSeen`, which doubles as the campaign-completion marker.
- **Completion state** — with the epilogue seen, `nextUp()` is `null`; the Journey shows a
  celebratory note and `★ CAMPAIGN COMPLETE`. Opening the epilogue plays the win cue and a
  one-shot toast. Tasteful, in-voice — no confetti.
- **Debt D2 fixed** (see §4) — and it turned out to fix a real bug: a Journey run's result
  screen had *no* path back to the Journey. Now its NEXT reads "NEXT STOP · …" and routes to
  `JOURNEY.nextUp()`.
- **Debt D3 resolved** — prose is the final answer; both concepts are taught by existing
  playable content (see §4).
- **`test-finale.js`** (suite 13) — walks the whole Journey from a fresh save to complete
  (as shipped: 25 distinct completions across 26 beats, the EHT reprise sharing `holeDone` —
  **amended post-ship, see §7: the reprise now has its own `ehtSeen`, and the walk is 26
  distinct stops**), plus the epilogue screen wiring and D2. **Note the shortcut:** the playthrough jumps each lab to its
  *last* lesson, so it does not unlock the intermediate-lesson journal cards — the journal is
  `test-journal.js`'s job, not a completion requirement.

**The campaign is done. There is no Slice 7.** Both wrap-up steps are complete: `finale` is
merged to `main`, and both hosted artifacts were republished from the merged `main` @ `8ba934b`
(D4 cleared). A retrospective has been written to memory (`orbit-academy-campaign-retrospective`).
**A Brief History of Falling is shipped, end to end.**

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
| Kepler slices on e = 0.967, clockwise | equal to **0.001%** (slices 2+); `KEP` is winding-agnostic — it takes `Math.abs` of the signed shoelace sum. The "slices 2+" caveat is historical: since D1's fix (26 Jul 2026) slice 1 measures with them |

**The integrator is not the limiting factor at outer-solar-system scales.** Framing (the
zoom floor) and readout formatting (`fmtDur`) were the real constraints, and both now have
per-level answers.

---

## 7. Post-ship review fixes · 24 Jul 2026 · branch `review-fixes` (merged @ `0357566`, artifacts republished)

A full review against the plan (all 13 suites green before and after) found four lapses;
all four are fixed, merged to `main`, and live in both hosted artifacts. No physics, tuned
constants, or §3 contracts touched.

1. **The EHT reprise could never be the NEXT STOP.** `{kind:'hole',lesson:2}` derived
   completion from `holeDone`, which Act V's lab necessarily sets before the player reaches
   Act VI — so the guided path always skipped "The Picture of a Shadow" and jumped M13 →
   Epilogue. Fixed: the reprise has its own `SAVE.data.ehtSeen`, set when the beat is
   launched (visiting is completing, like the Epilogue). `SAVE.load()` grants `ehtSeen` to
   pre-fix saves that have `epilogueSeen`, so a finished campaign migrates finished; a
   mid-campaign save gains the reprise as a real upcoming stop. `test-finale.js`'s walk is
   now **26 distinct stops**; `test-journey.js` pins the flag split and both migration
   directions.
2. **The title screen undersold the finished game** — "FROM A FALLING APPLE TO MARS"
   predates the campaign. Now: "FROM A FALLING APPLE TO A BLACK HOLE'S SHADOW".
3. **README count drift (D6's pattern, in the README):** the Academy Journal section said
   17 cards; `JRNL.DATA` has 18 (Halley and Le Verrier were appended without updating it).
4. **Act I's chapter contradicted its own beat order** ("This act begins … with a falling
   ball", but the act begins with The Wanderer). Now "This act ends where he began —" which
   is also the true history: Galileo's motion experiments predate his telescope.

Still open after this pass: **D1** (Kepler first-slice underweight) and **D5** (predict
card / survey affordances still never rendered in a real browser — the extension was
unavailable in this session too; three sessions running. Open with the D5 checklist next
time a browser is available).

**Update, 26 Jul 2026.** **D1 is fixed** (see its row in §4). **D5 is still open — now four
sessions.** The browser tools loaded in this session, but no Chrome extension was paired
(`list_connected_browsers` returned empty) even though Chrome itself was running; the tools
being available is not the same as an extension being connected, so check
`list_connected_browsers` first rather than assuming. The D5 checklist is still just its §4
row: `#cPredict`, `#surveyPod`, the telescope-beam render, the ABEAM pulse, and the reveal —
reach L16/L17 by seeding `localStorage['orbit-academy-v1']` and calling
`startLevel(LEVELS.find(l=>l.n===16))` from the console rather than playing 15 missions first.

**Both hosted artifacts republished 26 Jul 2026** from merged `main` @ `022f72c`, carrying the
D1 fix. Favicons unchanged (🚀 game, 📖 Field Guide) — keep them stable; they are how a reader
finds the tab. Nothing trails `main`.

Also this session: the repo was pushed to GitHub for the first time —
`https://github.com/dagron78/orbit-academy` (`main` plus the seven merged feature branches;
GitHub's own initial commit carrying the MIT `LICENSE` was merged in rather than overwritten).

### Second pass — the review's suggested improvements · branch `journey-polish`

The same review's improvement list, implemented (all 13 suites green; no physics, tuned
constants, or §3 contracts touched):

1. **Act-completion moments.** `JOURNEY.celebrate()` is called from every completion site;
   a newly complete act gets one toast + the win cue, persisted in `SAVE.data.acts`. Acts
   already complete at load are seeded silently, and Act VI stays silent — the
   campaign-complete state owns that moment. Finished act headers show `✓ COMPLETE`.
2. **Act V is three stops, not one row.** The Horizon lab's 7 lessons are segmented (The
   Dark Star 1–2 · Where Orbits End 3–5 · Time, and the Way Out 6–7) on a new
   `SAVE.data.holeMax` high-water mark; `holeDone` remains the old-save fallback, so
   finished labs migrate all-done. The Journey is now **28 beats**.
3. **Journey-launched labs close back to the Journey** (`open('journey')`/`.from`) — the
   lab-side twin of the D2 fix; free-play opens still exit to the title.
4. **The 🍎 basics button routes through Act I** — it launches the first incomplete Act I
   beat (The Wanderer for a new player) instead of bypassing the Journey. The tutorial
   suite's n+1 lesson arc now runs on the grid path it actually pins.
5. **The Epilogue nudges at unfinished collecting** (`.epiNudge`, when minds < all) and
   closes on the next instruments listening — LISA's million-kilometre laser arms and the
   pulsar-timing hum (first hints, 2023) — per `DRAFT-epilogue.md`'s own note.

## 8. Revised budget

The plan estimated ~6 sessions and "suites grow to ~11 by the end". Actual: **all six slices,
one session each, 13 suites** (`ls dev/test-*.js` = 13). The suite count ran higher than the
plan's ~11 because every new beat earned its own re-derived-from-scratch coverage — which is
exactly why the physics stayed honest across six slices of additions.
