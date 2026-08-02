# PLAN — "Reach"

**The upgrade programme after the campaign.** Fixed vision; the mutable companion is
`PLAN-STATUS-reach.md`. Written 1 Aug 2026 from `REVIEW-competitive-2026.md`, against
`main` @ `45b1408` with all 13 suites green.

---

## The thesis

*A Brief History of Falling* finished the **content** problem. What remains is a **reach**
problem, and the competitive review names it precisely:

> Orbit Academy teaches better than anything in its landscape and is harder to *get to* than
> almost all of it.

Every product that beat us on distribution beat us on the same four things, none of which are
about physics: you can **link** to it, it works on a **phone**, you can **share** what you did,
and it doesn't **lock anyone out**. PhET's moat is deep links and translations. Juno's retention
is community uploads. NASA Eyes shipped embed customization in June 2026. Mission Control
debriefs your own flight data.

So: six slices that do not add a single new physical law, and one that does.

**The one rule this programme is built on:** *nothing here may cost the zero-friction
advantage.* One file, no build, no account, no WebGL, runs on a locked-down school Chromebook.
That property is why we win Tier 1–2 on access, and it is the first thing a careless slice
would spend.

---

## Ground rules (inherited from the campaign — they worked, keep them)

1. **Every new mechanic ships a test that re-derives its claim from scratch**, independent of
   the config it is testing. A hand-tuned or scripted effect must not be able to pass.
2. **Discoverability ships WITH the feature** — first-use hint at the moment it becomes
   relevant, a visible affordance on anything secretly interactive. Never a manual.
3. **Each slice writes the next slice's kickoff**, self-contained, with baseline commands and an
   explicit "flag what's wrong in this spec, don't silently work around it."
4. **Every slice runs the full suite before shipping** and appends its decisions, new
   load-bearing contracts, and open debts to `PLAN-STATUS-reach.md`.
5. **Never touch the tuned constants** (README's knife-edge table) without re-running `tune.js`.
6. **Artifacts are republished only on Charlie's explicit instruction**, per standing convention.
7. **Count things, don't quote counts.** `ls dev/test-*.js`. Prose counts have drifted twice.

---

## The slices

| # | Slice | Delivers | New suite |
|---|---|---|---|
| 1 | **The Front Door** | Deep links + embed mode + playable cold open (review A1 + A3) | `test-routing.js` |
| 2 | **Hands** | Mobile/tablet parity: telemetry that survives < 760 px, touch targets, two-finger rotate (A2) | `test-mobile.js` |
| 3 | **The Flight Recorder** | Record → replay → 3★ ghost → data-driven debrief → shareable run URL (B1) | `test-replay.js` |
| 4 | **Show In The Well** | Any mission result replays in the Energy Well Lab (B2) | extends `test-well.js` |
| 5 | **Open Doors** | Accessibility pass + string extraction for future translation (C2 + C3) | `test-access.js` |
| 6 | **The Workshop** | Mission designer over the existing `LEVELS` schema + `?level=` sharing (B3) | `test-designer.js` |
| 7 | **New Physics** | Low-thrust ion spiral, bi-elliptic, aerobraking, DART intercept (C1) | extends `test-play.js` |

Slices 1–3 are the programme's spine and should ship in order. 4–7 are independent of each
other and can be reordered by appetite; **5 is the gate for any school adoption** and should not
slip past 6.

### Slice 1 — The Front Door

**Why first:** it is the cheapest change with the largest audience multiplier, it touches no
physics, and slices 3 and 6 both need a URL grammar to put their payloads in. Building it first
means the recorder and the designer inherit routing instead of inventing it twice.

**Deep-link grammar** (read from `location.search` *and* `location.hash` — hash survives static
hosts and SPA wrappers that strip queries):

```
?mission=5              briefing for the mission numbered 5
?mission=5&go=1         skip the briefing, straight into flight
?basics=2               Gravity Basics lesson 2 (the four n:-4..-1 lessons, 1-based here)
?lab=well&lesson=3      Energy Well Lab, lesson 3 (1-based in the URL, 0-based internally)
?lab=horizon&lesson=2   Event Horizon Lab
?lab=wanderer           The Wanderer
?journey                the Journey screen        ?journey=3  scrolled to Act III
?levels ?journal ?epilogue
&chrome=min             embed mode (see below)
```

**The authorization decision, stated once:** *a deep link authorizes the thing it names, and
nothing else.* `?mission=12` opens Mission 12 for a brand-new player — because a teacher
assigning it must not have to talk 30 students through eleven prerequisites — but it does **not**
raise `SAVE.data.unlocked`, so the grid and the Journey still tell the truth about progress.
This is the whole reason the feature is worth having; do not "fix" it later.

**Embed mode (`chrome=min`)** suppresses the returning-player hint and the title-screen
furniture, so an `<iframe>` in a lesson page opens on the thing itself. It must not disable
saving — a student who does the lesson in an embed keeps the star.

**Cold open:** a visitor with no progress should be *flying within one click.* Today START
TRAINING opens ten lines of Act I prose above the fold. After this slice, a first-timer's first
click lands in *The Fall*; the Journey becomes where you **return**, not where you begin.
Returning players (any prior progress) keep today's behaviour exactly. Separately, act prose on
the Journey screen collapses to its opening sentence behind a disclosure, so the **timeline** —
the interactive part — is above the fold. **Not one word of the campaign is cut.**

### Slice 2 — Hands

`orbit-academy.html:373` currently hides the entire telemetry panel under 760 px. The telemetry
*is* the lesson — and on L17 the RESIDUAL/TUG/SIGHT rows *are* the puzzle, so on a phone that
level is presently unsolvable-by-design. Replace with a compact strip (ALT / AP / PE + the
level's own custom rows) that a tap expands. Then the roadmap's touch targets and two-finger
rotate. Verify at 390–430 px in a real browser, deliberately.

### Slice 3 — The Flight Recorder

`predict()` already keeps per-step `ts`/`vs`; `step()` already accounts thrust and Δv. Record a
run as its **burn schedule** (times + Δv vectors + attitude), a few hundred bytes — not a state
dump — so it replays through the game's own integrator and is therefore self-verifying: a replay
that doesn't reproduce the run means the physics moved. Then: replay on the result screen; the
3★ scripted pilot (already in `test-play.js`) as a ghost beside it; a debrief computed from the
player's own numbers ("340 m/s circularizing 12 minutes late; at apoapsis, 190"); and the whole
schedule encoded into a shareable URL. This is the slice that turns a private score into
something a friend can beat and a teacher can collect.

### Slice 4 — Show In The Well

A "▶ SHOW IN THE WELL" button on every mission result, replaying that trajectory in the Energy
Well Lab. Cheap, because the lab already runs the game's own `accelAt`/`rk4`/`elements` — and
uncopyable, because no competitor's teaching lab shares an integrator with its flight model.

### Slice 5 — Open Doors

Focus order and visible focus rings, `aria-live` on telemetry, a colour-blind-safe palette
variant and an optional high-contrast theme (meaning currently rides on amber-vs-cyan), `lang`,
and `prefers-reduced-motion` extended past the toast animation to the starfield and particles.
Then extract user-facing strings to one table — not a translation project, just no longer
making one impossible.

### Slice 6 — The Workshop

`LEVELS` entries are already pure config, and every level is validated by being *flyable*. A
guarded editor plus `?level=<encoded>` gives teachers KerbalEdu's authoring and students Juno's
share loop, at a fraction of the cost. Must refuse to publish a level no pilot can complete.

### Slice 7 — New Physics

In preference order: **low-thrust ion spiral** (Δv is not impulsive — genuinely rare in games,
and the warp ladder already supports the timescale), **bi-elliptic** (the counter-example where
Hohmann loses), **aerobraking**, **DART intercept** (and a 2020s mission for a list that
currently ends in the Artemis era). Each is a `LEVELS` entry plus, for the first two, one new
mechanic; each ships a pilot in `test-play.js`.

---

## Explicitly out of scope

- **3D / WebGL.** Spends the Chromebook advantage for no pedagogical gain; a 2D orbit plane is
  *clearer* for what is taught. If ever, an optional camera — never the default.
- **Rocket building.** Chasing KSP and Juno on their own axis against a decade of parts
  catalogues. Fixed craft is a pedagogical strength; the sandbox vents the pressure.
- **True N-body everywhere.** The rails model is deliberate, documented and tested. Replacing it
  invalidates every constant in the knife-edge table for a difference no learner perceives.
- **Accounts, servers, analytics.** `localStorage` and a URL are the whole backend. Anything
  else costs the zero-friction property this plan exists to protect.

---

## Model routing

Same lesson as the campaign: routing is about **specification quality**, not file count.
Integration-heavy slices (1, 2, 3) want a session that has read the README and this plan.
Well-specified additive slices (5, 7 — and 6 once 1 has landed the URL grammar) hand off cleanly
to a fresh session from a kickoff alone.
