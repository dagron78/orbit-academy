# PLAN STATUS — "Reach"

Living companion to `PLAN-reach.md` (fixed vision). **Every slice appends here**: what shipped,
the decisions the plan could not anticipate, the contracts that are now load-bearing (and the
test that pins each), and the open debts.

---

## 1. Where the programme stands

| Slice | State |
|---|---|
| 1 · The Front Door | **DELIVERED & MERGED** — branch `front-door`, fast-forwarded to `main` @ `31afba3` on Charlie's instruction (2 Aug 2026). 14 suites green on merged `main`, tree clean. Artifacts **not** republished — hosted game + Field Guide are one slice behind `main`. |
| 2 · Hands | not started |
| 3 · The Flight Recorder | not started |
| 4 · Show In The Well | not started |
| 5 · Open Doors | not started |
| 6 · The Workshop | not started |
| 7 · New Physics | not started |

**Current head:** `main` @ `31afba3`, tree clean, **14 suites green** (`ls dev/test-*.js` = 14,
verified on merged `main`, 2 Aug 2026). The programme's starting baseline was `45b1408` with 13.

**Hosted artifacts trail `main` by one slice** — the deep links and the cold open are local-only
until someone republishes. That is Charlie's call; the procedure (and the two cross-links to
swap) is in `README.md`.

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

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| R0 | ~~L17's survey affordances never seen in a real browser~~ (campaign debt D5) — **cleared 1 Aug 2026**: served the repo over `http://localhost` and confirmed `#surveyPod`, the telescope beam, the SIGHT/TUG/RESIDUAL rows and EXPOSE PLATE all render correctly, as does the Energy Well Lab. | — | ✅ done |
| R1 | **No deep link is discoverable from inside the game.** The grammar exists and works, but nothing in the UI tells a teacher it exists — there is no "copy a link to this" affordance anywhere. Against the standing discoverability rule this slice is half-shipped: the feature has no in-context teaching because its audience is not the player. Slice 3 lands a share-URL affordance on the result screen; **fold a "🔗 LINK TO THIS" control into the labs and the briefing at the same time**, so one pattern covers both. | `ROUTE`, result screen | Slice 3 |
| R2 | **Deep links were verified at desktop width only.** `?mission=12`, `?journey`, `?lab=horizon&lesson=4&chrome=min` and the new title screen were all seen in Chrome at 1550 px. Embed mode's real use is a narrow iframe — check it at 390–430 px as part of Slice 2, which is resizing that furniture anyway. | `.chromeMin`, `@media (max-width:760px)` | Slice 2 |
| R3 | **`?journey=3` scrolls with `scrollIntoView` and was never seen to work** — the stub cannot exercise it and the desktop check had no scrollbar to move. Confirm or replace during Slice 2. | `ROUTE.apply` | Slice 2 |

---

## 5. Notes for whoever picks this up cold

- Read `REVIEW-competitive-2026.md` first — it is where every item in the plan comes from, with
  the evidence (file:line and observed-in-browser) for each gap.
- To see the game in a real browser: `cd ~/Games && python3 -m http.server 8731`, then open
  `http://localhost:8731/orbit-academy.html`. **`file://` is not enough** — the Chrome automation
  extension refuses `file://` URLs, and Slice 1's routing needs a real query string anyway.
