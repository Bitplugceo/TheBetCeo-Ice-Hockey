/* PART of index.html. */
async function refreshTrackedPickResults() {
   
   
  try {
     

  } catch (_tmBf) {}
   
  try {
    const active = Array.isArray(g_trackerState.activePicks) ? g_trackerState.activePicks : [];
     
    const archived = Array.isArray(g_trackerState.archivedPicks)
      ? g_trackerState.archivedPicks
      : [];
    const allBuckets = [...active, ...archived];
     
    if (!allBuckets.length) {
      renderTrackedPicks();
      return;
    }
    let changed = false;
    const changedPicks = [];
     
    const _askNow = Date.now();
    const pendingPicks = allBuckets.filter(
      (p) =>
        p &&
        p.eventId &&
        (!p.resultStatus || p.resultStatus === "pending") &&
        isTrackerSupportedLeague(p.league) &&
        ihTrackerResultDue(p, _askNow),
    );
    pendingPicks.forEach((p) => g_ihResultAskedAt.set(String(p.eventId), _askNow));
     
    const earlyPicks = ihEarlyToCheck(allBuckets, _askNow), askPicks = pendingPicks.concat(earlyPicks, ihFinalToCheck(allBuckets, _askNow));
    if (askPicks.length) {
       
      const _hockeyKey = (league, eventId) => `${(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim())}:${eventId}`;
      const eventEntries = [
        ...new Map(
          askPicks
            .map((p) => {
              if (!(window.isIceHockeyLeague && window.isIceHockeyLeague(p.league))) return null;
              if (!/^\d+$/.test(String(p.eventId || ""))) return null;
              return [_hockeyKey(p.league, p.eventId), { league: p.league, eventId: p.eventId }];
            })
            .filter(Boolean),
        ).values()];
      const _rdPool = ihRdLimiter(IH_RD_FETCH_POOL);
       
      const eventResults = await Promise.all(
        eventEntries.map((entry) => _rdPool(async () => {
          let competition = null;
          try { competition = await fetchHockeyCompetitionForEvent(entry.eventId); } catch (_srRequestError) { competition = null; }
          return [_hockeyKey(entry.league, entry.eventId), competition ? { header: { competitions: [competition] }, _hockeyFeed: true } : null];
        })),
      );
      const eventMap = new Map(eventResults);
      /* Design: the same final corrects the pick and the learner's record of the game. */
      new Map(earlyPicks.map((p) => [_hockeyKey(p.league, p.eventId), String(p.eventId)])).forEach((id, key) => {
        const c = eventMap.get(key)?.header?.competitions?.[0];
        if (c && ihIsCompetitionFinalStatus(c) && window.settlePendingPicksFromCompetition(id, c, true)) changed = true;
      });
      const _liveByKey = new Map();
       
      [...(g_trackerState.archivedPicks || []), ...(g_trackerState.activePicks || [])].forEach((lp) => {
        if (!lp) return;
        const k = makeTrackerActiveMergeKey(lp);
        if (k) _liveByKey.set(k, lp);
      });
      const _seenLive = new Set();
      const livePendingPicks = [];
       
      pendingPicks.forEach((sp) => {
        const lp = _liveByKey.get(makeTrackerActiveMergeKey(sp));
        if (!lp || _seenLive.has(lp)) return;
        if (lp.resultStatus && lp.resultStatus !== "pending") return;  
        _seenLive.add(lp);
        livePendingPicks.push(lp);
      });
       
      livePendingPicks.forEach((pick) => {
         
        const data = eventMap.get(`${(typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league || "") : String(pick.league || "").toLowerCase().trim())}:${pick.eventId}`);
        const competition = data?.header?.competitions?.[0];
        const _dbgKey = `${pick.league}:${pick.eventId}:${pick.marketKey}`;
         
        if (!data) {
           
