/* LOCKED NOTE #1416 (LOCKED #1416): The PIN screen can be scrolled on a short screen */
/* The second round, on the real page: the PIN screen (basketball's issue 267). Every request is stopped. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url"; const dir = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 700))); } };
const browser = await chromium.launch();
/* the real PIN screen: a phone without an unlock, held so low that the card does not fit */
const low = await (await browser.newContext({ viewport: { width: 390, height: 180 } })).newPage();
await low.route("**/*", (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); if (u.includes("/lock/v1/")) return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true,"configured":true,"locked":true}' }); return r.abort(); });
await low.goto("file://" + path.join(dir, "..", "index.html")); await low.waitForFunction(() => { const o = document.getElementById("engineLockOverlay"); return o && !o.classList.contains("hidden") && o.querySelector(".engine-lock-input") && getComputedStyle(o).display === "flex"; }, null, { timeout: 40000 }); await low.waitForTimeout(500);
const pin = await low.evaluate(async () => { const wait = () => new Promise((r) => setTimeout(r, 300)), o = document.getElementById("engineLockOverlay"), c = o.querySelector(".engine-lock-card"), b = o.querySelector(".engine-lock-btn"), seen = (e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; };
  const flow = [...o.classList].filter((x) => x.startsWith("v4-")); flow.forEach((x) => o.classList.remove(x)); const own = getComputedStyle(o).overflowY; flow.forEach((x) => o.classList.add(x)); await wait();
  o.scrollTop = 0; scrollTo(0, 0); await wait(); const top = c.getBoundingClientRect().top >= 0; o.scrollTop = 1e4; scrollTo(0, 1e4); await wait(); return [own, top, c.getBoundingClientRect().height > innerHeight, seen(b)]; });
ok("#267 on a short screen the PIN screen can be scrolled from its top to the button", JSON.stringify(pin) === '["auto",true,true,true]', pin);
await browser.close(); console.log("round 2 on the page: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
