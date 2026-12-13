#!/usr/bin/env python3
"""Extract the physics core + level data from orbit-academy.html into core.js
so the Node test harness (test-play.js) can drive the game's exact physics headlessly.

Usage:  cd Games/dev && python3 extract-core.py && node test-play.js
Expect: 'ALL PASS' for all 12 missions before shipping any change.
"""
import re, pathlib

here = pathlib.Path(__file__).parent
html = (here.parent / 'orbit-academy.html').read_text()

# Everything from 'use strict' up to the GAME STATE banner is DOM-free:
# constants, formatters, AUDIO/SAVE (stubbed), physics, and the LEVELS array.
m = re.search(r"<script>\n('use strict';.*?)/\* ============================== GAME STATE", html, re.S)
if not m:
    raise SystemExit("extraction anchor not found — did the GAME STATE banner comment change?")

stubs = """
globalThis.localStorage={getItem:()=>null,setItem:()=>{}};
globalThis.window={addEventListener:()=>{}};
globalThis.UI={toast:()=>{}};
globalThis.warpVal=()=>1;
globalThis.performance={now:()=>0};
globalThis.G={cam:{zoom:1}};
"""
exports = ("\nmodule.exports={LEVELS,railPos,railVel,accelAt,adaptDt,rk4,elements,"
           "relTo,dominant,frameOf,hyp,normDeg,DEG,MU_E,MU_M,MU_S,R_E,R_M,circ,"
           "LAG_L1,LAG_L2,LAG_L3,R_MOON_ORB,AU,WARP_LADDER,HAL_RP,HAL_RA,HAL_A,HAL_YR,"
           "dragAccel,EARTH_CENTRAL,MARS_CENTRAL,SUN_CENTRAL,MU_MARS,R_MARS,THRUST_WARP_MAX,CANNON,SAVE};\n")
(here / 'core.js').write_text(stubs + m.group(1) + exports)
print("core.js written —", len(m.group(1)), "chars extracted")
