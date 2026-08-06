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
| P4 · The Glass Diet | **DELIVERED & MERGED** — branch `glass-diet` @ `e19df91`, fast-forwarded to `main` on Charlie's instruction (4 Aug 2026), 19 suites re-verified green on merged `main`. R5 closed (··· sheet on coarse pointers, desktop untouched), R6 closed (`UI.barClear()` lifts the Horizon sim-note + Wanderer captions clear of the measured bar), R10 closed for the mission canvas (`#trkMirror` srOnly mirror; labs' numbers already had DOM twins — §2.11). R9 **decided by Charlie in-session: `--faint` raised to `#6b7f9e` (4.95:1), implemented** (§2.12). R11 still owed (needs human ears + a Mac). 19 suites green (extended: `test-mobile.js` §11, `test-access.js` §8), two mutations caught (§2.12). Artifacts not republished. |
| P5 · The Workshop | **DELIVERED & MERGED** — branch `workshop` @ `e9d6e09` (built by Opus off `bc6a635`, before P4 landed), merged to `main` on Charlie's instruction (4 Aug 2026), **20 suites re-verified green on merged `main`** (`ls dev/test-*.js` = 20, counted; new: `test-designer.js`), four mutations run and all caught (§2.18). The mission designer, the solver in the loop, `?level=` sharing with the proof carried in the link. Its status sections were renumbered §2.13–§2.19 at merge (they were authored as §2.9–§2.15, colliding with P4's). **Browser walk OWED** (headless session) — see §2.19 and debt R18. Artifacts **not** republished. |
| P6 · The Atmosphere | **DELIVERED & MERGED — branch `atmosphere` fast-forwarded to `main` @ `5e50d7b` on Charlie's instruction (5 Aug 2026, late); 22 suites re-verified green on merged `main`, counted. BOTH ARTIFACTS REPUBLISHED from `5e50d7b` same session and content-verified both directions via WebFetch — the publish gap is CLOSED again.** The drag model (off by default, pinned bit-identical for every pre-P6 level), At the Launchpad, the bi-elliptic, Mars aerobraking, the ion spiral, DART — five graded missions, all wagered, all pilot-flown, with `test-atmo.js` (22 suites total, counted). Two mutations run and caught (§2.26). Browser walk OWED (headless session) — debt R20. See §2.21–§2.27. |
| FW · First Words (field-report slice, 5 Aug 2026) | **DELIVERED & MERGED** — branch `first-words` @ `6840e2c`, fast-forwarded to `main` on Charlie's instruction (5 Aug 2026), 21 suites re-verified green. Charlie's second field report ("define terms before we use them") → debt R19, closed the Visibility way: audit, fix, pin. New suite `test-terms.js` (21 total) derives BOTH player paths from the shipped configs and asserts no term of art appears before its plain-language definition; the Workshop form gains a visible gloss strip + EXPLAIN wiring; Explain Mode is announced at the first flight, not Mission 01; Δv defines itself at the first priced briefing; MET finally gets an EXPLAIN entry. See §2.20. Two mutations caught. |

**Baseline:** `main` carries P1–P5 merged, **20 suites green** (`ls dev/test-*.js` = 20,
counted not quoted, 4 Aug 2026; was `dcd8704`/18 at programme start). Reach closed with
slices 1/2/3/5 + Visibility merged; its status doc remains the record for debts R1–R16.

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

### 2.9 (P4) The sheet is a disclosure, not a modal — the kickoff overcautioned

`KICKOFF-glass-diet.md` warned the sheet must "join the inert discipline and the focus-walk
rules" as a screen-like layer. Flagged per its own instruction: the right precedent is not
the modal family but the **▾ ALL strip chip** — a disclosure that is part of the HUD. The
sheet carries `aria-expanded`/`aria-controls` on its ··· trigger, moves focus in on open and
back to the trigger on close, closes on ESC and behind any tapped control, and joins
`UI.INERT` so a real screen still makes it unreachable — but it does not inert the world
itself, because seven secondary buttons are not a mode.

Three decisions inside that:

- **The buttons MOVE; nothing is duplicated.** `GLASS.init()` reparents the seven nodes
  (⌖ ◔ ⏸ 🔊 ? ↺ ☰) into `#moreSheet` — same nodes, same handlers, same `data-explain` —
  so there is one copy of every control and the desktop DOM is untouched.
- **The pointer decides, never the width** — a narrow fine-pointer window folds nothing,
  the same rule the 44 px floor already keyed off. Desktop at any width is the committed
  design, byte for byte.
- **ESC lives in the game's one keydown handler**, which asks `GLASS.open` first, rather
  than in a capture-phase listener of GLASS's own. A capture listener worked in a browser
  but its ordering is unexpressible in the stub harnesses — and one handler with one order
  is the better design anyway (the §2.15 lesson, applied to input).

### 2.10 (P4) Canvas text reads the measured bar through one gate (R6 closed)

`UI.fitHud()` now keeps its measurements as numbers (`UI.fit`), and `UI.barClear()` is the
single question canvas code asks: the measured bar height at a narrow width, **zero on a
desktop and zero headlessly** (fitHud is inert with no layout), so the committed desktop
picture and every stub are unchanged. Three call sites: the Horizon lab's two sim-note
lines and the Wanderer's two caption lines + line-of-sight clamp. The debt's other half —
Wanderer horizontal clearance — was already paid by Visibility; R6 is now closed whole.

### 2.11 (P4) The marker mirror (R10 closed for the mission canvas), and what was already mirrored

`#trkMirror` is an srOnly region rebuilt at the HUD cadence off the one frame loop, only
when its text changes, carrying exactly what the renderer draws on the trajectory: Ap/Pe
with altitudes, CA lines under the level's own `caShow` gate, ENTRY, the planned node's
apsides and Δv, and the live rival — read from `G.rival`, the named home P3's render pass
maintains, never a second computation. It is deliberately **not** a live region: it changes
every few seconds in flight, and announcing that would be the stuck-alarm failure the
spoken HUD's throttle (§2.19 of Reach) exists to prevent. A screen-reader user browses to
it; `#telLive` still announces events.

Scope finding, recorded so R10's closure is honest: the **labs' meaning-bearing canvas
numbers already have DOM twins** — the Well's energies in `#wEnergy`/`#wTable`, the
Horizon lab's readouts in `#hTable`, the Wanderer's direction state in `#nDir` and its
goal checklist — so the mission canvas was the real gap and is now mirrored. What remains
canvas-only is static caption text (the labs' model-limit sim-notes, body name labels),
which the lesson prose restates; recorded here rather than mirrored.

### 2.12 (P4) R9 presented (not decided), R11 owed, mutations run and caught

- **R9 — presented and DECIDED (Charlie, 4 Aug 2026): raise.** The options as measured:
  keep `#4a5b78` (2.94:1, committed design, `hc` the remedy) vs `#6b7f9e` (**4.95:1**, AA
  with margin) vs `#708db2` (5.89:1, brighter than "faint" should read). Charlie chose
  `#6b7f9e`. Implemented across every home the suite pins to each other — `:root` literal,
  `--faintRGB` triple, `PAL.SETS` std **and** cb (they share the neutral set) — plus one
  stray `#4a5b78` canvas literal in the Well's effective-potential graph, which now goes
  through `PC.faint` like every other meaning-bearing colour. `test-access.js` §1's
  below-the-floor assertion flipped to assert the new truth; `hc` untouched.
- **R11 — still owed, and unownable by a session:** twenty minutes of VoiceOver on
  `?mission=5&go=1`, listening for whether the 4 s announce gap and the 5% movement
  threshold read right, plus one pass over the new `#trkMirror` region by browse. Needs
  Charlie and a Mac.
- **Mutations:** (1) *a folded control that becomes unreachable* — `GLASS.toggle` never
  writes the sheet's display: `test-access.js` §8 fails twice, `test-mobile.js` §11 fails
  its one-display-writer check. (2) *a mirror that goes stale* — `MIRROR.update` refuses
  to rewrite once populated: `test-access.js` §8's empties-on-over fails.
### 2.13 (P5) The kickoff was right, and the one thing it got wrong was cheap to fix

Unlike slices 2, 3 and P1, this kickoff's central claim held up in full: an authoring tool
without a solver really would break the property the whole campaign rests on, and the machinery
it listed (`flyRecording`, `RUNC`, `predict`, `NODE`) really was already there. Its §2.16 hint —
"encode a reference run and paste it into the config" — turned out to be the load-bearing idea
of the slice rather than a convenience, and it is what §2.14 below is about.

Two corrections worth recording rather than working around:

- **`NODE` was not used and `predict()` was not used.** The kickoff offered four pieces of
  machinery; the solver needs exactly one of them (`flyRecording`) plus vis-viva. `NODE` solves
  a single impulsive manoeuvre against a *drawn* prediction line and is DOM-adjacent;
  re-deriving a Hohmann from `elements()` is three lines and has no DOM at all. Listed because a
  later reader will wonder why the other two are absent.
- **"17 suites + yours = 18" in the body is stale** (the addendum's 19 + 1 = 20 is right, and
  counted: `ls dev/test-*.js` = 20). The body's baseline commands also still say `~/Games` and
  `main` @ `ed9c5f9`. Left as they are — the addendum overrides, and the kickoff is the record
  of what it was written from.

### 2.14 (P5) The publish gate is the grammar, not a flag — and it is re-checked on arrival

The kickoff asked for a solver in the loop and a dead publish button. That much is a UI state,
and a UI state does not survive a URL. So the shared form of a designed mission is
`<spec>~<RUNC-encoded reference run>`: **there is no way to encode a mission without a run that
completed it** (`DSGN.encode` returns the empty string when handed no proof), and `DSGN.accept`
**re-flies** the run on arrival and refuses the link if it does not complete the mission inside
the authored budget. The refusal therefore lives in three places that cannot disagree — the
editor's button, the wire format's shape, and the receiving game's own integrator — rather than
in one place somebody could route around.

Two consequences fell out, both kept:

- **The reference run is bound to the spec it proved.** A designed mission's number is a hash of
  its canonical spec, in the reserved sandbox range, and the run carries that number. Edit any
  field of a shared mission by hand — a cheaper budget, a gentler star threshold, a harder goal —
  and the proof no longer matches, so the link is dropped rather than opened with somebody
  else's proof standing in for one it never had. Five such hand-edits are pinned. This is
  integrity, not security: a determined editor could re-solve and re-sign, which is fine,
  because re-solving means actually flying it.
- **The wire is canonical or it is refused.** `d1~Low_Lap~300.0~…` is rejected rather than
  normalised, because "the same mission written two ways" is exactly how a hash-bound proof
  stops working. One line, and it closes a whole class of ambiguity.

A whole mission — spec plus its proof — is **95 characters**, and every one of them is a
character `encodeURIComponent` leaves alone, so it is byte-identical inside a URL (the same
property `test-replay.js` §1 pins for a run).

### 2.15 (P5) The solver reports what it can support, and its failure is not a proof

The solver bisects burn sizes against the game's own integrator: burn one to move an apsis to a
candidate radius, find the far apsis as a **turning point of r that the integrator actually
flies through** (not solved for), then bisect a second burn straddling it. Candidate radii come
from the mission's own goals. On the workshop's default mission it flies **3 profiles in ~40 ms**
and lands on 402 m/s.

Three things about it that are deliberate:

- **It does not claim the optimum, and a failure is not impossibility.** The UI says
  "✕ NOT FLYABLE — the workshop flew *n* reference profiles and none completed this mission.
  That is not a proof of impossibility; it is the workshop refusing to publish what it cannot
  fly." The true statement — *"a reference pilot completed this on 402 m/s"* — is the only claim
  the success path makes.
- **The reported cost is the Δv spent at the moment the mission is won**, because that is what
  `endLevel` scores. On the default mission that is 402 m/s and not the 474 m/s a full
  circularisation would cost: the second goal asks for e ≤ 0.02, which is satisfied well before
  the circle closes. The suite re-derives 401 m/s from vis-viva independently and requires
  agreement within 3% — an assertion that would have caught the naive "it must equal a textbook
  Hohmann" version of this test being *wrong about the mission*.
- **The Δv budget is enforced by the integrator, not by an assertion.** `flyRecording` stops
  delivering thrust when `dvLeft` runs out, so a mission whose goals cost more than its author
  allowed simply fails to complete. Pinned both ways: 60 m/s is refused, the same goals on
  1,200 m/s are accepted.

### 2.16 (P5) The save exception, and why it got its own map

The addendum permitted a designed mission to record "its own best/done under its own key", with
the key chosen so it cannot collide with `'l'+n`. Implemented as **both**: the key is `'l'+n`
with `n` hashed into 900–999 (no campaign level enters that range — derived from `LEVELS`, not
quoted), **and** it lives in `SAVE.data.sandbox`, a map nothing in the campaign reads.

The second half is not belt-and-braces, it is the point. Writing into `stars{}` or `done{}` under
a non-colliding key would still have been read by **`ROUTE.isNewPlayer()`**, which is what
decides whether a first-time visitor gets the cold open. A stranger who opens a teacher's
`?level=` link and completes it has flown a sandbox mission, not started the campaign, and
should still be met by ▶ START FLYING. `test-designer.js` §4 reads the whole save after a
designed-mission win and requires `unlocked`, `stars`, `best`, `runs` and `done` all untouched,
then asserts `isNewPlayer()` is still true.

A designed mission is nevertheless **graded** — the author picks the star thresholds and the
result card honours them, which is the payoff for authoring them at all. `missionTag` gained one
token (`&&!L.sandbox`) so it wears its tag instead of "MISSION 947", and `endLevel` gained an
explicit sandbox branch *before* the campaign one rather than relying on the fact that
`900 > SAVE.data.unlocked` happens to make the existing guard fire.

### 2.17 (P5) What it composes with, and the one thing it deliberately does not

- **The reference run is the ghost you race**, installed through the same `G.challenge` door
  `?run=` uses (its `n` matches the designed mission's, so `startLevel` needed no new code). P3's
  live rival marker therefore draws the reference pilot on the canvas *during* the flight, for
  free; only the label and tag are new (`STR.wsRefPilot` / `STR.wsRefTag`).
- **`?run=` + `?level=`, decided and pinned** (the addendum asked): a run names a level by
  *number*, and a designed mission's number belongs to no `LEVELS` entry — so a `?run=` naming it
  is dropped by the rule `test-replay.js` §5 already pins, and a designed mission's rival is
  always its own reference pilot. Zero new code; two assertions.
- **The phone path is asserted for a designed mission too**, as §P5 required: at 390 px every row
  `hud()` defines (`REF PILOT` plus one live readout per goal) is on `#telStrip` with the desktop
  table's own text, and moves when the sim does.
- **`#designScreen` is a screen, not a panel**, so it is deliberately **not** in `CLPS.PANELS` and
  carries no `.pkeep`: it does not overlay the canvas, and `UI.layoutHud()` remains the only
  writer of `#telemetry`'s display (untouched by this slice). It does take the screen
  obligations — `UI.SCREENS`, focus in on open, HUD `inert` behind it, `.dsRow input/select` named
  in the coarse-pointer 44 px block.
- **No new Field Guide anchor.** The 🔗 LINK button reuses `data-explain="sharelink"`, whose tip
  already describes exactly what it does. `build-field-guide.py` is untouched.

### 2.18 (P5) Mutations run and caught

1. *The proof/spec binding removed* (`decode` stops checking `proof.n===nOf(spec)`):
   `test-designer.js` §5 fails twice — all five hand-edits of a shared mission are accepted, and
   a proof flown for a different mission transfers.
2. *A designed level allowed to write campaign progress* (`endLevel`'s sandbox branch also writes
   `stars` and raises `unlocked`): §4 fails twice — the save assertion names `unlocked:2` and
   `stars:{l952:3}`, and `isNewPlayer()` goes false.
3. *The arrival re-flight made a formality* (`accept` stops requiring the proof to win): §5 fails —
   a well-formed run that does not complete the mission is let through.
4. *The publish gate moved onto the form alone* (🔗 LINK enabled whenever the spec is legal): §7
   fails three times — the link is live before anything is verified, survives an edit, and stays
   live on a mission no reference pilot completed.

### 2.20 (FW) First Words: the rule is derived, and the audit mostly acquitted the content

Charlie's 5 Aug field report — "we need to make sure to define terms before we use them" —
became debt R19 and this slice. The finding worth recording: **the campaign's prose already
held the rule almost everywhere** (M01 glosses apoapsis, M02 glosses prograde and periapsis,
M05 defines the Hohmann transfer in its first sentence, Basics −1 introduces the Ap/Pe
markers as "the highest and lowest points of the path"). What actually broke it:

- **The Workshop form** (the newest surface, built headless) asked for apoapsis, periapsis,
  eccentricity, Δv and star thresholds with no gloss and no Explain coverage. Fixed twice
  over: a visible `#dsGloss` strip defines all four terms ON the form, and every field/goal
  label now keys into the EXPLAIN registry (`FIELDS[].exp`, `KINDS[].exp` — a goal row's
  key follows its kind).
- **The teacher was announced too late.** Explain Mode — the game's own answer to "what
  does that readout mean" — was hinted only at Mission 01, three levels after the HUD's
  abbreviations start. The hint now fires at the FIRST level start of any kind. And Δv, the
  game's central currency, now defines itself twice at first contact: a one-time hint at
  the first briefing that prices anything in it, and a content gloss in Flight School's
  brief (its content-path debut).
- **Two small debts in passing:** MET had no EXPLAIN entry at all (added, anchored at
  `time-warp`, wired on the clock); M01's "apogee" now names itself as the Earth-specific
  word for apoapsis; the Wanderer's strip caption glosses ecliptic longitude in place.

`test-terms.js` pins the rule the house way: both player paths (cold-open chain and the
Journey's beat order) are DERIVED from `LEVELS`/`JOURNEY.ACTS`/the labs' lesson tables,
each unit's text is everything a player reads there, and each term's first appearance must
carry or be preceded by its gloss. The gloss patterns are the definitions the content
actually ships — the first run flagged "retrograde" and "Hohmann" and both turned out to be
the test's patterns being narrower than the game's real definitions ("against your
direction of travel", "cheapest ellipse between two orbits"); the patterns were widened to
the truth rather than the content padded. Mutations: stripping Flight School's Δv gloss
fails both paths; regressing the Explain hint to the Mission-01 gate fails §2 twice. One
honest limit, stated: canvas-drawn caption text is audited by hand (this slice fixed the
Wanderer's), not by the suite — the derivation covers authored config text, which is where
the content lives.

### 2.21 (P6) The insurance was built first, and it earned its keep twice

The kickoff's central prescription — write the byte-identity harness against the untouched
tree before a line of physics — was followed literally: `record-baseline.js` integrated
every pre-P6 level 1,500 coasting + 200 thrusting substeps through the game's own
`adaptDt`/`rk4` at `main` @ `8f376a0`, and `test-atmo.js` §1 requires those 220 floats to
round-trip **bit for bit** (`String(x)` equality, not tolerance) with the model shipped.
It passed trivially before the model, continuously during it, and twice it was the thing
that mattered: (1) the drag-on-for-L10 mutation fails §1 naming the level and the exact
float that moved; (2) a process incident mid-slice — a mutation revert via `git checkout`
BEFORE the first commit, which wiped the game file's entire P6 diff — was recovered by
replaying every edit from the session log, and §1 plus the full suite are what proved the
recovery exact. The lesson is recorded as it was learned: **commit before running
mutations, and revert them by re-applying the inverse edit, never by `git checkout` on an
uncommitted tree.**

### 2.22 (P6) One model, inside accelAt — and what the stiffness guard is actually for

The drag force lives inside `accelAt`, keyed off `L.drag`, with `rk4` handing each stage
its own stage velocity — so `step()`, `predict()`, `NODE.path`, `flyRecording` and every
scripted pilot fly the same air and the replay contract holds with no second code path.
The kickoff's "warp × drag" warning was handled in the two EXISTING mechanisms: a
drag-guarded term in `adaptDt` (≤ ~⅓ scale height per step) and a warp ease in `step()`
(`L.warpAtmo`, default 50×, inside `atm.top×4`) beside the thrust and node eases.

A finding the plan could not have known, discovered by running the "guard removed"
mutation and watching the suite PASS: **RK4 does not need the guard at aerobraking
scales** — gravity's own r³ clock already gives ~15 s steps wherever Mars has air, and a
full drag pass agrees with a 20×-finer reference to 0.02%. Where the guard is
load-bearing is a **steep, fast entry at Earth**: a 12 s step crosses a dozen scale
heights, and without the guard a 6 km/s descent mis-integrates by 52% in speed and HALF
the peak heating — which would let a too-shallow ascent under-trip the burnup limit.
§2's convergence check now pins the game's own step sizing against a 500×-finer
reference, which is what turned the mutation from silently-passing to caught-by-name.

### 2.23 (P6) The pad is a contact force with a frozen clock — the replay contract, kept

The launchpad's hard problem was never the physics; it was the recorder. `flyRecording`
re-flies a schedule from `setup()` alone and never runs a level's `tick` — so any
pre-liftoff sitting-on-the-pad state that consumed clock would make a recorded ascent
re-fly from a state the replay cannot reconstruct. The shipped answer: while no thrust
has been delivered, L18's `tick` pins the ship at the pad AND resets `S.t` to 0, running
the countdown on the substeps the pin then erases. The first delivered thrust is
therefore t=0 at `setup()`'s own state — **liftoff IS the epoch**, which is also what
MET means on every real mission. The countdown's holds are real state checks (attitude
vertical at T−7, warp 1× at T−4 — both player skills the mission then requires), early
ignition is an abort through the level's own `fail()`, and all of it is pinned in
`test-atmo.js` §3 (including the pin + frozen clock directly).

Grading is the lesson, as the plan demanded: the reference ascent flies the level's own
`_guide` pitch program to a 191×304 km orbit on **9,753 m/s = 7,788 ideal + 1,255
gravity + 188 drag (+ steering)**, the identity asserted within 12%; max-Q 84 kPa is
computed live and `qPass` is a detected peak, not a script. The corridor is proved at
both edges through the level's own fail(): a shallow profile burns up (`cooked` via
½ρv³ > `drag.heatMax`), a steep one runs dry with its periapsis still in the air.

### 2.24 (P6) Where the other four landed, and the numbers they measured

- **L19 The Long Way Round**: §5 derives the critical ratio (**11.939**) by bisection on
  vis-viva forms written in the test, confirms the level sits past it (ratio 20) and that
  BELOW it the claim flips; then flies BOTH roads through the level's own objectives —
  high road 4,038 m/s vs Hohmann 4,134, each within 2% of its paper value, with the ★★★
  line (4,090) between them so the grade tells the roads apart. Both roads must land in
  the target band, which forced one honest pilot lesson: burn AT the apsis (the
  radial-velocity sign flip), because a burn 60 km short leaves a residual vr that
  splits the apsides out of any reasonable band. The band was widened once (±850 →
  ±1,300 km ≈ ±3.5 m/s of burn precision) for humans and finite burns alike.
- **L20 Free Fuel, Hot Air**: Mars is a CENTRAL for the first time (`MARS_CENTRAL` —
  `drawBody`'s existing 'mars' branch renders it; `predict()`'s ground floor was
  generalized from `R_E` to any non-Sun central for it). The engine bill (~1,093 m/s)
  vs the 150 m/s tank is derived from vis-viva in the test, not quoted. The reference
  pilot sheds 45,000 km of apoapsis over **19 passes with exactly 0 m/s delivered
  inside the air** (trims are flown at apoapsis and metered separately: 17 m/s total),
  and the pass ladder produced a real discovery: the last rungs shed more than the
  1,000 km target window, so the pilot — and now the player's tip — flies **MRO's
  walk-out**, raising periapsis a few km as the apoapsis closes so the final passes
  shed gently. The heating floor is real: periapsis 88 km burns up through the level's
  own fail.
- **L21 The Patient Flame**: the slice's only shared-physics knobs, `thrustWarpMax` and
  `burnDt`, exist for this level and default to the old constants everywhere else
  (§6 pins that exactly L21 carries them, and that `flyRecording` honours both — an
  ion schedule re-flies on the clock it was flown on). The pilot holds one 26.6-day
  prograde burn: **4,588 m/s vs Mission 05's 3,853** — the Oberth toll, measured, which
  is the whole wager.
- **L22 Move a World**: Didymos rides a μ=0 rail (a real 5e11 kg rock bends nothing at
  flyby range; μ-less rails are already skipped by `accelAt`, `adaptDt` and the crash
  loop). Impact is detected on the SEGMENT between substeps — closest approach of the
  linear relative motion — because a warp substep jumps thousands of km and a
  point-sample tunnels through a half-kilometre target. The pilot's terminal guidance
  earned two honest corrections: time-to-go is the projection −(r·v)/|v|², not d/|v|
  (the oblique-geometry bug), and the correction impulse must be throttled to
  `m/tgo` — at full thrust the loop overshoots the deadband by ~1,500 km per substep
  and chatters its tanks dry. Impact at 682 m/s closing, 658 m/s spent.

### 2.25 (P6) Content decisions the plan left open

- **The Journey grew five beats inside existing acts** (the plan's own out-of-scope note
  permits exactly this): L18 after the Well in Act IV ("Act IV's opener" among
  missions), L19 after the GEO Hohmann; L20/L21 after M12 and L22 after M13 in Act VI.
  One clause of Act IV's chapter prose was updated ("up from the launchpad itself…") so
  the prose and the beat list tell the same story.
- **The unlock chain now walks graded levels** — winning a mission unlocks the next
  non-free non-sandbox `n` (identical to n+1 for M1–M13), and `SAVE.load` migrates
  `unlocked===15`, the only value the old arithmetic could have left a finished player
  on. Consequence, decided deliberately and pinned in `test-journey.js`: **a pre-P6
  "finished" campaign REOPENS at the new opener** — five real stops exist, and a stale
  ★ CAMPAIGN COMPLETE would be the lie. The result screen's n+1 convenience gained one
  guard (`nx.n<=unlocked` past the teens) so the Invisible Planet's result does not
  hand out a locked door.
- **The energyThird decision the kickoff demanded**: drag levels get a second string.
  The well replay's lock note reads `STR.energyDrag` ("the atmosphere is taking the
  energy") when `rep.L.drag`, and the replay card appends `STR.wellRepDrag`; the
  third-body line is untouched for everyone else. Pinned in §6. (L20 is Mars-central so
  the well button already excludes it; the string matters for L18.)
- **First Words held**: `test-terms.js` gained the P6 vocabulary — drag, max-Q, gravity
  turn, gravity loss, aerobraking, ion engine, bi-elliptic, and Oberth (whose glosses
  turned out to already exist at both debuts: L9's brief and Act IV's chapter). L3's
  fact line gained a four-word drag gloss (its cold-open debut); L18 carries
  periapsis/apoapsis/prograde glosses because on the JOURNEY path it now precedes
  M01/M02, the old definition sites. `gridPath` runs to 22. Two of the kickoff's listed
  terms — "ballistic coefficient" and "terminal velocity" — never appear on a player
  path (they live in the model, the README and the suite) and so are owed nothing;
  recorded here rather than padded into content.
- **Not done, deliberately**: no journal cards for the five missions (the 18-mind cast
  is the campaign's, and P6 adds no new mind who isn't already in it — Oberth and
  Tsiolkovsky are cards already; Sternfeld is honoured in L19's prose); sprites are
  reused (`falcon1`, `chandra`, `cruise-stage` ×3 — decoration, not state).

### 2.26 (P6) Mutations run and caught

1. *Drag left on for an existing mission* (L10 Apollo 13 given `drag:{bc:40000,…}`):
   `test-atmo.js` fails twice — §1 names L10 and the first float that moved
   (`2129353.978… → 995429.929…`), §6's opt-in list reads `drag on: [10,18,20]`.
2. *The stiffness guard removed from adaptDt*: first run of this mutation PASSED the
   suite — the hole §2.22 describes — so the convergence check was added and the
   mutation re-run: §2 now fails naming the divergence (a 6 km/s entry off by 52.2% in
   speed, 49.4% in peak heating). A mutation that survives is a missing assertion;
   this one paid for itself.

### 2.27 (P6) What this slice owes: the browser walk (debt R20)

No browser check happened — this session ran headless. Recorded as OWED per the
kickoff, the way P3 and P5 did (§2.19): everything suite-provable is proven, and the
things only eyes can judge are listed in R20 — the countdown/HUD choreography, the
corridor flown by hand at both edges, the aerobrake passes at the eased warp, the ion
spiral's wall-clock feel, DART's endgame, and the five new grid cards.

### 2.19 (P5) What this slice owes: the browser walk

**No browser check happened.** This session ran headless with no Chrome extension, so the
addendum's instruction applies: everything else is done and the walk is recorded as OWED rather
than faked. It is debt **R18**, and it is not a footnote — slices 3 and 5 each found 2–3 real
defects in a real browser that no stub could see, and this slice ships **a form**, which is the
one thing a stub DOM judges worst. Specifically unseen: whether the goal rows wrap legibly at
390 px, whether `<select>` and the number inputs really clear 44 px, where `#dsProblems` sits when
five problems are listed at once, whether the verdict line reads as a verdict, and whether VERIFY
feels instant or looks frozen (the solver takes ~40 ms on the default mission but flies up to 16
profiles on a four-goal one). The walk itself is written out in R18.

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
| **A coarse pointer folds the seven secondary bar controls into the ··· sheet; a fine pointer at ANY width folds nothing** — the pointer decides, never the width | `test-mobile.js` §11, `test-access.js` §8 |
| The folded controls are the SAME nodes (same handlers, still reachable, still ≥44 px); `GLASS.toggle` is the sheet's one display writer; `#moreSheet` positions off `--barH` and sits on `UI.INERT` | `test-mobile.js` §11, `test-access.js` §8 |
| The ··· trigger carries the disclosure grammar (`aria-expanded`/`aria-controls`); focus walks in on open and back on close; ESC closes via the game's one keydown handler | `test-access.js` §8 |
| **`UI.barClear()` is the one gate canvas text asks about the bar** — measured at narrow widths, zero on desktop, zero headlessly | `test-mobile.js` §11 |
| **`#trkMirror` carries exactly the prediction's own markers**, empties when the flight ends or the level has no prediction, mirrors the rival from `G.rival`, and is srOnly but never `aria-live` | `test-access.js` §8 |
| **A designed mission cannot be shared unless a reference pilot completed it** — `DSGN.encode` returns nothing without a proof, and 🔗 LINK is dead until the solver produces one | `test-designer.js` §2, §7 |
| **The proof is re-flown on arrival**: a `?level=` whose run does not complete the mission inside its own budget is dropped | `test-designer.js` §5 |
| The reference run is bound to the spec it proved — any hand-edit of a shared mission invalidates it | `test-designer.js` §5 |
| A published mission really is flyable — proved by flying it and judging the spec independently of `DSGN.judge`, and again through the live `step()`/`checkEvents()`/`endLevel()` | `test-designer.js` §3, §4 |
| `DSGN.decode` returns null on anything it does not fully understand (20 hostile inputs) and on any non-canonical wire | `test-designer.js` §5 |
| A malformed `?level=` is dropped and the title screen appears — `ROUTE.deep===false` | `test-designer.js` §6 |
| **`?level=` writes nothing to the campaign** — a designed-mission win records only in `SAVE.data.sandbox`, and `ROUTE.isNewPlayer()` is still true afterwards | `test-designer.js` §4 |
| The sandbox number range (`DSGN.N0..N1`) contains no campaign level, derived from `LEVELS` | `test-designer.js` §1 |
| A level built at runtime assigns its own `L.mu` | `test-designer.js` §1 |
| Objectives are a closed set of shapes — nothing in the workshop compiles authored text, and no authored text reaches the page through `innerHTML` | `test-designer.js` §1 |
| Every designed start state is a circular orbit at the authored altitude — the editor cannot express a state vector, so the tuned constants are out of its reach | `test-designer.js` §1 |
| A designed mission's `hud()` rows reach the phone strip with the desktop table's own text, and move with the sim | `test-designer.js` §8 |
| `?run=` naming a sandbox number installs nothing; a designed mission's rival is always its own reference pilot | `test-designer.js` §6 |
| The workshop's colour-coded states (`.dsRow.bad`, `#dsVerdict.ok/.no`) are claimed by `SIGNALS` with real cues | `test-designer.js` §7, `test-access.js` §2 |
| **Every pre-P6 level integrates BIT-IDENTICALLY with the drag model in the tree** — 220 recorded floats, coast and thrust passes, string-equality not tolerance | `test-atmo.js` §1 |
| The drag force is exactly 500·ρ·v²/β opposing velocity, zero above `atm.top`, and terminal velocity falls out of the constants | `test-atmo.js` §2 |
| **The game's own step sizing through an atmosphere matches a 500×-finer reference** (steep 6 km/s entry: ±2% speed, ±15% peak heat) — the stiffness guard's job, by name | `test-atmo.js` §2 |
| The launchpad's pad is a pin AND a frozen clock — liftoff is t=0, so a recorded ascent re-flies from `setup()` alone | `test-atmo.js` §3 |
| The countdown's holds are real state checks; ignition against a hold is an abort | `test-atmo.js` §3 |
| **The launch corridor is real at BOTH edges** — a shallow profile burns up, a steep one runs dry, each through the level's own fail() | `test-atmo.js` §3 |
| The launch grade IS the lesson: price ≈ ideal + gravity loss + drag loss, all measured live | `test-atmo.js` §3, `test-play.js` |
| **Aerobraking's engine bill (~1,100 m/s vs a 150 m/s tank) is derived from vis-viva**, the passes deliver zero engine Δv, and the heating floor burns a 88 km periapsis | `test-atmo.js` §4 |
| **The bi-elliptic beats Hohmann only past the ratio the test derives (≈11.94)**; both roads fly to the band within 2% of vis-viva and the ★★★ line sits between them | `test-atmo.js` §5 |
| `step()` and `flyRecording` share the drag-aware `adaptDt` call and the `L.burnDt` knob — one clock, live and replayed; exactly L18+L20 carry `drag`, exactly L21 carries the ion knobs | `test-atmo.js` §6 |
| The well replay's lock note names the AIR on a drag level (`STR.energyDrag`), the third body otherwise | `test-atmo.js` §6 |
| **A designed mission's drag is OFF, explicitly** — `DSGN.build` sets it, so no shared `?level=` proof can stop re-flying | `test-designer.js` §1 |
| The unlock chain walks graded levels (M14 → M18 across the free story levels); `unlocked===15` migrates; a pre-P6 finished campaign REOPENS at the new opener | `test-journey.js` |
| The P6 vocabulary (drag, max-Q, gravity turn, aerobraking, ion engine, bi-elliptic, Oberth…) is glossed at or before its debut on BOTH player paths | `test-terms.js` |

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| — | Inherited open debts live in `PLAN-STATUS-reach.md` §4. **Cleared 4 Aug 2026: R7+R8 (P3), R5+R6+R10 (P4).** Still open there: R9 (decision presented, Charlie's pick), R11 (needs human ears), R16 (browser walk — now owes P3's well replay + rival AND P4's sheet + lifted captions). | — | per plan |
| R17 | **L12 has no SEE IT IN THE WELL.** The one Sun-central engine mission is excluded by the meter's surface-anchored floor (§2.5). Bringing it in means a flight-scaled floor — a deliberate meter redesign, not plumbing. Worth doing only if a player actually asks where the button went. | `WELL`, `UI.buildReplay` | a later slice, or never |
| R18 | **The Workshop has never been seen in a real browser.** P5 shipped a *form*, which is the thing a stub DOM judges worst, and the browser check on slices 3 and 5 each caught 2–3 defects no suite saw. The walk, in order: serve `python3 -m http.server 8731`; open the workshop from the title screen and from the mission grid; VERIFY the default mission and time how it feels (~40 ms headless, but a four-goal mission flies up to 16 profiles — if it reads as a freeze it needs a pending state); confirm the ✕ marks and the problem list are legible when several fields are wrong at once; **author a mission, copy its URL, open that URL in a fresh tab, and fly it to completion**, watching the reference-pilot ○ during the flight; then try to publish a mission that cannot be flown and confirm 🔗 LINK is dead; finally the same at 390 px in a same-origin iframe — the goal rows wrap, `<select>` and the number boxes clear 44 px, and `#dsProblems` does not push the foot off the card. `PLAN-STATUS-reach.md` §5's harness notes apply verbatim (`document.hidden`, frozen rAF, drive `frame(t)` by hand, iframe `border:none`). | the whole slice | next session with the Chrome extension |
| R19 | ~~**Terms of art appear before they are defined** (field report, 5 Aug 2026).~~ **CLEARED same day** by First Words (branch `first-words`): the Workshop gloss strip + EXPLAIN wiring, the first-flight Explain hint, the Δv first-contact definitions, MET's entry, and `test-terms.js` pinning the rule on both derived player paths. Canvas captions stay hand-audited (§2.20). | everywhere text meets a player | ✅ done |
| R20 | **P6 has never been seen in a real browser.** This session ran headless; everything suite-provable is proven and the rest is owed. The walk, in order (R16/R18's harness notes apply verbatim — `document.hidden`, frozen rAF, drive `frame(t)`, iframe `border:none`): serve `:8731`; open **L18** from the grid — watch the COUNT row hold at T−7 until the nose is vertical and at T−4 until warp is 1×, light the engine early once (expect the ABORT), then fly the ascent by hand: too shallow (burn up), too steep (dry tanks), then to orbit following GUIDE, watching MAX-Q/losses/HEATING tick and the toasts land; take SEE IT IN THE WELL and read the drag lock-note; open **L20**, lower Pe, watch a drag pass at the eased warp (is it visible? is the pass-1 toast right?), walk the corridor out; **L21** — does the 26-day spiral feel right at 50,000× and does SPIRAL COST passing 3,853 read as the lesson; **L22** — the CA-marker endgame at the warp eases, and the IMPACT toast; check the five new grid cards, each briefing/wager at 390 px, and the Journey rows for Acts IV/VI. | the whole slice | next session with the Chrome extension |

**Publish gap: CLOSED 5 Aug 2026 (late)** — `atmosphere` merged to `main` @ `5e50d7b`
on Charlie's instruction, 22 suites re-verified on merged `main`, and both artifacts
republished from it the same session: cross-links swapped per the README procedure and
content-verified both directions via WebFetch (game: all five P6 missions + `dragAccel` +
`MARS_CENTRAL` + `energyDrag` + hosted DOCS_URL; guide: `#atmosphere` + `#aerobraking` in
the TOC + backlink to the hosted game). **R16+R18+R20's browser walk remains owed** — the
publish is suite-verified, not yet eyeball-verified. Charlie now works primarily from the
MacBook: pull-back + `git push` to origin are the next sync step there.
