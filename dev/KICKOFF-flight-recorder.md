# KICKOFF — Slice 3: "The Flight Recorder"

Self-contained handoff. You do not need to have seen slices 1 or 2. **Flag what is wrong in
this spec — do not silently work around it.** Slice 2 found its kickoff's central claim was
false (`PLAN-STATUS-reach.md` §2.5) and the slice was better for saying so; this document is
written by the same hand and deserves the same suspicion.

> **The prompt that starts this slice** (paste into a fresh session in `~/Games`):
>
> > Read `dev/KICKOFF-flight-recorder.md` and build Slice 3 of the Reach programme — record a
> > run as its burn schedule, replay it through the game's own integrator, race it against the
> > 3★ scripted pilot, debrief it from the player's own numbers, and put the schedule in a
> > shareable URL. Read `README.md`, `dev/PLAN-reach.md` and `dev/PLAN-STATUS-reach.md` first;
> > run the whole suite before you change anything so you know the baseline is green. Work on a
> > branch off `main`, ship `dev/test-replay.js` with it, and clear debt R1 while you are in
> > there — a 🔗 LINK TO THIS control on the result screen, the labs and the briefing, so deep
> > links are finally discoverable from inside the game. Verify a real replay in a real browser
> > (serve with `python3 -m http.server 8731` — `file://` is refused by the automation
> > extension, and Chrome here is stuck fullscreen so use a same-origin iframe for any narrow
> > viewport). Update the README and `PLAN-STATUS-reach.md`, and write
> > `dev/KICKOFF-open-doors.md` for the next slice. Don't merge, push, or republish artifacts
> > without asking me.

## Baseline

```bash
cd ~/Games && git log --oneline -3        # main @ fda14e7: the Hands merge + its record commit
cd dev && python3 extract-core.py
for t in test-*.js; do echo "== $t"; node $t; done   # every one must end ": ALL PASS" / "ALL PASS"
python3 build-field-guide.py && node test-explain.js
ls test-*.js | wc -l                      # 15 as of slice 2 — count them; never trust a prose count
```

Read first: `../README.md` (architecture, level schema, the ⚠️ tuned-constants table, and the
**Hands** section — the phone layout is new and you will be adding a control to that bar),
`PLAN-reach.md` §"Slice 3", `PLAN-STATUS-reach.md` (contracts + debts R1, R4–R6).

### Before you start

Slices 1 and 2 are both **merged and pushed**; `main` @ `fda14e7` is the whole programme to
date, 15 suites green, and `origin/main` matches. Branch off `main`.

**The hosted artifacts trail `main` by two slices** and republishing is Charlie's call, never
yours — but know that it is pending, because it changes what "done" means for this slice: a
shareable run URL that only exists on someone's laptop is not shared with anyone. If the share
feature lands and the artifacts are still stale, say so explicitly rather than reporting the
slice complete.

## What to build

Four things, in this order. Each is useful on its own; stop and ship if you run out of room.

1. **Record a run as its burn schedule.** Not a state dump — a list of
   `{t, dvPrograde, dvRadial, att}` (or whatever falls naturally out of how `step()` already
   accounts thrust), a few hundred bytes. `step()` already decrements the Δv budget per substep
   and `predict()` already keeps per-step `ts`/`vs`.
2. **Replay it through the game's own integrator** on the result screen. Because it replays
   rather than plays back, it is **self-verifying**: a replay that does not reproduce the run
   means the physics moved. Make the suite assert exactly that — re-fly a recorded schedule and
   require the final state to match within a stated tolerance.
3. **The 3★ ghost.** `test-play.js` already contains a scripted competent pilot for every
   mission. Run one beside the player's replay.
4. **A debrief computed from the player's own numbers**, and **the schedule encoded into a
   shareable URL** on the grammar slice 1 built (`ROUTE`, README §"Deep links").

## Constraints

- **No physics.** If you find yourself in `PHYSICS`, `SIM STEP`, `PREDICTION` or the tuned
  constants table, stop. A recorder that needs the integrator changed is a recorder that has
  stopped being a recorder.
- **A URL must not be able to grant anything.** Slice 1's rule — *a deep link authorizes the
  thing it names and nothing else* — meets its hardest case here: `?run=<blob>` carries a
  performance. It must never write stars, `unlocked`, or `done{}`. Watch what it *writes*, not
  just what it opens (`PLAN-STATUS-reach.md` §2.1).
- Assume hostile input on that blob. Garbage must fall back to the title screen, as every other
  unrecognized param already does (`test-routing.js` §6).
- **Debt R1 is yours.** Deep links are still undiscoverable from inside the game — nothing tells
  a teacher the grammar exists. This slice lands a share affordance on the result screen; fold a
  **🔗 LINK TO THIS** control into the labs and the briefing at the same time, so one pattern
  covers both. Half-shipping it again is how it stays a debt forever.

## Ship with

- `dev/test-replay.js` → `REPLAY: ALL PASS`. **Re-derive the claim, don't restate it**: a
  scripted flight, recorded, re-flown from the schedule alone, and required to land in the same
  place. A test that replays a recording of a replay proves nothing.
- All suites green (`ls dev/test-*.js` — 15 as of slice 2), `README.md` updated, and
  `PLAN-STATUS-reach.md` appended: decisions, new contracts, debts cleared and opened.
- **A real browser check.** Serve with `python3 -m http.server 8731` from `~/Games`; `file://`
  is refused by the automation extension. Watch a replay actually run.
- The next kickoff: `dev/KICKOFF-open-doors.md` (slice 5 — accessibility; **it is the gate for
  school adoption and the plan says it must not slip past slice 6**, so hand it off next even
  though slice 4 is numbered sooner). Write it from what you learn.

## Watch out for

- **`UI.updateHud()` at 8 Hz is the only writer of the telemetry values, and now feeds two
  consumers** — the desktop table and the phone strip, from one `rows` array. If the debrief
  wants a readout, add it to that array; do not invent a third path.
- **An inline `style.display` beats a media query.** This file writes a lot of them. Anything
  you add to the HUD that should behave differently on a phone belongs in `UI.layoutHud()`, not
  in the `@media` block — see README §Gotchas, and §2.5 of the status doc for the months-long
  bug that taught us.
- **The bottom bar wraps on a phone and is already ~190 px of a 730 px viewport (debt R5).**
  If you add a control there, measure what it costs at 390 px before you call it done. Anything
  positioned relative to a bar must read `--barH` (`UI.fitHud()`), never a literal.
- **The result screen has two NEXT behaviours already** — Journey runs route to
  `JOURNEY.nextUp()`, grid runs to `n+1` (`rsNextBtn.dataset.journey`). A replay control has to
  coexist with both.
- Toasts dedupe on identical text within 4 s (`UI.toast`).
- `test-play.js` is where the scripted pilots live, and it is the slowest suite. If you reuse a
  pilot as the ghost, extract it rather than copying it — two copies of a pilot will drift.
- To see the game at a phone width when the Chrome window will not resize (fullscreen ignores
  the resize call), load a same-origin page and build an iframe at 390 px. Real viewport, real
  media queries. **The eval does not force a paint**, so the iframe's `requestAnimationFrame`
  may not have ticked and every readout will measure empty — screenshot first. See
  `PLAN-STATUS-reach.md` §2.9.
