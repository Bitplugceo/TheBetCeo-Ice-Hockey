/* PART of index.html. */

 
 
function _flashTrackerCopyBtn(ok) {
  const btn = document.getElementById("trackerCopyDataBtn");
  if (!btn) return;
  btn.textContent = ok ? "✅" : "❌";
  setTimeout(function () { btn.textContent = "📋"; }, 1500);
}
 
function _trackerPanelCopyText(fallbackTitle) {
  const panel = document.getElementById("trackerAnalyticsPanel");
  const titleEl = document.getElementById("trackerHeadTitle");
  const body = panel ? String(panel.innerText || panel.textContent || "").trim() : "";
  if (!body) return "";
  const title = (titleEl && titleEl.textContent ? titleEl.textContent.trim() : "") || fallbackTitle;
  const head = title + " - " + ihFmt12DateTime(new Date());
  return head + "\n" + "=".repeat(Math.min(head.length, 48)) + "\n" + body;
}
 
function copyTrackerData() {
  let text = _trackerPanelCopyText("Engine Report");
   
  if (!text) {
     
    try {
       
      text = JSON.stringify(
        {
          activePicks: g_trackerState.activePicks,
          archivedPicks: g_trackerState.archivedPicks,
          stats: g_trackerState.stats,
        },
        null,
        2,
      );
    } catch (_eTrk) {
      text = "";
    }
  }
  if (!text) { _flashTrackerCopyBtn(false); return; }
  copyTextToClipboard(text, _flashTrackerCopyBtn);
}
 
function copyConfigsData() {
  let text = _trackerPanelCopyText("Self-Learning Engine");
   
  if (!text) {
     
    try {
      text = JSON.stringify(JSON.parse(localStorage.getItem("IH_VERIFIED_TUNINGS") || "{}"), null, 2);
    } catch (_eCfg) {
      text = "";
    }
  }
  if (!text) { _flashTrackerCopyBtn(false); return; }
  copyTextToClipboard(text, _flashTrackerCopyBtn);
}
