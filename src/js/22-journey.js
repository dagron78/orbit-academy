/* ============================== JOURNEY ============================== */
/* "A Brief History of Falling" — the campaign timeline. Pure presentation layer:
   it sequences content that already exists (story order lives HERE, never in level-n
   arithmetic) and derives beat completion from SAVE. Beat kinds:
   {kind:'level',n} | {kind:'well'} | {kind:'wander'} | {kind:'epilogue'} |
   {kind:'hole',lesson,until} (Act V segment, done at holeMax>=until) |
   {kind:'hole',lesson,eht:true} (the Act VI reprise, done when visited: ehtSeen).
   Renders on open only — no per-frame cost. */
const JOURNEY={
  ACTS:[
   {key:'wanderers',roman:'I',title:'THE WANDERERS',era:'ANTIQUITY → 1610',
    chapter:'Watch the sky long enough and five of the stars misbehave. They drift against the others night after night — and sometimes one stops, turns, and runs backwards for weeks. The Greeks called them <i>planetes</i>, wanderers, and for two thousand years astronomers stacked circle upon circle to predict that backwards loop. It mostly worked. Copernicus offered something stranger and simpler: the loop isn’t in the sky, it’s in your feet. You watch from a moving platform, and when Earth overtakes slower Mars, Mars seems to slide backwards — the way a passed car does. In 1610 Galileo’s telescope found the evidence: moons circling Jupiter, and Venus showing phases only a sun-centred sky allows. This act ends where he began — with the sky itself, and the question of what moves it.',
    beats:[
     {kind:'wander',patch:'🔴',label:'The Wanderer',sub:'MARS RUNS BACKWARDS · COPERNICUS · 1543'},
    ]},
   {key:'lawgivers',roman:'II',title:'THE LAWGIVERS',era:'1609 – 1687',
    chapter:'Johannes Kepler inherited the finest naked-eye measurements ever made — Tycho Brahe’s — and spent years failing to fit Mars to a circle by eight minutes of arc. He believed the data over the dream: orbits are ellipses, and a planet sweeps out equal areas in equal times, moving fastest where it swings closest. He published the laws in 1609 and 1619 without knowing why they were true. Isaac Newton knew. In the <i>Principia</i> of 1687 he showed that one rule — everything pulls on everything, weakening with the square of distance — drops the apple, holds the Moon, and makes Kepler’s ellipses fall out as geometry. His cannonball thought experiment is the whole trick: throw something sideways fast enough and it falls forever. Fly the cannonball, find the one special speed, finish Flight School — then press K in any flight and watch Kepler’s equal areas sweep themselves, live.',
    beats:[
     {kind:'level',n:-4},
     {kind:'level',n:-1},
     {kind:'level',n:0},
    ]},
   {key:'clockwork',roman:'III',title:'THE CLOCKWORK',era:'1687 – 1846',
    chapter:'If gravity is a law, the sky becomes a machine — and prediction becomes power. Edmond Halley applied Newton’s methods to the comet of 1682, recognized it as the same visitor recorded in 1531 and 1607, and declared it would return around 1758. It did, sixteen years after his death, and nobody seriously argued with the <i>Principia</i> again. Euler and Lagrange pushed the mathematics further and found something stranger: empty points in space where the pulls balance — parking spots implied by pure theory, waiting two centuries for spacecraft to occupy them. Then the machine itself seemed to slip. Uranus kept drifting off its computed path. Urbain Le Verrier treated the error as a signal, calculated where an unseen planet had to be, and mailed the position to Berlin. Neptune was found the first night, within a degree of his pen.',
    beats:[
     {kind:'level',n:16},
     {kind:'level',n:17},
    ]},
   {key:'engineers',roman:'IV',title:'THE ENGINEERS',era:'1903 – 1972',
    chapter:'The theory was three centuries old before anyone could act on it. A self-taught Russian schoolteacher, Konstantin Tsiolkovsky, wrote down the rocket equation in 1903 — the brutal arithmetic of climbing out of Earth’s energy well. Hermann Oberth showed a burn buys most where you move fastest. Walter Hohmann, a city architect, computed the cheapest ellipse between two orbits in 1925. Yuri Kondratyuk sketched lunar-orbit rendezvous in 1919, fifty years before Apollo flew his route. And when flight finally came, every trajectory was a prediction first: Katherine Johnson computed re-entry arithmetic that John Glenn trusted over the machines. This act is the flying — up from the launchpad itself, through Freedom 7’s arc, station-keeping and the great transfer ellipses, to the Moon and the long way home. Start in the Energy Well Lab: the well is what all of it costs.',
    beats:[
     {kind:'well',patch:'◍',label:'The Energy Well',sub:'TEACHING LAB · 10 LESSONS'},
     {kind:'level',n:18},
     {kind:'level',n:1},{kind:'level',n:2},{kind:'level',n:3},{kind:'level',n:4},
     {kind:'level',n:5},{kind:'level',n:19},{kind:'level',n:6},{kind:'level',n:7},
     {kind:'level',n:14},{kind:'level',n:8},{kind:'level',n:9},{kind:'level',n:10},
    ]},
   {key:'crack',roman:'V',title:'THE CRACK',era:'1859 – 1919',
    chapter:'Le Verrier tried his Neptune trick twice. Mercury’s closest point creeps around the Sun a whisker faster than Newton’s law allows — 43 arcseconds a century, by the modern count — so in 1859 he predicted another unseen planet, Vulcan, sunward of Mercury. Astronomers hunted it for decades. It does not exist. The error was in the law itself. In 1915 Albert Einstein rebuilt gravity from the ground up: mass doesn’t pull, it curves — things fall along the shape of spacetime. His equations produced Mercury’s missing arcseconds on the first try; he said the result gave him heart palpitations. Within months Karl Schwarzschild, calculating between artillery duties on the Russian front, solved the new equations exactly — and found a radius from which nothing returns. This act takes you there: the one well with no far side.',
    /* The lab's 7 lessons as three story stops (holeMax segments): each `lesson` is where the
       stop opens, each `until` the lesson whose reaching completes it — contiguous, so walking
       the lab straight through completes all three, and Act V paces like an act, not one row. */
    beats:[
     {kind:'hole',lesson:0,until:2,patch:'🌑',label:'The Dark Star',sub:'MICHELL → SCHWARZSCHILD · LESSONS 1–2'},
     {kind:'hole',lesson:2,until:5,patch:'🌀',label:'Where Orbits End',sub:'PHOTON SPHERE · ISCO · ROSETTE · LESSONS 3–5'},
     {kind:'hole',lesson:5,until:6,patch:'⏳',label:'Time, and the Way Out',sub:'CLOCKS · OBERTH · HAWKING · LESSONS 6–7'},
    ]},
   {key:'modern',roman:'VI',title:'THE MODERN SKY',era:'1977 – NOW',
    chapter:'Everything the story predicted is now equipment. In 1977 the Voyagers left on a once-in-175-years alignment, stealing speed from planet after planet — a slingshot is just falling, aimed well. Rovers ride the Mars window Hohmann drew. Telescopes park on the balance points Euler and Lagrange found in empty theory. And in 2019 the Event Horizon Telescope stitched dishes across the whole planet into one instrument and photographed the shadow of a black hole — Schwarzschild’s wartime mathematics, in a picture. The story is not finished. Gravitational waves were finally heard in 2015. Galaxies rotate off-prediction, and we call the error dark matter without yet knowing whether it is someone’s Neptune or someone’s 43 arcseconds. That open question is the whole method. Fly the modern sky — the Journal you’ve been filling is the reading list.',
    beats:[
     {kind:'level',n:11},{kind:'level',n:12},{kind:'level',n:20},{kind:'level',n:21},
     {kind:'level',n:13},{kind:'level',n:22},
     {kind:'hole',lesson:2,eht:true,patch:'📷',label:'The Picture of a Shadow',sub:'EVENT HORIZON LAB · THE EHT LESSON'},
     {kind:'epilogue',patch:'∞',label:'Epilogue — The Open Questions',sub:'THE STORY CONTINUES'},
    ]},
  ],
  _flat:null,
  flat(){ if(!this._flat){ this._flat=[]; this.ACTS.forEach(a=>a.beats.forEach(b=>this._flat.push(b))); } return this._flat; },
  level(n){ return LEVELS.find(l=>l.n===n); },
  isDone(b){
    if(b.kind==='coming') return false;
    if(b.kind==='well') return !!SAVE.data.wellDone;
    if(b.kind==='wander') return !!SAVE.data.wanderDone;
    // three flavours of hole beat: the Act VI EHT reprise counts when VISITED (its own flag,
    // or holeDone would auto-check it in Act V and NEXT STOP would skip it); Act V segments
    // count when the lab has reached their boundary lesson (holeMax) — or on old saves that
    // finished the whole lab before segments existed (holeDone)
    if(b.kind==='hole'){
      if(b.eht) return !!SAVE.data.ehtSeen;
      if(b.until!==undefined) return !!(SAVE.data.holeDone||SAVE.data.holeMax>=b.until);
      return !!SAVE.data.holeDone; }
    if(b.kind==='epilogue') return !!SAVE.data.epilogueSeen;   // visiting the epilogue closes the campaign
    const L=this.level(b.n);
    return L.free ? !!(SAVE.data.done&&SAVE.data.done['l'+b.n]) : !!SAVE.data.stars['l'+b.n];
  },
  /* NEXT means forward. START FLYING drops a new player into Newton's Cannon, Act II, so
     "the first unfinished stop" sent them from the cannon straight back to The Wanderer in
     Act I. So the walk starts from the stop last LAUNCHED from the Journey (SAVE.data.jFrom):
     next is the first open stop from there on, and a stop left behind stays open on the
     timeline (see build) until the walk wraps back to it. A save that never launched one —
     every save before this — starts from 0, which is exactly the old "first unfinished" rule,
     so stops added to the campaign later are still offered first to returning players. */
  from(){ const f=this.flat(); return Math.max(0,Math.min(SAVE.data.jFrom|0,f.length-1)); },
  nextUp(){ const f=this.flat(), open=b=>b.kind!=='coming'&&!this.isDone(b);
    return f.slice(this.from()).find(open)||f.find(open)||null; },
  // the two gravity lessons: START FLYING and the title's NEW TO ORBITS door both lead here
  basics(){ return this.ACTS[1].beats.find(b=>b.kind==='level'&&b.n<0&&!this.isDone(b))||null; },
  beatName(b){ return b.kind==='level'?this.level(b.n).name:b.label; },
  launch(b){
    if(!b||b.kind==='coming') return false;
    SAVE.data.jFrom=this.flat().indexOf(b); SAVE.store();   // the walk continues from here
    UI.hideScreens();
    if(b.kind==='well'){ WELL.open('journey'); return true; }
    if(b.kind==='wander'){ WAND.open('journey'); return true; }
    if(b.kind==='hole'){ if(b.lesson!==undefined) HOLE.lesson=b.lesson;
      if(b.eht&&!SAVE.data.ehtSeen){ SAVE.data.ehtSeen=true; SAVE.store(); }   // visiting the reprise completes it
      HOLE.open('journey'); return true; }
    if(b.kind==='epilogue'){ this.openEpilogue(); return true; }
    G.fromJourney=true;
    UI.openBriefing(this.level(b.n));
    return true;
  },
  /* Act-completion moments. Called from every completion site (endLevel wins, the labs'
     final-lesson flags, holeMax advances, the epilogue): any act whose last beat just
     completed gets one toast + the win cue, persisted in SAVE.data.acts so it never
     repeats. Acts already complete at load are seeded silently (below, at script end),
     and Act VI stays silent — the campaign-complete celebration owns that moment. */
  /* onCard: the win came from endLevel, whose result screen opens 700 ms later at z-index 20
     over the toasts (z 8) — the cheer was blurred out before it could be read. It rides on
     the run's own result instead, and the result card prints it under MISSION COMPLETE. */
  celebrate(onCard){ const a=SAVE.data.acts=SAVE.data.acts||{};
    const fresh=this.ACTS.filter(x=>!a[x.key]&&x.beats.every(b=>this.isDone(b)));
    if(!fresh.length) return;
    fresh.forEach(x=>a[x.key]=true); SAVE.store();
    if(fresh.length===1&&!SAVE.data.epilogueSeen){
      const msg=STR.f('actComplete',{roman:fresh[0].roman,title:fresh[0].title});
      AUD.win(); if(onCard&&G.over) G.over.cheer=msg; else UI.toast(msg,'good'); } },
  /* The Epilogue — the campaign's ending. Opening it closes the story (epilogueSeen),
     so it doubles as the completion marker: once seen, nextUp() is null and the Journey
     reads complete. Pure presentation — the open questions, and the Journal as reading list. */
  /* `peek` shows the ending without closing the campaign — used only by a deep link, because
     a link authorizes the thing it names and nothing else: a teacher showing the class the
     Epilogue must not mark thirty students' campaigns complete. Play reaches it without the
     flag, and the completion contract is unchanged. */
  openEpilogue(peek){
    const first=!SAVE.data.epilogueSeen;
    if(!peek){ SAVE.data.epilogueSeen=true; SAVE.store(); this.celebrate(); }
    G.mode='epilogue'; INPUT.thrust=false; AUD.thrust(false);
    UI.showHud(false); this.buildEpilogue(); UI.showScreen('epilogueScreen');
    if(first&&!peek){ AUD.win(); UI.toast(STR.campaignComplete,'good'); }
    if(!G.demo) startDemo();
  },
  EPILOGUE_HTML:
    '<p>{lead} — from a ball dropped through thin air to a photograph of a shadow no light escapes. Every leg of it was a prediction someone staked their name on: Halley’s comet, Le Verrier’s pen, Einstein’s forty-three arcseconds. The method never changed. Watch carefully, compute honestly, say what you should see — and then look.</p>'+
    '<p>The story is not finished, because the sky still misbehaves. Galaxies spin as though held by matter no telescope can find; we call it <b>dark matter</b> and cannot yet say what it is. Stephen Hawking showed that black holes must faintly glow and slowly die — the mathematics is clean, but no instrument has ever caught that light. Each of these is somebody’s Uranus, drifting off its computed path: an error that is really a signal, waiting for whoever reads it right. And some predictions have already come home — gravitational waves, Einstein’s ripples in spacetime, were finally heard in 2015, a century after he wrote them down. The listening has only begun: LISA will fly laser arms millions of kilometres long between three spacecraft, and pulsar astronomers, timing the galaxy’s steadiest clocks, have already caught the first hints of a slower gravitational hum rolling through everything.</p>'+
    '<p>The Journal you filled is a list of people who were once as new to this as you were — and every one of them unlocked by <i>doing</i> the thing they discovered, not by reading that they had. The next entry is blank.</p>',
  buildEpilogue(){
    const beats=this.flat().filter(b=>b.kind!=='coming');
    const flown=beats.filter(b=>this.isDone(b)).length;
    const minds=Object.keys(JRNL.got()).length, all=JRNL.DATA.length;
    $('epiStops').textContent=flown+' / '+beats.length+' stops flown';
    $('epiMinds').textContent=minds+' / '+all+' minds collected';
    // the reading list doubles as unfinished business: point at the locked cards, once
    const lead=flown>=beats.length?'You have flown the whole story now':'This is where the story ends';
    $('epiBody').innerHTML=this.EPILOGUE_HTML.replace('{lead}',lead)+(minds<all
      ?'<p class="epiNudge">'+(all-minds)+' of the '+all+' minds are still locked — each locked card in the Journal names the deed that earns it.</p>':'');
  },
  closeEpilogue(){ this.open(); },
  open(){ G.mode='journey'; INPUT.thrust=false; AUD.thrust(false); G.resumeAfterBrief=false;
    G.fromJourney=false;
    UI.showHud(false); this.build(); UI.showScreen('journeyScreen'); if(!G.demo) startDemo(); },
  close(){ G.mode='title'; UI.showScreen('titleScreen'); },
  build(){
    const next=this.nextUp(), front=this.from();
    let done=0,total=0;
    $('jnyTimeline').innerHTML=this.ACTS.map(a=>{
      const rows=a.beats.map(b=>{
        const coming=b.kind==='coming', d=this.isDone(b), isNext=b===next;
        const skip=!coming&&!d&&!isNext&&this.flat().indexOf(b)<front;   // left behind: still open
        if(!coming){ total++; if(d) done++; }
        const L=b.kind==='level'?this.level(b.n):null;
        const name=L?L.name:b.label, sub=L?missionTag(L):b.sub, patch=L?L.patch:b.patch;
        const st=(L&&!L.free)?(SAVE.data.stars['l'+b.n]||0):null;
        const cls='jnyBeat '+(d?'done':isNext?'next':skip?'skip':coming?'coming':'lockd');
        const mark=d?'✓':isNext?'▶':skip?'◦':coming?'⋯':'·';
        return '<button class="'+cls+'" data-i="'+this.flat().indexOf(b)+'"'+((coming||(!d&&!isNext&&!skip))?' disabled':'')+'>'+
          '<span class="mark">'+mark+'</span><span class="bpatch">'+patch+'</span>'+
          '<span class="bname">'+name+'<small>'+sub+'</small></span>'+
          (st!==null&&st>0?'<span class="bst">'+'★'.repeat(st)+'</span>':'')+'</button>';
      }).join('');
      const actDone=a.beats.every(b=>this.isDone(b));
      /* The act you are actually in opens; the rest clamp behind MORE. The prose is the
         campaign's spine, so none of it is cut — but ten lines of it above the timeline was
         the first thing a new player met, and reading is not flying. */
      const here=a.beats.indexOf(next)>=0;
      return '<div class="jnyAct'+(actDone?' done':'')+'"><div class="jnyHead"><span class="roman">ACT '+a.roman+'</span>'+
        '<span class="jt">'+a.title+'</span><span class="era">'+a.era+'</span>'+
        (actDone?'<span class="actdone">✓ COMPLETE</span>':'')+'</div>'+
        '<p class="jnyChap'+(here?'':' clamp')+'">'+a.chapter+'</p>'+
        (here?'':'<button class="jnyMore">MORE ▾</button>')+
        '<div class="jnyBeats">'+rows+'</div></div>';
    }).join('');
    $('jnyTimeline').querySelectorAll('.jnyMore').forEach(btn=>{
      btn.onclick=()=>{ AUD.click();
        const p=btn.previousElementSibling, open=p.classList.toggle('clamp');
        btn.textContent=open?'MORE ▾':'LESS ▴'; };
    });
    $('jnyNote').textContent=next
      ? done+' / '+total+' stops flown · finished stops replay freely · FREE FLIGHT keeps every mission open'
      : '✦ '+total+' / '+total+' stops flown — A Brief History of Falling, complete. The Journal is your reading list; the next entry is blank.';
    const nb=$('jnyNextBtn');
    nb.textContent=next?('NEXT STOP · '+this.beatName(next)+' ▶'):'✦ REVISIT THE EPILOGUE';
  },
};

