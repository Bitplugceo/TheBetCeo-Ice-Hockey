/* Batch 4 core+learner honesty. Owner approved all 22, live-immediately:
   proof bar governs demotion, not first serving. Placeholders labelled. */
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const F = require("../shared/ih-formula.js");
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) pass++; else { fail++; console.log("FAIL", n); } };
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
let B4 = null;
try {
  const src = read("parts/08-engine/12-ih-core.js");
  const win = { IHFormula: F };
  B4 = new Function("window", "IHFormula", src + "\nreturn window.IHBatch4;")(win, F);
} catch (e) { console.log("load core:", e.message); }
ok("IHBatch4 loads", !!B4);
if (B4) {
  ok("placeholders labelled", B4.PLACEHOLDER === true);
  /* ratings blend: continuous, no 4-day cliff */
  const wFresh = B4.ratedWeight({ n: 40, ageDays: 1, fallbackNEff: 5 });
  const w4 = B4.ratedWeight({ n: 40, ageDays: 4, fallbackNEff: 5 });
  const w5 = B4.ratedWeight({ n: 40, ageDays: 5, fallbackNEff: 5 });
  const wOld = B4.ratedWeight({ n: 40, ageDays: 30, fallbackNEff: 5 });
  ok("blend weight in (0,1)", wFresh > 0.5 && wFresh < 1);
  ok("no cliff at 4 days", Math.abs(w4 - w5) < 0.05 && w5 > 0);
  ok("age decays weight", wOld < w5 && wOld > 0);
  ok("more rated games, more weight", B4.ratedWeight({ n: 80, ageDays: 1, fallbackNEff: 5 }) > B4.ratedWeight({ n: 6, ageDays: 1, fallbackNEff: 5 }));
  ok("age widens variance", B4.agedSigma(0.3, 10) > B4.agedSigma(0.3, 1) && B4.agedSigma(0.3, 0) >= 0.3);
  const rated = F.rated({ t: 6.0, d: 0.8, p: [0.31, 0.35, 0.34], r: 0, e: 0 });
  const fb = F.fromLast({ aFTScored: [3, 2, 4, 3, 2], aFTAllowed: [2, 3, 2, 2, 3], bFTScored: [2, 2, 3, 2, 2], bFTAllowed: [3, 3, 2, 4, 3], aFTH2H: [], bFTH2H: [] }, null, {});
  const bl = B4.blend(rated, fb, { n: 40, ageDays: 6, vt: 0.09, vd: 0.16, fallbackNEff: 5 });
  ok("blend t/d between sources", bl.t > Math.min(rated.t, fb.lamH + fb.lamA) - 0.01 && bl.t < Math.max(rated.t, fb.lamH + fb.lamA) + 0.01);
  ok("blend sigma/nEff/w recorded", bl.sigT > 0 && bl.sigD > 0 && bl.nEff > 5 && bl.wRated > 0 && bl.wRated < 1);
  ok("blend disagreement widens sigma", B4.blend(rated, fb, { n: 40, ageDays: 1, vt: 0.09, vd: 0.16, fallbackNEff: 5 }).sigT >= Math.sqrt(0.09) * 0.9);
  /* unknown-team bridge */
  const br = B4.bridge({ leagueT: 5.6, levelSteps: 1 });
  ok("bridge level offset placeholder", br.placeholder === true && br.d < 0 && br.sigD > 0.5);
  ok("bridge zero steps no offset", Math.abs(B4.bridge({ leagueT: 5.6, levelSteps: 0 }).d) < 1e-9);
  /* coherent grid: overdispersion + empty-net, all markets one grid */
  const g0 = B4.grid(5.6, 0.4, [0.31, 0.35, 0.34], {});
  const gWide = B4.grid(5.6, 0.4, [0.31, 0.35, 0.34], { size: 8 });
  const varOf = (dist) => { const m = dist.reduce((s, p, k) => s + p * k, 0); return dist.reduce((s, p, k) => s + p * (k - m) * (k - m), 0); };
  ok("grid sums to 1", Math.abs(g0.totalDist.reduce((a, b) => a + b, 0) - 1) < 1e-9 && Math.abs(g0.reg.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  ok("overdispersion widens total", varOf(gWide.totalDist) > varOf(g0.totalDist) + 0.2);
  ok("grid coherent lam sum", Math.abs((g0.lamH + g0.lamA) - g0.totalDist.reduce((s, p, k) => s + p * k, 0)) < 0.02);
  const gEN = B4.grid(5.6, 0.4, [0.31, 0.35, 0.34], { emptyNet: 1 });
  const m0 = F.margins(g0), mEN = F.margins(gEN), M = (m0.length - 1) / 2;
  ok("empty-net lifts 2+ margins", (mEN[M + 2] + mEN[M - 2]) > (m0[M + 2] + m0[M - 2]));
  ok("handicap from same grid", Math.abs(F.handicap(g0, -1.5).a + F.handicap(g0, -1.5).b + F.handicap(g0, -1.5).push - 1) < 1e-9);
  /* corrections once on (total,margin) */
  const corr = B4.corrections({ ft: 0.3, team_a: 0.2, team_b: -0.1, p1: 0.05 });
  ok("corrections dt/dd once", corr.dt > 0 && corr.dd > 0 && Math.abs(corr.dd - 0.3) < 0.15);
  const gc = B4.applyCorrections(g0, { ft: 0.3, team_a: 0.2, team_b: -0.1 });
  ok("corrected grid coherent", Math.abs((gc.lamH + gc.lamA) - gc.totalDist.reduce((s, p, k) => s + p * k, 0)) < 0.02 && gc.lamH > g0.lamH);
  ok("correction capped", Math.abs(B4.corrections({ ft: 5, team_a: 5, team_b: -5 }).dt) <= 0.6);
  /* 55% judging only */
  ok("judge55 scoring", Math.abs(B4.judge55([{ r: "WIN" }, { r: "LOSS" }, { r: "PUSH" }]).score - (0.818 - 1)) < 1e-9);
  ok("no hard 55 floor", B4.playMin(1) <= 0.5 && B4.playMin(0.7) <= 0.5);
  /* learner honesty registry */
  const reg = B4.liveRegistry({ al: 2, god: 1, adv: 1, honest: true, omega: true, edgeLabPaused: 3, brain: "TESTING" });
  ok("LIVE count incl Omega/EdgeLab/brain", reg.count === 2 + 1 + 1 + 1 + 1 + 3 && reg.parts.some((p) => /Omega/.test(p[0])) && reg.parts.some((p) => /EdgeLab/.test(p[0])) && reg.parts.some((p) => /Brain/.test(p[0])));
  ok("brain not counted when not serving", B4.liveRegistry({ brain: "TESTING" }).count === 0);
  ok("kill switch stops all", B4.killed({ ownerOff: true }) === true && B4.killed({ mode: "OFF" }) === true && B4.killed({ mode: "GUARD" }) === false);
  ok("LEARN applies nothing", B4.applies({ mode: "LEARN" }) === false && B4.applies({ mode: "GUARD" }) === true && B4.applies({ ownerOff: true, mode: "GUARD" }) === false);
  /* proof bar governs demotion, not first serving */
  ok("serves immediately without proof", B4.serving({ n: 0 }).serves === true);
  const harm = Array.from({ length: 150 }, (_, i) => ({ pNew: 0.7, pOld: 0.55, w: i % 2 }));
  ok("auto-demote on proven harm", B4.demoteJudge(harm).demote === true);
  const good = Array.from({ length: 150 }, (_, i) => ({ pNew: 0.55, pOld: 0.7, w: i % 2 }));
  ok("no demote when better", B4.demoteJudge(good).demote === false);
  ok("no demote on thin evidence", B4.demoteJudge(harm.slice(0, 20)).demote === false);
}
/* wiring */
ok("ORDER names core part", read("parts/ORDER-index.html").includes("parts/08-engine/12-ih-core.js"));
ok("buildModel blends", /IHBatch4/.test(read("parts/03-leagues-and-teams/08-league-base.js")));
ok("ratings find no 4-day cliff", !/OLD_MS/.test(read("parts/08-engine/08-ratings.js").split("function find")[1].split("function rows")[0]));
ok("runModel corrections once", /applyCorrections|IHBatch4\.corrections/.test(read("parts/08-engine/09-run-model-03.js")));
ok("glance LIVE count via registry", /liveRegistry/.test(read("parts/12-learner/41-glance-ui.js")));
ok("Omega calibrate kill/LEARN gate", /IH_LEARNER_OWNER_OFF|IHBatch4/.test(read("parts/12-learner/25-omega-6-catch-up-settle.js")));
ok("AL applies gate LEARN", /LEARN/.test(read("parts/12-learner/18-learner-14-iho-readiness-html-02.js").split("ihALProjectionCorrection")[1].slice(0, 400)));
ok("no forced GUARD on start", !/ihALSetMode\(_ownerOff \? "OFF" : "GUARD"\)/.test(read("parts/12-learner/35-learner-start.js")));
ok("adapter no false canary share", !/20%|0\.2[^0-9]/.test(read("parts/13-background-brain/02-evidence-promotions-adapter.js")) && /100%|full/i.test(read("parts/13-background-brain/02-evidence-promotions-adapter.js")));
ok("honest floor not 52.5", !/HONEST_FROM/.test(read("parts/08-engine/09-run-model-03.js").split("function honestPick")[1].split("function runModel")[0].replace(/honestFrom/g, "")));
{ /* on the page the formula loads after this part: a game is counted all the same (31 Dec 2026: every prediction stopped with "reading 'MAX_GOALS'") */
  const win = {}; let g = null; try { const late = new Function("window", read("parts/08-engine/12-ih-core.js") + "\nreturn window.IHBatch4;")(win); win.IHFormula = F; g = late.grid(5.6, 0.3, [0.31, 0.35, 0.34]); } catch (_e) { /* told below */ }
  ok("the core counts a game when the formula was loaded after it", g && g.pHomeWin > g.pAwayWin && Math.abs(g.pHomeWin + g.pAwayWin - 1) < 1e-9); }
console.log(`batch4-core: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
