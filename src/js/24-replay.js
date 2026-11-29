/* ============================== REPLAY ON THE RESULT SCREEN ==============================
   The presentation half of the flight recorder. FLIGHT RECORDER above owns no DOM at all —
   that is what lets the suite call flyRecording() directly — so everything that touches a
   canvas or a cell lives here.

   Both tracks are produced by actually flying their schedules; nothing here stores a path
   that came from anywhere but the integrator. */
const RPL={
  MAXPTS:520,               // enough that an ellipse is smooth, few enough to redraw at 60 Hz
  mine:null, ghost:null, ghostLabel:'', box:null, t0:0, playing:false, L:null,
  /* Fly a schedule and keep a decimated (t,x,y) track of where it went. */
  track(L,rec){
    if(!rec) return null;
    const raw=[];
    const S=flyRecording(L,rec,s=>raw.push(s.t,s.x,s.y));
    if(raw.length<6) return null;
    const n=raw.length/3, keep=Math.min(n,this.MAXPTS), out=[];
    for(let i=0;i<keep;i++){ const j=Math.round(i*(n-1)/(keep-1))*3;
      out.push(raw[j],raw[j+1],raw[j+2]); }
    return {pts:out, end:S, tEnd:rec.tEnd};
  },
  /* Framed on the FLIGHT, not on the system. Framing on the largest radius (the obvious
     first move) fits the whole planet every time, which is right for a GEO transfer and
     useless for Falcon 1: 45 seconds of ascent is a 350 km arc against a 6,371 km globe, and
     it renders as a thickening of the planet's own outline. Fitting the path's bounding box
     instead lets the planet run off the edge as a curve — which is how a real ascent profile
     is drawn — and costs a full orbit nothing, because there the box already contains it. */
  build(L,mineRec,ghostRec,ghostLabel){
    this.L=L; this.ghostLabel=ghostLabel||'';
    this.mine=this.track(L,mineRec);
    this.ghost=ghostRec?this.track(L,ghostRec):null;
    if(!this.mine){ this.box=null; return false; }
    let x0=1e18,x1=-1e18,y0=1e18,y1=-1e18;
    const R=L.central.R;
    const add=(x,y)=>{ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; };
    const scan=tr=>{ for(let i=1;i<tr.pts.length;i+=3){
      const x=tr.pts[i], y=tr.pts[i+1];
      add(x,y);
      /* …and the ground directly beneath. Without it an ascent frames as a line in empty
         space with the horizon 6,000 km off-canvas; with it the limb curves along the
         bottom and the picture is a launch profile. Costs an orbit nothing — its box
         already encloses the planet. */
      const r=hyp(x,y); if(r>1e-9) add(x/r*R,y/r*R);
    } };
    scan(this.mine); if(this.ghost) scan(this.ghost);
    if(!isFinite(x0)||!isFinite(y0)){ this.box=null; return false; }
    const pad=Math.max(x1-x0,y1-y0,L.central.R*0.05)*0.10;
    this.box={x0:x0-pad,x1:x1+pad,y0:y0-pad,y1:y1+pad};
    return true;
  },
  /* One shared clock for both tracks, so "you finished 12 minutes ahead" is visible as the
     two markers separating rather than only stated in a sentence. */
  dur(){ return Math.max(this.mine?this.mine.tEnd:0, this.ghost?this.ghost.tEnd:0)||1; },
  at(tr,t){
    const p=tr.pts;
    if(t<=p[0]) return [p[1],p[2]];
    for(let i=3;i<p.length;i+=3){
      if(t<=p[i]){ const f=(t-p[i-3])/Math.max(p[i]-p[i-3],1e-9);
        return [p[i-2]+(p[i+1]-p[i-2])*f, p[i-1]+(p[i+2]-p[i-1])*f]; }
    }
    return [p[p.length-2],p[p.length-1]];
  },
  draw(tNow){
    const cv=$('rpCv'), c=cv&&cv.getContext&&cv.getContext('2d');
    if(!c||!this.box) return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const w=cv.clientWidth||520, h=cv.clientHeight||190;
    if(cv.width!==Math.round(w*dpr)){ cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); }
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,h);
    const b=this.box;
    const k=Math.min(w/Math.max(b.x1-b.x0,1e-9),h/Math.max(b.y1-b.y0,1e-9))*0.94;
    const mx=(b.x0+b.x1)/2, my=(b.y0+b.y1)/2;
    const X=x=>w/2+(x-mx)*k, Y=y=>h/2-(y-my)*k;           // same y-flip as the game's w2s
    // the central body, to scale — often larger than the frame, which is the honest picture
    const R=this.L.central.R*k;
    c.save(); c.beginPath(); c.rect(0,0,w,h); c.clip();
    c.beginPath(); c.arc(X(0),Y(0),Math.max(R,2.5),0,7);
    c.fillStyle='#12243c'; c.fill();
    c.strokeStyle=PC.a('cyan',.32); c.lineWidth=1; c.stroke();
    c.restore();
    const path=(tr,col,wid,dash)=>{
      c.beginPath();
      for(let i=0;i<tr.pts.length;i+=3){ const x=X(tr.pts[i+1]), y=Y(tr.pts[i+2]);
        i?c.lineTo(x,y):c.moveTo(x,y); }
      c.setLineDash(dash||[]); c.strokeStyle=col; c.lineWidth=wid; c.stroke(); c.setLineDash([]);
    };
    if(this.ghost) path(this.ghost,'rgba(128,149,179,.55)',1.2,[4,4]);
    path(this.mine,PC.cyan,1.6);
    /* Filled ● for you, hollow ○ for the ghost. The tracks were already solid-vs-dashed, but
       the two markers were 3.2px discs differing only in hue — and the markers are the pair
       the eye actually follows while the replay runs. */
    const mark=(tr,col,t,hollow)=>{ if(t>tr.tEnd) t=tr.tEnd;
      const [x,y]=this.at(tr,t);
      c.beginPath(); c.arc(X(x),Y(y),hollow?3.6:3.2,0,7);
      if(hollow){ c.strokeStyle=col; c.lineWidth=1.6; c.stroke(); }
      else { c.fillStyle=col; c.fill(); } };
    if(this.ghost) mark(this.ghost,PC.dim,tNow,true);
    mark(this.mine,PC.amber,tNow,false);
  },
  /* Driven from the main loop rather than an rAF of its own. The game already has exactly
     one frame loop and everything periodic hangs off it (render, the 8 Hz HUD, fitHud); a
     second one would be a second thing that can be running when you think it isn't. */
  SECS:6000,                // every run replays in six seconds, however long it really took
  /* Under reduced motion the replay is drawn complete instead of animated. Both tracks, both
     markers and the whole debrief are still there — you just get the finished picture rather
     than six seconds of it crawling. ▶ REPLAY stays: pressing it is a request, not a surprise,
     so it redraws the end state and the button keeps meaning something. */
  play(){ if(!this.box) return;
    if(MOTION.reduced()){ this.playing=false; this.draw(this.dur()); return; }
    this.playing=true; this.t0=0; },
  stop(){ this.playing=false; this.t0=0; },
  tick(now){
    if(!this.playing) return;
    if(!this.t0) this.t0=now;
    const f=Math.min((now-this.t0)/this.SECS,1);
    this.draw(f*this.dur());
    if(f>=1) this.playing=false;
  },
};

/* The debrief. Every line is arithmetic on the player's own schedule and the path it
   produced — no canned text, and nothing that would read the same after a different flight.
   Apsides are found as turning points of r along the flown track rather than solved for,
   which means they are the apsides the player actually flew through. */
const DEBRIEF={
  build(L,rec,track,ghostRec,ghostTrack,won){
    const rows=[], p=track?track.pts:null;
    // turning points of |r| along the flown path
    const aps=[];
    /* Repeated samples first: the recorder can log a point twice (t=0, a paused frame), and the
       old `>=` turning-point test crowned the repeat an apsis — "at apoapsis, 160 km" for a burn
       at the starting periapsis. Then strict turning points. The START is an apsis too, but only
       if the path leaves it level (flight-path angle under ~0.3°): Apollo 13 starts mid-coast. */
    const T=[],R=[],X=[],Y=[];
    if(p) for(let i=0;i<p.length;i+=3){ const r=hyp(p[i+1],p[i+2]);
      if(!R.length||r!==R[R.length-1]){ T.push(p[i]); R.push(r); X.push(p[i+1]); Y.push(p[i+2]); } }
    if(R.length>1&&Math.abs(R[1]-R[0])<0.005*hyp(X[1]-X[0],Y[1]-Y[0]))
      aps.push({t:T[0],r:R[0],hi:R[1]<R[0]});
    for(let i=1;i<R.length-1;i++){ const a=R[i-1],b=R[i],d=R[i+1];
      if((b>a&&b>d)||(b<a&&b<d)) aps.push({t:T[i],r:b,hi:b>a}); }
    const accel=L.accel;
    rec.segs.forEach((s,i)=>{
      const dur=s.t1-s.t0;
      const dv=Math.round(accel*(s.fine?0.1:1)*dur*1000);
      const at=p?this.rAt(p,s.t0):null;
      let where='';
      if(at!==null){
        let best=null;
        for(const a of aps){ const d=Math.abs(a.t-s.t0);
          if(best===null||d<Math.abs(best.t-s.t0)) best=a; }
        const alt=fmtKm(at-L.central.R);
        if(best&&Math.abs(best.t-s.t0)<(rec.tEnd/3)){
          const off=s.t0-best.t, name=best.hi?'apoapsis':'periapsis';
          where=Math.abs(off)<60?('at '+name+', '+alt)
            :(fmtDur(Math.abs(off))+(off>0?' after ':' before ')+name+', '+alt);
        } else where='at '+alt;
      }
      rows.push(['BURN '+(i+1), fmtMET(s.t0).replace('T+ ',''), dv.toLocaleString('en-US')+' m/s',
        where+(s.fine?' · fine throttle':'')+(s.lock?' · '+s.lock+' lock':'')]);
    });
    return {rows, verdict:this.verdict(L,rec,track,ghostRec,ghostTrack,won)};
  },
  rAt(p,t){
    if(t<=p[0]) return hyp(p[1],p[2]);
    for(let i=3;i<p.length;i+=3) if(t<=p[i]) return hyp(p[i+1],p[i+2]);
    return hyp(p[p.length-2],p[p.length-1]);
  },
  /* One sentence, and only claims it can support. */
  verdict(L,rec,track,ghostRec,ghostTrack,won){
    const dv=rec.dv!==undefined?rec.dv:null;
    const bits=[];
    if(rec.segs.length) bits.push(rec.segs.length===1?'One burn.':rec.segs.length+' burns.');
    /* A run that did not finish has no standing to be compared to anything. Both claims
       below price a COMPLETED mission — the ★★★ target is what finishing costs, and a
       ghost is a finished flight — so a run that stopped early scored well on both for
       the worst reason: it stopped. An aborted launch used to read "9,899 m/s inside the
       ★★★ target" in bold beside MISSION FAILED. Say what was spent; claim nothing. */
    if(!won){
      if(dv!==null) bits.push(Math.round(dv).toLocaleString('en-US')+' m/s spent before the run ended.');
      return bits.join(' ');
    }
    if(dv!==null&&!L.free&&L.stars){
      const over=dv-L.stars[0];
      bits.push(over<=0?('<b>'+Math.abs(over).toLocaleString('en-US')+' m/s inside the ★★★ target.</b>')
        :('<i>'+over.toLocaleString('en-US')+' m/s over the ★★★ target of '+L.stars[0].toLocaleString('en-US')+'.</i>'));
    }
    if(ghostRec&&ghostTrack&&dv!==null&&ghostRec.dv!==undefined&&ghostRec.dv!==null){
      const d=dv-ghostRec.dv;
      bits.push(d<0?('<b>'+Math.abs(d).toLocaleString('en-US')+' m/s cheaper than the run you were racing.</b>')
        :d>0?(d.toLocaleString('en-US')+' m/s dearer than the run you were racing.')
        :'Dead level with the run you were racing.');
      const dt=rec.tEnd-ghostRec.tEnd;
      if(Math.abs(dt)>60) bits.push(fmtDur(Math.abs(dt))+(dt<0?' quicker.':' slower.'));
    }
    return bits.join(' ');
  },
};

