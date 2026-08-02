# PLAN STATUS — "Reach"

Living companion to `PLAN-reach.md` (fixed vision). **Every slice appends here**: what shipped,
the decisions the plan could not anticipate, the contracts that are now load-bearing (and the
test that pins each), and the open debts.

---

## 1. Where the programme stands

| Slice | State |
|---|---|
| 1 · The Front Door | **IN PROGRESS** — branch `front-door` |
| 2 · Hands | not started |
| 3 · The Flight Recorder | not started |
| 4 · Show In The Well | not started |
| 5 · Open Doors | not started |
| 6 · The Workshop | not started |
| 7 · New Physics | not started |

**Baseline:** `main` @ `45b1408`, tree clean, 13 suites green (verified 1 Aug 2026 before slice 1
began). `ls dev/test-*.js` = 13.

---

## 2. Decisions

*(Appended per slice. Slice 1's entries are written as it lands.)*

---

## 3. Contracts now load-bearing — do not break these

*(Appended per slice.)*

---

## 4. Open debts

| # | Debt | Where | Owner |
|---|---|---|---|
| R0 | ~~L17's survey affordances never seen in a real browser~~ (campaign debt D5) — **cleared 1 Aug 2026**: served the repo over `http://localhost` and confirmed `#surveyPod`, the telescope beam, the SIGHT/TUG/RESIDUAL rows and EXPOSE PLATE all render correctly, as does the Energy Well Lab. | — | ✅ done |

---

## 5. Notes for whoever picks this up cold

- Read `REVIEW-competitive-2026.md` first — it is where every item in the plan comes from, with
  the evidence (file:line and observed-in-browser) for each gap.
- To see the game in a real browser: `cd ~/Games && python3 -m http.server 8731`, then open
  `http://localhost:8731/orbit-academy.html`. **`file://` is not enough** — the Chrome automation
  extension refuses `file://` URLs, and Slice 1's routing needs a real query string anyway.
