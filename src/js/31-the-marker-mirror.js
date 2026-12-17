/* ============================== THE MARKER MIRROR ==============================
   Debt R10. Everything the renderer writes ON the trajectory — Ap/Pe with altitudes, the
   closest-approach line, the ENTRY ✕, the planned node's apsides and Δv, and the live
   rival — exists for a sighted player as pixels only. This region is the same annotations
   as browsable text, rebuilt at the HUD cadence off the one frame loop and only when the
   text actually changed. The rival line reads G.rival — the named home the render pass
   maintains — never a second computation that could drift from the marker. */
const MIRROR={
  last:'',
  update(){
    const el=$('trkMirror'); if(!el) return;
    const bits=[];
    if(G.pred&&!G.over&&G.mode==='run'&&!G.demo){
      const P=G.pred;
      for(const ap of P.aps) bits.push(ap.type+' '+fmtKm(ap.alt));
      for(const key in P.ca){ const c=P.ca[key];
        if(c.min<=(G.L.caShow||1e5)) bits.push('CA '+fmtKm(c.min)); }
      if(P.entry) bits.push('ENTRY');
      if(G.node&&G.nodePred){
        for(const ap of G.nodePred.aps) bits.push('PLAN '+ap.type+' '+fmtKm(ap.alt));
        bits.push('NODE Δv '+Math.round(hyp(...NODE.vec())*1000).toLocaleString('en-US')+' m/s');
      }
    }
    if(G.rival&&G.mode==='run'&&!G.demo&&!G.over)
      bits.push(G.rival.tag+(G.rival.done?' ✓':'')+' '+fmtMET(G.rival.t));
    const txt=bits.join(' · ');
    if(txt!==this.last){ this.last=txt; el.textContent=txt; }
  },
};

/* Explain mode: hover/focus/tap tooltips over any [data-explain], gated behind body.explain.
   Purely event-driven — nothing here runs per frame or per substep. */
function escHtml(s){ return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
const EXP={
  tip:null, hideT:0,
  on(){ return document.body.classList.contains('explain'); },
  init(){
    this.tip=$('explainTip');
    if(this.tip.addEventListener){
      this.tip.addEventListener('pointerenter',()=>clearTimeout(this.hideT));
      this.tip.addEventListener('pointerleave',()=>this.schedHide());
    }
    document.addEventListener('mouseover',e=>{ if(!this.on())return; const t=this.hit(e); if(t){ clearTimeout(this.hideT); this.show(t); } });
    document.addEventListener('mouseout', e=>{ if(!this.on())return; if(this.hit(e)) this.schedHide(); });
    document.addEventListener('focusin', e=>{ if(!this.on())return; const t=this.hit(e); if(t){ clearTimeout(this.hideT); this.show(t); } });
    document.addEventListener('focusout',e=>{ if(!this.on())return; if(this.hit(e)) this.schedHide(); });
    document.addEventListener('pointerdown',e=>{ if(!this.on()||e.pointerType!=='touch')return;
      const t=this.hit(e); if(t){ clearTimeout(this.hideT); this.show(t); }
      else if(!(e.target.closest&&e.target.closest('#explainTip'))) this.hide(); },true);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape') this.hide(); });
    this.apply();
  },
  hit(e){ return e.target&&e.target.closest?e.target.closest('[data-explain]'):null; },
  apply(){ document.body.classList.toggle('explain',!!SAVE.data.explain);
    const b=$('explainBtn'); if(b){ b.classList.toggle('on',!!SAVE.data.explain);
      if(b.setAttribute) b.setAttribute('aria-pressed',SAVE.data.explain?'true':'false'); }
    if(!SAVE.data.explain) this.hide(); },
  toggle(){ SAVE.data.explain=!SAVE.data.explain; SAVE.store(); this.apply(); },
  schedHide(){ clearTimeout(this.hideT); this.hideT=setTimeout(()=>this.hide(),160); },
  show(el){
    const key=el.getAttribute?el.getAttribute('data-explain'):(el.dataset&&el.dataset.explain);
    const d=EXPLAIN[key]; if(!d||!this.tip) return;
    this.tip.innerHTML='<div class="etTerm">'+escHtml(d.term)+'</div><div>'+escHtml(d.tip)+'</div>'+
      '<a href="'+DOCS_URL+'#'+d.anchor+'" target="_blank" rel="noopener">Learn more →</a>';
    this.tip.classList.add('on'); if(this.tip.setAttribute) this.tip.setAttribute('aria-hidden','false');
    this.place(el);
  },
  place(el){ const t=this.tip; if(!el.getBoundingClientRect) return;
    const r=el.getBoundingClientRect(), tw=t.offsetWidth||248, th=t.offsetHeight||96;
    let x=r.left, y=r.bottom+8;
    if(y+th>window.innerHeight-8) y=r.top-th-8;
    // a row inside a side panel: open BESIDE the panel — below the row it covered the next rows
    const pn=el.closest&&el.closest('#telemetry,#missionPanel,#wEnergy,#hSide,#nSide');
    if(pn&&!narrowView()){ const pr=pn.getBoundingClientRect();
      x=pr.left>window.innerWidth/2?pr.left-tw-10:pr.left+pr.width+10; y=r.top-6; }
    x=Math.min(Math.max(8,x),window.innerWidth-tw-8); y=Math.max(8,y);
    t.style.left=x+'px'; t.style.top=y+'px'; },
  hide(){ clearTimeout(this.hideT); if(!this.tip) return;
    this.tip.classList.remove('on'); if(this.tip.setAttribute) this.tip.setAttribute('aria-hidden','true'); },
};
EXP.init();
$('restartBtn').onclick=()=>{ AUD.click(); if(G.L&&!G.demo) startLevel(G.L); };
$('menuBtn').onclick=()=>{ AUD.click(); goLevels(); };
$('briefBtn').onclick=()=>{ AUD.click(); if(G.mode==='run'){ G.mode='paused'; } UI.openBriefing(G.L); G.resumeAfterBrief=true; };

function setLock(m){ if(!G.S)return; G.S.lock=m;
  press($('proBtn'),m==='pro'); press($('retBtn'),m==='retro'); }
function togglePause(){
  $('psLevelsBtn').textContent=G.journeyRun?'📖 JOURNEY':'MISSIONS';
  if(G.mode==='run'){ G.mode='paused'; UI.showScreen('pauseScreen'); AUD.thrust(false); }
  else if(G.mode==='paused'){ G.mode='run'; UI.hideScreens(); }
}
function goLevels(){ G.mode='levels'; INPUT.thrust=false; AUD.thrust(false); G.resumeAfterBrief=false;
  G.fromJourney=false;
  UI.showHud(false); UI.buildLevels(); UI.showScreen('levelScreen'); if(!G.demo) startDemo(); }

/* Expose a survey plate (L17): reveal the hidden mass if the residual is real and the
   telescope is aimed at it. The physics + hit test live in L.expose (pure); this is the
   UI wrapper — coaching that teaches the method rather than scolding a miss. */
function doExpose(){ if(!G.L||!G.L.expose||G.mode!=='run'||G.demo) return;
  const S=G.S,L=G.L;
  if(L.survey){
    if(S.flags.found){ S.flags.discoveryRead=true; checkEvents(); return; }
    if(!S.flags.begun){ S.flags.begun=true; G.rest=false; UI.updateHud(); return; }   // stage 1: start the survey
    if(!S.flags.readAnomaly){
      if(L._resid(S)<SUR_RESID) return;
      S.flags.readAnomaly=true; G.rest=false; UI.updateHud(); return;
    }
    if(!S.flags.sightReady||!S.flags.predicted) return;   // commit to an answer first; the aim is the player's: this never writes S.att
  }
  AUD.click();
  const r=G.L.expose(G.S,G.L);
  if(r.hit){ AUD.win(); G.cam.zoom=zoomLo(); if(L.survey){ const np=railPos(L.rails[0],S.t);   // the replay needs the Sun AND Neptune: frame their midpoint
    G.cam.focus='sunc'; G.cam.panX=-np[0]*G.cam.zoom/2; G.cam.panY=np[1]*G.cam.zoom/2; UI.syncFocus(); }
    UI.toast(STR.f('surveyFound',{miss:Math.round(r.missDeg)}),'good'); UI.updateHud(); }
  else if(r.reason==='noise') UI.toast(STR.surveyNoise,'warn');
  else { AUD.fail(); S.flags.misses=(S.flags.misses||0)+1; UI.updateHud();   // two misses: the hint line comes out
    UI.toast(STR.f(S.flags.misses>=2?'surveyMiss2':'surveyMiss',{miss:Math.round(r.missDeg)}),'warn'); } }

$('startBtn').onclick=()=>{ AUD.init(); AUD.click(); ROUTE.start(); };
// the beginner on-ramp IS Act I of the Journey — start (or resume) it rather than routing
// around The Wanderer; with Act I finished, the button simply opens the Journey
$('basicsBtn').onclick=()=>{ AUD.init(); AUD.click();
  const b=JOURNEY.basics(); if(b) JOURNEY.launch(b); else JOURNEY.open(); };
$('backTitleBtn').onclick=()=>{ AUD.click(); G.mode='title'; UI.showScreen('titleScreen'); };
$('bfBackBtn').onclick=()=>{ AUD.click();
  if(G.resumeAfterBrief){ G.resumeAfterBrief=false; G.mode='run'; UI.hideScreens(); }
  else if(G.fromJourney){ JOURNEY.open(); } else goLevels(); };
$('launchBtn').onclick=()=>{ AUD.init(); AUD.click(); UI.hideScreens();
  G.journeyRun=G.fromJourney;          // remember whether this run came from the Journey (D2)
  G.fromJourney=false;
  if(G.resumeAfterBrief){ G.resumeAfterBrief=false; G.mode='run'; return; }
  startLevel(G.pendingLevel); };
$('jVehLink').href=VEHICLES_URL;   // the minds, then the machines they flew
$('jnyGridBtn').onclick=()=>{ AUD.click(); goLevels(); };
$('jnyTitleBtn').onclick=()=>{ AUD.click(); JOURNEY.close(); };
$('epiBackBtn').onclick=()=>{ AUD.click(); JOURNEY.closeEpilogue(); };
$('epiTitleBtn').onclick=()=>{ AUD.click(); G.mode='title'; UI.showScreen('titleScreen'); };
$('epiJournalBtn').onclick=()=>{ AUD.click(); JRNL.open('epilogue'); };
$('jnyNextBtn').onclick=()=>{ AUD.init(); AUD.click();
  const nx=JOURNEY.nextUp(); if(nx) JOURNEY.launch(nx); else JOURNEY.openEpilogue(); };
$('jnyTimeline').onclick=e=>{ const r=e.target&&e.target.closest?e.target.closest('.jnyBeat'):null;
  if(!r||r.disabled) return; AUD.init(); AUD.click(); JOURNEY.launch(JOURNEY.flat()[+r.dataset.i]); };
// a Journey run goes back to the Journey; the grid is where grid runs came from
const backOut=()=>{ if(G.journeyRun) JOURNEY.open(); else goLevels(); };
$('rsLevelsBtn').onclick=()=>{ AUD.click(); backOut(); };
$('rsRetryBtn').onclick=()=>{ AUD.click(); UI.hideScreens(); startLevel(G.L); };
$('rsNextBtn').onclick=()=>{ AUD.click();
  if($('rsNextBtn').dataset.journey==='1'){ UI.hideScreens(); JOURNEY.launch(JOURNEY.nextUp()); return; }
  const nx=nextLevel(G.L);
  if(nx){ UI.hideScreens(); UI.openBriefing(nx); } };
$('psResumeBtn').onclick=()=>{ AUD.click(); togglePause(); };
$('psRestartBtn').onclick=()=>{ AUD.click(); UI.hideScreens(); startLevel(G.L); };
$('psLevelsBtn').onclick=()=>{ AUD.click(); backOut(); };
$('lvJourneyBtn').onclick=()=>{ AUD.click(); JOURNEY.open(); };

/* Is the keyboard currently talking to a control rather than to the ship? If it is, the
   flight keys must keep their hands off — this is the bug that made the game unusable by
   keyboard alone. The old rule swallowed Space and the arrows unconditionally, ON EVERY
   SCREEN, so the focused START TRAINING button never fired and a card could not be scrolled.
   A preventDefault that runs before you know whether you want the key is a preventDefault
   that breaks somebody else's. */
function inControl(){
  try{ const a=document.activeElement;
    if(!a||!a.tagName) return false;
    const t=String(a.tagName).toUpperCase();
    return t==='BUTTON'||t==='A'||t==='INPUT'||t==='TEXTAREA'||t==='SELECT'||!!a.isContentEditable;
  }catch(e){ return false; }
}
const L_isCannon=()=>!!(G.L&&G.L.cannon);
window.addEventListener('keydown',e=>{
  if(e.repeat) return;
  if(e.target&&e.target.tagName==='INPUT') return;   // typing a name or a save code is not flying
  const k=e.key.toLowerCase();
  const flying=(G.mode==='run'&&!inControl());
  // only claim the key if the ship is actually going to use it
  if(flying&&['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(k==='escape'){
    // an open ··· sheet owns ESC before the pause does — one handler, one order (R5)
    if(GLASS.open){ e.preventDefault(); GLASS.toggle(false); return; }
    if(G.mode==='run'||G.mode==='paused') togglePause(); return; }
  if(k==='?'){ AUD.init(); EXP.toggle(); return; }
  if(!flying) return;
  AUD.init();
  /* On the cannon there is no engine and no reason to turn, so the keys a newcomer reaches
     for first are given the only jobs the level has: the dial and the trigger. */
  if(L_isCannon()){
    if(k==='a'||k==='arrowleft'){ CANNON.adjust(-1,e.shiftKey); return; }
    if(k==='d'||k==='arrowright'){ CANNON.adjust(1,e.shiftKey); return; }
    if(k==='w'||k==='arrowup'||k===' '||k==='enter'){ CANNON.fire(); return; }
  }
  if(k==='w'||k==='arrowup'||k===' '){ INPUT.thrust=true; press($('thrustBtn'),true); }
  if(k==='a'||k==='arrowleft') INPUT.rotL=true;
  if(k==='d'||k==='arrowright') INPUT.rotR=true;
  if(k==='shift') INPUT.fine=true;
  if(k==='q') setLock(G.S.lock==='pro'?null:'pro');
  if(k==='e') setLock(G.S.lock==='retro'?null:'retro');
  if(k==='.') warpStep(1);
  if(k===',') warpStep(-1);
  if(k==='x'){ PACE.manual(); G.warpIdx=0; UI.syncWarp(); }
  if(k==='f'){ if(e.shiftKey) recenterCam(); else $('focusBtn').onclick(); }
  if(k==='k') KEP.toggle();
  if(k==='j'&&G.node) setLock(G.S.lock==='node'?null:'node');
  if(k==='enter') doExpose();          // survey levels: take a telescope plate
  if(k==='r') startLevel(G.L);
  /* The maneuver node was the last thing in the game reachable only by mouse: you placed it
     by clicking the prediction line and sized it by dragging. N walks the apsides the
     prediction already found — which are the points you actually want to burn at, and the
     same list the Ap/Pe markers are drawn from — and the four bracket keys size it on both
     axes, SHIFT for a 1 m/s trim exactly as it does the throttle. */
  if(k==='n') NODE.cycle();
  if(k==='backspace'||k==='delete'){ if(G.node){ NODE.clear(); UI.announce(STR.sayNodeCleared); } }
  const step=INPUT.fine?0.001:0.010;   // km/s — 1 m/s trimmed, 10 m/s coarse
  if(G.node){
    if(k===']') NODE.adjust(step,0);
    if(k==='[') NODE.adjust(-step,0);
    if(k==="'") NODE.adjust(0,step);
    if(k===';') NODE.adjust(0,-step);
    if('[];\''.includes(k)) UI.announce(STR.f('sayNodeDv',{total:Math.round(hyp(...NODE.vec())*1000),
      pro:Math.round(G.node.dvP*1000),rad:Math.round(G.node.dvR*1000)}));
  }
});
window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase();
  if(k==='w'||k==='arrowup'||k===' '){ INPUT.thrust=false; press($('thrustBtn'),false); }
  if(k==='a'||k==='arrowleft') INPUT.rotL=false;
  if(k==='d'||k==='arrowright') INPUT.rotR=false;
  if(k==='shift') INPUT.fine=false;
});
// zoom & pan
// The zoom floor is per-level (`zoomMin`, default 1.5e-6 = the value every mission has
// always had). L16's orbit is 35 AU across, which simply does not fit above that floor.
function zoomLo(){ return (G.L&&G.L.zoomMin)||1.5e-6; }
cv.addEventListener('wheel',e=>{ e.preventDefault();
  const f=Math.exp(-e.deltaY*0.0016);
  G.cam.zoom=clamp(G.cam.zoom*f,zoomLo(),1.2); G.cam.auto=false;
},{passive:false});
let dragging=null, nodeDrag=null, pathHitAt=0;
cv.addEventListener('pointerdown',e=>{
  if(G.mode==='run'&&!G.demo&&G.pred&&G.pred.ts&&G.pred.ts.length){
    if(G.node){ const [nx,ny]=w2sAt(G.node.x,G.node.y,G.node.t);
      if(hyp(e.clientX-nx,e.clientY-ny)<16){ pathHitAt=performance.now();
        nodeDrag={x:e.clientX,y:e.clientY}; return; } }
    const P=G.pred; let best=1e9,bi=-1;
    for(let i=0;i<P.ts.length;i++){ const [sx,sy]=w2sAt(P.pts[i*2],P.pts[i*2+1],P.ts[i]);
      const d=hyp(e.clientX-sx,e.clientY-sy); if(d<best){ best=d; bi=i; } }
    if(best<14&&bi>=1){ AUD.init(); AUD.click(); NODE.place(bi); pathHitAt=performance.now();
      nodeDrag={x:e.clientX,y:e.clientY}; return; }
  }
  dragging={x:e.clientX,y:e.clientY};
});
/* R15: double-click on empty space = recenter. A double-click that was busy placing or
   grabbing a maneuver node is not a recenter request — the pathHitAt window filters it. */
cv.addEventListener('dblclick',e=>{
  if(G.mode!=='run'||G.demo) return;
  if(performance.now()-pathHitAt<450) return;
  recenterCam();
});
cv.addEventListener('pointermove',e=>{
  if(multiTouch) return;              // two fingers is a pinch/twist, never a pan or a node drag
  if(nodeDrag){
    if(!G.node){ nodeDrag=null; return; }
    const dx=e.clientX-nodeDrag.x, dy=e.clientY-nodeDrag.y;
    nodeDrag={x:e.clientX,y:e.clientY};
    const f=NODE.frame(), sp=[f[0],-f[1]], sr=[f[2],-f[3]];   // world dir -> screen dir (y flip)
    const gain=INPUT.fine?0.0001:Math.max(0.001,hyp(G.node.dvP,G.node.dvR)*0.012);
    NODE.adjust((dx*sp[0]+dy*sp[1])*gain,(dx*sr[0]+dy*sr[1])*gain);
    return;
  }
  if(!dragging) return;
  G.cam.panX+=e.clientX-dragging.x; G.cam.panY+=e.clientY-dragging.y; G.cam.auto=false;
  dragging={x:e.clientX,y:e.clientY}; });
window.addEventListener('pointerup',()=>{ dragging=null; nodeDrag=null; });
/* Two-finger gestures. Pinch-zoom was already here; twisting the same two fingers now turns
   the ship, which is the touch equivalent of holding A/D and goes through exactly the same
   three steps the keyboard path takes in frame() — clear the attitude lock, move S.att, and
   bank the rotation in S.flags.rot that Flight School's objectives read. No physics: attitude
   is not state the integrator owns.
   Screen y is flipped against the world, so a counter-clockwise twist on glass is a DECREASING
   screen angle and an INCREASING S.att — hence the minus. */
const TWIST_MIN=0.09;    // ~5°, so a straight pinch does not nudge the attitude on its way
function touchSpan(e){ return hyp(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY); }
function touchAngle(e){ return Math.atan2(e.touches[1].clientY-e.touches[0].clientY,e.touches[1].clientX-e.touches[0].clientX); }
let pinch=null, twist=null, multiTouch=false;
cv.addEventListener('touchstart',e=>{
  if(e.touches.length===1){ multiTouch=false; return; }
  if(e.touches.length===2){
    multiTouch=true; dragging=null; nodeDrag=null;   // a pan or node drag started by finger one
    pinch=touchSpan(e); twist={a:touchAngle(e),acc:0,live:false}; }},{passive:true});
cv.addEventListener('touchmove',e=>{
  if(e.touches.length!==2) return;
  if(pinch!==null){ const d=touchSpan(e);
    G.cam.zoom=clamp(G.cam.zoom*d/pinch,zoomLo(),1.2); pinch=d; G.cam.auto=false; }
  if(twist&&G.mode==='run'&&!G.demo&&G.S){
    const a=touchAngle(e);
    let d=a-twist.a; d=Math.atan2(Math.sin(d),Math.cos(d));   // shortest way round, not ±2π
    twist.a=a; twist.acc+=d;
    if(!twist.live&&Math.abs(twist.acc)>TWIST_MIN) twist.live=true;
    if(twist.live){
      setLock(null);
      G.S.att-=d;
      G.S.flags.rot=(G.S.flags.rot||0)+Math.abs(d);
    } }},{passive:true});
cv.addEventListener('touchend',e=>{ if(!e.touches||e.touches.length<2){ pinch=null; twist=null; multiTouch=false; } });
cv.addEventListener('touchcancel',()=>{ pinch=null; twist=null; multiTouch=false; });

