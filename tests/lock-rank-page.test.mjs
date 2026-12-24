/* LOCK-RANK-V1 on the ice hockey page: the real renderResults (cut from index.html, like model.test.mjs) with the shared
   lock module and a synthetic tracker history. No browser, no network. */
import fs from "fs"; import path from "path"; import vm from "vm"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const F = createRequire(import.meta.url)("../shared/ih-formula.js");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8"), L = html.split("\n");
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const findLine = (re) => { for (let i = 0; i < L.length; i++) if (re.test(L[i])) return i; throw new Error("marker not found: " + re); };
const topFn = (name) => { const s = findLine(new RegExp("^(?:async )?function " + name + "\\(")); let e = s; while (L[e] !== "}") e++; return L.slice(s, e + 1).join("\n"); };
const exportAt = findLine(/window\.iceHockeyModel = \{ id: MODEL_ID/);
let strictAt = exportAt; while (strictAt > 0 && L[strictAt] !== '  "use strict";') strictAt--;
const modelBody = L.slice(strictAt, exportAt).join("\n");
const lockSrc = html.match(/<script id="lock-rank-v1">([\s\S]*?)<\/script>/)[1];

function page(history) {
  const els = { results: { innerHTML: "", style: {}, querySelectorAll: () => [], addEventListener: () => {} }, leagueSelect: { value: "nhl" } };
  const sandbox = { console, IHFormula: F, TableView: createRequire(import.meta.url)("../shared/table-view.js"), ihOwnFormula: (m) => String(m.formula || "").split("/")[0] === F.ID };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.document = { getElementById: (id) => els[id] || null };
  vm.createContext(sandbox);
  vm.runInContext(lockSrc, sandbox);
  const stub = `
    window.isIceHockeyLeague = () => true;
    function parseGames() { return null } function parseMarketLine(v) { return Number(v) }
    ${topFn("normalizeDashes")} ${topFn("ihStrictFinite")} ${topFn("forcePickNoPlayWithNote")}
    function getConfidenceClass(g) { return "conf-" + String(g || "none").toLowerCase(); }
    function getCanonicalTrackedPicksPool() { return HISTORY; }
    ${topFn("ihHalfLine")/* and ihWholeLinePick below it */}`;
  sandbox.HISTORY = history;
  vm.runInContext("var __M = (function(){" + stub + modelBody + "\n return { renderResults: renderResults }; })();", sandbox);
  return { M: sandbox.__M, els, W: sandbox };
}
const pick = (key, grade, wp, extra) => Object.assign({ name: key, marketKey: key, line: 5.5, proj: 5.8, edge: 0.3, side: "Over", confidence: grade, pick: "Over 5.5", whyPick: "w", winProbability: wp, pushProbability: 0, trackable: true }, extra || {});

/* 1. no history: the current rule's lock (grade, then win probability) and both flags written */
{
  const P = page([]);
  const picks = [pick("ft", "C", 0.55), pick("p1", "C", 0.56), pick("team_a", "B", 0.58), pick("team_b", "", NaN)];
  P.M.renderResults(picks, { home: "A", away: "B" }, {});
  ok("current rule: grade B pick is the lock", picks[2].isLock === true && picks.filter((p) => p.isLock).length === 1);
  ok("flags: lockOld on the lock, rule current", picks[2].lockOld === true && picks[2].lockRule === "current");
  ok("NO PLAY rows get no lock flags", picks[3].isLock === false && picks[3].lockOld === undefined);
  ok("the why list names the rule", /Chosen by the current rule/.test(P.els.results.innerHTML));
}
/* 2. a history where Total Goals locks keep losing while 1st Period picks win: the evidence rule takes over */
{
  const past = (v) => { const hist = [];
  for (let g = 0; g < 400; g++) {
    const day = new Date(Date.UTC(2026, 0, 1) + g * 86400000).toISOString();
    hist.push({ league: "nhl", eventId: "e" + g, eventDate: day, marketKey: "ft", confidence: "C", winProbability: 0.6, pushProbability: 0, resultStatus: g % 10 < 4 ? "win" : "loss", isLock: true, formula: v });
    hist.push({ league: "nhl", eventId: "e" + g, eventDate: day, marketKey: "p1", confidence: "C", winProbability: 0.56, pushProbability: 0, resultStatus: g % 10 < 7 ? "win" : "loss", isLock: false, formula: v });
  }
  return hist; }, P = page(past(F.ID + "/r1"));
  const picks = [pick("ft", "C", 0.6), pick("p1", "C", 0.56)];
  P.M.renderResults(picks, { home: "A", away: "B" }, {});
  ok("evidence rule shows the lock after winning the disagreements", picks[1].isLock === true && picks[1].lockRule === "evidence", JSON.stringify(picks.map((p) => [p.isLock, p.lockOld, p.lockNew, p.lockRule])));
  ok("the current rule's choice is still recorded", picks[0].lockOld === true && picks[0].lockNew === false);
  ok("the why list says the evidence rule chose it", /Chosen by the evidence rule/.test(P.els.results.innerHTML));
  /* picks of an older formula say nothing about this one */
  const Q = page(past("0.old/last10")), old = [pick("ft", "C", 0.6), pick("p1", "C", 0.56)];
  Q.M.renderResults(old, { home: "A", away: "B" }, {});
  ok("an older formula's history does not choose the lock", old[0].isLock === true && old[0].lockRule === "current", JSON.stringify(old.map((p) => [p.isLock, p.lockRule])));
  /* grade still comes first in ice hockey */
  const picks2 = [pick("ft", "B", 0.6), pick("p1", "C", 0.56)];
  P.M.renderResults(picks2, { home: "A", away: "B" }, {});
  ok("grade first: the B pick keeps the lock", picks2[0].isLock === true);
}
/* 3. a broken history never breaks the table: the current rule's lock is kept */
{
  const P = page([null, { marketKey: "ft" }, { league: "nhl", eventId: "x", marketKey: "p1", winProbability: "bad", resultStatus: "win" }]);
  const picks = [pick("ft", "C", 0.55), pick("p1", "C", 0.57)];
  P.M.renderResults(picks, { home: "A", away: "B" }, {});
  ok("odd history rows are ignored", picks[1].isLock === true && picks[1].lockRule === "current");
}
console.log("ice hockey lock-rank page tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
