/* The bookmaker's line moves during the day, on the real page: there is one pick on every screen; it moves with the line while it is playable and is NO PLAY at once when it is not
   (owner's order of 23 Dec 2026), a later run writes no second row, and a chosen league fills Auto Parlay by itself. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const KO = Math.floor(Math.min(Date.now() + 2 * 36e5, new Date().setHours(24, 0, 0, 0) - 5000) / 1000) /* always today, also late in the evening */, DAY = 86400, SR = "70000001";
const out = (id, desc) => ({ id, desc, isActive: 1, paid: 1.95 });
const tot = (id, l, main) => ({ id: String(id), specifier: "total=" + l, status: 0, cbMain: main, cbKey: "k" + id, desc: "Total", outcomes: [out("12", "Over " + l), out("13", "Under " + l)] });
const hcp = (x, main) => ({ id: "223", specifier: "hcp=" + x, status: 0, cbMain: main, cbKey: "hcp", desc: "Handicap", outcomes: [out("1", "Home (" + x + ")"), out("2", "Away (" + -x + ")")] });
let FT = 5.5; const event = { eventId: "sr:match:37700001", provider: "cloudbet", sbEventId: SR, homeTeamName: "Test Bears", awayTeamName: "Mock Wolves", estimateStartTime: KO * 1000, status: 0, matchStatus: "Not start",
  markets: [tot(225, 4.5, false), tot(225, 5.5, true), tot(225, 6.5, false), tot(225, 7.5, false), tot(227, 2.5, false), tot(227, 3.5, true), tot(228, 2.5, true), hcp(-1.5, true)] };
const team = (id, name) => ({ _id: id, uid: id, name, mediumname: name, abbr: name.slice(0, 3).toUpperCase() });
const T = { 11: "Test Bears", 12: "Mock Wolves", 13: "Paper Kings", 14: "Sample Stars" };
const match = (id, uts, h, a, g) => ({ _id: id, _dt: { uts }, time: { uts }, _seasonid: 900, _utid: 77, teams: { home: team(h, T[h]), away: team(a, T[a]) }, matchstatus: g ? "result" : "", status: g ? { _id: 100, name: "Ended" } : { _id: 0, name: "Not started" },
  result: g ? { home: g[0], away: g[1], period: "nt", winner: g[0] > g[1] ? "home" : g[0] < g[1] ? "away" : null } : {}, periods: g ? { p1: { home: Math.floor(g[0] / 3), away: 1 }, p2: { home: 1, away: 0 }, p3: { home: g[0] - 1 - Math.floor(g[0] / 3), away: g[1] - 1 }, ft: { home: g[0], away: g[1] } } : {} });
const past = (id, opp, gf, ga) => Array.from({ length: 12 }, (_, i) => { const t = KO - (i + 1) * 3 * DAY, f = gf + (i % 3) - 1, b = ga + (i % 2); return i % 2 ? match(1e6 * id + i, t, opp, id, [b, f]) : match(1e6 * id + i, t, id, opp, [f, b]); });
const doc = (data) => ({ queryUrl: "", doc: [{ event: "x", _dob: 1, _maxage: 60, data }] });
let savedRows = {};
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
const json = (r, b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
const fixtureDay = new Date(KO * 1000).toISOString().slice(0, 10);
await page.route("**/*", async (r) => {
  const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
  const U = new URL(u), p = U.pathname;
  if (/sportradar\.com$/.test(U.hostname)) {
    const q = p.split("/gismo/")[1] || "";
    if (/^sport_matches\//.test(q)) return json(r, doc({ sport: { _id: 4, realcategories: [{ name: "Test", tournaments: [{ name: "Test League", _utid: 77, seasonid: 900, matches: q.includes(fixtureDay) ? [match(Number(SR), KO, 11, 12)] : [] }] }] } }));
    if (/^stats_team_lastx\/11\//.test(q)) { return json(r, doc({ matches: past(11, 13, 4, 2) })); }
    if (/^stats_team_lastx\/12\//.test(q)) { return json(r, doc({ matches: past(12, 14, 2, 3) })); }
    if (/^stats_team_versus\//.test(q)) return json(r, doc({ matches: [] }));
    if (/^stats_season_fixtures2\//.test(q)) return json(r, doc({ matches: past(11, 13, 4, 2).concat(past(12, 14, 2, 3)) }));
    return json(r, doc({}), 404);
  }
  if (p.includes("/lock/v1/")) return json(r, { ok: true, configured: true, valid: true });
  if (p.endsWith("/sporty/list")) return json(r, { ok: true, bizCode: 10000, totalNum: 1, endOfData: true, builtAt: Date.now(), data: { totalNum: 1, tournaments: [{ id: "77", name: "Test League", categoryName: "Test", events: [Object.assign({}, event, { markets: event.markets.map((m) => m.id === "225" ? tot(225, Number(m.specifier.slice(6)), Number(m.specifier.slice(6)) === FT) : m) })] }] } });
  if (p.endsWith("/ih/fast") && U.searchParams.get("picks")) return json(r, { ok: true, rows: savedRows });
  if (p.endsWith("/ih/fast")) return json(r, { ok: true, rows: {} });
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.evaluate(() => engineRule.setMode("normal"));
await page.waitForFunction(() => window.IHAutoParlay && window.ihRequestRun && window.ihDayInfo, { timeout: 40000 }); await page.waitForTimeout(1500);

const HOUR = 36e5, iso = (h) => new Date(Date.now() - h * HOUR).toISOString();
const row = (o) => Object.assign({ league: "ih_77", eventId: SR, eventDate: new Date(KO * 1000).toISOString(), homeTeam: "Test Bears", awayTeam: "Mock Wolves", marketKey: "ft", marketName: "Full Time Total", confidence: "B", confidenceGrade: "B", confidenceDisplay: "B", winProbability: 0.62, pushProbability: 0, effectiveThreshold: 0.55, proj: 6.1, resultStatus: "pending", side: "Over", inputSource: "test" }, o);
const formula = await page.evaluate(() => IHFormula.ID), tag = await page.evaluate(() => engineRule.tag());
const save = (line, side, play, prob, min) => { FT = line; savedRows = { [SR]: { at: Date.now() - min * 6e4, start: KO * 1000, league: "ih_77", A: T[11], B: T[12], mode: tag, f: formula, picks: [
  { k: "ft", n: "Full Time Total", pick: play ? side + " " + line : "NO PLAY", line, ml: line, s: side, g: play ? "B" : null, prob, pu: 0, pd: 1.95, edge: 0.6, proj: 6.1, play, th: 0.55, lk: play, why: play ? null : "below the minimum" },
  { k: "team_a", n: "Team A", pick: "NO PLAY", line: 3.5, ml: 3.5, s: "Under", prob: 0.52, pu: 0, edge: 0.1, proj: 3.4, play: false, th: 0.55 }, { k: "team_b", n: "Team B", pick: "NO PLAY", line: 2.5, ml: 2.5, s: "Under", prob: 0.52, pu: 0, edge: 0.1, proj: 2.4, play: false, th: 0.55 },
  { k: "handicap", n: "Handicap", pick: "NO PLAY", line: -1.5, ml: -1.5, s: "TEAM_B", prob: 0.53, pu: 0, edge: 0.1, proj: 0.9, play: false, th: 0.55 }] } }; };
const seen = async () => { await page.evaluate(() => { const A = window.IHAutoParlay; A.saved.at = 0; _ihSpListCache = null; }); await page.evaluate(() => window.IHAutoParlay.fillReady()); return page.evaluate(() => ({ table: document.getElementById("apAllWrap").textContent.replace(/\s+/g, " "), games: Object.values(IHAutoParlay._state().games).map((g) => [g.status, g.src, g.best && g.best.pick]) })); };
const tracker = () => page.evaluate(async () => { renderTrackedPicks(); await new Promise((r) => setTimeout(r, 1100)); return { rows: g_trackerState.activePicks.filter((p) => p.marketKey === "ft").map((p) => (p.nowOff ? "NO PLAY " + p.nowLine : p.predictionText)), row: [...document.querySelectorAll("tr")].filter((x) => x.querySelector(".tracker-delete-pick-btn")).map((x) => x.textContent.replace(/\s+/g, " ")).join("//"), notes: [...document.querySelectorAll("#trackerTableBody .line-note, #trackedPicksBody .line-note, table .line-note")].filter((x) => !x.closest("#apModal")).map((x) => x.textContent) }; });

/* 1. a chosen league fills the table by itself */
await page.evaluate(() => { document.getElementById("trackerAutoParlayBtn").click(); }); ok("no league: the table says what to do", await page.evaluate(() => /Choose a league\. Its ready games stand here at once/.test(document.getElementById("apAllWrap").textContent)));
save(5.5, "Over", true, 0.62, 5); await page.evaluate(() => { IHAutoParlay._state().cfg.leagues = ["ih_77"]; document.getElementById("apLeagueDone").click(); });
let t = null; for (let i = 0; i < 40; i++) { await page.waitForTimeout(200); t = await page.evaluate(() => document.getElementById("apAllWrap").textContent); if (/Over 5\.5/i.test(t)) break; }
ok("the ready prediction of the chosen league stands there without Predict", /Over 5\.5/i.test(t), t);

/* owner's order of 30 December 2026: the same head line and the same list of leagues as basketball */
{ const h = await page.evaluate(() => document.querySelector("#apAllWrap .apSectionTitle").textContent); ok("the head line of the table", /^Qualifying plays · 1 · Selected legs · 1 \((WIN|TIME)\)$/.test(h), h);
  await page.evaluate(() => document.getElementById("apLeaguesBtn").click()); let l = ""; for (let i = 0; i < 40; i++) { l = await page.evaluate(() => document.getElementById("apLeagueList").textContent); if (/ready/.test(l)) break; await page.waitForTimeout(200); }
  const n = (re) => [...l.matchAll(re)].reduce((x, m) => x + Number(m[1]), 0); ok("the list says how many games are ready", n(/⚡ (\d+) ready/g) === 1 && n(/·\s+(\d+) game/g) >= 1, l.slice(0, 300)); await page.evaluate(() => document.getElementById("apLeagueDone").click()); await page.waitForTimeout(600); }

/* 2. the owner's day: 5.5 in the morning, 4.5 five hours later, 7.5 at night */
await page.evaluate((r) => addTrackedPicks([r]), row({ line: 5.5, lineAtPick: 5.5, pick: "Over 5.5", predictionText: "Over 5.5", createdAt: iso(10), auto: true, winProbability: 0.62 }));
await page.evaluate((r) => addTrackedPicks([r]), row({ line: 4.5, lineAtPick: 4.5, pick: "Over 4.5", predictionText: "Over 4.5", createdAt: iso(5), auto: true }));
await page.evaluate((r) => addTrackedPicks([r]), row({ side: "Under", line: 7.5, lineAtPick: 7.5, pick: "Under 7.5", predictionText: "Under 7.5", createdAt: iso(0.1), auto: true }));
await page.evaluate((r) => addTrackedPicks([r]), row({ side: "Under", line: 7.5, lineAtPick: 7.5, pick: "Under 7.5", predictionText: "Under 7.5", createdAt: iso(0) }));
save(7.5, "Under", true, 0.66, 4); let a = await seen(), b = await tracker();
ok("one pick for the game and market; the line ran away and it is NO PLAY and leaves the tracker at once, never turned into the other side", JSON.stringify(b.rows) === '["NO PLAY 7.5"]' && !b.notes.length && b.row === "" && await page.evaluate(() => !ResultsView._build().length) && !/🔒|too late|max|min \d/.test(b.row), b);
ok("Auto Parlay offers neither the old one nor the new side", !/Under 7\.5|Over 5\.5/i.test(a.table), a);
save(5.5, "Over", true, 0.64, 3); a = await seen(); b = await tracker(); a = await seen(); ok("the line came back: the pick is back on both screens, without a note", /Over 5\.5/i.test(a.table) && b.rows.join() === "Over 5.5" && !b.notes.length, [a, b]);
save(6.5, "Over", true, 0.6, 2.5); a = await seen(); b = await tracker(); a = await seen(); ok("6.5 and the engine still plays it: the table stands on 6.5, the first line in small letters", b.rows.join() === "Over 6.5" && b.notes.join() === "Opening line 5.5" && /Over 6\.5 🔒Opening line 5\.5/i.test(a.table), [a, b]); ok("the lock stands in the tracker too, 4px on purpose", /6\.5\s*🔒/i.test(b.row) && await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("#trackedPicksBody .lock") || document.body.appendChild(Object.assign(document.createElement("i"), { className: "none", style: "font-size:1px" }))).fontSize)) === 4, b.row);
ok("chance and grade are those of the new line", await page.evaluate(() => { const p = g_trackerState.activePicks.find((x) => x.marketKey === "ft"); return Math.abs(p.winProbability - 0.6) < 1e-6 && p.confidence === "B" && Math.abs(p.edge + 0.4) < 1e-6 && p.openLine === 5.5; }));
save(4.5, "Under", false, 0.52, 2); a = await seen(); b = await tracker(); ok("a big move against the pick: it leaves both screens at once", !/Over|NO PLAY/i.test(a.table) && b.rows.join() === "NO PLAY 4.5" && b.row === "" && !b.notes.length && a.games[0][0] !== "play", [a, b]);
/* the bookmaker moves after the background run's last answer */
save(5.5, "Over", true, 0.64, 1); await seen(); await tracker(); FT = 6.5; a = await seen(); b = await tracker(); ok("the bookmaker's list is newer than the last run: the list counts at once", b.rows.join() === "NO PLAY 6.5", [a, b]);
FT = 6; await seen(); b = await tracker(); ok("a whole number is half a step in the pick's favour", b.rows.join() === "Over 5.5" && !b.notes.length, b);

/* 3. a run on the main page is the newest answer */
const box = await page.evaluate(({ SR }) => { const run = (side, line, prob) => ihOnePick.boxLine({ marketKey: "ft", side, line, pick: side + " " + line, confidence: "B", confidenceGrade: "B", winProbability: prob, pushProbability: 0, effectiveThreshold: 0.55, proj: 6.1 }, [SR]), at = () => { const p = g_trackerState.activePicks.find((x) => x.marketKey === "ft"); return p.nowOff ? "NO PLAY" : p.predictionText; }; return [run("Under", 7.5, 0.62), at(), run("Over", 5.5, 0.62), at()]; }, { SR });
ok("the result box says what became of the pick, and the pick follows", /^The line moved from 5\.5 to 7\.5 and is not playable any more: NO PLAY now/.test(box[0]) && box[1] === "NO PLAY" && box[2] === "" && box[3] === "Over 5.5", box);
const h = await page.evaluate(({ SR, KO }) => { const mk = (side, line, text) => ({ eventId: SR, eventDate: new Date(KO * 1000).toISOString(), marketKey: "handicap", side, line, predictionText: text, resultStatus: "pending", winProbability: 0.6, effectiveThreshold: 0.55, createdAt: new Date(Date.now() - 36e5).toISOString() });
  return [[-1.5, "TEAM_A", "Test Bears -1.5", 0.58], [-1.5, "TEAM_B", "Mock Wolves +1.5", 0.58]].map(([l, s, t, k]) => { const p = mk(s, l, t); ihOnePick.step(p, { at: Date.now(), line: s === "TEAM_A" ? -2.5 : -0.5, side: s === "TEAM_A" ? "home" : "away", plays: true, chance: k, need: 0.55, sd: 2.4 }); return [p.predictionText, p.line, ihOnePick.short(p)].join(" | "); }); }, { SR, KO });
ok("a handicap is written from the picked side", h[0] === "Test Bears -2.5 | -2.5 | Opening line -1.5" && h[1] === "Mock Wolves +0.5 | -0.5 | Opening line +1.5", h);
/* one pick with its older copy in the cloud: the newest move counts, and the name stays */
ok("the copy in the cloud does not take the line back", await page.evaluate(() => { const f = Object.assign({}, g_trackerState.activePicks.find((x) => x.marketKey === "ft"), { openLine: 5.5, line: 6.5, lineAtPick: 6.5, movedAt: Date.now() }), old = Object.assign({}, f, { line: 5.5, lineAtPick: 5.5, updatedAt: new Date(Date.now() + 5000).toISOString() }); delete old.openLine; delete old.movedAt; return makeTrackerActiveMergeKey(old) === makeTrackerActiveMergeKey(f) && resolveTrackedPick(f, old).line === 6.5 && resolveTrackedPick(old, f).line === 6.5; }));

/* 4. forget everything: the table stays empty until leagues are chosen; the next Predict checks those games anew */
save(5.5, "Over", true, 0.64, 1); await seen(); await page.evaluate(() => { window.confirm = () => true; document.getElementById("apForget").click(); });
const held = async () => page.evaluate(async () => { const out = [], look = (w) => { const W = document.getElementById("apAllWrap"); out.push([w, W.querySelectorAll("tbody tr").length, /All predictions are forgotten/.test(W.textContent)]); }, rest = (ms) => new Promise((r) => setTimeout(r, ms)); look("at once"); await rest(1500); look("later");
  document.getElementById("apClose").click(); document.getElementById("trackerAutoParlayBtn").click(); await rest(900); look("opened again"); const was = engineRule.mode(); engineRule.setMode(was === "hard" ? "normal" : "hard"); await rest(500); engineRule.setMode(was); await rest(900); look("mode changed"); return out; });
const empty = await held(); ok("after forgetting, the table is empty and nothing fills it by itself", empty.every((x) => x[1] === 0 && x[2] === true), empty);
await page.evaluate(() => { const S = IHAutoParlay._state(), was = S.cfg.leagues; S.cfg.leagues = []; document.getElementById("apLeaguesBtn").click(); S.cfg.leagues = was; document.getElementById("apLeagueDone").click(); });
for (let i = 0; i < 40; i++) { await page.waitForTimeout(200); t = await page.evaluate(() => document.getElementById("apAllWrap").textContent); if (/Over 5\.5/i.test(t)) break; }
ok("leagues chosen again bring the ready games", /Over 5\.5/i.test(t) && await page.evaluate(() => Object.values(IHAutoParlay._state().games).every((g) => g.forgot === 1)), t);
ok("the tracker was not touched", (await tracker()).rows.length === 1);
const gone = await page.evaluate(async () => { const f = g_trackerState.activePicks.find((x) => x.marketKey === "ft"); f.nowOff = true; f.eventDate = new Date(Date.now() - 6e4).toISOString(); const st = settleTrackedPickFromCompetition(f, {}); renderTrackedPicks(); await new Promise((r) => setTimeout(r, 1100)); return [st, g_trackerState.activePicks.filter((x) => x.marketKey === "ft").length]; }); ok("NO PLAY when the game starts: it goes out and never counts", gone[0] === "pending" && gone[1] === 0, gone); ok("no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close(); console.log((fail ? "FAIL" : "PASS") + " ice hockey one pick, moving lines: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
