/* ============================== GAME STATE ============================== */
const cv=document.getElementById('space'), ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){ DPR=Math.min(window.devicePixelRatio||1,2);
  W=window.innerWidth; H=window.innerHeight;
  cv.width=W*DPR; cv.height=H*DPR; cv.style.width=W+'px'; cv.style.height=H+'px'; }
window.addEventListener('resize',resize); resize();

/* Phone/tablet layout switch. The JS owns this decision rather than the cascade alone,
   because UI.showHud() writes an inline display on #telemetry and an inline style beats a
   media query — the old `@media{#telemetry{display:none}}` was in fact never winning.
   Must stay in step with the @media (max-width:760px) breakpoint in the CSS. */
const NARROW_W=760;
function narrowView(){ return (window.innerWidth||1024)<=NARROW_W; }
/* Touch, asked properly: a coarse pointer, not a narrow window. A tablet at 1024px is a
   touch device and a small desktop window is not. Inert where matchMedia is absent. */
function coarsePointer(){
  return !!(window.matchMedia&&window.matchMedia('(pointer:coarse)').matches);
}
/* Lesson text is written for a keyboard ("Press Q", "hold W", "FIRE (⏎)"). On glass there
   are no keys, only the buttons — so every string a player reads as an instruction passes
   through here and has its keys swapped for the button that does the same thing. Order
   matters: whole phrases first, bare keys last. ··· is the touch sheet (GLASS). */
const TOUCH_WORDS=[
  [/← → set the muzzle speed and SHIFT\+← → walks it in whole km\/s, ⏎ ENTER fires, R starts the lesson over\./g,
    '◀ ▶ set the muzzle speed, FIRE fires, and ↺ (under ···) starts the lesson over.'],
  [/ \(← →, hold SHIFT for big steps\)/g,' (◀ ▶)'],
  [/A \/ D, ← \/ →, or the ⟲ ⟳ buttons/g,'the ⟲ ⟳ buttons'],
  [/THRUST \(W \/ SPACE\)/g,'THRUST'],
  [/ \(⏎\)/g,''], [/press ⏎/g,'tap ◎ EXPOSE PLATE'],
  [/Hold SHIFT \(FINE\)/g,'Use FINE'],
  [/\b([Pp])ress Q\b/g,(m,p)=>(p==='P'?'T':'t')+'ap PRO'], [/\b([Pp])ress E\b/g,(m,p)=>(p==='P'?'T':'t')+'ap RET'],
  [/\b([Pp])ress J\b/g,(m,p)=>(p==='P'?'T':'t')+'ap ALIGN'], [/\b([Pp])ress \.(?=\s)/g,(m,p)=>(p==='P'?'T':'t')+'ap +'],
  [/\b([Pp])ress K\b/g,(m,p)=>(p==='P'?'T':'t')+'ap ◔ (under ···)'],
  [/\b([Pp])ress \?(?=\s)/g,(m,p)=>(p==='P'?'T':'t')+'ap ? (under ···)'],
  [/\b([Pp])ress R\b/g,(m,p)=>(p==='P'?'T':'t')+'ap ↺ (under ···)'],
  [/\bhold \. /g,'keep tapping + '],
  [/\b(hold|HOLD|Keep) W\b/g,(m,w)=>w+' THRUST'], [/\bW held\b/g,'THRUST held'],
  [/ \(or the V key\)/g,''], [/ \/ the \. key/g,''], [/\bwith A\b/g,'with ⟲'],
  [/\((A ?\/ ?D)\)/g,'(⟲ ⟳)'], [/\(Q\)/g,'(PRO)'], [/\(E\)/g,'(RET)'], [/\(J\)/g,'(ALIGN)'],
  [/\(\.\)/g,'(+)'], [/\(,\)/g,'(−)'],
  [/scroll or pinch/g,'pinch'], [/\bscroll\b/g,'pinch'], [/\bScroll\b/g,'Pinch'],
  [/\bclick\b/g,'tap'], [/\bClick\b/g,'Tap'], [/\bCLICK\b/g,'TAP'],
];
/* Predict FIRST, in the three labs. NEXT is never a dead button — on a phone the question can
   be below the fold of a scrolling card, and a greyed NEXT said nothing about why. While the
   card is unanswered NEXT waits (aria-disabled), and pressing it brings the question to you. */
function predWait(btn,on){ if(!btn) return; btn.disabled=false;
  if(btn.classList) btn.classList.toggle('wait',on);
  if(btn.setAttribute) btn.setAttribute('aria-disabled',on?'true':'false'); }
function predNudge(k){ const b=$(k+'Next'), box=$(k+'Predict');
  if(!b||!b.classList||!b.classList.contains('wait')) return false;
  if(box){ if(box.scrollIntoView) box.scrollIntoView({block:'center',behavior:MOTION.reduced()?'auto':'smooth'});
    if(box.classList){ box.classList.remove('nudge'); void box.offsetWidth; box.classList.add('nudge'); } }
  AUD.blip(300,0.08,'sine',0.04); return true; }
function forTouch(s){
  if(typeof s!=='string'||!coarsePointer()) return s;
  for(const [a,b] of TOUCH_WORDS) s=s.replace(a,b);
  return s;
}

// star colours by temperature: most white-blue, some warm, a few hot blue and a few orange
const STAR_TINT=['#cfe0f5','#cfe0f5','#ffffff','#fff1d8','#ffe2b8','#b9d0ff','#ffc89a'];
const STARS=[]; (function(){ for(let i=0;i<520;i++){ const big=Math.random();
  STARS.push({x:Math.random(),y:Math.random(), s:big<0.03?2.2:big<0.14?1.5:0.9,
    a:big<0.03?0.95:0.22+Math.random()*0.5, c:STAR_TINT[Math.floor(Math.random()*STAR_TINT.length)]}); } })();

const G={
  mode:'title',            // title|levels|brief|run|paused|over
  L:null, S:null,          // level, sim state
  cam:{cx:0,cy:0,zoom:0.01,focus:'ship',panX:0,panY:0},
  pred:null, predAt:-1e9,
  warpIdx:0, over:null, demo:true,
  particles:[], lastFrame:0,
  // flight recorder (slice 3): the run just flown, the run being raced, and where it came from
  run:null, ghost:null, ghostLabel:'', challenge:null,
};
const INPUT={thrust:false,rotL:false,rotR:false,fine:false,fineLatch:false};

function warpVal(){ return PACE.on&&!G.demo?PACE.w:WARP_LADDER[G.warpIdx]; }   // the director's, while it drives
function warpLadderMax(L){ let i=WARP_LADDER.length-1; while(WARP_LADDER[i]>L.warpMax)i--; return i; }

/* One-time contextual hints: teach each tool at the mission where it first matters,
   then never mention it again (persisted in SAVE.data.hints). */
/* One-time onboarding nudges. They QUEUE rather than stack: startLevel can fire two in the
   same tick (on glass, hintTwist + hintExplain), and two dense multi-line toasts rendered at
   once cover the mission panel they exist to support — worst exactly where the screen is
   smallest and the player is newest. UI.toast itself is left alone; simultaneous toasts are
   legitimate for mission events, and this is only the first-run tips that must not compete.
   Claiming the key still happens immediately, so "one each, ever" is unchanged. */
const HINTS={
  q:[], showing:false, GAP:4600,
  show(key,msg){ const h=SAVE.data.hints=SAVE.data.hints||{};
    if(h[key]) return false; h[key]=true; SAVE.store();
    this.q.push(STR.f('tip',{msg:msg})); this.pump(); return true; },
  /* On a phone a toast drops below the mission panel (--panelH); while that panel is tall —
     an open PREDICT FIRST card — "below" is on top of the pods the player needs next. So a
     tip waits for the panel to tuck away, up to 20 s, rather than landing on the controls. */
  held(){ const p=$('missionPanel');
    if(!(UI.hudOn&&narrowView()&&p&&!p.classList.contains('clps'))) return false;
    return (p.offsetHeight||0)>(window.innerHeight||800)*0.4; },
  pump(){ if(this.showing||!this.q.length) return;
    if(this.held()&&(this.heldFor=(this.heldFor||0)+1)<=20){
      this.showing=true; setTimeout(()=>{ this.showing=false; this.pump(); },1000); return; }
    this.heldFor=0;
    this.showing=true; UI.toast(this.q.shift(),'warn');
    setTimeout(()=>{ this.showing=false; this.pump(); },this.GAP); },
};
function startLevel(L){
  G.L=L;
  const st=L.setup();
  G.S={t:0,x:st.x,y:st.y,vx:st.vx,vy:st.vy,
    att:st.att!==null&&st.att!==undefined?st.att:Math.atan2(st.vy,st.vx),
    lock:st.lock||null,
    dvLeft:L.dv/1000, dvUsed:0, flags:{}, trail:[], trailAcc:0, dvWarned:false};
  G.objDone=L.objectives.map(()=>false);
  /* Most levels open at 1x. The cannon does not: a shot takes 147 s of flight at 1 km/s and
     969 s at 7.75, so at real time the lesson would be the very "watch a number not move"
     problem it exists to fix. It opens wound on, and the ladder is still the player's. */
  G.warpIdx=L.warp0!==undefined?Math.min(L.warp0,warpLadderMax(L)):0;
  PACE.start(L);
  G.over=null; G.rest=null; G.particles.length=0; G.pred=null; G.predAt=-1e9;
  REC.start();                              // every run is recorded; keeping it is endLevel's call
  G.run=null;
  /* A shared run is the ghost for as long as you keep flying the mission it belongs to, so a
     retry still races it. With no challenge, endLevel falls back to your own previous best. */
  G.ghost=(G.challenge&&G.challenge.n===L.n)?G.challenge:null;
  // a designed mission's ghost is the reference run that proved it flyable (P5)
  G.ghostLabel=G.ghost?(G.ghost.ref?STR.wsRefPilot:'THE SHARED RUN'):'';
  /* Debt R7 made the ghost visible DURING flight, so it has to exist during flight: with no
     shared run, your own previous best is loaded here rather than discovered by endLevel.
     (endLevel's own late load still stands behind this, and still reads the stored best
     BEFORE the new one overwrites it — this runs earlier still, so that contract holds.) */
  if(!G.ghost){
    const prev=(SAVE.data.runs||{})['l'+L.n];
    if(prev){ const g=RUNC.decode(prev);
      if(g){ const pb=SAVE.data.best['l'+L.n];
        g.dv=pb!==undefined?pb:null; G.ghost=g; G.ghostLabel='YOUR PREVIOUS BEST'; } }
  }
  /* The live rival (debt R7): the ghost's schedule flown once, here, into a time-indexed
     track that a render pass reads and nothing writes. G.rival is the marker's one named
     home — the .srOnly mirror of canvas annotations (debt R10, slice P4) mirrors from it. */
  G.rival=null;
  if(G.ghost&&G.ghost.segs&&G.ghost.segs.length){
    const tr=RPL.track(L,G.ghost);
    if(tr) G.rival={track:tr,label:G.ghostLabel,
      tag:G.ghost.ref?STR.wsRefTag:(G.ghost===G.challenge?STR.rivalTag:STR.rivalBestTag),
      x:0,y:0,t:0,done:false};
  }
  if(G.rival) HINTS.show('rival',STR.hintRival);
  /* zoom0 was framed for a desktop window; on a phone the cannon's Earth came out ~640px across,
     wider than the screen, with its muzzle under the HUD. Scale the opening frame to the width. */
  G.cam.zoom=L.zoom0*(narrowView()?Math.min(1,(window.innerWidth||1024)/600):1); G.cam.focus=L.focus0||'ship'; G.cam.panX=0; G.cam.panY=0;
  G.cam.auto=!!L.cannon; G.cam.ac=null; G.cam.at=0;   // the cannon frames its own shots (camAuto)
  VIEW.snap(); GLOBE.aim(L,G.S);
  UI.syncFocus();
  G.demo=false;
  KEP.reset(); NODE.clear(); G.predPulse=0;
  /* Levels whose lesson IS the sketch turn it on for the duration. KEP.on is global and
     persisted as SAVE.data.kepler, so the player's own preference is stashed in G.kepPrev
     and handed back in endLevel — a story beat must not silently rewrite a saved setting.
     Nothing here touches SAVE; only KEP.toggle() (the player's own hand) ever writes it. */
  if(L.kepler){ if(G.kepPrev===undefined) G.kepPrev=KEP.on; KEP.on=true; JRNL.unlock('kepler'); }
  else KEP.restorePref();
  press($('kepBtn'),KEP.on);
  UI.buildMission(); UI.showHud(true);
  G.mode='run';
  /* The flight keys need an owner. Without this, focus is still on LAUNCH — a button that is
     now display:none — so Chrome drops it to <body>, the first Tab restarts from the top of
     the document, and Space (which a browser turns into a click on a focused button) does
     nothing at all instead of firing the engine. */
  UI.focusFlight();
  UI.announce(STR.f('sayMission',{tag:missionTag(L),name:L.name,
    first:L.objectives[0]?L.objectives[0].label:STR.freeFlight}));
  /* On glass there are no A/D keys and the ⟲/⟳ buttons are the least obvious thing on the
     bar, so the gesture that replaces them is named on arrival rather than discovered by
     accident — the same rule every other tool in the game is held to. */
  if(coarsePointer())
    HINTS.show('twist',STR.hintTwist);
  /* Explain Mode is the game's answer to "what does that readout mean" — so it is named at
     the FIRST screen that shows a readout, not at Mission 01, three levels after the HUD's
     abbreviations started appearing (First Words, debt R19). Still one-time. */
  HINTS.show('explain',STR.hintExplain);
  // first-use nudges, one each, at the mission where the tool starts paying off
  if(!L.tut&&!L.free){
    if(L.n===3) HINTS.show('kepler',STR.hintKepler);
    if(L.n>=4&&!L.noPred&&HINTS.show('node',STR.hintNode))
      G.predPulse=performance.now()+7000;
  }
  // The Comet's whole experience is waiting, so the two things that make the wait
  // bearable get named on arrival rather than discovered by accident.
  if(L.kepler&&L.warpMax>=25000000)
    HINTS.show('comet',STR.hintComet);
  if(L.survey){ G.warpIdx=warpLadderMax(L); UI.syncWarp(); }
}

/* demo sim for title screen */
/* The menus' backdrop. It used to be a small Earth and a 46,000 km ellipse drawn dead centre,
   straight through the tagline and START. Now: a big lit limb rising from the bottom of the
   screen and a constellation in low orbit gliding across it, below every line of text. One
   ship is integrated for real; the others are that state rotated by 90°, 180°, 270° — exact
   for a circular orbit — because from a horizon view a lone ship is out of sight 3/4 of the time. */
const DEMO={R:R_E+520, COPIES:4, WARP:150, HORIZON:0.84};
function startDemo(){
  const L={central:EARTH_CENTRAL,mu:MU_E,rails:[],accel:0,dv:0,objectives:[],maxR:1e9};
  L.mu=MU_E; G.L=L;
  const r=DEMO.R;
  G.S={t:0,x:0,y:r,vx:-Math.sqrt(MU_E/r),vy:0,att:Math.PI,lock:'pro',dvLeft:0,dvUsed:0,flags:{},trail:[],trailAcc:0};
  G.objDone=[]; G.warpIdx=0; G.demo=true; G.pred=null; PACE.on=false;
  G.cam={cx:0,cy:0,zoom:0.1,focus:'earthc',panX:0,panY:0};
  demoFit();
}
// re-fit every frame: the window can change, and the horizon must stay under the text
function demoFit(){ const Rpx=Math.max(W*0.62,H*0.55);
  G.cam.zoom=Rpx/R_E; G.cam.cx=0; G.cam.cy=0; G.cam.panX=0;
  G.cam.panY=H*DEMO.HORIZON+Rpx-H/2; }
LEVELS.forEach(L=>{ L.mu=L.central.mu; });

