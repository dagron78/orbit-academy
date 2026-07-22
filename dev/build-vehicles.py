#!/usr/bin/env python3
"""Build ../vehicles.html — the per-mission spacecraft reference page.

The drawings are not duplicated here: the SHIPS module is lifted verbatim out of
orbit-academy.html at build time, so the reference page always shows exactly the
geometry the game draws. Re-run after editing any sprite.

Usage:  cd Games/dev && python3 build-vehicles.py
"""
import json, re, pathlib

here = pathlib.Path(__file__).parent
html = (here.parent / 'orbit-academy.html').read_text()

m = re.search(r"/\* =+ SHIPS =+ \*/(.*?)/\* =+ CAMERA & RENDER", html, re.S)
if not m:
    raise SystemExit("SHIPS section not found — did the banner comment change?")
ships = m.group(1).rstrip()

# Strip the game-only lookup helper; the page indexes SHIPS directly.
ships = re.sub(r"// Path2D sets are built once.*?\n\}\n", "", ships, flags=re.S)

# Every claim below was verified against NASA / JPL / ESA / mission press material
# in July 2026. Keep it that way: no fact goes in here unchecked.
VEHICLES = [
{
 "n":1, "level":"First Leap", "key":"mercury",
 "name":"Mercury capsule",
 "flight":"Freedom 7 · Mercury-Redstone 3 · 5 May 1961",
 "crew":1,
 "crewText":"<b>Alan B. Shepard Jr.</b>, alone, for 15 minutes and 28 seconds — the first American in space. "
            "Six of the Mercury Seven flew a Mercury capsule: Shepard, Grissom, Glenn, Carpenter, Schirra and Cooper. "
            "Deke Slayton was grounded by a heart murmur and never flew one; he ran flight crew operations instead, "
            "and finally reached orbit on Apollo-Soyuz in 1975.",
 "specs":[["Apogee","187.4 km"],["Downrange","486 km"],["Launch mass","1,830 kg"],["Weightless","5 min 4 s"]],
 "facts":[
   "Not an orbit — a <b>ballistic lob</b>. Shepard went up 187 km and came down 486 km downrange, which is exactly what Mission 01 asks you to do.",
   "The cabin was so tight that engineers said you didn't ride a Mercury capsule, you <b>wore</b> it.",
   "Shepard was grounded for years afterward by an inner-ear disorder, then came back to command <b>Apollo 14</b> and hit two golf balls on the Moon.",
 ],
 "note":"Drawn blunt-end-aft. Mercury's only rocket was the retro pack strapped to the heat shield, so the capsule "
        "flew backwards to slow down — which puts the engine at &minus;x, where the game anchors the flame.",
},
{
 "n":2, "level":"Falcon's Reach", "key":"falcon1",
 "name":"Falcon 1 second stage",
 "flight":"Falcon 1 Flight 4 · 28 September 2008",
 "crew":0,
 "crewText":"Nobody — Falcon 1 never carried people. The payload was <b>RatSat</b>, a 165 kg aluminium mass "
            "simulator that SpaceX flew instead of risking a customer's satellite on a fourth attempt.",
 "specs":[["Kestrel thrust","31 kN vac"],["Specific impulse","330 s vac"],["Orbit","621 × 643 km"],["Inclination","9.34°"]],
 "facts":[
   "The first <b>privately developed liquid-fuelled rocket to reach orbit</b> — after three straight failures had very nearly ended the company.",
   "It launched from <b>Omelek Island</b> in the Kwajalein Atoll, a strip of Pacific coral the size of a few city blocks.",
   "Falcon 1 flew five times and reached orbit twice. It was retired in 2009 so SpaceX could concentrate on Falcon 9.",
 ],
 "note":"The upper stage only, which is what you actually fly in Mission 02: slim tank, interstage ring, and the "
        "single pressure-fed Kestrel with its oversized radiatively-cooled bell.",
},
{
 "n":3, "level":"Station Keeping", "key":"soyuz",
 "name":"Soyuz",
 "flight":"In service since 1967 · Roscosmos",
 "crew":3,
 "crewText":"Generations of them. First flown by <b>Vladimir Komarov</b> on Soyuz 1 in April 1967 — he was killed "
            "when the descent module's parachute failed, the first in-flight death in spaceflight history. In 1971 "
            "the Soyuz 11 crew — <b>Dobrovolsky, Volkov and Patsayev</b> — died of depressurisation just before "
            "re-entry; they remain the only humans to have died in space. Every Soyuz crew has worn pressure suits since.",
 "specs":[["In service","59 years"],["Crew","3"],["Modules","3"],["Sole ISS ride","2011–2020"]],
 "facts":[
   "The <b>longest-serving crewed spacecraft ever built</b>, flying continuously since 1967 and still flying now.",
   "Between the shuttle's retirement in July 2011 and Crew Dragon's Demo-2 in May 2020, Soyuz was the <b>only way for anyone to reach the ISS</b>.",
   "Three modules, and only the middle one comes home: the spherical orbital module and the service module both burn up on re-entry.",
 ],
 "note":"Sphere forward, descent bell in the middle, service module and engine aft, with the two short solar wings "
        "on the service module — the give-away Soyuz silhouette.",
},
{
 "n":4, "level":"The Great Ellipse", "key":"chandra",
 "name":"Chandra X-ray Observatory",
 "flight":"Deployed from STS-93, Columbia · 23 July 1999",
 "crew":0,
 "crewText":"No crew aboard Chandra, but five people carried it up. <b>Eileen Collins</b> commanded STS-93 — the "
            "first woman ever to command a Space Shuttle mission — with pilot <b>Jeffrey Ashby</b> and mission "
            "specialists <b>Steven Hawley</b>, <b>Catherine “Cady” Coleman</b> and <b>Michel Tognini</b> of CNES.",
 "specs":[["Orbit","10,000 × 140,000 km"],["Period","64 hours"],["Deploy mass","~22,780 kg"],["Design life","5 years"]],
 "facts":[
   "The <b>heaviest payload the Space Shuttle ever launched</b>, at roughly 22,780 kg with its upper stage.",
   "At apogee it swings <b>a third of the way to the Moon</b> — the wildly eccentric orbit Mission 04 has you fly.",
   "Its mirrors are the smoothest large optics ever made: scaled up to the size of Colorado, <b>Pikes Peak would stand less than an inch tall</b>.",
   "Built for five years, still observing after twenty-five — though NASA has cut its operating budget sharply.",
 ],
 "note":"Named for Subrahmanyan Chandrasekhar. The long tapered tube is the optical bench and sunshade; the arrays "
        "sweep aft, as they do on the real spacecraft.",
},
{
 "n":5, "level":"Geostationary Express", "key":"comsat",
 "name":"SES-8 communications satellite",
 "flight":"Falcon 9 v1.1 · Cape Canaveral · 3 December 2013",
 "crew":0,
 "crewText":"Uncrewed. A commercial communications satellite for the operator SES, built by Orbital Sciences on "
            "the GEOStar-2 bus.",
 "specs":[["Launch mass","3,170 kg"],["Bus","GEOStar-2 (STAR-2.4)"],["Destination","Geostationary"],["Builder","Orbital Sciences"]],
 "facts":[
   "SpaceX's <b>first mission to geostationary transfer orbit</b> — the flight that proved Falcon 9 could chase the commercial comsat market.",
   "SES took the risk on an unproven rocket and paid a discounted price, reportedly well under $60 million.",
   "Reaching geostationary orbit costs roughly <b>3,900 m/s</b> in two burns, which is why Mission 05 is the most expensive trip in the game.",
 ],
 "note":"A generic geostationary bus rather than a portrait of SES-8 specifically: boxy body, big multi-panel wings, "
        "steerable dish forward and an apogee kick motor aft.",
},
{
 "n":6, "level":"Orbital Chase", "key":"crew-dragon",
 "name":"Crew Dragon + trunk",
 "flight":"Demo-2 · Dragon <em>Endeavour</em> · 30 May – 2 August 2020",
 "crew":2,
 "crewText":"<b>Doug Hurley</b> (commander) and <b>Bob Behnken</b>. They named the capsule <em>Endeavour</em> because "
            "both had flown their first missions aboard Space Shuttle <em>Endeavour</em> — Behnken on STS-123, "
            "Hurley on STS-127.",
 "specs":[["Launched","30 May 2020"],["Docked","31 May 2020"],["Days on ISS","63"],["Splashdown","2 Aug 2020"]],
 "facts":[
   "The <b>first crewed orbital launch from American soil since July 2011</b>, and the first crewed flight of a commercially built and operated spacecraft.",
   "Splashdown in the Gulf of Mexico near Pensacola was the <b>first water landing by a US crew since Apollo-Soyuz in 1975</b>.",
   "Rendezvous is the counter-intuitive one: to catch something ahead of you, you slow down and drop into a lower, faster orbit.",
 ],
 "note":"Gumdrop capsule plus the trunk, with its dark body-mounted solar skin and stabilising fins. In reality the "
        "trunk is jettisoned before the deorbit burn — the game keeps it attached through Mission 07 so the "
        "silhouette stays recognisable.",
},
{
 "n":7, "level":"Splashdown", "key":"crew-dragon",
 "name":"Crew Dragon (return leg)",
 "flight":"Dragon <em>Endeavour</em> returns · 2 August 2020",
 "crew":2,
 "crewText":"The same two: <b>Hurley</b> and <b>Behnken</b>, coming home after 63 days at the station.",
 "specs":[["Entry interface","~120 km"],["Splashdown","Gulf of Mexico"],["Nearest port","Pensacola, FL"],["Crew","2"]],
 "facts":[
   "The deorbit burn is small — a few hundred m/s — but the <b>timing decides where you land</b>, half a world away.",
   "Endeavour has flown repeatedly since; Crew Dragon capsules are reused, which was never true of Apollo or Soyuz hardware.",
   "Private boats swarmed the splashdown site in 2020, prompting NASA and the Coast Guard to tighten recovery-zone control on later flights.",
 ],
 "note":"Same sprite as Mission 06 — historically it is the same vehicle, on the way back down.",
},
{
 "n":8, "level":"Moonshot", "key":"orion",
 "name":"Orion + European Service Module",
 "flight":"Artemis I · 16 November – 11 December 2022",
 "crew":0,
 "crewText":"Artemis I flew empty — or nearly. Aboard were <b>Commander Moonikin Campos</b>, a sensor-packed manikin "
            "named for Arturo Campos, the engineer whose power-transfer plan helped bring Apollo 13 home; radiation "
            "manikins <b>Helga</b> and <b>Zohar</b> from DLR; a Snoopy zero-g indicator; and ESA's Shaun the Sheep. "
            "Orion first carried people on <b>Artemis II</b> in April 2026: <b>Reid Wiseman</b> (commander), "
            "<b>Victor Glover</b>, <b>Christina Koch</b> and <b>Jeremy Hansen</b> of the Canadian Space Agency.",
 "specs":[["Artemis I peak","268,563 mi"],["Artemis II peak","252,756 mi"],["Artemis II crew","4"],["Service module","ESA / Airbus"]],
 "facts":[
   "Artemis I went <b>268,563 miles</b> from Earth — farther than any spacecraft built to carry people had ever travelled.",
   "Artemis II then took <b>humans</b> farther than they had ever been: 252,756 miles, breaking Apollo 13's record after 56 years. The crew splashed down off San Diego on 10 April 2026.",
   "The service module's main engine on Artemis I was a <b>refurbished Space Shuttle manoeuvring engine</b> that had already flown 19 shuttle missions, from STS-41G in 1984 to STS-112 in 2002.",
 ],
 "note":"The capsule is deliberately drawn bigger than Crew Dragon's — Orion really is the wider vehicle — and the "
        "ESM's four arrays sit in the distinctive X.",
},
{
 "n":9, "level":"One Shot Behind the Moon", "key":"apollo-csm",
 "name":"Apollo Command &amp; Service Module",
 "flight":"Apollo 8 · 21–27 December 1968",
 "crew":3,
 "crewText":"<b>Frank Borman</b>, <b>Jim Lovell</b> and <b>Bill Anders</b> — the first humans to leave Earth orbit "
            "and the first to see the far side of the Moon with their own eyes. All three have since died: Borman "
            "in 2023, Anders in a 2024 plane crash, Lovell in August 2025 at 97.",
 "specs":[["Lunar orbits","10"],["Mission length","147 hours"],["Crew","3"],["Lunar module","none"]],
 "facts":[
   "The <b>first crewed flight of the Saturn V</b> — and it went straight to the Moon, on the rocket's third flight ever.",
   "Anders shot <b>Earthrise</b> as the spacecraft came round the far side for the fourth time; it is often called the most influential photograph ever taken.",
   "They flew without a lunar module because it wasn't ready, which made the single SPS engine a <b>no-backup proposition</b>: it had to fire once to enter lunar orbit and once to leave.",
   "That is exactly Mission 09 — you arrive at perilune retro-locked with one burn to get captured.",
 ],
 "note":"Cone, long service cylinder, the big SPS bell that dominates the real vehicle, and the four-dish high-gain "
        "antenna on its boom.",
},
{
 "n":10, "level":"The Long Way Home", "key":"apollo-stack",
 "name":"Apollo 13 stack — CSM + LM",
 "flight":"Apollo 13 · 11–17 April 1970",
 "crew":3,
 "crewText":"<b>Jim Lovell</b>, <b>Jack Swigert</b> and <b>Fred Haise</b>. Swigert was a late substitution: "
            "Ken Mattingly was pulled days before launch after being exposed to measles — which he never caught. "
            "Haise is the last surviving member of the crew.",
 "specs":[["O₂ tank failure","~200,000 mi out"],["Lifeboat","LM <em>Aquarius</em>"],["Command module","<em>Odyssey</em>"],["Home","17 April 1970"]],
 "facts":[
   "Oxygen tank 2 ruptured on 13 April 1970, two days out. The lunar module <b>Aquarius</b>, built to land two men on the Moon, became a lifeboat for three.",
   "Its descent engine — designed for a soft landing — instead pushed the entire docked stack back onto a free-return trajectory and then sped up the trip home.",
   "The crew's swing around the Moon's far side set the <b>record for the farthest humans have ever been from Earth</b>, and it stood for 56 years until Artemis II in April 2026.",
   "Mission 10 gives you 150 m/s and an entry corridor: post-flyby periapsis moves thousands of kilometres per metre per second.",
 ],
 "note":"The stack is drawn with the <b>LM descent engine aft</b> and the SPS bell leading, because that is the real "
        "geometry when the LM is doing the pushing — the whole stack accelerates command-module-end first.",
},
{
 "n":11, "level":"The Slingshot", "key":"voyager",
 "name":"Voyager",
 "flight":"Voyager 2 · launched 20 August 1977",
 "crew":0,
 "crewText":"Uncrewed — but not unaccompanied. Both Voyagers carry the <b>Golden Record</b>, a phonograph disc of "
            "sounds, music and greetings from Earth, intended for whoever might eventually find it.",
 "specs":[["Launched","20 Aug 1977"],["Distance","&gt;21 billion km"],["Power at launch","~470 W"],["Instruments left","2–3"]],
 "facts":[
   "Voyager 2 launched <b>16 days before Voyager 1</b>, despite the name — the numbering follows arrival order, not departure.",
   "It is still the <b>only spacecraft ever to visit Uranus or Neptune</b>, reaching them in 1986 and 1989.",
   "It crossed into interstellar space in 2018 and is now over 21 billion km away. Its three plutonium-238 generators lose a few watts every year, so instruments are being switched off one at a time — the cosmic ray subsystem goes dark in 2026.",
   "A gravity assist is free energy stolen from a moon or planet's orbital motion. Mission 11 turns 4 m/s into an escape trajectory.",
 ],
 "note":"Axially short and span-dominated: the 3.7 m high-gain dish, the ten-sided bus, the RTG boom on one side and "
        "the science boom on the other. Its <code>len</code> describes the thrust axis, not the widest dimension.",
},
{
 "n":12, "level":"The Window to Mars", "key":"cruise-stage",
 "name":"Perseverance cruise stage",
 "flight":"Mars 2020 · launched 30 July 2020 · landed 18 February 2021",
 "crew":0,
 "crewText":"Uncrewed. Its passengers were the Perseverance rover and <b>Ingenuity</b>, the first aircraft to fly "
            "on another world.",
 "specs":[["Cruise spin","2 rpm"],["Cruise thrusters","8"],["Aeroshell","4.5 m across"],["EDL","7 minutes"]],
 "facts":[
   "The cruise stage <b>spins at 2 rpm</b> the whole way to Mars for stability, firing eight small thrusters to trim the trajectory over a seven-month coast.",
   "It is <b>jettisoned ten minutes before atmospheric entry</b> and burns up — it never reaches the ground.",
   "Landing took seven minutes inside <b>Jezero Crater</b>, a 45 km basin that once held a lake and a river delta.",
   "Mission 12 is about the launch window: half a degree of lead angle at departure is about 400,000 km at Mars.",
 ],
 "note":"Solar disc aft, backshell and blunt heat shield forward — the entry attitude, with the shield leading. The "
        "amber line marks the shoulder where the heat shield meets the backshell.",
},
]

for v in VEHICLES:
    v["crewText"] = v["crewText"]

tpl = (here / 'vehicles-template.html').read_text()
out = tpl.replace('/*__SHIPS__*/', ships)
out = out.replace('/*__DATA__*/', 'const VEHICLES = ' + json.dumps(VEHICLES, ensure_ascii=False) + ';')

dest = here.parent / 'vehicles.html'
dest.write_text(out)
print(f"vehicles.html written — {len(VEHICLES)} vehicles, {len(out):,} chars")
