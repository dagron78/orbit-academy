# Kickoff: Per-Mission Spacecraft Sprites for Orbit Academy

You are picking up a task on an existing, working project. Read this whole document,
then read `~/Games/README.md` (the project handoff doc) before writing any code.

## Context in one paragraph

`~/Games/orbit-academy.html` is a finished, physics-verified orbital-mechanics game:
one self-contained HTML file, 13 levels recreating real NASA/SpaceX missions on real
Newtonian gravity. The ship is currently a generic ~16 px triangle drawn in
`drawShip()`. Your job is to replace it with historically accurate, procedurally
drawn 2-D spacecraft — a different vehicle per mission. **You are not changing any
gameplay, physics, or level logic.**

## The task

Add a `SHIPS` sprite module and wire it into `drawShip()`.

### Interface contract (follow exactly)

1. New section `/* ==== SHIPS ==== */` placed just above the `CAMERA & RENDER`
   banner. Shape:

   ```js
   const SHIPS = {
     'apollo-csm': { len: 30, engineX: -15, build(){ /* returns {paths:[{p:Path2D,fill,stroke}...]} */ } },
     ...
   };
   ```

   - Local frame: **+x is the nose / thrust axis**, origin ≈ center of mass,
     y symmetric. Total length ≈ `len` px (26–36 px; sprites render at fixed screen
     size regardless of zoom — that's existing behavior, keep it).
   - `engineX`: x-offset where the existing thrust flame should anchor
     (today it's hardcoded at −7; make `drawShip` use the sprite's value).
   - Precompute `Path2D` objects **once** (lazy-build on first use is fine). The ship
     draws every frame at 60 fps — no per-frame allocation or path construction.

2. Each level config gets one new key: `ship:'<sprite-key>'`. Add nothing else to
   LEVELS. Missing/unknown key ⇒ fall back to the current triangle (keep that code).

3. Keep untouched: the flame flicker effect (just re-anchor it), the cyan/orange
   prograde–retrograde tick markers around the ship, ship rotation
   (`ctx.rotate(-S.att)` — your +x nose then points the right way automatically).

### Vehicle assignments and visual notes

Palette: stay within the existing tokens — hull `#e8f0fc`, outline `#8fa8cc`,
accents sparingly: amber `#ffb457`, cyan `#5fd0ff`, plus muted golds/greys for foil
and radiators. Silhouette accuracy > detail; these read at ~30 px. Search the web
for reference imagery if useful.

| Level | `ship` key | Vehicle | Silhouette essentials |
|---|---|---|---|
| 0 tutorial, 13 sandbox | *(none — keep triangle)* | training vessel | — |
| 1 Freedom 7 | `mercury` | Mercury capsule + retro pack | small truncated cone, corrugated afterbody, red escape-tower stub optional |
| 2 Falcon 1 | `falcon1` | Falcon 1 second stage | slim white cylinder, single small Kestrel bell, interstage ring |
| 3 ISS band | `soyuz` | Soyuz | sphere + descent bell + cylinder service module, two short solar wings |
| 4 Chandra | `chandra` | Chandra X-ray Observatory | long tapered tube (mirror shade), two swept solar panels |
| 5 SES-8 | `comsat` | GEO comsat | boxy bus, two large multi-segment solar wings, small dish |
| 6 Demo-2 | `crew-dragon` | Crew Dragon + trunk | gumdrop capsule, white trunk with fins, dark solar-skin band |
| 7 Splashdown | `crew-dragon` | (reuse) | — |
| 8 Artemis I | `orion` | Orion + ESM | capsule bigger than Dragon's, service module with 4 X-pattern solar arrays |
| 9 Apollo 8 | `apollo-csm` | Apollo CSM | silver cone + long cylinder + big SPS engine bell |
| 10 Apollo 13 | `apollo-stack` | **CSM + LM docked nose-to-nose** (the lifeboat config — historically the point of the level) | CSM cone joined at apex to boxy LM with legs; engine at the LM end? No — thrust axis: the LM DPS pushed the whole stack, so nose (+x) = CSM heat-shield end… simplify: draw the stack with the LM descent engine at −x (flame end); attitude marker unchanged |
| 11 Voyager 2 | `voyager` | Voyager | large parabolic dish face-on ellipse, bus, long RTG boom one side, magnetometer boom other |
| 12 Perseverance | `cruise-stage` | Perseverance cruise stage | flat disc with radial solar ring, aeroshell cone hanging below |

Where a vehicle choice is ambiguous, make the historically defensible call and note
it in your report.

## Hard constraints

- **Do not modify:** the PHYSICS section, any numeric field in LEVELS, objectives,
  `tick`/`fail` functions, PREDICTION, SIM STEP. The README lists knife-edge tuned
  constants — nothing you do should go near them.
- `<meta charset="utf-8">` stays the first line of the file.
- No external assets, fonts, or images — CSP blocks all remote loads. Canvas vectors only.
- Single-file architecture stays; no build step.

## Verification (required, in order)

```bash
cp ~/Games/orbit-academy.html ~/Games/orbit-academy.html.bak   # before editing
cd ~/Games/dev
python3 extract-core.py        # regenerates core.js; also proves your edits didn't break the anchors
node --check core.js           # syntax gate on the extracted core
node test-play.js              # MUST print: ALL PASS
```

Then visual QA: open `~/Games/orbit-academy.html` in a browser and start each
mission (missions unlock sequentially, but you may temporarily set
`localStorage['orbit-academy-v1']` unlocked=13 in devtools — don't ship code changes
for this). Check: sprite reads clearly at default zoom, nose points prograde when
Q-locked, flame anchors at the engine, no frame-rate stutter at max warp on level 12.

## Delivery

1. Updated `~/Games/orbit-academy.html` (remove the .bak once tests + QA pass).
2. Do **not** republish the hosted artifact — Charlie or the original session will
   review first. (If asked to: pass url
   `https://claude.ai/code/artifact/f6567131-f21e-42ce-a07a-331b0436c19d` to the
   Artifact tool so the existing link updates.)
3. Report: which sprites you drew, any vehicle-choice judgment calls, test output,
   and anything in this spec that turned out to be wrong — flag it rather than
   silently working around it.
