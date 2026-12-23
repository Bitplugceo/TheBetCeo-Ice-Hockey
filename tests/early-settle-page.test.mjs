/* Browser test: a first-period pick of a running game settles only after the period, with the same score in two reads a minute apart; zeros for periods not played yet and
   the clock at 00:00 (it counts up: that is the face-off) prove nothing; the final checks every early result again. Synthetic scores only; every request is aborted. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof settlePendingPicksFromCompetition === "function" && typeof srMatchToHockeyEvent === "function" && window.ihALGetState && window.ihALSettleFromCompetition, null, { timeout: 60000 }); await page.waitForTimeout(1500);
const R = await page.evaluate(async () => {
  window.forceTrackerSaveNow = async () => true; const real = Date.now, t0 = real(); let ahead = 0; Date.now = () => real() + ahead;
  const team = (id, name) => ({ _id: id, uid: id, name, mediumname: name, abbr: name.slice(0, 3) });
  const match = (o) => Object.assign({ _id: 501, _utid: 234, _seasonid: 9, time: { uts: Math.floor(t0 / 1000) - 900 }, teams: { home: team(11, "Test Bears"), away: team(12, "Mock Wolves") }, matchstatus: "live", p: 1, periodlength: 20, status: { _id: 1, name: "1st period" }, result: { home: 1, away: 0 }, periods: { p1: { home: 1, away: 0 } }, timeinfo: {} }, o);
  const league = Array.from(document.getElementById("leagueSelect").options).map((x) => x.value).find((v) => v && isTrackerSupportedLeague(v) && getLeagueRegulationPeriods(v) === 3) || "ih_234";
  const pick = (mk, side, line, o) => Object.assign({ pickId: "p-" + mk + side + line, eventId: "501", league, marketKey: mk, side, line, pick: side + " " + line, predictionText: side + " " + line, homeTeam: "Test Bears", awayTeam: "Mock Wolves", homeTeamId: "11", awayTeamId: "12", eventDate: new Date(t0 - 9e5).toISOString(), createdAt: new Date(t0 - 36e5).toISOString(), resultStatus: "pending" }, o);
  const start = (l) => { g_trackerState.activePicks = l; g_trackerState.archivedPicks = []; g_ihEarlySeen.clear(); }, see = () => g_trackerState.activePicks.map((p) => p.marketKey + ":" + p.resultStatus);
  const step = (m, min, end) => { ahead += (min || 0) * 6e4; settlePendingPicksFromCompetition("501", hockeyEventToCompetition(srMatchToHockeyEvent(m)), !!end); return see(); }, all = () => [pick("p1", "UNDER", 1.5), pick("ft", "OVER", 5.5)], out = { league };
  const zero = { p1: { home: 1, away: 0 }, p2: { home: 0, away: 0 }, p3: { home: 0, away: 0 } };
  start(all()); const Z = match({ status: { _id: 6, name: "Started" }, p: 0, periods: zero }); step(Z); out.zeros = step(Z, 2);
  start(all()); const F0 = match({ timeinfo: { played: 0 }, result: { home: 0, away: 0 }, periods: { p1: { home: 0, away: 0 } } }); step(F0); out.faceoff = step(F0, 2);
  start(all()); const B = match({ status: { _id: 31, name: "First break" } }); out.break1 = step(B); out.break2 = step(B, 2);
  start(all()); const S = match({ status: { _id: 2, name: "2nd period" }, p: 2 }), S2 = match({ status: { _id: 2, name: "2nd period" }, p: 2, periods: { p1: { home: 2, away: 0 } } }); step(S); out.changed = step(S2, 2); out.changed2 = step(S2, 2);
  const end = match({ matchstatus: "result", p: 0, status: { _id: 100, name: "Ended" }, result: { home: 4, away: 2, winner: "home", period: "nt" }, periods: { p1: { home: 2, away: 0 }, p2: { home: 1, away: 1 }, p3: { home: 1, away: 1 }, ft: { home: 4, away: 2 } } });
  start([pick("p1", "UNDER", 1.5, { resultStatus: "win", settlementSource: "api_period", actualScore: "1 - 0" }), pick("p1", "UNDER", 2.5, { resultStatus: "loss", settlementSource: "manual" })]); out.final = step(end, 60, true); out.src = g_trackerState.activePicks[0].settlementSource;
  const st = window.ihALGetState(), batch = { id: "b1", eventId: "501", league, roleA: "home", teamAName: "Test Bears", teamBName: "Mock Wolves", eventDateMs: t0 - 9e5, capturedAtMs: t0 - 36e5, markets: [{ id: "m1", marketKey: "p1", side: "UNDER", line: 1.5, result: "WIN", actualValue: 1 }, { id: "m2", marketKey: "p1", side: "UNDER", line: 2.5, result: "WIN", actualValue: 2 }] };
  st.batches.push(batch); const comp = hockeyEventToCompetition(srMatchToHockeyEvent(end)); window.ihALSettleFromCompetition("501", comp, true); out.learn = batch.markets.map((m) => m.result + ":" + m.actualValue); out.learnAgain = window.ihALSettleFromCompetition("501", comp, true);
  g_ihFinalAsked.clear(); const old = (id, days) => pick("p1", "UNDER", 1.5, { eventId: id, eventDate: new Date(real() - days * 864e5).toISOString(), resultStatus: "win", settlementSource: "api_period" }); out.ask = ihEarlyToCheck([old("a", 1), old("b", 30), old("c", 0.05)], real()).map((p) => p.eventId);
  Date.now = real; return out;
});
ok("zeros for later periods: nothing settles in the first period", R.zeros.every((x) => x.endsWith("pending")), R); ok("the face-off is not the end of a period", R.faceoff.every((x) => x.endsWith("pending")), R.faceoff);
ok("the first break: one read only remembers, the second settles the period, the game waits", R.break1.every((x) => x.endsWith("pending")) && R.break2.join() === "p1:win,ft:pending", [R.break1, R.break2]);
ok("a corrected period score waits for another read and then counts", R.changed[0] === "p1:pending" && R.changed2[0] === "p1:loss", [R.changed, R.changed2]);
ok("the final corrects a wrong early result, one set by hand stays", R.final.join() === "p1:loss,p1:loss" && R.src === "api", R.final); ok("the learner's early result is corrected too, a right one is not written again", R.learn.join() === "LOSS:2,WIN:2" && R.learnAgain === false, [R.learn, R.learnAgain]);
ok("only games of the last week that must be over are asked for again", R.ask.join() === "a", [R.ask, R.league]); ok("no error on the page", errors.length === 0, errors.slice(0, 3));
await browser.close(); console.log("Early settlement tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
