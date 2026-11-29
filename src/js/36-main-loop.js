/* ============================== MAIN LOOP ============================== */
AUD.muted=!!SAVE.data.muted; if(AUD.muted)$('muteBtn').textContent='🔇';
startDemo();

// A URL that names a destination wins over the title screen. Do this after startDemo() so the
// attract sim exists for whatever screen we land on, and before the first frame is scheduled.
ROUTE.apply();

// Returning players get one nudge that the Journey exists. Not for a deep link or an embed —
// that visitor was sent to one specific thing and is not looking for a campaign — and not for
// a brand-new player, whose title screen now says THE JOURNEY on it in plain sight.
if(!ROUTE.deep&&!ROUTE.min&&!ROUTE.isNewPlayer())
  HINTS.show('journey',STR.hintJourney);

let lastHud=0, lastFit=0, lastToastFit=0;
function frame(now){
  const realDt=Math.min((now-(G.lastFrame||now))/1000,0.1);
  G.lastFrame=now;
  /* Re-measure the wrapping furniture at 2 Hz on a narrow viewport. Above the mode dispatch,
     because every mode below returns early and all three labs need it: their bar and side
     panel change height as lessons advance, and --barH / --sideH are what keep the lesson
     card, the readouts and the controls from landing on each other. Costs nothing on a
     desktop, where no rule reads those vars. */
  if(now-lastFit>500&&narrowView()){ UI.fitHud(); lastFit=now; }
  if(now-lastToastFit>500&&!narrowView()){ lastToastFit=now; UI.toastClear(); }
  if(G.mode==='well'){ WELL.frame(realDt); requestAnimationFrame(frame); return; }
  if(G.mode==='hole'){ HOLE.frame(realDt); requestAnimationFrame(frame); return; }
  if(G.mode==='wander'){ WAND.frame(realDt); requestAnimationFrame(frame); return; }
  if(G.mode==='run'||G.demo&&(G.mode==='title'||G.mode==='levels'||G.mode==='brief'||G.mode==='journey')){
    // manual rotation (real-time)
    if(G.mode==='run'&&!G.demo){
      if(INPUT.rotL||INPUT.rotR){
        setLock(null);
        const dR=3.2*realDt*((INPUT.fine||INPUT.fineLatch)?0.3:1);
        G.S.att+=(INPUT.rotL?1:-1)*dR;
        G.S.flags.rot=(G.S.flags.rot||0)+dR;
      }
      step(realDt);
    } else if(G.demo){ step(realDt); }
  }
  // particles
  for(let i=G.particles.length-1;i>=0;i--){ const p=G.particles[i];
    p.x+=p.vx*realDt*40; p.y+=p.vy*realDt*40; p.life-=realDt*0.9;
    if(p.life<=0) G.particles.splice(i,1); }
  // prediction refresh
  if(G.mode==='run'&&!G.demo){
    const every=(INPUT.thrust||G.S.lock)?(G.L.predEvery||200):450;
    if(now-G.predAt>every){ G.pred=predict(); NODE.anchor(G.pred);
      G.nodePred=(G.node&&G.node.t>G.S.t)?NODE.path():null; G.predAt=now; }
  }
  render(now);
  if(now-lastHud>140&&(G.mode==='run'||G.mode==='paused'||G.mode==='over')){ UI.updateHud(); MIRROR.update(); lastHud=now; }
  RPL.tick(now);                            // the result screen's replay, on the one frame loop
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
