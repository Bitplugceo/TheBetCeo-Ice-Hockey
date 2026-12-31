/* PART of index.html. */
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
