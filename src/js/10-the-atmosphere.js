/* ==== PAYOFF P6 · THE ATMOSPHERE — five graded missions, appended after the story
   levels because missions 1–14 never move. The drag model itself lives in PHYSICS
   (dragAccel, keyed off L.drag); these are the levels that turn it on. The unlock
   chain now walks GRADED levels (endLevel finds the next non-free n), so M14 unlocks
   M18 across the free story levels; SAVE.load migrates the one save value (15) that
   the old arithmetic could have left. ==== */

/* ---- Act IV's opener: the newcomer's question, answered honestly at last. A pad
   start with the drag model ON. THE PAD IS A CONTACT FORCE, NOT A SCRIPT: while the
   rocket has not yet burned, tick() holds it at the pad AND holds the clock at zero —
   so the first delivered thrust is t=0 at setup()'s own state, and a recorded ascent
   re-flies from setup() alone exactly as the replay contract requires (flyRecording
   never runs tick, and never needs to). MET therefore starts at liftoff, which is
   what MET means everywhere rockets fly. The countdown's holds are real state
   checks — attitude vertical, warp at 1× — not theater; max-Q is ½ρv² computed live
   from the model, never a scripted callout. */
{ n:18, name:'At the Launchpad', patch:'🗼', tag:'R-7 · SPUTNIK 1 · USSR · 1957',
  ship:'falcon1',
  central:EARTH_CENTRAL, rails:[], burnupAlt:-1, maxR:5e5,
  drag:{bc:40000,heatMax:1.5e9},
  dv:10800, stars:[9900,10400], accel:0.02, warpMax:25, zoom0:0.5, focus0:'ship',
  predHorizon:2500, predEvery:150, predFloor:2,
  rings:[{r:R_E+200,w:20,label:'TARGET 190–210 km'}],
  setup(){ return {x:0,y:R_E,vx:0,vy:0,att:Math.PI/2-0.35}; },
  // the guidance computer's pitch program: degrees from vertical as a function of height.
  // The reference ascent in test-atmo.js flies exactly this curve and reaches orbit.
  _guide(h){ return 90*Math.min(1,Math.pow(Math.max(h,0)/100,0.6)); },
  objectives:[
   {label:'A clean count, then liftoff — hold W at zero', sticky:true,
    test:(S)=>!!S.flags.lift},
   {label:'Climb out of the air — 140 km, max-Q behind you', sticky:true, needsPrev:true,
    test:(S,L)=>hyp(S.x,S.y)-R_E>=L.central.atm.top},
   {label:'A lasting orbit: periapsis above 190 km, apoapsis under 600', needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      return o.e<1&&o.rp-R_E>=190&&o.ra!==null&&o.ra-R_E<=600;}}],
  tick(S,L){
    const up=Math.atan2(S.y,S.x);
    if(!S.flags.lift){
      // ON THE PAD. The countdown runs on the substeps the pin then erases, so the
      // mission clock stays at T-0 until the engine actually lights.
      const dtc=S.t;
      if(S.dvUsed>0){
        const cdNow=S.flags.cd===undefined?10:S.flags.cd;
        /* W before zero used to be an instant ABORT — a fail at T+0 for doing what the
           objective says, one second early. The engine simply does not light until the
           count reaches zero: the propellant goes back, the pad pin already undid the
           motion, and the count says what it is waiting for. */
        if(cdNow>0.05){ S.dvLeft+=S.dvUsed; S.dvUsed=0;
          if(S.flags.earlyMsg!==(S.flags.hold||'count')){ S.flags.earlyMsg=S.flags.hold||'count';   // once per reason
            UI.toast(S.flags.hold==='aim'?'Not yet — the count is HOLDING until you aim straight up (A/D). The engine lights at zero.':
              S.flags.hold==='warp'?'Not yet — the count is HOLDING until you warp back to 1× (,). The engine lights at zero.':
              'Not yet — T−'+Math.ceil(cdNow)+'. Keep W held down; the engine lights at zero.','warn'); }
          }      // …and on to the count below: holding W must not freeze it
        else {
        S.flags.lift=true;
        UI.toast('LIFTOFF. Straight up through the thick air — the guide column says when to bend.','good');
        return; }                     // this substep already flew free from the pad state
      }
      let cd=S.flags.cd===undefined?10:S.flags.cd;
      let dA=S.att-up; dA=Math.atan2(Math.sin(dA),Math.cos(dA));
      const aimOK=Math.abs(dA)<0.07, warpOK=warpVal()<=1;
      S.flags.hold = (cd<=7&&!aimOK)?'aim' : (cd<=4&&!warpOK)?'warp' : null;
      if(!S.flags.hold) cd=Math.max(0,cd-dtc);
      S.flags.cd=cd;
      S.x=0; S.y=R_E; S.vx=0; S.vy=0; S.t=0;
      return;
    }
    // ASCENT BOOKKEEPING — a handful of multiplies per substep, no allocation.
    const dt=S.t-(S.flags.pt||0); S.flags.pt=S.t;
    const v=hyp(S.vx,S.vy), r=hyp(S.x,S.y), h=r-R_E, atm=L.central.atm;
    const rho=h<atm.top?atm.rho0*Math.exp(-Math.max(h,0)/atm.H):0;
    const q=5e5*rho*v*v;                       // dynamic pressure, Pa (½ρv², SI)
    S.flags.q=q;
    if(q>(S.flags.qPk||0)) S.flags.qPk=q;
    else if(!S.flags.qPass&&v>0.4&&q<S.flags.qPk*0.8) S.flags.qPass=true;
    const heat=5e8*rho*v*v*v;                  // heating proxy ½ρv³, W/m²
    S.flags.heat=heat;
    if(heat>L.drag.heatMax) S.flags.cooked=true;
    const ddv=S.dvUsed-(S.flags.pdv||0); S.flags.pdv=S.dvUsed;
    if(ddv>0){                                 // gravity loss: ∫ g·sinγ dt while burning
      const sinG=v>1e-6?((S.x*S.vx+S.y*S.vy)/r)/v:1;
      S.flags.gloss=(S.flags.gloss||0)+L.mu/(r*r)*Math.max(sinG,0)*dt;
    }
    const dAcc=dragAccel(L,S.x,S.y,S.vx,S.vy); // drag loss: ∫ a_drag dt, burning or not
    if(dAcc) S.flags.dloss=(S.flags.dloss||0)+hyp(dAcc[0],dAcc[1])*dt;
    if(S.flags.qPass&&!S.flags.qMsg){ S.flags.qMsg=true;
      UI.toast('MAX-Q passed at '+Math.round(S.flags.qPk/1000)+' kPa — the air now thins faster than you accelerate. Keep bending toward the horizon.','good'); }
    if(h>atm.top&&!S.flags.airMsg){ S.flags.airMsg=true;
      UI.toast('Out of the air at 140 km. Drag is done; gravity is not — build sideways speed until PERIAPSIS clears 190 km.','good'); }
  },
  hud(S,L){
    const up=Math.atan2(S.y,S.x), h=Math.max(hyp(S.x,S.y)-R_E,0);
    let dA=S.att-up; dA=Math.atan2(Math.sin(dA),Math.cos(dA));
    const rows=[];
    if(!S.flags.lift){
      const cd=S.flags.cd===undefined?10:S.flags.cd;
      rows.push(['COUNT',S.flags.hold==='aim'?'⏸ HOLD — AIM STRAIGHT UP (A/D)':
        S.flags.hold==='warp'?'⏸ HOLD — WARP TO 1× (,)':
        cd<=0.05?'🟢 GO — HOLD W':'▶ T−'+String(Math.ceil(cd)).padStart(2,'0')]);
    } else rows.push(['COUNT',S.flags.qPass?'🔥 MAX-Q PASSED':'🔥 ASCENT']);
    rows.push(['PITCH',Math.round(Math.abs(dA)/DEG)+'° · GUIDE '+Math.round(L._guide(h))+'°']);
    rows.push(['MAX-Q',((S.flags.q||0)/1000).toFixed(1)+' kPa'+
      (S.flags.qPk?' · PEAK '+(S.flags.qPk/1000).toFixed(0):'')]);
    rows.push(['GRAVITY LOSS',Math.round((S.flags.gloss||0)*1000)+' m/s']);
    rows.push(['DRAG LOSS',Math.round((S.flags.dloss||0)*1000)+' m/s']);
    rows.push(['HEATING',Math.min(999,Math.round((S.flags.heat||0)/L.drag.heatMax*100))+'% OF LIMIT']);
    return rows;
  },
  fail(S,L){
    if(S.flags.cooked) return 'Burned up at '+Math.round(hyp(S.x,S.y)-R_E)+' km — too fast while the air was still thick. That is the shallow edge of the corridor: climb longer before you chase speed, and watch HEATING.';
    if(S.flags.lift&&S.t>10&&hyp(S.x,S.y)-R_E<0.05) return 'Down on the ground '+Math.round(S.t)+' seconds in. Sideways speed is what keeps you up — follow the GUIDE pitch and do not stop burning until periapsis clears 190 km.';
    if(S.flags.lift&&S.dvLeft<=0){ const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      // dry with the low point still inside the air = doomed, however high you are now
      if(o.rp-R_E<L.central.atm.top)
        return 'Dry tanks, short of orbit — gravity collected the whole way up. Too steep pays gravity: bend toward the horizon earlier (the GUIDE column is the corridor\'s centre) and let the planet\'s curve do the lifting.'; }
    return null;
  },
  predict:{
    q:'Newton\'s cannonball says the cheapest orbit is fired SIDEWAYS. You are on a pad, under an atmosphere, pointed straight up. The cheapest road to orbit is…',
    choices:[
     {t:'Sideways off the tower, like the cannonball — height is a distraction'},
     {t:'Straight up until space, then turn — keep the fast part out of the air'},
     {t:'Up through the thick air, then bend over gradually — the corridor between fire and falling',ok:true}],
    good:'The gravity turn. Sideways at sea level, the air at ½ρv² would tear you apart before 2 km/s; straight up pays gravity ~10 m/s for every second spent climbing and leaves you at zero sideways speed. So every rocket since 1957 rises, tips a few degrees, and lets gravity bend the path over as the air thins — watch GRAVITY LOSS and DRAG LOSS price the two mistakes live.',
    bad:'The cannonball fires sideways in a VACUUM. Under an atmosphere, sideways at sea level meets ½ρv² head-on and burns; straight up pays gravity ~10 m/s per second and arrives with no sideways speed at all. The corridor between them is the gravity turn: rise through the thick air, then bend gradually as it thins. GRAVITY LOSS and DRAG LOSS price both mistakes live as you fly.'},
  brief:{
    phys:'Orbit needs about 7.8 km/s of SIDEWAYS speed — yet no rocket ever leaves the pad sideways, and none goes straight up for long. The reason is the air: drag steals energy as ½ρv² (density × speed², the dynamic pressure), and density falls by half every 5 km up — so you climb first, THEN chase speed. But every second spent pointed up, gravity quietly takes ~10 m/s off your burn: the gravity loss. The pad-to-orbit price in this craft runs 9,700+ m/s against the 7.8 ideal, and the difference is those two thieves, both on your telemetry, live. Fly the corridor between them — too steep pays gravity, too shallow burns — and finish by lifting your PERIAPSIS, the low point of your path, above 190 km, with APOAPSIS, the high point, held under 600.',
    hist:'October 4, 1957 — an R-7 rocket left Baikonur carrying Sputnik 1, and the space age began with the first gravity turn ever flown to orbit. The R-7 was a converted ICBM standing 34 m tall; its pitch program — rise, tip, let gravity bend the path — is the same one every orbital rocket has flown since.',
    tip:'Aim straight up (A/D) to clear the T−7 hold, warp to 1× for the T−4 hold, then HOLD W at zero and do not let go. Follow the GUIDE column: tip over with A to match it as you climb, then lock prograde (Q) — thrust along your direction of travel — past ~60° and burn until PERIAPSIS clears 190 km. Circularize with what is left.'},
  fact:'Sputnik 1 was a 58 cm polished sphere that did nothing but beep — and the beep was enough. Its R-7 booster put roughly 9.5 km/s of effort into 7.8 km/s of orbit; the difference went to gravity and the air, exactly as your telemetry priced it. The sphere burned up after three months; the road it opened has never closed.',
  resultStat:(S)=>['PRICE VS IDEAL',Math.round(S.dvUsed*1000).toLocaleString('en-US')+' vs '+
    Math.round(Math.sqrt(MU_E/(R_E+200))*1000).toLocaleString('en-US')+' m/s SIDEWAYS']},

/* ---- Act IV, after the GEO Hohmann: when the cheapest road ISN'T the Hohmann. Two
   circular orbits twenty radii apart; past a radius ratio of ~11.94 (test-atmo.js §5
   DERIVES it from vis-viva rather than quoting it) three burns via a far-higher
   apoapsis beat the two-burn transfer. No drag, no rails — a pure vis-viva lesson.
   The grade tells the roads apart: the ★★★ line sits between the bi-elliptic's price
   and the Hohmann's, so the plain Hohmann completes the mission at ★★. */
{ n:19, name:'The Long Way Round', patch:'🛣️', tag:'STERNFELD · BI-ELLIPTIC · 1934',
  ship:'chandra',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:4600, stars:[4090,4200], accel:0.02, warpMax:250000, zoom0:0.0011, focus0:'earthc',
  predHorizon:1400000, predEvery:250,
  rings:[{r:133420,w:2600,label:'TARGET · 20 R₁'},
         {r:350000,w:2000,label:'THE HIGH ROAD · 350,000 km'}],
  setup(){ const r=R_E+300; return {x:0,y:r,vx:-circ(r),vy:0,att:null,lock:'pro'}; },
  objectives:[
   {label:'Send your apoapsis past 127,000 km — by either road', sticky:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.ra!==null&&o.ra>=133420;}},
   {label:'Circularize on the target: periapsis and apoapsis within the 20 R₁ band', needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      return o.e<1&&o.rp>=132120&&o.ra!==null&&o.ra<=134720;}}],
  hud(S,L){ const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    return [['SPENT',Math.round(S.dvUsed*1000)+' m/s'],
            ['HOHMANN PAYS','4,134 m/s'],
            ['HIGH ROAD PAYS','~4,040 m/s']]; },
  fail(S,L){ return null; },
  predict:{
    q:'Two circular orbits, twenty radii apart. Mission 05 taught the two-burn Hohmann. The CHEAPEST road here is…',
    choices:[
     {t:'The Hohmann, as always — one ellipse that kisses both circles'},
     {t:'THREE burns, flying out to 350,000 km first — 2.6× beyond the target',ok:true},
     {t:'Many small raises, spiralling out circle by circle'}],
    good:'Past a radius ratio of about 12, the long way round is the cheap way. Pushing your apoapsis from 127,000 km out to 350,000 costs almost nothing — you are nearly unbound already — and the reward is arriving at the target from ABOVE, where matching its speed takes a whisper. Sternfeld proved it with arithmetic in 1934; your Δv counter will prove it again today.',
    bad:'Below a radius ratio of ~12 the Hohmann wins, and the spiral always loses. But THIS transfer is ratio 20 — and there, three burns beat two: apoapsis from 127,000 to 350,000 km costs almost nothing (you are nearly unbound), and falling back onto the target from above means matching its speed costs a whisper. The high road saves ~90 m/s. Fly it and watch the counter.'},
  brief:{
    phys:'The Hohmann transfer — the cheapest ellipse between two orbits — has a limit. When the target circle is more than ~11.9 times the radius of the start, a stranger road wins: burn OUT far beyond the target, make a tiny second burn at that enormous apoapsis to raise your periapsis onto the target circle, then fall back and trim off the excess. It wins because the top of a huge ellipse is nearly free to move, and because arriving from high above means arriving SLOW. Three burns, more patience, less propellant: the bi-elliptic transfer.',
    hist:'Ary Sternfeld, a Polish-born engineer working in Paris, showed in 1934 that the "obvious" two-burn transfer is not always the cheapest — past a critical ratio, going conspicuously the wrong way first saves propellant. The result was pure arithmetic, decades ahead of any rocket that could use it.',
    tip:'The high road: prograde to push AP to ~350,000 km (about 3,100 m/s), coast the four days to the top, a small prograde burn (~590 m/s) lifts PE to the 133,420 km ring, then at the target a retro trim (~350 m/s) circularizes. Impatient? Fly the plain Hohmann — it completes the mission for about 95 m/s more, and two stars.'},
  fact:'Sternfeld got little attention in Paris; he moved to the USSR in 1935 and his books trained a generation. The word "cosmonautics" is his — he coined it in the title of a 1933 manuscript, and lived to see Gagarin fly under the name he invented.',
  resultStat:(S)=>['THE ROAD YOU CHOSE',Math.round(S.dvUsed*1000).toLocaleString('en-US')+' m/s · HOHMANN 4,134']},

/* ---- Act VI: aerobraking. Mars as a CENTRAL body for the first time (MARS_CENTRAL —
   real μ/R, thin CO₂ air), the drag model doing useful work instead of taking a toll.
   The engine CANNOT do this mission: circularizing 45,000→1,000 km costs ~1.1 km/s at
   periapsis and the tanks hold 150 m/s — test-atmo.js derives that from vis-viva rather
   than trusting this comment. The corridor is the heating limit: skim at ~105 km and
   the passes are free; dip below ~96 and ½ρv³ crosses what the craft survives. */
{ n:20, name:'Free Fuel, Hot Air', patch:'♨️', tag:'MRO AEROBRAKING · NASA · 2006',
  ship:'cruise-stage',
  central:MARS_CENTRAL, rails:[], maxR:6e5,
  drag:{bc:30,heatMax:1.5e5},
  dv:150, stars:[40,80], accel:0.005, warpMax:250000, zoom0:0.008, focus0:'earthc',
  predHorizon:140000, predEvery:250,
  rings:[{r:R_MARS+320,w:60,label:'SCIENCE ORBIT BAND'}],
  setup(){ const ra=R_MARS+45000, rp=R_MARS+300, a=(ra+rp)/2;
    return {x:0,y:ra,vx:-Math.sqrt(MU_MARS*(2/ra-1/a)),vy:0,att:null}; },
  objectives:[
   {label:'Dip in: lower periapsis inside the air (under 125 km) — mind HEATING', sticky:true,
    test:(S)=>{const o=elements(MU_MARS,S.x,S.y,S.vx,S.vy); return o.e<1&&o.rp-R_MARS<125;}},
   {label:'Let the air do the braking: apoapsis under 1,000 km, engine silent through every pass',
    sticky:true, needsPrev:true,
    test:(S)=>{const o=elements(MU_MARS,S.x,S.y,S.vx,S.vy); return o.e<1&&o.ra!==null&&o.ra-R_MARS<=1000;}},
   {label:'Climb out: periapsis back above 135 km — the orbit stops decaying', needsPrev:true,
    test:(S)=>{const o=elements(MU_MARS,S.x,S.y,S.vx,S.vy);
      return o.e<1&&o.rp-R_MARS>=135&&o.ra!==null&&o.ra-R_MARS<=1100;}}],
  tick(S,L){
    const dt=S.t-(S.flags.pt||0); S.flags.pt=S.t;
    const v=hyp(S.vx,S.vy), r=hyp(S.x,S.y), h=r-R_MARS, atm=L.central.atm;
    const rho=h<atm.top?atm.rho0*Math.exp(-Math.max(h,0)/atm.H):0;
    const heat=5e8*rho*v*v*v;
    S.flags.heat=heat; if(heat>(S.flags.heatPk||0)) S.flags.heatPk=heat;
    if(heat>L.drag.heatMax) S.flags.cooked=true;
    // count passes on the way OUT of the air, and note the apoapsis each one buys
    const inAir=h<atm.top;
    if(S.flags.inAir&&!inAir){ S.flags.passes=(S.flags.passes||0)+1;
      const o=elements(MU_MARS,S.x,S.y,S.vx,S.vy);
      if(o.ra!==null&&S.flags.apLast!==undefined&&(S.flags.apLast-o.ra)>500&&!S.flags.passMsg&&S.flags.passes===1){
        S.flags.passMsg=true;
        UI.toast('Pass 1 complete — apoapsis down '+fmtKm(S.flags.apLast-o.ra)+', propellant spent: 0. That is the trade.','good'); }
      if(o.ra!==null) S.flags.apLast=o.ra; }
    else if(!S.flags.inAir&&inAir&&S.flags.apLast===undefined){
      const o=elements(MU_MARS,S.x,S.y,S.vx,S.vy); if(o.ra!==null) S.flags.apLast=o.ra; }
    S.flags.inAir=inAir;
  },
  hud(S,L){
    return [['HEATING',Math.min(999,Math.round((S.flags.heat||0)/L.drag.heatMax*100))+'% OF LIMIT'],
            ['DRAG PASSES',String(S.flags.passes||0)],
            ['ENGINE SPENT',Math.round(S.dvUsed*1000)+' m/s of '+L.dv]];
  },
  fail(S,L){
    if(S.flags.cooked) return 'Burned up at '+Math.round(hyp(S.x,S.y)-R_MARS)+' km — the corridor has a floor. ½ρv³ crossed what the spacecraft survives; next time keep HEATING under 100% and shed the orbit over more passes.';
    if(hyp(S.x,S.y)-R_MARS<1) return 'Impact — periapsis went below the surface. Aerobraking skims the TOP of the air; trim periapsis in metres, not kilometres.';
    if(S.dvLeft<=0) return 'Tanks dry. The engine was never going to circularize this orbit — 150 m/s against an 1,100 m/s job. Restart, and let the AIR do the braking: only trim periapsis with the engine.';
    return null;
  },
  predict:{
    q:'Your capture orbit is 300 × 45,000 km. A low science orbit costs ~1,100 m/s of braking — and your tanks hold 150. The way down is…',
    choices:[
     {t:'There is no way down — someone in mission planning is fired'},
     {t:'Skim the top of the atmosphere each periapsis and let drag pay the bill, pass after pass',ok:true},
     {t:'Thrust harder at apoapsis, where fuel is cheapest'}],
    good:'Aerobraking: dip periapsis into the thin upper air, and every pass through it shaves the far side of the orbit — braking bought with heat instead of propellant. The fuel is free; the corridor is not. Too high and nothing happens; too low and ½ρv³ — density times speed CUBED — exceeds what the spacecraft survives. MRO rode that corridor for 445 passes.',
    bad:'No burn at apoapsis can help — braking is needed, and the tanks hold an eighth of the bill. The answer is the air: dip periapsis into the top of the atmosphere and every pass shaves the far side of the orbit for free. The corridor is the price — too low, and density × speed³ crosses what the craft survives. Watch HEATING; MRO did this 445 times.'},
  brief:{
    phys:'Drag was the launchpad\'s enemy; here it is the propulsion. Lower your periapsis into the top of Mars\'s air (under 125 km) and each pass converts orbital energy into heat — the apoapsis falls with the engine silent. The corridor is thermal: heating goes as density times speed CUBED, so a few kilometres of periapsis separate "free braking" from "spacecraft-shaped meteor". Shed the 45,000 km apoapsis to under 1,000, then raise periapsis back out of the air to stop the clock.',
    hist:'March–August 2006: Mars Reconnaissance Orbiter arrived in a 426 × 45,000 km capture orbit with nearly dry tanks — by design. Over 445 carefully-corridored drag passes it walked its apoapsis down to a two-hour science orbit, trading five months of patience for roughly 600 kg of propellant it never had to launch.',
    tip:'FINE retro-burn at apoapsis until PE reads ~105 km, then warp and watch: the air brakes at every periapsis (warp eases in the passes). HEATING near 100%? Raise PE a touch at the next apoapsis. As AP closes on a few thousand km, walk PE up a few km so the last passes shed gently — overshoot the window and you are a meteor. Under 1,000 km, prograde-burn at apoapsis until PE clears 135.'},
  fact:'MRO\'s aerobraking saved about 600 kg of propellant — mass that launched as cameras and radar instead of fuel. Every pass was flown against a daily Mars weather report, because a dust storm can double the density at 105 km overnight. The orbiter is still working today, and it photographed every landing since.',
  resultStat:(S)=>['BRAKING BOUGHT BY AIR',String(S.flags.passes||0)+' PASSES · '+Math.round(S.dvUsed*1000)+' m/s OF ENGINE']},

/* ---- Act VI: the ion spiral. Mission 05's road — LEO to GEO — flown again on an
   engine ten thousand times weaker, and costing MORE Δv, which is the lesson. Two
   per-level knobs exist for exactly this level and default to the old constants
   everywhere else: `thrustWarpMax` (an ion burn lasts weeks — clamping warp to 50×
   would make the mission a day of wall clock) and `burnDt` (the 0.35 s burning
   substep exists for hand-flown chemical burns; a prograde-locked whisper is smooth
   over 30 s, and flyRecording honours the same knob so the replay contract holds). */
{ n:21, name:'The Patient Flame', patch:'🕯️', tag:'DAWN · ION PROPULSION · NASA · 2007',
  ship:'cruise-stage',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:5000, stars:[4700,4850], accel:2e-6, thrustWarpMax:50000, burnDt:30,
  warpMax:50000, zoom0:0.0085, focus0:'earthc',
  predHorizon:110000, predEvery:250,
  rings:[{r:42164,w:600,label:'GEO 35,786 km'}],
  setup(){ const r=R_E+400; return {x:0,y:r,vx:-circ(r),vy:0,att:null,lock:'pro'}; },
  objectives:[
   {label:'Spiral out: apoapsis to GEO height (35,786 km)', sticky:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.ra!==null&&o.ra-R_E>=35786;}},
   {label:'Close the circle: periapsis up to 34,786 km, apoapsis within 36,786', needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      return o.e<1&&o.rp-R_E>=34786&&o.ra!==null&&o.ra-R_E<=36786;}}],
  tick(S,L){ const dt=S.t-(S.flags.pt||0); S.flags.pt=S.t;
    const d=S.dvUsed-(S.flags.pdv||0); S.flags.pdv=S.dvUsed;
    if(d>0) S.flags.burnT=(S.flags.burnT||0)+dt;
    if(!S.flags.spiralMsg&&S.dvUsed>0.4){ S.flags.spiralMsg=true;
      UI.toast('No kicks, no coasts — the orbit is unwinding outward as one continuous spiral. This is what thrust-for-months looks like.','good'); } },
  hud(S,L){ return [
    ['SPIRAL COST',Math.round(S.dvUsed*1000).toLocaleString('en-US')+' m/s'],
    ['MISSION 05 PAID','3,853 m/s CHEMICAL'],
    ['THRUST TIME',fmtDur(S.flags.burnT||0)]]; },
  fail(S,L){ if(S.dvLeft<=0){ const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      if(o.rp-R_E<34786) return 'Tanks dry short of the circle. A spiral cannot pause — every moment of coasting is a moment the whisper is not working. Lock prograde, hold W, and let the weeks pass at full warp.'; }
    return null; },
  predict:{
    q:'Mission 05 reached GEO for 3,853 m/s of chemical fire. Your ion drive is 10,000× weaker but sips its propellant. The Δv TOTAL this road costs is…',
    choices:[
     {t:'Less — a gentle engine wastes nothing'},
     {t:'About the same — the destination sets the price'},
     {t:'MORE — around 4,600 m/s. The slow road pays a toll the Hohmann never sees',ok:true}],
    good:'The Oberth toll. A chemical kick spends its Δv deep in the well, where speed is cheap energy; a whisper spread around the whole orbit buys energy at retail everywhere. So the spiral costs ~4,600 m/s against the Hohmann\'s 3,853 — and real missions fly it anyway, because an ion engine delivers each m/s for a tenth of the propellant MASS. Δv is not fuel; it is a price in speed, and engines differ in what a unit of it weighs.',
    bad:'It costs MORE — about 4,600 m/s against Mission 05\'s 3,853. A chemical kick exploits the Oberth effect, spending Δv deep in the well where it buys the most energy; a whisper spread evenly around the orbit gets no such discount. Ion missions fly the dearer road happily: each m/s costs a tenth of the propellant MASS. Watch SPIRAL COST tick past the chemical price on your way out.'},
  brief:{
    phys:'An ion engine pushes with the weight of a sheet of paper — thousandths of a gravity — and holds it for months. There is no burn arc to time: you lock prograde, switch on, and the orbit unwinds outward in one long spiral. The price is strange: MORE total Δv than Mission 05\'s two chemical kicks (the Oberth effect rewards spending speed deep in the well, and a spiral never does), yet far LESS propellant, because an ion drive wrings ten times the speed from every kilogram. Watch the two counters and hold your nerve — patience is the propellant here.',
    hist:'Launched in 2007, NASA\'s Dawn rode a trio of ion engines to the asteroid belt, orbited giant Vesta, then left and orbited dwarf planet Ceres — the only spacecraft ever to orbit two extraterrestrial worlds. Its engines burned for 5.9 years of the 11-year mission, a patient flame no chemical rocket could match.',
    tip:'Lock prograde (Q), hold W, and push warp to the top — the ion clamp allows 50,000× where chemical burns cap at 50. The spiral takes weeks of sim time: watch AP climb, and when it clears 35,786 km keep thrusting until the circle closes in the GEO band. One continuous burn does it.'},
  fact:'Dawn\'s engines produced 90 millinewtons — the weight of a sheet of paper — yet delivered 11.5 km/s over the mission, the largest Δv any spacecraft engine has ever produced. Zero to sixty took four days. The secret is exhaust ten times faster than chemical flame: every kilogram of xenon buys ten times the speed.',
  resultStat:(S)=>['THE OBERTH TOLL',Math.round(S.dvUsed*1000).toLocaleString('en-US')+' vs 3,853 m/s CHEMICAL']},

/* ---- Act VI's last mission, and the list's 2020s ending: DART. The target rides a
   rail with mu:0 (a half-kilometre rock bends no trajectories at flyby range — and a
   mu-less rail is skipped by accelAt, adaptDt and the crash loop alike). The impact
   is detected on the SEGMENT between substeps (closest approach of the linear
   relative motion), because at interplanetary warp a substep can jump thousands of
   kilometres and a point-sample would tunnel straight through the rock. */
{ n:22, name:'Move a World', patch:'🎯', tag:'DART · NASA · 2022',
  ship:'cruise-stage',
  central:SUN_CENTRAL, maxR:6.5e8, sunMin:0.25*AU,
  rails:[
    {key:'earth',name:'EARTH',mu:0,R:R_E,orbitR:AU,omega:Math.sqrt(MU_S/Math.pow(AU,3)),theta0:0,soi:0,draw:'earthDot'},
    {key:'didy',name:'DIDYMOS',mu:0,R:0.4,orbitR:1.08*AU,
     omega:Math.sqrt(MU_S/Math.pow(1.08*AU,3)),theta0:12*DEG,soi:0,draw:'moon',target:true}],
  dv:900, stars:[640,750], accel:0.06, warpMax:1000000, zoom0:3.1e-6, focus0:'sunc',
  predHorizon:2.2e7, predEvery:250, predC:0.02, caBodies:['didy'], caShow:3e7,
  setup(){ return {x:AU,y:0,vx:0,vy:Math.sqrt(MU_S/AU),att:null,lock:'pro'}; },
  objectives:[
   {label:'Strike the asteroid — closest approach under half a kilometre', sticky:true,
    test:(S)=>!!S.flags.hit}],
  tick(S,L){ const b=L.rails[1],[bx,by]=railPos(b,S.t),[bvx,bvy]=railVel(b,S.t);
    const rx=S.x-bx, ry=S.y-by, rvx=S.vx-bvx, rvy=S.vy-bvy;
    const d=hyp(rx,ry);
    // segment-refined closest approach: min |r_prev + v·s| over the substep just flown
    if(S.flags.prx!==undefined){
      const dx=rx-S.flags.prx, dy=ry-S.flags.pry;
      const len2=dx*dx+dy*dy;
      let s=len2>0?-(S.flags.prx*dx+S.flags.pry*dy)/len2:0; s=clamp(s,0,1);
      const mx=S.flags.prx+dx*s, my=S.flags.pry+dy*s;
      const dSeg=hyp(mx,my);
      if(dSeg<(S.flags.minD===undefined?1e18:S.flags.minD)) S.flags.minD=dSeg;
      if(dSeg<0.5&&!S.flags.hit){ S.flags.hit=true; S.flags.hitV=hyp(rvx,rvy);
        UI.toast('IMPACT at '+fmtV(S.flags.hitV)+' — kinetic deflection delivered.','good'); }
    }
    S.flags.prx=rx; S.flags.pry=ry; S.flags.closing=hyp(rvx,rvy); S.flags.d=d;
    // ease the interplanetary warp as the rock closes, so the endgame is flyable
    if(!S.flags.hit&&d<5e5&&warpVal()>2500){ while(warpVal()>2500&&G.warpIdx>0)G.warpIdx--; UI.syncWarp();
      if(!S.flags.easeMsg){S.flags.easeMsg=true;UI.toast('Terminal approach — warp easing. Fine-trim onto the CA marker.','warn');} }
    if(!S.flags.hit&&d<8e3&&warpVal()>50){ while(warpVal()>50&&G.warpIdx>0)G.warpIdx--; UI.syncWarp(); }
    // one launch-window nudge, L12's pattern
    if(S.dvUsed<0.05&&!S.flags.winMsg){
      const lead=normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG);
      if(lead>8&&lead<12&&warpVal()>2500){ S.flags.winMsg=true;
        UI.toast('Intercept window — Didymos leads by '+lead.toFixed(0)+'°. Burn prograde ~570 m/s and put the CA marker on the rock.','warn'); } } },
  hud(S,L){ const b=L.rails[1],[bx,by]=railPos(b,S.t);
    return [['DIDYMOS DIST',fmtKm(S.flags.d!==undefined?S.flags.d:hyp(bx-S.x,by-S.y))],
            ['DIDYMOS LEAD',normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG).toFixed(1)+'°'],
            ['CLOSING',fmtV(S.flags.closing||0)]]; },
  fail(S,L){ if(hyp(S.x,S.y)<L.sunMin) return 'Too close to the Sun — systems cooked. The rock is OUTWARD: burn prograde at the window and ride the ellipse up.';
    if(S.flags.minD!==undefined&&S.flags.minD>0.5&&S.flags.minD<3e5&&S.flags.d>S.flags.minD*3&&S.flags.d>5e4)
      return 'Closest approach '+fmtKm(S.flags.minD)+' — a miss. At these speeds you do not steer at the rock, you steer the CA marker onto it: trim early, in single m/s, and let the geometry close.';
    return null; },
  predict:{
    q:'A half-kilometre asteroid is headed for Earth — in some future century\'s sky. The planetary-defense play is…',
    choices:[
     {t:'Break it apart — no rock, no problem'},
     {t:'A bullet\'s nudge, YEARS early — millimetres per second now beat kilometres of dodge later',ok:true},
     {t:'There is none; orbits are destiny'}],
    good:'Momentum, patience, and arithmetic. DART hit Dimorphos at 6.1 km/s and changed the moonlet\'s speed by a few MILLIMETRES per second — yet that shortened its orbit by 32 minutes, measured from Earth. Spread a millimetre per second over a decade of orbit and the miss distance grows by thousands of kilometres. Shattering a rock just makes a shotgun blast on the same trajectory; a nudge, early, moves the whole appointment.',
    bad:'Hollywood breaks the rock; physics prefers not to — fragments keep the same appointment, as a shotgun blast. The real play is a kinetic nudge as EARLY as possible: DART\'s 6.1 km/s impact changed Dimorphos\'s speed by mere millimetres per second, which was enough to shorten its orbit by a measured 32 minutes. Small change, long lever: a mm/s across a decade is thousands of kilometres of miss.'},
  brief:{
    phys:'Your target is a rock 780 metres wide, 12 million kilometres of curved space away, moving at 28 km/s — and you must HIT it. This is Mission 12\'s window flown to a point instead of a planet: burn prograde when Didymos leads by ~10°, then steer the closest-approach marker, not the rock (at closing speeds near a kilometre per second, the marker is the truth and your eyes are a lie). Half a kilometre counts as a hit. The impact is the easy part; the aim is the mission.',
    hist:'September 26, 2022 — NASA\'s DART spacecraft flew itself into Dimorphos, the small moon of asteroid Didymos, at 6.1 km/s, on camera, to its last frame. The world\'s first planetary-defense test changed the moonlet\'s 11.9-hour orbit by 32 minutes — humanity\'s first deliberate re-arrangement of the heavens.',
    tip:'Warp until DIDYMOS LEAD reads ≈10°, lock prograde and burn ~570 m/s until the CA marker touches the rock\'s orbit ring. Then trim in single m/s — every trim moves the CA marker thousands of km. Warp eases on final; hold your aim and let it close.'},
  fact:'DART\'s final image, streamed live, cut off mid-frame at impact — mission success, delivered as a signal drop. The 32-minute change it bought was 25× the mission\'s success threshold. Total cost: about the same as a Hollywood asteroid movie, for a real answer to the dinosaurs\' problem.',
  resultStat:(S)=>['IMPACT SPEED',fmtV(S.flags.hitV||0)+' · MISS DIST '+fmtKm(S.flags.minD||0)]},
];

