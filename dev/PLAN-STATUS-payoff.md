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

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| — | Inherited open debts live in `PLAN-STATUS-reach.md` §4: R5, R6 (narrowed), R7, R8, R9 (decision), R10, R11, R16. P3/P4 clear most of them by design. | — | per plan |
