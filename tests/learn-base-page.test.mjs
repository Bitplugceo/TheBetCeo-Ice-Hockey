import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* IH-LEARN-BASE-V1 / IH-LEARN-LEGACY-V2 / IH-LEARN-LINES-V1 page side. The whole-slate run restores the learner's base
   (records, learnt settings, which records it has read), downloads only what is new, and saves the base again with
   one run per match. Imported tracker picks count for training (home side and league filled in). The replay check
   does not record a second learner run. The worker is a fake here (synthetic records only); every other request is
   aborted. Run: node tests/learn-base-page.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const now = Date.now(), H = 3600e3;
const mk = (id, line, o) => Object.assign({ id: id + "|ft|0", marketKey: "ft", line: line, side: "OVER", edge: 0.4, gateClass: "THRESHOLD_BLOCK", decision: "NO PLAY", pick: "NO PLAY", result: null }, o || {});
const run = (id, cap, line, o) => Object.assign({ id, league: "ih_234", eventId: "900001", eventKey: "900001", eventDateMs: now - 30 * H, capturedAtMs: cap,
  eventDateVerified: true, eventIdVerified: true, eventIdentityVerified: true, roleA: "home", homeTeam: "Synth Home", awayTeam: "Synth Away", teamAName: "Synth Home", teamBName: "Synth Away",
  fixtureMeta: { tournamentId: "234" }, markets: [mk(id, line)] }, o || {});
/* two runs of one match: the earlier one had the line, the later one found none */
const withLine = run("IHAL-syn-a", now - 40 * H, 5.5), noLine = run("IHAL-syn-b", now - 34 * H, null);
/* an imported tracker pick as stored before this fix: no team A name, roleA unknown, no competition id */
const legacy = { id: "IHAL-LEGACY-TRACKER-syn1", source: "legacy-tracker-import", eventId: "900002", eventKey: "900002", eventDateMs: now - 50 * H, eventDate: new Date(now - 50 * H).toISOString(),
  eventDateVerified: true, eventIdVerified: true, eventIdentityVerified: true, homeAwayReversedWarning: false, homeTeam: "Synth Bears", awayTeam: "Synth Penguins", teamAName: "Synth Bears", teamBName: "Synth Penguins",
  roleA: "unknown", capturedAtMs: now - 60 * H, league: "ih_844", fixtureMeta: { importedLegacy: true, originalPickId: "auto|900002|team_b" },
  sourceSnapshots: { legacyTrackedPick: { marketKey: "team_b", side: "Over", predictionText: "Over 2.5", league: "ih_844", homeTeam: "Synth Bears", awayTeam: "Synth Penguins", auto: true, line: 2.5 } },
  markets: [{ id: "IHAL-LEGACY-TRACKER-syn1|team_b", marketKey: "team_b", line: 2.5, side: "OVER", pick: "Over 2.5", decision: "PLAY", result: "WIN", actualValue: 3, settledAt: new Date(now - 45 * H).toISOString(), odds: null }],
  settledMarketCount: 1, trainingEligibleCount: 0 };
const server = { b: new Map([[withLine.id, withLine], [noLine.id, noLine], [legacy.id, legacy]]), up: { [withLine.id]: now - 39 * H, [noLine.id]: now - 33 * H, [legacy.id]: now - 44 * H }, gets: [], posts: [] };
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
    if (url.searchParams.get("list")) return J({ ok: true, ids: Array.from(server.b.keys()), up: server.up, tombs: [] });
    const ids = String(url.searchParams.get("ids") || "").split(","); server.gets.push(...ids);
    return J({ ok: true, rows: ids.map((id) => server.b.get(id)).filter(Boolean) });
  }
  if (url.pathname === "/learn-sync/v1/batches" && m === "POST") {
    const j = JSON.parse(r.request().postData() || "{}"); (j.rows || []).forEach((x) => { server.posts.push(x.id); server.b.set(x.id, x); server.up[x.id] = Date.now(); });
    return J({ ok: true, stored: (j.rows || []).length, skipped: 0 });
  }
  return r.abort();
});
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(4000);

/* 1. a fresh device downloads everything; the imported tracker pick is repaired and counts for training */
const R1 = await page.evaluate(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 40 && !window.ihRemoteLearner.on(); i++) await sleep(250);
  const pull = await window.ihRemoteLearner.pull();
  await sleep(300);
  const st = window.ihALGetState(), lg = st.batches.find((b) => b.id === "IHAL-LEGACY-TRACKER-syn1");
  return { pull, roleA: lg && lg.roleA, tid: lg && lg.fixtureMeta && lg.fixtureMeta.tournamentId, elig: lg && lg.trainingEligibleCount, n: st.batches.length, queued: window.ihRemoteLearner.status().queued };
});
ok("pull downloads the 3 worker records", R1.pull && R1.pull.added === 3, JSON.stringify(R1));
ok("imported tracker pick: team A is the home side", R1.roleA === "home", JSON.stringify(R1));
ok("imported tracker pick: league id filled in from ih_844", R1.tid === "844", JSON.stringify(R1));
ok("imported tracker pick now counts for training", R1.elig === 1, JSON.stringify(R1));
const up1 = await page.evaluate(() => window.ihRemoteLearner.drain(15000));
ok("the repaired pick is uploaded once so the worker copy is fixed too", server.posts.indexOf(legacy.id) >= 0 && up1.left === 0, JSON.stringify({ up1, posts: server.posts }));

/* 2. the base keeps one run per match: the one with market lines, though a later run had none */
const E = await page.evaluate(() => { const h = window.ihLearnerBase.prepareExport(); const rows = JSON.parse(window.ihLearnerBase.exportChunk(0, 300)); return { h: { n: h.n, left: h.left, skip: Object.keys(h.skip), meta: !!h.meta, seen: Object.keys(h.seen).length, kind: h.kind }, ids: rows.map((r) => r.id).sort() }; });
ok("base: one run per match plus the imported pick", E.ids.join() === ["IHAL-LEGACY-TRACKER-syn1", "IHAL-syn-a"].sort().join() && E.h.left === 1, JSON.stringify(E));
ok("base: the run without a line is listed as left out", E.h.skip.join() === "IHAL-syn-b", JSON.stringify(E.h));
ok("base: carries the learnt settings and the read list", E.h.meta && E.h.seen >= 3 && E.h.kind === "ih-learner-base", JSON.stringify(E.h));

/* 3. a new browser restored from the base downloads only what was written since */
const page2 = await browser.newPage(); page2.on("pageerror", (e) => errors.push(String(e)));
await page2.route("**/*", (r) => page.context().pages()[0] && r.request().url().startsWith("file:") ? r.continue() : r.abort());
const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage(); await page2.close();
p2.on("pageerror", (e) => errors.push(String(e)));
await p2.addInitScript(serverSaysUnlocked, true);
await p2.route("**/*", async (r) => {
  const u = r.request().url();
  if (u.startsWith("file:")) return r.continue();
  if (!/workers\.dev/.test(u)) return r.abort();
  const url = new URL(u), m = r.request().method(), J = (o) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(o) });
  if (url.pathname === "/ih/health") return J({ ok: true, caps: { learnSync: true } });
  if (url.pathname === "/lock/v1/check") return J({ ok: true, configured: false, valid: true });
  if (url.pathname === "/learn-sync/v1/batches" && m === "GET") {
    if (url.searchParams.get("list")) return J({ ok: true, ids: Array.from(server.b.keys()), up: server.up, tombs: [] });
    const ids = String(url.searchParams.get("ids") || "").split(","); server.gets.push(...ids);
    return J({ ok: true, rows: ids.map((id) => server.b.get(id)).filter(Boolean) });
  }
  if (url.pathname === "/learn-sync/v1/batches" && m === "POST") { const j = JSON.parse(r.request().postData() || "{}"); (j.rows || []).forEach((x) => { server.posts.push(x.id); server.b.set(x.id, x); server.up[x.id] = Date.now(); }); return J({ ok: true, stored: (j.rows || []).length }); }
  return r.abort();
});
const full = await page.evaluate(() => { const h = window.ihLearnerBase.prepareExport(); h.rows = JSON.parse(window.ihLearnerBase.exportChunk(0, 300)); return h; });
/* a new run of another match since the base was saved */
const fresh = run("IHAL-syn-c", now - 2 * H, 6, { eventId: "900003", eventKey: "900003", eventDateMs: now + 5 * H });
server.b.set(fresh.id, fresh); server.up[fresh.id] = Date.now() + 10000;
await p2.addInitScript(() => { window.IH_SHADOW = true; });
await p2.goto("file://" + path.join(__dirname, "..", "index.html"));
await p2.waitForTimeout(4000);
server.gets.length = 0;
const R3 = await p2.evaluate(async (b) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const restore = await window.ihLearnerBase.restore({ meta: b.meta, seen: b.seen, skip: b.skip });
  const add = await window.ihLearnerBase.addBatches(b.rows); const fin = window.ihLearnerBase.finishLoad();
  for (let i = 0; i < 40 && !window.ihRemoteLearner.on(); i++) await sleep(250);
  const pull = await window.ihRemoteLearner.pull();
  return { restore, add, fin, pull, ids: window.ihALGetState().batches.map((x) => x.id).sort() };
}, full);
ok("restored browser: base records loaded", R3.add && R3.add.added === 2, JSON.stringify(R3));
ok("restored browser: downloads only the new record (not the base's, not the left-out run)", server.gets.join() === "IHAL-syn-c" && R3.pull.added === 1, JSON.stringify({ gets: server.gets, pull: R3.pull }));

/* 4. the replay check does not record a second learner run */
const R4 = await p2.evaluate(() => {
  const st = window.ihALGetState(), n0 = st.batches.length;
  window.__ihVerifyReplay = true;
  try { window.ihALCapturePredictionBatch({ finalPicks: [{ marketKey: "ft", name: "Total Goals", pick: "Over 5.5", line: 5.5, confidence: "B" }], league: "ih_234", fixtureMeta: { eventId: "900004", eventDate: new Date(Date.now() + 7200e3).toISOString(), homeTeam: "X", awayTeam: "Y" } }); } catch (_e) {}
  window.__ihVerifyReplay = false;
  return { n0, n1: st.batches.length };
});
ok("replay check: no second learner record", R4.n1 === R4.n0, JSON.stringify(R4));
ok("whole-slate browser does not re-import tracked picks", !server.posts.some((id) => /^IHAL-LEGACY/.test(id) && id !== legacy.id), JSON.stringify(server.posts));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
