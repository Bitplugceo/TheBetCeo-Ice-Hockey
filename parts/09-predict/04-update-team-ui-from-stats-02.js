/* PART of index.html. */
  for (let n = 1; n <= 4; n++) {
    const _ps = stats.periodScored && stats.periodScored[n], _pa = stats.periodAllowed && stats.periodAllowed[n];
    setVal(prefix + "Q" + n + "Scored", Array.isArray(_ps) && _ps.length >= 2 ? _ps.slice(0, 5).join(",") : "");
    setVal(prefix + "Q" + n + "Allowed", Array.isArray(_pa) && _pa.length >= 2 ? _pa.slice(0, 5).join(",") : "");
  }
  if (!AppState.context.data[side]) AppState.context.data[side] = {};
  if (!AppState.context.data[side].overall) AppState.context.data[side].overall = {};
  const _marketSourceMap = AppState.context.data[side].dataSourceByMarket || {};
   
  _marketSourceMap.ft = String(g_fetchMeta?.[side]?.ft?.source || "sportradar_gismo").toLowerCase();
  AppState.context.data[side].dataSourceByMarket = _marketSourceMap;
  AppState.context.data[side].dataSource = _marketSourceMap.ft || "sportradar_gismo";
  AppState.context.data[side].inputIntegrity = stats.inputIntegrity || null;
  AppState.context.data[side].overall.eventIds5 = (stats.eventIds || []).slice(0, 5);
  AppState.context.data[side].overall.gameRows5 = (stats.overallGameRows || []).slice(0, 5);
  AppState.context.data[side].venue = {};
   
  AppState.context.data[side].overall.ftScored5 = stats.scoredList;
  AppState.context.data[side].overall.ftAllowed5 = stats.allowedList;
  AppState.context.data[side].overall.scored5 = stats.scoredList;
  AppState.context.data[side].overall.allowed5 = stats.allowedList;
  AppState.context.data[side].overall.scored = display5S;
  AppState.context.data[side].overall.allowed = display5A;
  AppState.context.data[side].lastGameDate = stats.lastGameDate || "";
  AppState.context.data[side].restDays = null; AppState.context.data[side].overall.ftScoredDates5 = []; AppState.context.data[side].overall.ftAllowedDates5 = []; /* nothing of an earlier load stays */
   
  if (stats.lastGameDate) {
    const _lastMs = Date.parse(stats.lastGameDate);
     
    if (ihStrictFinite(_lastMs)) {
      let _refMs = NaN;
       
      try {
        const _fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
        const _ed = _fm && (_fm.eventDate || _fm.date || _fm.predictionDate);
        const _parsedEd = _ed ? Date.parse(_ed) : NaN;
        if (ihStrictFinite(_parsedEd)) _refMs = _parsedEd;
      } catch (_eRest) {}
       
      if (!ihStrictFinite(_refMs)) {
        AppState.context.data[side].restDays = null;
      }   else {
        const _rawDays = Math.max(0, Math.round((_refMs - _lastMs) / 86400000) - 1);
        AppState.context.data[side].restDays = _rawDays <= 14 ? _rawDays : null;
      }
    }
  }
  const _role = getFixtureSideRole(side);
  const _venueScored = _role === "away" ? stats.awayScoredList : stats.homeScoredList;
  const _venueAllowed = _role === "away" ? stats.awayAllowedList : stats.homeAllowedList;
   
  if (_venueScored && _venueScored.length) {
     
    const _venueDates = _role === "away"
      ? { scored: stats.awayScoredDates || [], allowed: stats.awayAllowedDates || [] }
      : { scored: stats.homeScoredDates || [], allowed: stats.homeAllowedDates || [] };
    AppState.context.data[side].venue.ftScored5 = _venueScored;
    AppState.context.data[side].venue.ftAllowed5 = _venueAllowed;
    AppState.context.data[side].venue.ftScoredDates5 = _venueDates.scored.slice(0, 5);
    AppState.context.data[side].venue.ftAllowedDates5 = _venueDates.allowed.slice(0, 5);
     
    AppState.context.data[side].venue.dateAlignment =
      _venueDates.scored.length === _venueScored.length && _venueDates.allowed.length === _venueAllowed.length;
  }
   
  AppState.context.data[side].venue.eventIds5 = ((stats.venueGameRows?.[role === "away" ? "away" : "home"]) || []).map(r => r.eventId).slice(0, 5);
   
  if (Array.isArray(stats.ftScoredDates) && stats.ftScoredDates.length) {
    AppState.context.data[side].overall.ftScoredDates5 = stats.ftScoredDates.slice(0, 5);
    AppState.context.data[side].overall.ftAllowedDates5 = (Array.isArray(stats.ftAllowedDates) && stats.ftAllowedDates.length ? stats.ftAllowedDates : stats.ftScoredDates).slice(0, 5);  
    if (typeof stashSeriesDates === "function") stashSeriesDates(side, "ft", stats.ftScoredDates, "scored");
  }
  const tagEl = document.getElementById(prefix + "AutoTag");
   
  if (tagEl) {
    tagEl.style.display = display5S.length >= 2 ? "inline" : "none";
  }
  setTeamInputIntegrityTag(side, stats);
}

 
 
const WORKER_BASE_URL = String(WORKER_URL || "").replace(/\/+$/, "");

 
 

 
 

 
 
