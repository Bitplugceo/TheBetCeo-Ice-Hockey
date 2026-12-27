/* LOCKED NOTE #1182 (LOCKED #1182): issue 260. Fixed for good, see LOCKED-NOTES.md. */
/* Browser regression: in Hard the meetings and the last ten games must both back a pick, in every market, and in Normal both are only shown; the NHL is on trial: nothing of it is
   played, everything of it is judged in the background, and it opens by itself when its own new games have proved it. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort()));
await page.goto("file://" + new URL("../index.html", import.meta.url).pathname); await page.waitForFunction(() => window.IHAutoParlay && window.ihEdgeLab && window.ih710, null, { timeout: 40000 });
/* 1. the rule: in Hard, in every market, a pick stays only when the meetings and the last ten games back it; without two meetings the form decides alone; in Normal both are only shown */
const H = await page.evaluate(() => {
  const now = Date.now(), day = 864e5; let met = [], mar = []; ih710CutoffMs = () => now; window.ih710.h2h = ih710H2H = () => met.map((v, i) => ({ fixtureId: "f" + i, timestamp: 9 - i, value: v })); ih710H2HMargins = () => mar; getLeagueMarketEligibility = () => ({ playable: true, reason: "" });
  /* n games [own goals, the other's], then the rest */
  const games = (l) => ({ overall: { gameRows10: l.map((x, i) => ({ eventId: "g" + i, date: new Date(now - (i + 1) * day).toISOString(), myFT: x[0], oppFT: x[1], finalMyFT: x[0], finalOppFT: x[1], periods: { mine: [x[0], 0, 0], opp: [0, 0, 0] } })) } }), n = (k, a, b) => Array.from({ length: 10 }, (_, i) => (i < k ? a : b));
  const run = (p, A, B, m) => { AppState.context.data = { A: games(A), B: games(B) }; met = mar = m; const o = Object.assign({ league: "ih_77" }, p), hit = ih710ApplyGate(o, {}); run.last = o.sevenTen; return [hit, o.pick, o.sevenTen.code || "", window.ih710.check(p.marketKey, p.line, p.side)]; };
  const over = [4, 3], under = [2, 1], ft = { marketKey: "ft", pick: "OVER 5.5", side: "OVER", line: 5.5 }, ta = { marketKey: "team_a", pick: "UNDER 2.5", side: "UNDER", line: 2.5 }, p1 = { marketKey: "q1", pick: "OVER 1.5", side: "OVER", line: 1.5 }, hc = { marketKey: "handicap", pick: "TEAM A -1.5", side: "TEAM_A", line: -1.5 }, hb = { marketKey: "handicap", pick: "TEAM B +1.5", side: "TEAM_B", line: -1.5 }, wi = { marketKey: "winner", pick: "TEAM A", side: "TEAM_A" }, M = [7, 8, 6, 2, 3], W = [4, 1], X = [1, 4];
  const out = { both: run(ft, n(6, over, under), n(7, over, under), M), noForm: run(ft, n(9, over, under), n(5, over, under), M), few: run(ft, n(4, over, under).slice(0, 4), n(9, over, under), M), noMet: run(ft, n(9, over, under), n(9, over, under), [7, 7, 2, 2, 2]), ten: run(ft, n(9, over, under), n(9, over, under), n(5, 7, 2)), six: run(ft, n(9, over, under), n(9, over, under), n(6, 7, 2)), once: run(ft, n(9, over, under), n(9, over, under), [7]), never: run(ft, n(6, over, under), n(6, over, under), []), neverNo: run(ft, n(5, over, under), n(6, over, under), []),
    team: run(ta, n(6, [2, 5], [4, 0]), n(0, [5, 2], [0, 4]), [1, 2]), teamNo: run(ta, n(5, [2, 5], [4, 0]), n(10, [5, 2], [0, 4]), [1, 2]), per: run(p1, n(6, [2, 0], [1, 0]), n(6, [3, 0], [0, 0]), [2, 2]),
    hcp: run(hc, n(6, W, X), n(6, X, W), [2, 3]), hcpForm: run(hc, n(6, W, X), n(5, X, W), [2, 3]), hcpMet: run(hc, n(6, W, X), n(6, X, W), [1, 3]), plus: run(hb, n(6, X, W), n(6, W, X), [1, 1]), win: run(wi, n(6, W, X), n(6, X, W), [1, 1]), winNo: run(wi, n(5, W, X), n(6, X, W), [1, 1]) };
  out.hides = ["ft", "handicap", "winner"].map((k) => ihH2HHides({ marketKey: k, h2hStatus: "FAIL" })); out.need = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(ih710H2HRequiredHits).join(); out.gone = ["ihPredMode", "ihSetStrictQualificationMode", "appSettings"].filter((k) => k in window);
  const b = document.getElementById("engineMode"), AP = window.IHAutoParlay._state(), later = new Date(now + day).toISOString(), g = () => ({ key: "x", league: "ih_77", value: "1", dayKey: "29990101", eventDate: later, status: "play", best: { pick: "x" }, alts: [], projections: [] }); out.start = [b.textContent, engineRule.tag()];
  AP.games.x = g(); b.click(); out.normal = [b.textContent, engineRule.tag(), AP.games.x.status, ...run(ft, n(5, over, under), n(5, over, under), [7, 2, 2, 2, 2]), ihH2HHides({ marketKey: "ft", h2hStatus: "FAIL" })]; out.mark = [run.last.status, run.last.ok, run.last.hardVetoWouldApply, run.last.rule];
  AP.games.x = g(); b.click(); out.back = [b.textContent, engineRule.tag(), AP.games.x.status]; delete AP.games.x; out.stored = Object.keys(localStorage).filter((k) => /MODE/i.test(k)); return out;
});
const stays = (x) => !x[0] && x[1] !== "NO PLAY" && x[3] === "", stops = (x, code, why) => x[0] && x[1] === "NO PLAY" && x[2] === code && x[3] === why;
ok("the meetings and both teams' form agree: the pick stays", stays(H.both), H.both);
ok("only the meetings agree, or a team has too few games: no play", stops(H.noForm, "FORM_FAIL", "form") && stops(H.few, "FORM_FAIL", "form"), [H.noForm, H.few]);
ok("the meetings are against it: no play", stops(H.noMet, "H2H_SUPPORT_FAIL", "meetings"), H.noMet);
ok("never met, or only once: the form decides alone", stays(H.once) && stays(H.never) && stops(H.neverNo, "FORM_FAIL", "form"), [H.once, H.never, H.neverNo]);
ok("up to ten meetings: 5 of 10 are not enough, 6 of 10 are", stops(H.ten, "H2H_SUPPORT_FAIL", "meetings") && stays(H.six) && H.need === "2,2,3,3,4,5,5,6,6", [H.ten, H.six, H.need]);
ok("a team total asks that team only, a period asks both", stays(H.team) && stops(H.teamNo, "FORM_FAIL", "form") && stays(H.per), [H.team, H.teamNo, H.per]);
ok("handicap and winner follow the same rule, on the right side", stays(H.hcp) && stops(H.hcpForm, "FORM_FAIL", "form") && stops(H.hcpMet, "H2H_SUPPORT_FAIL", "meetings") && stays(H.plus) && stays(H.win) && stops(H.winNo, "FORM_FAIL", "form"), [H.hcp, H.hcpForm, H.hcpMet, H.plus, H.win, H.winNo]);
ok("Auto Parlay leaves out what failed, in every market; the old modes are gone", H.hides.every(Boolean) && !H.gone.length, [H.hides, H.gone]);
ok("the page starts in Hard; Normal stops nothing and only marks it", H.start[0] === "Hard" && H.start[1] === "meetings-form-1" && H.normal[0] === "Normal" && H.normal[1] === "meetings-form-1-n" && H.normal[3] === false && H.normal[4] === "OVER 5.5" && H.normal[7] === false, [H.start, H.normal]);
ok("#260 Normal lets the pick stand and marks on it that Hard would have stopped it, and why", H.normal[6] === "meetings" && H.mark.join() === "FAIL,true,true,MEETINGS_AND_FORM", [H.normal, H.mark]); ok("a game filled in one mode is filled again in the other, and the choice is not stored", H.normal[2] === "pending" && H.back.join() === "Hard,meetings-form-1,pending" && !H.stored.length, [H.normal, H.back, H.stored]);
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
