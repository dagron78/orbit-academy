/* ============================== SHIPS ============================== */
/* Procedurally drawn per-mission spacecraft, keyed by LEVELS[].ship.
   Local frame: +x is the nose / thrust axis, origin near the centre of mass, y
   symmetric; axial length ~= `len` px. Sprites draw at fixed screen size at any
   zoom (existing behaviour). `engineX` is where drawShip anchors the flame.
   build() runs once per sprite, lazily on first draw, and returns Path2D sets —
   the ship redraws 60x/s, so nothing in here may run per frame. */
const SH={hull:'#e8f0fc',line:'#8fa8cc',grey:'#b8c6da',dark:'#7b8ca6',
  gold:'#c9a75e',foil:'#d9c28c',sol:'#3c5f8a',solLine:'rgba(95,208,255,0.45)',
  amber:'#ffb457',cyan:'#5fd0ff',shadow:'#93a5be'};

// symmetric hull from a nose->tail profile of [x, half-height] pairs
function shHull(prof){
  const p=new Path2D();
  p.moveTo(prof[0][0],-prof[0][1]);
  for(let i=1;i<prof.length;i++) p.lineTo(prof[i][0],-prof[i][1]);
  for(let i=prof.length-1;i>=0;i--) p.lineTo(prof[i][0],prof[i][1]);
  p.closePath(); return p;
}
function shBox(x0,x1,hy){ const p=new Path2D(); p.rect(x0,-hy,x1-x0,hy*2); return p; }
function shDisc(cx,cy,rx,ry){ const p=new Path2D(); p.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); return p; }
function shLines(segs){ const p=new Path2D();
  for(const s of segs){ p.moveTo(s[0],s[1]); p.lineTo(s[2],s[3]); } return p; }
// rocket nozzle: throat (xt,+/-ht) flaring to mouth (xm,+/-hm); xm may be either side
function shBell(xt,ht,xm,hm){
  const p=new Path2D(), cx=xt+(xm-xt)*0.55, cy=ht+(hm-ht)*0.82;
  p.moveTo(xt,-ht); p.quadraticCurveTo(cx,-cy,xm,-hm);
  p.lineTo(xm,hm); p.quadraticCurveTo(cx,cy,xt,ht); p.closePath(); return p;
}
// solar arrays: root {x,y} + direction a, extent len/hw, n cell divisions.
// Mirrored across the axis unless mirror:false.
function shPanels(specs){
  const body=new Path2D(), grid=new Path2D();
  for(const s of specs) for(const m of (s.mirror===false?[1]:[1,-1])){
    const a=s.a*m, c=Math.cos(a), si=Math.sin(a), px=-si*s.hw, py=c*s.hw;
    const bx=s.x, by=s.y*m, ax=bx+c*s.len, ay=by+si*s.len, n=s.n||3;
    body.moveTo(bx+px,by+py); body.lineTo(ax+px,ay+py);
    body.lineTo(ax-px,ay-py); body.lineTo(bx-px,by-py); body.closePath();
    for(let i=1;i<n;i++){ const f=i/n, gx=bx+c*s.len*f, gy=by+si*s.len*f;
      grid.moveTo(gx+px,gy+py); grid.lineTo(gx-px,gy-py); }
    grid.moveTo(bx,by); grid.lineTo(ax,ay);
  }
  return {body,grid};
}

const SHIPS={

// --- L1 Freedom 7: Mercury capsule, blunt end aft (retro-fire attitude) ------
'mercury':{ len:26, engineX:-13, build(){
  const hull=shHull([[13.4,0],[13,1.8],[7.6,1.8],[7,3.1],[3.4,3.6],[-8,7.4],[-8.6,7.4]]);
  const shield=shHull([[-8.6,7.4],[-9.6,7.0],[-10,6.2]]);
  const retro=shHull([[-9.8,4.6],[-12,4.2],[-13,3.0]]);
  const shingles=shLines([[3.4,1.2,-8,2.5],[3.4,-1.2,-8,-2.5],[3.4,2.4,-8,4.9],
    [3.4,-2.4,-8,-4.9],[7.6,1.8,7.6,-1.8],[3.4,3.6,3.4,-3.6]]);
  const straps=shLines([[-8.6,6.4,-10.2,4.2],[-8.6,-6.4,-10.2,-4.2],[-8.6,0,-10,0]]);
  return {paths:[
    {p:retro,fill:SH.dark,stroke:SH.line},
    {p:straps,stroke:SH.grey,w:0.9},
    {p:shield,fill:SH.shadow,stroke:SH.line},
    {p:hull,fill:SH.hull,stroke:SH.line},
    {p:shingles,stroke:SH.line,w:0.5},
  ]};
}},

// --- L2 Falcon 1: second stage + Kestrel ------------------------------------
'falcon1':{ len:30, engineX:-15, build(){
  const hull=shHull([[15.4,0],[14.2,1.5],[11.5,3.1],[-9,3.1],[-9.2,3.9],[-11,3.9],[-11,1.4]]);
  const bell=shBell(-11,1.4,-15,3.4);
  const band=shBox(-1.5,-3.5,3.1);
  const ring=shLines([[-9.6,3.9,-9.6,-3.9],[-10.4,3.9,-10.4,-3.9]]);
  const seams=shLines([[11.5,3.1,11.5,-3.1],[4,3.1,4,-3.1],[-6,3.1,-6,-3.1]]);
  const rcs=shBox(9,10.5,3.9);
  return {paths:[
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:hull,fill:SH.hull,stroke:SH.line},
    {p:rcs,fill:SH.grey,stroke:SH.line,w:0.7},
    {p:band,fill:SH.shadow},
    {p:seams,stroke:SH.line,w:0.5},
    {p:ring,stroke:SH.line,w:0.8},
  ]};
}},

// --- L3 ISS: Soyuz — orbital sphere / descent bell / service module ---------
'soyuz':{ len:32, engineX:-16.5, build(){
  const probe=shBox(13.4,16,0.7);
  const orbital=shDisc(9.4,0,4.3,4.3);
  const descent=shHull([[6,2.6],[4,3.5],[1.6,4.4],[0,4.7],[-0.2,4.7]]);
  const service=shHull([[0,3.5],[-11.8,3.5],[-13.8,2.4]]);
  const bell=shBell(-13.8,1.4,-16.5,2.4);
  const w=shPanels([{x:-6.4,y:3.5,a:Math.PI/2,len:7.8,hw:3.1,n:3}]);
  const ribs=shLines([[-2,3.5,-2,-3.5],[-9,3.5,-9,-3.5]]);
  const hatch=shLines([[11.6,2.2,11.6,-2.2]]);
  return {paths:[
    {p:w.body,fill:SH.sol,stroke:SH.line,w:0.8},
    {p:w.grid,stroke:SH.solLine,w:0.5},
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:service,fill:SH.hull,stroke:SH.line},
    {p:ribs,stroke:SH.line,w:0.5},
    {p:descent,fill:SH.grey,stroke:SH.line},
    {p:orbital,fill:SH.hull,stroke:SH.line},
    {p:hatch,stroke:SH.line,w:0.6},
    {p:probe,fill:SH.grey,stroke:SH.line,w:0.7},
  ]};
}},

// --- L4 Chandra: tapered optical bench + swept arrays -----------------------
'chandra':{ len:34, engineX:-17, build(){
  const hull=shHull([[17,4.4],[16.4,4.4],[11,4.2],[-4,3.3],[-4.6,4.2],[-13,4.2],[-13,1.6]]);
  const aperture=shBox(16.2,17,4.4);
  const bell=shBell(-13,1.6,-17,2.6);
  const w=shPanels([{x:-3,y:3.4,a:Math.PI/2+0.42,len:10,hw:2.6,n:3}]);
  const hoops=shLines([[11,4.2,11,-4.2],[3,3.8,3,-3.8],[-4,3.3,-4,-3.3]]);
  const rad=shBox(-6,-11.5,4.2);
  return {paths:[
    {p:w.body,fill:SH.sol,stroke:SH.line,w:0.8},
    {p:w.grid,stroke:SH.solLine,w:0.5},
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:hull,fill:SH.hull,stroke:SH.line},
    {p:rad,fill:SH.shadow},
    {p:hoops,stroke:SH.line,w:0.5},
    {p:aperture,fill:SH.dark,stroke:SH.line,w:0.8},
  ]};
}},

// --- L5 SES-8: boxy GEO comsat, big wings, forward dish ---------------------
'comsat':{ len:28, engineX:-14, build(){
  const bus=shBox(-7,7,5);
  const dish=new Path2D();
  dish.moveTo(12,-4.8); dish.quadraticCurveTo(6.6,0,12,4.8);
  dish.quadraticCurveTo(8.8,0,12,-4.8); dish.closePath();
  const feed=shLines([[8.2,0,12.6,0]]);
  const feedbox=shBox(12.4,13.6,1);
  const bell=shBell(-7,1.6,-14,3.6);
  const w=shPanels([{x:0.5,y:5,a:Math.PI/2,len:11,hw:3.6,n:4}]);
  const busLines=shLines([[2,5,2,-5],[-3,5,-3,-5],[7,2.4,-7,2.4],[7,-2.4,-7,-2.4]]);
  const thrusters=shLines([[-7,4,-9,4],[-7,-4,-9,-4]]);
  return {paths:[
    {p:w.body,fill:SH.sol,stroke:SH.line,w:0.8},
    {p:w.grid,stroke:SH.solLine,w:0.5},
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:thrusters,stroke:SH.grey,w:1.2},
    {p:bus,fill:SH.hull,stroke:SH.line},
    {p:busLines,stroke:SH.line,w:0.5},
    {p:feed,stroke:SH.grey,w:0.9},
    {p:feedbox,fill:SH.grey,stroke:SH.line,w:0.6},
    {p:dish,fill:SH.grey,stroke:SH.line,w:0.8},
  ]};
}},

// --- L6/L7 Demo-2 + Splashdown: Crew Dragon + trunk -------------------------
'crew-dragon':{ len:28, engineX:-12, build(){
  const caps=shHull([[16,0],[15.2,1.9],[12.4,3.5],[9,4.8],[6,5.6],[2.6,5.9],[2,5.9]]);
  const trunk=shBox(2,-12,5.4);
  const solar=shBox(-2,-11,5.4);
  const cells=shLines([[-4,5.4,-4,-5.4],[-6.5,5.4,-6.5,-5.4],[-9,5.4,-9,-5.4]]);
  const fins=new Path2D();
  for(const m of [1,-1]){
    fins.moveTo(-4.5,5.4*m); fins.lineTo(-12,5.4*m);
    fins.lineTo(-12,9.4*m); fins.lineTo(-7,6.4*m); fins.closePath();
  }
  const sep=shLines([[2,5.9,2,-5.9],[11,3.9,11,-3.9]]);
  const win=shLines([[9.6,3.2,7.4,4.4]]);
  return {paths:[
    {p:fins,fill:SH.grey,stroke:SH.line,w:0.8},
    {p:trunk,fill:SH.hull,stroke:SH.line},
    {p:solar,fill:SH.sol},
    {p:cells,stroke:SH.solLine,w:0.5},
    {p:caps,fill:SH.hull,stroke:SH.line},
    {p:sep,stroke:SH.line,w:0.7},
    {p:win,stroke:SH.cyan,w:1.2},
  ]};
}},

// --- L8 Artemis I: Orion + ESM, 4 arrays in an X ----------------------------
'orion':{ len:32, engineX:-15, build(){
  const caps=shHull([[17,0],[16.2,1.7],[13.6,3.2],[10,5],[7,6.3],[6,6.5]]);
  const esm=shBox(6,-8,5.2);
  const ring=shBox(6,4.6,5.6);
  const bell=shBell(-8,1.8,-15,4.4);
  const w=shPanels([
    {x:-0.5,y:5.2,a:Math.PI/2-0.62,len:9.6,hw:2.4,n:3},
    {x:-4.5,y:5.2,a:Math.PI/2+0.62,len:9.6,hw:2.4,n:3}]);
  const rad=shBox(0,-6.5,5.2);
  const esmLines=shLines([[2,5.2,2,-5.2],[-6.5,5.2,-6.5,-5.2]]);
  const win=shLines([[11.4,4,9,5.2]]);
  return {paths:[
    {p:w.body,fill:SH.sol,stroke:SH.line,w:0.8},
    {p:w.grid,stroke:SH.solLine,w:0.5},
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:esm,fill:SH.hull,stroke:SH.line},
    {p:rad,fill:SH.shadow},
    {p:esmLines,stroke:SH.line,w:0.5},
    {p:ring,fill:SH.gold,stroke:SH.line,w:0.8},
    {p:caps,fill:SH.hull,stroke:SH.line},
    {p:win,stroke:SH.cyan,w:1.2},
  ]};
}},

// --- L9 Apollo 8: CSM — cone, service cylinder, big SPS bell ----------------
'apollo-csm':{ len:34, engineX:-17, build(){
  const probe=shBox(15,17.4,0.9);
  const cm=shHull([[15,1.9],[13.4,2.4],[8.4,4.7],[8,4.8]]);
  const sm=shBox(8,-8,4.7);
  const bell=shBell(-8,1.9,-17,5.2);
  const rad=shBox(2,-5,4.7);
  const smLines=shLines([[5,4.7,5,-4.7],[-2,4.7,-2,-4.7],[-6,4.7,-6,-4.7]]);
  const rcs=new Path2D();
  rcs.rect(-0.8,4.7,2.2,1.5); rcs.rect(-0.8,-6.2,2.2,1.5);
  const hgaBoom=shLines([[-6.5,4.4,-9.4,8]]);
  const hga=new Path2D();
  for(const d of [[-8.6,8.4],[-11.4,8.4],[-8.6,10.8],[-11.4,10.8]])
    { hga.moveTo(d[0]+1.3,d[1]); hga.ellipse(d[0],d[1],1.3,1.3,0,0,Math.PI*2); }
  const win=shLines([[12.4,2.9,10.4,3.8]]);
  return {paths:[
    {p:bell,fill:SH.dark,stroke:SH.line},
    {p:hgaBoom,stroke:SH.grey,w:1},
    {p:hga,fill:SH.grey,stroke:SH.line,w:0.6},
    {p:sm,fill:SH.hull,stroke:SH.line},
    {p:rad,fill:SH.gold},
    {p:smLines,stroke:SH.line,w:0.5},
    {p:rcs,fill:SH.grey,stroke:SH.line,w:0.6},
    {p:cm,fill:SH.grey,stroke:SH.line},
    {p:win,stroke:SH.cyan,w:1.1},
    {p:probe,fill:SH.grey,stroke:SH.line,w:0.7},
  ]};
}},

// --- L10 Apollo 13: CSM + LM docked, LM descent engine aft (the DPS burns) --
'apollo-stack':{ len:36, engineX:-18.5, build(){
  const sps=shBell(12,1.6,18,4.2);
  const sm=shBox(12,2,4);
  const cm=shHull([[2,4],[-2.4,1.9],[-3.2,1.7]]);
  const tunnel=shBox(-3.2,-5,1.4);
  const asc=shHull([[-5,1.6],[-5.8,3.6],[-9.4,3.6],[-9.8,2.8]]);
  const desc=shHull([[-9.8,4.4],[-11,4.7],[-14.4,4.7],[-15.4,3.6]]);
  const dps=shBell(-15.4,1.2,-18.5,2.8);
  const legs=shLines([[-11,4.5,-16.6,8.4],[-11,-4.5,-16.6,-8.4],
    [-13.4,4.6,-14.6,6.9],[-13.4,-4.6,-14.6,-6.9]]);
  const pads=new Path2D();
  for(const m of [1,-1]){ pads.moveTo(-15.4,8.4*m); pads.ellipse(-16.6,8.4*m,1.3,1,0,0,Math.PI*2); }
  const smLines=shLines([[8,4,8,-4],[4.5,4,4.5,-4]]);
  const rad=shBox(9.5,4,4);
  return {paths:[
    {p:legs,stroke:SH.grey,w:1},
    {p:pads,fill:SH.grey,stroke:SH.line,w:0.6},
    {p:dps,fill:SH.dark,stroke:SH.line},
    {p:desc,fill:SH.gold,stroke:SH.line},
    {p:asc,fill:SH.hull,stroke:SH.line},
    {p:tunnel,fill:SH.grey,stroke:SH.line,w:0.7},
    {p:cm,fill:SH.grey,stroke:SH.line},
    {p:sm,fill:SH.hull,stroke:SH.line},
    {p:rad,fill:SH.foil},
    {p:smLines,stroke:SH.line,w:0.5},
    {p:sps,fill:SH.dark,stroke:SH.line},
  ]};
}},

// --- L11 Slingshot: Voyager — HGA dish, bus, RTG and science booms ----------
// Axially compact and span-dominated: the 3.7 m dish and the booms carry the
// silhouette, so `len` here is the axial extent, not the widest dimension.
'voyager':{ len:26, engineX:-12, build(){
  const dish=shDisc(7,0,3.4,11);
  const dishIn=shDisc(7.6,0,1.6,6);
  const feed=shLines([[8,6.4,13.6,0],[8,-6.4,13.6,0],[8,0,13.6,0]]);
  const horn=shBox(12.8,14,1.1);
  const bus=shHull([[3.6,2.5],[2.4,4.6],[-2.4,4.6],[-3.6,2.5]]);
  const aft=shHull([[-3.6,2.5],[-8,2.2],[-9.4,1.6]]);
  const nozzle=shBell(-9.4,1,-12,1.9);
  // RTGs on one boom, science scan platform + magnetometer whip on the other
  const rtgBoom=shLines([[-1,4.2,-4.4,15.4]]);
  const rtgs=new Path2D();
  for(const c of [[-2.6,10],[-3.4,12.6],[-4.2,15.2]]){
    rtgs.moveTo(c[0]+2,c[1]); rtgs.ellipse(c[0],c[1],2,1.4,-1.25,0,Math.PI*2); }
  const sciBoom=shLines([[-0.6,-4.2,-3,-12.4]]);
  const platform=new Path2D();
  platform.rect(-4.6,-15.4,3.4,3.2);
  const mag=shLines([[-3,-12.4,-4.6,-18.4]]);
  const busLines=shLines([[3.6,0,-3.6,0],[0,4.6,0,-4.6]]);
  return {paths:[
    {p:rtgBoom,stroke:SH.grey,w:1.1},
    {p:rtgs,fill:SH.dark,stroke:SH.line,w:0.6},
    {p:sciBoom,stroke:SH.grey,w:1.1},
    {p:mag,stroke:SH.grey,w:0.7},
    {p:platform,fill:SH.grey,stroke:SH.line,w:0.7},
    {p:nozzle,fill:SH.dark,stroke:SH.line},
    {p:aft,fill:SH.grey,stroke:SH.line},
    {p:bus,fill:SH.hull,stroke:SH.line},
    {p:busLines,stroke:SH.line,w:0.5},
    {p:feed,stroke:SH.grey,w:0.8},
    {p:horn,fill:SH.grey,stroke:SH.line,w:0.6},
    {p:dish,fill:SH.hull,stroke:SH.line},
    {p:dishIn,stroke:SH.line,w:0.5},
  ]};
}},

// --- L12 Perseverance: cruise stage disc + aeroshell, heat shield forward ---
'cruise-stage':{ len:26, engineX:-17, build(){
  const disc=shDisc(-12,0,3.4,11);
  const hub=shDisc(-12,0,1.6,4.2);
  const spokes=shLines([[-12,4.2,-12,11],[-12,-4.2,-12,-11],
    [-14.4,3.2,-14.4,9],[-9.6,3.2,-9.6,9],[-14.4,-3.2,-14.4,-9],[-9.6,-3.2,-9.6,-9]]);
  const nubs=shLines([[-12,11,-12,13],[-12,-11,-12,-13]]);
  const struts=shLines([[-9.4,3,-6.6,3.4],[-9.4,-3,-6.6,-3.4],[-9.2,0,-7,0]]);
  const back=shHull([[4,10.6],[-5.4,4.2],[-7,3.4]]);
  const shield=new Path2D();
  shield.moveTo(4,-10.6); shield.quadraticCurveTo(8,-6.4,9,0);
  shield.quadraticCurveTo(8,6.4,4,10.6); shield.closePath();
  const shoulder=shLines([[4,10.6,4,-10.6]]);
  const backLines=shLines([[0,7.8,0,-7.8],[-3.4,5.4,-3.4,-5.4]]);
  return {paths:[
    {p:disc,fill:SH.sol,stroke:SH.line},
    {p:spokes,stroke:SH.solLine,w:0.6},
    {p:hub,fill:SH.hull,stroke:SH.line,w:0.7},
    {p:nubs,stroke:SH.grey,w:1.2},
    {p:struts,stroke:SH.grey,w:1},
    {p:back,fill:SH.hull,stroke:SH.line},
    {p:backLines,stroke:SH.line,w:0.5},
    {p:shield,fill:SH.dark,stroke:SH.line},
    {p:shoulder,stroke:SH.amber,w:0.8},
  ]};
}},

};

// Path2D sets are built once per sprite, on first draw.
function shipSprite(L){
  if(typeof Path2D==='undefined') return null;   // stubbed-DOM tests: triangle fallback
  const sp=L&&L.ship?SHIPS[L.ship]:null;
  if(sp&&!sp._paths) sp._paths=sp.build().paths;
  return sp;
}

