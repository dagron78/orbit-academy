# Kickoff: The Journey spine — Slice 1 of "A Brief History of Falling"

You are building the first slice of a six-slice campaign. **Read
`dev/PLAN-brief-history-of-falling.md` first** (the vision, act table, ground rules,
and what comes after you), then `~/Games/README.md` (the architecture handoff doc).
Do not start coding before both.

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -3   # expect clean main at/after b366d7e
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && node test-explain.js && node test-hole.js && \
  node test-kepler.js && node test-journal.js && node test-node.js
# every suite must print its ALL PASS line before you begin
```

Branch `journey-spine` off `main`. This repo has had concurrent sessions commit
mid-task before — commit your own work promptly and check `git log` before/after
long edits.

## What you're building

A **JOURNEY screen**: the campaign's timeline, threading every piece of existing
content into the six acts defined in the plan. It is a presentation layer — you are
sequencing content that already exists and already passes tests, not changing it.

1. **Data**: a `JOURNEY` module with an `ACTS` array. Each act: `{key, title, era,
   chapter}` plus an ordered list of beats. Each beat resolves to something real:
   `{kind:'level', n}` | `{kind:'well'}` | `{kind:'hole', lesson?}` |
   `{kind:'coming', label}` (placeholders for The Wanderer / The Comet / The Invisible
   Planet — Acts I and III; see the plan's act table for exact placement). Beat order
   within acts follows the plan's table. Missions keep their `n` values; story
   sequencing lives HERE, never in `n` arithmetic.
2. **Screen**: `#journeyScreen`, reachable as the new primary path — START TRAINING
   opens the Journey; add a secondary "FREE FLIGHT / ALL MISSIONS" route to the
   existing level grid (which stays fully functional — free play must not regress).
   Visual: a vertical timeline, acts as labeled groups (title + era + one-paragraph
   chapter card), beats as rows with a done/next/coming state. Match the committed
   design system (mission-control dark, amber/cyan, monospace headers — see README
   "Design system"). Reuse `.card`/screen patterns; keep it scrollable and mobile-sane.
3. **Chapter prose**: write working draft text for all six chapter cards (~120–160
   words each) in the established voice (second person, plain language, history-as-
   drama — read the mission briefs and lab lessons for the register). The next slice
   (Opus narrative pass) will polish; your drafts must be factually sound, not
   placeholder lorem.
4. **Completion tracking**: derive beat completion from existing state wherever
   possible — missions from `SAVE.data.stars`/`best`, labs from new minimal flags (add
   `SAVE.data.wellDone`/`holeDone` set when the final lesson of each lab is reached —
   hook `setLesson` like the Journal does). Free/tutorial levels have no stars: add a
   `SAVE.data.done={}` map set in `endLevel(win)` for `free` levels keyed `'l'+n`
   (additive; existing saves must migrate cleanly via the `Object.assign` default —
   verify old-save behavior in your test). "Next up" = first incomplete beat; a NEXT
   STOP button launches it (briefing for levels, `WELL.open()`/`HOLE.open()` for labs).
5. **Journal**: add a chronological sort (by the years already on the cards) as the
   default order, so the Journal reads as the campaign's cast.
6. **Discoverability rule applies to you too**: returning players should get one
   `HINTS.show` nudge that the Journey now exists; the title screen button hierarchy
   from the intuitiveness pass must stay coherent (Journey primary, basics still
   obvious for brand-new players, EXPLORE row intact).

## Hard constraints

- Everything in the plan's "Ground rules" section — physics untouched, mission `n`
  1–14 untouched, charset first line, single file, tests before/after.
- The existing flows must not regress: basics chain, NEXT-button chaining, labs,
  hints, node planner. The suites enforce most of this — keep them green.
- Keep the Journey screen's DOM/data cheap: it renders on open, not per frame.

## Verification

- All 9 existing suites green, plus new `dev/test-journey.js` (stub-DOM harness like
  `test-well.js`): every non-`coming` beat resolves to a real level/lab; act order
  matches the plan table; completion derivation (seed a fake SAVE, assert next-up);
  NEXT STOP launches the right thing headlessly; old saves (no new keys) load clean.
- Whole-file `node --check` via the extraction snippet in the README/prior kickoffs.
- Play it as far as a stubbed DOM allows; describe what needs human eyes.

## Delivery

1. Commit(s) on `journey-spine`. Do not merge; do not republish artifacts.
2. Update README (new section: the Journey + campaign overview pointing at the plan
   doc) and the memory file (`~/.claude/.../memory/orbit-academy-game.md`).
3. **Write `dev/KICKOFF-narrative-pass.md`** for Slice 2 (Opus 4.8 — it inherits zero
   context, so be fully self-contained): where every piece of campaign prose lives
   (chapter cards, beat blurbs, epilogue draft if you stubbed one, briefs, Journal,
   `build-field-guide.py`), the voice guide with three or four exemplar passages, the
   fact-check mandate (verify every date/name/quote; fix or flag), the text-only
   constraint, and the full ground-rules block from the plan.
4. Report: act/beat mapping as shipped, SAVE changes, what you drafted vs deferred,
   test output from all suites, and anything in this spec that turned out wrong —
   flag it, don't silently work around it.
