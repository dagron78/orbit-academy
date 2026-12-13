/* ============================== THE CANNON ==============================
   Newton's own apparatus, and the game's opening minute.

   The four Gravity lessons used to open with two the player could only WATCH: The Fall and
   The Throw both shipped dv:0 AND accel:0, so the first interactive moment in Orbit Academy
   was lesson 3 of 4. The pedagogy was right and the sequencing was wrong — fall, then throw,
   then cannonball is Newton's own build, and the answer was never to reorder it but to put
   the player's hand on it. So the three beats become three SHOTS of one lesson:

     slow           it falls and lands, close by          (was: The Fall)
     faster         it lands a long way downrange         (was: The Throw)
     ~7.85 km/s     the path closes and it never lands    (was: Newton's Cannonball)

   Same physics, same order, same Galileo control experiment — but every beat is now caused,
   retryable in one keypress, and comparable against the arcs of every shot before it, which
   is the diagram Newton actually drew.

   The beats live HERE rather than in G.objDone because a shot is a startLevel() call: the
   objectives must survive re-firing, so they read this and the tick writes it. */
const CANNON={
  MIN:1.0, MAX:9.0, STEP:0.25, COARSE:1.0, START:2.0, FAR:1000,  // FAR: km downrange = "past the horizon"
  /* SHIFT is COARSE here, which inverts what SHIFT means everywhere else in the game (fine
     throttle, 1 m/s node trims). It earns the inversion: the dial's whole payoff is 2.00 ->
     8.00, and at the 0.25 grid that is 24 presses of one key. COARSE is a whole multiple of
     STEP, so a coarse walk never knocks the value off the fine grid. */
  v:2.0, shots:0, arcs:[], beats:{fell:false,far:false,orbit:false}, last:'', lastKm:null,
  reset(){ this.v=this.START; this.shots=0; this.arcs.length=0; this.last=''; this.lastKm=null;
    this.beats={fell:false,far:false,orbit:false}; },
  set(v){ const st=this.STEP;
    this.v=Math.round(clamp(v,this.MIN,this.MAX)/st)*st; },
  nudge(d,coarse){ this.set(this.v+d*(coarse?this.COARSE:this.STEP)); },
  /* Downrange along the surface from the muzzle, which sits at angle +90 deg. */
  /* Why the lesson is not moving, said on the step card. The steps go in Newton's order, but a
     player can fire them in any order: a first shot at 8 km/s used to circle the planet with
     every step still open and the screen silent. The beat is kept; this says what is left. */
  why(i){ const b=this.beats;
    if(!this.shots) return '';
    if(b.orbit&&!G.rest) return 'This one never lands: it is in orbit, which is the last step, and it is saved. To see the first two, bring the speed down and fire again.';
    if(b.orbit) return 'Your orbit is saved for the last step. Now the slow shots, to see where it came from.';
    if(i===1&&this.lastKm!==null&&G.rest) return 'Last shot: '+fmtKm(this.lastKm)+' around. Faster still.';
    return ''; },
  downrange(S){ return Math.abs(normDeg((Math.atan2(S.y,S.x)-Math.PI/2)/DEG))*DEG*R_E; },
};


const LEVELS=[
/* ---- GRAVITY BASICS — the on-ramp: from "things fall" to "orbit is falling sideways".
   Additive tutorial lessons. free:true skips the unlock gate. The n values are -4 and -1
   and are deliberately NOT contiguous: folding the old -3 and -2 into the cannon would have
   renumbered One Special Speed onto a key another lesson already owned in every existing
   save, so it keeps its own. Players never see an n. */
{ n:-4, free:true, tut:true, cannon:true, tutTitle:'GRAVITY 1 · THE CANNON', badge:'BASICS 1',
  name:'Newton’s Cannon', patch:'💫', tag:'GRAVITY · LESSON 1 OF 2',
  central:EARTH_CENTRAL, rails:[], maxR:5e5, burnupAlt:-1, predFloor:2,
  dv:0, stars:[1e9,1e9], accel:0, warpMax:100, warp0:3, zoom0:0.05, focus0:'earthc',
  predHorizon:9000, predEvery:200,
  pace:{sec:1.3, lap:4, min:4, max:3000},   // every shot about four seconds; an orbit, a lap every four (PACE)
  strip:['ALT','VEL'],          // the two numbers every shot is read by — see stripRowsFor
  /* Fired to the RIGHT: ▶ / → raise the muzzle speed, so "more" has to send the ball farther
     right. It used to fly left (the campaign's CCW default), and pushing right threw it farther
     left. No rails here, so the mirror is physically identical; downrange() takes |angle|. */
  setup(){ return {x:0,y:R_E+100,vx:CANNON.v,vy:0,att:null}; },
  hud:(S)=>[['MUZZLE',CANNON.v.toFixed(2)+' km/s'],['SHOTS',String(CANNON.shots)],
            ['LAST',CANNON.lastKm===null?'—':fmtKm(CANNON.lastKm)]],
  objectives:[
   {label:'Aim low and FIRE (⏎) — a slow shot falls and lands, like anything thrown', sticky:true,
    test:()=>CANNON.beats.fell, why:()=>CANNON.why(0)},
   {label:'Wind the MUZZLE speed up (← →, hold SHIFT for big steps) and fire again — slide the landing point at least 1,000 km around the planet', sticky:true, needsPrev:true,
    test:()=>CANNON.beats.far, why:()=>CANNON.why(1)},
   {label:'Keep going. Find the speed where the ground curves away as fast as you fall, and it never lands', sticky:true, needsPrev:true,
    test:()=>CANNON.beats.orbit}],
  /* Galileo's control experiment survives the fold: a ball simply DROPPED from the muzzle at
     the same moment, integrated by the same rk4. The fall is shared; only the travel differs. */
  tick(S,L){
    const alt=hyp(S.x,S.y)-R_E;
    const g=S.flags.g||(S.flags.g={x:0,y:R_E+100,vx:0,vy:0,t:S.t});
    const dt=S.t-g.t; g.t=S.t;
    if(dt>0&&hyp(g.x,g.y)-R_E>0.4){ const ns=rk4(L,[g.x,g.y,g.vx,g.vy],S.t,dt,null);
      g.x=ns[0];g.y=ns[1];g.vx=ns[2];g.vy=ns[3]; }
    /* A closed path clear of the ground is the whole point, and it is true the instant the
       ball leaves the muzzle — no need to fly a whole revolution to be told so. */
    const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    if(o.e<1&&o.rp-R_E>=20){ CANNON.beats.orbit=true; S.flags.orbited=true; }
    if(alt<=2&&!S.flags.down){
      S.flags.down=true;
      const dr=CANNON.downrange(S);
      CANNON.beats.fell=true;
      if(dr>=CANNON.FAR) CANNON.beats.far=true;
      CANNON.lastKm=dr; CANNON.last=Math.round(dr).toLocaleString('en-US')+' km around the planet';
      S.flags.missKm=dr;
    } },
  fail(){ return null; },
  brief:{
    phys:'Newton asked: fire a cannonball sideways from a high mountain, faster and faster — what happens? Slow, and it lands nearby. Faster, and it lands farther away. And at one particular speed, the ground curves away beneath it exactly as fast as it falls, so it comes all the way around to where it started. Still falling the whole time. Just always missing. You have the cannon: set the muzzle speed, fire, and read where it lands.',
    hist:'Newton drew exactly this thought experiment in the 1680s to argue that the Moon is a cannonball that never lands — the same pull that drops an apple keeps it circling. Galileo had already supplied the other half: drop one ball and throw another level with it, and they hit the ground together. Watch the grey DROPPED BALL beside you and you are checking his claim with every shot.',
    tip:'← → set the muzzle speed and SHIFT+← → walks it in whole km/s, ⏎ ENTER fires, R starts the lesson over. Every arc you fire stays on screen, so you are drawing Newton’s diagram yourself.'},
  fact:'That is all an orbit is: falling forever, and missing the ground. From 100 km up it takes about 7.85 km/s of sideways speed — around Mach 23. Nothing holds you up there except how fast you are going sideways.'},
{ n:-1, free:true, tut:true, tutTitle:'GRAVITY 2 · ONE SPECIAL SPEED', badge:'BASICS 2', name:'One Special Speed', patch:'⭕', tag:'GRAVITY · LESSON 2 OF 2',
  central:EARTH_CENTRAL, rails:[], maxR:5e5, burnupAlt:-1,
  dv:400, stars:[1e9,1e9], accel:0.02, warpMax:100, zoom0:0.045, focus0:'earthc',
  predHorizon:9000, predEvery:200,
  pace:{lap:8, min:3, max:1500},   // a lap every eight seconds: long enough to watch the far side move (PACE)
  setup(){ const r=R_E+400; return {x:0,y:r,vx:-circ(r),vy:0,att:null,lock:'pro'}; },
  objectives:[
   {label:'You are on a perfect circle — the cyan ring. Give one short THRUST burst and watch the FAR side of the ring bulge outward', sticky:true,
    test:(S)=>S.dvUsed*1000>=15},
   {label:'Keep nudging until the high point — the green Ap marker — passes 700 km', sticky:true, needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.ra-R_E>=700;}},
   {label:'Now press E — retrograde lock: nose against your direction of travel', sticky:true, needsPrev:true,
    test:(S)=>S.lock==='retro'},
   {label:'Burn gently — watch Ap sink back toward the circle. Speed HERE sculpts the path THERE', sticky:true, needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.ra-R_E<=550;}}],
  fail(S){ if(hyp(S.x,S.y)-R_E<70) return 'You slowed down so much that the low side of your path dipped into the atmosphere — which is exactly how a deorbit burn works, on purpose. Press R for a fresh circle and use gentler touches.'; return null; },
  brief:{
    phys:'At every height there is exactly one speed that closes the circle — about 7.7 km/s where you are now. Go a little faster and nothing changes here: it is the FAR side of your orbit that lifts. Go a little slower and the far side dips. Every mission in this academy is that one trick used carefully: change speed here, reshape the path over there.',
    hist:'The International Space Station holds its near-circle at 7.66 km/s, re-boosting whenever whisper-thin air steals a little speed. The ellipses you are about to draw are the same ones Kepler mapped in 1609.',
    tip:'The green Ap and Pe markers are your new best friends — the highest and lowest points of the path you are on right now. Turn on Explain Mode (the ? button) and every readout will explain itself.'},
  fact:'Raise the far side, then lower it back — you just flew both halves of a real orbital transfer. Want to feel WHY speed here moves the path there? The ◍ ENERGY WELL LAB on the title screen replays this as energy sloshing in a bowl. Ready for the controls? Flight School is next.'},

{ n:0, free:true, tut:true, badge:'FLIGHT SCHOOL', name:'Flight School', patch:'🎓', tag:'TUTORIAL · FIRST FLIGHT',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:500, stars:[1e9,1e9], accel:0.02, warpMax:500, zoom0:0.14, focus0:'ship',
  predHorizon:9000, predEvery:200,
  setup(){ return {x:0,y:R_E+400,vx:-circ(R_E+400),vy:0,att:Math.PI}; },
  objectives:[
   {label:'Zoom out (scroll or pinch) until your whole orbit fits on screen', sticky:true,
    test:()=>G.cam.zoom<=0.045},
   {label:'Rotate your ship — A / D, ← / →, or the ⟲ ⟳ buttons', sticky:true, needsPrev:true,
    test:(S)=>(S.flags.rot||0)>1.2},
   {label:'Hold THRUST (W / SPACE) for a short burn — watch the cyan path bend', sticky:true, needsPrev:true,
    test:(S)=>S.dvUsed*1000>=8},
   {label:'Press Q — prograde lock keeps your nose on your direction of travel', sticky:true, needsPrev:true,
    test:(S)=>S.lock==='pro'},
   {label:'Burn prograde until APOAPSIS (the green Ap marker) passes 1,000 km', sticky:true, needsPrev:true,
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.ra-R_E>=1000;}},
   {label:'Press . to time-warp and ride out to your new apoapsis', sticky:true, needsPrev:true,
    test:(S)=>!!S.flags.warped&&hyp(S.x,S.y)-R_E>=900},
   {label:'Now plan a burn instead of winging one: CLICK anywhere on your cyan path — that drops a MANEUVER NODE', sticky:true, needsPrev:true,
    test:()=>!!G.node},
   {label:'DRAG the node until its Δv label reads 40 m/s or more — the amber line is the orbit you are ordering', sticky:true, needsPrev:true,
    test:()=>!!G.node&&hyp(G.node.dvP,G.node.dvR)*1000>=40},
   {label:'Press J to aim at the plan, then hold THRUST until the node completes itself', sticky:true, needsPrev:true,
    test:(S)=>!!S.flags.nodeDone}],
  tick(S){ if(warpVal()>=25) S.flags.warped=true; },
  fail(){ return null; },
  brief:{
    phys:'Nine steps, ten minutes: camera, attitude, thrust, prograde lock, time warp — then the professional’s tool, the maneuver node: plan a burn on your path, see the orbit it buys, and fly the plan. Fuel here is counted as Δv — “delta-v”, change in velocity: the total speed your propellant can still buy. Everything you need for the missions ahead. You start in a safe circular parking orbit 400 km up; nothing here can hurt you except your own creativity.',
    hist:'Every astronaut starts in the simulator. NASA calls it proficiency training; pilots call it learning which way is up when there is no up.',
    tip:'Follow the amber prompt at the bottom of the screen — each step checks itself off the moment you perform it.'},
  fact:'Flight school complete. You now know more orbital mechanics than most action movies — and every control the missions ahead will ask of you.'},

{ n:1, name:'First Leap', patch:'🚀', tag:'FREEDOM 7 · NASA · 1961',
  ship:'mercury',
  central:EARTH_CENTRAL, rails:[], burnupAlt:-1, maxR:5e5,
  dv:1600, stars:[1150,1350], accel:0.02, warpMax:25, zoom0:0.55, focus0:'ship',
  predHorizon:1500, predEvery:120,
  setup(){ return {x:0,y:R_E+30,vx:0,vy:1.0,att:Math.PI/2}; },
  objectives:[{label:'Climb above 187 km — Freedom 7’s apogee', sticky:true,
    test:(S)=>hyp(S.x,S.y)-R_E>=186.5}],
  fail(S){ if(hyp(S.x,S.y)-R_E<0.5) return `Splashdown at ${Math.round(S.flags.maxAlt||0)} km — Freedom 7 needed 187 km. Point away from Earth (radial-out) and keep burning; cut the engine once projected apoapsis clears 187 km.`;
    return null; },
  tick(S){ S.flags.maxAlt=Math.max(S.flags.maxAlt||0, hyp(S.x,S.y)-R_E); },
  predict:{
    q:'You will coast over the top of this arc 187 km up — where Shepard floated, weightless. Up there, Earth\'s gravity is…',
    choices:[
     {t:'Gone — that\'s why astronauts float'},
     {t:'Still about 95% of full strength — he floated because he was <b>falling</b>',ok:true},
     {t:'Reversed — space pushes outward'}],
    good:'Weightlessness is free fall, not freedom from gravity. At 187 km, g is still about 94% of its surface value — it fades with the square of distance, and 187 km is barely a step. Capsule and pilot simply fell together, so nothing pressed back. Every orbit in this academy is that same trick, sustained forever.',
    bad:'g at 187 km is still about 94% of surface strength. Shepard floated because the capsule and the man in it were FALLING together — nothing pressed back. Weightlessness is free fall. Keep that; it is the whole game.'},
  brief:{
    phys:'Gravity never switches off. Fire your engine and you rise; cut it and Earth immediately starts reclaiming you — every trajectory you will ever fly is a negotiation with g = μ/r². Watch APOAPSIS in your telemetry — the highest point your current path will reach (around Earth the old word is apogee); it moves live as you burn.',
    hist:'May 5, 1961 — Alan Shepard rode Freedom 7 on a Mercury-Redstone booster to 187 km. No orbit, just up and back down: a 15-minute flight with five minutes of weightlessness, three weeks after Gagarin.',
    tip:'Point radial-out (straight away from Earth) and burn. Once projected apoapsis clears ~190 km, cut thrust and coast to the top.'},
  fact:'Shepard flew the whole mission in a capsule so cramped the astronauts joked you didn’t climb in — you put it on. He later walked on the Moon on Apollo 14, and hit two golf balls there.'},

{ n:2, name:'Falcon’s Reach', patch:'🛰️', tag:'FALCON 1 · FLIGHT 4 · SPACEX · 2008',
  ship:'falcon1',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:1200, stars:[950,1050], accel:0.02, warpMax:500, zoom0:0.06, focus0:'earthc',
  predHorizon:9000, predEvery:200,
  setup(){ return {x:0,y:R_E+180,vx:-6.9,vy:0,att:Math.PI}; },
  objectives:[{label:'Raise periapsis above 150 km — a stable orbit',
    test:(S,L)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.rp-R_E>=150;}}],
  fail(){ return null; },
  predict:{
    q:'Your arc currently dives back into the atmosphere. One burn can turn it into a lasting orbit — pointed <b>which way</b>?',
    choices:[
     {t:'Straight up — climb beyond the atmosphere\'s reach'},
     {t:'Prograde — along your velocity, adding sideways speed',ok:true},
     {t:'Retrograde — soften the fall'}],
    good:'Sideways is the secret. A prograde burn raises the far side of your path: lift the low point clear of the air and the ground simply never arrives. Going UP only moves where you fall.',
    bad:'Up buys you minutes; sideways buys you forever. A prograde burn raises the opposite side of the orbit — pull the periapsis out of the atmosphere and you never come down. Orbit is sideways speed, not height.'},
  brief:{
    phys:'Orbit is not about going up — it is about going sideways so fast you keep missing the ground. At this altitude that takes about 7.8 km/s horizontally. Your ballistic arc currently dives back into the atmosphere: a prograde burn (along your velocity) raises the far side of your orbit. Lift your PERIAPSIS — the low point — out of the atmosphere and you will never come down.',
    hist:'September 28, 2008 — after three consecutive failures had nearly bankrupted the company, SpaceX’s Falcon 1 became the first privately developed liquid-fuel rocket to reach orbit.',
    tip:'Tap Q to hold prograde, then burn until PERIAPSIS reads 150 km or more. Watch it climb out of the atmosphere in real time.'},
  fact:'Flight 4 flew, in Musk’s words, on "the last money that we had." It reached orbit; NASA’s first commercial resupply contract arrived three months later.'},

{ n:3, name:'Station Keeping', patch:'🏠', tag:'ISS · NASA / ROSCOSMOS · 1998–',
  ship:'soyuz',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:200, stars:[95,130], accel:0.02, warpMax:500, zoom0:0.045, focus0:'earthc',
  predHorizon:9000, predEvery:200, rings:[{r:R_E+415,w:50,label:'ISS BAND 390–440 km'}],
  setup(){ return {x:0,y:R_E+160,vx:-7.888,vy:0,att:Math.PI}; },
  objectives:[{label:'Circularize inside 390–440 km (Pe and Ap in band)',
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.rp-R_E>=390&&o.ra-R_E<=440;}}],
  fail(){ return null; },
  predict:{
    q:'To round this ellipse into a circle inside the ISS band, the burn happens <b>where</b>?',
    choices:[
     {t:'At the bottom, where you are moving fastest'},
     {t:'At the top — a burn moves the OPPOSITE side of the orbit',ok:true},
     {t:'Spread evenly, all the way around'}],
    good:'A burn changes your orbit everywhere except the point where you fire it. Prograde at apoapsis, and it is the far side — the low point — that rises up to meet you. That single lever is most of orbital flying.',
    bad:'A burn changes your orbit everywhere EXCEPT the point where you fire it. To lift the bottom, you go to the top and push there. Coast up, burn prograde gently, and watch the periapsis climb.'},
  brief:{
    phys:'WHERE you burn matters as much as how hard. A burn changes your orbit everywhere except the point where you fire it — so burning at apoapsis raises the opposite side, the periapsis. To circularize: coast to the top of your ellipse, then burn prograde gently until the low side comes up to meet you.',
    hist:'Assembled across more than 40 launches since 1998, the International Space Station holds a nearly circular orbit around 420 km, completing a lap of Earth every 92½ minutes.',
    tip:'Time-warp to apoapsis (the green Ap marker), then feather short prograde burns until periapsis joins apoapsis inside the target band. FINE mode helps.'},
  fact:'The ISS loses about 2 km of altitude a month to whisper-thin atmospheric drag — friction with the last traces of air — and must regularly re-boost: the same physics that ended Skylab in 1979.'},

{ n:4, name:'The Great Ellipse', patch:'🔭', tag:'CHANDRA · NASA · 1999',
  ship:'chandra',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:3000, stars:[2780,2900], accel:0.02, warpMax:10000, zoom0:0.0085, focus0:'earthc',
  predHorizon:100000, predEvery:250,
  rings:[{r:R_E+60000,w:6000,label:'TARGET APOGEE 57k–63k'},{r:R_E+1000,w:600,label:''}],
  setup(){ return {x:0,y:R_E+400,vx:-circ(R_E+400),vy:0,att:Math.PI}; },
  objectives:[
   {label:'Apogee between 57,000 and 63,000 km',
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.ra-R_E>=57000&&o.ra-R_E<=63000;}},
   {label:'Perigee between 700 and 1,300 km',
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.rp-R_E>=700&&o.rp-R_E<=1300;}}],
  fail(){ return null; },
  predict:{
    q:'Burn #1 stretches your far point out to 60,000 km. Burn #2, fired AT that far point, moves…',
    choices:[
     {t:'The low point on the other side — the end you are NOT at',ok:true},
     {t:'The point you are at — that is where the engine is'},
     {t:'Both ends equally'}],
    good:'The lever always works across the orbit: apoapsis burns move periapsis, periapsis burns move apoapsis. Two burns at the two ends shape the whole ellipse — which is exactly how Chandra\'s orbit was built.',
    bad:'The lever works across the orbit: where you burn is the one place that stays put. Fire at apogee and it is perigee that moves. Two burns, one at each end, sculpt the whole ellipse.'},
  brief:{
    phys:'Two burns give you full command of an ellipse. The point where you burn stays pinned; the opposite side moves. A perigee burn sets your apogee, an apogee burn sets your perigee. This is orbital sculpting — every satellite operator’s daily craft.',
    hist:'NASA’s Chandra X-ray Observatory (launched 1999 aboard Shuttle Columbia) flies an enormous ellipse of roughly 10,000 × 140,000 km, spending most of each 64-hour lap far above Earth’s radiation belts. Yours is a scaled training version.',
    tip:'Burn prograde now to stretch apogee to ~60,000 km. Then plan the second burn like a professional: click the cyan path at apogee, drag a maneuver node until the amber plan shows perigee ~1,000 km, press J and fly it.'},
  fact:'Chandra’s mirrors are so precisely figured that if Colorado were equally smooth, Pikes Peak would stand less than an inch tall.'},

{ n:5, name:'Geostationary Express', patch:'📡', tag:'SES-8 · SPACEX · 2013',
  ship:'comsat',
  central:EARTH_CENTRAL, rails:[], maxR:5e5,
  dv:4400, stars:[3950,4150], accel:0.02, warpMax:10000, zoom0:0.0085, focus0:'earthc',
  predHorizon:110000, predEvery:250,
  rings:[{r:42164,w:2000,label:'GEO 35,786 km'}],
  setup(){ return {x:0,y:R_E+400,vx:-circ(R_E+400),vy:0,att:Math.PI}; },
  objectives:[{label:'Circular orbit at GEO: Pe & Ap within 35,786 ± 1,000 km',
    test:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.e<1&&o.rp-R_E>=34786&&o.ra-R_E<=36786&&o.ra-R_E>=34786;}}],
  fail(){ return null; },
  predict:{
    q:'A geostationary satellite hangs motionless over one spot on Earth. That means it must be…',
    choices:[
     {t:'Racing — much faster than the ISS, to keep up with the turning Earth'},
     {t:'Higher and slower — flying a lap that takes exactly one day',ok:true},
     {t:'Not really orbiting — held up on constant thrust'}],
    good:'Period grows with orbit size: 92 minutes at ISS height, 23 h 56 m at 35,786 km — one sidereal day, Earth\'s own spin. “Hanging” is a full-speed orbit that happens to match the turntable underneath it.',
    bad:'Higher is slower, steeply so: the lap takes 92 minutes at ISS height but a full day at 35,786 km. Match the lap to Earth\'s spin and the satellite seems to hang. It is not parked — it is doing 3.07 km/s, forever.'},
  brief:{
    phys:'The Hohmann transfer: the cheapest road between two circular orbits is an ellipse that kisses both. Burn once, prograde, to stretch your apogee up to GEO altitude; coast half an orbit; burn again at apogee to circularize. Textbook cost from here: about 3,860 m/s.',
    hist:'December 3, 2013 — SES-8 was Falcon 9’s first geostationary transfer mission. At 35,786 km the orbital period equals one day (23 h 56 m), so a satellite appears to hover over one spot on Earth — Arthur C. Clarke sketched the idea in 1945.',
    tip:'Prograde burn #1 until apogee ≈ 35,800 km. Then place a maneuver node on the path at apogee and drag until the amber plan sits on the GEO ring — the whole transfer, ordered in advance. PERIOD should approach 23 h 56 m.'},
  fact:'Every TV dish that never moves is pointed at the Clarke belt. It is getting crowded: dead GEO satellites are retired upward into a "graveyard orbit" 300 km higher.'},

{ n:6, name:'Orbital Chase', patch:'🤝', tag:'CREW DRAGON DEMO-2 · SPACEX / NASA · 2020',
  ship:'crew-dragon',
  central:EARTH_CENTRAL, maxR:5e5,
  rails:[{key:'iss',name:'ISS',mu:0,R:0,orbitR:6791,omega:Math.sqrt(MU_E/Math.pow(6791,3)),
          theta0:115*DEG,soi:0,draw:'iss',target:true}],
  dv:280, stars:[160,200], accel:0.02, warpMax:1000, zoom0:0.05, focus0:'earthc',
  predHorizon:12000, predEvery:200, caBodies:['iss'], caShow:1e9,
  setup(){ return {x:0,y:6791,vx:-circ(6791),vy:0,att:Math.PI}; },
  objectives:[
   {label:'Close within 30 km of the ISS', test:(S,L)=>S.flags.dTgt<30},
   {label:'Relative speed under 40 m/s', test:(S,L)=>S.flags.dTgt<30&&S.flags.vTgt<0.04}],
  tick(S,L){ const b=L.rails[0], [bx,by]=railPos(b,S.t), [bvx,bvy]=railVel(b,S.t);
    S.flags.dTgt=hyp(bx-S.x,by-S.y); S.flags.vTgt=hyp(bvx-S.vx,bvy-S.vy); },
  hud:(S,L)=>[['TGT DIST',fmtKm(S.flags.dTgt||0)],['REL VEL',fmtV(S.flags.vTgt||0)],
    ['PHASE',(()=>{const b=L.rails[0],[bx,by]=railPos(b,S.t);
      return normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG).toFixed(1)+'°';})()]],
  fail(){ return null; },
  predict:{
    q:'The Station is 115° AHEAD of you in the same orbit. To catch it, you…',
    choices:[
     {t:'Burn prograde — speed up toward it'},
     {t:'Point straight at it and thrust — it is right there'},
     {t:'Burn RETROGRADE — drop lower, lap faster, and catch up from the inside track',ok:true}],
    good:'The counter-intuitive one, and you called it: a lower orbit is a shorter, faster lap. Slow down to speed up your laps; rise again when the phase closes. Chasing directly just raises your orbit and loses ground.',
    bad:'Speeding up RAISES your orbit into a longer, slower lap — you fall further behind. To catch what is ahead, slow down: drop to the shorter inside track, lap faster, and climb back up when you arrive. Orbital mechanics is not driving.'},
  brief:{
    phys:'Rendezvous is a race you win by slowing down. A lower orbit is a shorter, faster lap — so to catch a target ahead of you, burn RETROGRADE, drop your perigee, and lap the inside track. As the phase angle closes, come back up and match orbits. Never point at the target and thrust; orbital mechanics is not driving.',
    hist:'May 30, 2020 — Bob Behnken and Doug Hurley’s Crew Dragon Endeavour became the first crewed orbital launch from US soil since 2011, docking with the ISS nineteen hours of phasing later.',
    tip:'Retrograde ~60 m/s to drop into a phasing orbit. Watch PHASE shrink toward zero over a few laps, then circularize back at 420 km as you arrive. Finish with FINE burns.'},
  fact:'On final approach both craft are moving at 7.66 km/s — eight times a rifle bullet — while closing on each other at centimeters per second. Formation flying, at orbital speed.'},

{ n:7, name:'Splashdown', patch:'🌊', tag:'DRAGON ENDEAVOUR RETURN · 2020',
  ship:'crew-dragon',
  central:EARTH_CENTRAL, maxR:5e5, rails:[],
  dv:200, stars:[115,150], accel:0.02, warpMax:1000, zoom0:0.05, focus0:'earthc',
  predHorizon:8000, predEvery:150, zone:{center:300*DEG,half:9*DEG}, entryAlt:80,
  setup(){ return {x:0,y:6791,vx:-circ(6791),vy:0,att:Math.PI}; },
  objectives:[{label:'Enter the atmosphere inside the recovery zone',
    test:(S)=>!!S.flags.entered}],
  hud:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return [['ENTRY PE',fmtKm(o.rp-R_E)]];},
  tick(S,L){ const alt=hyp(S.x,S.y)-R_E;
    if(S.flags.prevAlt!==undefined && S.flags.prevAlt>=L.entryAlt && alt<L.entryAlt){
      const ang=Math.atan2(S.y,S.x);
      const off=Math.abs(normDeg((ang-L.zone.center)/DEG));
      if(off<=L.zone.half/DEG){ S.flags.entered=true; }
      else S.flags.missKm=Math.round(off*DEG*R_E);
    }
    S.flags.prevAlt=alt; },
  fail(S){ return S.flags.missKm?`Splashdown ${S.flags.missKm.toLocaleString('en-US')} km off target — the recovery fleet can’t reach you. Your deorbit burn sets the entry point half an orbit ahead: watch the ENTRY ✕ marker and burn so it lands in the green zone.`:null; },
  predict:{
    q:'Your recovery zone is a fixed stretch of ocean. The deorbit burn happens…',
    choices:[
     {t:'Directly above the zone'},
     {t:'A long way BEFORE it — entry falls far downrange of the burn',ok:true},
     {t:'Anywhere — the atmosphere does the aiming'}],
    good:'The entry arc is shallow and long: from the burn you coast on around a large fraction of the planet before the air takes over. Burn over the zone and you splash an ocean too late. (Mission 14 flies this same rule with the picture switched off.)',
    bad:'The entry arc is long and shallow — you coast far around the planet between burn and splash. The burn happens well before the zone, and the timing IS the aiming. Watch where the prediction line meets the surface, and move the burn until it lands in the green.'},
  brief:{
    phys:'Reentry begins half a world away. A retrograde burn HERE lowers your periapsis into the atmosphere THERE — roughly 180° of orbit later. Your prediction line shows an ENTRY ✕ marker where you’ll hit the atmosphere: steer it into the recovery zone before you commit.',
    hist:'August 2, 2020 — Endeavour splashed down off Pensacola, Florida: the first American water landing in 45 years, greeted (to NASA’s dismay) by a flotilla of civilian pleasure boats.',
    tip:'About 110 m/s retrograde, fired half an orbit before the zone, drops periapsis to ~50 km. Nudge until the ENTRY ✕ sits on the beacon.'},
  fact:'Dragon hits the atmosphere at 7.6 km/s and rides a plasma sheath at 1,900 °C. From deorbit burn to splashdown takes about 50 minutes — all decided by one 100 m/s burn.'},

{ n:8, name:'Moonshot', patch:'🌙', tag:'ARTEMIS I · NASA · 2022',
  ship:'orion',
  central:EARTH_CENTRAL, rails:[moonRail(10)], maxR:1.5e6,
  dv:3600, stars:[3260,3420], accel:0.02, warpMax:100000, zoom0:0.0012, focus0:'earthc',
  predHorizon:561600, predEvery:250, caBodies:['moon'], caShow:200000, soiShow:['moon'],
  setup(){ return {x:0,y:R_E+300,vx:-circ(R_E+300),vy:0,att:Math.PI}; },
  objectives:[{label:'Enter the Moon’s sphere of influence (66,100 km)',
    test:(S,L)=>{const [mx,my]=railPos(L.rails[0],S.t); return hyp(mx-S.x,my-S.y)<66100;}}],
  hud:(S,L)=>{const b=L.rails[0],[bx,by]=railPos(b,S.t);
    return [['MOON DIST',fmtKm(hyp(bx-S.x,by-S.y))],
            ['MOON LEAD',normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG).toFixed(1)+'°']];},
  tick(S,L){ if(hyp(S.x,S.y)<R_E+2000){
    const [bx,by]=railPos(L.rails[0],S.t);
    const lead=normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG);
    if(lead>127&&lead<137&&warpVal()>100) UI.toast('TLI window approaching — Moon lead '+lead.toFixed(0)+'°. Reduce warp and prepare to burn prograde.','warn'); } },
  fail(){ return null; },
  predict:{
    q:'The Moon is 384,400 km away — and moving. Your translunar burn aims…',
    choices:[
     {t:'Straight at the Moon'},
     {t:'At empty space far ahead of it — where the Moon WILL be in three days',ok:true},
     {t:'Just behind it, to sneak into its wake'}],
    good:'You aim at an appointment, not an object: fire when the Moon leads by about 130°, and your three-day coast and its three days of travel arrive at the same point together. It moves its own diameter every hour — aim at where it is, and it simply is not there when you arrive.',
    bad:'Aim at the Moon and you arrive three days later at where it USED to be — it moves its own diameter every hour. You aim at where it will be: fire when it leads you by about 130°, and let two journeys meet.'},
  brief:{
    phys:'The Moon is a moving target 384,400 km away: you aim at where it WILL be, three days from now. One long prograde burn stretches your orbit out to lunar distance — but timing is everything. Fire when the Moon leads you by about 130°, and watch the closest-approach marker as your prediction reaches out to meet it.',
    hist:'November 16, 2022 — Artemis I: the SLS rocket sent an uncrewed Orion looping around the Moon, 25 days and 2.2 million km, flying farther from Earth than any spacecraft built for humans ever has.',
    tip:'Warp until MOON LEAD reads ≈ 131°, lock prograde, then one continuous burn of about 3,140 m/s. Trim until the CA marker dips inside the Moon’s SOI circle.'},
  fact:'Apollo’s translunar injection burn lasted almost six minutes. Get the lead angle wrong by a few degrees and the Moon simply isn’t there when you arrive — it moves its own diameter every hour.'},

{ n:9, name:'One Shot Behind the Moon', patch:'🌗', tag:'APOLLO 8 · NASA · 1968',
  ship:'apollo-csm',
  central:EARTH_CENTRAL, rails:[moonRail(135)], maxR:1.5e6,
  dv:600, stars:[420,500], accel:0.02, warpMax:5000, zoom0:0.045, focus0:'ship',
  predHorizon:120000, predEvery:150, soiShow:['moon'], frame:'moon',
  setup(){ const b=moonRail(135), [mx,my]=railPos(b,0), [mvx,mvy]=railVel(b,0);
    const ux=mx/R_MOON_ORB, uy=my/R_MOON_ORB, rp=R_M+110;
    const vp=Math.sqrt(0.83*0.83+2*MU_M/rp);
    return {x:mx+rp*ux, y:my+rp*uy, vx:mvx+vp*(-uy), vy:mvy+vp*(ux), att:null, lock:'retro'}; },
  objectives:[{label:'Capture: bound lunar orbit, apolune < 15,000 km',
    test:(S,L)=>{const b=L.rails[0], rel=relTo(L,S,b), o=elements(MU_M,rel.rx,rel.ry,rel.vx,rel.vy);
      return o.eps<0&&o.ra!==null&&o.ra-R_M<15000&&o.rp-R_M>10&&hyp(rel.rx,rel.ry)<66100;}}],
  fail(S,L){ const b=L.rails[0],[mx,my]=railPos(b,S.t);
    if(hyp(mx-S.x,my-S.y)>66100) return 'You sailed past. Hyperbolic means exactly that — without a capture burn the Moon flings you back into space. Apollo 8 got one chance too. Burn RETROGRADE at perilune, hard.';
    return null; },
  predict:{
    q:'One retrograde burn must capture you into lunar orbit. It costs least fired…',
    choices:[
     {t:'Early and far out, while everything is moving slowly'},
     {t:'At perilune — your closest, fastest point',ok:true},
     {t:'It costs the same anywhere — Δv is Δv'}],
    good:'A burn is worth most where you move fastest — deep in the well, at perilune. The same m/s spent there changes your energy most. Apollo 8 lit its one engine behind the Moon, at the bottom, out of radio contact: the right point, and the only one they could afford.',
    bad:'A burn buys the most change where you are moving fastest — at perilune, the bottom of the well. Spend the same Δv early and slow, and most of it is wasted. That is the Oberth effect, and it is why capture burns happen at closest approach.'},
  brief:{
    phys:'You are arriving hyperbolic — faster than lunar escape velocity — and you are AT perilune now. The Oberth effect makes this the cheapest place in the sky to brake: a burn where you move fastest changes your energy most. Burn retrograde immediately or the Moon throws you past.',
    hist:'December 24, 1968 — Apollo 8’s Borman, Lovell and Anders fired Lunar Orbit Insertion behind the Moon, cut off from mission control. Earth learned it had worked only when the spacecraft’s signal — and Earthrise — came around the limb.',
    tip:'Retrograde lock is already set. Thrust NOW; about 370–420 m/s captures you. Cut the burn when apolune drops below 15,000 km — don’t let perilune reach the surface.'},
  fact:'The Apollo 8 LOI burn lasted 4 minutes 2 seconds. Jim Lovell called the far side "essentially grey, like plaster of Paris" — he’d see it again, unexpectedly, on Apollo 13.'},

{ n:10, name:'The Long Way Home', patch:'🔄', tag:'APOLLO 13 · NASA · 1970',
  ship:'apollo-stack',
  central:EARTH_CENTRAL, rails:[moonRail(2.418976/DEG)], maxR:1.5e6,
  dv:150, stars:[45,80], accel:0.0015, warpMax:100000, zoom0:0.0011, focus0:'earthc',
  predHorizon:691200, predEvery:150, caBodies:['moon'], caShow:120000, soiShow:['moon'],
  setup(){ return {x:-125896.60,y:53364.54,vx:-2.143613,vy:0.332470,att:null,lock:'retro'}; },
  objectives:[
   {label:'Swing behind the Moon (pass within 30,000 km)', sticky:true,
    test:(S,L)=>{const [mx,my]=railPos(L.rails[0],S.t); return hyp(mx-S.x,my-S.y)<30000;}},
   {label:'Hit Earth’s entry corridor (perigee 0–150 km)', needsPrev:true,
    test:(S)=>!!S.flags.corridor}],
  hud:(S,L)=>{const b=L.rails[0],[bx,by]=railPos(b,S.t);
    const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    return [['MOON DIST',fmtKm(hyp(bx-S.x,by-S.y))],['EARTH PE',o.e<1||o.rp<4e5?fmtKm(o.rp-R_E):'—']];},
  tick(S,L,objDone){ const alt=hyp(S.x,S.y)-R_E;
    if(objDone[0]&&S.flags.pAlt!==undefined&&S.flags.pAlt>=400&&alt<400){
      const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      const pe=o.rp-R_E;
      if(pe>=-300&&pe<=150) S.flags.corridor=true;
      else if(pe<-300) S.flags.tooSteep=true;
      else if(!S.flags.skipWarned){ S.flags.skipWarned=true; UI.toast('Too shallow — you’ll skip off the atmosphere. Tighten perigee and try the next pass.','warn'); }
    }
    S.flags.pAlt=alt; },
  fail(S){ return S.flags.tooSteep?'Entry too steep — the capsule burned up. The corridor is razor thin: aim the post-flyby perigee at 0–150 km, then stop touching the controls.':null; },
  predict:{
    q:'The ship is crippled, 300,000 km out, still coasting toward the Moon. The fastest safe way home is…',
    choices:[
     {t:'Flip around and burn straight back the way you came'},
     {t:'Keep going — swing around the far side and let the Moon\'s gravity turn you home',ok:true},
     {t:'Kill all velocity and let Earth pull you straight down'}],
    good:'Turning back means cancelling a kilometre per second of speed and rebuying it toward home — far more than the tanks hold. The free-return costs a trim measured in tens of m/s: the Moon does the turning. That is the road Apollo 13 took, pushed by a lander engine never built for it.',
    bad:'Turning around means killing your entire outbound speed and buying it all again the other way — thousands of m/s you do not have. The free-return trajectory spends tens: keep going, loop behind the Moon, and its gravity hands you home. Houston chose it within hours.'},
  brief:{
    phys:'A quarter of the way to the Moon, centimeters per second steer thousands of kilometers. Your coast is slightly hot: uncorrected, you’ll swing wide of the Moon and miss Earth’s return corridor entirely. A free-return trajectory lets lunar gravity itself sling you home — sculpt it with tiny burns and trust the prediction line.',
    hist:'April 1970 — "Houston, we’ve had a problem." After an oxygen tank exploded 330,000 km out, Apollo 13’s crew looped behind the Moon on a free-return trajectory, steering with the Lunar Module’s engine — one critical correction, flown by hand, lasted just 14 seconds.',
    tip:'Shed about 20 m/s (mostly retrograde — you’re pre-aimed) until the predicted path bends around the Moon at ~9,000 km. After the flyby, turn ACROSS your velocity (roughly 90°) and feather FINE burns while watching EARTH PE respond — that sideways push is what steers perigee. Apollo 13 corrected course three times on the way home.'},
  fact:'Apollo 13’s crew flew the corridor manually, keeping Earth’s terminator in the window as a reference — the guidance computer was powered down to save the batteries. They hit a corridor 2° wide from 400,000 km away.'},

{ n:11, name:'The Slingshot', patch:'🪃', tag:'VOYAGER 2 · NASA · 1977',
  ship:'voyager',
  central:EARTH_CENTRAL, rails:[moonRail(104.4)], maxR:2.5e6,
  dv:120, stars:[30,60], accel:0.0015, warpMax:250000, zoom0:0.0011, focus0:'earthc',
  predHorizon:950000, predEvery:150, caBodies:['moon'], caShow:200000, soiShow:['moon'],
  setup(){ const rp=R_E+20000, a=(rp+R_MOON_ORB)/2;
    return {x:rp,y:0,vx:0,vy:Math.sqrt(MU_E*(2/rp-1/a)),att:null,lock:'pro'}; },
  objectives:[{label:'Escape Earth: hyperbolic, or apogee beyond 1.5M km',
    test:(S,L)=>{const [mx,my]=railPos(L.rails[0],S.t);
      if(hyp(mx-S.x,my-S.y)<66100) return false; // measure clear of the Moon's influence
      const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.eps>0||(o.ra!==null&&o.ra>1.5e6);}}],
  hud:(S)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    return [['ENERGY ε',o.eps.toFixed(3)+' km²/s²'],['APOGEE',o.eps>=0?'ESCAPE ✓':fmtKm(o.ra-R_E)]];},
  fail(){ return null; },
  predict:{
    q:'A clean slingshot leaves you moving FASTER relative to Earth than you arrived — for a few m/s of trim. Who paid?',
    choices:[
     {t:'The Moon — it gave up an immeasurable sliver of its own orbital momentum',ok:true},
     {t:'Nobody — gravity always gives back exactly what it takes'},
     {t:'Your tanks, indirectly'}],
    good:'Relative to the MOON you leave exactly as fast as you came — gravity balances. But the Moon itself is moving, and the encounter drags you along with its motion. Newton\'s books do balance: the Moon is now imperceptibly slower. Scale the trick up to Jupiter and you get the Grand Tour.',
    bad:'Relative to the Moon, gravity does give back what it took. But the Moon is MOVING, and swinging behind it lets its motion drag you forward — energy the Moon pays for by slowing immeasurably. Momentum is conserved; it is just conserved between very unequal partners.'},
  brief:{
    phys:'A gravity assist steals momentum from a moving world. Sweep close behind the Moon and its gravity drags you forward, flinging you out faster than you arrived — energy the Moon pays for by slowing immeasurably. Right now you’d miss by 100,000 km. A few m/s at perigee, where your speed is greatest, moves that flyby by that much.',
    hist:'Launched in 1977, Voyager 2 chained gravity assists past Jupiter, Saturn, Uranus and Neptune — the "Grand Tour", possible once every 175 years. No rocket then or now could have flown it on fuel alone.',
    tip:'You’re at perigee, prograde-locked. FINE-burn 3–5 m/s, then watch the lunar CA marker: aim ~2,500 km behind the Moon. Too close is a crater; too far and the sling fizzles. Mid-course trims are cheap insurance.'},
  fact:'Neptune’s gravity bent Voyager 2’s path 48° southward, straight to a Triton flyby — no burn required. Both Voyagers are now in interstellar space, still calling home on about 20 watts.'},

{ n:12, name:'The Window to Mars', patch:'🔴', tag:'PERSEVERANCE · NASA · 2020',
  ship:'cruise-stage',
  central:SUN_CENTRAL, maxR:6.5e8, sunMin:0.25*AU,
  rails:[
    {key:'earth',name:'EARTH',mu:0,R:R_E,orbitR:AU,omega:Math.sqrt(MU_S/Math.pow(AU,3)),theta0:0,soi:0,draw:'earthDot'},
    {key:'mars',name:'MARS',mu:MU_MARS,R:R_MARS,crash:60,orbitR:1.524*AU,
     omega:Math.sqrt(MU_S/Math.pow(1.524*AU,3)),theta0:60*DEG,soi:577000,draw:'mars',target:true}],
  dv:4500, stars:[3300,3800], accel:0.06, warpMax:1000000, zoom0:3.1e-6, focus0:'sunc',
  predHorizon:2.9e7, predEvery:250, predC:0.02, caBodies:['mars'], caShow:4e7,
  setup(){ return {x:AU,y:0,vx:0,vy:Math.sqrt(MU_S/AU),att:null,lock:'pro'}; },
  objectives:[{label:'Enter Mars’ sphere of influence (577,000 km)',
    test:(S,L)=>{const b=L.rails[1],[bx,by]=railPos(b,S.t); return hyp(bx-S.x,by-S.y)<577000;}}],
  hud:(S,L)=>{const b=L.rails[1],[bx,by]=railPos(b,S.t);
    return [['MARS DIST',fmtKm(hyp(bx-S.x,by-S.y))],
            ['MARS LEAD',normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG).toFixed(1)+'°']];},
  tick(S,L){ if(S.dvUsed<0.1){
    const b=L.rails[1],[bx,by]=railPos(b,S.t);
    const lead=normDeg((Math.atan2(by,bx)-Math.atan2(S.y,S.x))/DEG);
    if(lead>42&&lead<50&&warpVal()>2500) UI.toast('Transfer window opening — Mars lead '+lead.toFixed(0)+'°. Reduce warp; burn prograde at ≈44°.','warn'); } },
  fail(S,L){ if(hyp(S.x,S.y)<L.sunMin) return 'Too close to the Sun — systems cooked. Interplanetary transfers go OUTWARD along an ellipse; burn prograde, not down the gravity well.';
    return null; },
  predict:{
    q:'Suppose you miss this window and Mars moves on. The realistic fix is…',
    choices:[
     {t:'Burn harder — buy back the timing with Δv'},
     {t:'Aim more carefully — precision can substitute for timing'},
     {t:'Wait about 26 months. The window IS the geometry',ok:true}],
    good:'A Hohmann ellipse arrives at Mars\'s orbit at a fixed time after departure — it arrives at MARS only if Mars is there. Earth laps Mars every 780 days, so the geometry repeats every 26 months, and no reasonable Δv shortcuts it. That is why fleets leave together.',
    bad:'No reasonable Δv rescues a missed window: the transfer arrives at Mars\'s orbit on its own schedule, and Mars must be at the meeting point. Earth laps Mars every 780 days — you wait. In July 2020 three nations launched in the same three weeks for exactly this reason.'},
  brief:{
    phys:'Interplanetary flight is mostly waiting for the window. Leave when Mars leads Earth by about 44°, and a minimum-energy Hohmann ellipse — one prograde burn of ~2,940 m/s — arrives at Mars’ orbit exactly when Mars does, 8½ months later. Miss the window and no reasonable amount of Δv will save the trip; that’s why Mars launches come once every 26 months.',
    hist:'July 30, 2020 → February 18, 2021: Perseverance cruised 203 days and 472 million km, then the skycrane lowered it into Jezero Crater — the landing NASA calls the "seven minutes of terror."',
    tip:'Warp until MARS LEAD ≈ 44°, then burn prograde ~2,940 m/s. Trim until the Mars CA marker dips under 577,000 km. You’re flying at millions-to-one time warp: months pass in seconds.'},
  fact:'Every 26 months a fleet leaves for Mars in the same three-week window — in July 2020 alone: Perseverance, China’s Tianwen-1, and the UAE’s Hope, all racing down the same Hohmann road.'},

{ n:13, name:'Halo Station', patch:'🕸️', tag:'LAGRANGE L1 · EULER 1767 · JWST ERA',
  ship:'chandra', lPoints:true,
  central:EARTH_CENTRAL, rails:[moonRail(90)], maxR:8e5,
  dv:100, stars:[30,60], accel:0.005, warpMax:2500, zoom0:0.0011, focus0:'ship',
  predHorizon:250000, predEvery:250,
  setup(){ const th=Math.PI/2, w=Math.sqrt((MU_E+MU_M)/Math.pow(R_MOON_ORB,3));
    // arrive with a realistic insertion error (1,800 km high, 3 m/s hot) — parked exactly
    // on the equilibrium the instability would take weeks to notice; the job is the error
    const r=LAG_L1+1800, v=w*LAG_L1+0.003;
    return {x:Math.cos(th)*r, y:Math.sin(th)*r,
            vx:-Math.sin(th)*v, vy:Math.cos(th)*v, att:null}; },
  objectives:[
   {label:'Hold station within 2,500 km of L1 for 6 continuous hours', sticky:true,
    test:(S)=>(S.flags.holdT||0)>=21600},
   {label:'Make it a full day — 24 continuous hours on the saddle', sticky:true, needsPrev:true,
    test:(S)=>(S.flags.holdT||0)>=86400}],
  tick(S,L){ const b=L.rails[0], th=b.theta0+b.omega*S.t;
    const d=hyp(S.x-Math.cos(th)*LAG_L1, S.y-Math.sin(th)*LAG_L1);
    S.flags.l1d=d;
    const dt=S.t-(S.flags.pt||S.t); S.flags.pt=S.t;
    S.flags.holdT=d<=2500?(S.flags.holdT||0)+dt:0; },
  hud:(S)=>[['L1 DIST',fmtKm(S.flags.l1d||0)],['HOLD',fmtDur(S.flags.holdT||0)]],
  fail(S){ if((S.flags.l1d||0)>50000) return 'You slid off the saddle. L1 balances like a marble on a hilltop — it politely sheds anything that lingers off-centre. Correct the drift while it is small: a few m/s early beats a big burn late.';
    return null; },
  predict:{
    q:'Suppose you park EXACTLY on L1 and shut the engine off forever. What happens?',
    choices:[
     {t:'Nothing — the pulls balance here; that is the point of L1'},
     {t:'Any whisper of error grows on its own — balance is not stability',ok:true},
     {t:'You drift gently down to the Moon and stay there'}],
    good:'L1 is a saddle: balanced, but balanced like a marble on a hilltop. A 10 km error grows to 100 km in about four days, and off the station entirely within two weeks — nothing pushes back. JWST\'s whole job is correcting while the error is small: a few m/s a year, forever.',
    bad:'The pulls balance AT the point — but lean a metre off it and they no longer quite do, and the lean grows. L1 is a saddle, not a bowl: a 10 km error becomes 100 km in about four days. Station-keeping is not failure to park properly; it is the rent.'},
  brief:{
    phys:'Between Earth and Moon lies a point where the two pulls and the sweep of your orbit balance perfectly. Park there and you circle Earth in lockstep with the Moon, hanging on the line between them — almost. L1 is a saddle point: stable along one direction, a hilltop along the other. Getting there was the easy part (you are there). Your mission is to STAY, with a thimble of fuel and a light touch.',
    hist:'Leonhard Euler found the three in-line balance points in 1767; Joseph-Louis Lagrange added the stable L4 and L5 in 1772 — a century before anything could fly. Today the James Webb Space Telescope lives this exact mission at the Sun–Earth L2, spending a few m/s a year to sit still in the sky.',
    tip:'Watch L1 DIST. The instant it creeps, kill the drift with a tiny FINE burn along the Earth–Moon line — that is the unstable direction. Small and early beats big and late.'},
  fact:'JWST budgets roughly 2–4 m/s of station-keeping per year — the quietest driving in the solar system. The stable points L4 and L5 collect actual cosmic litter: Jupiter’s hold thousands of Trojan asteroids.'},

{ n:14, name:'The Human Computer', patch:'🧮', tag:'FRIENDSHIP 7 · GLENN & JOHNSON · 1962',
  ship:'mercury', noPred:true,
  central:EARTH_CENTRAL, maxR:5e5, rails:[],
  dv:200, stars:[115,150], accel:0.02, warpMax:1000, zoom0:0.05, focus0:'earthc',
  predHorizon:8000, predEvery:150, zone:{center:200*DEG,half:9*DEG}, entryAlt:80,
  setup(){ return {x:0,y:6791,vx:-circ(6791),vy:0,att:Math.PI}; },
  objectives:[{label:'Enter the atmosphere inside the recovery zone — with no prediction line',
    test:(S)=>!!S.flags.entered}],
  hud:(S,L)=>{const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    const ccw=(S.x*S.vy-S.y*S.vx)>0;
    let ahead=(L.zone.center-Math.atan2(S.y,S.x))/DEG; if(!ccw) ahead=-ahead;
    ahead=((ahead%360)+360)%360;
    return [['ENTRY PE',fmtKm(o.rp-R_E)],['ZONE AHEAD',Math.round(ahead)+'°']];},
  tick(S,L){ const alt=hyp(S.x,S.y)-R_E;
    if(S.flags.prevAlt!==undefined && S.flags.prevAlt>=L.entryAlt && alt<L.entryAlt){
      const ang=Math.atan2(S.y,S.x);
      const off=Math.abs(normDeg((ang-L.zone.center)/DEG));
      if(off<=L.zone.half/DEG){ S.flags.entered=true; }
      else S.flags.missKm=Math.round(off*DEG*R_E);
    }
    S.flags.prevAlt=alt; },
  fail(S){ return S.flags.missKm?`Splashdown ${S.flags.missKm.toLocaleString('en-US')} km off target. Johnson’s rule: entry falls about 140° of travel past the burn. Start the retro burn when ZONE AHEAD reads ≈140°, bring ENTRY PE down to ~40 km, and trust the arithmetic.`:null; },
  predict:{
    q:'No cyan line today. Johnson\'s arithmetic instead: fire the retro burn, and the capsule comes down…',
    choices:[
     {t:'Where you fired it'},
     {t:'About 140° of travel past the burn — a third of the way around the world',ok:true},
     {t:'Exactly opposite the burn — 180° around'}],
    good:'The deorbit burn barely bends the orbit; the capsule coasts on around a shallow arc for about 140° of travel before the air finally takes it. That number — computed by hand — is what Glenn trusted over the machines. Now fly it: burn when ZONE AHEAD reads ≈140°.',
    bad:'The burn is small and the entry arc is long: about 140° of coasting between retrofire and splashdown. That is the corridor rule Katherine Johnson computed by hand, and it is all you need — burn when ZONE AHEAD reads ≈140° and trust the arithmetic.'},
  brief:{
    phys:'The same reentry you flew for Dragon — but the cyan line is switched OFF. You will fly it the way 1962 flew it: on arithmetic. Two numbers replace the picture. ZONE AHEAD is how far around the recovery zone sits; ENTRY PE is how deep your path dips. The corridor rule, computed by hand before you were born: entry happens about 140° of travel after the deorbit burn.',
    hist:'John Glenn would not fly Friendship 7 until Katherine Johnson personally re-checked the IBM’s trajectory numbers — “If she says they’re good, then I’m ready to go.” She had already done Shepard’s arc by hand, and would go on to help send Apollo to the Moon and bring 13 home.',
    tip:'Warp until ZONE AHEAD ≈ 140°, retrograde-lock (E), burn ENTRY PE down to ~40 km, then ride it in. If you burned a beat early or late, FINE-trim: every second of travel moves the entry point.'},
  fact:'NASA’s “computers” were people — many of them Black women mathematicians working without bylines. Johnson’s first signed report came only in 1960. In 2015, at age 97, she received the Presidential Medal of Freedom.'},

{ n:15, free:true, name:'Free Flight', patch:'🧪', tag:'SANDBOX · EARTH–MOON SYSTEM',
  central:EARTH_CENTRAL, rails:[moonRail(40)], maxR:3e6,
  dv:12000, stars:[1e9,1e9], accel:0.02, warpMax:250000, zoom0:0.0012, focus0:'earthc',
  predHorizon:700000, predEvery:200, caBodies:['moon'], caShow:200000, soiShow:['moon'],
  frame:'moon', frameAuto:true,
  setup(){ return {x:0,y:R_E+300,vx:-circ(R_E+300),vy:0,att:Math.PI}; },
  objectives:[],
  fail(){ return null; },
  brief:{
    phys:'No objectives, no grades — the whole Earth–Moon system and 12 km/s of Δv. Fly a figure-eight. Skim the atmosphere. Break something. Every maneuver you learned works here.',
    hist:'Every technique in this academy — Hohmann transfers, phasing, Oberth burns, free returns, gravity assists — was flown for real by people who had one attempt and no restart button.',
    tip:'Try flying an Apollo-style free return: TLI at ~131° lead but slightly shallow, and let the Moon hand you home.'},
  fact:'Flight over. The sky is not the limit.'},

/* ---- Act III opener: Halley's wager. A free:true story beat appended AFTER the
   sandbox — mission numbers 1-14 are load-bearing and never move; the Journey
   sequences the campaign, not n-arithmetic. Everything below is derived from three
   real, mutually consistent Halley elements (rp, ra, and the a they imply) via
   vis-viva; no state vector is hand-tuned. Flown CLOCKWISE because 1P/Halley really
   is retrograde (inclination 162.3°) — in a 2-D sim that costs one minus sign. */
{ n:16, free:true, name:'The Comet', patch:'☄️', tag:'1P/HALLEY · PREDICTED 1705 · RETURNED 1758',
  badge:'STORY',
  central:SUN_CENTRAL, rails:[], maxR:8e9, sunMin:0.25*AU,
  dv:0, stars:[1e9,1e9], accel:0, warpMax:25000000, zoom0:1.0e-6, zoomMin:6e-8, focus0:'sunc',
  predHorizon:1.5e8, predEvery:400, predC:0.03,
  kepler:true,
  // the planets' real orbits, as reference circles only — no third bodies, so the
  // ellipse stays an exact two-body problem and the equal-areas lesson stays exact
  rings:[{r:AU,w:2e5,label:'EARTH · 1 AU'},
         {r:5.204*AU,w:2e5,label:'JUPITER · 5.2 AU'},
         {r:30.07*AU,w:2e5,label:'NEPTUNE · 30.1 AU'}],
  setup(){ // start AT perihelion, moving clockwise: the fastest the comet ever moves
    return {x:HAL_RP,y:0,vx:0,vy:-Math.sqrt(MU_S*(2/HAL_RP-1/HAL_A)),att:null}; },
  objectives:[
   {label:'Ride out to aphelion, 35 AU — watch the slices: equal areas, wildly different shapes',
    sticky:true,
    test:(S,L)=>{const o=elements(L.mu,S.x,S.y,S.vx,S.vy);
      return o.ra!==null&&hyp(S.x,S.y)>=o.ra*0.995;}},
   {label:'Fall back to perihelion — one full orbit, exactly as long as PERIOD said',
    sticky:true, needsPrev:true,
    test:(S,L)=>{const o=elements(L.mu,S.x,S.y,S.vx,S.vy);
      return hyp(S.x,S.y)<=o.rp*1.02;}}],
  /* Halley's wager. The commitment has to be made from a NUMBER, because the picture
     cannot supply it: predict() is capped at 1,600 steps of at most 90,000 s, a ceiling
     of about 4.6 years — 6% of this orbit. The cyan line dwindles into the dark and
     stops. That is exactly the position Halley was in, and it is the point. */
  predict:{
    q:'The cyan line reaches only ~4.6 years ahead — it cannot show you the return. But <b>YOUR PERIOD</b> is on the telemetry, and that is all Halley had. He watched this comet round the Sun in <b>1682</b>. <b>When does it come back?</b>',
    choices:[
     {t:'About 1705 — soon enough that Halley sees it himself'},
     {t:'About 1758 — sixteen years after his death',ok:true},
     {t:'About 1834 — a century and a half on'},
     {t:'Never — nothing this stretched comes back'}],
    good:'That is Halley’s own number. 1682 + 75.3 years lands in late 1757, and he published “about 1758” — in 1705, aged 46, knowing perfectly well he would not live to check. He died in 1742. The comet was picked up again on 25 December 1758 and rounded the Sun in March 1759. Now warp, and watch your own ellipse keep the same appointment.',
    bad:'1682 + 75.3 years lands in late 1757. Halley published “about 1758” in 1705, aged 46, knowing he would not live to check — he died in 1742, sixteen years short. The comet was re-sighted on 25 December 1758 and rounded the Sun in March 1759. Warp, and hold your orbit to the same schedule.'},
  // fmtDur tops out in days (a 75-year period reads '27502d 07h'), and it is shared by
  // every readout in the game — so the years live in the level's own rows instead.
  hud:(S,L)=>{const o=elements(L.mu,S.x,S.y,S.vx,S.vy);
    return [['YOUR PERIOD',o.T?(o.T/HAL_YR).toFixed(1)+' YEARS':'—'],
            ['SUN DISTANCE',(hyp(S.x,S.y)/AU).toFixed(3)+' AU'],
            ['ELAPSED',(S.t/HAL_YR).toFixed(1)+' YEARS']];},
  tick(S,L){ const r=hyp(S.x,S.y);
    // one nudge apiece: the top warp rung, and the fact that the line stops before the return
    if(!S.flags.warnWarp&&r>2.2*AU&&warpVal()<5000000){ S.flags.warnWarp=true;
      UI.toast('Aphelion is 35 AU away. Press . to keep climbing — this comet alone goes to 25,000,000×.','warn'); }
    if(!S.flags.warnPred&&r>6*AU){ S.flags.warnPred=true;
      UI.toast('The cyan line has run out — it only reaches 4.6 years ahead. Read PERIOD instead; that is all Halley had.','warn'); } },
  fail(S,L){ if(hyp(S.x,S.y)<L.sunMin) return 'Sun-grazing was not the plan. Restart — a comet on this ellipse never comes closer than 0.586 AU.';
    return null; },
  brief:{
    phys:'No engine. One ellipse, and it is a real one: perihelion 0.586 AU, aphelion 35.08 AU, eccentricity 0.967 — so stretched that you spend a handful of years inside the planets and most of a human lifetime out in the dark. You start at perihelion doing 54.6 km/s. At the far end you will be crawling at 0.91. The equal-areas sketch is on, and it is the whole lesson: every shaded slice covers the same area in the same time, which is why the thin ones out at aphelion are so long. Note what your path does NOT do: the cyan prediction line reaches only about 4.6 years ahead, then simply stops in the dark. You cannot see the return. You have to compute it.',
    hist:'Edmond Halley applied Newton’s brand-new methods to the comet of 1682, recognised it as the same object recorded in 1531 and 1607, and published in 1705 that it would come back around 1758. He was 46, and he knew he would not live to see it. He was right: it was picked up again on Christmas night 1758 and rounded the Sun in March 1759. Halley had died in 1742, sixteen years early. Nobody argued seriously with the Principia afterwards.',
    tip:'Read YOUR PERIOD off the telemetry, commit your answer on the wager card, then warp. Press . repeatedly — this level unlocks a 25,000,000× rung no mission has. Scroll to zoom out; your orbit is 35 AU across and crosses Neptune’s.'},
  fact:'You flew one full revolution of 1P/Halley — 75.3 years, and the ellipse closed on itself to better than a thousandth of a percent. Halley never got to do that. He computed the date, printed it, and died sixteen years short. The comet came anyway, on time, and it has been back in 1835, 1910 and 1986. Next perihelion: 28 July 2061.',
  resultStat:(S)=>['ONE ORBIT',(S.t/HAL_YR).toFixed(1)+' YEARS']},

/* ---- Act III closer: Le Verrier's detective story. A survey craft rides Uranus's own
   orbit; a real Neptune (its true mass), undrawn until found, tugs that orbit off its
   computed path. The drift is accelAt's third-body term and nothing else — not scripted,
   not keyframed. The player reads the residual, works out where the mass must be, aims at
   empty sky, and Neptune is there. A free:true story beat, n:17 — missions 1-14 never move. */
{ n:17, free:true, name:'The Invisible Planet', patch:'🖋️', tag:'NEPTUNE · LE VERRIER · 1846', badge:'STORY',
  survey:true,
  central:SUN_CENTRAL, rails:[neptuneRail()], maxR:8e9,
  dv:0, stars:[1e9,1e9], accel:0, warpMax:25000000, zoom0:1.2e-7, zoomMin:5e-8, focus0:'sunc',
  noPred:true,
  rings:[{r:AU,w:2e5,label:'EARTH · 1 AU'},
         {r:URA_A,w:2e5,label:'YOUR SURVEY ORBIT · 19.2 AU'}],
  setup(){ this.rails[0].hidden=true;                 // re-hide the planet on every (re)start
    this._rp0=null;                                    // the discovery replay restarts too
    /* The telescope rides along the path (a prograde lock) until the player turns it. A fixed
       bearing would drift onto the answer: att π/2 sat 2° off Neptune at the reversal, so the
       plate found it untouched. Prograde is always ~90° off the radial the player must find. */
    return {x:URA_A,y:0,vx:0,vy:SUR_V0,att:null,lock:'pro'}; },
  /* The twin: the SAME craft integrated against the Sun ALONE — the ephemeris the survey
     team computed before anyone knew Neptune was there. Residual = observed − this. Same
     rk4, run inside the level's own tick, exactly the ghost:true trick the cannon uses. */
  _twinStep(S){ const tw=S.flags.twin||(S.flags.twin={x:URA_A,y:0,vx:0,vy:SUR_V0,t:0});
    const dt=S.t-tw.t;
    if(dt>0){ const ns=rk4(SURVEY_SOLO,[tw.x,tw.y,tw.vx,tw.vy],S.t,dt,null);
      tw.x=ns[0];tw.y=ns[1];tw.vx=ns[2];tw.vy=ns[3];tw.t=S.t; } return tw; },
  _resid(S){ const tw=S.flags.twin; return tw?hyp(S.x-tw.x,S.y-tw.y):0; },
  /* The unexplained tug = accelAt (with Neptune) minus the two-body Sun term = Neptune's
     pull alone, split into along-track (tan) and radially-outward (rad). The tug reverses
     sign at conjunction — the instant the mass is level with you, straight out from the Sun. */
  _pull(S,L){ const r3=Math.pow(S.x*S.x+S.y*S.y,1.5), a=accelAt(L,S.x,S.y,S.t,null);
    const px=a[0]+L.mu*S.x/r3, py=a[1]+L.mu*S.y/r3;
    const vh=hyp(S.vx,S.vy)||1, rh=hyp(S.x,S.y)||1;
    return {tan:(px*S.vx+py*S.vy)/vh, rad:(px*S.x+py*S.y)/rh, mag:hyp(px,py)}; },
  /* The clock, by stage: the gap builds quickly, but the pull — the part the player has to
     reason from — gets ~30 s of wall clock instead of the ~5 s it had at a flat 25,000,000×. */
  surveyWarp(S){ return S.flags.readAnomaly?6000000:25000000; },
  _abeam(S,L){ const p=L._pull(S,L); return p.rad>0&&Math.abs(p.tan)<0.15*Math.abs(p.rad); },
  /* Sight the empty sky. Pure (only S + the level): reads the telescope bearing S.att,
     compares it to the true bearing to the hidden mass, and reveals Neptune only if the
     residual is real AND the aim is within tolerance — a wrong aim finds empty sky. */
  expose(S,L){ const nep=L.rails[0], np=railPos(nep,S.t);
    if(L._resid(S)<SUR_RESID){ S.flags.lastShot={reason:'noise'}; return {hit:false,reason:'noise'}; }
    let err=S.att-Math.atan2(np[1]-S.y,np[0]-S.x); err=Math.atan2(Math.sin(err),Math.cos(err));
    const missDeg=Math.abs(err)/DEG, hit=Math.abs(err)<=SUR_TOL;
    S.flags.lastShot={reason:hit?'hit':'miss',missDeg};
    if(hit){ S.flags.found=true; nep.hidden=false; }
    return {hit,reason:hit?'hit':'miss',missDeg}; },
  objectives:[
   {label:'Compare predicted and observed positions — find the unexplained gap', sticky:true,
    test:(S,L)=>L._resid(S)>=SUR_RESID},
   {label:'Follow the pull, predict where the hidden mass is, and find it with the telescope', sticky:true, needsPrev:true,
    test:(S)=>!!S.flags.discoveryRead}],
  tick(S,L){ L._twinStep(S);
    // Stage 1 (the timetable) holds on the first substep until the player starts the survey.
    if(!S.flags.begun&&!G.demo){ G.rest=true; return; }
    // Hold each piece of evidence until the player has read it. Physics stays unchanged.
    if(L._resid(S)>=SUR_RESID&&!S.flags.readAnomaly) G.rest=true;
    const p=L._pull(S,L);
    /* The history of the along-track pull: the survey pod graphs it, the map's arrow scales
       by its peak, and the discovery replay walks it. One sample per 0.2 simulated years. */
    const lg=S.flags.log||(S.flags.log=[]);
    if(!lg.length||S.t-lg[lg.length-1].t>=0.2*HAL_YR){ lg.push({t:S.t,x:S.x,y:S.y,tan:p.tan});
      S.flags.tanMax=Math.max(S.flags.tanMax||0,Math.abs(p.tan)); }
    if(S.flags.readAnomaly&&p.rad>0&&p.tan<=0&&!S.flags.sightReady){
      S.flags.sightReady=true; G.rest=true;
      lg.push({t:S.t,x:S.x,y:S.y,tan:p.tan});          // the graph ends AT the flip, not up to 0.2 yr before it
      UI.announce('The pull has changed direction. Observation held — take your time to aim.');
    }
  },
  // fmtKm handles the residual; the tug and sight bearing live in their own rows
  hud(S,L){ const p=L._pull(S,L);
    const tug=!G.objDone[0]?'— building —':(L._abeam(S,L)?'◉ ABEAM — SIGHT OUT':(p.tan>0?'▲ PULLED AHEAD':'▼ HELD BACK'));
    const bd=((S.att/Math.PI*180)%360+360)%360;
    return [['RESIDUAL',fmtKm(L._resid(S))],['TUG',tug],['SIGHT',bd.toFixed(0)+'°']]; },
  fail(S,L){ return null; },
  /* Asked LATE: at the reversal, in the survey pod, after the evidence — not at launch,
     when there is nothing yet to reason from. Each wrong choice carries its own nudge, and
     none of them names the answer: the telescope plate is the test of the prediction. */
  predict:{ late:true,
    q:'For years something pulled you <b>forward</b>. Now it pulls you <b>back</b>: you have just passed it. Where is the hidden mass right now?',
    choices:[
     {t:'Straight ahead of you, along your orbit',
      why:'If it were still ahead, it would still be pulling you forward. Right now the pull along your path is zero, so the mass is neither ahead of you nor behind you.'},
     {t:'Straight out from the Sun, beyond your orbit',ok:true},
     {t:'Between you and the Sun, inside your orbit',
      why:'Level with you, yes. But think about who caught whom. You were pulled forward first and back second, so YOU caught IT up. A world inside your orbit moves faster than you and would have overtaken you instead.'},
     {t:'Behind you, along your orbit',
      why:'You have only just passed it. At this instant the pull along your path is zero, so the mass is not behind you yet. It is level with you, off to one side.'}],
    good:'A pull that is neither forward nor back points sideways, so the mass is level with you. And you were catching it up, so it moves slower than you: it is on an outer orbit, straight out from the Sun.',
    bad:'Not quite. Use the two clues: the pull along your path is zero right now, and you were the one catching up. Then aim the telescope where those two clues point.'},
  brief:{
    phys:'Your survey craft rides Uranus’s orbit. Two positions start together: where the Sun’s gravity alone says you should be (the tables), and where you really are. If they drift apart, something else is pulling on you. Watch the gap, follow the pull, predict where the hidden mass is, and point a telescope there. About 2–3 minutes; years pass automatically and the clock holds at every clue.',
    hist:'In 1846, Urbain Le Verrier calculated where an unknown planet must be to explain discrepancies in Uranus’s orbit. Johann Galle and Heinrich d’Arrest found Neptune near his predicted position on 23 September. John Couch Adams independently investigated the same problem. This mission is a simplified gravity experiment, not a reconstruction of their calculations: you ride a survey orbit and use the reversal of a gravitational pull to choose a direction.',
    tip:'The clock holds at every clue, so you cannot miss a moment while reading. Once the gap appears, watch the amber arrow on your craft: it is the extra pull along your path, and what it does next is the whole clue.'},
  fact:'A prediction became a planet. Uranus ran ahead of its tables until about 1822, then fell behind: it had passed Neptune. Le Verrier calculated a position from those discrepancies; on 23 September 1846, the first night they looked, Galle and d’Arrest found Neptune about 1° from it. Here, a simplified survey and a changing gravitational pull let you make the same kind of leap: from evidence, to a prediction, to a telescope confirmation.',
  resultStat:(S,L)=>{ const np=railPos(L.rails[0],S.t);
    return ['NEPTUNE FOUND AT',(((Math.atan2(np[1],np[0])/Math.PI*180)%360+360)%360).toFixed(0)+'° ECLIPTIC']; }},

