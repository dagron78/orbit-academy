# KICKOFF — Show In The Well + The Live Rival (Payoff slice P3)

**Read first:** `README.md`, `PLAN-payoff.md` §P3, `PLAN-STATUS-reach.md` §2.10–2.16 (the
flight recorder's design decisions — this slice builds on every one of them) and §2.15 in
particular (ONE frame loop; it has already killed a suite once). If anything here
contradicts the code, **flag it in your status entry — do not silently work around it.**
Precedents: Reach §2.5 and Payoff §2.1 were both kickoffs whose premises the code disproved.

## Baseline

```
cd ~/Games   # verify git log --oneline -1 is at/after the P2 merge
for t in dev/test-*.js; do node $t | tail -1; done    # count them; all green before you start
python3 -m http.server 8731
```

Branch from `main`. Done = all suites green (extended: `test-well.js`, `test-replay.js`) +
status entry appended + `KICKOFF-glass-diet.md` written for P4.

## The promises being paid

- Reach slice 4 (B2, never started): *"any mission result replays in the Energy Well Lab."*
- Debt R7: *"a shared run is never seen while you fly against it — only afterwards. That is
  the half of racing that makes it a race."*

Both are the same mechanism — replaying a stored trajectory into a live view — which is why
they are one slice.

## What ships

1. **SEE IT IN THE WELL** on the result card (engine missions only — an engine-less level
   has no energy story to tell and already shows no replay panel). It opens the Energy Well
   Lab in a replay mode: the recorded run's schedule is re-flown (`flyRecording` — never a
   stored path) and rendered as the lab's marble, its MOVING/HEIGHT/TOTAL meter driven by
   the energies computed from the replayed state. A Hohmann transfer should read as two
   visible kicks up the funnel wall with a long coast between. Provide the way BACK to the
   result card (the lab's exit must return whence it came — `WAND.close()`'s `from`
   pattern is the precedent).
2. **The live rival.** During a mission with a ghost loaded (`?run=` challenge, or your own
   previous best), the rival's position at the current mission clock renders on the flight
   canvas: a hollow marker + short name chip, drawn from `RPL`'s time-indexed track. Ahead
   of you it reads as the target; behind you as the lead you hold. Nothing renders when no
   ghost exists, and nothing about the ghost's physics changes — this is a render pass.
3. **Discoverability per ground rule 2:** the result card button IS the affordance for (1);
   for (2), the existing ghost-loaded note on the briefing (debt R8 asks for it — close R8
   here if cheap) plus a first-use hint the first time a rival marker appears.

## The tests

- `test-well.js` (extend): re-fly a known schedule (the GEO Hohmann from `test-replay.js`
  §2 is the obvious one) through the well-replay path and assert the energy trace matches
  the energies computed independently from the replayed states — re-derived, not sampled
  from the drawing. Assert the two burls in TOTAL happen at the schedule's two burn times.
  Assert an engine-less level offers no button.
- `test-replay.js` (extend): the rival marker's position at mission time t equals the
  replay integration at t (same tolerance discipline as §2.10 — state it, don't tighten it
  into flakiness); no ghost → no marker; the marker never writes game state.
- Run at least two mutations (energy trace fed from the wrong source; marker drawn from the
  player's own track) and record both failing.

## Watch out for

- **One frame loop** (Reach §2.15/§2.16 and the §3 contract). The well replay drives off
  the existing rAF exactly as `RPL.tick` does. A second `requestAnimationFrame` fails
  `test-access.js` §6 — by design.
- **The stub DOMs hold a single rAF callback** — that is WHY the one-loop rule is testable.
  Extend `test-well.js` with its existing harness, not a new one.
- **`dev/core.js` is an extract** — if you touch `LEVELS` or the physics, run
  `extract-core.py` before trusting `test-play.js` (Payoff §2.4; it has already cost ten
  minutes once).
- **The canvas marker is more canvas-only text** — R10's `.srOnly` mirror is P4's job, but
  don't make it worse: give the marker's data a named home P4 can mirror from.
- **The Well lab's panels collapse** (Visibility R13). The replay view must stay legible
  with the lesson card collapsed — the meter panel (`#wEnergy`) is the one that matters.
- **Energy convention:** the lab and the missions may not share a zero point — check how
  `WELL` computes its meter before assuming ε plugs in directly. State whatever convention
  you adopt in the status entry and pin it in the test.

## Done means

All suites green (counted) · mutations recorded · status entry appended (decisions,
contracts, debts — close R7, and R8 if taken) · `KICKOFF-glass-diet.md` written ·
publish-gap line updated · nothing merged without Charlie's word.
