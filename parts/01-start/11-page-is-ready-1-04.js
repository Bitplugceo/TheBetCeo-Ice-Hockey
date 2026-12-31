/* PART of index.html. Inside on-DOMContentLoaded, piece 1 of 2. */
        g_fetchMeta[side][bucket] = {
          source: "manual",
          venueReliable: g_fetchMeta[side][bucket]?.venueReliable ?? true,
        };
         
        try {
           
          if (typeof AppState !== "undefined" && AppState.context?.data?.[side]) {
            const _srcMap = AppState.context.data[side].dataSourceByMarket || {};
            _srcMap[bucket] = "manual";
            AppState.context.data[side].dataSourceByMarket = _srcMap;
            AppState.context.data[side].dataSource = _srcMap.ft || bucket !== "ft" && AppState.context.data[side].dataSource || "manual";
            AppState.context.data[side].inputIntegrity = null;
          }
        } catch (_eManualSource) {}
        const tagId = side === "A" ? "aAutoTag" : "bAutoTag";
        const tagEl = document.getElementById(tagId);
        if (tagEl) tagEl.style.display = "none";
        const integrityTag = document.getElementById(side === "A" ? "aIntegrityTag" : "bIntegrityTag");
        if (integrityTag) { integrityTag.style.display = "inline"; integrityTag.style.color = "#6b7280"; integrityTag.textContent = "· manual"; }
        invalidateFetchedAudit();
        updateSectionLocks();
      };
      ["input", "change", "paste", "blur"].forEach(evt => el.addEventListener(evt, handleManualStatInput));
    }
  });
   
  [
    "ftMarket", "p1Market", "handicapMarket", "teamAMarket", "teamBMarket",
    "teamAQ1Market", "teamBQ1Market", "q1Market", "q2Market", "q3Market", "q4Market",
    "hqMarket", "lqMarket"].concat(last5SeriesFieldIds().filter((id) => !bucketMap[id])).forEach((id) => {
    const el = document.getElementById(id);
     
    if (el)
       
      el.addEventListener("input", () => {
        invalidateFetchedAudit();
        updateSectionLocks();
      });
  });
  setFetchInputErrors([]);
  setFetchAuditIssues([]);
  validateFetchSection();
   
  window.addEventListener("error", (event) => {
     
    if (
      (event?.message === "Script error." || event?.message === "Script error") &&
      (!event?.lineno || event.lineno === 0)
    ) {
      return;
    }
     
    const detail = {
      message: event?.message || "Unknown runtime error",
      file: event?.filename || "inline",
      line: event?.lineno || 0,
      column: event?.colno || 0,
      stack: event?.error?.stack || "No stack trace attached",
    };
    engineDebug("FATAL RUNTIME ERROR", detail);
  });
   
  if (!window.__IH_GLOBAL_REJECTION_LISTENER__) {
    window.__IH_GLOBAL_REJECTION_LISTENER__ = function (event) {
      const err = event && event.reason;
      const detail = { message: err && err.message ? err.message : String(err), stack: err && err.stack ? err.stack : "No stack trace available", expected: !!(err && err.ihExpectedNetwork === true) };
      if (typeof engineDebug === "function") engineDebug("UNHANDLED PROMISE REJECTION", detail);
    };
    window.addEventListener("unhandledrejection", window.__IH_GLOBAL_REJECTION_LISTENER__);
  }
  const inputsCopyBtn = document.getElementById("inputsCopyBtn");
   
  if (inputsCopyBtn) {
     
    inputsCopyBtn.addEventListener("click", () => {
       
      const ids = ["leagueSelect", "teamAName", "teamBName"].concat([...document.querySelectorAll("input[id]")].map((e) => e.id).filter((id) => /(Market|Scored|Allowed|H2H|Home|Away)$/.test(id) && /^(a|b|p|h|team|ft)/.test(id)));
      const out = {};
       
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.value && el.value.trim()) out[id] = el.value.trim();
      });
       
      try {
        const picks = window.__lastRunFinalPicks || [];
         
        if (picks.length) {
           
          out.noPlayLog = picks.map(function (pk) {
             
