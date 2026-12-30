/* PART of index.html. */
 
 
function safeParseDate(val) {
  if (!val) return 0;
  if (typeof val === "number" || /^\d{9,13}$/.test(String(val).trim())) { const n = Number(val);
return Number.isFinite(n) && n > 0 ? (n < 1e11 ? n * 1000 : n) : 0; }  
  const _ymd = /^\s*(\d{4})-(\d{2})-(\d{2})(?!\d)/.exec(String(val)); /* 31 February is no day, also not 3 March */
  if (_ymd) { const _c = new Date(Date.UTC(+_ymd[1], _ymd[2] - 1, +_ymd[3])); if (_c.getUTCMonth() !== _ymd[2] - 1 || _c.getUTCDate() !== +_ymd[3]) return 0; }
  let ms = Date.parse(String(val));
  if (Number.isFinite(ms) && ms > 0) return ms;
  ms = Date.parse(String(val).replace(/-/g, "/").replace("T", " "));
  if (Number.isFinite(ms) && ms > 0) return ms;
  return 0;
}

 
 
function makeTrackedSignature(pick) {
if (!pick) return "";
  const _lineSegment = trackedLineSegment(pick);
  /* Design: Auto picks have their own signature and never merge with a pick made by hand. */
  return (pick && pick.auto === true ? "auto|" : "") + [
    pick.eventId || "",
    pick.eventDate || "",
    pick.league || "",
    normalizeTeamName(pick.homeTeam || ""),
    normalizeTeamName(pick.awayTeam || ""),
    pick.marketKey || "", _lineSegment, pick.side || "" ].map(v => String(v).replace(/\|/g, "¦")).join("|");
}
 
function getTrackedPickTimeMs(pick) {
  if (!pick) return 0;
  const candidates = [pick.eventDate, pick.createdAt, pick.settledAt];
   
  for (const raw of candidates) {
    if (!raw) continue;
    const ms = safeParseDate(raw);
    if (ms > 0) return ms;
  }
  return 0;
}
 
function isTrackedPickLiveOnPage(pick) {
  if (!pick) return false;
  if (String(pick.resultStatus || "pending").toLowerCase() !== "pending") return false;
  const eid = pick.eventId;
  return !!(eid && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus.has(eid));
}
 
 
 
function getTrackedPickListGroup(pick) {
  const pending = String(pick?.resultStatus || "pending").toLowerCase() === "pending";
  if (!pending) return 2;
  if (isTrackedPickLiveOnPage(pick)) return 1;
  return 0;
}

 
 
function ihScheduledFixtureStartMs(pick) {
   
  const candidates = [
    pick?.startTimestamp, pick?.startTime, pick?.commenceTime, pick?.commence_time, pick?.tipoff,
    pick?.eventTimestamp, pick?.snapshot?.fixtureMeta?.startTimestamp,
    pick?.snapshot?.fixtureMeta?.startTime, pick?.snapshot?.fixtureMeta?.commenceTime,
    pick?.fixtureMeta?.startTimestamp, pick?.fixtureMeta?.startTime, pick?.fixtureMeta?.commenceTime,
    pick?.eventDate, pick?.snapshot?.fixtureMeta?.eventDate, pick?.fixtureMeta?.eventDate];
   
  for (const value of candidates) {
    if (value == null || value === "") continue;
    const ms = typeof ihParseEventTimeMs === "function" ? ihParseEventTimeMs(value) : safeParseDate(value);
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  return NaN;
}

 
 

 
 
 
/* Design: section (pending, live, settled), then start time newest first, then the picks of one game together */
function ihSortTrackedPicksByStatusAndStartTime(picks) {
  return (Array.isArray(picks) ? picks : []).map((pick, index) => ({ pick, index, group: getTrackedPickListGroup(pick), start: ihScheduledFixtureStartMs(pick), game: String(pick && pick.eventId || (pick && pick.homeTeam) + "|" + (pick && pick.awayTeam)).toLowerCase() }))
    .sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      const aValid = Number.isFinite(a.start), bValid = Number.isFinite(b.start);
      if (aValid !== bValid) return aValid ? -1 : 1;
      if (aValid && bValid && a.start !== b.start) return b.start - a.start;
      if (a.game !== b.game) return a.game < b.game ? -1 : 1;
      return String(a.pick && a.pick.marketKey || "").localeCompare(String(b.pick && b.pick.marketKey || "")) || a.index - b.index;
    }).map((entry) => entry.pick);
}
 
function isTrackedPickVisibleOnPage(pick) {
  const gameTs = pick && (safeParseDate(pick.eventDate) || safeParseDate(pick.createdAt) || safeParseDate(pick.settledAt));
  return !!gameTs && TableView.onPage(gameTs);
}
