import "./no-pin-open.mjs";
import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* Browser regression: ice hockey plays the bookmaker's middle line and nothing else (the owner's order of 22 Dec 2026). A new pick stays on the main line
   however safe the next listed line looks, and a whole number still gets its half goal. Open picks stored one step beside the middle line go back to it, on the
   phone and on the server, and never come back; games that have started stay as they were played. A prediction of an older formula is made again, and Auto
   Parlay fills its stored games again by itself. The server is the real Worker over a made-up storage. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "node:fs"; const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), W = (await import("../new-worker.js")).default;
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1500))); } };
const HOUR = 36e5, KO = Math.floor((Date.now() + 2 * HOUR) / 1000), DAY = 86400, SR = "70000001", USER = "THE_BET_CEO_KEY_H_ICEHOCKEY", iso = (ms) => new Date(ms).toISOString();

/* the bookmaker's list: three lines per total, the middle one is the main line */
const out = (id, desc) => ({ id, desc, isActive: 1, paid: 1.95 });
const tot = (id, l, main) => ({ id: String(id), specifier: "total=" + l, status: 0, cbMain: main, cbKey: "k" + id, desc: "Total", outcomes: [out("12", "Over " + l), out("13", "Under " + l)] });
const hcp = (x, main) => ({ id: "223", specifier: "hcp=" + x, status: 0, cbMain: main, cbKey: "hcp", desc: "Handicap", outcomes: [out("1", "Home (" + x + ")"), out("2", "Away (" + -x + ")")] });
const three = (id, m) => [tot(id, m - 1, false), tot(id, m, true), tot(id, m + 1, false)];
const event = { eventId: "sr:match:37700001", provider: "cloudbet", sbEventId: SR, homeTeamName: "Test Bears", awayTeamName: "Mock Wolves", estimateStartTime: KO * 1000, status: 0, matchStatus: "Not start",
  markets: [].concat(three(225, 5.5), three(227, 3.5), three(228, 2.5), [hcp(-1.5, true)]) };
/* the score service */
const team = (id, name) => ({ _id: id, uid: id, name, mediumname: name, abbr: name.slice(0, 3).toUpperCase() }), T = { 11: "Test Bears", 12: "Mock Wolves", 13: "Paper Kings", 14: "Sample Stars" };
const match = (id, uts, h, a, g) => ({ _id: id, _dt: { uts }, time: { uts }, _seasonid: 900, _utid: 77, teams: { home: team(h, T[h]), away: team(a, T[a]) }, matchstatus: g ? "result" : "", status: g ? { _id: 100, name: "Ended" } : { _id: 0, name: "Not started" },
  result: g ? { home: g[0], away: g[1], period: "nt", winner: g[0] > g[1] ? "home" : g[0] < g[1] ? "away" : null } : {}, periods: g ? { p1: { home: Math.floor(g[0] / 3), away: 1 }, p2: { home: 1, away: 0 }, p3: { home: g[0] - 1 - Math.floor(g[0] / 3), away: g[1] - 1 }, ft: { home: g[0], away: g[1] } } : {} });
const past = (id, opp, gf, ga) => Array.from({ length: 12 }, (_, i) => { const t = KO - (i + 1) * 3 * DAY, f = gf + (i % 3) - 1, b = ga + (i % 2); return i % 2 ? match(1e6 * id + i, t, opp, id, [b, f]) : match(1e6 * id + i, t, id, opp, [f, b]); });
const doc = (data) => ({ queryUrl: "", doc: [{ event: "x", _dob: 1, _maxage: 60, data }] }), fixtureDay = iso(KO * 1000).slice(0, 10);
/* the server: the real Worker over a storage in memory */
const store = new Map(); let tag = 0;
const env = { BRAIN_BUCKET: {
  get: async (k) => { const o = store.get(k); return o ? { etag: o.tag, uploaded: new Date(), text: async () => o.v, json: async () => JSON.parse(o.v), body: new Response(o.v).body } : null; },
  put: async (k, v, o) => { const c = o && o.onlyIf || {}, cur = store.get(k); if (c.etagMatches && !(cur && cur.tag === c.etagMatches) || c.etagDoesNotMatch === "*" && cur) return null; store.set(k, { v: String(v), tag: "t" + ++tag }); return { etag: "t" + tag }; },
  delete: async (ks) => { [].concat(ks).forEach((k) => store.delete(k)); },
  list: async ({ prefix }) => ({ objects: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().map((key) => ({ key, uploaded: new Date() })), truncated: false }) } };
const ask = (u, init) => W.fetch(new Request(u, init), env, { waitUntil() {} });
const onServer = () => [...store].filter(([k]) => k.startsWith("kv/tk3:" + USER + ":c:")).flatMap(([, o]) => JSON.parse(o.v));
const tombs = () => { const o = store.get("kv/tk3:" + USER + ":m"); return o ? JSON.parse(o.v).tomb || [] : []; };
const brief = (list) => list.map((p) => [p.auto === true ? "auto" : "own", p.eventId, p.marketKey, p.side, p.line].join(" ")).sort();

const browser = await chromium.launch(), errors = [];
/* wait until the page stands still: it may begin again by itself, for a new version or to read the large storage of a full phone */
const still = async (page) => {
  const born = () => page.evaluate(() => window.phoneRoom && window.phoneRoom.status().ready && window.IHAutoParlay && window.IHAutoParlay._state() && window.ihRequestRun && window.ihDayInfo && window.ihFastRepredict ? performance.timeOrigin : 0).catch(() => 0); let last = 0, same = 0;
  for (let i = 0; i < 150 && same < 4; i++) { await new Promise((r) => setTimeout(r, 200)); const t = await born(); same = t && t === last ? same + 1 : 0; last = t; } if (same < 4) throw new Error("the page did not come to rest");
};
const phone = async (seed) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); page.on("pageerror", (e) => errors.push(String(e))); page.on("dialog", (d) => d.accept());
  await page.addInitScript(({ seed }) => { try { if (document.cookie.includes("seeded")) return; document.cookie = "seeded=1"; Object.keys(seed).forEach((k) => localStorage.setItem(k, seed[k])); } catch (_e) {} }, { seed: seed || {} });
  await page.addInitScript(serverSaysUnlocked, true);
  await page.route("**/*", async (r) => {
    const q = r.request(), u = q.url(), json = (b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) }); if (u.split("?")[0] === "http://phone.test/") return r.fulfill({ status: 200, contentType: "text/html", body: html });
    const U = new URL(u), p = U.pathname;
    if (/sportradar\.com$/.test(U.hostname)) {
      const s = p.split("/gismo/")[1] || "";
      if (/^sport_matches\//.test(s)) return json(doc({ sport: { _id: 4, realcategories: [{ name: "Test", tournaments: [{ name: "Test League", _utid: 77, seasonid: 900, matches: s.includes(fixtureDay) ? [match(Number(SR), KO, 11, 12)] : [] }] }] } }));
      if (/^stats_team_lastx\/11\//.test(s)) return json(doc({ matches: past(11, 13, 5, 3) }));
      if (/^stats_team_lastx\/12\//.test(s)) return json(doc({ matches: past(12, 14, 3, 4) }));
      if (/^stats_team_versus\//.test(s)) return json(doc({ matches: [] }));
      if (/^stats_season_fixtures2\//.test(s)) return json(doc({ matches: past(11, 13, 5, 3).concat(past(12, 14, 3, 4)) }));
      return json(doc({}), 404);
    }
    if (p.endsWith("/sporty/list")) return json({ ok: true, bizCode: 10000, totalNum: 1, endOfData: true, builtAt: Date.now(), data: { totalNum: 1, tournaments: [{ id: "77", name: "Test League", categoryName: "Test", events: [event] }] } });
    if (!/^\/(cloud-sync\/v3\/|ih\/fast|lock\/)/.test(p)) return r.abort();
    const a = await ask(u, { method: q.method(), headers: q.headers(), body: q.method() === "POST" ? q.postData() : undefined });
    return r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body: await a.text() });
  });
  await page.goto("http://phone.test/");
  await still(page); return page;
};

/* 1. the rule itself, and picks as the engine stored them before the order */
const P0 = await phone();
const made = iso(Date.now() - 3 * HOUR), later = iso(KO * 1000), begun = iso(Date.now() - HOUR);
const old = (o) => Object.assign({ auto: true, league: "ih_77", eventId: SR, eventDate: later, homeTeam: "Test Bears", awayTeam: "Mock Wolves", createdAt: made, resultStatus: "pending", formula: "1.1b5fta7/last5", fullModel: true,
  bufferSteps: 1, bufferVersion: "IH-BUFFER-LINE-V1", meetingsForm: { ok: true, h2h: { status: "PASS" } } }, o);
const total = (mk, name, side, line, mid, win, midWin, proj, grade, o) => old(Object.assign({ marketKey: mk, name, marketName: name, side, line, lineAtPick: line, displayLineUsed: line, pick: side + " " + line, displayPick: side + " " + line, predictionText: side + " " + line,
  proj, projection: proj, edge: side === "Over" ? proj - line : line - proj, winProbability: win, winProbabilityRaw: win, confidence: grade, confidenceGrade: grade, confidenceDisplay: grade, midLine: mid, midPick: side + " " + mid, midEdge: side === "Over" ? proj - mid : mid - proj, midWinProbability: midWin,
  whyPick: side + " " + line + ": model " + (100 * win).toFixed(1) + "%, expected " + proj.toFixed(2) + " goals." }, o));
const stored = [
  total("team_b", "Team B Total", "Over", 1.5, 2.5, 0.78, 0.56, 2.9, "A", { isLock: true }),
  total("ft", "Full Time", "Over", 4.5, 5.5, 0.76, 0.6, 6.2, "A"),
  total("p1", "1st Period Goals", "Under", 2.5, 2, 0.61, 0.57, 1.8, "B", { bufferSteps: 0 }),
  total("team_a", "Team A Total", "Over", 2.5, 3.5, 0.72, 0.57, 3.8, "A", { auto: undefined }),
  total("ft", "Full Time", "Over", 4.5, 5.5, 0.76, 0.6, 6.2, "A", { auto: undefined }),
  total("ft", "Full Time", "Over", 5.5, 5.5, 0.6, 0.6, 6.2, "B", { auto: undefined, midLine: undefined, bufferSteps: undefined, createdAt: iso(Date.now() - HOUR) }),
  total("ft", "Full Time", "Over", 4.5, 5.5, 0.75, 0.59, 6.1, "A", { eventId: "70000002", eventDate: begun }),
  total("ft", "Full Time", "Under", 6.5, 5.5, 0.75, 0.59, 4.9, "A", { eventId: "70000003", eventDate: iso(Date.now() - 20 * HOUR), createdAt: iso(Date.now() - 26 * HOUR), resultStatus: "win", settledAt: iso(Date.now() - 17 * HOUR), actualScore: 6 })];
const R0 = await P0.evaluate((stored) => {
  const sum = (x) => [x.pick, x.line, x.midLine].join("|"), side = (s, g) => (l) => ({ marketKey: "ft", line: l, side: s, confidence: g === undefined ? "B" : g(l), pick: s + " " + l, edge: 1, winProbability: 0.6, fullModel: true });
  const h = (s) => (l) => ({ marketKey: "handicap", line: l, side: s, confidence: "B", pick: s + " " + (s === "TEAM_A" ? l : -l), edge: 1, winProbability: 0.6 });
  const mkt = (ln) => ({ id: "18", specifier: "total=" + ln, status: 0, outcomes: [{ id: "12", desc: "Over " + ln, isActive: 1 }, { id: "13", desc: "Under " + ln, isActive: 1 }] });
  return { stay: sum(ihWholeLinePick(side("Over")(5.5), side("Over"))), u6: sum(ihWholeLinePick(side("Under")(6), side("Under"))), o6: sum(ihWholeLinePick(side("Over")(6), side("Over"))),
    none: ihWholeLinePick(side("Under")(6), side("Under", (l) => l === 6 ? "B" : "")).confidence, hA: sum(ihWholeLinePick(h("TEAM_A")(-1), h("TEAM_A"))), hB: sum(ihWholeLinePick(h("TEAM_B")(-1), h("TEAM_B"))),
    ladder: ihBufferLadderOf([mkt(4.5), mkt(5.5), Object.assign(mkt(1.5), { id: "19" })], { mid: "18", specifier: "total=5.5" }).map((x) => x.line), step: typeof ihBufferCandidates + typeof ihApplyBufferLine, keyed: stored.map((p) => ensureTrackedPickKeys(p)) };
}, stored);
ok("a middle line stays where it is", R0.stay === "Over 5.5|5.5|", R0.stay); ok("no code for a step to a safer line is left", R0.step === "undefinedundefined", R0.step);
ok("a whole number still becomes the half line in the pick's favour", R0.u6 === "Under 6.5|6.5|6" && R0.o6 === "Over 5.5|5.5|6" && R0.hA === "TEAM_A -0.5|-0.5|-1" && R0.hB === "TEAM_B 1.5|-1.5|-1", R0);
ok("when nothing plays at the half line, nothing is played", R0.none === "", R0.none); ok("booking still knows every listed line of the same market", JSON.stringify(R0.ladder) === "[4.5,5.5]", R0.ladder);
await P0.close();

/* 2. the server holds them; a phone without a copy opens the app */
let up = { ok: true }; /* one post per day, as the app does it: between one and two at night these picks were made on three different days */
for (const day of [...new Set(R0.keyed.map((p) => String(p.createdAt).slice(0, 10)))]) { const r = await (await ask("https://x.test/cloud-sync/v3/delta?user=" + USER, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ picks: R0.keyed.filter((p) => String(p.createdAt).slice(0, 10) === day) }) })).json(); if (!r.ok) up = r; }
ok("the old picks are on the server", up.ok && onServer().length === 8, [up, brief(onServer())]);
const want = ["auto 70000001 ft Over 5.5", "auto 70000001 p1 Under 2.5", "auto 70000001 team_b Over 2.5", "auto 70000002 ft Over 4.5", "auto 70000003 ft Under 6.5", "own 70000001 ft Over 5.5", "own 70000001 team_a Over 3.5"];
const tracker = (page) => page.evaluate(async () => {
  for (let i = 0; i < 60 && !(g_trackerState.activePicks || []).length; i++) await new Promise((r) => setTimeout(r, 250));
  await flushTrackerSave(); await new Promise((r) => setTimeout(r, 600));
  return { all: [...g_trackerState.activePicks, ...g_trackerState.archivedPicks], fix: Object.assign({}, g_ihMidFix), beside: g_trackerState.activePicks.filter((p) => ihScheduledFixtureStartMs(p) > Date.now() && ihOffMidLine(p.line, p.midLine)).length };
});
const P1 = await phone(), A = await tracker(P1), get = (l, mk, own) => l.find((p) => p.eventId === SR && p.marketKey === mk && (p.auto !== true) === !!own);
ok("every open pick stands on the middle line, each one once", JSON.stringify(brief(A.all)) === JSON.stringify(want) && A.beside === 0, brief(A.all));
ok("counted: two automatic picks and an own one went back, one stood there already", A.fix.auto === 2 && A.fix.own === 1 && A.fix.twice === 1, A.fix);
{ const b = get(A.all, "team_b"), f = get(A.all, "ft"), p = get(A.all, "p1");
  ok("with the chance, the grade, the edge and the words of the middle line", b.pick === "Over 2.5" && b.displayPick === "Over 2.5" && b.predictionText === "Over 2.5" && b.lineAtPick === 2.5 && b.displayLineUsed === 2.5 && b.winProbability === 0.56 && b.confidenceGrade === "C" && Math.abs(b.edge - 0.4) < 1e-9 && /^Over 2\.5: model 56\.0%, expected 2\.90 goals\.$/.test(b.whyPick), b);
  ok("the time it was made stays, the check of the other line goes", b.createdAt === made && !b.meetingsForm && !b.lastFive && b.midLine === undefined && b.bufferSteps === undefined && b.lineCorrected && b.lineCorrected.from === 1.5, b);
  ok("the lock goes to the strongest pick of that run", p.isLock === true && p.winProbability === 0.61 && f.isLock === false && f.confidenceGrade === "B" && b.isLock === false, [p.isLock, f.isLock, f.confidenceGrade, b.isLock]); }
ok("a pick of a game that has started and a finished one stay as they were played", A.all.filter((p) => p.eventId !== SR).every((p) => p.midLine === 5.5 && !p.lineCorrected && Math.abs(p.line - 5.5) === 1), A.all.filter((p) => p.eventId !== SR));
ok("the server holds the same picks and knows the old ones are gone", JSON.stringify(brief(onServer())) === JSON.stringify(want) && [0, 1, 3, 4].every((i) => tombs().includes(R0.keyed[i].signature)), [brief(onServer()), tombs()]);
/* what the background run does with the game's inputs in hand */
const G = await P1.evaluate(async (SR) => {
  const start = Date.now(), meet = (i, a, b) => ({ id: "m" + i, ts: start - (i + 1) * 40 * 864e5, aFT: a, bFT: b, aQ: [1, 1, a - 2], bQ: [1, 0, b - 1], finalA: a, finalB: b });
  window.__h2hGateRows = [meet(0, 4, 2), meet(1, 4, 2), meet(2, 5, 1), meet(3, 4, 2)];
  const real = window.ihLast5.h2h, rows = { team_b: [2, 2, 1, 2], ft: [6, 6, 6, 6], team_a: [2, 2, 2, 2] }; window.ihLast5.h2h = (mk) => (rows[mk] || []).map((value) => ({ value }));
  /* both teams' last five stand behind Over 5.5 and against nothing else that is asked here */
  const ten = (mine, opp) => ({ overall: { gameRows5: Array.from({ length: 10 }, (_, i) => ({ date: new Date(start - (i + 1) * 864e5).toISOString(), myFT: mine, oppFT: opp })) } }); AppState.context.data = { A: ten(4, 3), B: ten(4, 3) };
  const n = ihMidLineCheck(SR), other = ihMidLineCheck("1"); window.ihLast5.h2h = real; await flushTrackerSave(); return { n, other, list: g_trackerState.activePicks };
}, SR);
ok("an automatic pick the one rule would have stopped at the middle line goes out, an own pick stays", G.n === 1 && G.other === 0 && !get(G.list, "team_b") && !!get(G.list, "ft") && !!get(G.list, "team_a", true) && !brief(onServer()).includes("auto 70000001 team_b Over 2.5"), [G.n, brief(G.list), brief(onServer())]);
await P1.context().close();

/* 3. a phone that was off meanwhile still holds the old picks: nothing comes back */
const P2 = await phone({ ["ih_engine_tracker_state_" + USER]: JSON.stringify({ vId: 1, activePicks: R0.keyed.slice(0, 7), archivedPicks: [], deletedSignatures: [], updatedAt: iso(Date.now() - HOUR) }) }), B = await tracker(P2), left = want.filter((x) => x !== "auto 70000001 team_b Over 2.5");
ok("its old picks do not come back, on the phone or on the server", JSON.stringify(brief(B.all)) === JSON.stringify(left) && JSON.stringify(brief(onServer())) === JSON.stringify(left), [brief(B.all), brief(onServer())]);
await P2.context().close();

/* 4. a new prediction, and Auto Parlay with games it had filled before */
[...store.keys()].filter((k) => k.startsWith("kv/tk3:")).forEach((k) => store.delete(k));
const local = (ms) => { const d = new Date(ms), z = (n) => String(n).padStart(2, "0"); return "" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); }, dk = local(KO * 1000), off = dk === local(Date.now()) ? 0 : 1, key = "ih_77|" + SR;
const best = { market: "Team B Total", marketKey: "team_b", pick: "Over 1.5", line: 1.5, grade: "A", win: 0.78, edge: 1.4, lock: true, side: "", projection: 2.9 };
const P3 = await phone({ IH_AUTOPARLAY_V1: JSON.stringify({ v: 1, savedAt: Date.now() - HOUR, cfg: { legs: 8, day: off, leagues: ["ih_77"], minGrade: "B" }, games: { [key]: { key, league: "ih_77", value: SR, home: T[11], away: T[12], eventDate: later, dayKey: dk, status: "play", at: Date.now() - HOUR, best, alts: [best], projections: [] } } }) });
const C = await P3.evaluate(async ({ SR, key, KO }) => {
  const wait = async (f, ms) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
  const AP = window.IHAutoParlay, S = () => AP._state(), before = { status: S().games[key].status, best: S().games[key].best, grade: S().cfg.minGrade };
  AP.open(); const filled = await wait(() => S().games[key].status !== "pending" && !window.__engineRunInProgress && S().run.active === false, 25000), g = JSON.parse(JSON.stringify(S().games[key]));
  const picks = window.ihFastRepredict.savedPicks(window.__lastRunFinalPicks), snap = window.ihFastRepredict.capture(), row = { at: Date.now(), start: KO * 1000, league: "ih_77", A: "Test Bears", B: "Mock Wolves", mode: engineRule.tag(), f: IHFormula.ID, picks };
  const game = { key, league: "ih_77", value: SR, home: "Test Bears", away: "Mock Wolves", eventDate: new Date(KO * 1000).toISOString() }, use = (o) => { AP.saved.rows = { [SR]: Object.assign({}, row, o) }; AP.saved.at = Date.now(); return !!AP.savedResultFor(game); };
  const used = use({}), noVersion = use({ f: undefined }), older = use({ f: "1.1b5fta7" });
  document.querySelector('#apGradeSeg button[data-g="C"]').click(); await ihRequestRun(); await window.phoneRoom.flush();
  return { before, filled, g, picks, id: IHFormula.ID, snapF: snap && snap.f, used, noVersion, older, tracked: g_trackerState.activePicks.map((p) => [p.marketKey, p.line, p.midLine, p.formula]), stored: JSON.parse(localStorage.getItem("IH_AUTOPARLAY_V1")).cfg.minGrade };
}, { SR, key, KO });
const onMid = (x) => x.line == null || x.ml == null || x.line === x.ml || Number.isInteger(x.ml) && Math.abs(x.line - x.ml) === 0.5;
ok("a stored game goes back once, and the lowest grade stays B", C.before.status === "pending" && !C.before.best && C.before.grade === "B", C.before);
ok("the window fills it again by itself", C.filled && C.g.status === "play" && C.g.best, C.g);
ok("every leg is on the bookmaker's middle line, with its booking id", C.g.alts.length > 0 && C.g.alts.every((x) => ({ ft: 5.5, team_a: 3.5, team_b: 2.5, handicap: -1.5 })[x.marketKey] === x.line && (!x.book || /=-?\d+(\.\d+)?$/.test(x.book.specifier) && Number(x.book.specifier.split("=")[1]) === x.line)), C.g.alts);
ok("a strong Over stays on the middle line", C.picks.some((x) => x.k === "ft" && x.play && x.pick === "Over 5.5" && x.line === 5.5) && C.picks.every(onMid), C.picks);
ok("the saved inputs carry the version of the formula, and only that version's predictions are used", C.snapF === C.id && C.used && !C.noVersion && !C.older, [C.snapF, C.id, C.used, C.noVersion, C.older]);
ok("the picks that go to the tracker are on the middle line too, with the new version", C.tracked.length > 0 && C.tracked.every((x) => ({ ft: 5.5, team_a: 3.5, team_b: 2.5, handicap: -1.5 })[x[0]] === x[1] && x[2] == null && String(x[3]).startsWith("2.")), C.tracked);
await P3.reload(); await still(P3);
const D = await P3.evaluate((key) => { const s = window.IHAutoParlay._state(); return { grade: s.cfg.minGrade, status: s.games[key] && s.games[key].status, refill: s.refill }; }, key);
ok("a C chosen afterwards stays, and the game is not taken back a second time", C.stored === "C" && D.grade === "C" && D.status === "play", [C.stored, D]);
ok("no page errors", errors.length === 0, errors.slice(0, 3));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " ice hockey middle line: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
