/* PART of index.html. */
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

 
 
