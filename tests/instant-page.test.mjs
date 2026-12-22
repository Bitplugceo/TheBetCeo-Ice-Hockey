/* Browser regression: nothing on the page waits for anything it does not need. Lines show while the stats are still
   loading, Run pressed early starts by itself once, a saved prediction (NO PLAY included) fills Auto Parlay without a new
   prediction and is dropped as soon as something it was made from changes, legs carry their booking ids, and no price is
   read or shown anywhere. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const KO = Math.floor((Date.now() + 2 * 36e5) / 1000), DAY = 86400, SR = "70000001";
const out = (id, desc) => ({ id, desc, isActive: 1 });
const tot = (id, l, main) => ({ id: String(id), specifier: "total=" + l, status: 0, cbMain: main, cbKey: "k" + id, desc: "Total", outcomes: [out("12", "Over " + l), out("13", "Under " + l)] });
const hcp = (x, main) => ({ id: "223", specifier: "hcp=" + x, status: 0, cbMain: main, cbKey: "hcp", desc: "Handicap", outcomes: [out("1", "Home (" + x + ")"), out("2", "Away (" + -x + ")")] });
const event = { eventId: "sr:match:37700001", provider: "cloudbet", sbEventId: SR, homeTeamName: "Test Bears", awayTeamName: "Mock Wolves", estimateStartTime: KO * 1000, status: 0, matchStatus: "Not start",
  markets: [tot(225, 4.5, false), tot(225, 5.5, true), tot(225, 6.5, false), tot(227, 2.5, false), tot(227, 3.5, true), tot(228, 2.5, true), hcp(-1.5, true)] };
const team = (id, name) => ({ _id: id, uid: id, name, mediumname: name, abbr: name.slice(0, 3).toUpperCase() });
const T = { 11: "Test Bears", 12: "Mock Wolves", 13: "Paper Kings", 14: "Sample Stars" };
const match = (id, uts, h, a, g) => ({ _id: id, _dt: { uts }, time: { uts }, _seasonid: 900, _utid: 77, teams: { home: team(h, T[h]), away: team(a, T[a]) }, matchstatus: g ? "result" : "", status: g ? { _id: 100, name: "Ended" } : { _id: 0, name: "Not started" },
  result: g ? { home: g[0], away: g[1], period: "nt", winner: g[0] > g[1] ? "home" : g[0] < g[1] ? "away" : null } : {}, periods: g ? { p1: { home: Math.floor(g[0] / 3), away: 1 }, p2: { home: 1, away: 0 }, p3: { home: g[0] - 1 - Math.floor(g[0] / 3), away: g[1] - 1 }, ft: { home: g[0], away: g[1] } } : {} });
const past = (id, opp, gf, ga) => Array.from({ length: 12 }, (_, i) => { const t = KO - (i + 1) * 3 * DAY, f = gf + (i % 3) - 1, b = ga + (i % 2); return i % 2 ? match(1e6 * id + i, t, opp, id, [b, f]) : match(1e6 * id + i, t, id, opp, [f, b]); });
const doc = (data) => ({ queryUrl: "", doc: [{ event: "x", _dob: 1, _maxage: 60, data }] });
let calls = [], slow = 0, savedRows = {};
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); localStorage.setItem("IH_PRED_MODE_V1", "normal"); } catch (_e) {} });
const json = (r, b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
const fixtureDay = new Date(KO * 1000).toISOString().slice(0, 10);
await page.route("**/*", async (r) => {
  const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
  const U = new URL(u), p = U.pathname; calls.push(p + U.search);
  if (/sportradar\.com$/.test(U.hostname)) {
    const q = p.split("/gismo/")[1] || "";
    if (/^sport_matches\//.test(q)) return json(r, doc({ sport: { _id: 4, realcategories: [{ name: "Test", tournaments: [{ name: "Test League", _utid: 77, seasonid: 900, matches: q.includes(fixtureDay) ? [match(Number(SR), KO, 11, 12)] : [] }] }] } }));
    if (/^stats_team_lastx\/11\//.test(q)) { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, doc({ matches: past(11, 13, 4, 2) })); }
    if (/^stats_team_lastx\/12\//.test(q)) { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, doc({ matches: past(12, 14, 2, 3) })); }
    if (/^stats_team_versus\//.test(q)) return json(r, doc({ matches: [] }));
    if (/^stats_season_fixtures2\//.test(q)) return json(r, doc({ matches: past(11, 13, 4, 2).concat(past(12, 14, 2, 3)) }));
    return json(r, doc({}), 404);
  }
  if (p.includes("/lock/v1/")) return json(r, { ok: true, locked: false });
  if (p.endsWith("/sporty/list")) return json(r, { ok: true, bizCode: 10000, totalNum: 1, endOfData: true, builtAt: Date.now(), data: { totalNum: 1, tournaments: [{ id: "77", name: "Test League", categoryName: "Test", events: [event] }] } });
  if (p.endsWith("/ih/fast") && U.searchParams.get("picks")) return json(r, { ok: true, rows: savedRows });
  if (p.endsWith("/ih/fast")) return json(r, { ok: true, rows: {} });
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.IHAutoParlay && window.ihRequestRun && window.ihDayInfo, { timeout: 40000 }); await page.waitForTimeout(1500);

/* 1. lines at once, stats still loading, Run queued */
slow = 2500; calls = [];
const A = await page.evaluate(async ({ SR }) => {
  const wait = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };
  window.__runs = 0; const real = runEngine; runEngine = function () { window.__runs++; window.__hist = !!document.getElementById("aFTScored").value; return real.apply(this, arguments); }; window.runEngine = runEngine;
  const off = new Date(Date.now() + 2 * 36e5).getDate() === new Date().getDate() ? 0 : 1;
  await loadFixtures(off);
  const fs = document.getElementById("fixtureSelect"); const listed = Array.from(fs.options).some((o) => o.value === SR);
  const t0 = performance.now(); fs.value = SR; onFixtureSelect();
  await wait(() => document.getElementById("ftMarket").value, 6000);
  const v = (id) => document.getElementById(id).value, lineMs = performance.now() - t0, stats = v("aFTScored");
  const p = [ihRequestRun(), ihRequestRun(), ihRequestRun()], early = window.__runs; await Promise.all(p);
  return { off, listed, formula: IHFormula.ID, lines: ["ftMarket", "teamAMarket", "teamBMarket", "handicapMarket"].map(v), lineMs, stats, early, runs: window.__runs, hist: window.__hist, text: document.getElementById("results").textContent, picks: window.__lastRunFinalPicks && ihFastRepredict.savedPicks(window.__lastRunFinalPicks) };
}, { SR });
ok("the match is listed", A.listed, A);
ok("the main lines are on screen while the stats still load", JSON.stringify(A.lines) === '["5.5","3.5","2.5","-1.5"]' && A.stats === "" && A.lineMs < 1500, A);
ok("Run pressed early is remembered, not refused, and runs once with the stats in", A.early === 0 && A.runs === 1 && A.hist === true, A);
ok("the result is on screen", /Full|Total/.test(A.text) && !/Predicting as soon/.test(A.text), A.text);
ok("no price in the output", !/price|odds|\bROI\b/i.test(A.text), A.text);
ok("a listed game is read by itself at most once, beside the lines, for boxes the list left empty", new Set(calls.filter((c) => /\/sporty\/event/.test(c)).map((c) => c.split("&")[0])).size <= 1, calls);
ok("special-teams stats are downloaded once", calls.filter((c) => /\/ih\/adv/.test(c)).length <= 1, calls);
ok("a real prediction has its win chance and grade", A.picks && A.picks.length >= 4 && A.picks.some((x) => x.play && x.prob >= 0.55 && /^[ABC]$/.test(x.g)), A.picks);
ok("every play is at least 55% and graded by it", (A.picks || []).filter((x) => x.play).every((x) => { const w = x.prob / (1 - (x.pu || 0)); return w >= 0.55 - 1e-9 && x.g === (w >= 0.65 ? "A" : w >= 0.58 ? "B" : "C"); }), A.picks);

/* 2. Auto Parlay fills from the saved prediction, NO PLAY included */
slow = 0; const base = { at: Date.now(), start: KO * 1000, league: "ih_77", A: T[11], B: T[12], mode: "normal", f: A.formula, picks: A.picks };
const use = (row, prep) => page.evaluate(({ row, prep, SR, KO }) => {
  const AP = window.IHAutoParlay; AP.saved.rows = { [SR]: row }; AP.saved.at = Date.now(); if (prep) (0, eval)(prep);
  const g = { key: "ih_77|" + SR, league: "ih_77", value: SR, home: "Test Bears", away: "Mock Wolves", eventDate: new Date(KO * 1000).toISOString() };
  const r = AP.savedResultFor(g), L = AP.linesOfGame(g);
  return { used: !!r, picks: r && r.picks.map((p) => [p.marketKey, p.pick, p.line]), lines: L && L.lines, sbId: L && L.sbId };
}, { row, prep, SR, KO });
const S0 = await use(base);
ok("the saved prediction is used, every row of it", S0.used && S0.picks.length === A.picks.length, S0);
ok("the game's own SportyBet id is known without a request", S0.sbId === SR, S0.sbId);
ok("handicap legs carry both sides' booking ids", S0.lines && S0.lines.handicapMarket && S0.lines.handicapMarket.outcomeA && S0.lines.handicapMarket.outcomeB, S0.lines);
ok("no price in the lines", !/price|odds/i.test(JSON.stringify(S0.lines)), S0.lines);
ok("made by an older formula: not used", !(await use(Object.assign({}, base, { f: "1.1b5fta7" }))).used && !(await use(Object.assign({}, base, { f: null }))).used);
ok("other mode: not used", !(await use(Object.assign({}, base, { mode: "strong" }))).used);
ok("main line moved: not used", !(await use(Object.assign({}, base, { picks: A.picks.map((p) => p.k === "ft" ? Object.assign({}, p, { line: 6.5, ml: 6.5 }) : p) }))).used);
ok("a listed market without a saved row: not used", !(await use(Object.assign({}, base, { picks: A.picks.filter((p) => p.k !== "ft") }))).used);
ok("older than 12 hours: not used", !(await use(Object.assign({}, base, { at: Date.now() - 13 * 36e5 }))).used);
ok("all NO PLAY is a prediction too", (await use(Object.assign({}, base, { picks: A.picks.map((p) => Object.assign({}, p, { play: false, pick: "NO PLAY" })) }))).used);

/* 3. closing lines come from the list in memory */
calls = [];
const C = await page.evaluate(async ({ SR, KO }) => { const H = window.ihEdgeLab.helpers, ev = await H.loadEvent({ eventId: SR, homeTeam: "Test Bears", awayTeam: "Mock Wolves", league: "ih_77" }, KO * 1000); return ev && { ft: H.parseLines(ev.data, "ih_77")["225"], swapped: ev.swapped }; }, { SR, KO });
ok("a closing line is read without a request", C && Number(C.ft && C.ft.line) === 5.5 && C.swapped === false && !calls.length, { C, calls });
for (const tab of ["clv", "rec", "cal", "pause", "lines", "dq", "tools"]) {
  const h = await page.evaluate((t) => { window.ihEdgeLab.open(t); window.ihEdgeLab.refresh(); const x = document.getElementById("elBody").textContent; window.ihEdgeLab.close(); return x; }, tab);
  ok("Edge Lab " + tab + " opens without prices", h.length > 40 && !/Could not build|undefined|NaN|\bROI\b|\bodds\b|price|stake/i.test(h), h);
}
ok("the learner pages draw without prices", await page.evaluate(() => { const h = String(window.ihGODRender()) + String(window.ihOmega && window.ihOmega.render ? window.ihOmega.render() : ""); return h.length > 500 && !/ROI|undefined|captured price|reference price/i.test(h.replace(/<style[\s\S]*?<\/style>/g, "")); }));
ok("no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " ih instant page: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
