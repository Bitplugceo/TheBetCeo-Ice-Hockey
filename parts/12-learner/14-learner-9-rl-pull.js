/* PART of index.html. Inside installIHAutonomousLearner, piece 9 of 16. */
  function ihALMergeIncoming(inc, byId, intern, reg, stats) {
    if (!inc || typeof inc !== "object" || !inc.id || !Array.isArray(inc.markets)) { stats.bad++; return; }
    try { if (window.IHRegradeSaved) window.IHRegradeSaved.batch(inc); } catch (_rg) {} /* LOCKED #53 correction on every incoming saved batch */
    ihALInternTunables(inc, intern, reg);
    inc.markets = inc.markets.filter((m) => m && typeof m === "object");
    const cur = byId.get(inc.id);
    const sv = stats.cloud ? ihALPutBatch : ihALSaveBatch;
    if (!cur) { g_ihAL.batches.push(inc); byId.set(inc.id, inc); sv(inc); stats.added++; stats.markets += inc.markets.length; return; }
    cur.markets = (Array.isArray(cur.markets) ? cur.markets : []).filter((m) => m && typeof m === "object");
    const mm = new Map(cur.markets.map((m) => [m && m.id, m])); let changed = false;
    inc.markets.forEach((m) => {
      if (!m) return; const x = mm.get(m.id);
      if (!x) { cur.markets.push(m); mm.set(m.id, m); stats.markets++; changed = true; }
      else if (m.result && (!x.result || x.result === "OBSERVED" && /^(WIN|LOSS|PUSH)$/.test(m.result))) { ["result", "actualValue", "settledAt", "settlementNote"].forEach((k) => { x[k] = m[k] == null ? null : m[k]; }); x.quarantined = false; stats.results++; changed = true; }
    });
    if (changed) { ihALRecomputeBatch(cur); sv(cur); stats.merged++; }
  }
  function ihALApplyLearner(l) {
    if (!l || typeof l !== "object") return;
g_ihAL.thresholdMultipliers = Object.assign({}, g_ihAL.thresholdMultipliers, l.thresholdMultipliers || {});
g_ihAL.models = Object.assign({}, g_ihAL.models, l.models || {});
    g_ihAL.advModels = Object.assign({}, l.advModels && typeof l.advModels === "object" ? l.advModels : {}, g_ihAL.advModels || {});
    if (["GUARD", "LEARN", "OFF"].includes(String(l.mode || "").toUpperCase())) g_ihAL.mode = String(l.mode).toUpperCase();
    const have = new Set(g_ihAL.changes.map((c) => c && c.id));
    if (Array.isArray(l.changes)) g_ihAL.changes = g_ihAL.changes.concat(l.changes.filter((c) => c && !have.has(c.id))).slice(-IH_AL_MAX_CHANGE_LOG);
    if (Array.isArray(l.canaries) && l.canaries.length) g_ihAL.canaries = l.canaries.slice(-200);
  }
  function ihALAfterMerge(stats, label) {
    ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
    try { ihALRepairLegacyIdentity(); } catch (_lr) {}
    const msg = label + ": " + stats.added + " new runs, " + stats.merged + " runs updated, " + stats.markets + " markets added, " + stats.results + " results filled in" + (stats.bad ? ", " + stats.bad + " unreadable" : "") + ".";
    g_ihAL.lastNotice = msg; ihALSaveMeta(); ihALNotify();
    try { if (window.ihOmega && typeof window.ihOmega.catchUpSettle === "function") window.ihOmega.catchUpSettle(true); } catch (_e) {}
    ihALTrainAll(true).catch(function () {});
    return msg;
  }
  async function ihALImportFile(input) {
    const file = input && input.files && input.files[0]; if (!file) return;
    const stats = { added: 0, merged: 0, markets: 0, results: 0, bad: 0 }, intern = new Map(); let reg = null, learner = null, seen = 0;
    try {
      await ihALInit();
      const byId = new Map(g_ihAL.batches.map((b) => [b && b.id, b]));
      await ihALStreamBatches(file, (h) => { if (!h || h.format !== "IH_AUTONOMOUS_LEARNER_BACKUP") throw new Error("This is not a valid Ice Hockey learner backup."); reg = h.tunableRegistry || null; learner = h.learner || null; }, async (txt) => {
        let o = null; try { o = JSON.parse(txt); } catch (_e) { stats.bad++; return; }
        ihALMergeIncoming(o, byId, intern, reg, stats);
        if (++seen % 25 === 0) { g_ihAL.lastNotice = "Importing… " + seen + " runs read"; await ihALYieldToBrowser(); }
      });
      if (learner) ihALApplyLearner(learner);
      alert(ihALAfterMerge(stats, "Import done") + " Re-grading and re-analysis are starting now.");
    } catch (e) { alert("Learner import failed: " + String(e && e.message || e)); }
    finally { try { input.value = ""; } catch (_e) {} }
  }
  setTimeout(function () { ihALInit().then(ihALInternAll).catch(function () {}); }, 20000);
  var __ihCaps = { at: 0, caps: null, p: null, failures: 0, lastFailAt: 0 };
  var IH_CAPS_MAX_AGE_MS = 15 * 60 * 1000;
  var IH_CAPS_MAX_CONSECUTIVE_FAILURES = 2;
  async function ihProbeWorker() {
    const ctrl = new AbortController;
    const tm = setTimeout(() => ctrl.abort(), 2500);
    try {
      const r = await fetch(WORKER_BASE_URL + "/ih/health", { signal: ctrl.signal, cache: "no-store" });
      if (!r.ok) {
        __ihCaps.failures++; __ihCaps.lastFailAt = Date.now();
        if (__ihCaps.failures >= IH_CAPS_MAX_CONSECUTIVE_FAILURES) __ihCaps.caps = null;
        return null;
      }
      const j = await r.json();
      if (j && j.ok && j.caps && typeof j.caps === "object") { __ihCaps.caps = j.caps; __ihCaps.at = Date.now(); __ihCaps.failures = 0; }
      else { __ihCaps.failures++; __ihCaps.lastFailAt = Date.now(); if (__ihCaps.failures >= IH_CAPS_MAX_CONSECUTIVE_FAILURES) __ihCaps.caps = null; }
    } catch (_e) {
      __ihCaps.failures++; __ihCaps.lastFailAt = Date.now();
      if (__ihCaps.failures >= IH_CAPS_MAX_CONSECUTIVE_FAILURES) __ihCaps.caps = null;
    } finally { clearTimeout(tm); }
    return __ihCaps.caps;
  }
  function ihWorkerCaps() {
    try {
      var c = __ihCaps, now = Date.now();
      if (c.caps && c.at && now - c.at > IH_CAPS_MAX_AGE_MS) { c.caps = null; c.failures = 0; }
      if (!c.p && typeof WORKER_BASE_URL !== "undefined" && WORKER_BASE_URL && now - c.at > (c.caps ? 300000 : 60000)) {
        c.at = now;
        c.p = ihProbeWorker().then(function () { c.p = null; }, function () { c.p = null; });
      }
      return c.caps;
    } catch (_e) { return null; }
  }
  setTimeout(function () { try { ihWorkerCaps(); } catch (_e) {} }, 1500);
  /* Design: Learner records are kept on the worker, so every device and the whole-slate run learn from the same games. */
  var ihRL = { st: "off", q: new Map, seq: 0, timer: null, backoff: 0, started: false, busy: false, pulledAt: 0, uploaded: 0, downloaded: 0 };
  var IH_RL_SEEN_KEY = "IH_LEARN_SYNC_SEEN_V1";
  function ihRLUser() {
    try { const u = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; return /^[a-zA-Z0-9_-]{8,120}$/.test(u) ? u : ""; } catch (_e) { return ""; }
  }
  function ihRLEligible() {
    try { return localStorage.getItem("IH_LEARNER_REMOTE") !== "0" && typeof WORKER_BASE_URL !== "undefined" && !!WORKER_BASE_URL && !!ihRLUser(); } catch (_e) { return false; }
  }
  function ihRLOn() {
    if (!ihRLEligible()) return false;
    try { const c = typeof ihWorkerCaps === "function" ? ihWorkerCaps() : null; return !!(c && c.learnSync); } catch (_e) { return false; }
  }
  function ihRLUrl(sub, qs) { return WORKER_BASE_URL.replace(/\/+$/, "") + "/learn-sync/v1/" + sub + "?user=" + encodeURIComponent(ihRLUser()) + (qs ? "&" + qs : ""); }
