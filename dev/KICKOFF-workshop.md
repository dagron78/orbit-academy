# KICKOFF — Slice 6: "The Workshop" (the mission designer)

> ## Payoff P5 addendum (4 Aug 2026 — read this first, it overrides the stale lines below)
>
> This kickoff was written during Reach; the slice now runs as **Payoff P5**
> (`PLAN-payoff.md` §P5 — same spec in substance). What has moved since:
>
> - **Baseline:** `main` is `85a5398` with **19 suites green** (not ed9c5f9/17). The Reach
>   programme is closed; Payoff P1–P3 are merged. Count the suites, as ever.
> - **Status doc:** append your entry to **`PLAN-STATUS-payoff.md`** (number sections
>   "2.x (P5)"; the merger may renumber), not the Reach one. Reach's §3 contracts and §4
>   debts all still bind.
> - **Read also:** `PLAN-STATUS-payoff.md` §2.1–§2.8 — especially §2.4 (`core.js` is an
>   extract; run `extract-core.py` before trusting `test-play.js`) and §2.5–§2.6 (P3 added
>   a well-replay mode and a live-rival render pass; `G.rival` and `WELL.rep` exist now,
>   and `startLevel` loads a previous-best ghost — your designed levels flow through that
>   same path, so decide what `?run=` + `?level=` compose to and pin it).
> - **Payoff §P5's two additions to the spec:** (1) a designed level's custom `hud()` rows
>   must flow through the phone strip/table path `test-mobile.js` §2 pins — assert it for a
>   designed level too; (2) any new panel joins the Visibility machinery: `CLPS.PANELS`
>   membership + `.pkeep` child if it overlays the canvas, and `UI.layoutHud()` stays the
>   only writer of `#telemetry`'s display.
> - **The save exception, stated precisely:** `?level=` writes nothing to the save
>   **beyond its own sandbox scores** — a designed level may record its own best/done under
>   its own key, and that key must not collide with real levels' `'l'+n` keys (pick the
>   sandbox `n` range accordingly and pin the non-collision).
> - **Suite count:** 19 + your `test-designer.js` = 20.
> - **Next kickoff:** slice 4 is DONE (P3). Write **`KICKOFF-atmosphere.md`** for P6 from
>   `PLAN-payoff.md` §P6's scope plus whatever you learn about the schema's edges. A solid
>   draft is enough — P6's runner will revise.
> - **The browser check:** if you are running headless (no Chrome extension), do everything
>   else, and record the browser walk as OWED in your status entry the way P3's did —
>   do not fake it and do not block on it.
> - **Run at least two deliberate mutations** (e.g. a decoder validation removed; a
>   designed level allowed to write `unlocked`) and record both failing — Payoff ground
>   rule, same as every slice.
> - As ever: **nothing merged, nothing pushed, without Charlie's word.**

Self-contained handoff. You do not need to have seen slices 1–5. **Flag what is wrong in this
spec — do not silently work around it.** Three of the five slices run so far have found their
own kickoff's central claim to be false, or its prescription to be the wrong shape
(`PLAN-STATUS-reach.md` §2.5, §2.12, and the ordering note in §2.17). This one was written by
the hand that wrote those, so treat its confidence accordingly.

> **The prompt that starts this slice** (paste into a fresh session in `~/Games`):
>
> > Read `dev/KICKOFF-workshop.md` and build Slice 6 of the Reach programme — the mission
> > designer. Read `README.md`, `dev/PLAN-reach.md` and `dev/PLAN-STATUS-reach.md` first; run
> > the whole suite before you change anything so you know the baseline is green. Work on a
> > branch off `main`, ship `dev/test-designer.js` with it, and check the real thing in a real
> > browser — author a level, share its URL, and fly it back. Serve with
> > `python3 -m http.server 8731`; `file://` is refused by the automation extension, and
> > Chrome here is stuck fullscreen so use a same-origin iframe for any narrow viewport.
> > Update the README and `PLAN-STATUS-reach.md`, and write the next kickoff. Don't merge,
> > push, or republish artifacts without asking me.

## Baseline

**`main` is where you start.** Slices 1, 2, 3 and 5 are all merged and pushed; `main` is
`ed9c5f9` with **17 suites green** and `origin/main` matches it. Branch off `main`.

```bash
cd ~/Games && git checkout main && git log --oneline -3   # expect ed9c5f9 at the tip
git status --short                       # expect clean
cd dev && python3 extract-core.py
for t in test-*.js; do echo "== $t"; node $t; done   # every one must end ": ALL PASS" / "ALL PASS"
python3 build-field-guide.py && node test-explain.js
ls test-*.js | wc -l                     # 17 as of slice 5 — count them; never trust a prose count
```

Read first: `../README.md` (**Level config schema** — that schema is the whole subject of this
slice — plus **Deep links, embed mode & the cold open**, **Accessibility**, and
**⚠ Tuned constants**), `PLAN-reach.md` §"Slice 6", and `PLAN-STATUS-reach.md` §2.1 / §2.13
(the authorization rule, which `?level=` will hit harder than anything before it).

**You are building on top of the accessibility pass, and that is a constraint, not a note.**
`main` has `dev/test-access.js`, so every screen in this game now carries obligations: focus
moves into it when it opens, the HUD behind it goes `inert`, its controls are ≥44 px at a phone
width, and **any state you style with colour alone must be registered in `SIGNALS` or the suite
fails.** An editor is nothing but validation states, so this will catch you — see the last bullet
under Constraints.

## What to build

`PLAN-reach.md` §"Slice 6": a guarded editor over the existing `LEVELS` schema, plus
`?level=<encoded>` sharing. Teachers get KerbalEdu's authoring; students get Juno's share loop.
**It must refuse to publish a level no pilot can complete.**

That last sentence is the slice. Everything else is a form.

### Why the refusal is the whole design

Every level in this game is validated by being *flyable* — that is not a testing convention,
it is why the campaign's physics is trustworthy. `test-play.js` flies a scripted pilot through
all fourteen missions and re-derives each claim. An authoring tool that lets someone publish
`Δv budget 10 m/s, reach GEO` breaks that property in the worst possible way: silently, for
somebody else, in a URL a teacher has already emailed to thirty students.

So the editor needs a **solver in the loop** — something that attempts the level and reports
whether and at what cost it can be done — and the publish button stays dead until it succeeds.
You have more machinery for this than you might expect:

- `predict()` already integrates the trajectory and returns per-step `ts`/`vs` states.
- `flyRecording()` (slice 3, `FLIGHT RECORDER`) re-flies a **burn schedule** through the game's
  own `rk4` from `setup()` alone, with no DOM at all. That is a headless level-runner that
  already exists.
- `RUNC.encode`/`decode` is a compact wire format for a schedule, already hostile-input
  hardened (19 cases in `test-replay.js` §1).
- `NODE` solves "what does this burn buy me" for a single impulsive manoeuvre.

The cheapest honest solver is probably: for the level's own objective shape, search a small
space of Hohmann-ish schedules with `flyRecording`, and report the best. **It does not need to
find the optimum** — it needs to prove a lower bound exists. Say so in the UI: "a reference
pilot completed this on 3,910 m/s" is a true and useful statement; "this level is possible" on
its own is a claim you cannot support.

`PLAN-STATUS-reach.md` §2.12 left you a note that is now directly relevant: the cheap route to
a reference run is to encode one and paste it into the config. A published level carrying its
own proof-of-completion run is a *much* stronger artifact than one carrying a flag that says
someone once clicked Verify — and it makes the shared level self-verifying in exactly the way
§2.10 made a shared run self-verifying.

## Constraints

- **No physics.** If you are in `PHYSICS`, `SIM STEP`, `PREDICTION` or the tuned constants,
  stop. The editor authors *config*; it does not get to change how config is flown.
- **The tuned constants are not editable.** L10/L11/L12's start states are knife-edge
  (README's table). If the editor exposes a numeric field that can reach them, it will be used
  to produce levels that look fine and are not. Author *new* levels; do not offer to edit the
  campaign's.
- **`?level=` grants nothing.** §2.1 and §2.13 established the rule twice: a deep link
  authorizes the thing it names and writes nothing. A shared level must not raise `unlocked`,
  must not write stars, and must not appear in the campaign's progress. It is the hardest case
  yet, because unlike `?run=` a level is *content* and will be tempting to persist.
- **Nothing may cost the zero-friction property**: one file, no build, no accounts, no server.
  A shared level lives in a URL, like everything else here.
- Prose is clamped, never cut (§2.4).
- **A new screen inherits slice 5's obligations** (README §Accessibility). Concretely: focus
  moves into it on open and back out on close; the HUD behind it goes `inert` (that is
  automatic if you route through `UI.showScreen` and add your screen to `UI.SCREENS`); controls
  are ≥44 px at a phone width; and **any new state class you style with colour alone must be
  registered in `SIGNALS` or `test-access.js` §2 will fail.** That last one will catch you —
  an editor has validation states, and "the invalid field is red" is exactly the pattern the
  register exists to stop. Give it a glyph and a word.

## Ship with

- `dev/test-designer.js` → `DESIGNER: ALL PASS`. The assertion that matters is not "the form
  round-trips" — it is that **a level the solver rejects cannot be published, and a level it
  accepts really is flyable**. Prove the second by flying the published level through
  `flyRecording` in the suite and checking the objectives complete. Fuzz `?level=` the way
  `test-replay.js` §1 fuzzed `?run=`: garbage in must give you the title screen, not a
  half-built level.
- All suites green (`ls dev/test-*.js` — 17 as of slice 5, plus yours = 18), `README.md`
  updated, and `PLAN-STATUS-reach.md` appended: decisions, new contracts, debts cleared and
  opened.
- **A real browser check that is genuinely a check.** Author a level, copy its URL, open that
  URL in a fresh tab, and fly the level to completion. Then try to publish a level that cannot
  be flown, and confirm you are stopped.
- The next kickoff, written from what you learn. Slice 4 ("Show In The Well") and slice 7
  ("New Physics") both remain; debts R7 and R10 are both adjacent to slice 4, which is worth
  weighing when you choose.

## Watch out for

- **`L.mu` is assigned below the `LEVELS` literal** (`LEVELS.forEach(L=>{L.mu=L.central.mu})`).
  A level built at runtime and never passed through that loop will have `mu` undefined and
  produce a trajectory that is silently wrong rather than an error. This is the single most
  likely bug in the slice.
- **Objective `test()` functions run every physics substep** (up to 3,500/frame at high warp).
  If the editor lets someone author an objective as data, whatever you compile it into must be
  cheap and must not allocate. Do **not** be tempted by `new Function` on user text: a shared
  level is untrusted input from a URL, and that is an XSS hole in a file that has never had one.
  Author objectives as a *closed set of parameterised shapes* (altitude band, apsis window,
  proximity, Δv ceiling), not as expressions.
- **`extract-core.py` anchors on `'use strict';` and the `/* === GAME STATE` banner**, and the
  test harnesses extract only up to `GAME STATE`. If your designer module needs to be visible
  to the suite, it must live *above* that banner — which is where `PALETTE`, `SIGNALS` and
  `STRINGS` went in slice 5 for the same reason.
- **A suite that greps the source must strip comments first.** Slice 5 wrote three assertions
  that passed on their own explanatory prose (README §Gotchas). Keep a `codeOnly` view.
- **There is exactly one `requestAnimationFrame` loop** and everything periodic hangs off it
  (§2.15, now pinned by `test-access.js` §6). A second one silently replaces the first in the
  stub harnesses.
- **An inline `style.display` beats a media query** (§2.5), and **a malformed CSS comment
  silently drops the next rule** (§2.14, guarded by `test-mobile.js` §8).
- **The bottom bar is already ~190 px of a 730 px phone viewport** (debt R5). The designer is a
  screen, so it should cost the bar nothing — if you find yourself adding a bar control, that
  is the signal you have put it in the wrong place. `◐ DISPLAY` went on the title and pause
  screens for exactly this reason.
- **Colour tokens go through `PAL`/`PC`, never as literals** (README §Design system).
  `test-access.js` §1b greps for strays in the CSS and the script both.
- Toasts dedupe on identical text within 4 s (`UI.toast`).
- **The browser harness, before you lose an hour to it** (§2.22): the automated tab reports
  `document.hidden`, so rAF is frozen (0 frames) and OS-level keys only land immediately after
  a click that raises the window. Drive `frame(t)` with a synthetic clock, and put the raising
  click and the key sequence in one `browser_batch`. For a narrow viewport use a same-origin
  iframe with `border:none`, and reach into it with `contentWindow.eval('…')` — `const`
  declarations are not window properties.
