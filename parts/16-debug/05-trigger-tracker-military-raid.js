/* PART of index.html. */

 
 
window.AFDB = AFDB;

 
 
window.openVisualReportFromDebug = function () {
  if (typeof AFDB !== "undefined" && typeof AFDB.close === "function") AFDB.close();
  if (typeof openTrackerModal === "function") openTrackerModal();
  if (typeof setTrackerModalView === "function") setTrackerModalView("report");
};

 
 
function openEngineErrorDebug() {
  renderHeaderErrorState();
   
  if (typeof AFDB !== "undefined" && typeof AFDB.open === "function") {
    AFDB.open();
    return;
  }
   
  if (typeof openTrackerModal === "function") {
    openTrackerModal();
    if (typeof setTrackerModalView === "function") setTrackerModalView("debug");
  }
}

 
 
function applyGlobalEngineAlertState() {
  const on = !!(AppState.ui && AppState.ui.alertNeedsReview);
   
  try {
     
    if (on) document.body.classList.add("engine-alert");
    else document.body.classList.remove("engine-alert");
  } catch (_e) {}
  renderHeaderErrorState();
  if (typeof updateTrackerInsightsButton === "function") updateTrackerInsightsButton();
}

 
 
function triggerGlobalEngineAlert(line = "") {
   
  

  try {
    const _sig = window.__abortSignal;
    if (!/UNHANDLED PROMISE REJECTION|crashed:/.test(String(line || "")) && /fetch|summary|proxy|direct skipped|abort/i.test(String(line || "")) && (!_sig || _sig.aborted) && window.__ihMatchGen) return;
  } catch (_e) {}
  if (line) AppState.ui.alertLastLine = String(line);
  if (line && ownAlarmText(line)) AppState.ui.alertOwnLine = String(line);
  AppState.ui.alertNeedsReview = true;
   
  try {
    document.body.classList.add("engine-alert");
    const btn = document.getElementById("headerErrorBtn");
     
    if (btn) {
      btn.classList.add("active");
      btn.style.display = "";
      btn.style.opacity = "1";
      btn.style.pointerEvents = "auto";
      btn.title = String(AppState.ui.alertLastLine || "Engine error — review");
    }
  } catch (_e) {}
}

 
 
/* an alarm about the storage or a crash stays until it is solved: a new match or a new run does not take it away. The Clear button does, and a save that works again takes back its own. */
function ownAlarmText(t) { return /storage failure|storage blocked|local storage failed|crashed:|could not be saved|model safety stop|\[archive\]/i.test(String(t || "")); }
function ownAlarm() { return ownAlarmText(AppState.ui.alertOwnLine) || ownAlarmText(AppState.ui.alertLastLine); }
function storageAlarmSolved() { if (AppState.ui.alertNeedsReview && /storage failure|storage blocked|local storage failed|could not be saved/i.test(String(AppState.ui.alertOwnLine || AppState.ui.alertLastLine || ""))) acknowledgeGlobalEngineAlert(true); }
function acknowledgeGlobalEngineAlert(all) {
  if (all !== true && AppState.ui.alertNeedsReview && ownAlarm()) return;
  AppState.ui.alertNeedsReview = false;
  AppState.ui.alertLastLine = "";
  AppState.ui.alertOwnLine = "";
  applyGlobalEngineAlertState();
}

 
 
