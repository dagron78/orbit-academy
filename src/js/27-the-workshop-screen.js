/* ============================== THE WORKSHOP · SCREEN ==============================
   The presentation half of P5. DSGN (above GAME STATE) owns no DOM at all — that is what
   lets the suite call the schema, the codec and the solver directly — so everything that
   touches a field or a card lives here, the same split FLIGHT RECORDER / REPLAY ON THE
   RESULT SCREEN already uses.

   The model is `WORK.spec` and the DOM is a view over it: every control calls set()/setGoal()
   and the form is repainted from the model, never read back out of the page. That is what
   makes the editor drivable headlessly AND what keeps one source of truth for what gets
   encoded into a link.

   Two rules the buttons enforce, and the reason each is where it is:
     TEST FLY  opens as soon as the spec is legal — an author must be able to fly a draft.
     🔗 LINK   opens only once the solver has produced a run that completes the mission.
               There is no third state and no override. */
const WORK={
  spec:null, clean:null, problems:[], solved:null, back:'title', rows:{}, inputs:{},
  /* The mission the workshop opens on: a 300 km start, up to a 1,200 km apoapsis, rounded
     off. Deliberately solvable, so a first-time author's first VERIFY says yes. */
  DEF:{name:'Low Lap', alt0:300, dv:1200, s3:600, s2:800,
    goals:[{k:'ap',a:1200},{k:'ecc',a:0.02}]},
  /* `exp` keys the row's label into the EXPLAIN registry (First Words, debt R19): with
     Explain Mode on, the form's own vocabulary explains itself like any cockpit readout. */
  FIELDS:[
    {f:'name', lab:()=>STR.wsFName, cls:'nm',  type:'text'},
    {f:'alt0', lab:()=>STR.wsFAlt,  cls:'num', type:'number', unit:'km',  exp:'alt'},
    {f:'dv',   lab:()=>STR.wsFDv,   cls:'num', type:'number', unit:'m/s', exp:'dv'},
    {f:'s3',   lab:()=>STR.wsFS3,   cls:'num', type:'number', unit:'m/s', exp:'dv'},
    {f:'s2',   lab:()=>STR.wsFS2,   cls:'num', type:'number', unit:'m/s', exp:'dv'},
  ],
  init(){
    $('designBtn').onclick=()=>{ AUD.init(); AUD.click(); this.open('title'); };
    $('designBtn2').onclick=()=>{ AUD.init(); AUD.click(); this.open('levels'); };
    $('dsAddBtn').onclick=()=>{ AUD.click(); this.addGoal(); };
    $('dsResetBtn').onclick=()=>{ AUD.click(); this.reset(); };
    $('dsBackBtn').onclick=()=>{ AUD.click(); this.close(); };
    $('dsVerifyBtn').onclick=()=>{ AUD.click(); this.verify(); };
    $('dsFlyBtn').onclick=()=>{ AUD.click(); this.fly(); };
    $('dsLinkBtn').onclick=()=>{ AUD.click(); this.share(); };
    $('rsWorkBtn').onclick=()=>{ AUD.click(); this.open('title'); };
  },
  open(from){
    this.back=from||'title';
    if(!this.spec) this.reset(true); else this.recheck();
    UI.showHud(false);
    G.mode='design';
    if(!G.demo) startDemo();
    this.render();
    UI.showScreen('designScreen');
    HINTS.show('workshop',STR.hintWorkshop);
  },
  close(){ if(this.back==='levels') goLevels();
    else { G.mode='title'; UI.showScreen('titleScreen'); } },
  reset(quiet){ this.spec=JSON.parse(JSON.stringify(this.DEF)); this.recheck();
    if(!quiet) this.render(); },
  /* Re-validate against the canonical form of whatever is currently typed. Any edit throws
     away the last verification — a link must never carry a proof of a different mission. */
  recheck(){ this.solved=null; this.clean=DSGN.norm(this.spec);
    this.problems=DSGN.validate(this.clean); },
  set(f,v){ this.spec[f]=v; this.recheck(); this.paint(); },
  setGoal(i,f,v){
    const g=this.spec.goals[i]; if(!g) return;
    if(f==='k'){
      const K=DSGN.KINDS[v]; if(!K) return;
      g.k=v; g.a=K.def; if(K.n>1) g.b=K.def2; else delete g.b;
      this.recheck(); this.render(); return;
    }
    g[f]=v; this.recheck(); this.paint();
  },
  addGoal(){ if(this.spec.goals.length>=DSGN.MAX_GOALS) return;
    this.spec.goals.push({k:'pe',a:DSGN.KINDS.pe.def}); this.recheck(); this.render(); },
  delGoal(i){ this.spec.goals.splice(i,1); this.recheck(); this.render(); },
  /* The compiled level: with its proof and its reference cost once verified, a bare draft
     before that. Built fresh each time, so it can never be stale against the form. */
  level(){ return (this.solved&&this.solved.ok)
    ? DSGN.build(this.clean,this.solved.rec,this.solved.dv) : DSGN.build(this.clean); },
  verify(){
    this.recheck();
    if(this.problems.length){ this.paint(); return null; }
    this.solved=DSGN.solve(DSGN.build(this.clean));
    this.paint();
    UI.announce($('dsVerdict').textContent);
    return this.solved;
  },
  fly(){
    this.recheck();
    if(this.problems.length){ this.paint(); return false; }
    const L=this.level();
    // the reference run is the ghost you race, through the same G.challenge door ?run= uses
    G.challenge=L.proof?Object.assign({},L.proof,{ref:true}):null;
    G.fromJourney=false; G.journeyRun=false;
    UI.hideScreens();
    startLevel(L);
    return true;
  },
  share(){ if(!(this.solved&&this.solved.ok)) return;
    SHARE.level(this.clean,this.solved.rec); },
  /* A mission that arrived by link loads into the editor as well as onto the canvas, so the
     thing a student receives is also a thing they can take apart and change. */
  adopt(L){
    this.spec=JSON.parse(JSON.stringify(L.spec));
    this.recheck();
    this.solved={ok:true,dv:L.ref,rec:L.proof,tried:0};
    G.challenge=Object.assign({},L.proof,{ref:true});
  },
  /* ---- the view ---- */
  field(f,labTxt,el,unit,cls,exp){
    const row=document.createElement('div'); row.className='dsRow';
    const lab=document.createElement('span'); lab.className='dsLab'; lab.textContent=labTxt;
    if(exp&&lab.setAttribute) lab.setAttribute('data-explain',exp);
    row.appendChild(lab); row.appendChild(el);
    if(unit){ const u=document.createElement('span'); u.className='dsUnit'; u.textContent=unit;
      row.appendChild(u); }
    this.rows[f]=row;
    return row;
  },
  input(type,cls,val,label,on){
    const e=document.createElement('input');
    e.type=type; e.className=cls; e.value=String(val);
    if(e.setAttribute) e.setAttribute('aria-label',label);
    e.oninput=()=>on(e.value); e.onchange=()=>on(e.value);
    return e;
  },
  render(){
    const form=$('dsForm'); form.innerHTML=''; this.rows={}; this.inputs={};
    for(const F of this.FIELDS){
      const inp=this.input(F.type,F.cls,this.spec[F.f],F.lab(),v=>this.set(F.f,v));
      this.inputs[F.f]=inp;
      form.appendChild(this.field(F.f,F.lab(),inp,F.unit,null,F.exp));
    }
    this.spec.goals.forEach((g,i)=>{
      const K=DSGN.KINDS[g.k]||DSGN.KINDS.ap, name=STR.f('wsFGoal',{n:i+1});
      const row=document.createElement('div'); row.className='dsRow';
      const lab=document.createElement('span'); lab.className='dsLab'; lab.textContent=name;
      if(lab.setAttribute) lab.setAttribute('data-explain',K.exp||'ap');
      row.appendChild(lab);
      const sel=document.createElement('select');
      if(sel.setAttribute) sel.setAttribute('aria-label',name);
      for(const k of DSGN.KEYS()){
        const op=document.createElement('option');
        op.value=k; op.textContent=STR[DSGN.KINDS[k].pick];
        if(k===g.k){ op.selected=true; if(op.setAttribute) op.setAttribute('selected','selected'); }
        sel.appendChild(op);
      }
      sel.value=g.k;
      sel.onchange=()=>this.setGoal(i,'k',sel.value);
      row.appendChild(sel);
      row.appendChild(this.input('number','num',g.a,name,v=>this.setGoal(i,'a',v)));
      if(K.n>1) row.appendChild(this.input('number','num',g.b,name,v=>this.setGoal(i,'b',v)));
      if(K.unit){ const u=document.createElement('span'); u.className='dsUnit'; u.textContent=K.unit;
        row.appendChild(u); }
      const del=document.createElement('button');
      del.className='ghostbtn'; del.textContent='✕';
      if(del.setAttribute) del.setAttribute('aria-label',STR.f('wsRemoveGoal',{n:i+1}));
      del.onclick=()=>{ AUD.click(); this.delGoal(i); };
      row.appendChild(del);
      this.rows['g'+i]=row;
      form.appendChild(row);
    });
    this.paint();
  },
  /* Everything that changes with a keystroke but not with the shape of the form: which rows
     are marked, the problem list, the verdict, and which buttons are alive. */
  paint(){
    const bad={};
    for(const p of this.problems) bad[p.f]=true;
    for(const k in this.rows) this.rows[k].classList.toggle('bad',!!bad[k]);
    const ul=$('dsProblems'); ul.innerHTML='';
    for(const p of this.problems){
      const li=document.createElement('li'); li.textContent=p.msg; ul.appendChild(li); }
    const v=$('dsVerdict');
    v.classList.remove('ok'); v.classList.remove('no');
    if(this.problems.length) v.textContent=STR.wsFixFirst;
    else if(!this.solved) v.textContent=STR.wsDraft;
    else if(this.solved.ok){ v.classList.add('ok');
      v.textContent=STR.f('wsVerdictOk',{dv:this.solved.dv.toLocaleString('en-US'),
        budget:Math.round(this.clean.dv).toLocaleString('en-US')}); }
    else { v.classList.add('no'); v.textContent=STR.f('wsVerdictNo',{n:this.solved.tried}); }
    const live=!!(this.solved&&this.solved.ok);
    $('dsLinkBtn').disabled=!live;
    $('dsVerifyBtn').disabled=this.problems.length>0;
    $('dsFlyBtn').disabled=this.problems.length>0;
    $('dsAddBtn').disabled=this.spec.goals.length>=DSGN.MAX_GOALS;
    $('dsMeta').textContent=live
      ?STR.f('wsMetaOk',{dv:this.solved.dv.toLocaleString('en-US')}):STR.wsMetaDraft;
  },
};
WORK.init();

