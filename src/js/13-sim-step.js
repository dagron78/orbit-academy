/* ============================== SIM STEP ============================== */
function thrustVec(S,L,eff){
  return [Math.cos(S.att)*eff, Math.sin(S.att)*eff];
}
/* THE TIME DIRECTOR (rebuild phase 3). A lesson that declares `pace` gets a clock that is
   paced by what is about to happen instead of a warp dial with a ceiling. The cannon's ceiling
   was 100x, which made a landing shot quick and a shot that never lands a 53-second lap, and
   nothing on screen said why the lesson had stopped moving.

     pace.sec   wall seconds to close on the next event: the warp is (time to event)/sec, so a
                shot launches near real time, rushes the dull middle and slows for the landing
     pace.lap   wall seconds per lap when nothing is coming (a closed orbit)
     pace.min / pace.max   the clamp

   The only event read today is the ground, from the prediction the line is drawn from. Thrust,
   air and a pending node still cap the clock exactly as they cap the dial. Touching the warp
   keys hands the clock back to the player (manual); pressing + at the top rung, R, or a new
   level returns it. */
const PACE={
  on:false, w:1, at:0,
  start(L){ this.on=!!(L&&L.pace); this.w=this.on?(L.pace.min||1):1; this.at=0; },
  manual(){ if(!this.on) return; this.on=false;
    let i=0; while(i<warpLadderMax(G.L)&&WARP_LADDER[i+1]<=this.w) i++; G.warpIdx=i; },
  want(L,S){ const pc=L.pace, P=G.pred;
    let te=Infinity;
    if(P&&P.ts&&P.ts.length){ const n=P.pts.length;
      if(hyp(P.pts[n-2],P.pts[n-1])<L.central.R+(L.predFloor!==undefined?L.predFloor:40)+5) te=P.ts[P.ts.length-1]-S.t; }
    let w;
    if(te<Infinity) w=Math.max(0,te)/(pc.sec||1.5);
    else { const o=elements(L.mu,S.x,S.y,S.vx,S.vy); w=o.T?o.T/(pc.lap||5):(pc.max||1000); }
    return clamp(w,pc.min||1,pc.max||1e4); },
  tick(L,S,realDt){ if(!this.on) return this.w;
    const want=G.rest?(L.pace.min||1):this.want(L,S);
    const k=1-Math.exp(-Math.min(realDt,0.1)*(want<this.w?6:2.5));   // brake harder than it rushes
    this.w=Math.exp(Math.log(this.w)+(Math.log(want)-Math.log(this.w))*k);
    return this.w; }
};
/* One cap, two clocks: the director's continuous warp is clipped, the player's dial steps down. */
function capWarp(warp,cap,msg){
  if(warp<=cap) return warp;
  if(PACE.on){ PACE.w=Math.min(PACE.w,cap); return cap; }
  while(warpVal()>cap&&G.warpIdx>0)G.warpIdx--;
  if(msg) UI.toast(msg,'warn'); UI.syncWarp(); return warpVal(); }
function step(realDt){
  const L=G.L,S=G.S;
  if(!L||!S) return;
  const demoWarp=G.demo?DEMO.WARP:0;
  let warp=demoWarp||(PACE.on?PACE.tick(L,S,realDt):warpVal());
  if(L.survey&&!G.demo) warp=L.surveyWarp(S); // the level paces its own stages; clues hold for reading
  const thr=INPUT.thrust&&!G.demo&&S.dvLeft>0;
  /* An ion engine burns for weeks: a level may raise the thrust-warp ceiling
     (L.thrustWarpMax) and the burning substep size (L.burnDt) together — every
     existing level keeps 50× and 0.35 s, and flyRecording honours both the same way. */
  const thrWarpMax=L.thrustWarpMax||THRUST_WARP_MAX;
  if(thr&&warp>thrWarpMax){
    if(PACE.on) warp=capWarp(warp,thrWarpMax);
    else { while(warpVal()>thrWarpMax&&G.warpIdx>0)G.warpIdx--;
      warp=warpVal(); UI.toast(STR.f('warpLimited',{warp:warp}),'warn'); UI.syncWarp(); }
  }
  /* THE ATMOSPHERE (P6): dense air is stiff, and a drag pass at 250,000× would be over
     between two frames. Near an atmosphere the clock eases the way it already does for
     thrust and for a pending node — the same mechanism, not a second one. */
  if(G.L.drag&&!G.demo){
    const hAtm=hyp(S.x,S.y)-L.central.R;
    if(hAtm<L.central.atm.top*4){
      const cap=L.warpAtmo||50;
      warp=capWarp(warp,cap,STR.warpAtmo);
    }
  }
  // ease warp down on approach to a maneuver node so it can't be overshot
  if(G.node&&!G.demo&&S.t<G.node.t){
    const cap=Math.max(2,(G.node.t-S.t)/6);
    warp=capWarp(warp,cap,STR.warpEasing);
  }
  let remain=warp*Math.min(realDt,0.06);
  let steps=0;
  const fine=INPUT.fine||INPUT.fineLatch;
  const eff=L.accel*(fine?0.1:1);
  /* G.rest is G.over's resumable sibling: the shot is over, the LESSON is not. Newton's
     cannon fires again and again, and a landed ball must stop integrating without ending
     anything — without it the ball sails on through the planet, since basics levels set
     burnupAlt:-1 and have no crash to catch them. Cleared by startLevel, like G.over. */
  while(remain>1e-9&&steps<3500&&!G.over&&!G.rest){
    // attitude control (locks track inside substeps; manual rotation applied per frame outside)
    if(S.lock){
      if(S.lock==='node'){
        if(G.node){ const rm=NODE.rem(); if(hyp(rm[0],rm[1])>1e-6) S.att=Math.atan2(rm[1],rm[0]); }
      } else {
        const fv=frameVel(S), va=Math.atan2(fv[1],fv[0]);
        S.att=S.lock==='pro'?va:va+Math.PI;
      }
    }
    let dt=Math.min(adaptDt(L,S.x,S.y,S.t,undefined,S.vx,S.vy),remain);
    let tv=null;
    if(thr&&S.dvLeft>0){
      dt=Math.min(dt,L.burnDt||0.35);
      tv=thrustVec(S,L,eff);
      const used=Math.min(eff*dt,S.dvLeft);
      S.dvLeft-=used; S.dvUsed+=used;
      if(G.node){ G.node.burned[0]+=tv[0]*dt; G.node.burned[1]+=tv[1]*dt; NODE.checkDone(); }
      if(S.dvLeft<=0&&!S.dvWarned){ S.dvWarned=true; UI.toast(STR.propellantOut,'warn'); }
    }
    const tPre=S.t;
    const ns=rk4(L,[S.x,S.y,S.vx,S.vy],S.t,dt,tv);
    S.x=ns[0];S.y=ns[1];S.vx=ns[2];S.vy=ns[3];S.t+=dt;
    // the flight recorder, at the one place that knows thrust was actually delivered
    if(!G.demo) REC.sample(tPre,S.t,!!tv,S.att,S.lock,fine);
    remain-=dt; steps++;
    // trail
    S.trailAcc+=dt;
    // frame mode: trail kept relative to the frame body, spaced by ITS orbital clock
    const fb=frameBody(), [ox,oy]=fb?railPos(fb,S.t):[0,0];
    if(S.trailFb!==fb){ S.trailFb=fb; S.trail.length=0; }   // frame switched: old points are in the other frame
    const rNow=hyp(S.x-ox,S.y-oy);
    if(S.trailAcc>0.004*Math.sqrt(rNow*rNow*rNow/(fb?fb.mu:L.mu))){
      S.trailAcc=0; S.trail.push(S.x-ox,S.y-oy);
      if(S.trail.length>7000) S.trail.splice(0,3500);
    }
    if(KEP.on&&!G.demo) KEP.tick(S,L,dt);
    if(!G.demo){ checkEvents(); }
  }
  if(thr!==G.thrLast){ AUD.thrust(thr); G.thrLast=thr; }
}
function checkEvents(){
  const L=G.L,S=G.S;
  if(L.tick) L.tick(S,L,G.objDone);
  /* The shot is spent: stop integrating, keep the lesson open, and let the pod ask for the
     next one. G.rest rather than endLevel, because landing is a RESULT here, not a failure. */
  if(L.cannon&&S.flags.down&&!G.rest){ G.rest=true; AUD.blip(180,0.18,'sine',0.05); CANNON.sync();
    JRNL.unlock('galileo'); }   // the first landing, beside the dropped ball, is Galileo's half
  // objectives
  let allDone=L.objectives.length>0;
  L.objectives.forEach((o,i)=>{
    if(o.needsPrev&&!G.objDone[i-1]){ allDone=false; return; }
    const ok=o.test(S,L);
    if(ok&&!G.objDone[i]){
      G.objDone[i]=true;
      UI.toast(o.label,'good'); AUD.blip(880,0.15,'triangle',0.06); UI.refreshObjectives();   // .toast.good::before draws the ✓
    } else if(!ok&&G.objDone[i]&&!o.sticky){
      G.objDone[i]=false; UI.refreshObjectives();
    }
    if(!G.objDone[i]) allDone=false;
  });
  if(allDone&&!G.over){ endLevel(true); return; }
  // fails: crashes
  const rE=hyp(S.x,S.y);
  const bAlt=L.burnupAlt!==undefined?L.burnupAlt:70;
  if(L.central===EARTH_CENTRAL&&rE-R_E<bAlt&&!S.flags.entered){
    endLevel(false,'Reentry — you fell below '+Math.max(bAlt,0)+' km and burned up in the atmosphere.',true); return; }
  if(L.central===SUN_CENTRAL&&L.sunMin&&rE<L.sunMin){ const m=L.fail(S,L); endLevel(false,m||'Lost to the Sun.',true); return; }
  for(const b of L.rails){ if(!b.R||!b.mu) continue;
    const [bx,by]=railPos(b,S.t);
    if(hyp(bx-S.x,by-S.y)<b.R+(b.crash||0)){
      endLevel(false,'Impact on the '+(b.name==='MOON'?'Moon — lithobraking is not capture.':b.name+'.'),true); return; }
  }
  if(rE>L.maxR){ endLevel(false,'Lost in deep space — you left the mission envelope. Restart and mind your energy.'); return; }
  const customFail=L.fail?L.fail(S,G.L):null;
  if(customFail){ endLevel(false,customFail,S.flags.tooSteep||hyp(S.x,S.y)-R_E<1); return; }
}
function endLevel(win,msg,boom){
  if(G.over) return;
  G.over={win,msg};
  const cards=JRNL.MISSION_CARDS[G.L.n];
  if(win&&cards) [].concat(cards).forEach(c=>JRNL.unlock(c));
  INPUT.thrust=false; AUD.thrust(false);
  if(boom){ G.over.boom=true; spawnBoom(); }
  if(win){ AUD.win(); } else { AUD.fail(); }
  const L=G.L,S=G.S;
  REC.stop();
  G.run=REC.take(L,S);                      // the flight just flown — the result screen replays it
  /* A designed mission is graded — the author picked the star thresholds and the result card
     honours them — but its score lands in its OWN map, under its own reserved key. Nothing in
     the campaign reads SAVE.data.sandbox: not the grid, not the Journey, not
     ROUTE.isNewPlayer(). So a class that flies a teacher's ?level= link still arrives at the
     campaign as new players, which is the §2.1 authorization rule at its hardest yet. */
  if(win&&L.sandbox){
    const used=Math.round(S.dvUsed*1000), id='l'+L.n;
    const stars=used<=L.stars[0]?3:used<=L.stars[1]?2:1;
    const sb=SAVE.data.sandbox=SAVE.data.sandbox||{}, was=sb[id];
    sb[id]={stars:Math.max((was&&was.stars)||0,stars),
      best:Math.min((was&&was.best)||1e12,used), done:true};
    SAVE.store();
    G.over.stars=stars;
  }
  else if(win&&!L.free){
    const used=Math.round(S.dvUsed*1000);
    const stars=used<=L.stars[0]?3:used<=L.stars[1]?2:1;
    const id='l'+L.n;
    const prevBest=SAVE.data.best[id];
    /* The ghost is whatever you were racing: a run someone shared with you, or failing that
       your own previous best — read here, BEFORE the new one overwrites it, because "you,
       last time" is the comparison that means something. */
    const prevRun=(SAVE.data.runs||{})[id];
    if(!G.ghost&&prevRun){ G.ghost=RUNC.decode(prevRun); G.ghostLabel='YOUR PREVIOUS BEST';
      if(G.ghost) G.ghost.dv=prevBest!==undefined?prevBest:null; }
    /* A new best keeps its schedule, not just its number, so next time you race yourself.
       Checked against the PREVIOUS best, before the line below moves it. */
    if(G.run&&(prevBest===undefined||used<=prevBest)){
      (SAVE.data.runs=SAVE.data.runs||{})[id]=RUNC.encode(G.run);
    }
    SAVE.data.stars[id]=Math.max(SAVE.data.stars[id]||0,stars);
    SAVE.data.best[id]=Math.min(SAVE.data.best[id]||1e12,used);
    // the Journey can launch a mission ahead of the grid's unlock chain (M14 sits
    // after M07 in story order) — an out-of-order win must not blow the chain open.
    // P6: the chain walks GRADED levels — winning a mission unlocks the NEXT graded
    // mission, skipping the free story levels between M14 and M18 (for M1–M13 the
    // next graded n IS n+1, so nothing before P6 moved).
    if(L.n<=SAVE.data.unlocked){
      let nx=null;
      for(const x of LEVELS){ if(!x.free&&!x.sandbox&&x.n>L.n&&(nx===null||x.n<nx)) nx=x.n; }
      SAVE.data.unlocked=Math.max(SAVE.data.unlocked,nx!==null?nx:L.n+1);
    }
    SAVE.store();
    G.over.stars=stars;
  }
  if(win&&L.free){ (SAVE.data.done=SAVE.data.done||{})['l'+L.n]=true; SAVE.store(); }
  if(win) JOURNEY.celebrate(true);          // an act whose last beat this was gets its moment — on the result card
  KEP.restorePref();                        // give a forced-on sketch back to the player's setting
  press($('kepBtn'),KEP.on);
  setTimeout(()=>UI.showResult(),boom?1300:700);
  G.mode='over';
}
function spawnBoom(){
  if(MOTION.reduced()) return;      // the result card still says what happened; 30 flying sparks need not
  for(let i=0;i<30;i++){ const a=Math.random()*Math.PI*2, sp=20+Math.random()*90;
    G.particles.push({x:G.S.x,y:G.S.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1}); }
}

