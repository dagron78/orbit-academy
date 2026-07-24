# Kickoff: "The Finale" — Slice 6 of "A Brief History of Falling"

You are a Fable 5 session inheriting **zero** conversation context. Everything you need is
in this file and the docs it names. Read, in order:

1. `~/Games/README.md` — architecture handoff (File map, The Journey, the story levels,
   Level config schema, Tuned constants, Gotchas). The **Journey** section is your subject.
2. `~/Games/dev/PLAN-brief-history-of-falling.md` — campaign vision and ground rules. The
   act structure is FIXED. Slice 6 is the last row: the finale.
3. **`~/Games/dev/PLAN-STATUS.md`** — the plan's living companion: what is shipped, the
   contracts now load-bearing (§3), the open debts (§4, especially **D2 and D3 are yours**),
   and §5's Slice 6 handover, aimed directly at you. **Update it as part of your delivery.**
4. `~/Games/dev/DRAFT-epilogue.md` — **fact-checked, voice-matched epilogue prose already
   exists** from the Slice 2 narrative pass. It is not wired in. Cut and shape it freely; it
   is your raw material, not a spec.
5. `~/Games/dev/FACTCHECK-narrative-pass.md` — the prose bar. Hold anything you add (the
   open-questions text especially) to the same standard: attested claims only.

This is the **last slice**. When you finish, the campaign is complete: title → Act VI →
epilogue, every beat playable, one told story. Budget for a satisfying ending, not just a
screen.

## Baseline (verify before touching anything)

```bash
cd ~/Games && git status && git log --oneline -5
# Slice 5 ("The Invisible Planet") delivered on branch `invisible-planet`.
# If Charlie merged it, branch `finale` off main; otherwise branch off `invisible-planet`.
# Ask git, not this doc — this repo has had concurrent sessions commit mid-task.
# Commit promptly; check git log before and after long edits.
cd dev && python3 extract-core.py && node test-play.js && node test-well.js && \
  node test-tutorial.js && python3 build-field-guide.py && node test-explain.js && \
  node test-hole.js && node test-kepler.js && node test-journal.js && node test-node.js && \
  node test-journey.js && node test-wanderer.js && node test-comet.js && \
  node test-invisible-planet.js
# all 12 suites must print their ALL PASS line before you begin.
# COUNT them: `ls dev/test-*.js` = 12 today. Never trust a prose count — this doc's "12"
# is a claim; the directory is the truth. (Debt D6: suite-count prose has drifted twice.)
```

Whole-file syntax gate (run after every edit session):

```bash
cd ~/Games && node -e "const fs=require('fs');fs.writeFileSync('/tmp/whole.js',\
fs.readFileSync('orbit-academy.html','utf8').match(/<script>\n([\s\S]*)<\/script>/)[1])" \
  && node --check /tmp/whole.js
```

## Your mandate

Close the campaign. Four things, in rough order of weight:

1. **The Epilogue screen — "The Open Questions."** Replace the last `coming` placeholder,
   `JOURNEY.ACTS[5].beats` final entry
   (`{kind:'coming',patch:'∞',label:'Epilogue — The Open Questions',sub:'…COMING SOON'}` —
   **verify it yourself**; it is the *only* `coming` beat left, `test-journey.js` pins the
   count at 1). The story's spine is prediction; the epilogue is the predictions **not yet
   closed**: galaxies rotate off-prediction and we call the error *dark matter* without yet
   knowing whether it is someone's Neptune (an unseen mass) or someone's 43″ (a flaw in the
   law) — that ambiguity IS the method, and the campaign has taught both halves (Neptune in
   Act III, Vulcan/Mercury in Act V). Hawking radiation (black holes are not forever).
   Gravitational waves, heard in 2015. The **Journal you have been filling is the reading
   list** — surface it here. `DRAFT-epilogue.md` already has this prose in final voice.
2. **Campaign-completion state + celebration.** When every beat is done, the Journey already
   reads "ALL STOPS COMPLETE" (`nextUp()===null`); make finishing the campaign *feel* like an
   ending — a completion state on the Journey screen and/or a one-time celebration when the
   final beat is cleared. Design freedom; keep it in the house voice, no confetti-for-its-own-
   sake.
3. **A full-campaign headless playthrough test** (`test-finale.js` → suite 13): boot the page
   in the stubbed DOM (use `test-comet.js`/`test-invisible-planet.js`'s `boot()` harness — it
   is the cleanest template) and drive the campaign from the title screen through every Act VI
   beat, asserting each resolves and the campaign reaches its completion state. **Note:** the
   two engine-less story levels need scripted sightings, not just "fly forward" — L16 warps a
   full orbit, and **L17 needs the survey-sighting pilot** (watch the tug reverse, aim radially
   out, expose). Copy the L17 pilot from `test-play.js`; do not re-derive it.
4. **Clear debts D2 and D3** (see PLAN-STATUS §4):
   - **D2** — `UI.showResult`'s NEXT button follows `n`-order, not Journey order. Harmless
     today (it hides itself on story beats) but it is a second sequencer competing with the
     Journey. Decide: route it through the Journey, or retire it. Your call, but *decide*.
   - **D3** — two plan-table items ("Kepler sketch taught" in Act II, "L-points as theory" in
     Act III) live in **chapter prose, not beats**. Decide whether that is the final answer
     and say so. (It probably is — they are taught by existing content the prose points at —
     but the plan should stop listing them as open.)

## What exists to build on

- **The Journey is a pure presentation layer** (`JOURNEY`, its own banner section). Beats are
  data: `{kind:'level',n}` · `{kind:'well'}` · `{kind:'hole',lesson?}` · `{kind:'wander'}` ·
  `{kind:'coming',…}`. The epilogue is the last `coming`. You will either add a real beat kind
  (e.g. `{kind:'epilogue'}`) that `JOURNEY.launch()` routes to a new screen, or reuse the
  screen pattern below. `isDone`/`nextUp`/`build` all switch on `b.kind` — extend them
  consistently, the way the existing kinds are handled.
- **The standalone-screen pattern is proven three times** (WELL/HOLE/WAND, and the
  `#journeyScreen`/`#journalScreen` static screens). A new `#epilogueScreen` (a `.screen`
  div, shown via `UI.showScreen`, `G.mode==='epilogue'`, its own BACK/TITLE buttons) is the
  low-risk shape. It renders on open only — no per-frame cost. It needs no canvas or key
  handlers if it is prose + links (the Journal is the interactive part).
- **The Journal is the reading list.** `JRNL.open(from)` already takes a `from` origin and
  returns there on close. The epilogue can link straight into it. 18 cards today; you probably
  add **no** new card (the epilogue is a wrap, not a new mind) — but if you do, `test-journal.js`
  pins the count and the `10 / N` string.
- **Completion is already derived** (`JOURNEY.nextUp()`, `SAVE.data.done`/`stars`/lab flags).
  You are adding presentation on top, not new bookkeeping. The `ALLDONE` fixture in
  `test-journey.js` (near the bottom) already lists every `free` level's `done` key including
  `l17` — reuse that shape for the finale test's "everything done" boot.

## Test coverage (required — nothing ships without it)

- **`test-finale.js`** (suite 13): the full-campaign playthrough described above, plus the
  epilogue screen's own wiring (opens from the last beat, renders the open-questions prose
  >400 chars in the house voice, links into the Journal, BACK returns correctly, completion
  state shows).
- **`test-journey.js` updates** (do these deliberately, do not relax them):
  - the `coming` count assertion goes **1 → 0** (the epilogue is now a real beat).
  - the Act VI assertion (`beatsOf('modern')[last].kind === 'coming'`) changes to whatever
    kind you gave the epilogue.
  - `nextUp()`/`ALLDONE` must account for the epilogue's done-state (decide how an epilogue
    "completes" — likely: visiting it, or it is always the terminal beat).
- If you touch `UI.showResult` for D2, re-run **all** suites — that function is on every
  level's win path (`test-play`, `test-comet`, `test-invisible-planet`, `test-tutorial` all
  exercise it).

## Ground rules (from the plan — binding)

1. Full suite before AND after; all 12 (soon 13, with your suite) must print ALL PASS, plus
   the whole-file `node --check` gate above.
2. **Never** touch the PHYSICS section, tuned mission constants, or mission `n` values 1–14.
   The Journey sequences the campaign, not `n`-arithmetic. New work should be additive and
   default-inert; the epilogue is presentation, so this is mostly screen + data, not engine.
3. `<meta charset="utf-8">` stays the first line. Single self-contained file, no external
   assets.
4. Every new feature ships WITH its discoverability and WITH its test coverage.
5. Historical claims and quotes must be attested (`FACTCHECK-narrative-pass.md`) — the
   open-questions prose names live science (dark matter, LIGO 2015, Hawking radiation); keep
   it honest and current, and don't overclaim (dark matter is unresolved — say so, that is the
   whole point of the beat).
6. Commit promptly on your feature branch; Charlie merges/republishes. Do NOT republish
   artifacts yourself.
7. **This is the last slice — there is no next kickoff to write.** Instead:
   - **On Charlie's word only**, perform the documented artifact republish. The hosted copies
     are **current with `main` through Slice 5** (republished 24 Jul 2026 from `b94ae48`), so
     they will trail by exactly the epilogue once you ship — a fresh republish is the natural
     last step. The procedure: swap `const DOCS_URL` to the hosted Field Guide URL in the game
     publish copy, and the guide header's `.backlink` href to the hosted game URL in the guide
     publish copy (README · Explain Mode and the top of the README have the exact procedure and
     the current hosted URLs). Publish each with the Artifact tool, passing its existing URL as
     `url` (else a new URL is minted). Publish the guide first if its URL changes. Repo files
     stay relative for `file://` play. The publish copies are throwaway (build them in a
     scratch dir); the repo files are never the ones published.
   - Write a **campaign retrospective** to memory (`~/.claude/.../memory/`) — one file, the
     arc of the six slices and what the campaign taught about shipping teaching *with*
     capability (Charlie's standing feedback). Add its one-line pointer to `MEMORY.md`.

## Verification

- All 12 existing suites green + your `test-finale.js`.
- `python3 build-field-guide.py` after any guide edit; `node --check` the whole script.
- `test-journey.js`: chapter prose stays >400 chars; the `coming` placeholder count is now
  **0**; every beat resolves; the `ALLDONE` fixture reaches the completion state.
- `test-journal.js`: card count unchanged (18) unless you deliberately add a card.

## Delivery

1. Commit(s) on your branch. No merge; artifact republish **only on Charlie's word**.
2. Update `~/Games/README.md`: the epilogue/completion section, the Journey placeholder count
   (**0 remaining — the campaign is complete**), the suite list (13), and any new screen or
   beat kind.
3. **Update `dev/PLAN-STATUS.md`**: append the Slice 6 row to §1 (campaign COMPLETE), clear
   debts D2/D3 (and D5 if you finally get a browser), and record the finished state in §5.
4. Write the **campaign retrospective to memory**, per ground rule 7.
5. Report: what you built, test counts, the D2/D3 decisions, and **anything in THIS spec that
   turned out wrong** — flag it, don't silently work around it. In particular: the epilogue
   placeholder's exact shape, whether a new beat kind was the right call, and whether the
   full-campaign test surfaced any beat that does not resolve headlessly.
```
