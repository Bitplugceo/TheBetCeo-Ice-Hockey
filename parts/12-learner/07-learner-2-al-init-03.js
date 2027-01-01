/* PART of index.html. Inside installIHAutonomousLearner, piece 2 of 16. */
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
        g_ihAL.batches.forEach((b) => { try { if (window.IHRegradeSaved && window.IHRegradeSaved.batch(b)) ihALPutBatch(b); } catch (_rg) {} }); /* LOCKED #53: saved learner/shadow rows corrected on load, settlement preserved */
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
        g_ihAL.batches.forEach((b) => { try { if (window.IHRegradeSaved && window.IHRegradeSaved.batch(b)) ihALPutBatch(b); } catch (_rg) {} }); /* LOCKED #53: saved learner/shadow rows corrected on load, settlement preserved */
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
            g_ihAL.batches.forEach((b) => { try { if (window.IHRegradeSaved && window.IHRegradeSaved.batch(b)) ihALPutBatch(b); } catch (_rg) {} }); /* LOCKED #53: saved learner/shadow rows corrected on load, settlement preserved */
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

