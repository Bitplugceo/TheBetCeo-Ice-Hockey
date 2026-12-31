/* PART of index.html. */

 
 
function renderEngineDebugPanel() {
   
  if (isTrackerDebugView() || isTrackerReportView()) {
    renderTrackerAnalytics();
  }
}

 
 

 


 
 
 


 
 
 
 
 

 
 
 

 
 

 
 
const AFDB = (function () {
  const LOG_LIMIT = 600;
  let _log = [];
  let _isOpen = false;
  let _showOnlyErrors = false;
  let _currentLogLevel = "ALL";
   
  const LEVELS = {
    BOOT: { color: "#7aa6ff" },
    NET: { color: "#4ea9ff" },
    FETCH: { color: "#49d45f" },
    FILL: { color: "#2aff9e" },
    PICK: { color: "#d4af37" },
    H2H: { color: "#c678dd" },
    SUCCESS: { color: "#49d45f" },
    WARN: { color: "#ffcf73" },
    ERROR: { color: "#ff5c61" },
    INFO: { color: "#aaa" },
    ENGINE: { color: "#d4af37" },
    TRACKER: { color: "#4ea9ff" },
    VERDICT: { color: "#49d45f" },
  };
   
  const ICONS = {
    BOOT: "\u2699\ufe0f",
    NET: "\ud83c\udf10",
    FETCH: "\ud83d\udce1",
    FILL: "\u270f\ufe0f",
    PICK: "\ud83d\udccc",
    H2H: "\ud83d\udd04",
    SUCCESS: "\u2705",
    WARN: "\u26a0\ufe0f",
    ERROR: "\u274c",
    INFO: "\u2139\ufe0f",
    ENGINE: "\u2699\ufe0f",
    TRACKER: "\ud83d\udcca",
    VERDICT: "\ud83c\udf96\ufe0f",
  };
   
 
  function esc(s) {
     
    if (typeof escapeHtml === "function") return escapeHtml(s);
    if (typeof safeText === "function") return safeText(s);
     
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
   
  function log(level, section, msg, data) {
     
