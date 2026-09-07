#!/usr/bin/env python3
"""Build ../field-guide.html — the Explain Mode reference document ("Field Guide").

Single source of truth: the EXPLAIN registry lives in orbit-academy.html. The game's
hover tooltips link to `field-guide.html#<anchor>`; this script emits one
<section id="<anchor>"> per anchor, so the tooltip's link target and the doc's section
ids come from the same values and cannot drift. The long-form prose lives here (mirroring
how dev/build-vehicles.py holds the vehicle prose); each entry extends its registry term.

The build FAILS if any registry anchor is missing a section, so a tip can never point at a
section that doesn't exist. Extra sections (e.g. 'oberth', cross-referenced but not directly
tagged in the HUD) are allowed and just noted.

Usage:  cd Games/dev && python3 build-field-guide.py    ->  writes ../field-guide.html
"""
import re, pathlib

here = pathlib.Path(__file__).parent
game = (here.parent / 'orbit-academy.html').read_text()

# ---- pull the registry out of the game: term + anchor for every entry ----
m = re.search(r"/\* =+ EXPLAIN =+ \*/(.*?)/\* =+ PHYSICS", game, re.S)
if not m:
    raise SystemExit("EXPLAIN section not found — did the banner comment change?")
pairs = re.findall(r"term:'([^']*)',\s*anchor:'([^']*)'", m.group(1))
if not pairs:
    raise SystemExit("no term/anchor pairs parsed from EXPLAIN — check the registry format")

anchor_terms = {}          # anchor -> ordered, de-duplicated list of cockpit terms
for term, anchor in pairs:
    anchor_terms.setdefault(anchor, [])
    if term not in anchor_terms[anchor]:
        anchor_terms[anchor].append(term)
registry_anchors = set(anchor_terms)

# ---- the prose. Sections are ordered pedagogically, not alphabetically. Every physics
#      claim matches the game's own model (see README · Physics model & conventions). ----
SECTIONS = [
{"id":"falling", "title":"Falling (how orbits begin)",
 "body":[
   "Everything in this academy grows from one plain fact: things fall. Let go of anything "
   "near a planet and it gains speed downward, second after second, without limit or mercy. "
   "Height becomes speed; that trade never stops and is never suspended — not for rockets, "
   "not for astronauts, not for the Moon.",
   "Thrown sideways, you still fall — the sideways travel and the fall are two separate "
   "stories happening at once (Galileo's insight, and Lesson 2's dropped-ball race). Thrown "
   "sideways <em>fast enough</em>, something wonderful happens: the ground curves away "
   "beneath you as quickly as you drop toward it. You fall forever, and forever miss. That is "
   "the whole secret: <b>an orbit is not floating — it is falling with enough sideways "
   "speed</b> (Newton's cannonball, Lesson 3).",
   "Everything else in this guide is refinement: how fast is fast enough "
   "(<a href=\"#velocity\">orbital speed</a>), what shape the endless fall traces "
   "(<a href=\"#apsides\">apoapsis &amp; periapsis</a>, <a href=\"#eccentricity\">"
   "eccentricity</a>, <a href=\"#kepler\">Kepler's laws</a>), and what it costs to change it "
   "(<a href=\"#delta-v\">&Delta;v</a>, "
   "<a href=\"#rocket-equation\">the rocket equation</a>). If you ever get lost in the "
   "jargon, come back here: it is all still just falling.",
 ]},
{"id":"retrograde", "title":"Retrograde motion (the loop that is not in the sky)",
 "body":[
   "Watch Mars night after night and it drifts steadily eastward against the fixed stars — about "
   "half a degree a day. Then, for roughly ten weeks, it stops, reverses, runs <em>backwards</em> "
   "through the stars, stops again, and resumes eastward. That backwards stretch is "
   "<b>retrograde motion</b>, and explaining it is the oldest problem in this whole story.",
   "Claudius Ptolemy's answer, in the <em>Almagest</em> of around AD 150, was machinery: carry "
   "each planet on a small circle whose centre rides a larger one. Stack enough of these "
   "epicycles and you can reproduce the loops to the accuracy anyone could measure. It served "
   "for fourteen centuries — and it never explained why the loops happen.",
   "Nicolaus Copernicus gave the answer in <em>De revolutionibus orbium coelestium</em> (1543): "
   "there is no loop. Mars never slows, never stops, never backs up. <b>Earth does the "
   "passing.</b> We sit on a shorter, faster track — one lap in 365 days against Mars's 687 — so "
   "roughly every 780 days we catch Mars up and sweep past it on the inside. During that "
   "overtaking, Mars slides backwards across our line of sight exactly the way a slower car "
   "appears to slide backwards when you pass it on a motorway. The loop was never in the sky. It "
   "was in our feet.",
   "This is why the beat is called <em>The Wanderer</em>, and why its one button is CHANGE YOUR "
   "STANDPOINT. Pressing it does not change the physics — Earth and Mars keep riding the same "
   "two circles at the same two speeds. It moves the origin of the picture from Earth to the "
   "Sun, and the epicycle dissolves into what it always was.",
   "Some numbers, all of them produced by the game's own rails rather than typed in: Earth's "
   "year is 365.3 days, Mars's is 687.2, and an opposition (Earth exactly between Sun and Mars) "
   "recurs every 780 days &mdash; about 26 months. That is the same rhythm as the "
   "<a href=\"#lead-angle\">Mars launch window</a> you wait for in Mission 12, and for the same "
   "reason: both are set by how often Earth laps Mars. Retrograde lasts about 72 days and "
   "carries Mars roughly 16&deg; backwards; real oppositions run 60&ndash;80 days and "
   "10&ndash;20&deg;, varying because the real orbits are ellipses rather than the clean "
   "circles the model uses.",
   "One honest caveat about the picture. The game's model is coplanar, so Mars runs back and "
   "forth along a single line. Real retrograde traces an open loop or zigzag on the sky, because "
   "Mars's orbit is tilted 1.85&deg; to ours and it wanders slightly off the ecliptic as it goes.",
   "A last note on how the argument was actually settled, because it was not settled in 1543. "
   "Tycho Brahe &mdash; the finest measurer of the sky before telescopes &mdash; rejected the "
   "moving Earth on a genuinely good test: if we really swing around the Sun, nearby stars "
   "should shift back and forth over the year, and he could measure no such shift. He was right "
   "about the test and wrong about the conclusion. The shift is there; the stars are just "
   "vastly farther away than anyone had dared assume. Friedrich Bessel finally measured it in "
   "1838. A standpoint that explains what you have already seen is a good idea; one that "
   "predicts something nobody has seen yet, and waits three centuries to be proved right, is "
   "science.",
 ]},
{"id":"altitude", "title":"Altitude",
 "body":[
   "Altitude is your height above the <em>surface</em> of the body you are orbiting — not "
   "your distance from its centre. The telemetry shows altitude, but gravity actually cares "
   "about the distance to the centre, which is your altitude plus the body's radius.",
   "That distinction matters more than it looks. Earth's radius is about 6,371 km, so a "
   "“low” 400 km orbit like the Space Station's is really 6,771 km from the "
   "centre — the station is skimming, in relative terms, right along the top of the planet.",
   "When you cross into another body's sphere of influence, the readout switches to <b>your "
   "altitude above that body</b> instead, so “ALT” always means height above "
   "whatever you are currently orbiting.",
 ]},
{"id":"velocity", "title":"Orbital speed",
 "body":[
   "Orbital speed is how fast you are moving relative to the body you orbit. In a circle it "
   "stays constant; in an ellipse it does not. You move fastest at the low point and slowest "
   "at the high point, trading height for speed and back again on every lap.",
   "This is the same trade a marble makes rolling in a bowl: dropping lower converts height "
   "into speed, climbing higher spends speed to buy height. Nothing is lost — the sum stays "
   "put — which is exactly what <a href=\"#energy\">orbital energy</a> measures.",
   "A useful gut-check: a lower circular orbit is always <em>faster</em> than a higher one. "
   "That is the root of the counter-intuitive rules you meet at <a href=\"#rendezvous\">"
   "rendezvous</a>.",
 ]},
{"id":"apsides", "title":"Apoapsis &amp; periapsis",
 "body":[
   "Every closed orbit is an ellipse with a high point and a low point. The high point is the "
   "<b>apoapsis</b> (shown as <span class=\"tt\">AP</span>, or <span class=\"tt\">APOGEE</span> "
   "around Earth); the low point is the <b>periapsis</b> (<span class=\"tt\">PE</span>). The "
   "prefixes change with the body — <em>apogee/perigee</em> at Earth, <em>apolune/perilune</em> "
   "at the Moon — but the idea is identical.",
   "The key lever: <b>a burn changes the opposite side of the orbit</b>. Fire prograde at "
   "periapsis and it is the apoapsis on the far side that rises; fire at apoapsis and the "
   "periapsis moves. To reshape one end, you go to the other end and burn there. That single "
   "fact is the whole of the <a href=\"#delta-v\">Hohmann transfer</a>.",
   "Periapsis has a hard floor: if it drops into the atmosphere or below the surface, you "
   "re-enter or crash. Raising a periapsis you have let sink too low is what <span "
   "class=\"tt\">EARTH PE</span> is warning you about on the way home from the Moon.",
 ]},
{"id":"eccentricity", "title":"Eccentricity",
 "body":[
   "Eccentricity is one number for how stretched an orbit is. <b>0</b> is a perfect circle. "
   "Between 0 and 1 is an ellipse — the closer to 1, the longer and thinner. Exactly <b>1</b> "
   "is a parabola, the knife-edge of escape, and <b>above 1</b> is a hyperbola: you are "
   "leaving and never coming back.",
   "You can read it straight off the apsides. When apoapsis and periapsis are equal the orbit "
   "is circular and eccentricity is 0; the bigger the gap between them, the higher the "
   "eccentricity. A slingshot or an escape burn is really just pushing eccentricity up past 1.",
 ]},
{"id":"period", "title":"Orbital period",
 "body":[
   "The period is how long one complete lap takes. It depends only on the size of the orbit — "
   "specifically on the average of the high and low points — and not at all on how stretched "
   "it is. Two orbits with the same average radius share the same period, however different "
   "their shapes.",
   "Higher means slower, and steeply so: the Space Station laps Earth every ~90 minutes, while "
   "a geostationary satellite six times as far from Earth's centre takes a full day — which is "
   "exactly why it hangs over one spot on the ground. Lining up two craft for a "
   "<a href=\"#rendezvous\">rendezvous</a> is a game of playing their periods against each "
   "other.",
 ]},
{"id":"kepler", "title":"Kepler&rsquo;s laws &amp; the equal-areas sketch",
 "body":[
   "Johannes Kepler spent a decade wringing three laws out of Tycho Brahe's naked-eye "
   "observations of Mars. First: orbits are ellipses, with the central body at one focus — "
   "not the centre. Second: a line from the body to your ship sweeps out <b>equal areas in "
   "equal times</b>. Third: the square of the <a href=\"#period\">period</a> grows as the "
   "cube of the orbit's size.",
   "The Kepler sketch (the ◔ button, or K) draws the second law live: it shades the area "
   "you sweep in each 1/12 of a lap. Near <a href=\"#apsides\">periapsis</a> you move fast, "
   "so the slice is short and fat; near apoapsis you crawl, so it is long and thin — but "
   "while you coast, every slice comes out the same. The caption compares the last two "
   "slices so you can catch the law in the act.",
   "Equal areas is really conservation of angular momentum wearing a toga: sweeping area at "
   "a constant rate is exactly what \"spin can't appear or vanish on its own\" looks like "
   "for an orbit. Fire the engine and you change the orbit, so the sketch politely starts "
   "over — the law is a promise about <em>coasting</em>.",
   "Kepler published the laws without knowing why they were true. Newton supplied the why: "
   "all three fall out of one inverse-square pull — the same plain "
   "<a href=\"#falling\">falling</a> this guide began with, done with mathematics.",
 ]},
{"id":"comets", "title":"Comets: eccentricity in the extreme",
 "body":[
   "Everything in this guide about <a href=\"#eccentricity\">eccentricity</a> is still true at "
   "e = 0.967 — it just stops being a mild adjective and becomes the entire experience. "
   "1P/Halley, the orbit you fly in <em>The Comet</em>, comes within <b>0.586 AU</b> of the "
   "Sun and runs out to <b>35.08 AU</b>, past Neptune. That is a 60-fold range in distance on "
   "one orbit, and a 60-fold range in speed to match: 54.6 km/s screaming through perihelion, "
   "0.91 km/s crawling at the far end.",
   "The two facts that make a comet a comet both come straight from "
   "<a href=\"#kepler\">Kepler's laws</a>. From the second law — equal areas in equal times — "
   "the aphelion crawl is not a quirk but an obligation: out at 35 AU the line from the Sun to "
   "the comet is 60 times longer, so it only has to swing through a sixtieth as much angle to "
   "sweep the same area. Switch the ◔ sketch on and watch it happen: the slices out in the "
   "dark are absurdly long and thin, and they are exactly as large as the fat little wedge you "
   "cut in a few weeks near the Sun. A comet spends nearly all of its life invisible, and it "
   "is the same law that says so.",
   "From the third law comes the payoff. The period depends on the <b>semi-major axis alone</b> "
   "— on a, and on nothing else. Not on the eccentricity, not on which way round you go, not "
   "on where in the orbit you happen to be. Halley's a = 17.83 AU gives "
   "T = a<sup>3/2</sup> = 75.3 years, and that is the whole calculation. It is why a return "
   "date is computable from a single well-observed pass.",
   "That is precisely what Edmond Halley did. He recognised the comet of 1682 as the object "
   "recorded in 1531 and 1607, worked the orbit with Newton's brand-new methods, and published "
   "in 1705 that it would come back around 1758. He was 46 and had no illusions about the "
   "arithmetic: he died in 1742. The comet was picked up again on Christmas night 1758 and "
   "rounded the Sun in March 1759, and the argument about whether the sky is a machine was "
   "effectively over. Halley's comet has since returned in 1835, 1910 and 1986; the next "
   "perihelion is 28 July 2061.",
   "One more true detail you can see in the level: Halley's comet goes round <b>backwards</b>. "
   "Its orbit is inclined 162.3° to the ecliptic, which is another way of saying it runs "
   "retrograde — against the direction every planet travels. In a two-dimensional simulation "
   "that costs exactly one minus sign, and the equal-areas sketch does not care in the "
   "slightest, because area swept is area swept whichever way you circle.",
   "The one thing the game cannot show you is the return itself. The cyan "
   "prediction line integrates about 4.6 years ahead — roughly 6% of the orbit — and then "
   "simply stops in the dark. You cannot see the comet come back; you have to compute it from "
   "the period. Which is the whole point, and the exact position Halley was in.",
 ]},
{"id":"residuals", "title":"Residuals: reading the error",
 "body":[
   "A <b>residual</b> is the gap between where a body actually is and where your theory said "
   "it would be — observed minus computed. Once you can predict an orbit to high precision "
   "(and after Newton, astronomers could), the residual becomes the most informative number "
   "you have. A residual that stays near zero says your model is complete. A residual that "
   "climbs steadily says it is not — that some force you have not accounted for is at work.",
   "In <em>The Invisible Planet</em> you fly a survey probe on a well-determined, near-circular "
   "orbit at 19.2 AU — the orbit of Uranus. The game carries a second, computed copy of your "
   "craft integrated against the Sun alone: the path you would follow if nothing else existed. "
   "The <b>RESIDUAL</b> readout is simply the distance between the two. It starts at zero and "
   "grows, because a real Neptune — its true mass, on a circular model orbit, undrawn — is pulling on "
   "you through the same gravity math that runs every other body in the game. Nothing about the "
   "drift is scripted; it is the difference between an orbit with Neptune and one without.",
   "The direction of the pull is the detective work. As you catch up to the hidden mass it sits "
   "ahead of you and drags you <b>forward</b> — you run ahead of the timetable. As you pass it, "
   "it sits behind and <b>holds you back</b>. The instant the tug reverses, you are level with "
   "it: at that moment it lies straight out from the Sun, directly beyond your ship. That is the "
   "one geometry where the residual points cleanly at its cause, and it is when you sight the "
   "telescope and expose a plate. The automatic survey holds at each clue so you can read and aim. "
   "A wrong aim can be retried without restarting the survey.",
   "This simplified experiment illustrates inference from gravity, rather than reproducing the historical calculation. Uranus, discovered by Herschel in 1781, would not "
   "keep to its computed path; the residuals reached a couple of arcminutes and kept growing. "
   "In 1846 Urbain Le Verrier assumed an eighth planet, computed the orbit and mass that would "
   "erase every residual, and sent a single position to Johann Galle in Berlin. Galle found "
   "Neptune that same night, within a degree — a planet discovered, in Arago's phrase, with the "
   "point of a pen. John Couch Adams reached much the same answer in England and was not acted "
   "on; the two share the credit.",
   "The method has one more lesson, taught in the very next act. Le Verrier tried the same trick "
   "on Mercury, whose <a href=\"#apsides\">perihelion</a> creeps forward 43 arcseconds a century "
   "faster than Newton allows, and predicted a planet <em>Vulcan</em> inside its orbit. Vulcan "
   "does not exist: that residual was not an unseen mass but a flaw in the law itself, resolved "
   "only by Einstein's gravity. A residual tells you your model is wrong. It does not tell you "
   "which part.",
 ]},
{"id":"energy", "title":"Orbital energy",
 "body":[
   "An orbit's <b>specific orbital energy</b> (shown as <span class=\"tt\">ENERGY ε</span>) "
   "is its kinetic energy of motion plus its potential energy of height, added together per "
   "kilogram. As you coast, the two trade back and forth — faster and lower, or slower and "
   "higher — but their sum never changes.",
   "The sign tells you the whole story. <b>Negative</b> energy is a bound orbit that comes "
   "back around. <b>Zero</b> is the exact threshold of escape. <b>Positive</b> is a hyperbolic "
   "path that never returns. Every prograde burn nudges this number up; every retrograde burn "
   "nudges it down — and a burn moves it furthest where you are already fast, which is the "
   "<a href=\"#oberth\">Oberth effect</a>. Escape is simply the moment it reaches zero.",
   "The Energy Well Lab, reachable from the title screen, is this idea made visible — the "
   "funnel's depth is potential energy and the glowing plane is the total. If tooltips are the "
   "quick reference, the Lab is the long lesson.",
 ]},
{"id":"delta-v", "title":"Delta-v: your fuel budget",
 "body":[
   "Delta-v (Δv, “change in velocity”) is the currency of spaceflight. It is the "
   "total change in velocity your remaining fuel can still produce, and every manoeuvre is "
   "priced in it. The <span class=\"tt\">Δv REMAINING</span> bar is your wallet; when it "
   "hits zero you are a passenger, wherever you happen to be.",
   "Crucially, Δv is independent of direction and of how you spend it — 100 m/s is 100 m/s "
   "whether you burn it all at once or in a dozen little taps. That lets you plan a mission as "
   "a budget: a <b>Hohmann transfer</b>, the cheapest way between two circular orbits, is two "
   "burns — one to raise the far side, one to circularise when you arrive — and you can add up "
   "their costs before you light the engine.",
   "Spend it wisely. Real missions are shaped by their Δv budget more than by anything "
   "else, and so are the missions here: reaching geostationary orbit costs about 3,900 m/s, "
   "while a well-timed slingshot can turn just a few m/s into an escape.",
 ]},
{"id":"rocket-equation", "title":"The rocket equation (why &Delta;v is precious)",
 "body":[
   "In 1903 — the year of the Wright Flyer — a deaf, self-taught Russian schoolteacher named "
   "Konstantin Tsiolkovsky published the master equation of spaceflight. It answers one "
   "question: given a rocket, how much <a href=\"#delta-v\">&Delta;v</a> can it produce? The "
   "answer depends on just two things: how fast the engine throws exhaust backwards, and what "
   "<em>fraction</em> of the rocket is fuel.",
   "The cruelty is in the word fraction. Every kilogram of fuel must itself be accelerated by "
   "the fuel behind it, so the fuel needed grows <b>exponentially</b> with the &Delta;v you "
   "want. Doubling your &Delta;v does not double the fuel — it roughly squares the rocket. "
   "That is why a 111-metre Saturn V, more than 90% propellant by weight, delivered a capsule "
   "the size of a small camper van to the Moon.",
   "It is also why rockets shed <b>stages</b>: dropping an empty tank means the remaining fuel "
   "no longer pays to carry it. And it is why every mission in this academy grades you on "
   "&Delta;v spent — in the real world those \"a few hundred m/s saved\" are the difference "
   "between a payload and a paperweight. Tsiolkovsky wrote it plainly: Earth is the cradle of "
   "humanity, but one cannot live in a cradle forever.",
 ]},
{"id":"atmosphere", "title":"The atmosphere: drag, max-Q &amp; the gravity turn",
 "body":[
   "Every world with air wraps its gravity well in a toll booth. The game models it the way "
   "textbooks do: density starts at the surface value and <b>halves roughly every 5 km of "
   "height</b> (an exponential with a 7.2 km scale height for Earth), until at about 140 km "
   "it is gone entirely — which is why a 200 km orbit does not quietly decay, and why "
   "\"getting out of the air\" is a real, reachable finish line.",
   "Moving through air costs energy as <b>drag</b> — the friction of the air, pushing "
   "straight against your velocity. Its strength is <b>½ρv²</b>: density times speed "
   "<em>squared</em>. That product is called <b>dynamic pressure</b>, written Q, and on the "
   "way to orbit it rises (speed growing) and then falls (air thinning faster). The peak is "
   "<b>max-Q</b> — the hardest the sky will ever push on your vehicle, the number launch "
   "control calls out on every real ascent. In the launch mission it is computed live from "
   "the model, never scripted: fly a different profile and you get a different max-Q.",
   "The atmosphere is why no rocket flies Newton's cannonball sideways off the tower — at "
   "sea level, orbital speed would meet a dynamic pressure no machine survives — and why "
   "none climbs straight up either: every second spent pointed vertically hands gravity "
   "about 10 m/s of your burn for nothing. Those two taxes have names, and the launch "
   "mission meters both live: <b>gravity loss</b> (Δv spent holding yourself up) and "
   "<b>drag loss</b> (Δv the air takes). The road between them is the <b>gravity turn</b>: "
   "rise through the thick air, tip the nose a few degrees, and let gravity itself bend the "
   "path toward the horizon as the air thins — so the fast part of the flight happens where "
   "the air is not.",
   "The corridor is real at both edges. Too shallow — chasing speed while the air is still "
   "thick — and <b>heating</b>, which scales as density times speed <em>cubed</em>, crosses "
   "what the craft survives. Too steep, and gravity loss quietly drains the tanks short of "
   "orbit. That is why the pad-to-orbit price runs ~9,700 m/s in the launch mission's craft "
   "against the 7,788 m/s of pure sideways speed a 200 km orbit actually holds — the "
   "difference is the toll booth, itemised on your telemetry.",
 ]},
{"id":"thrust", "title":"Thrust &amp; fine control",
 "body":[
   "<span class=\"tt\">THRUST</span> fires the engine along the way the ship is pointing, "
   "adding velocity in that direction and spending <a href=\"#delta-v\">Δv</a> as it goes. "
   "Where the nose points when you burn decides everything — see "
   "<a href=\"#prograde-retrograde\">prograde and retrograde</a>.",
   "<b>FINE</b> control (hold SHIFT) drops the engine to 10% power. Near a target — closing on "
   "the Station, trimming a Mars aim point, nudging a re-entry corridor — a full-power tap can "
   "overshoot by more than you meant to spend. Fine mode lets you shave off single-digit m/s "
   "and stop exactly where you want.",
   "Time warp automatically clamps to a low multiple while the engine is lit, so a burn always "
   "happens at a speed you can actually steer.",
 ]},
{"id":"prograde-retrograde", "title":"Prograde &amp; retrograde",
 "body":[
   "<b>Prograde</b> means along your velocity; <b>retrograde</b> means directly against it. The "
   "<span class=\"tt\">PRO</span> and <span class=\"tt\">RET</span> locks hold the nose on "
   "those directions for you, so a held burn stays pure instead of drifting.",
   "Burn <b>prograde</b> and you speed up, which raises the <a href=\"#apsides\">opposite side "
   "of the orbit</a>. Burn <b>retrograde</b> and you slow down, lowering it. These two, fired "
   "at the right point, are the entire toolkit: raise an orbit, lower it, circularise it, drop "
   "a periapsis into the atmosphere to come home.",
   "The counter-intuitive part — that speeding up can leave you moving <em>slower</em> once you "
   "coast out to the new, higher far side — is real, and it is the punchline of the "
   "<a href=\"#oberth\">energy</a> story and of every <a href=\"#rendezvous\">rendezvous</a>.",
 ]},
{"id":"maneuver-node", "title":"Maneuver nodes: plan the burn, then fly it",
 "body":[
   "Real missions never wing it. Every burn is planned in advance — a place on the current "
   "orbit, a direction, and an amount of <a href=\"#delta-v\">&Delta;v</a> — then the "
   "spacecraft coasts to the spot, points the right way, and delivers exactly that push. "
   "The maneuver node is that plan, made visible: click anywhere on the cyan prediction "
   "line to place one, then drag it to size the burn. The amber dashed line shows the orbit "
   "your plan buys, with its own high and low points, <em>before you spend a gram of fuel</em>.",
   "Dragging along your direction of travel sets the <a href=\"#prograde-retrograde\">"
   "prograde/retrograde</a> part; dragging across it adds a radial part (useful for fine "
   "corrections, expensive for big changes — notice how little it bends the orbit per m/s). "
   "ALIGN (J) locks your nose along the planned push, and the pod counts down to the burn.",
   "One honest wrinkle the node teaches: a real engine is not instantaneous. The pod's "
   "START BURN line fires at T&minus;half your burn time, so the push straddles the node — "
   "the same trick every real mission uses. And because a burn is worth most where you move "
   "fastest, where you place the node matters as much as how hard you drag it: that is the "
   "<a href=\"#oberth\">Oberth effect</a>, waiting to pay you for planning well.",
 ]},
{"id":"sharing", "title":"Links, and the flight recorder",
 "body":[
   "Every screen in Orbit Academy has an address. A mission briefing, a lab lesson, the "
   "Journey, the Journal — each is one web address away, and following one needs no account, "
   "no download and no prior progress: a link to Mission 12 opens Mission 12, even on a "
   "machine that has never run the game. The <b>&#128279; LINK</b> buttons on a briefing and "
   "in each lab copy the address of exactly what you are looking at. That is the whole "
   "mechanism a teacher needs to set one lesson to thirty students.",
   "A link opens what it names and grants nothing else. It will not award you a star, unlock "
   "a mission you have not flown, or mark a campaign complete — the grid and the Journey go "
   "on telling the truth about what you personally have done.",
   "The <b>flight recorder</b> takes this one step further. When you finish a mission the "
   "result screen replays your flight, and <b>&#128279; LINK TO THIS RUN</b> puts that flight "
   "in an address. What travels is not a video and not a score: it is your <b>burn "
   "schedule</b> &mdash; the moments the engine was lit and where the ship was pointed, a few "
   "hundred characters of it. Whoever opens the link flies the same mission with your run "
   "drawn beside them as a ghost to beat.",
   "This is why a run is stored as a schedule rather than a path. Handing over a path would "
   "be handing over a picture; handing over a schedule means their copy of the game "
   "<em>flies it again</em>, through the same integrator that flew yours. If the two ever "
   "disagreed, it would mean the physics had changed &mdash; which makes the replay a check "
   "on the simulation as much as a record of your flight.",
 ]},
{"id":"oberth", "title":"The Oberth effect",
 "body":[
   "A burn buys more orbital <a href=\"#energy\">energy</a> when you are moving fast — which "
   "means <b>low in the well, near periapsis</b>. The same Δv spent deep and fast raises "
   "your far side higher than it would if spent high and slow. This is the <b>Oberth effect</b>, "
   "and it is why departures for the Moon or Mars are made from low orbit with a single hard "
   "burn rather than a lazy series of small ones.",
   "It falls straight out of the bookkeeping: the energy a burn adds depends on the speed you "
   "already have, so the faster you are going when you light the engine, the more each metre "
   "per second of Δv is worth. There is no free fuel here — only good timing.",
 ]},
{"id":"time-warp", "title":"Time warp",
 "body":[
   "Orbits run on real clocks. A coast to the Moon is days; a Mars transfer is months. "
   "<span class=\"tt\">WARP</span> fast-forwards time by a chosen multiple so those coasts take "
   "seconds, without altering the physics one bit — the same trajectory is simply computed "
   "faster.",
   "It steps up and down a fixed ladder, and each mission caps how high it will go. Two safety "
   "rails keep you out of trouble: warp <b>auto-slows near a burn</b> so you never fire the "
   "engine at a speed you cannot steer, and you can drop straight back to 1× at any time to "
   "take manual control.",
 ]},
{"id":"focus", "title":"Camera focus",
 "body":[
   "<span class=\"tt\">FOCUS</span> chooses what the view is centred on — your ship, the planet "
   "you are orbiting, or a body you are travelling out to meet. It changes only the camera; "
   "your trajectory is unaffected.",
   "The right choice depends on the scale of the moment. Centre on the ship for close work like "
   "docking; centre on the planet to see the whole shape of an orbit; centre on the Moon or "
   "Mars to watch an approach close in against that body's "
   "<a href=\"#soi\">sphere of influence</a>.",
 ]},
{"id":"soi", "title":"Sphere of influence",
 "body":[
   "Real gravity never truly switches off, but near any body its pull dominates everything "
   "else. That region is the body's <b>sphere of influence</b> (SOI). The telemetry panel "
   "picks the innermost body whose SOI you are inside and reports your orbit relative to "
   "<em>that</em> body — which is why the heading flips from ORBIT · EARTH to ORBIT · "
   "MOON as you arrive.",
   "The spheres are large: the Moon's reaches about 66,100 km, Mars's about 577,000 km. The "
   "<span class=\"tt\">MOON DIST</span> and <span class=\"tt\">MARS DIST</span> readouts are "
   "there so you can see yourself crossing that boundary, the moment the encounter really "
   "begins.",
   "In this simulator the switch is a display convenience — under the hood the ship always "
   "feels every body at once, including the subtle tidal tug that makes free returns and "
   "slingshots work. The SOI just decides which orbit is the useful one to <em>show</em> you. "
   "Getting your arrival to happen inside one at all is the business of the "
   "<a href=\"#lead-angle\">lead angle</a>.",
 ]},
{"id":"lagrange", "title":"Balance points (Lagrange points)",
 "body":[
   "Put a spacecraft between two bodies and there are places where the bookkeeping closes "
   "on its own: the pull of one, the pull of the other, and the sweep of the co-rotating "
   "orbit all cancel. Those are the <b>balance points</b>. Leonhard Euler found the three "
   "that lie on the line through the two bodies (L1 between them, L2 beyond the smaller, L3 "
   "opposite) in 1767; Joseph-Louis Lagrange added the off-line pair, L4 and L5, in 1772 — "
   "a century before anything could fly to one. The game does not place them by hand: the "
   "L-point markers you see in Mission 13 are solved numerically from the same gravity the "
   "ship feels, which is why they sit exactly where your trajectory says they should.",
   "The catch is the fine print of the word <em>balance</em>. The in-line points are "
   "<b>saddles</b> — balanced like a marble on a hilltop, not in a bowl. Park exactly on L1 "
   "and any whisper of drift grows on its own, gently at first, then not: that is what the "
   "<span class=\"tt\">L1 DIST</span> readout is measuring, and why the "
   "<span class=\"tt\">HOLD</span> clock resets if you wander out of the station box. The "
   "art — the whole of Mission 13 — is correcting the drift while it is still small. A few "
   "m/s early beats a big burn late; this is <a href=\"#thrust\">FINE control</a>'s finest "
   "hour.",
   "That instability is also why the balance points matter: they are the cheapest parking in "
   "the sky, but only for tenants who keep house. The James Webb Space Telescope lives at the "
   "Sun–Earth L2 — permanently in Earth's shadow-side sky, so its sunshield faces one way "
   "forever — on a station-keeping budget of roughly 2–4 m/s <em>per year</em>. The stable "
   "off-line points collect what nobody corrects: Jupiter's L4 and L5 hold thousands of "
   "Trojan asteroids, the cosmic litter of four billion uncorrected years.",
 ]},
{"id":"lead-angle", "title":"Lead angle",
 "body":[
   "You never aim a transfer at where the Moon or Mars is now — by the time you coast out "
   "there, it has moved on. You aim for where it <em>will be</em>. The <b>lead angle</b> is "
   "how far ahead of you the target sits along its orbit at the moment you depart, and hitting "
   "the right one is the whole trick of an interplanetary shot.",
   "The margins are unforgiving because the distances are enormous. On the Mars transfer, half "
   "a degree of lead at departure is roughly 400,000 km of miss at arrival — more than the "
   "Earth-to-Moon distance. That is what the closest-approach marker and fine trims are for: "
   "small corrections mid-coast, watching <span class=\"tt\">MARS DIST</span> close.",
   "The 26-month wait between Mars windows is not a scheduling quirk — it is how often Earth "
   "laps Mars, the very same interval that produces "
   "<a href=\"#retrograde\">retrograde motion</a>.",
 ]},
{"id":"rendezvous", "title":"Rendezvous",
 "body":[
   "Meeting another craft in orbit is less about chasing and more about timing. Three readouts "
   "run the show: <span class=\"tt\">TGT DIST</span> (how far apart you are), <span "
   "class=\"tt\">REL VEL</span> (how fast you are closing, seen from the target), and <span "
   "class=\"tt\">PHASE</span> (the angle between you around the planet).",
   "Here is the catch that trips up everyone: <b>to catch something ahead of you, you slow "
   "down</b>. Burning retrograde drops you into a lower, <a href=\"#period\">shorter-period</a> "
   "orbit that laps faster, so you gain on the target from below and rise to meet it. Speeding "
   "up does the opposite and sends you falling behind. Chasing directly just pushes the "
   "encounter out of reach.",
   "The last hundred metres are pure patience. Kill your relative velocity with gentle "
   "<a href=\"#thrust\">fine-control</a> taps until <span class=\"tt\">REL VEL</span> is almost "
   "nothing — a dock is a rendezvous where the closing speed reached zero at zero distance.",
 ]},
{"id":"reentry", "title":"Re-entry corridor",
 "body":[
   "Coming home means dropping your <a href=\"#apsides\">periapsis</a> into the atmosphere on "
   "purpose. But there is a corridor, and it is narrow: aim <b>too shallow</b> and you skip off "
   "the top like a stone on a pond; aim <b>too steep</b> and you arrive too fast and too low "
   "and burn up. <span class=\"tt\">ENTRY PE</span> is where that low point currently sits "
   "against the atmosphere.",
   "The deorbit burn itself is small — on the order of a hundred m/s — but its <em>timing</em> decides "
   "where on the planet you come down, half a world away. Trim it with "
   "<a href=\"#thrust\">fine control</a>, put your entry point in the corridor, and let the "
   "atmosphere do the rest of the braking that fuel would otherwise have to.",
 ]},
{"id":"aerobraking", "title":"Aerobraking: braking bought with heat",
 "body":[
   "Re-entry's trick — let the air do the braking — works even when you have no intention of "
   "landing. Arrive at a world with air in a long capture ellipse, lower your "
   "<a href=\"#apsides\">periapsis</a> into the top of its atmosphere, and every pass through "
   "that thin air shaves speed off the fast end of your orbit — which pulls the "
   "<em>far</em> end down, pass after pass, with the engine silent. That is "
   "<b>aerobraking</b>: converting orbital energy into heat instead of spending propellant "
   "to remove it.",
   "The economics are absurd in the best way. Circularizing the aerobraking mission's "
   "45,000 km capture orbit on thrust alone would cost about 1,100 m/s; the tanks hold 150. "
   "The air pays the difference — Mars Reconnaissance Orbiter banked roughly 600 kg of "
   "propellant this way in 2006, over 445 passes and five patient months.",
   "What is not free is the <b>corridor</b>. Heating scales as density times speed "
   "<em>cubed</em>, so a few kilometres of periapsis separate \"free braking\" from "
   "\"spacecraft-shaped meteor\": too high and nothing happens, too low and "
   "<span class=\"tt\">HEATING</span> crosses what the craft survives. And the corridor "
   "needs <em>maintenance</em>: drag spread around each pass slowly drags the periapsis "
   "itself down, and the last passes of a shrinking orbit bite harder than the first — so "
   "the endgame is flown by walking the periapsis back <em>up</em> a few kilometres to land "
   "the apoapsis in its target window instead of overshooting into the floor.",
   "Real crews fly exactly this arithmetic. MRO's navigators checked a Mars weather report "
   "before every pass, because a dust storm can double the density at 105 km overnight — "
   "the corridor is a living thing. Yours, at least, holds still.",
 ]},
]

section_ids = {s["id"] for s in SECTIONS}

# ---- anti-drift guarantee: every registry anchor must have a section ----
missing = sorted(registry_anchors - section_ids)
if missing:
    raise SystemExit("Field Guide is missing a section for these registry anchors: "
                     + ", ".join(missing) + "\nAdd a SECTIONS entry with id=<anchor>.")
extra = sorted(section_ids - registry_anchors)   # allowed (e.g. cross-referenced 'oberth')

def chips(anchor):
    terms = anchor_terms.get(anchor, [])
    if not terms:
        return ""
    items = "".join(f"<span class=\"chip\">{t}</span>" for t in terms)
    return f'<p class="incockpit"><span class="ck">In the cockpit</span>{items}</p>'

toc = "\n".join(
    f'    <li><a href="#{s["id"]}">{s["title"]}</a></li>' for s in SECTIONS)

sections_html = "\n".join(
    f'  <section id="{s["id"]}">\n'
    f'    <h2>{s["title"]}</h2>\n'
    f'    {chips(s["id"])}\n'
    + "\n".join(f'    <p>{p}</p>' for p in s["body"])
    + '\n  </section>'
    for s in SECTIONS)

PAGE = """<meta charset="utf-8">
<title>Orbit Academy · Field Guide</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root{
  --bg:#04070e; --panel:rgba(10,16,28,.82); --panel2:rgba(13,20,34,.94);
  --line:#20304a; --edge:rgba(95,208,255,.14); --ink:#d9e4f5; --dim:#8095b3; --faint:#5c6f8c;
  --amber:#ffb457; --cyan:#5fd0ff; --good:#57e08d; --gold:#ffd76a;
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --pad:clamp(16px,3vw,30px);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0; background:var(--bg); color:var(--ink); font-family:var(--sans);
  font-size:16px; line-height:1.65; -webkit-font-smoothing:antialiased;
  background-image:radial-gradient(ellipse 80% 50% at 50% -10%,rgba(95,208,255,.07),transparent 70%);}
.wrap{max-width:820px; margin:0 auto; padding:var(--pad)}
header{padding:clamp(28px,6vw,64px) 0 clamp(20px,3vw,32px); border-bottom:1px solid var(--edge)}
.eyebrow{font-family:var(--mono); font-size:11px; letter-spacing:.22em; text-transform:uppercase;
  color:var(--amber); margin:0 0 16px}
h1{font-family:var(--mono); font-weight:600; font-size:clamp(28px,5.2vw,46px);
  letter-spacing:-.01em; line-height:1.1; margin:0 0 16px; text-wrap:balance}
h1 em{font-style:normal; color:var(--cyan)}
.lede{max-width:64ch; color:var(--dim); margin:0; font-size:clamp(15px,1.6vw,17px)}
.lede strong{color:var(--ink); font-weight:600}
.backlink{display:inline-block; margin-top:22px; font-family:var(--mono); font-size:11px;
  letter-spacing:.14em; text-transform:uppercase; color:var(--dim); text-decoration:none;
  border:1px solid var(--edge); padding:8px 14px; border-radius:4px}
.backlink:hover{color:var(--ink); border-color:rgba(95,208,255,.4)}

/* table of contents */
nav.toc{margin:clamp(26px,4vw,40px) 0; padding:clamp(16px,2.4vw,22px) clamp(18px,3vw,26px);
  background:var(--panel); border:1px solid var(--edge); border-radius:6px}
nav.toc .tk{font-family:var(--mono); font-size:10px; letter-spacing:.2em; text-transform:uppercase;
  color:var(--faint); display:block; margin-bottom:12px}
nav.toc ol{margin:0; padding:0; list-style:none; counter-reset:s;
  columns:2; column-gap:28px}
@media(max-width:560px){nav.toc ol{columns:1}}
nav.toc li{counter-increment:s; break-inside:avoid; margin:0 0 7px}
nav.toc li::before{content:counter(s,decimal-leading-zero); font-family:var(--mono); font-size:10px;
  color:var(--faint); margin-right:9px}
nav.toc a{color:var(--dim); text-decoration:none; font-size:14px}
nav.toc a:hover{color:var(--cyan)}

/* sections */
main{padding:8px 0 24px}
section{padding:clamp(20px,3vw,30px) 0; border-top:1px solid var(--edge); scroll-margin-top:20px}
section h2{font-family:var(--mono); font-size:clamp(19px,2.6vw,25px); font-weight:600;
  letter-spacing:-.005em; margin:0 0 14px; text-wrap:balance}
section p{margin:0 0 12px; max-width:70ch}
section p:last-child{margin-bottom:0}
section b{color:var(--ink); font-weight:600}
section em{color:var(--cyan); font-style:italic}
a[href^="#"]{color:var(--amber); text-decoration:none; border-bottom:1px solid rgba(255,180,87,.35)}
a[href^="#"]:hover{color:var(--gold); border-bottom-color:var(--gold)}
.tt{font-family:var(--mono); font-size:.86em; letter-spacing:.04em; color:var(--cyan);
  background:rgba(95,208,255,.09); border:1px solid var(--edge); border-radius:3px; padding:1px 5px}
.incockpit{display:flex; flex-wrap:wrap; align-items:center; gap:7px; margin:0 0 16px !important}
.incockpit .ck{font-family:var(--mono); font-size:9px; letter-spacing:.18em; text-transform:uppercase;
  color:var(--faint); margin-right:2px}
.chip{font-family:var(--mono); font-size:10.5px; letter-spacing:.06em; color:var(--amber);
  background:rgba(255,180,87,.08); border:1px solid rgba(255,180,87,.28); border-radius:3px; padding:2px 8px}

/* the section you arrived at via #anchor lights up */
section:target{border-top-color:rgba(95,208,255,.5)}
section:target h2{color:var(--cyan)}
section:target h2::before{content:"▸ "; color:var(--amber)}

footer{border-top:1px solid var(--edge); padding:24px 0 48px; color:var(--faint);
  font-size:13px; line-height:1.6}
footer .fk{font-family:var(--mono); font-size:9.5px; letter-spacing:.2em; text-transform:uppercase;
  color:var(--faint); display:block; margin-bottom:8px}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>

<div class="wrap">
<header>
  <p class="eyebrow">Orbit Academy · Field Guide</p>
  <h1>Every readout and control,<br><em>in plain language</em></h1>
  <p class="lede">This is the long-form companion to <strong>Explain Mode</strong>. Turn Explain
  Mode on in the game (the <strong>?</strong> button, or press <strong>?</strong>) and hover any
  labelled control or telemetry readout for a one-line explanation; its <strong>Learn more</strong>
  link brings you here, to the matching section. Read start to finish and it is a short course in
  orbital mechanics, ordered the way the ideas build.</p>
  <a class="backlink" href="orbit-academy.html">← Back to the game</a>
</header>

<nav class="toc">
  <span class="tk">Contents</span>
  <ol>
%TOC%
  </ol>
</nav>

<main>
%SECTIONS%
</main>

<footer>
  <span class="fk">About this page</span>
  Generated by <code>dev/build-field-guide.py</code> from the <code>EXPLAIN</code> registry in
  <code>orbit-academy.html</code>: every section id here is a registry anchor, so the game's
  tooltips and this guide cannot fall out of step. Physics follows the game's own model — real
  Newtonian gravity, RK4 integration — described in the project README.
</footer>
</div>
"""

out = PAGE.replace("%TOC%", toc).replace("%SECTIONS%", sections_html)
dest = here.parent / 'field-guide.html'
dest.write_text(out)
note = f"  (extra sections, not directly tagged: {', '.join(extra)})" if extra else ""
print(f"field-guide.html written — {len(SECTIONS)} sections, "
      f"{len(registry_anchors)} registry anchors all matched, {len(out):,} chars")
if note:
    print(note)
