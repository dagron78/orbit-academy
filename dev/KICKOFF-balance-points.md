# KICKOFF — The Balance Points (Payoff slice P1)

**Read first:** `README.md` (the harness, the knife-edge table, the publish procedure),
`PLAN-payoff.md` §P1 (the spec this kickoff serves), `PLAN-STATUS-reach.md` §2.23–2.26 (the
Visibility slice's panel/focus rules — your level renders inside them). If anything in this
kickoff contradicts what you find in the code, **flag it in your status entry — do not
silently work around it.** Slice 2 of Reach earned that rule: its kickoff's central bug
diagnosis was wrong, and the record of that wrongness is now the most-cited section of the
status doc.

## Baseline

```
cd ~/Games        # (or the synced copy — verify `git log --oneline -1` = d6df9d5 or later)
for t in dev/test-*.js; do node $t | tail -1; done   # 18 suites, ALL PASS, before you start
python3 -m http.server 8731                          # to see anything in a browser
```

Branch from `main`. The slice ends with: all existing suites green + `test-lagrange.js` green
+ your appended entry in `PLAN-STATUS-payoff.md` + the next slice's kickoff (P2 · The Wager).

## The promise you are paying

Act III's chapter prose: Euler and Lagrange found *"empty points in space where the pulls
balance — parking spots implied by pure theory, waiting two centuries for spacecraft to
occupy them."* Act VI's: *"telescopes park on the balance points."* Nothing in the game flies
one. This is the only place the campaign says a thing the player never does.

## What ships

1. **One story level** — working title *"The Parking Spot That Isn't There"* — JWST at
   Sun–Earth L2. Sun-central frame with Earth on its rail (the frame The Comet / The
   Invisible Planet already use; crib their `LEVELS` entries for zoom/warp/focus shapes).
   Three movements:
   - **Watch it fail.** Spawn parked at L2, engine untouched: the drift is visible within a
     few warped weeks. L2's instability is the first lesson and the sim teaches it unaided.
   - **Hold the box.** Restart (or an objective sequence) with a station-keeping Δv budget of
     the real order — JWST spends ~2–4 m/s **per year**; pick the mission span so the budget
     is honest and the FINE throttle matters. Objective: remain within a stated box around
     the derived L2 for the span.
   - **The wager.** A `predict` card asking what happens when the corrections stop, in the
     house style: one `ok` choice, plausible wrong answers, a reveal that teaches in a
     breath.
2. **A Journey beat** in Act VI, sequenced **before** the EHT beat (the timeline reads:
   park the telescope, then photograph the shadow). Beat kind `level`, standard row.
3. **Two Journal cards** — Euler and Lagrange, with attested quotes (verify them; the
   Journal's cards are all sourced) and unlock hooks tied to this level, in chronological
   position (1707, 1736 births — they land between Halley and the engineers).
4. **Brief + Field Guide.** The brief's history covers Euler (L1/L2/L3) and Lagrange
   (L4/L5), and why a cryogenic telescope that must never face the Sun wants L2. Add a Field
   Guide section (`#lagrange`) and regenerate: `python3 dev/build-field-guide.py`, then
   `node dev/test-explain.js`.

## The test — `test-lagrange.js`, re-derived per ground rule 1

Model it on `test-wanderer.js` (same stub harness family). It must:

- **Find L2 from the constants, not from the level.** Solve, numerically, for the point on
  the Sun–Earth line beyond Earth where solar gravity + Earth gravity = the centripetal
  demand of co-rotating at Earth's angular rate — bisection over the game's own `MU_S`,
  `MU_E`, `AU`. Never hard-code 1.5 M km. Assert the level's spawn is within tolerance of
  the derived point.
- **Assert the instability is real.** Integrate a ship parked at derived-L2 with the game's
  own `rk4`, no thrust: displacement grows, and the e-folding time lands in the tens-of-days
  order — derive it from the divergence you measure, and assert the ORDER, not a quoted
  number.
- **Fly both pilots.** A scripted station-keeping pilot (small corrections at intervals,
  FINE-scale) holds the objective box for the mission span inside the budget; the do-nothing
  pilot exits the box. Both through the real integrator, test-play style.
- **Pin the story wiring.** The beat resolves in `JOURNEY` (right act, before EHT), the
  journal cards unlock, the wager has exactly one `ok`.

Run at least two deliberate mutations (spawn moved 5% sunward; budget an order too generous)
and record that both fail, in your status entry.

## Watch out for

- **The Moon.** Decide explicitly: Moon rail present in this level (honest ~gentle
  perturbation of the hold) or absent (cleaner first lesson). Either is defensible; the
  level's sim-note states the choice either way. The suite must match the choice.
- **Frame subtlety.** L2 is a co-rotating-frame concept and the game renders inertial
  Sun-central. The level therefore holds a box around a MOVING point (derived-L2 tracks
  Earth's rail). The objective test should measure distance to the moving point — that is
  also exactly what makes the station-keeping honest.
- **Warp.** The drift timescale is weeks and the corrections are cm/s: the level needs a
  high `warpMax` AND usable FINE control at 1×. Check the warp-clamps-near-burn behavior
  feels right at this scale before tuning stars.
- **The knife-edge table:** nothing in it may move. This level adds constants; it changes
  none.
- **Visibility rules (Reach §2.23–2.26):** your mission panel content must survive collapse
  (`.pkeep` conventions), and any new prose lands in the level config where `STRINGS.missions`
  already points.
- **Stars.** `stars:[a,b]` thresholds come from flying it, not guessing — the README records
  how the other levels' were tuned.

## Done means

18+1 suites green · mutations recorded · status entry appended (decisions, contracts, debts)
· `KICKOFF-wager.md` written for P2 · publish gap stated in the entry · nothing merged
without Charlie's word.
