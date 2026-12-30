/* PART of index.html. Inside installIHAutonomousLearner, piece 1 of 16. */
 
(function installIHAutonomousLearner() {
  "use strict";
  if (window.__ihAutonomousLearnerInstalled) return;
  window.__ihAutonomousLearnerInstalled = true;

   
  let IH_AL_HARDCODED_DEFAULTS = {
    thresholdMultipliers: {},
    projectionModels: {}
  };
  const IH_AL_DB_NAME = "IH_AUTONOMOUS_LEARNER_DB_V1";
  /* no number = the one the phone already has; it goes up only to make a missing list */
let IH_AL_DB_VERSION;
function ihALStores(db) {
if (!db.objectStoreNames.contains("batches")) {
const store = db.createObjectStore("batches", {
keyPath: "id"
});
store.createIndex("eventId", "eventId", {
unique: false
});
store.createIndex("capturedAtMs", "capturedAtMs", {
unique: false
});
}
if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", {
keyPath: "key"
});
}
  const IH_AL_SCHEMA_VERSION = 1;
  const IH_AL_MAX_VISIBLE_ROWS = 40;
  const IH_AL_MAX_CHANGE_LOG = 300;
  const IH_AL_MIN_NEW_SETTLED = 12;
  const IH_AL_MIN_THRESHOLD_EVENTS = 120;  
  const IH_AL_THRESHOLD_MULT_MIN = 0.80;
  const IH_AL_THRESHOLD_MULT_MAX = 1.20;
  const IH_AL_MARKETS = new Set([
    "ft", "p1", "team_a", "team_b", "winner", "handicap",
    "q1"
  ]);
  const IH_AL_TOTAL_MARKETS = new Set(["ft", "p1", "q1"]);
  const IH_AL_TEAM_MARKETS = new Set(["team_a", "team_b"]);
  let ihALDB = null;
  let ihALInitPromise = null;
  let ihALPendingWrites = [];
  let ihALLastTrainingTimer = null;
  let ihALTrainingBusy = false;
  let ihALTrainingRerunRequested = false, ihALTrainingRerunForce = false, ihALTrainingNextForce = false;
  let ihALRunCounter = 0;
  let ihALWriteChain = Promise.resolve(); let ihALPutQueue = [], ihALPutScheduled = false;
  let ihALFallbackBatchWriteTimer = null;
  let ihALFallbackBatchWriteQueue = new Map();
  let ihALFallbackBatchWriteResolvers = [];
  let ihALMarketRowsCache = null;
  let ihALTrainingRowsCache = new Map();
  let ihALThresholdEventsCache = new Map();
  let ihALInsightsCache = null;
  let ihALSizeEstimateDirty = true;
  let ihALApproxBytesById = new Map();

  const g_ihAL = {
    schemaVersion: IH_AL_SCHEMA_VERSION,
    mode: "GUARD",
    dbStatus: "opening",
    fallbackWarning: "",
    thresholdMultipliers: Object.assign({}, IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}),
    models: Object.assign({}, IH_AL_HARDCODED_DEFAULTS.projectionModels || {}),
    changes: [],
    canaries: [],
    lastTrainingAt: null,
    lastTrainingBatchCount: 0,
    lastTrainingSettledKeys: 0,
    lastTrainingSummary: {},
    lastNotice: "Booting autonomous ledger",
    batches: [],
    storageBytesEstimate: 0,
    legacyTrackerImported: 0,
    legacyShadowImported: 0,
    legacyMigrationStatus: "NOT STARTED",
    legacyTrackerScanned: false,
    legacyShadowScanned: false
  };

  function ihALNowIso() { return new Date().toISOString(); }
  function ihALYieldToBrowser() {
     
    return new Promise((resolve) => setTimeout(resolve, 12));
  }
  function ihALInvalidateCaches(includeRows) {
    if (includeRows !== false) {
      ihALMarketRowsCache = null;
      ihALTrainingRowsCache.clear();
      ihALThresholdEventsCache.clear();
    }
    ihALInsightsCache = null;
  }
  function ihALMarkSizeEstimateDirty() { ihALSizeEstimateDirty = true; }
  function ihALNum(v) {
    return typeof v === "number" ? (Number.isFinite(v) ? v : null) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null;
  }
  function ihALDateMs(v) {
    if (v == null || v === "" || typeof v === "boolean") return null;
    if (typeof v === "string" && /^\d{9,13}(\.\d+)?$/.test(v.trim())) v = Number(v); /* a time that was stored as text */
    if (typeof v === "number" && Number.isFinite(v)) return v < 1e12 ? v * 1000 : v;
    const n = Date.parse(String(v));
    return Number.isFinite(n) ? n : null;
  }
  function ihALNormalizeName(v) {
    let s = String(v || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u00f8/g, "o").replace(/\u00e6/g, "ae").replace(/\u0142/g, "l").replace(/\u0111/g, "d").replace(/\u00df/g, "ss");
    try { if (typeof normalizeTeamName === "function") s = String(normalizeTeamName(s) || s).toLowerCase(); } catch (_e) {}
    return s.replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
  }
  function ihALEscape(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function ihALSafeClone(value, depth, limits) {
    const d = depth == null ? 0 : depth;
    const cap = limits || { nodes: 0, maxNodes: 1500 };
    cap.nodes++;
    if (cap.nodes > cap.maxNodes || d > 5) return "[truncated]";
    if (value == null || typeof value === "boolean") return value;
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value === "string") return value.length > 500 ? value.slice(0, 500) + "…" : value;
    if (typeof value === "function" || typeof value === "undefined") return undefined;
    if (Array.isArray(value)) return value.slice(0, 60).map((x) => ihALSafeClone(x, d + 1, cap));
    if (typeof value === "object") {
      const out = {};
      let count = 0;
      for (const k of Object.keys(value)) {
        if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
        if (++count > 160) { out.__truncatedKeys = true; break; }
        const cloned = ihALSafeClone(value[k], d + 1, cap);
        if (cloned !== undefined) out[k] = cloned;
      }
      return out;
    }
    return String(value);
  }
function ihALCanonicalJson(obj) {
const open = new Set, walk = v => {
if (v && typeof v.toJSON === "function") v = v.toJSON();
if (v == null || typeof v !== "object") return typeof v === "bigint" ? JSON.stringify(String(v)) : JSON.stringify(v);
if (open.has(v)) return '"[circle]"';
open.add(v);
const out = Array.isArray(v) ? "[" + v.map(x => walk(x) ?? "null").join(",") + "]" : "{" + Object.keys(v).sort().map(k => [ k, walk(v[k]) ]).filter(p => p[1] !== undefined).map(p => JSON.stringify(p[0]) + ":" + p[1]).join(",") + "}";
open.delete(v);
return out;
};
return walk(obj);
}
  function ihALHash(s) {
    let h = 2166136261;
    const t = String(s || "");
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function ihALBucket(marketKey) {
    const mk = String(marketKey || "").toLowerCase();
    return IH_AL_MARKETS.has(mk) ? mk : null;
  }
  function ihALActiveMultiplier(bucket) {
    const stored = ihALNum(g_ihAL.thresholdMultipliers && g_ihAL.thresholdMultipliers[bucket]);
    const hard = ihALNum(IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers && IH_AL_HARDCODED_DEFAULTS.thresholdMultipliers[bucket]);
    const v = stored == null ? (hard == null ? 1 : hard) : stored;
    return Math.max(IH_AL_THRESHOLD_MULT_MIN, Math.min(IH_AL_THRESHOLD_MULT_MAX, v));
  }
  /* the settings of the model, one row each: the learner page shows them, and a change of one is a new version of the engine */
  function ihALConfigInventory() {
    const C = (window.iceHockeyModel && window.iceHockeyModel.config) || {};
    return Object.keys(C).sort().map((k) => ({ key: k, value: ihALSafeClone(C[k]), runtime: ihALSafeClone(C[k]), min: null, max: null, scope: "engine", appliesTo: [], description: "Setting of the ice hockey model" }));
  }
  function ihALSaveMeta() {
    if (ihALUnread) return;
    const meta = ihALMetaObject();
    try { if (window.ihDurable) window.ihDurable.mirrorMeta(meta); } catch (_dm) {}
    if (ihALDB) {
      try {
        const tx = ihALDB.transaction(["meta"], "readwrite");
        tx.objectStore("meta").put(meta);
        tx.onerror = function () { g_ihAL.dbStatus = "write warning"; g_ihAL.fallbackWarning = "IndexedDB meta write failed; export a backup."; };
      } catch (e) { if (e && e.name === "InvalidStateError") ihALDropped(ihALDB); g_ihAL.fallbackWarning = "Could not persist learner state: " + String(e && e.message || e); }
    } else {
      try { localStorage.setItem("IH_AUTONOMOUS_LEARNER_FALLBACK_META", JSON.stringify(meta)); }
      catch (_e) { g_ihAL.fallbackWarning = "Fallback storage is full. Export a backup and clear old site data only after preserving it."; }
    }
  }
  function ihALMetaObject() {
    return {
      key: "main",
      schemaVersion: IH_AL_SCHEMA_VERSION,
      mode: g_ihAL.mode,
      thresholdMultipliers: g_ihAL.thresholdMultipliers,
      models: g_ihAL.models,
      advModels: g_ihAL.advModels || {},
changes: (Array.isArray(g_ihAL.changes) ? g_ihAL.changes : []).slice(-IH_AL_MAX_CHANGE_LOG),
      canaries: (Array.isArray(g_ihAL.canaries) ? g_ihAL.canaries : []).slice(-200),
lastTrainingAt: g_ihAL.lastTrainingAt,
lastTrainingBatchCount: g_ihAL.lastTrainingBatchCount,
lastTrainingSettledKeys: g_ihAL.lastTrainingSettledKeys,
lastTrainingSummary: g_ihAL.lastTrainingSummary,
      lastNotice: g_ihAL.lastNotice,
      purgedUnsettled: Number(g_ihAL.purgedUnsettled) || 0,
      legacyTrackerImported: g_ihAL.legacyTrackerImported,
      legacyShadowImported: g_ihAL.legacyShadowImported,
      legacyMigrationStatus: g_ihAL.legacyMigrationStatus,
      legacyTrackerScanned: g_ihAL.legacyTrackerScanned,
      legacyShadowScanned: g_ihAL.legacyShadowScanned
    };
  }
  function ihALFlushFallbackBatchWrites() {
    if (ihALFallbackBatchWriteTimer != null) {
      try { clearTimeout(ihALFallbackBatchWriteTimer); } catch (_e) {}
      ihALFallbackBatchWriteTimer = null;
    }
    const queued = Array.from(ihALFallbackBatchWriteQueue.values());
    ihALFallbackBatchWriteQueue.clear();
    const waiters = ihALFallbackBatchWriteResolvers.splice(0);
    if (!queued.length) { waiters.forEach((resolve) => resolve(true)); return true; }
    try {
      const key = "IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES";
const before = localStorage.getItem(key) || "[]";
let rows;
try { rows = JSON.parse(before); } catch (_torn) {
try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
g_ihAL.fallbackWarning = "The spare store of the browser was damaged. The damaged text was put aside, and saving goes on.";
}
if (rows !== undefined && !Array.isArray(rows)) try { localStorage.setItem(key + "_CORRUPT", before); } catch (_full) {}
if (!Array.isArray(rows)) rows = [];
const byId = new Map(rows.map((r, i) => [ r && r.id ? r.id : "no id " + i, r ]));
queued.forEach((b) => { byId.delete(b.id); byId.set(b.id, b); });
      rows = Array.from(byId.values()).slice(-250);
      localStorage.setItem(key, JSON.stringify(rows));
      waiters.forEach((resolve) => resolve(true));
      return true;
    } catch (_e) {
      g_ihAL.fallbackWarning = "Browser fallback storage is full. Export a backup; fallback storage retains at most 250 runs.";
      waiters.forEach((resolve) => resolve(false));
      return false;
    }
  }
  /* Design: a phone closes the connection to its storage now and then (often after the app was in the background). It is opened again at once, and what was saved or deleted in between is done then;
     before, nothing of the learner reached this storage until the next start. */
  const ihALLost = new Set(), ihALGone = new Set((function () { try { const a = JSON.parse(localStorage.getItem("IH_AL_GONE_V1") || "[]"); return Array.isArray(a) ? a.map(String) : []; } catch (_e) { return []; } })()); let ihALReopenTimer = null;
  function ihALGoneSave() { try { if (ihALGone.size) localStorage.setItem("IH_AL_GONE_V1", JSON.stringify(Array.from(ihALGone))); else localStorage.removeItem("IH_AL_GONE_V1"); } catch (_e) {} }
  function ihALDropped(db, wait) { if (db && ihALDB !== db) return; ihALDB = null; g_ihAL.dbStatus = "closed"; if (ihALReopenTimer == null) ihALReopenTimer = setTimeout(function () { ihALReopenTimer = null; ihALReopen(); }, wait || 700); }
  function ihALReopen() {
    if (ihALDB || !window.indexedDB) return;
    let req; try { req = indexedDB.open(IH_AL_DB_NAME, IH_AL_DB_VERSION); } catch (_e) { ihALDropped(null, 30000); return; }
    req.onupgradeneeded = function (ev) { ihALStores(ev.target.result); };
  req.onerror = req.onblocked = function () { ihALDropped(null, 30000); };
    req.onsuccess = function () {
      const db = req.result, torn = !db.objectStoreNames.contains("batches") || !db.objectStoreNames.contains("meta"); if (ihALDB || torn) { try { db.close(); } catch (_e) {} if (!ihALDB) { IH_AL_DB_VERSION = Number(db.version || 1) + 1; g_ihAL.fallbackWarning = "The learner's store on this phone has no list of predictions; it is being made anew."; ihALDropped(null, 1000); } return; }
      ihALDB = db; db.onclose = function () { ihALDropped(db); }; db.onversionchange = function () { try { db.close(); } catch (_e) {} ihALDropped(db, 5000); };
      g_ihAL.dbStatus = "IndexedDB persistent"; const gone = Array.from(ihALGone);
      if (gone.length) try { const t = db.transaction(["batches"], "readwrite"), s = t.objectStore("batches"); gone.forEach(function (id) { s.delete(id); }); t.oncomplete = function () { gone.forEach(function (id) { ihALGone.delete(id); }); ihALGoneSave(); }; t.onerror = t.onabort = function () { if (ihALDB === db) { try { db.close(); } catch (_e) {} ihALDropped(db, 30000); } }; } catch (_e) { gone.forEach(function (id) { ihALGone.add(String(id)); }); ihALGoneSave(); ihALDropped(db); return; }
      const lost = new Set(ihALLost); ihALLost.clear(); g_ihAL.batches.forEach(function (b) { if (b && lost.has(b.id)) ihALPutBatch(b); }); ihALSaveMeta();
    };
  }
