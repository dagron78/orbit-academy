/* ============================== PALETTE ==============================
   Slice 5, "Open Doors". Meaning in this game used to ride on amber-vs-cyan and
   green-vs-red: objective ticks green, failures red, Δv amber, trajectories cyan. A pilot
   with deuteranopia was reading a different game. Two things fix that, and they are
   deliberately independent:

     1. NEVER COLOUR ALONE (see SIGNALS below). Every colour-coded state also carries a
        glyph or a word. This is what makes the palette a PREFERENCE rather than a crutch.
     2. This module — alternative palettes for anyone who wants the hues separated too.

   The dark theme is a committed design (README §Design system), so `std` is byte-for-byte
   what shipped and is still the default. `cb` moves good/bad off the green-red axis
   entirely — violet and magenta, which survive every common form of colour blindness where
   green-vs-red survives none. `hc` keeps those hues and raises the surfaces: pure black,
   white ink, and a `faint` that clears 4.5:1 (the shipped `--faint` is 2.94:1, which is the
   one WCAG failure in the default theme — see PLAN-STATUS-reach.md).

   The colours were CHOSEN BY MEASUREMENT, not by eye: `test-access.js` simulates
   deuteranopia, protanopia and tritanopia and requires every pair of meaning-bearing tokens
   to stay apart in CIE Lab. It also asserts that `std` FAILS that check — a palette variant
   nobody can measure a difference in is decoration.

   THE TRAP THIS MODULE EXISTS FOR: the tokens are used by the canvas as well as the CSS, and
   a variant that only swapped the stylesheet would leave every trajectory, marker and label
   on the old colours. So `PC` is the one source both read — CSS through `--cyan` /
   `--cyanRGB`, canvas through `PC.cyan` / `PC.a('cyan',.6)`. Grep the file for a raw
   `#5fd0ff` and you should find only the spacecraft sprite table, whose hull highlights are
   decoration and not a state. */
const PAL={
  /* The five that carry meaning. Surfaces (bg/ink/line…) are legibility, not signal. */
  MEAN:['amber','cyan','good','bad','gold'],
  HEX:['bg','line','ink','dim','faint','amber','cyan','good','bad','gold'],
  SETS:{
    std:{label:'STANDARD', note:'the console this game was designed in',
      bg:'#04070e', panel:'rgba(10,16,28,.82)', panel2:'rgba(13,20,34,.94)',
      line:'#20304a', ink:'#d9e4f5', dim:'#8095b3', faint:'#6b7f9e',
      amber:'#ffb457', cyan:'#5fd0ff', good:'#57e08d', bad:'#ff6f61', gold:'#ffd76a'},
    cb:{label:'COLOUR-BLIND SAFE', note:'good and bad leave the green–red axis',
      bg:'#04070e', panel:'rgba(10,16,28,.82)', panel2:'rgba(13,20,34,.94)',
      line:'#20304a', ink:'#d9e4f5', dim:'#8095b3', faint:'#6b7f9e',
      amber:'#ffb000', cyan:'#63d3ff', good:'#9d7bff', bad:'#f857a6', gold:'#f5f5c0'},
    hc:{label:'HIGH CONTRAST', note:'the same hues on black, brighter labels',
      bg:'#000000', panel:'rgba(0,0,0,.92)', panel2:'#05070c',
      line:'#5a6b86', ink:'#ffffff', dim:'#cfdcef', faint:'#9fb0c9',
      amber:'#ffc14d', cyan:'#8ee0ff', good:'#b9a0ff', bad:'#ff7ab8', gold:'#fff3a0'},
  },
  name:'std',
  cur(){ return this.SETS[this.name]||this.SETS.std; },
  /* "95,208,255" from "#5fd0ff" — what `rgba(var(--cyanRGB),.32)` needs. The stylesheet
     carries 34 such tints at 20 different alphas; emitting the triple keeps every one of
     them exactly as designed instead of rounding them into three or four buckets. */
  rgb(v){ const m=/^#([0-9a-f]{6})$/i.exec(String(v)); if(!m) return null;
    const n=parseInt(m[1],16); return (n>>16&255)+','+(n>>8&255)+','+(n&255); },
  apply(){
    const s=this.cur(), de=(typeof document!=='undefined')&&document.documentElement;
    if(!de||!de.style||!de.style.setProperty) return;
    for(const k in s){ if(k==='label'||k==='note') continue;
      de.style.setProperty('--'+k,s[k]);
      const t=this.rgb(s[k]); if(t) de.style.setProperty('--'+k+'RGB',t); }
    if(de.setAttribute) de.setAttribute('data-palette',this.name);
  },
  set(n){ if(!this.SETS[n]) n='std'; this.name=n; SAVE.data.palette=n; SAVE.store(); this.apply(); },
  /* Cycles in the order a player meets them: the design, then the fix, then the loud fix. */
  next(){ const k=Object.keys(this.SETS); this.set(k[(k.indexOf(this.name)+1)%k.length]); return this.cur(); },
};
/* What the canvas reads. Getters rather than a snapshot, so a palette change is visible on
   the very next frame without a single redraw call anywhere. */
const PC={ a(k,al){ const t=PAL.rgb(PAL.cur()[k]); return t?'rgba('+t+','+al+')':(PAL.cur()[k]||'#fff'); } };
for(const k of PAL.HEX) Object.defineProperty(PC,k,{get(){ return PAL.cur()[k]; }, enumerable:true});
PAL.name=PAL.SETS[SAVE.data.palette]?SAVE.data.palette:'std';
PAL.apply();

/* Motion. `prefers-reduced-motion` used to reach exactly one thing — the toast keyframe —
   while the starfield drifted, the particles flew, the survey pod pulsed and the result
   screen animated a replay. MOTION.on() is the single question all of them now ask, and it
   answers from the OS by default with an explicit override for people whose OS does not say.
   Read once per frame, never per particle. */
const MOTION={
  sys:false,
  init(){ try{ if(typeof window!=='undefined'&&window.matchMedia)
      this.sys=!!window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){} },
  reduced(){ const m=SAVE.data.motion; return m==='reduce'?true:m==='full'?false:this.sys; },
  on(){ return !this.reduced(); },
  set(m){ SAVE.data.motion=m; SAVE.store(); this.apply(); },
  next(){ const k=['auto','reduce','full']; this.set(k[(k.indexOf(SAVE.data.motion)+1)%k.length]); return SAVE.data.motion; },
  apply(){ const b=(typeof document!=='undefined')&&document.body;
    if(b&&b.classList) b.classList.toggle('reduceMotion',this.reduced()); },
};
MOTION.init(); MOTION.apply();

/* `lang`, which a screen reader needs to pick a voice and a pronunciation. It has to be set
   from script rather than written as an attribute, because THIS FILE HAS NO <html> ELEMENT —
   the Artifact pipeline wraps it at publish time (README §Gotchas), so there is no tag here
   to put it on. Setting it on documentElement works in both forms: the bare local file, where
   the browser synthesises <html>, and the wrapped artifact, where this simply overwrites it. */
try{ if(typeof document!=='undefined'&&document.documentElement) document.documentElement.lang='en'; }catch(e){}

