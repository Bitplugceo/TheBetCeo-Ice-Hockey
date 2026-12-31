/* PART of index.html. */
function ihResolvePredictionCutoffMs(explicit, contextData) {
  let raw = null;
  try { raw = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(explicit, contextData) : explicit; } catch (_e) { raw = explicit; }
   
  if (raw != null && raw !== "") {
    const normalized = normalizeAsOfCutoff(raw);
    return Number.isFinite(normalized) ? normalized : null;
  }
   
  try {
    const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
    const fields = fm ? [fm.startTime, fm.tipoff, fm.gameDateTime, fm.commenceTime, fm.commence_time, fm.dateTime, fm.eventDate, fm.predictionDate, fm.asOf, fm.date] : [];
     
    for (const value of fields) {
      const ms = ihParseEventTimeMs(value);
      if (Number.isFinite(ms)) return ms;
    }
  } catch (_fmError) {}
  return null;
}
