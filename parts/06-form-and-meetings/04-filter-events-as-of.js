/* PART of index.html. */
 
 
function filterEventsAsOf(events, predictionDate) {
  if (!Array.isArray(events) || !events.length) return [];
  if (predictionDate == null || predictionDate === "") return [];
  const cutoff = normalizeAsOfCutoff(predictionDate);
   
  if (!Number.isFinite(cutoff)) {
     
    try {
      window.__IH_ASOF_INVALID = true;
      if (typeof reportSoftFailure === "function") reportSoftFailure("asOf-invalid", String(predictionDate));
      var ban = document.getElementById("ihAsOfBanner");
       
      if (!ban) {
        ban = document.createElement("div");
        ban.id = "ihAsOfBanner";
        ban.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99997;background:#8b1a1a;color:#fff;padding:8px 12px;font-weight:800;text-align:center";
        ban.textContent = "⚠ Invalid asOf/predictionDate — temporal filter refused (fail closed)";
        (document.body || document.documentElement).appendChild(ban);
      }
    } catch (_b) {}
    return [];
  }
  /* the date is right again: the warning goes */
  if (window.__IH_ASOF_INVALID) { window.__IH_ASOF_INVALID = false; const old = document.getElementById("ihAsOfBanner"); if (old) old.remove(); }
  let currentEventId = "";
   
  try {
    const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
    currentEventId = String((fm && (fm.eventId || fm.id)) || "");
  } catch (_eCur) {}
   
  return events.filter(function (ev) {
    if (ev == null) return false;
     
    if (currentEventId) {
      const evId = String(ev.id || ev.eventId || "");
      if (evId && evId === currentEventId) return false;
    }
     
    if (typeof ev === "number") return ihEventStrictlyBeforeCutoff(ev, cutoff);
const d = [ ev.startTimestamp, ev.eventDate, ev.date, ev.gameDate, ev.playedAt, ev.ts, ev.timestamp ].find(v => v != null && v !== "");
     
    return ihEventStrictlyBeforeCutoff(d, cutoff);
  });
}
