/* ============================== ACCOUNT ==============================
   Sign-in against server/orbit-api.mjs, which only the VPS copy has (/api/* behind Caddy).
   The claude.ai artifact cannot reach any server and a file:// copy has none, so the row stays
   hidden unless GET /api/me answers the way the accounts server does. The server MERGES every
   save it receives, so this side only ever sends SAVE.data and adopts what comes back.
   Signing out clears this browser's progress (it is safe in the account): a classroom
   computer must not hand one player's campaign to the next. */
const ACCT={
  user:null, timer:0,
  async call(method,p,body){
    const r=await fetch('/api/'+p,{method,credentials:'same-origin',keepalive:method==='PUT',
      headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
    let j=null; try{ j=await r.json(); }catch(e){}
    return {status:r.status,j};
  },
  async boot(){
    if(typeof location==='undefined'||!/^https?:$/.test(location.protocol)) return;
    let r; try{ r=await this.call('GET','me'); }catch(e){ return; }
    if(!r.j||(r.status!==200&&r.status!==401)) return;      // not the accounts server: stay hidden
    $('acctRow').style.display=''; $('acctBtn').style.display=''; $('saveCodeNote').textContent=STR.saveCodeAcct;
    if(r.status===200){ this.user=r.j.username; await this.push(); }
    this.show();
  },
  adopt(save){ if(!save) return; Object.assign(SAVE.data,save); STORE.call(SAVE); UI.buildLevels(); },
  async push(){
    clearTimeout(this.timer); this.timer=0; if(!this.user) return;
    try{ const r=await this.call('PUT','save',{save:SAVE.data});
      if(r.status===200) this.adopt(r.j.save);
      else if(r.status===401){ this.user=null; this.show(); }   // session ended elsewhere
    }catch(e){}                                                  // offline: localStorage still has it
  },
  dirty(){ if(this.user&&!this.timer) this.timer=setTimeout(()=>this.push(),3000); },
  async sign(create){
    let r;
    try{ r=await this.call('POST',create?'signup':'login',{username:$('acctName').value.trim(),password:$('acctPw').value,save:SAVE.data}); }
    catch(e){ UI.toast(STR.acctOffline,'warn'); return; }
    if(r.status!==200&&r.status!==201){ UI.toast((r.j&&r.j.error)||STR.acctOffline,'warn'); return; }
    $('acctPw').value=''; this.user=r.j.username; this.adopt(r.j.save); this.show();
    UI.toast(STR.f(create?'acctCreated':'acctWelcome',{name:this.user}),'good');
  },
  async signOut(){
    await this.push();
    try{ await this.call('POST','logout',{}); }catch(e){}
    this.user=null; this.show();
    SAVE.data=JSON.parse(JSON.stringify(SAVE_DEFAULTS)); STORE.call(SAVE); UI.buildLevels();
    UI.toast(STR.acctOut,'good');
    setTimeout(()=>{ try{ location.reload(); }catch(e){} },1500);   // prefs read at boot reset too
  },
  show(){ const on=!!this.user;
    $('acctForm').style.display=on?'none':'flex'; $('acctOutBtn').style.display=on?'':'none';
    $('acctNote').textContent=on?STR.f('acctSignedIn',{name:this.user}):STR.acctNote;
    $('acctBtn').textContent=on?'👤 '+this.user.toUpperCase()+' · SIGNED IN':'👤 SIGN IN · SAVE YOUR PROGRESS'; },
};
const STORE=SAVE.store;                      // every save in the game now also schedules a push
SAVE.store=function(){ STORE.call(this); ACCT.dirty(); };
$('acctForm').addEventListener('submit',e=>{ e.preventDefault(); AUD.click(); ACCT.sign(false); });
$('acctNewBtn').onclick=()=>{ AUD.click(); ACCT.sign(true); };
$('acctBtn').onclick=()=>{ AUD.init(); AUD.click(); goLevels();      // the form sits under the grid
  $('acctRow').scrollIntoView({block:'center'}); if(!ACCT.user) $('acctName').focus({preventScroll:true}); };
$('acctOutBtn').onclick=()=>{ AUD.click(); ACCT.signOut(); };
window.addEventListener('pagehide',()=>{ if(ACCT.timer) ACCT.push(); });
ACCT.boot();
