/* PART of index.html. */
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
