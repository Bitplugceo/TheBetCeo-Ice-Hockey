/* RESULTS-VIEW-V1: the 📊 icon in the Tracked Picks header opens a hidden Results table (Won/Lost/Pending, one main
   pick per game plus its backups, actual result, grade) that can be filtered to chosen leagues. Test data only. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 400, height: 860 } });
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 3600e3 })); } catch (_e) {} });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(5000);
const real = await page.evaluate(() => { try { return { n: window.ResultsView._build().length, ok: true }; } catch (e) { return { ok: false, e: String(e) }; } });
ok("reads the real tracked-picks pool without error", real.ok, JSON.stringify(real));
ok("the 📊 icon is in the Tracked Picks header", await page.evaluate(() => !!document.querySelector("#trackerModal .tracker-head-actions #trackerResultsBtn")));
ok("the Results table is hidden until the icon is tapped", await page.evaluate(() => getComputedStyle(document.getElementById("rvOverlay")).display === "none"));
await page.evaluate(() => {
  const d = new Date(); d.setHours(19, 0, 0, 0); const t = d.toISOString(), y = new Date(d.getTime() - 864e5).toISOString();
  const P = (o) => Object.assign({ resultStatus: "pending", confidenceGrade: "B", edgePct: 2 }, o);
  window.getCanonicalTrackedPicksPool = () => [
    P({ winProbability: 0.82, eventId: "e1", league: "nhl", homeTeam: "Boston", awayTeam: "Toronto", eventDate: t, marketKey: "team_b", marketName: "Team B Total", predictionText: "TEAM B OVER 2.5", lineAtPick: 2.5, resultStatus: "win", actualScore: "2-4", confidenceGrade: "A", edgePct: 6 }),
    P({ winProbability: 0.81, eventId: "e1", league: "nhl", homeTeam: "Boston", awayTeam: "Toronto", eventDate: t, marketKey: "p1", marketName: "1st Period Total", predictionText: "OVER 1.5", lineAtPick: 1.5, resultStatus: "win", actualScore: "2" }),
    P({ winProbability: 0.75, eventId: "e1", league: "nhl", homeTeam: "Boston", awayTeam: "Toronto", eventDate: t, marketKey: "handicap", marketName: "Handicap", predictionText: "AWAY +1.5", lineAtPick: 1.5, resultStatus: "win", actualScore: "2-4" }),
    P({ winProbability: 0.6, eventId: "e2", league: "shl", homeTeam: "Frolunda", awayTeam: "Skelleftea", eventDate: t, marketKey: "ft", marketName: "Full Time Total", predictionText: "UNDER 5.5", lineAtPick: 5.5, resultStatus: "loss", actualScore: "4-3" }),
    P({ eventId: "e9", league: "shl", homeTeam: "Oldgame", awayTeam: "Skelleftea", eventDate: y, marketKey: "ft", marketName: "Full Time Total", predictionText: "UNDER 5.5", lineAtPick: 5.5, resultStatus: "loss", actualScore: "4-3" }),
    P({ winProbability: 0.9, eventId: "e3", league: "shl", homeTeam: "Lulea", awayTeam: "Farjestad", eventDate: t, marketKey: "ft", marketName: "Full Time Total", predictionText: "OVER 4.5", lineAtPick: 4.5 }),
    P({ eventId: "e4", league: "shl", homeTeam: "X", awayTeam: "Y", eventDate: t, marketKey: "ft", predictionText: "NO PLAY" })
  ];
});
await page.evaluate(() => document.getElementById("trackerResultsBtn").click());
const v = await page.evaluate(() => {
  const ov = document.getElementById("rvOverlay"); const rows = Array.from(ov.querySelectorAll("tbody tr")).map((tr) => Array.from(tr.cells).map((c) => c.textContent.trim()));
  return { shown: getComputedStyle(ov).display !== "none", cards: Array.from(ov.querySelectorAll(".rv-card b")).map((b) => b.textContent), rows };
});
ok("tapping the icon opens the table", v.shown);
ok("Won / Lost / Pending count one main pick per game (no-play left out)", JSON.stringify(v.cards) === '["1","1","1"]', JSON.stringify(v.cards));
const main = v.rows.find((r) => /Boston vs Toronto/.test(r[0])) || [];
ok("main pick: Toronto over 2.5, actual Toronto 4 goals, WON", /Toronto/.test(main[1]) && /2\.5/.test(main[1]) && /^Toronto : 4$/.test(main[2]) && main[3] === "WON", JSON.stringify(main));
ok("main picks only by default (no backups); yesterday's game left out", !v.rows.some((r) => r[0] === "Backup") && !v.rows.some((r) => /Oldgame/.test(r[0])) && v.rows.length === 3, JSON.stringify(v.rows.map((r) => r[0])));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="mode"][data-m="all"]').click());
const va = await page.evaluate(() => { const ov = document.getElementById("rvOverlay"); return { cards: Array.from(ov.querySelectorAll(".rv-card b")).map((b) => b.textContent), rows: Array.from(ov.querySelectorAll("tbody tr")).map((tr) => Array.from(tr.cells).map((c) => c.textContent.trim())) }; });
ok("All picks: backups listed and every pick counted (3 won, 1 lost, 1 pending)", JSON.stringify(va.cards) === '["3","1","1"]', JSON.stringify(va.cards));
const order = v.rows.map((r) => r[0]);
ok("games run by start time, then by the main pick's Win% (Auto Parlay order)", /Lulea/.test(order[0]) && /Boston/.test(order[1]) && /Frolunda/.test(order[2]), JSON.stringify(order));
const iMain = va.rows.findIndex((r) => /Boston vs/.test(r[0]));
ok("backups follow in Win% order (highest first)", va.rows[iMain + 1] && va.rows[iMain + 1][0] === "Backup" && va.rows[iMain + 1][1].indexOf("1st Period Total") === 0, JSON.stringify(va.rows[iMain + 1]));
const bks = va.rows.filter((r) => r[0] === "Backup");
ok("two backups under it: 1st period over 1.5 = 2 goals 1st period, Toronto +1.5 = Toronto won by 2", bks.length === 2 && bks.some((r) => /1\.5/.test(r[1]) && /^1st period : 2$/.test(r[2])) && bks.some((r) => /Toronto/.test(r[1]) && /1\.5/.test(r[1]) && /^Toronto won by 2 : 2 - 4$/.test(r[2])), JSON.stringify(bks));
ok("lost and pending games show LOST / PENDING", v.rows.some((r) => /Frolunda/.test(r[0]) && r[3] === "LOST") && v.rows.some((r) => /Lulea/.test(r[0]) && r[3] === "PENDING"));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="mode"][data-m="main"]').click());
ok("the 🏷️ sits alone in the middle of the Results header", await page.evaluate(() => { const h = document.querySelector("#rvOverlay .rv-head"), t = h.querySelector('[data-rv="ftoggle"]'); const hr = h.getBoundingClientRect(), tr = t.getBoundingClientRect(); return t.textContent.trim() === "🏷️" && Math.abs((tr.left + tr.right) / 2 - (hr.left + hr.right) / 2) < 30; }));
/* league filter */
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="ftoggle"]').click());
const chips = await page.evaluate(() => Array.from(document.querySelectorAll("#rvOverlay .rv-chip")).map((c) => c.textContent));
ok("league chips list every league with its game count", chips.length === 3 && chips[0] === "All leagues (3)" && chips.some((c) => /\(2\)$/.test(c)) && chips.some((c) => /\(1\)$/.test(c)), JSON.stringify(chips));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="lg"][data-lg="nhl"]').click());
const f = await page.evaluate(() => ({ cards: Array.from(document.querySelectorAll("#rvOverlay .rv-card b")).map((b) => b.textContent), games: document.querySelectorAll("#rvOverlay tr.rv-main").length, saved: localStorage.getItem("ih_results_leagues_v1") }));
ok("choosing one league shows only its games and counts", JSON.stringify(f.cards) === '["1","0","0"]' && f.games === 1 && f.saved === '["nhl"]', JSON.stringify(f));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="lg"][data-lg="shl"]').click());
const f2 = await page.evaluate(() => ({ cards: Array.from(document.querySelectorAll("#rvOverlay .rv-card b")).map((b) => b.textContent), games: document.querySelectorAll("#rvOverlay tr.rv-main").length }));
ok("adding a second league shows both", JSON.stringify(f2.cards) === '["1","1","1"]' && f2.games === 3, JSON.stringify(f2));
ok("the league list fills the page below the header", await page.evaluate(() => { const r = document.getElementById("rvLgPanel").getBoundingClientRect(); return r.bottom >= window.innerHeight - 2 && getComputedStyle(document.getElementById("rvLgPanel")).overflowY === "auto"; }));
ok("header: plain Results title, 🏷️ with no box", await page.evaluate(() => { const h = document.querySelector("#rvOverlay .rv-head"), t = h.querySelector(".rv-tag"), cs = getComputedStyle(t); return h.firstElementChild.textContent === "Results" && cs.borderTopWidth === "0px" && cs.backgroundColor === "rgba(0, 0, 0, 0)"; }));
const grid = await page.evaluate(() => { const c = Array.from(document.querySelectorAll("#rvOverlay .rv-grid .rv-chip")).map((b) => Math.round(b.getBoundingClientRect().top)); return { n: c.length, firstRow: c.filter((y) => y === c[0]).length }; });
ok("league chips sit 3 to a row", grid.n === 3 && grid.firstRow === 3, JSON.stringify(grid));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="fclose"]').click());
ok("✕ on the league list hides all the leagues", await page.evaluate(() => !document.querySelector("#rvLgPanel").classList.contains("open") && document.querySelectorAll("#rvOverlay .rv-chip").length === 0));
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="ftoggle"]').click());
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="all"]').click());
await page.evaluate(() => document.querySelector('#rvOverlay [data-rv="close"]').click());
ok("✕ closes it", await page.evaluate(() => getComputedStyle(document.getElementById("rvOverlay")).display === "none"));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " ih-results-view: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
