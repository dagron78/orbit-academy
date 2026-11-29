/* ============================== GLOBES ==============================
   Rebuild phase 4: the worlds on the GPU. SURF painted each body once into a 768 px texture
   and stretched it, so close in (the cannon's Earth is ~3,500 px across) every world went soft.
   Here every pixel of every disc is computed when it is drawn, so detail keeps coming as you
   zoom: noise octaves are added with the disc's size, down to a few km.

   Earth is the real one. The sim looks down on the orbital plane, so it only ever sees Earth
   from above the north pole (the UN emblem's view), and EARTH_MASK carries exactly that
   hemisphere's coastlines from Natural Earth. The shader blurs nothing itself: the mask arrives
   pre-blurred twice, a narrow blur that noise roughens into coastlines at any zoom and a wide one
   that says how far inland a point is (deserts sit inland in the subtropics, cities near coasts).

   One offscreen WebGL canvas is shared by every body. Each body is drawn into a scissored
   rect, then copied into the 2-D canvas at its place in the draw order, so orbits, labels and
   ships still paint over it exactly as before. No WebGL (or a lost context, or the headless
   harnesses): paint() says false and SURF's 2-D worlds draw instead. */
const GLOBE=(()=>{
  let gl=null, cv=null, state=0, buf=null, maskTex=null, Q=1, lastAt=0, slow=0;
  const progs={}, spins={};
  // atmosphere thickness as a fraction of the radius (Earth's air: ~1% to the glow's knee)
  const AW={earth:0.016, mars:0.010, neptune:0.022, moon:0, sun:0};
  const PERIOD={earth:86164, moon:2360592, mars:88643, neptune:57996, sun:2192832};
  const KEYS={earth:1, moon:1, mars:1, neptune:1, sun:1};

  const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const HEAD=`precision highp float;
uniform vec2 uC; uniform float uR, uRot, uOct, uT, uAW; uniform vec3 uSun;
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float hc(vec3 c){ return h3(mod(c,289.)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hc(i),hc(i+vec3(1,0,0)),f.x),mix(hc(i+vec3(0,1,0)),hc(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hc(i+vec3(0,0,1)),hc(i+vec3(1,0,1)),f.x),mix(hc(i+vec3(0,1,1)),hc(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p,float o){ float a=.5,s=0.,n=0.;
  for(int i=0;i<12;i++){ if(float(i)>=o) break; s+=a*n3(p); n+=a; a*=.5; p=p*2.03+vec3(1.7,9.2,3.1); }
  return s/n; }
vec3 tone(vec3 c){ return vec3(1.)-exp(-c*1.35); }
/* the disc: d in radii, n the view-space normal (z toward the viewer = the north pole),
   q the same point in the body's own frame, turned by its spin */
vec2 D(){ return (gl_FragCoord.xy-uC)/uR; }
vec3 body(vec3 n){ float c=cos(uRot), s=sin(uRot); return vec3(c*n.x+s*n.y,-s*n.x+c*n.y,n.z); }
vec4 halo(vec2 d,float r,vec3 lo,vec3 hi,float k){
  float h=(r-1.)/max(uAW,1e-4); if(h>6.) return vec4(0.);
  float lit=smoothstep(-.5,.35,dot(d/r,normalize(uSun.xy+1e-6)));
  float a=exp(-h*1.25)*(.12+.88*lit)*k; vec3 c=mix(lo,hi,exp(-h*.8));
  return vec4(c*a,a); }
`;
  const FS={
earth:`uniform sampler2D uMask;
void main(){ vec2 d=D(); float r=length(d); vec3 sun=normalize(uSun);
  vec4 atm=halo(d,max(r,1.),vec3(.18,.42,1.),vec3(.55,.80,1.),1.);
  if(r>1.){ gl_FragColor=atm; return; }
  vec3 n=vec3(d,sqrt(max(0.,1.-r*r))), q=body(n);
  float lat=asin(clamp(q.z,-1.,1.)), lon=atan(q.y,q.x), lt=degrees(lat);
  vec4 M=texture2D(uMask,vec2(lon/6.2831853+.5,1.-lat/1.5707963));
  float m=M.r, inl=M.a, px=1./uR;
  float e=m+(fbm(q*34.,uOct)-.5)*.36+(fbm(q*240.,max(uOct-3.,1.))-.5)*.18+(fbm(q*1100.,max(uOct-5.,1.))-.5)*.10;   // coasts roughen below the mask's 10 km
  float w=clamp(px*40.,.012,.09), land=smoothstep(.5-w,.5+w,e);
  // the sea: deep blue to a lit shelf
  float shelf=smoothstep(.12,.5,e);
  vec3 sea=mix(vec3(.008,.035,.11),vec3(.02,.17,.27),shelf*shelf);
  // the land: latitude makes the climate, distance from the sea makes it dry
  float lj=lt+(fbm(q*8.,4.)-.5)*9., mo=fbm(q*5.+3.,5.);
  vec3 L=vec3(.07,.17,.05);
  L=mix(L,vec3(.36,.33,.17),smoothstep(10.,18.,lj));
  float dry=smoothstep(.30,.72,inl)*smoothstep(13.,20.,lj)*(1.-smoothstep(33.,44.,lj));
  float lond=degrees(lon);   // the monsoon (India to south China) and the American east are wet, whatever the latitude says
  float wet=max(smoothstep(68.,76.,lond)*(1.-smoothstep(118.,126.,lond))*(1.-smoothstep(28.,34.,lj)),
                smoothstep(-102.,-95.,lond)*(1.-smoothstep(-72.,-64.,lond)));
  dry*=1.-.8*wet;
  L=mix(L,vec3(.70,.53,.31),clamp(dry*1.35+(mo-.5)*.7,0.,1.));
  L=mix(L,vec3(.17,.24,.10),smoothstep(37.,45.,lj)*(1.-dry));
  L=mix(L,vec3(.07,.14,.08),smoothstep(50.,57.,lj));
  L=mix(L,vec3(.33,.31,.25),smoothstep(64.,70.,lj));
  float rg=1.-abs(2.*fbm(q*13.+7.,5.)-1.); rg=rg*rg*rg*rg*smoothstep(.35,.8,inl);
  L=mix(L,vec3(.42,.38,.33),rg*.55);
  L*=.78+.44*fbm(q*110.,max(uOct-2.,2.));
  float grn=step(-74.,lond)*step(lond,-11.)*smoothstep(59.,62.,lt);           // Greenland's ice sheet
  float ice=max(smoothstep(77.,81.,lj+inl*6.),grn*smoothstep(.3,.55,inl+.15));
  float si=smoothstep(80.,86.,lj+(fbm(q*20.,6.)-.5)*9.);                      // the Arctic pack
  L*=.86+.28*fbm(q*900.,max(uOct-5.,1.));                                       // close in: fields, valleys
  vec3 alb=mix(sea,L,land);
  alb=mix(alb,vec3(.88,.92,.97),max(si*(1.-land),ice*land));
  // weather: a warped field, wetter near the equator and along the storm tracks, clear at 25 deg
  float wv=fbm(q*2.6+vec3(uT*.013,0.,uT*.007),4.);
  float cl=fbm(q*5.2+vec3(wv*2.4,wv*1.4,uT*.004),uOct);
  float la=abs(lt);
  float belt=.11*exp(-pow((la-6.)/8.,2.))+.09*exp(-pow((la-56.)/11.,2.))-.07*exp(-pow((la-26.)/8.,2.));
  float cov=smoothstep(.57,.76,cl+belt);
  cov*=smoothstep(.18,.70,fbm(q*48.+vec3(uT*.02),max(uOct-2.,2.))+cov*.35);    // cumulus texture, not fog
  cov*=.80*(1.-.45*smoothstep(2500.,9000.,uR));
  // light
  float ndl=dot(n,sun), dif=max(ndl,0.), day=smoothstep(-.10,.16,ndl);
  vec3 sc=mix(vec3(1.,.50,.26),vec3(1.),smoothstep(.0,.32,ndl));
  vec3 col=alb*(.02+1.25*pow(dif,.85))*sc;
  vec3 hv=normalize(sun+vec3(0.,0.,1.));
  col+=vec3(1.,.92,.78)*pow(max(dot(n,hv),0.),60.)*.85*(1.-land)*(1.-cov)*day;
  col=mix(col,vec3(.95)*(.03+1.15*pow(dif,.75))*sc,cov*.93);
  // the night side: cities, near the coasts, on the inhabited latitudes
  float night=1.-smoothstep(-.20,.04,ndl);
  float pop=smoothstep(.42,.6,m)*(1.-.75*smoothstep(.5,.95,inl))*smoothstep(6.,22.,lt)*(1.-smoothstep(56.,66.,lt))*(1.-dry*.9)*(1.-ice);
  float cn=fbm(q*190.,max(uOct-1.,3.)), cl2=fbm(q*22.+5.,4.);                 // towns, gathered into regions
  float ci=smoothstep(.56,.78,cn)*smoothstep(.45,.7,cl2+pop*.3)*3.2*pop*land;
  col+=vec3(1.,.70,.36)*ci*night*(1.-cov*.85);
  // air seen edge-on: the blue limb, brightest toward the sun
  float fr=pow(1.-n.z,2.2);
  col=mix(col,vec3(.26,.50,1.)*(.10+.95*day),fr*.55);
  col=tone(col);
  float edge=clamp((1.-r)*uR,0.,1.);
  gl_FragColor=vec4(col,1.)*edge+atm*(1.-edge); }`,
moon:`float crater(vec3 p){ vec3 i=floor(p), f=fract(p); float b=9., rad=.3;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z), c=i+g;
    vec3 o=vec3(hc(c),hc(c+11.),hc(c+23.)); float dd=length(g+o-f);
    if(dd<b){ b=dd; rad=.12+.28*hc(c+37.); } }
  float k=b/rad; if(k>1.5) return 0.;
  return (k<1.?-(1.-k*k)*.55:0.)+exp(-pow((k-1.)/.13,2.))*.5; }
void main(){ vec2 d=D(); float r=length(d); if(r>1.) discard;
  vec3 n=vec3(d,sqrt(max(0.,1.-r*r))), q=body(n), sun=normalize(uSun);
  float a=.50+.24*fbm(q*4.+2.,uOct);
  a*=1.-.42*smoothstep(.50,.62,fbm(q*1.4+3.,5.));
  a+=.10*crater(q*5.)+.07*crater(q*16.)+(uOct>6.?.05*crater(q*52.):0.)+(uOct>8.?.04*crater(q*170.):0.);
  float dif=max(dot(n,sun),0.);
  vec3 col=vec3(a,a*.985,a*.96)*(.012+1.25*pow(dif,.9));
  float edge=clamp((1.-r)*uR,0.,1.);
  gl_FragColor=vec4(tone(col),1.)*edge; }`,
mars:`void main(){ vec2 d=D(); float r=length(d);
  vec4 atm=halo(d,max(r,1.),vec3(.70,.38,.25),vec3(.95,.70,.55),.55);
  if(r>1.){ gl_FragColor=atm; return; }
  vec3 n=vec3(d,sqrt(max(0.,1.-r*r))), q=body(n), sun=normalize(uSun);
  float lt=degrees(asin(clamp(q.z,-1.,1.)));
  float e=fbm(q*2.4+5.,uOct), k=fbm(q*1.6+2.,5.);
  vec3 c=mix(vec3(.50,.20,.10),vec3(.80,.45,.27),e);
  c*=1.-.35*smoothstep(.52,.66,k);
  float rg=1.-abs(2.*fbm(q*9.+4.,5.)-1.); c*=.85+.3*rg*rg;
  c=mix(c,vec3(.97,.95,.92),smoothstep(81.,82.5,lt+(fbm(q*9.,5.)-.5)*7.+(fbm(q*40.,4.)-.5)*2.));   // the north cap, a crisp edge
  float dif=max(dot(n,sun),0.);
  vec3 col=c*(.015+1.25*pow(dif,.85));
  col=mix(col,vec3(.85,.55,.42)*(.1+.9*smoothstep(-.1,.2,dot(n,sun))),pow(1.-n.z,3.)*.35);
  float edge=clamp((1.-r)*uR,0.,1.);
  gl_FragColor=vec4(tone(col),1.)*edge+atm*(1.-edge); }`,
neptune:`void main(){ vec2 d=D(); float r=length(d);
  vec4 atm=halo(d,max(r,1.),vec3(.25,.45,1.),vec3(.6,.8,1.),.9);
  if(r>1.){ gl_FragColor=atm; return; }
  vec3 n=vec3(d,sqrt(max(0.,1.-r*r))), q=body(n), sun=normalize(uSun);
  float lt=degrees(asin(clamp(q.z,-1.,1.))), w=fbm(q*3.,5.);
  float band=.5+.5*sin(lt*.21+w*3.2);
  vec3 c=mix(vec3(.10,.25,.62),vec3(.30,.55,.90),band);
  float dif=max(dot(n,sun),0.);
  vec3 col=c*(.02+1.2*pow(dif,.8))+vec3(.3,.5,1.)*pow(1.-n.z,2.5)*.3*smoothstep(-.1,.2,dot(n,sun));
  float edge=clamp((1.-r)*uR,0.,1.);
  gl_FragColor=vec4(tone(col),1.)*edge+atm*(1.-edge); }`,
sun:`void main(){ vec2 d=D(); float r=length(d); if(r>1.) discard;
  vec3 n=vec3(d,sqrt(max(0.,1.-r*r))), q=body(n);
  float g=fbm(q*38.+vec3(0.,0.,uT*.002),uOct);
  float I=.42+.58*pow(n.z,.5);
  vec3 col=vec3(1.,.80+.15*I,.50+.35*I*I)*I*(.86+.28*g)*1.6;
  float edge=clamp((1.-r)*uR,0.,1.);
  gl_FragColor=vec4(tone(col),1.)*edge; }`};

  function init(){
    state=-1;
    if(typeof document==='undefined'||!document.createElement) return;
    cv=document.createElement('canvas'); if(!cv||!cv.getContext||!ctx.drawImage) return;
    try{ gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true}); }catch(e){ gl=null; }
    if(!gl||!gl.createShader) return;
    if(cv.addEventListener) cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); state=-1; });
    buf=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    state=1; }
  function program(k){
    if(k in progs) return progs[k];
    const sh=(t,src)=>{ const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){ console.warn('GLOBE '+k+': '+gl.getShaderInfoLog(s)); return null; } return s; };
    const v=sh(gl.VERTEX_SHADER,VS), f=sh(gl.FRAGMENT_SHADER,HEAD+FS[k]);
    if(!v||!f) return progs[k]=null;
    const pr=gl.createProgram(); gl.attachShader(pr,v); gl.attachShader(pr,f);
    gl.bindAttribLocation(pr,0,'p'); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) return progs[k]=null;
    const u={}; for(const n of ['uC','uR','uRot','uOct','uT','uAW','uSun','uMask']) u[n]=gl.getUniformLocation(pr,n);
    return progs[k]={pr,u}; }

  /* EARTH_MASK -> a two-channel texture: L = coast (narrow blur), A = inland (wide blur) */
  function decode(){
    const {w,h,rle}=EARTH_MASK, raw=atob(rle), bit=new Uint8Array(w*h);
    let i=0;
    // every row ends on a water run, even an empty one, so a row is done only after water
    for(let y=0;y<h;y++){ let x=0, on=0;
      for(;;){ let n=0, s=0, b; do{ b=raw.charCodeAt(i++); n|=(b&127)<<s; s+=7; }while(b&128);
        if(on) bit.fill(255,y*w+x,y*w+x+n); x+=n; on^=1; if(x>=w&&on) break; } }
    return bit; }
  function mask(){
    if(maskTex) return maskTex;
    const {w,h}=EARTH_MASK, bit=decode();
    // separable box blur: rows wrap (longitude), columns clamp (the pole, the equator)
    const box=(src,r,pass)=>{ let a=src, t=new Uint8Array(w*h);
      for(let p=0;p<pass;p++){
        for(let y=0;y<h;y++){ const o=y*w; let s=0;
          for(let x=-r;x<=r;x++) s+=a[o+((x+w)%w)];
          for(let x=0;x<w;x++){ t[o+x]=s/(2*r+1); s+=a[o+((x+r+1)%w)]-a[o+((x-r+w)%w)]; } }
        const u=new Uint8Array(w*h);
        for(let x=0;x<w;x++){ let s=0;
          for(let y=-r;y<=r;y++) s+=t[Math.min(h-1,Math.max(0,y))*w+x];
          for(let y=0;y<h;y++){ u[y*w+x]=s/(2*r+1);
            s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]; } }
        a=u; }
      return a; };
    const near=box(bit,3,3), wide=box(bit,22,3), px=new Uint8Array(w*h*2);
    for(let j=0;j<w*h;j++){ px[2*j]=near[j]; px[2*j+1]=wide[j]; }
    maskTex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,maskTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,w,h,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,px);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return maskTex; }

  /* Each world turns at its real rate in SIM time, so warp spins it, but never faster than a
     visible step per frame: at a million-fold warp a strobing globe is noise, not information. */
  function spin(k){ const t=G.S?G.S.t:0, s=spins[k]||(spins[k]={a:1.9,t});
    const da=2*Math.PI*(t-s.t)/PERIOD[k]; s.t=t;
    s.a+=Math.max(-0.02,Math.min(0.02,da)); return s.a; }

  /* A new flight starts with its real launch site under the ship: the Cape for NASA, Baikonur
     for Sputnik, Omelek for Falcon 1, the Gulf for the splashdown, and Newton's own meridian for
     his cannon. The view is from above the pole, so a site sits on the ship's bearing. */
  const SITE={'-4':-0.6, 2:167.7, 7:-87.4, 18:63.3};
  function aim(L,S){ if(!L||!S||L.central!==EARTH_CENTRAL) return;
    const lon=L.site!==undefined?L.site:(SITE[L.n]!==undefined?SITE[L.n]:-80.6);
    spins.earth={a:Math.atan2(S.y,S.x)-lon*Math.PI/180, t:S.t}; }

  /* Render scale: if the globes are what is costing frames, draw them at a lower resolution
     (the 2-D canvas upscales the copy) rather than drop the frame rate. */
  function budget(now){ const dt=lastAt?now-lastAt:16; lastAt=now;
    slow=slow*0.95+(dt>26?1:0)*0.05;
    if(slow>0.6&&Q>0.5){ Q=Math.max(0.5,Q*0.8); slow=0; } }

  function paint(k,sx,sy,pr){
    if(!KEYS[k]) return false;
    if(state===0) init();
    if(state<0) return false;
    const p=program(k); if(!p) return false;
    const now=performance.now(); budget(now);
    const D=DPR*Q, ext=pr*(1+(AW[k]||0)*6)+2;
    const x0=Math.max(0,sx-ext), y0=Math.max(0,sy-ext), x1=Math.min(W,sx+ext), y1=Math.min(H,sy+ext);
    if(x1<=x0||y1<=y0) return true;                               // off screen: nothing to draw
    const cw=Math.ceil(W*D), ch=Math.ceil(H*D);
    if(cv.width!==cw||cv.height!==ch){ cv.width=cw; cv.height=ch; }
    const X0=Math.floor(x0*D), Y0=Math.floor(y0*D), X1=Math.min(cw,Math.ceil(x1*D)), Y1=Math.min(ch,Math.ceil(y1*D));
    gl.viewport(0,0,cw,ch); gl.enable(gl.SCISSOR_TEST); gl.scissor(X0,ch-Y1,X1-X0,Y1-Y0);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p.pr); const u=p.u;
    if(k==='earth'){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,mask()); gl.uniform1i(u.uMask,0); }
    const [lx,ly]=SURF.light(sx,sy);
    gl.uniform2f(u.uC,sx*D,ch-sy*D); gl.uniform1f(u.uR,pr*D);
    gl.uniform1f(u.uRot,spin(k)); gl.uniform1f(u.uAW,Math.max(AW[k]||0,2.5/(pr*D)*(AW[k]?1:0)));
    gl.uniform1f(u.uOct,Math.max(4,Math.min(12,Math.log2(pr*D)-2.5)));
    gl.uniform1f(u.uT,(now/1000)%10000); gl.uniform3f(u.uSun,lx,-ly,0.28);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf); gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(cv,X0,Y0,X1-X0,Y1-Y0,X0/D,Y0/D,(X1-X0)/D,(Y1-Y0)/D);
    return true; }

  return {paint, decode, aim, KEYS, ok:()=>state>0, get scale(){ return Q; }};
})();
