/* PART of index.html. */
function createEmptyTrackerState() {
   
  return {
    vId: 1,
    sId: window.__BETCEO_SESSION_ID,
    activePicks: [],
    archivedPicks: [],
    deletedSignatures: [],
    stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0 },
    updatedAt: new Date().toISOString(),
    pickVarianceByMarket: {},
  };
}

 
 
function getPendingActivePickCount(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const now = Date.now();
   
  return active.filter((p) => {
    const status = String(p?.resultStatus || "pending").toLowerCase();
    const gameTs = safeParseDate(p?.eventDate || p?.createdAt);
    const isTooOld = gameTs > 0 && now - gameTs > 48 * 60 * 60 * 1000;
    return status === "pending" && !isTooOld;
  }).length;
}

 
 
function getTrackerActivePickCount(state) {
  return Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
}
 
function getTrackerArchivedPickCount(state) {
  return Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
}
 
function getTrackerPickStamp(pick) {
  return safeParseDate(pick?.settledAt) || safeParseDate(pick?.createdAt) || safeParseDate(pick?.eventDate) || 0;
}
 
/* a pick keeps its name when it moves with the bookmaker's line: the first line names it */
function trackedLineSegment(pick) {
  const l = pick == null ? null : ihStrictFinite(pick.openLine) ? pick.openLine : pick.line; /* an empty line is no line, not line 0 */
  if (ihStrictFinite(l)) return String(Number(l));
  return "noline";
}
 
/* Design: a pick that ensureTrackedPickKeys just handed out is not prepared again only to read its name. */
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys.done && ensureTrackedPickKeys.done.has(pick) ? pick : ensureTrackedPickKeys(pick);
   
  return (safe.auto === true ? "auto|" : "") + [
     
    (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(safe.league || "") : String(safe.league || "").toLowerCase().trim()),
    String(safe.eventId || "").replace(/^sr:match:(?=\d+$)/, ""),
    String(safe.marketKey || ""),
    String(safe.side || "").toLowerCase(),
    trackedLineSegment(safe)].join("|");
}
