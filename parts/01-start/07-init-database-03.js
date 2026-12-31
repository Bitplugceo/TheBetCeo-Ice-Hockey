/* PART of index.html. */
function _ihResetDb() {
   
  try {
    if (_ihDbHandle) _ihDbHandle.close();
  } catch (_c) {}
  _ihDbHandle = null;
  _ihDbPromise = null;
}
 
 

 
 
function initIHDatabase() {
  if (_ihDbPromise) return _ihDbPromise;
   
  const p = Promise.race([Promise.resolve(window.__ihNamespaceMigration), new Promise((_r, no) => setTimeout(() => no(new Error("IndexedDB move of names timeout")), 4000))]).then(() => new Promise((resolve, reject) => {
    let settled = false;
     
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("IndexedDB open timeout"));
    }, 4000);
    let request;
     
    try {
      request = indexedDB.open(IH_DB_NAME, 1);
    } catch (e) {
      clearTimeout(timer);
      settled = true;
      reject(e);
      return;
    }
     
    request.onupgradeneeded = (e) => {
       
      if (!e.target.result.objectStoreNames.contains(IH_STORE_NAME)) {
        e.target.result.createObjectStore(IH_STORE_NAME);
      }
    };
     
    request.onsuccess = () => {
      const db = request.result;
      clearTimeout(timer);
       
      if (settled) {
        try { db.close(); } catch (_c) {}
        return;
      }
      settled = true;
      db.onclose = () => { if (_ihDbHandle === db) _ihResetDb(); };
      db.onversionchange = () => { try { db.close(); } catch (_c) {} if (_ihDbHandle === db) _ihResetDb(); };
      _ihDbHandle = db;
      resolve(db);
    };
     
    request.onerror = () => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(request.error || new Error("IndexedDB open failed"));
    };
    request.onblocked = () => {};
  }));
  _ihDbPromise = p;
   
  p.catch(() => {
    if (_ihDbPromise === p) _ihDbPromise = null;
  });
  return p;
}
