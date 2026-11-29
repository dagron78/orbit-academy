'use strict';
/* ============================== CONSTANTS ============================== */
const MU_E=398600.4418, MU_M=4902.800066, MU_S=1.32712440018e11, MU_MARS=42828.37;
const R_E=6371, R_M=1737.4, R_MARS=3389.5, R_SUN=696000;
const R_MOON_ORB=384400, AU=1.496e8;
const DEG=Math.PI/180;
/* Global ladder; each level reaches only the prefix its own `warpMax` admits
   (warpLadderMax walks DOWN from the top). The 25,000,000x top rung exists for one
   level — L16 The Comet, where a real 75.3-year orbit has to fit in 95 seconds. No
   mission's warpMax exceeds 1,000,000, so nothing else can see it; test-comet.js pins that. */
const WARP_LADDER=[1,5,25,100,500,2500,10000,50000,250000,1000000,5000000,25000000];
const THRUST_WARP_MAX=50;

const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const hyp=Math.hypot;
/* Sub-kilometre resolution below 200 km, because a readout that does not move cannot teach.
   Gravity 1's whole instruction is "watch ALT fall while VEL climbs", and at 1× a 100 km drop
   holds the integer 100 for the first ten seconds — VEL moved every frame, ALT moved never,
   and the trade the lesson is built on was invisible. At or above ALT_FINE every string is
   byte-identical to the old function, so no mission's HUD, no prediction assertion and no
   pinned number moves — the precision is bought only where the readout was standing still.

   ONE decimal was tried first and is not enough: a 100 km drop needs 4.5 s to move 100 m, so
   the opening seconds still read as frozen. Two decimals put the first change at ~1.4 s, which
   is what "watch it fall" has to mean. Two also keeps ~4 significant figures across the whole
   sub-threshold range, so one rule covers 0.06 km and 199.94 km alike. */
const ALT_FINE=200;
function fmtKm(v){ v=Math.abs(v)<0.05?0:v;
  if(Math.abs(v)>=1e6) return (v/1e6).toFixed(2)+'M km';
  if(Math.abs(v)>=1e5) return Math.round(v/1000).toLocaleString('en-US')+'k km';
  if(Math.abs(v)<ALT_FINE&&v!==0) return v.toFixed(2)+' km';
  return Math.round(v).toLocaleString('en-US')+' km';}
function fmtV(kms){ return Math.abs(kms)>=1? kms.toFixed(2)+' km/s' : Math.round(kms*1000)+' m/s';}
function fmtDur(s){ if(!isFinite(s)||s<=0) return '—';
  if(s<90) return Math.round(s)+'s';
  if(s<5400) return Math.floor(s/60)+'m '+String(Math.round(s%60)).padStart(2,'0')+'s';
  if(s<86400*2) return Math.floor(s/3600)+'h '+String(Math.floor(s%3600/60)).padStart(2,'0')+'m';
  return Math.floor(s/86400)+'d '+String(Math.floor(s%86400/3600)).padStart(2,'0')+'h';}
function fmtMET(s){ const d=Math.floor(s/86400), h=Math.floor(s%86400/3600), m=Math.floor(s%3600/60), sec=Math.floor(s%60);
  return 'T+ '+(d>0?d+'d ':'')+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');}
function normDeg(a){ a=((a%360)+360)%360; return a>180?a-360:a; }

