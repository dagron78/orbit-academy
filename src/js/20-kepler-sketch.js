/* ============================== KEPLER SKETCH ==============================
   Toggleable overlay (K): shades the area the ship sweeps about the central body
   in equal time slices (1/12 of the current period each). While coasting the
   slices come out equal — Kepler's second law, drawn live by the integrator.
   A burn changes the orbit, so any burn restarts the sketch. */
const KEP={
  on:false, N:12, segs:[], cur:[], tPt:0, tSeg:0, T:0, lastDv:-1,
  reset(){ this.segs.length=0; this.cur.length=0; this.tPt=0; this.tSeg=0; this.T=0; },
  /* Hand the sketch back to whatever the player had it set to before a `kepler:true`
     level forced it on (see startLevel/endLevel). No-op if nothing was stashed. */
  restorePref(){ if(G.kepPrev===undefined) return; this.on=G.kepPrev; G.kepPrev=undefined; this.reset(); },
  toggle(){ this.on=!this.on; SAVE.data.kepler=this.on; SAVE.store(); this.reset();
    G.kepPrev=undefined;                    // the player just took ownership; nothing to restore
    press($('kepBtn'),this.on);
    if(this.on) JRNL.unlock('kepler');
    UI.toast(this.on?'Kepler sketch on — coast and watch the slices stay equal':'Kepler sketch off'); },
  tick(S,L,dt){                             // called per physics substep — keep cheap
    if(S.dvUsed!==this.lastDv){ this.lastDv=S.dvUsed; this.reset(); }
    if(!this.T){ const o=elements(L.mu,S.x,S.y,S.vx,S.vy);
      if(!(o.e<1)||!o.T){ return; } this.T=o.T; }
    /* Seed the slice with the position it starts from. A slice closed at a boundary
       seeds the next one (below), but reset() empties `cur` — so without this the
       first slice after any reset began at its first T/600 sample instead of at t=0
       and came out one sample (~2%) light. tick() runs after the substep, so we also
       restart the clocks here: that puts the slice's time origin at the seed point
       rather than a substep before it, and slice 1 measures like every other. */
    if(!this.cur.length){ this.cur.push(S.x,S.y); this.tPt=0; this.tSeg=0; return; }
    this.tPt+=dt; this.tSeg+=dt;
    if(this.tPt>=this.T/600){ this.tPt=0; this.cur.push(S.x,S.y); }
    if(this.tSeg>=this.T/this.N){
      this.cur.push(S.x,S.y);
      // discard under-sampled slices (huge warp steps) — equality claims stay honest
      if(this.cur.length>=12&&this.tSeg<this.T/this.N*1.25){
        let a=0; const p=this.cur;
        for(let i=0;i<p.length-2;i+=2) a+=p[i]*p[i+3]-p[i+2]*p[i+1];
        this.segs.push({pts:p.slice(),area:Math.abs(a)/2});
        if(this.segs.length>this.N) this.segs.shift();
      }
      this.tSeg=0; this.cur.length=0; this.cur.push(S.x,S.y); this.T=0;
    }
  },
  fmtA(a){ return a>=1e12?(a/1e12).toFixed(2)+' Tkm²':a>=1e9?(a/1e9).toFixed(1)+' Bkm²':(a/1e6).toFixed(1)+' Mkm²'; },
  draw(){
    if(!this.on||G.demo||!G.S) return;
    const [ox,oy]=w2s(0,0);
    this.segs.forEach((sg,i)=>{
      ctx.fillStyle=i%2?PC.a('cyan',0.10):PC.a('amber',0.12);
      ctx.beginPath(); ctx.moveTo(ox,oy);
      for(let j=0;j<sg.pts.length;j+=2){ const [sx,sy]=w2s(sg.pts[j],sg.pts[j+1]); ctx.lineTo(sx,sy); }
      ctx.closePath(); ctx.fill();
    });
    if(this.cur.length>=4){
      ctx.fillStyle='rgba(235,245,255,0.15)';
      ctx.beginPath(); ctx.moveTo(ox,oy);
      for(let j=0;j<this.cur.length;j+=2){ const [sx,sy]=w2s(this.cur[j],this.cur[j+1]); ctx.lineTo(sx,sy); }
      ctx.closePath(); ctx.fill();
    }
    if(this.segs.length>=2){
      const a=this.segs[this.segs.length-1].area, b=this.segs[this.segs.length-2].area;
      const eq=Math.abs(a-b)/Math.max(a,b)<0.03;
      ctx.font='10px monospace'; ctx.textAlign='center';
      ctx.fillStyle='rgba(217,228,245,0.85)';
      ctx.fillText('KEPLER II — EQUAL AREAS IN EQUAL TIMES · EACH SLICE 1/'+this.N+' OF A LAP',VIEW.cx(),(VIEW.h?VIEW.y+VIEW.h:H-100)-36);
      ctx.fillStyle=eq?PC.a('good',0.9):PC.a('amber',0.9);
      ctx.fillText('THIS SLICE '+this.fmtA(a)+' · PREVIOUS '+this.fmtA(b)+(eq?' — EQUAL ✓':''),VIEW.cx(),(VIEW.h?VIEW.y+VIEW.h:H-100)-22);
      ctx.textAlign='left';
    }
  },
};

