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
| 3 · The Flight Recorder | **DELIVERED, awaiting review** — branch `flight-recorder`, **not merged**, off `main` @ `2b21ba3` (2 Aug 2026). 16 suites green (`test-replay.js` is new), verified in Chrome at 1100 px and 390 px. Debt R1 cleared; R7 and R8 opened. Artifacts **not** republished. |
| 4 · Show In The Well | not started |
| 5 · Open Doors | not started |
| 6 · The Workshop | not started |
| 7 · New Physics | not started |

**Current head:** branch `flight-recorder`, off `main` @ `2b21ba3`, **16 suites green**
(`ls dev/test-*.js` = 16, counted not quoted, 2 Aug 2026). `main` is `2b21ba3` with 15 and is
pushed; `origin/main` matches it. The programme's starting baseline was `45b1408` with 13.

**Hosted artifacts now trail `main` by two slices** — the deep links, the cold open and the
whole phone layout are all local-only until someone republishes. That is Charlie's call; the
procedure (and the two cross-links to swap) is in `README.md`. Worth noting for whoever does
it: the mobile work is the part of this programme a hosted copy most needs, since an artifact
URL is the form a phone actually receives the game in.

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
| R6 | **Canvas-drawn text does not know about the wrapped bars.** The Horizon lab's sim-note and the Wanderer's star-strip caption are drawn at fixed canvas offsets and sit partly behind the bar / lesson card at 390 px. Pre-existing and unchanged by this slice — the DOM furniture is now measured, the canvas text is not. | `HOLE.frame`, `WAND.frame` | a later slice |
| R7 | **A shared run is never seen while you fly against it — only afterwards.** `?run=` loads the ghost and the result screen draws it, but during the flight there is nothing on the canvas showing where your rival was at this moment. That is the half of "racing" that makes it a race. `flyRecording` already produces a time-indexed track, so the piece that is missing is a render pass, not a mechanism. Slice 4 ("Show In The Well") is adjacent — both are about replaying a stored trajectory into a live view. | `render()`, `RPL.track` | Slice 4 or later |
| R8 | **A run link is opaque about what it will do before you click it.** `?mission=5&run=r1~5~…` gives no hint that following it loads somebody's flight, and the briefing it lands on does not say a ghost is loaded either. A one-line note on the briefing when `G.challenge` is set would close it. | `UI.openBriefing`, `ROUTE` | a later slice |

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
