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
 
function ihLeanTrackerJson(value, dropSnapshots) {
   
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : JSON.parse(JSON.stringify(value));
    const lean = (p) => { if (!p || typeof p !== "object") return p; const o = { ...p }; IH_TRACKER_HEAVY_FIELDS.forEach((k) => delete o[k]); if (dropSnapshots) delete o.snapshot; return o; };
    if (Array.isArray(parsed.activePicks)) parsed.activePicks = parsed.activePicks.map(lean);
    if (Array.isArray(parsed.archivedPicks)) parsed.archivedPicks = parsed.archivedPicks.map(lean);
    return JSON.stringify(parsed);
  } catch (_e) {
    return null;
  }
}

 
 
 
async function writeAsyncStorage(key, value) {
   
  try {
     
    await _ihIdbTx(
      "readwrite",
      (store) => {
        store.put(value, key);
        return null;
      },
      6000,
    );
    try { localStorage.removeItem(key); } catch (_rm) {}
    return typeof value === "string" ? value : JSON.stringify(value);
  } catch (err) {
     
    try {
      let serialized = typeof value === "string" ? value : JSON.stringify(value);
      if (serialized.length > 4500000 && serialized.includes('"archivedPicks"')) serialized = ihLeanTrackerJson(serialized, false) || serialized;
      localStorage.setItem(key, serialized);
       
      console.warn(
        "[IH Engine] writeAsyncStorage: IndexedDB unavailable, using localStorage fallback.",
        { key },
      );
       
      try {
        var ban = document.getElementById("ihSaveFailedBanner");
         
        if (!ban) {
          ban = document.createElement("div");
          ban.id = "ihSaveFailedBanner";
          ban.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:100000;background:#8b1a1a;color:#fff;padding:10px 14px;font-weight:900;text-align:center;cursor:pointer";
          ban.textContent = "⚠ IndexedDB unavailable — tracker saved to localStorage only; click to dismiss";
          ban.onclick = function () { ban.style.display = "none"; };
          (document.body || document.documentElement).appendChild(ban);
        }   else {
          ban.style.display = "block";
        }
        if (typeof reportSoftFailure === "function") reportSoftFailure("writeAsyncStorage-idb", err);
      } catch (_ban) { if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _ban); }
      return serialized;
    } catch (lsErr) {
       
      if (
        lsErr.name === "QuotaExceededError" &&
        typeof value === "string" &&
        value.includes('"archivedPicks"')
      ) {
         
        try {

          const leanest = ihLeanTrackerJson(value, true);
           
          if (leanest) {
            localStorage.setItem(key, leanest);
            return leanest;
          }
        } catch (rescueErr) {
           
          engineDebug("writeAsyncStorage rescue-parse failed", {
            error: rescueErr?.message || String(rescueErr),
          });
        }
      }
       
      try {
        let bar = document.getElementById("ihSaveLost");
        if (!bar) { bar = document.createElement("div"); bar.id = "ihSaveLost"; bar.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#7f1d1d;color:#fff;padding:10px 12px;border-radius:8px;font-size:12px;cursor:pointer"; bar.onclick = function () { bar.style.display = "none"; }; (document.body || document.documentElement).appendChild(bar); }
        bar.textContent = "⚠ The storage of this phone is full or closed: this save did not happen. Tap to close."; bar.style.display = "block";
      } catch (_bar) {}
      console.error(
        "[IH Engine] writeAsyncStorage localStorage fallback failed — data NOT saved:",
        lsErr?.name,
        lsErr?.message,
      );
      engineDebug("storage write failed", { key, error: lsErr?.name || String(lsErr) });
      return false;
    }
  }
}

 
 
const TRACKER_USER_KEY_STORAGE = "ih_engine_tracker_user_key";
 
const TRACKER_LOCAL_STATE_PREFIX = "ih_engine_tracker_state_";
 
const TRACKER_SAVE_DEBOUNCE_MS = 10000;

 
 
const TRACKER_NETWORK_TIMEOUT_MS = IH_CONFIG.timeouts.fetch;
 

 
 
const TRACKER_FIXED_USER_KEY = "THE_BET_CEO_KEY_H_ICEHOCKEY";

 
 
 
const ENGINE_MODEL_VERSION = "ih-poisson-v1";

 
 
const TRACKER_LEARNING_ENABLED = true;
 
const TRACKER_LEGACY_BUILD_KEYS = [
  "tracker_cleanup_v11_soft_live",
  "tracker_cleanup_v9",
  "tracker_cleanup_v8",
  "tracker_cleanup_v7",
  "tracker_cleanup_v6",
  "tracker_cleanup_v5",
  "tracker_cleanup_v4"];

 
 
const ENGINE_LINE_MEMORY_STORAGE = "ih_engine_line_memory_v1";

 
 
const ENGINE_LINE_MEMORY_TTL_MS = 14 * 24 * 60 * 60 * 1000;

 
 
function purgeLineMemoryTTL(mem) {
  const out = {};
  const now = Date.now();
  const srcMem = mem && typeof mem === "object" ? mem : {};
   
  Object.keys(srcMem).forEach(function (k) {
    const e = srcMem[k];
    if (!e) return;
    const ts = Number(e.updatedAt || e.ts || 0);
if (!(ts > 0) || now - ts > ENGINE_LINE_MEMORY_TTL_MS) return;
    out[k] = e;
  });
  return out;
}

 
 
let g_engineLineMemory = (function () {
   
  try {
    const stored = JSON.parse(localStorage.getItem(ENGINE_LINE_MEMORY_STORAGE) || "null");
    const raw = stored && typeof stored === "object" ? stored : {};
    return purgeLineMemoryTTL(raw);
  } catch (_e) {
    return {};
  }
})();
