/* ============================== ACADEMY JOURNAL ==============================
   Collectible cards for the minds whose ideas the player just used. Unlocks fire
   from gameplay (missions won, lab lessons reached, tools first used) and persist
   in SAVE.data.journal. Pure data + one grid screen; no per-frame cost. */
const JRNL={
  DATA:[
   {k:'copernicus',n:'Nicolaus Copernicus',y:'1473–1543',init:'NC',hint:'Reach CHANGE YOUR STANDPOINT in 🔴 The Wanderer',
    note:'Explained the backwards loop of the planets by moving the observer instead of the sky: you watch from a platform that is itself going somewhere. Every frame you fly in this academy descends from that one refusal to assume he was standing still.',
    q:'“In the middle of all sits Sun enthroned.” — <i>De revolutionibus orbium coelestium</i>, 1543'},
   {k:'tycho',n:'Tycho Brahe',y:'1546–1601',init:'TB',hint:'Finish the 🔴 The Wanderer journey',
    note:'Measured the pre-telescopic sky to about an arcminute — the data Kepler’s laws were later wrung out of. He rejected the moving Earth on an honest test: it should shift the nearby stars across the year, and he could measure no shift. The stars were simply farther away than anyone had dared assume.',
    q:'“Non haberi sed esse” — not to seem, but to be'},
   {k:'galileo',n:'Galileo Galilei',y:'1564–1642',init:'GG',hint:'Land your first shot in NEWTON’S CANNON, beside the dropped ball',
    note:'Saw that the fall and the sideways travel are two separate stories happening at once — the insight your first thrown orbit was built on.',
    q:'“Philosophy is written in this grand book, the universe… It is written in the language of mathematics.”'},
   {k:'newton',n:'Isaac Newton',y:'1643–1727',init:'IN',hint:'Put a cannonball into orbit (NEWTON’S CANNON)',
    note:'Realized the Moon is a cannonball that never lands: the same pull that drops an apple bends every orbit you will ever fly.',
    q:'“If I have seen further it is by standing on the shoulders of giants.”'},
   {k:'kepler',n:'Johannes Kepler',y:'1571–1630',init:'JK',hint:'Switch on the ◔ Kepler sketch in flight',
    note:'Spent a decade wringing three laws from Tycho’s naked-eye data. Your equal-areas sketch draws his second law live.',
    q:'“The ways by which men arrive at knowledge of the celestial things are hardly less wonderful than the nature of these things themselves.”'},
   {k:'halley',n:'Edmond Halley',y:'1656–1742',init:'EH',hint:'Fly a full orbit in ☄️ The Comet',
    note:'Took Newton’s new mathematics and did the one thing that settles an argument: he made a dated, falsifiable prediction and published it. The comet of 1682 was the same visitor seen in 1531 and 1607, and it would return around 1758. He was 46 when he said so, and he knew the arithmetic gave him no chance of being there. He paid for the Principia out of his own pocket, too.',
    q:'“…impartial posterity must needs allow this to be the discovery of an Englishman.” — on the predicted 1758 return, <i>A Synopsis of the Astronomy of Comets</i> (1757 English translation of his 1705 Latin)'},
   {k:'tsiolkovsky',n:'Konstantin Tsiolkovsky',y:'1857–1935',init:'KT',hint:'Reach orbit — win Mission 02',
    note:'A self-taught schoolteacher who worked out spaceflight’s master equation in 1903, before the aeroplane could cross a county.',
    q:'“Earth is the cradle of humanity, but one cannot live in a cradle forever.”'},
   {k:'hohmann',n:'Walter Hohmann',y:'1880–1945',init:'WH',hint:'Fly the GEO transfer — win Mission 05',
    note:'A city architect who computed, in 1925, the two-burn ellipse you just flew — still the cheapest road between orbits.',
    q:'“The Attainability of the Celestial Bodies” — his 1925 book, written decades early'},
   {k:'oberth',n:'Hermann Oberth',y:'1894–1989',init:'HO',hint:'Reach the Oberth lesson in the ◍ Energy Well Lab',
    note:'Proved a burn is worth most where you move fastest — deep in the well. Every interplanetary mission lights its engine at the bottom of the dive because of him.',
    q:'“This is the goal: to make available for life every place where life is possible.”'},
   {k:'noether',n:'Emmy Noether',y:'1882–1935',init:'EN',hint:'Finish the ◍ Energy Well Lab journey',
    note:'Showed that every conservation law is a symmetry in disguise: energy holds because physics doesn’t care what time it is; angular momentum because it doesn’t care which way you face.',
    q:'Einstein called her “the most significant creative mathematical genius thus far produced since the higher education of women began.”'},
   {k:'johnson',n:'Katherine Johnson',y:'1918–2020',init:'KJ',hint:'Thread the re-entry corridor — win Mission 07',
    note:'Computed re-entry corridors like yours by hand. John Glenn would not fly until she personally re-checked the machine’s numbers.',
    q:'“Like what you do, and then you will do your best.”'},
   {k:'euler',n:'Leonhard Euler',y:'1707–1783',init:'LE',hint:'Reach the Moon — win Mission 08',
    note:'Wrote the mathematics of the three-body dance you flew to the Moon — and found the three in-line balance points along the way.',
    q:'“Nothing at all takes place in the universe in which some rule of maximum or minimum does not appear.”'},
   {k:'lagrange',n:'Joseph-Louis Lagrange',y:'1736–1813',init:'JL',hint:'Hold the saddle — win Mission 13',
    note:'Completed the map of the five balance points, including the stable L4/L5 where the sky collects Trojan asteroids. You parked on his family’s real estate.',
    q:'“The reader will find no figures in this work.” — proudly, in a book about motion'},
   {k:'schwarzschild',n:'Karl Schwarzschild',y:'1873–1916',init:'KS',hint:'Visit the horizon in the ● Event Horizon Lab',
    note:'Solved Einstein’s equations exactly, by post, from the Russian front — months before his death. The one-way radius carries his name.',
    q:'“…the war treated me kindly enough… to allow me to get away from it all and take this walk in the land of your ideas.” — letter to Einstein, 1915'},
   {k:'einstein',n:'Albert Einstein',y:'1879–1955',init:'AE',hint:'Watch the rosette bloom in the ● Event Horizon Lab',
    note:'Explained Mercury’s stray 43 arcseconds a century on the first try — the precession your rosette turns up to a shout — and reported palpitations of the heart.',
    q:'“The most incomprehensible thing about the world is that it is comprehensible.”'},
   {k:'hawking',n:'Stephen Hawking',y:'1942–2018',init:'SH',hint:'Reach the final Event Horizon lesson',
    note:'Showed black holes glow, shrink, and finally vanish. Nothing in physics is forever — which means everything is still up for discovery.',
    q:'“Remember to look up at the stars and not down at your feet.”'},
   {k:'kondratyuk',n:'Yuri Kondratyuk',y:'1897–1942',init:'YK',hint:'Plan a maneuver node and execute it',
    note:'A self-taught Ukrainian engineer who worked out lunar-orbit rendezvous in 1919 — the plan-the-burn-then-fly-it method behind every node you place. Fifty years later, Apollo flew his route to the Moon.',
    q:'“To whoever will read this in order to build.” — dedication of his 1919 spaceflight manuscript'},
   {k:'leverrier',n:'Urbain Le Verrier',y:'1811–1877',init:'UL',hint:'Find the unseen planet in 🖋️ The Invisible Planet',
    note:'Trusted Newton’s law over the sky itself. When Uranus kept drifting off its computed path, he treated the error as a message rather than a mistake, computed where an unseen planet had to be to explain every residual, and mailed the position to Berlin. Johann Galle found Neptune the first night of looking, within a degree. John Couch Adams had reached much the same answer in England and been ignored — the credit is rightly shared. Arago said he had discovered a planet with the point of his pen.',
    q:'“The planet whose position you have pointed out really exists.” — Johann Galle to Le Verrier, on finding Neptune the first night, September 1846'},
  ],
  /* A level may carry more than one card since the cannon absorbed Galileo's dropped ball
     and Newton's own thought experiment into a single lesson. */
  MISSION_CARDS:{'-4':'newton',2:'tsiolkovsky',5:'hohmann',7:'johnson',8:'euler',13:'lagrange',16:'halley',17:'leverrier'},
  from:'title',
  got(){ return SAVE.data.journal=SAVE.data.journal||{}; },
  unlock(k){ const j=this.got();
    if(j[k]||!this.DATA.some(d=>d.k===k)) return;
    j[k]=true; SAVE.store();
    const d=this.DATA.find(x=>x.k===k);
    UI.toast(STR.f('journalAdded',{name:d.n}),'good'); },
  open(from){ this.from=from||'title'; this.build();
    G.mode='journal'; UI.showHud(false); UI.showScreen('journalScreen'); },
  close(){ if(this.from==='levels'){ goLevels(); }
    else if(this.from==='epilogue'){ JOURNEY.openEpilogue(); }
    else { G.mode='title'; UI.showScreen('titleScreen'); } },
  build(){ const j=this.got(); let n=0;
    // chronological by birth year — the Journal reads as the campaign's cast, in story order
    $('jGrid').innerHTML=this.DATA.slice().sort((a,b)=>parseInt(a.y)-parseInt(b.y)).map(d=>{
      const has=!!j[d.k]; if(has)n++;
      return has?
        '<div class="jcard"><div class="jhead"><div class="jmed">'+d.init+'</div><div><h5>'+d.n+'</h5>'+
        '<div class="jyrs">'+d.y+'</div></div></div><p class="jnote">'+d.note+'</p><p class="jq">'+d.q+'</p></div>':
        '<div class="jcard locked"><div class="jhead"><div class="jmed">?</div><div><h5>— — —</h5>'+
        '<div class="jyrs">not yet met</div></div></div><p class="jhint">'+d.hint+'</p></div>'; }).join('');
    $('jCount').textContent=n+' / '+this.DATA.length+' minds collected — each unlocks by doing, not reading'; },
};

