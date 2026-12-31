/* Holds the owner's choices: LOCKED #10. */
/* GFX-11: the page's model, the same-market H2H gate and the unified simulation, tested straight from index.html.
   The blocks are cut out of the page by their own markers (no browser, no network) and run on synthetic inputs only. */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const F = createRequire(import.meta.url)("../shared/ih-formula.js");
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const L = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").split("\n");
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const near = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol;

const findLine = (re, from = 0) => { for (let i = from; i < L.length; i++) if (re.test(L[i])) return i; throw new Error("marker not found: " + re); };
/* a top-level function: from "function NAME(" to the first line that is exactly "}" */
const topFn = (name) => {
  const def = new RegExp("^(?:async )?function " + name + "\\("), s = findLine(def);
  if (L.slice(s + 1).some((l) => def.test(l))) throw new Error(name + " is defined twice: the page runs the last one"); /* a test of the first would prove nothing */
  let e = s; while (L[e] !== "}") { e++; if (e >= L.length) throw new Error("no end for " + name); }
  return L.slice(s, e + 1).join("\n");
};

/* ---- the model IIFE body: from its "use strict" up to the window.iceHockeyModel export ---- */
const exportAt = findLine(/window\.iceHockeyModel = \{ id: MODEL_ID/);
let strictAt = exportAt; while (strictAt > 0 && L[strictAt] !== '  "use strict";') strictAt--;
if (strictAt <= 0) throw new Error("model block start not found");
const modelBody = L.slice(strictAt, exportAt).join("\n");
const batchParts = ["parts/08-engine/11-ih-intervals.js","parts/08-engine/12-ih-core.js"].map((f)=>fs.readFileSync(path.join(__dirname,"..",f),"utf8").split("\n").slice(1).join("\n")).join("\n");
const modelStub = "var window = { isIceHockeyLeague: () => true };\n" + batchParts + ` var document = { getElementById: () => null };
function parseGames() { return null } function parseMarketLine(v) { return Number(v) }
${topFn("normalizeDashes")}
${topFn("ihStrictFinite")}
${topFn("forcePickNoPlayWithNote")}
${topFn("ihHalfLine")/* and ihWholeLinePick below it */}
`;
const M = new Function("IHFormula", modelStub + modelBody + `
return { pmf, handicapPick, totalPick, ihBuildUnifiedFullMarketSimulation, ihApplyUnifiedSimulationToPick, handicapLineOf, buildModel, runModel, win: window };`)(F);
/* the same model with a neutral-site fixture (CALC-8) */
const MN = new Function("IHFormula", modelStub + "function ihIsNeutralFixture() { return true; }\n" + modelBody + `
return { buildModel };`)(F);

/* ---- §9.6 hand checks: independent Poisson 3.1 / 2.7 ---- */
const pH = M.pmf(3.1, 0, 16), pA = M.pmf(2.7, 0, 16);
let h = 0, d = 0, a = 0, m15 = 0;
for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) { const p = pH[i] * pA[j]; if (i > j) h += p; else if (i < j) a += p; else d += p; if (i - j >= 2) m15 += p; }
ok("regulation home win 0.4808", near(h, 0.4808, 5e-5), h.toFixed(4));
ok("regulation draw 0.1675", near(d, 0.1675, 5e-5), d.toFixed(4));
ok("regulation away win 0.3517", near(a, 0.3517, 5e-5), a.toFixed(4));
ok("home -1.5 in regulation 0.3176", near(m15, 0.3176, 5e-5), m15.toFixed(4));

const model = { lamH: 3.1, lamA: 2.7, pH, pA, tieHomeWinProbability: 0.5 + 0.5 * (3.1 / 5.8 - 0.5) };
const hpA = M.handicapPick(model, -1.5, "Home", "Away");
ok("handicap pick side is TEAM_A/TEAM_B", hpA && (hpA.side === "TEAM_A" || hpA.side === "TEAM_B"), hpA && hpA.side);

/* ---- GFX-33: the learner's multiplier moves only the play minimum ---- */
{
  const dist = [0.5, 0.2, 0.3]; /* P(<=1.5) = 0.70 -> Under 1.5 at 70%; synthetic */
  const near55 = [0, 0.445, 0.555]; /* Over 1.5 at 55.5% */
  const base = M.totalPick("ft", "Total Goals", near55, 1.5, 1.6, model);
  ok("55% is judging only: 55.5% total plays, floor is 50%", !!base.confidence && base.effectiveThreshold === 0.5, base.pick + " " + base.effectiveThreshold);
  /* IH-LM-120-V1: the all-leagues market multiplier is report-only; it no longer moves the minimum */
  M.win.ihALActiveMultiplier = () => 1.2;
  const pooled = M.totalPick("ft", "Total Goals", near55, 1.5, 1.6, model);
  ok("pooled all-leagues multiplier does not move the minimum", !!pooled.confidence && pooled.effectiveThreshold === 0.5, pooled.pick + " " + pooled.effectiveThreshold);
  delete M.win.ihALActiveMultiplier;
  /* the per league + market multiplier does */
  M.win.ihGodScopedMultiplier = () => 1.2;
  const tight = M.totalPick("ft", "Total Goals", near55, 1.5, 1.6, model);
  ok("league + market multiplier 1.2 raises the minimum to 51% only", !!tight.confidence && Math.abs(tight.effectiveThreshold - 0.51) < 1e-9 && tight.thresholdKind === "probability" && tight.thresholdMultiplierUsed === 1.2, tight.pick + " " + tight.effectiveThreshold);
  const strong = M.totalPick("ft", "Total Goals", dist, 1.5, 1.2, model);
  ok("grade A is unchanged by the multiplier", strong.confidence === "A", strong.confidence);
  M.win.ihGodScopedMultiplier = () => 9;
  const wild = M.totalPick("ft", "Total Goals", near55, 1.5, 1.6, model);
  ok("a stored multiplier is clamped to 1.35", Math.abs(wild.thresholdMultiplierUsed - 1.35) < 1e-9, wild.thresholdMultiplierUsed);
  delete M.win.ihGodScopedMultiplier;
}

/* ---- unified simulation: cover within 0.03 of the analytic number, analytic winProbability left alone ---- */
const real = F.scores(5.8, 0.4, [1 / 3, 1 / 3, 1 / 3]);
const sim = M.ihBuildUnifiedFullMarketSimulation({ teamAFT: real.lamH, teamBFT: real.lamA, size: 0, share: real.share, model: real, seedKey: "model-test", teamAName: "Home", teamBName: "Away" });
ok("the simulation draws level games as often as the formula says", near(sim.samples.margin.filter((x) => x === 0).length / sim.samples.margin.length, real.pDraw, 0.02), real.pDraw);
for (const line of [-1.5, 1.5]) {
  const p = M.handicapPick(real, line, "Home", "Away");
  if (!p || !p.side) { ok("handicap pick at " + line, false, "no pick"); continue; }
  const analytic = p.winProbability;
  M.ihApplyUnifiedSimulationToPick(p, sim);
  ok("sim leaves analytic winProbability (" + line + ")", p.winProbability === analytic);
  ok("sim cover within 0.03 of analytic (" + line + ")", near(p.simWinProbability, analytic, 0.03), "sim " + p.simWinProbability + " vs " + analytic);
}

/* ---- CALC-1: the handicap line is signed (Team A's own line) ---- */
ok("handicap reader keeps -1.5", M.handicapLineOf("-1.5") === -1.5, String(M.handicapLineOf("-1.5")));
ok("handicap reader keeps +1.5", M.handicapLineOf("+1.5") === 1.5);
ok("handicap reader keeps 0", M.handicapLineOf("0") === 0);
ok("handicap reader reads a minus sign (U+2212)", M.handicapLineOf("\u22122.5") === -2.5);
ok("handicap reader refuses text and empty", M.handicapLineOf("abc") === null && M.handicapLineOf("") === null && M.handicapLineOf(null) === null);

/* ---- Batch 4: 55% judging only, no hard floor; grade A 65 B 58 C below ---- */
{
  const at = (lam, line) => M.totalPick("p1", "1st Period Goals", M.pmf(lam, 0, 14), line, lam, { lamH: lam / 2, lamA: lam / 2 });
  let below = 0, plays = 0, wrong = 0;
  for (let lam = 0.8; lam <= 3; lam += 0.05) { const p = at(lam, 1.5), w = p.winProbability / (1 - (p.pushProbability || 0)); if (p.confidence) { plays++; if (w < 0.5 || (p.confidence === "A") !== (w >= 0.65) || (p.confidence === "C") !== (w < 0.58)) wrong++; } else if (p.pick === "NO PLAY") below++; }
  ok("plays need 50%; grade A from 65%, B from 58%, C below", plays > 5 && wrong === 0, plays + " plays, " + wrong + " wrong");
  ok("coin-toss totals may play (price gate decides)", plays > 5, String(below));
}

/* ---- CALC-8: a neutral site gives no home edge ---- */
{
  const ten = (x) => Array(10).fill(x);
  const inp = { aFTScored: ten(3), aFTAllowed: ten(3), bFTScored: ten(3), bFTAllowed: ten(3),
    aFTScoredHome: ten(3.2), aFTAllowedHome: ten(2.8), bFTScoredAway: ten(2.8), bFTAllowedAway: ten(3.2) };
  const base = { home: 3.2, away: 2.8, total: 6, size: 0, share: null, k: 20 };
  const n = MN.buildModel(inp, base), h = M.buildModel(inp, base);
  ok("neutral site: equal teams get equal expected goals", Math.abs(n.lamH - n.lamA) < 1e-9, n.lamH + " vs " + n.lamA);
  ok("home rink still gives home ice", h.lamH > h.lamA + 0.1, h.lamH + " vs " + h.lamA);
}

/* ---- the ratings of the day come first, the last five games without them; every pick carries the version of what made it ---- */
{
  const ten = (x) => Array(10).fill(x), inp = { aFTScored: ten(3), aFTAllowed: ten(3), bFTScored: ten(3), bFTAllowed: ten(3), lines: { ftLine: 5.5, p1Line: 1.5, aLine: 2.5, bLine: 2.5, handicapLine: -1.5 } }, base = { home: 3.2, away: 2.8, total: 6, size: 0, share: null, k: 20 }, teams = { home: "Home", away: "Away" };
  const rate = { id: "r1", n: 40, ageDays: 1, t: 7, d: 1.5, p: [0.3, 0.35, 0.35], r: 0, e: 0 }, a = M.runModel(inp, base, teams, rate), b = M.runModel(inp, base, teams, null), want = F.rated(rate), last = F.fromLast(inp, base, { neutral: false });
  ok("with a rating it blends by evidence toward the rating", a.model.lamH > b.model.lamH && a.model.wRated > 0 && a.model.lamH - a.model.lamA > 0.5, a.model.lamH + " " + a.model.lamA);
  ok("without one the last five games do (coherent grid)", near(b.model.lamH + b.model.lamA, last.lamH + last.lamA, 0.15), b.model.lamH + " " + b.model.lamA);
  ok("every pick carries formula and ratings", a.picks.length === 5 && a.picks.every((p) => p.formula === F.ID + "/r1") && b.picks.every((p) => p.formula === F.ID + "/last5"), a.picks.map((p) => p.formula).join());
  ok("the chance of a pick is the blended grid's own", near(a.picks[0].winProbabilityRaw, Math.max(F.overUnder(a.model.totalDist, 5.5).over, F.overUnder(a.model.totalDist, 5.5).under), 1e-9));
}

/* ---- CALC-4: the handicap H2H uses the final incl. OT/SO ---- */
{
  const H = new Function(`var IH_LAST5 = { h2hWindow: 5 };
function ihLast5GateMeetingPool() { return [
  { id: 1, aFT: 2, bFT: 2, finalA: 3, finalB: 2, overtime: true },
  { id: 2, aFT: 2, bFT: 2, finalA: 2, finalB: 2, overtime: true },
  { id: 3, aFT: 3, bFT: 1 } ]; }
${topFn("ihStrictFinite")}
${topFn("ihLast5RegGoals")}
${topFn("ihLast5H2HMargins")}
return ihLast5H2HMargins;`)();
  const m = H();
  ok("H2H margins: OT win +1, level-after-OT skipped, regulation fallback", JSON.stringify(m) === "[1,2]", JSON.stringify(m));
}

/* ---- CALC-6: Sportradar ft/ot/ap are running scores ---- */
{
  const S = new Function(`${topFn("hockeyIsEvent")}
${topFn("hockeyFinalGoals")}
${topFn("hockeyPeriodGoals")}
${topFn("srHockeyStatusText")}
${topFn("srHockeyNotPlayed")}
${topFn("srHockeyIsEnded")}
${topFn("srMatchToHockeyEvent")}
return { srMatchToHockeyEvent, hockeyPeriodGoals };`)();
  const team = (id) => ({ uid: id, name: "T" + id });
  const ot = S.srMatchToHockeyEvent({ _id: 1, teams: { home: team(1), away: team(2) }, status: { name: "AET" }, matchstatus: "result",
    result: { home: 3, away: 2, winner: "home" }, periods: { p1: { home: 1, away: 1 }, p2: { home: 0, away: 0 }, p3: { home: 1, away: 1 }, ft: { home: 2, away: 2 }, ot: { home: 3, away: 2 } } });
  const h = S.hockeyPeriodGoals(ot.homeScore), a = S.hockeyPeriodGoals(ot.awayScore);
  ok("OT goals are ot - ft (1-0), not the running score", h.ot === 1 && a.ot === 0, h.ot + "-" + a.ot);
  ok("regulation stays 2-2 and the final 3-2", h.regulation === 2 && a.regulation === 2 && ot.homeScore.current === 3);
  const so = S.srMatchToHockeyEvent({ _id: 2, teams: { home: team(1), away: team(2) }, status: { name: "AP" }, matchstatus: "result",
    result: { home: 3, away: 2, winner: "home" }, periods: { p1: { home: 1, away: 1 }, p2: { home: 0, away: 0 }, p3: { home: 1, away: 1 }, ft: { home: 2, away: 2 }, ot: { home: 2, away: 2 }, ap: { home: 3, away: 2 } } });
  const sh = S.hockeyPeriodGoals(so.homeScore);
  ok("shootout game: OT goals 0, shootout flagged", sh.ot === 0 && Number.isFinite(sh.shootout) && /penalties/.test(so.status.description), sh.ot + " " + so.status.description);
  const noP3 = S.srMatchToHockeyEvent({ _id: 3, teams: { home: team(1), away: team(2) }, status: { name: "AET" }, matchstatus: "result",
    result: { home: 4, away: 3, winner: "home" }, periods: { p1: { home: 1, away: 1 }, p2: { home: 2, away: 2 }, ft: { home: 3, away: 3 }, ot: { home: 4, away: 3 } } });
  ok("a missing period falls back to the feed's regulation score", S.hockeyPeriodGoals(noP3.homeScore).regulation === 3, String(S.hockeyPeriodGoals(noP3.homeScore).regulation));
}

/* ---- AUDIT3: overtime is sudden death (every OT/shootout game is a one-goal margin) ---- */
{
  const sim = M.ihBuildUnifiedFullMarketSimulation({ league: "T", teamAFT: 3.0, teamBFT: 2.6, seedKey: "audit3", teamAName: "A", teamBName: "B" });
  const reg = sim.samples.margin, fin = sim.samples.winner_margin; let ot = 0, bad = 0, aOt = 0;
  for (let i = 0; i < reg.length; i++) if (reg[i] === 0) { ot++; if (Math.abs(fin[i]) !== 1) bad++; if (fin[i] === 1) aOt++; }
  ok("OT/shootout games all end with a one-goal margin", ot > 500 && bad === 0, ot + " OT games, " + bad + " with another margin");
  ok("the stronger side wins a little more often in OT", aOt / ot > 0.5 && aOt / ot < 0.56, (aOt / ot).toFixed(3));
  ok("OT goals sample is 0 or 1 only", sim.samples.q4.every((v) => v === 0 || v === 1));
}

/* the honest win chance on the picks: off while tested, the shown chance and grade once live */
{ const base0 = null, teams0 = { home: "Aa", away: "Bb" }, inp0 = { lines: { ftLine: 6, p1Line: 1.5, aLine: 2.5, bLine: 2.5, handicapLine: -1.5 } }, rate0 = { id: "r9", t: 8, d: 2, p: [0.31, 0.35, 0.34], r: 0, e: 0 }, id = F.ID + "/r9", H = (state, k) => ({ formula: id, id: "H1/" + id, state, par: { trust: { "*": k }, lean: {} } }), go = (h) => { M.win.ihRatings = { honest: () => h }; const r = M.runModel(inp0, base0, teams0, rate0).picks; M.win.ihRatings = undefined; return Object.fromEntries(r.map((p) => [p.marketKey, p])); }, free = (p) => p.winProbability / (1 - (p.pushProbability || 0));
  const a = go(null), b = go(H("TESTING", 0.5)), c = go(H("LIVE", 0.5)), d = go(H("LIVE", 0)); ok("tested: the picks stay as they were", ["ft", "p1", "team_a", "handicap"].every((k) => a[k].winProbability === b[k].winProbability && a[k].pick === b[k].pick));
  ok("live: every pick shows the honest chance, the grade follows, the model's chance is kept", ["ft", "team_a", "handicap"].every((k) => free(c[k]) < free(a[k]) && free(c[k]) > 0.5 && Math.abs(c[k].modelWinProbability - a[k].winProbability) < 1e-12 && c[k].winProbabilityRaw === a[k].winProbabilityRaw && (c[k].pick === "NO PLAY" ? !c[k].confidence : !!c[k].confidence)), JSON.stringify(["ft", "team_a", "handicap"].map((k) => [k, free(a[k]), free(c[k]), a[k].confidence, c[k].confidence])));
  ok("a whole line: the half goal beside it still counts", a.ft.midLine === 6 && free(d.ft) > 0.5 && Math.abs(d.team_a.winProbability - 0.5) < 1e-9 && d.team_a.pick !== "NO PLAY", JSON.stringify([a.ft.midLine, a.ft.line, free(d.ft), d.team_a.winProbability, d.team_a.pick])); }
/* weak tests of the list, part 40 */
/* the side of a pick, and the same game twice */
{ const T = (dist, line) => M.totalPick("ft", "Total Goals", dist, line, line, model), up = T([0.1, 0.2, 0.7], 1.5), dn = T([0.5, 0.2, 0.3], 1.5), fav = { lamH: 4.2, lamA: 1.8 }, hc = (m) => M.handicapPick(Object.assign({}, F.scores(m.lamH + m.lamA, m.lamH - m.lamA, [1 / 3, 1 / 3, 1 / 3])), -1.5, "Home", "Away"), a = hc(fav), z = hc({ lamH: 1.8, lamA: 4.2 });
  ok("the likelier side is the pick: OVER, UNDER, the home side, the away side", /^over/i.test(up.pick) && /over/i.test(up.side) && near(up.winProbability, 0.7, 1e-9) && /^under/i.test(dn.pick) && /under/i.test(dn.side) && near(dn.winProbability, 0.7, 1e-9) && a.side === "TEAM_A" && z.side === "TEAM_B", JSON.stringify([up.pick, up.side, dn.pick, dn.side, a.side, z.side]));
  const sim = (k) => JSON.stringify(M.ihBuildUnifiedFullMarketSimulation({ league: "T", teamAFT: 3.0, teamBFT: 2.6, seedKey: k, teamAName: "A", teamBName: "B" }).samples), s1 = sim("one"), s2 = sim("one"); ok("the same game gives the same simulation every time, another game another one", s1 === s2 && s1.length > 10000 && s1 !== sim("two"), s1.length); }
/* locked repairs */
/* 1023 */ { const say = (key, line, proj) => { const p = M.totalPick(key, "Total Goals", [0.02, 0.03, 0.05, 0.1, 0.2, 0.2, 0.2, 0.1, 0.1], line, proj, model); return [p.pick, p.confidenceGrade, /data error/.test(p.noPlayReason)]; };
  ok(JSON.stringify([say("ft", 55.5, 6), say("ft", 0.5, 7), say("team_a", 9.5, 3), say("p1", 6.5, 2)]) === JSON.stringify([["NO PLAY", "", true], ["NO PLAY", "", true], ["NO PLAY", "", true], ["NO PLAY", "", true]]), "#1023 a total that can not be right is a data error and no play: " + JSON.stringify([say("ft", 55.5, 6), say("ft", 0.5, 7), say("team_a", 9.5, 3), say("p1", 6.5, 2)])); ok(say("ft", 7.5, 5.4)[0] === "Under 7.5" && say("ft", 3.5, 5.4)[0] === "Over 3.5" && say("team_a", 6.5, 3)[0] !== "NO PLAY", "#1023 a line that is only unusual is judged as before"); }
console.log("ice hockey model tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
