/* Browser regression: the meetings (up to ten) and the last ten games are really read in every single market, from the raw games to the answer, by the owner's order of 23 Dec 2026.
   Six of ten behind the pick is enough, five is not; without meetings the form decides alone; a market of one team asks that team only. Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof ih710Check === "function" && !!window.engineRule, null, { timeout: 60000 });
/* every market: [name, line, sides asked]; run(meetings behind the pick or null for none, of team A, of team B) says whether the pick stays */
const R = await page.evaluate(() => {
  const day = 864e5, now = Date.now(), sum = (l) => l.reduce((x, y) => x + y, 0), good = { a: [2, 2, 2], b: [1, 1, 1] }, bad = { a: [0, 0, 0], b: [0, 0, 0] }; ih710CutoffMs = () => now; ih710H2HFromMs = () => now - 400 * day;
  /* behind the pick: A 6, B 3; against it: 0 to 0, and 0 to 1 at the end */
  const met = (k) => (k === null ? [] : Array.from({ length: 10 }, (_, i) => { const g = i < k ? good : bad; return { id: "m" + i, ts: now - (i + 1) * 9 * day, aFT: sum(g.a), bFT: sum(g.b), aReg: sum(g.a), bReg: sum(g.b), regA: sum(g.a), regB: sum(g.b), finalA: sum(g.a), finalB: sum(g.b) + (i < k ? 0 : 1), overtime: i >= k, aQ: g.a, bQ: g.b }; }));
  const own = (k, t) => ({ overall: { gameRows10: Array.from({ length: 10 }, (_, i) => { const g = i < k ? good : bad, m = t === "A" ? g.a : g.b, o = t === "A" ? g.b : g.a, x = i < k ? 0 : 1; return { date: new Date(now - (i + 1) * 3 * day).toISOString(), myFT: sum(m), oppFT: sum(o), finalMyFT: sum(m) + (t === "B" ? x : 0), finalOppFT: sum(o) + (t === "A" ? x : 0), overtime: i >= k, periods: { mine: m, opp: o } }; }) } });
  const M = [["ft", 5.5, "AB"], ["team_a", 2.5, "A"], ["team_b", 1.5, "B"], ["p1", 1.5, "AB"], ["p2", 1.5, "AB"], ["p3", 1.5, "AB"], ["p1_team_a", 0.5, "A"], ["p1_team_b", 0.5, "B"], ["winner_total", 5.5, "AB"], ["handicap", -1.5, "AB"], ["winner", 0, "AB"]];
  const run = (k, line, m, a, b) => { window.__h2hGateRows = met(m); window.__h2hEntryCache = []; AppState.context = Object.assign({}, AppState.context, { data: { A: own(a, "A"), B: own(b, "B") } }); return ih710Check(k, line, k === "handicap" || k === "winner" ? "TEAM A" : "OVER") === ""; };
  const count = (k) => { window.__h2hGateRows = met(6); const l = k === "handicap" || k === "winner" ? ih710H2HMargins() : window.ih710.h2h(k === "winner_total" ? "ft" : k); return l ? l.length : 0; };
  return M.map(([k, line, sides]) => { const all = run(k, line, 6, 6, 6), a = run(k, line, 6, 5, 6), b = run(k, line, 6, 6, 5); return [k, all === true, count(k), run(k, line, 5, 6, 6) === false, a === !/A/.test(sides), b === !/B/.test(sides), run(k, line, null, 6, 6) === true, run(k, line, null, 0, 0) === false]; });
});
for (const [k, all, n, met, a, b, never, no] of R) { ok(k + ": six of ten everywhere, the pick stays", all, all); ok(k + ": ten meetings are read", n === 10, n); ok(k + ": the meetings stop it at five of ten", met); ok(k + ": the form of the right teams stops it at five of ten", a && b, [a, b]); ok(k + ": without meetings the form decides alone", never && no, [never, no]); }
ok("every market of the engine was looked at", R.length === 11, R.length); ok("no page errors", errors.length === 0, errors.slice(0, 3)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " meetings in every market: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
