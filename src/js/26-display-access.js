/* ============================== DISPLAY & ACCESS ==============================
   The screen behind ◐ DISPLAY. Two choices, both persisted in SAVE beside `muted` and
   `explain`: which palette, and whether things move.

   Built as radio-ish buttons rather than a select, because a <select>'s options cannot carry
   the swatch strip — and the swatches are the point: you should be able to SEE what a
   palette does to the five colours that mean something before you commit to it. Each option
   carries aria-checked, so which one is live is legible to a screen reader that will never
   see a swatch at all. */
const ACCESS={
  open(from){ this.back=from||G.mode; this.build(); UI.showScreen('accessScreen'); G.mode='access'; },
  close(){ const b=this.back;
    if(b==='paused'){ G.mode='paused'; UI.showScreen('pauseScreen'); }
    else { G.mode='title'; UI.showScreen('titleScreen'); } },
  build(){
    const pal=$('palOpts'); pal.innerHTML='';
    for(const key of Object.keys(PAL.SETS)){
      const s=PAL.SETS[key], b=document.createElement('button');
      b.className='optbtn';
      b.innerHTML='<span class="om">'+(PAL.name===key?'◉':'◯')+'</span>'+
        '<span class="on">'+escHtml(s.label)+'</span>'+
        '<span class="osw">'+PAL.MEAN.map(t=>'<i style="background:'+s[t]+'"></i>').join('')+'</span>'+
        '<span class="od">'+escHtml(s.note)+'</span>';
      if(b.setAttribute){ b.setAttribute('role','radio');
        b.setAttribute('aria-checked',PAL.name===key?'true':'false'); }
      b.onclick=()=>{ AUD.click(); PAL.set(key); this.build();
        UI.toast(STR.f('paletteSet',{label:s.label}),'good','palette'); UI.announce(STR.f('sayPalette',{label:s.label}));
        UI.focusScreen('accessScreen'); };
      pal.appendChild(b);
    }
    const mot=$('motOpts'); mot.innerHTML='';
    const MOT=[['auto',STR.motAuto,STR.motAutoNote],['reduce',STR.motReduce,STR.motReduceNote],
               ['full',STR.motFull,STR.motFullNote]];
    for(const [key,label,note] of MOT){
      const b=document.createElement('button'); b.className='optbtn';
      const on=(SAVE.data.motion||'auto')===key;
      b.innerHTML='<span class="om">'+(on?'◉':'◯')+'</span><span class="on">'+label+'</span>'+
        '<span class="od">'+escHtml(note)+'</span>';
      if(b.setAttribute){ b.setAttribute('role','radio'); b.setAttribute('aria-checked',on?'true':'false'); }
      b.onclick=()=>{ AUD.click(); MOTION.set(key); this.build();
        UI.announce(STR.f('sayMotion',{label:label})); UI.focusScreen('accessScreen'); };
      mot.appendChild(b);
    }
  },
};
$('accessBtn').onclick=()=>{ AUD.click(); ACCESS.open('title'); };
$('psAccessBtn').onclick=()=>{ AUD.click(); ACCESS.open('paused'); };
$('accBackBtn').onclick=()=>{ AUD.click(); ACCESS.close(); };

