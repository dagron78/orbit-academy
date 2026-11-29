/* ============================== SURFACES ==============================
   Real-looking worlds without a single image asset. Each body's surface is generated once,
   procedurally, as the hemisphere you see from above its pole — the view this 2-D sim has
   always implied, since every disc spins in the screen plane. Noise is sampled on the SPHERE
   (x, y, z = √(1−r²)), so features foreshorten toward the limb the way they do on a globe.
   Generation is sliced across frames (a few ms each) so nothing ever stalls, and the finished
   texture fades in over the old flat art, which stays as the fallback for tiny discs, for
   headless harnesses (no ImageData) and for the first second of a session. Lighting is drawn
   per frame from one sun direction: terminator, limb darkening, atmosphere, ocean glint. */
const SURF=(()=>{
  const P=new Uint8Array(512), R=new Float32Array(256);
  let sd=1337; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<256;i++){ P[i]=i; R[i]=rnd(); }
  for(let i=255;i>0;i--){ const j=Math.floor(rnd()*(i+1)), t=P[i]; P[i]=P[j]; P[j]=t; }
  for(let i=0;i<256;i++) P[i+256]=P[i];
  const H=(x,y,z)=>R[P[P[P[x&255]+(y&255)]+(z&255)]];
  const lerp=(a,b,t)=>a+(b-a)*t;
  const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  function n3(x,y,z){ const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
    let u=x-X,v=y-Y,w=z-Z; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w);
    return lerp(lerp(lerp(H(X,Y,Z),H(X+1,Y,Z),u),lerp(H(X,Y+1,Z),H(X+1,Y+1,Z),u),v),
                lerp(lerp(H(X,Y,Z+1),H(X+1,Y,Z+1),u),lerp(H(X,Y+1,Z+1),H(X+1,Y+1,Z+1),u),v),w); }
  function fbm(x,y,z,o){ let a=0.5,s=0,n=0,f=1; for(let i=0;i<o;i++){ s+=a*n3(x*f,y*f,z*f); n+=a; a*=0.5; f*=2.03; } return s/n; }
  const DEGR=180/Math.PI;
  const put=(d,o,r,g,b,a)=>{ d[o]=r; d[o+1]=g; d[o+2]=b; d[o+3]=a===undefined?255:a; };

  /* ---- the worlds: one pixel each, (u,v) on the disc, z toward the viewer (= the pole) ---- */
  const PIX={
    earth(u,v,z,d,o){
      const lat=Math.asin(z)*DEGR;                                   // 90 at the pole (centre), 0 at the rim
      const wx=fbm(u*1.5+11,v*1.5,z*1.5,3)-0.5, wy=fbm(u*1.5,v*1.5+7,z*1.5,3)-0.5;
      const e=fbm(u*2.0+wx*1.5,v*2.0+wy*1.5,z*2.0+3,6);
      const SEA=0.515;
      if(e<SEA){                                                       // ocean, deep to shallow
        const k=sm(0.30,SEA,e);
        let r=lerp(5,22,k*k), g=lerp(22,78,k*k), b=lerp(62,138,k);
        const c=sm(SEA-0.03,SEA,e); r=lerp(r,48,c*0.7); g=lerp(g,132,c*0.7); b=lerp(b,160,c*0.6);
        const ice=lat+(fbm(u*6,v*6,z*6,3)-0.5)*16;
        if(ice>80){ const t=sm(80,88,ice); r=lerp(r,214,t); g=lerp(g,228,t); b=lerp(b,240,t); }
        put(d,o,r,g,b); return; }
      const h=(e-SEA)/(1-SEA), m=fbm(u*3+5,v*3+3,z*3,4), la=lat+(m-0.5)*14;
      let r,g,b;
      if(la>62){ const t=sm(62,74,la); r=lerp(70,124,t); g=lerp(92,112,t); b=lerp(58,84,t); }   // boreal → tundra
      else if(la>37){ r=lerp(88,46,m); g=lerp(104,98,m); b=lerp(58,44,m); }
      else if(la>17){ const dry=sm(0.62,0.42,m); r=lerp(108,198,dry); g=lerp(118,164,dry); b=lerp(62,108,dry); }
      else { r=lerp(40,70,m*0.6); g=lerp(96,112,m*0.6); b=lerp(42,52,m*0.6); }
      const mt=sm(0.30,0.55,h); r=lerp(r,122,mt); g=lerp(g,106,mt); b=lerp(b,88,mt);
      const sn=sm(0.55,0.70,h); r=lerp(r,232,sn); g=lerp(g,234,sn); b=lerp(b,240,sn);
      const ic=sm(74,86,la+(h-0.2)*20);                               // land ice, feathered, never a flat sticker
      r=lerp(r,226,ic); g=lerp(g,234,ic); b=lerp(b,244,ic);
      const f=0.86+0.28*fbm(u*16,v*16,z*16,2);
      put(d,o,r*f,g*f,b*f); },
    clouds(u,v,z,d,o){
      const lat=Math.asin(z)*DEGR;
      const w=fbm(u*2+9,v*2,z*2,2);
      const c=fbm(u*3.4+w*1.6,v*3.4,z*3.4+4,5);
      const belt=0.06*Math.exp(-lat*lat/120)+0.05*Math.exp(-(lat-55)*(lat-55)/90);   // ITCZ, storm tracks
      const a=sm(0.56,0.74,c+belt)*0.88;
      put(d,o,255,255,255,a*255); },
    moon(u,v,z,d,o){
      let a=0.56+0.26*fbm(u*4,v*4,z*4+2,6);
      const m=fbm(u*1.4+3,v*1.4,z*1.4,4); a*=1-0.42*sm(0.52,0.62,m);  // the maria
      const g=a*205; put(d,o,g,g*0.985,g*0.96); },
    mars(u,v,z,d,o){
      const lat=Math.asin(z)*DEGR, e=fbm(u*2.4,v*2.4,z*2.4+5,6), k=fbm(u*1.6+2,v*1.6,z*1.6,4);
      let r=lerp(150,214,e), g=lerp(64,118,e), b=lerp(36,72,e);
      const dk=sm(0.55,0.66,k); r*=1-0.32*dk; g*=1-0.36*dk; b*=1-0.30*dk;
      const cap=lat+(fbm(u*7,v*7,z*7,2)-0.5)*10;
      if(cap>82){ const t=sm(82,85,cap); r=lerp(r,236,t); g=lerp(g,228,t); b=lerp(b,220,t); }
      put(d,o,r,g,b); },
    neptune(u,v,z,d,o){
      const lat=Math.asin(z)*DEGR, n=fbm(u*3,v*3,z*3,3);
      const band=0.5+0.5*Math.sin(lat*0.21+n*3.2);
      put(d,o,lerp(36,78,band),lerp(84,146,band),lerp(186,232,band)); },
    sun(u,v,z,d,o){
      const I=0.48+0.52*Math.pow(z,0.55), gr=0.93+0.14*fbm(u*22,v*22,z*22,2);
      put(d,o,255,Math.min(255,(150+95*I)*gr),Math.min(255,(60+130*I*I)*gr)); }
  };
  const SIZE={earth:768,clouds:640,moon:512,mars:512,neptune:384,sun:256};
  // craters are drawn, not noised: foreshortened toward the limb, a dark floor and a lit rim
  const POST={ moon(g,N){ let s=77; const rr=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<160;i++){ const th=rr()*Math.PI*2, r=Math.sqrt(rr())*0.97, z=Math.sqrt(1-r*r);
      const cx=(Math.cos(th)*r+1)*N/2, cy=(Math.sin(th)*r+1)*N/2, k=(0.006+0.06*Math.pow(rr(),3))*N;
      g.save(); g.translate(cx,cy); g.rotate(th);
      g.fillStyle='rgba(38,38,44,0.30)'; g.beginPath(); g.ellipse(0,0,k*Math.max(z,0.15),k,0,0,Math.PI*2); g.fill();
      g.strokeStyle='rgba(255,255,250,0.16)'; g.lineWidth=Math.max(1,k*0.18);
      g.beginPath(); g.ellipse(0,0,k*Math.max(z,0.15),k,0,Math.PI*0.6,Math.PI*1.6); g.stroke(); g.restore(); } } };

  const jobs={};
  function job(k){ if(jobs[k]) return jobs[k];
    const cv=typeof document!=='undefined'&&document.createElement?document.createElement('canvas'):null;
    const g=cv&&cv.getContext?cv.getContext('2d'):null;
    if(!g||!g.createImageData||!g.putImageData||!ctx.drawImage) return jobs[k]={ok:false};
    const N=SIZE[k]; cv.width=cv.height=N;
    return jobs[k]={ok:true,cv,g,img:g.createImageData(N,N),N,row:0,done:false,t0:0}; }
  function step(j,k,ms){ if(!j.ok||j.done) return; const t0=performance.now(), N=j.N, d=j.img.data, f=PIX[k];
    while(j.row<N){ const y=j.row++, v=(y+0.5)/N*2-1;
      for(let x=0;x<N;x++){ const u=(x+0.5)/N*2-1, r2=u*u+v*v, o=(y*N+x)*4;
        if(r2>=1){ d[o+3]=0; continue; } f(u,v,Math.sqrt(1-r2),d,o); }
      if(performance.now()-t0>ms) break; }
    if(j.row>=N){ j.g.putImageData(j.img,0,0); if(POST[k]) POST[k](j.g,j.N); j.done=true; j.t0=performance.now(); } }
  // one body at a time gets the frame's budget, so the one on screen finishes first
  let busy=0;
  function ready(k){ const j=job(k); if(!j.ok) return null;
    if(!j.done&&busy<1){ busy++; step(j,k,G.demo?9:5); }
    return j.done?j:null; }

  /* where the light comes from, as a unit screen vector: the sun's real direction on
     Sun-centred levels, otherwise one fixed upper-left sun (the title's sunrise: upper right) */
  function light(sx,sy){
    if(G.demo) return [Math.sin(0.3),-Math.cos(0.3)];
    if(G.L&&G.L.central&&G.L.central.draw==='sun'){ const [ox,oy]=w2s(0,0), dx=ox-sx, dy=oy-sy, n=Math.hypot(dx,dy);
      if(n>2) return [dx/n,dy/n]; }
    return [-0.70,-0.71]; }

  function paint(k,sx,sy,pr,rot){
    if(pr<9) return false;
    const j=ready(k); if(!j) return false;
    const fade=Math.min(1,(performance.now()-j.t0)/700);
    ctx.save(); ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.clip();
    ctx.globalAlpha=fade;
    ctx.translate(sx,sy); ctx.rotate(rot); ctx.drawImage(j.cv,-pr,-pr,2*pr,2*pr);
    /* close in, a 768 px texture is stretched many times over: a crisp detail tile, fixed to the
       surface and spinning with it, fades in on huge discs, and the clouds thin so they read as
       weather below you rather than fog */
    const big=Math.min(1,Math.max(0,(pr-900)/1500));
    if(big>0&&detail()){ ctx.save(); const ks=pr/2600; ctx.scale(ks,ks);
      ctx.globalAlpha=fade*big*0.6; ctx.globalCompositeOperation='soft-light'; ctx.fillStyle=detailPat;
      ctx.fillRect(-pr/ks,-pr/ks,2*pr/ks,2*pr/ks); ctx.restore(); }
    if(k==='earth'){ const c=ready('clouds'); if(c){ ctx.rotate(rot*0.6);
      ctx.globalAlpha=fade*Math.min(1,(performance.now()-c.t0)/700)*(1-0.55*big);
      ctx.drawImage(c.cv,-pr,-pr,2*pr,2*pr); ctx.globalAlpha=fade; } }
    ctx.setTransform(DPR,0,0,DPR,0,0);
    if(k!=='sun'){
      const [lx,ly]=light(sx,sy);
      // terminator: the far side of the sun is night, softly
      const sh=ctx.createLinearGradient(sx+lx*pr,sy+ly*pr,sx-lx*pr,sy-ly*pr);
      sh.addColorStop(0,'rgba(2,5,14,0)'); sh.addColorStop(0.44,'rgba(2,5,14,0)');
      sh.addColorStop(0.58,'rgba(2,5,14,0.62)'); sh.addColorStop(1,'rgba(2,5,14,0.88)');
      ctx.fillStyle=sh; ctx.fillRect(sx-pr,sy-pr,2*pr,2*pr);
      // limb darkening: a sphere, not a coin
      const lm=ctx.createRadialGradient(sx,sy,pr*0.55,sx,sy,pr);
      lm.addColorStop(0,'rgba(0,0,8,0)'); lm.addColorStop(1,'rgba(0,0,8,0.42)');
      ctx.fillStyle=lm; ctx.fillRect(sx-pr,sy-pr,2*pr,2*pr);
      if(k==='earth'){                      // the sun's glint on the ocean
        const gx=sx+lx*pr*0.42, gy=sy+ly*pr*0.42, gl=ctx.createRadialGradient(gx,gy,0,gx,gy,pr*0.45);
        gl.addColorStop(0,'rgba(255,250,235,0.20)'); gl.addColorStop(1,'rgba(255,250,235,0)');
        ctx.globalCompositeOperation='screen'; ctx.fillStyle=gl; ctx.fillRect(sx-pr,sy-pr,2*pr,2*pr); }
    }
    ctx.restore();
    // atmospheres, outside the clip: Earth's blue rim brightest toward the sun, a thin Martian haze
    const atm={earth:[120,185,255,0.55,0.10],mars:[235,170,130,0.22,0.05],neptune:[140,190,255,0.32,0.07]}[k];
    if(atm){ const [lx,ly]=light(sx,sy), [r,g,b,a,w0]=atm;
      const bp=Math.min(8+pr*w0*0.35,46), w=Math.min(w0*1.2,bp/pr);   // a limb band in PIXELS: thin on a huge disc, visible on a small one
      ctx.save(); ctx.globalAlpha=fade;
      const ag=ctx.createRadialGradient(sx,sy,pr*0.985,sx,sy,pr*(1+w));
      ag.addColorStop(0,`rgba(${r},${g},${b},${a})`); ag.addColorStop(1,`rgba(${r},${g},${b},0)`);
      // a RING: inside its inner radius a radial gradient paints its first stop, which washed the whole disc
      ctx.fillStyle=ag; ctx.beginPath(); ctx.arc(sx,sy,pr*(1+w),0,Math.PI*2); ctx.arc(sx,sy,pr*0.985,0,Math.PI*2,true); ctx.fill();
      const dg=ctx.createRadialGradient(sx+lx*pr*0.6,sy+ly*pr*0.6,0,sx+lx*pr*0.6,sy+ly*pr*0.6,pr*1.1);
      dg.addColorStop(0,`rgba(${r},${g},${b},${a*0.35})`); dg.addColorStop(1,`rgba(${r},${g},${b},0)`);
      ctx.globalCompositeOperation='screen'; ctx.fillStyle=dg;
      ctx.beginPath(); ctx.arc(sx,sy,pr*(1+w),0,Math.PI*2); ctx.arc(sx,sy,Math.max(pr*0.9,pr-bp*1.5),0,Math.PI*2,true); ctx.fill();
      ctx.restore(); }
    return true; }

  let detailPat=null, detailTried=false;
  function detail(){ if(detailTried) return detailPat; detailTried=true;
    const cv=document.createElement?document.createElement('canvas'):null, g=cv&&cv.getContext?cv.getContext('2d'):null;
    if(!g||!g.createImageData||!g.createPattern) return null;
    const N=256; cv.width=cv.height=N; const img=g.createImageData(N,N), d=img.data;
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const o=(y*N+x)*4;    // tileable: noise on a torus
      const a=x/N*Math.PI*2, b=y/N*Math.PI*2;
      const n=fbm(Math.cos(a)*2.2+5,Math.sin(a)*2.2,Math.cos(b)*2.2+Math.sin(b)*2.2*0.0+9+Math.sin(b)*2.2,5);
      const v=Math.max(0,Math.min(255,128+(n-0.5)*260)); put(d,o,v,v,v); }
    g.putImageData(img,0,0); detailPat=ctx.createPattern(cv,'repeat'); return detailPat; }

  /* the sky behind it all: a faint Milky Way band, generated once like the worlds */
  let band=null;
  function sky(){ if(band!==null) return band;
    const cv=document.createElement?document.createElement('canvas'):null, g=cv&&cv.getContext?cv.getContext('2d'):null;
    if(!g||!g.createImageData||!g.putImageData){ band=false; return band; }
    const Wb=512,Hb=160; cv.width=Wb; cv.height=Hb; const img=g.createImageData(Wb,Hb), d=img.data;
    for(let y=0;y<Hb;y++) for(let x=0;x<Wb;x++){ const v=(y/Hb-0.5)*2, o=(y*Wb+x)*4;
      const n=fbm(x/60,y/60,7,5), dust=fbm(x/22+40,y/22,2,4);
      const a=Math.exp(-v*v*3.2)*(0.35+0.9*n)*(1-0.4*sm(0.55,0.72,dust))*44;
      put(d,o,170+40*n,180+30*n,215,a*0.7); }
    g.putImageData(img,0,0); band=cv; return band; }

  return {paint, sky, light, PIX, fbm, frameStart(){ busy=0; }};
})();
function drawBody(b,x,y,R,now){
  const [sx,sy]=w2s(x,y);
  const z=G.cam.zoom;
  const pr=Math.max(R*z,b.draw==='iss'?4:2.5);
  /* the GPU globe first (GLOBE); the 2-D art below is its fallback, and still draws the tiny ones */
  if(b.draw!=='sun'&&pr>=5&&GLOBE.paint(b.draw,sx,sy,pr)){}
  else if(b.draw==='earth'||b.draw==='earthDot'){
    if(b.draw==='earth'&&R*z>8){
      const atmoR=(R+100)*z;
      const ag=ctx.createRadialGradient(sx,sy,pr*0.96,sx,sy,pr+Math.max(atmoR-pr,7));
      ag.addColorStop(0,'rgba(120,190,255,0.42)'); ag.addColorStop(0.5,'rgba(90,160,240,0.14)');
      ag.addColorStop(1,'rgba(90,160,240,0)');
      ctx.fillStyle=ag; ctx.beginPath(); ctx.arc(sx,sy,pr+Math.max(atmoR-pr,7),0,Math.PI*2); ctx.fill();
    }
    const g=ctx.createRadialGradient(sx-pr*0.32,sy-pr*0.32,pr*0.08,sx,sy,pr);
    g.addColorStop(0,'#5b9fe8'); g.addColorStop(0.35,'#3a7ccc'); g.addColorStop(0.72,'#2a5cad'); g.addColorStop(1,'#122b57');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.fill();
    if(b.draw==='earth'&&R*z>26){
      if(!EARTHART.built) EARTHART.build();
      if(!EARTHART.skip){
        ctx.save(); ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.clip();
        ctx.translate(sx,sy);
        // the menus see only the top of a huge disc, where the unit-radius art has no land — so
        // the backdrop draws it larger and the continents drift along its horizon
        const ls=G.demo?1.7:1;
        ctx.save(); ctx.rotate(now*1e-5); ctx.scale(pr*ls,pr*ls);      // slow drift: the planet feels alive
        for(const q of EARTHART.land){ ctx.fillStyle=q.fill; ctx.fill(q.p); }
        ctx.restore();
        if(R*z>40){ ctx.save(); ctx.rotate(now*1.6e-5); ctx.scale(pr*ls,pr*ls);
          for(const q of EARTHART.clouds){ ctx.fillStyle=q.fill; ctx.fill(q.p); }
          ctx.restore(); }
        ctx.restore();
        // limb shading: day side upper-left, soft night falloff at the edge
        const sh=ctx.createRadialGradient(sx-pr*0.38,sy-pr*0.38,pr*0.25,sx,sy,pr*1.02);
        sh.addColorStop(0,'rgba(0,0,0,0)'); sh.addColorStop(0.72,'rgba(4,10,26,0.05)'); sh.addColorStop(1,'rgba(4,10,26,0.58)');
        ctx.fillStyle=sh; ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.fill();
        // sunlit rim
        ctx.strokeStyle='rgba(170,215,255,0.35)'; ctx.lineWidth=Math.max(1,pr*0.006);
        ctx.beginPath(); ctx.arc(sx,sy,pr-ctx.lineWidth*0.5,Math.PI*0.75,Math.PI*1.85); ctx.stroke();
      }
    }
    if(b.draw==='earth') SURF.paint('earth',sx,sy,pr,now*1e-5);
  } else if(b.draw==='moon'){
    const g=ctx.createRadialGradient(sx-pr*0.3,sy-pr*0.3,pr*0.1,sx,sy,pr);
    g.addColorStop(0,'#b9bfc9'); g.addColorStop(1,'#6d7480');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.fill();
    if(pr>18){ ctx.fillStyle='rgba(70,76,88,0.5)';
      [[-0.3,-0.2,0.22],[0.25,0.15,0.16],[0.05,0.45,0.12],[-0.15,0.3,0.1]].forEach(c=>{
        ctx.beginPath(); ctx.arc(sx+c[0]*pr,sy+c[1]*pr,c[2]*pr,0,Math.PI*2); ctx.fill(); }); }
    SURF.paint('moon',sx,sy,pr,0);
  } else if(b.draw==='mars'){
    const g=ctx.createRadialGradient(sx-pr*0.3,sy-pr*0.3,pr*0.1,sx,sy,pr);
    g.addColorStop(0,'#d97b4f'); g.addColorStop(1,'#8f3d24');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.fill();
    SURF.paint('mars',sx,sy,pr,now*0.6e-5);
  } else if(b.draw==='neptune'){            // ice-giant blue (only ever drawn once found)
    const g=ctx.createRadialGradient(sx-pr*0.32,sy-pr*0.32,pr*0.1,sx,sy,pr);
    g.addColorStop(0,'#5aa9e8'); g.addColorStop(0.6,'#2f6fd0'); g.addColorStop(1,'#1b3f8f');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(sx,sy,pr,0,Math.PI*2); ctx.fill();
    SURF.paint('neptune',sx,sy,pr,now*1e-5);
  } else if(b.draw==='sun'){
    // at true scale the Sun is a pixel on the solar-system maps; its glow keeps a floor so it still reads as a star
    const gR=Math.max(pr*5,46), gr=ctx.createRadialGradient(sx,sy,Math.max(pr,5)*0.6,sx,sy,gR);
    gr.addColorStop(0,'rgba(255,225,160,0.95)'); gr.addColorStop(0.18,'rgba(255,190,110,0.45)');
    gr.addColorStop(0.5,PC.a('amber',0.12)); gr.addColorStop(1,PC.a('amber',0));
    ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(sx,sy,gR,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff1cf'; ctx.beginPath(); ctx.arc(sx,sy,Math.max(pr,5.5),0,Math.PI*2); ctx.fill();
    if(!(pr>=5&&GLOBE.paint('sun',sx,sy,pr))) SURF.paint('sun',sx,sy,Math.max(pr,4),now*2e-6);
  } else if(b.draw==='iss'){
    ctx.fillStyle='#e8f0fc';
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(Math.PI/4);
    ctx.fillRect(-4,-4,8,8); ctx.restore();
  }
  if(b.name&&b.draw!=='earth'&&(b.draw!=='sun')){
    ctx.fillStyle='rgba(128,149,179,0.85)'; ctx.font='10px monospace';
    LBL.put(b.name,sx+pr+5,sy+3,[[sx-pr-5,sy+3,'r'],[sx-ctx.measureText(b.name).width/2,sy-pr-6]]);
  }
}
function drawScaleBar(){
  const targetPx=130;
  const km=targetPx/G.cam.zoom;
  const nice=Math.pow(10,Math.floor(Math.log10(km)));
  const m=km/nice; const val=(m>=5?5:m>=2?2:1)*nice;
  const px=val*G.cam.zoom;
  const x0=(VIEW.w?VIEW.x:0)+14, y0=(VIEW.h?VIEW.y+VIEW.h:H-74)-14;
  ctx.strokeStyle='rgba(128,149,179,0.7)'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x0+px,y0);
  ctx.moveTo(x0,y0-4); ctx.lineTo(x0,y0+4); ctx.moveTo(x0+px,y0-4); ctx.lineTo(x0+px,y0+4); ctx.stroke();
  ctx.fillStyle='rgba(128,149,179,0.85)'; ctx.font='10px monospace';
  ctx.fillText(fmtKm(val),x0,y0-8);
}

