# PLAN STATUS — "Payoff"

Living companion to `PLAN-payoff.md` (fixed vision). **Every slice appends here**: what
shipped, the decisions the plan could not anticipate, the contracts now load-bearing (and the
test that pins each), and the open debts. Debt numbering continues from Reach's (R1–R16, in
`PLAN-STATUS-reach.md`) so a debt reference is unambiguous across programmes.

---

## 1. Where the programme stands

| Slice | State |
|---|---|
| P0 · The Publish Gate | **PUBLISHED 4 Aug 2026** — both artifacts republished from `main` @ `b53f24f` on Charlie's instruction and verified (game: collapse buttons + a wager + hosted DOCS_URL; guide: `#lagrange` + backlink). The publish gap is CLOSED. **R16 remains open**: the Chrome extension was unavailable from the publishing session, so the browser walk has still not been run — the hosted build is suite-verified (19 green) but not eyeball-verified. |
| P1 · The Balance Points | **DELIVERED & MERGED** — branch `balance-points`, fast-forwarded to `main` on Charlie's instruction (4 Aug 2026). See §2.1: the plan's premise was WRONG and the slice shrank to what was really missing. 19 suites green on merged `main` (new: `test-lagrange.js`), two mutations caught. Artifacts **not** republished. |
| P2 · The Wager | **DELIVERED & MERGED** — branch `wager`, fast-forwarded to `main` @ `b53f24f` on Charlie's instruction (4 Aug 2026). 15 wagers; all 16 owed missions covered; coverage rule derived in `test-play.js`; two mutations caught. Artifacts **not** republished. |
| P3 · Show In The Well + The Live Rival | **DELIVERED & MERGED** — branch `well-rival` @ `913fa95`, fast-forwarded to `main` on Charlie's instruction (4 Aug 2026), 19 suites re-verified green on merged `main`. SEE IT IN THE WELL on the result card (Earth-central engine missions; see §2.5 for the stated conventions) + the live rival marker during any ghost flight (closes R7; R8's briefing note closed with it). Two mutations caught (§2.8). Artifacts **not** republished. |
| P4 · The Glass Diet | not started (absorbs debts R5, R6, R9-decision, R10, R11) |
| P5 · The Workshop | not started (absorbs Reach slice 6) |
| P6 · The Atmosphere | not started (absorbs Reach slice 7; adds At the Launchpad) |

**Baseline:** `main` @ `48c86ba` (was `dcd8704` at programme start), 18 suites green (`ls dev/test-*.js` = 18, counted not
quoted, 3 Aug 2026). Reach closed with slices 1/2/3/5 + Visibility merged; its status doc
remains the record for debts R1–R16.

---

## 2. Decisions

### 2.1 (P1) The promise was already paid; the plan and the review both missed it

`PLAN-payoff.md` §P1 — and the product review it came from — claim the campaign "never
flies" a balance point. **False.** Mission 13, *Halo Station*, is an Earth–Moon L1
station-keeping mission with Euler and Lagrange in its briefing, JWST's 2–4 m/s budget in
its fact line, `lPoints:true` rendering L1–L5 solved from the game's own force model
(`lagSolve`), Euler/Lagrange journal cards with mission unlock hooks, an Act VI beat before
the EHT reprise, and an independent L1 re-derivation already inside `test-play.js`'s pilot.
The review's author read the act prose and never opened the beat behind it — precisely the
§2.5-of-Reach failure mode (a plan asserting a gap the code disproves), now committed by
the same process that cited it. Per the kickoff's own instruction, flagged rather than
worked around: **no duplicate Sun–Earth L2 level was built** — a second saddle teaches the
same skill and would have been content for the plan's sake.

What was genuinely missing, and is what this slice ships:

- **The Field Guide had no balance-points section** — 24 sections covering every other
  cockpit concept, nothing for L1–L5. Now `#lagrange` (Euler 1767, Lagrange 1772, the
  saddle, JWST's budget, the Trojans), built through `build-field-guide.py` as ever.
- **Explain Mode could not reach L13's readouts** — `L1 DIST` and `HOLD` had no `EXPLAIN`
  entries, so the one mission about a subtle concept was the one whose telemetry could not
  explain itself. Two entries added, both anchored at `#lagrange`.
- **Nobody had ever integrated the instability.** The briefing calls L1 a saddle; the fail
  text says "you slid off"; `test-play` checks the equilibrium's position and flies the
  correcting pilot — but nothing checked that NOT correcting actually loses. The new suite
  parks a ship 10 km off the derived L1 through the game's own `rk4`: the error e-folds in
  ~1.4 days (measured twice, over 100→1,000 km and 1,000→50,000 km, agreeing within 10%),
  and crosses the level's own 50,000 km fail line in ~13 days. The saddle is real.

### 2.2 (P1) What the suite re-derives rather than trusts (kept below §2.3–2.4 for P2)

All three in-line points are re-found by bisection on a force balance written in the test
from first principles (same Earth-centred-rail convention the integrator uses), and the
game's `LAG_L1/L2/L3` must match within 1 km; the Hill-sphere estimate cross-checks L1 to
15%. The level's "realistic insertion error" comment is asserted against `setup()` — the
1,800 km / 3 m/s in the code comment is the actual spawn. Mutations: a 0.1% drift in the
game's solver and a 10× fail-radius move both fail the suite.

### 2.3 (P2) Sixteen missions owe a wager, and the rule is derived, not listed

The Comet already had the campaign's one mission wager; the other fifteen owed one. All
fifteen are written (missions 1–14 and The Invisible Planet), each targeting the mission's
counter-intuitive core rather than trivia: weightlessness is falling (L1), orbit is sideways
(L2), the burn moves the OTHER side (L3, L4), higher is slower (L5), slow down to catch up
(L6), entry falls 140° downrange (L7, paid again blind in L14), aim at the appointment not
the Moon (L8), burn deep (L9), the free return (L10), the Moon pays for the sling (L11), the
window is geometry (L12), balance is not stability (L13 — its reveal quotes the ~4-day
10→100 km growth that `test-lagrange.js` measures), and ahead-until-you-pass-it (L17).

The coverage rule in `test-play.js` is a predicate over the configs — a level owes a wager
iff it is graded or a STORY badge, not a tutorial, not the sandbox — so a future mission is
automatically owed one the day it is added, and a wager sneaking onto a tutorial fails the
suite as loudly as one going missing. Shape is enforced (≥3 choices, exactly one `ok`, real
reveals ≥60 chars), and the scripted pilots still fly every mission to its stars, which is
the standing proof a wager never gates flight. Mutations: deleting L6's wager and giving L6
a second right answer both fail with named levels.

### 2.4 (P2) Two things noted rather than changed

The collapsed mission panel (Visibility slice) hides the wager by design — `.pkeep` keeps
the title and count, and a player who collapsed the coaching has opted out of it; recorded
here so nobody rediscovers it as a bug. And `dev/core.js` is an EXTRACT: editing `LEVELS`
in the html does nothing for `test-play.js` until `extract-core.py` runs — this slice lost
ten minutes to that and the next one shouldn't.

### 2.5 (P3) The well replay's conventions, stated (the kickoff asked for exactly this)

The kickoff warned that the lab and the missions may not share a zero point. They share one
exactly when the mission is Earth-central: the lab's meter is anchored at
`PHI0 = −μE/R_E` (Earth's surface), and every energy it shows is specific (MJ/kg). So the
conventions adopted, each pinned in `test-well.js`:

- **The button offers itself on Earth-central engine missions only.** L12 (Mars) is the one
  engine mission that rides the Sun's well: against a Sun-surface-anchored floor
  (−190,660 MJ/kg) its whole transfer moves the meter ~0.05% — a lie of flatness. It gets
  the replay panel and no well button, asserted alongside the engine-less-no-button rule.
  Bringing L12 in honestly means a flight-scaled floor, which is a redesign of the meter's
  fixed convention, not plumbing — left out deliberately rather than done badly.
- **Playback holds the latest true integrator state; it never interpolates between states.**
  An interpolated chord near periapsis manufactures ~0.002 MJ/kg — 20× the meter's own
  "engine on" threshold (1e-4) — so a smooth-looking replay would have flickered the 🔒/▲
  lock note and failed its own energy trace. Held states keep coasting TOTAL locked to
  integrator precision. Every burning substep is kept (the TOTAL kicks are the point);
  coast samples at tEnd/1600.
- **A third body's work is shown, not hidden.** The funnel is a two-body picture; on
  L8–L11 the Moon changes ε with no burn. The replay card says so up front, and the lock
  note reads "a third body is doing the work" instead of crediting an engine that is not
  lit (`STR.energyThird`).
- The replay re-flies through `flyRecording` once (never a stored path from anywhere else),
  drives the lab's own `S`, and everything downstream — `el()`, meter, plane, column,
  `fitR` (cap widened to the flight's own max radius so a moonshot's marble stays on the
  funnel) — is the lesson-mode code unchanged. Exit returns whence it came: `from='result'`
  restores the result card, over-mode and HUD (the `WAND.close()` pattern).

### 2.6 (P3) The live rival is a render pass, and the proof is bit-identity

R7 closed as specified: during any flight with a ghost loaded, the rival's position at the
current mission clock renders as a hollow ○ + name chip, read from `RPL`'s time-indexed
track (flown once at `startLevel`). Two decisions worth recording:

- **The previous-best ghost now loads at `startLevel`, not `endLevel`.** A rival you only
  meet on the result card is not a race. endLevel's own late load still stands behind it and
  the read-before-overwrite contract holds — startLevel runs earlier still. The `?run=`
  challenge keeps priority; a retry still races it (§5 of `test-replay.js`, unchanged).
- **"Never writes game state" is tested as bit-identity:** the same flight with and without
  a ghost produces identical sim states, frame for frame — stronger than snapshotting.
  (The suite pins the shared test clock first; at different clock magnitudes `now − last`
  differs by float ULP and the integrator drifts at 1e-14 km. Real, measured, not a bug.)
- **`G.rival` is the marker's named home** — {tag, label, x, y, t, done}, written only by
  the render pass — so P4's `.srOnly` mirror reads it instead of re-deriving. Canvas-only
  text got no worse: the chip text lives in `STR` (`rivalTag`/`rivalBestTag`).

### 2.7 (P3) Debt R8 closed in passing

The briefing shows `⚑ A SHARED RUN IS LOADED…` (`STR.bfGhostNote`) when `G.challenge`
names the level being briefed, and stays quiet otherwise; plus a one-time
`HINTS.show('rival',…)` the first time a flight starts with a rival loaded. Both pinned in
`test-replay.js` §7.

### 2.8 (P3) Mutations run and caught

1. *Energy trace fed from the wrong source* (replay meter driven by stale t=0 velocities):
   `test-well.js` fails — 223 TOTAL rises outside the burn windows, 0 inside.
2. *Marker drawn from the player's own track* (render pass fed `G.S` instead of the ghost
   track): `test-replay.js` §7 fails twice — named-home equality with `RPL.at`, and
   ghost-vs-player separation 0.000 km.

---

## 3. Contracts now load-bearing — do not break these

Reach's §3 table remains in force; new:

| Contract | Pinned by |
|---|---|
| `LAG_L1/L2/L3` are the equilibria of the game's own force model — re-derived independently, matched within 1 km | `test-lagrange.js` §1 |
| L1's instability is real and days-scale: an uncorrected 10 km error e-folds in ~1.4 days and crosses the 50,000 km fail line | `test-lagrange.js` §2 |
| L13's stated insertion error (1,800 km / 3 m/s) is the actual spawn; the fail line fires at exactly 50,000 km | `test-lagrange.js` §3 |
| `L1 DIST` and `HOLD` carry Explain entries anchored at the guide's `#lagrange`, and the section exists and teaches the saddle | `test-lagrange.js` §3, `test-explain.js` |
| **Every graded or STORY mission carries a wager** (≥3 choices, exactly one `ok`, real reveals); tutorials and the sandbox never do; the owed-set is derived from the configs | `test-play.js` (Wager coverage) |
| A wager never gates flight — the scripted pilots fly every mission to its stars regardless | `test-play.js` (the pilots) |
| **Every stored well-replay state is a true integrator state** — ε re-derived independently from the same schedule matches exactly; the DOM meter shows the replayed state's ε every frame | `test-well.js` (SEE IT IN THE WELL) |
| TOTAL rises inside the schedule's burn windows and nowhere else; replayed Δv matches the recorded run; the marble glows exactly while the schedule burned | `test-well.js` |
| SEE IT IN THE WELL offers itself on Earth-central engine missions only — engine-less and Sun-central (L12) levels get no button | `test-well.js` |
| The well replay's EXIT returns to the result card (over-mode, HUD restored), and the lab still opens as a lab afterwards with its nav back | `test-well.js` |
| **A ghost flight and the same flight without a ghost are bit-identical** — the rival is a render pass and writes nothing | `test-replay.js` §7 |
| The rival marker's position at mission time t equals the replay integration at t, and `G.rival` (the named home P4 mirrors from) carries exactly the track's position | `test-replay.js` §7 |
| With no challenge, the previous best is the rival from the start of the flight; no ghost → no rival | `test-replay.js` §7 |
| The briefing names a loaded shared run before the player commits (debt R8) | `test-replay.js` §7 |

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| — | Inherited open debts live in `PLAN-STATUS-reach.md` §4: R5, R6 (narrowed), R9 (decision), R10, R11, R16. **R7 and R8 cleared by P3** (4 Aug 2026). P4 clears most of the rest by design. | — | per plan |
| R17 | **L12 has no SEE IT IN THE WELL.** The one Sun-central engine mission is excluded by the meter's surface-anchored floor (§2.5). Bringing it in means a flight-scaled floor — a deliberate meter redesign, not plumbing. Worth doing only if a player actually asks where the button went. | `WELL`, `UI.buildReplay` | a later slice, or never |

**Publish gap: ONE slice** — P3 is merged on `main` (`913fa95`) and the hosted artifacts
were last republished 4 Aug 2026 from `b53f24f` (P1+P2). R16's browser walk also still
owed — this session had no Chrome extension, so the well replay and the rival marker have
never been seen rendered (the stub cannot judge where the chip lands or how the marble
reads on the funnel).
