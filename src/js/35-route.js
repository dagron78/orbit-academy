/* ============================== ROUTE ==============================
   Deep links and the cold open. Two jobs, one module, no physics:

   1. A URL can name any single thing in the game, so a teacher can assign one mission or one
      lab lesson and a lesson page can embed it. The grammar is read from BOTH ?search and
      #hash — hash survives static hosts and SPA wrappers that strip query strings.

        ?mission=5          briefing for the level numbered 5   (&go=1 skips the briefing)
        ?basics=2           Gravity Basics lesson (1-based; see BASICS_ALIAS — 1/2/3 all
                            reach the cannon that absorbed the old lessons 1-3, 4 reaches -1)
        ?school             Flight School (n:0)
        ?lab=well&lesson=3  Energy Well Lab, lesson 3 (1-based in the URL, 0-based inside)
        ?lab=horizon&lesson=2 · ?lab=wanderer
        ?journey  ?journey=3 (scroll to Act III)  ?levels  ?journal  ?epilogue
        ?level=<encoded>    a mission designed in the Workshop, with the reference run that
                            proved it flyable — re-flown on arrival before it opens (P5)
        &chrome=min         embed mode — no doors out, saving untouched

      A deep link AUTHORIZES THE THING IT NAMES, AND NOTHING ELSE: ?mission=12 opens for a
      brand-new player (a teacher must not have to talk 30 students through eleven
      prerequisites) but never raises SAVE.data.unlocked, so the grid and the Journey still
      tell the truth about progress. This is the point of the feature, not an oversight.

   2. Without a link, a first-time visitor should be FLYING in one click. START TRAINING used
      to open ten lines of Act I prose; for a player with no progress it now launches The Fall,
      and the Journey gets its own door. Returning players keep exactly today's behaviour. */
const BASICS_ALIAS={1:-4,2:-4,3:-4,4:-1};
const ROUTE={
  min:false, deep:false,
  params(){
    // headless harnesses (and any host without a URL) simply have no destination
    if(typeof URLSearchParams==='undefined'||typeof location==='undefined')
      return {has:()=>false,get:()=>null};
    const q=new URLSearchParams(location.search||'');
    const h=(location.hash||'').replace(/^#\/?/,'').replace(/^\?/,'');
    if(h) new URLSearchParams(h).forEach((v,k)=>{ if(!q.has(k)) q.set(k,v); });
    return q;
  },
  level(n){ return LEVELS.find(l=>l.n===n)||null; },
  // 1-based in the URL because "lesson 1" is what a teacher writes; 0-based inside
  lessonOf(p){ const v=parseInt(p.get('lesson'),10); return isFinite(v)?Math.max(0,v-1):0; },
  fly(L,go){ if(!L) return false;
    UI.hideScreens();
    if(go) startLevel(L); else UI.openBriefing(L);
    return true; },
  /* Returns true if the URL named a destination (so boot leaves the title screen alone). */
  apply(){
    const p=this.params();
    this.min=p.get('chrome')==='min';
    if(this.min) document.documentElement.classList.add('chromeMin');
    const go=p.has('go')&&p.get('go')!=='0';   // ?go, ?go=1 — anything but an explicit 0
    /* ?run= carries somebody's flight, to be raced. It is the hardest case for slice 1's
       authorization rule and it obeys it exactly: the run becomes a ghost and nothing else.
       It grants no star, no unlock, no completion — a link cannot hand you a performance,
       only something to beat. Garbage decodes to null and is simply ignored, so a mangled
       run still opens the mission rather than failing the whole URL. */
    if(p.has('run')){
      const rec=RUNC.decode(p.get('run'));
      if(rec&&this.level(rec.n)) G.challenge=rec;
    }
    let ok=false;
    if(p.has('mission')){ const n=parseInt(p.get('mission'),10);
      ok=isFinite(n)&&this.fly(this.level(n),go); }
    else if(p.has('basics')){ const k=parseInt(p.get('basics'),10);
      /* Basics used to be four lessons at n:-4..-1 and is now two, because the cannon
         absorbed lessons 1-3. A frozen alias keeps every link a teacher has already handed
         out working: 1/2/3 land on the cannon that now contains what they named, 4 on One
         Special Speed. Old URLs must not 404 onto the title screen. */
      ok=isFinite(k)&&!!BASICS_ALIAS[k]&&this.fly(this.level(BASICS_ALIAS[k]),go); }
    else if(p.has('school')){ ok=this.fly(this.level(0),go); }
    else if(p.has('lab')){
      const lab=p.get('lab'), i=this.lessonOf(p);
      if(lab==='well'){ WELL.lesson=Math.min(i,WELL.LESSONS.length-1); UI.hideScreens(); WELL.open(); ok=true; }
      else if(lab==='horizon'){ HOLE.lesson=Math.min(i,HOLE.LESSONS.length-1); UI.hideScreens(); HOLE.open(); ok=true; }
      else if(lab==='wanderer'){ UI.hideScreens(); WAND.open(); ok=true; }
    }
    /* ?level= is the authorization rule's hardest case yet, because unlike ?run= a level is
       CONTENT and will be tempting to persist. It grants exactly what ?mission= grants — the
       mission it names, opened — and its score lands in SAVE.data.sandbox, which nothing in
       the campaign reads. DSGN.accept re-flies the reference run the link carries before any
       of that: a level whose own proof does not complete it is dropped, and a dropped level
       lands on the title screen like any other garbage parameter. */
    else if(p.has('level')){
      const L=DSGN.accept(p.get('level'));
      if(L){ WORK.adopt(L); ok=this.fly(L,go); }
    }
    else if(p.has('journey')){ JOURNEY.open(); ok=true;
      const act=parseInt(p.get('journey'),10);
      if(isFinite(act)){ const el=$('jnyTimeline').children[act-1]; if(el) el.scrollIntoView(); } }
    else if(p.has('levels')){ goLevels(); ok=true; }
    else if(p.has('journal')){ JRNL.open('title'); ok=true; }
    else if(p.has('epilogue')){ JOURNEY.openEpilogue(true); ok=true; }   // peek: does not close the campaign
    this.deep=ok;
    return ok;
  },
  /* No prior flight of any kind: no missions unlocked past the first, no stars, nothing in
     done{} (basics/story completions land there). Deliberately the same test the returning-
     player nudge used, plus done{} — a player who has only flown the free lessons is not new. */
  isNewPlayer(){ return !(SAVE.data.unlocked>1
    ||Object.keys(SAVE.data.stars).length
    ||Object.keys(SAVE.data.done||{}).length); },
  /* The title screen wears one of two faces. */
  dressTitle(){
    const fresh=this.isNewPlayer();
    $('startBtn').textContent=fresh?'▶ START FLYING':'START TRAINING';
    // START FLYING already is that door; and once both gravity lessons are flown it is no one's
    $('basicsBtn').style.display=fresh||!JOURNEY.basics()?'none':'';
    $('journeyBtn').style.display=fresh?'':'none';
  },
  /* START TRAINING / START FLYING. A first-timer goes straight into The Fall; everyone else
     gets the Journey, unchanged. */
  start(){
    if(!this.isNewPlayer()){ JOURNEY.open(); return; }
    // launched AS a Journey stop, so its result card's NEXT walks the Journey forward
    const b=JOURNEY.basics(); if(!b||!JOURNEY.launch(b)) JOURNEY.open();
  },
};
$('journeyBtn').onclick=()=>{ AUD.init(); AUD.click(); JOURNEY.open(); };
ROUTE.dressTitle();

