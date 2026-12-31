import "./no-pin-open.mjs";
/* Browser regression: an ice hockey handicap reads like the bookmaker writes it, from the side that is picked, on every screen; a whole-number
   handicap is played at its .5 line. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const KO = Math.floor((Date.now() + 2 * 36e5) / 1000), DAY = 86400, SR = "70000001";
const out = (id, desc) => ({ id, desc, isActive: 1, paid: 1.95 });
const tot = (id, l, main) => ({ id: String(id), specifier: "total=" + l, status: 0, cbMain: main, cbKey: "k" + id, desc: "Total", outcomes: [out("12", "Over " + l), out("13", "Under " + l)] });
const hcp = (x, main) => ({ id: "223", specifier: "hcp=" + x, status: 0, cbMain: main, cbKey: "hcp", desc: "Handicap", outcomes: [out("1", "Home (" + x + ")"), out("2", "Away (" + -x + ")")] });
const event = { eventId: "sr:match:37700001", provider: "cloudbet", sbEventId: SR, homeTeamName: "Test Bears", awayTeamName: "Mock Wolves", estimateStartTime: KO * 1000, status: 0, matchStatus: "Not start",
  markets: [tot(225, 4.5, false), tot(225, 5.5, true), tot(225, 6.5, false), tot(227, 2.5, false), tot(227, 3.5, true), tot(228, 2.5, true), hcp(-1.5, false), hcp(-2, false), hcp(-2.5, true)] };
const team = (id, name) => ({ _id: id, uid: id, name, mediumname: name, abbr: name.slice(0, 3).toUpperCase() });
const T = { 11: "Test Bears", 12: "Mock Wolves", 13: "Paper Kings", 14: "Sample Stars" };
const match = (id, uts, h, a, g) => ({ _id: id, _dt: { uts }, time: { uts }, _seasonid: 900, _utid: 77, teams: { home: team(h, T[h]), away: team(a, T[a]) }, matchstatus: g ? "result" : "", status: g ? { _id: 100, name: "Ended" } : { _id: 0, name: "Not started" },
  result: g ? { home: g[0], away: g[1], period: "nt", winner: g[0] > g[1] ? "home" : g[0] < g[1] ? "away" : null } : {}, periods: g ? { p1: { home: Math.floor(g[0] / 3), away: 1 }, p2: { home: 1, away: 0 }, p3: { home: g[0] - 1 - Math.floor(g[0] / 3), away: g[1] - 1 }, ft: { home: g[0], away: g[1] } } : {} });
const past = (id, opp, gf, ga) => Array.from({ length: 12 }, (_, i) => { const t = KO - (i + 1) * 3 * DAY, f = gf + (i % 3) - 1, b = ga + (i % 2); return i % 2 ? match(1e6 * id + i, t, opp, id, [b, f]) : match(1e6 * id + i, t, id, opp, [f, b]); });
const doc = (data) => ({ queryUrl: "", doc: [{ event: "x", _dob: 1, _maxage: 60, data }] });
let calls = [], slow = 0, savedRows = {};
const json = (r, b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
const fixtureDay = new Date(KO * 1000).toISOString().slice(0, 10);
const browser = await chromium.launch(), errors = [];
/* every game gets a phone of its own: a page keeps the lines it saw for some minutes, also while it closes */
const phone = async () => {
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", async (r) => {
  const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
  const U = new URL(u), p = U.pathname; calls.push(p + U.search);
  if (/sportradar\.com$/.test(U.hostname)) {
    const q = p.split("/gismo/")[1] || "";
    if (/^sport_matches\//.test(q)) return json(r, doc({ sport: { _id: 4, realcategories: [{ name: "Test", tournaments: [{ name: "NHL", _utid: 77, seasonid: 900, matches: q.includes(fixtureDay) ? [match(Number(SR), KO, 11, 12)] : [] }] }] } }));
    if (/^stats_team_lastx\/11\//.test(q)) { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, doc({ matches: past(11, 13, 3, 2) })); }
    if (/^stats_team_lastx\/12\//.test(q)) { if (slow) await new Promise((s) => setTimeout(s, slow)); return json(r, doc({ matches: past(12, 14, 2, 3) })); }
    if (/^stats_team_versus\//.test(q)) return json(r, doc({ matches: [] }));
    if (/^stats_season_fixtures2\//.test(q)) return json(r, doc({ matches: past(11, 13, 3, 2).concat(past(12, 14, 2, 3)) }));
    return json(r, doc({}), 404);
  }
  if (p.includes("/lock/v1/")) return json(r, { ok: true, configured: true, valid: true });
  if (p.endsWith("/sporty/list")) return json(r, { ok: true, bizCode: 10000, totalNum: 1, endOfData: true, builtAt: Date.now(), data: { totalNum: 1, tournaments: [{ id: "77", name: "NHL", categoryName: "Test", events: [event] }] } });
  if (p.endsWith("/ih/fast") && U.searchParams.get("picks")) return json(r, { ok: true, rows: savedRows });
  if (p.endsWith("/ih/fast")) return json(r, { ok: true, rows: {} });
  return r.abort();
}); return page; };
const seen = async (rows) => {
  event.markets = [tot(225, 5.5, true)].concat(rows.map(([x, main]) => hcp(x, main)));
  const page = await phone(); await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.evaluate(() => engineRule.setMode("normal"));
  await page.waitForFunction(() => window.IHAutoParlay && window.ihRequestRun && window.ihDayInfo, { timeout: 40000 }); await page.waitForTimeout(800);
  return page.evaluate(async ({ SR }) => {
    const wait = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };
    const off = new Date(Date.now() + 2 * 36e5).getDate() === new Date().getDate() ? 0 : 1;
    await loadFixtures(off); const fs = document.getElementById("fixtureSelect"); fs.value = SR; onFixtureSelect();
    await wait(() => document.getElementById("ftMarket").value && document.getElementById("aFTScored").value, 9000); await ihRequestRun();
    const row = (name) => { const r = [...document.getElementById("results").rows].find((x) => x.cells[0].innerText.trim() === name); r && r.querySelectorAll("details").forEach((d) => { d.open = true; }); return r && { proj: r.cells[1].innerText.trim(), edge: r.cells[2].innerText.trim(), pick: r.querySelector(".ih-why-toggle").innerText.replace("🔒", "").trim().replace(/\s+\d+% \(\d+–\d+%\)$/, "") /* the chance and its range stand behind the pick */, why: [...r.querySelectorAll("li")].map((x) => x.innerText) }; };
    const p = (window.__lastRunFinalPicks || []).find((x) => x.marketKey === "handicap"), box = document.getElementById("handicapMarket"), sec = document.getElementById("marketSection"); if (sec.classList.contains("collapsed")) sec.classList.remove("collapsed");
    const old = Object.assign({}, p, { homeTeam: "Test Bears", awayTeam: "Mock Wolves", pick: p.pick.replace(/([.]5)$/, "$10"), predictionText: p.pick.replace(/([.]5)$/, "$10"), actualScore: "Team B covers (3-1; Team A margin 2, line -2.5)" });
    return { hcp: row("Handicap"), p1: row("1st Period Goals"), side: p.side, line: p.line, mid: p.midLine, box: { type: box.type, value: box.value, shown: !!box.closest("#marketCoreGrid"), label: document.getElementById("handicapMarketLabel").innerText }, status: document.getElementById("marketAutoStatus").innerText,
      tracker: { line: formatPickLine(old), pick: formatMarginPickForDisplay(old.predictionText, "handicap", "Test Bears", "Mock Wolves", old.line), lines: [["TEAM_A", -1.5], ["TEAM_B", -1.5], ["TEAM_A", 1.5], ["TEAM_B", 1.5]].map(([side, line]) => formatPickLine({ marketKey: "handicap", side, line })), lock: (() => { const l = document.createElement("span"); l.className = "lock"; document.body.appendChild(l); const x = getComputedStyle(l).fontSize; l.remove(); return x; })(), score: TableView.score(old.actualScore), total: TableView.score(6), text: ihTableText(old) },
      tidy: ["Bears -1.50", "Bears +2.00", "Bears -10", "Bears -0.25", "Bears +1.5"].map((x) => formatMarginPickForDisplay(x, "handicap", "A", "B", 1)), run: document.getElementById("fetchStatus") ? document.getElementById("fetchStatus").innerText : document.body.innerText.match(/actionable play[^\n]*/) + "" };
  }, { SR });
};
const B = await seen([[-1.5, false], [-2.5, true], [-3.5, false]]);
ok("the pick reads like the bookmaker's line: Mock Wolves +2.5", B.hcp && B.hcp.pick === "Mock Wolves +2.5" && B.side === "TEAM_B" && B.line === -2.5, B.hcp);
ok("the column shows the side it is played on, as in every engine", B.hcp && B.hcp.proj === "AWAY", B.hcp && B.hcp.proj);
ok("the reason shows the picked side's own line", B.hcp && B.hcp.why.some((x) => /^Projection Test Bears by \d+\.\d vs line Mock Wolves \+2\.5 · edge \+/.test(x)), B.hcp && B.hcp.why);
ok("the handicap has a visible box with Team A's line", B.box.shown && B.box.type === "text" && B.box.value === "-2.5" && /Team A/.test(B.box.label) && /Handicap -2\.5 \(Team A\)/.test(B.status), [B.box, B.status]);
ok("tracker: the home side's line in its column, the picked team's own line in the pick, no \"+2.50\", the score alone under WIN or LOSS", B.tracker.line === "-2.5" && B.tracker.pick === "Mock Wolves +2.5" && B.tracker.score === "3 - 1" && B.tracker.total === "6" && B.tracker.text === "Mock Wolves +2.5", B.tracker);
ok("the column shows the home side's line whichever side is picked, without a plus", B.tracker.lines.join() === "-1.5,-1.5,1.5,1.5", B.tracker.lines); ok("the lock is 4px on purpose, the same in all five engines", B.tracker.lock === "4px", B.tracker.lock);
ok("old texts are tidied, whole tens stay", JSON.stringify(B.tidy) === JSON.stringify(["Bears -1.5", "Bears +2", "Bears -10", "Bears -0.25", "Bears +1.5"]), B.tidy);
ok("a market without a line says so and shows no line 0", B.p1 && /line has not been supplied/.test(B.p1.why[0]) && !B.p1.why.some((x) => /line 0|UNRESOLVED/.test(x)), B.p1);
const A = await seen([[-1, true], [-0.5, false], [-1.5, false]]);
ok("a -1 handicap is played at -0.5, never at the whole number", A.hcp && A.hcp.pick === "Test Bears -0.5" && A.line === -0.5 && A.mid === -1 && A.side === "TEAM_A" && A.hcp.why.some((x) => /vs line Test Bears -0\.5/.test(x)), [A.hcp, A.line, A.mid]);
ok("no page errors", errors.length === 0, errors);
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " ice hockey handicap view: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
