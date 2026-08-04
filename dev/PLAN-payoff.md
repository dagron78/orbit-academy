# PLAN — "Payoff"

**The upgrade programme after Reach.** Fixed vision; the mutable companion is
`PLAN-STATUS-payoff.md`. Written 3 Aug 2026 against `main` @ `dcd8704` (18 suites green),
from a full read of the shipped game, `REVIEW-competitive-2026.md`, and the first real field
report (Charlie's, 3 Aug — which produced the Visibility slice and debts R13–R16 in
`PLAN-STATUS-reach.md`).

This plan **absorbs the three unstarted Reach slices** (4 · Show In The Well, 6 · The
Workshop, 7 · New Physics) rather than leaving two live plans. `PLAN-reach.md` stays as
written, per convention; its status doc points here.

---

## The thesis

Reach fixed distribution. What remains is a **promises problem**: the product now makes
promises faster than it pays them, and every unpaid promise is sitting in plain sight.

- **The publish promise.** `main` teaches better than the hosted game. The artifact trails by
  five slices; the first field report ever filed was against code four slices stale. A slice
  that nobody can reach is a promise, not a product.
- **The story's own promises.** Act III's prose vows that Euler and Lagrange found "parking
  spots implied by pure theory, waiting two centuries for spacecraft to occupy them." Act VI
  vows that "telescopes park on the balance points." **No beat flies one.** The campaign's
  best device — say it, then make the player fly it — is broken exactly once, twice in prose.
- **The pedagogy's promise.** The predict-first card is the strongest teaching move in the
  game, and it thins out precisely where the hours are: Act IV's twelve-beat flying stretch
  has history in the briefings but almost no wagers. The player stops committing and starts
  executing.
- **The newcomer's question.** "Why don't I start on the ground?" The gap between Newton's
  cannonball and Mission 1's mid-air start is the one seam the story hand-waves. Paying THIS
  promise honestly requires an atmosphere — see slice P6, and the out-of-scope note on why a
  drag-free launchpad would teach an actively wrong lesson.
- **The debt promises.** R5–R11 and R16 are all written down and all user-visible: a bar that
  eats a quarter of a phone screen, a rival ghost you race but never see, canvas text no
  screen reader can reach, a browser check not yet run.

So: six slices. Two pay the story (P1, P6), one pays the pedagogy (P2), two pay the debts and
the inherited Reach work (P3, P4), one pays the sandbox (P5). **And one standing gate that is
not a slice:** the publish gap is closed at Charlie's word after every merge, and P0 below is
the checklist for doing it now.

**The one rule, inherited unchanged:** *nothing may cost the zero-friction advantage.* One
file, no build, no account, no WebGL, runs on a locked-down school Chromebook.

---

## Ground rules (inherited from the campaign and Reach — they worked, keep them)

1. **Every new mechanic ships a test that re-derives its claim from scratch**, independent of
   the config it is testing. A hand-tuned or scripted effect must not be able to pass.
2. **Discoverability ships WITH the feature** — first-use hint at the moment it becomes
   relevant, a visible affordance on anything secretly interactive. Never a manual.
3. **Each slice writes the next slice's kickoff**, self-contained, with baseline commands and
   an explicit "flag what's wrong in this spec, don't silently work around it."
4. **Every slice runs the full suite before shipping** and appends its decisions, new
   load-bearing contracts, and open debts to `PLAN-STATUS-payoff.md`.
5. **Never touch the tuned constants** (README's knife-edge table) without re-running `tune.js`.
6. **Artifacts are republished only on Charlie's explicit instruction** — but every slice's
   status entry states the publish gap in slices, so the cost of not publishing stays visible.
7. **Count things, don't quote counts.** `ls dev/test-*.js`.
8. **The LLM never fakes a trajectory** (restated from the campaign doctrine): if a beat's
   physics cannot fall out of the integrator, the beat waits for the mechanic that makes it
   honest. This rule is why P6 exists and why the interim launchpad does not.

---

## The gate and the slices

| # | Slice | Delivers | New suite |
|---|---|---|---|
| P0 | **The Publish Gate** (not a slice — a checklist) | R16 browser check on `main`, then republish game + Field Guide; cross-links verified | — |
| P1 | **The Balance Points** | Sun–Earth L2 station-keeping beat (JWST) — pays Act III & VI's Lagrange promise on existing physics | `test-lagrange.js` |
| P2 | **The Wager** | Predict-first cards across the Act IV missions; every mission commits the player before the sky answers | extends `test-play.js` |
| P3 | **Show In The Well + The Live Rival** | Reach slice 4 + debt R7: any run replays in the Energy Well; the shared-run ghost is visible DURING flight | extends `test-well.js`, `test-replay.js` |
| P4 | **The Glass Diet** | Debts R5, R6, R9 (decision), R10, R11: bar overflow diet, canvas text clears the furniture, `.srOnly` trajectory mirror, VoiceOver session | extends `test-mobile.js`, `test-access.js` |
| P5 | **The Workshop** | Reach slice 6: mission designer over the `LEVELS` schema + `?level=` sharing | `test-designer.js` |
| P6 | **The Atmosphere** | Reach slice 7, expanded: ONE drag model powering aerobraking, **At the Launchpad** (countdown + hand-flown gravity turn), ion spiral, bi-elliptic, DART | `test-atmo.js`, extends `test-play.js` |

P1 and P2 are cheap, content-shaped, and pay the loudest promises — do them first, in either
order. P3–P5 are independent of each other. **P6 is the programme's finale and its only new
physics; nothing else depends on it, and it should not be rushed.** P0 precedes everything
and repeats after every merge Charlie approves.

---

## P0 — The Publish Gate

Not development. The checklist, in order: (1) run debt R16's browser walk on `main` (the
Visibility slice has never been seen rendered — collapse chips, span-fitted Wanderer,
RECENTER flow, a lab opened with its card pre-collapsed; §5 of the Reach status doc has the
harness traps); (2) fix what it finds, if anything, as a patch commit; (3) republish the game
artifact and the Field Guide per README, swap the two cross-links, verify both directions;
(4) record the publish in the status doc with the artifact timestamps. Repeat after every
approved merge. **Done means: a stranger clicking the claude.ai link gets `main`.**

## P1 — The Balance Points

**The promise being paid:** Act III prose (Euler/Lagrange, "parking spots implied by pure
theory") and Act VI prose ("telescopes park on the balance points"). Both name a thing the
player never flies. This is the only place the campaign's say-it-then-fly-it structure breaks.

**What ships:** one story level, Act VI, sequenced before the EHT beat: **"The Parking Spot
That Isn't There"** — JWST at Sun–Earth L2. Sun-central frame, Earth on its rail (the same
frame The Comet and The Invisible Planet already use). The player: (a) coasts at the L2
distance WITHOUT station-keeping and watches the drift — L2 is unstable, and the instability
is the lesson; (b) restarts and holds position for a set span with a tiny Δv budget (real
JWST spends ~2–4 m/s a year; the budget should be the same order); (c) the predict card asks
what happens if you stop correcting — and the sim already showed the honest answer to anyone
who watched. Brief covers Euler (found L1/L2/L3), Lagrange (L4/L5), and why a telescope that
must never look at the Sun wants L2 specifically. Journal cards: Euler and Lagrange — which
also thickens Act III's two-beat era without touching its beat list.

**Why it's cheap:** the engine already integrates every body's pull on the ship. L2 exists in
the sim today, undrawn. No new mechanic — a `LEVELS` entry, a beat row, two journal cards.

**The test (`test-lagrange.js`), re-derived per ground rule 1:** find L2 numerically from the
game's own constants (solve the balance of solar pull, Earth pull and centripetal demand
along the Sun–Earth line — never hard-code 1.5 M km); assert the level's spawn point is
within tolerance of the derived point; integrate a ship parked there with the game's own
`rk4` and assert it drifts (e-folding ~tens of days — derive the timescale, don't quote it);
assert the scripted station-keeping pilot holds the box within the level's Δv budget and the
uncorrected pilot leaves it. If someone later "helpfully" spawns the level at a stable point,
the drift assertion fails.

**Watch out for:** the Moon. Earth levels carry it on a rail; in a Sun-central frame decide
explicitly whether the Moon rail is present (it perturbs L2 gently and honestly) or absent,
and state it in the level's sim-note either way. Also: do NOT add a beat to Act III itself —
its two-beat era is history's fault (the beats ARE Halley and Neptune); the Lagrange payoff
belongs in Act VI where the telescopes are.

## P2 — The Wager

**The promise being paid:** predict-first is the game's signature move — The Wanderer, the
labs, and a handful of story levels commit the player before the sky answers. Act IV's twelve
beats mostly don't. The fix is content, not machinery: `cPredict` already renders in the
mission panel for any level with a `predict` config.

**What ships:** a predict card for every Act IV mission that lacks one (target: every
non-tutorial mission in the campaign carries a wager), each written to the house style — the
wrong answers are the *plausible* physics errors, the reveal teaches in one breath, the
mission's own voice stays in its own config (the §2.21 line: no hoisting). The wagers to
write are the counter-intuitive cores: speeding up to catch the Station means falling behind
(L6); the burn for home happens on the far side of the Moon, not the near side (L9/L10); the
cheapest way up is two burns, not one long one (L4/L5); a slingshot steals from the planet,
not the engine (L11).

**The test (extends `test-play.js`):** every non-tutorial `LEVELS` entry has a `predict` with
exactly one `ok` choice and non-empty `good`/`bad` reveals (the shape `test-wanderer.js`
already pins for lessons); and the count of missions carrying a wager is derived from the
config, not quoted. The scripted pilots must still fly every mission to its stars — a wager
must never gate flight.

**Watch out for:** the collapsed mission panel (Visibility slice) hides the predict card by
design — `.pkeep` is the title row and count, not the wager. That is correct (a player who
collapsed the panel has opted out of the coaching), but say so in the status doc rather than
rediscovering it. And the `#missionPanel:has(#cPredict.on)` scroll rule now applies to many
more levels — check a long wager on a short viewport.

## P3 — Show In The Well + The Live Rival

**The promises being paid:** Reach slice 4 (B2: "any mission result replays in the Energy
Well Lab") and debt R7 ("a shared run is never seen while you fly against it — only
afterwards. That is the half of racing that makes it a race").

**What ships:** (a) on the result card, SEE IT IN THE WELL — the recorded run replays as a
marble on the funnel, its energy trade drawn live by the lab's existing meter; the Hohmann
transfer becomes two visible kicks up the wall. `flyRecording` already produces the
time-indexed track; the lab already draws energy; the slice is the plumbing between them.
(b) During a `?run=` challenge flight, the rival's position at the current mission clock
renders on the trajectory (a hollow marker + name chip), from the same track the result
screen already draws. One render pass, no physics.

**The test:** extends `test-well.js` (a known run's energy curve in the lab matches the
energy computed from the schedule it came from — re-derived, not sampled from the drawing)
and `test-replay.js` (the ghost marker's position at time t equals the replay integration at
time t; a mission with no challenge draws no marker).

**Watch out for:** §2.15 — ONE frame loop. The well replay must hang off the existing rAF
exactly as `RPL.tick` learned to. And the ghost marker is drawn text/geometry on the canvas —
it lands in R10's `.srOnly` mirror scope (P4); coordinate, don't duplicate.

## P4 — The Glass Diet

**The promises being paid:** R5 (the bottom bar is ~190 px of a 730 px phone viewport — "the
honest fix is fewer controls on glass, which is a design decision"), R6 (canvas text vs the
wrapped bars, already half-paid by Visibility), R10 (canvas annotations invisible to screen
readers), R11 (no human has heard the live region), and the R9 **decision** (default-theme
`--faint` at 2.94:1 — Charlie chooses: keep-and-document or bump to ~`#6b7f9e`; the suite
already asserts whichever truth is current).

**What ships:** the warp pod's seven buttons become three on glass (warp −/×/+ stay; ⌖ ◔ ⏸
🔊 ? ↺ ☰ fold into one ··· overflow sheet on coarse pointers only — desktop unchanged, the
committed design untouched); the Horizon sim-note and Wanderer strip caption take their *y*
from `--barH` (closing R6); every canvas annotation the prediction draws (Ap/Pe/CA/ENTRY, the
Well's tags, the Wanderer's sky labels) mirrors into a `.srOnly` region regenerated with the
prediction (closing R10); and a real VoiceOver pass on `?mission=5&go=1` with findings
recorded, tuning the announce gap by ear if the arithmetic throttle reads wrong (closing R11).

**The test:** extends `test-mobile.js` (overflow sheet exists only under coarse pointer; every
folded control still reachable and ≥44 px; nothing folded on desktop) and `test-access.js`
(the `.srOnly` mirror names every marker class the renderer draws, and empties when the
prediction does; the overflow trigger carries `aria-expanded`).

**Watch out for:** the overflow sheet is a new screen-like layer — it must join the `inert`
discipline and the focus-walk rules (§2.22, §2.25) or it will reintroduce the tab-behind-the-
modal bug family. And R9 is *explicitly a Charlie decision* — the slice presents the two
options with their measured costs and implements the choice; it does not decide.

## P5 — The Workshop

Reach slice 6, spec unchanged in substance: a mission designer over the existing `LEVELS`
schema — pick a start orbit, targets, Δv budget, star thresholds; play it; share it as
`?level=` (the schema serialized into the URL, same grammar family as `?run=`). New suite
`test-designer.js`. The two hard rules carry over from Reach's slice-1 lesson (§2.1): a
`?level=` link may write NOTHING to the save beyond its own sandbox scores, and a malformed
level is dropped rather than fatal. The knife-edge table is untouchable: a designed level
gets validation (spawn inside SOI, budget positive, thresholds ordered), not new physics.
**Watch out for:** the Visibility panels — a designed level's custom hud() rows flow through
the same strip/table path `test-mobile.js` §2 pins; assert it for a designed level too.

## P6 — The Atmosphere

**The promises being paid:** Reach slice 7 (aerobraking, ion spiral, bi-elliptic, DART) plus
the newcomer's question — **At the Launchpad** — which becomes honest exactly when drag
arrives, and not before.

**What ships, in order:**

1. **The drag model** — one exponential-atmosphere model (`ρ(h) = ρ₀·e^(−h/H)`, per-body
   constants, per-craft ballistic coefficient), applied by the integrator, off by default for
   every existing mission so the knife-edge table stands. The model is the slice's foundation
   and its test comes first.
2. **At the Launchpad** — Act IV gains its opener: a pad start, a countdown with real hold
   points (guidance internal → pitch program → max-Q callout computed live from ½ρv², not
   scripted), then a hand-flown gravity turn to a 200 km circular orbit. The grade is the
   lesson: the ideal sideways speed is ~7.8 km/s, the pad-to-orbit price is ~9.3–9.6 km/s,
   and the difference — gravity losses plus drag losses, both readouts live — is why rockets
   pitch over instead of flying Newton's cannonball sideways off the tower. Too steep pays
   gravity; too shallow burns up in thickening air; the corridor between them is flown, not
   told. Tsiolkovsky's brief is already waiting one beat later.
3. **Aerobraking** — MRO at Mars: trade periapsis drag passes for apoapsis, the fuel-free
   circularization, with the heating limit as the corridor.
4. **The ion spiral, the bi-elliptic, DART** — as Reach specified: each a `LEVELS` entry and
   a pilot; the bi-elliptic beats Hohmann only past the ratio the test derives; DART gives
   the mission list a 2020s ending.

**The tests:** `test-atmo.js` re-derives terminal velocity and decay rates from the model's
own constants and asserts the integrator matches; asserts every pre-existing mission's
trajectory is BYTE-IDENTICAL with the model shipped (drag off = old game, pinned, the
knife-edge table's insurance); the launch pilot reaches orbit inside the stated corridor and
budget, and a deliberately shallow pilot burns up while a deliberately steep one runs out of
Δv — the corridor is real at both edges. `test-play.js` gains pilots for all four new levels.

**Watch out for:** warp × drag. Substep sizing (`adaptDt`) was tuned for gravity's
smoothness; drag at high warp in dense air is stiff and will need a warp clamp near
atmosphere the way burns already clamp — do it in the same mechanism, not a second one. And
the replay contract (§2.10): a recorded launch must re-fly through the same drag model, so
the model's constants join the physics the replay divergence test watches.

---

## Explicitly out of scope

- **A drag-free launchpad, now.** In a vacuum the optimal ascent is "turn horizontal
  immediately" — a pad start today would teach an actively wrong lesson or need scripted
  rails, and ground rule 8 forbids both. The launchpad waits for the atmosphere. (This was
  the answer to "should we add an At the Launchpad section" — yes, inside P6, never before.)
- **Staging and rocket building.** Still Tier-D. At the Launchpad flies a fixed craft with a
  fixed budget; the rocket equation is taught by the Δv price, not a parts catalogue.
- **3D / WebGL, true N-body everywhere, accounts/servers/analytics** — unchanged from Reach,
  same reasons, same one-file rule.
- **A second narrative act.** The campaign is finished and its ending (the open questions) is
  right. P1 and P6 add beats inside existing acts; nothing reopens the arc.

---

## Model routing

Same lesson as Reach: routing is about specification quality. P1, P2 and P5 are additive and
well-specified — they hand off cleanly to a fresh session from a kickoff alone (P1's kickoff
ships with this plan: `KICKOFF-balance-points.md`). P3 and P4 are integration-heavy and want
a session that has read the README, both status docs, and the Visibility slice's §2.23–2.26.
P6 is the deep one — physics, tuning, warp interaction, replay contract — and should be run
by a session with the whole picture and no clock.
