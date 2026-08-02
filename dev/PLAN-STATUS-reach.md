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
| 3 · The Flight Recorder | not started |
| 4 · Show In The Well | not started |
| 5 · Open Doors | not started |
| 6 · The Workshop | not started |
| 7 · New Physics | not started |

**Current head:** `main` @ `a2745c2`, tree clean, **15 suites green** (`ls dev/test-*.js` = 15,
counted not quoted, verified on merged `main`, 2 Aug 2026). The programme's starting baseline
was `45b1408` with 13.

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

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| R0 | ~~L17's survey affordances never seen in a real browser~~ (campaign debt D5) — **cleared 1 Aug 2026**: served the repo over `http://localhost` and confirmed `#surveyPod`, the telescope beam, the SIGHT/TUG/RESIDUAL rows and EXPOSE PLATE all render correctly, as does the Energy Well Lab. | — | ✅ done |
| R1 | **No deep link is discoverable from inside the game.** The grammar exists and works, but nothing in the UI tells a teacher it exists — there is no "copy a link to this" affordance anywhere. Against the standing discoverability rule this slice is half-shipped: the feature has no in-context teaching because its audience is not the player. Slice 3 lands a share-URL affordance on the result screen; **fold a "🔗 LINK TO THIS" control into the labs and the briefing at the same time**, so one pattern covers both. | `ROUTE`, result screen | Slice 3 |
| R2 | ~~Deep links verified at desktop width only~~ — **cleared 2 Aug 2026.** `?lab=horizon&lesson=4&chrome=min` was run in a real 390 px iframe (the actual embed case, not a simulation of it): routes correctly, the doors out are suppressed, all 7 telemetry rows render, `hExit` is 55×44, and saving is untouched (`holeMax` persisted). Pinned by `test-mobile.js` §10. | — | ✅ done |
| R3 | ~~`?journey=3` never seen to scroll~~ — **cleared 2 Aug 2026: CONFIRMED, not replaced.** At 390×730 the Journey card genuinely scrolls (`scrollHeight` 2895 vs `clientHeight` 626) and `?journey=3` left Act III's header 1 px below its top. `scrollIntoView()` stays. The assumption underneath it — that `jnyTimeline.children[act-1]` *is* the act — is now pinned by `test-mobile.js` §9, since the timeline is built by `innerHTML` and a wrapper element would silently break the indexing. | — | ✅ done |
| R4 | **The plan's own description of the Slice 2 bug is wrong** (§2.5). `PLAN-reach.md` §"Slice 2" and `REVIEW-competitive-2026.md` §G1 both still say the telemetry panel is hidden under 760 px; it never was. `PLAN-reach.md` is the fixed-vision document and was deliberately not edited. If G1 is ever cited again — in a retrospective, a pitch, or slice 5's accessibility work — cite §2.5 instead. | `PLAN-reach.md`, `REVIEW-competitive-2026.md` §G1 | whoever cites it |
| R5 | **The bottom bar takes ~190 px of a 730 px phone viewport** (three wrapped rows, 15 controls). Everything is reachable and ≥44 px, but a quarter of the screen is chrome. The honest fix is fewer controls on glass — the warp pod's `⌖ ◔ ⏸ 🔊 ? ↺ ☰` cluster is seven buttons of which two or three matter in flight — which is a design decision, not a layout one, and was out of this slice's remit. | `#bottomBar` | a later slice |
| R6 | **Canvas-drawn text does not know about the wrapped bars.** The Horizon lab's sim-note and the Wanderer's star-strip caption are drawn at fixed canvas offsets and sit partly behind the bar / lesson card at 390 px. Pre-existing and unchanged by this slice — the DOM furniture is now measured, the canvas text is not. | `HOLE.frame`, `WAND.frame` | a later slice |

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
