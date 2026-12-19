/* GFX-11: the page's model, the same-market H2H gate and the unified simulation, tested straight from index.html.
   The blocks are cut out of the page by their own markers (no browser, no network) and run on synthetic inputs only. */
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const L = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").split("\n");
let pass = 0, fail = 0;
const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const near = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol;

const findLine = (re, from = 0) => { for (let i = from; i < L.length; i++) if (re.test(L[i])) return i; throw new Error("marker not found: " + re); };
/* a top-level function: from "function NAME(" to the first line that is exactly "}" */
const topFn = (name) => {
  const s = findLine(new RegExp("^(?:async )?function " + name + "\\("));
  let e = s; while (L[e] !== "}") { e++; if (e >= L.length) throw new Error("no end for " + name); }
  return L.slice(s, e + 1).join("\n");
};

/* ---- the model IIFE body: from its "use strict" up to the window.iceHockeyModel export ---- */
const exportAt = findLine(/window\.iceHockeyModel = \{ id: MODEL_ID/);
let strictAt = exportAt; while (strictAt > 0 && L[strictAt] !== '  "use strict";') strictAt--;
if (strictAt <= 0) throw new Error("model block start not found");
const modelBody = L.slice(strictAt, exportAt).join("\n");
const modelStub = `
var window = { isIceHockeyLeague: () => true }; var document = { getElementById: () => null };
function parseGames() { return null } function parseMarketLine(v) { return Number(v) }
${topFn("ihStrictFinite")}
${topFn("forcePickNoPlayWithNote")}
var ihApplyBufferLine = undefined, IH_BUFFER_MIN_PRICE = 1.5, ihBufferLadderFor = function () { return null; };
`;
const M = new Function(modelStub + modelBody + `
return { pmf, handicapPick, totalPick, ihBuildUnifiedFullMarketSimulation, ihApplyUnifiedSimulationToPick, win: window };`)();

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
  const near53 = [0, 0.47, 0.53]; /* Over 1.5 at 53.0% */
  const base = M.totalPick("ft", "Total Goals", near53, 1.5, 1.6, model);
  ok("default minimum plays a 53.0% total", !!base.confidence && base.effectiveThreshold === 0.53, base.pick + " " + base.effectiveThreshold);
  M.win.ihALActiveMultiplier = () => 1.2;
  const tight = M.totalPick("ft", "Total Goals", near53, 1.5, 1.6, model);
  ok("multiplier 1.2 raises the minimum to 53.6% and blocks it", !tight.confidence && Math.abs(tight.effectiveThreshold - 0.536) < 1e-9 && tight.thresholdKind === "probability", tight.pick + " " + tight.effectiveThreshold);
  const strong = M.totalPick("ft", "Total Goals", dist, 1.5, 1.2, model);
  ok("grade A is unchanged by the multiplier", strong.confidence === "A", strong.confidence);
  delete M.win.ihALActiveMultiplier;
}

/* ---- unified simulation: cover within 0.03 of the analytic number, analytic winProbability left alone ---- */
const sim = M.ihBuildUnifiedFullMarketSimulation({ teamAFT: 3.1, teamBFT: 2.7, size: 0, share: [1 / 3, 1 / 3, 1 / 3], seedKey: "model-test", teamAName: "Home", teamBName: "Away" });
for (const line of [-1.5, 1.5]) {
  const p = M.handicapPick(model, line, "Home", "Away");
  if (!p || !p.side) { ok("handicap pick at " + line, false, "no pick"); continue; }
  const analytic = p.winProbability;
  M.ihApplyUnifiedSimulationToPick(p, sim);
  ok("sim leaves analytic winProbability (" + line + ")", p.winProbability === analytic);
  ok("sim cover within 0.03 of analytic (" + line + ")", near(p.simWinProbability, analytic, 0.03), "sim " + p.simWinProbability + " vs " + analytic);
}

/* ---- the H2H gate: a handicap pick survives in Normal mode, and is judged on its team in Hard mode ---- */
const gateSrc = (mode, margins) => `
var window = {}; var document = { getElementById: () => null }; var localStorage = { getItem: () => null, setItem() {} };
var AppState = { context: { data: {} } };
${L[findLine(/^var IH_710 = \{/)]}
function ihPredMode() { return ${JSON.stringify(mode)}; }
function ihStrictQualificationDisabled() { return ihPredMode() === "normal"; }
function ihStrongModeEnabled() { return ihPredMode() === "strong"; }
function getFixtureSideRole(s) { return s === "A" ? "home" : "away"; }
function ih710MarginSeries() { return []; }
function ih710H2HMargins() { return ${JSON.stringify(margins)}; }
function ih710CutoffMs() { return Date.now(); }
${topFn("ihStrictFinite")}
${topFn("forcePickNoPlayWithNote")}
${topFn("ih710MarkStrictQualificationSkipped")}
${topFn("ih710AttachSkippedVerdict")}
${topFn("ih710H2HRequiredHits")}
${topFn("ih710Value")}
${topFn("ih710Valid")}
${topFn("ih710Count")}
${topFn("ih710H2HQualification")}
${topFn("ih710MarginQualification")}
${topFn("ih710EvaluateMargin")}
${topFn("ih710Evaluate")}
${topFn("ih710ApplyGate")}
return { ih710ApplyGate, ih710EvaluateMargin };`;
for (const mode of ["normal", "hard"]) {
  const G = new Function(gateSrc(mode, [1, 2, -1, 3, 2]))();
  const p = M.handicapPick(model, -1.5, "Home", "Away");
  const ev = G.ih710EvaluateMargin(p, "handicap");
  ok(mode + ": margin gate maps the pick to a team", !!(ev && ev.info && ev.info.pickTeam), JSON.stringify(ev && ev.fails));
  G.ih710ApplyGate(p, {});
  if (mode === "normal") ok("normal: handicap pick survives the gate", p.pick !== "NO PLAY" && !!p.confidence, p.pick + " | " + (p.noPlayReason || ""));
}

console.log("ice hockey model tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
