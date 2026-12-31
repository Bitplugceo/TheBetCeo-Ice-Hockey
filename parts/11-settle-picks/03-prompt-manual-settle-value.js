/* PART of index.html. */
 
 
function isTrackerSupportedLeague(league) {
   
  const k = (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim());
  return typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(k) : false;
}

 
 
function isWinnerMarketKey(mk) {
  return String(mk || "").toLowerCase() === "winner";
}

 
 
function manualSettlePlaceholder(pick) {
  const mk = String(pick && pick.marketKey || "").toLowerCase();
  if (isWinnerMarketKey(mk)) return "HOME/AWAY";
  if (mk === "team_a" || mk === "team_b") return "3 (regulation goals)";
  if (mk === "p1" || mk === "q1") return "1-0 (1st period)";
  if (mk === "handicap") return "3-2 (final incl. OT)";
  return "3-2 (regulation, 60 min)";
}
 
function manualSettleMarketLabel(pick) {
   
  const name = String((pick && pick.marketName) || (pick && pick.marketKey) || "Pick")
    .split("<")[0]
    .trim();
  const pred = String((pick && pick.predictionText) || "").trim();
  return pred ? name + " · " + pred : name;
}
 

 
 

 
function combineManualTeamScores(rawA, rawB) {
  const a = String(rawA == null ? "" : rawA).trim(), b = String(rawB == null ? "" : rawB).trim();
  if (!a && !b) return "";
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b)) return null;
  const na = Number(a), nb = Number(b);
  if (!Number.isSafeInteger(na) || !Number.isSafeInteger(nb) || na < 0 || nb < 0) return null;
  return na + " - " + nb;
}

 
 
 
function normalizeManualSettleValue(pick, raw) {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return "";
  if (/^\d+\s*[-–:]\s*\d+$/.test(s)) {
    const m = s.match(/^(\d+)\s*[-–:]\s*(\d+)$/);
    const a = Number(m[1]), b = Number(m[2]);
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 0 || b < 0) return null;
    return a + " - " + b;
  }
   
if (isWinnerMarketKey(pick && (pick.marketKey || pick.snapshot?.marketKey))) {
const u = s.toUpperCase().replace(/\s+/g, "");
    if (u === "H" || u === "HOME") return "HOME";
    if (u === "A" || u === "AWAY") return "AWAY";
    return null;
  }
  return null;
}
 
 
function ihSetManualSettlementViewportLock(locked) {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  const savedAttr = "data-ih-settle-viewport-original";
  if (locked) {
    if (!meta.hasAttribute(savedAttr)) meta.setAttribute(savedAttr, meta.getAttribute("content") || "width=device-width, initial-scale=1, viewport-fit=cover");
    meta.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover");
  } else if (meta.hasAttribute(savedAttr)) {
    const originalContent = meta.getAttribute(savedAttr);
    meta.setAttribute("content", originalContent || "width=device-width, initial-scale=1, viewport-fit=cover");
    meta.removeAttribute(savedAttr);
  }
}

