# Open items after the 22 Sep 2026 review

A full browser review ran on 22 Sep 2026. It played every area at desktop (1440×900) and phone (390×844) sizes in Playwright. The six worst findings were fixed and shipped in `main` @ `76b6e85`. The game artifact was republished and the commit pushed. Everything below is **still open**.

Screenshots are cited by name only. They lived in that session's scratchpad and are gone, so reproduce each item before fixing it.

## 1. Unmerged work: decide before anything else

### 1a. Invisible Planet pacing: `c9d54f9`
This commit is on the local branches `improve-invisible-planet-pacing` and `paced-mission-guides`. It is not pushed and not merged. It merges cleanly onto `main` and the suite passes.

- **Blocker: the game aims the telescope for the player.** `doExpose()` sets `S.att=atan2(S.y,S.x)` on the "AIM AWAY FROM THE SUN" press. The mission is then won by pressing one button four times, which took 29 s in the browser. Yet the win text says "You chose where to look." Keep the held clues and the evidence card, but restore player aiming with a graded miss.
- On phone, `#surveyPod` covers the mission panel's PREDICT FIRST card and hides its third answer.
- The level forces 25,000,000× warp inside `step()`, but the − and + warp buttons stay visible and do nothing.

### 1b. Guided pacing: uncommitted in `~/Games`
This work adds `GUIDE`, `#missionGuide` and `dev/test-guided-pacing.js`. Its author should decide whether guided pacing is wanted at all.

- Unfinished: 4 of its own checks fail (L5, L18, L19, L20 don't finish within 5 min). It also breaks the access, finale, replay, routing and tutorial suites.
- **Data-loss bug:** `endLevel(true)` returns early until FINISH MISSION is pressed. A player who wins and then leaves through pause → MISSIONS loses the stars and the unlock. The same early return crashes `showResult` in finale and replay.
- It is on by default for every LAUNCH. Guided pacing should be opt-in.
- The M8 guide waits for a Moon lead of 138.5°, but the briefing says ≈131°. The per-mission plans are hard-coded by `n`, with their own magic numbers, and will drift from the mission definitions.
- ALIGN and the M18 pitch mode fly the player's decisions for them, the same concern as 1a.

## 2. Confusing flows
- **Journey order.** START FLYING (new player) opens Newton's Cannon, but the Journey's first stop is The Wanderer, so NEXT STOP then points backwards. `basicsBtn`'s own comment says to avoid exactly this.
- **Journey return path.** A mission launched from the Journey has no route back to it. The result screen on a fail, and the pause screen's MISSIONS button, both go to the mission grid, and the grid has no Journey button. Meanwhile the briefing's MISSIONS button (`bfBackBtn`) opens the Journey when the briefing came from there.
- **Flight School result.** The result text says "Mission 01 awaits" while the button says NEXT STOP · The Comet.
- **Cannon step 2.** The step never says how far counts. `CANNON.FAR` is 1,000 km.
- **Workshop default mission.** Goal "eccentricity under 0.02" is already met at launch.
- **Labs.** NEXT is enabled before a PREDICT FIRST card is answered.
- **Energy Well meter.** HEIGHT is measured from the ground (`PE−PHI0`) but TOTAL from infinity, so MOVING 27.4 + HEIGHT 7.7 sits beside TOTAL −27.4.
- **Journal.** The Galileo and Newton locked cards show the same hint.
- **Epilogue by link.** `?epilogue` says "You have flown the whole story" next to "0 / 31 stops".
- **Event Horizon lesson 4.** The hint says outside the ISCO; the predict question says inside 3 r_s.
- **Stale counts.** `STR.wsBriefHist` says "all fourteen" missions (there are 19). README's intro says "four-lesson" Gravity Basics (it's two).
- **After the campaign.** The disabled "★ CAMPAIGN COMPLETE" button still looks live, and the title screen still shows "NEW TO ORBITS? START WITH GRAVITY".
- **Result card.** The failure reason sits at the bottom, under the replay block. The debrief's "at apoapsis, 160 km" reads wrong for a burn at the starting periapsis.

## 3. Visuals
- **Title screen.** The Earth and orbiting ship draw behind the tagline and the START button. The Explore buttons don't line up. On phone, the Explore row is clipped at both edges.
- **Desktop cannon.** The shots are tiny, a 928 km arc is about 50 px, drawn over the white polar ice cap. Launch sites for M1 and M18 also sit on the ice cap and read as a glitch.
- **Canvas label collisions:**
  - Pe/Ap markers with the retro marker (M8, sandbox)
  - CA and Ap labels at the Moon (M11)
  - node / PLAN / TARGET labels when zoomed out
  - "YOUR SURVEY ORBIT" over "TELESCOPE" (M17)
  - "(YOU)" over "MARS" (Wanderer)
  - the ship sprite over the Earth and L1 labels
- **FOCUS readout.** Shows "SUNC" on the sun-centred missions (M12, M16, M17, M22). `focusName()` has no `'sunc'` case.
- **Raw numbers for beginners.** PE −6,371 km and ECC 1.000 appear on suborbital levels and the cannon.
- **Desktop tip toast.** Covers the Moon (M11) and the ship (M20).
- **Wanderer.** On phone, the star strip is under the lesson card. On desktop, the two caption lines draw under the control bar (`barClear()` is 0 when not narrow).
- **Explain tooltip.** Covers the telemetry rows it explains.
- **M4.** The "TARGET APOGEE" label is clipped behind telemetry.
- **Comet.** Shows its period twice (days and years).
- **Toasts.** Each palette change stacks another one.
- **Workshop on phone.** The TEST FLY button pokes out of its card.
- **`vehicles.html`.** No `<meta name="viewport">`, and no link to or from the game. `dev/vehicles-template.html` has the same problems.

## 4. Environment
- `test-atmo` can't pass on this Mac. It fails byte-identity on floating-point last digits, a known environmental issue whose failure hash is unchanged. Its baseline rows must be re-recorded on the machine that owns the table.
