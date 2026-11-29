/* ============================== SIGNALS ==============================
   The register of every state this game signals with colour, and the glyph or word that
   carries the same meaning without it. This is the load-bearing half of the accessibility
   slice: the palette is a preference, but this is what lets someone read the game at all.

   It is a registry rather than a comment because `test-access.js` uses it from both ends.
   It parses the stylesheet, finds every rule whose selector names a state class and whose
   declarations are PURELY colour, and requires each one to be claimed by an entry here —
   so adding a new colour-only state fails the suite until its cue exists. Then it drives
   the game and checks the cue is really in the DOM, so an entry cannot be a promise the
   code does not keep.

   `sels` are the stylesheet selectors this entry claims — matched as substrings, so
   `.toast.good` also claims `.toast.good::before`. `cue` is the non-colour signal, and it
   must be a glyph or a word that really reaches the screen.

   Two cues are not text, and are named rather than pretended otherwise:
     `SHAPE`  — the distinction is a shape or a dash pattern (the replay's two swatches).
     `PRESS`  — a two-state control. Its non-colour cues are a lightness step in the
                background and an `aria-pressed` a screen reader can read; `press()` is the
                one writer of both, and §3 checks it actually maintains them. Calling this a
                glyph would be a lie, so it is not called one. */
const SIGNALS=[
  {key:'toast.good',   sels:['.toast.good'],     cue:'✓',  what:'a good-news toast'},
  {key:'toast.warn',   sels:['.toast.warn'],     cue:'⚠',  what:'a warning toast'},
  {key:'toast.bad',    sels:['.toast.bad'],      cue:'✕',  what:'a failure toast'},
  {key:'obj.done',     sels:['#objectives li.done'],cue:'◼',what:'an objective met'},
  {key:'choice.right', sels:['button.right'],    cue:'✓',  what:'the right answer to a prediction'},
  {key:'choice.wrong', sels:['button.wrong'],    cue:'✗',  what:'a wrong answer to a prediction'},
  {key:'reveal.good',  sels:['#wReveal.good','#hReveal.good','#nReveal.good','#cReveal.good','#sReveal.good'],
                                                 cue:'CALLED IT.', what:'the verdict on a correct prediction'},
  {key:'reveal.bad',   sels:['#wReveal.bad','#hReveal.bad','#nReveal.bad','#cReveal.bad','#sReveal.bad'],
                                                 cue:'BETTER:',    what:'the verdict on a wrong prediction'},
  {key:'dv.low',       sels:['#dvPod.low'],      cue:'⚠',  what:'the Δv budget nearly spent'},
  {key:'beat.done',    sels:['.jnyBeat.done'],   cue:'✓',  what:'a Journey stop already flown'},
  {key:'beat.next',    sels:['.jnyBeat.next'],   cue:'▶',  what:'the Journey stop you are up to'},
  {key:'beat.skip',    sels:['.jnyBeat.skip'],   cue:'◦',  what:'a Journey stop left behind, still open'},
  {key:'beat.coming',  sels:['.jnyBeat.coming'], cue:'⋯',  what:'a Journey stop not yet written'},
  {key:'act.done',     sels:['.jnyAct.done'],    cue:'✓',  what:'a finished act'},
  {key:'survey.abeam', sels:['#surveyPod.abeam'],cue:'◉ ABEAM', what:'the survey aligned with the hidden mass'},
  {key:'dir.retro',    sels:['#nDir.retro'],     cue:'◀ WESTWARD', what:'Mars running backwards'},
  {key:'well.rising',  sels:['#wLockNote.rising'],cue:'▲', what:'total energy climbing'},
  {key:'well.falling', sels:['#wLockNote.falling'],cue:'▼',what:'total energy falling'},
  {key:'hole.esc',     sels:['#hMsg.esc'],       cue:'broke free', what:'the probe got away'},
  {key:'goal.done',    sels:['#nGoal.done'],     cue:'☑',  what:'a Wanderer goal met'},
  {key:'link.done',    sels:['.lnkbtn.done'],    cue:'✓ LINK COPIED', what:'a link on the clipboard'},
  {key:'run.link',     sels:['#rpLinkBtn.done'], cue:'✓ LINK COPIED', what:'a run link on the clipboard'},
  {key:'node.hot',     sels:['#nodePod tr.hot'], cue:'NOW — BURN',    what:'the planned burn starting now'},
  {key:'well.hi',      sels:['#wEnergy tr.hi'],  cue:'▼',  what:'slower than you started'},
  {key:'journal.locked',sels:['.jcard.locked'],  cue:'— — —', what:'a scientist card not yet earned'},
  /* The workshop's validation states. An editor is nothing BUT states like these, and
     "the bad field is red" is exactly the pattern this register exists to stop. */
  {key:'design.bad',   sels:['.dsRow.bad'],      cue:'✕',  what:'a designer field the workshop cannot accept'},
  {key:'design.ok',    sels:['#dsVerdict.ok'],   cue:'✓ FLYABLE', what:'a designed mission a reference pilot completed'},
  {key:'design.no',    sels:['#dsVerdict.no'],   cue:'✕ NOT FLYABLE', what:'a designed mission no reference pilot completed'},
  {key:'lesson.hot',   sels:['#wLesson b.hot','#hLesson b.hot','#nLesson b.hot'],
                                                 cue:'BOLD', what:'the term a lesson is turning on'},
  /* Shapes, not glyphs. */
  {key:'rpl.mine',     sels:['#rpLegend i.sl'],  cue:'SHAPE', what:'your own track — solid, filled marker'},
  {key:'rpl.ghost',    sels:['#rpLegend i.gh'],  cue:'SHAPE', what:'the ghost track — dashed, hollow marker'},
  {key:'lab.step',     sels:['#wActBar i.on','#hActBar i.on','#nActBar i.on',
                             '#wActBar i.done','#hActBar i.done','#nActBar i.done'],
                                                 cue:'SHAPE', what:'how far through a lab you are (also read out as "n OF m")'},
  /* Two-state controls. */
  {key:'toggle.kbtn',  sels:['.kbtn.on','#thrustBtn.on','#kepBtn.on','#nodeAlignBtn.on',
                             '#wPro.on','#hPro.on','#wRetro.on','#hRetro.on'],
                                                 cue:'PRESS', what:'a latched flight control'},
  {key:'toggle.explain',sels:['#explainBtn[aria-pressed="true"]','#explainBtn.on'],
                                                 cue:'PRESS', what:'Explain Mode on'},
  {key:'toggle.option',sels:['.optbtn[aria-checked="true"]'], cue:'◉', what:'the display option in force'},
];
const SIGNAL=k=>SIGNALS.find(s=>s.key===k);

/* Every two-state control in this game said so with a background colour and nothing else.
   `press()` is the one writer of both halves — the .on class the design uses, and the
   aria-pressed a screen reader reads — so a toggle cannot go dark to one and lit to the
   other. Declared as a function so the sites that run before this line still see it. */
function press(el,on){ if(!el) return;
  el.classList.toggle('on',!!on);
  if(el.setAttribute) el.setAttribute('aria-pressed',on?'true':'false'); }

