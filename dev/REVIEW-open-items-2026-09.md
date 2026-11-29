# Open items after the 22 Sep 2026 review

A full browser review ran on 22 Sep 2026. It played every area at desktop (1440×900) and phone (390×844) sizes in Playwright. The six worst findings were fixed and shipped in `main` @ `76b6e85`. The game artifact was republished and the commit pushed. Everything below is **still open**.

Screenshots are cited by name only. They lived in that session's scratchpad and are gone, so reproduce each item before fixing it.

## 1. Unmerged work: SETTLED 28 Nov 2026

- **1a. Invisible Planet pacing (`c9d54f9`): merged, with aiming restored** (branch `planet-aiming`). `doExpose()` no longer aims; the survey pod carries its own ⟲ ⟳; the telescope starts on a prograde lock (a fixed `att:π/2` had drifted to 2° off Neptune, so an untouched plate won); − / + warp are hidden on the survey; on a phone the evidence graphic goes once read and the mission panel folds at the sighting, which also clears the pod/predict-card overlap.
- **1b. Guided pacing: parked, not merged.** Committed as-is to branch `guided-pacing-wip` (all its known problems are in that commit message). Revisit only if guided pacing proves wanted, and then as opt-in.

## 2. Confusing flows — FIXED 28 Nov 2026 (branch `flows-and-visuals`, commit `e2d1c88`)

Every item below was fixed and pinned by a test. Kept for the record.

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

## 3. Visuals — FIXED 28 Nov 2026 (branch `flows-and-visuals`, commits `06bc47d`, `8ee6212`)

Every item below was addressed; the title also gained a new hero backdrop. One partial: the desktop cannon's shots are still small at full-globe zoom, but each landing is now marked with its distance.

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
