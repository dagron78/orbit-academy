# PLAN STATUS — "Reach"

Living companion to `PLAN-reach.md` (fixed vision). **Every slice appends here**: what shipped,
the decisions the plan could not anticipate, the contracts that are now load-bearing (and the
test that pins each), and the open debts.

---

## 1. Where the programme stands

| Slice | State |
|---|---|
| 1 · The Front Door | **DELIVERED & MERGED** — branch `front-door`, fast-forwarded to `main` @ `31afba3` on Charlie's instruction (2 Aug 2026). 14 suites green on merged `main`, tree clean. Artifacts **not** republished — hosted game + Field Guide are one slice behind `main`. |
| 2 · Hands | **DELIVERED & MERGED** — branch `hands`, fast-forwarded to `main` @ `a2745c2` on Charlie's instruction (2 Aug 2026). 15 suites green on merged `main`, tree clean; verified in Chrome at 390/430 px and unchanged at 1500 px. Debts R2 and R3 cleared, R4–R6 opened. Artifacts **not** republished. |
| 3 · The Flight Recorder | **DELIVERED & MERGED** — branch `flight-recorder`, fast-forwarded to `main` @ `d47029a` on Charlie's instruction (2 Aug 2026). 16 suites green on merged `main`, tree clean. Artifacts **not** republished. |
| 4 · Show In The Well | not started |
| 5 · Open Doors | **DELIVERED & MERGED** — branch `open-doors`, fast-forwarded to `main` @ `ed9c5f9` on Charlie's instruction and **pushed** (3 Aug 2026). 17 suites green on merged `main`, tree clean; verified in Chrome keyboard-only through a whole mission and at 390 px. Debts R9–R11 opened, R12 cleared; the browser check cleared three defects no headless suite could see. Artifacts **not** republished. |
| 6 · The Workshop | not started |
| 7 · New Physics | not started |
| V · Visibility (debts R13–R15) | **DELIVERED & MERGED** — branch `visibility`, fast-forwarded to `main` @ `dcd8704` on Charlie's instruction (3 Aug 2026; off-plan debt slice from his field report). 18 suites green on merged `main` (new: `test-visibility.js`), three mutations run and all caught. Browser check pending (R16). Artifacts **not** republished. |

**Programme closed 3 Aug 2026.** The three unstarted slices (4, 6, 7) and the open debts
transfer to the successor programme — see `PLAN-payoff.md` / `PLAN-STATUS-payoff.md`. This
document remains the record for slices 1–5 + Visibility and debts R1–R16; debt numbering
continues there, so R-references stay unambiguous.

**Current head:** `main` @ `dcd8704`, **18 suites green** (`ls dev/test-*.js` = 18, counted
not quoted, 3 Aug 2026), tree clean. Merged on the testdrive copy — `origin/main` (and the
MacBook's `~/Games`) trail until Charlie pulls and pushes; testdrive's GitHub auth cannot push
to `dagron78`. Four planned slices + the Visibility debt slice merged; 4, 6 and 7 remain. The
programme's starting baseline was `45b1408` with 13.

**Hosted artifacts now trail `main` by five slices** — the deep links, the cold open, the whole
phone layout, the flight recorder and the entire accessibility pass are all local-only until
someone republishes. That is Charlie's call; the procedure (and the two cross-links to swap) is
in `README.md`. Worth noting for whoever does it: **slice 5 is the one that changes *who can
play*,** and a hosted URL is the form a school actually receives the game in. Of everything
waiting to be published, this is the slice with a deadline attached to it.

**3 Aug 2026 — first field report, and it landed on the stale artifact.** Charlie, playing the
hosted game, reported (1) menus that cannot be minimized and (2) the Mars beat not keeping the
planet centered. Both were verified **still true on `main`** and are now debts **R13/R14** (plus
the adjacent camera-pan trap, R15). But the report also demonstrates the cost of the publish
gap: the player experience being judged is four slices old. The visibility work should land as
a slice (R13+R14+R15 together — they share the "panels vs. canvas" root cause and R14 re-fits on
R13's collapse toggle), and the republish should follow it.

---

## 2. Decisions

### 2.1 (Slice 1) `?epilogue` forced a distinction the campaign never had to make

`JOURNEY.openEpilogue()` conflated *showing* the ending with *closing* the campaign — visiting
it set `epilogueSeen`, which is the completion marker the whole Journey reads. A deep link to it
would therefore have marked a class's campaigns complete on arrival. Resolved with a `peek`
argument used **only** by `ROUTE`: play is byte-for-byte unchanged, a link shows and does not
close. Both halves are pinned in `test-routing.js` §5.

Generalized: **the authorization rule is not only about `unlocked`.** Any future deep link must
be checked for what it *writes*, not just what it opens. Slice 6's `?level=` will hit this again.

### 2.2 (Slice 1) The stub harnesses needed a real DOM method, not a game-code guard

`JOURNEY.build()` wanted `querySelectorAll` to wire the MORE buttons. Precedent existed for
guarding game code against the harness (the Path2D stubs), but `querySelectorAll` is core DOM —
guarding it would have been the tail wagging the dog. Added `querySelectorAll`/`querySelector`
to `elStub` in all 13 existing suites instead. Future slices can now use ordinary DOM.

### 2.3 (Slice 1) The cold open changed a contract two suites had encoded

`test-journey.js` and `test-finale.js` both asserted "START TRAINING opens the Journey" on a
**fresh** save — which is exactly what the cold open changes. Rather than weaken them, both now
assert the *pair*: fresh → The Fall (and a Journey door exists), returning → the Journey
unchanged. A slice that quietly deletes an assertion instead of restating it is how a contract
gets lost.

### 2.4 (Slice 1) Prose is clamped, never cut

The Journey screen led with ~10 lines of Act I above the fold. The fix is presentational only —
`max-height` + a mask + a `MORE ▾` button — so **every word stays in the DOM**, and the act you
are actually in renders open. `test-routing.js` §10 asserts both the clamp count and that every
`ACTS[].chapter` string is still present, in both the mid-campaign and finished states.

---

### 2.5 (Slice 2) The bug the plan described did not exist; the one that did was worse

`PLAN-reach.md` §"Slice 2", `KICKOFF-hands.md` §"The problem" and `REVIEW-competitive-2026.md`
§G1 all state that under 760 px `@media{#telemetry{display:none}}` hides the telemetry panel, and
that this makes L17 unsolvable on a phone. **That rule never fired.** `UI.showHud()` writes
`#telemetry.style.display` inline on every level start, and an inline style beats a media query,
so the panel was always visible — the kickoff's own "Watch out for" note contains the fact that
falsifies its diagnosis.

Measured at 390 px on `main` before any change, the real failure was collision:

| | overlap |
|---|---|
| `#telemetry` over `#missionPanel` | **9,968 px²** — the objectives unreadable underneath it |
| `#surveyPod` (L17's EXPOSE control) over `#bottomBar` | **20,650 px²** — `bottom:96px` against a bar that wraps to 194 px |
| `#hSide` over `#hLesson` (Event Horizon) | **43,092 px²** — 100% of the panel; the media query had *no* rule for that lab |

So L17 was indeed close to unplayable on a phone, for a different reason, and the Horizon lab
was worse than the mission HUD. The prescribed remedy — a compact strip — was right regardless,
which is why this slice built it rather than re-planning. **The generalizable lesson, now a
README gotcha:** in a file that sets `style.display` from JS as freely as this one does, a
viewport-dependent media rule on a HUD element is dead code. The decision has to live in
`UI.layoutHud()` — which has the side benefit of being the only form a stub DOM can assert.

### 2.6 (Slice 2) Measured furniture, not chosen constants

`#surveyPod{bottom:96px}` and `#tutPrompt{bottom:96px}` were the second bug, and re-guessing the
number would have been the same mistake at a different width. Every control bar in the game
wraps below 760 px and none of them has a fixed height. `UI.fitHud()` measures the visible strip,
bar and side panel into `--stripH` / `--barH` / `--sideH`, and everything that must sit clear of
them positions off those. Consequence worth knowing: it must run **above the mode dispatch** in
`frame()`, because all three labs `return` early — that one placement is what makes the labs
work at all.

### 2.7 (Slice 2) The labs' hidden tables were the same bug, and got the same answer

The narrow block also set `display:none` on `#wEnergy table` and `#nSide table`. Rather than a
per-lab redesign, all three lab tables (`#wTable`/`#hTable`/`#nTable`) now render at phone widths
as a wrapping row of label/value chips — `display:flex` on the table, `display:contents` on the
tbody — which is short and wide where a column is tall and narrow, and costs four CSS rules
shared by all three. The lesson cards give up their ceiling to the readouts, not the reverse.
Nothing is behind a tap in the labs; the only disclosure in the slice is the strip's `▾ ALL`.

### 2.8 (Slice 2) Testing a layout headlessly means testing the values

The stub DOM has no stylesheet, so `test-mobile.js` cannot evaluate a media query — and the
kickoff was right that an assertion on a class name would pass on a blank strip. The suite
therefore asserts that at 390 px every row every level defines is in the DOM with **the same
text the desktop table holds**, and that those values **move when the sim does** (it flies L17's
survey until RESIDUAL climbs off zero). Six deliberate mutations were run against it — dropped
custom rows, blank values, a frozen strip, no strip, a flipped twist sign, a missing twist
deadzone — and all six fail it. The sixth initially did **not**: the pinch test held the fingers
at a mathematically constant angle, which no real pinch does, so it passed with the deadzone
removed. It now drifts the fingers 3°. *A gesture test whose input is too clean tests nothing.*

The two things a stub genuinely cannot judge — 44 px geometry, and where the panels land — were
measured in Chrome and are recorded in §2.9 rather than faked in the suite.

### 2.9 What was verified in a real browser (2 Aug 2026)

The window was stuck in macOS fullscreen and would not resize, so the page was loaded in a
same-origin `<iframe>` sized to the phone viewport — which is a genuine narrow viewport for the
page (`innerWidth` 390, `matchMedia('(max-width:760px)')` true, real layout) and is also exactly
the `chrome=min` scenario R2 asks about. Served from `~/Games` on `python3 -m http.server 8731`.
**Note the harness's one trap: the extension's JS eval does not force a paint, so an iframe's
`requestAnimationFrame` may not have ticked** — take a screenshot first, or drive the loop by
hand (`WELL.frame(0.016); UI.fitHud()`), before measuring.

- **390×730 and 430×730, Mission 17:** strip carries ALT/AP/PE/RESIDUAL/TUG/SIGHT with live
  values; `▾ ALL` expands the full nine-row table and flips to `▴ LESS`; zero overlap between
  strip, mission panel, survey pod and bar.
- **All three labs at 390×730:** zero overlap between lesson card, side panel and bar; tables
  `display:flex` with 12 / 7 / 9 rows visible; nothing off-viewport.
- **Touch targets:** all 15 visible bottom-bar controls ≥ 44×44 (`briefBtn` 98×44, `hExit` 55×44).
- **Two-finger rotate** via real `TouchEvent`s: a 40° twist turns the ship 36° (40 less the
  deadzone), reverses symmetrically, clears a `pro` lock, banks 72° into `S.flags.rot`, and a
  straight pinch moves the attitude 0° while still zooming.
- **Desktop at 1500 px:** byte-for-byte the same screen as before the slice — panel at
  `[1234,10] 196px`, nine rows, keyboard hints present, `#surveyPod{bottom:96px}`, strip never
  built (0 children after 30 frames), `(pointer:coarse)` false so no touch-target rule applies.
- **The touch hint** fires once, at first level start, with `matchMedia` reporting coarse.

### 2.10 (Slice 3) A run is a burn schedule, and that is the whole design

Everything the recorder is worth follows from refusing to store a path. A schedule replays by
being **flown again** through the game's own `rk4`, so it is self-verifying — a replay that
stops reproducing its run means the physics moved, which `test-replay.js` §3 demonstrates by
shifting μ 0.1% and measuring 3,451 km of divergence. It is also *small*: a full GEO Hohmann is
48 characters, because attitude is recorded only while thrusting and not at all under a lock
(the replay re-derives a lock exactly as `step()` does).

**Exact reproduction is not claimed and should not be.** The live game chops substeps by frame
timing and warp; a replay chops by `adaptDt` alone. Measured agreement: L5 GEO 2.6 km in
42,207 (0.0063%) and 0.03 m/s; L1 and L3 exact. The suite states a tolerance and measures
against it rather than asserting an equality it would spend the next five slices loosening.

### 2.11 (Slice 3) The only lossy step, and what actually bounds it

Attitude sampling at 0.4 s made a hand-flown burn 1,285 characters — too long to share and
absurd for a burn flown at a steady aim. Thinning drops any sample the interpolation already
predicts within ~0.5°, taking that case to **42 characters** with the fidelity check still
exact. The point worth keeping: *what bounds the loss is not the tolerance constant, it is that
§2 flies the thinned schedule and compares it to the run it came from.* A compression tuned
against its own tolerance would be marking its own homework.

### 2.12 (Slice 3) The ghost is your previous best, not the scripted pilot — deliberately

`PLAN-reach.md` §"Slice 3" specifies "the 3★ scripted pilot (already in `test-play.js`) as a
ghost beside it". Not done as written, and this is a substitution rather than a narrowing —
there is still a ghost, drawn from the same replay path.

The pilots are fourteen IIFEs closing over test-only helpers (`burn`, `coast`, `stepOnce`,
`el`). Extracting them means either shipping ~200 lines of test scaffolding inside
`orbit-academy.html`, or maintaining a second copy — and the kickoff itself warned that two
copies of a pilot will drift. Against that, a **personal-best ghost** costs one save field
(`SAVE.data.runs{}`), reuses the replay path unchanged, and is the comparison a player actually
wants. It is also what makes `?run=` worth having: the plan's own goal for this slice was
"something a friend can beat and a teacher can collect", and a ghost of *somebody's real
flight* serves that where a scripted pilot does not. The 3★ number is already on the result
card, and the verdict line measures against it.

**If a future slice wants the scripted pilot after all**, the cheap route is now open and does
not touch the game: run a pilot in `test-play.js`, `RUNC.encode` the result, and paste the
string into the level config as a reference run. It would replay through the same integrator
and `test-replay.js` could assert it still earns 3★.

### 2.13 (Slice 3) `?run=` is the authorization rule's hardest case

A deep link that carries a *performance* is the first one that could plausibly be argued into
granting something. It grants nothing: no star, no unlock, no `done{}` entry — pinned by
§5, which reads the whole save after following such a link. Two smaller decisions fell out:
a mangled run is **dropped rather than fatal** (the mission still opens — failing the whole URL
because the ghost was corrupt would punish the wrong person), and a run naming a level that
does not exist is dropped entirely so no later mission inherits it.

### 2.14 (Slice 3) Three bugs the browser found that no headless suite could

- **The clipboard promise never settles.** In Chrome on localhost, `navigator.clipboard
  .writeText` returns a promise that neither resolves nor rejects while a permission prompt is
  pending. The first implementation only handled rejection, so the button sat unchanged and the
  player was told nothing at all. Now: race a 1.2 s timer → `execCommand` → a selectable toast
  carrying the URL. *A fallback that only handles rejection does not handle the API.*
- **Framing on the largest radius makes short missions invisible.** Falcon 1 is 45 s of ascent,
  a 350 km arc against a 6,371 km globe: it rendered as a thickening of the planet's outline.
  Framing on the path's bounds *plus the ground beneath it* turns it into a launch profile and
  costs an orbit nothing. The first mission most players finish is the one this ruined.
- **A malformed CSS comment silently drops the next rule.** A stray comment-close killed
  `.wnav{position:sticky}`; the symptom was a lab nav that was not pinned, with nothing saying
  why. Now guarded in `test-mobile.js` §8 — and note the *first* guard written for it (balanced
  comment markers) did **not** catch it, because the prose was stranded between two closed
  comments. What works is exact rather than heuristic: stripped of comments this stylesheet
  contains not one English fragment like `" the "`. A selector-length heuristic was tried first
  and false-positived immediately on the file's legitimate 200-character selector groups.

### 2.15 (Slice 3) One frame loop

`RPL` first animated on an rAF of its own. That is fine in a browser and fatal in the stub
harnesses, which hold a single rAF callback — the replay's callback silently *replaced*
`frame()` and `test-tutorial.js` died with "main loop stopped". Driving it from the existing
loop (`RPL.tick(now)` beside `UI.updateHud`) is both the fix and the better design: the game
has one loop and everything periodic already hangs off it.

### 2.16 What was verified in a real browser (Slice 3, 2 Aug 2026)

Same iframe harness as §2.9 (Chrome is still stuck fullscreen), served on `:8731`.

- **L2 Falcon 1 at 1100 px:** flown live through `step()` to a 3★ win on 910 m/s; result card
  shows the ascent profile with the limb curving along the bottom, `BURN 1 · 00:00:00 ·
  910 m/s · at 180 km · pro lock`, and `One burn. 40 m/s inside the ★★★ target.`
- **L5 GEO at 1100 px:** 3,853 m/s, 3★ — matching the README's benchmark to the metre — drawn
  as a clean 180° transfer arc. Debrief: `BURN 2 · 05:22:00 · 1,452 m/s · 3m 35s after
  apoapsis, 35,842 km`. Wire form **48 characters**.
- **The ghost:** a second flight of L2 loaded the first as `YOUR PREVIOUS BEST`, both tracks
  drawn, verdict comparing the two in m/s.
- **The copy fallback:** with the clipboard promise hanging, the 1.2 s timer fired and a
  selectable 77-character toast appeared carrying the URL.
- **Result card at 390 px:** 628 px tall in a 730 px viewport, canvas 320 px, both buttons
  ≥ 44×44, debrief on one line.
- **The 🔗 LINK buttons** in the Well and Horizon labs, at 1100 px and 390 px, each copying the
  lesson actually open (1-based), 44 px tall on the phone, and pinned to the card's bottom edge
  so they need no scrolling.

### 2.17 (Slice 5) The kickoff was right, and its ordering advice was the important part

Unlike slices 2 and 3, this kickoff's central claim held up: *meaning really did ride on
amber-vs-cyan and green-vs-red.* Measured rather than asserted — simulating tritanopia puts
`--cyan` and `--good` **ΔE 6.0** apart in CIE Lab, which is a collision, and deuteranopia
puts `--amber` and `--gold` at 7.8. The kickoff's instruction to do "never colour alone"
*before* any palette work was also right, and is the reason the palette is a preference: a
player who never opens `◐ DISPLAY` still reads every state, because every state carries a
glyph. Doing it the other way round would have produced a game that needs a setting.

The one thing worth flagging: **the kickoff asked for a check it could not have known was
impossible in this environment.** See §2.22.

### 2.18 (Slice 5) The palette had to become a JS module, because the canvas is half the game

The tokens live in `:root` and the drawing code held its own copies — 94 literal hexes and
`rgba()`s across `render`, the three labs, the replay panel and The Wanderer. A variant that
swapped only the stylesheet would have left every trajectory, marker, apsis label and body
sprite on the old colours, which the kickoff warned about and which is exactly what a
CSS-only implementation produces.

Resolved with one source both sides read: `PAL.SETS` holds the palettes, `PAL.apply()` writes
`--cyan` **and** `--cyanRGB` onto the root element, and `PC.cyan` / `PC.a('cyan',.32)` is what
canvas code uses. The `--xRGB` triple is what made this cheap: the stylesheet carries 34
tinted rules at **20 different alphas**, and emitting the triple keeps every one exactly as
designed instead of rounding them into three or four buckets. The 126 call sites were
converted by script, not by hand, and `test-access.js` §1b greps the shipped file in both
directions — no stray token in the code, no stray `rgba(95,208,255` in the CSS.

Two things fell out. The sprite table (`SH`) is the documented exception: a hull highlight is
decoration, and it is a `const` object literal evaluated once, so a getter there would freeze
at definition time anyway. And `PC` uses getters rather than a snapshot, which means a palette
change is visible on the very next frame without a single redraw call anywhere.

### 2.19 (Slice 5) The colours were chosen by running the test, not by eye

The first hand-picked colour-blind palette was worse than it looked. Writing the CVD
simulation (Viénot/Brettel/Mollon) and the CIE76 metric *first*, then searching a small
candidate space against it, produced `good → violet #9d7bff` and `bad → magenta #f857a6` —
which is not where intuition goes, because "good is green" is very hard to let go of. Moving
both **off the green–red axis entirely** takes the worst critical pair from ΔE 6.0 to 14.3.

The assertion that makes the rest mean something is `test-access.js` §1's requirement that
**`std` FAILS** the separation check. Without it, a future slice could quietly make `cb` a
rename of `std` and every other palette assertion would still pass. That mutation was run
(M3) and produces three failures.

**A WCAG failure recorded rather than fixed:** `std --faint` on `std --bg` is **2.94:1**,
below the 4.5 floor, and it carries the keyboard hints, the title credit, unearned stars and
every era label. The dark theme is a committed design and the kickoff was explicit that the
default must not move, so this is stated as a fact in the suite (§1 asserts it *is* below the
floor) and `hc` raises it to 9.5:1. If Charlie would rather the default moved, that is a
one-token change and the suite will tell him what it costs.

### 2.20 (Slice 5) `aria-live` had to be throttled twice, and the second throttle is the point

The kickoff's warning was correct and understated: `updateHud` runs at 8 Hz and now feeds two
consumers, so a region wired to it would push ~500 utterances a minute at a screen reader,
which does not read faster — it queues, falls minutes behind the ship, and is strictly worse
than silence.

Time-throttling alone is not enough, though, and this is the part worth keeping: a craft
coasting in a circular orbit has nothing to say, and a region that recites unchanged numbers
every 4 s is an alarm rather than an instrument. So `announceHud` also requires ALT, AP or PE
to have moved ≥5%. Events that *cannot* be inferred from silence — mission start, an
objective met, Δv going low — jump the queue, are announced on the **edge**, and are deduped
against the last line. `refreshObjectives` runs every physics substep, so the edge is the
only safe place to hook it.

The suite runs 200 HUD updates in one instant and requires ≤2 utterances, then opens the time
gate and requires it to speak, then opens the gate again on an unmoved ship and requires
silence. Mutating `ANNOUNCE_MS` to 0 fails it.

### 2.21 (Slice 5) String extraction: most of this game's prose was already extracted

The honest finding is that the campaign's own habits had done most of the work. Level
briefings are in `LEVELS`, act prose in `JOURNEY.ACTS`, tooltips in `EXPLAIN`, scientist
cards in `JRNL.DATA`, lab lessons in three `LESSONS` arrays — all data, all findable. What was
*not* anywhere findable was the **chrome**: ~55 strings the interface speaks, written inline
at the point of use and reachable only by grep. `STR` is those.

`STR.f()` matters more than the table. `'Time warp limited to '+warp+'×'` welds the word order
into the source; `'Time warp limited to {warp}× while burning'` does not. Every interpolated
string is a template for that reason and not for tidiness.

**The line drawn, deliberately:** a mission's own coaching ("Transfer window opening — Mars
lead 44°") stays in that mission's config. Hoisting it into a shared table would scatter one
level's voice across two files for no gain, since `STRINGS.missions` already leads a
translator straight to it. §5 therefore scans the chrome — everything outside the `LEVELS`
literal — and requires nothing user-facing to be left written at the point of use. It also
requires no dead `STR` entry, since a dead entry is a string somebody translates for nothing.
This is **not** a translation project and does not claim to be: there is no locale switch and
no plural machinery. It is the point at which one becomes possible.

### 2.22 (Slice 5) What a real browser found, and what it could not be asked to do

The kickoff insisted the browser check be "genuinely a check" — keyboard-only, title screen
to result card and out. **It earned its place: three defects that no headless suite could
have caught.**

- **Tabbing off a modal walked into the HUD behind it.** Six presses of `TAB` on the result
  card reached `briefBtn`, `rotL`, `proBtn`, `thrustBtn`, `retBtn` — controls under a
  translucent overlay, invisible and useless. Fixed with `inert` on the HUD layers, which
  removes them from the tab order, the accessibility tree and hit-testing at once. A stub DOM
  has no notion of what is drawn on top of what, so no focus-order assertion would have seen
  it. Worth knowing: **`read_page`'s interactive filter does not honour `inert`** and still
  lists them; the authoritative check is that `rotL.focus()` is *refused* by the browser,
  which is what `TAB` does.
- **The mission grid focused the way out.** `FOCUS.levelScreen` named `backTitleBtn`, so
  reaching mission 1 meant shift-tabbing backwards past three lab doors. The grid is the
  screen; focus now goes to the first mission you may fly. The Journey is deliberately *not*
  treated this way — it has a primary action and its first timeline button is a stop you
  already flew.
- **`.bigbtn` was 39 px on a phone, and had been since slice 2.** It is the primary action on
  nearly every screen — LAUNCH, NEXT MISSION, RESUME, NEXT STOP, DONE. Slice 2 measured the
  bottom bar, and there is no `.bigbtn` on the bottom bar. `.optbtn`'s shortest row measured
  37 px. Both now named in the coarse-pointer block; §3 asserts every class of primary
  control is named there.

**Confirmed working with real OS-level keys:** `TAB` and `SHIFT+TAB` move focus and the ring
is plainly legible against both an amber button and the starfield; the briefing's order is
🔗 LINK → MISSIONS → LAUNCH; `ENTER` on LAUNCH starts the mission and focus moves to the
canvas; `k` and `f` and three presses of `.` reach the ship (Kepler on with
`aria-pressed="true"`, camera cycled, warp 25×); the live region announced
`MISSION 01 · FREEDOM 7 · NASA · 1961 — First Leap. Climb above 187 km…` and then
`Objective met — Climb above 187 km — Freedom 7's apogee`; Mission 1 flown to **★★★ on
851 m/s** against a 1,150 target; the result card focused NEXT MISSION. Every icon-only button
carries a real name in the live accessibility tree ("Rotate left", "Cycle camera focus",
"Kepler equal-areas sketch", "Mute sound", …). The `cb` palette reached the **canvas** — the
replay track and legend swatch both moved to `#63d3ff` — which is the trap §2.18 exists for.
Reduced motion: `body.reduceMotion` set, 0 particles against 30, the survey pulse computing to
`animation:none`. Cue glyphs render for real: `✓ ⚠ ✕` on the three toasts, `◻`/`◼` on
objectives, `· ⚠ LOW` on the Δv gauge. At **390×730** the display card is 628 px, fits without
overflowing, and every control measures ≥44 px after the fix.

**The harness limit, stated plainly, because it bounds the above.** This Chrome sits behind a
fullscreen window, so the automated tab reports `document.hidden === true`. Two consequences,
both new since §2.9 and worse than it:

1. **rAF is frozen outright** — 0 frames in 2.2 s, so the sim does not advance at all. §2.9's
   "the eval does not force a paint" is the mild version of this. The flight was driven by
   calling `frame(t)` with a synthetic clock, which is the technique §2.9 already prescribes.
2. **OS-level keys only land immediately after a click that raises the window**, and not
   reliably even then. So the sustained THRUST hold was driven by dispatched
   `keydown`/`keyup` — the automation sends press+release atomically, and a burn needs frames
   in between. *The input path is still the real one* (the same window listener, the same
   `inControl()` gate, the same `press()` write); only the clock and the hold duration were
   supplied. Every discrete key in the run was a genuine OS keypress.

Whoever does the next browser check should expect this and not spend an hour on it: **drive
`frame(t)` by hand, click once to raise the window before any keyboard sequence, and put the
click and the keys in one `browser_batch` so nothing intervenes.**

### 2.23 (Visibility) A collapse is a class, because display already has an owner

The R13 collapse could not be a `style.display` write: §2.5's hard-won rule is that
`UI.layoutHud()` is the ONLY writer of the telemetry elements' display, and a second writer —
even a well-meaning one — is how that bug family comes back. So `CLPS` toggles a class
(`clps`), one CSS rule hides everything but the `.pkeep` children and the button, and the
suite asserts the collapse leaves `#telemetry.style.display` byte-identical. The `.pkeep`
convention is also what makes "a collapsed player is never blind" checkable: every registered
panel must carry one in the shipped markup (asserted), the Wanderer's card keeps its live goal
line, and the collapsed mission panel gets a live `OBJECTIVES n/m` chip derived from
`G.objDone` — the same array the panel itself reads, not a second bookkeeping path.

### 2.24 (Visibility) The Wanderer measures its furniture instead of assuming a window

R14's fix is one function: `WAND.clearSpan()` reads the lesson card's and readout panel's
real rects each render and both views centre/fit inside the clear span between them. Three
guards keep it honest: a rect only counts as furniture if it actually sits against its own
edge and is narrower than half the window (at phone widths both panels go full-width and the
map correctly falls back to the whole window — the slice-2 layout is not furniture); a
degenerate rect (headless stubs have no layout) lands in the same fallback, so every existing
suite sees the old geometry unchanged; and a span under `max(220px, 25%)` gives up rather
than render an unreadably small map. The suite sweeps a full synodic period in both
standpoints and requires every Sun/Earth/Mars label anchor inside the span — a fit that only
worked at a lucky phase fails it. Because the span is measured, R13 composes for free: the
suite pins that collapsing the card widens the very next frame's span.

### 2.25 (Visibility) The collapse found a focus-walk hole before a player did

`UI.focusScreen()` skips candidates with `display:'none'`, but a panel collapsed by class is
hidden without an inline display — so opening a lab with its lesson card collapsed would have
walked focus onto an invisible NEXT button, the exact §2.22 bug shape again. The walk now also
skips anything inside a `.clps` panel, and each lab's candidate list ends on its bar's EXIT
button, which is not collapsible. Pinned in the suite. The general rule stands repeating:
**every way of hiding a thing must be visible to every walker that skips hidden things.**

### 2.26 (Visibility) What this slice owes and does not claim

Three mutations were run against the new suite (map re-centred on the window; collapse
without persistence; chip without its threshold) — all three fail it. **No browser check has
happened yet** — the Chrome extension was not connected from this session — and slices 3 and 5
both proved the browser finds what stubs cannot, so that is debt R16, not a footnote. Ground
rule 3 (each slice writes the next slice's kickoff) is also deliberately unmet: this was an
off-plan debt slice, slices 4/6/7 all lack kickoffs, and which comes next is Charlie's call —
recorded here rather than silently skipped.

---

## 3. Contracts now load-bearing — do not break these

| Contract | Pinned by |
|---|---|
| A deep link opens the thing it names for any player, and never raises `unlocked` or writes stars | `test-routing.js` §2 |
| `?epilogue` shows the Epilogue without setting `epilogueSeen`; play still sets it | `test-routing.js` §5 |
| Unknown/garbage params fall back to the title screen (`ROUTE.deep===false`) | `test-routing.js` §6 |
| The hash form works, and a real query wins over the hash | `test-routing.js` §7 |
| `chrome=min` never disables saving | `test-routing.js` §8 |
| Lab lesson numbers are **1-based in the URL, 0-based inside**, and clamp when out of range | `test-routing.js` §4 |
| Fresh save → START FLYING → The Fall; any progress → START TRAINING → the Journey | `test-routing.js` §9, `test-journey.js`, `test-finale.js` |
| Every word of act prose stays in the DOM; only the act holding the next stop renders open | `test-routing.js` §10 |
| `ROUTE.params()` is inert without `location`/`URLSearchParams`, so headless harnesses boot | every other suite |
| **`UI.layoutHud()` is the only writer of `#telemetry`/`#telStrip` display** — a media query cannot own it, because `showHud` writes inline | `test-mobile.js` §1 |
| `NARROW_W` (760) equals the CSS `max-width` breakpoint, and `narrowView()` is `<=` | `test-mobile.js` §1 |
| At phone width, **every row a level defines in `hud()` is on the strip, with the desktop table's own text** — swept over all 10 levels that define one | `test-mobile.js` §2, §3 |
| The strip is written from `updateHud`'s own `rows` array — one writer, no second update path | `test-mobile.js` §2, §3 |
| Strip labels carry the same `data-explain` keys as the table's | `test-mobile.js` §5 |
| Two-finger twist clears the lock, moves `S.att`, and banks `S.flags.rot`, exactly as A/D do; a straight pinch does none of it | `test-mobile.js` §6 |
| Two fingers cancel the pan the first finger armed | `test-mobile.js` §6 |
| Off a phone the strip is never built and nothing changed | `test-mobile.js` §7 |
| Nothing in the narrow CSS block sets `display:none` on a readout (only `.kbtn small`) | `test-mobile.js` §8 |
| The 44 px rule is keyed off `(pointer:coarse)` as well as width, so a mouse never sees it | `test-mobile.js` §8 |
| `jnyTimeline` emits one top-level element per act, so `children[act-1]` is the act `?journey=N` scrolls to | `test-mobile.js` §9 |
| `UI.fitHud()` is inert where there is no layout to measure | `test-mobile.js` §1 |
| **A recorded schedule, re-flown from `setup()` alone, reproduces the run** — within a stated tolerance, over locked, manual and fine-throttle burns | `test-replay.js` §2 |
| The replay is **flown, not played back**: move μ and it diverges | `test-replay.js` §3 |
| Attitude is recorded only while thrusting, and not at all under a lock | `test-replay.js` §1, §2 |
| `RUNC.decode` returns null on anything it does not fully understand (19 hostile inputs) | `test-replay.js` §1 |
| An encoded run is byte-identical after `encodeURIComponent` | `test-replay.js` §1 |
| **`?run=` grants no star, no unlock, no completion** — it installs a ghost and nothing else | `test-replay.js` §5 |
| A mangled run is dropped; the mission it names still opens | `test-replay.js` §5 |
| A new best stores its *schedule* beside its number; a dearer run replaces neither | `test-replay.js` §4 |
| The ghost is read **before** the new best overwrites it | `test-replay.js` §4 |
| An engine-less level shows no replay panel at all | `test-replay.js` §4 |
| Every 🔗 LINK hands out a URL `ROUTE` actually understands, with the lab lesson 1-based | `test-replay.js` §6 |
| The lab nav stays reachable at phone width (`.wnav{position:sticky}`) | `test-mobile.js` §8 |
| The stylesheet's comments are balanced and no prose escapes into the rules | `test-mobile.js` §8 |
| **Every colour-only state rule in the stylesheet is claimed by a `SIGNALS` entry naming its non-colour cue** — 66 selectors today, and a new one fails the suite | `test-access.js` §2 |
| No `SIGNALS` entry points at a selector the stylesheet no longer has, and every cue is really emitted | `test-access.js` §2 |
| **`std` FAILS the CVD separation check; `cb` and `hc` pass it** — the assertion that stops a variant becoming a rename | `test-access.js` §1 |
| Every meaning-bearing token clears 4.5:1 against its own background, in all three palettes | `test-access.js` §1 |
| `std --faint` is *below* 4.5:1 — recorded deliberately, not fixed; `hc` is the remedy | `test-access.js` §1 |
| The `:root` literals and `PAL.SETS.std` agree token for token, and each `--xRGB` is the triple of its own hex | `test-access.js` §1 |
| **No drawing code and no CSS rule keeps its own copy of a meaning-bearing token** — the canvas follows a palette switch | `test-access.js` §1b |
| An unknown saved palette falls back to `std` rather than breaking every colour | `test-access.js` §1b |
| `press()` is the one writer of both the `.on` class and `aria-pressed` | `test-access.js` §2 |
| Every button has an accessible name — text that survives having its glyphs stripped, or an `aria-label` | `test-access.js` §3 |
| The strip's `▾ ALL` chip is a `<button>` carrying `aria-expanded`/`aria-controls` | `test-access.js` §3 |
| **The flight keys claim `SPACE`/arrows only when `G.mode==='run'` and focus is not in a control** | `test-access.js` §3 |
| A focused hold-button can be held with `SPACE`/`ENTER`, and `blur` releases it | `test-access.js` §3 |
| Opening a screen moves focus into it, skipping hidden candidates; the grid focuses the first flyable mission; leaving hands focus back to the canvas | `test-access.js` §3 |
| **A screen makes every HUD layer behind it `inert`** — and un-inerts *before* focusing the canvas | `test-access.js` §3 |
| `N` walks the apsides and then clears; `[ ] ; '` move both Δv axes; `SHIFT` trims by 1 m/s | `test-access.js` §3 |
| The 44 px floor names every class of primary control, `.bigbtn` included | `test-access.js` §3 |
| **200 HUD updates in one instant produce ≤2 utterances**, and an unmoved ship stays silent with the gate open | `test-access.js` §4 |
| Events (mission start, objective met, Δv low) are announced on the edge and deduped | `test-access.js` §4 |
| `STR` has no dead entries, interpolation is by `{name}` template, and no chrome string is left inline at a user-facing sink | `test-access.js` §5 |
| `STRINGS` names every home of user-facing text, and each one really holds prose | `test-access.js` §5 |
| `lang` is set on `documentElement` — and there is still no `<html>` element to have written it on | `test-access.js` §6 |
| Reduced motion answers from the OS, is overridable both ways, and reaches the particles, the starfield parallax, the two pulses and the replay | `test-access.js` §6 |
| **Every `requestAnimationFrame` in the file re-arms the same one loop** (§2.15, now pinned) | `test-access.js` §6 |
| `◐ DISPLAY` is reachable from the title and the pause screen, is in `showScreen`'s list, and returns whence it came | `test-access.js` §7 |
| **A collapse never writes a panel's `display`** — it is a class, and `UI.layoutHud()` stays the one writer of `#telemetry`'s | `test-visibility.js` §1 |
| Every panel in `CLPS.PANELS` ships a `.pkeep` child, so no collapse can blank a panel; the collapsed mission panel's objective count tracks `G.objDone` | `test-visibility.js` §1 |
| Collapse state lives in `SAVE.data.ui` and survives a reload; an old save boots fully expanded | `test-visibility.js` §1 |
| **The Wanderer centres and fits the clear span its panels leave**, swept over a full synodic period in both standpoints; with no measurable furniture it falls back to the exact old window-centred geometry | `test-visibility.js` §2, `test-wanderer.js` §5 |
| `WAND.clearSpan()` widens on the very next render when a panel collapses — R13 and R14 compose | `test-visibility.js` §2 |
| SHIFT+F and double-click zero the pan without touching the focus; the RECENTER chip appears only past its threshold and `updateHud` is its one writer | `test-visibility.js` §3 |
| The bottom bar names the current camera focus persistently (`#focusVal === focusName()`), not only in a transient toast | `test-visibility.js` §3 |
| The lab focus walk skips candidates inside a `.clps` panel and ends on the bar's EXIT | `test-visibility.js` §1, `UI.focusScreen` |

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| R0 | ~~L17's survey affordances never seen in a real browser~~ (campaign debt D5) — **cleared 1 Aug 2026**: served the repo over `http://localhost` and confirmed `#surveyPod`, the telescope beam, the SIGHT/TUG/RESIDUAL rows and EXPOSE PLATE all render correctly, as does the Energy Well Lab. | — | ✅ done |
| R1 | ~~No deep link is discoverable from inside the game~~ — **cleared 2 Aug 2026.** 🔗 LINK on the briefing and in all three labs' lesson navs (copying the lesson you are actually on, 1-based as the grammar says), 🔗 LINK TO THIS RUN on the result screen. One `SHARE` module, one pattern. Pinned by `test-replay.js` §6, which also follows each generated URL back through `ROUTE` — copying a link that goes nowhere would be worse than having no button. | — | ✅ done |
| R2 | ~~Deep links verified at desktop width only~~ — **cleared 2 Aug 2026.** `?lab=horizon&lesson=4&chrome=min` was run in a real 390 px iframe (the actual embed case, not a simulation of it): routes correctly, the doors out are suppressed, all 7 telemetry rows render, `hExit` is 55×44, and saving is untouched (`holeMax` persisted). Pinned by `test-mobile.js` §10. | — | ✅ done |
| R3 | ~~`?journey=3` never seen to scroll~~ — **cleared 2 Aug 2026: CONFIRMED, not replaced.** At 390×730 the Journey card genuinely scrolls (`scrollHeight` 2895 vs `clientHeight` 626) and `?journey=3` left Act III's header 1 px below its top. `scrollIntoView()` stays. The assumption underneath it — that `jnyTimeline.children[act-1]` *is* the act — is now pinned by `test-mobile.js` §9, since the timeline is built by `innerHTML` and a wrapper element would silently break the indexing. | — | ✅ done |
| R4 | **The plan's own description of the Slice 2 bug is wrong** (§2.5). `PLAN-reach.md` §"Slice 2" and `REVIEW-competitive-2026.md` §G1 both still say the telemetry panel is hidden under 760 px; it never was. `PLAN-reach.md` is the fixed-vision document and was deliberately not edited. If G1 is ever cited again — in a retrospective, a pitch, or slice 5's accessibility work — cite §2.5 instead. | `PLAN-reach.md`, `REVIEW-competitive-2026.md` §G1 | whoever cites it |
| R5 | **The bottom bar takes ~190 px of a 730 px phone viewport** (three wrapped rows, 15 controls). Everything is reachable and ≥44 px, but a quarter of the screen is chrome. The honest fix is fewer controls on glass — the warp pod's `⌖ ◔ ⏸ 🔊 ? ↺ ☰` cluster is seven buttons of which two or three matter in flight — which is a design decision, not a layout one, and was out of this slice's remit. | `#bottomBar` | a later slice |
| R6 | **Canvas-drawn text does not know about the wrapped bars.** The Horizon lab's sim-note and the Wanderer's star-strip caption are drawn at fixed canvas offsets and sit partly behind the bar / lesson card at 390 px. **Narrowed by the Visibility slice (3 Aug 2026):** the Wanderer's captions and both its views now clear the lesson card and readout panel horizontally (`clearSpan()`), but their fixed *y* offsets still ignore `--barH`, and the Horizon lab is untouched. | `HOLE.frame`, `WAND.frame` | a later slice |
| R7 | ~~**A shared run is never seen while you fly against it — only afterwards.**~~ **CLEARED 4 Aug 2026** by Payoff P3 (branch `well-rival`): the rival's position at the current mission clock renders on the flight canvas (hollow ○ + name chip) from `RPL`'s time-indexed track, for a `?run=` challenge or your own previous best (now loaded at `startLevel`). Render-only, proven by bit-identity in `test-replay.js` §7; see `PLAN-STATUS-payoff.md` §2.6. | — | ✅ done (pending merge) |
| R8 | ~~**A run link is opaque about what it will do before you click it.**~~ **CLEARED 4 Aug 2026** by Payoff P3: the briefing shows `⚑ A SHARED RUN IS LOADED…` when `G.challenge` names the briefed level, plus a one-time hint at the first rival flight. Pinned by `test-replay.js` §7. | — | ✅ done (pending merge) |
| R9 | **The default theme has one token below the WCAG floor.** `--faint` is 2.94:1 on `--bg` and carries the keyboard hints, the title credit, unearned stars and every era label. Deliberately not changed — the dark theme is a committed design and slice 5's remit said the default must not move — and `hc` raises it to 9.5:1. But a school that mandates AA on the default theme cannot use `std`, and that is a *product* decision rather than a code one. Raising `--faint` to about `#6b7f9e` would clear it; `test-access.js` §1 asserts the current value *is* below the floor, so whoever changes it will be told. | `:root --faint` | Charlie |
| R10 | **Canvas text is still outside the accessibility story entirely.** Every readout that lives in the DOM is now reachable, named and (for the three that matter) spoken. But the labels drawn *on* the canvas — `Ap 400 km`, `Pe`, `CA`, `ENTRY`, the Well's energy tags, the Wanderer's sky strip — exist only as pixels. A screen-reader user gets the telemetry table and the mission panel, and none of the annotation on the trajectory itself. The honest fix is a `.srOnly` text mirror of the markers, regenerated with the prediction. Adjacent to debt R6 (canvas text not knowing about the wrapped bars) — both are "the canvas is a second UI with none of the first one's affordances". **Scope grew with Payoff P3 (4 Aug 2026):** the live-rival chip and the well-replay scene are more canvas-only text — but the rival ships with a named home (`G.rival`) written for exactly this mirror to read. | `render()`, `predict()` | a later slice (P4) |
| R11 | **No screen reader has actually been run against this.** The live region, the labels and the `aria-pressed` states are all verified structurally — in a stub DOM, and in Chrome's accessibility tree — which is what makes them assertable, but it is not the same as hearing VoiceOver read a mission. The throttle in particular is tuned against arithmetic (≤2 utterances per 200 updates) rather than against a listener's judgement of whether 4 s is the right gap. Someone should spend twenty minutes with VoiceOver on `?mission=5&go=1` before this is called done. | `#telLive`, `UI.announce` | a later slice |
| R12 | ~~**`main` is not pushed**~~ — **cleared 3 Aug 2026.** Slices 3 and 5 were both fast-forwarded onto `main` on Charlie's instruction and `main` was pushed; `origin/main` is `ed9c5f9` and matches local. | — | ✅ done |
| R13 | ~~**No HUD panel can be minimized at desktop widths** — reported by Charlie 3 Aug 2026 ("I can't minimize menus"). Slice 2 gave phone widths the `#telStrip` + `▾ ALL` disclosure, but above 760 px every panel is a fixed overlay with no collapse affordance: `#missionPanel`, `#telemetry`, `#nodePod`, and the three labs' lesson cards (`#wLesson`/`#hLesson`/`#nLesson`, 352 px wide, up to `calc(100vh−150px)` tall — the single biggest occluder) and side panels (`#wEnergy`/`#hSide`/`#nSide`). The artifact iframe (~900–1200 px) is *desktop* to the media query, so the embed case gets the worst of both. Sketch: a `−`/`▸` control in each panel header collapsing to a slim titled chip, state in `SAVE.data.ui`, keyboard toggle, collapsed lesson card still showing the goal line (`#nGoal` et al.) so the player isn't flying blind. Constraints that bind: `UI.layoutHud()` stays the only writer of panel display (`test-mobile.js` §1), collapse controls need accessible names + `aria-expanded` (`test-access.js` §3), and `data-explain` targets must survive (`test-mobile.js` §5). Kin to R5 (fewer controls on glass) — R5 shrinks the chrome, R13 lets the player dismiss it.~~ **CLEARED 3 Aug 2026** by the Visibility slice (branch `visibility`, `dev/test-visibility.js`; see §2.23–§2.26). | `#missionPanel`, `#telemetry`, `#wLesson`/`#hLesson`/`#nLesson`, `UI.layoutHud` | ✅ done (pending merge + R16) |
| R14 | ~~**The Wanderer's overhead map centers on the full window, not on the visible span** — reported by Charlie 3 Aug 2026 ("the mars section doesn't keep the planet centered"). `WAND.drawMap` fixes `cx=W/2` and fits the orbits to `W*0.90`, but `#nLesson` covers the left ~364 px and `#nSide` the right ~274 px, so on any window narrower than ~1450 px part of Mars's orbit — and Mars itself for much of its year — sits behind the lesson card. In the artifact iframe this is the *common* case, and it defeats the beat's whole payoff: you cannot watch the epicycle dissolve if the planet is under a panel. Fix: measure the clear span between the panels (the `fitHud` pattern from slice 2 already measures DOM furniture into CSS vars — extend it sideways) and center/fit to that: `cx=(leftEdge+rightEdge)/2`, fit width `(rightEdge−leftEdge)*0.94`; same margins for the sky strip so the λ track clears the cards. Composes with R13: collapsing a panel widens the span, so re-fit on toggle. Sibling of R6 (canvas captions behind DOM furniture) — same disease, R6 is the text symptom, R14 the scene itself; whoever fixes one should fix both.~~ **CLEARED 3 Aug 2026** by the Visibility slice (branch `visibility`, `dev/test-visibility.js`; see §2.23–§2.26). | `WAND.drawMap`, `WAND.drawSky` | ✅ done (pending merge + R16) |
| R15 | ~~**An accidental canvas drag strands the camera, and the only way back is cycling `F` through the whole focus list.** Drag-pan writes `G.cam.panX/panY`; nothing displays that a pan is in effect, wheel zoom scales about the (invisible, offset) focus point, and pan only resets on level start or focus cycle. Placing a maneuver node invites exactly this mis-drag (pointerdown that misses the prediction line by >14 px becomes a pan). Contributes to the "planet not centered" experience in missions — Mission 12 starts Sun-focused at zoom 3.1e-6, where a 50 px stray pan is half an AU. Sketch: `Shift+F` / double-click = zero pan + recenter on current focus; a small `⌖ recenter` chip whenever `|panX|+|panY|` exceeds ~40 px; persistent focus-name label in the bottom bar (today it lives only in a transient toast). Touch targets and names per `test-access.js` §3.~~ **CLEARED 3 Aug 2026** by the Visibility slice (branch `visibility`, `dev/test-visibility.js`; see §2.23–§2.26). | `w2s`, canvas `pointermove`, `focusBtn` | ✅ done (pending merge + R16) |
| R16 | **The Visibility slice has not been verified in a real browser.** The stubs cannot judge where the collapse chips land, whether a collapsed card really reads as a titled chip, or how the span-fitted Wanderer looks as a collapse re-fits it — and the browser checks on slices 3 and 5 each caught 2–3 real defects no suite saw. Serve `python3 -m http.server 8731`, walk: collapse/expand all nine panels (desktop + 390 px iframe), The Wanderer at ~1100 px with the card open and collapsed, a mission drag-pan → RECENTER chip → SHIFT+F / double-click, and keyboard focus into a lab whose lesson card is pre-collapsed. §5's harness notes apply verbatim. | the whole slice | next session with the Chrome extension |

---

## 5. Notes for whoever picks this up cold

- Read `REVIEW-competitive-2026.md` first — it is where every item in the plan comes from, with
  the evidence (file:line and observed-in-browser) for each gap.
- To see the game in a real browser: `cd ~/Games && python3 -m http.server 8731`, then open
  `http://localhost:8731/orbit-academy.html`. **`file://` is not enough** — the Chrome automation
  extension refuses `file://` URLs, and Slice 1's routing needs a real query string anyway.
- **To see it at a phone width when the window will not resize** (a fullscreen Chrome ignores
  the resize call): load a same-origin page and build an iframe at the size you want. It is a
  real narrow viewport — real `innerWidth`, real media queries, real layout — and it is the
  embed case besides. The trap: the extension's JS eval does not force a paint, so the iframe's
  `requestAnimationFrame` may never have ticked and every readout will measure empty. Take a
  screenshot first, or drive the loop by hand before measuring. See §2.9.
- **Set the iframe's border to `none`**, or `innerWidth` comes back 388 and you will spend a
  minute wondering why. And note that `const` declarations are **not** window properties, so
  `frame.contentWindow.PAL` is `undefined` — reach into the frame with
  `frame.contentWindow.eval('…')` instead.
- **Expect the automated tab to be `document.hidden`.** rAF is then frozen outright (0 frames),
  and OS-level keys only land right after a click that raises the window. Drive `frame(t)` with
  a synthetic clock, and put the raising click and the key sequence in **one** `browser_batch`
  so nothing intervenes. See §2.22 — this cost an hour to work out and is the single most
  useful thing to know before starting a browser check here.
