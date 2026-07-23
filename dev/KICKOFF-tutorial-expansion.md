# Kickoff: Expand the tutorial — from "what is gravity?" up to the full missions

You are picking up an existing, working, physics-verified project: **Orbit Academy**, a
single-file browser game that teaches orbital mechanics through 12 real missions. Read this
whole document, then read `~/Games/README.md` (the handoff doc) **before writing any code**.
Do **not** change the physics, the tuned mission constants, or any mission's trajectory.

## The goal, in one paragraph

Today a brand-new player is dropped into **Flight School** (level 0) and immediately asked to
zoom, rotate, thrust, prograde-lock and time-warp — six steps that assume you already accept
that things *orbit*. We want to **build the on-ramp that comes before that**: a gentle,
first-principles progression that starts from the most basic intuition about **gravity**
(things fall; the ground pulls everything down) and walks the learner up — *falling → falling
sideways → falling so fast you keep missing the ground (that's an orbit) → going faster/slower
changes the orbit → high point and low point → prograde/retrograde → a transfer* — until they
arrive, understanding *why*, at the Flight School we already have and the 12 missions beyond it.
Think "Newton's cannonball, made playable," ending exactly where the current tutorial begins.

## First, establish a clean baseline and understand the repo state

There **is** a git repo at `~/Games`. Check where you are and what's around you:

```bash
cd ~/Games && git status && git branch -v
cd dev && python3 extract-core.py && node test-play.js && node test-well.js
#   expect: ALL PASS   and   WELL: ALL PASS
```

**Branch state you're inheriting (as of this writing — verify it yourself):**
- `main` — baseline: the 12 missions + the **Energy Well Lab** (a standalone energy-teaching mode).
- `explain-mode` — *unmerged*: **Explain Mode** (hover-to-learn tooltips) + a generated
  **Field Guide** reference doc (`field-guide.html`, built by `dev/build-field-guide.py`).
- `camera-earth-lock` — *unmerged*: Earth-orbit missions default to an Earth-centred camera.

**Decide your base branch before you start, and confirm with Charlie if unsure.** The tutorial
work is mostly *additive* (new level configs + tutorial-flow UI) and won't conflict with those
branches, but it will be *much* richer if it can lean on Explain Mode / the Field Guide and the
Energy Well Lab. Recommended: ask Charlie to review+merge `explain-mode` and `camera-earth-lock`
to `main` first, then branch `tutorial-expansion` off the updated `main`. If that's not possible,
branch off `main` and treat Explain-Mode integration as optional polish.

> ⚠️ This repo has had **concurrent sessions commit to the working branch mid-task** (it bit the
> Explain Mode session — a background process committed the work with a wrong message). Commit
> your own work promptly and check `git log` before/after long edits.

## What already exists that you should build on (don't reinvent)

The project already has three teaching systems. Study them; your job is to add the *missing
first rung* and connect it to them, not to duplicate them.

1. **Flight School (level 0)** — the current tutorial, and the pattern to extend. In the `LEVELS`
   array (`LEVEL DATA` section), the entry with `n:0` has `tut:true`, `free:true`, and a list of
   **self-checking objective steps**:
   ```js
   objectives:[
     {label:'Zoom out …', sticky:true, test:()=>G.cam.zoom<=0.045},
     {label:'Rotate your ship …', sticky:true, needsPrev:true, test:(S)=>(S.flags.rot||0)>1.2},
     … ]
   ```
   The amber banner at the bottom (`#tutPrompt`, filled by `UI.updateHud()`, ~"FLIGHT SCHOOL —
   STEP i OF n") shows the first incomplete step and ticks it off the instant the player does it.
   `sticky` latches a step done; `needsPrev` makes them sequential; `S.flags` is per-run scratch.
   This step-flow is your main tool — it's how you make a lesson *interactive* rather than a wall
   of text. Note the banner label is currently hard-coded to "FLIGHT SCHOOL"; a multi-lesson
   tutorial will want that to come from the level (e.g. a `tutTitle` field) — that's a fair change.

2. **Energy Well Lab** (`ENERGY WELL LAB` section, `WELL`) — a standalone, middle-school-friendly,
   10-lesson / 4-act journey that already teaches *gravity-as-energy* from zero (marble in a bowl →
   kinetic/potential → the counter-intuitive rules → effective potential). It has predict-first
   quiz cards (`buildPredict`/`answerPredict`) and a plain-language energy meter. **This is the
   pedagogical bar to match, and a natural place to hand off to** ("want to see *why*? open the
   Energy Well Lab"). Don't rebuild it; link to it. Reuse its predict-first idea if it fits.

3. **Explain Mode + Field Guide** (on `explain-mode`) — hover tooltips over every control/readout,
   each linking into `field-guide.html` at a matching section (altitude, apsides, delta-v, …). If
   your base includes this, your tutorial steps can *point* at Field Guide sections for "learn
   more," and you can suggest the player flip Explain Mode on. The Field Guide's section order
   (altitude → apsides → eccentricity → energy → delta-v → thrust → prograde/retro → …) is already
   a sound teaching sequence — mirror it.

## Design freedom — you choose the shape, but here's the thinking

**You decide the structure.** Two viable shapes (or a hybrid):

- **(A) A pre-Flight-School lesson arc** — one or more new `free:true`, `tut:true` levels that sit
  *before* `n:0` in the level grid, each a couple of self-checking steps, building the concept
  ladder. Ends by unlocking / flowing into the existing Flight School.
- **(B) Expand level 0 into a staged tutorial** — more steps, grouped into named "chapters,"
  starting from a no-thrust "just watch yourself fall / orbit" beat before the current six steps.

A concept ladder to adapt (each rung should be *shown*, then *checked* by a step, not just told):
1. **Gravity pulls.** Start at rest above the surface, engine off — you fall straight down. (A
   safe, reset-on-impact sandbox; the game already survives impact cleanly.)
2. **Fall sideways.** Give a little sideways speed — you still fall, but you travel while you do.
3. **Fall fast enough and you miss the ground.** More sideways speed → the ground curves away as
   fast as you fall → you come back around. *That's an orbit.* (Newton's cannonball.)
4. **A circle is one special speed.** Too slow → you dip; too fast → you climb. Meet `circ(r)`.
5. **Speed changes shape.** A prograde nudge raises the far side; retro lowers it. Meet the
   high/low points (apoapsis/periapsis) and the green Ap / Pe markers.
6. **Point where you want to push.** Attitude, prograde/retrograde locks — hands on the controls.
7. → seam into today's Flight School (camera, warp, a real first burn) and Mission 01.

Keep the voice the same as the mission briefings and the Energy Well Lab: **second person, plain
language, no math the player hasn't met.** Lean on the visuals the game already draws — the cyan
prediction line, the Ap/Pe markers, the trajectory bending under thrust — as the "proof."

## Hard constraints (do not violate)

- **Do not modify** the `PHYSICS` section, `adaptDt`/`rk4`/the tidal term, μ/radius constants, or
  **any numeric field of missions `n:1`–`n:12`** (their `setup()`, `dv`, `stars`, `accel`,
  objectives, `tick`/`fail`, or the README's ⚠️ tuned-constant table). This is additive teaching
  content, not a physics or mission change.
- **`test-play.js` finds levels by `l.n`** (`LEVELS.find(l => l.n === n)`), so **keep the mission
  `n` values 1–12 exactly as they are.** Add tutorial content as new entries with their own `n`
  (e.g. negative or fractional-free ordering — the grid renders in array order; `free:true`
  bypasses the unlock gate) **or** as more steps inside `n:0`. Do **not** renumber the missions.
- New tutorial levels must still pass `fail()`-safe: nothing should soft-lock the player. Reuse the
  clean impact-reset behaviour; give every step an escape hatch (restart `R`).
- `<meta charset="utf-8">` stays the **first line** of `orbit-academy.html` (README gotcha —
  mojibake otherwise). Single self-contained file; no external assets (CSP blocks remote loads).
- The HUD updater runs ~8 Hz and objective `test()`s run every substep — keep new `test()`s cheap
  (no per-call allocation).
- If you touch the Field Guide or add a build step, keep it re-runnable and note it in the README.

## Verification (required, in order)

```bash
cp ~/Games/orbit-academy.html ~/Games/orbit-academy.html.bak   # before editing
cd ~/Games/dev
python3 extract-core.py        # regenerates core.js; proves the level data still parses
node --check core.js
node test-play.js              # MUST print: ALL PASS   (all 12 missions still fly)
node test-well.js              # MUST print: WELL: ALL PASS
# if your base has Explain Mode:  python3 build-field-guide.py && node test-explain.js  -> EXPLAIN: ALL PASS
```

Also syntax-check the **whole** inline script (extract-core only covers up to `GAME STATE`):

```bash
python3 - <<'PY'
import re,pathlib
s=pathlib.Path('../orbit-academy.html').read_text()
pathlib.Path('/tmp/full.js').write_text(re.search(r'<script>\n(.*)</script>',s,re.S).group(1))
PY
node --check /tmp/full.js
```

Then **play it as a total beginner** (the Chrome extension may or may not be connected; if not, do
the strongest headless check you can and say so). Walk the whole new arc start to finish: does each
step check itself off, is anything soft-lockable, does it seam cleanly into Flight School and
Mission 01? Remove the `.bak` once tests + QA pass. Consider adding a small headless regression for
the new tutorial (a scripted "pilot" that satisfies each step in order), modelled on `test-play.js`.

## Delivery

1. Updated `~/Games/orbit-academy.html` (+ any new build script/data and README notes). Commit on
   your `tutorial-expansion` branch. **Do not merge or republish artifacts** — Charlie reviews first.
2. Update the README (new tutorial arc, any new build step) and the memory file
   (`~/.claude/.../memory/orbit-academy-game.md`).
3. Report: the concept ladder you shipped and why, shape (A) vs (B) vs hybrid, how it seams into
   the existing Flight School / Energy Well Lab / Explain Mode, which branch you built on, test
   output from **all** suites, and anything in this spec that turned out wrong — flag it, don't
   silently work around it.
