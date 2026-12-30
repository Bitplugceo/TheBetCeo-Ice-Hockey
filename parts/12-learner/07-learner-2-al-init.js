/* PART of index.html. Inside installIHAutonomousLearner, piece 2 of 16. */
  function ihALPutBatch(batch) {
    if (!batch || !batch.id) return Promise.resolve(false);
    if (batch.__ihALApproxBytes) { if (!ihALSizeEstimateDirty && ihALApproxBytesById.has(batch.id)) ihALUpdateBatchSizeEstimate(batch); else delete batch.__ihALApproxBytes; } /* it changed, so its size is measured again */
    try { if (window.ihDurable) window.ihDurable.mirrorBatch(batch); } catch (_dm) {}
    if (ihALDB) {

      return new Promise((resolve) => {
        ihALPutQueue.push({ batch, resolve });
        if (ihALPutScheduled) return;
        ihALPutScheduled = true;
        const run = () => {
          const items = ihALPutQueue.splice(0, 100);
          if (!items.length) { ihALPutScheduled = false; return Promise.resolve(); }
          return new Promise((done) => {
            const db = ihALDB;
            const fin = (ok) => { if (!ok) items.forEach((i) => ihALLost.add(i.batch.id)); items.forEach((i) => i.resolve(ok)); done(); };
            if (!db) { fin(false); return; }
            try {
              const tx = db.transaction(["batches"], "readwrite"), store = tx.objectStore("batches");
              items.forEach((i) => store.put(i.batch));
              tx.oncomplete = function () { fin(true); };
              tx.onerror = function () { g_ihAL.fallbackWarning = "A batch could not be saved. Export the learner data soon."; fin(false); };
              tx.onabort = function () { fin(false); };
            } catch (_e) { fin(false); if (_e && _e.name === "InvalidStateError") ihALDropped(db); }
          }).then(() => { if (ihALPutQueue.length) return run(); ihALPutScheduled = false; });
        };
        ihALWriteChain = ihALWriteChain.then(run, run);
      });
    }
     
    ihALLost.add(batch.id);
    return new Promise((resolve) => {
      ihALFallbackBatchWriteQueue.delete(batch.id);
      ihALFallbackBatchWriteQueue.set(batch.id, batch);
      ihALFallbackBatchWriteResolvers.push(resolve);
      if (ihALFallbackBatchWriteTimer == null) ihALFallbackBatchWriteTimer = setTimeout(ihALFlushFallbackBatchWrites, 80);
    });
  }
  function ihALSaveBatch(batch) { try { ihRLQueue(batch); } catch (_rq) {} return ihALPutBatch(batch); }
   
  function ihALRecomputeBatch(batch) {
    batch.markets = (Array.isArray(batch.markets) ? batch.markets : []).filter((m) => m && typeof m === "object");
    batch.settledMarketCount = batch.markets.filter((m) => !!m.result).length;
    batch.trainingEligibleCount = batch.markets.filter((m) => ihALRecordPregameEligible(batch, m) && m.actualValue != null).length;
    batch.status = !batch.markets.length ? "NO MARKETS" : batch.markets.every((m) => !!m.result || !!m.settlementNote) ? "SETTLED / REVIEWED" : (batch.settledMarketCount ? "PARTLY SETTLED" : "PENDING");
  }
  async function ihALDeleteBatches(ids, fromServer) {
    const set = new Set((ids || []).filter(Boolean).map(String));
if (!set.size) return 0;
    if (!fromServer) { try { set.forEach((id) => ihRL.q.delete(String(id))); ihRLTomb(Array.from(set)); } catch (_t) {} }
    for (let i = g_ihAL.batches.length - 1; i >= 0; i--) if (g_ihAL.batches[i] && set.has(String(g_ihAL.batches[i].id))) g_ihAL.batches.splice(i, 1);
try {
for (let i = ihALPutQueue.length - 1; i >= 0; i--) if (ihALPutQueue[i] && ihALPutQueue[i].batch && set.has(String(ihALPutQueue[i].batch.id))) { try { ihALPutQueue[i].resolve(false); } catch (_r) {} ihALPutQueue.splice(i, 1); } } catch (_q) {}
    try { for (let i = ihALPendingWrites.length - 1; i >= 0; i--) if (ihALPendingWrites[i] && set.has(String(ihALPendingWrites[i].id))) ihALPendingWrites.splice(i, 1); } catch (_p) {}
    try { set.forEach((id) => ihALFallbackBatchWriteQueue.delete(id)); } catch (_f) {}
    let stored = true;
    const list = Array.from(set); list.forEach((id) => { ihALLost.delete(id); if (!ihALDB) ihALGone.add(String(id)); });
    ihALGoneSave();
    if (ihALDB) {
      const del = () => new Promise((resolve) => {
        const db = ihALDB; if (!db) { resolve(false); return; }
        let i = 0;
        const next = () => {
          if (i >= list.length) { resolve(true); return; }
          const part = list.slice(i, i + 200); i += 200;
          try {
            const tx = db.transaction(["batches"], "readwrite"), store = tx.objectStore("batches");
            part.forEach((id) => store.delete(id));
            /* a deletion the storage refused is remembered for the next save */
            tx.oncomplete = next; tx.onerror = tx.onabort = function () { list.forEach((id) => ihALGone.add(String(id))); ihALGoneSave(); resolve(false); };
          } catch (_e) { list.forEach((id) => ihALGone.add(String(id))); ihALGoneSave(); resolve(false); }
        };
        next();
      });
      ihALWriteChain = ihALWriteChain.then(del, del);
      stored = await ihALWriteChain !== false;
if (stored && list.some(id => ihALGone.has(id))) {
list.forEach(id => ihALGone.delete(id));
try { localStorage.setItem("IH_AL_GONE_V1", JSON.stringify(Array.from(ihALGone))); } catch (_g) {}
}
}
try {
const key = "IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", rows = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(rows) && rows.length) localStorage.setItem(key, JSON.stringify(rows.filter(r => r && !set.has(String(r.id)))));
    } catch (_ls) {}
    try { if (window.ihDurable) { await window.ihDurable.flush(); await window.ihDurable.deleteBatches(list); } } catch (_d) {}
    ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
    return stored ? set.size : 0;
  }
   
  async function ihALPurgeUnsettled(dropFn) {
     
    const touched = new Set(); let marked = 0, noPlayMarked = 0;
    g_ihAL.batches.forEach((b) => {
      if (!b || !Array.isArray(b.markets)) return;
      b.markets.forEach((m) => {
        if (m && !m.result && !m.quarantined && dropFn(b, m)) {
          m.quarantined = true; marked++; if (String(m.decision || "") !== "PLAY") noPlayMarked++;
          if (!m.settlementNote) m.settlementNote = "Quarantined: no result obtainable from the feed.";
          touched.add(b);
        }
      });
    });
    touched.forEach((b) => { ihALRecomputeBatch(b); ihALSaveBatch(b); });
    if (marked) { g_ihAL.lastNotice = "Quarantined " + marked + " unsettleable market(s) (" + noPlayMarked + " NO PLAY). Kept, not deleted."; ihALInvalidateCaches(true); ihALSaveMeta(); ihALNotify(); }
    return { markets: marked, noPlay: noPlayMarked, batchesDeleted: 0, batchesTrimmed: touched.size };
  }
  
  function ihALEstimateBatchBytes(batch) {
    


    if (!batch || typeof batch !== "object") return 1024;
try { const j = JSON.stringify(batch); if (j) return Math.max(1024, Math.ceil(j.length * 1.7)); } catch (_eSize) {}
let units = 1800;
    const addText = (v, scale) => { if (typeof v === "string") units += Math.min(v.length, 12000) * (scale || 1); };
    [batch.id, batch.eventId, batch.eventKey, batch.league, batch.teamAName, batch.teamBName,
      batch.homeTeam, batch.awayTeam, batch.capturedAt, batch.eventDate].forEach((v) => addText(v, 1));
    const source = batch.sourceSnapshots || {};
    Object.keys(source).slice(0, 40).forEach((k) => {
      units += 80;
      const v = source[k];
      if (Array.isArray(v)) {
        units += Math.min(v.length, 160) * 100;
        v.slice(0, 160).forEach((r) => { if (r && typeof r === "object") { addText(r.label, 1); addText(r.value, 1); } });
      } else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 220) * 60;
      else addText(v, 1);
    });
    (Array.isArray(batch.markets) ? batch.markets : []).forEach((m) => {
      units += 1000;
      if (!m || typeof m !== "object") return;
      [m.marketKey, m.marketName, m.pick, m.originalPick, m.reason, m.settlementNote, m.modelVersion].forEach((v) => addText(v, 1));
      const f = m.features;
      if (f && typeof f === "object") {
        const keys = Object.keys(f).slice(0, 160);
        units += keys.length * 70;
        keys.forEach((k) => { const v = f[k]; if (typeof v === "string") addText(v, 1); else if (Array.isArray(v)) units += Math.min(v.length, 60) * 12; else if (v && typeof v === "object") units += Math.min(Object.keys(v).length, 120) * 18; });
      }
    });
    return Math.max(1024, Math.ceil(units * 1.7));
  }
  function ihALRefreshSizeEstimate() {
    if (!ihALSizeEstimateDirty) return;
    try {
      const next = new Map();
      let total = 0;
      g_ihAL.batches.forEach((b) => {
        if (!b || !b.id) return;
const estimate = Math.max(1024, ihALEstimateBatchBytes(b));
        b.__ihALApproxBytes = estimate;
        next.set(b.id, estimate);
        total += estimate;
      });
      ihALApproxBytesById = next;
      g_ihAL.storageBytesEstimate = total;
      ihALSizeEstimateDirty = false;
    } catch (_e) { g_ihAL.storageBytesEstimate = 0; }
  }
  function ihALUpdateBatchSizeEstimate(batch) {
    if (ihALSizeEstimateDirty) return; /* Design: the size of all records is measured when the Configs page shows it, not after every change */
    if (!batch || !batch.id) return;
    const oldBytes = Number(ihALApproxBytesById.get(batch.id)) || 0;
    const nextBytes = ihALEstimateBatchBytes(batch);
    batch.__ihALApproxBytes = nextBytes;
    ihALApproxBytesById.set(batch.id, nextBytes);
    g_ihAL.storageBytesEstimate = Math.max(0, Number(g_ihAL.storageBytesEstimate) - oldBytes + nextBytes);
  }
  function ihALNotify() {
    window.__ihLegacyLedgerRevision = (Number(window.__ihLegacyLedgerRevision) || 0) + 1;
    ihALInvalidateCaches(false);
    if (typeof renderConfigsPanel === "function" && typeof isTrackerConfigsView === "function" && isTrackerConfigsView()) {
      try { renderConfigsPanel(); } catch (_e) {}
    }
  }
  let ihALUnread = 0;
  function ihALNotRead(resolve) {
    ihALUnread++; g_ihAL.dbStatus = "IndexedDB read failed; what stands there is kept";
    g_ihAL.fallbackWarning = "The learner's storage could not be read. Nothing in it is changed; it is read again by itself.";
    const db = ihALDB; ihALDB = null; try { if (db) { db.onclose = null; db.close(); } } catch (_e) {}
    ihALNotify(); resolve(false);
    if (ihALUnread < 6) setTimeout(function () { ihALInitPromise = null; ihALInit(); }, 3000 * ihALUnread);
  }
  function ihALInit() {
    if (ihALInitPromise) return ihALInitPromise;
    ihALInitPromise = Promise.resolve(window.__ihNamespaceMigration).then(() => new Promise((resolve) => {
      if (!window.indexedDB) {
        g_ihAL.dbStatus = "local fallback";
        g_ihAL.fallbackWarning = "IndexedDB is unavailable in this browser context. A small localStorage fallback is active; export backups regularly.";
        try {
          const meta = JSON.parse(localStorage.getItem("IH_AUTONOMOUS_LEARNER_FALLBACK_META") || "null");
          if (meta) ihALMergeMeta(meta);
          const rows = JSON.parse(localStorage.getItem("IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") || "[]");
          if (Array.isArray(rows)) g_ihAL.batches = rows.filter(b => b && b.id && !ihALGone.has(String(b.id)));
        } catch (_e) {}
        ihALPendingWrites.forEach(b => { const ix = g_ihAL.batches.findIndex(x => x.id === b.id); if (ix >= 0) g_ihAL.batches[ix] = b; else g_ihAL.batches.push(b); }); /* they stay in the row: they are written right after this */
        ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
        g_ihAL.dbStatus = "local fallback";
        ihALNotify();
        resolve(false);
        return;
      }
      let req;
      try { req = indexedDB.open(IH_AL_DB_NAME, IH_AL_DB_VERSION); }
      catch (e) {
        g_ihAL.dbStatus = "fallback";
        g_ihAL.fallbackWarning = "IndexedDB open failed: " + String(e && e.message || e);
        resolve(false); return;
      }
      /* Design: a storage that never answers may not hold every pick for ever: after 7 seconds the engine goes on without it, and opens it again at the next question. */
      const giveUp = function (why) { if (g_ihAL.dbStatus !== "opening") return; g_ihAL.dbStatus = "fallback"; g_ihAL.fallbackWarning = "IndexedDB open failed: " + why; if (!ihALDB) ihALInitPromise = null; ihALNotify(); resolve(false); };
      setTimeout(function () { giveUp("open timed out"); }, 7000);
      req.onblocked = function () { giveUp("blocked by another tab"); };
      req.onupgradeneeded = function (ev) {
        ihALStores(ev.target.result);
};
      req.onerror = function () {
        g_ihAL.dbStatus = "fallback";
        g_ihAL.fallbackWarning = "IndexedDB could not open. Local browser storage fallback enabled.";
        try {
          const meta = JSON.parse(localStorage.getItem("IH_AUTONOMOUS_LEARNER_FALLBACK_META") || "null");
          if (meta) ihALMergeMeta(meta);
          const rows = JSON.parse(localStorage.getItem("IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES") || "[]");
          if (Array.isArray(rows)) g_ihAL.batches = rows.filter(b => b && b.id && !ihALGone.has(String(b.id)));
        } catch (_e) {}
        ihALPendingWrites.forEach(b => { const ix = g_ihAL.batches.findIndex(x => x.id === b.id); if (ix >= 0) g_ihAL.batches[ix] = b; else g_ihAL.batches.push(b); }); /* they stay in the row: they are written right after this */
        ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
        resolve(false);
      };
      req.onsuccess = function () {
        ihALDB = req.result;
        ihALDB.onclose = function () { ihALDropped(this); }; ihALDB.onversionchange = function () { try { this.close(); } catch (_e) {} ihALDropped(this, 5000); };
        try {
          const tx = ihALDB.transaction(["meta", "batches"], "readonly");
          const mr = tx.objectStore("meta").get("main");
           
          const br = tx.objectStore("batches").openCursor();
          let metaDone = false, batchesDone = false, readFailed = false, metaVal = null, batchesVal = [];
          const done = function () {
            if (!metaDone || !batchesDone) return;
            if (readFailed) { ihALNotRead(resolve); return; }
            ihALUnread = 0;
            if (metaVal) ihALMergeMeta(metaVal);
            g_ihAL.batches = (Array.isArray(batchesVal) ? batchesVal : []).filter(b => b && b.id && !ihALGone.has(String(b.id)));
            if (ihALGone.size) try { const gone = Array.from(ihALGone), t = ihALDB.transaction(["batches"], "readwrite"), s = t.objectStore("batches"); gone.forEach(id => s.delete(id)); t.oncomplete = () => { gone.forEach(id => ihALGone.delete(id)); ihALGoneSave(); }; } catch (_g) {}
            ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty();
            ihALPendingWrites.splice(0).forEach((b) => {
              const ix = g_ihAL.batches.findIndex((x) => x.id === b.id);
              if (ix >= 0) g_ihAL.batches[ix] = b; else g_ihAL.batches.push(b);
              ihALPutBatch(b);
            });
            try {
            const key = "IH_AUTONOMOUS_LEARNER_FALLBACK_BATCHES", left = JSON.parse(localStorage.getItem(key) || "[]");
            if (Array.isArray(left)) for (let i = left.length - 1; i >= 0; i--) if (!left[i] || ihALGone.has(String(left[i].id))) left.splice(i, 1); /* a deleted record does not come back */
            if (Array.isArray(left) && left.length) Promise.all(left.filter(b => b && b.id && !g_ihAL.batches.some(x => x.id === b.id)).map(b => {
            g_ihAL.batches.push(b);
            return ihALPutBatch(b);
            })).then(done => {
            if (done.every(x => x !== false)) localStorage.removeItem(key);
            });
            } catch (_left) {}
            g_ihAL.dbStatus = "IndexedDB persistent";
            g_ihAL.lastNotice = g_ihAL.lastNotice || "Ledger loaded";
            ihALSaveMeta();
            ihALNotify();

            try {
              if (window.ihDurable) setTimeout(function () {
                window.ihDurable.syncLedger({
                  getBatches: function () { return g_ihAL.batches; },
                  add: function (b) { g_ihAL.batches.push(b); ihALPutBatch(b); },
                  mergeMeta: function (m) { ihALMergeMeta(m); },
                  finish: function (n) { ihALInvalidateCaches(true); ihALMarkSizeEstimateDirty(); g_ihAL.lastNotice = "Recovered " + n + " runs from the durable copy."; ihALSaveMeta(); ihALNotify(); }
                });
              }, 1200);
            } catch (_ds) {}
            resolve(true);
          };
          mr.onsuccess = function () { metaVal = mr.result || null; metaDone = true; done(); };
          mr.onerror = function () { readFailed = true; metaDone = true; done(); };
          br.onsuccess = function () {
            const cursor = br.result;
            if (cursor) {
              batchesVal.push(cursor.value);
              cursor.continue();
            } else {
              batchesDone = true;
              done();
            }
          };
          br.onerror = function () { readFailed = true; batchesDone = true; done(); };
        } catch (_e) {
          ihALNotRead(resolve);
        }
      };
    }));
    return ihALInitPromise;
  }
