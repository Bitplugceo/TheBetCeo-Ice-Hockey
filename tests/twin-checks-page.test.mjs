import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* LOCKED NOTE #1160 (LOCKED #1160): A day that could not be loaded keeps its own message. */
/* LOCKED NOTE #1181 (LOCKED #1181): issue 259, LOCKED NOTE #1188 (LOCKED #1188): issue 639, LOCKED NOTE #1189 (LOCKED #1189): issue 640, LOCKED NOTE #1207 (LOCKED #1207): issue 819, LOCKED NOTE #1208 (LOCKED #1208): issue 820, LOCKED NOTE #1228 (LOCKED #1228): issue 1312, LOCKED NOTE #1240 (LOCKED #1240): issue 1489, LOCKED NOTE #1241 (LOCKED #1241): issue 1490, LOCKED NOTE #1244 (LOCKED #1244): issue 1812, LOCKED NOTE #1245 (LOCKED #1245): issue 1813, LOCKED NOTE #1270 (LOCKED #1270): issue 2330. Fixed for good, see LOCKED-NOTES.md. */
/* What was wrong in basketball and stood in this engine too: the letters beside the league list, the texts in dark mode, the chance in a copied slip, a day change during a run, a match list that
   does not load, labels that do not open their box. Made-up data, nothing leaves the page. The same text in hockey, American football, baseball and tennis. */
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(import.meta.url)("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const file = new URL("../index.html", import.meta.url), src = fs.readFileSync(file, "utf8"), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 393, height: 800 } }), errors = [];
page.on("pageerror", (e) => errors.push(String(e && e.message))); page.on("dialog", (d) => d.dismiss().catch(() => {}));
await page.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); return u.includes("/lock/v1/") ? r.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*" }, contentType: "application/json", body: '{"ok":true,"configured":false,"locked":false}' }) : r.abort(); });
await page.addInitScript(serverSaysUnlocked, true); await page.goto(file.href); await page.waitForFunction(() => window.IHAutoParlay || window.TTAutoParlay || window.BBAutoParlay); await page.waitForTimeout(1200);
await page.evaluate(() => { const o = document.getElementById("engineLockOverlay"); if (o) o.remove(); window.AP = window.IHAutoParlay || window.TTAutoParlay || window.BBAutoParlay; });

let r = await page.evaluate(() => {
  const best = { marketKey: "tg", marketLabel: "Total", pick: "OVER 5.5", line: 5.5, win: 0.71, grade: "B", side: "over" };
  try { return (AP.parlayText([{ key: "k", home: "A", away: "B", league: "x", eventDate: new Date().toISOString(), best, cal: { p: 0.66, raw: 0.71 } }], "x").match(/\d+%/g) || []).slice(0, 2); } catch (e) { return String(e); }
});
ok("the copied slip shows the win chances of the table", JSON.stringify(r) === '["71%","66%"]', r);
{ const t = await page.evaluate(() => { const st = (p, line, side) => ({ marketKey: "tg", market: "Total", marketLabel: "Total", pick: p, line, win: 0.71, grade: "B", side }), at = new Date(); at.setHours(18, 30, 0, 0); window.__at = at; return AP.parlayText([{ key: "k", home: "Alpha", away: "Beta", league: "Made Up League", eventDate: at.toISOString(), best: st("OVER 5.5", 5.5, "over"), cal: { p: 0.66, raw: 0.71 } }], "x"); });
  const l = t.split("\n"); ok("#1812 the copied slip names the match, the league, the time, the market and the pick with its line", l.length === 4 && /1 leg$/.test(l[0]) && l[1].startsWith("1. ") && /\d\d?:30/.test(l[1]) && l[1].endsWith(" · Made Up League · Alpha vs Beta") && /^\s+Total: OVER 5\.5 · grade B · 71%$/.test(l[2]), l);
  ok("#1489 and all four chances: of the leg, of the slip, of the model and of the stress", (t.match(/\d+%/g) || []).join() === "71%,66%,71%,64%" && /^(Product of legs|All-leg win probability) ≈ 66% /.test(l[3]) && l[3].includes("model 71%") && l[3].includes("stress 64%"), l[3]); }

r = await page.evaluate(() => { const css = [...document.querySelectorAll("style")].map((s) => s.textContent).join("\n"); return { rows: (css.match(/LeagueAZ b\{flex:1 1 0;min-height:0;/g) || []).length, black: (css.match(/#ap(BookSum|MultiX|MultiPanel)\{[^}]*color:#(111|555)/g) || []) }; });
ok("both letter strips share the height, no text of the slip is always black", r.rows === 2 && !r.black.length, r);
r = await page.evaluate(() => { const rules = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch (_e) { return []; } }).filter((x) => x.selectorText && x.style.flexGrow === "1" && /LeagueAZ b$/.test(x.selectorText)).map((x) => x.selectorText); return [...new Set(rules)].sort(); });
ok("#1490 each of the two strips has a rule of its own", r.length === 2 && r[0] !== r[1] && r.includes("#apLeagueAZ b"), r);
/* the texts of the slip on a dark phone, measured as they are drawn: the colour of the letters against what stands behind them */
await page.emulateMedia({ colorScheme: "dark" }); r = await page.evaluate(async () => {
  AP.open(); await new Promise((x) => setTimeout(x, 500)); const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), rgba = (v) => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; }, lum = (p) => { const f = p.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const back = (e) => { for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x), p = rgba(s.backgroundColor); if (s.backgroundImage !== "none") return null; if (p[3] > 200) return p; } return [0, 0, 0, 255]; }, out = [], seen = [];
  for (const e of document.querySelectorAll('#apModal [id^="apBook"], #apModal [id^="apMulti"], #apModal [id^="apSplit"], #apStatus')) { if (/INPUT|SELECT/.test(e.tagName)) continue; const b = back(e); if (!b) continue; const f = rgba(getComputedStyle(e).color), [hi, lo] = [lum(f), lum(b)].sort((a, z) => z - a), k = (hi + 0.05) / (lo + 0.05); seen.push(e.id); if (k < 3) out.push([e.id, f.join(), b.join(), Math.round(k * 10) / 10]); }
  document.getElementById("apClose").click(); return { seen, out }; });
ok("#820 on a dark phone every text of the slip can be read, whatever its colour is called", r.seen.length >= 6 && r.seen.includes("apBookSum") && r.seen.includes("apBookOut") && !r.out.length, r); await page.emulateMedia({ colorScheme: "light" });

r = await page.evaluate(() => [...document.querySelectorAll("label")].filter((l) => (l.htmlFor ? !document.getElementById(l.htmlFor) : !l.querySelector("input,select,textarea")) && !/^Min grade/.test(l.textContent.trim())).map((l) => l.textContent.trim().slice(0, 40)));
ok("a tap on a label opens its box", !r.length, r);
/* every label leads to the box that stands next to it: the nearest one, never one of another field */
r = await page.evaluate(() => { const out = []; let n = 0; for (const l of document.querySelectorAll("label[for]")) { const box = document.getElementById(l.htmlFor); if (!box) continue; n++; let up = l.parentElement, near = null; while (up && !(near = [...up.querySelectorAll("input,select,textarea")].find((x) => l.compareDocumentPosition(x) & 4))) up = up.parentElement; if (l.control !== box || near !== box) out.push([l.textContent.trim().slice(0, 30), l.htmlFor, near && near.id]); } const same = [...document.querySelectorAll("label[for]")].map((l) => l.htmlFor); return { n, out, twice: same.filter((x, i) => same.indexOf(x) !== i) }; });
ok("#1312 a label belongs to the box beside it, not to another one", r.n > 1 && !r.out.length && !r.twice.length, r);

/* the letters jump to the head of their group, also from the end of the list */
r = await page.evaluate(async () => {
  const wait = (ms) => new Promise((x) => setTimeout(x, ms)); AP.open(); await wait(500); document.getElementById("apLeaguesBtn").click(); await wait(900);
  /* no list comes in here, so one is laid down in the same form as the page draws it; the strip, its handlers and the look are those of the page */
  const L0 = document.getElementById("apLeagueList"), Z0 = document.getElementById("apLeagueAZ"); L0.innerHTML = ""; Z0.innerHTML = ""; "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((c) => { const n = "BDKMR".includes(c) ? 12 : 0, z = Z0.appendChild(document.createElement("b")); z.textContent = z.dataset.l = c; if (!n) { z.className = "off"; return; } const h = L0.appendChild(document.createElement("div")); h.className = "aplh"; h.id = "apLL_" + c; h.textContent = c; for (let i = 0; i < n; i++) { const l = L0.appendChild(document.createElement("label")); l.innerHTML = "<input type=checkbox value=t" + c + i + ">"; l.append(c + " league " + i); } });
  const heads = [...document.querySelectorAll('[id^="apLL_"]')], az = [...document.querySelectorAll("#apLeagueAZ b")]; if (heads.length < 4) return { heads: heads.length };
  let list = heads[0].parentElement; while (list && list.scrollHeight <= list.clientHeight + 5) list = list.parentElement; if (!list) return { list: null };
  const h = heads[2], b = az.find((x) => x.textContent.trim() === h.id.slice(5)), go = () => { b.click(); b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: b.getBoundingClientRect().left + 2, clientY: b.getBoundingClientRect().top + 2 })); };
  list.scrollTop = 0; await wait(50); go(); await wait(80); const top = list.scrollTop; list.scrollTop = 1e6; await wait(80); go(); await wait(80); return { top, back: list.scrollTop, heads: heads.length };
});
ok("#259 #639 the list has letters enough and can be scrolled, so that the jump is really tried", r.heads >= 4 && r.top !== undefined, r); ok("a letter leads to the same place from the top and from the end", r.back === r.top && r.top > 0, r);
/* where the letter really lands, by a tap, by a finger that slides down the strip, and by a mouse */
r = await page.evaluate(async () => {
  const wait = (ms) => new Promise((x) => setTimeout(x, ms)), az = document.getElementById("apLeagueAZ"), list = document.getElementById("apLeagueList"), heads = [...list.querySelectorAll('[id^="apLL_"]')], out = {}, mid = (b) => { const q = b.getBoundingClientRect(); return { clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }; }, btn = (h) => az.querySelector('b[data-l="' + h.id.slice(5) + '"]');
  const lands = (h) => { const row = h.nextElementSibling || h, end = list.scrollTop >= list.scrollHeight - list.clientHeight - 2, d = row.getBoundingClientRect().top - list.getBoundingClientRect().top; return end ? "end" : d >= -2 && d <= h.offsetHeight + 12 ? "ok" : "off " + Math.round(d); };
  const touch = (type, b) => { const t = new Touch(Object.assign({ identifier: 1, target: az }, mid(b))); az.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === "touchend" ? [] : [t], changedTouches: [t] })); }, ptr = (type, b) => az.dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, pointerType: "mouse", pointerId: 1 }, mid(b))));
  const some = [heads[1], heads[2], heads[0]]; out.tap = []; for (const h of some) { btn(h).click(); await wait(40); out.tap.push(lands(h)); }
  out.finger = []; touch("touchstart", btn(some[0])); await wait(40); out.finger.push(lands(some[0])); touch("touchmove", btn(some[1])); await wait(40); out.finger.push(lands(some[1])); touch("touchend", btn(some[1])); const at = list.scrollTop; touch("touchmove", btn(some[2])); await wait(40); out.finger.push(list.scrollTop === at);
  out.mouse = []; ptr("pointerdown", btn(some[0])); await wait(40); out.mouse.push(lands(some[0])); ptr("pointermove", btn(some[1])); await wait(40); out.mouse.push(lands(some[1])); ptr("pointerup", btn(some[1])); const at2 = list.scrollTop; ptr("pointermove", btn(some[2])); await wait(40); out.mouse.push(list.scrollTop === at2); return out; });
ok("#819 a tapped letter puts the first league of that letter at the top of the list", r.tap.every((x) => x === "ok" || x === "end") && r.tap.includes("ok"), r.tap);
ok("#2330 a finger that slides over the letters, and a mouse, lead to the same places, and nothing moves after they let go", [r.finger, r.mouse].every((x) => x[2] === true && x.slice(0, 2).every((y) => y === "ok" || y === "end") && x.includes("ok")), r);
ok("the head of a letter is measured where it really stands", src.includes('h.style.position = "static"; var top = h.offsetTop;'));

/* a run without a connection: it says which games are missing, and a day change waits */
r = await page.evaluate(async () => {
  const wait = (ms) => new Promise((x) => setTimeout(x, ms)), st = document.getElementById("apStatus"), S = AP._state ? AP._state() : AP._t ? AP._t.state() : null; if (!S) return null;
  const opt = [...document.getElementById("leagueSelect").options].map((o) => o.value).find(Boolean) || "ih_132"; S.cfg.leagues = [opt]; document.getElementById("apStart").disabled = false; document.getElementById("apStart").click(); const ran = /Running/.test(document.getElementById("apStart").textContent); const day = S.cfg.day, m = [...document.querySelectorAll("#apDayMenu button")].pop(); m.click(); const said = st.textContent, kept = S.cfg.day === day;
  for (let i = 0; i < 300 && !/could not be loaded/.test(st.textContent) && document.getElementById("apStart").textContent.includes("Running"); i++) await wait(100); await wait(200); return { ran, said, kept, end: st.textContent };
});
ok("#259 #639 the run is really started here, in every engine", !!r && r.ran === true, r); { r = r || {}; ok("a day change during a run is answered", /Wait until this run is finished/.test(r.said) && r.kept, r); ok("#1813 #640 the run that could not load a match list says so on the screen, with the name of the league, once", /^(Error: |.*⚠ )Games of (?!undefined)\S.* could not be loaded, tap Build my slip again/.test(r.end || "") && (r.end.match(/could not be loaded/g) || []).length === 1, r); }
ok("a match list that does not load is told, never taken for an empty day", src.includes('" could not be loaded, tap Build my slip again"') && (src.match(/\(ctx\.lastErr \? " · ⚠ " \+ esc\(ctx\.lastErr\) : ""\)/g) || []).length === 2);
ok("no error of the page", !errors.length, errors.slice(0, 3));
await browser.close(); console.log((fail ? "FAIL" : "PASS") + " what basketball had too: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
