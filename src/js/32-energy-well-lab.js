/* ============================== ENERGY WELL LAB ==============================
   A standalone teaching mode: the same Newtonian physics (accelAt/rk4/elements)
   rendered as a 3-D gravity well. Height on the surface IS specific potential
   energy PE = -mu/r; the glowing plane is total specific energy E = KE + PE;
   the amber column between them is the kinetic energy. Everything on screen is
   computed from the live state — nothing here is scripted or faked.
   Units: energies are specific (per kilogram). 1 km^2/s^2 == 1 MJ/kg exactly. */

const WELL={
  LAB:{mu:MU_E,rails:[]},         // level-shaped object so accelAt/rk4/adaptDt work unchanged
  ACC:0.012,                      // km/s^2 thruster (~1.2 g) — burns take visible time
  PHI0:-MU_E/R_E,                 // deepest potential: the well's floor, -62.57 MJ/kg
  SPEEDS:[1,5,25,100,500,2000],
  cv:null,g:null,W:0,H:0,DPR:1,
  cam:{yaw:0.55,el:0.52,zoom:1,spin:true},
  S:null, trail:[], dvUsed:0, thrust:0, speedIdx:2,
  lesson:0, showGraph:false, auto:null, msg:'', msgT:-1e9, running:false, rep:null,
  sc:1, ox:0, oy:0, DEPTH:1, Rview:34000, RviewT:34000,

  /* ---------- state helpers ---------- */
  // state vector on an ellipse of given periapsis/apoapsis radius, CCW, starting at pe or ap
  orbState(rp,ra,at){
    const a=(rp+ra)/2;
    if(at==='ap'){ const v=Math.sqrt(MU_E*(2/ra-1/a)); return {x:-ra,y:0,vx:0,vy:-v}; }
    const v=Math.sqrt(MU_E*(2/rp-1/a)); return {x:rp,y:0,vx:0,vy:v};
  },
  circState(r){ return this.orbState(r,r,'pe'); },
  el(){ const S=this.S; return elements(MU_E,S.x,S.y,S.vx,S.vy); },
  zOf(e){ return this.DEPTH*e/(-this.PHI0); },        // energy (MJ/kg) -> world height (km)
  zSurf(r){ return -this.DEPTH*R_E/r; },              // the funnel itself: PE(r) mapped to height

  /* ---------- lessons ----------
     A guided arc from middle-school intuition to real orbital energy. Four acts:
     I  THE BOWL — plain words, no formulas.  II THE TWO ENERGIES — name & measure them.
     III THE SURPRISES — the counter-intuitive results.  IV THE REAL RULES — the deep why.
     Vocabulary is introduced only when the picture has earned it. */
  ACTS:['I · THE BOWL','II · TWO ENERGIES','III · THE SURPRISES','IV · THE REAL RULES'],
  LESSONS:[
    /* ===== ACT I — THE BOWL ===== */
    { act:0, name:'A marble in a bowl',
      body:'Forget space for a second. Picture a marble rolling around the inside of a smooth bowl. '+
           'Roll it fast and it climbs high up the side; near the top it <b class="hot">slows down</b>, '+
           'stops for an instant, then rolls back down and <b class="hot">speeds up</b> again.<br><br>'+
           'This glowing funnel is that bowl — it\'s a map of <b>Earth\'s gravity</b>. Down the middle is '+
           'Earth. The little craft is your marble. It never touches the sides; it just circles, forever, '+
           'because space has nothing to slow it down.',
      hint:'Drag anywhere to look around the bowl. Right now the craft rides one level, going the same speed all the way round — that\'s a circular orbit.',
      setup(){ return this.circState(R_E+900); } },

    { act:0, name:'The trade: height for speed',
      body:'Now the craft is on a stretched, oval path. Watch it climb the wall and fall back, and watch '+
           'the two coloured bars in the ENERGY METER on the right.<br><br>'+
           'As it climbs, the blue <b>height</b> bar grows and the amber <b>moving</b> bar shrinks — it '+
           'trades speed for height. Falling back, the trade runs in reverse. The cyan <b>TOTAL</b> line on '+
           'top <b class="hot">never moves</b>. Nothing is lost; the marble just pours its energy back and '+
           'forth between two buckets.',
      hint:'The amber bar is the craft\'s speed; the blue bar is its height. Their top — the total — stays pinned. Coasting can\'t change it.',
      predict:{ q:'The craft is climbing away from Earth right now. What happens to its <b>moving energy</b> (its speed)?',
        choices:[{t:'It goes up — it\'s escaping, so it speeds up'},
                 {t:'It goes down — climbing costs speed',ok:true},
                 {t:'It stays the same — nothing pushes it'}],
        good:'Right. Climbing spends moving energy to buy height — the amber bar shrinks as the blue one grows.',
        bad:'Look at the meter: as it climbs, the amber (moving) bar shrinks. Climbing <b>costs</b> speed; that energy becomes height.' },
      setup(){ return this.orbState(R_E+500,R_E+30000,'pe'); } },

    /* ===== ACT II — THE TWO ENERGIES ===== */
    { act:1, name:'The two energies have names', tech:true,
      body:'Those two buckets are real physics quantities.<br><br>'+
           'The amber one is <b>kinetic energy</b> — <i>moving</i> energy. Faster = more. '+
           'The blue one is <b>potential energy</b> — <i>stored</i> energy of position, like a raised weight. '+
           'Higher up the well = more.<br><br>'+
           'Their sum is the <b>total energy</b>, and for a coasting craft it is <b class="hot">perfectly '+
           'constant</b>. That single rule — kinetic + potential = constant — explains every orbit you will '+
           'ever see.',
      hint:'The meter now also shows numbers, in MJ per kilogram. Add the amber and blue values: you always get the cyan total.',
      setup(){ return this.orbState(R_E+500,R_E+24000,'pe'); } },

    { act:1, name:'How high can it possibly get?', tech:true,
      body:'The cyan TOTAL line is a hard budget. If the craft turned <i>all</i> its moving energy into '+
           'height, it would rise until height alone equals the total — the <b>ceiling</b>, drawn as a ring '+
           'where the energy plane cuts the funnel.<br><br>'+
           'But it never gets there. The top of the oval (apoapsis) always falls short of the ceiling — '+
           'because even at its highest the craft is still sliding <b class="hot">sideways</b>, and that '+
           'sideways motion is speed it never cashed in for height.',
      hint:'On the meter the ceiling is the TOTAL line; the craft\'s blue bar rises toward it but never reaches it. That gap is its leftover sideways speed.',
      predict:{ q:'Will the craft ever coast all the way up to the <b>ceiling ring</b> on its own?',
        choices:[{t:'Yes — given enough time it drifts up to it'},
                 {t:'No — it\'s always still moving sideways at the top',ok:true},
                 {t:'Only if Earth\'s gravity weakens up there'}],
        good:'Exactly. At the top it still has sideways speed, so some energy stays "moving" — the blue bar can\'t reach the total.',
        bad:'Watch the top of the climb: the craft is still sweeping sideways, so it keeps some moving energy. The ceiling is never reached.' },
      setup(){ return this.orbState(R_E+500,R_E+24000,'pe'); } },

    { act:1, name:'A rocket adds energy', tech:true,
      body:'So far the total never changed. A <b>rocket engine</b> is the one thing that can change it.<br><br>'+
           'Firing <b>prograde</b> (the way you\'re going) pours in kinetic energy and lifts the whole '+
           'cyan line — raising your ceiling, your high point, your whole orbit. Firing <b>retrograde</b> '+
           '(backwards) drains energy and drops the line.<br><br>'+
           'Notice what does <b class="hot">not</b> change: the funnel. Earth\'s gravity is fixed scenery. '+
           'All a rocket does is choose which level you float at inside it.',
      hint:'Hold PROGRADE (W or the button) and watch the cyan TOTAL line climb. Hold RETRO to lower it. The bowl itself never moves.',
      predict:{ q:'You\'re about to fire the engine <b>prograde</b>. On the meter, what moves?',
        choices:[{t:'The whole bowl/funnel rises with you'},
                 {t:'The cyan TOTAL line rises; the bowl stays put',ok:true},
                 {t:'Only the blue height bar, instantly'}],
        good:'Right — the engine lifts your total energy (cyan line). Gravity\'s bowl is fixed; you just move to a higher level in it.',
        bad:'Try it: the funnel doesn\'t budge. The engine raises your TOTAL energy line. Gravity is scenery you can\'t edit.' },
      setup(){ return this.circState(R_E+900); } },

    /* ===== ACT III — THE SURPRISES ===== */
    { act:2, name:'The backwards rule', ref:true, demo:'backwards',
      body:'Here is the thing that breaks everyone\'s brain. Autopilot fires <b>prograde</b> — forward, '+
           'speeding the craft up — then cuts the engine and coasts.<br><br>'+
           'You added speed... yet watch where it ends up: high on the far side, moving '+
           '<b class="hot">slower</b> than it started, taking <b class="hot">longer</b> to go around. '+
           'A forward burn buys altitude, and altitude is paid for in speed. So to move faster in orbit you '+
           'drop <i>lower</i>; to slow down you go <i>higher</i>. Racing drivers hate this. Gravity does not care.',
      hint:'Watch SPEED NOW against SPEED AT START in the panel. The engine sped it up — but up high it\'s slower than it began. Press ↺ to replay.',
      predict:{ q:'After a <b>forward</b> (prograde) burn, the craft coasts up to its new high point. Compared to its original circular speed, up there it will be…',
        choices:[{t:'Faster — we just added speed with the engine'},
                 {t:'Slower — the added energy became height',ok:true},
                 {t:'Exactly the same speed'}],
        good:'Mind = blown, correctly. The burn raised its energy, but by the top almost all of it is height, so it\'s moving slower than it began.',
        bad:'Counter-intuitive but true: at the new high point it\'s SLOWER than its original circular speed. The engine\'s energy turned into height, not lasting speed.' },
      setup(){ this.auto={mode:'backwards',stage:0}; return this.circState(R_E+900); } },

    { act:2, name:'Where you burn matters — Oberth', tech:true,
      body:'Fuel is not worth the same everywhere. The energy a burn adds is '+
           '<b>speed you already have × speed you add</b> — so the faster you\'re already going, the more '+
           'each second of engine buys.<br><br>'+
           'And you go fastest <b class="hot">deep in the well</b>, at the low point. A burn there is worth '+
           'far more than the identical burn up high. This is the <b>Oberth effect</b>, and it is why every '+
           'real trip to the Moon or Mars lights its big engine at the bottom of the dive.',
      hint:'Coast and watch "1 m/s BUYS" in the panel swing as speed changes. Burn low, then reset and burn high — compare how far the ceiling jumps.',
      setup(){ return this.orbState(R_E+400,R_E+30000,'pe'); } },

    { act:2, name:'Breaking free', tech:true,
      body:'What if you keep firing? The cyan line rises toward the rim of the well, where total energy '+
           '= 0. Reach it and something wonderful happens: the funnel <b class="hot">never rises to meet '+
           'you</b>. No ceiling, no high point, no coming back. You have <b>escaped</b>.<br><br>'+
           'That takes about <b>1.4×</b> circular speed (√2, to be exact). Anything left over above the rim '+
           'is the energy you carry to other planets — mission planners call it C3.',
      hint:'Hold PROGRADE until the TOTAL line reaches the top of the meter. The ceiling ring vanishes and the panel reads ESCAPE.',
      predict:{ q:'Roughly how much faster than a circular orbit must you go to escape Earth completely?',
        choices:[{t:'About 10× faster'},
                 {t:'About 1.4× faster (√2)',ok:true},
                 {t:'Twice as fast, exactly'}],
        good:'Yes — just √2 ≈ 1.4× circular speed. Escape is surprisingly close to the orbit you\'re already in.',
        bad:'It\'s only √2 ≈ 1.4× circular speed. Escape isn\'t far above orbital speed — that\'s why probes leave Earth so readily.' },
      setup(){ return this.circState(R_E+400); } },

    /* ===== ACT IV — THE REAL RULES ===== */
    { act:3, name:'Why doesn\'t it just fall in?', tech:true, graph:true,
      body:'Gravity only ever pulls <i>inward</i>. So why is there a low point at all — why doesn\'t the '+
           'craft spiral into Earth?<br><br>'+
           'Because spinning motion resists being squeezed inward. Fold that resistance into the well and '+
           'you get the real curve physicists use: the <b>effective potential</b>, drawn bottom-left. It\'s '+
           'a <b class="hot">valley</b>, not a funnel. Your energy line cuts its two walls at exactly the '+
           'low and high points of the orbit. A circular orbit sits right at the bottom of the valley.',
      hint:'The inner wall of the valley is that "sideways motion resists falling in" — the honest reason orbits are stable instead of suicidal.',
      setup(){ return this.orbState(R_E+600,R_E+22000,'pe'); } },

    { act:3, name:'You\'ve been doing this all along', tech:true, demo:'hohmann',
      body:'One last flight. Autopilot runs the classic climb to a high circular orbit — the same manoeuvre '+
           'behind real satellites and every transfer in this game:<br><br>'+
           '<b>1.</b> A burn at the bottom lifts the TOTAL line until the ceiling reaches the target height.<br>'+
           '<b>2.</b> A long, silent coast up the wall — trading speed for height.<br>'+
           '<b>3.</b> A second burn at the top to settle onto the new level, circular again.<br><br>'+
           'Two shoves and a glide. You now understand orbits the way an engineer does: not as magic, but '+
           'as <b class="hot">energy, borrowed and repaid inside a well</b>.',
      hint:'Watch the meter, not the ship: two upward steps of the cyan line with a coast between. Press ↺ to fly it again.',
      setup(){ this.auto={mode:'hohmann',stage:0,target:42164}; return this.circState(R_E+400); } },
  ],

  /* ---------- lifecycle ---------- */
  open(from){
    this.from=from||null;                    // 'journey' routes close() back to the Journey
    if(!this.cv){ this.build(); }
    G.mode='well'; INPUT.thrust=false; AUD.thrust(false);
    UI.showHud(false); UI.showScreen('wellScreen');
    this.resize(); this.setLesson(this.lesson); this.running=true;
  },
  close(){ this.running=false; this.thrust=0;
    if(this.rep){ this.rep=null;
      if(this.from==='result'){ this.from=null;
        /* the exit returns whence it came (the WAND.close() `from` pattern): the result
           card is still the player's context, mode and HUD restored with it */
        G.mode='over'; UI.showHud(true); UI.showScreen('resultScreen');
        RPL.stop(); RPL.draw(RPL.dur());
        return; } }
    if(this.from==='journey'){ this.from=null; JOURNEY.open(); return; }
    G.mode='title'; UI.showScreen('titleScreen'); if(!G.demo) startDemo(); },

  /* ---------- SEE IT IN THE WELL (Payoff P3 — Reach slice 4's B2) ----------
     A finished mission's schedule, re-flown ONCE through flyRecording (the game's own
     integrator from the level's own setup() — never a stored path from anywhere else),
     kept as a dense record of true integrator states, and played back into the lab's S.
     Everything downstream — el(), the meter, the plane, the column, fitR — reads S exactly
     as it does in a lesson, so the marble IS the mission.

     Conventions, stated: (1) the well is the LAB's well — Earth's, floor at
     PHI0 = −μE/R_E, energies specific — so the button offers itself only on Earth-central
     engine missions. L12 rides the Sun's well: against the Sun's surface-anchored floor its
     whole transfer is a ~0.05% sliver of the meter, a lie of flatness, so it gets no
     button (UI.buildReplay). (2) Playback HOLDS the latest integrator state rather than
     interpolating between states: an interpolated chord near periapsis invents ~0.002 MJ/kg
     of energy, which is 20× the meter's own "engine on" threshold — held states keep the
     coasting TOTAL locked to integrator precision. (3) A third body's work (the Moon on
     L8–L11) shows as TOTAL moving with no burn; the card says so, and the lock note names
     it rather than blaming an engine that is not lit. */
  REP_SECS:26,                  // one full mission replays in ~26 s at 1×
  buildReplay(L,rec){
    if(!rec||!rec.segs||!rec.segs.length) return null;
    const ts=[],xs=[],ys=[],vxs=[],vys=[];
    const gap=Math.max(rec.tEnd/1600,1e-6);
    let last=-1e9,maxR=0;
    const keep=s=>{ ts.push(s.t); xs.push(s.x); ys.push(s.y); vxs.push(s.vx); vys.push(s.vy);
      last=s.t; const r=hyp(s.x,s.y); if(r>maxR) maxR=r; };
    // every burning substep is kept — the TOTAL line's kicks are the whole point
    const S=flyRecording(L,rec,(s,tv)=>{ if(tv||s.t-last>=gap) keep(s); });
    if(ts.length<2||!isFinite(S.x)) return null;
    if(S.t>last) keep(S);
    return {L:L,rec:rec,ts:ts,xs:xs,ys:ys,vxs:vxs,vys:vys,maxR:maxR,
      tEnd:Math.min(rec.tEnd,S.t),cur:0,mult:1,done:false};
  },
  /* The latest true state at or before t — held, not interpolated (see convention 2). */
  repAt(t){
    const p=this.rep, ts=p.ts, n=ts.length;
    if(t<=ts[0]) return {x:p.xs[0],y:p.ys[0],vx:p.vxs[0],vy:p.vys[0]};
    if(t>=ts[n-1]) return {x:p.xs[n-1],y:p.ys[n-1],vx:p.vxs[n-1],vy:p.vys[n-1]};
    let lo=0,hi=n-1;
    while(hi-lo>1){ const m=(lo+hi)>>1; if(ts[m]<=t) lo=m; else hi=m; }
    return {x:p.xs[lo],y:p.ys[lo],vx:p.vxs[lo],vy:p.vys[lo]};
  },
  repDv(t){
    const p=this.rep; let dv=0;
    for(const s of p.rec.segs){ if(t<=s.t0) break;
      dv+=p.L.accel*(s.fine?0.1:1)*(Math.min(t,s.t1)-s.t0); }
    return dv;
  },
  repBurning(t){ return this.rep.rec.segs.some(s=>t>=s.t0&&t<s.t1); },
  openReplay(L,rec,from){
    const rep=this.buildReplay(L,rec);
    if(!rep) return false;
    if(!this.cv){ this.build(); }
    this.from=from||null;
    G.mode='well'; INPUT.thrust=false; AUD.thrust(false);
    UI.showHud(false); UI.showScreen('wellScreen');
    this.resize();
    this.rep=rep;
    this.repCard(L,rec);
    this.repReset();
    this.running=true;
    return true;
  },
  repCard(L,rec){
    $('wLessonTag').textContent=STR.wellRepTag;
    $('wStep').textContent=STR.wellRepStep;
    $('wLessonName').textContent=missionTag(L)+' · '+L.name;
    const third=L.rails.filter(b=>b.mu).map(b=>b.name).join(' + ');
    $('wLessonBody').innerHTML=STR.f('wellRepBody',{n:rec.segs.length,
      dv:(rec.dv!==undefined&&rec.dv!==null?rec.dv:0).toLocaleString('en-US')})
      +(third?'<br><br>'+STR.f('wellRepThird',{name:third}):'')
      +(L.drag?'<br><br>'+STR.wellRepDrag:'');
    $('wLessonHint').innerHTML='<b>WATCH — </b>'+STR.wellRepHint;
    $('wActBar').innerHTML='';
    $('wPredict').classList.remove('on');
    // lesson navigation has no meaning inside a replay; EXIT and ↺ are the controls
    $('wPrev').style.display='none'; $('wNext').style.display='none';
    $('wLinkBtn').style.display='none';
  },
  repReset(){
    const p=this.rep;
    p.cur=0; p.done=false;
    this.auto=null; this.ref=null;
    const s=this.repAt(0);
    this.S={t:0,x:s.x,y:s.y,vx:s.vx,vy:s.vy};
    this.trail.length=0; this.dvUsed=0; this.thrust=0;
    this.msg=''; this.ePrev=this.el().eps;
    $('wMeterSub').textContent=STR.wellRepMeterSub;
    const o=this.el();
    this.Rview=this.RviewT=this.fitR(o);
    this.syncSpeed(); this.setThrustBtns();
  },
  repStep(realDt){
    const p=this.rep, S=this.S;
    if(p.done) return;
    p.cur=Math.min(p.cur+realDt*(p.tEnd/this.REP_SECS)*p.mult,p.tEnd);
    const s=this.repAt(p.cur);
    S.t=p.cur; S.x=s.x; S.y=s.y; S.vx=s.vx; S.vy=s.vy;
    this.thrust=this.repBurning(p.cur)?1:0;
    this.dvUsed=this.repDv(p.cur);
    if(p.cur>=p.tEnd){ p.done=true; this.thrust=0; this.say(STR.wellRepDone); }
  },

  setLesson(i){
    // entering a lesson always leaves any replay: give the card its nav back
    this.rep=null;
    $('wPrev').style.display=''; $('wNext').style.display=''; $('wLinkBtn').style.display='';
    this.lesson=clamp(i,0,this.LESSONS.length-1);
    if(this.lesson===6) JRNL.unlock('oberth');
    if(this.lesson===this.LESSONS.length-1){ JRNL.unlock('noether');
      if(!SAVE.data.wellDone){ SAVE.data.wellDone=true; SAVE.store(); JOURNEY.celebrate(); } }
    const L=this.LESSONS[this.lesson], N=this.LESSONS.length;
    $('wLessonTag').textContent='ACT '+this.ACTS[L.act];
    $('wStep').textContent='LESSON '+(this.lesson+1)+' OF '+N;
    $('wLessonName').textContent=L.name;
    $('wLessonBody').innerHTML=L.body;
    $('wLessonHint').innerHTML='<b>TRY IT — </b>'+forTouch(L.hint);
    // act progress bar: one pip per lesson, tinted by act, filled up to current
    $('wActBar').innerHTML=this.LESSONS.map((l,k)=>
      '<i class="'+(k===this.lesson?'on':k<this.lesson?'done':'')+'"></i>').join('');
    $('wPrev').disabled=this.lesson===0;
    $('wNext').textContent=this.lesson===N-1?'FINISH ✓':'NEXT ▶';
    this.showGraph=!!L.graph;
    press($('wGraph'),this.showGraph);
    this.buildPredict(L);
    this.reset();
  },
  buildPredict(L){
    const box=$('wPredict'); predWait($('wNext'),!!L.predict);   // predict FIRST: NEXT waits for an answer
    if(!L.predict){ box.classList.remove('on'); return; }
    box.classList.add('on');
    $('wPredictQ').innerHTML=L.predict.q;
    const rv=$('wReveal'); rv.className=''; rv.classList.remove('on');
    const wrap=$('wChoices'); wrap.innerHTML='';
    L.predict.choices.forEach((c,idx)=>{
      const b=document.createElement('button'); b.innerHTML=c.t;
      b.onclick=()=>this.answerPredict(idx);
      wrap.appendChild(b);
    });
  },
  answerPredict(idx){
    const L=this.LESSONS[this.lesson]; if(!L.predict) return;
    const btns=$('wChoices').children, P=L.predict;
    for(let i=0;i<btns.length;i++){ btns[i].disabled=true;
      if(P.choices[i].ok) btns[i].classList.add('right');
      else if(i===idx) btns[i].classList.add('wrong'); }
    const ok=!!P.choices[idx].ok; predWait($('wNext'),false);
    const rv=$('wReveal'); rv.className='on '+(ok?'good':'bad');
    $('wVerdict').textContent=ok?'✓ Correct.':'✗ Not quite.';
    $('wRevealTxt').innerHTML=ok?P.good:P.bad;
    AUD.blip(ok?720:300,0.12,ok?'triangle':'sine',0.05);
  },
  reset(){
    if(this.rep){ this.repReset(); return; }
    const L=this.LESSONS[this.lesson];
    this.auto=null; this.ref=null;
    const st=L.setup.call(this);
    this.S={t:0,x:st.x,y:st.y,vx:st.vx,vy:st.vy};
    this.trail.length=0; this.dvUsed=0; this.thrust=0;
    this.speedIdx=2; this.msg=''; this.ePrev=this.el().eps;
    if(L.ref){ const o=this.el(); this.ref={v0:o.v,r0:o.r,ra0:o.ra}; }
    $('wMeterSub').textContent=L.tech?'the same trade, now with physics units':'watch these two trade as the craft moves';
    const o=this.el();
    this.Rview=this.RviewT=this.fitR(o);
    this.syncSpeed(); this.setThrustBtns();
  },
  // Frame the well so the energy plane always cuts the funnel wall rather than floating
  // outside it — that intersection is the whole point of the picture. Near escape the
  // ceiling runs away to infinity, so fall back to a multiple of apoapsis.
  fitR(o){
    // a replayed moonshot reaches ~400,000 km; the lesson cap would strand the marble
    // beyond the funnel's rim, so a replay widens the cap to its own flight
    const cap=this.rep?Math.max(300000,this.rep.maxR*1.2):300000;
    if(o.eps>=0||o.ra===null||!isFinite(o.ra)) return clamp(o.r*1.8,2.4*R_E,cap);
    return clamp(Math.min(-MU_E/o.eps*1.18,o.ra*2.2),2.4*R_E,cap);
  },
  // label with a backing plate so scene text stays readable over the lit surface
  tag(text,x,y,col,align){
    const g=this.g, w=g.measureText(text).width, h=13;
    const lx=align==='right'?x-w:x;
    g.fillStyle='rgba(4,7,14,.72)'; g.fillRect(lx-5,y-10,w+10,h);
    g.fillStyle=col; g.textAlign='left'; g.fillText(text,lx,y);
  },
  say(m){ this.msg=m; this.msgT=this.S?this.S.t:0; this.msgWall=performance.now(); },

  /* ---------- simulation ---------- */
  update(realDt){
    const S=this.S; if(!S) return;
    if(this.rep){ this.repStep(realDt); }
    else {
      if(this.auto) this.autoPilot();
      let simT=realDt*this.SPEEDS[this.speedIdx], n=0;
      while(simT>1e-9 && n<700){
        let h=adaptDt(this.LAB,S.x,S.y,S.t,0.015);
        if(this.thrust) h=Math.min(h,0.4);
        h=Math.min(h,simT);
        let th=null;
        if(this.thrust){
          const v=hyp(S.vx,S.vy)||1e-9, s=this.ACC*this.thrust;
          th=[S.vx/v*s, S.vy/v*s];
          this.dvUsed+=this.ACC*h;
        }
        const r=rk4(this.LAB,[S.x,S.y,S.vx,S.vy],S.t,h,th);
        S.x=r[0]; S.y=r[1]; S.vx=r[2]; S.vy=r[3]; S.t+=h;
        simT-=h; n++;
        if(hyp(S.x,S.y)<R_E) break;
      }
      const rr=hyp(S.x,S.y);
      if(rr<R_E){ this.say('IMPACT — the floor of the well is the ground.'); this.reset(); return; }
      if(rr>900000){ this.say('Gone for good. E ≥ 0 means there is no coming back.'); this.reset(); return; }
    }
    // trail
    const last=this.trail[this.trail.length-1];
    if(!last||hyp(S.x-last[0],S.y-last[1])>this.Rview/320){
      this.trail.push([S.x,S.y]); if(this.trail.length>900) this.trail.shift();
    }
    // camera framing follows the orbit, smoothly
    const o=this.el();
    this.RviewT=this.fitR(o);
    this.Rview+=(this.RviewT-this.Rview)*Math.min(1,realDt*0.9);
    if(this.cam.spin) this.cam.yaw+=realDt*0.075;
  },
  autoPilot(){
    const S=this.S, a=this.auto, o=this.el();
    const pace=i=>{ if(this.speedIdx!==i){ this.speedIdx=i; this.syncSpeed(); } };
    const vr=(S.x*S.vx+S.y*S.vy)/o.r;                   // radial velocity: zero exactly at an apsis
    if(a.mode==='backwards'){ this.autoBackwards(a,o,vr,pace); this.setThrustBtns(); return; }
    if(a.stage===0){ this.thrust=1; pace(2);            // burn 1: slow enough to watch the plane climb
      if(o.ra!==null&&o.ra>=a.target){ this.thrust=0; a.stage=1;
        this.say('STEP 1 — plane lifted: the ceiling now reaches GEO. Engine off; coast up the wall.'); } }
    else if(a.stage===1){                               // coast: 5 h of climb, compressed
      this.thrust=0;
      // near an apsis r(t) is parabolic, so time-to-apoapsis ~= vr / (mu/r^2)
      const tToAp=vr*o.r*o.r/MU_E;
      const vAp=Math.sqrt(Math.max(0,MU_E*(2/o.ra-2/(o.rp+o.ra))));
      const tBurn=Math.max(0,(Math.sqrt(MU_E/o.ra)-vAp)/this.ACC);
      pace(tToAp<tBurn*3?2:5);                          // slow the clock down on final approach
      if(vr<=0||tToAp<=tBurn/2){ a.stage=2;             // start early so the burn straddles apoapsis
        this.say('STEP 2 — at apoapsis, slow and high. Second burn lifts the plane onto the GEO contour.'); } }
    else if(a.stage===2){ this.thrust=1; pace(2);
      // circularize: burn until speed reaches circular speed *here*. Monotonic, so it cannot be
      // stepped over the way an eccentricity threshold or an e-minimum test can.
      if(o.v>=Math.sqrt(MU_E/o.r)){ this.thrust=0; a.stage=3; pace(4);
        this.say('CIRCULAR AT GEO — plane and funnel contour now match. Δv '+Math.round(this.dvUsed*1000)+' m/s.'); } }
    else this.thrust=0;
    this.setThrustBtns();
  },
  // "backwards rule" demo: a short prograde burn from a circular orbit, then coast to the far
  // side. The punchline lands when the craft is high and MEASURABLY slower than it started.
  autoBackwards(a,o,vr,pace){
    const target=(this.ref?this.ref.r0:R_E+900)*2.4;
    if(a.stage===0){ this.thrust=1; pace(2);
      if(o.ra!==null&&o.ra>=target){ this.thrust=0; a.stage=1;
        this.say('Engine off. You just sped UP. Now coast to the far side and watch the speed…'); } }
    else if(a.stage===1){ this.thrust=0;
      const tToAp=vr*o.r*o.r/MU_E;
      pace(tToAp<600?2:5);
      if(vr<=0){ a.stage=2;
        const slower=this.ref?(this.ref.v0-o.v):0;
        this.say('At the top: '+o.v.toFixed(2)+' km/s — '+slower.toFixed(2)+' km/s SLOWER than you started. Forward burn → higher AND slower.'); } }
    else { this.thrust=0; pace(3); }               // keep coasting so the loop repeats
  },

  /* ---------- projection ---------- */
  // camera: yaw about the vertical axis, elevation above the orbital plane; orthographic.
  proj(x,y,z){
    const c=Math.cos(this.cam.yaw), s=Math.sin(this.cam.yaw);
    const X=x*c-y*s, Y=x*s+y*c;
    const ce=Math.cos(this.cam.el), se=Math.sin(this.cam.el), k=this.sc;
    return [this.ox+X*k, this.oy-(Y*se+z*ce)*k, Y*ce-z*se];
  },
  setView(){
    const el=this.cam.el, ce=Math.cos(el), se=Math.sin(el);
    this.DEPTH=0.85*this.Rview;
    // Once past escape the energy plane climbs without limit, so pin it to a ceiling and
    // flag it — better an honest "off scale" marker than a plane drawn outside the window.
    const zRaw=this.zOf(this.el().eps), zMax=this.DEPTH*0.40;
    this.zEclip=zRaw>zMax; this.zEd=Math.min(zRaw,zMax);
    const topZ=Math.max(0,this.zEd);
    const wFit=0.44*this.W/this.Rview;
    const hFit=0.78*this.H/((this.DEPTH+topZ)*ce+1.6*this.Rview*se);
    this.sc=Math.min(wFit,hFit)*this.cam.zoom;
    this.ox=this.W*0.5;
    const top=-(this.Rview*se+topZ*ce)*this.sc, bot=Math.max(this.DEPTH*ce,this.Rview*se)*this.sc;
    this.oy=this.H*0.50-(top+bot)/2;
  },

  /* ---------- render ---------- */
  frame(realDt){
    if(this.running) this.update(realDt);
    this.setView(); this.draw(); this.updatePanel();
  },
  draw(){
    const g=this.g, W=this.W, H=this.H, S=this.S;
    g.setTransform(this.DPR,0,0,this.DPR,0,0);
    const bg=g.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,'#050a14'); bg.addColorStop(1,'#02040a');
    g.fillStyle=bg; g.fillRect(0,0,W,H);
    const o=this.el(), E=o.eps, r=o.r;

    /* --- funnel mesh --- */
    const NR=20, NT=44, rmin=R_E, rmax=this.Rview;
    const rad=[], vx=[], vy=[], vd=[];
    for(let i=0;i<=NR;i++) rad.push(rmin*Math.pow(rmax/rmin,i/NR));
    for(let i=0;i<=NR;i++){ const ri=rad[i], zi=this.zSurf(ri);
      for(let j=0;j<NT;j++){ const th=j/NT*Math.PI*2;
        const p=this.proj(ri*Math.cos(th),ri*Math.sin(th),zi);
        const k=i*NT+j; vx[k]=p[0]; vy[k]=p[1]; vd[k]=p[2]; } }
    const quads=[];
    for(let i=0;i<NR;i++) for(let j=0;j<NT;j++){
      const j2=(j+1)%NT, a=i*NT+j, b=i*NT+j2, c=(i+1)*NT+j2, d=(i+1)*NT+j;
      quads.push([(vd[a]+vd[b]+vd[c]+vd[d])*0.25,a,b,c,d,i,j]);
    }
    quads.sort((p,q)=>q[0]-p[0]);
    const cyaw=Math.cos(this.cam.yaw), syaw=Math.sin(this.cam.yaw);
    const LX=-0.42,LY=-0.30,LZ=0.85;
    for(const q of quads){
      const i=q[5], j=q[6];
      const rm=(rad[i]+rad[i+1])*0.5, thm=(j+0.5)/NT*Math.PI*2;
      const slope=this.DEPTH*R_E/(rm*rm);                 // d(height)/dr of the funnel wall
      let nx=-slope*Math.cos(thm), ny=-slope*Math.sin(thm), nz=1;
      const NX=nx*cyaw-ny*syaw, NY=nx*syaw+ny*cyaw;
      const inv=1/Math.hypot(NX,NY,nz);
      const sh=clamp((NX*LX+NY*LY+nz*LZ)*inv,0,1);
      const t=0.12+0.88*sh;
      g.fillStyle='rgb('+Math.round(9+40*t)+','+Math.round(20+64*t)+','+Math.round(36+92*t)+')';
      g.beginPath(); g.moveTo(vx[q[1]],vy[q[1]]); g.lineTo(vx[q[2]],vy[q[2]]);
      g.lineTo(vx[q[3]],vy[q[3]]); g.lineTo(vx[q[4]],vy[q[4]]); g.closePath(); g.fill();
    }
    // contour rings (lines of equal potential) + radial spokes
    g.lineWidth=1;
    for(let i=0;i<=NR;i++){
      const major=(i%4===0);
      g.strokeStyle=major?PC.a('cyan',.20):PC.a('cyan',.085);
      g.beginPath();
      for(let j=0;j<=NT;j++){ const k=i*NT+(j%NT); j?g.lineTo(vx[k],vy[k]):g.moveTo(vx[k],vy[k]); }
      g.stroke();
    }
    g.strokeStyle=PC.a('cyan',.075);
    for(let j=0;j<NT;j+=2){ g.beginPath();
      for(let i=0;i<=NR;i++){ const k=i*NT+j; i?g.lineTo(vx[k],vy[k]):g.moveTo(vx[k],vy[k]); }
      g.stroke(); }
    // Earth capping the bottom of the funnel
    (()=>{ const zb=this.zSurf(R_E); g.beginPath();
      for(let j=0;j<=NT;j++){ const th=j/NT*Math.PI*2;
        const p=this.proj(R_E*Math.cos(th),R_E*Math.sin(th),zb); j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); }
      g.closePath();
      const c0=this.proj(0,0,zb);
      const gr=g.createRadialGradient(c0[0]-6,c0[1]-4,1,c0[0],c0[1],Math.max(8,R_E*this.sc*1.2));
      gr.addColorStop(0,'#3d7fb8'); gr.addColorStop(.6,'#1d4a72'); gr.addColorStop(1,'#0e2740');
      g.fillStyle=gr; g.fill();
      g.strokeStyle='rgba(120,190,255,.5)'; g.lineWidth=1; g.stroke(); })();

    /* --- trail on the surface --- */
    if(this.trail.length>1){
      // one stroke per fade bucket, not per segment — the trail runs to ~900 points
      const n=this.trail.length, BK=20;
      g.lineWidth=1.6; g.lineJoin='round';
      let bucket=-1;
      for(let i=0;i<n;i++){
        const p=this.trail[i], q=this.proj(p[0],p[1],this.zSurf(hyp(p[0],p[1])));
        const b=Math.min(BK-1,Math.floor(i/n*BK));
        if(b!==bucket){
          if(bucket>=0) g.stroke();
          bucket=b; g.strokeStyle=PC.a('cyan',(0.10+0.55*(b+0.5)/BK).toFixed(3));
          g.beginPath(); g.moveTo(q[0],q[1]);
        } else g.lineTo(q[0],q[1]);
      }
      g.stroke();
    }

    /* --- reference ring: the orbit this lesson started from, for a visible comparison --- */
    if(this.ref&&this.ref.r0<rmax){
      const rr=this.ref.r0, zr=this.zSurf(rr);
      g.setLineDash([5,5]); g.lineWidth=1.3; g.strokeStyle=PC.a('gold',.45);
      g.beginPath();
      for(let j=0;j<=64;j++){ const th=j/64*Math.PI*2;
        const p=this.proj(rr*Math.cos(th),rr*Math.sin(th),zr); j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); }
      g.closePath(); g.stroke(); g.setLineDash([]);
      const back=Math.PI/2-this.cam.yaw, lp=this.proj(rr*Math.cos(back),rr*Math.sin(back),zr);
      this.tag('start orbit',lp[0]+8,lp[1]-4,PC.a('gold',.7));
    }

    /* --- escape level: PE = 0, the plane you must reach to leave for good --- */
    const rEsc=rmax*1.04;
    g.setLineDash([6,5]); g.lineWidth=1; g.strokeStyle='rgba(140,165,200,.42)';
    g.beginPath();
    for(let j=0;j<=90;j++){ const th=j/90*Math.PI*2;
      const p=this.proj(rEsc*Math.cos(th),rEsc*Math.sin(th),0); j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); }
    g.closePath(); g.stroke(); g.setLineDash([]);

    /* --- total-energy plane: the waterline of the well --- */
    const bound=E<0;
    const rCeil=bound?Math.min(-MU_E/E,rEsc):rEsc;
    const zE=this.zEd;
    g.beginPath();
    for(let j=0;j<=90;j++){ const th=j/90*Math.PI*2;
      const p=this.proj(rCeil*Math.cos(th),rCeil*Math.sin(th),zE); j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]); }
    g.closePath();
    g.fillStyle=bound?PC.a('cyan',.11):PC.a('good',.06);
    g.fill();
    g.strokeStyle=bound?PC.a('cyan',.8):PC.a('good',.85);
    g.lineWidth=1.8; g.stroke();

    /* --- kinetic-energy column: surface up to the plane --- */
    const zS=this.zSurf(r);
    const pTop=this.proj(S.x,S.y,zE), pBot=this.proj(S.x,S.y,zS);
    g.lineWidth=3.2; g.shadowColor=PC.a('amber',.65); g.shadowBlur=11;
    if(!bound){
      // above the escape level the column is energy you keep at infinity: C3
      const pEsc=this.proj(S.x,S.y,0);
      g.strokeStyle=PC.a('amber',.85);
      g.beginPath(); g.moveTo(pBot[0],pBot[1]); g.lineTo(pEsc[0],pEsc[1]); g.stroke();
      g.strokeStyle=PC.a('good',.9); g.shadowColor=PC.a('good',.6);
      g.beginPath(); g.moveTo(pEsc[0],pEsc[1]); g.lineTo(pTop[0],pTop[1]); g.stroke();
    }else{
      g.strokeStyle=PC.a('amber',.85);
      g.beginPath(); g.moveTo(pBot[0],pBot[1]); g.lineTo(pTop[0],pTop[1]); g.stroke();
    }
    g.shadowBlur=0;

    /* --- the craft --- */
    g.beginPath(); g.arc(pBot[0],pBot[1],5,0,7); g.fillStyle='#ffd9a0'; g.fill();
    g.strokeStyle=PC.a('amber',.9); g.lineWidth=1.4;
    g.beginPath(); g.arc(pBot[0],pBot[1],9,0,7); g.stroke();
    if(this.thrust){ g.fillStyle=PC.a('amber',.9);
      g.beginPath(); g.arc(pBot[0],pBot[1],13+Math.sin(performance.now()/60)*2,0,7); g.globalAlpha=.35; g.fill(); g.globalAlpha=1; }

    /* --- scene labels --- */
    g.font='10.5px '+MONOF; g.textAlign='left';
    const back=Math.PI/2-this.cam.yaw;                    // world angle that projects farthest back
    const side=(a,rr,zz)=>this.proj(rr*Math.cos(a),rr*Math.sin(a),zz);
    const lp=side(back,rCeil,zE);
    this.tag((bound?'TOTAL ENERGY  ':'ESCAPE · TOTAL ENERGY  +')+E.toFixed(2)+' MJ/kg'+(this.zEclip?'  ▲ off scale':''),
             lp[0]+9,lp[1]-5,bound?PC.cyan:PC.good);
    if(bound) this.tag('ceiling r = −μ/E = '+fmtKm(rCeil),lp[0]+9,lp[1]+9,PC.a('cyan',.62));
    else this.tag('C3 = '+(2*E).toFixed(2)+' km²/s² kept at infinity',lp[0]+9,lp[1]+9,PC.a('good',.7));
    const ep=side(back,rEsc,0);
    this.tag('PE = 0 · escape level (r = ∞)',ep[0]+9,ep[1]-4,'rgba(150,172,205,.75)');
    // anchor KE at the top of the column and PE at its foot: near apoapsis the column
    // collapses to nothing and midpoint-anchored labels would sit on top of each other
    this.tag('KINETIC  '+(o.v*o.v/2).toFixed(2)+' MJ/kg',pTop[0]+12,pTop[1]+3,PC.amber);
    this.tag('POTENTIAL  '+(-MU_E/r).toFixed(2)+' MJ/kg',pBot[0]+12,pBot[1]+20,'rgba(126,162,216,.95)');

    /* --- effective-potential cross-section --- */
    if(this.showGraph&&W>900) this.drawGraph(o);

    /* --- transient message --- */
    if(this.msg){
      const age=(performance.now()-this.msgWall)/1000;
      if(age<7){ g.globalAlpha=clamp(Math.min(age*3,(7-age)*1.2),0,1);
        g.textAlign='center'; g.font='12px '+MONOF;
        const tw=g.measureText(this.msg).width;
        g.fillStyle='rgba(13,20,34,.94)';
        g.fillRect(W/2-tw/2-14,H-150,tw+28,28);
        g.strokeStyle=PC.a('amber',.5); g.lineWidth=1;
        g.strokeRect(W/2-tw/2-14,H-150,tw+28,28);
        g.fillStyle=PC.amber; g.fillText(this.msg,W/2,H-131);
        g.globalAlpha=1; g.textAlign='left';
      } else this.msg='';
    }
  },

  // V(r) = -mu/r + h^2/2r^2 — the honest 2-D picture: E crosses it exactly at periapsis and apoapsis
  drawGraph(o){
    const g=this.g, S=this.S;
    const x0=22, y1=this.H-104, gw=Math.min(330,this.W*0.28), gh=168, y0=y1-gh;
    const h=S.x*S.vy-S.y*S.vx, E=o.eps;
    const rMax=(o.ra&&isFinite(o.ra))?o.ra*1.45:o.r*2.2;
    const rMin=Math.max(R_E*0.55,o.rp*0.35);
    const V=rr=>-MU_E/rr+h*h/(2*rr*rr);
    let vmin=1e9; for(let i=0;i<=140;i++){ const rr=rMin+(rMax-rMin)*i/140; vmin=Math.min(vmin,V(rr)); }
    const eLo=vmin-Math.abs(vmin)*0.35-0.5, eHi=Math.max(0.5,E+Math.abs(E)*0.45);
    const X=rr=>x0+(rr-rMin)/(rMax-rMin)*gw;
    const Y=e=>y1-(e-eLo)/(eHi-eLo)*gh;
    g.fillStyle='rgba(10,16,28,.86)'; g.strokeStyle='#20304a'; g.lineWidth=1;
    g.fillRect(x0-14,y0-26,gw+30,gh+44); g.strokeRect(x0-14,y0-26,gw+30,gh+44);
    g.font='9.5px '+MONOF; g.textAlign='left';
    g.fillStyle=PC.cyan; g.fillText('EFFECTIVE POTENTIAL  V(r) = −μ/r + h²/2r²',x0-6,y0-13);
    // axes
    g.strokeStyle='rgba(74,91,120,.7)'; g.beginPath();
    g.moveTo(x0,y0); g.lineTo(x0,y1); g.lineTo(x0+gw,y1); g.stroke();
    if(Y(0)>y0&&Y(0)<y1){ g.strokeStyle='rgba(74,91,120,.55)'; g.setLineDash([3,3]);
      g.beginPath(); g.moveTo(x0,Y(0)); g.lineTo(x0+gw,Y(0)); g.stroke(); g.setLineDash([]);
      g.fillStyle=PC.faint; g.fillText('0',x0+gw-8,Y(0)-3); }
    // raw potential (dashed) then effective potential (solid)
    g.strokeStyle='rgba(126,162,216,.45)'; g.setLineDash([4,3]); g.beginPath();
    for(let i=0;i<=140;i++){ const rr=rMin+(rMax-rMin)*i/140, yy=clamp(Y(-MU_E/rr),y0-40,y1);
      i?g.lineTo(X(rr),yy):g.moveTo(X(rr),yy); } g.stroke(); g.setLineDash([]);
    g.strokeStyle=PC.cyan; g.lineWidth=1.7; g.beginPath();
    for(let i=0;i<=180;i++){ const rr=rMin+(rMax-rMin)*i/180, yy=clamp(Y(V(rr)),y0-40,y1);
      i?g.lineTo(X(rr),yy):g.moveTo(X(rr),yy); } g.stroke();
    // energy line + turning points
    const yE=Y(E);
    g.strokeStyle=PC.amber; g.lineWidth=1.3; g.beginPath();
    g.moveTo(x0,yE); g.lineTo(x0+gw,yE); g.stroke();
    g.fillStyle=PC.amber; g.fillText('E',x0+gw+2,yE+3);
    [[o.rp,'Pe'],[o.ra,'Ap']].forEach(([rr,lab])=>{
      if(rr===null||!isFinite(rr)||rr>rMax||rr<rMin) return;
      g.fillStyle=PC.gold; g.beginPath(); g.arc(X(rr),yE,3.2,0,7); g.fill();
      g.fillText(lab,X(rr)-4,yE-7);
    });
    // current radius: the gap from V(r) up to E is radial kinetic energy
    const rr=o.r;
    if(rr<=rMax&&rr>=rMin){
      g.strokeStyle=PC.a('amber',.75); g.setLineDash([2,2]); g.beginPath();
      g.moveTo(X(rr),Y(V(rr))); g.lineTo(X(rr),yE); g.stroke(); g.setLineDash([]);
      g.fillStyle='#ffd9a0'; g.beginPath(); g.arc(X(rr),Y(V(rr)),3.6,0,7); g.fill();
    }
    g.fillStyle='#8095b3'; g.fillText('r →',x0+gw-16,y1+13);
    g.fillStyle='#7ea2d8'; g.fillText('- - −μ/r',x0+2,y1+13);
  },

  /* ---------- side panel ---------- */
  updatePanel(){
    const L=this.rep?{tech:true}:this.LESSONS[this.lesson], S=this.S, o=this.el();
    const E=o.eps, KE=o.v*o.v/2, PE=-MU_E/o.r, esc=E>=0;
    const climb=PE-this.PHI0;                                 // height energy above the well floor (>=0)
    const mph=v=>Math.round(v*2236.936).toLocaleString('en-US')+' mph';

    /* --- the big meter --- */
    const f=e=>clamp((e-this.PHI0)/(0-this.PHI0),0,1)*100;
    const fE=f(E), fP=f(PE);
    $('wHeight').style.height=fP+'%';
    $('wMoving').style.bottom=fP+'%'; $('wMoving').style.height=Math.max(0,fE-fP)+'%';
    $('wTotal').style.bottom='calc('+clamp(fE,0,100)+'% - 1px)';
    const tc=esc?PC.good:PC.cyan;
    $('wTotal').style.background=tc; $('wTotal').style.boxShadow='0 0 8px '+tc;
    // the tube is drawn from the well's floor, so its three numbers are too: TOTAL = MOVING + HEIGHT
    // (the TECHNICAL table keeps physics' own zero at infinity, where E is negative while bound)
    $('wkTot').textContent=(climb+KE).toFixed(1);  $('wkTot').style.color=tc;
    $('wkMove').textContent=KE.toFixed(1);
    $('wkHt').textContent=climb.toFixed(1);
    // total-energy state line: locked while coasting, moving while the engine burns
    const dE=E-(this.ePrev||E); this.ePrev=E;
    const note=$('wLockNote');
    // in a replay, TOTAL moving with no engine lit is a third body's work — say so,
    // rather than crediting an engine that is not burning (convention 3)
    if(this.rep&&!this.thrust&&Math.abs(dE)>1e-4){ note.className=dE>0?'rising':'falling';
      note.textContent=this.rep.L.drag?STR.energyDrag:STR.energyThird; }   // P6: name the air, not a phantom third body
    else if(this.thrust>0||dE>1e-4){ note.className='rising'; note.textContent=STR.energyRising; }
    else if(this.thrust<0||dE<-1e-4){ note.className='falling'; note.textContent=STR.energyFalling; }
    else { note.className=''; note.textContent=STR.energyLocked; }

    /* --- readout table: friendly first, physics units only once earned --- */
    let rows=[['ALTITUDE',fmtKm(o.r-R_E)],['SPEED',o.v.toFixed(2)+' km/s'],['',mph(o.v)]];
    if(this.rep) rows.unshift(['MET',fmtMET(S.t).replace('T+ ','')]);
    if(this.ref){
      const slower=o.v<this.ref.v0-1e-3;
      rows.push(['SPEED AT START',this.ref.v0.toFixed(2)+' km/s']);
      rows.push([slower?'▼ now SLOWER by':'▲ now faster by',
        Math.abs(o.v-this.ref.v0).toFixed(2)+' km/s','hi']);
    }
    if(L.tech){
      rows.push(['—TECHNICAL—','','techhead']);
      rows.push(['KINETIC  ½v²',KE.toFixed(2)+' MJ/kg']);
      rows.push(['POTENTIAL  −μ/r',PE.toFixed(2)+' MJ/kg']);
      rows.push(['TOTAL  E',(esc?'+':'')+E.toFixed(2)+' MJ/kg','rule']);
      rows.push(['CEILING',esc?'NONE · ESCAPE':fmtKm(-MU_E/E)]);
      rows.push(['HIGH POINT',o.ra!==null?fmtKm(o.ra-R_E):'—']);
      rows.push(['LOW POINT',fmtKm(o.rp-R_E)]);
      if(o.T) rows.push(['LAP TIME',fmtDur(o.T)]);
      rows.push(['1 m/s BUYS',o.v.toFixed(2)+' kJ/kg','rule']);
      if(esc) rows.push(['C3',(2*E).toFixed(2)+' km²/s²']);
    }
    $('wTable').innerHTML=rows.map(r=>'<tr class="'+(r[2]||'')+'"><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('');
    $('wDv').textContent=Math.round(this.dvUsed*1000).toLocaleString('en-US')+' m/s';
  },

  /* ---------- setup ---------- */
  setThrustBtns(){ press($('wPro'),this.thrust>0); press($('wRetro'),this.thrust<0); },
  syncSpeed(){
    // a replay's readout is its honest time warp: sim seconds per real second
    const v=this.rep?Math.max(1,Math.round(this.rep.tEnd/this.REP_SECS*this.rep.mult)):this.SPEEDS[this.speedIdx];
    $('wSpeedVal').textContent=v.toLocaleString('en-US')+'×';
  },
  resize(){
    if(!this.cv) return;
    this.DPR=Math.min(window.devicePixelRatio||1,2);
    this.W=window.innerWidth; this.H=window.innerHeight;
    this.cv.width=this.W*this.DPR; this.cv.height=this.H*this.DPR;
  },
  build(){
    this.cv=$('wellCv'); this.g=this.cv.getContext('2d');
    window.addEventListener('resize',()=>this.resize());
    const setThr=v=>{ if(this.auto||this.rep) return; this.thrust=v; this.setThrustBtns(); AUD.init(); };
    bindHold($('wPro'),()=>setThr(1),()=>setThr(0));
    bindHold($('wRetro'),()=>setThr(-1),()=>setThr(0));
    $('wSlow').onclick=()=>{ AUD.click();
      if(this.rep){ this.rep.mult=Math.max(0.25,this.rep.mult/2); this.syncSpeed(); return; }
      this.speedIdx=Math.max(0,this.speedIdx-1); this.syncSpeed(); };
    $('wFast').onclick=()=>{ AUD.click();
      if(this.rep){ this.rep.mult=Math.min(8,this.rep.mult*2); this.syncSpeed(); return; }
      this.speedIdx=Math.min(this.SPEEDS.length-1,this.speedIdx+1); this.syncSpeed(); };
    $('wGraph').onclick=()=>{ AUD.click(); this.showGraph=!this.showGraph; press($('wGraph'),this.showGraph); };
    $('wSpin').onclick=()=>{ AUD.click(); this.cam.spin=!this.cam.spin; press($('wSpin'),this.cam.spin); };
    $('wReset').onclick=()=>{ AUD.click(); this.reset(); };
    $('wExit').onclick=()=>{ AUD.click(); this.close(); };
    $('wPrev').onclick=()=>{ if(this.rep) return; AUD.click(); this.setLesson(this.lesson-1); };
    $('wNext').onclick=()=>{ if(this.rep) return; if(predNudge('w')) return; AUD.click(); this.setLesson(this.lesson+1); };
    press($('wSpin'),this.cam.spin);
    // look around
    let drag=null;
    this.cv.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY}; this.cv.classList.add('drag'); });
    this.cv.addEventListener('pointermove',e=>{ if(!drag) return;
      this.cam.yaw-=(e.clientX-drag.x)*0.006;
      this.cam.el=clamp(this.cam.el-(e.clientY-drag.y)*0.005,0.30,1.25);
      drag={x:e.clientX,y:e.clientY}; });
    const endDrag=()=>{ drag=null; this.cv.classList.remove('drag'); };
    window.addEventListener('pointerup',endDrag);
    this.cv.addEventListener('wheel',e=>{ e.preventDefault();
      this.cam.zoom=clamp(this.cam.zoom*Math.exp(-e.deltaY*0.0014),0.45,3.5); },{passive:false});
    // keys (own listener: the game's handler early-returns for non-'run' modes)
    window.addEventListener('keydown',e=>{
      if(G.mode!=='well'||e.repeat) return;
      const k=e.key.toLowerCase();
      if(k==='escape'){ this.close(); return; }
      if(k==='w'||k===' '||k==='arrowup'){ e.preventDefault(); setThr(1); }
      if(k==='s'||k==='arrowdown'){ e.preventDefault(); setThr(-1); }
      if(k==='.') $('wFast').onclick();
      if(k===',') $('wSlow').onclick();
      if(k==='g') $('wGraph').onclick();
      if(k==='r') $('wReset').onclick();
      if(k==='n') $('wNext').onclick();
      if(k==='p') $('wPrev').onclick();
    });
    window.addEventListener('keyup',e=>{
      if(G.mode!=='well') return;
      const k=e.key.toLowerCase();
      if(k==='w'||k===' '||k==='arrowup'||k==='s'||k==='arrowdown') setThr(0);
    });
  },
};
const MONOF='"SF Mono","Cascadia Code",ui-monospace,Menlo,Consolas,monospace';
$('wellBtn').onclick=()=>{ AUD.init(); AUD.click(); WELL.open(); };
$('wellBtn2').onclick=()=>{ AUD.init(); AUD.click(); WELL.open(); };

