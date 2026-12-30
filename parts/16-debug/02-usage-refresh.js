/* PART of index.html. */
 
 
window.__BETCEO_ENGINE_BOOT_SEEN = true;
 
window.__BETCEO_ENGINE_PARSE_OK = true;

 
 
window.__BETCEO_SESSION_ID = (function () {
   
  try {
     
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return "sess_" + crypto.randomUUID();
    }
  } catch (_eUuid) {}
  return "sess_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
})();

 
 
window.__IH_SOFT_FAIL_COUNT = 0;
 
window.__IH_IGNORED_TRANSPORT_COUNT = 0;

 
 
function reportSoftFailure(scope, err) {
   
  try {
    window.__IH_SOFT_FAIL_COUNT = (window.__IH_SOFT_FAIL_COUNT || 0) + 1;
    var msg = err && err.message ? err.message : String(err || "unknown");
    console.warn("[IH SoftFailure]", scope || "unknown", msg, err);
  } catch (_rsf) {}
}
 
window.reportSoftFailure = reportSoftFailure;

 
 
function bumpIgnoredTransport(reason) {
   
  try {
    window.__IH_IGNORED_TRANSPORT_COUNT = (window.__IH_IGNORED_TRANSPORT_COUNT || 0) + 1;
  } catch (_bit) {}
}
 
window.bumpIgnoredTransport = bumpIgnoredTransport;

 
 
 

 
 
 
 

 
 
const APP_BUILD_VERSION = "v27_permanent_fixpack_20261016";

 
 
window.__IH_INTEGRITY_BUILD__ = "v25_integrity_harden_20260920_widerange_persistence_ui_v6";
 
const STANDALONE_BUILD_MARKER = "ih_engine_standalone_build";

 
 
const WORKER_URL = "https://thebetceo-icehockey.dianatiaseca06.workers.dev/";
let g_ihUsage = null, g_ihUsageAt = 0, g_ihUsageTimer = null;
function ihUsageFmt(n) { n = Number(n) || 0; return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n); }
function ihUsageBadgeHtml() {
  const u = g_ihUsage; const txt = u && u.ok ? ihUsageFmt(u.used) + "/100k" : "…/100k";
  const pct = u && u.ok ? u.used / (u.cap || 100000) : 0; const col = pct >= 0.9 ? "#ff5c61" : pct >= 0.7 ? "#ffcf73" : "#7d8590";
  return '<span id="ihUsageBadge" title="Cloudflare worker requests today (the whole account this engine runs on, UTC day)" style="position:absolute;top:3px;right:8px;font-size:9px;font-weight:800;color:' + col + ';letter-spacing:.3px;">' + txt + "</span>";
}
async function ihUsageRefresh() {
  if (g_ihUsageTimer) clearTimeout(g_ihUsageTimer);
  g_ihUsageTimer = setTimeout(() => { const ov = document.getElementById("afdbOverlay"); if (ov && ov.style.display !== "none") ihUsageRefresh(); else g_ihUsageTimer = null; }, 5 * 60e3);
  if (Date.now() - g_ihUsageAt < 60e3 && g_ihUsage) return;
  g_ihUsageAt = Date.now();
  try { const r = await fetch(WORKER_URL.replace(/\/+$/, "") + "/usage/v1", { signal: AbortSignal.timeout(15000), cache: "no-store" }); const j = await r.json(); if (j && j.ok) g_ihUsage = j; } catch (_e) {}
  const el = document.getElementById("ihUsageBadge"); if (el) el.outerHTML = ihUsageBadgeHtml();
}

 
 



 
 
 

 
 
function hockeyIsEvent(ev) {
  if (!ev || typeof ev !== "object") return false;
  const sportSlug = String(
    ev?.tournament?.category?.sport?.slug || ev?.sport?.slug || ev?.category?.sport?.slug || "",
  ).toLowerCase().replace(/_/g, "-");
  if (sportSlug && sportSlug !== "ice-hockey" && sportSlug !== "icehockey") return false;
  return ev.homeTeam?.id != null && ev.awayTeam?.id != null;
}

/* LOCKED INPUT hockeyFinalGoals: owner order, do not change. */
function hockeyFinalGoals(scoreObj) {
  if (!scoreObj || typeof scoreObj !== "object") return NaN;
  const candidates = [scoreObj.current, scoreObj.display, scoreObj.normaltime];
  for (const value of candidates) {
    if (value === null || value === undefined || value === "") continue;
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0 && Number.isInteger(n)) return n;
  }
  return NaN;
}
/* END LOCKED INPUT */
