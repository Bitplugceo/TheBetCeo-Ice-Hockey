/* PART of index.html. */

 
 
let g_trackerFallbackUserKey = "";
 
function getTrackerUserKey() {
   
  if (TRACKER_FIXED_USER_KEY && TRACKER_FIXED_USER_KEY.trim()) {
    const pinned = TRACKER_FIXED_USER_KEY.trim();
    g_trackerFallbackUserKey = pinned;
     
    try {
      localStorage.setItem(TRACKER_USER_KEY_STORAGE, pinned);
    } catch (err) {
      engineDebug("TRACKER_USER_KEY_STORAGE save failed", { error: err?.message || String(err) });
    }
    return pinned;
  }
  if (g_trackerFallbackUserKey) return g_trackerFallbackUserKey;
   
  try {
    let key = localStorage.getItem(TRACKER_USER_KEY_STORAGE) || "";
     
    if (!key) {
       
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        key = crypto.randomUUID();
      }   else if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
         
        key =
          "trk_" +
          Date.now() +
          "_" +
          Math.random().toString(36).slice(2, 11) +
          Math.random().toString(36).slice(2, 11);
      }   else {
        key = "trk_legacy_" + Date.now() + "_" + Date.now().toString(36);
      }
      localStorage.setItem(TRACKER_USER_KEY_STORAGE, key);
    }
    g_trackerFallbackUserKey = key;
    return key;
  } catch (err) {
    console.error("[IH Engine] Fatal storage error generating tracking key.", err);
    engineDebug("CRITICAL: Storage blocked. Tracker disabled.");
     
    triggerGlobalEngineAlert(
      "STORAGE BLOCKED: The Tracker cannot function in strict Private Mode. Sync is disabled.",
    );
    return null;
  }
}
 
function getTrackerLocalStateStableKey() {
  const key = getTrackerUserKey();
  return key ? TRACKER_LOCAL_STATE_PREFIX + key : null;
}
 
function getTrackerLocalStateBuildKey(buildKey = APP_BUILD_VERSION) {
  const userKey = getTrackerUserKey();
  if (!userKey) return null;
  return TRACKER_LOCAL_STATE_PREFIX + String(buildKey || "") + "_" + userKey;
}
 
function getTrackerLocalStateCandidateKeys() {
  const keys = [getTrackerLocalStateStableKey(), getTrackerLocalStateBuildKey(APP_BUILD_VERSION)];
   
  TRACKER_LEGACY_BUILD_KEYS.forEach((buildKey) => {
    keys.push(getTrackerLocalStateBuildKey(buildKey));
  });
  return [...new Set(keys.filter(Boolean))];
}
 
