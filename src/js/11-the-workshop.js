/* ============================== THE WORKSHOP ==============================
   Payoff P5. A guarded editor over the LEVELS schema, plus `?level=` sharing. THIS half is
   pure — schema, validation, the level compiler, the wire format and the solver — and owns
   no DOM at all, which is what lets the suite call it directly. The screen that drives it is
   `WORK`, down beside the other UI.

   THE SLICE IS THE REFUSAL. Every level in this game is validated by being FLYABLE — that is
   not a testing convention, it is why the campaign's physics is trustworthy; test-play.js
   flies a scripted pilot through every mission and re-derives each claim. An
   authoring tool that lets somebody publish "Δv 10 m/s, reach GEO" breaks that property in
   the worst possible way: silently, for somebody else, in a URL a teacher has already
   emailed to thirty students. So there is a SOLVER IN THE LOOP, and 🔗 LINK stays dead until
   it produces a schedule that actually completes the mission through the game's own rk4.

   Four decisions to know before changing anything here:

   1. THE WIRE FORMAT CANNOT EXPRESS AN UNPROVEN LEVEL. A shared level is
      <spec>~<RUNC-encoded reference run>; decode() rejects anything whose run does not parse
      or is not bound to that exact spec, and accept() then RE-FLIES the run and requires it
      to complete the mission inside the authored budget. The publish gate is not a flag
      somebody could set — it is the grammar, and it is re-checked on arrival.
   2. OBJECTIVES ARE A CLOSED SET OF PARAMETERISED SHAPES, never expressions. A shared level
      is untrusted input from a URL, and `new Function` on it would be this file's first XSS
      hole. KINDS below is the entire language a designed mission can speak.
   3. THE START STATE IS ONE NUMBER — a circular Earth orbit at an altitude, prograde-locked.
      The campaign's knife-edge start states (README's tuned table) are not reachable from
      this editor because the editor cannot express a state vector at all.
   4. THE LEVEL'S NUMBER IS A HASH OF ITS OWN SPEC, inside a reserved sandbox range no
      campaign level enters. Edit a shared spec by hand and the reference run bound to it no
      longer matches, so the link is dropped rather than flown as a plausible-looking lie. */
const DSGN={
  N0:900, N1:999,              // the reserved sandbox numbers — LEVELS may never enter this range
  ALT_MIN:140, ALT_MAX:60000,  // km: clear of the burn-up floor, short of the Moon
  TGT_MIN:100, TGT_MAX:250000,
  DV_MIN:10,  DV_MAX:12000,
  BAND_MIN:5,                  // km — a band nobody could hold is not a goal
  MAX_GOALS:4, NAME_MAX:40,
  ACCEL:0.02,                  // km/s² — the sandbox's engine. NOT authored: thrust is not config.
  FLY_CAP:200000,              // integrator steps one hostile URL is allowed to ask for

  /* ---- the objective language ----
     Each shape is a parameterised test over the ship state alone. `test(a,b)` is called ONCE,
     at build time, and returns the closure the sim runs — objective tests run every physics
     substep (up to 3,500/frame at high warp), so nothing here may be built per call. */
  KINDS:{
    ap:{n:1, sticky:true, lo:100, hi:250000, radial:true, exp:'ap', pick:'wsGoalAp', word:'apoapsis altitude',
        def:1000, unit:'km',
        say:g=>STR.f('wsObjAp',{a:Math.round(g.a).toLocaleString('en-US')}),
        test:a=>S=>{ const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.ra!==null&&o.ra-R_E>=a; },
        read:(S,g)=>{ const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
          return 'AP '+(o.ra===null?'ESCAPE':fmtKm(o.ra-R_E))+' → '+fmtKm(g.a); }},
    pe:{n:1, sticky:true, lo:100, hi:250000, radial:true, exp:'pe', pick:'wsGoalPe', word:'periapsis altitude',
        def:1000, unit:'km',
        say:g=>STR.f('wsObjPe',{a:Math.round(g.a).toLocaleString('en-US')}),
        test:a=>S=>{ const o=elements(MU_E,S.x,S.y,S.vx,S.vy); return o.rp-R_E>=a; },
        read:(S,g)=>{ const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
          return 'PE '+fmtKm(o.rp-R_E)+' → '+fmtKm(g.a); }},
    // a band is a state you have to HOLD, so it is deliberately not sticky — you can drift out
    band:{n:2, sticky:false, lo:100, hi:250000, radial:true, exp:'alt', pick:'wsGoalBand', word:'band edge',
        def:380, def2:420, unit:'km',
        say:g=>STR.f('wsObjBand',{a:Math.round(g.a).toLocaleString('en-US'),
          b:Math.round(g.b).toLocaleString('en-US')}),
        test:(a,b)=>S=>{ const h=hyp(S.x,S.y)-R_E; return h>=a&&h<=b; },
        read:(S,g)=>fmtKm(hyp(S.x,S.y)-R_E)+' in '+Math.round(g.a).toLocaleString('en-US')+'–'+
          Math.round(g.b).toLocaleString('en-US')+' km'},
    ecc:{n:1, sticky:false, lo:0.001, hi:0.6, dec:true, exp:'ecc', pick:'wsGoalEcc', word:'eccentricity',
        def:0.02, unit:'',
        say:g=>STR.f('wsObjEcc',{a:g.a.toFixed(3)}),
        test:a=>S=>elements(MU_E,S.x,S.y,S.vx,S.vy).e<=a,
        read:(S,g)=>'e '+elements(MU_E,S.x,S.y,S.vx,S.vy).e.toFixed(3)+' → '+g.a.toFixed(3)}},
  KEYS(){ return Object.keys(this.KINDS); },

  /* ---- normalising and validating a spec ---- */
  int(v){ v=Number(v); return isFinite(v)?Math.round(v):NaN; },
  dec(v){ v=Number(v); return isFinite(v)?Math.round(v*1000)/1000:NaN; },
  sanName(s){ return String(s==null?'':s).replace(/[^A-Za-z0-9 -]/g,'')
    .replace(/\s+/g,' ').trim().slice(0,this.NAME_MAX); },
  /* Canonical form. The wire is written from this and the level's number is hashed from it,
     so two specs that differ only in how a number was typed are the same mission. */
  norm(spec){
    spec=spec||{};
    const n={name:this.sanName(spec.name), alt0:this.int(spec.alt0), dv:this.int(spec.dv),
      s3:this.int(spec.s3), s2:this.int(spec.s2), goals:[]};
    for(const g of (Array.isArray(spec.goals)?spec.goals:[])){
      const K=this.KINDS[g&&g.k]; if(!K) continue;
      const o={k:g.k, a:K.dec?this.dec(g.a):this.int(g.a)};
      if(K.n>1) o.b=K.dec?this.dec(g.b):this.int(g.b);
      n.goals.push(o);
    }
    return n;
  },
  /* Every problem the editor can state, as data — the same list guards the editor and the
     decoder, so a hand-edited URL is held to exactly the rules the form is. */
  validate(spec){
    const P=[];
    if(!spec||typeof spec!=='object') return [{f:'name',msg:STR.f('wsBadName',{hi:this.NAME_MAX})}];
    if(typeof spec.name!=='string'||!spec.name.length||spec.name.length>this.NAME_MAX||
       !/^[A-Za-z0-9 -]+$/.test(spec.name))
      P.push({f:'name',msg:STR.f('wsBadName',{hi:this.NAME_MAX})});
    if(!(spec.alt0>=this.ALT_MIN&&spec.alt0<=this.ALT_MAX))
      P.push({f:'alt0',msg:STR.f('wsBadAlt',{lo:this.ALT_MIN,hi:this.ALT_MAX.toLocaleString('en-US')})});
    if(!(spec.dv>=this.DV_MIN&&spec.dv<=this.DV_MAX))
      P.push({f:'dv',msg:STR.f('wsBadDv',{lo:this.DV_MIN,hi:this.DV_MAX.toLocaleString('en-US')})});
    if(!(spec.s3>=1&&spec.s3<=spec.s2&&spec.s2<=spec.dv))       // thresholds ordered, inside the budget
      P.push({f:'s3',msg:STR.wsBadStars});
    const gs=Array.isArray(spec.goals)?spec.goals:[];
    if(!gs.length||gs.length>this.MAX_GOALS)
      P.push({f:'goals',msg:STR.f('wsBadGoalN',{hi:this.MAX_GOALS})});
    gs.forEach((g,i)=>{
      const K=this.KINDS[g&&g.k];
      if(!K){ P.push({f:'g'+i,msg:STR.f('wsBadGoal',{n:i+1,what:'the goal kind',lo:0,hi:0})}); return; }
      if(!(g.a>=K.lo&&g.a<=K.hi))
        P.push({f:'g'+i,msg:STR.f('wsBadGoal',{n:i+1,what:K.word,lo:K.lo,hi:K.hi.toLocaleString('en-US')})});
      if(K.n>1){
        if(!(g.b>=K.lo&&g.b<=K.hi))
          P.push({f:'g'+i,msg:STR.f('wsBadGoal',{n:i+1,what:K.word,lo:K.lo,hi:K.hi.toLocaleString('en-US')})});
        else if(!(g.b-g.a>=this.BAND_MIN))
          P.push({f:'g'+i,msg:STR.f('wsBadBand',{n:i+1,w:this.BAND_MIN})});
      }
    });
    if(P.length) return P;
    /* A mission every goal already satisfies on the starting orbit is a mission finished
       before it is flown. The solver would honestly report 0 m/s; the editor refuses it. */
    const L=this.build(spec), st=L.setup();
    const S0={t:0,x:st.x,y:st.y,vx:st.vx,vy:st.vy,att:0,lock:null,dvLeft:L.dv/1000,dvUsed:0,flags:{}};
    if(this.judge(L,S0,L.objectives.map(()=>false))) P.push({f:'goals',msg:STR.wsBadWon});
    return P;
  },

  /* ---- the level compiler ---- */
  hash(s){ let h=2166136261; for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
    return h>>>0; },
  nOf(spec){ return this.N0+this.hash(this.head(spec))%(this.N1-this.N0+1); },
  objective(g){ const K=this.KINDS[g.k];
    return {label:K.say(g), sticky:!!K.sticky, test:K.test(g.a,g.b)}; },
  rows(S,L){
    const out=[['REF PILOT',L.ref?Math.round(L.ref).toLocaleString('en-US')+' m/s':'—']];
    L.spec.goals.forEach((g,i)=>out.push(['GOAL '+(i+1),DSGN.KINDS[g.k].read(S,g)]));
    return out;
  },
  build(spec,proof,ref){
    const alt0=spec.alt0, r0=R_E+alt0, v0=Math.sqrt(MU_E/r0);
    let rMax=r0;
    for(const g of spec.goals){ const K=this.KINDS[g.k];
      if(K.radial) rMax=Math.max(rMax,R_E+(K.n>1?g.b:g.a)); }
    /* A held goal (not sticky) after a latched one waits its turn: the starting circle is
       e=0, so "eccentricity under 0.02" ticked ✓ at launch on the default mission. Win moments
       cannot move — every win needs the latch, and once latched the held goal is judged as before. */
    const objectives=spec.goals.map((g,i)=>{ const o=this.objective(g);
      if(!o.sticky&&i>0&&this.KINDS[spec.goals[i-1].k].sticky) o.needsPrev=true;
      return o; });
    const goalT=2*Math.PI*Math.sqrt(rMax*rMax*rMax/MU_E);
    const L={
      n:this.nOf(spec), sandbox:true, name:spec.name, patch:'🛠', badge:'WORKSHOP', tag:STR.wsTag,
      central:EARTH_CENTRAL, rails:[], maxR:Math.max(5e5,rMax*3),
      dv:spec.dv, stars:[spec.s3,spec.s2], accel:this.ACCEL,
      warpMax:100000, zoom0:clamp(340/rMax,1.5e-6,0.9), focus0:'earthc',
      predHorizon:clamp(goalT*1.2,9000,4e6), predEvery:200,
      spec:spec, proof:proof||null, ref:(ref===undefined?null:ref),
      setup(){ return {x:0,y:r0,vx:-v0,vy:0,att:null,lock:'pro'}; },
      objectives:objectives,
      hud(S,Lv){ return DSGN.rows(S,Lv); },
      fail(){ return null; },
      brief:{
        phys:STR.f('wsBriefPhys',{alt:Math.round(alt0).toLocaleString('en-US'),
          dv:Math.round(spec.dv).toLocaleString('en-US'),
          goals:objectives.map((o,i)=>(i+1)+'. '+o.label+'.').join('  ')}),
        hist:STR.wsBriefHist,
        tip:ref?STR.f('wsBriefTip',{ref:Math.round(ref).toLocaleString('en-US')}):STR.wsBriefTipDraft},
      fact:STR.wsFact};
    /* THE bug this slice was warned about, and it is a real one: L.mu is assigned to the
       campaign's levels by a forEach BELOW the LEVELS literal, which a level built at runtime
       never passes through. An undefined mu makes accelAt return NaN — a trajectory that is
       silently wrong rather than an error. Assigned here; asserted by the suite. */
    L.mu=L.central.mu;
    /* P6: a designed mission's drag is OFF, permanently and explicitly. accelAt keys drag
       off L.drag, and EARTH_CENTRAL now carries atmosphere constants — if a designed level
       ever grew a drag flag, every already-shared ?level= proof over a low start orbit
       would stop re-flying, which is the replay contract broken retroactively. Pinned by
       test-designer.js §1. */
    L.drag=undefined;
    return L;
  },

  /* ---- judging, exactly as checkEvents does ----
     Same sticky / needsPrev semantics and the same "all true at once" win condition, with no
     toasts and no G. The suite closes the loop by flying a designed level through the LIVE
     step()/checkEvents() and requiring the same verdict. */
  judge(L,S,done){
    let all=L.objectives.length>0;
    L.objectives.forEach((o,i)=>{
      if(o.needsPrev&&!done[i-1]){ all=false; return; }
      const ok=o.test(S,L);
      if(ok) done[i]=true; else if(!o.sticky) done[i]=false;
      if(!done[i]) all=false;
    });
    return all;
  },
  /* Fly a schedule and judge it. The Δv budget is enforced by the integrator itself —
     flyRecording stops delivering thrust when dvLeft runs out — so a schedule that needs
     more than the author allowed simply fails to complete, rather than being told off. */
  fly(L,rec){
    const done=L.objectives.map(()=>false);
    const bAlt=L.burnupAlt!==undefined?L.burnupAlt:70;
    let win=false, dead=false, tWin=0, dv=0;
    flyRecording(L,rec,S=>{
      if(win||dead) return;
      const r=hyp(S.x,S.y);
      if(!isFinite(r)||r-R_E<bAlt||r>L.maxR){ dead=true; return; }   // the level's own fail lines
      if(this.judge(L,S,done)){ win=true; tWin=S.t; dv=S.dvUsed*1000; }
    },this.FLY_CAP);
    if(dead||!win) return {win:false,dv:0,done:done};
    const last=rec.segs.length?rec.segs[rec.segs.length-1].t1:0.01;
    return {win:true,dv:Math.round(dv),tWin:tWin,done:done,
      rec:{n:rec.n,tEnd:Math.max(this.r3(tWin),last,0.01),segs:rec.segs}};
  },

  /* ---- the solver ----
     The cheapest honest solver, exactly as the slice's spec put it: for the level's own
     objective shape, search a small space of Hohmann-ish schedules through flyRecording and
     report the best. It does NOT claim the optimum, and a failure is NOT a proof of
     impossibility — what it produces is the one statement the game can support, which is
     that a reference pilot completed this mission on N m/s. */
  r3(v){ return Math.round(v*1000)/1000; },
  dur(L,dvMs){ return (dvMs/1000)/L.accel; },
  seg(L,t0,dvMs,lock){ const d=this.dur(L,dvMs);
    return {t0:this.r3(t0), t1:this.r3(t0+d), lock:lock, fine:false, att:[]}; },
  rec(L,segs,tEnd){
    const last=segs.length?segs[segs.length-1].t1:0;
    return {n:L.n, tEnd:Math.max(this.r3(tEnd===undefined?last:tEnd),0.01), segs:segs};
  },
  run(L,rec){ const S=flyRecording(L,rec,null,this.FLY_CAP);
    return (S&&isFinite(S.x)&&isFinite(S.y))?S:null; },
  /* Monotone bisection on burn size. `inc` says which way the measured radius moves with Δv,
     so the same routine raises an apoapsis and lowers a periapsis. */
  bisect(f,lo,hi,target,inc){
    const at=v=>{ const r=f(v); return r===null?null:(inc?r-target:target-r); };
    const a=at(lo), b=at(hi);
    if(a===null||b===null) return null;
    if(a>=0) return lo;                       // already there without burning
    if(b<0) return null;                      // the whole budget does not reach it
    for(let i=0;i<26;i++){ const m=(lo+hi)/2, v=at(m);
      if(v===null) return null;
      if(v<0) lo=m; else hi=m; }
    return hi;
  },
  /* The first turning point of r after the burn — found by the integrator, not solved for,
     so it is the apsis the ship actually flies through. */
  apsisTime(L,segs){
    const end=segs[segs.length-1].t1;
    const probe=this.run(L,this.rec(L,segs,end));
    if(!probe) return null;
    const o=elements(MU_E,probe.x,probe.y,probe.vx,probe.vy);
    if(!o.T||!isFinite(o.T)) return null;
    let tA=null, prev=null, prevT=0, rising=null;
    flyRecording(L,this.rec(L,segs,end+o.T*1.05),S=>{
      const r=hyp(S.x,S.y);
      if(tA!==null||S.t<end){ prev=r; prevT=S.t; return; }
      if(prev!==null){ const up=r>prev;
        if(rising!==null&&up!==rising) tA=prevT;
        rising=up; }
      prev=r; prevT=S.t;
    },this.FLY_CAP);
    return tA;
  },
  tailEnd(L,segs){
    const last=segs[segs.length-1].t1;
    const S=this.run(L,this.rec(L,segs,last));
    if(!S) return last+600;
    const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
    const T=(o.T&&isFinite(o.T))?o.T:3600;
    return last+Math.min(T*1.05,2e6);
  },
  /* One reference profile: a burn to move an apsis to rt, optionally a second at the far
     apsis to close the transfer. This is the Hohmann every mission in the campaign flies. */
  profile(L,r0,rt,two){
    if(Math.abs(rt-r0)<1) return two?null:this.rec(L,[],this.tailEnd(L,[{t1:0.01}]));
    const up=rt>r0, dir=up?'pro':'retro';
    const margin=Math.max(2,rt*2e-4);
    const t1=up?rt+margin:rt-margin;
    const dvMax=Math.min(L.dv,this.DV_MAX);
    const dv1=this.bisect(dv=>{
      const S=this.run(L,this.rec(L,[this.seg(L,0,dv,dir)]));
      if(!S) return null;
      const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      return up?(o.ra===null?1e12:o.ra):o.rp;
    },0,dvMax,t1,up);
    if(dv1===null||dv1<=0) return null;
    const s1=this.seg(L,0,dv1,dir);
    if(!two) return this.rec(L,[s1],this.tailEnd(L,[s1]));
    const tA=this.apsisTime(L,[s1]);
    if(tA===null) return null;
    const t2=up?rt+margin:rt;
    const mk=dv=>{ const d=this.dur(L,dv); return this.seg(L,Math.max(tA-d/2,s1.t1),dv,dir); };
    const dv2=this.bisect(dv=>{
      const S=this.run(L,this.rec(L,[s1,mk(dv)]));
      if(!S) return null;
      const o=elements(MU_E,S.x,S.y,S.vx,S.vy);
      return up?o.rp:(o.ra===null?1e12:o.ra);
    },0,Math.max(dvMax-dv1,0),t2,up);
    if(dv2===null||dv2<=0) return null;
    const segs=[s1,mk(dv2)];
    return this.rec(L,segs,this.tailEnd(L,segs));
  },
  targets(L,r0){
    const set=[r0];
    const add=r=>{ if(r>R_E+80&&r<L.maxR*0.8&&!set.some(x=>Math.abs(x-r)<1)) set.push(r); };
    for(const g of L.spec.goals){ const K=this.KINDS[g.k];
      if(K.n>1){ add(R_E+(g.a+g.b)/2); add(R_E+g.a); add(R_E+g.b); }
      else if(K.radial) add(R_E+g.a); }
    return set.slice(0,8);
  },
  solve(L){
    const st=L.setup(), r0=hyp(st.x,st.y);
    let best=null, tried=0;
    for(const rt of this.targets(L,r0)) for(const two of [false,true]){
      const rec=this.profile(L,r0,rt,two);
      if(!rec) continue;
      tried++;
      const res=this.fly(L,rec);
      if(res.win&&(!best||res.dv<best.dv)) best={rec:res.rec,dv:res.dv};
    }
    return best?{ok:true,dv:best.dv,rec:best.rec,tried:tried}:{ok:false,dv:0,rec:null,tried:tried};
  },

  /* ---- the wire format ----
       d1~<name>~<alt0>~<dv>~<s3>~<s2>~<goals>~<RUNC reference run>
       name : [A-Za-z0-9 -], spaces written as _     goals: kind*a[*b], joined by !
     Plain text for the same reasons RUNC is (legible in a teacher's URL bar, survives a
     hand-edit, needs no btoa), and every separator is a character encodeURIComponent leaves
     alone, so a shared level is byte-identical inside a URL. The run keeps its own `~`
     separators and comes LAST, so the head is split at the first seven and the rest is the
     proof. A wire that is not in canonical form is rejected rather than guessed at. */
  head(spec){
    return 'd1~'+String(spec.name).replace(/ /g,'_')+'~'+spec.alt0+'~'+spec.dv+'~'+spec.s3+'~'+
      spec.s2+'~'+spec.goals.map(g=>this.KINDS[g.k].n>1?(g.k+'*'+g.a+'*'+g.b):(g.k+'*'+g.a)).join('!');
  },
  encode(spec,proof){ const run=RUNC.encode(proof); return run?this.head(spec)+'~'+run:''; },
  /* Hostile until proven otherwise, in the RUNC tradition: null on anything not fully
     understood, because a half-parsed level would open as a plausible-looking lie. */
  decode(str){
    if(typeof str!=='string'||!str.length||str.length>20000) return null;
    const p=[]; let from=0;
    for(let k=0;k<7;k++){ const j=str.indexOf('~',from); if(j<0) return null;
      p.push(str.slice(from,j)); from=j+1; }
    const headStr=str.slice(0,from-1), run=str.slice(from);
    if(p[0]!=='d1') return null;
    if(!/^[A-Za-z0-9_-]{1,40}$/.test(p[1])) return null;
    const num=s=>/^[0-9]+(\.[0-9]+)?$/.test(s)?Number(s):null;   // no exponents, no signs, no NaN
    const alt0=num(p[2]), dv=num(p[3]), s3=num(p[4]), s2=num(p[5]);
    if(alt0===null||dv===null||s3===null||s2===null) return null;
    if(!p[6].length) return null;
    const parts=p[6].split('!');
    if(!parts.length||parts.length>this.MAX_GOALS) return null;
    const goals=[];
    for(const q of parts){
      const w=q.split('*'), K=this.KINDS[w[0]];
      if(!K||w.length!==K.n+1) return null;
      const a=num(w[1]); if(a===null) return null;
      const g={k:w[0],a:a};
      if(K.n>1){ const b=num(w[2]); if(b===null) return null; g.b=b; }
      goals.push(g);
    }
    const spec={name:p[1].replace(/_/g,' ').trim(),alt0:alt0,dv:dv,s3:s3,s2:s2,goals:goals};
    if(!spec.name) return null;
    if(this.head(spec)!==headStr) return null;          // canonical form only
    if(this.validate(spec).length) return null;         // the rules the editor is held to
    const proof=RUNC.decode(run);
    if(!proof) return null;
    if(proof.n!==this.nOf(spec)) return null;           // the run is bound to the spec it proved
    return {spec:spec,proof:proof};
  },
  /* The whole gate in one call: parse, compile, and RE-FLY the reference run. A link whose
     proof does not actually complete the mission inside its own budget is dropped, so the
     refusal survives the trip through the URL rather than living only in the editor. */
  accept(str){
    const d=this.decode(str);
    if(!d) return null;
    const draft=this.build(d.spec);
    if(d.proof.n!==draft.n) return null;
    const res=this.fly(draft,d.proof);
    if(!res.win||res.dv>d.spec.dv) return null;
    return this.build(d.spec,d.proof,res.dv);
  },
};

