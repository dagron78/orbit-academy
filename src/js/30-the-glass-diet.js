/* ============================== THE GLASS DIET ==============================
   Debt R5. The warp pod carried seven buttons (⌖ ◔ ⏸ 🔊 ? ↺ ☰) of which two or three
   matter in flight, and the whole bar wrapped to ~190px of a 730px phone viewport. On a
   COARSE POINTER ONLY, those seven move into a sheet behind one ··· control. This is the
   ▾ ALL strip chip's disclosure pattern (aria-expanded + aria-controls), not a modal — the
   sheet is part of the HUD, joins UI.INERT so screens still make it unreachable, and the
   buttons themselves MOVE (same nodes, same handlers, same data-explain), so there is one
   copy of every control and the desktop bar is byte-identical to the committed design. */
const GLASS={
  FOLD:['focusBtn','kepBtn','pauseBtn','muteBtn','explainBtn','restartBtn','menuBtn'],
  open:false, folded:false,
  init(){
    if(!coarsePointer()) return;               // the desktop keeps the committed design
    const sheet=$('moreSheet'), btn=$('moreBtn');
    for(const id of this.FOLD){ const b=$(id); if(b) sheet.appendChild(b); }
    this.folded=true;
    btn.style.display='';
    btn.onclick=()=>{ AUD.click(); this.toggle(); };
    // a tapped control has been used; the sheet's job is done — close behind it.
    // (ESC-close lives in the game's one keydown handler, which asks GLASS.open first.)
    if(sheet.addEventListener) sheet.addEventListener('click',e=>{ const t=e.target;
      if(t&&(String(t.tagName||'').toLowerCase()==='button'||(t.closest&&t.closest('button'))))
        this.toggle(false); });
  },
  toggle(f){
    const was=this.open;
    this.open=f===undefined?!this.open:!!f;
    const sheet=$('moreSheet'), btn=$('moreBtn');
    sheet.style.display=this.open?'flex':'none';
    if(btn.setAttribute) btn.setAttribute('aria-expanded',this.open?'true':'false');
    // focus follows the disclosure: in on open, back to the trigger on close
    if(this.open&&sheet.children[0]&&sheet.children[0].focus) sheet.children[0].focus();
    else if(was&&!this.open&&btn.focus) btn.focus();
  },
};
GLASS.init();

