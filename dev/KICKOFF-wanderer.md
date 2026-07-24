# Kickoff: "The Wanderer" — Slice 3 of "A Brief History of Falling"

You are a Fable 5 session inheriting **zero** conversation context. Everything you
need is in this file and the docs it names. Read, in order:

1. `~/Games/README.md` — architecture handoff (File map, The Journey, Level config
   schema, Gotchas).
2. `~/Games/dev/PLAN-brief-history-of-falling.md` — campaign vision and ground
   rules. The act structure is FIXED.
3. `~/Games/dev/FACTCHECK-narrative-pass.md` — the prose is now fact-checked to
   final voice; hold any text you add to the same standard (attested claims only).

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -3
# expect a clean tree. Slice 2 delivered on branch `narrative-pass` (text-only
# fact-check/polish). If Charlie merged it, branch `wanderer` off main; otherwise
# branch off narrative-pass. Ask git, not this doc — this repo has had concurrent
# sessions commit mid-task. Commit promptly; check git log before and after long edits.
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && python3 build-field-guide.py && node test-explain.js && \
  node test-hole.js && node test-kepler.js && node test-journal.js && \
  node test-node.js && node test-journey.js
# all 10 suites must print their ALL PASS line before you begin
```

## Your mandate

Build Act I's opener: **retrograde motion made playable** — the player watches Mars
run backwards against the stars, then presses one button and understands why. This
is the campaign's thesis stated as gameplay: the loop isn't in the sky, it's in your
feet.

### The spec (from the plan — implement, don't redesign)

- **Sun-central sim.** The machinery exists: `SUN_CENTRAL`, rails bodies with
  `theta0/omega/orbitR` (see L12 for a sun-central level with an Earth rail). Earth
  and Mars ride rails; real radii and periods (Mars at 1.524 AU already configured
  in L12's rail).
- **Star-strip apparent-position view.** A horizontal strip (fixed background stars)
  showing Mars's apparent position *as seen from Earth* — the geocentric longitude
  — advancing, slowing, stopping, running **backwards** through an opposition, then
  resuming. This is the heart of the beat; the overhead solar-system view and the
  strip must visibly be two views of the same integrated state (nothing scripted).
- **CHANGE YOUR STANDPOINT** — one button that cuts the camera/frame from
  Earth-fixed to Sun-fixed. The epicycle dissolves into two circles at different
  speeds. This flip is the payoff; stage it (button appears after the player has
  watched a full retrograde loop, or as an objective step).
- **Predict-first card** (Copernicus's wager) — reuse the predict-card pattern from
  the labs (`WELL.buildPredict`/`#hPredict` styles): commit to an answer before the
  flip shows you.
- **Journal card: Copernicus** (+ optionally Tycho). Attested quotes only — see the
  Journal section's standard. Unlock by completing the beat (wire via
  `JRNL.MISSION_CARDS` or an explicit `JRNL.unlock` in the level flow, matching how
  existing cards fire).
- **Field Guide section `retrograde`.** Add the section in
  `dev/build-field-guide.py` and (if you add any EXPLAIN entries pointing at it) the
  registry anchor; rerun the build — it fails if an anchor lacks a section. A
  guide section without a registry anchor is fine (like `falling`).
- **Ships as a story level or micro-mode — your choice, justified.** A `free:true`
  LEVELS entry is the lighter path (the Journey launches levels for free); a
  micro-mode like WELL/HOLE gives you the star-strip DOM more naturally. Either way
  it must launch from the Journey and record completion.
- **Replace the placeholder**: the beat lives at **`JOURNEY.ACTS[0].beats[0]`** —
  currently `{kind:'coming',patch:'🔴',label:'The Wanderer',sub:'MARS RUNS
  BACKWARDS · COPERNICUS · COMING SOON'}`. Swap it for the real beat
  (`{kind:'level',n:…}` or a new kind if you built a mode — if a new kind, extend
  `JOURNEY.isDone/launch` and `test-journey.js` accordingly).
- **Own test coverage.** Extend `test-journey.js` (the placeholder-resolution
  assertions will need updating) and add headless coverage for the new content —
  at minimum: the sim produces real retrograde motion (apparent-longitude rate goes
  negative around opposition), the standpoint flip flips, completion persists, and
  the journal card unlocks. Story levels get scripted pilots too if you ship it as
  a level (`test-play.js` pattern).
- **Completion plumbing:** story levels are `free:true`, so `isDone` reads
  `SAVE.data.done['l'+n]` (set in `endLevel` for free levels). A new mode needs its
  own done-flag in SAVE plus migration via the `Object.assign` defaults — copy the
  `wellDone` pattern and cover old-save migration in the test.

### Discoverability (binding — see plan rule 4)

The beat is the first stop on the Journey, so new players land on it; make sure the
in-beat teaching carries itself: objective steps that name what to watch ("watch
Mars against the stars", "wait for it to turn around"), and the standpoint button
must be impossible to miss when it matters. No feature ships without its
affordance.

## Ground rules (from the plan — binding)

1. Full suite before AND after; all 10 (soon 11) must print ALL PASS. Whole-file
   syntax gate: extract the `<script>` and `node --check` it.
2. **Never** touch the PHYSICS section, tuned mission constants, or mission `n`
   values 1–14. New story levels are `free:true` story beats — **never renumber
   missions**; the Journey screen, not `n`-arithmetic, sequences the campaign.
3. `<meta charset="utf-8">` stays the first line. Single self-contained file, no
   external assets.
4. Every new feature ships WITH its discoverability and WITH its test coverage.
5. Historical claims and quotes must be attested (the whole game now meets this
   bar — `FACTCHECK-narrative-pass.md`; don't lower it).
6. Commit promptly on your feature branch; Charlie merges/republishes. Do NOT
   republish artifacts.
7. End by writing the next slice's kickoff.

## Facts you'll need (checked during Slice 2)

- Retrograde: Mars's apparent motion reverses for ~60–80 days around opposition;
  oppositions recur every ~26 months (the synodic period — same beat as the Mars
  launch-window rhythm in M12's brief, a nice resonance to exploit).
- Copernicus: *De revolutionibus orbium coelestium*, 1543 (he received the printed
  book on his deathbed — attested enough to use). The standpoint explanation of
  retrograde is his Book I argument.
- Act I's chapter card already tells the story (passed-car analogy, Galileo 1610
  evidence) — the beat should dramatize it, not repeat its text.

## Verification

- All 10 existing suites green + your new coverage. `test-journey.js` asserts every
  non-`coming` beat resolves and chapter prose stays >400 chars — your beat swap
  changes its placeholder expectations; update the test intentionally, don't relax it.
- `python3 build-field-guide.py` after guide edits; `node --check` the whole script.
- If you add EXPLAIN entries, `test-explain.js` enforces registry↔guide↔HTML
  consistency.

## Delivery

1. Commit(s) on your branch. No merge, no artifact republish.
2. Update `~/Games/README.md` (Journey section: placeholder count drops; document
   the new beat/mode and its test).
3. **Write `dev/KICKOFF-comet.md`** for Slice 4 (Opus — "The Comet", Halley). Per
   the plan, YOU must settle its open design decision and spec it concretely:
   real Halley (75.3 yr) needs warp beyond the current global ladder top when
   experienced in reasonable real time — either spec a higher rung gated by
   per-level `warpMax` (and note the suites that prove missions untouched) or pick
   a shorter-period real comet (do NOT invent one). Include baseline commands, the
   ground-rules block, where the Comet placeholder lives
   (`JOURNEY.ACTS[2].beats[0]`), the `free:true`/never-renumber note, engine-less
   +  Kepler-sketch-on requirements, the scripted-pilot requirement
   (`test-play.js`), and "flag what's wrong in this spec instead of silently
   working around it."
4. Report: what you built, test counts, and **anything in THIS spec that turned out
   wrong — flag it, don't silently work around it.**
