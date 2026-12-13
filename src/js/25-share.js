/* ============================== SHARE ==============================
   Debt R1, from slice 1: the deep-link grammar shipped with nothing anywhere in the game
   that admitted it existed. A link's audience is a teacher rather than a pilot, so these
   controls are deliberately quiet — but they are present, on the three things worth
   linking to: a mission briefing, a lab lesson, and now a flown run. */
const SHARE={
  url(q){
    if(typeof location==='undefined') return '?'+q;      // headless: the query is the answer
    const base=(location.origin||'')+(location.pathname||'');
    return (base||'')+'?'+q;
  },
  /* Copy, with fallbacks, because the clipboard API is absent on a plain-http page, rejects
     without a user gesture, and — the case that actually bit, in Chrome, on localhost —
     can simply NEVER SETTLE while a permission prompt is pending. A promise that hangs left
     the button unchanged and the player told nothing at all, which is the one outcome this
     must not have. So: race it against a timer, fall back to execCommand, and failing even
     that, put the URL on screen in a toast you are allowed to select. */
  COPY_WAIT:1200,
  copy(text,btn,label,words){   // words: optional {btn,toast} for a copy that is not a link
    let settled=false;
    const done=won=>{
      if(settled) return; settled=true;
      if(won&&btn){ btn.classList.add('done');
        const was=btn.textContent; btn.textContent=words?words.btn:STR.linkCopied;
        setTimeout(()=>{ btn.textContent=was; btn.classList.remove('done'); },2400); }
      if(won) UI.toast(words?words.toast:STR.f('linkCopiedToast',{what:label}),'good');
      else UI.toast(text,'warn pick');
    };
    const fallback=()=>done(this.legacy(text));
    try{
      if(navigator&&navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(()=>done(true),fallback);
        setTimeout(fallback,this.COPY_WAIT);
        return;
      }
    }catch(e){}
    fallback();
  },
  legacy(text){
    try{
      const ta=document.createElement('textarea');
      ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      const ok=document.execCommand&&document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    }catch(e){ return false; }
  },
  mission(L){ this.copy(this.url('mission='+L.n),$('bfLinkBtn'),STR.linkBriefing); },
  lab(kind,lesson,btn){
    const q=kind==='wanderer'?'lab=wanderer':('lab='+kind+'&lesson='+(lesson+1));   // 1-based in the URL
    this.copy(this.url(q),btn,STR.linkLesson);
  },
  /* A run link opens the mission with the run loaded as the ghost to race. It carries a
     performance, not a permission: ROUTE gives it exactly what ?mission= already gives, and
     the run itself writes nothing at all. */
  run(L,rec){
    const enc=RUNC.encode(rec);
    if(!enc){ UI.toast(STR.nothingToShare,'warn'); return; }
    this.copy(this.url('mission='+L.n+'&run='+enc),$('rpLinkBtn'),STR.linkRace);
  },
  /* A designed mission travels whole: the spec AND the reference run that proved it flyable.
     There is no form of this link that carries one without the other (P5). */
  level(spec,proof){
    const enc=DSGN.encode(spec,proof);
    if(!enc){ UI.toast(STR.nothingToShare,'warn'); return; }
    this.copy(this.url('level='+enc),$('dsLinkBtn'),STR.wsLinkLevel);
  },
};

