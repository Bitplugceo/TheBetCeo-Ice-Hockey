/* PART of index.html. Inside installIHAutonomousLearner, piece 1 of 16. */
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
