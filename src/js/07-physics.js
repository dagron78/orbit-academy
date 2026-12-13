/* ============================== PHYSICS ============================== */
// rails body: {key,name,mu,R,orbitR,omega,theta0,soi,crash,draw,target}
function railPos(b,t){ const th=b.theta0+b.omega*t; return [b.orbitR*Math.cos(th), b.orbitR*Math.sin(th)]; }
function railVel(b,t){ const th=b.theta0+b.omega*t, s=b.orbitR*b.omega; return [-s*Math.sin(th), s*Math.cos(th)]; }

/* THE ATMOSPHERE (Payoff P6). One drag model: exponential density ρ(h)=ρ₀·e^(−h/H),
   per-body constants on the central body's `atm` {rho0 kg/m³, H km, top km}, per-craft
   ballistic coefficient β = m/(C_d·A) on the level's `drag.bc` (kg/m²). The magnitude is
   the textbook a = ρv²/(2β); in this file's km/s units that is 500·ρ·v²/β, opposing the
   velocity. OFF unless the level carries `drag` — every existing mission integrates
   BIT-FOR-BIT as before, pinned by test-atmo.js §1. It lives inside accelAt so every
   consumer — step(), predict(), flyRecording, the maneuver-node planner, the scripted
   pilots — flies the same air; rk4 hands each stage its own stage velocity. The
   atmosphere is static (no rotation credit — the model limit is stated in the levels
   that use it). Below h=0 the density holds at ρ₀ rather than growing without bound:
   the pad and a splashdown both sit AT the surface, not under an exponential blowup. */
function dragAccel(L,x,y,vx,vy){
  const atm=L.central.atm;
  const h=hyp(x,y)-L.central.R;
  if(h>atm.top) return null;
  const v=hyp(vx,vy); if(!(v>1e-9)) return null;
  const k=500*atm.rho0*Math.exp(-Math.max(h,0)/atm.H)*v/L.drag.bc;
  return [-k*vx,-k*vy];
}
function accelAt(L,x,y,t,thrust,vx,vy){ // thrust: [ax,ay] or null; vx/vy: stage velocity (drag levels)
  const r3=Math.pow(x*x+y*y,1.5);
  let ax=-L.mu*x/r3, ay=-L.mu*y/r3;
  for(const b of L.rails){ if(!b.mu) continue;
    const [bx,by]=railPos(b,t);
    const dx=bx-x, dy=by-y;
    const d3=Math.pow(dx*dx+dy*dy,1.5), b3=Math.pow(bx*bx+by*by,1.5);
    ax+=b.mu*(dx/d3-bx/b3); ay+=b.mu*(dy/d3-by/b3);
  }
  if(thrust){ ax+=thrust[0]; ay+=thrust[1]; }
  if(L.drag&&vx!==undefined){ const d=dragAccel(L,x,y,vx,vy); if(d){ ax+=d[0]; ay+=d[1]; } }
  return [ax,ay];
}
function adaptDt(L,x,y,t,C,vx,vy){
  C=C||0.015;
  let m=Math.sqrt(Math.pow(hyp(x,y),3)/L.mu);
  for(const b of L.rails){ if(!b.mu) continue;
    const [bx,by]=railPos(b,t);
    const d=Math.max(hyp(bx-x,by-y),1);
    m=Math.min(m,Math.sqrt(d*d*d/b.mu));
  }
  /* Drag in dense air is stiff on gravity's clock: this term keeps a substep from
     crossing more than ~a third of a scale height, so the exponential is resolved.
     Guarded by L.drag — the no-drag path is untouched (test-atmo.js §1). Callers that
     do not pass a velocity get the escape-speed worst case, never a longer step. */
  if(L.drag){
    const h=hyp(x,y)-L.central.R;
    if(h<L.central.atm.top+L.central.atm.H){
      const v=vx!==undefined?Math.max(hyp(vx,vy),0.02):Math.sqrt(2*L.mu/hyp(x,y));
      m=Math.min(m,0.35*L.central.atm.H/v/C);
    }
  }
  return clamp(C*m,0.05,60000);
}
function rk4(L,s,t,dt,thrust){
  const [x,y,vx,vy]=s;
  const a1=accelAt(L,x,y,t,thrust,vx,vy);
  const v2x=vx+a1[0]*dt/2, v2y=vy+a1[1]*dt/2;
  const a2=accelAt(L,x+vx*dt/2,y+vy*dt/2,t+dt/2,thrust,v2x,v2y);
  const v3x=vx+a2[0]*dt/2, v3y=vy+a2[1]*dt/2;
  const a3=accelAt(L,x+v2x*dt/2,y+v2y*dt/2,t+dt/2,thrust,v3x,v3y);
  const v4x=vx+a3[0]*dt, v4y=vy+a3[1]*dt;
  const a4=accelAt(L,x+v3x*dt,y+v3y*dt,t+dt,thrust,v4x,v4y);
  return [ x+dt/6*(vx+2*v2x+2*v3x+v4x), y+dt/6*(vy+2*v2y+2*v3y+v4y),
           vx+dt/6*(a1[0]+2*a2[0]+2*a3[0]+a4[0]), vy+dt/6*(a1[1]+2*a2[1]+2*a3[1]+a4[1]) ];
}
// osculating elements of rel-state around mu
function elements(mu,rx,ry,vx,vy){
  const r=hyp(rx,ry), v2=vx*vx+vy*vy;
  const eps=v2/2-mu/r, h=rx*vy-ry*vx;
  const p=h*h/mu;
  const e=Math.sqrt(Math.max(0,1+2*eps*h*h/(mu*mu)));
  const rp=p/(1+e);
  let a=null,ra=null,T=null;
  if(eps<0){ a=-mu/(2*eps); ra=a*(1+e); T=2*Math.PI*Math.sqrt(a*a*a/mu); }
  return {eps,e,rp,ra,a,T,r,v:Math.sqrt(v2)};
}
// dominant gravity body for display: innermost SOI containing ship, else central
function dominant(L,S){
  let best=null;
  for(const b of L.rails){ if(b.hidden||!b.soi) continue;   // a hidden body never re-points the telemetry panel
    const [bx,by]=railPos(b,S.t);
    if(hyp(bx-S.x,by-S.y)<b.soi && (!best||b.soi<best.soi)) best=b;
  }
  return best; // null => central
}
/* Which body the ship's paths are drawn relative to (null = the central). `frame:'moon'`
   alone = always (M09 lives inside the Moon's SOI by construction). With `frameAuto` it is
   the Moon only while the ship is ORBITING it — inside its SOI and bound — because a flyby
   drawn Moon-relative throws the Earth leg hundreds of thousands of km off (sandbox, L15). */
function frameOf(L,S){
  if(!L||!L.frame) return null;
  const b=L.rails.find(r=>r.key===L.frame); if(!b||!L.frameAuto) return b||null;
  const r=relTo(L,S,b); if(hyp(r.rx,r.ry)>b.soi) return null;
  return elements(b.mu,r.rx,r.ry,r.vx,r.vy).eps<0?b:null;
}
function relTo(L,S,b){ // rel state to rails body b (or central if null)
  if(!b) return {mu:L.mu,rx:S.x,ry:S.y,vx:S.vx,vy:S.vy};
  const [bx,by]=railPos(b,S.t), [bvx,bvy]=railVel(b,S.t);
  return {mu:b.mu||1e-9,rx:S.x-bx,ry:S.y-by,vx:S.vx-bvx,vy:S.vy-bvy};
}

