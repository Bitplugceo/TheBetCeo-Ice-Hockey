/* Browser regression: the rule on the meetings (3 of 5) stops totals only and is just shown for winner and handicap; the NHL is on trial: nothing of it is
   played, everything of it is judged in the background, and it opens by itself when its own new games have proved it. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); localStorage.setItem("IH_PRED_MODE_V1", "hard"); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort()));
await page.goto("file://" + new URL("../index.html", import.meta.url).pathname); await page.waitForFunction(() => window.IHAutoParlay && window.ihEdgeLab && window.ih710, null, { timeout: 40000 });
/* 1. the meetings */
const H = await page.evaluate(() => {
  ih710CutoffMs = () => Date.now(); ih710H2H = () => [2, 3, 2, 3, 2].map((v, i) => ({ fixtureId: "f" + i, timestamp: 9 - i, value: v })); ih710H2HMargins = () => [-4, -3, -5, -2, -4]; getLeagueMarketEligibility = () => ({ playable: true, reason: "" });
  const run = (p, mode) => { ihSetStrictQualificationMode(document.getElementById("ihDisableStrictQualification"), mode, true); const o = Object.assign({ league: "ih_77" }, p), hit = ih710ApplyGate(o, {}); return [hit, o.pick, o.sevenTen.status, o.sevenTen.hardVetoWouldApply === true]; };
  const ft = { marketKey: "ft", pick: "OVER 5.5", line: 5.5 }, hc = { marketKey: "handicap", pick: "TEAM A -1.5", side: "TEAM_A", line: -1.5 }, wi = { marketKey: "winner", pick: "TEAM A", side: "TEAM_A" };
  return { ftHard: run(ft, "hard"), ftNormal: run(ft, "normal"), hcHard: run(hc, "hard"), hcStrong: run(hc, "strong"), winner: run(wi, "hard"), hides: [ihH2HHides({ marketKey: "ft", h2hStatus: "FAIL" }), ihH2HHides({ marketKey: "handicap", h2hStatus: "FAIL" }), ihH2HHides({ marketKey: "ft", h2hStatus: "PASS" })] };
});
ok("a total that the meetings speak against is no play in Hard, and only marked in Normal", H.ftHard[0] === true && H.ftHard[1] === "NO PLAY" && H.ftNormal[0] === false && H.ftNormal[1] === "OVER 5.5" && H.ftNormal[3], H);
ok("handicap and winner are never stopped by the meetings, but the check is shown", [H.hcHard, H.hcStrong, H.winner].every((x) => x[0] === false && /^TEAM A/.test(x[1]) && x[2] === "FAIL" && !x[3]), H);
ok("Auto Parlay hides only totals for it", JSON.stringify(H.hides) === "[true,false,false]", H.hides);
/* 2. the trial */
const T = await page.evaluate(() => {
  const P = ihEdgeLab._pure, from = P.TRIAL.ih_234.from, rows = (n, share, more) => Array.from({ length: n }, (_, i) => Object.assign({ league: "ih_234", game: "g" + Math.floor(i / 2), market: i % 2 ? "ft" : "team_a", result: (i * 37) % 100 < 100 * share ? "WIN" : "LOSS", settled: from + 1000 + i, t: from + i }, more)), of = (r) => { const x = P.trialOf("ih_234", r); return [x.open, x.games, x.n]; };
  const p = { marketKey: "ft", pick: "OVER 5.5", displayPick: "OVER 5.5", line: 5.5, winProbability: 0.58 }, q = Object.assign({}, p), a = ihApplyAutoPauseGate(p, "ih_234"), b = ihApplyAutoPauseGate(q, "ih_77");
  ihEdgeLab.open("pause"); ihEdgeLab.refresh(); const text = document.getElementById("elBody").textContent; ihEdgeLab.close();
  return { few: of(rows(500, 0.6)), good: of(rows(700, 0.58)), level: of(rows(700, 0.53)), before: of(rows(700, 0.6, { settled: from - 1 })), none: P.trialOf("ih_77", []), p: [a, p.pick, p.autoPaused, p.ihALOriginalPick, p.noPlayReason], q: [b, q.pick], text };
});
ok("fewer than 300 games never open it, a clear lead after 300 does, a small one does not", T.few[0] === false && T.few[1] === 250 && T.good[0] === true && T.level[0] === false, T);
ok("games before the trial began do not count, other leagues have none", T.before[1] === 0 && T.before[0] === false && T.none === null, T);
ok("an NHL pick is no play with a plain reason and stays known to the learner; another league plays", T.p[0] === true && T.p[1] === "NO PLAY" && T.p[2] === true && T.p[3] === "OVER 5.5" && /NHL is on trial.*0 of 300 new games/.test(T.p[4]) && T.q[0] === false && T.q[1] === "OVER 5.5", [T.p, T.q]);
ok("the page tells it", /NHL \(whole league\)/.test(T.text) && /0\/300 games/.test(T.text), T.text.slice(0, 700));
const R = await page.evaluate(() => { const x = window.ihEdgeLab; localStorage.setItem("IH_EDGELAB_RELEASE_SCOPES_V1", JSON.stringify({ rev: 1, scopes: { "lg|ih_234|": Date.now() + 1000 } })); x.setScopeCache(new Map()); const p = { marketKey: "ft", pick: "OVER 5.5", line: 5.5 }; return [x.pauseFor("ih_234", "ft").paused, ihApplyAutoPauseGate(p, "ih_234")]; });
ok("the owner may end the trial by hand", R[0] === false && R[1] === false, R);
ok("no page errors", errors.length === 0, errors.slice(0, 3)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " ih trial page: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
