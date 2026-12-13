/* ============================== CAMERA & RENDER ============================== */
function focusList(){ const l=['ship','earthc'];
  if(G.L) for(const b of G.L.rails){ if(b.hidden) continue; l.push(b.key); }   // a hidden body isn't in the focus cycle
  return l; }
/* The cannon's camera. At full-globe zoom a 300 km shot was a speck in a 60 px sliver at the top
   of the screen. So it frames the action instead — the muzzle, the ball in flight, the aimed arc
   and the last two spent arcs — and eases there in log-space: close on the first shots, pulling
   back as they reach farther, the whole planet by the shot that never lands. The player's own
   zoom, pan or focus change hands the camera back (G.cam.auto=false); RECENTER returns it. */
function camAuto(now){
  const L=G.L,S=G.S; if(!G.cam.auto||!L||!L.cannon||!S) return;
  let x0=-150,x1=150,y0=R_E+100,y1=R_E+100;
  const add=(x,y)=>{ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; };
  const scan=(a,step)=>{ if(a) for(let i=0;i<a.length;i+=step) add(a[i],a[i+1]); };
  scan(S.trail,8); if(G.pred&&G.pred.pts) scan(G.pred.pts,4);
  CANNON.arcs.slice(-2).forEach(a=>scan(a,8));
  add(S.x,S.y);
  y0=Math.min(y0,R_E-60);                               // keep a strip of ground in view
  const bw=Math.max(x1-x0,300), bh=Math.max(y1-y0,200);
  const zt=clamp(Math.min((VIEW.w||W)*0.72/bw,(VIEW.h||H)*0.62/bh),L.zoom0*(narrowView()?Math.min(1,W/600):1),0.55);
  const cx=(x0+x1)/2, cy=(y0+y1)/2;
  const dt=G.cam.at?Math.min(0.1,(now-G.cam.at)/1000):1; G.cam.at=now;
  const k=1-Math.exp(-dt*2.2);
  G.cam.zoom=Math.exp(Math.log(G.cam.zoom)+(Math.log(zt)-Math.log(G.cam.zoom))*k);
  const ac=G.cam.ac||[cx,cy]; G.cam.ac=[ac[0]+(cx-ac[0])*k, ac[1]+(cy-ac[1])*k];
}
function focusPos(){
  const f=G.cam.focus,L=G.L,S=G.S;
  if(G.cam.auto&&G.cam.ac&&L&&L.cannon) return G.cam.ac;
  if(f==='ship'||!L) return [S.x,S.y];
  if(f==='earthc'||f==='sunc') return [0,0];
  const b=L.rails.find(b=>b.key===f);
  if(b) return railPos(b,S.t);
  return [S.x,S.y];
}
/* R15: the focus target used to be announced only in a transient toast; this is the one
   name both the toast and the persistent bottom-bar label read. */
function focusName(){ return G.cam.auto&&G.L&&G.L.cannon?'AUTO':G.cam.focus==='ship'?'SHIP'
  :(G.cam.focus==='earthc'||G.cam.focus==='sunc')?(G.L?G.L.central.name:'EARTH')   // 'sunc' read "SUNC"
  :G.cam.focus.toUpperCase(); }
/* The scene rect (rebuild phase 2): the part of the window no flight panel covers. The camera
   centres here instead of on the window, and camAuto frames into it, so the HUD frames the
   scene rather than sitting on it. Measured at 2 Hz from the rails (desktop) or the strip, bar,
   step card and pods (phone); eased per frame so a panel collapsing glides the scene over
   instead of jumping it. Headless there is no layout and the rect is simply the window. */
const VIEW={x:0,y:0,w:0,h:0, t:null, at:-1e9, eAt:0,
  LEFT:['missionPanel','tutPrompt','toasts'], RIGHT:['telemetry','cannonPod','nodePod','surveyPod'],
  BOTTOM:['tutPrompt','cannonPod','nodePod','surveyPod'],
  rect(id){ const e=$(id); if(!e||!e.getBoundingClientRect||!e.style||e.style.display==='none') return null;
    const r=e.getBoundingClientRect(); return r&&r.width&&r.height&&r.height<H*0.9?r:null; },
  target(){ let x0=0,x1=W,y0=0,y1=H;
    if(UI.hudOn&&!G.demo){
      if(!narrowView()){
        for(const id of this.LEFT){ const r=this.rect(id); if(r&&r.left<W/2) x0=Math.max(x0,r.right); }
        for(const id of this.RIGHT){ const r=this.rect(id); if(r&&r.left>W/2) x1=Math.min(x1,r.left); }
      } else {
        const s=this.rect('telStrip'); if(s) y0=s.bottom;
        for(const id of this.BOTTOM){ const r=this.rect(id); if(r&&r.top>H*0.4) y1=Math.min(y1,r.top); }
      }
      const b=UI.fit&&UI.fit.barH; if(b) y1=Math.min(y1,H-b);
      if(x1-x0<W*0.45){ x0=0; x1=W; }      // a rail that ate the screen is not a frame
      if(y1-y0<H*0.4){ y0=0; y1=H; }
    }
    return [x0,y0,x1-x0,y1-y0]; },
  update(now){
    if(!this.t||now-this.at>500||this.tW!==W||this.tH!==H){ this.at=now; this.tW=W; this.tH=H;
      const fresh=!this.t; this.t=this.target(); if(fresh) [this.x,this.y,this.w,this.h]=this.t; }
    const dt=Math.min(0.1,Math.max(0,(now-(this.eAt||now))/1000)); this.eAt=now;
    const k=1-Math.exp(-dt*6), [x,y,w,h]=this.t;
    this.x+=(x-this.x)*k; this.y+=(y-this.y)*k; this.w+=(w-this.w)*k; this.h+=(h-this.h)*k;
    if(!this.w||!this.h){ this.x=0; this.y=0; this.w=W; this.h=H; } },
  snap(){ this.t=null; this.at=-1e9; },        // a new level: measure now, no glide from the last one
  cx(){ return (this.w?this.x+this.w/2:W/2); }, cy(){ return (this.h?this.y+this.h/2:H/2); }
};
function w2s(x,y){ return [ VIEW.cx()+G.cam.panX+(x-G.cam.cx)*G.cam.zoom, VIEW.cy()+G.cam.panY-(y-G.cam.cy)*G.cam.zoom ]; }
/* A level with `frame:'moon'` draws the ship's paths as seen from that body. In Earth's frame
   the Moon moves ~1 km/s, so a closed lunar orbit drew as an open smear 50,000 km long (M09).
   w2sAt(x,y,t) projects a point the ship reaches at time t to where it sits relative to the
   body NOW. Physics never sees this — it is a drawing (and click-testing) transform only. */
function frameBody(){ const S=G.S; if(!S||G.demo) return null;     // once per sim tick, not per point
  if(S._fbT!==S.t){ S._fbT=S.t; S._fb=frameOf(G.L,S); } return S._fb; }
function w2sAt(x,y,t){ const b=frameBody(); if(!b) return w2s(x,y);
  const [bx,by]=railPos(b,t), [cx,cy]=railPos(b,G.S.t); return w2s(x-bx+cx,y-by+cy); }
/* Velocity the prograde/retrograde markers and locks point along: relative to the frame body. */
/* frameAuto levels steer by the SOI you are in (a capture burn is Moon-retrograde before you are bound). */
function frameVel(S){ const L=G.L, b=L&&L.frameAuto?dominant(L,S):frameBody(); if(!b) return [S.vx,S.vy];
  const [bvx,bvy]=railVel(b,S.t); return [S.vx-bvx,S.vy-bvy]; }

/* Canvas labels used to land wherever their anchor put them: Pe on the retro marker, CA on
   Ap at the Moon, "(YOU)" on MARS, a ring's name under the telemetry panel. One placer per
   frame instead. reset() runs at the top of render() and seeds the HUD panels (re-measured
   at 2 Hz) and the ship as keep-out; every label then asks put(), which tries its own spot,
   any alternates the caller offers, then steps a line down/up until it finds clear sky.
   First come, first placed — draw order is priority. */
const LBL={
  rs:[], keep:[], keepAt:-1e9,
  PANELS:['missionPanel','telemetry','tutPrompt','nodePod','surveyPod','cannonPod','toasts'],
  g:null, W:0, H:0,
  // a second canvas (the Wanderer's) starts its own session: no HUD keep-outs, its own bounds
  begin(g,w,h){ this.g=g; this.W=w; this.H=h; this.rs.length=0; },
  reset(now){ this.g=ctx; this.W=W; this.H=H; this.rs.length=0;
    if(now-this.keepAt>500){ this.keepAt=now; this.keep=[];
      const els=this.PANELS.map(id=>$(id));
      if(document.querySelectorAll) els.push(...document.querySelectorAll('#bottomBar .pod'));   // the bar is full width; its pods are not
      for(const e of els){
        if(!e||!e.getBoundingClientRect||!e.style||e.style.display==='none') continue;
        const r=e.getBoundingClientRect();
        if(!r||!r.width||!r.height||r.width>W*0.6) continue;   // a stub's full-screen rect is not a panel
        this.keep.push([r.left-4,r.top-4,r.left+r.width+4,r.top+r.height+4]); } }
    for(const k of this.keep) this.rs.push(k); },
  block(x0,y0,x1,y1){ this.rs.push([x0,y0,x1,y1]); },
  free(r){ for(const b of this.rs) if(r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]) return false; return true; },
  /* alts: extra [x,y] candidates; a third element 'r' anchors the text's RIGHT edge at x, 'c' its centre */
  put(txt,x,y,alts){
    const g=this.g||ctx, BW=this.W||W, BH=this.H||H;
    const w=g.measureText?g.measureText(txt).width:txt.length*6.2, h=11;
    const al=g.textAlign, off=al==='center'?w/2:(al==='right'||al==='end')?w:0;
    const lx=c=>c[2]==='r'?c[0]-w:c[2]==='c'?c[0]-w/2:c[0]-off;   // the text's left edge
    const box=c=>{ const x0=lx(c); return [x0-1,c[1]-h+1,x0+w+1,c[1]+3]; };
    const cs=[[x,y]].concat(alts||[]);
    for(const dy of [13,-13,26,-26,39,-39]) cs.push([x,y+dy]);
    let c=cs[0];
    for(const k of cs){ const b=box(k); if(b[0]>=0&&b[2]<=BW&&b[1]>=0&&b[3]<=BH&&this.free(b)){ c=k; break; } }
    this.rs.push(box(c));
    g.fillText(txt,lx(c)+off,c[1]); }
};
function render(now){
  const L=G.L,S=G.S;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=PC.bg; ctx.fillRect(0,0,W,H);
  VIEW.update(now||0);
  if(G.demo) demoFit();
  LBL.reset(now||0);
  if(S){ const [kx,ky]=w2s(S.x,S.y); LBL.block(kx-16,ky-16,kx+16,ky+16); }   // the ship is not a label's
  /* Stars. The field parallaxes against the camera, which is a real drift across the whole
     viewport whenever you pan or zoom — so under reduced motion it is pinned rather than
     removed. Nothing is lost: the field is texture, not information. */
  SURF.frameStart();
  ctx.save();
  const mw=SURF.sky();
  if(mw){ ctx.translate(W*0.5,H*0.42); ctx.rotate(-0.42); ctx.drawImage(mw,-W*0.95,-H*0.34,W*1.9,H*0.68);
    ctx.setTransform(DPR,0,0,DPR,0,0); }
  const par=MOTION.on()?0.00002:0;
  for(const st of STARS){ ctx.globalAlpha=st.a;
    ctx.fillStyle=st.c;
    ctx.fillRect((st.x*W*1.4-(G.cam.cx*G.cam.zoom*par)%W+W)%W, (st.y*H*1.4+(G.cam.cy*G.cam.zoom*par)%H+H)%H, st.s, st.s);
  }
  ctx.restore();
  if(!L||!S) return;
  camAuto(now||0);
  const [fx,fy]=focusPos(); G.cam.cx=fx; G.cam.cy=fy;
  const z=G.cam.zoom;

  // rails orbit circles
  ctx.lineWidth=1;
  for(const b of L.rails){
    if(b.hidden) continue;                    // a hidden body's orbit must not betray it
    const [ox,oy]=w2s(0,0);
    ctx.strokeStyle='rgba(90,110,150,0.22)';
    ctx.beginPath(); ctx.arc(ox,oy,b.orbitR*z,0,Math.PI*2); ctx.stroke();
  }
  // target rings
  if(L.rings) for(const rg of L.rings){
    const [ox,oy]=w2s(0,0);
    ctx.strokeStyle=PC.a('good',0.4);
    ctx.setLineDash([6,6]);
    ctx.lineWidth=Math.max(rg.w*z,1.5);
    ctx.globalAlpha=0.35;
    ctx.beginPath(); ctx.arc(ox,oy,rg.r*z,0,Math.PI*2); ctx.stroke();
    ctx.globalAlpha=1; ctx.setLineDash([]); ctx.lineWidth=1;
    if(rg.label){ ctx.fillStyle=PC.a('good',0.75); ctx.font='10px monospace';
      const k=rg.r*z*0.71;
      const rr=rg.r*z;   // the four diagonals, then the ring's own edges and crown
      LBL.put(rg.label, ox+k+8, oy-k-8, [[ox-k-8,oy-k-8,'r'],[ox-k-8,oy+k+16,'r'],[ox+k+8,oy+k+16],
        [ox+rr+8,oy+4],[ox-rr-8,oy+4,'r'],[ox,oy-rr-8,'c'],[ox,oy+rr+16,'c']]); }
  }
  // kepler equal-area sweeps (under the planet: a fan behind the world)
  if(G.mode==='run'||G.mode==='over'||G.mode==='paused') KEP.draw();
  // central body
  drawBody(L.central, 0,0, L.central.R, now);
  // landing zone
  if(L.zone){
    const [ox,oy]=w2s(0,0);
    ctx.strokeStyle=PC.a('good',0.8);
    ctx.lineWidth=Math.max(50*z,5);
    ctx.beginPath();
    ctx.arc(ox,oy,(R_E+10)*z, -(L.zone.center+L.zone.half), -(L.zone.center-L.zone.half));
    ctx.stroke(); ctx.lineWidth=1;
    const bx=Math.cos(L.zone.center)*(R_E+320), by=Math.sin(L.zone.center)*(R_E+320);
    const [sx,sy]=w2s(bx,by);
    const pulse=0.5+0.5*Math.sin(now/400);
    ctx.fillStyle=PC.a('good',0.5+0.4*pulse);
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx-5,sy-12); ctx.lineTo(sx+5,sy-12); ctx.closePath(); ctx.fill();
    ctx.fillStyle=PC.a('good',0.9); ctx.font='10px monospace'; LBL.put('RECOVERY ZONE',sx+9,sy-6);
  }
  // rails bodies
  for(const b of L.rails){
    if(b.hidden) continue;                    // undrawn, unlabelled, and no SOI ring until found
    const [bx,by]=railPos(b,S.t);
    if(b.soi&&L.soiShow&&L.soiShow.includes(b.key)){
      const [sx,sy]=w2s(bx,by);
      ctx.strokeStyle=PC.a('cyan',0.18); ctx.setLineDash([4,8]);
      ctx.beginPath(); ctx.arc(sx,sy,b.soi*z,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    }
    drawBody(b,bx,by,b.R,now);
  }
  // Galileo's dropped-ball ghost (the cannon's control experiment)
  if(L.ghost&&S.flags.g){
    const g=S.flags.g, galt=Math.max(hyp(g.x,g.y)-R_E,0);
    const [gx,gy]=w2s(g.x,g.y), [tx,ty]=w2s(0,R_E+100);
    ctx.strokeStyle='rgba(200,215,235,0.3)'; ctx.setLineDash([2,5]);
    ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(gx,gy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle='rgba(200,215,235,0.85)';
    ctx.beginPath(); ctx.arc(gx,gy,3.5,0,Math.PI*2); ctx.fill();
    ctx.font='10px monospace';
    ctx.fillText('DROPPED BALL',gx+8,gy+3);
    ctx.fillStyle='rgba(200,215,235,0.6)';
    ctx.fillText('ALT '+fmtKm(galt),gx+8,gy+15);
  }
  // The Invisible Planet (L17): the survey telescope's sight-line, drawn along the ship's
  // attitude across the sky. The player aims this at the empty sky the residual points to.
  if(L.survey){
    const [sx,sy]=w2s(S.x,S.y), a=-S.att, len=Math.max(W,H)*1.4;
    const tw=S.flags.twin, f=S.flags;
    /* screen-space unit vector of a world direction (w2s is affine, so a long lever is exact) */
    const sdir=(dx,dy)=>{ const k=1e12/(hyp(dx,dy)||1), [ax,ay]=w2s(S.x+dx*k,S.y+dy*k), d=hyp(ax-sx,ay-sy)||1;
      return [(ax-sx)/d,(ay-sy)/d]; };
    if(tw&&!f.found){
      /* The gap is ~100,000 km on a 30 AU map — a hundredth of a pixel. The ring is drawn at
         a MAGNIFIED offset (true direction, exaggerated length) so "ahead of the tables" is
         something the player sees open up; the pod says it is magnified. */
      const rs=L._resid(S), [ux,uy]=rs>0?sdir(tw.x-S.x,tw.y-S.y):[0,0], mag=Math.min(46,rs/SUR_RESID*32);
      const tx=sx+ux*mag, ty=sy+uy*mag;
      ctx.strokeStyle=PC.a('amber',0.9); ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(tx,ty,9,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle=PC.a('amber',0.9); ctx.font='11px monospace';
      LBL.put('○ PREDICTED · SUN ALONE',tx+14,ty-18);
      ctx.fillStyle=PC.a('cyan',0.95); LBL.put('● OBSERVED SURVEY',sx+14,sy+24);
    }
    // the extra pull ALONG the path — the one component the timing clue measures
    if(G.objDone[0]&&!f.found){
      const p=L._pull(S,L), m=f.tanMax||Math.abs(p.tan)||1, [vx,vy]=sdir(S.vx,S.vy);
      const len=Math.max(-60,Math.min(60,p.tan/m*60)), ex=sx+vx*len, ey=sy+vy*len;
      ctx.strokeStyle=PC.a('amber',0.95); ctx.fillStyle=PC.a('amber',0.95); ctx.lineWidth=3;
      if(Math.abs(len)>4){
        ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke();
        const sg=Math.sign(len), hx=-vy, hy=vx;      // arrowhead
        ctx.beginPath(); ctx.moveTo(ex+vx*sg*7,ey+vy*sg*7); ctx.lineTo(ex+hx*6,ey+hy*6); ctx.lineTo(ex-hx*6,ey-hy*6); ctx.fill();
      }
      ctx.font='10px monospace';
      LBL.put(f.sightReady?'◉ PULL FLIPPED':len>=0?'EXTRA PULL ▲ FORWARD':'EXTRA PULL ▼ BACK',ex+vx*Math.sign(len||1)*12-20,ey+vy*Math.sign(len||1)*12-10);
    }
    // two misses: the hint line comes out — straight away from the Sun
    if(f.misses>=2&&!f.found){
      const [ox,oy]=sdir(S.x,S.y);
      ctx.strokeStyle=PC.a('gold',0.55); ctx.setLineDash([8,6]); ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx+ox*len,sy+oy*len); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle=PC.a('gold',0.8); ctx.font='10px monospace'; LBL.put('HINT',sx+ox*90+6,sy+oy*90);
    }
    /* The discovery replay: Neptune's real path over the whole survey, and a line walking
       the two worlds forward together — it was there all along, and the pull pointed at it. */
    if(f.found&&f.log&&f.log.length>1){
      const nep=L.rails[0], lg=f.log, n=lg.length;
      if(L._rp0===null||L._rp0===undefined) L._rp0=now;
      ctx.strokeStyle=PC.a('gold',0.5); ctx.setLineDash([3,5]); ctx.lineWidth=1.2; ctx.beginPath();
      lg.forEach((q,i)=>{ const np=railPos(nep,q.t), [a,b]=w2s(np[0],np[1]); i?ctx.lineTo(a,b):ctx.moveTo(a,b); });
      ctx.stroke(); ctx.setLineDash([]);
      const k=Math.max(0,Math.min(n-1,Math.floor(((now-L._rp0)/6000%1.15)*n))), q=lg[k], np=railPos(nep,q.t);
      const [ax,ay]=w2s(q.x,q.y), [bx,by]=w2s(np[0],np[1]);
      ctx.strokeStyle=PC.a('amber',0.85); ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.stroke();
      ctx.fillStyle=PC.a('cyan',0.95); ctx.beginPath(); ctx.arc(ax,ay,4,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=PC.a('gold',0.95); ctx.beginPath(); ctx.arc(bx,by,4,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=PC.a('amber',0.9); ctx.font='10px monospace';
      LBL.put('REPLAY · YEAR '+(q.t/HAL_YR).toFixed(0),(ax+bx)/2+8,(ay+by)/2);
    }
    const found=S.flags.found;
    ctx.strokeStyle=found?PC.a('good',0.55):PC.a('cyan',0.5);
    ctx.setLineDash([2,7]); ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx+Math.cos(a)*len,sy+Math.sin(a)*len); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=found?PC.a('good',0.9):PC.a('cyan',0.85); ctx.font='10px monospace';
    LBL.put('TELESCOPE', sx+Math.cos(a)*74+5, sy+Math.sin(a)*74, [[sx+Math.cos(a)*120+5, sy+Math.sin(a)*120]]);
    if(found){                                // a green ring around the newly-found world
      const nep=L.rails[0], [nx,ny]=railPos(nep,S.t), [px,py]=w2s(nx,ny);
      const pr=8+2*Math.sin(now/220);
      ctx.strokeStyle=PC.a('good',0.95); ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.arc(px,py,Math.max(nep.R*z,12)+pr,0,Math.PI*2); ctx.stroke();
    }
  }
  // Lagrange point markers (Mission 13): equilibria of this sim's own dynamics
  if(L.lPoints&&L.rails.length){
    const b=L.rails[0], th=b.theta0+b.omega*S.t;
    ctx.font='10px monospace';
    for(const [r,a,nm] of [[LAG_L1,th,'L1'],[LAG_L2,th,'L2'],[LAG_L3,th+Math.PI,'L3'],
                           [R_MOON_ORB,th+Math.PI/3,'L4'],[R_MOON_ORB,th-Math.PI/3,'L5']]){
      const [sx,sy]=w2s(Math.cos(a)*r,Math.sin(a)*r);
      ctx.strokeStyle=nm==='L1'?PC.a('cyan',0.95):PC.a('cyan',0.45);
      ctx.beginPath(); ctx.moveTo(sx,sy-5); ctx.lineTo(sx+5,sy); ctx.lineTo(sx,sy+5); ctx.lineTo(sx-5,sy); ctx.closePath(); ctx.stroke();
      ctx.fillStyle=ctx.strokeStyle; LBL.put(nm,sx+8,sy-6,[[sx-8,sy-6,'r']]);
    }
  }
  /* Newton's diagram, drawn by the player: every spent shot stays, newest brightest, and each
     landing gets a mark and its distance — a 928 km arc is ~50 px on a desktop globe, so the
     number is what makes "farther each time" legible. */
  if(G.L&&G.L.cannon&&CANNON.arcs.length){
    ctx.lineWidth=2; ctx.font='10px monospace';
    CANNON.arcs.forEach((a,i)=>{
      const al=0.22+0.5*(i+1)/CANNON.arcs.length;
      ctx.strokeStyle=PC.a('amber',al);
      ctx.beginPath();
      for(let j=0;j<a.length;j+=2){ const [sx,sy]=w2s(a[j],a[j+1]);
        j===0?ctx.moveTo(sx,sy):ctx.lineTo(sx,sy); }
      ctx.stroke();
      if(a.km!=null&&a.length>=2){ const [ex,ey]=w2s(a[a.length-2],a[a.length-1]);
        ctx.fillStyle=PC.a('amber',Math.min(1,al+0.2));
        ctx.beginPath(); ctx.arc(ex,ey,3,0,Math.PI*2); ctx.fill();
        LBL.put(fmtKm(a.km),ex+6,ey-5,[[ex-6,ey-5,'r']]); } });
  }
  // trail
  if(S.trail.length>3){
    ctx.strokeStyle=PC.a('amber',0.3); ctx.lineWidth=1;
    ctx.beginPath();
    const fb=frameBody(), [ox,oy]=fb?railPos(fb,S.t):[0,0];
    for(let i=0;i<S.trail.length;i+=2){ const [sx,sy]=w2s(S.trail[i]+ox,S.trail[i+1]+oy);
      i===0?ctx.moveTo(sx,sy):ctx.lineTo(sx,sy); }
    ctx.stroke();
  }
  // prediction
  if(G.pred&&!G.over){
    const P=G.pred;
    // discoverability pulse: the line breathes for a few seconds after the node hint
    const pul=G.predPulse&&now<G.predPulse?0.5+0.5*Math.sin(now/170):0;
    ctx.beginPath();
    let started=false;
    for(let i=0;i<P.pts.length;i+=2){ const [sx,sy]=w2sAt(P.pts[i],P.pts[i+1],P.ts[i>>1]);
      if(!started){ctx.moveTo(sx,sy);started=true;} else ctx.lineTo(sx,sy); }
    ctx.strokeStyle=PC.a('cyan',0.10+0.08*pul); ctx.lineWidth=6+2*pul; ctx.stroke();   // glow under the line
    ctx.strokeStyle=PC.a('cyan',0.62+0.33*pul); ctx.lineWidth=1.5+pul; ctx.stroke();
    ctx.font='10px monospace';
    for(const ap of P.aps){
      const [sx,sy]=w2sAt(ap.x,ap.y,ap.t);
      ctx.fillStyle=ap.type==='Ap'?PC.a('good',0.95):PC.a('amber',0.95);
      ctx.beginPath(); ctx.arc(sx,sy,3,0,Math.PI*2); ctx.fill();
      LBL.put(ap.type+' '+fmtKm(ap.alt),sx+6,sy-4,[[sx-6,sy-4,'r'],[sx+6,sy+12],[sx-6,sy+12,'r']]);
    }
    for(const key in P.ca){ const c=P.ca[key];
      if(c.min>(L.caShow||1e5)) continue;
      const [s1x,s1y]=w2s(c.sx,c.sy), [b1x,b1y]=w2s(c.bx,c.by);
      ctx.strokeStyle=PC.a('gold',0.7); ctx.setLineDash([3,4]);
      ctx.beginPath(); ctx.moveTo(s1x,s1y); ctx.lineTo(b1x,b1y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle=PC.gold;
      ctx.beginPath(); ctx.arc(s1x,s1y,2.5,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle=PC.a('gold',0.8);
      ctx.beginPath(); ctx.arc(b1x,b1y,4,0,Math.PI*2); ctx.stroke();
      LBL.put('CA '+fmtKm(c.min),(s1x+b1x)/2+6,(s1y+b1y)/2,[[(s1x+b1x)/2-6,(s1y+b1y)/2,'r']]);
    }
    if(P.entry){ const [sx,sy]=w2s(P.entry[0],P.entry[1]);
      ctx.strokeStyle='#ff9457'; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(sx-5,sy-5); ctx.lineTo(sx+5,sy+5); ctx.moveTo(sx+5,sy-5); ctx.lineTo(sx-5,sy+5); ctx.stroke();
      ctx.fillStyle='#ff9457'; LBL.put('ENTRY',sx+8,sy+3,[[sx-8,sy+3,'r']]);
    }
  }
  // maneuver node: planned path (amber dash), its apsides, the marker + drag handles
  if(G.node&&!G.demo&&!G.over){
    const n=G.node;
    if(G.nodePred&&G.nodePred.pts.length>3){
      const NP=G.nodePred;
      ctx.strokeStyle=PC.a('gold',0.6); ctx.lineWidth=1.4; ctx.setLineDash([6,5]);
      ctx.beginPath();
      for(let i=0;i<NP.pts.length;i+=2){ const [sx,sy]=w2sAt(NP.pts[i],NP.pts[i+1],NP.ts[i>>1]);
        i===0?ctx.moveTo(sx,sy):ctx.lineTo(sx,sy); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.font='10px monospace';
      for(const ap of NP.aps){
        const [sx,sy]=w2sAt(ap.x,ap.y,ap.t);
        ctx.fillStyle=PC.a('gold',0.95);
        ctx.beginPath(); ctx.arc(sx,sy,3,0,Math.PI*2); ctx.fill();
        LBL.put('PLAN '+ap.type+' '+fmtKm(ap.alt),sx+6,sy-4,[[sx-6,sy-4,'r'],[sx+6,sy+12]]);
      }
    }
    const [sx,sy]=w2sAt(n.x,n.y,n.t);
    ctx.strokeStyle=PC.gold; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.arc(sx,sy,7,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle=PC.gold; ctx.beginPath(); ctx.arc(sx,sy,2.2,0,Math.PI*2); ctx.fill();
    // drag-axis hints: prograde chevron (cyan) and radial-out tick (amber)
    const f=NODE.frame(), pv=[f[0],-f[1]], rv=[f[2],-f[3]];
    ctx.strokeStyle=PC.a('cyan',0.9);
    ctx.beginPath(); ctx.moveTo(sx+pv[0]*13-pv[1]*4,sy+pv[1]*13+pv[0]*4);
    ctx.lineTo(sx+pv[0]*19,sy+pv[1]*19);
    ctx.lineTo(sx+pv[0]*13+pv[1]*4,sy+pv[1]*13-pv[0]*4); ctx.stroke();
    ctx.strokeStyle=PC.a('amber',0.9);
    ctx.beginPath(); ctx.moveTo(sx+rv[0]*12,sy+rv[1]*12); ctx.lineTo(sx+rv[0]*19,sy+rv[1]*19); ctx.stroke();
    const dvm=hyp(...NODE.vec())*1000;
    ctx.fillStyle=PC.a('gold',0.95); ctx.font='10px monospace';
    LBL.put('NODE Δv '+Math.round(dvm).toLocaleString('en-US')+' m/s',sx+10,sy+16,[[sx-10,sy+16,'r'],[sx+10,sy-10]]);
  }
  // the live rival (debt R7): where the run you are racing was at this same mission clock,
  // read off RPL's time-indexed track. A render pass — it writes nothing but G.rival's own
  // marker fields, which are the named home the .srOnly mirror (debt R10) reads later.
  if(G.rival&&G.mode==='run'&&!G.demo&&!G.over){
    const tr=G.rival.track, tt=Math.min(G.S.t,tr.tEnd);
    const [rx,ry]=RPL.at(tr,tt);
    G.rival.x=rx; G.rival.y=ry; G.rival.t=tt; G.rival.done=G.S.t>=tr.tEnd;
    const [sx,sy]=w2s(rx,ry);
    ctx.strokeStyle=PC.a('dim',0.9); ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.arc(sx,sy,5,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle=PC.a('dim',0.95); ctx.font='10px monospace';
    LBL.put(G.rival.tag+(G.rival.done?' ✓':''),sx+9,sy-6,[[sx-9,sy-6,'r']]);
  }
  // ship (hidden once destroyed)
  if(G.demo){                         // sunrise over the limb: light from behind the planet
    const [cx,cy]=w2s(0,0), pr=R_E*G.cam.zoom, th=0.3;
    const fx=cx+pr*Math.sin(th), fy=cy-pr*Math.cos(th);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    const fl=ctx.createRadialGradient(fx,fy,0,fx,fy,pr*0.55);
    fl.addColorStop(0,'rgba(255,236,200,0.55)'); fl.addColorStop(0.08,'rgba(255,200,140,0.28)');
    fl.addColorStop(0.35,'rgba(110,170,255,0.10)'); fl.addColorStop(1,'rgba(60,120,255,0)');
    ctx.fillStyle=fl; ctx.fillRect(fx-pr*0.6,fy-pr*0.6,pr*1.2,pr*1.2);
    // a thin bright rim where the light grazes the atmosphere
    const rim=ctx.createLinearGradient(fx-pr*0.5,fy,fx+pr*0.5,fy);
    rim.addColorStop(0,'rgba(120,190,255,0)'); rim.addColorStop(0.5,'rgba(200,230,255,0.75)');
    rim.addColorStop(1,'rgba(120,190,255,0)');
    ctx.strokeStyle=rim; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(cx,cy,pr+1.5,-Math.PI/2+th-0.35,-Math.PI/2+th+0.35); ctx.stroke();
    ctx.restore(); }
  if(G.demo&&S){                     // the constellation: its orbit, then the rotated sisters
    const [ox,oy]=w2s(0,0);
    ctx.strokeStyle=PC.a('cyan',0.22); ctx.lineWidth=1.2; ctx.setLineDash([3,6]);
    ctx.beginPath(); ctx.arc(ox,oy,DEMO.R*G.cam.zoom,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    for(let k=1;k<DEMO.COPIES;k++){ const t=k*2*Math.PI/DEMO.COPIES, c=Math.cos(t), sn=Math.sin(t);
      drawShip(now,{x:S.x*c-S.y*sn,y:S.x*sn+S.y*c,vx:S.vx*c-S.vy*sn,vy:S.vx*sn+S.vy*c,att:S.att+t,dvLeft:0}); } }
  if(!(G.over&&G.over.boom)) drawShip(now);
  // particles
  ctx.fillStyle='#ff9457';
  for(const p of G.particles){
    const [sx,sy]=w2s(p.x,p.y);
    ctx.globalAlpha=Math.max(p.life,0);
    ctx.fillRect(sx-1.5,sy-1.5,3,3);
  }
  ctx.globalAlpha=1;
  // scale bar — a map's furniture; the menus' backdrop is not a map
  if(!G.demo) drawScaleBar();
}
function drawShip(now,S){
  S=S||G.S;
  const [sx,sy]=w2s(S.x,S.y);
  const a=-S.att;
  const sp=shipSprite(G.L);
  ctx.save(); ctx.translate(sx,sy); ctx.rotate(a);
  if(INPUT.thrust&&S.dvLeft>0&&G.mode==='run'&&!G.demo){
    /* The plume used to be a 6-13 px sliver hidden under the cyan path; a burn has to read
       at a glance — which way the engine pushes is the whole lesson of a retro burn. */
    const ex=sp?sp.engineX:-7, len=sp?sp.len:16;
    const fl=len*(0.75+Math.random()*0.35), w=Math.max(4,len*0.16);
    ctx.save(); ctx.globalCompositeOperation='lighter';
    const gl=ctx.createRadialGradient(ex,0,0,ex,0,fl*0.9);
    gl.addColorStop(0,'rgba(255,190,110,0.55)'); gl.addColorStop(1,'rgba(255,120,40,0)');
    ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(ex,0,fl*0.9,0,Math.PI*2); ctx.fill();
    ctx.restore();
    ctx.fillStyle='rgba(255,150,60,0.95)';
    ctx.beginPath(); ctx.moveTo(ex,-w); ctx.quadraticCurveTo(ex-fl*0.45,-w*0.9,ex-fl,0);
    ctx.quadraticCurveTo(ex-fl*0.45,w*0.9,ex,w); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,245,215,0.95)';
    ctx.beginPath(); ctx.moveTo(ex,-w*0.45); ctx.lineTo(ex-fl*0.5,0); ctx.lineTo(ex,w*0.45); ctx.closePath(); ctx.fill();
  }
  if(sp){
    for(const q of sp._paths){
      if(q.fill){ ctx.fillStyle=q.fill; ctx.fill(q.p); }
      if(q.stroke){ ctx.strokeStyle=q.stroke; ctx.lineWidth=q.w||1; ctx.stroke(q.p); }
    }
  } else {
    ctx.fillStyle='#e8f0fc'; ctx.strokeStyle='#8fa8cc'; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(9,0); ctx.lineTo(-7,-5.5); ctx.lineTo(-4,0); ctx.lineTo(-7,5.5); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // prograde / retrograde ticks
  if(!G.demo){
    const fv=S===G.S?frameVel(S):[S.vx,S.vy], va=Math.atan2(fv[1],fv[0]);
    const pv=-va;
    ctx.save(); ctx.translate(sx,sy);
    ctx.rotate(pv);
    ctx.strokeStyle=PC.a('cyan',0.9); ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(20,-4); ctx.lineTo(26,0); ctx.lineTo(20,4); ctx.stroke();
    ctx.rotate(Math.PI);
    ctx.strokeStyle='rgba(255,150,90,0.75)';
    ctx.beginPath(); ctx.moveTo(20,-4); ctx.lineTo(26,4); ctx.moveTo(26,-4); ctx.lineTo(20,4); ctx.stroke();
    ctx.restore();
  }
}
/* Procedural "blue marble": Path2D landmasses/clouds built once at unit radius,
   drawn scaled + slowly rotating. Guarded for headless harnesses without Path2D. */
const EARTHART={built:false,skip:false,land:[],clouds:[],
  blob(cx,cy,r,sq,wob,seed){
    const n=12,pts=[];
    for(let i=0;i<n;i++){ const a=i/n*Math.PI*2;
      const rr=r*(1+wob*Math.sin(i*2.7+seed*7.1)+wob*0.6*Math.sin(i*4.3+seed*13.7));
      pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*sq]); }
    const p=new Path2D(); p.moveTo((pts[0][0]+pts[n-1][0])/2,(pts[0][1]+pts[n-1][1])/2);
    for(let i=0;i<n;i++){ const m=pts[i],q=pts[(i+1)%n];
      p.quadraticCurveTo(m[0],m[1],(m[0]+q[0])/2,(m[1]+q[1])/2); }
    p.closePath(); return p;
  },
  build(){
    this.built=true;
    if(typeof Path2D==='undefined'){ this.skip=true; return; }   // stubbed-DOM tests
    const B=(cx,cy,r,sq,wob,seed,fill)=>({p:this.blob(cx,cy,r,sq,wob,seed),fill});
    this.land=[
      B(-0.38,-0.18,0.30,1.5,0.22,1,'#3e8a58'),    // big western mass
      B(-0.30,0.44,0.16,1.3,0.25,2,'#46905c'),     // its southern tail
      B(0.33,-0.26,0.34,1.1,0.20,3,'#3c8154'),     // big eastern mass
      B(0.24,0.18,0.22,1.4,0.22,4,'#8f7a4a'),      // arid belt
      B(0.55,0.42,0.13,0.9,0.28,5,'#4a8f58'),      // small southern continent
      B(-0.05,-0.62,0.10,0.8,0.30,6,'#5b9367'),    // high-latitude island
      B(0.62,-0.05,0.07,1.0,0.30,7,'#3e8a58'),     // archipelago dot
      B(-0.60,0.10,0.06,1.2,0.30,8,'#46905c'),
      /* The land spins IN the screen plane, which is the view straight down the pole — so the
         ice is a cap at the centre, not two smudges on the rim. On the rim it sat under every
         launch site (M1, M18, the cannon all start at 12 o'clock) and read as a glitch. */
      B(0.02,-0.03,0.12,1.0,0.28,9,'rgba(235,244,252,0.55)'),   // north polar ice
    ];
    this.clouds=[];
    for(let i=0;i<9;i++){ const a=i*2.42, rr=0.15+0.62*((i*0.618)%1);
      this.clouds.push(B(Math.cos(a)*rr,Math.sin(a)*rr,0.11+0.10*((i*0.37)%1),0.42,0.35,20+i,
        'rgba(244,250,255,'+(0.16+0.13*((i*0.53)%1)).toFixed(2)+')')); }
  }
};
