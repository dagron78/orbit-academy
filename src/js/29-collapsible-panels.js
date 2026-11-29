/* ============================== COLLAPSIBLE PANELS ==============================
   Debt R13. Every HUD/lesson panel gets a − / ▸ control; collapsed state is a class
   (`clps`) plus the saved preference, never a display write — UI.layoutHud() stays the
   one writer of #telemetry's display, and the CSS keeps each panel's .pkeep children
   (title row, and the goal line where one exists) so a collapsed player is never blind.
   State persists per panel in SAVE.data.ui, so a lesson card dismissed once stays out
   of the way for the whole session and the next one. */
const CLPS={
  /* tutPrompt is here because it sits bottom-centre over the planet, and a level framed on
     the whole globe (the cannon) puts it squarely across the southern limb — the arc the
     lesson is asking you to watch. Collapsed it leaves just its own ▸ chip, and the state
     persists, so a player who wants the view keeps it. */
  PANELS:['missionPanel','telemetry','nodePod','tutPrompt','wLesson','wEnergy','hLesson','hSide','nLesson','nSide'],
  btns:{},
  init(){
    for(const id of this.PANELS){
      const p=$(id); if(!p||!p.appendChild) continue;
      const b=document.createElement('button');
      b.className='clpsBtn';
      b.onclick=()=>{ AUD.init(); AUD.click(); this.toggle(id); };
      p.appendChild(b); this.btns[id]=b;
      this.apply(id,this.on(id));
    }
  },
  /* On a phone these start collapsed until the player says otherwise: open, the mission
     panel and a lab's side panel covered the ship, the planet and the well — the very
     thing each lesson says to watch. A saved choice always wins. */
  PHONE:['missionPanel','wEnergy','hSide','nSide'],
  on(id){ const u=SAVE.data.ui;
    if(u&&u[id]!==undefined) return !!u[id];
    return narrowView()&&this.PHONE.indexOf(id)>=0; },
  apply(id,collapsed){
    const p=$(id); if(!p) return;
    p.classList.toggle('clps',!!collapsed);
    const b=this.btns[id]; if(!b) return;
    b.textContent=collapsed?'▸':'−';
    if(b.setAttribute){ b.setAttribute('aria-expanded',collapsed?'false':'true');
      b.setAttribute('aria-label',collapsed?STR.expand:STR.collapse); }
  },
  toggle(id){
    SAVE.data.ui=SAVE.data.ui||{};
    const p=$(id);
    SAVE.data.ui[id]=!(p&&p.classList&&p.classList.contains('clps'));
    this.apply(id,SAVE.data.ui[id]);
    SAVE.store();
    UI.fitHud();   // a collapsed side panel frees exactly the height the labs position off
  },
};
CLPS.init();

