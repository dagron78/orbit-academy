# PLAN STATUS — "Payoff"

Living companion to `PLAN-payoff.md` (fixed vision). **Every slice appends here**: what
shipped, the decisions the plan could not anticipate, the contracts now load-bearing (and the
test that pins each), and the open debts. Debt numbering continues from Reach's (R1–R16, in
`PLAN-STATUS-reach.md`) so a debt reference is unambiguous across programmes.

---

## 1. Where the programme stands

| Slice | State |
|---|---|
| P0 · The Publish Gate | **OPEN** — R16 browser check not yet run; artifacts trail `main` by five slices (Front Door, Hands, Flight Recorder, Open Doors, Visibility). |
| P1 · The Balance Points | **DELIVERED on branch `balance-points`** (3 Aug 2026) — but see §2.1: the plan's premise was WRONG, and the slice shrank to what was really missing. 19 suites green (new: `test-lagrange.js`), two mutations caught. Not merged. |
| P2 · The Wager | not started |
| P3 · Show In The Well + The Live Rival | not started (absorbs Reach slice 4 + debt R7) |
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

### 2.2 (P1) What the suite re-derives rather than trusts

All three in-line points are re-found by bisection on a force balance written in the test
from first principles (same Earth-centred-rail convention the integrator uses), and the
game's `LAG_L1/L2/L3` must match within 1 km; the Hill-sphere estimate cross-checks L1 to
15%. The level's "realistic insertion error" comment is asserted against `setup()` — the
1,800 km / 3 m/s in the code comment is the actual spawn. Mutations: a 0.1% drift in the
game's solver and a 10× fail-radius move both fail the suite.

---

## 3. Contracts now load-bearing — do not break these

(none yet — Reach's §3 table remains in force; new contracts append here)

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| — | Inherited open debts live in `PLAN-STATUS-reach.md` §4: R5, R6 (narrowed), R7, R8, R9 (decision), R10, R11, R16. P3/P4 clear most of them by design. | — | per plan |
