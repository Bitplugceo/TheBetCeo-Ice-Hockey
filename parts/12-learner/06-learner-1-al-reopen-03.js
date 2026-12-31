/* PART of index.html. Inside installIHAutonomousLearner, piece 1 of 16. */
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
