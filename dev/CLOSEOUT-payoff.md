# CLOSEOUT — the "Payoff" programme

Written 5 Aug 2026 by the session that built P6 (branch `atmosphere`, off `main` @
`8f376a0`). With P6 the plan's six slices are done: the campaign, both upgrade
programmes (Reach, Payoff), and two field-report slices (Visibility, First Words) have
all shipped. Per `KICKOFF-atmosphere.md`, the honest next document is not a kickoff —
it is this checklist and this retrospective. **If a third programme ever exists, its
plan should be argued from a fresh product review the way `PLAN-payoff.md` was, not
sketched here.**

---

## 1. The final publish gate (P0, run once more after the P6 merge)

In order, nothing skipped:

1. **Merge** `atmosphere` → `main` on Charlie's word (this branch does not merge
   itself). Re-run the whole suite on merged `main`: `cd dev && python3
   extract-core.py && for t in test-*.js; do node $t | tail -1; done` — **count 22**
   (`ls dev/test-*.js | wc -l`), never quote.
2. **The browser walk** — R16 + R18 + R20 in one sitting, since none has ever been
   run: the Visibility panels (R16), the Workshop form (R18), and P6's countdown /
   corridor / aerobrake passes / spiral / DART endgame (R20, itemised in
   `PLAN-STATUS-payoff.md` §4). Serve `python3 -m http.server 8731`;
   `PLAN-STATUS-reach.md` §5's harness traps apply verbatim. Fix what it finds as
   patch commits.
3. **Republish** the game artifact and the Field Guide per README's procedure — the
   guide grew `#atmosphere` and `#aerobraking` this slice, so publish the guide
   first if its URL ever changes, swap the two cross-links, and verify both
   directions by fetching the hosted copies (game: a `drag:` level config, the
   `#atmosphere` DOCS link; guide: `#aerobraking` and the backlink).
4. **Record the publish** in `PLAN-STATUS-payoff.md` with timestamps. Done means:
   a stranger clicking the claude.ai link gets `main`, including the launchpad.

## 2. What deliberately remains open, and whose it is

| Debt | What it is | Owner |
|---|---|---|
| R11 | Twenty minutes of VoiceOver on `?mission=5&go=1` — the announce throttle is tuned by arithmetic, never yet by ears. | Charlie + a Mac |
| R16 · R18 · R20 | The browser walk (Visibility, the Workshop, all of P6). Three slices of UI have shipped suite-verified but never eyeball-verified. | next session with the Chrome extension |
| R17 | L12 has no SEE IT IN THE WELL (the meter's surface-anchored floor). Parked; worth doing only if a player asks where the button went. | a later slice, or never |
| — | The Mac pull-back: `main` on testdrive is ahead of the MacBook's `~/Games` and of `origin`. On the Mac: `cd ~/Games && git pull testdrive:orbit-academy/from-macbook main && git push`. | Charlie |

Two non-debts, recorded so nobody reopens them: "ballistic coefficient" and "terminal
velocity" appear in the model, the README and the suite but on no player path, so the
First Words rule owes them nothing; and the five P6 missions have no Journal cards by
design — the 18-mind cast is the campaign's, and P6's minds (Tsiolkovsky, Oberth) are
already in it. Sternfeld lives in L19's prose.

## 3. Retrospective — what the programme learned that a next one should inherit

- **The insurance-first rule is the programme's best invention.** P5's independent
  judge, P6's byte-identity table: in both cases the proof harness was built before
  the feature and ended up being what made every later claim checkable — and in P6 it
  is also what proved an emergency recovery exact (§2.21's process incident: never
  revert a mutation with `git checkout` on an uncommitted tree; commit first).
- **A mutation that survives is a missing assertion.** P6's second mutation (the
  stiffness guard) passed the suite on first run; chasing that produced the
  convergence check — and the real knowledge of what the guard is actually for
  (steep entries, not aerobraking passes). Run the mutation, then believe it.
- **Kickoffs keep being wrong in useful ways.** Five of nine slices now corrected
  their own spec's central claim (Reach §2.5/§2.12, Payoff §2.1, §2.9, and P6's
  discovery that the warned-about warp×drag trap lives at Earth entries, not Mars
  passes). The instruction "flag what is wrong in this spec" has earned permanent
  residence in any future kickoff.
- **Derive, never quote — including your own counts.** The wager coverage rule, the
  terms rule, the finale's 33-stop walk, the bi-elliptic's 11.94: every one is
  computed from the shipped configs, which is why P6 could add five missions and
  three beats without a hand-edit cascade.
- **The publish gap discipline worked.** Every slice stated its gap; the gap was
  closed twice on Charlie's word; it stands reopened by exactly one slice today,
  with the checklist above waiting.

## 4. The programme, in one table

| Slice | The promise paid | The number that proves it |
|---|---|---|
| P1 Balance Points | the Lagrange story already flown — the real gap was the guide/Explain/instability proof | L1 error e-folds in ~1.4 days, measured twice |
| P2 The Wager | every real mission commits the player first | 16 → 21 wagers, coverage derived |
| P3 Well + Rival | a run you can SEE, a race you can watch | replay energy exact to integrator precision; rival bit-identical |
| P4 Glass Diet | a phone you can hold, a canvas a screen reader can hear | 7 controls → ··· ; `--faint` 2.94:1 → 4.95:1 |
| P5 The Workshop | authoring that cannot publish a lie | a 95-character mission carrying its own proof |
| FW First Words | no term before its definition | both paths derived, 21 suites |
| P6 The Atmosphere | the newcomer's question answered honestly | 9,753 = 7,788 + 1,255 + 188; 22 levels bit-identical |
