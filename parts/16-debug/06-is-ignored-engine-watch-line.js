/* PART of index.html. */

 
 
function isIgnoredEngineWatchLine(line = "") {
   
  const text = String(line || "")
    .toLowerCase()
    .trim();
  if (!text) return false;
   
  const _ignored = (
    text.includes("service worker registration failed (non-fatal)") ||
    text.includes("worker path unavailable") ||
    text.includes("normal fallback") ||
    text.includes("worker fetch failed") ||
    text.includes("validation failed") ||
    text.includes("run blocked missing league") ||
    text.includes("run blocked duplicate teams") ||
    text.includes("final prediction integrity") ||
    text.includes("finished with no tracker changes") ||
    text.includes("no tracker changes") ||
    text.includes('confidence":"nan') ||
    text.includes('"no-play"') ||
    text.includes("critical network block") ||
    text.includes("fetch is aborted") ||
    text.includes("hydrate failed") ||
    text.includes("/statistics") ||
    text.includes("direct allowlisted fetch failed") ||
    text.includes("ss event statistics") ||
    text.includes("watchdog fetch") ||
    text.includes("cloud-sync") ||
    text.includes("worker timeout") ||
    text.includes("fallback proxy") ||
    text.includes("http 400") ||
    text.includes("http 403") ||
    text.includes("soft-fail")
  );
  if (_ignored && typeof bumpIgnoredTransport === "function") bumpIgnoredTransport("watch-line-ignore");
  return _ignored;
}

 
 
if (!window.__IH_GLOBAL_REJECTION_LISTENER__) {
  window.__IH_GLOBAL_REJECTION_LISTENER__ = function (event) {
    const err = event && event.reason;
    const detail = { message: err && err.message ? err.message : String(err), stack: err && err.stack ? err.stack : "No stack trace available", expected: !!(err && err.ihExpectedNetwork === true) };
    if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
  };
  window.addEventListener("unhandledrejection", window.__IH_GLOBAL_REJECTION_LISTENER__);
}

 
 

 

 
 

 
 

 
 
 
 
 

 
 
function getTrackerStateDebugScore(state) {
  return getTrackerStateLocalScore(state || {});
}
 
