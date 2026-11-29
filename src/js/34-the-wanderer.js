/* ============================== THE WANDERER ==============================
   Act I's opener: retrograde motion made playable. Earth and Mars ride the game's
   own sun-central rails (railPos, real radii and real periods — Mars 1.524 AU,
   687 d), and EVERY number on screen is read off that one state `t`:

     · the star strip   — geocentric ecliptic longitude λ = atan2(My−Ey, Mx−Ex),
                          plotted against time, so the reversal draws itself;
     · the overhead map — the same two rails, rendered with the origin at
                          (1−blend)·Sun + blend·Earth.

   CHANGE YOUR STANDPOINT animates `blend` 0→1. That is the whole Copernican
   argument as a coordinate transform: nothing about the motion changes, only
   where you stand to watch it, and the epicycle dissolves into two circles.
   Nothing here is scripted or keyframed — see dev/test-wanderer.js, which
   re-derives the retrograde window from the rails independently.

   Model limits (stated on canvas): circular and coplanar. Real Mars loops
   sideways because its orbit tilts 1.85° to the ecliptic; here the motion is a
   pure back-and-forth along the ecliptic line. */
const WAND={
  DAY:86400,
  SUN:{name:'SUN',mu:MU_S,R:R_SUN},
  // theta0 = 0 for both, so t = 0 IS an opposition and lesson clocks read ± days from it
  EARTH:{key:'earth',orbitR:AU,omega:Math.sqrt(MU_S/Math.pow(AU,3)),theta0:0},
  MARS:{key:'mars',orbitR:1.524*AU,omega:Math.sqrt(MU_S/Math.pow(1.524*AU,3)),theta0:0},
  SPEEDS:[0.5,1,3,10,30,90],       // sky-clock: days of sim per real second
  SAMPLE:1.5,                      // days between logged sky/orbit samples
  TRACKD:220,                      // days of history the strip charts
  KEEPD:1700,                      // days of history kept for the overhead trails

  cv:null,g:null,W:0,H:0,DPR:1,
  t:0,speedIdx:2,lesson:0,running:false,
  stand:0,blend:0,                 // standpoint: 0 = Sun-fixed origin, 1 = Earth-fixed origin
  pts:[],lonNow:0,rate:0,stars:null,hudAt:0,
  sawRetro:false,sawFlip:false,sawOpp:false,predicted:false,oppTarget:0,

  /* ---------- geometry, all of it read off the rails ---------- */
  synodic(){ return 2*Math.PI/(this.EARTH.omega-this.MARS.omega); },
  ePos(t){ return railPos(this.EARTH,t); },
  mPos(t){ return railPos(this.MARS,t); },
  // apparent (geocentric) ecliptic longitude of Mars — the number the whole beat is about
  lam(t){ const [ex,ey]=this.ePos(t), [mx,my]=this.mPos(t); return Math.atan2(my-ey,mx-ex); },
  // continue an unwrapped longitude series across the ±π seam
  unwrap(prev,raw){ let d=raw-prev; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; return prev+d; },
  // apparent drift rate in °/day, central difference over ±½ day
  drift(t){ const h=0.5*this.DAY, a=this.lam(t-h), b=this.unwrap(a,this.lam(t+h));
    return (b-a)/DEG/(2*h/this.DAY); },
  sep(t){ const [ex,ey]=this.ePos(t), [mx,my]=this.mPos(t); return hyp(mx-ex,my-ey); },
  // elongation: Sun–Earth–Mars angle. 180° is opposition, 0° conjunction.
  elong(t){ const [ex,ey]=this.ePos(t), [mx,my]=this.mPos(t);
    const a=Math.atan2(my-ey,mx-ex), b=Math.atan2(-ey,-ex);
    return Math.abs(normDeg((a-b)/DEG)); },
  nextOpp(t){ const T=this.synodic(); return Math.ceil((t+1)/T)*T; },

  /* ---------- lessons ---------- */
  LESSONS:[
    { tag:'BABYLON · GREECE · ANTIQUITY', name:'Five stars that wander',
      t0:-160, seed:100, stand:1, flip:false,
      body:'Most points of light hold formation forever. Five do not — they creep, night after night, '+
        'against the fixed pattern behind them. The Greeks called them <i>planetes</i>: <b class="hot">wanderers</b>.<br><br>'+
        'The strip along the top is the sky: fixed stars behind, and one red dot, Mars, plotted at its '+
        '<b>apparent position</b> as seen from Earth. Below the stars is the running record — time downward, '+
        'sky across. Right now Mars is drifting steadily <b>eastward</b>, a little over half a degree a day. '+
        'The map underneath shows where you and Mars actually are.',
      hint:'Run the sky clock forward (+ / the . key) and just watch the red dot. Give it a few weeks of sky time.',
      goal:{label:'See Mars slow, stop, and turn around', done:W=>W.sawRetro},
      predict:{ q:'Keep watching for a couple more months. What does Mars do?',
        choices:[{t:'Keeps drifting eastward at about the same rate — forever'},
                 {t:'Slows, stops, and runs <b>backwards</b> for weeks before resuming',ok:true},
                 {t:'Speeds up and laps the sky faster and faster'}],
        good:'Exactly. It stops dead, reverses for about ten weeks, stops again, and carries on east. Every wandering star does this, and every one of them does it on a schedule.',
        bad:'Watch the DRIFT RATE in the panel: it falls to zero, goes negative for about ten weeks — Mars running backwards through the stars — then recovers. That reversal is the whole puzzle.' } },

    { tag:'CLAUDIUS PTOLEMY · c. AD 150', name:'The circle upon a circle',
      t0:55, seed:420, stand:1, flip:false,
      body:'There is the loop, drawn by the record you just watched being made. From where you stand, '+
        'Mars traces a <b class="hot">curl</b> — forward, back, forward — and the overhead map, drawn with '+
        '<b>Earth at the centre</b> where antiquity put it, shows the same curl in space.<br><br>'+
        'Ptolemy’s answer, in the <i>Almagest</i>, was machinery: carry each planet on a small circle whose '+
        'centre rides a bigger one. Stack enough circles and you can reproduce the loops to the accuracy '+
        'anyone could measure. It worked for fourteen centuries. It just never said <b>why</b>.',
      hint:'Let it run a while and watch the curl grow. Then answer the card below — commit before you are shown.',
      goal:{label:'Commit to an answer on the prediction card', done:W=>W.predicted},
      predict:{ q:'When Mars runs backwards through the stars, what is <b>Mars</b> actually doing?',
        choices:[{t:'Genuinely reversing — stopping and travelling back along its path'},
                 {t:'Looping around a small circle that is itself carried around a big one'},
                 {t:'Nothing unusual. It moves steadily onward — <b>Earth</b> overtakes it on a faster inside track',ok:true}],
        good:'That is Copernicus’s wager, and you just made it before seeing the evidence. Mars never reverses. You do the passing. Now go and stand somewhere else.',
        bad:'Mars never stops and never backs up. Both of you move steadily onward — but Earth is on a shorter, faster track, and every 26 months it overtakes. The loop is parallax, not planetary machinery.' } },

    { tag:'NICOLAUS COPERNICUS · 1543', name:'Change your standpoint',
      t0:-20, seed:420, stand:1, flip:true,
      body:'Copernicus’s move was not a new mechanism. It was refusing to assume he was standing still. '+
        '<i>De revolutionibus orbium coelestium</i> — he is said to have been handed the printed book on his '+
        'deathbed in 1543 — argues in Book I that the backwards loop <b class="hot">is not in the sky at all</b>. '+
        'It is in your feet.<br><br>'+
        'You are watching a retrograde right now. Press <b>◐ CHANGE YOUR STANDPOINT</b> and keep your eyes on '+
        'the map: the same two bodies, the same instant, the same integration — moved to the Sun’s point of '+
        'view. Nothing about the motion changes. Only where you stand to watch it.',
      hint:'Press ◐ CHANGE YOUR STANDPOINT (or the V key). Then press it again, and again — the loops and the circles are the same data.',
      goal:{label:'Press CHANGE YOUR STANDPOINT', done:W=>W.sawFlip} },

    { tag:'THE WAGER PAYS · TYCHO · BESSEL', name:'What the standpoint predicts',
      t0:-140, seed:420, stand:0, flip:true,
      body:'Two circles at different speeds do not just <b>explain</b> the loop — they <b class="hot">schedule</b> it. '+
        'Mars can only run backwards when Earth laps it, so retrograde must arrive at every opposition and '+
        'never between them. The panel has the interval; the sky obeys it without being told to.<br><br>'+
        'It was not settled in 1543. Tycho Brahe, the finest measurer of the pre-telescopic sky, refused the '+
        'moving Earth on an honest observation: a circling Earth should make nearby stars shift back and forth '+
        'across the year, and he could measure no such shift. He was right about the test and wrong about the '+
        'answer — the stars are simply far away. Friedrich Bessel finally caught that shift in 1838.',
      hint:'Push the sky clock up and warp ahead to the next opposition. Watch DAYS TO OPPOSITION run down and the reversal arrive on cue.',
      goal:{label:'Warp ahead and catch the next opposition', done:W=>W.sawOpp} },
  ],

  /* ---------- lifecycle ---------- */
  open(from){ this.from=from||null; if(!this.cv) this.build();
    G.mode='wander'; INPUT.thrust=false; AUD.thrust(false);
    UI.showHud(false); UI.showScreen('wandScreen');
    this.resize(); this.setLesson(this.lesson); this.running=true; },
  close(){ this.running=false;
    if(this.from==='journey'){ this.from=null; JOURNEY.open(); return; }
    G.mode='title'; UI.showScreen('titleScreen'); if(!G.demo) startDemo(); },
  reset(){ const L=this.LESSONS[this.lesson];
    this.t=L.t0*this.DAY;
    this.stand=L.stand; this.blend=L.stand;
    this.sawRetro=false; this.sawFlip=false; this.sawOpp=false;
    this.oppTarget=this.nextOpp(this.t);
    this.seed(L.seed);
    this.syncFlip(); },
  // fill the record with real history: railPos is analytic, so past samples are exact
  seed(days){ this.pts.length=0;
    const t0=this.t-days*this.DAY, step=this.SAMPLE*this.DAY;
    let lon=this.lam(t0);
    for(let t=t0;t<=this.t+1e-6;t+=step){ lon=this.unwrap(lon,this.lam(t)); this.pts.push([t,lon]); }
    if(!this.pts.length) this.pts.push([this.t,this.lam(this.t)]);
    this.lonNow=this.pts[this.pts.length-1][1]; },
  setLesson(i){
    this.lesson=clamp(i,0,this.LESSONS.length-1);
    if(this.lesson>=2) JRNL.unlock('copernicus');
    if(this.lesson===this.LESSONS.length-1){ JRNL.unlock('tycho');
      if(!SAVE.data.wanderDone){ SAVE.data.wanderDone=true; SAVE.store(); JOURNEY.celebrate(); } }
    const L=this.LESSONS[this.lesson],N=this.LESSONS.length;
    $('nLessonTag').textContent=L.tag;
    $('nStep').textContent='LESSON '+(this.lesson+1)+' OF '+N;
    $('nLessonName').textContent=L.name;
    $('nLessonBody').innerHTML=L.body;
    $('nLessonHint').innerHTML='<b>TRY IT — </b>'+forTouch(L.hint);
    $('nActBar').innerHTML=this.LESSONS.map((l,k)=>
      '<i class="'+(k===this.lesson?'on':k<this.lesson?'done':'')+'"></i>').join('');
    $('nPrev').disabled=this.lesson===0;
    $('nNext').textContent=this.lesson===N-1?'FINISH ✓':'NEXT ▶';
    this.predicted=!L.predict;
    this.buildPredict(L); this.reset();
    // the payoff control announces itself the moment it becomes the lesson
    if(L.flip&&this.lesson===2) UI.toast(STR.wandFlipLive,'warn'); },
  buildPredict(L){
    const box=$('nPredict'); predWait($('nNext'),!!L.predict);   // predict FIRST: NEXT waits for an answer
    if(!L.predict){ box.classList.remove('on'); return; }
    box.classList.add('on');
    $('nPredictQ').innerHTML=L.predict.q;
    const rv=$('nReveal'); rv.className=''; rv.classList.remove('on');
    const wrap=$('nChoices'); wrap.innerHTML='';
    L.predict.choices.forEach(c=>{
      const b=document.createElement('button'); b.innerHTML=c.t;
      b.onclick=()=>{ AUD.click(); this.predicted=true; predWait($('nNext'),false);
        for(const k of wrap.children){ k.disabled=true; }
        b.classList.add(c.ok?'right':'wrong');
        rv.classList.add('on',c.ok?'good':'bad');
        $('nVerdict').textContent=c.ok?'CALLED IT.':'BETTER:';
        $('nRevealTxt').innerHTML=c.ok?L.predict.good:L.predict.bad; };
      wrap.appendChild(b); }); },
  flip(){ const L=this.LESSONS[this.lesson]; if(!L.flip) return;
    this.stand=this.stand?0:1; this.sawFlip=true; this.syncFlip();
    UI.toast(this.stand?'Standpoint: EARTH — the sky as antiquity read it'
                       :'Standpoint: THE SUN — one loop, two circles','good'); },
  syncFlip(){ const L=this.LESSONS[this.lesson], b=$('nFlip');
    b.disabled=!L.flip;
    b.classList.toggle('live',!!L.flip&&!this.sawFlip);
    $('nFrameVal').textContent=this.stand?'EARTH':'THE SUN'; },

  /* ---------- per-frame ---------- */
  frame(realDt){
    if(!this.running) return;
    const dt=this.SPEEDS[this.speedIdx]*this.DAY*Math.min(realDt,0.08);
    this.t+=dt;
    // log the sky at a fixed cadence, so strip and map are one record sampled once
    const step=this.SAMPLE*this.DAY;
    let guard=0;
    while(this.pts.length&&this.t-this.pts[this.pts.length-1][0]>=step&&guard++<400){
      const last=this.pts[this.pts.length-1], nt=last[0]+step;
      this.pts.push([nt,this.unwrap(last[1],this.lam(nt))]); }
    const cut=this.t-this.KEEPD*this.DAY;
    while(this.pts.length>2&&this.pts[0][0]<cut) this.pts.shift();
    this.lonNow=this.unwrap(this.pts[this.pts.length-1][1],this.lam(this.t));
    this.rate=this.drift(this.t);
    if(this.rate<0) this.sawRetro=true;
    if(this.t>=this.oppTarget) this.sawOpp=true;
    this.blend+=(this.stand-this.blend)*Math.min(1,realDt*4);
    if(Math.abs(this.stand-this.blend)<0.001) this.blend=this.stand;
    const now=performance.now();
    if(now-this.hudAt>120){ this.hud(); this.hudAt=now; }
    this.render(); },

  hud(){
    const t=this.t, T=this.synodic();
    const retro=this.rate<0;
    const dir=$('nDir');
    dir.classList.toggle('retro',retro);
    dir.innerHTML=(retro?'◀ WESTWARD':'EASTWARD ▶')+
      '<small>'+(retro?'RETROGRADE — RUNNING BACKWARDS':'DIRECT — THE USUAL DRIFT')+'</small>';
    const toOpp=(this.nextOpp(t)-t)/this.DAY, sinceOpp=(t-Math.round(t/T)*T)/this.DAY;
    const rows=[
      ['APPARENT LONGITUDE',(((this.lonNow/DEG)%360+360)%360).toFixed(1)+'°'],
      ['DRIFT RATE',(this.rate>=0?'+':'')+this.rate.toFixed(3)+'°/day'],
      ['ELONGATION FROM SUN',this.elong(t).toFixed(0)+'°'],
      ['EARTH–MARS DISTANCE',fmtKm(this.sep(t))],
      ['FROM NEAREST OPPOSITION',(sinceOpp>=0?'+':'')+Math.round(sinceOpp)+' d','rule'],
      ['DAYS TO OPPOSITION',Math.round(toOpp).toLocaleString('en-US')+' d'],
      ['EARTH YEAR',(2*Math.PI/this.EARTH.omega/this.DAY).toFixed(1)+' d','rule'],
      ['MARS YEAR',(2*Math.PI/this.MARS.omega/this.DAY).toFixed(1)+' d'],
      ['OPPOSITION TO OPPOSITION',(T/this.DAY).toFixed(0)+' d · '+(T/this.DAY/30.44).toFixed(1)+' MONTHS'],
    ];
    $('nTable').innerHTML=rows.map(q=>'<tr class="'+(q[2]||'')+'"><td>'+q[0]+'</td><td>'+q[1]+'</td></tr>').join('');
    const G0=this.LESSONS[this.lesson].goal, gEl=$('nGoal');
    if(G0){ const d=G0.done(this); gEl.className=d?'done':'';
      gEl.textContent=(d?'☑ ':'☐ ')+G0.label.toUpperCase(); }
    else { gEl.className=''; gEl.textContent=''; }
    if(this.sawFlip) $('nFlip').classList.remove('live'); },

  /* R14: the horizontal span the lesson card (left) and the readout panel (right) leave
     clear. Both views centre and fit inside it, so Mars can no longer spend half its year
     hidden behind a panel. Measured from the real DOM each render — a collapse (R13), a
     resize or a rotation all just show up in the rects. A panel only counts as furniture
     when it actually sits against its own edge (at phone widths both go full-width and
     the guard falls back to the whole window, which is the slice-2 layout working as
     designed). Headless stubs return degenerate rects and land in the same fallback. */
  clearSpan(){
    let lo=0, hi=this.W;
    const grab=id=>{ const e=$(id); if(!e||!e.getBoundingClientRect) return null;
      const r=e.getBoundingClientRect(); if(!r||!r.width) return null;
      return { left:r.left, right:(typeof r.right==='number')?r.right:r.left+r.width }; };
    const card=r=>r&&(r.right-r.left)<this.W*0.55;
    const L=grab('nLesson'); if(card(L)&&L.left<this.W*0.4&&L.right<this.W*0.7) lo=Math.max(lo,L.right);
    const S=grab('nSide');   if(card(S)&&S.right>this.W*0.6&&S.left>this.W*0.3) hi=Math.min(hi,S.left);
    if(hi-lo<Math.max(220,this.W*0.25)){ lo=0; hi=this.W; }
    return [lo,hi];
  },

  /* ---------- render: two views, one record ---------- */
  render(){
    const g=this.g; if(!g) return;
    const W=this.W,H=this.H;
    this.span=this.clearSpan();
    g.setTransform(this.DPR,0,0,this.DPR,0,0);
    g.fillStyle='#03050c'; g.fillRect(0,0,W,H);
    // on a phone the lesson card docks under the strip (--skyH), so the strip gives up some height
    const skyH=narrowView()?clamp(H*0.19,118,170):clamp(H*0.30,150,232);
    if(skyH!==this.skyH){ this.skyH=skyH; const de=document.documentElement;
      if(de&&de.style&&de.style.setProperty) de.style.setProperty('--skyH',skyH+'px'); }
    this.drawSky(g,W,skyH);
    this.drawMap(g,W,H,skyH); },

  // the star strip: fixed stars behind, Mars's apparent position, and the running track
  drawSky(g,W,skyH){
    const [sl,sr]=this.span||[0,W];
    const ML=Math.max(64,sl+44),MR=Math.max(22,W-sr+12), bandT=22,bandH=54, trT=bandT+bandH+16, trH=skyH-trT-26;
    const iw=W-ML-MR;
    // longitude window: fit the charted history, floor 45° so a 16° reversal reads big
    const t0=this.t-this.TRACKD*this.DAY;
    let lo=this.lonNow, hi=this.lonNow;
    for(const p of this.pts){ if(p[0]<t0) continue; if(p[1]<lo)lo=p[1]; if(p[1]>hi)hi=p[1]; }
    let span=Math.max(hi-lo,45*DEG); const mid=(lo+hi)/2;
    span*=1.14; lo=mid-span/2; hi=mid+span/2;
    const px=l=>ML+(l-lo)/(hi-lo)*iw;
    const py=t=>trT+(this.t-t)/(this.TRACKD*this.DAY)*trH;
    g.save(); g.beginPath(); g.rect(ML,bandT-10,iw,trT+trH-bandT+10); g.clip();
    // fixed stars — seeded once, placed by ecliptic longitude, repeated every 360°
    if(!this.stars){ this.stars=[]; let sd=99;
      const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
      for(let i=0;i<260;i++) this.stars.push([rnd()*360,rnd(),0.3+rnd()*0.7]); }
    const kMin=Math.floor(lo/DEG/360)-1, kMax=Math.ceil(hi/DEG/360)+1;
    for(const s of this.stars){
      for(let k=kMin;k<=kMax;k++){
        const x=px((s[0]+k*360)*DEG); if(x<ML-4||x>W-MR+4) continue;
        g.globalAlpha=s[2]*0.75; g.fillStyle='#cfe0f5';
        const r=s[2]*1.5; g.fillRect(x,bandT+4+s[1]*(bandH-10),r,r); } }
    g.globalAlpha=1;
    // the track: one polyline, coloured red wherever longitude is decreasing
    for(let i=1;i<this.pts.length;i++){
      const a=this.pts[i-1], b=this.pts[i];
      if(b[0]<t0) continue;
      g.strokeStyle=b[1]<a[1]?PC.a('bad',0.95):'rgba(120,190,255,0.7)';
      g.lineWidth=b[1]<a[1]?2.4:1.6;
      g.beginPath(); g.moveTo(px(a[1]),py(a[0])); g.lineTo(px(b[1]),py(b[0])); g.stroke(); }
    // live head of the track + the sky marker, on the same x
    const xn=px(this.lonNow), retro=this.rate<0;
    if(this.pts.length){ const last=this.pts[this.pts.length-1];
      g.strokeStyle=retro?PC.a('bad',0.95):'rgba(120,190,255,0.7)'; g.lineWidth=retro?2.4:1.6;
      g.beginPath(); g.moveTo(px(last[1]),py(last[0])); g.lineTo(xn,trT); g.stroke(); }
    g.strokeStyle=PC.a('amber',0.35); g.setLineDash([2,4]); g.lineWidth=1;
    g.beginPath(); g.moveTo(xn,bandT); g.lineTo(xn,trT+trH); g.stroke(); g.setLineDash([]);
    g.fillStyle=retro?PC.bad:'#ff8a5c';
    g.beginPath(); g.arc(xn,bandT+bandH/2,5.5,0,Math.PI*2); g.fill();
    g.strokeStyle='rgba(255,255,255,0.5)'; g.lineWidth=1; g.stroke();
    g.restore();
    // frame + labels
    g.strokeStyle=PC.a('cyan',0.16); g.lineWidth=1; g.strokeRect(ML,bandT,iw,bandH);
    g.font='9px monospace'; g.fillStyle='rgba(128,149,179,0.85)';
    g.fillText('THE SKY — MARS AGAINST THE FIXED STARS',ML,bandT-7);
    g.fillStyle=retro?PC.bad:PC.amber;
    g.fillText('λ = '+(((this.lonNow/DEG)%360+360)%360).toFixed(1)+'°',Math.min(xn+9,W-MR-64),bandT+bandH/2-9);
    g.fillStyle='rgba(128,149,179,0.6)'; g.textAlign='right';
    g.fillText('NOW',ML-8,trT+4);
    g.fillText('−'+this.TRACKD+' d',ML-8,trT+trH+4);
    g.textAlign='center';
    for(let d=Math.ceil(lo/DEG/10)*10;d*DEG<hi;d+=10){
      const x=px(d*DEG); if(x<ML+12||x>W-MR-12) continue;
      g.fillStyle='rgba(128,149,179,0.4)'; g.fillText((((d%360)+360)%360)+'°',x,skyH-10); }
    g.textAlign='left';
    g.fillStyle='rgba(128,149,179,0.5)';
    g.fillText('TRACK · ECLIPTIC LONGITUDE — MARS’S PLACE ALONG THE SKY’S PATH (MODEL ZERO) · EASTWARD →',ML,trT-6);
    g.strokeStyle=PC.a('cyan',0.12); g.beginPath();
    g.moveTo(0,skyH+0.5); g.lineTo(W,skyH+0.5); g.stroke(); },

  // the overhead map: origin lerps from Sun (blend 0) to Earth (blend 1)
  drawMap(g,W,H,skyH){
    const t=this.t, b=this.blend;
    const [sl,sr]=this.span||[0,W];
    let top=skyH, bot=H;
    if(narrowView()){ const rb=id=>{ const e=$(id); if(!e||!e.getBoundingClientRect) return null;
        const r=e.getBoundingClientRect(); return r&&r.height&&r.height<H*0.8?r:null; };
      const c=rb('nLesson'), sd=rb('nSide');
      if(c) top=Math.max(top,c.top+c.height); if(sd) bot=Math.min(bot,sd.top);
      if(bot-top<140){ top=skyH; bot=H; } }
    const cx=(sl+sr)/2, cy=top+(bot-top)/2-8;
    const viewR=(1.78+1.12*b)*AU;
    const sc=Math.min((sr-sl)*0.92,(bot-top)*0.84)/(2*viewR);
    const [ex,ey]=this.ePos(t), [mx,my]=this.mPos(t);
    const X=(x,y)=>cx+(x-b*ex)*sc, Y=(x,y)=>cy-(y-b*ey)*sc;
    // trails, from the very same sample times the strip charts
    const trail=(pos,style,w)=>{ g.strokeStyle=style; g.lineWidth=w; g.beginPath();
      for(let i=0;i<this.pts.length;i++){ const tt=this.pts[i][0];
        const [px0,py0]=pos(tt), [tex,tey]=this.ePos(tt);
        const sx=cx+(px0-b*tex)*sc, sy=cy-(py0-b*tey)*sc;
        i?g.lineTo(sx,sy):g.moveTo(sx,sy); }
      g.stroke(); };
    trail(tt=>this.ePos(tt),PC.a('cyan',0.30),1.2);          // Earth's path
    if(b>0.02) trail(tt=>[0,0],PC.a('gold',(0.30*b).toFixed(2)),1.1);  // the Sun circling Earth — the Ptolemaic picture
    trail(tt=>this.mPos(tt),b>0.5?PC.a('bad',0.62):PC.a('bad',0.42),b>0.5?1.6:1.2);
    // line of sight Earth → Mars, extended: its direction IS the strip's longitude
    const a=Math.atan2(my-ey,mx-ex), far=3.4*AU;
    g.strokeStyle=this.rate<0?PC.a('bad',0.55):PC.a('amber',0.5);
    g.setLineDash([4,5]); g.lineWidth=1;
    g.beginPath(); g.moveTo(X(ex,ey),Y(ex,ey));
    g.lineTo(X(ex+far*Math.cos(a),ey+far*Math.sin(a)),Y(ex+far*Math.cos(a),ey+far*Math.sin(a)));
    g.stroke(); g.setLineDash([]);
    g.font='9px monospace'; g.fillStyle=this.rate<0?PC.a('bad',0.9):PC.a('amber',0.85);
    const lr=Math.min(far*0.62,viewR*0.78), lx=ex+lr*Math.cos(a), ly=ey+lr*Math.sin(a);
    const los=['LINE OF SIGHT  λ = '+(((this.lonNow/DEG)%360+360)%360).toFixed(1)+'°',
      clamp(X(lx,ly)+6,sl+8,Math.max(sl+8,sr-176)), clamp(Y(lx,ly)-5,skyH+34,H-UI.barClear()-46), g.fillStyle];
    // bodies
    const sun=[X(0,0),Y(0,0)];
    const sg=g.createRadialGradient(sun[0],sun[1],1,sun[0],sun[1],22);
    sg.addColorStop(0,'rgba(255,240,190,0.95)'); sg.addColorStop(0.35,'rgba(255,200,90,0.5)');
    sg.addColorStop(1,'rgba(255,170,60,0)');
    g.fillStyle=sg; g.beginPath(); g.arc(sun[0],sun[1],22,0,Math.PI*2); g.fill();
    g.fillStyle=PC.gold; g.beginPath(); g.arc(sun[0],sun[1],5.5,0,Math.PI*2); g.fill();
    /* labels go through the placer: at a phone's scale "EARTH (YOU)" sat on the Sun and the
       line-of-sight readout on Mars. The three discs are keep-out; the readout places last. */
    LBL.begin(g,W,H);
    for(const [bx,by,br] of [[sun[0],sun[1],7],[X(ex,ey),Y(ex,ey),6],[X(mx,my),Y(mx,my),6]]) LBL.block(bx-br,by-br,bx+br,by+br);
    const dot=(x,y,r,fill,label,lc)=>{ const sx=X(x,y), sy=Y(x,y);
      g.fillStyle=fill; g.beginPath(); g.arc(sx,sy,r,0,Math.PI*2); g.fill();
      g.strokeStyle='rgba(255,255,255,0.45)'; g.lineWidth=1; g.stroke();
      g.fillStyle=lc; g.font='9px monospace';
      LBL.put(label,sx+r+4,sy-r-2,[[sx-r-4,sy-r-2,'r'],[sx+r+4,sy+r+11],[sx-r-4,sy+r+11,'r']]); };
    g.font='9px monospace'; g.fillStyle=PC.a('gold',0.9);
    LBL.put('SUN',sun[0]+9,sun[1]-9,[[sun[0]-9,sun[1]-9,'r'],[sun[0]+9,sun[1]+16],[sun[0]-9,sun[1]+16,'r']]);
    dot(ex,ey,5,PC.cyan,'EARTH  (YOU)',PC.a('cyan',0.95));
    dot(mx,my,4.5,PC.bad,'MARS',PC.a('bad',0.95));
    g.font='9px monospace'; g.fillStyle=los[3]; LBL.put(los[0],los[1],los[2]);
    // captions
    g.font='10px monospace';
    g.fillStyle=b>0.5?PC.a('amber',0.95):PC.a('gold',0.95);
    g.fillText(b>0.5?'STANDPOINT: EARTH — every loop you see is your own motion'
                    :'STANDPOINT: THE SUN — two circles, different speeds, no loops at all',Math.max(18,sl+6),skyH+18);
    // the two caption lines rise clear of the lab's bar by its measured height — on a desktop
    // too, where the full-width bar used to sit on them (barClear is 0 off a phone)
    if(narrowView()) return;              // fine print: it ran off a phone's right edge
    const nb=$('nBar'), bcl=Math.max(UI.barClear(),(nb&&nb.offsetHeight)||0);
    g.font='9px monospace'; g.fillStyle='rgba(128,149,179,0.62)';
    g.fillText('EARTH 1.000 AU / '+(2*Math.PI/this.EARTH.omega/this.DAY).toFixed(1)+' d   ·   '+
      'MARS 1.524 AU / '+(2*Math.PI/this.MARS.omega/this.DAY).toFixed(1)+' d   ·   '+
      'SEPARATION '+fmtKm(this.sep(t)),Math.max(18,sl+6),H-bcl-30);
    g.fillStyle='rgba(128,149,179,0.45)';
    g.fillText('CIRCULAR COPLANAR MODEL ON THE GAME’S OWN RAILS — REAL RADII AND PERIODS. '+
      'THE REAL LOOP OPENS SIDEWAYS BECAUSE MARS’S ORBIT TILTS 1.85° TO OURS.',Math.max(18,sl+6),H-bcl-17); },

  /* ---------- setup ---------- */
  syncSpeed(){ $('nSpeedVal').textContent=this.SPEEDS[this.speedIdx]+' d/s'; },
  resize(){ if(!this.cv) return;
    this.DPR=Math.min(window.devicePixelRatio||1,2);
    this.W=window.innerWidth; this.H=window.innerHeight;
    this.cv.width=this.W*this.DPR; this.cv.height=this.H*this.DPR; },
  build(){
    this.cv=$('wandCv'); this.g=this.cv.getContext('2d');
    $('nDocs').href=DOCS_URL+'#retrograde';
    window.addEventListener('resize',()=>this.resize());
    $('nFlip').onclick=()=>{ AUD.click(); this.flip(); };
    $('nSlow').onclick=()=>{ AUD.click(); this.speedIdx=Math.max(0,this.speedIdx-1); this.syncSpeed(); };
    $('nFast').onclick=()=>{ AUD.click(); this.speedIdx=Math.min(this.SPEEDS.length-1,this.speedIdx+1); this.syncSpeed(); };
    $('nReset').onclick=()=>{ AUD.click(); this.reset(); };
    $('nExit').onclick=()=>{ AUD.click(); this.close(); };
    $('nPrev').onclick=()=>{ AUD.click(); this.setLesson(this.lesson-1); };
    $('nNext').onclick=()=>{ if(predNudge('n')) return; AUD.click(); this.setLesson(this.lesson+1); };
    window.addEventListener('keydown',e=>{
      if(G.mode!=='wander'||e.repeat) return;
      const k=e.key.toLowerCase();
      if(k==='escape'){ this.close(); return; }
      if(k==='v'){ e.preventDefault(); $('nFlip').onclick(); }
      if(k==='.') $('nFast').onclick();
      if(k===',') $('nSlow').onclick();
      if(k==='r') $('nReset').onclick();
      if(k==='n') $('nNext').onclick();
      if(k==='p') $('nPrev').onclick();
    });
    this.syncSpeed();
  },
};

KEP.on=!!SAVE.data.kepler; press($('kepBtn'),KEP.on);
/* The cannon's runtime half. The physics half is up in the extracted region so the headless
   pilots can fly it; this is only the pod and the trigger, and it never touches the integrator.

   A shot is not a startLevel() call. The ball sits AT the muzzle, at rest, with the prediction
   line already drawn to where it would land — so turning the dial re-aims a visible arc before
   you commit anything, which is the whole of Newton's diagram made interactive. FIRE just
   releases it. */
CANNON.arm=function(){
  const L=G.L; if(!L||!L.cannon||!G.S) return;
  const st=L.setup();
  G.S.t=0; G.S.x=st.x; G.S.y=st.y; G.S.vx=st.vx; G.S.vy=st.vy;
  G.S.flags={}; G.S.trail.length=0; G.S.trailAcc=0;
  G.pred=null; G.predAt=-1e9; G.over=null;
  G.rest=true;                       // held at the muzzle until FIRE
};
/* Keep the spent arc so the next shot is drawn against it — that comparison IS the lesson.
   Sampled, not referenced: arm() empties the live trail and a reference would go with it. */
CANNON.stow=function(){
  if(G.S&&G.S.trail.length>3){ const arc=G.S.trail.slice(0,7000);
    arc.km=G.S.flags.down?CANNON.lastKm:null; this.arcs.push(arc);
    if(this.arcs.length>12) this.arcs.shift(); }
};
CANNON.fire=function(){
  const L=G.L; if(!L||!L.cannon) return;
  this.stow(); this.arm();
  G.rest=null; this.shots++; AUD.click(); this.sync();
};
CANNON.sync=function(){
  const on=!!(G.L&&G.L.cannon&&UI.hudOn);
  /* '' rather than 'block': the narrow stylesheet lays this pod out as a flex row, and an
     inline display would outrank it and silently keep the tall desktop form on a phone. */
  $('cannonPod').style.display=on?'':'none';
  if(!on) return;
  $('cannVal').textContent=this.v.toFixed(2)+' km/s';
  $('cannLast').textContent=this.last?('LAST SHOT · '+this.last):'';
};
CANNON.adjust=function(d,coarse){
  if(!(G.L&&G.L.cannon)) return;
  /* INPUT.fine is SHIFT held. Deliberately not fineLatch: the FINE button is hidden on an
     engine-less level, so a latch left on by an earlier mission would be invisible state. */
  const was=this.v; this.nudge(d,coarse===undefined?INPUT.fine:coarse);
  if(this.v===was) return;
  this.stow(); this.arm();           // re-aim: the prediction redraws at the new speed
  AUD.click(); this.sync();
  UI.announce(STR.f('sayMuzzle',{v:this.v.toFixed(2)}));
};
$('cannLess').onclick=e=>CANNON.adjust(-1,!!(e&&e.shiftKey));
$('cannMore').onclick=e=>CANNON.adjust(1,!!(e&&e.shiftKey));
$('cannFire').onclick=()=>{ AUD.init(); CANNON.fire(); };
$('kepBtn').onclick=()=>{ AUD.click(); KEP.toggle(); };
$('nodeAlignBtn').onclick=()=>{ AUD.click(); if(G.node) setLock(G.S.lock==='node'?null:'node'); };
$('nodeClearBtn').onclick=()=>{ AUD.click(); NODE.clear(); };
$('journalBtn').onclick=()=>{ AUD.init(); AUD.click(); JRNL.open('title'); };
$('journalBtn2').onclick=()=>{ AUD.click(); JRNL.open('levels'); };
$('jBackBtn').onclick=()=>{ AUD.click(); JRNL.close(); };
$('holeBtn').onclick=()=>{ AUD.init(); AUD.click(); HOLE.open(); };
$('holeBtn2').onclick=()=>{ AUD.init(); AUD.click(); HOLE.open(); };

// seed act-complete state for saves that predate the celebration — marked without fanfare,
// so JOURNEY.celebrate() only ever cheers an act the player finishes from here on
JOURNEY.ACTS.forEach(x=>{ if(x.beats.every(b=>JOURNEY.isDone(b))) SAVE.data.acts[x.key]=true; });
SAVE.store();

