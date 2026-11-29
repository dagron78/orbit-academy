/* ============================== FLIGHT RECORDER ==============================
   Slice 3 of the Reach programme. Records a run, replays it, and puts it in a URL.

   THE ONE IDEA THIS SECTION RESTS ON: a run is not a path, it is a BURN SCHEDULE.
   Everything the ship does between burns is the integrator's own business — given the
   level's setup() and the times at which the engine was on and where it pointed, the
   trajectory follows. So a whole mission records as a handful of segments, a few hundred
   bytes, and replays by being FLOWN AGAIN through the game's own rk4 rather than played
   back from a stored path. That is what makes it self-verifying: if a replay stops
   reproducing the run it recorded, the physics moved.

   ATTITUDE IS ONLY RECORDED WHILE THRUSTING, because attitude off-thrust cannot move the
   trajectory. Under a prograde/retrograde lock it is not recorded at all — the replay
   re-derives it from the state exactly as step() does, so a lock costs zero bytes.

   Exact reproduction is neither expected nor claimed. The live game chops its substeps by
   frame timing and warp (`remain` in step()); a replay chops them by adaptDt alone. Same
   integrator, same schedule, different substep boundaries — so the two agree to integration
   tolerance, not to the bit. test-replay.js states the tolerance it requires and measures
   against it rather than asserting equality it would have to keep loosening. */
const REC={
  ATT_DT:0.4,          // s between attitude samples inside a manual (unlocked) burn
  MAX_SEG:400,         // a hostile URL must not be able to ask for unbounded work
  MAX_ATT:4000,
  on:false, segs:null, cur:null, tEnd:0,
  start(){ this.segs=[]; this.cur=null; this.tEnd=0; this.on=true; },
  stop(){ this.on=false; this.cur=null; },
  /* Called once per substep from step(), the only place that knows whether thrust was
     actually delivered. `t0`/`t1` bracket the substep just integrated. */
  sample(t0,t1,on,att,lock,fine){
    if(!this.on) return;
    this.tEnd=t1;
    if(!on){ this.cur=null; return; }
    lock=lock||null; fine=!!fine;
    // a lock or throttle change mid-burn starts a new segment; both change what replay does
    if(this.cur&&(this.cur.lock!==lock||this.cur.fine!==fine)) this.cur=null;
    if(!this.cur){
      if(this.segs.length>=this.MAX_SEG){ return; }
      this.cur={t0:t0,t1:t1,lock:lock,fine:fine,att:[]};
      this.segs.push(this.cur);
    }
    this.cur.t1=t1;
    if(!lock){                                  // manual aim: nothing else can re-derive it
      const a=this.cur.att;
      if((!a.length||t0-a[a.length-2]>=this.ATT_DT)&&a.length<this.MAX_ATT*2){ a.push(t0,att); }
    }
  },
  /* A finished run, or null if nothing was flown. Rounded on the way out: the URL is the
     only consumer that cares, and a schedule that differs between the live object and its
     encoded form would be a bug waiting to happen. */
  take(L,S){
    if(!this.segs||!this.segs.length) return null;
    return {n:L.n, tEnd:r2(this.tEnd), dv:Math.round(S.dvUsed*1000),
      segs:this.segs.map(s=>({t0:r2(s.t0),t1:r2(s.t1),lock:s.lock,fine:s.fine,
        att:this.thin(s.att).map((v,i)=>i%2?r4(v):r2(v))}))};
  },
  /* Attitude samples compress hard: a hand on the rotation keys moves far more slowly than
     the 0.4 s sample rate, and a burn flown at a steady aim is a straight line through
     hundreds of them. Drop every sample the interpolation already predicts to within
     ATT_TOL. This is the only lossy step in the recorder, and what bounds it is not this
     tolerance but the fidelity checks in test-replay.js §2, which fly the thinned schedule
     and compare it against the run it came from. */
  ATT_TOL:0.009,        // ~0.5°
  thin(a){
    if(a.length<=4) return a.slice();
    const out=[a[0],a[1]];
    for(let i=1;i<a.length/2-1;i++){
      const t=a[i*2], v=a[i*2+1];
      const t0=out[out.length-2], v0=out[out.length-1];
      const t1=a[(i+1)*2], v1=a[(i+1)*2+1];
      let d=v1-v0; d=Math.atan2(Math.sin(d),Math.cos(d));
      let err=v-(v0+d*(t-t0)/Math.max(t1-t0,1e-9));
      err=Math.atan2(Math.sin(err),Math.cos(err));
      if(Math.abs(err)>this.ATT_TOL) out.push(t,v);
    }
    out.push(a[a.length-2],a[a.length-1]);
    return out;
  },
};
const r2=v=>Math.round(v*100)/100, r4=v=>Math.round(v*10000)/10000;

/* Fly a recorded schedule from the level's own setup(), through the game's own integrator.
   No G, no INPUT, no UI — it is a pure function of (level, schedule), which is what lets
   the suite call it and what lets two of them run side by side as ghost and replay.
   `onStep` receives the live state; `budget` bounds the work a hostile URL can ask for. */
function flyRecording(L,rec,onStep,budget){
  const st=L.setup();
  const S={t:0,x:st.x,y:st.y,vx:st.vx,vy:st.vy,
    att:(st.att!==null&&st.att!==undefined)?st.att:Math.atan2(st.vy,st.vx),
    lock:st.lock||null, dvLeft:L.dv/1000, dvUsed:0, flags:{}};
  const segs=rec.segs||[], tEnd=rec.tEnd;
  let si=0, steps=0, cap=budget||400000;
  if(onStep) onStep(S,null);
  while(S.t<tEnd-1e-9&&steps<cap&&isFinite(S.x)){
    while(si<segs.length&&segs[si].t1<=S.t) si++;
    const seg=(si<segs.length&&segs[si].t0<=S.t)?segs[si]:null;
    let dt=Math.min(adaptDt(L,S.x,S.y,S.t,undefined,S.vx,S.vy),tEnd-S.t);
    let tv=null;
    if(seg&&S.dvLeft>0){
      // never integrate past the end of a burn: the schedule's edges are the whole point
      // (L.burnDt mirrors step() — an ion schedule re-flies on the clock it was flown on)
      dt=Math.min(dt,L.burnDt||0.35,seg.t1-S.t);
      S.lock=seg.lock;
      if(seg.lock==='pro'||seg.lock==='retro'){
        const va=Math.atan2(S.vy,S.vx); S.att=seg.lock==='pro'?va:va+Math.PI;
      } else if(seg.att.length){ S.att=attAt(seg,S.t); }
      const eff=L.accel*(seg.fine?0.1:1);
      tv=thrustVec(S,L,eff);
      const used=Math.min(eff*dt,S.dvLeft);
      S.dvLeft-=used; S.dvUsed+=used;
    } else if(si<segs.length){
      dt=Math.min(dt,Math.max(segs[si].t0-S.t,1e-6));   // …nor past the start of the next one
    }
    if(!(dt>1e-9)) break;
    const ns=rk4(L,[S.x,S.y,S.vx,S.vy],S.t,dt,tv);
    S.x=ns[0];S.y=ns[1];S.vx=ns[2];S.vy=ns[3];S.t+=dt;
    steps++;
    if(onStep) onStep(S,tv);
  }
  S.steps=steps;
  return S;
}
/* Attitude inside a manual burn: linear between samples, held at the ends. */
function attAt(seg,t){
  const a=seg.att;
  if(!a.length) return 0;
  if(t<=a[0]) return a[1];
  for(let i=2;i<a.length;i+=2){
    if(t<=a[i]){ const f=(t-a[i-2])/Math.max(a[i]-a[i-2],1e-9);
      let d=a[i+1]-a[i-1]; d=Math.atan2(Math.sin(d),Math.cos(d));   // short way round
      return a[i-1]+d*f; }
  }
  return a[a.length-1];
}

/* ---- the wire format ----
   Deliberately plain text rather than base64: it survives a hand-edit, it is legible in a
   teacher's URL bar, it needs no btoa (absent in the headless harnesses), and a mission is
   three or four segments, so the compactness base64 would buy is not worth the opacity.

   Every separator is one of the characters encodeURIComponent leaves alone
   (`- _ . ! ~ * ' ( )`), so an encoded run is byte-identical inside a URL and a teacher can
   read it. Note `,` is NOT one of them despite being a legal sub-delim — it round-trips
   through browsers fine but comes back percent-escaped from any honest encoder, which would
   make the shared string ugly and the equality above untestable. Hence `*`.

       r1~<level>~<tEnd>~<seg>!<seg>...        seg: t0*t1*lockCode*fine[*t*att]...
       lockCode: p prograde · r retrograde · n node · f free (samples follow) */
const RUNC={
  LOCKS:{pro:'p',retro:'r',node:'n'}, UNLOCKS:{p:'pro',r:'retro',n:'node',f:null},
  encode(rec){
    if(!rec||!rec.segs||!rec.segs.length) return '';
    return 'r1~'+rec.n+'~'+rec.tEnd+'~'+rec.segs.map(s=>
      [s.t0,s.t1,(s.lock&&this.LOCKS[s.lock])||'f',s.fine?1:0].concat(s.att).join('*')
    ).join('!');
  },
  /* Hostile until proven otherwise. Returns null on anything it does not fully understand —
     a partly-parsed run would replay as a plausible-looking lie, which is worse than a
     rejected link. */
  decode(str){
    if(typeof str!=='string'||str.length>20000) return null;
    const p=str.split('~');
    if(p.length!==4||p[0]!=='r1') return null;
    const n=parseInt(p[1],10), tEnd=Number(p[2]);
    if(!isFinite(n)||!isFinite(tEnd)||tEnd<=0||tEnd>3e10) return null;
    const parts=p[3].split('!');
    if(!parts.length||parts.length>REC.MAX_SEG) return null;
    const segs=[]; let prev=-1, atts=0;
    for(const q of parts){
      const w=q.split('*');
      if(w.length<4||w.length%2) return null;          // 4 fields + attitude in (t,att) pairs
      if(!(w[2] in this.UNLOCKS)) return null;         // the lock code is the one non-number
      const num=w.filter((_,i)=>i!==2).map(Number);
      if(num.some(v=>!isFinite(v))) return null;
      const t0=num[0], t1=num[1];
      if(!(t0>=prev)||!(t1>=t0)||t1>tEnd) return null; // monotonic, non-overlapping, in range
      prev=t1;
      if(w[3]!=='0'&&w[3]!=='1') return null;
      const att=num.slice(3);
      atts+=att.length/2;
      if(atts>REC.MAX_ATT) return null;
      for(let i=0;i<att.length;i+=2) if(att[i]<t0-1e-6||att[i]>t1+1e-6) return null;
      segs.push({t0,t1,lock:this.UNLOCKS[w[2]],fine:w[3]==='1',att});
    }
    return {n,tEnd,segs};
  },
};

