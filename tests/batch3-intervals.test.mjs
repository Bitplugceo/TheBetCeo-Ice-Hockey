/* Batch 3 intervals: 80% interval on every pick, grade/LOCK/rank on qLo,
   alternate lines recomputed per line, evidence POST from page.
   Owner approved all 22, live-immediately. Placeholder coefficients labelled. */
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const F = require("../shared/ih-formula.js");
let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log("FAIL", name); } };
const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

let B3 = null;
try {
  const src = read("parts/08-engine/11-ih-intervals.js");
  const win = { IHFormula: F };
  B3 = new Function("window", "IHFormula", src + "\nreturn window.IHBatch3;")(win, F);
} catch (e) { console.log("load intervals:", e.message); }
ok("IHBatch3 loads", !!B3);
if (B3) {
  ok("z is 80% 1.2816", Math.abs(B3.Z80 - 1.2816) < 1e-9);
  ok("placeholders labelled", B3.PLACEHOLDER === true && /placeholder/i.test(B3.whyLabel({ q: 0.7, qLo: 0.6, qHi: 0.8, nEff: 9 })));
  ok("grade A on qLo>=0.65", B3.gradeOf(0.65) === "A" && B3.gradeOf(0.9) === "A");
  ok("grade B on qLo>=0.58", B3.gradeOf(0.58) === "B" && B3.gradeOf(0.649) === "B");
  ok("grade C below B", B3.gradeOf(0.57) === "C");

  const model = F.scores(5.6, 0.4, [0.31, 0.35, 0.34]);
  model.sigT = 0.55; model.sigD = 0.65; model.nEff = 12; model.intervalSource = "rating-posterior";
  const mk = (key, side, line) => {
    const c = B3.chanceAt(model, key, side, line);
    return { marketKey: key, side, line, winProbability: c.win, pushProbability: c.push,
      confidence: "A", confidenceGrade: "A", pick: "X", displayPick: "X", whyPick: "base." };
  };
  const picks = [mk("ft", "Over", 5.5), mk("team_a", "Over", 2.5), mk("team_b", "Under", 2.5),
    mk("p1", "Over", 1.5), mk("handicap", "TEAM_A", -1.5)];
  B3.apply(picks, model, {});
  for (const p of picks) {
    ok(p.marketKey + " has qLo<q<qHi", p.qLo < p.q && p.q < p.qHi && p.qLo >= 0.01 && p.qHi <= 0.99);
    ok(p.marketKey + " nEff recorded", p.nEff === 12);
    ok(p.marketKey + " grade follows qLo", p.confidence === B3.gradeOf(p.qLo));
    ok(p.marketKey + " why label plain range", /range \d+%–\d+%/.test(p.intervalWhy) && /grade on the low end/.test(p.intervalWhy));
  }
  /* wider sigma -> wider interval; thin evidence widens more */
  const wide = Object.assign({}, model, { sigT: 1.1, sigD: 1.3 });
  const p1 = mk("ft", "Over", 5.5), p2 = mk("ft", "Over", 5.5);
  B3.apply([p1], model, {}); B3.apply([p2], wide, {});
  ok("posterior sigma widens interval", (p2.qHi - p2.qLo) > (p1.qHi - p1.qLo));
  const p3 = mk("ft", "Over", 5.5); B3.apply([p3], model, { thin: true });
  ok("thin league widening", (p3.qHi - p3.qLo) > (p1.qHi - p1.qLo) + 0.05);
  const p4 = mk("ft", "Over", 5.5); B3.apply([p4], model, {});
  B3.widen(p4, 0.05);
  ok("verified widening lowers qLo and regrades", p4.qLo < p1.qLo && p4.confidence === B3.gradeOf(p4.qLo));
  /* fallback effective-n: decay weights, fewer games -> smaller nEff, wider sig */
  const n5 = B3.effectiveN([1, 2, 3, 4, 5], null), n2 = B3.effectiveN([1, 2], null);
  ok("effectiveN decay bounded", n5 > 4 && n5 <= 5 && n2 > 1.9 && n2 < n5);
  const fb = B3.fallbackSigma(5, 5);
  ok("fallback sigma placeholder finite", fb.sigT > 0 && fb.sigD > fb.sigT && fb.placeholder === true);
  ok("fallback thinner is wider", B3.fallbackSigma(2, 2).sigT > fb.sigT);
  /* chance recomputed per alternate line from the grid, not floored */
  const easier = B3.chanceAt(model, "ft", "Over", 4.5), harder = B3.chanceAt(model, "ft", "Over", 6.5);
  ok("alt line chance recomputed", easier.win > harder.win + 0.1);
  const hEasy = B3.chanceAt(model, "handicap", "TEAM_A", 1.5), hHard = B3.chanceAt(model, "handicap", "TEAM_A", -1.5);
  ok("handicap alt chance recomputed", hEasy.win > hHard.win + 0.1 && hHard.push >= 0);
  /* best EV selection among listed lines at own prices, same side */
  const best = B3.bestAlt([
    { line: 5.5, win: 0.55, push: 0, pay: 1.9 },
    { line: 4.5, win: 0.68, push: 0, pay: 1.55 },
    { line: 6.5, win: 0.42, push: 0, pay: 2.6 }], 0);
  ok("bestAlt picks best EV", best && best.line === 4.5 && best.ev > 0);
  ok("bestAlt none when all negative", B3.bestAlt([{ line: 5.5, win: 0.4, push: 0, pay: 1.4 }], 0) === null);
  ok("bestAlt push counted", Math.abs(B3.evOf(0.5, 0.2, 2.0) - (0.5 * 2 - 0.3)) < 1e-9);
  /* evidence record carries interval fields, no price value */
  const rec = B3.evidenceRecord({ eventId: "123", at: 1000, league: "NHL", cat: "USA", home: "A", away: "B",
    hid: "sr:competitor:1", aid: "sr:competitor:2", start: 2000, model: "m1", picks,
    candidates: [{ key: "rated", c: 5.6, d: 0.4, sigR: 0.65, nEff: 12 }] });
  ok("evidence markets carry qLo/qHi/nEff", rec.markets.length === 5 && rec.markets.every((m) => m.qLo != null && m.qHi != null && m.nEff === 12));
  ok("evidence record has no price", !JSON.stringify(rec).includes("paid") && !("price" in rec));
}

/* rating posterior variance no longer discarded */
const core = await import("../tools/ratings-core.mjs");
const file = { games: [] };
for (let i = 0; i < 40; i++) file.games.push([1000 + i, 1700000000 + i * 86400, "h" + (i % 6), "a" + ((i + 1) % 6), 3, 2, 0, 0, 0, "s1", null, null]);
const P = core.prepare(file), K = core.follow(P);
K.until(1800000000);
const rated = K.rate({ t: 1800000000, a: 0, b: 1, neutral: 0, season: 0 });
ok("ratings carry posterior variance vt/vd", rated.vt > 0 && rated.vd > 0);
const job = read("tools/ratings-job.mjs");
ok("ratings row carries vt/vd", /rowOf[\s\S]{0,200}vt/.test(job) && /rateOf[\s\S]{0,200}vt/.test(job));

/* wiring */
ok("ORDER names intervals part", read("parts/ORDER-index.html").includes("parts/08-engine/11-ih-intervals.js"));
ok("buildModel attaches sigma/nEff", /sigT/.test(read("parts/03-leagues-and-teams/08-league-base.js")));
ok("ratings find passes vt/vd", /vt:/.test(read("parts/08-engine/08-ratings.js")));
ok("runModel applies intervals", /IHBatch3/.test(read("parts/08-engine/09-run-model-03.js")));
const gate = read("parts/08-engine/03-last5-apply-gate-02.js");
ok("price pass widens + alt recompute best EV", /IHBatch3\.widen/.test(gate) && /bestAlt|chanceAt/.test(gate));
const sim = read("parts/08-engine/10-build-unified-full-market-simulation.js");
ok("LOCK/rank on qLo", /qLo/.test(sim));
ok("chance+range shown", /qLo/.test(sim) && /range|–/.test(sim));
ok("auto-parlay strength on qLo", /qLo/.test(read("parts/14-auto-parlay/01-load-03.js")));
ok("page posts evidence records", /evidence\/v2\/predictions/.test(read("parts/09-predict/13-run-engine.js")));
ok("no price display added", !/paid|price/i.test(read("parts/08-engine/11-ih-intervals.js").replace(/no price|never|priceGate|own prices/gi, "")));

console.log(`batch3-intervals: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
