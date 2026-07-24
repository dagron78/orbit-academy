# Kickoff: Narrative & history pass — Slice 2 of "A Brief History of Falling"

You are an Opus session inheriting **zero** conversation context. Everything you need
is in this file and the docs it names. Read, in order:

1. `~/Games/README.md` — the architecture handoff doc (especially "The Journey" and
   "Explain Mode & the Field Guide" sections).
2. `~/Games/dev/PLAN-brief-history-of-falling.md` — the campaign vision, act table,
   and ground rules. The act structure is FIXED; you polish words, not structure.

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -3
# expect: branch journey-spine (or main if Charlie merged it), clean tree,
# commit 1799bb3 "Add THE JOURNEY…" present in history
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && python3 build-field-guide.py && node test-explain.js && \
  node test-hole.js && node test-kepler.js && node test-journal.js && \
  node test-node.js && node test-journey.js
# all 10 suites must print their ALL PASS line before you begin
```

Branch off whatever `journey-spine` became (ask git, not this doc): if it merged to
`main`, branch `narrative-pass` off `main`; otherwise branch off `journey-spine`.
This repo has had concurrent sessions commit mid-task — commit promptly, check
`git log` before and after long edits.

## Your mandate

**Text only.** You are polishing and fact-checking every piece of campaign prose to
final voice. No mechanics, no DOM changes beyond string content, no data-shape
changes, no new features. If a fix seems to need code, flag it in your report
instead.

### Where every piece of campaign prose lives

| Prose | Location |
|---|---|
| Six chapter cards (~120–160 words each) | `orbit-academy.html`, `JOURNEY.ACTS[].chapter` (JOURNEY banner section, between ACADEMY JOURNAL and UI) |
| Beat placeholder labels/sublines | `JOURNEY.ACTS[].beats[]` — `label`/`sub` on `kind:'coming'` beats (The Wanderer, The Comet, The Invisible Planet, Epilogue) |
| Journey screen theme line | `orbit-academy.html`, `<p class="jnyTheme">` in `#journeyScreen` |
| Mission briefs (`brief.phys/hist/tip`) and `fact` strings | `LEVELS` array entries, LEVEL DATA section |
| Journal cards (names, years, notes, quotes, unlock hints) | `JRNL.DATA`, ACADEMY JOURNAL section |
| Energy Well lessons | `WELL.LESSONS` (bodies, hints, predict cards) |
| Event Horizon lessons | `HOLE.LESSONS` |
| Explain-mode tooltips | `EXPLAIN` registry (below SAVE) |
| Field Guide long-form prose | `dev/build-field-guide.py` (regenerate: `python3 build-field-guide.py`) |
| Vehicle histories | `dev/build-vehicles.py` (regenerate: `python3 build-vehicles.py`) — lower priority |

No epilogue draft exists yet — the Epilogue is a `coming` placeholder beat (Slice 6
builds the screen). Do NOT write the epilogue into the game; if you draft candidate
epilogue text, put it in a new `dev/DRAFT-epilogue.md` for Slice 6 to use.

### The voice

Second person, plain language, history-as-drama, physics stated concretely, no
exclamation marks doing the work. The spine of the campaign is **prediction**: people
say "if I'm right, you will see X" and are right. Exemplars already in the file:

> "Watch the sky long enough and five of the stars misbehave. They drift against the
> others night after night — and sometimes one stops, turns, and runs backwards for
> weeks." — Act I chapter

> "A self-taught Ukrainian engineer who worked out lunar-orbit rendezvous in 1919 —
> the plan-the-burn-then-fly-it method behind every node you place. Fifty years
> later, Apollo flew his route to the Moon." — Kondratyuk journal card

> "Realized the Moon is a cannonball that never lands: the same pull that drops an
> apple bends every orbit you will ever fly." — Newton journal card

> "Point the ship along its velocity, so a burn speeds you up and raises the far side
> of the orbit." — an EXPLAIN tip: even UI text teaches a physical fact

Keep sentences load-bearing. Typographic apostrophes (’) — the file is UTF-8 and
`<meta charset="utf-8">` MUST stay its first line.

### The fact-check mandate

Verify **every date, name, number, and quote** in the chapter cards, briefs, Journal,
lab lessons, and Field Guide against sources. Fix what's wrong; where a claim is
popular-but-unattested, replace it with an attested one or cut it. Flag anything you
couldn't settle in your report — do not leave known-shaky claims standing. Specific
items the Slice-1 author wants double-checked:

- Act II: "eight minutes of arc" (Kepler on Mars vs Tycho's data — Astronomia Nova).
- Act III: Halley's 1705 prediction wording and the 1758/1759 return; Euler (1765)
  vs Lagrange (1772) credit for collinear vs triangular points.
- Act V: Mercury precession — Le Verrier's 1859 figure was ~38″/century, the modern
  value 43″; the card says "43…by the modern count" — keep that honest. Einstein's
  "palpitations" remark (letter, 1915–16) — attest or soften.
- Act VI: "once-in-176-years alignment" for Voyager; "heard in 2015" for LIGO
  (detection Sep 2015, announcement Feb 2016).
- Journal quotes were checked once (keep attested; the Lagrange "no figures" line is
  a paraphrase of the Mécanique analytique preface — verify the standard translation).

### Cross-links

Add Field Guide cross-links from chapter themes to existing sections **within the
prose of `build-field-guide.py`** (internal `<a href="#anchor">` links between
sections are fine and already used). Do NOT add links from the game's chapter cards
into the guide — that's a mechanics change (DOCS_URL routing) reserved for later
slices. If you think a chapter card demands one, flag it.

## Ground rules (from the plan — binding)

1. Full suite before AND after; all 10 must print ALL PASS. Whole-file syntax gate:
   extract the `<script>` and `node --check` it.
2. Never touch the PHYSICS section, tuned mission constants, or mission `n` values.
3. `<meta charset="utf-8">` stays the first line. Single self-contained file.
4. Every feature ships with its discoverability — N/A for you (text only), but do not
   remove any hint/affordance text.
5. Historical claims and quotes must be attested.
6. Commit promptly on your feature branch; Charlie merges/republishes. Do NOT
   republish artifacts.
7. End by writing the next slice's kickoff.

## Verification

- All 10 suites green after your edits. `test-journey.js` asserts chapter prose is
  >400 chars and non-lorem; `test-explain.js` + `build-field-guide.py` enforce
  registry/guide consistency (the build FAILS if an EXPLAIN anchor lacks a section);
  `test-journal.js` checks card fields exist. Length-sensitive: keep chapter cards
  in the 120–160 word band.
- `python3 build-field-guide.py` after any guide prose edit (regenerates
  `field-guide.html`); `python3 build-vehicles.py` if you touch vehicle prose.
- Strings render as HTML in places (`chapter` allows `<i>`, lesson bodies allow
  `<b>`) — keep markup minimal and matched.

## Delivery

1. Commit(s) on your branch. No merge, no artifact republish.
2. A fact-check report in the commit message or `dev/FACTCHECK-narrative-pass.md`:
   what you verified, what you fixed (before → after), what you flagged.
3. Update `~/Games/README.md` only if you changed how prose is organized (unlikely).
4. **Write `dev/KICKOFF-wanderer.md`** for Slice 3 (Fable 5 — "The Wanderer",
   retrograde-motion beat; see the plan's Slice 3 entry for the spec skeleton:
   sun-central sim, star-strip apparent-position view, CHANGE YOUR STANDPOINT
   standpoint flip, predict-first card, Copernicus journal card, Field Guide
   `retrograde` section, own test coverage, and it must replace the Act I
   `coming` placeholder beat with the real level). Include: baseline commands, the
   ground-rules block, where the placeholder lives (`JOURNEY.ACTS[0].beats[0]`), the
   note that story levels are `free:true` and never renumber missions, and "flag
   what's wrong in this spec instead of silently working around it."
5. Report: every factual fix, anything flagged unresolved, word counts of the six
   cards, and anything in THIS spec that turned out wrong — flag it, don't silently
   work around it.
