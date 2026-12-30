/* PART of index.html. Inside installIHAutonomousLearner, piece 9 of 16. */
  function ihALMergeIncoming(inc, byId, intern, reg, stats) {
    if (!inc || typeof inc !== "object" || !inc.id || !Array.isArray(inc.markets)) { stats.bad++; return; }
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
  async function ihRLReq(method, sub, qs, body) {
    const ctrl = new AbortController, tm = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(ihRLUrl(sub, qs), { method: method, headers: body ? { "Content-Type": "text/plain" } : {}, body: body, signal: ctrl.signal, cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok === false) throw new Error(method + " " + sub + " HTTP " + r.status + (j && j.error ? " " + j.error : ""));
      return j;
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error(method + " " + sub + " timed out after 20s");
      throw e;
    } finally { clearTimeout(tm); }
  }
  function ihRLSeen() { try { return JSON.parse(localStorage.getItem(IH_RL_SEEN_KEY) || "{}") || {}; } catch (_e) { return {}; } }
  function ihRLSeenSave(m) { try { localStorage.setItem(IH_RL_SEEN_KEY, JSON.stringify(m)); } catch (_e) {} }
  function ihRLQueue(batch) {
    if (!batch || !batch.id || !ihRLEligible()) return;
    ihRL.q.set(String(batch.id), { b: batch, n: ++ihRL.seq });
    if (ihRL.q.size > 400) ihRL.q.delete(ihRL.q.keys().next().value);
    if (!ihRL.timer) ihRL.timer = setTimeout(ihRLFlush, 4000 + ihRL.backoff);
  }
  function ihRLPrep(b) {
    if (!b || b.regulationPeriods !== undefined) return b;
    let rp = null;
    try { rp = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(b.league || "") : null; } catch (_e) {}
    return Object.assign({}, b, { regulationPeriods: rp === 2 || rp === 4 ? rp : null });
  }
  async function ihRLFlush() {
    ihRL.timer = null;
    if (!ihRL.q.size) return true;
    if (!ihRLOn()) { ihRL.timer = setTimeout(ihRLFlush, 60000); return false; }
    const sent = [], parts = [];
    let bytes = 0;
    for (const [id, e] of ihRL.q) {
      let s; try { s = JSON.stringify(ihRLPrep(e.b)); } catch (_s) { ihRL.q.delete(id); continue; }
      if (sent.length && bytes + s.length > 1400000) break;
      parts.push(s); sent.push([id, e.n]); bytes += s.length;
      if (sent.length >= 10) break;
    }
    if (!parts.length) return true;
    try {
      const j = await ihRLReq("POST", "batches", "", '{"rows":[' + parts.join(",") + "]}");
      sent.forEach(function (p) { const cur = ihRL.q.get(p[0]); if (cur && cur.n === p[1]) ihRL.q.delete(p[0]); });
      try { const sm = ihRLSeen(), t = Date.now() + 5000; sent.forEach(function (p) { sm[p[0]] = t; }); ihRLSeenSave(sm); } catch (_sm) {}
      ihRL.uploaded += Number(j.stored) || 0;
      ihRL.backoff = 0;
      ihRL.st = "synced " + new Date().toLocaleTimeString() + " · " + ihRL.uploaded + " uploaded, " + ihRL.downloaded + " downloaded this session";
      if (ihRL.q.size) ihRL.timer = setTimeout(ihRLFlush, 500);
      return true;
    } catch (e) {
      ihRL.backoff = Math.min(300000, (ihRL.backoff || 5000) * 2);
      ihRL.st = "upload retry: " + String(e && e.message || e).slice(0, 80);
      ihRL.timer = setTimeout(ihRLFlush, ihRL.backoff);
      return false;
    }
  }
  async function ihRLDrain(maxMs) {
    const t0 = Date.now();
    while (ihRL.q.size && Date.now() - t0 < (maxMs || 60000)) {
      if (ihRL.timer) { clearTimeout(ihRL.timer); ihRL.timer = null; }
      const okFlush = await ihRLFlush();
      if (!okFlush) { if (ihRL.timer) { clearTimeout(ihRL.timer); ihRL.timer = null; } await new Promise((r) => setTimeout(r, 3000)); }
    }
    return { left: ihRL.q.size, uploaded: ihRL.uploaded, st: ihRL.st };
  }
  async function ihRLPull(force, opts) {
    if (!ihRLOn() || ihRL.busy) return false;
    if (!force && Date.now() - ihRL.pulledAt < 10 * 60000) return false;
    ihRL.busy = true; ihRL.pulledAt = Date.now();
    try {
      await ihALInit();
      const list = await ihRLReq("GET", "batches", "list=1&meta=1");
      const ids = Array.isArray(list.ids) ? list.ids : [], up = list.up || {}, seen = ihRLSeen();
      const have = new Map(g_ihAL.batches.map((b) => [b && b.id, b])), since = Number(opts && opts.sinceMs) || 0;
      const tombs = (Array.isArray(list.tombs) ? list.tombs : []).filter((id) => have.has(id));
      if (tombs.length) { try { await ihALDeleteBatches(tombs, true); } catch (_t) {} }
      const skip = ihRL.skip || {};
      const want = ids.filter((id) => (!since || Number(up[id]) > since) && !(skip[id] && !(Number(up[id]) > Number(skip[id]))) && (!have.has(id) || !(Number(seen[id]) > 0) || Number(up[id]) > Number(seen[id])));
      const stats = { added: 0, merged: 0, markets: 0, results: 0, bad: 0, cloud: true }, intern = new Map();
      for (let i = 0; i < want.length; i += 40) {
        ihRL.st = "downloading " + Math.min(want.length, i + 40) + "/" + want.length + "…";
        const page = want.slice(i, i + 40);
        const j = await ihRLReq("GET", "batches", "ids=" + page.map(encodeURIComponent).join(","));
        (j.rows || []).forEach((row) => { try { ihALMergeIncoming(row, have, intern, null, stats); } catch (_m) { stats.bad++; } });
        page.forEach((id) => { if (up[id]) seen[id] = up[id]; });
        await ihALYieldToBrowser();
      }
      const onServer = new Set(ids);
      g_ihAL.batches.forEach((b) => { if (b && b.id && !onServer.has(b.id) && !seen["up:" + b.id]) { ihRLQueue(b); seen["up:" + b.id] = 1; } });
      const keep = {}; ids.forEach((id) => { if (seen[id]) keep[id] = seen[id]; }); g_ihAL.batches.forEach((b) => { if (b && seen["up:" + b.id]) keep["up:" + b.id] = 1; });
      ihRLSeenSave(keep);
      ihRL.downloaded += stats.added + stats.merged;
      if (stats.added || stats.merged) ihALAfterMerge(stats, "Worker learner records");
      ihRL.st = "synced " + new Date().toLocaleTimeString() + " · " + ids.length + " records on the worker · " + ihRL.downloaded + " downloaded, " + ihRL.uploaded + " uploaded this session";
      return { listed: ids.length, wanted: want.length, added: stats.added, merged: stats.merged, results: stats.results };
    } catch (e) {
      ihRL.st = "download error: " + String(e && e.message || e).slice(0, 80);
      return false;
    } finally { ihRL.busy = false; try { ihALNotify(); } catch (_n) {} }
  }
  async function ihRLTomb(ids) {
    if (!ids || !ids.length || !ihRLEligible()) return;
    for (let i = 0; i < ids.length; i += 200) { try { await ihRLReq("POST", "delete", "", JSON.stringify({ ids: ids.slice(i, i + 200) })); } catch (_e) {} }
  }
  function ihRLStart() {
    if (ihRL.started) return;
    ihRL.started = true;
    if (window.IH_SHADOW) return;
    setInterval(function () { if (!document.hidden) ihRLPull(false); }, 120000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) ihRLPull(false); else if (ihRL.q.size && ihRLOn()) ihRLFlush(); });
    setTimeout(function () { ihRLPull(true); }, 6000);
  }
  setTimeout(ihRLStart, 12000);
  /* Design: The whole-slate run starts from what was already learnt; nothing is learnt twice. */
  var IH_LB_LS = /^(IH_OMEGA_STATE_V1|IH_GOD_AUTONOMY_V1|IH_BRAIN_V2|IH_VERIFIED_TUNINGS|IH_CALIBRATION_METRICS|IH_EDGELAB_RELEASE_ALL_V1|IH_EDGELAB_RELEASE_SCOPES_V1|IH_EL_SETTINGS_V1|IH_EL_ALERTED)$/;
  var IH_LB_RETIRE_MS = 120 * 86400000, ihLBOut = null;
  function ihLBRank(b) {
    const ms = Array.isArray(b.markets) ? b.markets : [];
    return [b.eventDateMs && b.capturedAtMs && b.capturedAtMs < b.eventDateMs ? 1 : 0, ms.some(ihALHasLine) ? 1 : 0, ms.filter((m) => m && m.result).length, Number(b.capturedAtMs) || 0];
  }
  function ihLBBetter(a, b) { const x = ihLBRank(a), y = ihLBRank(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]; return String(a.id) > String(b.id); }
  function ihLBSelect(batches, now) {
    const best = new Map(), keep = [], left = [];
    batches.forEach((b) => {
      if (!b || !b.id || !Array.isArray(b.markets)) return;
      const t = Number(b.eventDateMs || b.capturedAtMs || 0);
      if (t > 0 && now - t > IH_LB_RETIRE_MS) return;
      if (b.source || !b.eventKey) { keep.push(b); return; }
      const k = String(b.league || "") + "|" + String(b.eventKey), cur = best.get(k);
      if (!cur) best.set(k, b); else if (ihLBBetter(b, cur)) { left.push(cur); best.set(k, b); } else left.push(b);
    });
    return { keep: keep.concat(Array.from(best.values())), left: left };
  }
  window.ihLearnerBase = {
    lsPattern: IH_LB_LS.source,
    restore: async function (base) {
      await ihALInit();
      if (base && base.meta && typeof base.meta === "object") { ihALMergeMeta(base.meta); ihALSaveMeta(); }
      if (base && base.seen && typeof base.seen === "object") ihRLSeenSave(Object.assign({}, base.seen, ihRLSeen()));
      ihRL.skip = base && base.skip && typeof base.skip === "object" ? base.skip : {};
      return { meta: !!(base && base.meta), seen: Object.keys(ihRLSeen()).length, skip: Object.keys(ihRL.skip).length };
    },
    addBatches: async function (rows) {
      await ihALInit();
      const have = new Map(g_ihAL.batches.map((b) => [b && b.id, b])), intern = new Map(), stats = { added: 0, merged: 0, markets: 0, results: 0, bad: 0, cloud: true };
      (Array.isArray(rows) ? rows : []).forEach((r) => { try { ihALMergeIncoming(r, have, intern, null, stats); } catch (_m) { stats.bad++; } });
      return stats;
    },
    finishLoad: function () {
      ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
      let repaired = 0; try { repaired = ihALRepairLegacyIdentity(); } catch (_lr) {}
      return { batches: g_ihAL.batches.length, repaired: repaired };
    },
    train: async function () {
      const before = g_ihAL.lastTrainingAt, t0 = Date.now();
      while (Date.now() - t0 < 300000) {
        await ihALTrainAll(true);
        if (g_ihAL.lastTrainingAt && g_ihAL.lastTrainingAt !== before && !ihALTrainingBusy) break;
        await new Promise((r) => setTimeout(r, 4000));
      }
      const sm = g_ihAL.lastTrainingSummary || {};
      return { trainedAt: g_ihAL.lastTrainingAt || null, status: sm.status || null, eligibleRows: sm.eligibleRows != null ? sm.eligibleRows : null, ms: Date.now() - t0 };
    },
    prepareExport: function () {
      const sel = ihLBSelect(g_ihAL.batches, Date.now()), up = {}, seen = ihRLSeen(), skip = Object.assign({}, ihRL.skip || {});
      sel.left.forEach((b) => { skip[b.id] = Number(seen[b.id]) || Date.now(); });
      sel.keep.forEach((b) => { delete skip[b.id]; });
      const ls = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (IH_LB_LS.test(k)) { const v = localStorage.getItem(k); if (v && v.length < 3000000) ls[k] = v; } } } catch (_l) {}
      ihLBOut = sel.keep;
      return { v: 1, kind: "ih-learner-base", at: Date.now(), n: sel.keep.length, left: sel.left.length, meta: ihALMetaObject(), seen: seen, skip: skip, ls: ls };
    },
    exportChunk: function (i, n) { return JSON.stringify((ihLBOut || []).slice(i, i + n)); }
  };
