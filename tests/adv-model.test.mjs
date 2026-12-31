/* IH-ADV-V1 model side: the special-teams projection (even-strength goals + expected power plays x shrunk power-play
   conversion, used as a ratio on the model's own expected goals) and how a weight the learner proved moves each
   market. Cut straight out of index.html (no browser, no network); synthetic games only.
   Run: node tests/adv-model.test.mjs */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const F = createRequire(import.meta.url)("../shared/ih-formula.js");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const L = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").split("\n");
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const findLine = (re, from = 0) => { for (let i = from; i < L.length; i++) if (re.test(L[i])) return i; throw new Error("marker not found: " + re); };
const topFn = (name) => { const s = findLine(new RegExp("^(?:async )?function " + name + "\\(")); let e = s; while (L[e] !== "}") e++; return L.slice(s, e + 1).join("\n"); };
const exportAt = findLine(/window\.iceHockeyModel = \{ id: MODEL_ID/);
let strictAt = exportAt; while (strictAt > 0 && L[strictAt] !== '  "use strict";') strictAt--;
const modelBody = L.slice(strictAt, exportAt).join("\n");
const M = new Function("IHFormula", `
var window = { isIceHockeyLeague: () => true }; var document = { getElementById: () => null };
var localStorage = { _m: {}, getItem(k) { return this._m[k] == null ? null : this._m[k]; }, setItem(k, v) { this._m[k] = String(v); } };
var AppState = { context: { data: {} } }; var IH_WORKER_BASE_URL = "https://ih.invalid";
function parseGames() { return null } function parseMarketLine(v) { return Number(v) }
${topFn("normalizeDashes")}
${topFn("ihStrictFinite")}
${topFn("forcePickNoPlayWithNote")}
${topFn("ihHalfLine")/* and ihWholeLinePick below it */}
` + modelBody + `
return { ihAdvProjection, ihAdvTeamGames, runModel, buildModel, win: window, AppState: AppState };`)(F);

/* five games per team; team A's power play scored 2 goals a game from 2 chances (unsustainable), team B's penalty kill
   is average. Goals for and against are equal, so the plain average says nothing new. */
const rowsA = [], rowsB = [], stats = {};
for (let i = 0; i < 5; i++) {
  rowsA.push({ eventId: String(100 + i), isHome: i % 2 === 0, myFT: 3, oppFT: 3 });
  stats[String(100 + i)] = i % 2 === 0 ? { h: { ppg: 2, pp: 2 }, a: { ppg: 1, pp: 4 } } : { h: { ppg: 1, pp: 4 }, a: { ppg: 2, pp: 2 } };
  rowsB.push({ eventId: String(200 + i), isHome: i % 2 === 1, myFT: 3, oppFT: 3 });
  stats[String(200 + i)] = { h: { ppg: 1, pp: 4 }, a: { ppg: 1, pp: 4 } };
}
const model = { lamH: 3.2, lamA: 2.8, share: [0.32, 0.34, 0.34] };
const adv = M.ihAdvProjection(model, { ok: true, rowsA, rowsB, stats });
ok("projection built from 5 + 5 games", adv.ok && adv.detail.games.join() === "5,5", JSON.stringify(adv));
ok("team A's lucky power play is pulled back: its goals go down", adv.ok && adv.team_a < model.lamH && adv.detail.a.ratio < 1, adv.team_a + " vs " + model.lamH);
ok("ratio is applied to the model's own expected goals (home ice kept)", Math.abs(adv.team_a - model.lamH * adv.detail.a.ratio) < 1e-3);
ok("ft = team A + team B, 1st period = ft x the period share", Math.abs(adv.ft - adv.team_a - adv.team_b) < 1e-12 && Math.abs(adv.p1 - adv.ft * 0.32) < 1e-12);
/* conversion: A's power-play goals over its chances, plus B's penalty-kill goals, shrunk toward the pooled rate */
ok("expected power plays = average of A's drawn (2) and B's conceded (4)", Math.abs(adv.detail.a.pp - 0.5 * (2 + 4)) < 1e-9, adv.detail.a.pp);

const few = M.ihAdvProjection(model, { ok: true, rowsA: rowsA.slice(0, 4), rowsB, stats });
ok("fewer than 5 games with numbers: continuous shrunk projection (Batch 5)", few.ok && Number.isFinite(few.team_a) && Number.isFinite(few.team_b), few.why);
const bad = Object.assign({}, stats, { "100": { h: { ppg: 5, pp: 2 }, a: { ppg: 1, pp: 4 } } });
ok("inconsistent provider numbers (more goals than power plays) are left out", M.ihAdvTeamGames(rowsA, bad).length === 4);
ok("no stats loaded: no projection", !M.ihAdvProjection(model, { ok: false, why: "x" }).ok);

/* runModel: recorded on every market; moved only when the learner proved a weight */
const ten = (v) => Array(5).fill(v);
const inp = { aFTScored: ten(3), aFTAllowed: ten(3), bFTScored: ten(3), bFTAllowed: ten(3), aFTScoredHome: ten(3), aFTAllowedHome: ten(3), bFTScoredAway: ten(3), bFTAllowedAway: ten(3),
  lines: { ftLine: 5.5, p1Line: 1.5, aLine: 2.5, bLine: 2.5, handicapLine: -1.5 }, adv: { ok: true, rowsA, rowsB, stats } };
const base = { home: 3.2, away: 2.8, total: 6, size: 0, share: [0.32, 0.34, 0.34], k: 20 };
const out0 = M.runModel(inp, base, { home: "Home", away: "Away" });
const by = (o, k) => o.picks.find((p) => p.marketKey === k);
const ft0 = by(out0, "ft"), a0 = by(out0, "team_a");
ok("every goals market records the special-teams projection and the model's own", ["ft", "p1", "team_a", "team_b"].every((k) => Number.isFinite(by(out0, k).ihAdvProjection) && Number.isFinite(by(out0, k).ihAdvBase)), JSON.stringify(ft0).slice(0, 200));
ok("not proven yet: projection unchanged, correction 0", ft0.ihAdvCorrection === 0 && Math.abs(ft0.projection - ft0.ihAdvBase) < 1e-4 && a0.ihAdvW === 0);
M.win.ihALAdvWeight = (k) => (k === "team_a" ? 0.5 : 0);
const out1 = M.runModel(inp, base, { home: "Home", away: "Away" });
const a1 = by(out1, "team_a"), ft1 = by(out1, "ft");
const want = 0.5 * (a1.ihAdvProjection - a1.ihAdvBase);
ok("proven weight 0.5 on team A: correction once on (total,margin) moves projection its way", Math.sign(a1.projection - a1.ihAdvBase) === Math.sign(want) && a1.ihAdvW === 0.5 && Math.abs(a1.ihAdvCorrection - want) < 1e-3, a1.projection + " " + a1.ihAdvBase + " " + want);
ok("the learner's bias correction keeps fitting on the blended projection", Math.abs(a1.ihALRawProjection - (a1.ihAdvBase + want)) < 1e-3);
ok("markets without a proven weight move only through the one grid", Math.abs(ft1.projection - ft0.projection) < 0.2);
M.win.ihALAdvWeight = () => 1;
const big = M.runModel(Object.assign({}, inp, { adv: { ok: true, rowsA, rowsB, stats: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, k < "200" ? { h: { ppg: 0, pp: 12 }, a: { ppg: 0, pp: 12 } } : v])) } }), base, { home: "Home", away: "Away" });
ok("the move is capped at 0.6 goals", by(big, "team_a").ihAdvCorrection >= -0.6 - 1e-12 && by(big, "team_a").ihAdvCorrection <= 0.6 + 1e-12);
delete M.win.ihALAdvWeight;
const out2 = M.runModel(Object.assign({}, inp, { adv: { ok: false, why: "the special-teams request failed (timed out)" } }), base, { home: "Home", away: "Away" });
ok("no numbers: the reason is recorded instead, picks unchanged", /timed out/.test(by(out2, "ft").ihAdvWhy) && by(out2, "ft").ihAdvProjection === undefined && Math.abs(by(out2, "ft").projection - ft0.projection) < 1e-12);

console.log((fail ? "FAILED " : "ok ") + pass + "/" + (pass + fail));
if (fail) process.exit(1);
