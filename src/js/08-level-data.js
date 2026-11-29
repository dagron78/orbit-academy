/* ============================== LEVEL DATA ============================== */
function moonRail(thetaDeg){ return {key:'moon',name:'MOON',mu:MU_M,R:R_M,crash:2,orbitR:R_MOON_ORB,
  omega:Math.sqrt((MU_E+MU_M)/Math.pow(R_MOON_ORB,3)),theta0:thetaDeg*DEG,soi:66100,draw:'moon'}; }
/* `atm` (P6) is the drag model's per-body half: sea-level density ρ₀ (kg/m³), scale
   height H (km), and `top`, above which the model is exactly zero — so a 200 km orbit
   does not secretly decay and the objective a mission grades on stays reachable. The
   single-exponential (H = 7.2 km, the isothermal textbook value) is the stated model
   (README §The Atmosphere): honest to ~a factor of 2 through the dense layers, and cut
   off before the thermosphere where it isn't.
   `atmo` (unchanged) is the painter's halo radius; the two serve different masters. */
const EARTH_CENTRAL={name:'EARTH',mu:MU_E,R:R_E,atmo:100,draw:'earth',
  atm:{rho0:1.225,H:7.2,top:140}};
const SUN_CENTRAL={name:'SUN',mu:MU_S,R:R_SUN,draw:'sun'};
/* Mars as a CENTRAL body (P6 aerobraking) — same real μ/R the L12 rail carries, plus its
   thin CO₂ atmosphere: ρ₀ ≈ 0.020 kg/m³ (1% of Earth's), H ≈ 11.1 km. drawBody's 'mars'
   branch renders it; nothing else in the render path knows centrals from rails. */
const MARS_CENTRAL={name:'MARS',mu:MU_MARS,R:R_MARS,draw:'mars',
  atm:{rho0:0.020,H:11.1,top:125}};

function circ(rOrbit){ return Math.sqrt(MU_E/rOrbit); }

/* 1P/Halley (L16). Only two numbers are typed in — the real perihelion and aphelion
   distances. The semi-major axis follows as a=(rp+ra)/2 = 17.833 AU, and from it the
   period (75.31 yr), the eccentricity (0.9671) and both apsidal speeds (54.57 / 0.91
   km/s) fall out of vis-viva. Nothing about this orbit is hand-tuned. */
const HAL_RP=0.586*AU, HAL_RA=35.08*AU, HAL_A=(HAL_RP+HAL_RA)/2;
const HAL_YR=365.25*86400;          // Julian year — fmtDur only counts days, so years live here

/* The Invisible Planet (L17 — Le Verrier / Neptune). Real published elements only;
   everything else derives. Neptune's true mass is what actually tugs the survey craft
   (accelAt sums its third-body term like any other rail), so the drift is the integrator's
   and nothing about it is scripted. The survey rides Uranus's own orbit — the world whose
   drift started the hunt. */
const MU_NEP=6.836529e6;              // Neptune GM, km^3/s^2 (JPL SSD)
const NEP_A=30.07*AU, NEP_R=24622;   // semi-major axis; mean radius (km, IAU)
const URA_A=19.191*AU;               // Uranus's orbit — the survey craft rides it
const NEP_TH0=45*DEG;                // Neptune's start longitude: staging, sets the conjunction
const SUR_V0=Math.sqrt(MU_S/URA_A);  // circular survey speed (vis-viva at URA_A)
const SUR_RESID=100000;              // km of drift that confirms the anomaly (objective 1)
const SUR_TOL=8*DEG;                 // telescope half-tolerance for a sighting to land
const SURVEY_SOLO={mu:MU_S,rails:[]};// the Sun-only ephemeris the twin (computed path) rides
/* The perturber: a real Neptune on a circular rail, undrawn until found. Its mu is real,
   its SOI is the real Hill-ish radius — so the b.hidden flag (honoured in render/focusList/
   dominant) is the only thing keeping it off screen and out of the HUD until the sighting. */
function neptuneRail(){ return {key:'neptune',name:'NEPTUNE',mu:MU_NEP,R:NEP_R,crash:0,
  orbitR:NEP_A,omega:Math.sqrt((MU_S+MU_NEP)/Math.pow(NEP_A,3)),theta0:NEP_TH0,
  soi:NEP_A*Math.pow(MU_NEP/MU_S,0.4),draw:'neptune',hidden:true}; }

/* Earth–Moon collinear Lagrange radii, solved once by bisection in this sim's own
   frame (Earth-fixed, moon rail, indirect term included) — so the marked points are
   equilibria of the exact dynamics the ship feels, not textbook approximations. */
function lagRadial(x){ const D=R_MOON_ORB, w2=(MU_E+MU_M)/(D*D*D);
  const moon = x<D ? MU_M/((D-x)*(D-x)) : -MU_M/((x-D)*(x-D));   // toward/away past the moon
  return -MU_E/(x*x) + moon - MU_M/(D*D) + w2*x; }
function lagRadial3(x){ const D=R_MOON_ORB, w2=(MU_E+MU_M)/(D*D*D); // opposite side of Earth
  return -MU_E/(x*x) - MU_M/((D+x)*(D+x)) + MU_M/(D*D) + w2*x; }
function lagSolve(f,lo,hi){ for(let i=0;i<80;i++){ const m=(lo+hi)/2;
  (f(lo)<0)===(f(m)<0)?lo=m:hi=m; } return (lo+hi)/2; }
const LAG_L1=lagSolve(lagRadial,0.5*R_MOON_ORB,0.99*R_MOON_ORB);
const LAG_L2=lagSolve(lagRadial,1.01*R_MOON_ORB,1.35*R_MOON_ORB);
const LAG_L3=lagSolve(lagRadial3,0.8*R_MOON_ORB,1.2*R_MOON_ORB);

