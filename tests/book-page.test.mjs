import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* LOCKED NOTE #1186 (LOCKED #1186): issue 620, LOCKED NOTE #1193 (LOCKED #1193): issue 666, LOCKED NOTE #1218 (LOCKED #1218): issue 1120, LOCKED NOTE #1221 (LOCKED #1221): issue 1264, LOCKED NOTE #1264 (LOCKED #1264): issue 2172. Fixed for good, see LOCKED-NOTES.md. */
/* Booking a slip (the owner's order of 23 Dec 2026): a line that has moved is booked on the line of now and named, a game is left out only when nothing of its market fits, and one refused leg
   does not stop the others. The page's own code runs over a made-up line list; nothing leaves the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 1200))); } };
const browser = await chromium.launch(), page = await browser.newPage(), errors = [], sent = [], KO = Math.floor(Date.now() / 1000) * 1000 + 5 * 36e5; let bad = () => false;
page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(serverSaysUnlocked, true);
await page.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); if (u.includes("/lock/v1/check")) return r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json", body: JSON.stringify({ ok: true, configured: false }) }); if (!u.includes("/sporty/book")) return r.abort();
  const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
  const S = JSON.parse(r.request().postData()).selections; sent.push(S); return S.some(bad) ? r.fulfill({ status: 422, headers: H, contentType: "application/json", body: JSON.stringify({ ok: false, error: "invalid event data, no market there", reason: "selection_not_found", bizCode: 19000 }) }) : r.fulfill({ status: 200, headers: H, contentType: "application/json", body: JSON.stringify({ ok: true, data: { shareCode: "CODE01" } }) }); });
await page.goto("file://" + new URL("../index.html", import.meta.url).pathname); await page.waitForTimeout(2500);
const NAMES = {"7001": ["Bears", "Wolves"], "7002": ["Kings", "Falcons"], "7003": ["Sharks", "Rangers"], "7004": ["Tigers", "Pelicans"], "7005": ["Comets", "Otters"], "7009": ["Ravens", "Lynx"]};
await page.evaluate(({ KO, NAMES }) => {
  const T = window.IHAutoParlay._book, run = async (games) => { const pf = T.preflightLegs(games), skipped = pf.skipped, a = await T.validateLegs(pf.candidates, skipped); let b = { legs: [], moved: [] }; if (a.length) try { b = await T.bookSafe(a, skipped, null); } catch (e) { b.err = String(e); } return { code: b.code, err: b.err, legs: b.legs.map((v) => [v.game.home, v.book.specifier, v.book.outcomeId].join(" ")), moved: b.moved, skipped }; };
  const m = (l, main) => ({ id: "225", specifier: "total=" + l, status: 0, cbMain: !!main, cbKey: "k", desc: "Total", outcomes: [{ id: "12", desc: "Over " + l, isActive: 1 }, { id: "13", desc: "Under " + l, isActive: 1 }] });
  const E = (id, ls, sb) => ({ eventId: String(id), provider: "cloudbet", sbEventId: sb ? "sr:match:" + sb : "", homeTeamName: NAMES[id][0], awayTeamName: NAMES[id][1], estimateStartTime: KO, status: 0, matchStatus: "Not start", __at: Date.now(), markets: ls });
  _ihSpListCache = { at: Date.now(), complete: true, events: [E("7001", [m(5.5, 1), m(6.5)], "9001"), E("7002", [m(6.5, 1), m(7.5)], "9002"), E("7003", [m(8.5, 1)], "9003"), E("7004", [m(5.5, 1)], ""), E("7005", [m(4.5, 1), m(3.5)], "9005")] }; ihSportyGetList = async () => _ihSpListCache;
  window.__run = run; window.__G = (id, side, line, own, spec, value) => ({ key: "k" + id, value: value || "sr:match:" + id, home: NAMES[id][0], away: NAMES[id][1], league: "nhl", eventDate: new Date(KO).toISOString(), best: { marketKey: "ft", side: "", pick: side + " " + line, line, projection: own, win: 0.6, book: spec ? { eventId: "sr:match:" + id, marketId: "225", specifier: spec, outcomeId: side === "OVER" ? "12" : "13" } : { eventId: "", marketId: "", specifier: "", outcomeId: "" } } });
}, { KO, NAMES });
let R = await page.evaluate(() => __run([__G("7001", "OVER", 5.5, 7.2, "total=5.5"), __G("7002", "OVER", 5.5, 7.2, "total=5.5"), __G("7003", "OVER", 5.5, 7.2, "total=5.5"), __G("7004", "UNDER", 5.5, 4), __G("7009", "UNDER", 5.5, 4, "total=5.5")]));
const slip = (S) => (S || []).map((s) => [String(s.eventId).replace("sr:match:", ""), s.marketId, s.specifier, s.outcomeId].join(" "));
ok("#620 one slip went out, and it holds the right match, market, line and side of every leg and nothing else", sent.length === 1 && slip(sent[0]).join(";") === "9001 225 total=5.5 12;9002 225 total=6.5 12;7004 225 total=5.5 13" && R.legs.length === sent[0].length && R.legs.every((x, i) => slip(sent[0])[i].endsWith(x.split(" ").slice(-2).join(" "))), sent);
ok("#1264 #2172 exactly the legs that moved are named as moved, with the old and the new line", R.moved.join(";") === "Kings vs Falcons: OVER 5.5 → OVER 6.5", R.moved);
ok("#1264 and what is left out is named with its own reason", /^Sharks vs Rangers \(line 5\.5 is gone and no other line of this market fits our own number\);Ravens vs Lynx \(not in the line list \(started or taken off\)\)$/.test(R.skipped.join(";")), R.skipped);
ok("the line that stands is booked as it is", R.legs.includes("Bears total=5.5 12"), R);
ok("a total that moved is booked on the main line of now", R.legs.includes("Kings total=6.5 12") && R.moved.some((t) => /OVER 5\.5 → OVER 6\.5/.test(t)), R);
ok("a pick without a saved selection is looked up", R.legs.includes("Tigers total=5.5 13"), R);
ok("a line beyond the engine's own number, or a game that is gone, is left out and named", R.code === "CODE01" && R.legs.length === 3 && R.skipped.length === 2 && /Sharks/.test(R.skipped.join()) && /Ravens/.test(R.skipped.join()), R);
const s4 = sent[0].find((s) => /7004$/.test(s.eventId)), s1 = sent[0].find((s) => /9001$/.test(s.eventId));
ok("only a number SportyBet gave is sent as SportyBet's own; another one goes with the teams and the start", s1 && s1.sr === true && s4 && s4.sr === false && s4.home === "Tigers" && s4.away === "Pelicans" && s4.start === KO, sent[0]);
bad = (s) => s.specifier === "total=4.5"; sent.length = 0;
R = await page.evaluate(() => __run([__G("7001", "OVER", 5.5, 7.2, "total=5.5"), __G("7005", "OVER", 4.5, 7.2, "total=4.5")]));
ok("a refused leg is tried on the next line of its market", R.code === "CODE01" && R.legs.includes("Comets total=3.5 12") && R.legs.includes("Bears total=5.5 12") && R.skipped.length === 0, R);
ok("#666 #1120 the code holds these two legs and no third one, and the leg that was changed is named with its old and new line", R.legs.length === 2 && R.moved.join() === "Comets vs Otters: OVER 4.5 → OVER 3.5", R);
ok("#620 the slip that was refused, a search for the leg that is to blame, and one good slip: what stands on the code is what was sent last", sent.length === 3 && slip(sent[0]).join(";") === "9001 225 total=5.5 12;9005 225 total=4.5 12" && slip(sent[1]).length === 1 && slip(sent[2]).join(";") === "9001 225 total=5.5 12;9005 225 total=3.5 12", sent.map(slip));
ok("no page errors", errors.length === 0, errors); await browser.close(); console.log("booking: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
