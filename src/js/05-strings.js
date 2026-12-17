/* ============================== STRINGS ==============================
   Slice 5's second half. This is NOT a translation project and does not pretend to be one —
   there is no locale switch, no plural machinery and no second language. What it is: the
   point at which translating this game stops being impossible.

   The thing worth knowing about this codebase is that most of its prose was ALREADY
   extracted, because most of its prose is data. Level briefings live in `LEVELS`, act prose
   in `JOURNEY.ACTS`, tooltips in `EXPLAIN`, scientist cards in `JRNL.DATA`, and the three
   labs' lessons in their own `LESSONS` arrays. What was NOT anywhere findable was the
   chrome — the ~50 strings the interface itself speaks, written inline at the point of use
   and reachable only by grep. `STR` is those.

   `STR.f()` is the part that matters more than the table. A translator cannot do anything
   with `'Time warp limited to '+warp+'×'` — the word order is welded into the source. With
   `{n}` in the string, they can move it. Every interpolated string here is a template for
   that reason, not for tidiness.

   `STRINGS` below names all seven sources in one place, so "where does the text live" has a
   single answer. test-access.js walks it and requires that no user-facing string in the
   script escapes it. */
const STR={
  // --- mission chrome ---
  freeFlight:'Free flight — no objectives',
  freeFlightObj:'Free flight — explore the Earth–Moon system',
  orbitOf:'ORBIT · {body}',
  sayMuzzle:'Muzzle speed {v} kilometres per second',
  flightTip:'FLIGHT TIP — {tip}',
  missionComplete:'Mission Complete',
  missionFailed:'Mission Failed',
  dvUsed:'Δv USED', dvRemaining:'Δv REMAINING', starTarget:'★★★ TARGET', missionTime:'MISSION TIME',
  noEngine:'NO ENGINE — GRAVITY DOES THE FLYING',
  dvBudget:'Δv BUDGET {dv} m/s',
  starsUnder:' · ★★★ under {dv} m/s',
  /* Two sim notes, because there are two sims. The drag variant's altitude is formatted from
     the level's own atm.top at render time — there is no literal here to drift from. */
  simNotes:'SIM NOTES — 2-D orbital plane · Earth held inertially fixed · circular moon/planet orbits · no drag. Gravity, velocities and Δv are real.',
  simNotesDrag:'SIM NOTES — 2-D orbital plane · Earth held inertially fixed · circular moon/planet orbits · atmospheric drag IS modelled on this mission, below {top} km. Gravity, velocities, drag and Δv are real.',
  progress:'{earned} / {possible} stars · every lesson and mission open · flown in order is the story',
  // --- flight events ---
  warpLimited:'Time warp limited to {warp}× while burning',
  warpEasing:'Warp easing for the maneuver node',
  warpAtmo:'Atmosphere below — time warp eased so the air stays flyable',
  propellantOut:'Propellant depleted — coasting on physics alone',
  camera:'Camera: {name}',
  recentered:'⌖ Camera recentered on {name}',
  tip:'✦ TIP — {msg}',
  // --- collapsible panels ---
  collapse:'Collapse panel', expand:'Expand panel',
  objCount:'OBJECTIVES {done}/{total}',
  // --- maneuver node ---
  nodeNoPath:'No trajectory to plan against yet.',
  nodeCleared:'Node cleared',
  nodePlaced:'⦿ Node at {type} {alt} — [ ] prograde · ; \' radial · J align · N next',
  nodeDone:'Maneuver executed — node complete',   // .toast.good draws the ✓
  // --- the replay panel ---
  thisRun:'THIS RUN', ghostRun:'GHOST',
  linkToRun:'🔗 LINK TO THIS RUN', linkCopied:'✓ LINK COPIED',
  linkCopiedToast:'Link copied — {what}',
  linkBriefing:'it opens this briefing', linkLesson:'it opens this lesson',
  linkRace:'whoever opens it races this flight',
  saveCopied:'✓ COPIED', saveCopiedToast:'Save code copied — paste it into SAVE CODE on another browser or device',
  saveLoaded:'Save code loaded — this browser now has that progress', saveBad:'That is not an Orbit Academy save code',
  saveCodeAcct:'Or move progress by hand with a save code:',
  acctNote:'Sign in to keep your progress on every device:',
  acctSignedIn:'Signed in as {name} — progress saves to your account',
  acctWelcome:'Signed in as {name} — progress merged and saved', acctCreated:'Account {name} created — your progress is in it',
  acctOut:'Signed out — this browser’s progress was cleared (it is safe in your account)',
  acctOffline:'Could not reach the account server — progress is still saved in this browser',
  nothingToShare:'Nothing to share — this run had no burns.',
  // --- the energy well's state line ---
  energyRising:'▲ engine adding energy — TOTAL rising',
  energyFalling:'▼ engine removing energy — TOTAL falling',
  energyLocked:'🔒 engine off — TOTAL locked, buckets just trade',
  // --- journal & journey ---
  journalAdded:'📖 Journal — {name} added',
  actComplete:'★ ACT {roman} — {title} · COMPLETE',
  campaignComplete:'✦ A Brief History of Falling — complete.',
  wandFlipLive:'◐ CHANGE YOUR STANDPOINT is live — bottom left',
  // --- the survey (L17) ---
  surveyFound:'◎ NEPTUNE — found within {miss}° of your sight line.',
  surveyNoise:'No firm anomaly yet — let the RESIDUAL climb clear of the noise before you call a discovery.',
  surveyMiss:'Empty sky — your sight was {miss}° off. The observation is held. Turn the telescope with A / D, ← / →, or the ⟲ ⟳ buttons and try again.',
  surveyMiss2:'Empty sky again — {miss}° off. The mass is level with you, off to one side, and on the slower outer track. The dashed hint line shows that direction.',
  // --- display & access ---
  paletteSet:'Palette: {label}',
  motAuto:'FOLLOW MY SYSTEM', motAutoNote:'whatever this device already asks for',
  motReduce:'REDUCED', motReduceNote:'no drifting starfield, no pulsing, no animated replay',
  motFull:'FULL', motFullNote:'everything moves',
  // --- spoken only: these reach the live region and nothing else ---
  sayMission:'{tag} — {name}. {first}',
  sayObjective:'Objective met — {label}',
  sayDvLow:'Delta-v low — {dv} metres per second remaining',
  sayNodePlaced:'Maneuver node placed at {where}, {alt}',
  sayNodeCleared:'Maneuver node cleared',
  sayNodeDv:'Node delta-v {total} metres per second, {pro} prograde, {rad} radial',
  sayPalette:'Palette {label}', sayMotion:'Motion {label}',
  sayApoapsis:'apoapsis', sayPeriapsis:'periapsis',
  // --- first-use hints ---
  hintExplain:'press ? and every control and readout — AP, PE, Δv, all of them — will explain itself',
  hintDv:'Δv, “delta-v” — change in velocity: your fuel, measured as the total speed it can still buy you',
  hintKepler:'press K to shade the equal areas your orbit sweeps — Kepler’s second law, live',
  hintNode:'click your cyan path to place a maneuver node — plan the burn, then fly it',
  hintTwist:'on touch: drag to pan, pinch to zoom, and twist two fingers to turn the ship',
  hintJourney:'your training is now a story — START TRAINING opens THE JOURNEY, six acts from a falling apple to a black hole',
  hintComet:'this level alone reaches 25,000,000× — hold . until the warp readout stops climbing, and scroll to zoom out',
  hintRival:'the hollow ○ is your rival — where the run you are racing was at this same mission clock',
  // --- the live rival (debt R7) ---
  rivalTag:'RIVAL', rivalBestTag:'YOUR BEST',
  bfGhostNote:'⚑ A SHARED RUN IS LOADED — you fly this mission against its ghost',
  // --- the well replay (SEE IT IN THE WELL, Payoff P3) ---
  wellRepTag:'YOUR FLIGHT', wellRepStep:'WELL REPLAY',
  wellRepBody:'This is the run you just flew, re-flown from its burn schedule through the same '+
    'physics and dropped into the energy well. The marble is your ship. While it coasts, the '+
    'amber and blue bars only <b>trade</b> — but each of your <b class="hot">{n} burn(s)</b> '+
    '({dv} m/s in all) moves the cyan TOTAL line itself.',
  wellRepThird:'One more honest wrinkle: the <b>{name}</b> also pulled on you. This funnel is '+
    'Earth’s two-body well, so where TOTAL moves with <i>no</i> burn, that is a third '+
    'body doing work the funnel cannot draw.',
  /* P6: on a drag level the engine-silent mover is the AIR, not a third body — the lock
     note must not lie about which (the §2.5-of-Payoff convention, extended to drag). */
  wellRepDrag:'One more honest wrinkle: this mission flew through an <b>atmosphere</b>. '+
    'Where TOTAL <i>falls</i> with no burn, that is drag handing your energy to the air — '+
    'the funnel cannot draw the air, but the meter shows the theft.',
  wellRepHint:'follow the cyan TOTAL line in the ENERGY METER — it steps up at each burn and holds through every coast.',
  wellRepMeterSub:'your flight’s energies, live from the replay',
  wellRepDone:'REPLAY COMPLETE — ↺ flies it again · EXIT returns to your result.',
  energyThird:'◐ TOTAL moving with no burn — a third body is doing the work',
  energyDrag:'◐ TOTAL moving with no burn — the atmosphere is taking the energy',
  /* --- the workshop: the mission designer (Payoff P5) --- */
  wsFName:'MISSION NAME', wsFAlt:'START ALTITUDE', wsFDv:'Δv BUDGET',
  wsFS3:'★★★ UNDER', wsFS2:'★★ UNDER', wsFGoal:'GOAL {n}',
  wsGoalAp:'reach an apoapsis above', wsGoalPe:'reach a periapsis above',
  wsGoalBand:'hold altitude between', wsGoalEcc:'round the orbit off, eccentricity under',
  wsObjAp:'Raise the high point (AP) above {a} km', wsObjPe:'Raise the low point (PE) above {a} km',
  wsObjBand:'Hold your altitude between {a} and {b} km',
  wsObjEcc:'Round the orbit off — hold eccentricity under {a}',
  wsBadName:'A mission needs a name — letters, digits, spaces and dashes, up to {hi} characters.',
  wsBadAlt:'START ALTITUDE must be between {lo} and {hi} km.',
  wsBadDv:'Δv BUDGET must be between {lo} and {hi} m/s.',
  wsBadStars:'★★★ UNDER must be at least 1 m/s, no more than ★★ UNDER, and both inside the Δv budget.',
  wsBadGoalN:'A mission needs between 1 and {hi} goals.',
  wsBadGoal:'GOAL {n}: {what} must be a number between {lo} and {hi}.',
  wsBadBand:'GOAL {n}: the band needs its low value first and must be at least {w} km wide.',
  wsBadWon:'Every goal is already met on the starting orbit — that is a mission finished before it is flown.',
  wsDraft:'Not verified yet. Press VERIFY and the workshop will try to fly this mission.',
  wsFixFirst:'Fix what is listed above, then press VERIFY.',
  wsVerdictOk:'✓ FLYABLE — a reference pilot completed this on {dv} m/s of your {budget} m/s budget. '+
    'That is a measured flight through this game’s own integrator, not an opinion. 🔗 LINK is live.',
  wsVerdictNo:'✕ NOT FLYABLE — the workshop flew {n} reference profiles and none completed this mission. '+
    'That is not a proof of impossibility; it is the workshop refusing to publish what it cannot fly.',
  wsMetaDraft:'🔗 LINK opens when a reference pilot completes the mission',
  wsMetaOk:'reference flight {dv} m/s · the link carries the mission and its proof',
  wsLinkLevel:'whoever opens it flies this mission',
  wsTag:'DESIGNED IN THE WORKSHOP',
  wsBriefPhys:'A mission designed in the Workshop. You begin on a circular orbit {alt} km above the Earth '+
    'with {dv} m/s of Δv, and nothing else in the sky — no Moon, no rails, just you and the planet. {goals}',
  wsBriefHist:'Every mission in this academy is validated by being flown — scripted pilots fly every one '+
    'and re-derive each claim. A designed mission is held to the same standard: this one carries the burn '+
    'schedule of a reference flight that completed it, and the game re-flew that schedule before letting you in.',
  wsBriefTip:'A reference pilot completed this on {ref} m/s, and that run is your ghost — the hollow ○ is '+
    'where it was at this same mission clock.',
  wsBriefTipDraft:'A draft, test-flown from the Workshop. Nothing about it is proven yet.',
  wsFact:'Designed, proven, flown. A mission is only worth sharing once somebody has actually flown it.',
  wsRefPilot:'THE REFERENCE PILOT', wsRefTag:'REFERENCE', wsRemoveGoal:'Remove goal {n}',
  hintWorkshop:'design a mission, then press VERIFY — the workshop flies it before it will let you share it',
  /* `{name}` substitution. Unknown keys are left in place rather than blanked, so a mistyped
     placeholder shows up on screen as `{tpo}` instead of vanishing silently. */
  f(k,v){ const s=this[k]; if(typeof s!=='string') return String(k);
    return s.replace(/\{(\w+)\}/g,(m,n)=>(v&&v[n]!==undefined)?String(v[n]):m); },
};
/* Every home of user-facing text, named once. A translator starts here; so does the suite. */
const STRINGS={ chrome:()=>STR, missions:()=>LEVELS, journey:()=>JOURNEY.ACTS, explain:()=>EXPLAIN,
  journal:()=>JRNL.DATA, well:()=>WELL.LESSONS, horizon:()=>HOLE.LESSONS, wanderer:()=>WAND.LESSONS,
  signals:()=>SIGNALS };

