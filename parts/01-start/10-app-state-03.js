/* PART of index.html. */
function engineDebug(message, extra = null) {
   
  try {
    const _quietProbe = String(message || "") + " " + (extra && extra.request ? extra.request : "") + " " + (extra && extra.error ? extra.error : "") + " " + (extra && extra.url ? extra.url : "");
     
    const _isRejection = String(message || "") === "UNHANDLED PROMISE REJECTION";  
    if (!_isRejection && typeof isIgnoredEngineWatchLine === "function" && isIgnoredEngineWatchLine(_quietProbe)) {
      return;
    }
    const stamp = ihFmt12Time(new Date(), true);
    let detail = "";
     
    if (extra !== null && extra !== undefined) {
       
      if (typeof extra === "string") {
        detail = extra;
      }   else if (extra instanceof Error) {
        detail = `${extra.message} | Stack: ${extra.stack}`;
      }   else if (typeof extra !== "object") {
        detail = String(extra);
      }   else {
        const copy = Array.isArray(extra) ? [...extra] : { ...extra };
         
        for (const k in copy) {
          if (copy[k] instanceof Error) copy[k] = `${copy[k].message} | Stack: ${copy[k].stack}`;
        }
         
        try {
          detail = JSON.stringify(copy);
        } catch (err) {
          detail = String(extra);
        }
      }
    }
    const line = detail ? `[${stamp}] ${message} | ${detail}` : `[${stamp}] ${message}`;
    g_engineDebugLog.unshift(line);
     
    if (g_engineDebugLog.length > ENGINE_DEBUG_LIMIT)
      g_engineDebugLog = g_engineDebugLog.slice(0, ENGINE_DEBUG_LIMIT);
    if (_isRejection) {
      if (!(extra && extra.expected === true)) triggerGlobalEngineAlert(line);
    } else if (!isIgnoredEngineWatchLine(line) && getDebugSeverity(line) === "error") {
      triggerGlobalEngineAlert(line);
    }
    renderEngineDebugPanel();
    updateTrackerInsightsButton();
  } catch (err) {
    console.error("[IH Engine] engineDebug failed", err);
  }
}
