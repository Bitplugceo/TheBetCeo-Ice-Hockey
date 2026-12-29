/* LOCKED NOTE #117 (LOCKED #117): the script that is tested here is the one that runs. Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTE #1194 (LOCKED #1194): issue 681, LOCKED NOTE #1222 (LOCKED #1222): issue 1296, LOCKED NOTE #1233 (LOCKED #1233): issue 1361, LOCKED NOTE #1248 (LOCKED #1248): issue 1852, LOCKED NOTE #1266 (LOCKED #1266): issue 2194. Fixed for good, see LOCKED-NOTES.md. */
/* The PIN screen: two tabs, a double tap, an empty field, a slow first check and a server that cannot check a PIN. Runs the real lock code alone. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "node:fs";
const src = fs.readFileSync(new URL("../tools/engine-lock.client.js", import.meta.url), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x !== undefined ? " — " + JSON.stringify(x) : "")); } };
{ const own = (t) => t.replace(/^.*LOCKED NOTE #.*\n/gm, "").trim(); ok("the page runs this same script", fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/^.*LOCKED NOTE #.*\n/gm, "").includes(own(src))); }
const browser = await chromium.launch(), ctx = await browser.newContext(), errors = [], H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" };
let good = "t2", unlocks = [], answer = null, slow = 0, dataCalls = [];
await ctx.route("**/*", async (r) => {
  const u = new URL(r.request().url()), J = (o, s) => r.fulfill({ status: s || 200, headers: H, contentType: "application/json", body: JSON.stringify(o) });
  if (u.host === "page.test") return r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: "<body><p id=app>app</p><script>window.ENGINE_LOCK_CFG={base:'https://w.test',key:'K',title:'T'}</script><script>" + src + "</script></body>" });
  if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
  if (u.pathname === "/lock/v1/check") { const t = u.searchParams.get("token"); if (slow) await new Promise((x) => setTimeout(x, slow)); return J({ ok: true, configured: true, valid: t === good }); }
  if (u.pathname === "/lock/v1/unlock") { unlocks.push(JSON.parse(r.request().postData()).pin); await new Promise((x) => setTimeout(x, 200)); return answer ? J(answer[0], answer[1]) : J({ ok: true, configured: true, token: good, exp: Date.now() + 36e5 }); }
  dataCalls.push(u.searchParams.get("lk")); return u.searchParams.get("lk") === good ? J({ ok: true, data: 1 }) : J({ ok: false, error: "pin_required" }, 401);
});
const shown = (p) => p.evaluate(() => { const o = document.getElementById("engineLockOverlay"); return !!o && !o.classList.contains("hidden"); });
const until = async (f, ms = 8000) => { for (const t = Date.now(); ; await new Promise((r) => setTimeout(r, 25))) { if (await f().catch(() => false)) return true; if (Date.now() - t > ms) return false; } };
const err = (p) => p.evaluate(() => document.getElementById("engineLockError").textContent);
const open = async (tok) => { const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(String(e && e.message))); await p.addInitScript((t) => { if (t && !sessionStorage.x) { sessionStorage.x = 1; const put = () => localStorage.setItem("K", JSON.stringify({ token: t, exp: Date.now() + 36e5 })); for (let i = 400; ; i--) { try { put(); break; } catch (err) { if (i < 0) throw err; localStorage.removeItem("OTHER_" + i); } } /* an unlock from before the phone was full (tests/full-phone.cjs) */ } }, tok); await p.goto("https://page.test/"); await p.waitForTimeout(250); return p; };
/* two tabs: this tab holds an old unlock, the other tab got a new one */
let p = await open("t2"); ok("a valid unlock opens the engine", !(await shown(p)));
await p.evaluate(() => fetch("https://w.test/x").then((r) => r.json())); good = "t3";
await p.evaluate(() => localStorage.setItem("K", JSON.stringify({ token: "t3", exp: Date.now() + 36e5 })));
const d = await p.evaluate(() => fetch("https://w.test/x").then((r) => r.json()));
ok("the other tab's new unlock is taken, no PIN screen", d.data === 1 && !(await shown(p)) && (await p.evaluate(() => JSON.parse(localStorage.getItem("K")).token)) === "t3", d);
await p.close();
/* empty field, double tap */
p = await open("old"); await p.evaluate(() => localStorage.removeItem("K")); await p.reload(); ok("#1361 without an unlock the PIN screen comes up, however slow the phone is", await until(() => shown(p))); ok("without an unlock the PIN screen is up", await shown(p));
unlocks = []; await p.click("#engineLockBtn"); ok("an empty field sends nothing and says why", unlocks.length === 0 && /4 to 8 digits/.test(await err(p)));
answer = [{ ok: false, configured: true, wrong: true, triesLeft: 3 }, 403]; await p.fill("#engineLockInput", "9999"); await p.evaluate(() => { const b = document.getElementById("engineLockBtn"); b.click(); b.click(); }); await until(async () => /Wrong PIN/.test(await err(p))); await p.waitForTimeout(300); /* time for a second try */
ok("a double tap costs one try", unlocks.length === 1 && /Wrong PIN/.test(await err(p)), unlocks);
answer = [{ ok: false, configured: true, error: "lock_guard_unavailable" }, 503]; await p.fill("#engineLockInput", "1234"); await p.click("#engineLockBtn"); await until(async () => /check your PIN/.test(await err(p)));
ok("a server that cannot check is not called a wrong PIN", /can't check your PIN right now/.test(await err(p)), await err(p));
answer = null; await p.fill("#engineLockInput", "1234"); await p.click("#engineLockBtn"); await until(async () => !(await shown(p))); ok("the right PIN opens the engine", !(await shown(p))); ok("#681 each PIN went to the server exactly as it was typed, and nothing else", unlocks.join() === "9999,1234,1234", unlocks); await p.close();
/* the first check answers late, after the PIN was already given */
good = "t9"; slow = 1200; p = await open("t-old"); await p.evaluate(() => window.engineRelock()); await p.fill("#engineLockInput", "1234"); await p.click("#engineLockBtn"); await p.waitForTimeout(1500);
ok("a late answer about the old unlock does not undo the new one", !(await shown(p)) && (await p.evaluate(() => window.__engineLock.token())) === "t9");
/* weak tests of the list, part 39 */
/* an unlock that the phone still holds, but the server no longer takes */
{ slow = 0; good = "t20"; dataCalls = []; let q = await open("t-gone"); await q.waitForTimeout(300); const up = await shown(q), kept = await q.evaluate(() => localStorage.getItem("K")); q.evaluate(() => { window.__x = 0; fetch("https://w.test/x").then(() => { window.__x = 1; }, () => { window.__x = 2; }); }); await q.waitForTimeout(600);
  ok("#1852 an unlock the server refuses at the start: the PIN screen comes, the old one is thrown away and nothing is asked with it", up && kept === null && dataCalls.length === 0 && (await q.evaluate(() => window.__x)) === 0, [up, kept, dataCalls]);
  const say = async (a, pin) => { answer = a; await q.fill("#engineLockInput", pin); await q.click("#engineLockBtn"); await q.waitForTimeout(450); return [await err(q), await q.inputValue("#engineLockInput"), await shown(q)]; }, W = (o, s) => [Object.assign({ ok: false, configured: true }, o), s], got = [await say(W({ wrong: true, triesLeft: 2 }, 403), "1111"), await say(W({ wrong: true }, 403), "1112"), await say(W({ wrong: true, locked: true, retryInMs: 61500 }, 429), "1113"), await say(W({ retryInMs: 900 }, 429), "1114"), await say([{}, 429], "1115"), await say([{}, 502], "1116"), await say(W({ error: "pin_not_4_to_8_digits" }, 500), "1117"), await say(W({ error: "not_the_engines_page" }, 403), "1118")];
  const want = [/^Wrong PIN \(2 tries before a wait\)$/, /^Wrong PIN$/, /^Too many wrong PINs — try again in 62s$/, /^Too many wrong PINs — try again in 1s$/, /^Server is rate-limited — wait a minute and press Unlock again$/, /^Can't reach the lock server — check your connection and try again$/, /^The PIN saved on the server is not 4 to 8 digits\./, /^The PIN works only on the engine's own page\..* This page is page\.test$/];
  ok("#2194 each kind of no has its own words: tries left, the wait in seconds, too many questions, no server, a bad saved PIN, another page", got.every((g, i) => want[i].test(g[0]) && g[1] === "" && g[2] === true), got);
  unlocks = []; answer = null; await say(null, "87654321"); await q.waitForFunction(() => window.__x !== 0, null, { timeout: 5000 }).catch(() => {}); ok("#681 eight digits go out as they are, and the question that waited is answered then", unlocks.join() === "87654321" && !(await shown(q)) && dataCalls.join() === "t20" && (await q.evaluate(() => window.__x)) === 1, [unlocks, dataCalls]); await q.close(); }
ok("#1296 no error of the page in all of this", !errors.length, errors.slice(0, 3));
await browser.close(); console.log("lock screen: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
