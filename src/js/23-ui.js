/* ============================== UI ============================== */
const $=id=>document.getElementById(id);
// lessons (n<=0) and the sandbox aren't numbered missions — show their tag alone
/* A designed mission is graded but is NOT mission number 947 — its number is a hash in the
   sandbox range and means nothing to a player, so it wears its tag alone (P5). */
/* The next lesson or mission in PLAY order, which is array order — the same order the grid
   renders. This used to be n+1, which quietly assumed the n values were contiguous; folding
   the old Basics 1-3 into the cannon left a hole at -3/-2 and n+1 chained a finished lesson
   straight back into itself. Array order has no holes to fall into. */
const nextLevel=L=>{ const i=LEVELS.indexOf(L); return i<0?null:(LEVELS[i+1]||null); };
const missionTag=L=>(L.n>0&&!L.free&&!L.sandbox?'MISSION '+String(L.n).padStart(2,'0')+' · ':'')+L.tag;
/* Which of the six standard rows the narrow strip always carries. Matched by label rather
   than index so reordering the table above cannot silently change what a phone shows.
   The level's own hud() rows are appended to these and are never filtered. */
const STRIP_CORE=['ALT','AP','PE'];
/* …but a lesson may name its own, because the default cannot know what is being taught.
   Gravity 1 and 2 are built on the ALT/VEL trade and shipped a strip carrying ALT/AP/PE, so on
   glass the sentence "watch VEL climb" pointed at a row that was behind the ▾ ALL expander.
   The level's hud() rows were always exempt from this filter (L17's RESIDUAL/TUG/SIGHT are the
   puzzle); the six STANDARD rows were not, and no level could reach them. Now one can. */
const stripRowsFor=L=>(L&&L.strip)||STRIP_CORE;
const UI={
  toastTimes:{},
  /* key: a toast that supersedes its own last one (three palette clicks used to stack three) */
  toast(msg,cls,key){
    msg=forTouch(msg);
    const now=performance.now();
    if(this.toastTimes[msg]&&now-this.toastTimes[msg]<4000) return;
    this.toastTimes[msg]=now;
    const d=document.createElement('div'); d.className='toast '+(cls||''); d.textContent=msg;
    this.keyed=this.keyed||{};
    if(key){ const old=this.keyed[key]; if(old&&old.remove) old.remove(); this.keyed[key]=d; }
    $('toasts').appendChild(d);
    setTimeout(()=>d.remove(),4200);
  },
  hudOn:false, telOpen:false, stripKey:'', stripVals:[], stripMore:null,
  showHud(on){ this.hudOn=on;
    $('missionPanel').style.display=on?'block':'none';
    $('bottomBar').style.display=on?'flex':'none';
    this.layoutHud();
    if(!on){ $('tutPrompt').style.display='none'; $('nodePod').style.display='none'; $('surveyPod').style.display='none';
      $('cannonPod').style.display='none'; GLASS.toggle(false); } },
  /* Which telemetry is on screen. Wide: the side panel, exactly as it always was. Narrow:
     the strip, plus the full table only while the player has asked for it. This is the one
     writer of either element's display — see the NARROW_W note on why the CSS cannot own it. */
  layoutHud(){
    const nar=narrowView();
    $('telStrip').style.display=(this.hudOn&&nar)?'flex':'none';
    $('telemetry').style.display=(this.hudOn&&(!nar||this.telOpen))?'block':'none';
    CANNON.sync();          // owns the pod's visibility, and runs after hudOn is set
    this.fitHud();
  },
  toggleTel(){ this.telOpen=!this.telOpen;
    if(this.stripMore){ this.stripMore.textContent=this.telOpen?'▴ LESS':'▾ ALL';
      if(this.stripMore.setAttribute) this.stripMore.setAttribute('aria-expanded',this.telOpen?'true':'false'); }
    this.layoutHud(); },
  /* The strip and the bottom bar both wrap at phone widths, so anything that has to sit
     clear of them reads a measured height rather than a guessed constant (the old
     `#surveyPod{bottom:96px}` sat 60px inside a three-row bar). Only ever runs when the row
     set changes or the viewport does — never per frame. Inert in the headless harnesses,
     which have no layout to measure. */
  fit:{stripH:0,barH:0,sideH:0},   // the same measurements as numbers, for canvas code (R6)
  fitHud(){
    const de=document.documentElement;
    if(!de||!de.style||!de.style.setProperty) return;
    // whichever of these is on screen — each mode brings its own bar and its own side panel
    const tall=ids=>{ let m=0; for(const id of ids){ const e=$(id); const h=e&&e.offsetHeight;
      if(h) m=Math.max(m,h); } return m; };
    const sh=$('telStrip').offsetHeight||0;
    const bh=tall(['bottomBar','wBar','hBar','nBar']);
    const ph=tall(['wEnergy','hSide','nSide']);
    /* How much of the top-left corner the mission panel owns, so a toast can drop below it
       instead of across it. Narrow only — the desktop panel is beside the toast, not under
       it — and written unconditionally, including 0, because a STALE offset would push
       toasts down a screen that no longer has a panel on it. */
    const nh=(this.hudOn&&narrowView())?(($('missionPanel')||{}).offsetHeight||0):0;
    /* And how much of the bottom edge the step card owns, so a pod that lives down there can
       sit above it rather than under it. Narrow only: on a desktop they are never in line. */
    const th=(this.hudOn&&narrowView())?(($('tutPrompt')||{}).offsetHeight||0):0;
    if(sh) de.style.setProperty('--stripH',sh+'px');
    if(bh) de.style.setProperty('--barH',bh+'px');
    if(ph) de.style.setProperty('--sideH',ph+'px');
    de.style.setProperty('--panelH',nh+'px');
    de.style.setProperty('--stepH',th+'px');
    this.fit={stripH:sh,barH:bh,sideH:ph,panelH:nh,stepH:th};
  },
  /* Canvas text has no cascade to read --barH from, so it asks this instead: how much of
     the bottom edge is bar right now? Zero on a desktop (the committed layout is spaced
     for its own bar) and zero headlessly (fitHud is inert there) — the measured height
     only ever LIFTS text that a wrapped phone bar would otherwise cover (debt R6). */
  barClear(){ return narrowView()?this.fit.barH:0; },
  buildMission(){
    const L=G.L;
    if(L&&L.cannon){ CANNON.reset(); CANNON.arm(); }
    else $('cannonPod').style.display='none';
    // every level opens compact — the expanded sheet covers the mission panel while it is up
    this.telOpen=false; this.stripKey=''; this.stripVals=[];
    // a fresh mission starts the spoken HUD from silence rather than replaying the last one
    this.objSaid=[]; this.liveRef=null; this.liveSaid=''; this._lowSaid=false;
    // engine-less lessons (dv:0): a dead THRUST button and empty Δv gauge would only confuse
    $('thrustBtn').style.display=L.dv?'':'none';
    $('dvPod').style.display=L.dv?'':'none';
    /* With no engine, every control in this pod is inert — and on the cannon two of them are
       worse than inert: ⟲ and ⟳ advertise "A / ←" and "D / →", which are the muzzle dial
       there. A button that names a key doing something else is a lie, so the whole pod goes
       (hiding the six buttons individually would leave an empty bordered box behind). */
    $('flightPod').style.display=L.dv?'':'none';
    $('surveyPod').style.display=L.survey?'block':'none';   // the sighting affordance, survey levels only
    $('warpDn').style.display=$('warpUp').style.display=L.survey?'none':'';   // step() owns the survey clock
    $('mpTag').textContent=missionTag(L);
    $('mpName').textContent=L.name;
    const ul=$('objectives'); ul.innerHTML='';
    if(L.objectives.length===0){ const li=document.createElement('li'); li.textContent=STR.freeFlight; ul.appendChild(li); }
    L.objectives.forEach(o=>{ const li=document.createElement('li'); li.textContent=forTouch(o.label); ul.appendChild(li); });
    this.buildPredict(L);
    CLPS.apply('missionPanel',!(L.predict&&!L.predict.late)&&CLPS.on('missionPanel'));   // the wager must be seen
    this.syncWarp(); this.refreshObjectives();
  },
  /* Predict-first card for story levels, in the mission panel — the same device the
     labs and The Wanderer use (shared CSS via comma-extended selectors). The learner
     commits an answer BEFORE the sim can show it; on L16 that commitment is a return
     date the prediction line is mathematically incapable of drawing. */
  buildPredict(L){
    const box=$('cPredict');
    $('sAsk').style.display='none'; $('sChoices').innerHTML='';   // the survey's own late card resets per run
    if(!L.predict||L.predict.late){ box.classList.remove('on'); return; }   // late: asked in the survey pod instead
    box.classList.add('on');
    $('cPredictQ').innerHTML=L.predict.q;
    const rv=$('cReveal'); rv.className=''; rv.classList.remove('on');
    const done=$('cDone'); done.classList.remove('on');
    // answered: the card has said its piece and gives the mission details back
    done.onclick=()=>{ AUD.click(); box.classList.remove('on'); UI.fitHud(); };
    const wrap=$('cChoices'); wrap.innerHTML='';
    L.predict.choices.forEach(c=>{
      const b=document.createElement('button'); b.innerHTML=c.t;
      b.onclick=()=>{ AUD.click();
        for(const k of wrap.children){ k.disabled=true; }
        b.classList.add(c.ok?'right':'wrong');
        rv.classList.add('on',c.ok?'good':'bad');
        $('cVerdict').textContent=c.ok?'CALLED IT.':'BETTER:';
        $('cRevealTxt').innerHTML=c.ok?L.predict.good:L.predict.bad;
        done.classList.add('on');
        // answered and read: the panel goes back to wherever the player (or the phone) keeps it
        setTimeout(()=>{ if(G.L===L){ CLPS.apply('missionPanel',CLPS.on('missionPanel')); UI.fitHud(); } },6000); };
      wrap.appendChild(b); });
  },
  /* The survey's question, asked in its own pod at the reversal (L.predict.late). Same
     card styling as every other wager; each wrong choice carries its own nudge. Once
     answered, the choices fold away so the pod is short enough to aim past on a phone. */
  surveyAsk(L){
    const P=L.predict, wrap=$('sChoices'), rv=$('sReveal');
    $('sVerdict').textContent=''; $('sRevealTxt').innerHTML='';
    rv.className=''; wrap.innerHTML=''; wrap.style.display='';
    P.choices.forEach(c=>{
      const b=document.createElement('button'); b.innerHTML=c.t;
      b.onclick=()=>{ if(G.S.flags.predicted) return; AUD.click();
        G.S.flags.predicted=true; G.S.flags.predOk=!!c.ok;
        wrap.style.display='none';
        rv.className='on '+(c.ok?'good':'bad');
        $('sVerdict').textContent=c.ok?'CALLED IT.':'BETTER:';
        $('sRevealTxt').innerHTML=forTouch(c.ok?P.good:(c.why||P.bad));
        UI.updateHud(); UI.fitHud(); };
      wrap.appendChild(b); });
  },
  surveyGraph(f){
    const lg=f.log||[], n=lg.length, m=f.tanMax||1;
    if(!n) return;
    const t1=lg[n-1].t||1, X=t=>112+t/t1*200, Y=v=>40-v/m*28;
    $('survTrace').setAttribute('points',lg.map(p=>X(p.t).toFixed(1)+','+Y(p.tan).toFixed(1)).join(' '));
    $('survNow').setAttribute('cx',X(lg[n-1].t).toFixed(1)); $('survNow').setAttribute('cy',Y(lg[n-1].tan).toFixed(1));
  },
  /* Cells are rebuilt only when the label set changes (a new level, or a level whose hud()
     rows come and go); otherwise just the values are written, so this costs a handful of
     textContent assignments at the HUD's 8 Hz and allocates nothing. */
  buildStrip(rows){
    const strip=$('telStrip');
    const key=rows.map(r=>r[0]).join('|');
    if(key===this.stripKey){
      rows.forEach((r,i)=>{ const v=this.stripVals[i]; if(v) v.textContent=r[1]; });
      return;
    }
    this.stripKey=key; this.stripVals=[]; strip.innerHTML='';
    rows.forEach(r=>{
      const cell=document.createElement('div'); cell.className='tcell';
      const lab=document.createElement('div'); lab.className='tk'; lab.textContent=r[0];
      const k=EXPLAIN_ROW[r[0]];
      if(k) lab.dataset.explain=k;          // Explain Mode reaches the strip too, not just the table
      const val=document.createElement('div'); val.className='tv'; val.textContent=r[1];
      cell.appendChild(lab); cell.appendChild(val); strip.appendChild(cell);
      this.stripVals.push(val);
    });
    /* A <button>, not a <div>. It was the one control in the game a keyboard could not
       reach, and on a phone it is the door to two-thirds of the telemetry. */
    const more=document.createElement('button'); more.className='tcell tmore';
    more.textContent=this.telOpen?'▴ LESS':'▾ ALL';
    if(more.setAttribute){ more.setAttribute('aria-expanded',this.telOpen?'true':'false');
      more.setAttribute('aria-controls','telemetry');
      more.setAttribute('aria-label','Show every telemetry row'); }
    strip.appendChild(more); this.stripMore=more;   // held, not re-found by id, so it cannot go stale
    this.fitHud();
  },
  objSaid:[],
  _miniTxt:'',
  refreshObjectives(){
    const lis=$('objectives').children;
    G.objDone.forEach((d,i)=>{ if(lis[i]) lis[i].classList.toggle('done',d); });
    /* The collapsed mission panel keeps a live objective count (R13) — the chip must not
       leave the player flying blind. Guarded write; this runs every physics substep. */
    { const t=G.objDone.length?STR.f('objCount',{done:G.objDone.filter(Boolean).length,
        total:G.objDone.length}):STR.freeFlight;
      if(t!==this._miniTxt){ this._miniTxt=t; $('mpMini').textContent=t; } }
    /* An objective going green is the single most important thing that happens in a mission
       and it happened silently. Announced on the EDGE only — this runs every substep. */
    G.objDone.forEach((d,i)=>{
      if(d&&!this.objSaid[i]){ this.objSaid[i]=true;
        const o=G.L&&G.L.objectives&&G.L.objectives[i];
        if(o) this.announce(STR.f('sayObjective',{label:o.label})); }
      if(!d) this.objSaid[i]=false; });
  },
  /* ---------------- the spoken HUD ----------------
     updateHud() runs at 8 Hz and feeds two consumers already. Wiring aria-live to it
     directly would push roughly 500 utterances a minute into a screen reader, which does not
     read faster — it queues, falls minutes behind the ship, and is strictly worse than
     silence. So this is throttled twice over, and the second throttle is the one that
     matters:

       1. TIME. At most one utterance every ANNOUNCE_MS.
       2. MEANING. Only if a value moved enough to be worth a sentence — altitude by 5%,
          apoapsis or periapsis by 5%. A craft coasting in a circular orbit is doing nothing
          a listener needs told, and says nothing.

     Events (an objective met, a lock engaged, low fuel) are announced immediately and out of
     band, because those are the things you cannot infer from silence. Toasts already speak
     for themselves — they are inserted into a live region as ordinary DOM. */
  ANNOUNCE_MS:4000, liveAt:0, liveSaid:'', liveRef:null,
  announce(msg,now){                       // events: immediate, deduped against the last line
    if(!msg||msg===this.liveSaid) return false;
    this.liveSaid=msg; this.liveAt=(now===undefined?performance.now():now);
    const e=$('telLive'); if(e) e.textContent=msg;
    return true;
  },
  /* Called from updateHud with the same `rows` the table and the strip are built from —
     one writer, so the spoken HUD cannot drift from the seen one. */
  announceHud(rows,now){
    if(now-this.liveAt<this.ANNOUNCE_MS) return false;
    const num=k=>{ const r=rows.find(x=>x[0]===k); if(!r) return null;
      const m=/-?[\d,]+(\.\d+)?/.exec(String(r[1])); return m?parseFloat(m[0].replace(/,/g,'')):null; };
    const cur={ALT:num('ALT'),AP:num('AP'),PE:num('PE')};
    const ref=this.liveRef;
    const moved=!ref||['ALT','AP','PE'].some(k=>{
      if(cur[k]===null||ref[k]===null||ref[k]===undefined) return cur[k]!==ref[k];
      return Math.abs(cur[k]-ref[k])>Math.max(Math.abs(ref[k])*0.05,1); });
    if(!moved) return false;
    this.liveRef=cur;
    const say=['ALT','AP','PE'].map(k=>{ const r=rows.find(x=>x[0]===k); return r?k+' '+r[1]:null; })
      .filter(Boolean).join(', ');
    return this.announce(say,now);
  },
  syncWarp(){ $('warpVal').textContent=G.L&&G.L.survey?'AUTO · SURVEY'
    :PACE.on?'AUTO '+(PACE.w<10?PACE.w.toFixed(1):Math.round(PACE.w).toLocaleString('en-US'))+'×'
    :warpVal().toLocaleString('en-US')+'×'; },
  syncFocus(){ $('focusVal').textContent=focusName(); },
  hudTimer:0,
  updateHud(){
    const L=G.L,S=G.S;
    if(!L||!S||G.demo) return;
    if(PACE.on) this.syncWarp();      // the director's warp moves continuously
    /* R15: the recenter chip appears only once the camera is genuinely off its focus.
       This is its one writer, at the HUD's own 8 Hz. */
    { const rc=$('recenterBtn'), off=Math.abs(G.cam.panX)+Math.abs(G.cam.panY)>40||(G.L&&G.L.cannon&&!G.cam.auto);   // the cannon: back to auto-framing
      const want=off?'':'none';
      if(rc.style.display!==want) rc.style.display=want; }
    const dom=dominant(L,S);
    const rel=relTo(L,S,dom);
    const o=elements(rel.mu,rel.rx,rel.ry,rel.vx,rel.vy);
    const bodyName=dom?dom.name:L.central.name;
    $('telTitle').textContent=STR.f('orbitOf',{body:bodyName});
    const R=dom?dom.R:L.central.R;
    /* A path that meets the ground has no periapsis worth a number — "PE −6,154 km" is the
       arithmetic's, not the pilot's. The gravity lessons drop ECC (it is taught later), and a
       level that prints its own PERIOD (the Comet's, in years) replaces the standard one. */
    const extra=L.hud?L.hud(S,L).map(r=>[r[0],forTouch(r[1])]):[];
    const ownPeriod=extra.some(r=>/PERIOD/.test(r[0]));
    const rows=[
      ['ALT',fmtKm(o.r-R)],['VEL',fmtV(o.v)],
      ['AP',o.ra!==null?fmtKm(o.ra-R):'ESCAPE'],['PE',o.rp<R?'BELOW SURFACE':fmtKm(o.rp-R)],
      ['ECC',o.e.toFixed(3)],['PERIOD',o.T?fmtDur(o.T):'—'],
    ].filter(r=>!(r[0]==='ECC'&&L.n<0)&&!(r[0]==='PERIOD'&&ownPeriod));
    rows.push(...extra);
    $('telTable').innerHTML=rows.map(r=>{ const k=EXPLAIN_ROW[r[0]];
      return '<tr><td'+(k?' data-explain="'+k+'"':'')+'>'+r[0]+'</td><td>'+r[1]+'</td></tr>'; }).join('');
    /* The strip is fed from the same `rows` this table is — one writer, so the phone can
       never drift from the desktop. It carries ALT/AP/PE and, non-negotiably, every row the
       level defines for itself: L17's RESIDUAL/TUG/SIGHT are the puzzle, not decoration. */
    if(narrowView())
      this.buildStrip(stripRowsFor(L).map(k=>rows.find(r=>r[0]===k)).filter(Boolean).concat(extra));
    const frac=S.dvLeft/(L.dv/1000);
    $('dvFill').style.width=Math.max(frac*100,0)+'%';
    // the ⚠ LOW chip and the red fill both hang off this one class (SIGNALS dv.low)
    const low=frac<0.15;
    $('dvPod').classList.toggle('low',low);
    /* Low fuel is announced once, on the crossing — not every time the HUD ticks while it
       stays low, which is how a live region turns into a stuck alarm. */
    if(L.dv&&low&&!this._lowSaid){ this._lowSaid=true;
      this.announce(STR.f('sayDvLow',{dv:Math.round(S.dvLeft*1000).toLocaleString('en-US')})); }
    if(!low) this._lowSaid=false;
    this.announceHud(rows,performance.now());
    $('dvNum').textContent=Math.round(S.dvLeft*1000).toLocaleString('en-US')+' m/s';
    $('met').textContent=fmtMET(S.t);
    const np=$('nodePod');
    if(G.node&&!G.demo&&!G.over){
      np.style.display='block';
      const rem=NODE.rem(), remM=hyp(rem[0],rem[1])*1000;
      const tta=G.node.t-S.t;
      const dur=remM/((L.accel*1000)||1);          // full-thrust burn seconds
      const startIn=tta-dur/2;
      const rows=[
        ['Δv REMAINING',Math.round(remM).toLocaleString('en-US')+' m/s',''],
        ['PRO / RAD',Math.round(G.node.dvP*1000)+' / '+Math.round(G.node.dvR*1000),''],
        ['NODE IN',tta>0?fmtDur(tta):'PASSED',''],
        ['START BURN',startIn>0?'T− '+fmtDur(startIn):'NOW — BURN',startIn>0?'':'hot'],
      ];
      $('nodeTable').innerHTML=rows.map(r=>'<tr class="'+r[2]+'"><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('');
      press($('nodeAlignBtn'),S.lock==='node');
    } else np.style.display='none';
    const tp=$('tutPrompt');
    if(L.tut&&!G.over){
      const i=G.objDone.findIndex(d=>!d);
      if(i>=0){ tp.style.display='block';
        const sk=L.n+':'+i;      // a new step slides in, so the eye goes to it
        if(this.stepKey!==sk){ this.stepKey=sk; if(tp.classList){ tp.classList.remove('fresh'); void tp.offsetWidth; tp.classList.add('fresh'); } }
        const why=L.objectives[i].why?L.objectives[i].why(S):'';
        $('tutText').innerHTML='<b>'+(L.tutTitle||'FLIGHT SCHOOL')+' — STEP '+(i+1)+' OF '+L.objectives.length+'</b>'+forTouch(L.objectives[i].label)
          +(why?'<span class="why">'+forTouch(why)+'</span>':''); }
      else tp.style.display='none';
    } else tp.style.display='none';
    // survey coaching: name the method in the house voice as the state changes
    if(L.survey&&!G.over){
      const sp=$('surveyPod'), f=S.flags, found=f.found, o1=G.objDone[0];
      const begun=f.begun, ready=f.sightReady, read=f.readAnomaly, asked=ready&&!found, aiming=asked&&f.predicted;
      $('survStage').textContent=(found?'5 / 5 · DISCOVERY':ready?'4 / 5 · PREDICT, THEN LOOK':read?'3 / 5 · FOLLOW THE PULL'
        :begun?'2 / 5 · WATCH THE GAP':'1 / 5 · THE TABLES')+' · ABOUT 2–3 MIN';
      $('survDot').setAttribute('cx',180+Math.min(120,L._resid(S)/SUR_RESID*55));
      $('survEvidence').style.display=read?'none':'';        // the gap is stages 1–2's clue…
      $('survGraph').style.display=read&&!found&&!(aiming&&narrowView())?'':'none';   // …the pull's history is stages 3–4's (a phone drops it to aim)
      if(read) this.surveyGraph(f);
      const gap=fmtKm(L._resid(S)), yrs=(S.t/HAL_YR).toFixed(1);
      let msg;
      if(found) msg='<b>There it is: Neptune.</b> The replay shows why it worked: Neptune was there the whole time, pulling you forward while you caught up and holding you back once you passed. In 1846 Le Verrier reasoned this out for Uranus with pen and paper, and Galle found Neptune about 1° from his prediction on the first night of looking.';
      else if(aiming) msg='<b>Now test it.</b> Turn the telescope with A / D, ← / →, or the ⟲ ⟳ buttons until its dotted line points where you predicted, then expose a plate.'+(f.misses>=2?' Follow the dashed hint line.':'');
      else if(asked) msg='<b>The pull just flipped. The clock is held.</b> '+L.predict.q;
      else if(read) msg='<b>Follow the pull.</b> The amber arrow on your craft is the extra pull along your path, and the graph keeps its history. Watch what it does. The clock will hold if it changes direction. '+yrs+' years so far.';
      else if(o1) msg='<b>You are '+gap+' off the tables:</b> ahead of where they put you, and a little farther from the Sun. The Sun alone cannot explain that, so something else is pulling on you. Uranus did exactly this, running ahead of its tables from its discovery in 1781 until about 1822.';
      else if(begun) msg='<b>Watching the tables…</b> If only the Sun pulls on you, the ring and the dot stay together. The gap on the map is magnified so you can see it. '+yrs+' years so far.';
      else msg='<b>The tables.</b> The amber ring is where the Sun’s gravity alone says you should be: the tables astronomers computed for Uranus. The blue dot is where you really are. Right now they agree. Start the survey and watch whether they stay together.';
      $('survObs').innerHTML=forTouch(msg);
      const eb=$('exposeBtn');
      eb.disabled=!found&&!aiming&&!(begun?o1&&!read:true);
      eb.innerHTML=(found?'FINISH DISCOVERY':aiming?'◎ EXPOSE PLATE':asked?'ANSWER FIRST':!begun?'▶ START THE SURVEY'
        :o1&&!read?'FOLLOW THE PULL':read?'WATCHING THE PULL…':'COLLECTING OBSERVATIONS…')+'<small>⏎ ENTER</small>';
      /* At the reversal the craft sits on the map's edge and the sky to aim at is off screen,
         so the camera centres on the craft for the question and the aim (doExpose hands it
         back to the Sun for the discovery replay). */
      if(asked&&!f.asked){ f.asked=true; this.surveyAsk(L); G.cam.focus='ship'; G.cam.panX=G.cam.panY=0; this.syncFocus(); }
      $('sAsk').style.display=asked?'':'none';
      sp.classList.toggle('abeam',!!aiming);   // !!: an undefined force makes toggle() flip every HUD tick
      $('survRotL').style.display=$('survRotR').style.display=aiming?'':'none';
      /* On a phone the panel, its predict card and this pod together covered the whole sky at
         the one moment the player has to aim at it. The magnified gap is stage 1's clue, so it
         goes once read; the panel folds once at the sighting (not saved — its ▸ reopens it). */
      if(narrowView()){
        if(ready&&!found&&!S.flags.skyCleared){ S.flags.skyCleared=true; CLPS.apply('missionPanel',true); }
      }
    }
  },
  SCREENS:['titleScreen','journeyScreen','epilogueScreen','levelScreen','briefScreen','resultScreen',
    'pauseScreen','wellScreen','holeScreen','wandScreen','journalScreen','accessScreen','designScreen'],
  showScreen(id){ this.SCREENS.forEach(s=>$(s).classList.toggle('hidden',s!==id));
    this.setInert(this.SCREENS.indexOf(id)>=0);
    if(!id) return;
    this.focusScreen(id); },
  hideScreens(){ this.showScreen('___'); this.focusFlight(); },
  /* A modal has to make what is behind it UNREACHABLE, not merely invisible. Every screen in
     this game is drawn over a HUD that stays in the DOM, so tabbing off the end of the result
     card walked straight into ⟲ / PRO / THRUST / RET — controls the player cannot see, sitting
     under a translucent overlay, doing nothing. Found by pressing Tab six times in a real
     browser; no headless assertion about focus order would have noticed, because the stub has
     no notion of what is on top of what.

     `inert` rather than a hand-rolled focus trap: it removes the subtree from the tab order
     AND from the accessibility tree AND from hit-testing, which is all three of the things
     that were wrong. Only the HUD layers are listed — the screens themselves must stay live,
     and #toasts is deliberately absent because the copy fallback puts a URL in one and you
     have to be able to select it. */
  INERT:['space','missionPanel','telemetry','telStrip','bottomBar','nodePod','surveyPod','cannonPod','tutPrompt','moreSheet'],
  setInert(on){ for(const id of this.INERT){ const e=$(id); if(!e) continue;
    if(on){ if(e.setAttribute) e.setAttribute('inert',''); }
    else if(e.removeAttribute) e.removeAttribute('inert'); } },
  /* Where the keyboard lands when a screen opens. Without this, opening a modal leaves focus
     wherever it was — on a button that is now display:none, which in Chrome drops focus to
     <body> and the next Tab starts again from the top of the document. Named candidates
     rather than a querySelector for the first button, because the FIRST button is rarely the
     one you want (a result card would open on MISSIONS) and because the result screen hides
     its primary action on a failed run — so this walks to the first candidate on screen. */
  FOCUS:{titleScreen:['startBtn'], journeyScreen:['jnyNextBtn','jnyGridBtn'],
    epilogueScreen:['epiBackBtn'], levelScreen:['backTitleBtn'], briefScreen:['launchBtn'],
    resultScreen:['rsNextBtn','rsRetryBtn','rsLevelsBtn'], pauseScreen:['psResumeBtn'],
    journalScreen:['jBackBtn'], accessScreen:['accBackBtn'], designScreen:['dsFlyBtn','dsBackBtn'],
    wellScreen:['wNext','wExit'], holeScreen:['hNext','hExit'], wandScreen:['nNext','nExit']},
  focusScreen(id){
    /* The mission grid is a list, not a form, and the list IS the screen — so focus goes to
       the first mission you are allowed to fly. Found by flying the game with the keyboard:
       landing on TITLE meant shift-tabbing backwards past three lab doors to reach mission 1.
       The Journey is deliberately NOT treated this way — it has a primary action (NEXT STOP)
       and its first timeline button is a stop you already flew. */
    if(id==='levelScreen'){ const g=$('levelGrid');
      const kids=(g&&g.querySelectorAll)?g.querySelectorAll('button'):[];
      for(const b of kids){ if(!b.disabled&&b.focus){ try{ b.focus({preventScroll:true}); return; }catch(err){} } } }
    /* preventScroll, and the card back to its top: a plain focus() scrolled every tall card
       down to its primary button, so a phone briefing opened with its title off-screen and a
       fresh Journey opened on Act VI. The Journey then brings its ▶ stop into view instead. */
    const scr=$(id), card=scr&&scr.querySelector&&scr.querySelector('.card');
    if(card) card.scrollTop=0;
    const nx=id==='journeyScreen'&&scr.querySelector&&scr.querySelector('.jnyBeat.next');
    if(nx&&nx.scrollIntoView) nx.scrollIntoView({block:'center'});
    const c=this.FOCUS[id]; if(!c) return;
    for(const k of c){ const e=$(k);
      if(e&&e.focus&&e.style.display!=='none'&&!e.disabled&&(!e.closest||!e.closest('.clps'))){ try{ e.focus({preventScroll:true}); }catch(err){} return; } }
  },
  /* Back to the flight view, so W / A / D / SPACE have an owner again. */
  focusFlight(){ const c=$('space'); if(c&&c.focus) try{ c.focus(); }catch(e){} },
  buildLevels(){
    const grid=$('levelGrid'); grid.innerHTML='';
    let earned=0,possible=0;
    LEVELS.forEach(L=>{
      const id='l'+L.n;
      const locked=false;   // every mission is open; the grid order is the suggested order
      const st=SAVE.data.stars[id]||0;
      if(!L.free){ earned+=st; possible+=3; }
      const b=document.createElement('button');
      b.className='lvcard'; b.disabled=locked;
      b.innerHTML='<span class="patch">'+(locked?'🔒':L.patch)+'</span>'+
        '<span class="num">'+(L.badge||(L.free?'BONUS':'MISSION '+String(L.n).padStart(2,'0')))+'</span>'+
        '<span class="nm">'+L.name+'</span>'+
        '<span class="ms">'+L.tag+'</span>'+
        (L.free?'':'<span class="st">'+'★'.repeat(st)+'<span style="color:var(--faint)">'+'★'.repeat(3-st)+'</span></span>');
      b.onclick=()=>{ AUD.click(); UI.openBriefing(L); };
      grid.appendChild(b);
    });
    $('progressNote').textContent=STR.f('progress',{earned:earned,possible:possible});
  },
  openBriefing(L){
    G.pendingLevel=L;
    $('bfTag').textContent=missionTag(L);
    $('bfName').textContent=L.name;
    $('bfPhys').textContent=L.brief.phys;
    $('bfHist').textContent=L.brief.hist;
    const ul=$('bfObjs'); ul.innerHTML='';
    (L.objectives.length?L.objectives:[{label:STR.freeFlightObj}]).forEach(o=>{
      const li=document.createElement('li'); li.textContent=forTouch(o.label); ul.appendChild(li); });
    $('bfTip').textContent=STR.f('flightTip',{tip:forTouch(L.brief.tip)});
    /* Debt R8: a ?run= link is a race, and the briefing it lands on should say so before
       the player commits — the URL itself is opaque about what it carries. */
    $('bfMeta').innerHTML=(L.dv?STR.f('dvBudget',{dv:L.dv.toLocaleString('en-US')}):STR.noEngine)+(L.free?'':STR.f('starsUnder',{dv:L.stars[0].toLocaleString('en-US')}))
      +(G.challenge&&G.challenge.n===L.n?'<br>'+STR.bfGhostNote:'');
    /* The sim notes were one static line ending "no drag", printed under every briefing —
       including L18's and L20's, whose whole subject IS drag and which say so three lines
       above. The claim is now the level's, and drag is claimed on exactly the condition
       accelAt integrates it on (L.drag), so the note cannot disagree with the physics. */
    $('bfSim').textContent=L.drag
      ? STR.f('simNotesDrag',{top:L.central.atm.top.toLocaleString('en-US')})
      : STR.simNotes;
    // the game's central currency defines itself the FIRST time a briefing prices anything
    // in it (First Words, debt R19) — one-time, like every hint
    if(L.dv) HINTS.show('dv',STR.hintDv);
    this.showScreen('briefScreen');
    G.mode='brief';
  },
  showResult(){
    const L=G.L,S=G.S,ov=G.over;
    $('rsTag').textContent=missionTag(L);
    $('rsLevelsBtn').textContent=G.journeyRun?'📖 JOURNEY':'MISSIONS';
    $('rsCheer').textContent=ov.cheer||''; $('rsCheer').style.display=ov.cheer?'block':'none';
    if(ov.win){
      $('rsTitle').textContent=STR.missionComplete;
      $('rsTitle').style.color='var(--good)';
      $('resultStars').textContent='★'.repeat(ov.stars||0)+'☆'.repeat(3-(ov.stars||0));
      $('resultStars').style.display=L.free?'none':'block';
      // optional per-level extra stat: fmtDur only counts days, so a 75-year flight
      // needs its own row rather than an edit to a formatter every readout shares
      const extra=L.resultStat?L.resultStat(S,L):null;
      $('resultStats').innerHTML=
        '<div>'+STR.dvUsed+'<b>'+Math.round(S.dvUsed*1000).toLocaleString('en-US')+' m/s</b></div>'+
        '<div>'+STR.starTarget+'<b>'+(L.free?'—':L.stars[0].toLocaleString('en-US')+' m/s')+'</b></div>'+
        '<div>'+STR.missionTime+'<b>'+fmtDur(S.t)+'</b></div>'+
        (extra?'<div>'+extra[0]+'<b>'+extra[1]+'</b></div>':'');
      $('resultFact').textContent=L.fact||'';
      $('rsWhy').style.display='none';
      /* D2: the Journey sequences the campaign. A run launched from the Journey advances
         the Journey (this also closes the old gap where the result screen offered no way
         back to it); a grid run keeps the convenient n+1. */
      if(G.journeyRun){
        const jb=JOURNEY.nextUp();
        $('rsNextBtn').style.display=jb?'inline-block':'none';
        $('rsNextBtn').textContent=jb?('NEXT STOP · '+JOURNEY.beatName(jb)):'';
        $('rsNextBtn').dataset.journey=jb?'1':'';
      } else {
        const nx=nextLevel(L);
        // past the campaign's teens the n+1 convenience only offers a GRADED mission the
        // grid has actually unlocked (P6 put missions after the free story levels)
        $('rsNextBtn').style.display=(nx&&(L.n<12||!nx.free))?'inline-block':'none';
        $('rsNextBtn').textContent=nx&&nx.n===0?'FLIGHT SCHOOL':(nx&&nx.n<0?'NEXT LESSON':'NEXT MISSION');
        $('rsNextBtn').dataset.journey='';
      }
    }else{
      $('rsTitle').textContent=STR.missionFailed;
      $('rsTitle').style.color='var(--bad)';
      $('resultStars').style.display='none';
      $('resultStats').innerHTML='<div>'+STR.dvRemaining+'<b>'+Math.round(S.dvLeft*1000).toLocaleString('en-US')+' m/s</b></div>'+
        '<div>MISSION TIME<b>'+fmtDur(S.t)+'</b></div>';
      // what went wrong is the first thing a failed pilot needs, not the last thing under the replay
      $('rsWhy').textContent=forTouch(ov.msg||''); $('rsWhy').style.display=ov.msg?'block':'none';
      $('resultFact').textContent='';
      $('rsNextBtn').style.display='none';
    }
    // the designer's own loop is design → fly → fix, so a designed mission's result card
    // offers the way back into the workshop rather than out to a mission grid it is not on
    $('rsWorkBtn').style.display=L.sandbox?'inline-block':'none';
    this.buildReplay(L);
    this.showScreen('resultScreen');
  },
  /* The flight recorder's panel. Shown for any run that actually burned something — a
     no-engine story level has no schedule to replay and gets no empty box. */
  buildReplay(L){
    const wrap=$('rpWrap');
    RPL.stop();
    const rec=G.run;
    if(!rec||!rec.segs.length){ wrap.style.display='none'; $('rsWellBtn').style.display='none'; return; }
    wrap.style.display='block';
    /* SEE IT IN THE WELL (Payoff P3): only where the lab's well IS this mission's well —
       an Earth-central engine mission. L12 rides the Sun's well; against that floor its
       whole transfer is a ~0.05% sliver of the meter, so it honestly gets no button. */
    $('rsWellBtn').style.display=L.central===EARTH_CENTRAL?'inline-block':'none';
    const ghost=G.ghost&&G.ghost.n===L.n?G.ghost:null;
    const built=RPL.build(L,rec,ghost,G.ghostLabel);
    if(!built){ wrap.style.display='none'; return; }
    /* The two tracks are already told apart on the canvas by dash as well as hue (RPL.draw),
       so the legend has to say so too — a solid swatch beside a solid swatch would be the
       one place in this panel where the distinction was colour alone. */
    $('rpLegend').innerHTML='<span><i class="sl"></i>● '+escHtml(STR.thisRun)+'</span>'+
      (ghost?'<span><i class="gh"></i>○ '+escHtml(G.ghostLabel||STR.ghostRun)+'</span>':'');
    const db=DEBRIEF.build(L,rec,RPL.mine,ghost,RPL.ghost,!!(G.over&&G.over.win));
    $('rpDebrief').innerHTML=db.rows.map(r=>'<tr><td>'+escHtml(r[0])+'</td><td>'+escHtml(r[1])+
      '</td><td>'+escHtml(r[2])+'</td><td>'+escHtml(r[3])+'</td></tr>').join('');
    $('rpVerdict').innerHTML=db.verdict;
    const b=$('rpLinkBtn'); b.classList.remove('done'); b.textContent=STR.linkToRun;
    RPL.draw(0); RPL.play();
  },
};

