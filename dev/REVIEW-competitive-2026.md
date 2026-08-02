# Orbit Academy — competitive review & upgrade proposals

**Date:** 1 Aug 2026 · **Reviewed build:** `main` @ `45b1408` (tree clean)
**Verification run before writing this:** `extract-core.py` + all 13 suites → **all green**
(`ALL PASS`, `WELL`, `TUTORIAL`, `HOLE`, `KEPLER`, `JOURNAL`, `NODE`, `JOURNEY`, `WANDERER`,
`COMET`, `INVISIBLE PLANET`, `FINALE`, `EXPLAIN`).
**Hands-on:** served the repo over `http://localhost` and played it in Chrome — title screen,
The Journey, M05 Geostationary Express, L17 The Invisible Planet, and the Energy Well Lab.

> Side effect: **debt D5 is cleared.** L17's `#surveyPod`, the telescope beam, the SIGHT/TUG/RESIDUAL
> telemetry rows and the EXPOSE PLATE affordance all render correctly in a real browser — they had
> only ever been behaviour-tested in a stubbed DOM. Screenshot-verified today. The Well lab's
> funnel, energy meter and lesson card also render as designed.

---

## 1. What the product actually is, stated competitively

A **304 KB single HTML file, no build, no account, no WebGL, no install** containing:
4 Gravity Basics lessons · 9-step Flight School · 14 real-mission levels · a free-flight sandbox ·
3 story levels/modes (The Wanderer, The Comet, The Invisible Planet) · 2 standalone teaching labs
(Energy Well, Event Horizon) · a maneuver-node planner · a Kepler equal-areas overlay · a
16-card Academy Journal · Explain Mode + a generated Field Guide · and a complete six-act
narrative campaign sequencing all of it. Everything integrates real gravity with RK4; the Δv
figures match textbook values and are pinned by scripted-pilot regression tests.

There is nothing else in the landscape with that combination. The comparison below is therefore
not "who is better" but "who owns which axis, and where are we exposed."

---

## 2. The landscape, in five tiers

### Tier 1 — Sandbox rocket-builders (the genre's centre of gravity)

| Product | Shape | Relevance |
|---|---|---|
| **Kerbal Space Program** | ~$40, desktop install, patched conics, building-first | The reference point everyone compares to. Orbital mechanics is *emergent*, never taught; the community's own onboarding advice is "watch 6 hours of YouTube first." |
| **Kerbal Space Program 2** | Early access since Feb 2023, **abandoned** — Intercept Games closed in Take-Two's June 2024 layoffs, last update June 2024, IP reportedly shopped without a buyer | **A vacuum at the top of the genre.** The most visible orbital-mechanics product on the market has no maintainer. |
| **Juno: New Origins** (ex-SimpleRockets 2) | Free-to-play core + IAP, mobile & desktop, 3D, `Vizzy` visual programming, community upload/upvote feed | The strongest *community loop* in the space. Players publish craft; others upvote. Nothing in Orbit Academy is shareable. |
| **Spaceflight Simulator** | Mobile, 2D, freemium | Proof the 2D orbital game works on phones at scale. Orbit Academy is 2D and *not* phone-ready. |

**Their weakness:** none of them teach. They provide a sandbox and let attrition sort the students.

### Tier 2 — High-fidelity procedure simulators

**Reentry — A Space Flight Simulator** (~$27–30 on Steam) is the closest thing to a competitor
that has already solved "structured teaching": switch-accurate Mercury/Gemini/Apollo cockpits,
**50+ in-game Academy lessons**, 4 campaigns, manuals and checklists. **Orbiter** (free, Windows)
is the hardcore ancestor.

**Their weakness:** they teach *procedures* — which valve, which switch — not physical intuition,
and they are desktop installs with a wall-of-switches first impression.

### Tier 3 — Classroom simulations (the distribution incumbents)

**PhET** (CU Boulder) — *Gravity and Orbits*, *My Solar System*. Free, browser, mobile-friendly,
translated into dozens of languages, embedded in district curricula, with a teacher-submitted
lesson-plan ecosystem (and an entire cottage industry of worksheets on TPT). **KerbalEdu**
(TeacherGaming) is the school-licensed KSP remix with scenario-authoring tools for teachers.

**Their weakness:** PhET sims are single-concept toys — no mission, no stakes, no progression,
no narrative. **Their moat is not the simulation, it is the teacher surface**: deep links,
lesson plans, translations, standards mapping. That is the moat Orbit Academy has not built.

### Tier 4 — Explainers and data viewers (the production-value bar)

**Bartosz Ciechanowski's** interactive essays (*Moon*, *GPS*, *Earth and Sun*) are the gold
standard for interactive teaching on the web — hand-built, no frameworks, viral every time.
**NASA's Eyes on the Solar System** is free, 3D, in-browser, rides 126 real missions from 1949 to
2049, and as of its **June 2026 release** supports customized embed links for third-party pages.

**Their weakness:** you watch and scrub; you never fly. No failure, no consequence, no skill.

### Tier 5 — The direct competitor

**"Mission Control" (Chris West)** — browser-based rocket sim: RK4 written from scratch, no
physics library, N-body support, exponential atmosphere, Tsiolkovsky, **15 missions in 5 tiers**
on a *brief → build → fly → debrief* loop, custom GLSL Earth with day/night and clouds, debrief
screens that generate personalized physics lessons from your own flight data.

This is the same thesis as Orbit Academy, executed with **rocket building + 3D** instead of
**history + labs**. Two things it has that we don't: a *build* phase (design agency) and a
data-driven debrief that explains **your** flight rather than the mission's ideal. The second is
cheap for us to match and worth matching.

---

## 3. Where Orbit Academy genuinely wins

1. **It is the only one that is a story.** A six-act history of science where the physics *is*
   the plot — Copernicus's standpoint flip as a coordinate transform, Halley's wager on a return
   the simulator deliberately cannot draw, Le Verrier's planet found by arithmetic on a residual.
   Nobody in the landscape does history-of-science-as-campaign. This is the defensible asset.
2. **Zero friction.** One file, one URL, no install, no account, no WebGL, no GPU. It runs on a
   locked-down school Chromebook. KSP, Juno, Reentry and Orbiter cannot. Mission Control needs
   shaders; NASA Eyes needs 3D.
3. **Verified physics.** Every mechanic ships a test that re-derives it from scratch, independent
   of the level config. That is a stronger correctness story than any hobby competitor and than
   most commercial ones — and it is the reason a teacher could trust the numbers.
4. **The labs are continuous with the flight model.** The Energy Well and Event Horizon labs run
   the game's own `accelAt`/`rk4`/`elements`. PhET's equivalents are separate toys; ours could
   explain a mission the player just flew. (Nobody can copy this quickly — their labs aren't the
   same integrator.)

---

## 4. Where it is exposed

| # | Gap | Evidence |
|---|---|---|
| G1 | **Phones/tablets lose the instrument that is the lesson.** Under 760 px the whole telemetry panel is hidden. | `orbit-academy.html:373` — `@media (max-width:760px){#telemetry{display:none}}` |
| G2 | **No teacher/deep-link surface at all.** No way to link a class to one mission or one lab lesson; no embed; no worksheet; no progress export. | zero matches for `URLSearchParams`/`location.search` in the file |
| G3 | **First impression is prose, not motion.** START TRAINING opens The Journey: ~10 lines of Act I text above the fold before anything is interactive. Competitors open on spectacle. | observed in browser |
| G4 | **Nothing is shareable.** 3★ scores and Δv records exist and can never be compared, posted, or submitted. Juno's whole retention loop is community uploads. | no share/clipboard/replay code |
| G5 | **Accessibility is thin.** 6 `aria-` attributes across 4,859 lines, 0 `tabindex`, no `lang` attribute, one `prefers-reduced-motion` rule, single dark theme, and meaning carried by colour (amber = Δv/thrust, cyan = trajectory). | greps + `README` design-system section |
| G6 | **No design agency.** Every mission hands you a fixed craft; the only creative space is the sandbox. A deliberate pedagogical choice, but it caps replay value against every Tier-1 product. | `LEVELS` schema |
| G7 | **Opening camera frames the goal, not the player.** On M05 the view is scaled to the GEO ring, so the 400 km orbit you must reason about is a hairline on Earth's disc at t=0. | observed in browser |
| G8 | **Onboarding still leans on stacked toasts.** M05 opened with two dense multi-line tips at once — better than nothing, but it is reading, at the moment the player wants to fly. | observed in browser |

---

## 5. Recommended upgrades, ranked by leverage ÷ cost

### Tier A — do these first

**A1 · Deep links and an embed mode.** `?mission=5`, `?lab=well&lesson=3`, `?journey=act3`,
`?basics=2`, plus `&chrome=min` for embedding. Small, self-contained, no physics risk. It
unlocks: teacher assignment ("do this one, ten minutes"), embedding in a lesson page or LMS,
the Field Guide linking *into* the sim instead of only out of it, and shareable references in
any write-up. **This is the single highest-value change in the list** — it is how PhET and NASA
Eyes get distribution, and we currently have none of it.

**A2 · Mobile parity for telemetry.** Replace `#telemetry{display:none}` with a collapsible
bottom strip carrying at minimum ALT / AP / PE (plus the mission's own custom rows — L17's
RESIDUAL/TUG/SIGHT *are* the puzzle). Pair with the roadmap's larger touch targets and
two-finger rotate. Phones are where a 2D orbital game reaches people; Spaceflight Simulator
proved the market and PhET proved the classroom needs it.

**A3 · A playable cold open.** First frame should be flying, not reading. Drop a first-time
visitor straight into *The Fall* with the act prose as a dismissible caption rather than a wall,
and let The Journey screen be where you *return*, not where you start. Keep every word of the
campaign — just stop making it the price of admission. (Directly answers the standing
[[discoverability]] feedback: capability outran intuitiveness; here *narrative* outruns it.)

### Tier B — widen the moat

**B1 · Flight recorder, replay, and a data-driven debrief.** `predict()` already keeps per-step
`ts`/`vs` state arrays; the step loop already accounts thrust and Δv. Serialize a run's burn
schedule (times + Δv vectors, a few hundred bytes), then:
- **replay it** on the result screen — "here is how you flew it";
- **ghost** the 3★ scripted pilot beside it — the tests already contain those pilots;
- **debrief from the player's own data** — "you spent 340 m/s circularizing 12 minutes late;
  at apoapsis it would have cost 190" — which is exactly what Mission Control's debrief does
  and what nothing in Tier 1–4 does at all;
- **encode it in a URL** — now a score is shareable and a teacher can be handed a submission.
This converts a single-player scorebox into a social and assessable artifact.

**B2 · "▶ SHOW IN THE WELL" from every mission result.** Already on the README roadmap; it is
worth more than it looks. It turns the labs from side content into the *explanatory layer of
every mission*, and it is the one capability no competitor can copy quickly, because their
labs are not running the same integrator as their flights.

**B3 · Mission designer + share-a-challenge.** `LEVELS` entries are already pure config. Expose
a guarded JSON editor and `?level=<encoded>`. Teachers author scenarios (KerbalEdu's actual
selling point); students trade challenges (Juno's actual retention loop) — at a fraction of the
engineering cost, because the schema and the validation-by-flight already exist.

### Tier C — breadth and reach

**C1 · New missions that teach something structurally new**, in preference order:
- **low-thrust ion spiral** (Dawn/BepiColombo) — teaches that Δv is not impulsive; genuinely
  rare in games and a natural fit for the warp ladder;
- **bi-elliptic transfer** — the counter-example that shows Hohmann isn't always cheapest;
- **aerobraking** — free Δv from the atmosphere, and the game already has entry corridors;
- **DART/asteroid intercept** — momentum transfer, and a 2020s mission for a campaign that
  currently ends its mission list in the Artemis era.

**C2 · Accessibility pass.** Focus order and visible focus rings, `aria-live` on the telemetry
values, a colour-blind-safe palette variant, an optional high-contrast theme, `lang="en"`, and
extend `prefers-reduced-motion` past the toast animation to the starfield and particles. Beyond
being right, this is a hard procurement gate for school adoption — the audience A1/A2 unlock.

**C3 · Localization scaffolding.** Extract user-facing strings to one table. Not a translation
project — just stop making one impossible. A meaningful share of PhET's global reach is
translations, and this codebase's prose is now its biggest asset.

### Tier D — considered and *not* recommended

- **3D / WebGL.** High cost, real risk to the zero-friction advantage (G2's Chromebooks), and
  little pedagogical return — a 2D orbit plane is *clearer* than a 3D one for the concepts taught.
  If ever, as an optional camera, never as the default.
- **Rocket building.** Chasing KSP and Juno on their own axis, against products with a decade of
  parts catalogues. The fixed-craft choice is a pedagogical strength; the sandbox already vents
  the pressure.
- **True N-body everywhere.** The rails model is a deliberate, documented, tested simplification.
  Replacing it would invalidate every tuned constant in the README's knife-edge table for no
  gain a learner can perceive.

---

## 6. Suggested slice order

1. **A1 + A3** together — one branch, "the front door": deep links, embed mode, playable cold
   open. No physics touched; needs its own suite (`test-routing.js`) asserting every deep link
   lands in the right mode with the right lesson, and that a cold visitor reaches flight in one click.
2. **A2** — mobile telemetry + touch targets. Verify in a real browser at 390–430 px (the resize
   check in this review's session was inconclusive; do it deliberately).
3. **B1** — flight recorder → replay → ghost → debrief → share URL, in that order; each step is
   shippable alone.
4. **B2**, then **C2**, then **C1** as ongoing content.

Per the campaign method that worked: each slice writes the next slice's kickoff, and every new
mechanic ships a test that re-derives its claim independently of the config it is testing.
