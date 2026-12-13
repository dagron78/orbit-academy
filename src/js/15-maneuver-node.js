/* ============================== MANEUVER NODE ==============================
   Click the prediction line to plan a burn; drag to size it (screen drag maps to
   prograde/radial Δv in the node's local frame). The amber path shows the orbit
   the plan buys. ALIGN (J) points the nose along the REMAINING Δv vector; burning
   subtracts delivered impulse until the node completes itself. One node at a time. */
const NODE={
  place(i){
    const P=G.pred; if(!P||!P.ts||i<0||i>=P.ts.length) return;
    const keep=G.node?{dvP:G.node.dvP,dvR:G.node.dvR}:{dvP:0,dvR:0};
    G.node={t:P.ts[i], x:P.pts[i*2],y:P.pts[i*2+1], vx:P.vs[i*2],vy:P.vs[i*2+1],
      dvP:keep.dvP, dvR:keep.dvR, burned:[0,0]};
    this.refresh();
  },
  clear(){ G.node=null; G.nodePred=null;
    if(G.S&&G.S.lock==='node') setLock(null); },
  /* The keyboard's way in (N). Steps through the apsides `predict()` already located, then
     off the end to clear — so the same key both makes a node and eventually unmakes one, and
     a player who has not read anything can find the whole feature by pressing it repeatedly.
     Apsides are used rather than an arbitrary point on the line because they are where a
     transfer burn belongs, and because they are already labelled on screen. */
  cycle(){
    const P=G.pred; if(!P||!P.ts||!P.ts.length||!P.aps||!P.aps.length){
      UI.toast(STR.nodeNoPath,'warn'); return; }
    // prediction index nearest each apsis, in time order
    const cand=P.aps.map(a=>{ let bi=0,bd=1e30;
      for(let i=1;i<P.ts.length;i++){ const d=hyp(P.pts[i*2]-a.x,P.pts[i*2+1]-a.y);
        if(d<bd){ bd=d; bi=i; } }
      return {i:bi,type:a.type,alt:a.alt}; }).sort((a,b)=>a.i-b.i);
    const at=G.node?cand.findIndex(c=>Math.abs(P.ts[c.i]-G.node.t)<1e-6):-1;
    if(G.node&&at>=cand.length-1){ this.clear(); UI.toast(STR.nodeCleared,'warn');
      UI.announce(STR.sayNodeCleared); return; }
    const pick=cand[at+1]||cand[0];
    this.place(pick.i);
    UI.toast(STR.f('nodePlaced',{type:pick.type,alt:fmtKm(pick.alt)}),'good');
    UI.announce(STR.f('sayNodePlaced',{where:pick.type==='Ap'?STR.sayApoapsis:STR.sayPeriapsis,alt:fmtKm(pick.alt)}));
  },
  refresh(){ G.predAt=-1e9; },
  frame(){ // orthonormal local frame at the node: prograde, radial-out
    const n=G.node, v=hyp(n.vx,n.vy)||1e-9;
    const px=n.vx/v, py=n.vy/v;
    let rx=-py, ry=px;
    if(rx*n.x+ry*n.y<0){ rx=-rx; ry=-ry; }
    return [px,py,rx,ry];
  },
  vec(){ const n=G.node, f=this.frame();
    return [n.dvP*f[0]+n.dvR*f[2], n.dvP*f[1]+n.dvR*f[3]]; },
  rem(){ const n=G.node; if(!n) return [0,0];
    const v=this.vec(); return [v[0]-n.burned[0], v[1]-n.burned[1]]; },
  adjust(dP,dR){ if(!G.node) return; G.node.dvP+=dP; G.node.dvR+=dR; this.refresh(); },
  anchor(P){ // re-attach the node to the freshly computed prediction (same time)
    const n=G.node; if(!n||!P||!P.ts||!P.ts.length) return;
    if(G.S&&n.t<=G.S.t) return;            // node time reached — freeze for execution
    let i=P.ts.length-1;
    if(n.t<P.ts[i]){ let lo=0,hi=i;
      while(hi-lo>1){ const m=(lo+hi)>>1; P.ts[m]<n.t?lo=m:hi=m; } i=lo; }
    n.x=P.pts[i*2]; n.y=P.pts[i*2+1]; n.vx=P.vs[i*2]; n.vy=P.vs[i*2+1];
  },
  checkDone(){ const n=G.node; if(!n) return;
    const v=this.vec(); if(hyp(v[0],v[1])<0.002) return;   // nothing meaningful planned
    const r=this.rem();
    if(hyp(r[0],r[1])<0.0005){
      UI.toast(STR.nodeDone,'good');
      AUD.blip(1040,0.18,'triangle',0.07);
      JRNL.unlock('kondratyuk');
      if(G.S) G.S.flags.nodeDone=true;
      this.clear();
    } },
  path(){ // post-burn trajectory + first Ap/Pe pair (impulsive burn at the node)
    const n=G.node,L=G.L; if(!n||!L) return null;
    const dv=this.vec();
    let s=[n.x,n.y,n.vx+dv[0],n.vy+dv[1]], t=n.t;
    const pts=[],ts=[],aps=[]; let prevR=null,prevDr=0,apsF=0,steps=0;
    const C=(L.predC||0.03), tEnd=n.t+L.predHorizon;
    const dom=dominant(L,G.S);
    while(t<tEnd&&steps<1500){
      const dt=clamp(adaptDt(L,s[0],s[1],t,C,s[2],s[3]),0.05,90000);
      s=rk4(L,s,t,dt,null); t+=dt; steps++;
      pts.push(s[0],s[1]); ts.push(t);
      const rC=hyp(s[0],s[1]);
      if(rC<L.central.R+(L.predFloor!==undefined?L.predFloor:40)&&L.central!==SUN_CENTRAL) break;
      if(rC>L.maxR*1.15) break;
      let rr; if(dom){ const [bx,by]=railPos(dom,t); rr=hyp(s[0]-bx,s[1]-by); } else rr=rC;
      if(prevR!==null){ const dr=rr-prevR;
        if(prevDr<0&&dr>=0&&apsF<2){ if(apsPush(aps,'Pe',s[0],s[1],rr-(dom?dom.R:L.central.R),t)) apsF++; }
        if(prevDr>0&&dr<=0&&apsF<2){ if(apsPush(aps,'Ap',s[0],s[1],rr-(dom?dom.R:L.central.R),t)) apsF++; }
        prevDr=dr;
      }
      prevR=rr;
    }
    return {pts,ts,aps};
  },
};

