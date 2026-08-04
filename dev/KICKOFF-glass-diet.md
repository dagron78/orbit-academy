# KICKOFF — The Glass Diet (Payoff slice P4)

**Read first:** `README.md`, `PLAN-payoff.md` §P4, `PLAN-STATUS-reach.md` §4 (debts R5, R6,
R9, R10, R11 — this slice exists to pay them; read each debt's own text, it is the real
spec) and §2.22/§2.25 (the focus/inert discipline your new sheet must join), and
`PLAN-STATUS-payoff.md` §2.5–§2.7 (P3 added canvas text and a named home this slice
mirrors). If anything here contradicts the code, **flag it in your status entry — do not
silently work around it.** Precedents: Reach §2.5 and Payoff §2.1 were both kickoffs whose
premises the code disproved.

## Baseline

```
cd ~/Games   # verify git log --oneline -1 is at/after the P3 merge
for t in dev/test-*.js; do node $t | tail -1; done    # count them; all green before you start
python3 -m http.server 8731
```

Branch from `main`. Done = all suites green (extended: `test-mobile.js`, `test-access.js`) +
status entry appended + `KICKOFF-workshop.md` written for P5.

## The debts being paid

- **R5** — the bottom bar is ~190 px of a 730 px phone viewport. The honest fix is fewer
  controls on glass: the warp pod's `⌖ ◔ ⏸ 🔊 ? ↺ ☰` cluster is seven buttons of which two
  or three matter in flight.
- **R6** — canvas text does not know about the wrapped bars: the Horizon lab's sim-note and
  the Wanderer's strip caption draw at fixed y offsets that ignore `--barH`. (Visibility
  already fixed their *horizontal* clearance — only y remains.)
- **R9** — **a decision, not a fix**: default-theme `--faint` is 2.94:1, below the WCAG
  floor. Present Charlie the two options with measured costs (keep-and-document vs bump to
  ~`#6b7f9e`) and implement the choice. The slice must not decide on its own.
- **R10** — canvas annotations (Ap/Pe/CA/ENTRY, the Well's energy tags, the Wanderer's sky
  labels — and since P3, the live-rival marker and the well-replay scene) exist only as
  pixels. Ship a `.srOnly` mirror regenerated with the prediction.
- **R11** — no human has heard the live region. Twenty minutes of VoiceOver on
  `?mission=5&go=1`, findings recorded, the 4 s announce gap retuned by ear if it reads wrong.

## What ships

1. **The overflow sheet (R5).** On coarse pointers only, the warp pod keeps warp −/×/+ and
   folds `⌖ ◔ ⏸ 🔊 ? ↺ ☰` into one `···` control opening a sheet. Desktop is untouched — the
   committed design does not move. The sheet is a screen-like layer: it joins `UI.setInert`'s
   discipline and the focus-walk rules, carries `aria-expanded` on its trigger, and every
   folded control stays reachable and ≥44 px.
2. **Canvas y-offsets read `--barH` (R6).** The Horizon sim-note and Wanderer strip caption
   position off `UI.fitHud()`'s measurements, not constants — the same disease Hands cured
   for DOM furniture, closed for the canvas.
3. **The `.srOnly` trajectory mirror (R10).** One region, regenerated when the prediction
   regenerates, naming every marker class the renderer draws. The live rival already has its
   named home — `G.rival` (tag, x, y, t, done), written by the render pass exactly so this
   slice could mirror from it without touching the canvas code. Mirror the well-replay's
   scene state from `WELL.rep`/`WELL.S` the same way.
4. **The VoiceOver session (R11)** and **the R9 decision**, both recorded in the status entry
   with what was heard and what was chosen.

## The tests

- `test-mobile.js` (extend): the overflow sheet exists only under a coarse pointer; nothing
  is folded on desktop at any width; every folded control is still reachable and ≥44 px; the
  trigger carries `aria-expanded`/`aria-controls`.
- `test-access.js` (extend): the `.srOnly` mirror names every marker class the renderer can
  draw (Ap/Pe/CA/ENTRY/rival at minimum), empties when the prediction empties, and mirrors
  the rival from `G.rival` rather than a second computation; the sheet joins the inert/focus
  assertions of §3; whichever `--faint` truth Charlie picks is asserted (the suite already
  pins the current one — R9's choice will flip exactly one assertion).
- Run at least two mutations (a folded control that becomes unreachable; a mirror that goes
  stale when the prediction refreshes) and record both failing.

## Watch out for

- **The sheet is the new tab-behind-the-modal trap.** §2.22/§2.25 of the Reach status doc
  are the rules; `test-access.js` §3 is the pin. Open sheet ⇒ everything behind it inert;
  closed sheet ⇒ focus hands back where it came from.
- **`UI.layoutHud()` stays the only writer of `#telemetry`/`#telStrip` display**
  (`test-mobile.js` §1). The sheet must not add a second writer, and collapse state
  (`CLPS`) must not be confused with folded state — they are different questions.
- **Every new colour-only state class needs a `SIGNALS` entry** or `test-access.js` §2
  fails — by design.
- **One frame loop** (Reach §2.15, pinned by `test-access.js` §6). The mirror regenerates
  with the prediction refresh cadence, not on an rAF of its own.
- **`dev/core.js` is an extract** — run `extract-core.py` after any `LEVELS` edit before
  trusting `test-play.js` (Payoff §2.4).
- **A suite that greps the source must strip comments first** (Reach gotcha) — the mirror
  assertions will be grep-shaped; use the `codeOnly` view `test-access.js` already keeps.

## Done means

All suites green (counted) · mutations recorded · status entry appended (decisions,
contracts, debts — close R5, R6, R10, R11; record R9's decision, whichever way it goes) ·
`KICKOFF-workshop.md` written · publish-gap line updated · nothing merged without Charlie's
word.
