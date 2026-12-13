/* ============================== PREDICTION ============================== */
// Push an apsis marker only if it differs meaningfully from the last one of its type:
// kills the doubled Ap/Pe dots when the line laps a stable orbit more than once, while
// still showing genuinely evolving apsides on moon-perturbed trajectories.
function apsPush(aps,type,x,y,alt,t){
  for(let i=aps.length-1;i>=0;i--){ if(aps[i].type===type){
    if(Math.abs(aps[i].alt-alt)<Math.max(2,Math.abs(aps[i].alt)*0.02)) return false;
    break; } }
  aps.push({x,y,type,alt,t}); return true;
}
function predict(){
  const L=G.L,S=G.S;
  if(!L||!S||G.demo) return null;
  if(L.noPred) return null;              // "human computer" missions: fly on arithmetic, not pictures
  const P={pts:[],aps:[],ca:{},entry:null,ts:[],vs:[]};
  let s=[S.x,S.y,S.vx,S.vy], t=S.t;
  const dom=dominant(L,S);
  const caTrack={};
  for(const key of (L.caBodies||[])) caTrack[key]={min:1e18};
  let prevR=null,prevDr=0,apsFound=0;
  let tEnd=S.t+L.predHorizon;
  /* Moon view: one lap is the picture. Lapping it ~17 times (sandbox) thickens the line with
     perturbation drift and stacks Pe labels. Unbound (T null) keeps the full horizon. */
  const fb=frameBody();
  if(fb){ const r=relTo(L,S,fb), o=elements(fb.mu,r.rx,r.ry,r.vx,r.vy); if(o.T) tEnd=Math.min(tEnd,S.t+1.15*o.T); }
  const C=(L.predC||0.03);
  let steps=0;
  let prevAlt=null;
  while(t<tEnd&&steps<1600){
    const dt=clamp(adaptDt(L,s[0],s[1],t,C,s[2],s[3]),0.05,90000);
    s=rk4(L,s,t,dt,null); t+=dt; steps++;
    P.pts.push(s[0],s[1]); P.ts.push(t); P.vs.push(s[2],s[3]);
    const rC=hyp(s[0],s[1]);
    // the line stops at the ground of ANY central with a surface (P6 made Mars a central);
    // the ENTRY ✕ stays an Earth device, exactly as before
    if(rC<L.central.R+(L.predFloor!==undefined?L.predFloor:40)&&L.central!==SUN_CENTRAL){
      if(L.entryAlt&&!P.entry&&L.central===EARTH_CENTRAL) P.entry=[s[0],s[1]]; break; }
    if(L.entryAlt&&!P.entry){
      const alt=rC-R_E;
      if(prevAlt!==null&&prevAlt>=L.entryAlt&&alt<L.entryAlt) P.entry=[s[0],s[1]];
      prevAlt=alt;
    }
    if(rC>L.maxR*1.15) break;
    // apsides rel dominant body (frozen choice)
    let rr;
    if(dom){ const [bx,by]=railPos(dom,t); rr=hyp(s[0]-bx,s[1]-by); } else rr=rC;
    if(prevR!==null){
      const dr=rr-prevR;
      if(prevDr<0&&dr>=0&&apsFound<4){ if(apsPush(P.aps,'Pe',s[0],s[1],rr-(dom?dom.R:L.central.R),t)) apsFound++; }
      if(prevDr>0&&dr<=0&&apsFound<4){ if(apsPush(P.aps,'Ap',s[0],s[1],rr-(dom?dom.R:L.central.R),t)) apsFound++; }
      prevDr=dr;
    }
    prevR=rr;
    for(const b of L.rails){ if(!caTrack[b.key]) continue;
      const [bx,by]=railPos(b,t);
      const d=hyp(bx-s[0],by-s[1]);
      if(d<caTrack[b.key].min) caTrack[b.key]={min:d,sx:s[0],sy:s[1],bx,by};
    }
  }
  P.ca=caTrack;
  return P;
}

