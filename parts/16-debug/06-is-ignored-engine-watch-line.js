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
 
function updateTrackerInsightsButton() {
  const copyBtn = document.getElementById("trackerCopyDataBtn");
  const configBtn = document.getElementById("trackerConfigBtn");
  const militaryBtn = document.getElementById("trackerMilitaryRaidBtn");
  const titleEl = document.getElementById("trackerHeadTitle");
   
  if (titleEl) {
     
    if (isTrackerPicksView()) titleEl.textContent = "Tracked Picks";
     
    else if (isTrackerDebugView()) titleEl.textContent = "System Logs";
    else if (isTrackerReportView()) titleEl.textContent = "Engine Report";
    else if (isTrackerConfigsView()) titleEl.textContent = "Self-Learning Engine";
    else if (isTrackerHealthView()) titleEl.textContent = "Engine Health";
  }
   
  if (militaryBtn) {
    militaryBtn.style.display = isTrackerConfigsView() || isTrackerHealthView() ? "none" : "";
  }
   
   
   
   
  if (copyBtn) {
    copyBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
    copyBtn.textContent = "📋";
    copyBtn.title = isTrackerReportView() ? "Copy tracker report" : "Copy entire Learning page, including collapsed sections";
     
    

    copyBtn.onclick = null;
  }
   
  if (configBtn) {
    configBtn.style.display = isTrackerReportView() || isTrackerConfigsView() ? "" : "none";
  }
}

 
 
function copyTextToClipboard(text, done) {
  const payload = String(text == null ? "" : text);
   
  const finish = function (ok) {
     
    try {
      if (typeof done === "function") done(!!ok);
    } catch (_eDone) {}
  };
   
  const legacyCopy = function () {
     
    try {
      const ta = document.createElement("textarea");
      ta.value = payload;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
      document.body.appendChild(ta);
try { ta.focus(); ta.select(); try { ta.setSelectionRange(0, payload.length); } catch (_eSel) {} return !!document.execCommand("copy"); } finally { ta.remove(); }
    } catch (_eLegacy) {
      return false;
    }
  };
   
  try {
     
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
       
      navigator.clipboard.writeText(payload).then(
        function () { finish(true); },
        function () { finish(legacyCopy()); },
      );
      return;
    }
  } catch (_eClip) {}
  finish(legacyCopy());
}
