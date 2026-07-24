# Fact-check report — Slice 2 narrative pass (23 Jul 2026, Opus session)

Scope: every date, name, number, and quote in the six chapter cards, beat sublines,
mission briefs/facts, Academy Journal, Energy Well lessons, Event Horizon lessons,
EXPLAIN tips, and the Field Guide. Text-only changes; no mechanics, no data shapes.
All 10 suites ALL PASS before and after. Chapter cards all remain in the 120–160
word band (129 / 150 / 141 / 138 / 138 / 136).

## Fixed (before → after)

| Where | Before | After | Why |
|---|---|---|---|
| M13 tag + brief.hist | Euler found the collinear points "in 1765" (tag `EULER 1765`) | 1767 (tag `EULER 1767`) | Euler's collinear solutions date to 1767 ("De motu rectilineo trium corporum se mutuo attrahentium"); Lagrange 1772 confirmed correct. The plan/kickoff's "Euler (1765)" was itself wrong. |
| M10 brief.hist | "one critical burn was just 7.8 m/s" | "one critical correction, flown by hand, lasted just 14 seconds" | The famous Apollo 13 manual burn (MCC-5) was **7.8 ft/s** (≈2.4 m/s), 14 s on the LM descent engine — the draft had a unit error. Flight-journal figure used instead. |
| Act VI chapter + M11 brief.hist | "once-in-176-years alignment" / "once every 176 years" | 175 years (both places) | JPL's own Voyager material says the outer-planet alignment recurs "about every 175 years". 176 also circulates, incl. in some NASA copy — 175 is the JPL-canonical figure. |
| M11 fact | "Voyager 2's flyby of Neptune bent its path 30° and it never needed another burn" | Neptune bent its path 48° southward, straight to the Triton flyby — no burn required | The post-Neptune trajectory is 48° south of the ecliptic (deliberate, to reach Triton). Could not attest 30°. |
| M4 brief.hist | Chandra ellipse "roughly 16,000 × 133,000 km" | "roughly 10,000 × 140,000 km" | Chandra's official orbit (chandra.harvard.edu specs): 10,000 × 140,161 km. The repo's own vehicles page already had the right numbers. |
| M6 fact | Unattested quote: astronauts "describe the approach as 'flying formation at 25 times the speed of a rifle bullet'" | 7.66 km/s ≈ eight times a rifle bullet, closing at cm/s, no quotation marks | The quote is unattested AND the arithmetic was wrong (7.66 km/s ÷ ~900 m/s ≈ 8×, not 25×). |
| M2 fact | "Musk has said SpaceX had funding for exactly four Falcon 1 flights" | Flight 4 flew, in Musk's words, on "the last money that we had" | The "exactly four" framing isn't what he said; the direct quote is attested. |
| M1 fact | capsule "so cramped **engineers** called it 'wearing the spacecraft'" | astronauts joked you didn't climb in — you put it on | The put-it-on line is the Mercury **astronauts'** (popularly Glenn's); unattested as an engineers' quote, so paraphrased without quotation marks. |
| HOLE lesson 1 (Michell) | light "would return towards them… rendering them invisible" | "would be made to return towards it, by its own proper gravity" | Verbatim from Michell's 1783 paper; "rendering them invisible" was not verbatim. |
| HOLE lesson 5 (rosette) | Einstein "**wrote** that he had palpitations of the heart" | "told a colleague the discovery had given him palpitations" | The palpitations remark is Adriaan Fokker's recollection of what Einstein told him (Pais, *Subtle is the Lord*, p. 253) — not a letter. |
| HOLE lesson 6 (clocks) | "GPS satellites run fast by 45 microseconds a day for exactly this reason" | GPS clocks, sitting higher in Earth's gravity, run fast by 45 μs/day | 45 μs/day is the **gravitational** term alone (orbital speed claws back ~7 for a ~38 net). Wording now scopes the claim to gravity, which is the lesson's subject. |
| Journal: Galileo quote | "The book of nature is written in the language of mathematics." | "Philosophy is written in this grand book, the universe… It is written in the language of mathematics." | The short form is a popular paraphrase; replaced with a condensed-with-ellipsis rendering of the attested *Assayer* (1623) passage. |
| Journal: Euler quote | "Nothing takes place in the world whose meaning is not that of some maximum or minimum." | "Nothing at all takes place in the universe in which some rule of maximum or minimum does not appear." | Standard translation of the *Methodus inveniendi* (1744) line; the previous wording was a circulated variant. |
| Journal: Noether quote | Einstein: "…the most significant creative mathematical genius thus far produced." | full sentence ending "…since the higher education of women began." | Truncation silently dropped Einstein's qualifier (1935 NYT letter); restored the attested full clause. |
| Field Guide · period | GEO "three times as far out takes a full 24 hours" | "six times as far from Earth's centre takes a full day" | 42,164 km ÷ 6,791 km ≈ 6.2×; "three times" was wrong, and the period is 23 h 56 m. |
| Field Guide · rocket-equation | Saturn V "85% propellant by weight" | "more than 90% propellant by weight" | Stage propellant masses sum to ≈91% of the ~2,970 t liftoff mass. |
| Field Guide · reentry | deorbit burn "a few hundred m/s" | "on the order of a hundred m/s" | Real LEO deorbit burns (Shuttle ~90, Soyuz ~120 m/s) and the game's own M7 (~110 m/s). |

Also rebuilt `field-guide.html` (build now 28,238 chars) and added four internal
cross-links tying chapter themes to sections: falling→kepler, kepler→falling (new
closing Newton paragraph), energy→oberth, soi→lead-angle. No links added from the
game's chapter cards into the guide (that's DOCS_URL routing — out of scope).

## Verified correct, left standing

- **Act II "eight minutes of arc"** — attested; *Astronomia Nova* ch. 19 ("these
  eight minutes… led the way to the reformation of all of astronomy").
- **Act III Halley** — 1705 *Synopsis*; comet of 1682 = 1531 = 1607; predicted
  return ~1758; first re-sighted 25 Dec 1758 (perihelion Mar 1759), Halley died
  1742 → "sixteen years after his death" holds. Beat subline "PREDICTED 1705,
  RETURNED 1758" holds.
- **Act III Neptune** — Le Verrier's letter reached Galle in Berlin 23 Sep 1846;
  found that night within 1° ("within a degree of his pen" holds).
- **Act V Mercury** — Le Verrier 1859 (his figure was ~38″/century); card claims
  only the modern 43″ and says "by the modern count" — honest as flagged. Einstein
  Nov 1915, computed 43″ — correct. "He said…palpitations" in the chapter card is
  accurate to the Fokker recollection (only the lab lesson's "wrote" needed fixing).
- **Act VI LIGO** — "heard in 2015" (detection 14 Sep 2015; announced Feb 2016).
- **Lagrange "no figures" line** — the standard translation of the *Mécanique
  analytique* preface ("The reader will find no figures in this work…"); attested,
  kept.
- Mission briefs: Freedom 7 (5 May 1961, 187 km, 3 weeks after Gagarin), Falcon 1
  F4 (28 Sep 2008), ISS (40+ launches, ~420 km, 92½ min), SES-8 (3 Dec 2013,
  Clarke 1945, GEO 35,786 km / 23 h 56 m), Demo-2 (30 May 2020, 19 h phasing),
  splashdown (2 Aug 2020, Pensacola, 45 years since a US water landing), Artemis I
  (16 Nov 2022, 25 days, 2.2M km, farthest for a crew-rated craft), Apollo 8 LOI
  (24 Dec 1968; the 4 min 2 s burn figure checks out), Apollo 13 (330,000 km out,
  2°-wide corridor, three homeward corrections), Perseverance (30 Jul 2020 →
  18 Feb 2021, 203 days, 472M km, 26-month windows, ~8½-month Hohmann), JWST
  station-keeping 2–4 m/s/yr, Johnson (first signed report 1960, Medal of Freedom
  2015 at 97, Glenn's "If she says they're good…" per NASA's account).
- Journal birth/death years: all thirteen ranges checked, all correct (Newton
  1643–1727 is the Gregorian date — deliberate).
- Labs: √2 escape factor, ISCO 3 r_s, photon sphere 1.5 r_s, Sgr A* 4.15×10⁶ M☉ /
  r_s ≈ 12.26M km, EHT M87 2019, Schwarzschild letter Dec 1915 / death 1916,
  *Interstellar* one-hour-seven-years framing, Apollo 15 hammer-and-feather,
  Tsiolkovsky 1903 / cradle quote (standard translation), Hohmann 1925 title,
  Oberth goal quote, Kondratyuk 1919 manuscript + dedication, Michell 1783,
  Hawking "look up at the stars", Schwarzschild "land of your ideas" letter.

## Flagged, unresolved (for Charlie / later slices)

1. **Kepler journal-card quote** ("The ways by which men arrive at knowledge of the
   celestial things…") — attested Kepler, but sourced to the *Mysterium
   Cosmographicum* (1597), not *Astronomia Nova* as the Slice-1 notes assumed. The
   card names no source so it stands as printed; don't caption it "Astronomia Nova"
   anywhere later.
2. **175 vs 176 years** — NASA copy is genuinely inconsistent; I standardized on
   JPL's 175. If Charlie prefers the also-common 176, it's two strings.
3. **Spec errata** (kickoff/plan): the kickoff dated Euler's collinear points 1765
   (fixed to 1767 in-game); it also said the baseline expects branch `journey-spine`
   — it had already merged to `main` at 48f2262 (the kickoff anticipated this;
   branched `narrative-pass` off `main`).
