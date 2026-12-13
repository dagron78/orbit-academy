/* ============================== INPUT ============================== */
/* Hold-to-act controls. THRUST and the two rotate buttons are pointer-held, which meant that
   tabbing to one and pressing Space did nothing at all — a browser synthesises a `click` for
   Space on a button, and there is no click handler here to catch. So they take a key hold
   too: Space or Enter down = held, up = released, and blur releases in case focus moves
   mid-hold (otherwise the engine stays lit forever, which is a physics bug caused by a
   keyboard bug). */
function bindHold(el,down,up){
  el.addEventListener('pointerdown',e=>{e.preventDefault();AUD.init();down();});
  el.addEventListener('pointerup',()=>up&&up());
  el.addEventListener('pointerleave',()=>up&&up());
  el.addEventListener('pointercancel',()=>up&&up());
  el.addEventListener('keydown',e=>{ if(e.key!==' '&&e.key!=='Enter') return;
    e.preventDefault(); if(e.repeat) return; AUD.init(); down(); });
  el.addEventListener('keyup',e=>{ if(e.key!==' '&&e.key!=='Enter') return;
    e.preventDefault(); up&&up(); });
  el.addEventListener('blur',()=>up&&up());
}
bindHold($('thrustBtn'),()=>{INPUT.thrust=true;press($('thrustBtn'),true);},
  ()=>{INPUT.thrust=false;press($('thrustBtn'),false);});
bindHold($('rotL'),()=>INPUT.rotL=true,()=>INPUT.rotL=false);
bindHold($('rotR'),()=>INPUT.rotR=true,()=>INPUT.rotR=false);
// L17 has no engine, so the flight pod (and its ⟲ ⟳) is hidden; the survey pod carries its own
bindHold($('survRotL'),()=>INPUT.rotL=true,()=>INPUT.rotL=false);
bindHold($('survRotR'),()=>INPUT.rotR=true,()=>INPUT.rotR=false);
$('proBtn').onclick=()=>{ AUD.click(); setLock(G.S.lock==='pro'?null:'pro'); };
$('retBtn').onclick=()=>{ AUD.click(); setLock(G.S.lock==='retro'?null:'retro'); };
$('fineBtn').onclick=()=>{ AUD.click(); INPUT.fineLatch=!INPUT.fineLatch; press($('fineBtn'),INPUT.fineLatch); };
/* The time director yields to the first warp press, and + at the top rung hands it back. */
function warpStep(d){ const L=G.L; if(!L) return;
  if(PACE.on){ PACE.manual(); if(d<0&&G.warpIdx>0) G.warpIdx--; }
  else if(d>0&&L.pace&&G.warpIdx>=warpLadderMax(L)) PACE.start(L);
  else if(d>0){ if(G.warpIdx<warpLadderMax(L)) G.warpIdx++; }
  else if(G.warpIdx>0) G.warpIdx--;
  UI.syncWarp(); }
$('warpUp').onclick=()=>{ AUD.click(); warpStep(1); };
$('warpDn').onclick=()=>{ AUD.click(); warpStep(-1); };
$('focusBtn').onclick=()=>{ AUD.click(); G.cam.auto=false; const l=focusList(); G.cam.focus=l[(l.indexOf(G.cam.focus)+1)%l.length];
  G.cam.panX=0;G.cam.panY=0; UI.syncFocus(); UI.toast(STR.f('camera',{name:focusName()})); };
/* R15: a stray drag used to strand the camera with no way back short of cycling F through
   the whole focus list. Recenter = zero the pan, keep the focus. Reachable three ways —
   the chip (which only appears once the camera is actually off), SHIFT+F, double-click. */
$('recenterBtn').onclick=()=>{ AUD.click(); recenterCam(); };
function recenterCam(){ if(G.L&&G.L.cannon&&!G.cam.auto){ G.cam.auto=true; G.cam.panX=0; G.cam.panY=0; G.cam.at=0; return; }
  if(!G.cam.panX&&!G.cam.panY) return;
  G.cam.panX=0; G.cam.panY=0; UI.toast(STR.f('recentered',{name:focusName()})); }
$('pauseBtn').onclick=()=>togglePause();
$('muteBtn').onclick=()=>{ AUD.init(); AUD.muted=!AUD.muted; SAVE.data.muted=AUD.muted; SAVE.store();
  $('muteBtn').textContent=AUD.muted?'🔇':'🔊';
  if($('muteBtn').setAttribute) $('muteBtn').setAttribute('aria-pressed',AUD.muted?'true':'false'); if(AUD.muted)AUD.thrust(false); };
$('explainBtn').onclick=()=>{ AUD.click(); EXP.toggle(); };
$('exposeBtn').onclick=()=>{ AUD.init(); doExpose(); };
$('rpPlayBtn').onclick=()=>{ AUD.click(); RPL.play(); };
$('rsWellBtn').onclick=()=>{ AUD.click(); if(G.run&&G.L) WELL.openReplay(G.L,G.run,'result'); };
$('rpLinkBtn').onclick=()=>{ AUD.click(); if(G.run&&G.L) SHARE.run(G.L,G.run); };
$('saveCopyBtn').onclick=()=>{ AUD.click(); SHARE.copy(SAVE.code(),$('saveCopyBtn'),'',{btn:STR.saveCopied,toast:STR.saveCopiedToast}); };
$('saveLoadBtn').onclick=()=>{ AUD.click(); const box=$('saveCodeIn');
  if(!SAVE.loadCode(box.value)){ UI.toast(STR.saveBad,'warn'); return; }
  box.value=''; UI.buildLevels(); UI.toast(STR.saveLoaded,'good');
  // palette, motion, sound and the sketch are read at boot: a reload applies them (refused in some frames — harmless)
  setTimeout(()=>{ try{ location.reload(); }catch(e){} },1500); };
$('bfLinkBtn').onclick=()=>{ AUD.click(); if(G.pendingLevel) SHARE.mission(G.pendingLevel); };
$('wLinkBtn').onclick=()=>{ AUD.click(); SHARE.lab('well',WELL.lesson,$('wLinkBtn')); };
$('hLinkBtn').onclick=()=>{ AUD.click(); SHARE.lab('horizon',HOLE.lesson,$('hLinkBtn')); };
$('nLinkBtn').onclick=()=>{ AUD.click(); SHARE.lab('wanderer',0,$('nLinkBtn')); };
/* The strip's ▾ ALL chip opens the full table. Delegated, because buildStrip() replaces the
   cells whenever the row set changes. Only the chip toggles — the cells themselves stay free
   to answer an Explain Mode tap. */
$('telStrip').addEventListener('click',e=>{
  if(e.target&&e.target.closest&&e.target.closest('.tmore')){ AUD.init(); AUD.click(); UI.toggleTel(); } });
// a phone that rotates is a viewport that crosses the breakpoint mid-flight
window.addEventListener('resize',()=>UI.layoutHud());

