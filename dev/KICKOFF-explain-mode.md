# Kickoff: "Explain Mode" — hover-to-learn tooltips + a linked reference doc

You are picking up a task on an existing, working, physics-verified project. Read this
whole document, then read `~/Games/README.md` (the handoff doc) before writing any code.
Do **not** change gameplay, physics, level configs, or any tuned constant.

## First, establish a clean baseline

There is a git repo at `~/Games` but the working tree is dirty — a previous session's
Energy Well Lab work is uncommitted. Before you touch anything:

```bash
cd ~/Games && git status
cd dev && python3 extract-core.py && node test-play.js && node test-well.js
#   expect: ALL PASS   and   WELL: ALL PASS
git -C ~/Games add -A && git -C ~/Games commit -m "Baseline before explain mode"
```

Do your work on a branch (`git checkout -b explain-mode`). This project has had two
sessions clobbering one un-versioned file before; don't repeat that.

## What we're building, in one paragraph

A player-toggleable **Explain Mode**. When it's on, hovering (or tapping, on touch) any
labelled control or piece of telemetry — the THRUST button, the `AP` readout, the Δv bar,
the WARP control — pops a small box with a one-sentence plain-language explanation and a
**"Learn more →"** link. The link opens **one** reference document (call it the *Field
Guide*) scrolled to the section for that term. Explain Mode is off by default, toggled from
a button, and the choice persists across sessions. When it's off, nothing about the game
changes.

## The design that makes this not-drift: one registry, two consumers

The tooltip text and the Field Guide **must not** be able to disagree. Build a single source
of truth and derive both from it — exactly how `vehicles.html` is generated from the game's
`SHIPS` module (see `dev/build-vehicles.py`; copy that pattern).

Put a registry in the game, in a new `/* ==== EXPLAIN ==== */` section (suggested location:
just below `SAVE`, so it's available everywhere; it's pure data, no DOM):

```js
const EXPLAIN = {
  alt:      { term:'Altitude',     anchor:'altitude',
              tip:'Your height above the surface of the body you’re orbiting — not your distance from its centre.' },
  ap:       { term:'Apoapsis',     anchor:'apsides',
              tip:'The high point of your orbit. Raising it means burning prograde at the opposite side.' },
  pe:       { term:'Periapsis',    anchor:'apsides',
              tip:'The low point of your orbit. If it dips into the atmosphere, you come down.' },
  ecc:      { term:'Eccentricity', anchor:'eccentricity',
              tip:'How stretched the orbit is. 0 is a perfect circle; approaching 1 is a long ellipse; 1+ escapes.' },
  dv:       { term:'Delta-v (Δv)', anchor:'delta-v',
              tip:'Your fuel budget, measured as the total change in velocity you can still make. Every burn spends it.' },
  thrust:   { term:'Thrust',       anchor:'thrust',
              tip:'Fires the engine along the way the ship points. Hold SHIFT for 10% fine control.' },
  prograde: { term:'Prograde lock',anchor:'prograde-retrograde',
              tip:'Points the ship along its velocity, so a burn speeds you up and raises the far side of the orbit.' },
  // ...retrograde, warp, focus, period, vel, soi, and one entry per per-level HUD row.
};
```

- `anchor` is the Field Guide section `id` this term links to. Several terms may share one
  anchor (AP and PE both point at "apsides") — that's fine and expected.
- Keep `tip` to one or two sentences, second person, plain language. No math the player
  hasn't met. These are the same voice as the mission briefings.
- Non-ASCII (Δ, →, °) as `\u….` escapes in the JS **or** literal UTF-8 — either is fine, the
  file is UTF-8, but keep `<meta charset="utf-8">` as line 1 (see README gotcha).

The Field Guide's long-form prose lives **outside** the game — in a companion data file the
build script reads (mirror how `dev/build-vehicles.py` holds the vehicle prose). Each entry
extends its registry term with a few paragraphs. The build script emits `~/Games/field-guide.html`
with one `<section id="<anchor>">` per anchor. Because both the tooltip's link target and the
doc's section ids come from the same `anchor` values, they cannot drift.

**You choose the order** — write the Field Guide first and wire tooltips to its anchors, or
stub the anchors and wire first then fill prose. Either is fine; the registry is the contract
that lets you do them independently.

## Interface contract (follow exactly)

### 1. Tagging existing elements
Add a `data-explain="<key>"` attribute to the elements that should be explainable. Do this on
the **existing** DOM/generation code — don't restructure the HUD.

- **Bottom-bar buttons** (`~line 208`): `#thrustBtn`, `#proBtn`, `#retBtn`, `#fineBtn`,
  `#focusBtn`, `#warpUp`/`#warpDn` (tag the WARP label/value), `#dvPod` (the Δv bar).
- **Telemetry rows**: these are **regenerated every ~140 ms** by `UI.updateHud()`
  (`~line 1631`, `$('telTable').innerHTML = rows.map(...)`). Tag them **in that row builder**,
  not once in the DOM — add `data-explain` to the label `<td>` keyed off the row label
  (`ALT→alt`, `AP→ap`, …). Include the per-level extra rows from `L.hud(S,L)` where a
  registry key exists; skip silently where none does.

### 2. The tooltip layer
One floating element, e.g. `#explainTip`, appended once. A single delegated handler
(`mouseover`/`mouseout`, plus `focusin` for keyboard, plus a tap path for touch) walks up from
`event.target` to the nearest `[data-explain]`, looks the key up in `EXPLAIN`, fills term + tip
+ a `<a>` to `` `${DOCS_URL}#${anchor}` ``, and positions the box near the element (clamp to
viewport). Hide on mouseout / Escape / tap-away.

- **Pointer-events gotcha:** the HUD layers (`.hud`, incl. `#telemetry` and `#bottomBar`) are
  `position:fixed; pointer-events:none;` by design, with only specific children set to `auto`.
  Telemetry cells currently receive **no** pointer events, so hover won't fire on them.
  Gate this behind the mode: when Explain Mode is on, add a `body.explain` class and, scoped
  under it, set `pointer-events:auto` on `[data-explain]`. Don't make anything hoverable when
  the mode is off.
- The tooltip itself must be `pointer-events:auto` and stay open while the cursor is over it,
  so the "Learn more" link is clickable (small hide-delay or hover-intent).
- Give explainable elements a subtle affordance only while `body.explain` is on (e.g. a dotted
  underline / faint ring) so the player can see what's hoverable. Keep it within the existing
  token palette (`--cyan`, `--dim`, `--line`).

### 3. The toggle + persistence
- Add one boolean to the `SAVE` schema alongside `muted`: `explain:false`. Load/store exactly
  as `muted` is handled. Bump nothing else in the schema.
- Add a toggle control. Minimum: a button in the bottom bar next to `#muteBtn` (a "?" glyph,
  pressed state styled like the mute toggle). Reflect state with `aria-pressed`. Nice-to-have:
  also expose it on the title and pause screens, and a keyboard shortcut (check `INPUT` for a
  free key — don't collide with A/D/Q/E/W/F/R/,/./X/SHIFT/ESC).
- Toggling flips `SAVE.data.explain`, stores, toggles `body.explain`, and hides any open tip.

### 4. The Field Guide document (`~/Games/field-guide.html`)
- One self-contained page, same visual system as `vehicles.html` (dark console theme, mono
  display + sans body, the `:root` tokens). Reuse that page's structure as a starting point.
- One `<section id="<anchor>">` per anchor, each with a heading and a few paragraphs. Sections
  ordered pedagogically (altitude → apsides → eccentricity → Δv → thrust → prograde/retro →
  Oberth/warp → SOI …), not alphabetically.
- `:target { }` highlight so the linked-to section is obvious when arrived at via `#anchor`.
- A table of contents at top linking to each section. `scroll-behavior:smooth`,
  `scroll-margin-top` so anchored sections aren't hidden under any sticky header.
- Generated by a new `dev/build-field-guide.py` (model it on `build-vehicles.py`): reads the
  prose data file, emits the HTML. Re-runnable; note it in the README.

### 5. Where the link points (`DOCS_URL`) — one decision to make
The game and the Field Guide are separate pages, so the link needs a base:
- **Local play** (`file://`): a relative `field-guide.html#anchor` works and opens alongside.
- **Hosted artifact:** the game is one artifact and the guide another; a relative link won't
  resolve to the guide's artifact URL.

Recommended: a single `const DOCS_URL = 'field-guide.html';` constant, links open in a new tab
(`target="_blank" rel="noopener"`). For the hosted build, that constant is swapped for the
guide's published artifact URL. Put the constant in one obvious place and call it out in your
report so Charlie can set it when/if the guide is published. Don't hard-code an artifact URL
you don't have.

## Hard constraints

- **Do not modify:** the PHYSICS section, any numeric field in LEVELS, objectives,
  `tick`/`fail`, PREDICTION, SIM STEP, the tuned constants in the README table, or the Energy
  Well Lab internals. This feature is presentation only.
- `<meta charset="utf-8">` stays the **first line** of the HTML (README gotcha — mojibake
  otherwise).
- Single-file game, no build step for `orbit-academy.html`; no external assets/fonts/images
  (CSP blocks remote loads — the Field Guide link opening in a new tab is fine, it's a
  navigation, not a fetch).
- The HUD updater runs at ~8 Hz and objective `test()`s run every substep — your hover handler
  must not add per-frame or per-substep work. Tagging in the row builder is cheap; keep it so.
- Off by default. With Explain Mode off, the game is byte-for-behaviour identical to today.

## Verification (required, in order)

```bash
cp ~/Games/orbit-academy.html ~/Games/orbit-academy.html.bak   # before editing
cd ~/Games/dev
python3 extract-core.py        # regenerates core.js; proves the anchors still parse
node --check core.js
node test-play.js              # MUST print: ALL PASS
node test-well.js              # MUST print: WELL: ALL PASS   (main-loop / DOM coverage)
python3 build-field-guide.py   # emits ../field-guide.html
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

Then visual QA in a browser (missions unlock sequentially; you may set
`localStorage['orbit-academy-v1']` unlocked in devtools for testing — don't ship that):
toggle Explain Mode on/off; confirm tooltips appear on buttons **and** telemetry cells, the
"Learn more" link opens the Field Guide at the right section, the tip is clickable without
vanishing, nothing is hoverable when the mode is off, the toggle state survives a reload, and
touch shows tips on tap. Remove the `.bak` once tests + QA pass.

## Delivery

1. Updated `~/Games/orbit-academy.html`, new `~/Games/field-guide.html`, new
   `dev/build-field-guide.py` and its prose data file. Commit on your branch.
2. Do **not** republish either hosted artifact — Charlie reviews first. (The game artifact is
   `f6567131-…`; if a Field Guide artifact is created, report its new URL so `DOCS_URL` and the
   README can be updated.)
3. Update the README (new EXPLAIN section, the build step, the `DOCS_URL` decision) and the
   memory file.
4. Report: the final term list, doc-first vs wiring-first and why, the `DOCS_URL` decision, test
   output from **both** suites, and anything in this spec that turned out wrong — flag it rather
   than silently working around it.
