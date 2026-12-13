/* ============================== EVENT HORIZON LAB ==============================
   A standalone black-hole teaching mode. Gravity is the Paczyński–Wiita potential
   Φ = −μ/(r−r_s): the standard pedagogical stand-in for the Schwarzschild metric.
   It reproduces the real signatures Newtonian gravity cannot — an innermost stable
   circular orbit at exactly 3 r_s, plunge inside it, and orbit precession — while
   staying an honest integrated dynamical system (own RK4, nothing scripted).
   The hole is Sagittarius A*: μ = 4.15e6 solar, r_s ≈ 12.3 million km.
   Clock rates use the exact static Schwarzschild factor √(1−r_s/r) as a display.
   NOT full GR (no light bending, no frame dragging) — the sim-note says so. */
const HOLE={
  C:299792.458,
  MU:4.15e6*1.32712440018e11,
  RS:0, ACC:1500,                     // "physicist's impossible probe": 1500 km/s² — engineering is not the lesson
  SPEEDS:[1,10,60,300,1500,8000],
  cv:null,g:null,W:0,H:0,DPR:1,
  S:null,trail:[],dvUsed:0,thrust:0,speedIdx:2,lesson:0,
  running:false,fell:false,escaped:false,msgAt:0,view:0,userZoom:1,
  pred:null,predAt:-1e9,stars:null,streaks:null,hudAt:0,

  /* ---------- physics ---------- */
  acc(x,y,tv){ const r=Math.max(hyp(x,y),this.RS*1.0001);
    const f=-this.MU/((r-this.RS)*(r-this.RS));
    return [f*x/r+(tv?tv[0]:0), f*y/r+(tv?tv[1]:0)]; },
  rk4h(s,dt,tv){
    const d=(v)=>{ const a=this.acc(v[0],v[1],tv); return [v[2],v[3],a[0],a[1]]; };
    const k1=d(s), s2=s.map((v,i)=>v+k1[i]*dt/2), k2=d(s2),
          s3=s.map((v,i)=>v+k2[i]*dt/2), k3=d(s3),
          s4=s.map((v,i)=>v+k3[i]*dt), k4=d(s4);
    return s.map((v,i)=>v+dt/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i])); },
  hdt(r){ const f=1-this.RS/r; return clamp(0.02*Math.sqrt(r*r*r/this.MU)*f*f,0.002,400); },
  vCirc(r){ return Math.sqrt(this.MU*r)/(r-this.RS); },
  /* Escape speed is a DISPLAY, and it is Michell's, not the PW potential's — the same
     licence the clock rate already takes by using the exact Schwarzschild √(1−r_s/r).
     √(2μ/r) is what the 1783 lesson is about, and it is also the GR static-observer value
     c·√(r_s/r); the two coincide. It reaches EXACTLY c at r_s, which is the claim the lesson
     makes and the claim Michell made, and it still grows without limit below — which is the
     answer the lesson marks correct.
     The PW form √(2μ/(r−r_s)) that stood here did neither: it read 100% of c at 2 r_s, a
     whole Schwarzschild radius high, and 707% of c at 1.02 r_s, the deepest the probe can go.
     Nothing acts on this row — escape is decided by eOf (PW energy) via the ORBIT ENERGY /
     ESCAPING row — so the dynamics are untouched and the ISCO still sits at 3 r_s. */
  vEsc(r){ return Math.sqrt(2*this.MU/r); },
  /* SPEED is a DISPLAY too. The integrated velocity u is Newtonian, so a long burn (or a dive
     below 2 r_s) drove it past c — "Rob the pit" let you leave at 1.5 c. Read u as PROPER
     velocity (km per second of the probe's own clock), which genuinely has no ceiling, and show
     the speed a local observer clocks: v = u/√(1+u²/c²). For the PW energy that gives exactly
     v = c·√(r_s/r) on a fall from rest far away — the true Schwarzschild value — and it makes
     "speed above ESCAPE SPEED" the same statement as "ORBIT ENERGY: ESCAPING". Dynamics untouched. */
  seen(u){ return u/Math.sqrt(1+(u/this.C)*(u/this.C)); },
  eOf(S){ const r=hyp(S.x,S.y); return 0.5*(S.vx*S.vx+S.vy*S.vy)-this.MU/(r-this.RS); },
  circState(r){ return {x:r,y:0,vx:0,vy:this.vCirc(r)}; },
  orbState(rp,ra,at){                  // PW ellipse-analogue from its two turning radii
    const L=Math.sqrt(2*this.MU*(1/(rp-this.RS)-1/(ra-this.RS))/(1/(rp*rp)-1/(ra*ra)));
    if(at==='ap') return {x:-ra,y:0,vx:0,vy:-L/ra};
    return {x:rp,y:0,vx:0,vy:L/rp}; },
  // static-observer clock rate; the number every "time runs slow" claim comes from
  dilate(r){ return Math.sqrt(Math.max(0,1-this.RS/r)); },
  tideAt(mu,rs,rOverRs){ const r=rOverRs*rs; return 2*mu*0.03/(r*r*r); }, // across a 30 m probe, km/s²

  /* ---------- lessons ---------- */
  LESSONS:[
    { tag:'JOHN MICHELL · 1783', name:'The dark star',
      body:'Long before Einstein, a country parson asked a simple question. <b>Escape speed</b> is the '+
        'speed you would have to leave at to never fall back — throw a ball at less and the ground '+
        'always wins. It grows as a star gets heavier and smaller, so: '+
        '<b class="hot">could it ever beat light?</b> Michell did the '+
        'arithmetic and answered yes: all light from such a star "would be made to return towards it, '+
        'by its own proper gravity."<br><br>You are orbiting one. The telemetry on the right shows the '+
        '<b>escape speed</b> where you are now. Sink lower and watch it climb toward c — the speed of light.',
      hint:'Tap RETRO a few times to sink, and watch ESCAPE SPEED climb. (↺ resets you; you cannot break this probe permanently.)',
      predict:{ q:'As you sink toward the hole, how far can <b>escape speed</b> grow?',
        choices:[{t:'It tops out at the speed of light — nothing exceeds c'},
                 {t:'Without limit — at some depth even light is too slow to leave',ok:true},
                 {t:'It shrinks — most of the mass ends up "above" you'}],
        good:'Yes. At the horizon the escape speed reaches c — and light itself is trapped. Michell saw it in 1783 with nothing but Newton and courage.',
        bad:'Watch the ESCAPE SPEED row as you sink: it passes 30%, 50%, 70% of c… at the horizon it reaches c, and light itself can no longer leave.' },
      setup(){ return HOLE.circState(25*HOLE.RS); } },

    { tag:'KARL SCHWARZSCHILD · 1916', name:'The point of no return',
      body:'Weeks after Einstein published general relativity, Karl Schwarzschild solved its equations '+
        'exactly — <b class="hot">while serving on the Russian front</b>. He mailed the solution to '+
        'Einstein, who was astonished. Schwarzschild died months later; the radius he found carries his name.<br><br>'+
        'The red ring is that radius, r<sub>s</sub>. It is not a surface — nothing is there. It is a '+
        '<b>one-way line</b>: outside it, an engine can always claw you back. Inside, every direction '+
        'points inward. Go and see. This is a simulator; you get to come back from the one trip nothing returns from.',
      hint:'Burn RETRO and let yourself fall. Watch your clock as you dive — then the reset has you back.',
      setup(){ return HOLE.circState(10*HOLE.RS); } },

    { tag:'EHT COLLABORATION · 2019', name:'Light’s last orbit',
      body:'The gold ring at 1.5 r<sub>s</sub> is the <b>photon sphere</b> — the only distance where '+
        'light itself can circle the hole. A beam fired sideways there orbits forever; in principle you '+
        'could look straight ahead and see <b class="hot">the back of your own head</b>.<br><br>'+
        'You have already seen this place. The orange ring in the 2019 Event Horizon Telescope photograph '+
        'of M87 — the first picture of a black hole — is light from just outside the photon sphere, '+
        'bent around the shadow. Humanity photographed the thing you are flying past.',
      hint:'Zoom in (scroll) and sink close to the gold ring — but remember what lives 0.5 r_s below it.',
      predict:{ q:'Could your probe fly a <b>circular orbit</b> at the photon sphere?',
        choices:[{t:'Yes — with a strong enough engine, any circle is flyable'},
                 {t:'No — a circular orbit there means moving at the speed of light',ok:true},
                 {t:'No — gravity points outward there'}],
        good:'Right. Circular orbit speed reaches c at the photon sphere — that is exactly why it is light’s last orbit, not yours.',
        bad:'The circular-orbit speed at 1.5 r_s is the speed of light itself. Only photons qualify — massive probes need not apply.' },
      setup(){ return HOLE.circState(6*HOLE.RS); } },

    { tag:'THE ACCRETION DISK', name:'The last stable circle',
      body:'Around a planet, every circular orbit is stable: nudge it and it just becomes a gentle oval. '+
        'A black hole breaks that rule. Inside <b>3 r<sub>s</sub></b> — the white ring, the '+
        '<b class="hot">innermost stable circular orbit</b> — there are no stable circles at all. '+
        'The slightest touch and you spiral in, engine or no engine.<br><br>'+
        'That is why the glowing disk has an inner edge: gas grinds inward, heats to millions of degrees, '+
        'and at the ISCO simply <b>falls off the edge</b>. The light of quasars — the brightest steady '+
        'objects in the universe — is the scream of matter crossing this line.',
      hint:'You are parked just outside the ISCO. Give the shortest RETRO tap you can manage — then watch the cyan prediction line.',
      predict:{ q:'You are circling just <b>outside</b> 3 r<sub>s</sub>, right at the edge, and get bumped a tiny bit backwards. What happens?',
        choices:[{t:'The orbit becomes a slightly smaller circle'},
                 {t:'It becomes a gentle oval, like around Earth'},
                 {t:'You spiral all the way in — no stable orbit exists there',ok:true}],
        good:'Exactly — this close to the edge, a bump that would make a gentle oval around Earth leaves too little sideways motion for any stable orbit, and below 3 r<sub>s</sub> there is nothing to catch you. Stability itself has an innermost edge.',
        bad:'Around Earth you’d get an oval. Here, at the edge of 3 r<sub>s</sub>, the pull steepens faster than sideways motion can fight: even a tiny bump tips you over and you spiral in.' },
      setup(){ return HOLE.circState(3.4*HOLE.RS); } },

    { tag:'ALBERT EINSTEIN · 1915', name:'The rosette',
      body:'Kepler promised you closed ellipses: the same oval, forever. Watch your trail here — the oval '+
        '<b class="hot">itself swings around</b>, drawing rose petals. Near a black hole, orbits refuse to close.<br><br>'+
        'This is the effect that made Einstein’s reputation. Mercury’s orbit creeps around the Sun by a '+
        'stray 43 arcseconds per century that Newton could not explain. In November 1915 Einstein computed it '+
        'from general relativity, got exactly 43 — and told a colleague the discovery had given him <i>palpitations of the heart</i>. '+
        'Your rosette is Mercury’s whisper, turned up to a shout.',
      hint:'Let it coast a few laps and watch the petals bloom. Then ↺ and try a wider orbit — the petals nearly close. Distance tames relativity.',
      predict:{ q:'After one full lap of this stretched orbit, its <b>low point</b> will be…',
        choices:[{t:'Exactly where it was — ellipses repeat'},
                 {t:'Swung around to a new direction',ok:true},
                 {t:'Gone — orbits circularize near a hole'}],
        good:'Right — the whole ellipse precesses, petal by petal. Newton’s closed orbits were an approximation all along.',
        bad:'Watch the trail: each lap the low point arrives somewhere new. The ellipse itself is orbiting. Newton blushes; Einstein nods.' },
      setup(){ return HOLE.orbState(4*HOLE.RS,13*HOLE.RS); } },

    { tag:'GRAVITY BENDS TIME', name:'Time runs slow',
      body:'The purple panel is now the main event. Two clocks started together: yours, and one far from '+
        'the hole. Deep in gravity, <b class="hot">yours falls behind</b> — not the mechanism, time itself.<br><br>'+
        'This is not science fiction bookkeeping. GPS satellite clocks, sitting higher in Earth’s gravity, '+
        'run fast by 45 microseconds a day — and your phone corrects for it before it can find you. In the film '+
        '<i>Interstellar</i>, one hour on Miller’s planet cost seven years — that needs a skimming orbit '+
        'over a huge, fast-spinning hole, but the physics is this physics.',
      hint:'Sink low and hold there a while, then compare the clocks. YOUR TIME RUNS AT shows the live rate — watch it dive as r → r_s.',
      predict:{ q:'You hover deep near the hole for what feels like an hour, then climb back out. Your far-away twin has aged…',
        choices:[{t:'Less than an hour — motion is what slows time'},
                 {t:'Exactly an hour — time is time'},
                 {t:'More than an hour — deep in gravity, your clock ran slow',ok:true}],
        good:'Yes — you return younger than your twin. Gravity does not just bend paths; it bends duration itself.',
        bad:'Check the clocks after your dive: the far clock raced ahead of yours. Sitting deep in gravity, you genuinely aged less.' },
      setup(){ return HOLE.circState(4*HOLE.RS); } },

    { tag:'OBERTH · PENROSE · HAWKING', name:'Rob the pit — and leave',
      body:'Last exercise: <b class="hot">steal from the black hole</b>. You are on a long dive. Wait for '+
        'the low point, where you are moving fastest — then fire PROGRADE (nose along your direction of '+
        'travel) hard. Every second of burn is '+
        'worth more there than anywhere else in the universe (that is Oberth’s rule from the Energy Well '+
        'Lab, sharpened to a knife). If your TOTAL energy goes positive, you coast out with speed the '+
        'hole can never reclaim.<br><br>Roger Penrose showed a spinning hole can be robbed of its very '+
        'spin; Stephen Hawking showed that, given eons, holes evaporate entirely. Nothing in physics is '+
        'forever — not even this.',
      hint:'Coast to the bottom of the dive, then hold PROGRADE. Watch ORBIT ENERGY flip to ESCAPING and ride out with your loot.',
      setup(){ return HOLE.orbState(2.6*HOLE.RS,40*HOLE.RS,'ap'); } },
  ],

  /* ---------- lifecycle ---------- */
  open(from){ this.from=from||null; if(!this.cv) this.build();
    G.mode='hole'; INPUT.thrust=false; AUD.thrust(false);
    UI.showHud(false); UI.showScreen('holeScreen');
    this.resize(); this.setLesson(this.lesson); this.running=true; },
  close(){ this.running=false; this.thrust=0;
    if(this.from==='journey'){ this.from=null; JOURNEY.open(); return; }
    G.mode='title'; UI.showScreen('titleScreen'); if(!G.demo) startDemo(); },
  reset(){ const L=this.LESSONS[this.lesson];
    this.S={...L.setup(),t:0,tau:0};
    this.trail.length=0; this.dvUsed=0; this.thrust=0; this.fell=false; this.escaped=false;
    this.pred=null; this.predAt=-1e9; this.userZoom=1;
    this.view=Math.max(hyp(this.S.x,this.S.y)*2.6,8*this.RS);
    $('hMsg').className=''; this.setThrustBtns(); },
  setLesson(i){
    this.lesson=clamp(i,0,this.LESSONS.length-1);
    if(this.lesson===1) JRNL.unlock('schwarzschild');
    if(this.lesson===4) JRNL.unlock('einstein');
    if(this.lesson===6) JRNL.unlock('hawking');
    if(this.lesson===this.LESSONS.length-1&&!SAVE.data.holeDone){ SAVE.data.holeDone=true; SAVE.store(); }
    // high-water mark for the Journey's Act V segments (their `until` boundaries)
    if(this.lesson>SAVE.data.holeMax){ SAVE.data.holeMax=this.lesson; SAVE.store(); JOURNEY.celebrate(); }
    const L=this.LESSONS[this.lesson],N=this.LESSONS.length;
    $('hLessonTag').textContent=L.tag;
    $('hStep').textContent='LESSON '+(this.lesson+1)+' OF '+N;
    $('hLessonName').textContent=L.name;
    $('hLessonBody').innerHTML=L.body;
    $('hLessonHint').innerHTML='<b>TRY IT — </b>'+forTouch(L.hint);
    $('hActBar').innerHTML=this.LESSONS.map((l,k)=>
      '<i class="'+(k===this.lesson?'on':k<this.lesson?'done':'')+'"></i>').join('');
    $('hPrev').disabled=this.lesson===0;
    $('hNext').textContent=this.lesson===N-1?'FINISH ✓':'NEXT ▶';
    this.buildPredict(L); this.reset(); },
  buildPredict(L){
    const box=$('hPredict'); predWait($('hNext'),!!L.predict);   // predict FIRST: NEXT waits for an answer
    if(!L.predict){ box.classList.remove('on'); return; }
    box.classList.add('on');
    $('hPredictQ').innerHTML=L.predict.q;
    const rv=$('hReveal'); rv.className=''; rv.classList.remove('on');
    const wrap=$('hChoices'); wrap.innerHTML='';
    L.predict.choices.forEach(c=>{
      const b=document.createElement('button'); b.innerHTML=c.t;
      b.onclick=()=>{ AUD.click(); predWait($('hNext'),false);
        for(const k of wrap.children){ k.disabled=true; }
        b.classList.add(c.ok?'right':'wrong');
        rv.classList.add('on',c.ok?'good':'bad');
        $('hVerdict').textContent=c.ok?'CALLED IT.':'BETTER:';
        $('hRevealTxt').innerHTML=c.ok?L.predict.good:L.predict.bad; };
      wrap.appendChild(b); }); },

  /* ---------- per-frame ---------- */
  frame(realDt){
    if(!this.running) return;
    const S=this.S;
    const nowMs=performance.now();
    if(this.fell||this.escaped){
      if(nowMs-this.msgAt>3000) this.reset();
      this.render(); return;
    }
    let remain=this.SPEEDS[this.speedIdx]*Math.min(realDt,0.08), steps=0;
    while(remain>1e-6&&steps<6000){
      const r=hyp(S.x,S.y);
      let dt=Math.min(this.hdt(r),remain);
      let tv=null;
      if(this.thrust){
        dt=Math.min(dt,0.25);
        const v=hyp(S.vx,S.vy)||1e-9, sg=this.thrust;
        tv=[sg*this.ACC*S.vx/v, sg*this.ACC*S.vy/v];
        this.dvUsed+=this.ACC*dt;
      }
      const ns=this.rk4h([S.x,S.y,S.vx,S.vy],dt,tv);
      S.x=ns[0];S.y=ns[1];S.vx=ns[2];S.vy=ns[3];
      S.t+=dt; S.tau+=this.dilate(hyp(S.x,S.y))*dt;
      remain-=dt; steps++;
      const r2=hyp(S.x,S.y);
      this.trail.push(S.x,S.y);
      if(this.trail.length>7000) this.trail.splice(0,3000);
      if(r2<this.RS*1.02){ this.fall(); break; }
      if(r2>120*this.RS&&this.eOf(S)>0){ this.escape(); break; }
    }
    if(nowMs-this.predAt>(this.thrust?120:400)){ this.pred=this.predict(); this.predAt=nowMs; }
    if(nowMs-this.hudAt>120){ this.hud(); this.hudAt=nowMs; }
    this.render();
  },
  fall(){ this.fell=true; this.msgAt=performance.now(); this.thrust=0; this.setThrustBtns();
    $('hMsg').className='on';
    $('hMsg').innerHTML='<b>Beyond the horizon.</b> Inside r<sub>s</sub> there is no "outward" left to point an '+
      'engine at — every path, at any thrust, leads inward. Nothing you saw or signalled from inside will ever '+
      'reach the outside. Resetting the probe…'; },
  escape(){ this.escaped=true; this.msgAt=performance.now(); this.thrust=0; this.setThrustBtns();
    const v=this.seen(hyp(this.S.vx,this.S.vy));
    $('hMsg').className='on esc';
    $('hMsg').innerHTML='<b>You broke free.</b> Total energy positive — the hole can never call you back. '+
      'You leave carrying '+Math.round(v).toLocaleString('en-US')+' km/s ('+(v/this.C*100).toFixed(1)+'% of light speed), '+
      'much of it stolen from the deepest part of the dive. Resetting…'; },
  predict(){
    const s=[this.S.x,this.S.y,this.S.vx,this.S.vy], pts=[];
    let r=hyp(s[0],s[1]);
    for(let i=0;i<1500;i++){
      const ns=this.rk4h(s,this.hdt(r)*2,null);
      s[0]=ns[0];s[1]=ns[1];s[2]=ns[2];s[3]=ns[3];
      r=hyp(s[0],s[1]);
      pts.push(s[0],s[1]);
      if(r<this.RS*1.01||r>200*this.RS) break;
    }
    return pts; },
  hud(){
    const S=this.S, r=hyp(S.x,S.y), v=this.seen(hyp(S.vx,S.vy)), E=this.eOf(S);
    $('hRbig').innerHTML=(r/this.RS).toFixed(2)+' <small>× r_s</small>';
    const tHere=this.tideAt(this.MU,this.RS,r/this.RS)/9.81e-3;
    const tStar=this.tideAt(10*1.32712440018e11,10*2*1.32712440018e11/(this.C*this.C),r/this.RS)/9.81e-3;
    const rows=[
      ['RADIUS',fmtKm(r)],
      ['SPEED',Math.round(v).toLocaleString('en-US')+' km/s'],
      ['— AS % OF c',(v/this.C*100).toFixed(1)+'%'],
      ['ESCAPE SPEED',(this.vEsc(r)/this.C*100).toFixed(1)+'% of c'],
      ['ORBIT ENERGY',E<0?'BOUND':'ESCAPING','rule'],
      ['TIDE ACROSS PROBE',tHere<0.01?'~0 g — gentle giant':tHere.toFixed(2)+' g','rule'],
      ['SAME SPOT, 10 M☉ HOLE',tStar>1e6?(tStar/1e6).toFixed(0)+' MILLION g':Math.round(tStar).toLocaleString('en-US')+' g'],
    ];
    $('hTable').innerHTML=rows.map(q=>'<tr class="'+(q[2]||'')+'"><td>'+q[0]+'</td><td>'+q[1]+'</td></tr>').join('');
    $('hClockYou').textContent=fmtDur(S.tau);
    $('hClockFar').textContent=fmtDur(S.t);
    $('hClockRate').textContent=(this.dilate(r)*100).toFixed(1)+'%';
    $('hDv').textContent=Math.round(this.dvUsed).toLocaleString('en-US')+' km/s'; },

  /* ---------- render ---------- */
  render(){
    const g=this.g; if(!g) return;
    const S=this.S, W=this.W, H=this.H;
    g.setTransform(this.DPR,0,0,this.DPR,0,0);
    g.fillStyle='#010207'; g.fillRect(0,0,W,H);
    // starfield
    if(!this.stars){ this.stars=[]; let sd=7;
      const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
      for(let i=0;i<240;i++) this.stars.push([rnd(),rnd(),0.25+rnd()*0.75]); }
    for(const st of this.stars){ g.globalAlpha=st[2]*0.55;
      g.fillStyle='#cfe0f5'; g.fillRect(st[0]*W,st[1]*H,1.1,1.1); }
    g.globalAlpha=1;
    // camera: keep the probe in view
    const r=hyp(S.x,S.y);
    const want=Math.max(8*this.RS,r*1.25)*this.userZoom;
    this.view+=(want-this.view)*0.06;
    const sc=Math.min(W,H)/(2*this.view);
    const cx=W/2, cy=H/2;
    const px=x=>cx+x*sc, py=y=>cy-y*sc;
    const RSp=this.RS*sc;
    // accretion disk: hot annulus, ISCO inner edge, slow keplerian shimmer
    const din=3*RSp, dout=6.4*RSp;
    if(dout>4){
      const dg=g.createRadialGradient(cx,cy,din,cx,cy,dout);
      dg.addColorStop(0,'rgba(255,236,200,0.50)'); dg.addColorStop(0.18,'rgba(255,185,110,0.34)');
      dg.addColorStop(0.55,'rgba(255,120,60,0.16)'); dg.addColorStop(1,'rgba(255,90,40,0)');
      g.fillStyle=dg; g.beginPath(); g.arc(cx,cy,dout,0,Math.PI*2); g.arc(cx,cy,din,0,Math.PI*2,true); g.fill();
      if(!this.streaks){ this.streaks=[]; let sd=13;
        const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
        for(let i=0;i<30;i++) this.streaks.push([3.05+rnd()*3.1, rnd()*Math.PI*2, 0.25+rnd()*0.8, 0.10+rnd()*0.22]); }
      g.save(); g.globalCompositeOperation='lighter';
      for(const q of this.streaks){
        const rr=q[0]*this.RS, w=Math.sqrt(this.MU/(rr*rr*rr))*0.35;
        const a=q[1]+S.t*w;
        g.strokeStyle='rgba(255,200,140,'+q[3]+')'; g.lineWidth=Math.max(1,RSp*0.05);
        g.beginPath(); g.arc(cx,cy,rr*sc,a,a+q[2]); g.stroke(); }
      g.restore();
    }
    // marker rings
    const ring=(mult,style,dash,label)=>{
      g.strokeStyle=style; g.lineWidth=1; g.setLineDash(dash);
      g.beginPath(); g.arc(cx,cy,mult*RSp,0,Math.PI*2); g.stroke(); g.setLineDash([]);
      if(label&&mult*RSp>34){ g.fillStyle=style; g.font='9px monospace';
        g.fillText(label,cx+4,cy-mult*RSp-5); } };
    ring(3,'rgba(235,245,255,0.5)',[5,5],'ISCO — LAST STABLE CIRCLE');
    ring(1.5,PC.a('gold',0.8),[],'PHOTON SPHERE');
    // the hole: photon-ring glow, then true black, then the horizon line
    const hg=g.createRadialGradient(cx,cy,RSp*0.9,cx,cy,RSp*1.9);
    hg.addColorStop(0,'rgba(255,220,150,0.25)'); hg.addColorStop(0.4,'rgba(255,180,90,0.07)'); hg.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=hg; g.beginPath(); g.arc(cx,cy,RSp*1.9,0,Math.PI*2); g.fill();
    g.fillStyle='#000'; g.beginPath(); g.arc(cx,cy,RSp,0,Math.PI*2); g.fill();
    ring(1,'rgba(255,90,80,0.75)',[2,4],'EVENT HORIZON  r_s');
    // prediction
    if(this.pred&&this.pred.length>3){
      g.strokeStyle=PC.a('cyan',0.4); g.lineWidth=1;
      g.beginPath(); g.moveTo(px(this.pred[0]),py(this.pred[1]));
      for(let i=2;i<this.pred.length;i+=2) g.lineTo(px(this.pred[i]),py(this.pred[i+1]));
      g.stroke(); }
    // trail: the rosette
    if(this.trail.length>3){
      g.strokeStyle='rgba(120,210,255,0.55)'; g.lineWidth=1.2;
      g.beginPath(); g.moveTo(px(this.trail[0]),py(this.trail[1]));
      for(let i=2;i<this.trail.length;i+=2) g.lineTo(px(this.trail[i]),py(this.trail[i+1]));
      g.stroke(); }
    // probe
    if(!this.fell){
      const a=Math.atan2(-(this.thrust<0?-S.vy:S.vy),(this.thrust<0?-S.vx:S.vx));
      g.save(); g.translate(px(S.x),py(S.y)); g.rotate(a);
      if(this.thrust){ g.fillStyle='rgba(255,170,80,0.9)';
        const fl=6+Math.random()*6;
        g.beginPath(); g.moveTo(-6,-2.5); g.lineTo(-6-fl,0); g.lineTo(-6,2.5); g.closePath(); g.fill(); }
      g.fillStyle='#e8f0fc'; g.strokeStyle='#8fa8cc'; g.lineWidth=1;
      g.beginPath(); g.moveTo(8,0); g.lineTo(-6,-4.5); g.lineTo(-3.5,0); g.lineTo(-6,4.5); g.closePath();
      g.fill(); g.stroke(); g.restore();
    }
    // scale note — lifted clear of a wrapped phone bar by the measured height (debt R6)
    const bcl=UI.barClear();
    g.fillStyle='rgba(128,149,179,0.8)'; g.font='10px monospace';
    g.fillText('SGR A*  ·  μ = 4.15 MILLION SUNS  ·  r_s = '+fmtKm(this.RS),14,H-bcl-64);
    g.fillStyle='rgba(128,149,179,0.55)';
    g.fillText('PACZYŃSKI–WIITA MODEL — REAL ISCO, PLUNGE & PRECESSION · NOT FULL GR (NO LIGHT BENDING)',14,H-bcl-50);
  },

  /* ---------- setup ---------- */
  setThrustBtns(){ press($('hPro'),this.thrust>0); press($('hRetro'),this.thrust<0); },
  syncSpeed(){ $('hSpeedVal').textContent=this.SPEEDS[this.speedIdx].toLocaleString('en-US')+'×'; },
  resize(){ if(!this.cv) return;
    this.DPR=Math.min(window.devicePixelRatio||1,2);
    this.W=window.innerWidth; this.H=window.innerHeight;
    this.cv.width=this.W*this.DPR; this.cv.height=this.H*this.DPR; },
  build(){
    this.RS=2*this.MU/(this.C*this.C);
    this.cv=$('holeCv'); this.g=this.cv.getContext('2d');
    window.addEventListener('resize',()=>this.resize());
    const setThr=v=>{ if(this.fell||this.escaped) return; this.thrust=v; this.setThrustBtns(); AUD.init(); };
    bindHold($('hPro'),()=>setThr(1),()=>setThr(0));
    bindHold($('hRetro'),()=>setThr(-1),()=>setThr(0));
    $('hSlow').onclick=()=>{ AUD.click(); this.speedIdx=Math.max(0,this.speedIdx-1); this.syncSpeed(); };
    $('hFast').onclick=()=>{ AUD.click(); this.speedIdx=Math.min(this.SPEEDS.length-1,this.speedIdx+1); this.syncSpeed(); };
    $('hReset').onclick=()=>{ AUD.click(); this.reset(); };
    $('hExit').onclick=()=>{ AUD.click(); this.close(); };
    $('hPrev').onclick=()=>{ AUD.click(); this.setLesson(this.lesson-1); };
    $('hNext').onclick=()=>{ if(predNudge('h')) return; AUD.click(); this.setLesson(this.lesson+1); };
    this.cv.addEventListener('wheel',e=>{ e.preventDefault();
      this.userZoom=clamp(this.userZoom*Math.exp(e.deltaY*0.0014),0.15,6); },{passive:false});
    window.addEventListener('keydown',e=>{
      if(G.mode!=='hole'||e.repeat) return;
      const k=e.key.toLowerCase();
      if(k==='escape'){ this.close(); return; }
      if(k==='w'||k===' '||k==='arrowup'){ e.preventDefault(); setThr(1); }
      if(k==='s'||k==='arrowdown'){ e.preventDefault(); setThr(-1); }
      if(k==='.') $('hFast').onclick();
      if(k===',') $('hSlow').onclick();
      if(k==='r') $('hReset').onclick();
      if(k==='n') $('hNext').onclick();
      if(k==='p') $('hPrev').onclick();
    });
    window.addEventListener('keyup',e=>{
      if(G.mode!=='hole') return;
      const k=e.key.toLowerCase();
      if(k==='w'||k===' '||k==='arrowup'||k==='s'||k==='arrowdown') setThr(0);
    });
    this.syncSpeed();
  },
};
HOLE.RS=2*HOLE.MU/(HOLE.C*HOLE.C);

