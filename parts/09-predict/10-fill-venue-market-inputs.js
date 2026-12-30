/* PART of index.html. */

 
 
function fillVenueMarketInputs(prefix, venueStats, role) {
  if (!venueStats || (role !== "home" && role !== "away")) return;
  applyVenueRoleVisibility(prefix, role);
  const expectedRole = prefix === "a" ? "Home" : "Away";
  const oppositeRole = expectedRole === "Home" ? "Away" : "Home";
   
  ["FT", "Q1", "Q2", "Q3", "Q4"].forEach((mk) => {
     
    ["Scored", "Allowed"].forEach((metric) => {
      const opposite = document.getElementById(prefix + mk + metric + oppositeRole);
      if (opposite?.parentElement) { opposite.parentElement.hidden = true; opposite.parentElement.style.display = "none"; }
    });
  });
  const roleCap = role === "home" ? "Home" : "Away";
   
  const defs = [["FT", "scored", "Scored"], ["FT", "allowed", "Allowed"]];
  for (let n = 1; n <= 4; n++) { defs.push(["Q" + n, "period" + n + "Scored", "Scored"]); defs.push(["Q" + n, "period" + n + "Allowed", "Allowed"]); }
   
  defs.forEach(([marketCap, statKey, metricCap]) => {
    const el = document.getElementById(prefix + marketCap + metricCap + roleCap);
    if (!el) return;
    const pm = /^period(\d)(Scored|Allowed)$/.exec(statKey);
    const value = pm ? (venueStats[pm[2] === "Scored" ? "periodScored" : "periodAllowed"] || {})[pm[1]] : venueStats[statKey];
    el.value = Array.isArray(value) && value.length ? value.slice(0, 10).join(",") : "";
  });
}

 
 

 

 
 
function ihParseEventTimeMs(value) {
  if (value == null || value === "") return NaN;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : NaN;
   
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return NaN;
    return Math.abs(value) < 1e12 ? value * 1000 : value;
  }
  const raw = String(value).trim();
  if (!raw) return NaN;
   
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return NaN;
    return Math.abs(n) < 1e12 ? n * 1000 : n;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}
 
 
function ihEventStrictlyBeforeCutoff(value, cutoffMs) {
  const ms = ihParseEventTimeMs(value);
  return Number.isFinite(ms) && Number.isFinite(cutoffMs) && ms < cutoffMs;
}
 
function normalizeAsOfCutoff(predictionDate) {
  if (predictionDate == null || predictionDate === "") return null;
   
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(predictionDate))) {
     
    try {
      const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
      const own = fm && (fm.startTime || fm.tipoff || fm.gameDateTime || fm.commenceTime || fm.dateTime || fm.commence_time), kick = own || fm && fm.eventDate;
      const kt = ihParseEventTimeMs(kick);
      if (Number.isFinite(kt) && (own || [new Date(kt).toISOString().slice(0, 10), new Date(kt - new Date(kt).getTimezoneOffset() * 6e4).toISOString().slice(0, 10)].includes(String(predictionDate)))) return kt;
    } catch (_k) {}
    return null;
  }
  const t = ihParseEventTimeMs(predictionDate);
  return Number.isFinite(t) ? t : null;
}
 

 
 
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
