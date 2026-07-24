# PLAN — "A Brief History of Falling" (the story campaign)

> **This document is the fixed half: the vision, the act table, the ground rules.**
> For live status — what is shipped, what each slice decided that this plan could not
> anticipate, which contracts are now load-bearing, and what is owed — read
> **`dev/PLAN-STATUS.md`**, which every slice updates. Read both before starting a slice.

**Owner:** Charlie. **Planned:** 23 Jul 2026 (Fable 5 session).
**Status:** ALL SIX SLICES DELIVERED — the campaign is complete (S1-5 merged to `main`;
S6 the finale on branch `finale`, 24 Jul 2026).
· S1 the spine — branch `journey-spine`, suite `test-journey.js`
· S2 narrative/fact-check pass — branch `narrative-pass`, report `dev/FACTCHECK-narrative-pass.md`
· S3 "The Wanderer" — branch `wanderer`, suite `test-wanderer.js`; shipped as a
  micro-mode (`WAND`) rather than a story level, justified in the README
· S4 "The Comet" — branch `comet`, suite `test-comet.js`; shipped as a **story level**
  (`LEVELS` n:16, `free:true`) rather than a micro-mode — the opposite call from S3 and
  for the same reason: one ship on one trajectory is exactly what the `LEVELS` schema is.
  The warp decision landed as specced: real Halley, one 25,000,000x rung appended, gated
  by per-level `warpMax` and pinned by test. Two placeholders remain (slices 5-6).
Slice 5 ready to start — kickoff: `dev/KICKOFF-invisible-planet.md`.

## The vision, in one paragraph

Turn Orbit Academy's existing content — Gravity Basics, Flight School, 14 missions, two
labs, the Journal — into one told story: six acts from a shepherd watching Mars run
backwards to humanity photographing a black hole. The spine is **prediction**: every act
ends with someone saying "if I'm right, you will see X" and being right — and the player
is the one flying the proof. Three new playable beats fill the historical gaps
(Copernicus's standpoint shift, Halley's comet, the discovery of Neptune). Everything
else is narrative connective tissue over content that already passes 9 test suites.

The theme line for the title card: *"Everything falls. This is the story of the people
who asked where — and were right."*

## The act structure (fixed — slices implement, don't redesign)

| Act | Era | Contents (existing → new) |
|---|---|---|
| I — THE WANDERERS | antiquity→1610 | **NEW: The Wanderer** (retrograde Mars, standpoint flip) → Basics 1–2 |
| II — THE LAWGIVERS | 1609–1687 | Basics 3–4 → Flight School (incl. node steps) → Kepler sketch taught |
| III — THE CLOCKWORK | 1687–1846 | **NEW: The Comet** (Halley) → L-points as theory → **NEW: The Invisible Planet** (Neptune) |
| IV — THE ENGINEERS | 1903–1972 | Energy Well Lab → Missions 1–10 (+ M14 Human Computer after M7) |
| V — THE CRACK | 1859–1919 | Mercury's 43″ (chapter card) → Event Horizon Lab (all 7 lessons) |
| VI — THE MODERN SKY | 1977–now | Missions 11–13 → EHT beat (hole lesson 3 reprise) → Epilogue (open questions) |

## Ground rules for every slice (copy into every kickoff)

1. Read `~/Games/README.md` first. Run the full suite before AND after:
   `extract-core.py`, `test-play`, `test-well`, `test-tutorial`, `test-explain`,
   `test-hole`, `test-kepler`, `test-journal`, `test-node` — all must print ALL PASS.
   Whole-file `node --check` on the extracted `<script>`.
2. **Never** touch the PHYSICS section, tuned mission constants, or mission `n` values
   1–14. New story levels are `free:true` story beats (no unlock-chain renumbering —
   the Journey screen, not `n`-arithmetic, sequences the campaign).
3. `<meta charset="utf-8">` stays the first line. Single self-contained file. No
   external assets.
4. Every new feature ships WITH its discoverability (hint/step/affordance) and WITH its
   test coverage. That's a hard lesson from Charlie's feedback — see
   `memory/orbit-academy-discoverability.md`.
5. Historical claims and quotes must be attested — the Journal/briefs have kept this
   standard; keep it.
6. Commit promptly on a feature branch off `main`; Charlie merges/republishes (or
   instructs). Do NOT republish artifacts unless told.
7. **End every slice by writing the next slice's kickoff** to
   `dev/KICKOFF-<next-slice>.md`, in the style of `KICKOFF-tutorial-expansion.md`:
   baseline commands, repo state, what exists to build on, the spec, hard constraints,
   verification, delivery, and "flag what's wrong in this spec instead of silently
   working around it."

## Model routing

- **Fable 5** (or successor Mythos-class model if released — upgrade Fable slices
  first): anything integration-heavy — new screens/modes, SAVE/flow changes, custom
  rendering, mechanics that touch step()/predict()/render().
- **Opus 4.8** (or better): well-specified additive work — level configs to an exact
  spec, prose/fact-check passes, standalone pages. Opus sessions MUST read the README
  and run the suites first; their kickoffs must be fully self-contained (they inherit
  no conversation context).

## The slices

### Slice 1 — The Journey spine · **Fable 5** · DELIVERED
The campaign structure as a presentation layer: a JOURNEY timeline screen (default
path from START TRAINING; mission select/labs remain for free play), an `ACTS`/beat
data structure mapping every existing piece of content in act order, six chapter cards
with working draft prose, beat completion tracking in SAVE (deriving from existing
stars/journal/lab state where possible), Journal gains chronological ordering, and a
`test-journey.js` suite (every beat resolves to real content; navigation works
headlessly; completion derivation correct). Placeholder rows for the three future
beats, marked "COMING" and skippable.
**Delivers:** working journey over existing content + `KICKOFF-narrative-pass.md`.

### Slice 2 — Narrative & history pass · **Opus 4.8** · DELIVERED
Polish every chapter card, beat blurb, and the epilogue draft to final voice; verify
every date, name, and quote in chapter cards, briefs, Journal, and Field Guide against
sources; fix or flag discrepancies. Text-only changes (strings and
`build-field-guide.py` prose) — no mechanics. Add Field Guide cross-links from chapter
themes to existing sections.
**Delivers:** final prose + fact-check report + `KICKOFF-wanderer.md`.

### Slice 3 — "The Wanderer" · **Fable 5** · DELIVERED
Act I's opener: retrograde motion made playable. Sun-central sim (machinery exists),
split presentation: overhead solar system + a star-strip showing Mars's apparent
position as seen from Earth, looping backwards. One button — CHANGE YOUR STANDPOINT —
cuts Earth-fixed to Sun-fixed and the epicycle dissolves. Predict-first card
(Copernicus's wager), Journal cards for Copernicus (+ optionally Tycho), Field Guide
section `retrograde`. Ships as a story level or micro-mode — implementer's choice,
justified. Own test coverage.
**Delivers:** the beat + `KICKOFF-comet.md`.

### Slice 4 — "The Comet" (Halley) · **Opus 4.8** · DELIVERED
Engine-less, sun-central story level: ride a real high-eccentricity ellipse, Kepler
sketch on, read your own PERIOD, commit to a return date (predict-card pattern), then
warp and be right. **Design decision the kickoff must settle** (Slice 3 session
decides and specs it): real Halley (75.3 yr) needs warp beyond the current global
ladder top when experienced in reasonable real time — either add a higher rung gated by
per-level `warpMax` (verify missions untouched via suites) or choose a shorter-period
real comet; do NOT invent a fictional comet. Journal card: Edmond Halley. Scripted
pilot appended to `test-play.js` (story levels get pilots too).
**Delivered:** the beat + `KICKOFF-invisible-planet.md`.

### Slice 5 — "The Invisible Planet" (Neptune) · **Fable 5** · kickoff: `KICKOFF-invisible-planet.md` (ready)
The Le Verrier detective mission: a hidden perturber (real rails body, undrawn until
found) tugs the player's survey orbit off its prediction; the player localizes the tug
and aims at empty sky to reveal Neptune. Needs: hidden-body rendering state, a
drift/residual readout, a localization mechanic (design freedom, keep it honest — the
drift must come from the real integrator, nothing scripted), coaching fail paths.
Journal card: Le Verrier (attested quote: Arago's "he discovered a star with the tip
of his pen"). Own suite or test-play pilot.
**Delivers:** the beat + `KICKOFF-finale.md`.

### Slice 6 — The finale · **Fable 5**
Epilogue screen (the open questions: dark matter, Hawking radiation, gravitational
waves — the conversation continues, with the Journal as reading list), journey
completion state + celebration, full-campaign headless playthrough test (title →
Act VI, every beat), README/memory updates, and — on Charlie's word — artifact
republish with the documented cross-link swap procedure.
**Delivers:** the finished campaign + a retrospective note in memory.

## Sequencing & independence

1 → 2 → 3 → 4 → 5 → 6 is the default. Slices 3–5 are content-independent of each other
(any order after 1; the journey shows "COMING" placeholders), but each session writes
the next kickoff, so reordering means rewriting a kickoff — fine, just deliberate.
Slice 2 can run in parallel with 3 ONLY if both stay off each other's strings; safer
serial.

## Budget sanity (rough)

S1 one Fable session; S2 one Opus session; S3 one Fable session; S4 one Opus session;
S5 one to 1.5 Fable sessions (hardest new mechanic); S6 one Fable session. Total ≈ 6
sessions. Suites grow to ~11 by the end.
