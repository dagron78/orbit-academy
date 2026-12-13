/* ============================== SAVE ============================== */
/* `runs{}` (slice 3) holds the encoded burn schedule of your best flight of each mission,
   keyed like stars/best — a few hundred bytes each, and the ghost you race next time. It is
   written only alongside a new best in endLevel, and an old save simply has none.

   `sandbox{}` (Payoff P5) is the designer's own scoreboard and NOTHING ELSE READS IT. A
   `?level=` link authorizes the mission it carries and writes no campaign progress at all —
   not a star, not an unlock, not a done{} entry — so a class that flies a teacher's designed
   mission still arrives at the campaign as new players. Its keys are 'l'+n with n in the
   reserved sandbox range (DSGN.N0..N1), which no campaign level can enter; the suite derives
   that non-collision from LEVELS rather than trusting this comment. */
const SAVE={data:{unlocked:1,stars:{},best:{},runs:{},muted:false,explain:false,kepler:false,journal:{},hints:{},
    done:{},wellDone:false,holeDone:false,wanderDone:false,ehtSeen:false,epilogueSeen:false,
    holeMax:-1,acts:{},palette:'std',motion:'auto',ui:{},sandbox:{}},
  load(){ try{ const s=localStorage.getItem('orbit-academy-v1'); if(s){ const d=JSON.parse(s); Object.assign(this.data,d);
    // pre-ehtSeen saves: the EHT reprise used to share holeDone, so a finished campaign stays finished
    if(d.epilogueSeen&&d.ehtSeen===undefined) this.data.ehtSeen=true;
    // pre-P6 saves: under the old chain arithmetic, unlocked=15 could only mean "M14 won"
    // (15/16/17 are free and never wrote it) — such a player has earned the P6 missions
    if(d.unlocked===15) this.data.unlocked=18;
    /* Pre-cannon saves: Gravity Basics was four lessons at l-4..l-1 and is now two. The
       cannon (l-4) is credited to anyone who finished the OLD lesson 3, Newton's Cannonball
       at l-2 — that is the beat the folded lesson is judged on, so a player who only ever
       watched The Fall is not handed a lesson they never flew. l-3 and l-2 then have no
       level to name and are dropped, so the grid and the Journey cannot count a lesson that
       no longer exists. l-1 keeps its own key and needs no migration at all. */
    const dn=this.data.done;
    if(dn&&(dn['l-3']!==undefined||dn['l-2']!==undefined)){
      if(dn['l-2']) dn['l-4']=true;
      delete dn['l-3']; delete dn['l-2']; this.store();
    } } }catch(e){} },
  store(){ try{ localStorage.setItem('orbit-academy-v1',JSON.stringify(this.data)); }catch(e){} },
  /* SAVE CODE: progress lives in ONE browser's localStorage (the artifact, the VPS and a second
     device each start empty), so the whole save travels as text you copy and paste.
     'OA1.' + base64 of the UTF-8 JSON. fromCode returns null for anything that is not a save;
     a good code REPLACES this browser's progress (the migrations in load() still run on it). */
  code(){ const b=new TextEncoder().encode(JSON.stringify(this.data)); let s='';
    for(const x of b) s+=String.fromCharCode(x); return 'OA1.'+btoa(s); },
  fromCode(c){ try{ c=String(c).replace(/\s+/g,''); if(!c.startsWith('OA1.')) return null;
      const d=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(c.slice(4)),ch=>ch.charCodeAt(0))));
      return d&&typeof d==='object'&&!Array.isArray(d)&&typeof d.unlocked==='number'&&d.stars&&typeof d.stars==='object'?d:null;
    }catch(e){ return null; } },
  loadCode(c){ const d=this.fromCode(c); if(!d) return false;
    const keep=JSON.stringify(d); this.data=JSON.parse(JSON.stringify(SAVE_DEFAULTS));
    try{ localStorage.setItem('orbit-academy-v1',keep); }catch(e){}
    Object.assign(this.data,d); this.load(); this.store(); return true; }};
const SAVE_DEFAULTS=JSON.parse(JSON.stringify(SAVE.data));
SAVE.load();

