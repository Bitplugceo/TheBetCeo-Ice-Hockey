/* PART of index.html. */
(function () {
  "use strict";
  var VERSION = "ih-namespace-migration-v3";
  var DB_MOVES = [
    { old: ["IH_BB_DURABLE_V1"], next: "IH_DURABLE_V1" },
    { old: ["IH_BB_AUTONOMOUS_LEARNER_DB_V1"], next: "IH_AUTONOMOUS_LEARNER_DB_V1" },
    { old: ["IH_BBEngineData"], next: "IH_ENGINE_DATA" },
    { old: ["IH_BB_AUTOPARLAY_DB"], next: "IH_AUTOPARLAY_DB" },
    { old: ["IH_BB_OMEGA_DB_V1"], next: "IH_OMEGA_DB_V1" }
  ];
  var status = { version: VERSION, localStorageCopied: 0, databasesCopied: [], errors: [] };
  window.__ihNamespaceMigrationStatus = status;

  function v2Target(key) {
    var target = null;
    if (/^BKARCH_BB_OMEGA_KV_/i.test(key)) target = key.replace(/^BKARCH_BB_OMEGA_KV_/i, "IH_LEARNER_KV_");
        else if (/^BKARCH_BB_QX_STORE_V1$/i.test(key)) target = "IH_PERIOD_STORE_V1";
        else if (/^BKARCH_BB_AP_REVERSE_INTEL_V1$/i.test(key)) target = "IH_REVERSE_INTEL_V1";
        else if (/^BKARCH_BB_/i.test(key)) target = key.replace(/^BKARCH_BB_/i, "IH_");
        else if (/^BKARCH_bb(?=[A-Za-z0-9_])/i.test(key)) target = key.replace(/^BKARCH_bb/i, "ih");
        else if (/^BB_OMEGA_KV_/i.test(key)) target = key.replace(/^BB_OMEGA_KV_/i, "IH_LEARNER_KV_");
        else if (/^BB_QX_STORE_V1$/i.test(key)) target = "IH_PERIOD_STORE_V1";
        else if (/^BB_AP_REVERSE_INTEL_V1$/i.test(key)) target = "IH_REVERSE_INTEL_V1";
        else if (/^BB_/i.test(key)) target = key.replace(/^BB_/i, "IH_");
        else if (/^bb(?=[A-Za-z0-9_])/.test(key)) target = key.replace(/^bb/, "ih");
    return target === key ? null : target;
  }
  function migrateLocalStorage() {
    try {
      var ls = window.localStorage, keys = [];
      if (ls.getItem("IH_STORAGE_NAMESPACE_VERSION") === VERSION) return;
      for (var i = 0; i < ls.length; i++) keys.push(ls.key(i));
      var purgeShadow = false, PURGED = /^(IH_LOCKED_CONFIG_V1$|IH_TUNABLE_PARAM_|IH_TUNER_PROPOSAL_|IH_TUNER_APPLY_HISTORY_)/;
      keys.forEach(function (key) {
        if (!key || !/^(BB_|bb[A-Za-z0-9_]|BKARCH_BB_|BKARCH_bb)/.test(key)) return;
        var t = v2Target(key); if (!t) return;
        try {
          var bv = ls.getItem(key), iv = ls.getItem(t);
          if (iv != null && bv != null && iv === bv && iv.length > 32) { ls.removeItem(t); status.localStorageRemoved = (status.localStorageRemoved || 0) + 1; if (t === "IH_SHADOW_BLOCKED") purgeShadow = true; }
        } catch (_u) {}
      });
      if (purgeShadow) { try { ls.setItem("IH_PURGE_BB_SHADOW_V1", "1"); } catch (_p) {} }
      keys.forEach(function (key) {
        if (key && PURGED.test(key)) { try { ls.removeItem(key); } catch (_t) {} }
      });
      keys.forEach(function (key) {
        if (!key) return;
        var target = /^IH_BB_/.test(key) ? key.replace(/^IH_BB_/, "IH_") : null;
        if (!target || target === key || PURGED.test(target)) return; /* what was thrown away does not come back from its second copy */
        try {
          if (ls.getItem(target) == null) {
            var value = ls.getItem(key);
            if (value != null) { ls.setItem(target, value); status.localStorageCopied++; }
          }
        } catch (copyError) { status.errors.push("localStorage " + key + ": " + String(copyError && copyError.message || copyError)); }
      });
      if (!status.errors.length) { try { ls.setItem("IH_STORAGE_NAMESPACE_VERSION", VERSION); } catch (_e) {} } /* a copy that failed is tried again at the next start */
    } catch (e) { status.errors.push("localStorage migration: " + String(e && e.message || e)); }
  }

  function openDb(name, version) {
    return new Promise(function (resolve, reject) {
      var req;
      try { req = version == null ? indexedDB.open(name) : indexedDB.open(name, version); }
      catch (e) { reject(e); return; }
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error("Could not open " + name)); };
      req.onblocked = function () { reject(new Error("Database open blocked: " + name)); };
    });
  }
  function listDbNames() {
    if (typeof indexedDB.databases !== "function") return Promise.resolve(null);
    return indexedDB.databases().then(function (rows) { return new Set((rows || []).map(function (x) { return x && x.name; }).filter(Boolean)); });
  }
  function readStore(db, name) {
    return new Promise(function (resolve, reject) {
      try {
        var tx = db.transaction([name], "readonly"), store = tx.objectStore(name);
        var valuesReq = store.getAll(), keysReq = store.getAllKeys();
        var values, keys, a = false, b = false;
        function done() { if (a && b) resolve({ values: values || [], keys: keys || [], keyPath: store.keyPath, autoIncrement: store.autoIncrement, indexes: Array.from(store.indexNames).map(function (n) { var ix = store.index(n); return { name: n, keyPath: ix.keyPath, unique: ix.unique, multiEntry: ix.multiEntry }; }) }); }
        valuesReq.onsuccess = function () { values = valuesReq.result; a = true; done(); };
        keysReq.onsuccess = function () { keys = keysReq.result; b = true; done(); };
        valuesReq.onerror = keysReq.onerror = function () { reject(tx.error || new Error("Could not read " + name)); };
      } catch (e) { reject(e); }
    });
  }
  function copyDb(oldName, newName) {
    return listDbNames().then(function (knownNames) {
      if (knownNames && !knownNames.has(oldName)) return false;
      return openDb(oldName).then(function (oldDb) {
        var sourceNames = Array.from(oldDb.objectStoreNames || []);
        if (!sourceNames.length) { try { oldDb.close(); } catch (_e) {} return false; }
        return Promise.all(sourceNames.map(function (n) {
          return readStore(oldDb, n).then(function (data) { return { name: n, data: data }; });
        })).then(function (stores) {
          return openDb(newName).then(function (existing) {
            var missing = stores.some(function (entry) {
              if (!existing.objectStoreNames.contains(entry.name)) return true;
              var st = existing.transaction([entry.name], "readonly").objectStore(entry.name);
              return entry.data.indexes.some(function (ix) { return !st.indexNames.contains(ix.name); });
            });
            if (!missing) return copyRecords(existing);
            var nextVersion = existing.version + 1;
            try { existing.close(); } catch (_e) {}
            return openWithSchema(newName, nextVersion, stores).then(copyRecords);
          });
          function openWithSchema(name, version, schema) {
            return new Promise(function (resolve, reject) {
              var req;
              try { req = indexedDB.open(name, version); } catch (e) { reject(e); return; }
              req.onupgradeneeded = function () {
                var db = req.result;
                schema.forEach(function (entry) {
                  var d = entry.data, store;
                  if (!db.objectStoreNames.contains(entry.name)) {
                    var opts = {};
                    if (d.keyPath != null) opts.keyPath = d.keyPath;
                    if (d.autoIncrement) opts.autoIncrement = true;
                    store = db.createObjectStore(entry.name, opts);
                  } else store = req.transaction.objectStore(entry.name);
                  d.indexes.forEach(function (ix) {
                    try { if (!store.indexNames.contains(ix.name)) store.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multiEntry }); } catch (_e) {}
                  });
                });
              };
              req.onsuccess = function () { resolve(req.result); };
              req.onerror = function () { reject(req.error || new Error("Upgrade failed: " + name)); };
              req.onblocked = function () { reject(new Error("Upgrade blocked: " + name)); };
            });
          }
          function copyRecords(newDb) {
            return Promise.all(stores.map(function (entry) {
              var data = entry.data;
              return new Promise(function (resolve, reject) {
                try {
                  var tx = newDb.transaction([entry.name], "readwrite"), store = tx.objectStore(entry.name);
                  var keysReq = store.getAllKeys();
                  keysReq.onsuccess = function () {
                    var have = new Set(keysReq.result || []);
                    data.values.forEach(function (value, i) {
                      var key = data.keys[i];
                      if (have.has(key)) return;
                      if (data.keyPath == null) store.put(value, key); else store.put(value);
                    });
                  };
                  tx.oncomplete = function () { resolve(true); };
                  tx.onerror = tx.onabort = function () { reject(tx.error || new Error("Copy failed: " + entry.name)); };
                } catch (e) { reject(e); }
              });
            })).then(function () {
              try { newDb.close(); } catch (_e) {}
              try { oldDb.close(); } catch (_e) {}
              return true;
            }, function (e) {
              try { newDb.close(); } catch (_e) {}
              try { oldDb.close(); } catch (_e) {}
              throw e;
            });
          }
        });
      });
    }).catch(function (e) {
      status.errors.push(oldName + " -> " + newName + ": " + String(e && e.message || e));
      return false;
    });
  }

  migrateLocalStorage();
  window.__ihNamespaceMigration = (function () {
    if (!window.indexedDB) return Promise.resolve(status);
    return DB_MOVES.reduce(function (p, move) {
      return p.then(function () {
        return move.old.reduce(function (q, oldName) { return q.then(function (copied) { return copied ? true : copyDb(oldName, move.next); }); }, Promise.resolve(false)).then(function (copied) { if (copied) status.databasesCopied.push(move.next); });
      });
    }, Promise.resolve()).then(function () { return status; }, function (e) { status.errors.push(String(e && e.message || e)); return status; });
  })();
})();
