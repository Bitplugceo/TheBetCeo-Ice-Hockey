/* PART of index.html. */
 

 
 
function _ihIdbTx(mode, work, timeoutMs) {
   
  return initIHDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        let done = false;
        let result;
         
        const finish = (fn, v) => {
          if (done) return;
          done = true;
          clearTimeout(t);
          fn(v);
        };
         
        let tx;
        const t = setTimeout(() => {
          try { if (tx) tx.abort(); } catch (_a) {} /* a save that was given up must not land later */
          finish(reject, new Error("IndexedDB " + mode + " timeout"));
          _ihResetDb();
        }, timeoutMs || 5000);
         
        try {
          tx = db.transaction(IH_STORE_NAME, mode);
        } catch (e) {
          _ihResetDb();
          finish(reject, e);
          return;
        }
        tx.oncomplete = () => finish(resolve, result);
        tx.onabort = () => finish(reject, tx.error || new Error("IndexedDB transaction aborted"));
        tx.onerror = () => finish(reject, tx.error || new Error("IndexedDB transaction error"));
         
        try {
          const req = work(tx.objectStore(IH_STORE_NAME));
           
          if (req) {
             
            req.onsuccess = () => {
              result = req.result;
            };
          }
        } catch (e) {
          finish(reject, e);
          try { tx.abort(); } catch (_a) {}
        }
      }),
  );
}
 

 
 

 
 
function ihNewerTrackerCopy(idbVal, lsRaw) {
  if (lsRaw == null) return idbVal;
  let lsVal;
  try { lsVal = JSON.parse(lsRaw); } catch (_e) { lsVal = lsRaw; }
  if (idbVal === undefined || idbVal === null) return lsVal;
  const stamp = (v) => { try { const o = typeof v === "string" ? JSON.parse(v) : v; const t = Date.parse(o && o.updatedAt); return Number.isFinite(t) ? t : -Infinity; } catch (_e) { return -Infinity; } };
  const a = stamp(lsVal), b = stamp(idbVal); /* the same time: the small copy, because a good save to the large storage takes the small one away */
  return a > b || (a === b && a > -Infinity) ? lsVal : idbVal;
}
async function readAsyncStorage(key) {
   
  try {
    const idbVal = await _ihIdbTx("readonly", (store) => store.get(key), 4000);
    let lsRaw = null;
    try { lsRaw = localStorage.getItem(key); } catch (_ls) {}
    return ihNewerTrackerCopy(idbVal, lsRaw);
  } catch (err) {
     
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return undefined;
       
      try {
        return JSON.parse(raw);
      } catch (e) {
        return raw;
      }
    } catch (lsErr) {
      console.error("[IH Engine] readAsyncStorage localStorage fallback failed", lsErr);
      return undefined;
    }
  }
}

 
 

const IH_TRACKER_HEAVY_FIELDS = ["diagnostics", "fatigueDiagnostics", "fatigueDiag", "advancedStatsDiagnostic", "volatilityDiagnostic",
  "engineABSnapshot", "integrityDecisionPath", "calibrationProvenance", "marketIntegrity"];
 
