/* IH-LM-120-V1 (owner order #111): the play-minimum learner works on each league + market on its own. 120 settled games
   in that league and market, every multiplier from 0.70 to 1.35 in 0.01 steps tried on the first 70%, and the winner
   must beat the current setting on the newest 30%. Synthetic rows only; every network request is aborted.
   Run: node tests/league-market-learner-page.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => !!window.__ihGodTest, null, { timeout: 20000 });

const R = await page.evaluate(() => {
  const T = window.__ihGodTest;
  let seed = 77; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  /* kind "probability", base minimum 53%: a row is played when prob >= 0.5 + 0.03 x multiplier */
  const mkRows = (n, outcome) => Array.from({ length: n }, (_, i) => {
    const prob = 0.515 + rnd() * 0.08;
    return { scope: "nhl|COMP:234|p1", event: "e" + i, t: i, edge: 0, kind: "probability", prob, threshold: 0.53, result: outcome(prob, i), odds: 1.8 };
  });
  const genuine = (p) => p < 0.538 ? "LOSS" : (rnd() < 0.85 ? "WIN" : "LOSS");
  const noise = () => rnd() < 0.5 ? "WIN" : "LOSS";
  const out = { grid: T.MULTIPLIERS.slice(), min: T.MIN_EVENTS, hold: T.MIN_HOLDOUT };
  out.g119 = T.candidateForScope(mkRows(119, genuine), 1);
  out.g120 = T.candidateForScope(mkRows(120, genuine), 1);
  seed = 5; out.big = T.candidateForScope(mkRows(400, genuine), 1);
  seed = 9; out.noise = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => { seed = s * 101; return T.candidateForScope(mkRows(300, noise), 1).status; });
  seed = 5; out.keep = T.candidateForScope(mkRows(400, genuine), out.big.candidate);
  out.util = [T.eventUtility({ kind: "probability", prob: 0.535, threshold: 0.53, result: "WIN", odds: null }, 1), T.eventUtility({ kind: "probability", prob: 0.535, threshold: 0.53, result: "WIN", odds: 1.8 }, 1.2)];
  out.summary = typeof window.ihGodScopeSummary === "function" ? window.ihGodScopeSummary() : null;
  return out;
});
ok("120 games per league + market", R.min === 120 && R.hold === 36, R.min + "/" + R.hold);
ok("66 settings tried, 0.70 to 1.35 in 0.01 steps", R.grid.length === 66 && R.grid[0] === 0.7 && R.grid[65] === 1.35 && R.grid.every((v, i) => !i || Math.abs(v - R.grid[i - 1] - 0.01) < 1e-9), R.grid.length);
ok("119 games: still gathering", R.g119.status === "GATHERING" && R.g119.required === 120, JSON.stringify(R.g119));
ok("120 games: tested (not gathering)", R.g120.status !== "GATHERING" && R.g120.holdoutN === 36, R.g120.status);
ok("120 games: every setting was tried", R.g120.tried === 66 || R.g120.status === "KEEP", R.g120.tried);
ok("a real pattern is found and proven", R.big.status === "PROVEN", JSON.stringify({ s: R.big.status, c: R.big.candidate, ci: R.big.ci }));
ok("the proven setting cuts the losing band below 53.8% (x1.24 to x1.27; ties go nearest to current)", R.big.candidate >= 1.24 - 1e-9 && R.big.candidate <= 1.27 + 1e-9, R.big.candidate);
ok("pure noise is never proven (8 seeds)", R.noise.every((s) => s !== "PROVEN"), R.noise.join(","));
ok("when the current setting is already best it is kept", R.keep.status === "KEEP", R.keep.status);
ok("a row with no price is not scored here (price comes from the row builder)", R.util[0].selected === false, JSON.stringify(R.util[0]));
ok("x1.20 lifts the minimum to 53.6%", R.util[1].selected === false, JSON.stringify(R.util[1]));
ok("learning page summary is exposed", R.summary && R.summary.required === 120 && R.summary.gridSize === 66 && Array.isArray(R.summary.live), JSON.stringify(R.summary));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log("ice hockey league + market learner page tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
