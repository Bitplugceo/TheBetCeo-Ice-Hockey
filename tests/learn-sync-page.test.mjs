import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* IH-LEARN-SYNC-V1 page side: the app downloads the learner records the worker has and it lacks, uploads its own, and a
   record deleted here becomes a tombstone on the worker. The worker is a fake in this test (synthetic records only);
   every other request is aborted. Run: node tests/learn-sync-page.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const now = Date.now();
const rec = (id, o) => Object.assign({ id, league: "nhl", eventId: "sr:" + id, eventKey: "nhl|" + id, eventDateMs: now - 3 * 3600e3, capturedAtMs: now - 6 * 3600e3, teamAName: "A" + id, teamBName: "B" + id,
  markets: [{ id: id + ":ft", marketKey: "ft", line: 5.5, side: "OVER", edge: 0.6, baseThreshold: 0.4, gateClass: "PLAY", pick: "Over 5.5", result: null }] }, o || {});
const server = { b: new Map([["S1", rec("S1")], ["S2", rec("S2")]]), up: { S1: now - 1000, S2: now - 1000 }, posts: [], deletes: [], tombs: [] };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(serverSaysUnlocked, true);
await page.route("**/*", async (r) => {
  const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (!/workers\.dev/.test(u)) return r.abort();
  const url = new URL(u), m = r.request().method(), J = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  if (url.pathname === "/ih/health") return J({ ok: true, caps: { learnSync: true } });
  if (url.pathname === "/lock/v1/check") return J({ ok: true, configured: false, valid: true });
  if (url.pathname === "/learn-sync/v1/batches" && m === "GET") {
    if (!url.searchParams.get("user")) return r.fulfill({ status: 400, body: "{}" });
    if (url.searchParams.get("list")) return J({ ok: true, ids: Array.from(server.b.keys()), up: server.up, tombs: server.tombs });
    const ids = String(url.searchParams.get("ids") || "").split(",");
    return J({ ok: true, rows: ids.map((id) => server.b.get(id)).filter(Boolean) });
  }
  if (url.pathname === "/learn-sync/v1/batches" && m === "POST") {
    const ct = r.request().headers()["content-type"] || ""; const j = JSON.parse(r.request().postData() || "{}");
    server.posts.push({ ct, n: (j.rows || []).length }); (j.rows || []).forEach((x) => { server.b.set(x.id, x); server.up[x.id] = Date.now(); });
    return J({ ok: true, stored: (j.rows || []).length, skipped: 0 });
  }
  if (url.pathname === "/learn-sync/v1/delete" && m === "POST") { const j = JSON.parse(r.request().postData() || "{}"); server.deletes.push(...(j.ids || [])); return J({ ok: true, deleted: (j.ids || []).length }); }
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(4000);
const R = await page.evaluate(async () => {
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 40 && !window.ihRemoteLearner.on(); i++) await sleep(250);
  out.on = window.ihRemoteLearner.on();
  out.pull = await window.ihRemoteLearner.pull();
  const st = window.ihALGetState();
  out.have = st.batches.map((b) => b.id).filter((id) => /^S/.test(id)).sort();
  /* the second pull downloads nothing new */
  out.pull2 = await window.ihRemoteLearner.pull();
  return out;
});
ok("sync is on once the worker says learnSync", R.on === true, JSON.stringify(R));
ok("first pull downloads the 2 worker records", R.pull && R.pull.added === 2 && R.have.join() === "S1,S2", JSON.stringify(R));
ok("second pull downloads nothing", R.pull2 && R.pull2.wanted === 0, JSON.stringify(R.pull2));
/* a settled copy on the worker fills in the result */
server.b.set("S1", rec("S1", { markets: [{ id: "S1:ft", marketKey: "ft", line: 5.5, side: "OVER", edge: 0.6, baseThreshold: 0.4, gateClass: "PLAY", pick: "Over 5.5", result: "WIN", actualValue: 7, settledAt: new Date().toISOString() }] }));
server.up.S1 = Date.now() + 5;
const R2 = await page.evaluate(async () => {
  const p = await window.ihRemoteLearner.pull();
  const b = window.ihALGetState().batches.find((x) => x.id === "S1");
  return { p, result: b && b.markets[0].result };
});
ok("a record written again since (settled) is downloaded and its result merged", R2.result === "WIN" && R2.p.results === 1, JSON.stringify(R2));
/* a record made on this device goes up */
const R3 = await page.evaluate(async () => {
  window.ihRemoteLearner.test.save({ id: "L1", league: "nhl", eventId: "sr:L1", eventKey: "nhl|L1", eventDateMs: Date.now() + 3600e3, capturedAtMs: Date.now(), markets: [{ id: "L1:ft", marketKey: "ft", line: 5.5, side: "UNDER", edge: -0.5, pick: "NO PLAY" }] });
  return await window.ihRemoteLearner.drain(15000);
}).catch((e) => ({ error: String(e) }));
ok("a local record is uploaded (text/plain, no preflight)", server.b.has("L1") && server.posts.length >= 1 && /text\/plain/.test(server.posts[0].ct) && R3.left === 0, JSON.stringify({ R3, posts: server.posts }));
/* delete -> tombstone on the worker */
const R4 = await page.evaluate(async () => { try { await window.ihRemoteLearner.test.del(["S2"]); await new Promise((r) => setTimeout(r, 500)); return window.ihALGetState().batches.some((b) => b.id === "S2") ? "still here" : "ok"; } catch (e) { return String(e); } });
ok("deleting a record removes it here and sends a tombstone", R4 === "ok" && server.deletes.indexOf("S2") >= 0, R4 + " " + JSON.stringify(server.deletes));
/* the worker's tombstone list removes a record on another device */
server.tombs = ["S1"]; server.b.delete("S1");
const R5 = await page.evaluate(async () => { await window.ihRemoteLearner.pull(); return window.ihALGetState().batches.some((b) => b.id === "S1"); });
ok("a record deleted on another device (tombstone) is removed here", R5 === false);
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
