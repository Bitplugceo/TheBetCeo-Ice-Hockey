/* LOCKED NOTE #1119 (LOCKED #1119): issue 182, LOCKED NOTE #1120 (LOCKED #1120): issue 183. Fixed for good, see LOCKED-NOTES.md. */
/* Phase 5 cross-engine fixes (basketball issues 1-50) that apply to ice hockey.
   Run: node tests/phase5-ih-a.test.mjs */
import fs from "fs"; import vm from "vm"; import { createRequire } from "module";
const req = createRequire(import.meta.url);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log("  FAIL " + n); } };
const tick = async (n = 10) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0)); };
function extract(name) { const i = html.indexOf("function " + name + "("); if (html.split(new RegExp("^(?:async )?function " + name.replace(/\$/g, "\\$") + "\\(", "m")).length > 2) throw new Error(name + " is defined twice: the page runs the last one"); let d = 0; const j = html.indexOf("{", i);
  for (let k = j; k < html.length; k++) { if (html[k] === "{") d++; else if (html[k] === "}") { d--; if (!d) return html.slice(i, k + 1); } } }

/* 2,3,4 shared helpers */
const TableView = req("../shared/table-view.js"), MatchOpen = req("../shared/match-open.js"), DataQuality = req("../shared/data-quality.js");
ok(TableView.why({ form: { status: "UNAVAILABLE", text: "A 3/3" } }).some((l) => l.includes("not enough games")), "2 why UNAVAILABLE");
ok(MatchOpen.link(null) === "NaN vs NaN" && MatchOpen.link(null, "A vs B") === "A vs B", "3 link null");
ok(DataQuality.make("constructor", 1) === null && JSON.stringify(DataQuality.make("full", 1)) === '["full",1]', "4 tier constructor");

/* durable block harness: fake IndexedDB (staged writes, abort rolls back) + fake timers */
function makeDurable(opts = {}) {
  /* the page has to make its stores itself, as in a real phone: one it does not make is not there */
  const stores = opts.stores || {};
  const lsData = opts.lsData || new Map(); const timers = []; let tid = 0;
  class Storage { get length() { return lsData.size; } key(i) { return [...lsData.keys()][i] ?? null; }
    getItem(k) { k = String(k); return lsData.has(k) ? lsData.get(k) : null; }
    setItem(k, v) { lsData.set(String(k), String(v)); } removeItem(k) { lsData.delete(String(k)); } clear() { lsData.clear(); } }
  const ls = new Storage();
  const db = { objectStoreNames: { contains: (n) => n in stores }, createObjectStore(n) { stores[n] = new Map(); return { createIndex() {} }; }, close() {}, transaction(names, mode) {
    const t = {}, staged = []; let done = false;
    const finish = () => { if (done) return; done = true;
      if (opts.failTx && opts.failTx(names, mode)) t.onerror && t.onerror();
      else { staged.forEach((f) => f()); t.oncomplete && t.oncomplete(); } };
    t.objectStore = (name) => { const m = stores[name]; if (!m) throw new Error("NotFoundError: " + name); return {
      put(v, k) { staged.push(() => { if (name === "ledger") m.set(v.id, v); else m.set(k, v); }); },
      delete(k) { staged.push(() => m.delete(k)); },
      get(k) { const r = {}; queueMicrotask(() => { r.result = m.get(k); r.onsuccess && r.onsuccess(); }); return r; },
      count() { const r = {}; queueMicrotask(() => { r.result = m.size; r.onsuccess && r.onsuccess(); }); return r; },
      openCursor() { const r = {}, entries = [...m.entries()]; let i = 0;
        const step = () => { if (i < entries.length) { const [k, v] = entries[i++]; r.result = { key: k, value: v, continue: () => queueMicrotask(step) }; } else r.result = null; r.onsuccess && r.onsuccess(); };
        queueMicrotask(step); return r; } }; };
    setTimeout(finish, 0); return t; } };
  const sandbox = { console, Promise, JSON, Object, Array, Set, Map, String, Number, Boolean, Date, Math, Error, RegExp,
    setTimeout: (fn, ms) => { const id = ++tid; timers.push({ id, fn, ms: ms || 0 }); return id; },
    clearTimeout: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    Storage, localStorage: ls, sessionStorage: new Storage(),
    indexedDB: { open() { const r = { result: db }; queueMicrotask(() => { r.onupgradeneeded && r.onupgradeneeded(); r.onsuccess && r.onsuccess(); }); return r; } },
    navigator: {}, location: { reload() {} }, document: { addEventListener() {}, visibilityState: "visible" },
    alert() {}, File: class {}, Blob: class {}, URL: { createObjectURL: () => "", revokeObjectURL() {} },
    __ihNamespaceMigration: Promise.resolve(), phoneRoom: { ready: Promise.resolve() }, addEventListener() {} };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; vm.createContext(sandbox);
  const start = html.indexOf("(function ihDurableInstall()"), end = html.indexOf("\n})();", start);
  vm.runInContext(html.slice(start, end + 5), sandbox);
  const runTimers = async (maxMs = 1e9) => { let g = 0;
    while (timers.length && g++ < 60) { timers.sort((a, b) => a.ms - b.ms); if (timers[0].ms > maxMs) break; timers.shift().fn(); await tick(3); } await tick(); };
  return { stores, lsData, ls, timers, runTimers, durable: sandbox.ihDurable };
}
{ /* 5 retry, 6 delete big, 10 token not mirrored + ordinary tombstone */
  let failBig = true;
  const d = makeDurable({ failTx: (n, m) => failBig && m === "readwrite" && n.includes("ls") });
  await tick(); await d.durable.ready; await tick();
  d.durable.setBig("IH_TEAM_RESULTS_V1", JSON.stringify({ games: { g1: { t: 1 } }, teams: {} }));
  await d.runTimers(2000); ok(!d.stores.ls.has("IH_TEAM_RESULTS_V1"), "5 first write failed");
  failBig = false; await d.runTimers(40000);
  ok(d.stores.ls.has("IH_TEAM_RESULTS_V1"), "5 retry wrote big store");
  d.ls.removeItem("IH_TEAM_RESULTS_V1"); await tick();
  ok(d.durable.getBig("IH_TEAM_RESULTS_V1") === null && !d.stores.ls.has("IH_TEAM_RESULTS_V1"), "6 removeItem deletes big store");
  d.ls.setItem("IH_LOCK_TOKEN_V3", JSON.stringify({ token: "x", exp: Date.now() + 1e6 }));
  d.ls.setItem("ORDINARY_KEY", "v");
  await d.runTimers(2000);
  ok(!d.stores.ls.has("IH_LOCK_TOKEN_V3") && d.stores.ls.has("ORDINARY_KEY"), "10 token not mirrored, ordinary is");
  d.ls.removeItem("IH_LOCK_TOKEN_V3"); d.ls.removeItem("ORDINARY_KEY");
  ok((d.lsData.get("IH_DUR_TOMBSTONES") || "").includes("ORDINARY_KEY"), "10 deletion tombstoned at once");
  const d2 = makeDurable({ stores: d.stores, lsData: d.lsData });
  await tick(); await d2.durable.ready; await tick();
  ok(!d2.lsData.has("IH_LOCK_TOKEN_V3") && !d2.lsData.has("ORDINARY_KEY") && !d2.stores.ls.has("ORDINARY_KEY"), "10 deleted values stay deleted after restart");
}
{ /* 9 second flush waits for the first; 7 non-BIG setBig refused */
  const d = makeDurable({ failTx: (n, m) => m === "readwrite" });
  await tick(); await d.durable.ready; await tick();
  d.ls.setItem("SOME_KEY", "v1");
  const [a, b] = await Promise.all([d.durable.flush(), d.durable.flush()]);
  ok(a === false && b === false, "9 second flush does not say saved");
  ok(d.durable.setBig("IH_WAITING_GAMES_SNAPSHOT_V3", "{}") === false && d.durable.getBig("IH_WAITING_GAMES_SNAPSHOT_V3") === null, "7 big store refuses non-BIG key");
}
{ /* 8 reconcile both ways */
  const stores = { ls: new Map(), ledger: new Map([["m1", { id: "m1" }], ["m2", { id: "m2" }]]), meta: new Map() };
  const d = makeDurable({ stores }); await tick(); await d.durable.ready; await tick();
  const local = [{ id: "m1" }, { id: "l1" }, { id: "l2" }];
  await d.durable.syncLedger({ getBatches: () => local, add: (b) => local.push(b), mergeMeta() {}, finish() {} }); await tick();
  ok(local.some((b) => b.id === "m2") && stores.ledger.has("l1"), "8 mirror-only run recovered, local-only pushed");
}
{ /* 11 deleted run stays deleted when mirror delete fails */
  let failDel = true;
  const stores = { ls: new Map(), ledger: new Map([["x1", { id: "x1" }]]), meta: new Map() };
  const d = makeDurable({ stores, failTx: (n, m) => failDel && m === "readwrite" && n.includes("ledger") });
  await tick(); await d.durable.ready; await tick();
  ok(await d.durable.deleteBatches(["x1"]) === false && (d.lsData.get("IH_DUR_PENDING_DELETES") || "").includes("x1"), "11 pending delete recorded");
  failDel = false; const local = [];
  await d.durable.syncLedger({ getBatches: () => local, add: (b) => local.push(b), mergeMeta() {}, finish() {} }); await tick();
  ok(local.length === 0 && !stores.ledger.has("x1"), "11 deleted run not re-added");
}
/* 22 period scores */
globalThis.ihStrictFinite = (v) => typeof v === "number" ? Number.isFinite(v) : v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
globalThis.eval(extract("ih710PeriodPair"));
ok(Number.isNaN(ih710PeriodPair({ aQ: [true], bQ: [1] }, 0)) && Number.isNaN(ih710PeriodPair({ aQ: [0.5], bQ: [1] }, 0)) && ih710PeriodPair({ aQ: [1], bQ: [2] }, 0) === 3, "22 period pair whole goals only");
/* 35 void not a settled push in derived buckets */
globalThis.TableView = TableView; globalThis.normalizeLeagueKey = (s) => String(s || "").toLowerCase();
globalThis.eval(extract("ihTrackerPickOutcome")); globalThis.eval(extract("makeDerivedBucket")); globalThis.eval(extract("applyResultToDerivedBucket"));
const bucket = makeDerivedBucket("x");
applyResultToDerivedBucket(bucket, { resultStatus: "push", actualScore: "VOID", eventId: "e1", league: "l" });
ok(bucket.settled === 0 && bucket.pushes === 0, "35 void bucket");
/* 41 protected alarm survives a minor alert */
globalThis.AppState = { ui: { alertLastLine: "", alertOwnLine: "", alertNeedsReview: false } };
globalThis.window = {}; globalThis.document = { body: { classList: { add() {} } }, getElementById: () => null };
globalThis.applyGlobalEngineAlertState = () => {};
globalThis.eval(extract("ownAlarmText")); globalThis.eval(extract("triggerGlobalEngineAlert"));
globalThis.eval(extract("ownAlarm")); globalThis.eval(extract("storageAlarmSolved")); globalThis.eval(extract("acknowledgeGlobalEngineAlert"));
triggerGlobalEngineAlert("STORAGE FAILURE: x"); triggerGlobalEngineAlert("minor thing"); acknowledgeGlobalEngineAlert();
ok(AppState.ui.alertNeedsReview === true, "41 storage alarm protected");
storageAlarmSolved(); ok(AppState.ui.alertNeedsReview === false, "41 solved storage alarm clears");
/* 46 blank names do not match a nameless fixture */
globalThis.selectedTeamIds = { A: "", B: "" };
globalThis.normalizeTeamName = (s) => String(s || "").trim().toLowerCase();
globalThis.extractSourceEventTimestamp = () => ({ value: null });
globalThis.ihCoerceSeasonType = (v) => v || ""; globalThis.engineDebug = () => {};
const opt = { value: "ev1", dataset: { home: "", away: "", homeId: "h1", awayId: "a1" } };
globalThis.document = { getElementById: (id) => id === "fixtureSelect" ? { selectedIndex: 0, options: [opt] } : { value: "" } };
globalThis.eval(extract("getCurrentFixtureMeta"));
ok(getCurrentFixtureMeta().eventId === "", "46 blank names no match");
/* 47 manual settlement uses lineAtPick */
globalThis.actualForMarket = (p) => { const m = String(p.actualScore).match(/^(\d+)-(\d+)$/); return m ? Number(m[1]) + Number(m[2]) : NaN; };
globalThis.eval(extract("ihValidateManualSettlementScore"));
ok(ihValidateManualSettlementScore({ marketKey: "ft", side: "over", lineAtPick: 5.5 }, "win", "2-1").ok === false, "47 lineAtPick honoured");
ok(ihValidateManualSettlementScore({ marketKey: "ft", side: "over" }, "win", "2-1").ok === false, "47 missing line rejected");
/* weak tests of the list, part 26 */
{ const v = (p, s, r) => ihValidateManualSettlementScore(Object.assign({ marketKey: "ft", side: "over" }, p), s, r).ok; ok(v({ lineAtPick: 5.5 }, "win", "4-2") === true && v({ lineAtPick: 5.5 }, "loss", "2-1") === true && v({ lineAtPick: 5.5 }, "loss", "4-2") === false && v({ lineAtPick: 5.5, side: "under" }, "win", "2-1") === true && v({ lineAtPick: 6 }, "push", "4-2") === true, "#182 a result by hand that is right is taken, for a win, a loss and a push"); }
{ const d = makeDurable(); await tick(); await d.durable.ready; await tick(); const text = JSON.stringify({ games: { g9: { t: 9 } }, teams: {} }), put = d.durable.setBig("IH_TEAM_RESULTS_V1", text), now = d.durable.getBig("IH_TEAM_RESULTS_V1"); d.ls.setItem("SOME_KEY", "v1"); const saved = await d.durable.flush(); await d.runTimers(40000); const d2 = makeDurable({ stores: d.stores, lsData: d.lsData }); await tick(); await d2.durable.ready; await tick(); const back = d2.durable.getBig("IH_TEAM_RESULTS_V1"); ok(put !== false && now === text && saved === true && d.stores.ls.has("SOME_KEY") && back === text, "#183 what is written can be read again, also after a new start, and a save that worked says so: " + JSON.stringify([put, now === text, saved, back === text])); }
console.log((fail ? "FAIL" : "PASS") + " phase5 ih-a: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
